/**
 * 캡처 대리 하네스(#222) — 무결성 재검증. 기록된 대리 입력 이벤트를 화면 없이 같은 컨트롤러로 다시 두고,
 * 같은 수를 `evaluate(level, actions, salt)`로도 돌려 화면 결과(cleared·실패 사유·끝 틱·salt·lh·원인 코드)와 맞춘다.
 *
 * 원인 코드는 재실행 런의 컨트롤러에서 `observeFail`(= failCause)로 계산한다(#216 `data-cause` 전에도 동작).
 * 화면 글자를 정규식으로 긁지 않는다. 화면 원인 문장은 원문 그대로 기록만 한다.
 */
import type { LevelDef, Verb } from '../../../src/lib/spill/level/define'
import { parseLevel } from '../../../src/lib/spill/level/parse'
import type { PlayAction } from '../../../src/lib/spill/play/attempt'
import { SpillController } from '../../../src/lib/spill/play/controller'
import type { FailReason } from '../../../src/lib/spill/play/failure'
import { hitGate, type CssRect } from '../../../src/lib/spill/play/input'
import { evaluate } from '../../../src/lib/spill/verify/evaluate'
import { observeFail, type FailCause } from '../../../src/lib/spill/client/cause'
import { defaultVerb, inputToAction, pngToCss, type PxPoint } from './convert'

/** 대리 한 세션(한 판)의 입력 이벤트 — 하네스가 기록하는 순서 그대로 */
export type InputEvent =
  | { k: 'verb'; verb: Verb }
  | { k: 'place'; at: PxPoint; rect: CssRect }
  | { k: 'drag'; from: PxPoint; to: PxPoint; rect: CssRect }
  | { k: 'undo' }
  | { k: 'clear' }
  | { k: 'run' }
  /** tick = 탭 순간 페이지 컨트롤러의 실제 틱(최소 조건 ①). frameTick·speed는 기록용 */
  | { k: 'tap'; at: PxPoint; rect: CssRect; tick: number; frameTick: number; speed: number }
  | { k: 'retry' }
  | { k: 'watch' }

/** 화면(페이지 컨트롤러)에서 읽은 한 시도의 끝 */
export interface ScreenEnd {
  cleared: boolean
  reason: FailReason | null
  endTick: number
  salt: number
  lh: string
  /** data-cause가 있으면 그 값(src 'data-cause'), 없으면 페이지 컨트롤러 옆 cause 상태(src 'page-state'), 둘 다 없으면 null */
  cause: FailCause | null
  causeSrc: 'data-cause' | 'page-state' | null
  /** 화면 원인 문장 원문(메시지 줄 글자 그대로, 해석하지 않음) */
  causeText: string | null
  actions: PlayAction[]
}

export interface RerunAttempt {
  n: number
  actions: PlayAction[]
  /** 페이지라면 거절됐을 입력(불법 자리 등) */
  rejected: number
  /** 탭 틱이 이미 지났거나 문이 아니라 무시된 탭 */
  missedTaps: number
  cleared: boolean
  reason: FailReason | null
  endTick: number
  salt: number
  lh: string
  cause: FailCause | null
  causeText: string | null
  /** 같은 수를 evaluate로 다시 돌린 결과 */
  evaluate: { cleared: boolean; reason: string | null; ticks: number; legal: boolean }
  /** 이 시도 전에 해답 보기를 눌렀다 — 해답 재생 시도라 재검증하지 않는다(record.ts WATCHED) */
  watched: boolean
}

