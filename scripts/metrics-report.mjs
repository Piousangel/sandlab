/**
 * 지표 파일 표기 — daily-metrics.mjs가 찍는 줄 가운데 뜻을 바로잡은 것들(순수 함수, 테스트 대상).
 * - D-1209-03: `play_first_move`가 결함 조사 중(#296)이라 '첫 Run까지 시간'은 고칠 때까지 '측정 불가'로 적는다.
 * - D-1209-11: `daily_start`는 /daily 마운트 때 나가는 조회 이벤트다(시작 버튼 아님). '데일리 페이지 조회'로 적고
 *   클리어율의 분모로 쓰지 않는다. 고유 기기 수는 '데일리 페이지 조회 기기'로 따로 적는다.
 */

/** 이벤트 이름 → 지표 파일 표기. 원래 이름은 괄호로 남겨 AE 쿼리와 맞춰 볼 수 있게 한다. */
const EVENT_LABEL = { daily_start: '데일리 페이지 조회(daily_start)' }

export const FIRST_RUN_LINE = '첫 Run까지 시간(play_first_move): 측정 불가 — 계측 결함 조사 중(#296, D-1209-03)'

/** @param {{ event: string, n: number | string }[]} rows */
export function eventsLine(rows) {
  return `AE 이벤트 (7일): ${rows.map((r) => `${EVENT_LABEL[r.event] ?? r.event}=${r.n}`).join(' · ') || '없음'}`
}

/** @param {unknown[]} devices devicesSql(['daily_start']) 결과(기기당 1행) */
export function dailyViewLine(devices) {
  return `데일리 페이지 조회 기기(7일, 고유 기기, daily_start): ${devices.length} — 조회 이벤트라 클리어율 분모 아님(D-1209-11)`
}
