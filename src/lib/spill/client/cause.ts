/**
 * 실패 원인 — 카드 #199(#187 최소분, D-1202-06·08) → #216(D-1203-03·05)에서 넓혔다. "N targets left" 대신 '왜 졌나'를 말한다.
 *
 * 판정은 **시뮬 밖 관찰자**다: 실패가 확정된 뒤 격자의 재료 수·목표 probe 최댓값(best)·targetsLeft·spout 잔량만 읽는다.
 * 시뮬·판정(play/)·반응표는 그대로 — 해시·골든·리플레이 불변. 반응표 이벤트 로깅 없음.
 *
 * 문장은 두 줄이다(D-1203-03 문구 원칙):
 *  - L1(`text`) = 보드에서 눈으로 확인할 수 있는 **사실**. 판의 목표 이름(위치 명사)·재료·퍼센트를 쓸 수 있다.
 *  - L2(`watch`) = 원인별 **고정 관찰 지시**("Watch …"). 판 고유 단어·좌표·방향·숫자 금지(cause.test.ts 금지어 단언).
 *
 * 우선순위(#216·#208): bad(산 소멸 > 닫힌 게이트 > 산 고임 > 그 밖) > crate > acid(물/돌) > spark > gates > timeout > dry-split > dry > short > other.
 *  - D-1203-03 초안은 gates를 dry·short 뒤에 두었지만, 그 이유(2-8 T2가 gates로 잡힘)는 '닫힌 게이트 옆에 목표의 물이 있을 때만'
 *    조건(gateWetOf)으로 이미 풀린다. 게이트 판 미탭 실패(1-5)는 냄비가 마르므로 gates를 dry 뒤에 두면 다시 dry가 된다(#216 코멘트 ①과 충돌).
 *  - timeout(시뮬 HARD_CAP)은 아직 흐르는 중에 끊긴 것이라 '마름·모자람' 스냅숏보다 먼저 본다.
 *  - 산 고임(bad-pool, #208 2-9): 산이 살아서 시작 칸 밖으로 나왔는데 돌을 한 칸도 못 먹었다 — 막다른 구덩이에 고였다.
 *    산 소멸(bad-acid)·닫힌 게이트(bad-gate)가 먼저다. 돌이 조금이라도 닳았으면(2-8 T2+탭 0, 2-9 늦은 탭) 그대로 bad.
 * `dry`는 마른 목표의 순서(def.targets 인덱스) — 목표 칩을 강조하는 데 쓴다(보드 위 표시 없음).
 */
import type { LevelDef, TargetDef } from '../level/define'
import type { SpillController, PlayState } from '../play/controller'
import type { FailReason } from '../play/failure'
import type { GateBox } from '../play/input'
import { parseLevel } from '../level/parse'
import { Sim } from '../sim/sim'
import { M } from '../sim/materials'
import { H, TILE, W } from '../sim/grid'
import { goalNames } from './dock'

/** 'acid'(5)는 #199 계측 코드라 남겨 두지만 #216부터 만들지 않는다(acid-water·acid-stone으로 나뉨). */
export type FailCause =
  | 'other' | 'bad' | 'crate' | 'gates' | 'timeout' | 'acid' | 'spark' | 'dry' | 'short'
  | 'acid-water' | 'acid-stone' | 'dry-split' | 'bad-acid' | 'bad-gate' | 'bad-pool'

/** 계측 코드(challenge_fail의 k). 순서를 바꾸지 않는다 — 새 원인은 끝에 붙인다. */
export const CAUSE_CODES: Record<FailCause, number> = {
  other: 0, bad: 1, crate: 2, gates: 3, timeout: 4, acid: 5, spark: 6, dry: 7, short: 8,
  'acid-water': 9, 'acid-stone': 10, 'dry-split': 11, 'bad-acid': 12, 'bad-gate': 13, 'bad-pool': 14,
}

