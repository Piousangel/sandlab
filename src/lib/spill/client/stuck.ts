/**
 * 막힘 계측 3종(D-1202-03 '반드시 깬다' 장치, #185) — 기존 /api/track 방식 그대로(ref = 레벨 id, value = 작은 정수).
 * 개인정보·새 저장 키 없음. 워커 화이트리스트는 worker/track.ts CHALLENGE.
 *
 * - `challenge_fail`(ref 레벨 id, value = 실패 사유 코드 FAIL_CODES): 플레이 모드에서 실행이 실패로 끝날 때.
 * - `hint_open`(ref 레벨 id, value = 힌트 단계, 지금은 1단 하나): 힌트 `<details>`를 열 때. #187의 2단 힌트가 같은 이름을 쓴다.
 * - `guide_open`(ref 레벨 id): 레벨 화면에서 공략 링크를 누를 때.
 * 페이지(서버 컴포넌트)는 요소에 `data-sl-track`만 달고, SpillPlayer가 문서에 위임 리스너 하나로 받는다.
 */
import type { FailReason } from '../play/failure'

export const STUCK_EVENTS = ['challenge_fail', 'hint_open', 'guide_open'] as const
export type StuckEvent = (typeof STUCK_EVENTS)[number]

/** 실패 사유 → value 코드. 0 = 모름. 순서를 바꾸지 않는다(집계가 이 숫자를 쓴다) — 새 사유는 끝에 붙인다. */
export const FAIL_CODES: Record<FailReason, number> = { stalled: 1, sourcesStopped: 2, bad: 3, crate: 4, timeout: 5 }

export function failCode(reason: FailReason | null | undefined): number {
  return reason ? (FAIL_CODES[reason] ?? 0) : 0
}

/** 요소에 다는 표시. 힌트 단계는 `data-sl-hint`(기본 1). */
export const TRACK_ATTR = 'data-sl-track'
export type TrackMark = 'hint' | 'guide'

interface MarkedEl {
  closest(sel: string): { getAttribute(name: string): string | null; open?: boolean } | null
}

/**
 * DOM 이벤트 하나 → 보낼 계측(없으면 null). toggle은 열릴 때만(닫기는 세지 않는다), click은 공략 링크만.
 * DOM 없이 시험할 수 있게 closest만 쓴다.
 */
export function stuckEventFor(type: string, target: MarkedEl | null, levelId: string): { event: StuckEvent; ref: string; value: number } | null {
  if (!target || typeof target.closest !== 'function') return null
  if (type === 'toggle') {
    const el = target.closest(`details[${TRACK_ATTR}="hint"]`)
    if (!el || !el.open) return null
    const stage = Number(el.getAttribute('data-sl-hint') ?? 1)
    return { event: 'hint_open', ref: levelId, value: Number.isInteger(stage) && stage >= 1 && stage <= 9 ? stage : 1 }
  }
  if (type === 'click') return target.closest(`a[${TRACK_ATTR}="guide"]`) ? { event: 'guide_open', ref: levelId, value: 0 } : null
  return null
}
