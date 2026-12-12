import type { LevelDef, TargetKind } from '../level/define'
import type { ParsedLevel } from '../level/parse'
import type { Sim } from '../sim/sim'
import type { CellRect } from '../sim/sensors'
import { Attempt, asParsed, type PlayAction, type RunResult } from './attempt'
import { MOVE_EPS, WAIT_WINDOW, type FailReason } from './failure'
import { gateBoxes, legalMask, type ActionInput, type Check, type GateBox, type RejectReason } from './input'
import { toReplay, type Replay } from './replay'

export type Phase = 'setup' | 'run' | 'paused' | 'failed' | 'cleared'
export type Speed = 1 | 2 | 4

export const TICK_MS = 1000 / 60
export const MAX_FRAME_MS = 100
export const FRAME_BUDGET_MS = 12
export const CAP_SAMPLE_TICKS = 120
/**
 * #190(D-1202-06): 목표 진전(채움·도달·래치)이 이만큼 없으면 실패 확정까지 **표시만** BOOST_SPEED배로 돌린다.
 * 시뮬 틱·판정 창(FAIL_WINDOW·WAIT_WINDOW·MOVE_EPS)은 그대로 — 같은 틱을 벽시계로 빨리 보여 줄 뿐이라 해시·리플레이 불변.
 * #276(D-1204-03): 이 창은 **첫 진전 뒤에만** 센다. 첫 진전 전의 긴 이동(의도된 대기)은 해답 런에서도 120틱을 넘겨
 * 클리어 런 중간에 4x가 켜졌다(해답 재생 17판 중 13판). 첫 진전이 없는 런은 아래 두 창으로 부스트한다.
 */
export const STALL_BOOST_TICKS = 120
/**
 * #276: 첫 진전 없이 이만큼 지나면 부스트(판정의 대기 창 WAIT_WINDOW = 10초를 그대로 쓴다). 해답 재생의 첫 진전은
 * 늦어도 이보다 이르다 — 새 판이 이를 넘기면 controller.test의 '전 판 해답 재생 부스트 0'이 깨져 알려 준다.
 */
export const FIRST_PROGRESS_BOOST_TICKS = WAIT_WINDOW
/**
 * #276: 격자가 멈춘(진전 없음·이동 < MOVE_EPS·연소 0 — 실패 판정 FAIL_WINDOW가 세는 바로 그 조건) 틱이 이만큼 이어지면
 * 실패 확정 카운트다운으로 보고 부스트한다. 해답 재생의 최장 정지 구간(약 12틱)보다 넉넉히, FAIL_WINDOW(90)보다 짧게.
 * 판정과 독립된 표시용 카운터라 판정 창은 그대로다.
 */
export const QUIET_BOOST_TICKS = 30
export const BOOST_SPEED: Speed = 4
const ACC_TICK = 1000

export interface TargetView {
  id: string
  kind: TargetKind
  latched: boolean
  progress: number
  need: number
  rect: CellRect
  /** 이번 시도 최댓값(probe best, fill·reach·ignite). 표시·원인 판정용 읽기 값 — 판정 자체는 바꾸지 않는다. */
  best: number
}

export interface PlayState {
  phase: Phase
  tick: number
  moves: number
  attempt: number
  fails: number
  speed: Speed
  speedCap: Speed
  capMeasured: boolean
  canUndo: boolean
  targets: readonly TargetView[]
  targetsLeft: number
  gems: readonly boolean[]
  par: { moves: number; secs: number } | null
  failReason: FailReason | null
  result: RunResult | null
  setup: readonly PlayAction[]
  run: readonly PlayAction[]
  ghosts: readonly PlayAction[]
  triggered: readonly string[]
  gatesClosed: number
  watching: boolean
  /** 진전 없음 부스트 중(표시 배속 = min(BOOST_SPEED, speedCap)). speed는 사용자가 고른 값 그대로. */
  boost: boolean
}

export type PlayEvent =
  | { type: 'phase'; phase: Phase; prev: Phase }
  | { type: 'action'; action: PlayAction; moves: number }
  | { type: 'reject'; reason: RejectReason }
  | { type: 'latch'; id: string; tick: number; left: number }
  | { type: 'gem'; index: number; tick: number }
  | { type: 'clear'; result: RunResult }
  | { type: 'fail'; reason: FailReason; result: RunResult }
  | { type: 'speed'; speed: Speed; cap: Speed }

