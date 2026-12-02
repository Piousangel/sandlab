// CI spill:verify 자동 샤딩(#206, D-1202-10). scripts/spill-verify.ts --plan/--units/--merge가 쓴다.
//
// 1) planShards: 레벨별 CI 실측 초(scripts/spill-verify-times.json)로 일을 나눈다. 한 판이 예산보다 무거우면(2-3·1-8)
//    시뮬 단위 조각(slice)으로 쪼개고, 조각·판을 LPT(긴 것부터 가장 가벼운 샤드에) bin packing한다. 샤드 수는 예산에서 나온다 —
//    레벨이 늘어도 ci.yml을 손대지 않는다. 실측 없는 새 판은 보수 추정치(UNMEASURED_SECS)로 미리 쪼개 둔다.
// 2) sliceRunner: 쪼갠 판은 조각마다 verifyLevel을 끝까지 돌리되, 잡 목록이 base 결과만으로 정해지는 단계(SPLIT_STAGES)의
//    잡을 index % of === slice인 것만 시뮬하고 결과를 캐시로 남긴다. 조각의 판정은 버린다.
// 3) cachedRunner: 합본 job이 같은 verifyLevel을 다시 돌리며 시뮬 결과를 캐시에서 꺼낸다(없으면 그 자리에서 시뮬).
//    판정 코드는 한 줄도 갈리지 않으므로 PASS/FAIL·출력이 한 번에 돈 것과 같다(shard.test.ts가 글자 단위로 비교).
// 4) checkPlan·checkReports: 레벨·조각이 정확히 한 번씩(누락·중복 0), 리포트마다 검사 항목 13개 전부.
import type { Outcome } from './evaluate'
import { CHECK_IDS, type BatchRunner, type Job, type Stage, type VerifyReport } from './verify'

// 샤드 하나의 시뮬 예산(느린 러너 기준 초). 셋업 약 1분을 더해 job ≤ 10~11분, timeout-minutes 25의 절반 아래.
export const SHARD_BUDGET_SECS = 540
// 실측 없는 판의 추정치. 2-3(1478초)급이 새로 와도 두 조각(각 ≤ 13분)이라 25분 제한에 안 걸린다.
export const UNMEASURED_SECS = 1000

export const SPLIT_STAGES: ReadonlySet<Stage> = new Set<Stage>(['perturb', 'gate-window', 'solver', 'par1'])

export interface Unit {
  id: string
  slice: number // 0부터
  of: number // 1 = 판 통째
}

export interface Shard {
  index: number // 0부터
  units: Unit[]
  secs: number
}

export interface Plan {
  budget: number
  shards: Shard[]
  splits: Record<string, number> // 쪼갠 판 → 조각 수
  unmeasured: string[]
}

export function planShards(ids: readonly string[], times: Record<string, number>, budget = SHARD_BUDGET_SECS, fallback = UNMEASURED_SECS): Plan {
  const order = new Map(ids.map((id, i) => [id, i]))
  const unmeasured = ids.filter((id) => !(times[id] > 0))
  const splits: Record<string, number> = {}
  const units: { u: Unit; w: number }[] = []
  for (const id of ids) {
    const w = times[id] > 0 ? times[id] : fallback
    const of = Math.max(1, Math.ceil(w / budget))
    if (of > 1) splits[id] = of
    for (let slice = 0; slice < of; slice++) units.push({ u: { id, slice, of }, w: w / of })
  }
  units.sort((a, b) => b.w - a.w || order.get(a.u.id)! - order.get(b.u.id)! || a.u.slice - b.u.slice)
  const total = units.reduce((s, x) => s + x.w, 0)
  for (let n = Math.max(1, Math.ceil(total / budget)); ; n++) {
    const bins = Array.from({ length: n }, (_, index) => ({ index, units: [] as Unit[], secs: 0 }))
    for (const x of units) {
      const b = bins.reduce((m, c) => (c.secs < m.secs ? c : m))
      b.units.push(x.u)
      b.secs += x.w
    }
    if (bins.every((b) => b.secs <= budget + 1e-9) || n >= units.length) {
      for (const b of bins) {
        b.units.sort((x, y) => order.get(x.id)! - order.get(y.id)! || x.slice - y.slice)
        b.secs = Math.round(b.secs)
      }
      return { budget, shards: bins.filter((b) => b.units.length), splits, unmeasured }
    }
  }
}

export const unitLabel = (u: Unit) => (u.of === 1 ? u.id : `${u.id}#${u.slice + 1}/${u.of}`)

