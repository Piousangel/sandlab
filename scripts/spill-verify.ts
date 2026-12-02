// pnpm spill:verify [id…] [--exclude a,b] [--workers n] [--limit n]   # 로컬·pnpm verify: 지정(없으면 전) 레벨을 한 프로세스에서
// CI 자동 샤딩(#206, D-1202-10 — 흐름은 src/lib/spill/verify/shard.ts 머리 주석, ci.yml spill-* job):
//   --plan                         실측표(spill-verify-times.json)로 샤드 계획 → 표 출력, GITHUB_OUTPUT에 matrix
//   --units 1-1,2-3#2/3 --shard k --out dir   샤드 하나: 판 통째는 판정·리포트, 조각은 시뮬 캐시만
//   --budget n                     (plan·merge 공통) 샤드 예산 초 — 기본 SHARD_BUDGET_SECS, 로컬 리허설용
//   --merge dir                    합본: 쪼갠 판을 캐시로 다시 판정 + 전 레벨 리포트가 정확히 1번씩·검사 13개인지 확인
import { appendFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import type { LevelDef } from '../src/lib/spill/level/define'
import { levelHash } from '../src/lib/spill/level/hash'
import { parseLevel, type ParsedLevel } from '../src/lib/spill/level/parse'
import { LEVELS } from '../src/lib/spill/levels'
import { evaluate, type Outcome } from '../src/lib/spill/verify/evaluate'
import { cacheKey, cachedRunner, checkPlan, checkReports, parseUnits, planShards, sliceRunner, unitLabel, type CacheStats, type Plan, type Unit } from '../src/lib/spill/verify/shard'
import { formatReport, verifyLevel, type BatchRunner, type Job, type VerifyReport } from '../src/lib/spill/verify/verify'
import TIMES from './spill-verify-times.json'

interface Req {
  seq: number
  def: LevelDef
  jobs: Job[]
}

interface Res {
  seq: number
  out: Outcome[]
}

function workerMain(): void {
  const cache = new Map<string, ParsedLevel>()
  parentPort!.on('message', (m: Req) => {
    const key = levelHash(m.def)
    let p = cache.get(key)
    if (!p) { p = parseLevel(m.def); cache.set(key, p) }
    const out = m.jobs.map((j) => evaluate(p!, j.actions, j.salt))
    parentPort!.postMessage({ seq: m.seq, out } satisfies Res)
  })
}

function poolRunner(size: number): { run: BatchRunner; close: () => Promise<void> } {
  const workers = Array.from({ length: size }, () => new Worker(__filename, { execArgv: process.execArgv }))
  const waiting = new Map<number, (out: Outcome[]) => void>()
  let seq = 0
  for (const w of workers) {
    w.on('message', (r: Res) => { waiting.get(r.seq)!(r.out); waiting.delete(r.seq) })
    w.on('error', (e) => { console.error(e); process.exit(2) })
  }
  const run: BatchRunner = async (def, jobs) => {
    if (jobs.length === 0) return []
    const chunk = Math.max(1, Math.ceil(jobs.length / (size * 4)))
    const parts: Promise<Outcome[]>[] = []
    let k = 0
    for (let i = 0; i < jobs.length; i += chunk) {
      const s = seq++
      const w = workers[k++ % size]
      parts.push(new Promise((res) => { waiting.set(s, res) }))
      w.postMessage({ seq: s, def, jobs: jobs.slice(i, i + chunk) } satisfies Req)
    }
    return (await Promise.all(parts)).flat()
  }
  return { run, close: async () => { await Promise.all(workers.map((w) => w.terminate())) } }
}

const GH = !!process.env.GITHUB_ACTIONS
const times = TIMES.secs as Record<string, number>
const levelIds = () => LEVELS.map((l) => l.id)
const byId = (id: string) => LEVELS.find((l) => l.id === id)
const failedChecks = (r: VerifyReport) => r.checks.filter((c) => !c.pass).map((c) => c.id)
function annotateFail(r: VerifyReport): void {
  // PR 화면 Annotations·job 요약에 어느 레벨·어느 검사인지 바로 보이게.
  if (GH && !r.pass) console.log(`::error title=spill:verify ${r.id} FAIL::${r.id} ${r.name} — ${failedChecks(r).join(', ')}`)
}
let budget: number | undefined // --budget n: 로컬 리허설용(작게 주면 가벼운 판도 쪼갠다). plan·merge에 같은 값을 줘야 한다.
function planOrDie(): Plan {
  const plan = planShards(levelIds(), times, budget)
  const errs = checkPlan(plan, levelIds())
  if (errs.length) {
    console.error(`shard plan is wrong:\n  ${errs.join('\n  ')}`)
    process.exit(1)
  }
  return plan
}
const shardName = (plan: Plan, i: number) => `${i + 1}/${plan.shards.length} · ${plan.shards[i].units.map(unitLabel).join(' ')}`

function planMain(): void {
  const plan = planOrDie()
  console.log(`spill:verify shard plan — ${LEVELS.length} level(s), ${plan.shards.length} shard(s), budget ${plan.budget}s (CI max observed, scripts/spill-verify-times.json)`)
  for (const [id, of] of Object.entries(plan.splits)) console.log(`  split ${id} into ${of} slices (${times[id] ?? 'unmeasured'}s)`)
  if (plan.unmeasured.length) console.log(`  unmeasured (estimated, add to spill-verify-times.json): ${plan.unmeasured.join(', ')}`)
  plan.shards.forEach((s, i) => console.log(`  shard ${shardName(plan, i)}  ~${s.secs}s`))
  const matrix = { include: plan.shards.map((s, i) => ({ index: i + 1, name: shardName(plan, i), units: s.units.map(unitLabel).join(',') })) }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${JSON.stringify(matrix)}\n`)
}

interface ReportFile { shard: number; secs: number; report: VerifyReport }
interface SliceFile { shard: number; id: string; lh: string; slice: number; of: number; secs: number; sims: number; entries: [string, Outcome][] }

async function unitsMain(units: Unit[], shard: number, out: string, size: number, limit: number): Promise<void> {
  const bad = units.filter((u) => !byId(u.id)).map(unitLabel)
  if (bad.length) { console.error(`--units: unknown level id(s) ${bad.join(', ')}`); process.exit(1) }
  mkdirSync(join(out, 'reports'), { recursive: true })
  mkdirSync(join(out, 'slices'), { recursive: true })
  const pool = poolRunner(size)
  console.log(`Sandlab Spill verify — shard ${shard}: ${units.map(unitLabel).join(' ')}, ${size} workers, solver limit ${limit}\n`)
  let fails = 0
  for (const u of units) {
    const def = byId(u.id)!
    const t0 = performance.now()
    if (u.of === 1) {
      const r = await verifyLevel(def, pool.run, { solverLimit: limit })
      const secs = (performance.now() - t0) / 1000
      console.log(formatReport(r) + `\n  time  ${secs.toFixed(1)}s\n`)
      annotateFail(r)
      if (!r.pass) fails++
      writeFileSync(join(out, 'reports', `${u.id}@${shard}.json`), JSON.stringify({ shard, secs, report: r } satisfies ReportFile))
    } else {
      const entries: [string, Outcome][] = []
      const perStage: Record<string, number> = {}
      const counting: BatchRunner = (d, jobs, stage) => { perStage[stage ?? '?'] = (perStage[stage ?? '?'] ?? 0) + jobs.length; return pool.run(d, jobs, stage) }
      await verifyLevel(def, sliceRunner(counting, u.slice, u.of, (j, o) => entries.push([cacheKey(j), o])), { solverLimit: limit })
      const secs = (performance.now() - t0) / 1000
      const sims = Object.values(perStage).reduce((a, b) => a + b, 0)
      console.log(`SLICE ${u.id} ${def.name}  #${u.slice + 1}/${u.of}  (${sims} sims here: ${Object.entries(perStage).map(([k, v]) => `${k} ${v}`).join(', ')}) — verdict in the merge job\n  time  ${secs.toFixed(1)}s\n`)
      writeFileSync(join(out, 'slices', `${u.id}#${u.slice + 1}of${u.of}@${shard}.json`), JSON.stringify({ shard, id: u.id, lh: levelHash(def), slice: u.slice, of: u.of, secs, sims, entries } satisfies SliceFile))
    }
  }
  await pool.close()
  const whole = units.filter((u) => u.of === 1).length
  console.log(`${whole - fails}/${whole} whole levels PASS${fails ? '' : whole ? ' — ALL PASS' : ''}; ${units.length - whole} slice(s) cached for the merge job`)
  process.exit(fails ? 1 : 0)
}

