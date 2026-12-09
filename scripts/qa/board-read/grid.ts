/**
 * 보드 판독 장면의 셀 격자(#337) — SpillController를 시계 없이(now = 0) 틱 단위로 돌린다. 같은 입력 → 같은 격자·해시.
 * 공개 판만 쓴다(1-1·1-2·1-3·2-5). src/** 는 import만 한다.
 *
 * 장면
 * - ready: 레벨 첫 격자(① 빈 공간·흙 비율)
 * - run: 수를 둔 뒤 Run, tick까지(③ 떨어지는 물 조각남). 1-3은 dev 해(마개 둘) — 회의 셀 격자 측정과 같은 입력
 * - fail: 수를 둔 뒤 Run, 실패 틱까지(②). 2-5는 수 없이 Run → 해골 냄비(상자 안 물), 1-3은 왼쪽 마개만 → 한쪽 냄비가 다 가져감(물줄기 경로·끝 프레임 흔적)
 */
import { LEVELS } from '../../../src/lib/spill/levels'
import { SpillController } from '../../../src/lib/spill/play/controller'
import type { ActionInput } from '../../../src/lib/spill/play/input'
import { H, W } from '../../../src/lib/spill/sim/grid'
import { M } from '../../../src/lib/spill/sim/materials'
import type { LevelDef } from '../../../src/lib/spill/level/define'
import { cellShare, fallingMask, fragmentation, medianRun, runs, type Rect } from './metrics'

export { W as GW, H as GH }
/** 회의가 다룬 공개 판만(목록 밖 id는 levelDef가 거부) */
export const PUBLIC_IDS = ['1-1', '1-2', '1-3', '2-5'] as const
export type LevelId = (typeof PUBLIC_IDS)[number]
/** 셀 격자 '외톨이' 경계: 2셀 이하 */
export const SMALL_MAX_CELLS = 2

export function levelDef(id: LevelId): LevelDef {
  if (!PUBLIC_IDS.includes(id)) throw new Error(`공개 판만 잰다: ${id}`)
  const d = (LEVELS as LevelDef[]).find((l) => l.id === id)
  if (!d) throw new Error(`레벨 없음: ${id}`)
  return d
}

/** dev 해 중 tick 0 수(설치 수) — 1-1·1-2·1-3은 모두 tick 0 dig */
export function devMoves(id: LevelId): ActionInput[] {
  return (levelDef(id).dev ?? []).filter((a) => a[0] === 0).map(([, verb, tx, ty, tx2, ty2, arg]) => (arg === undefined ? { verb, tx, ty, tx2, ty2 } : { verb, tx, ty, tx2, ty2, arg }))
}

function controller(id: LevelId, moves: readonly ActionInput[]) {
  const c = new SpillController(levelDef(id), { now: () => 0 })
  for (const m of moves) {
    const r = c.act(m)
    if (!r.ok) throw new Error(`${id} 수 거부: ${JSON.stringify(m)} → ${JSON.stringify(r)}`)
  }
  return c
}

/** 셀 사각형(시뮬) → 셀 Rect */
const cellRect = (r: { x: number; y: number; w: number; h: number }): Rect => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h })

export function readyGrid(id: LevelId): { mat: Uint8Array; hash: string } {
  const c = controller(id, [])
  return { mat: c.sim.grid.mat.slice(), hash: c.sim.hash() }
}

export function runGrid(id: LevelId, moves: readonly ActionInput[], tick: number): { mat: Uint8Array; tick: number; hash: string; phase: string } {
  const c = controller(id, moves)
  c.run()
  c.advance(tick)
  return { mat: c.sim.grid.mat.slice(), tick: c.sim.tick, hash: c.sim.hash(), phase: c.phase }
}

