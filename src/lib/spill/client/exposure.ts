/**
 * 힌트·Watch 노출과 Par 달성 계측(#301 클라이언트, D-1209-05). 기존 /api/track 방식 그대로(ref = 레벨 id, value = 작은 정수).
 * 워커 허용 목록·x 길이는 worker/track.ts(#394). 개인정보·새 저장 키 없음. 화면은 바꾸지 않는다(관찰만).
 *
 * - `hint_shown`(value = 그때까지 실패 수): intro 판 자동 힌트(coach.ts)가 처음 보일 때 페이지당 1회.
 *   pull 판 힌트는 플레이어가 버튼으로 열어서 `hint_open`이 이미 센다 — 여기서는 보내지 않는다(이중 집계 0).
 * - `watch_start`(value = 그때까지 실패 수): 해답 재생(Watch)을 시작할 때.
 * - `challenge_clear`(value = ticks 그대로): #301부터 x = [moves, par 수]. par 없는 판은 0. 워커 상한 9999로 자른다.
 */
import type { LevelDef } from '../level/define'

/** worker/track.ts parseExtra 상한과 같다 — 넘으면 워커가 x를 통째로 버리므로 미리 자른다 */
const X_MAX = 9999
const small = (n: number) => Math.min(X_MAX, Math.max(0, Math.round(n) || 0))

export function clearEvent(level: LevelDef, r: { moves: number; ticks: number }) {
  return { event: 'challenge_clear' as const, ref: level.id, value: r.ticks, x: [small(r.moves), small(level.par?.moves ?? 0)] }
}

/** 자동 힌트가 이번에 처음 보이면 이벤트 하나(그리고 seen을 켠다), 아니면 null. */
export function hintShownEvent(level: LevelDef, coach: { pull: boolean; hintText: string | null }, fails: number, seen: { current: boolean }) {
  if (coach.pull || coach.hintText === null || seen.current) return null
  seen.current = true
  return { event: 'hint_shown' as const, ref: level.id, value: small(fails) }
}

export function watchStartEvent(level: LevelDef, fails: number) {
  return { event: 'watch_start' as const, ref: level.id, value: small(fails) }
}
