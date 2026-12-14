/**
 * 힌트·해답 재생(Watch) 문 — 카드 #199(#187 최소분, D-1202-06·08). 순수 함수라 화면 없이 시험한다(coach.test.ts).
 *
 * - intro(기존 17판 LEGACY_INTRO, 등급 없는 판): 지금 동작 그대로 — 실패 1회 뒤 준비 화면에 힌트 자동, 실패 3회면 Watch.
 * - mid·hard·finale: 힌트는 플레이어가 버튼으로 연다(pull). 1단(원리 `hint`)은 실패 2회부터, 2단(구역 `hintZone`)은
 *   1단을 연 뒤 실패 4회부터. Watch는 있는 힌트를 **모두** 열고 **그리고** 실패 5회 이상일 때만 — 함정 판에서 '아하' 전에 답이 새지 않게.
 * 연 단계 수는 화면 상태(React)로만 든다 — 새 저장 키 없음.
 */
import type { LevelDef } from '../level/define'
import type { Phase } from '../play/controller'
import { LEGACY_INTRO } from '../difficulty/rules'

/** pull 판: 단계별로 버튼이 열리는 실패 수(1단 원리, 2단 구역) */
export const HINT_AT = [2, 4] as const
/** pull 판: Watch가 열리는 실패 수(힌트를 다 연 뒤) */
export const WATCH_AT = 5
/** intro 판(지금 동작): 자동 힌트·Watch 실패 수 */
export const INTRO_HINT_AT = 1
export const INTRO_WATCH_AT = 3

export interface CoachInput {
  level: LevelDef
  fails: number
  /** 플레이어가 연 힌트 단계 수(0..2) */
  opened: number
  phase: Phase
  mode: 'play' | 'autoplay' | 'watch'
}

export interface CoachView {
  /** 이 판이 pull 판인가(mid 이상) */
  pull: boolean
  /** 진행 줄에 보일 힌트 문장(준비 화면만) */
  hintText: string | null
  /** 지금 열 수 있는 다음 힌트 단계(1|2) — 없으면 null */
  hintButton: { stage: number } | null
  canWatch: boolean
}

export function isPull(level: LevelDef): boolean {
  if ((LEGACY_INTRO as readonly string[]).includes(level.id)) return false
  return level.tier !== undefined && level.tier !== 'intro'
}

/** 판의 힌트 문장들(1단 원리, 2단 구역 — 있는 것만) */
export function hintStages(level: LevelDef): string[] {
  return [level.hint, level.hintZone].filter((h): h is string => !!h)
}

export function coachView(i: CoachInput): CoachView {
  const setup = i.phase === 'setup'
  const hasDev = (i.level.dev?.length ?? 0) > 0
  if (!isPull(i.level)) {
    const hintText = setup && i.fails >= INTRO_HINT_AT && i.level.hint ? i.level.hint : null
    const canWatch = i.mode === 'play' && setup && i.fails >= INTRO_WATCH_AT && hasDev
    return { pull: false, hintText, hintButton: null, canWatch }
  }
  const stages = hintStages(i.level)
  const opened = Math.max(0, Math.min(i.opened, stages.length))
  const play = i.mode === 'play'
  const hintText = setup && opened > 0 ? stages[opened - 1] : null
  const next = opened < stages.length && i.fails >= HINT_AT[opened] ? { stage: opened + 1 } : null
  // #216(D-1203-03): 실패 화면에도 Hint 버튼 — 조건만 setup → setup || failed. 수치(HINT_AT·WATCH_AT·INTRO)·hintText·canWatch는 그대로
  const hintButton = play && (setup || i.phase === 'failed') ? next : null
  const canWatch = play && setup && hasDev && opened >= stages.length && i.fails >= WATCH_AT
  return { pull: true, hintText, hintButton, canWatch }
}
