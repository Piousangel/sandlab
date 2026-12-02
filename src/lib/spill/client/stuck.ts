/**
 * 막힘 계측 3종(D-1202-03 '반드시 깬다' 장치, #185) — 기존 /api/track 방식 그대로(ref = 레벨 id, value = 작은 정수).
 * 개인정보·새 저장 키 없음. 워커 화이트리스트는 worker/track.ts CHALLENGE.
 *
 * - `challenge_fail`(ref 레벨 id, value = 실패 사유 코드 FAIL_CODES): 플레이 모드에서 실행이 실패로 끝날 때.
 *   #199부터 덧붙임 `x = [attemptNo, 첫 수 클러스터 CLUSTER_CODES, 원인 CAUSE_CODES]`(워커 doubles 3~5) — value 뜻은 그대로.
 * - `hint_open`(ref 레벨 id, value = 힌트 단계 1·2): 패널 힌트 `<details>`를 열 때(data-sl-hint), 그리고 #199부터
 *   mid·hard 판 진행 줄의 Hint 버튼을 누를 때(SpillPlayer, 같은 이름·같은 단계 값).
 * - `guide_open`(ref 레벨 id): 레벨 화면에서 공략 링크를 누를 때.
 * 페이지(서버 컴포넌트)는 요소에 `data-sl-track`만 달고, SpillPlayer가 문서에 위임 리스너 하나로 받는다.
 */
import type { FailReason } from '../play/failure'
import type { ActionTuple, LevelDef } from '../level/define'
import type { PlayAction } from '../play/attempt'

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

/** 첫 수 클러스터 → 코드(challenge_fail x[1]). 순서를 바꾸지 않는다. */
export const CLUSTER_CODES = { none: 0, decoy: 1, solution: 2, other: 3 } as const
export type FirstCluster = keyof typeof CLUSTER_CODES

/** 같은 동사이고 시작·끝 타일이 1칸 안(체비쇼프)이면 같은 수로 본다 — 손가락 오차. 탭은 같은 게이트. */
function near(a: PlayAction, t: ActionTuple): boolean {
  const [, verb, tx, ty, tx2, ty2, arg] = t
  if (a.verb !== verb) return false
  if (verb === 'trigger') return (a.arg ?? '') === (arg ?? '')
  const d = (x: number, y: number) => Math.max(Math.abs(x), Math.abs(y)) <= 1
  return d(a.tx - tx, a.ty - ty) && d(a.tx2 - tx2, a.ty2 - ty2)
}

/** 이번 시도의 첫 수가 함정(decoys)·정답(dev)·그 밖 중 어디인가. 함정을 먼저 본다. */
export function firstCluster(def: LevelDef, actions: readonly PlayAction[]): FirstCluster {
  const a = actions[0]
  if (!a) return 'none'
  if ((def.decoys ?? []).some((p) => p[0] && near(a, p[0]))) return 'decoy'
  if (def.dev?.[0] && near(a, def.dev[0])) return 'solution'
  return 'other'
}

/** challenge_fail 한 건(value = 사유 코드 그대로, x = 덧붙임). */
export function failEvent(levelId: string, reason: FailReason | null, attemptNo: number, cluster: FirstCluster, causeCode: number) {
  return { event: 'challenge_fail' as const, ref: levelId, value: failCode(reason), x: [attemptNo, CLUSTER_CODES[cluster], causeCode] }
}
