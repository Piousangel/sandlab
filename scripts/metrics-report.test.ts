import { describe, expect, it } from 'vitest'
import {
  dailyViewLine,
  diagnoseFirstMove,
  eventsLine,
  failReport,
  failRetryLines,
  FIRST_RUN_LINE,
  parseFailX,
  parseRows,
  proxyFirstRun,
  ratio,
  rawEventsSql,
  revisit,
  sampleTag,
} from './metrics-report.mjs'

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

const T0 = Date.parse('2026-12-05T00:00:00Z')
const H = 3_600_000
/** AE 행 모양(문자열 숫자·공백 timestamp 그대로) */
const row = (e: string, d: string, ms: number, ref = '1-1', x: (number | string)[] = [0, 0, 0], w: number | string = 1) => ({
  e,
  ref,
  d,
  t: new Date(ms).toISOString().slice(0, 19).replace('T', ' '),
  v: 0,
  x1: x[0],
  x2: x[1],
  x3: x[2],
  w,
})

describe('표본 임계값(D-1209-11: N<10 표본 부족, 10≤N<30 방향만)', () => {
  it('경계 9/10/29/30', () => {
    expect(sampleTag(9)).toBe('표본 부족')
    expect(sampleTag(10)).toBe('방향만')
    expect(sampleTag(29)).toBe('방향만')
    expect(sampleTag(30)).toBe('')
    expect(sampleTag(0)).toBe('표본 부족')
  })
  it('표본 부족이면 n/N만 적고 비율을 지어내지 않는다', () => {
    expect(ratio(3, 9)).toBe('3/9 (표본 부족)')
    expect(ratio(5, 10)).toBe('5/10 = 50% (방향만)')
    expect(ratio(10, 29)).toBe('10/29 = 34% (방향만)')
    expect(ratio(15, 30)).toBe('15/30 = 50%')
    expect(ratio(0, 0)).toBe('0/0 (표본 부족)')
  })
})

describe('쿼리 결과 파싱', () => {
  it('레벨 ref는 blob4(/api/track ref)에서 읽는다 — blob2는 referrer 호스트', () => {
    const sql = rawEventsSql(21)
    expect(sql).toContain('blob4 AS ref')
    expect(sql).not.toContain('blob2 AS ref')
    expect(sql).toContain("INTERVAL '21' DAY")
  })
  it('빈 결과는 빈 배열', () => {
    expect(parseRows([])).toEqual([])
    expect(parseRows(null)).toEqual([])
  })
  it('challenge_fail x는 작은 정수 3개(attemptNo ≥1)만 받고 나머지는 버린다', () => {
    expect(parseFailX([2, 1, 5])).toEqual([2, 1, 5])
    expect(parseFailX(['1', '0', '13'])).toEqual([1, 0, 13])
    expect(parseFailX([0, 0, 0])).toBeNull() // 덧붙임 없음(doubles 기본 0)
    expect(parseFailX([1.5, 0, 1])).toBeNull()
    expect(parseFailX([1, 0, 10000])).toBeNull()
    expect(parseFailX([1, -1, 2])).toBeNull()
    expect(parseFailX([1, 2])).toBeNull()
    expect(parseFailX([1, 'a', 2])).toBeNull()
  })
  it('timestamp·가중치를 숫자로, 같은 기기·날·ref에 daily_start가 있으면 데일리 표시', () => {
    const rs = parseRows([row('daily_start', 'a', T0), row('challenge_clear', 'a', T0 + H, '1-1', [0, 0, 0], '2'), row('challenge_clear', 'a', T0 + H, '1-2')])
    expect(rs[1]).toMatchObject({ e: 'challenge_clear', day: '2026-12-05', t: T0 + H, w: 2, daily: true })
    expect(rs[2].daily).toBe(false)
  })
})

