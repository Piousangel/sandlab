/**
 * 메시지 판(보드 액자 아래 종이 판) 두 줄의 상태 전환 — 카드 #215·#216, D-1203-03 '상태 전환' 표. 순수 함수(plate.test.ts).
 *
 * 줄마다 우선순위를 따로 둔다. L1: 실패 > Retry 뒤(Last run) > 목표. L2: 토스트 > 힌트 > 관찰 지시(실패) / 동사.
 * 문장 자체는 여기서 만들지 않는다: 목표·동사는 describe.ts(goalBrief·verbBrief), 실패 사실·관찰 지시는 cause.ts, 힌트는 coach.ts가 준다.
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
}

export function plateView(i: PlateIn): Plate {
  if (i.phase === 'cleared') return { state: 'clear', l1: null, l2: null, cause: null }
  if (i.phase === 'failed') {
    const f = i.fail
    return { state: 'fail', l1: f ? { text: f.text, tone: 'fail' } : null, l2: i.toastText ?? i.hintText ?? f?.watch ?? null, cause: f?.cause ?? null }
  }
  if (i.phase === 'run' || i.phase === 'paused') {
    const replay = i.mode === 'autoplay' || i.mode === 'watch'
    return { state: 'run', l1: replay ? { text: 'Solution replay', tone: 'info' } : null, l2: i.toastText, cause: null }
  }
  // 준비 화면: 첫 수 전(brief) · 설치 중(setup) · 실패 뒤 다시 준비(retry — L1 'Last run: …', 다음 Run에서 사라진다)
  const state: PlateState = i.fails > 0 ? 'retry' : i.moves === 0 ? 'brief' : 'setup'
  const l1: PlateLine = state === 'retry' && i.fail ? { text: lastRunText(i.fail.text), tone: 'last' } : { text: i.goal, tone: 'goal' }
  return { state, l1, l2: i.toastText ?? i.hintText ?? i.verbs, cause: null }
}
