/**
 * play-bench 시계 고정(#338) — #341 `scripts/qa/board-read.mts`(main bb3c088)의 시계 고정 관례를 bench에 맞게 쓴다.
 * board-read는 `page.clock.install()`로 시각을 고정하고 멈춘 뒤 runFor로만 흘린다(캡처는 프레임 시간이 필요 없다).
 * bench에는 그 API를 그대로 쓸 수 없다: playwright 1.65.1의 clock.install·setFixedTime·setSystemTime은 모두 Date와 함께
 * requestAnimationFrame·performance.now·setTimeout까지 가짜로 바꾼다(injected clock.ts `install` toFake 기본값 = 전부).
 * 그러면 rAF가 16ms 타이머로 흉내 내져 재려는 프레임 간격 자체가 사라진다.
 * 그래서 같은 고정 시각(T0)을 쓰되 Date만 옮긴다: 페이지 시작 시각이 T0이고 그 뒤로는 진짜 시간만큼 흐른다(멈추지 않음).
 * 시간대도 고정해(TIMEZONE) 측정 기계의 시간대와 무관하게 현지 날짜가 같다.
 * 날짜에 기대는 화면(데일리·NEW 표시 등)이 회차·A/B·측정일·기계와 무관하게 같고, 프레임·타이머·시뮬 시계(performance.now)는 진짜 값이다.
 */

/** board-read.mts의 고정 시각과 같다 */
export const CLOCK_T0 = Date.parse('2026-12-10T00:00:00Z')
/** 브라우저 컨텍스트 시간대(T0 = 서울 12-10 09:00) */
export const TIMEZONE = 'Asia/Seoul'

/**
 * 페이지 init script로 넘긴다(page.addInitScript(fixDate, T0)) — 바깥 변수를 쓰지 않는 자기 완결 함수여야 한다.
 * 인자 없는 `new Date()`·`Date()`·`Date.now()`만 T0 기준으로 옮긴다. Proxy라 인자 있는 생성·parse·UTC·instanceof·name·length·
 * 하위 클래스(`class X extends Date`)는 원래 Date 그대로다.
 * @param {number} t0
 */
export function fixDate(t0) {
  const N = globalThis.Date
  // @ts-ignore 표식
  if (N.__benchFixed) return
  const off = t0 - N.now()
  const now = () => N.now() + off
  globalThis.Date = new Proxy(N, {
    construct: (_t, args, newTarget) => Reflect.construct(N, args.length ? args : [now()], newTarget),
    apply: () => new N(now()).toString(),
    get: (t, k, r) => (k === 'now' ? now : k === '__benchFixed' ? true : Reflect.get(t, k, r)),
  })
}