/** 기록된 이벤트를 화면 없이 다시 둔다. 'run'마다 시도 1개를 낸다. */
export function replaySession(def: LevelDef, events: readonly InputEvent[], salt?: number): RerunAttempt[] {
  const parsed = parseLevel(def)
  const ctl = new SpillController(parsed, { salt, now: () => 0 })
  const trig = def.verbs?.trigger ?? []
  let verb: Verb | null = defaultVerb(def)
  let rejected = 0
  let watched = false
  const out: RerunAttempt[] = []
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    if (e.k === 'verb') { if (e.verb !== 'trigger') verb = e.verb; continue }
    if (e.k === 'place' || e.k === 'drag') {
      if (ctl.phase !== 'setup') continue
      const a = e.k === 'place' ? inputToAction(def, verb, e.at, e.at, e.rect) : inputToAction(def, verb, e.from, e.to, e.rect)
      if (!a || !ctl.act(a).ok) rejected++
      continue
    }
    if (e.k === 'undo') { ctl.undo(); continue }
    if (e.k === 'clear') { ctl.clearAll(); continue }
    if (e.k === 'retry') { ctl.retry(); continue }
    if (e.k === 'watch') { watched = true; ctl.beginWatch(); continue }
    if (e.k !== 'run') continue
    if (!ctl.run()) continue
    const taps: Extract<InputEvent, { k: 'tap' }>[] = []
    for (let j = i + 1; j < events.length && events[j].k !== 'retry' && events[j].k !== 'run'; j++) {
      const t = events[j]
      if (t.k === 'tap') taps.push(t)
    }
    let missed = 0
    const pending = [...taps].sort((a, b) => a.tick - b.tick)
    while (ctl.phase === 'run') {
      while (pending.length > 0 && pending[0].tick <= ctl.sim.tick) {
        const t = pending.shift()!
        if (t.tick !== ctl.sim.tick) { missed++; continue }
        const used = [...ctl.getState().setup, ...ctl.getState().run].filter((a) => a.verb === 'trigger').map((a) => a.arg ?? '')
        const g = hitGate(pngToCss(t.at.x), pngToCss(t.at.y), t.rect, ctl.gates, used)
        if (g && trig.includes(g) && ctl.act({ verb: 'trigger', tx: 0, ty: 0, tx2: 0, ty2: 0, arg: g }).ok) continue
        missed++
      }
      ctl.advance(1)
    }
    missed += pending.length
    const s = ctl.getState()
    const actions = [...s.setup, ...s.run].map((a) => ({ ...a }))
    const ev = evaluate(parsed, actions, salt)
    const fail = s.phase === 'failed' ? observeFail(ctl, def) : null
    out.push({
      n: out.length + 1,
      actions,
      rejected,
      missedTaps: missed,
      cleared: s.phase === 'cleared',
      reason: s.failReason,
      endTick: s.result?.ticks ?? s.tick,
      salt: ctl.sim.salt,
      lh: ctl.lh,
      cause: fail?.cause ?? null,
      causeText: fail?.text ?? null,
      evaluate: { cleared: ev.cleared, reason: ev.reason, ticks: ev.ticks, legal: ev.legal },
      watched,
    })
    rejected = 0
    watched = false
  }
  return out
}

const actKey = (a: PlayAction) => `${a.tick}:${a.verb}:${a.tx},${a.ty}-${a.tx2},${a.ty2}:${a.arg ?? ''}`

export interface Integrity {
  ok: boolean
  /** 어긋난 칸 이름과 값(화면 → 재실행) */
  diffs: string[]
  /** 채점에 쓰는 원인 코드: data-cause가 있으면 그것, 없으면 재실행 failCause(최소 조건 ③) */
  cause: FailCause | null
  causeSrc: 'data-cause' | 'rerun' | null
  /** 화면이 보인 원인 코드(data-cause·페이지 상태)가 재실행 failCause와 다르다 — 하네스가 아니라 UI 원인 문장 쪽 문제(#216)라 무결성에는 넣지 않는다 */
  uiCauseMismatch: string | null
}

/**
 * 최소 조건 ②: cleared·실패 사유·끝 틱이 화면과 같아야 한다(허용 오차 0). salt·lh·수(틱 포함)도 같아야 한다.
 * 재실행 컨트롤러와 evaluate도 서로 같아야 한다. 원인 코드는 무결성과 따로 본다(uiCauseMismatch).
 */
export function compareAttempt(screen: ScreenEnd, re: RerunAttempt): Integrity {
  const d: string[] = []
  const eq = (k: string, a: unknown, b: unknown) => { if (a !== b) d.push(`${k}: ${String(a)} → ${String(b)}`) }
  eq('cleared', screen.cleared, re.cleared)
  eq('reason', screen.reason, re.reason)
  eq('endTick', screen.endTick, re.endTick)
  eq('salt', screen.salt, re.salt)
  eq('lh', screen.lh, re.lh)
  eq('actions', screen.actions.map(actKey).join(' '), re.actions.map(actKey).join(' '))
  eq('evaluate.cleared', re.cleared, re.evaluate.cleared)
  eq('evaluate.reason', re.reason, re.evaluate.reason)
  eq('evaluate.ticks', re.endTick, re.evaluate.ticks)
  const fromData = screen.causeSrc === 'data-cause' && screen.cause !== null
  const cause = fromData ? screen.cause : re.cause
  const uiCauseMismatch = screen.cause !== null && screen.cause !== re.cause ? `화면 ${screen.cause}(${screen.causeSrc}) ≠ failCause ${re.cause}` : null
  return { ok: d.length === 0, diffs: d, cause, causeSrc: cause === null ? null : fromData ? 'data-cause' : 'rerun', uiCauseMismatch }
}
