/**
 * 실패 원인 한 줄 — 카드 #199(#187 최소분, D-1202-06·08). "N targets left" 대신 '왜 졌나'를 말한다.
 *
 * 판정은 **시뮬 밖 관찰자**다: 실패가 확정된 뒤 격자의 재료 수·목표 probe 최댓값(best)·targetsLeft만 읽는다.
 * 시뮬·판정(play/)·반응표는 그대로 — 해시·골든·리플레이 불변. 반응표 이벤트 로깅 없음.
 *
 * 우선순위: 해골 냄비 > 상자 > 닫힌 게이트 > 시간 초과 > 산 소멸 > 나무에 불 안 붙음 > 물 미도달(마른 냄비) > 목표 미충족.
 * `dry`는 마른 목표의 순서(def.targets 인덱스) — 목표 칩을 강조하는 데 쓴다(보드 위 표시 없음).
 */
import type { LevelDef, TargetDef } from '../level/define'
import type { SpillController, PlayState } from '../play/controller'
import type { FailReason } from '../play/failure'
import { parseLevel } from '../level/parse'
import { Sim } from '../sim/sim'
import { M } from '../sim/materials'
import { N, W } from '../sim/grid'
import { failMessage } from './view'
import { formatSecs } from '../play/score'
import { goalNames } from './dock'

export type FailCause = 'other' | 'bad' | 'crate' | 'gates' | 'timeout' | 'acid' | 'spark' | 'dry' | 'short'

/** 계측 코드(challenge_fail의 k). 순서를 바꾸지 않는다 — 새 원인은 끝에 붙인다. */
export const CAUSE_CODES: Record<FailCause, number> = { other: 0, bad: 1, crate: 2, gates: 3, timeout: 4, acid: 5, spark: 6, dry: 7, short: 8 }

export interface CauseLine {
  cause: FailCause
  text: string
  /** 물(재료)이 거의 안 닿은 목표의 def.targets 인덱스 */
  dry: number[]
}

/** 관찰값 — 컨트롤러 없이도 시험할 수 있게 모은다. */
export interface FailObs {
  reason: FailReason | null
  targetsLeft: number
  gatesClosed: number
  targets: readonly { kind: TargetDef['kind']; latched: boolean; best: number; need: number }[]
  /** 이번 시도에 산이 판 위에 있었나(지도 또는 산 떨구기) */
  acidUsed: boolean
  acidLeft: number
  /** 불꽃 판: 시작 대비 나무(wood·plank)가 그대로인가 */
  sparks: boolean
  woodIntact: boolean
  /** 실패가 확정된 틱(해골 문장의 '몇 초 만에' — HUD 시계와 같은 값) */
  tick?: number
  /** 이 판의 탭 게이트 수(def.verbs.trigger) — 해골 문장의 게이트 사실 */
  gates?: number
  /** 놓은 얼음이 실패 순간 물과 한 칸도 맞닿지 않았나(얼음 떨구기 판, 시작 지도에 얼음 없음) — 2-8 넘침 구멍 봉인 같은 '헛수' */
  iceDry?: boolean
}

/** best가 need의 10% 미만이면 '안 닿았다'로 본다(튄 물방울 몇 셀은 닿은 게 아니다 — 1-3 왼쪽만: 오른쪽 4/300). */
const DRY_FRAC = 0.1

