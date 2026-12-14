import { afterEach, describe, expect, it } from 'vitest'
import { CLOCK_T0, TIMEZONE, fixDate } from './clock.mjs'

// 시계 고정(#341 scripts/qa/board-read.mts 관례 재사용): 날짜는 고정 시각에서 시작하고, rAF·performance.now·타이머는 진짜 그대로 둔다.
const NativeDate = Date
afterEach(() => {
  globalThis.Date = NativeDate
})

describe('fixDate', () => {
  it('고정 시각은 board-read와 같은 2026-12-10T00:00:00Z', () => {
    expect(CLOCK_T0).toBe(NativeDate.parse('2026-12-10T00:00:00Z'))
  })
  it('인자 없는 new Date()·Date.now()는 고정 시각에서 시작해 진짜 시간만큼 흐른다', async () => {
    const T0 = NativeDate.parse('2020-01-02T03:04:05Z')
    fixDate(T0)
    const a = Date.now()
    expect(a - T0).toBeGreaterThanOrEqual(0)
    expect(a - T0).toBeLessThan(1000)
    expect(new Date().getTime() - T0).toBeLessThan(1000)
    expect(new Date().toISOString().slice(0, 10)).toBe('2020-01-02')
    await new Promise((r) => setTimeout(r, 30))
    const b = Date.now()
    expect(b - a).toBeGreaterThanOrEqual(25) // 멈추지 않는다(멈추면 sim·애니메이션 시계가 서는 게 아니라 날짜만 고정)
    expect(b - a).toBeLessThan(1000)
  })
  it('인자 있는 생성·parse·UTC·instanceof는 원래 Date와 같다', () => {
    fixDate(0)
    expect(new Date(1234).getTime()).toBe(1234)
    expect(new Date(2026, 0, 2).getFullYear()).toBe(2026)
    expect(Date.parse('2026-12-10T00:00:00Z')).toBe(CLOCK_T0)
    expect(Date.UTC(2026, 11, 10)).toBe(CLOCK_T0)
    expect(new Date() instanceof NativeDate).toBe(true)
    expect(new NativeDate() instanceof Date).toBe(true)
    expect(typeof Date()).toBe('string')
  })
  it('하위 클래스·name·length도 원래 Date와 같다(Proxy)', () => {
    fixDate(CLOCK_T0)
    class Stamp extends Date {
      tag() {
        return 'ok'
      }
    }
    const s = new Stamp()
    expect(s instanceof Stamp).toBe(true)
    expect(s.tag()).toBe('ok')
    expect(s.getTime() - CLOCK_T0).toBeLessThan(1000)
    expect(new Stamp(5).getTime()).toBe(5)
    expect([Date.name, Date.length]).toEqual([NativeDate.name, NativeDate.length])
  })
  it('시간대는 Asia/Seoul — 고정 시각의 서울 날짜는 12-10', () => {
    expect(TIMEZONE).toBe('Asia/Seoul')
    expect(new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(CLOCK_T0)).toBe('2026-12-10')
  })
  it('두 번 불러도 한 번만 옮긴다', () => {
    fixDate(CLOCK_T0)
    const once = Date
    fixDate(0)
    expect(Date).toBe(once)
    expect(Date.now() - CLOCK_T0).toBeLessThan(1000)
  })
})