/** 지금 만드는 원인(레거시 'acid' 제외) */
export const LIVE_CAUSES = (Object.keys(CAUSE_CODES) as FailCause[]).filter((c) => c !== 'acid')

/** L2 — 원인별 고정 관찰 지시. 판 고유 단어·방향·숫자·행동 명령 금지(행동은 힌트 게이트 뒤에서만, D-1203-03). */
export const WATCH: Record<FailCause, string> = {
  bad: 'Watch which way it spilled',
  'bad-acid': 'Watch what the acid meets',
  'bad-gate': 'Watch the gate as it fills',
  'bad-pool': 'Watch where the acid settles',
  crate: 'Watch what hit it',
  'acid-water': 'Watch where they meet',
  // 초안 'how much stone is left'는 금지어 left에 걸린다(방향 단어와 같은 철자) — remains로
  'acid-stone': 'Watch how much stone remains',
  acid: 'Watch what the acid meets',
  spark: 'Watch where the flame went',
  gates: 'Watch when the water arrives',
  timeout: 'Watch where the water stalls',
  'dry-split': 'Watch where the stream splits',
  dry: 'Watch where the water went',
  short: 'Watch where the rest went',
  other: 'Watch what blocks it',
}

export interface CauseLine {
  cause: FailCause
  /** L1 — 사실 한 줄 */
  text: string
  /** L2 — 고정 관찰 지시 */
  watch: string
  /** 물(재료)이 거의 안 닿은 목표의 def.targets 인덱스 */
  dry: number[]
}

/** 관찰값 — 컨트롤러 없이도 시험할 수 있게 모은다. */
export interface FailObs {
  reason: FailReason | null
  targetsLeft: number
  gatesClosed: number
  targets: readonly { kind: TargetDef['kind']; latched: boolean; best: number; need: number; progress?: number }[]
  /** 이번 시도에 산이 판 위에 있었나(지도 또는 산 떨구기) */
  acidUsed: boolean
  acidLeft: number
  /** 이번 시도에 판에 있었던 산 셀 수(지도 + 떨군 칸) */
  acidTotal?: number
  /** 사라진 물 = (시작 물 + spout 방출) − 남은 물. 산·물 반응(둘 다 증기)이 물을 먹는다 */
  waterLost?: number
  /** 불꽃 판: 시작 대비 나무(wood·plank)가 그대로인가 */
  sparks: boolean
  woodIntact: boolean
  /** 닫힌(탭 가능한, 아직 안 연) 게이트의 4이웃에 목표가 기다리는 재료(보통 물)가 있다 — gateWetOf */
  gateWet?: boolean
  /** 산이 살아서 시작 칸 밖에 있고(지도 산이 나왔거나 떨군 산), 시작 돌이 한 칸도 줄지 않았다 — 고여서 돌에 못 닿았다(#208) */
  acidPooled?: boolean
}

/** best가 need의 10% 미만이면 '안 닿았다'로 본다(튄 물방울 몇 셀은 닿은 게 아니다 — 1-3 왼쪽만: 오른쪽 4/300). */
const DRY_FRAC = 0.1
/**
 * 산 소멸 두 갈래(acid-water / acid-stone)의 문턱 — 사라진 물 ≥ 산 총량 × ACID_WATER_K면 '물을 만나 증기로', 아니면 '돌에서 닳음'.
 * 산·물 반응은 산 1칸 + 물 1칸을 함께 지운다(react.ts). 돌을 갉을 때는 25% 확률로 산만 닳는다.
 * 실측(픽스처, cause.test.ts): 2-6 모든 낙하 16/16 · 2-7 x22·x25·x28·x31·x34 10~15/16 · 2-8 늦은 탭(300) 96/96·탭 120 70/96 → 물,
 * 2-8 우물 위 얼음+탭 0: 47/96(돌 256→37, 마개를 거의 다 갉음) → 돌. 반(0.5)이 두 무리 사이다.
 */
export const ACID_WATER_K = 0.5

