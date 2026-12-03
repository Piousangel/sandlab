/**
 * 메시지 판(보드 액자 아래 종이 판) 두 줄의 상태 전환 — 카드 #215, D-1203-03 '상태 전환' 표. 순수 함수(plate.test.ts).
 *
 * 줄마다 우선순위를 따로 둔다. L1: 실패 > (Retry 뒤 — #216 자리) > 목표. L2: 토스트 > 힌트 > 동사.
 * 문장 자체는 여기서 만들지 않는다: 목표·동사는 describe.ts(goalBrief·verbBrief), 실패는 cause.ts, 힌트는 coach.ts가 준다.
 * #215는 첫 수 전·설치 중을 채우고, 실패·Retry 뒤 문장 체계(사실/관찰 지시·Last run)는 #216이 이 표의 같은 자리를 바꾼다.
 * 판 높이는 상태와 무관하다(SpillHud가 bandOf 높이로 고정, 빈 줄은 visibility:hidden).
 */
import type { Phase } from '../play/controller'
import type { FailCause } from './cause'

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
  failText: string | null
  /** 실패 원인 코드(cause.ts) — 판 data-cause(#216 최소분, #222 캡처 대리가 화면 글자보다 먼저 읽는다) */
  failCause?: FailCause | null
  toastText: string | null
  hintText: string | null
}

export interface PlateLine {
  text: string
  tone: 'goal' | 'fail' | 'info'
}

export interface Plate {
  state: PlateState
  l1: PlateLine | null
  l2: string | null
  /** 실패 화면의 원인 코드. 그 밖의 상태는 null */
  cause: FailCause | null
}

export function plateView(i: PlateIn): Plate {
  if (i.phase === 'cleared') return { state: 'clear', l1: null, l2: null, cause: null }
  if (i.phase === 'failed') return { state: 'fail', l1: i.failText ? { text: i.failText, tone: 'fail' } : null, l2: i.toastText ?? i.hintText, cause: i.failCause ?? null }
  if (i.phase === 'run' || i.phase === 'paused') {
    const replay = i.mode === 'autoplay' || i.mode === 'watch'
    return { state: 'run', l1: replay ? { text: 'Solution replay', tone: 'info' } : null, l2: i.toastText, cause: null }
  }
  // 준비 화면: 첫 수 전(brief) · 설치 중(setup) · 실패 뒤 다시 준비(retry — #216이 L1을 'Last run: …'으로)
  const state: PlateState = i.fails > 0 ? 'retry' : i.moves === 0 ? 'brief' : 'setup'
  return { state, l1: { text: i.goal, tone: 'goal' }, l2: i.toastText ?? i.hintText ?? i.verbs, cause: null }
}