describe('#296 진단 — 클리어는 있는데 첫 수 기록이 없는 기기', () => {
  it('차집합 ≥1이면 결함', () => {
    const rs = parseRows([row('challenge_clear', 'a', T0), row('challenge_clear', 'b', T0), row('play_first_move', 'b', T0 - H)])
    const r = diagnoseFirstMove(rs, '2026-12-03')
    expect(r.clearDevices).toBe(2)
    expect(r.gap).toBe(1)
    expect(r.verdict).toContain('결함')
  })
  it('차집합 0이면 표본 부족, 클리어 기기 0이면 판정 불가', () => {
    const ok = parseRows([row('challenge_clear', 'a', T0), row('play_first_move', 'a', T0)])
    expect(diagnoseFirstMove(ok, '2026-12-03').verdict).toContain('표본 부족')
    expect(diagnoseFirstMove([], '2026-12-03').verdict).toContain('판정 불가')
  })
  it('배포 시각 전 클리어는 같은 날이어도 차집합에 넣지 않는다', () => {
    const rs = parseRows([row('challenge_clear', 'a', Date.parse('2026-12-03T01:00:00Z'))])
    expect(diagnoseFirstMove(rs, '2026-12-03T02:43:00Z').clearDevices).toBe(0)
  })
  it('기간 전 이벤트와 기기 id 없는 클리어는 차집합에 넣지 않고 따로 센다', () => {
    const rs = parseRows([row('challenge_clear', 'a', Date.parse('2026-12-01T00:00:00Z')), row('challenge_clear', '', T0)])
    const r = diagnoseFirstMove(rs, '2026-12-03')
    expect(r.clearDevices).toBe(0)
    expect(r.noDevice).toBe(1)
  })
})

describe('#300 보고', () => {
  it('실패 원인·시도 분포는 가중치로 세고 x 없음을 따로 적는다', () => {
    const rs = parseRows([row('challenge_fail', 'a', T0, '1-1', [1, 2, 5], 2), row('challenge_fail', 'b', T0, '1-1', [3, 1, 5]), row('challenge_fail', 'b', T0)])
    const f = failReport(rs)
    expect(f.total).toBe(4)
    expect(f.noX).toBe(1)
    expect(f.byCause).toEqual({ 5: 3 })
    expect(f.byAttempt).toEqual({ 1: 2, 3: 1 })
  })
  it('대리 첫 Run 시간 = 기기별 첫 puzzle_land → 그 뒤 첫 challenge_start 중앙값(초)', () => {
    const rs = parseRows([
      row('puzzle_land', 'a', T0),
      row('challenge_start', 'a', T0 + 10_000),
      row('challenge_start', 'a', T0 + 99_000),
      row('puzzle_land', 'b', T0),
      row('challenge_start', 'b', T0 + 30_000),
      row('puzzle_land', 'c', T0), // 시작 없음 → 분모에서 빠지고 따로 센다
    ])
    expect(proxyFirstRun(rs)).toEqual({ n: 2, medianSec: 20, landOnly: 1 })
  })
  it('재방문: D1 = 다음 UTC 날짜, 2일 이상 = 서로 다른 날짜 2개 이상, 관찰 못 하는 기기는 분모에서 뺀다', () => {
    const D = 86_400_000
    const rs = parseRows([
      row('landing', 'a', T0),
      row('landing', 'a', T0 + D),
      row('landing', 'b', T0),
      row('landing', 'b', T0 + 3 * D),
      row('landing', 'c', T0 + 4 * D), // 오늘 처음 → D1 분모 밖
    ])
    const r = revisit(rs, '2026-12-09')
    expect(r.cohort).toBe(3)
    expect(r.d1).toEqual({ n: 1, N: 2 })
    expect(r.d17).toEqual({ n: 0, N: 0 }) // 첫날 ≤ 오늘-7 기기 없음
    expect(r.twoDays).toEqual({ n: 2, N: 3 })
  })
})

describe('보고 덩어리', () => {
  it('빈 데이터에서도 두 창을 적고 판정 불가·표본 부족으로 끝난다', () => {
    const L = failRetryLines([], Date.parse('2026-12-09T12:00:00Z')).join('\n')
    expect(L).toContain('판정: 판정 불가')
    expect(L).toContain('**7일**')
    expect(L).toContain('**누적 11-20~**')
    expect(L).toContain('대리값(첫 puzzle_land→첫 challenge_start 중앙값): — (N=0 표본 부족')
    expect(L).toContain('라이브로 판정 불가')
  })
})
