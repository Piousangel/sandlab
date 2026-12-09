import { describe, expect, it } from 'vitest'
import { dailyViewLine, eventsLine, FIRST_RUN_LINE } from './metrics-report.mjs'

describe('metrics-report — 지표 파일 표기(D-1209-03·11)', () => {
  it("'첫 Run까지 시간'은 #296 수정 전까지 '측정 불가'로 적는다", () => {
    expect(FIRST_RUN_LINE).toContain('첫 Run까지 시간')
    expect(FIRST_RUN_LINE).toContain('측정 불가')
    expect(FIRST_RUN_LINE).toContain('#296')
  })
  it("이벤트 줄에서 daily_start는 '데일리 페이지 조회'로 적고 맨 이름으로 남기지 않는다", () => {
    const line = eventsLine([
      { event: 'landing', n: 73 },
      { event: 'daily_start', n: '7' },
      { event: 'daily_clear', n: 2 },
    ])
    expect(line).toBe('AE 이벤트 (7일): landing=73 · 데일리 페이지 조회(daily_start)=7 · daily_clear=2')
    expect(line).not.toMatch(/(^|[ (])daily_start=/)
    expect(eventsLine([])).toBe('AE 이벤트 (7일): 없음')
  })
  it("고유 기기 줄은 '데일리 페이지 조회 기기'이고 클리어율 분모가 아니라고 적는다", () => {
    const line = dailyViewLine([{ d: 'a' }, { d: 'b' }])
    expect(line).toContain('데일리 페이지 조회 기기')
    expect(line).toContain(': 2')
    expect(line).toContain('분모 아님')
  })
})