async function mergeMain(dir: string, size: number, limit: number): Promise<void> {
  const plan = planOrDie()
  const read = <T>(sub: string): T[] => {
    try { return readdirSync(join(dir, sub)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, sub, f), 'utf8')) as T) } catch { return [] }
  }
  const files = read<ReportFile>('reports')
  const slices = read<SliceFile>('slices')
  const errs: string[] = []
  const rows: { r: VerifyReport; where: string; secs: number }[] = files.map((f) => ({ r: f.report, where: `shard ${f.shard}`, secs: f.secs }))
  const pool = poolRunner(size)
  console.log(`Sandlab Spill verify — merge: ${files.length} level report(s) from shards, ${Object.keys(plan.splits).length} split level(s) to judge, ${size} workers\n`)
  for (const [id, of] of Object.entries(plan.splits)) {
    const def = byId(id)!
    const mine = slices.filter((s) => s.id === id)
    const lh = levelHash(def)
    const holes: string[] = []
    for (let k = 0; k < of; k++) {
      const n = mine.filter((s) => s.slice === k && s.of === of).length
      if (n !== 1) holes.push(`slice ${k + 1}/${of} ${n ? `came ${n} times` : 'missing (shard artifact lost?)'}`)
    }
    if (mine.some((s) => s.lh !== lh)) holes.push('slice cache is from a different level definition')
    if (holes.length) { errs.push(...holes.map((h) => `${id}: ${h}`)); continue }
    const cache = new Map<string, Outcome>()
    for (const s of mine) for (const [k, o] of s.entries) cache.set(k, o)
    const stats: CacheStats = { hits: 0, misses: {} }
    const t0 = performance.now()
    const r = await verifyLevel(def, cachedRunner(pool.run, cache, stats), { solverLimit: limit })
    const here = (performance.now() - t0) / 1000
    const sliceSecs = mine.reduce((a, s) => a + s.secs, 0)
    const missed = Object.entries(stats.misses).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'
    console.log(formatReport(r) + `\n  merge ${of} slices (shards ${mine.map((s) => s.shard).join(',')}): ${stats.hits} sims from cache, run here: ${missed}\n  time  ${sliceSecs.toFixed(1)}s in slices + ${here.toFixed(1)}s here\n`)
    annotateFail(r)
    rows.push({ r, where: `slices ${mine.map((s) => `#${s.slice + 1}@${s.shard}`).join(' ')} + merge`, secs: sliceSecs + here })
  }
  await pool.close()
  errs.push(...checkReports(rows.map((x) => x.r), levelIds()))
  const order = new Map(levelIds().map((id, i) => [id, i]))
  rows.sort((a, b) => (order.get(a.r.id) ?? 1e9) - (order.get(b.r.id) ?? 1e9))
  console.log('All levels (each exactly once, 13 checks each):')
  for (const x of rows) console.log(`  ${x.r.pass ? 'PASS' : 'FAIL'}  ${x.r.id.padEnd(5)} ${x.r.name.padEnd(16)} ${x.where.padEnd(24)} ${x.secs.toFixed(1)}s${x.r.pass ? '' : `  — ${failedChecks(x.r).join(', ')}`}`)
  for (const e of errs) { console.error(`ERROR ${e}`); if (GH) console.log(`::error title=spill:verify coverage::${e}`) }
  const ok = rows.filter((x) => x.r.pass).length
  const all = errs.length === 0 && ok === LEVELS.length
  console.log(`\n${ok}/${LEVELS.length} levels PASS${all ? ' — ALL PASS' : ''}${errs.length ? ` — ${errs.length} coverage error(s)` : ''}`)
  if (process.env.GITHUB_STEP_SUMMARY) {
    const fresh: Record<string, number> = {}
    for (const id of levelIds()) {
      const m = rows.find((x) => x.r.id === id)?.secs
      fresh[id] = Math.ceil(Math.max(times[id] ?? 0, m ?? 0))
    }
    const lines = [
      `### spill:verify 합본 — ${ok}/${LEVELS.length} PASS${errs.length ? `, 누락·중복 ${errs.length}건` : ''}`,
      '', '| 레벨 | 판정 | 어디서 | 이번 초 | 표 초 |', '|---|---|---|---|---|',
      ...rows.map((x) => `| ${x.r.id} ${x.r.name} | ${x.r.pass ? 'PASS' : `**FAIL** ${failedChecks(x.r).join(', ')}`} | ${x.where} | ${x.secs.toFixed(0)} | ${times[x.r.id] ?? '없음'} |`),
      ...errs.map((e) => `- 오류: ${e}`),
      '', '<details><summary>scripts/spill-verify-times.json `secs` 갱신안(표와 이번 run 중 큰 값)</summary>', '', '```json', JSON.stringify(fresh, null, 2), '```', '</details>', '',
    ]
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'))
  }
  process.exit(all ? 0 : 1)
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const flag = (name: string) => {
    const i = args.indexOf(name)
    return i >= 0 ? args[i + 1] : undefined
  }
  const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')))
  const limit = Number(flag('--limit') ?? 5000)
  const size = Number(flag('--workers') ?? Math.max(1, Math.min(16, cpus().length - 2)))
  if (flag('--budget')) budget = Number(flag('--budget'))
  if (args.includes('--plan')) return planMain()
  const merge = flag('--merge')
  if (merge) return mergeMain(merge, size, limit)
  const units = flag('--units')
  if (units) return unitsMain(parseUnits(units), Number(flag('--shard') ?? 0), flag('--out') ?? 'spill-out', size, limit)
  // --exclude 1-8,2-1: 손으로 일부 레벨을 뺄 때(옛 CI 3갈래 matrix가 썼다 — 지금 CI는 --plan/--units/--merge, #206).
  const exclude = (flag('--exclude') ?? '').split(',').filter(Boolean)
  const unknown = exclude.filter((id) => !LEVELS.some((l) => l.id === id))
  if (unknown.length || args.some((a) => a.startsWith('--exclude='))) {
    // 오타·이름 바뀐 id를 조용히 넘기면 CI 분할이 레벨을 중복·누락한다.
    console.error(`--exclude: unknown level id(s) ${unknown.join(', ') || '(use "--exclude 1-8", not "--exclude=")'}`)
    process.exit(1)
  }
  const levels = (ids.length ? LEVELS.filter((l) => ids.includes(l.id)) : LEVELS).filter((l) => !exclude.includes(l.id))
  if (levels.length === 0) {
    console.error(`no levels matched ${ids.join(', ') || '(LEVELS is empty)'}`)
    process.exit(1)
  }
  const pool = poolRunner(size)
  console.log(`Sandlab Spill verify — ${levels.length} level(s), ${size} workers, solver limit ${limit}\n`)
  const reports: VerifyReport[] = []
  for (const def of levels) {
    const t0 = performance.now()
    const r = await verifyLevel(def, pool.run, { solverLimit: limit })
    reports.push(r)
    console.log(formatReport(r) + `\n  time  ${((performance.now() - t0) / 1000).toFixed(1)}s\n`)
  }
  await pool.close()
  const ok = reports.filter((r) => r.pass).length
  console.log(`${ok}/${reports.length} levels PASS${ok === reports.length ? ' — ALL PASS' : ''}`)
  process.exit(ok === reports.length ? 0 : 1)
}

if (isMainThread) main().catch((e) => { console.error(e); process.exit(2) })
else workerMain()