export function parseUnits(s: string): Unit[] {
  return s.split(',').filter(Boolean).map((t) => {
    const m = /^([^#]+)(?:#(\d+)\/(\d+))?$/.exec(t.trim())
    if (!m) throw new Error(`bad unit "${t}"`)
    if (!m[2]) return { id: m[1], slice: 0, of: 1 }
    const slice = Number(m[2]) - 1
    const of = Number(m[3])
    if (!(of >= 2 && slice >= 0 && slice < of)) throw new Error(`bad unit "${t}" (slice must be 1..of, of ≥ 2)`)
    return { id: m[1], slice, of }
  })
}

// 계획 검사: 모든 레벨이 빠짐없이, 판 통째는 정확히 한 번, 쪼갠 판은 조각 1..of가 정확히 한 번씩.
export function checkPlan(plan: Plan, ids: readonly string[]): string[] {
  const errs: string[] = []
  const known = new Set(ids)
  const by = new Map<string, Unit[]>()
  for (const s of plan.shards) {
    if (s.units.length === 0) errs.push(`shard ${s.index + 1}: empty`)
    for (const u of s.units) {
      if (!known.has(u.id)) { errs.push(`${u.id}: not a level`); continue }
      by.set(u.id, [...(by.get(u.id) ?? []), u])
    }
  }
  for (const id of ids) {
    const us = by.get(id) ?? []
    if (us.length === 0) { errs.push(`${id}: missing from every shard`); continue }
    const of = us[0].of
    if (us.some((u) => u.of !== of)) { errs.push(`${id}: mixed slice counts ${[...new Set(us.map((u) => u.of))].join('/')}`); continue }
    if (of === 1) { if (us.length > 1) errs.push(`${id}: runs ${us.length} times`); continue }
    for (let k = 0; k < of; k++) {
      const n = us.filter((u) => u.slice === k).length
      if (n !== 1) errs.push(`${id}: slice ${k + 1}/${of} ${n === 0 ? 'missing' : `runs ${n} times`}`)
    }
  }
  return errs
}

// 합본 job의 마지막 관문: 리포트가 레벨마다 정확히 하나, 각 리포트에 검사 항목 13개(CHECK_IDS)가 하나씩.
export function checkReports(reports: readonly VerifyReport[], ids: readonly string[]): string[] {
  const errs: string[] = []
  const known = new Set(ids)
  for (const r of reports) if (!known.has(r.id)) errs.push(`${r.id}: not a level`)
  for (const id of ids) {
    const rs = reports.filter((r) => r.id === id)
    if (rs.length !== 1) { errs.push(rs.length ? `${id}: ${rs.length} reports` : `${id}: no report`); continue }
    const got = rs[0].checks.map((c) => c.id)
    const missing = CHECK_IDS.filter((c) => !got.includes(c))
    const dup = got.filter((c, i) => got.indexOf(c) !== i)
    if (missing.length) errs.push(`${id}: checks missing ${missing.join(', ')}`)
    if (dup.length) errs.push(`${id}: checks repeated ${dup.join(', ')}`)
    if (got.length !== CHECK_IDS.length && !missing.length && !dup.length) errs.push(`${id}: ${got.length} checks`)
  }
  return errs
}

export const cacheKey = (j: Job) => JSON.stringify([j.salt ?? null, j.actions])

// 조각이 시뮬하지 않은 잡의 자리표시. 조각의 판정은 쓰지 않으므로 값은 무엇이든 되지만 '깨짐'으로 두지 않는다
// (깨짐이면 known에 들어가 뒤 단계 잡 목록을 바꿀 수 있다).
const NOT_RUN: Outcome = { legal: false, cleared: false, ticks: 0, moves: 0, gems: 0, gemTotal: 0, reason: 'illegal', hash: '' }

export function sliceRunner(inner: BatchRunner, slice: number, of: number, sink: (job: Job, o: Outcome) => void): BatchRunner {
  return async (def, jobs, stage) => {
    // base와 단계 표시가 없는 묶음(앞으로 verify.ts에 생길 수 있는)은 조각마다 전부 돈다 — 느려질 뿐 빠지지 않는다.
    if (stage === undefined || stage === 'base') {
      const o = await inner(def, jobs, stage)
      jobs.forEach((j, k) => sink(j, o[k]))
      return o
    }
    // gem-bypass는 잡 목록이 앞 단계 결과(조각에는 일부만 있다)에 달려 있어 조각에서 돌리지 않는다 — 합본 job이 돈다.
    const mine = SPLIT_STAGES.has(stage) ? jobs.map((j, k) => ({ j, k })).filter((x) => x.k % of === slice) : []
    const o = mine.length ? await inner(def, mine.map((x) => x.j), stage) : []
    const out = jobs.map(() => NOT_RUN)
    mine.forEach((x, i) => { out[x.k] = o[i]; sink(x.j, o[i]) })
    return out
  }
}

export interface CacheStats {
  hits: number
  misses: Record<string, number> // 단계 → 캐시에 없어 합본 job이 직접 돈 시뮬 수
}

export function cachedRunner(inner: BatchRunner, cache: ReadonlyMap<string, Outcome>, stats: CacheStats): BatchRunner {
  return async (def, jobs, stage) => {
    const out: (Outcome | undefined)[] = jobs.map((j) => cache.get(cacheKey(j)))
    const miss = jobs.map((j, k) => ({ j, k })).filter((x) => !out[x.k])
    stats.hits += jobs.length - miss.length
    if (miss.length) {
      stats.misses[stage ?? '?'] = (stats.misses[stage ?? '?'] ?? 0) + miss.length
      const o = await inner(def, miss.map((x) => x.j), stage)
      miss.forEach((x, i) => { out[x.k] = o[i] })
    }
    return out as Outcome[]
  }
}
