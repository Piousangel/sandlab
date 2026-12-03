/**
 * 설명 패널(LevelAside·DailyAside·SEO 본문)의 힌트·stuck 문 — 카드 #187 ②(D-1202-13).
 *
 * 패널은 서버가 그리는 SpillPlayer의 children이라 실패 횟수를 모른다. SpillPlayer가 이 컨텍스트로 코치 상태를 내려 주고,
 * 패널 안 작은 클라이언트 조각(ui-next/play/AsideGate)이 문을 연다. 문 수치는 진행 줄 Hint와 같다(coach.ts HINT_AT):
 * - mid 이상(pull 판): 레벨 힌트 `<details>`는 실패 2회부터(또는 진행 줄에서 1단을 연 뒤), 'If you are stuck'은 실패 4회부터.
 * - intro 판·컨텍스트 없음(다른 화면·테스트): 지금 그대로 연다.
 * 닫힌 동안 문장은 `hidden` 안에 남는다 — 서버 HTML 단어 수(check:thin·색인)는 그대로, 화면 글자는 0.
 */
import { createContext } from 'react'
import { HINT_AT } from './coach'

export interface CoachGate {
  pull: boolean
  fails: number
  /** 플레이어가 연 힌트 단계 수(진행 줄 Hint와 공유) */
  opened: number
  /** 힌트 1단을 열었다고 알린다(진행 줄과 같은 길 — hint_open 이벤트·Watch 문 계산) */
  openHint(stage: number): void
}

export const CoachGateContext = createContext<CoachGate | null>(null)

export type GateKind = 'hint' | 'stuck'

/** 실패 몇 회에 열리나(pull 판) */
export const ASIDE_GATE_AT: Record<GateKind, number> = { hint: HINT_AT[0], stuck: HINT_AT[1] }

export function asideOpen(kind: GateKind, g: CoachGate | null): boolean {
  if (!g || !g.pull) return true
  if (kind === 'hint') return g.fails >= ASIDE_GATE_AT.hint || g.opened >= 1
  return g.fails >= ASIDE_GATE_AT.stuck
}

export function lockedNote(kind: GateKind, fails: number): string {
  const left = Math.max(1, ASIDE_GATE_AT[kind] - fails)
  const runs = `${left} more failed ${left === 1 ? 'run' : 'runs'}`
  return kind === 'hint' ? `Hint unlocks after ${runs}. Try your own idea first.` : `Stuck notes unlock after ${runs}.`
}