/** 목표 이름 — 칩과 같은 위치 명사(dock.ts goalNames, #215): 'the right pot'. 하나면 'the pot'. */
function goalName(def: LevelDef, k: number): string {
  return `the ${goalNames(def)[k].toLowerCase()}`
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function line(cause: FailCause, text: string, dry: number[] = []): CauseLine {
  return { cause, text, watch: WATCH[cause], dry }
}

export function failCause(def: LevelDef, o: FailObs): CauseLine {
  const goals = def.targets.map((t, k) => ({ t, k, v: o.targets[k] })).filter((g) => g.t.kind !== 'bad' && g.t.kind !== 'protect' && g.v)
  const open = goals.filter((g) => !g.v.latched)
  const dry = open.filter((g) => g.v.best < g.v.need * DRY_FRAC).map((g) => g.k)
  const acidGone = o.acidUsed && o.acidLeft === 0
  const acidWater = (o.waterLost ?? 0) >= (o.acidTotal ?? 0) * ACID_WATER_K
  const skullMat = def.targets.find((t) => t.kind === 'bad')?.mat ?? 'water'

  if (o.reason === 'bad') {
    // 해골 냄비 — 무엇이 물을 그리로 보냈나(2-8 함정별로 다른 문장·코드, #216 코멘트 ③)
    if (acidGone) return line('bad-acid', 'Acid gone · skull pot hit')
    if (o.gateWet && o.gatesClosed > 0) return line('bad-gate', `${o.gatesClosed === 1 ? 'Gate' : 'Gates'} shut · skull pot hit`)
    if (o.acidPooled && o.acidLeft > 0) return line('bad-pool', 'Acid pooled · skull pot hit')
    return line('bad', `${cap(skullMat)} hit the skull pot`)
  }
  if (o.reason === 'crate') return line('crate', 'The crate broke')
  if (dry.length > 0 && acidGone) return acidWater ? line('acid-water', 'The acid washed away', dry) : line('acid-stone', 'The acid wore out on stone', dry)
  if (dry.length > 0 && o.sparks && o.woodIntact) return line('spark', 'The wood never caught fire', dry)
  if ((o.reason === 'stalled' || o.reason === 'sourcesStopped') && o.gatesClosed > 0 && o.gateWet)
    return line('gates', `The ${o.gatesClosed === 1 ? 'gate' : 'gates'} stayed shut`, dry)
  if (o.reason === 'timeout') return line('timeout', `Out of time · ${o.targetsLeft} ${o.targetsLeft === 1 ? 'goal' : 'goals'} left`, dry)
  if (dry.length > 0) {
    const first = def.targets[dry[0]]
    // 한 목표는 찼고 다른 목표가 말랐다 — 한쪽이 다 가져갔다(1-3 왼쪽 마개만, D-1203-03 dry-split)
    const full = goals.filter((g) => g.v.latched)
    if (full.length === 1 && goals.length > 1 && first.kind === 'fill') return line('dry-split', `${cap(goalName(def, full[0].k))} took it all`, dry)
    // 튄 몇 셀이라도 닿았으면 '비었다'가 아니라 '조금'(칩 숫자 4/300과 문장이 어긋나지 않게 — #199 혹평)
    const none = dry.every((k) => (o.targets[k]?.best ?? 0) === 0)
    const all = dry.length === goals.length && goals.length > 1
    // 'stayed empty'는 리눅스 CI 글꼴에서 375 판을 5px 넘었다('The middle pot stayed empty' 241/236, #250 ui-e2e) — 'got nothing'
    if (first.kind === 'fill') {
      const who = all ? (goals.length === 2 ? 'Both pots' : 'All pots') : cap(goalName(def, dry[0]))
      return line('dry', `${who} ${none ? 'got nothing' : 'got a trickle'}`, dry)
    }
    if (first.kind === 'reach') return line('dry', `${cap(first.mat ?? 'water')} never reached ${goalName(def, dry[0])}`, dry)
    return line('dry', `${cap(goalName(def, dry[0]))} never lit`, dry)
  }
  const short = open[0]
  if (short) {
    const pct = Math.min(99, Math.floor((short.v.best / Math.max(1, short.v.need)) * 100))
    return line('short', `${cap(goalName(def, short.k))} got only ${pct}%`)
  }
  return line('other', 'The flow stopped moving')
}

/** Retry 뒤 L1(D-1203-03 상태 표): 직전 원인 사실을 흐린 톤으로. 375 폭에 맞게 머리 'The '는 뺀다. */
export function lastRunText(text: string): string {
  return `Last run: ${text.replace(/^The /, '').replace(/^./, (c) => c.toLowerCase())}`
}

/**
 * 판 하나가 낼 수 있는 원인 문장 전부(L1·Retry 뒤 L1·L2) — 글자 수·잘림 단언(cause.test.ts, #216 e2e 375 실측)의 입력.
 * 관찰값을 원인마다 하나씩 꾸며 failCause를 그대로 부른다(문장을 따로 쓰지 않는다).
 */
export function causeSamples(def: LevelDef): CauseLine[] {
  const base = def.targets.map((t) => ({ kind: t.kind, latched: false, best: 0, need: Math.max(1, t.need ?? 1), progress: 0 }))
  const ob = (over: Partial<FailObs>, ts = base): FailObs => ({
    reason: 'stalled', targetsLeft: 2, gatesClosed: 0, targets: ts, acidUsed: false, acidLeft: 0, sparks: false, woodIntact: true, gateWet: false, ...over,
  })
  const goals = def.targets.map((t, k) => ({ t, k })).filter((g) => g.t.kind !== 'bad' && g.t.kind !== 'protect')
  const out: FailObs[] = [
    ob({ reason: 'bad' }), ob({ reason: 'bad', acidUsed: true }), ob({ reason: 'bad', gatesClosed: 1, gateWet: true }), ob({ reason: 'bad', gatesClosed: 2, gateWet: true }),
    ob({ reason: 'bad', acidUsed: true, acidLeft: 8, acidPooled: true }),
    ob({ reason: 'crate' }), ob({ acidUsed: true, acidTotal: 16, waterLost: 16 }), ob({ acidUsed: true, acidTotal: 16, waterLost: 0 }),
    ob({ sparks: true }), ob({ gatesClosed: 1, gateWet: true }), ob({ gatesClosed: 2, gateWet: true }),
    ob({ reason: 'timeout', targetsLeft: 1 }), ob({ reason: 'timeout', targetsLeft: 3 }), ob({}),
    ob({}, base.map((v) => ({ ...v, best: 1 }))),
    ob({}, base.map((v) => ({ ...v, best: v.need }))),
  ]
  for (const g of goals) {
    const one = (v: (typeof base)[number], k: number, b: number) => (k === g.k ? { ...v, best: b } : { ...v, latched: true, best: v.need, progress: v.need })
    out.push(ob({}, base.map((v, k) => one(v, k, 0))), ob({}, base.map((v, k) => one(v, k, 1))), ob({}, base.map((v, k) => one(v, k, Math.floor(v.need * 0.99)))))
    out.push(ob({}, base.map((v, k) => (k === g.k ? { ...v, latched: true, best: v.need } : v))))
  }
  const seen = new Set<string>()
  return out.map((o) => failCause(def, o)).filter((c) => (seen.has(c.text) ? false : (seen.add(c.text), true)))
}

function count(mat: Uint8Array | Uint16Array, ids: number[]): number {
  let n = 0
  for (let i = 0; i < mat.length; i++) if (ids.includes(mat[i])) n++
  return n
}

interface Start {
  acid: number
  wood: number
  water: number
  stone: number
  /** 시작 격자에서 산이 있던 칸 */
  acidAt: Uint8Array
}

const startCounts = new WeakMap<LevelDef, Start>()

/** 지도만 올린 시작 격자의 산·나무·물 수(판마다 한 번) */
function startOf(def: LevelDef): Start {
  let c = startCounts.get(def)
  if (!c) {
    const sim = new Sim()
    sim.load(parseLevel(def))
    const g = sim.grid.mat
    c = { acid: count(g, [M.acid]), wood: count(g, [M.wood, M.plank]), water: count(g, [M.water]), stone: count(g, [M.stone]), acidAt: Uint8Array.from(g, (m) => (m === M.acid ? 1 : 0)) }
    startCounts.set(def, c)
  }
  return c
}

/**
 * 닫힌 게이트 상자의 4이웃(상자 밖 둘레)에 **목표가 기다리는 재료**(fill·reach 목표의 mat — 보통 물)가 와 있나.
 * 게이트를 열면 결과가 달라지는 경우만 gates로 탓한다(D-1203-01·03). 게이트 뒤에 처음부터 고여 있던 산(2-8)처럼
 * 목표와 무관한 재료는 세지 않는다 — 1-5처럼 목표의 물이 게이트에 막혀 있으면 센다.
 */
export function gateWetOf(mat: Uint8Array | Uint16Array, boxes: readonly GateBox[], closed: readonly string[], want: ReadonlySet<number>): boolean {
  const wet = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && want.has(mat[y * W + x])
  for (const b of boxes) {
    if (b.w === 0 || !closed.includes(b.name)) continue
    for (let x = b.x; x < b.x + b.w; x++) if (wet(x, b.y - 1) || wet(x, b.y + b.h)) return true
    for (let y = b.y; y < b.y + b.h; y++) if (wet(b.x - 1, y) || wet(b.x + b.w, y)) return true
  }
  return false
}

/** 목표가 기다리는 재료(fill·reach의 mat, 기본 물) */
function goalMats(def: LevelDef): Set<number> {
  const out = new Set<number>()
  for (const t of def.targets) if (t.kind === 'fill' || t.kind === 'reach') out.add(M[(t.mat ?? 'water') as keyof typeof M] ?? M.water)
  return out
}

/** 실패가 확정된 컨트롤러에서 관찰값을 모은다(읽기만). */
export function observe(ctl: SpillController, def: LevelDef, s: PlayState = ctl.getState()): FailObs {
  const sim = ctl.sim
  const g = sim.grid.mat
  const start = startOf(def)
  const acts = [...s.setup, ...s.run]
  const acidDrops = def.verbs?.drop?.kind === 'acid' ? acts.filter((a) => a.verb === 'drop').length : 0
  let emitted = 0
  ctl.level.spouts.forEach((sp, k) => {
    if (sp.mat === M.water) emitted += sp.total - sim.spoutRemaining(k)
  })
  const trig = def.verbs?.trigger ?? []
  const closed = trig.filter((name) => !s.triggered.includes(name))
  let acidOut = 0
  for (let i = 0; i < g.length; i++) if (g[i] === M.acid && !start.acidAt[i]) acidOut++
  return {
    reason: s.failReason,
    targetsLeft: s.targetsLeft,
    gatesClosed: s.gatesClosed,
    targets: s.targets,
    acidUsed: start.acid > 0 || acidDrops > 0,
    acidLeft: count(g, [M.acid]),
    acidTotal: start.acid + acidDrops * TILE * TILE,
    waterLost: start.water + emitted - count(g, [M.water]),
    sparks: def.verbs?.drop?.kind === 'spark',
    woodIntact: count(g, [M.wood, M.plank]) >= start.wood,
    gateWet: gateWetOf(g, ctl.gates, closed, goalMats(def)),
    acidPooled: acidOut > 0 && start.stone > 0 && count(g, [M.stone]) >= start.stone,
  }
}

export function observeFail(ctl: SpillController, def: LevelDef): CauseLine {
  return failCause(def, observe(ctl, def))
}
