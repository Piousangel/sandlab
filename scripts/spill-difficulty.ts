// 난도 등급 게이트(D-1202-03, #185). 레벨마다 M1~M6을 재서 src/lib/spill/levels/difficulty.json(키 lh + SIM_VERSION)에 쓰고
// 선언 등급(tier) 기준으로 판정한다. PR CI는 시뮬을 돌리지 않고 difficulty.test.ts가 리포트 일치·판정만 본다.
//
//   pnpm spill:difficulty                 # 낡은 항목만 다시 재고 리포트 갱신 + 전 레벨 판정(실패 있으면 exit 1)
//   pnpm spill:difficulty 2-8 --force     # 지정 레벨을 강제로 다시 잰다
//   pnpm spill:difficulty 2-7 --as hard   # 판정만 다른 등급으로(새 판 기준) — 리포트는 쓰지 않는다(오답 검사용)
//   pnpm spill:difficulty --check         # 전부 새로 재서 커밋된 리포트와 같은지만 본다(쓰지 않음, nightly)
//   --workers N                           # 워커 수(기본 cpus−2, 최대 16). 결과는 워커 수와 무관하다.
import { readFileSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { performance } from 'node:perf_hooks'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import type { LevelDef } from '../src/lib/spill/level/define'
import { levelHash } from '../src/lib/spill/level/hash'
import { parseLevel, type ParsedLevel } from '../src/lib/spill/level/parse'
import { LEVELS } from '../src/lib/spill/levels'
import { evaluate, type Outcome } from '../src/lib/spill/verify/evaluate'
import type { BatchRunner, Job } from '../src/lib/spill/verify/verify'
import { formatVerdict, judgeLevel, judgeShares, type LevelMetrics, type Report } from '../src/lib/spill/difficulty/judge'
import { measureLevel } from '../src/lib/spill/difficulty/measure'
import { SIM_VERSION, TIERS, type Tier } from '../src/lib/spill/difficulty/rules'

const REPORT = new URL('../src/lib/spill/levels/difficulty.json', import.meta.url).pathname
const ABOUT = 'pnpm spill:difficulty 출력(D-1202-03). 손으로 고치지 않는다. 키 = lh + sim(SIM_VERSION). 기준: src/lib/spill/difficulty/rules.ts'

interface Req { seq: number; def: LevelDef; jobs: Job[] }
interface Res { seq: number; out: Outcome[] }

// 워커 풀은 spill-verify.ts와 같은 방식(레벨 파싱 캐시 + 순서 보존 청크).
function workerMain(): void {
  const cache = new Map<string, ParsedLevel>()
  parentPort!.on('message', (m: Req) => {
    const key = levelHash(m.def)
    let p = cache.get(key)
    if (!p) { p = parseLevel(m.def); cache.set(key, p) }
    parentPort!.postMessage({ seq: m.seq, out: m.jobs.map((j) => evaluate(p!, j.actions, j.salt)) } satisfies Res)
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
      parts.push(new Promise((res) => { waiting.set(s, res) }))
      workers[k++ % size].postMessage({ seq: s, def, jobs: jobs.slice(i, i + chunk) } satisfies Req)
    }
    return (await Promise.all(parts)).flat()
  }
  return { run, close: async () => { await Promise.all(workers.map((w) => w.terminate())) } }
}

function loadReport(): Report {
  try {
    const r = JSON.parse(readFileSync(REPORT, 'utf8')) as Report
    return r.sim === SIM_VERSION ? r : { about: ABOUT, sim: SIM_VERSION, levels: {} }
  } catch {
    return { about: ABOUT, sim: SIM_VERSION, levels: {} }
  }
}

/** LEVELS 순서로 고정해 쓴다 — 실행 순서·워커 수와 무관하게 같은 바이트 */
function serialize(levels: Record<string, LevelMetrics>): string {
  const ordered: Record<string, LevelMetrics> = {}
  for (const l of LEVELS) if (levels[l.id]) ordered[l.id] = levels[l.id]
  return JSON.stringify({ about: ABOUT, sim: SIM_VERSION, levels: ordered }, null, 2) + '\n'
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
  const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--workers', '--as'].includes(args[i - 1])))
  const force = args.includes('--force')
  const check = args.includes('--check')
  const as = flag('--as') as Tier | undefined
  if (as !== undefined && !TIERS.includes(as)) { console.error(`--as: one of ${TIERS.join('|')}`); process.exit(1) }
  const size = Number(flag('--workers') ?? Math.max(1, Math.min(16, cpus().length - 2)))
  const unknown = ids.filter((id) => !LEVELS.some((l) => l.id === id))
  if (unknown.length) { console.error(`unknown level id(s): ${unknown.join(', ')}`); process.exit(1) }
  const picked = ids.length ? LEVELS.filter((l) => ids.includes(l.id)) : LEVELS

  const report = loadReport()
  const fresh: Record<string, LevelMetrics> = { ...report.levels }
  const stale = picked.filter((l) => force || check || fresh[l.id]?.lh !== levelHash(l) || fresh[l.id]?.sim !== SIM_VERSION)
  console.log(`Sandlab Spill difficulty — ${picked.length} level(s), measuring ${stale.length}, ${size} workers, SIM_VERSION ${SIM_VERSION}\n`)
  if (stale.length) {
    const pool = poolRunner(size)
    for (const def of stale) {
      const t0 = performance.now()
      fresh[def.id] = await measureLevel(def, pool.run)
      console.log(`  measured ${def.id} ${def.name}: ${fresh[def.id].sims} sims, ${((performance.now() - t0) / 1000).toFixed(1)}s`)
    }
    await pool.close()
    console.log('')
  }
  for (const id of Object.keys(fresh)) if (!LEVELS.some((l) => l.id === id)) delete fresh[id]

  if (check) {
    const before = serialize(report.levels)
    const after = serialize({ ...report.levels, ...Object.fromEntries(picked.map((l) => [l.id, fresh[l.id]])) })
    const same = before === after
    for (const l of picked)
      if (JSON.stringify(report.levels[l.id]) !== JSON.stringify(fresh[l.id])) console.log(`  differs: ${l.id}\n    committed ${JSON.stringify(report.levels[l.id])}\n    fresh     ${JSON.stringify(fresh[l.id])}`)
    console.log(same ? 'check: difficulty.json matches a fresh measurement' : 'check: difficulty.json DIFFERS from a fresh measurement — run pnpm spill:difficulty --force and commit')
    process.exit(same ? 0 : 1)
  }
  if (!as) writeFileSync(REPORT, serialize(fresh))

  let fails = 0
  let shareFails = 0
  for (const def of picked) {
    const m = as ? { ...fresh[def.id], tier: as, legacy: false } : fresh[def.id]
    const v = judgeLevel(m)
    if (!v.pass) fails++
    console.log(formatVerdict(v, m) + '\n')
  }
  if (!as)
    for (const s of judgeShares(LEVELS.map((l) => fresh[l.id]).filter(Boolean))) {
      if (!s.pass) shareFails++
      console.log(`${s.pass ? 'ok  ' : 'FAIL'}  decoy share ${s.detail}`)
    }
  const bad = fails + shareFails
  console.log(`${picked.length - fails}/${picked.length} levels PASS${shareFails ? `, ${shareFails} tier decoy share(s) FAIL` : ''}${as ? ` (judged as ${as}, report not written)` : ''}${bad ? '' : ' — ALL PASS'}`)
  process.exit(bad ? 1 : 0)
}

if (isMainThread) main().catch((e) => { console.error(e); process.exit(2) })
else workerMain()