export interface ControllerOptions {
  salt?: number
  now?: () => number
}

const defaultNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

export function capFor(avgMs: number): Speed {
  return avgMs <= 2 ? 4 : avgMs <= 4 ? 2 : 1
}

export class SpillController {
  readonly level: ParsedLevel
  readonly gates: GateBox[]
  private attempt: Attempt
  private now: () => number
  private _phase: Phase = 'setup'
  private setupCount = 0
  private ghosts: PlayAction[] = []
  private scheduled: PlayAction[] = []
  private saved: PlayAction[] | null = null
  private attemptNo = 1
  private fails = 0
  private speed: Speed = 1
  private cap: Speed = 4
  private capMeasured = false
  private sampleTicks = 0
  private sampleMs = 0
  private acc = 0
  /** 이번 시도 마지막 목표 진전 틱. -1 = 아직 진전 없음(#276: 이때는 STALL 창을 세지 않는다). */
  private lastProgress = -1
  /** 연속 정지 틱(진전 없음·이동 < MOVE_EPS·연소 0). 표시 부스트용 — 판정은 FailureDetector가 따로 센다. */
  private quiet = 0
  private result: RunResult | null = null
  private state: PlayState | null = null
  private listeners = new Set<(s: PlayState) => void>()
  private eventListeners = new Set<(e: PlayEvent) => void>()

  constructor(level: LevelDef | ParsedLevel, opts: ControllerOptions = {}) {
    this.level = asParsed(level)
    this.gates = gateBoxes(this.level)
    this.now = opts.now ?? defaultNow
    this.attempt = new Attempt(this.level, opts.salt)
  }

  get sim(): Sim {
    return this.attempt.sim
  }

  get phase(): Phase {
    return this._phase
  }

  get watching(): boolean {
    return this.saved !== null
  }

  get lh(): string {
    return this.attempt.sim.lh
  }

  subscribe(fn: (s: PlayState) => void): () => void {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }

  onEvent(fn: (e: PlayEvent) => void): () => void {
    this.eventListeners.add(fn)
    return () => { this.eventListeners.delete(fn) }
  }

  getState(): PlayState {
    if (!this.state) this.state = this.buildState()
    return this.state
  }

  legalMask(verb: 'dig' | 'drop' | 'line'): Uint8Array {
    return legalMask(this.attempt.sim.grid, verb)
  }

  replay(): Replay {
    return toReplay(this.level, this.attempt.actions)
  }

  act(input: ActionInput): Check {
    const c = this.tryAct(input)
    if (!c.ok) this.emit({ type: 'reject', reason: c.reason })
    this.changed()
    return c
  }

  /**
   * replay = 예약 재생(Watch·자동 재생·기존 리플레이). D-1202-05: 플레이어 입력은 실행·일시정지 중 게이트 탭만 받는다 —
   * 설치형 수(dig·drop·line)는 준비 단계에서만. 솔버 후보가 tick 0만 만들므로 실행 중 설치가 열려 있으면
   * par보다 짧은 해를 `spill:verify`·`spill:difficulty`가 못 본다. 기존 기록 재생은 막지 않는다.
   */
  private tryAct(input: ActionInput, replay = false): Check {
    const p = this._phase
    if (p === 'failed' || p === 'cleared') return { ok: false, reason: 'phase' }
    if (p === 'setup' && input.verb === 'trigger') return { ok: false, reason: 'phase' }
    if (!replay && p !== 'setup' && input.verb !== 'trigger') return { ok: false, reason: 'phase' }
    const c = this.attempt.apply(input)
    if (!c.ok) return c
    if (p === 'setup') this.setupCount++
    const action = this.attempt.actions[this.attempt.actions.length - 1]
    this.emit({ type: 'action', action, moves: this.attempt.actions.length })
    if (action.verb === 'trigger' && this.speed !== 1) {
      this.speed = 1
      this.emit({ type: 'speed', speed: 1, cap: this.cap })
    }
    return c
  }

