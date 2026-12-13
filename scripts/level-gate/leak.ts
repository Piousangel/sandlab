/**
 * 정답 이웃 칸 대각 누수(#281, D-1204-03 O3 ③ · D-1204-06) — 기록 지표(INFO), 관문 아님.
 *
 * Margolus 블록은 액체 셀을 대각으로 옮길 수 있다. 그래서 두 고체 칸이 모서리만 맞댄 자리(대각 틈)로 물이 샌다.
 * 여기서는 시뮬을 한 틱씩 돌리며 '대각 틈으로 새로 들어온 액체 셀'을 센다. 시뮬·판정은 읽기만 한다.
 *
 * 누수 셀 정의(틱 t → t+1, 셀 p):
 *   - p는 t+1에 액체이고 t에는 액체가 아니었다(새로 찼다)
 *   - t에 p의 직교 4이웃 중 액체가 없다(옆·위에서 흘러든 것이 아니다)
 *   - t에 p의 대각 이웃 q가 액체이고, p와 q 사이 두 직교 칸(q.x,p.y)·(p.x,q.y)이 둘 다 고체(static, 빈 칸 아님)다
 *
 * 이웃 계획은 measure.ts·verify.ts와 같다: dev 해의 놓는 수(탭 제외) 하나를 8방향 1타일 옮긴 계획, 합법인 것만.
 * 실행은 verify/evaluate.ts evaluate와 같은 순서(같은 틱 수 적용 → step)라 legal·cleared가 difficulty.json neighbor와 같다.
 */
import type { LevelDef } from '../../src/lib/spill/level/define'
import { parseLevel, type ParsedLevel } from '../../src/lib/spill/level/parse'
import { Attempt, devActions, type PlayAction } from '../../src/lib/spill/play/attempt'
import { fmtPlan } from '../../src/lib/spill/difficulty/measure'
import { shiftAction } from '../../src/lib/spill/verify/candidates'
import { sortActions } from '../../src/lib/spill/verify/evaluate'
import { M, MATS, isLiquid, isStatic } from '../../src/lib/spill/sim/materials'
import { H, W } from '../../src/lib/spill/sim/grid'

const LIQ = Uint8Array.from({ length: 256 }, (_, m) => (m < MATS.length && isLiquid(m) ? 1 : 0))
const SOLID = Uint8Array.from({ length: 256 }, (_, m) => (m < MATS.length && m !== M.empty && isStatic(m) ? 1 : 0))

/** 한 틱 사이 대각 틈으로 새로 들어온 액체 셀 인덱스(순수 함수 — 격자 크기를 받는다) */
export function diagonalLeaks(prev: ArrayLike<number>, cur: ArrayLike<number>, w: number, h: number): number[] {
  const out: number[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x
      if (!LIQ[cur[p]] || LIQ[prev[p]]) continue
      if ((x > 0 && LIQ[prev[p - 1]]) || (x < w - 1 && LIQ[prev[p + 1]]) || (y > 0 && LIQ[prev[p - w]]) || (y < h - 1 && LIQ[prev[p + w]])) continue
      let hit = false
      for (let dy = -1; dy <= 1 && !hit; dy += 2)
        for (let dx = -1; dx <= 1 && !hit; dx += 2) {
          const qx = x + dx, qy = y + dy
          if (qx < 0 || qx >= w || qy < 0 || qy >= h) continue
          if (LIQ[prev[qy * w + qx]] && SOLID[prev[y * w + qx]] && SOLID[prev[qy * w + x]]) hit = true
        }
      if (hit) out.push(p)
    }
  return out
}

export interface LeakRun {
  plan: string
  legal: boolean
  cleared: boolean
  /** play/failure FailReason(실패일 때) */
  reason: string | null
  /** 대각 틈으로 새로 찬 액체 셀 수(같은 셀이 여러 번 새면 여러 번) */
  leakCells: number
  /** 첫 누수 틱(없으면 null) */
  firstLeakTick: number | null
  ticks: number
}

/** evaluate.ts와 같은 순서로 한 계획을 돌리며 대각 누수를 센다 */
export function runWithLeak(level: ParsedLevel, actions: readonly PlayAction[]): LeakRun {
  const a = new Attempt(level)
  const list = sortActions(actions)
  const mat = a.sim.grid.mat
  const prev = new Uint8Array(mat.length)
  let i = 0
  let legal = true
  let leakCells = 0
  let firstLeakTick: number | null = null
  while (a.status === 'live') {
    while (i < list.length && list[i].tick === a.sim.tick) {
      const c = a.apply(list[i])
      i++
      if (!c.ok) { legal = false; break }
    }
    if (!legal) break
    prev.set(mat)
    a.step()
    const n = diagonalLeaks(prev, mat, W, H).length
    if (n) { leakCells += n; firstLeakTick ??= a.sim.tick }
  }
  if (i < list.length) legal = false
  return { plan: fmtPlan(actions), legal, cleared: legal && a.status === 'cleared', reason: legal ? (a.failReason ?? null) : 'illegal', leakCells, firstLeakTick, ticks: a.sim.tick }
}

export interface NeighborLeak {
  dev: LeakRun
  /** 합법 이웃 계획만(measure.ts neighbor.n과 같은 분모) */
  neighbors: LeakRun[]
}

/** 정답 이웃 칸(놓는 수 하나 × 8방향 1타일) 계획을 돌린다 */
export function neighborLeakRuns(def: LevelDef): NeighborLeak {
  const level = parseLevel(def)
  const dev = devActions(level)
  const shifts: PlayAction[][] = []
  dev.forEach((a, i) => {
    if (a.verb === 'trigger') return
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) if (dx || dy) shifts.push(dev.map((b, k) => (k === i ? shiftAction(b, dx, dy) : b)))
  })
  return { dev: runWithLeak(level, dev), neighbors: shifts.map((p) => runWithLeak(level, p)).filter((r) => r.legal) }
}

/** 요약 수치 — JSONL·표에 같은 값이 들어간다 */
export function leakSummary(l: NeighborLeak) {
  const n = l.neighbors.length
  const fails = l.neighbors.filter((r) => !r.cleared)
  const leakFails = fails.filter((r) => r.leakCells > 0)
  const ticks = l.neighbors.map((r) => r.firstLeakTick).filter((t): t is number => t !== null)
  return {
    n,
    clears: n - fails.length,
    fails: fails.length,
    leakFails: leakFails.length,
    /** 정답 이웃 칸 대각 누수 실패율 = 누수가 있었던 실패 / 합법 이웃 */
    leakFailRate: n ? leakFails.length / n : 0,
    leakRuns: l.neighbors.filter((r) => r.leakCells > 0).length,
    leakCells: l.neighbors.reduce((s, r) => s + r.leakCells, 0),
    firstLeakTick: ticks.length ? Math.min(...ticks) : null,
    devLeakCells: l.dev.leakCells,
    devFirstLeakTick: l.dev.firstLeakTick,
  }
}
export type LeakSummary = ReturnType<typeof leakSummary>