/** 목표 이름 — 칩과 같은 위치 명사(dock.ts goalNames, #215): 'the right pot'. 하나면 'the pot'. 문장 틀은 그대로(#216 범위). */
function goalName(def: LevelDef, k: number): string {
  return `the ${goalNames(def)[k].toLowerCase()}`
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function failCause(def: LevelDef, o: FailObs): CauseLine {
  const base = failMessage(o.reason, o.targetsLeft, o.gatesClosed, false)
  const goals = def.targets.map((t, k) => ({ t, k, v: o.targets[k] })).filter((g) => g.t.kind !== 'bad' && g.t.kind !== 'protect' && g.v)
  const open = goals.filter((g) => !g.v.latched)
  const dry = open.filter((g) => g.v.best < g.v.need * DRY_FRAC).map((g) => g.k)
  if (o.reason === 'bad') return { cause: 'bad', text: skullText(def, o, goals) ?? base, dry: [] }
  if (o.reason === 'crate') return { cause: 'crate', text: base, dry: [] }
  if ((o.reason === 'stalled' || o.reason === 'sourcesStopped') && o.gatesClosed > 0) return { cause: 'gates', text: base, dry }
  if (o.reason === 'timeout') return { cause: 'timeout', text: base, dry }
  if (dry.length > 0 && o.acidUsed && o.acidLeft === 0) return { cause: 'acid', text: 'The acid vanished before it broke through', dry }
  if (dry.length > 0 && o.sparks && o.woodIntact) return { cause: 'spark', text: 'The wood never caught fire', dry }
  if (dry.length > 0) {
    const first = def.targets[dry[0]]
    const all = dry.length === goals.length
    const mat = first.kind === 'fill' || first.kind === 'reach' ? first.mat ?? 'water' : null
    if (mat) {
      const pots = goals.length === 2 ? 'either pot' : 'any pot'
      const where = all && goals.length > 1 ? pots : goalName(def, dry[0])
      // 튄 몇 셀이라도 닿았으면 'No'가 아니라 'Almost no'(칩 숫자 4/300과 문장이 어긋나지 않게 — #199 혹평)
      const none = dry.every((k) => (o.targets[k]?.best ?? 0) === 0)
      return { cause: 'dry', text: `${none ? 'No' : 'Almost no'} ${mat} reached ${where}`, dry }
    }
    return { cause: 'dry', text: `${cap(goalName(def, dry[0]))} never caught fire`, dry }
  }
  const short = open[0]
  if (short) {
    const pct = Math.floor((short.v.best / Math.max(1, short.v.need)) * 100)
    const mat = short.t.kind === 'fill' || short.t.kind === 'reach' ? short.t.mat ?? 'water' : 'fire'
    return { cause: 'short', text: `${cap(goalName(def, short.k))} only got ${pct}% of its ${mat}`, dry: [] }
  }
  return { cause: 'other', text: base, dry: [] }
}

/**
 * 해골 실패 문장(#216, D-1203-08) — 함정마다 같은 'It reached the skull pot'이던 것을 보드에서 보이는 사실 셋으로 가른다:
 * 몇 초 만에(HUD 시계) · 게이트 상태(게이트 판) 또는 목표 진행(게이트 없는 판). 방향·좌표·명령형은 쓰지 않는다(D-1203-03 L1 = 사실).
 * 예: 'Water reached the skull pot in 1.6s, before any reached the pot' / '…in 0.5s, after the gate opened'.
 */
function skullText(def: LevelDef, o: FailObs, goals: { t: TargetDef; k: number; v: FailObs['targets'][number] }[]): string | null {
  if (o.tick === undefined) return null
  const bad = def.targets.find((t) => t.kind === 'bad')
  const mat = cap(bad?.mat ?? 'water')
  const head = `${mat} reached the skull pot in ${formatSecs(o.tick)}`
  // 놓은 얼음이 물에 안 닿았다 = 그 수가 물길을 바꾸지 않았다(아무것도 안 둔 것과 같은 실패) — 게이트·목표 사실보다 먼저
  if (o.iceDry) return `${head}; the ice stayed dry`
  const gates = o.gates ?? 0
  if (gates > 0) {
    const shut = Math.min(gates, o.gatesClosed)
    if (shut === 0) return `${head}, after ${gates === 1 ? 'the gate' : gates === 2 ? 'both gates' : 'all gates'} opened`
    if (shut === gates) return `${head}, with ${gates === 1 ? 'the gate' : 'every gate'} still shut`
    return `${head}, with ${shut === 1 ? 'one gate' : `${shut} gates`} still shut`
  }
  const got = goals.filter((g) => g.v.best > 0 || g.v.latched)
  if (got.length === 0) return `${head}, before any reached ${goals.length > 1 ? 'a pot' : 'the pot'}`
  const g = goals.find((x) => !x.v.latched) ?? goals[0]
  const pct = Math.min(100, Math.floor((g.v.best / Math.max(1, g.v.need)) * 100))
  return `${head}, with ${goalName(def, g.k)} at ${pct}%`
}

function count(mat: Uint8Array | Uint16Array, ids: number[]): number {
  let n = 0
  for (let i = 0; i < mat.length; i++) if (ids.includes(mat[i])) n++
  return n
}

const startCounts = new WeakMap<LevelDef, { acid: number; wood: number; ice: number }>()

/** 지도만 올린 시작 격자의 산·나무·얼음 수(판마다 한 번) */
function startOf(def: LevelDef): { acid: number; wood: number; ice: number } {
  let c = startCounts.get(def)
  if (!c) {
    const sim = new Sim()
    sim.load(parseLevel(def))
    c = { acid: count(sim.grid.mat, [M.acid]), wood: count(sim.grid.mat, [M.wood, M.plank]), ice: count(sim.grid.mat, [M.ice]) }
    startCounts.set(def, c)
  }
  return c
}

/** 얼음이 있고, 어느 얼음 칸도 물과 상하좌우로 맞닿지 않았나 */
function iceStayedDry(mat: Uint8Array | Uint16Array): boolean {
  let ice = 0
  for (let i = 0; i < N; i++) {
    if (mat[i] !== M.ice) continue
    ice++
    const x = i % W
    if ((x > 0 && mat[i - 1] === M.water) || (x < W - 1 && mat[i + 1] === M.water) || (i >= W && mat[i - W] === M.water) || (i + W < N && mat[i + W] === M.water)) return false
  }
  return ice > 0
}

/** 실패가 확정된 컨트롤러에서 관찰값을 모은다(읽기만). */
export function observe(ctl: SpillController, def: LevelDef, s: PlayState = ctl.getState()): FailObs {
  const g = ctl.sim.grid.mat
  const start = startOf(def)
  const acts = [...s.setup, ...s.run]
  return {
    reason: s.failReason,
    targetsLeft: s.targetsLeft,
    gatesClosed: s.gatesClosed,
    targets: s.targets,
    acidUsed: start.acid > 0 || acts.some((a) => a.verb === 'drop' && def.verbs?.drop?.kind === 'acid'),
    acidLeft: count(g, [M.acid]),
    sparks: def.verbs?.drop?.kind === 'spark',
    woodIntact: count(g, [M.wood, M.plank]) >= start.wood,
    tick: s.tick,
    gates: def.verbs?.trigger?.length ?? 0,
    iceDry: def.verbs?.drop?.kind === 'ice' && start.ice === 0 && acts.some((a) => a.verb === 'drop') && iceStayedDry(g),
  }
}

export function observeFail(ctl: SpillController, def: LevelDef): CauseLine {
  return failCause(def, observe(ctl, def))
}