  undo(): boolean {
    if (this._phase !== 'setup' || this.setupCount === 0) return false
    const keep = this.attempt.actions.slice(0, this.setupCount - 1)
    this.rebuild(keep)
    this.changed()
    return true
  }

  run(): boolean {
    if (this._phase !== 'setup') return false
    this.acc = 0
    this.setPhase('run')
    this.changed()
    return true
  }

  pause(): boolean {
    if (this._phase !== 'run') return false
    this.setPhase('paused')
    this.changed()
    return true
  }

  resume(): boolean {
    if (this._phase !== 'paused') return false
    this.acc = 0
    this.setPhase('run')
    this.changed()
    return true
  }

  togglePause(): boolean {
    return this._phase === 'run' ? this.pause() : this.resume()
  }

  retry(): void {
    if (this._phase === 'setup') return
    if (this.saved) {
      const keep = this.saved
      this.saved = null
      this.ghosts = []
      this.scheduled = []
      this.attemptNo++
      this.rebuild(keep)
      this.setPhase('setup')
      this.changed()
      return
    }
    const actions = this.attempt.actions
    this.ghosts = actions.slice(this.setupCount)
    this.scheduled = []
    this.attemptNo++
    this.rebuild(actions.slice(0, this.setupCount))
    this.setPhase('setup')
    this.changed()
  }

  beginWatch(): void {
    if (!this.saved) this.saved = this.attempt.actions.slice(0, this.setupCount)
    this.ghosts = []
    this.scheduled = []
    if (this._phase !== 'setup') this.attemptNo++
    this.rebuild([])
    this.setPhase('setup')
    this.changed()
  }

  clearAll(): void {
    this.saved = null
    this.ghosts = []
    this.scheduled = []
    if (this._phase !== 'setup') this.attemptNo++
    this.rebuild([])
    this.setPhase('setup')
    this.changed()
  }

  schedule(actions: readonly PlayAction[]): void {
    this.scheduled = [...this.scheduled, ...actions].sort((a, b) => a.tick - b.tick)
  }

  setSpeed(s: Speed): Speed {
    const next = (s > this.cap ? this.cap : s) as Speed
    if (next !== this.speed) {
      this.speed = next
      this.emit({ type: 'speed', speed: next, cap: this.cap })
      this.changed()
    }
    return this.speed
  }

  frame(dtMs: number): number {
    if (this._phase !== 'run') return 0
    const dt = dtMs > MAX_FRAME_MS ? MAX_FRAME_MS : dtMs < 0 ? 0 : dtMs
    this.acc += dt * 60 * this.shownSpeed()
    const start = this.now()
    let n = 0
    while (this.acc >= ACC_TICK && this._phase === 'run') {
      this.tickOnce()
      this.acc -= ACC_TICK
      n++
      if (this.now() - start > FRAME_BUDGET_MS) { this.acc = 0; break }
    }
    if (this._phase !== 'run') this.acc = 0
    if (n > 0) this.changed()
    return n
  }

  advance(ticks: number): number {
    let n = 0
    while (n < ticks && this._phase === 'run') {
      this.tickOnce()
      n++
    }
    if (n > 0) this.changed()
    return n
  }

  /**
   * 닫힌 게이트가 남아 있으면 부스트하지 않는다 — 플레이어가 문을 탭할 시간을 줄이지 않게. cap(기기 성능)을 넘지 않는다.
   * #276: (첫 진전 뒤 STALL_BOOST_TICKS 진전 없음) · (첫 진전 없이 FIRST_PROGRESS_BOOST_TICKS) · (QUIET_BOOST_TICKS 연속 정지) 중 하나.
   */
  private boosting(): boolean {
    const a = this.attempt
    if (this._phase !== 'run' || this.cap <= this.speed || a.gatesClosed !== 0) return false
    if (this.quiet >= QUIET_BOOST_TICKS) return true
    if (this.lastProgress < 0) return a.sim.tick >= FIRST_PROGRESS_BOOST_TICKS
    return a.sim.tick - this.lastProgress >= STALL_BOOST_TICKS
  }

  private shownSpeed(): Speed {
    return this.boosting() ? (BOOST_SPEED > this.cap ? this.cap : BOOST_SPEED) : this.speed
  }

