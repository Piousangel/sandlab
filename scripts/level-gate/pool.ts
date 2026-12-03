/**
 * 레벨 관문(#257) 시뮬 워커 풀 — spill-difficulty.ts·spill-verify.ts와 같은 방식(레벨 파싱 캐시 + 순서 보존 청크).
 * 결과는 워커 수와 무관하다(작업 순서대로 모은다). 워커 본체는 같은 파일(isMainThread 아님).
 */
import { cpus } from 'node:os'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import type { LevelDef } from '../../src/lib/spill/level/define'
import { levelHash } from '../../src/lib/spill/level/hash'
import { parseLevel, type ParsedLevel } from '../../src/lib/spill/level/parse'
import { evaluate, type Outcome } from '../../src/lib/spill/verify/evaluate'
import type { BatchRunner, Job } from '../../src/lib/spill/verify/verify'

interface Req { seq: number; def: LevelDef; jobs: Job[] }
interface Res { seq: number; out: Outcome[] }

if (!isMainThread) {
  const cache = new Map<string, ParsedLevel>()
  parentPort!.on('message', (m: Req) => {
    const key = levelHash(m.def)
    let p = cache.get(key)
    if (!p) { p = parseLevel(m.def); cache.set(key, p) }
    parentPort!.postMessage({ seq: m.seq, out: m.jobs.map((j) => evaluate(p!, j.actions, j.salt)) } satisfies Res)
  })
}

export const defaultWorkers = () => Math.max(1, Math.min(16, cpus().length - 2))

export function poolRunner(size: number): { run: BatchRunner; close: () => Promise<void> } {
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
