/**
 * 메시지 판(보드 액자 아래 종이 판) 두 줄의 상태 전환 — 카드 #215·#216, D-1203-03 '상태 전환' 표. 순수 함수(plate.test.ts).
 *
 * 줄마다 우선순위를 따로 둔다. L1: 실패 > Retry 뒤(Last run) > 목표. L2: 토스트 > 힌트 > 관찰 지시(실패) > 동사, 단 Retry 뒤 첫 손대기 전엔
 * 토스트 > 유지 n개(#299) > 힌트 > 동사(#458, D-1216-02 안 B).
 * 문장 자체는 여기서 만들지 않는다: 목표·동사는 describe.ts(goalBrief·verbBrief), 실패 사실·관찰 지시는 cause.ts, 힌트는 coach.ts가 준다.
 * 예외는 판 상태 문장 하나 — Retry 뒤 '3 moves kept'(keptText, #299·D-1204-03 O4).
 * 판 높이는 상태와 무관하다(SpillHud가 bandOf 높이로 고정, 빈 줄은 visibility:hidden).
 */
import type { Phase } from '../play/controller'
import type { FailCause } from './cause'
import { lastRunText } from './cause'

export type PlateState = 'brief' | 'setup' | 'run' | 'fail' | 'retry' | 'clear'

export interface PlateIn {
  phase: Phase
  /** 지금 판에 놓인 수 */
  moves: number
  /** 이 판에서 실패한 횟수(Retry 뒤 상태 판별) */
  fails: number
  mode: 'play' | 'autoplay' | 'watch'
  goal: string
  verbs: string
  /** 직전(또는 지금) 실패의 원인 — cause.ts CauseLine에서 L1·L2·코드만. 실패 화면은 L1·L2로, Retry 뒤에는 'Last run:'으로 쓴다 */
  fail: { cause: FailCause; text: string; watch: string } | null
  toastText: string | null
  /** 준비 화면: 연 힌트 문장(coach.ts). 실패 화면: 이 실패에서 방금 연 힌트(관찰 지시 대신) */
  hintText: string | null
  /** #299: Retry가 남긴 수 — 그 시도에서 아직 손대지 않았을 때만 n(수·Undo·전부 지우기 뒤 0). 없으면 0 */
  kept?: number
}

export interface PlateLine {
  text: string
  /** last = Retry 뒤 'Last run:' 줄(흐린 톤, 화면 읽기 알림 밖) */
  tone: 'goal' | 'fail' | 'info' | 'last'
}

export interface Plate {
  state: PlateState
  l1: PlateLine | null
  l2: string | null
  /** 실패 화면의 원인 코드(DOM data-cause, #222 캡처 대리가 먼저 읽는다). 그 밖의 상태는 null */
  cause: FailCause | null
  /**
   * #299 Retry 뒤 '놓은 수 n개 유지' 문장(retry 상태·kept > 0일 때만, 그 밖은 null). 기본 자리는 L2(토스트 > 유지 > 힌트 > 동사, #458·D-1216-02).
   * 1줄 띠는 L2를 그리지 않으므로 MessagePlate가 L1 뒤에 ' · 3 moves kept'로 붙인다(우선순위와 무관하게).
   */
  kept: string | null
}

/** #299(D-1204-03 O4): Retry 뒤 '놓은 수 n개 유지' — 낱말은 진행 줄과 같은 move/moves */
export function keptText(n: number): string {
  return `${n} ${n === 1 ? 'move' : 'moves'} kept`
}

/**
 * #458: 준비 화면 힌트가 판 L2에 실제로 있는가 — Retry 뒤 첫 손대기 전엔 유지 n개가 L2를 차지해 null(plateView kept와 같은 조건).
 * 새 HUD의 화면 읽기 알림·hint_shown이 쓴다(힌트가 보이는 순간에 맞춤). 토스트는 잠깐이라 따지지 않는다(그대로)
 */
export function hintOnScreen(i: Pick<PlateIn, 'phase' | 'fails' | 'kept' | 'hintText'>): string | null {
  return i.phase === 'setup' && i.fails > 0 && (i.kept ?? 0) > 0 ? null : i.hintText
}

export function plateView(i: PlateIn): Plate {
  if (i.phase === 'cleared') return { state: 'clear', l1: null, l2: null, cause: null, kept: null }
  if (i.phase === 'failed') {
    const f = i.fail
    return { state: 'fail', l1: f ? { text: f.text, tone: 'fail' } : null, l2: i.toastText ?? i.hintText ?? f?.watch ?? null, cause: f?.cause ?? null, kept: null }
  }
  if (i.phase === 'run' || i.phase === 'paused') {
    const replay = i.mode === 'autoplay' || i.mode === 'watch'
    return { state: 'run', l1: replay ? { text: 'Solution replay', tone: 'info' } : null, l2: i.toastText, cause: null, kept: null }
  }
  // 준비 화면: 첫 수 전(brief) · 설치 중(setup) · 실패 뒤 다시 준비(retry — L1 'Last run: …', 다음 Run에서 사라진다)
  const state: PlateState = i.fails > 0 ? 'retry' : i.moves === 0 ? 'brief' : 'setup'
  const l1: PlateLine = state === 'retry' && i.fail ? { text: lastRunText(i.fail.text), tone: 'last' } : { text: i.goal, tone: 'goal' }
  // Retry 뒤 유지 n개(#299): 그 시도에서 첫 손대기 전까지만. L2는 토스트 > 유지 > 힌트(#458, D-1216-02 안 B) —
  // intro 판은 Retry 뒤 자동 힌트가 늘 있어 유지가 가려졌다. 첫 손대기(수·Undo·전부 지우기)에 kept가 0이 되면 힌트가 저절로 돌아온다
  const kept = state === 'retry' && (i.kept ?? 0) > 0 ? keptText(i.kept ?? 0) : null
  return { state, l1, l2: i.toastText ?? kept ?? i.hintText ?? i.verbs, cause: null, kept }
}