export interface FailGrid {
  mat: Uint8Array
  failTick: number
  hash: string
  /** Run부터 실패까지 한 번이라도 떨어지는 물이었던 셀(물줄기 경로) */
  path: Uint8Array
  /** kind 'bad' 목표(해골 냄비) 셀 사각형 */
  hazards: Rect[]
  cause: string | null
}
export function failGrid(id: LevelId, moves: readonly ActionInput[], maxTicks = 3000): FailGrid {
  const c = controller(id, moves)
  const path = new Uint8Array(W * H)
  c.run()
  for (let t = 0; t < maxTicks && c.phase === 'run'; t++) {
    c.advance(1)
    const f = fallingMask(c.sim.grid.mat, W, H, M.water, M.empty)
    for (let i = 0; i < f.length; i++) path[i] |= f[i]
  }
  if (c.phase !== 'failed') throw new Error(`${id}: ${maxTicks}틱 안에 실패하지 않았다(phase ${c.phase})`)
  return {
    mat: c.sim.grid.mat.slice(),
    failTick: c.sim.tick,
    hash: c.sim.hash(),
    path,
    hazards: c.level.targets.filter((t) => t.kind === 'bad').map(cellRect),
    cause: c.getState().failReason ? JSON.stringify(c.getState().failReason) : null,
  }
}

/** ① 셀 격자 쪽: 빈 칸·흙 칸 비율 */
export const readyCells = (mat: Uint8Array) => ({ emptyCellShare: cellShare(mat, [M.empty]), dirtCellShare: cellShare(mat, [M.dirt]) })

/** ③ 셀 격자 쪽: 떨어지는 물(4-연결) 조각남 */
export function fallingCells(mat: Uint8Array) {
  const f = fallingMask(mat, W, H, M.water, M.empty)
  const fr = fragmentation(f, W, H, { conn: 4, smallMax: SMALL_MAX_CELLS })
  return { fallCells: fr.cells, fallComps: fr.comps, fallSmall: fr.small, fallSmallShare: fr.smallShare, fallLargestShare: fr.largestShare, fallRuns: runs(f, W, H).length, fallMedianRun: medianRun(f, W, H) }
}

/**
 * ② 끝 프레임 흔적을 볼 셀: 물줄기 경로(Run~실패 중 떨어지는 물이었던 셀) 중 준비 격자·끝 격자 모두 빈 칸인 셀.
 * 실패하면 시뮬이 멈추므로(잔광 시뮬은 성공 때만) 끝 격자 = 실패 순간 격자다. 판 흙(마개)·고인 물 자리는 빠진다.
 */
export function traceCells(path: Uint8Array, readyMat: Uint8Array, endMat: Uint8Array): Uint8Array {
  return Uint8Array.from(path, (v, i) => (v && readyMat[i] === M.empty && endMat[i] === M.empty ? 1 : 0))
}

/** 1-3 왼쪽 마개만(실패 원인 검사 cause.test·fail-line-e2e와 같은 수) → 'The left pot took it all' / 'Watch where the stream splits' */
export const LEFT_PLUG_ONLY: ActionInput[] = [{ verb: 'dig', tx: 9, ty: 9, tx2: 9, ty2: 12 }]

/** ② 셀 격자 쪽: 위험 상자 안 물 셀 비율 */
export function waterInRect(mat: Uint8Array, r: Rect): number {
  let n = 0, t = 0
  for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) { t++; if (mat[y * W + x] === M.water) n++ }
  return t ? n / t : 0
}

/** 카드 (a) 장면: 1-1·1-2 틱 60/90/120 + 1-3 Run(틱 192), dev 설치 수 */
export const GRID_SCENES: { id: LevelId; ticks: number[] }[] = [
  { id: '1-1', ticks: [60, 90, 120] },
  { id: '1-2', ticks: [60, 90, 120] },
  { id: '1-3', ticks: [192] },
]
export function gridReport() {
  const rows: Record<string, Record<string, number | string>> = {}
  for (const { id, ticks } of GRID_SCENES) for (const t of ticks) {
    const g = runGrid(id, devMoves(id), t)
    rows[`grid/${id}-t${t}`] = { ...fallingCells(g.mat), hash: g.hash }
  }
  const r = readyGrid('1-3')
  rows['grid/1-3-ready'] = { ...readyCells(r.mat), hash: r.hash }
  const sum = (m: Uint8Array) => m.reduce((a, b) => a + b, 0)
  const f = failGrid('2-5', [])
  rows['grid/2-5-fail'] = { failTick: f.failTick, skullWaterCellShare: waterInRect(f.mat, f.hazards[0]), hash: f.hash }
  const s = failGrid('1-3', LEFT_PLUG_ONLY)
  rows['grid/1-3-split-fail'] = { failTick: s.failTick, pathCells: sum(s.path), traceCells: sum(traceCells(s.path, r.mat, s.mat)), hash: s.hash }
  return rows
}