  private tickOnce(): void {
    const a = this.attempt
    while (this.scheduled.length > 0 && this.scheduled[0].tick <= a.sim.tick) {
      const s = this.scheduled.shift()!
      if (s.tick !== a.sim.tick) continue
      const c = this.tryAct(s, true)
      if (!c.ok) this.emit({ type: 'reject', reason: c.reason })
    }
    const measure = !this.capMeasured
    const t0 = measure ? this.now() : 0
    const u = a.step()
    // 격자가 한 틱 움직였으니 캐시한 상태는 낡았다 — 이 틱의 이벤트(fail·clear·latch) 안에서 getState()가 새 상태를 읽게(#216:
    // 'fail' 안의 observeFail이 이전 틱 상태(failReason null)를 읽어 게이트 판 원인이 dry로 나왔다). 시뮬·판정은 그대로.
    this.state = null
    if (measure) this.sample(this.now() - t0)
    const tick = a.sim.tick
    const left = a.judge.left
    const progressed = u.progressed || u.latched.length > 0
    if (progressed) this.lastProgress = tick
    this.quiet = !progressed && a.sim.lastMoved < MOVE_EPS && a.sim.lastBurning === 0 ? this.quiet + 1 : 0
    for (const id of u.latched) this.emit({ type: 'latch', id, tick, left })
    for (const index of u.gems) this.emit({ type: 'gem', index, tick })
    if (a.status === 'cleared') {
      this.result = a.result()
      this.setPhase('cleared')
      this.emit({ type: 'clear', result: this.result })
    } else if (a.status === 'failed') {
      this.result = a.result()
      this.fails++
      this.setPhase('failed')
      this.emit({ type: 'fail', reason: a.failReason!, result: this.result })
    }
  }

  private sample(ms: number): void {
    this.sampleTicks++
    this.sampleMs += ms
    if (this.sampleTicks < CAP_SAMPLE_TICKS) return
    this.capMeasured = true
    this.cap = capFor(this.sampleMs / this.sampleTicks)
    if (this.speed > this.cap) this.speed = this.cap
    this.emit({ type: 'speed', speed: this.speed, cap: this.cap })
  }

  private rebuild(setup: readonly PlayAction[]): void {
    const a = this.attempt
    a.reset()
    for (const s of setup) {
      const c = a.apply(s)
      if (!c.ok) throw new Error(`setup action no longer legal: ${c.reason}`)
    }
    this.setupCount = setup.length
    this.result = null
    this.acc = 0
    this.lastProgress = -1
    this.quiet = 0
    // #190: 배속은 Retry·Clear all 사이에 유지(옛 M7의 1x 복귀 폐기) — cap은 setSpeed·sample이 이미 지킨다
  }

  private setPhase(p: Phase): void {
    const prev = this._phase
    if (prev === p) return
    this._phase = p
    this.emit({ type: 'phase', phase: p, prev })
  }

  private emit(e: PlayEvent): void {
    for (const fn of this.eventListeners) fn(e)
  }

  private changed(): void {
    this.state = null
    if (this.listeners.size === 0) return
    const s = this.getState()
    for (const fn of this.listeners) fn(s)
  }

  private buildState(): PlayState {
    const a = this.attempt
    const j = a.judge
    const actions = a.actions
    return {
      phase: this._phase,
      tick: a.sim.tick,
      moves: actions.length,
      attempt: this.attemptNo,
      fails: this.fails,
      speed: this.speed,
      speedCap: this.cap,
      capMeasured: this.capMeasured,
      canUndo: this._phase === 'setup' && this.setupCount > 0,
      targets: j.targets.map((t, k) => ({ id: t.id, kind: t.kind, latched: t.latched, progress: t.progress, need: t.need, rect: t.rect, best: j.bestOf(k) })),
      targetsLeft: j.left,
      gems: j.gems.slice(),
      par: this.level.def.par ?? null,
      failReason: a.failReason,
      result: this.result,
      setup: actions.slice(0, this.setupCount),
      run: actions.slice(this.setupCount),
      ghosts: this.ghosts,
      triggered: a.triggered.slice(),
      gatesClosed: a.gatesClosed,
      watching: this.saved !== null,
      boost: this.boosting(),
    }
  }
}
