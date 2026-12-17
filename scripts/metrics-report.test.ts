import { describe, expect, it } from 'vitest'
import {
  dailyViewLine,
  diagnoseFirstMove,
  eventsLine,
  failReport,
  failRetryLines,
  FIRST_MOVE_DEPLOYED,
  FIRST_MOVE_EVENT,
  FIRST_RUN_FAIL_LINE,
  firstMoveStats,
  firstRunLine,
  dailyFunnel,
  funnelLines,
  funnelRatio,
  funnelVerdict,
  qaDevices,
  qaLine,
  QA_LANDING_REFS,
  RECENT_DAYS,
  recentWindow,
  withoutDevices,
  relitigate,
  top3Share,
  upper95,
  windowFunnel,
  parseFailX,
  parseClearX,
  hintParLine,
  parseRows,
  proxyFirstRun,
  ratio,
  rawEventsSql,
  revisit,
  sampleTag,
} from './metrics-report.mjs'

describe('metrics-report — 지표 파일 표기(D-1209-03·11)', () => {
  it("원본 행을 못 읽었을 때만 '첫 Run까지 시간'을 '측정 실패'로 적는다(값을 지어내지 않는다)", () => {
    expect(FIRST_RUN_FAIL_LINE).toContain('첫 Run까지 시간')
    expect(FIRST_RUN_FAIL_LINE).toContain('측정 실패')
    expect(FIRST_RUN_FAIL_LINE).not.toContain('결함 조사 중')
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
  const land = (d: string, ms: number) => row('puzzle_land', d, ms, 'other')
  it('페이지 차집합: 같은 기기의 다른 판 첫 수로 가려지지 않는다(클리어 직전 착지 뒤 같은 판 첫 수가 없으면 결함)', () => {
    const rs = parseRows([land('a', T0), row('play_first_move', 'a', T0 + 1000, '1-2'), row('challenge_clear', 'a', T0 + H, '1-2'), land('a', T0 + 2 * H), row('challenge_clear', 'a', T0 + 3 * H, '1-3')])
    const r = diagnoseFirstMove(rs, '2026-12-03')
    expect(r.gap).toBe(0) // 기기 단위로는 안 보인다
    expect(r.pageGap).toBe(1)
    expect(r.verdict).toContain('결함')
    expect(r.verdict).toContain('페이지 1개')
    expect(r.gapClears.join(' ')).toContain('1-3')
    expect(r.gapClears.join(' ')).not.toContain('1-2')
  })
  it('페이지 차집합: 이전 페이지 로드(전날)의 같은 판 첫 수로 가려지지 않는다', () => {
    const tue = T0 + 24 * H
    const rs = parseRows([land('a', T0), row('play_first_move', 'a', T0 + 1000, '1-3'), row('challenge_clear', 'a', T0 + H, '1-3'), land('a', tue), row('challenge_clear', 'a', tue + H, '1-3')])
    const r = diagnoseFirstMove(rs, '2026-12-03')
    expect(r.pageGap).toBe(1)
    expect(r.gapClears).toEqual(['12-06 01:00Z 1-3'])
  })
  it('페이지 차집합: 첫 수가 클리어보다 뒤에만 있으면 그 클리어는 첫 수 없이 난 것', () => {
    const rs = parseRows([land('a', T0), row('challenge_clear', 'a', T0 + 1000, '1-3'), row('play_first_move', 'a', T0 + H, '1-3')])
    expect(diagnoseFirstMove(rs, '2026-12-03').pageGap).toBe(1)
  })
  it('페이지 차집합: 첫 수 1건 뒤 Retry로 여러 번 클리어해도 0 · 착지 기록이 없으면 그 전 첫 수를 인정', () => {
    const rs = parseRows([land('a', T0), row('play_first_move', 'a', T0 + 1000, '1-3'), row('challenge_clear', 'a', T0 + 2000, '1-3'), row('challenge_clear', 'a', T0 + H, '1-3')])
    const r = diagnoseFirstMove(rs, '2026-12-03')
    expect(r.pageGap).toBe(0)
    expect(r.verdict).toContain('표본 부족')
    const noLand = parseRows([row('play_first_move', 'b', T0, '1-4'), row('challenge_clear', 'b', T0 + H, '1-4')])
    expect(diagnoseFirstMove(noLand, '2026-12-03').pageGap).toBe(0)
  })
  it('페이지 차집합: 직전 착지 뒤라도 다른 판의 첫 수는 인정하지 않는다(착지 비컨이 빠졌거나 탭을 오간 경우)', () => {
    const rs = parseRows([land('a', T0), row('play_first_move', 'a', T0 + 1000, '1-2'), row('challenge_clear', 'a', T0 + H, '1-3')])
    expect(diagnoseFirstMove(rs, '2026-12-03').pageGap).toBe(1)
  })
})

describe("#296 '첫 Run까지 시간'(D-1203-12 기록 지표) = play_first_move value(착지→이 페이지 첫 수 ms, 페이지당 1회, #215) 중앙값", () => {
  const DEPLOYED = Date.parse(FIRST_MOVE_DEPLOYED)
  const NOW = Date.parse('2026-12-14T08:00:00Z')
  const T = NOW - 2 * H
  const DAY = 24 * H
  const fm = (d: string, ms: number, v: number, w: number | string = 1, ref = '1-3') => ({ ...row(FIRST_MOVE_EVENT, d, ms, ref, [0, 0, 0], w), v })
  const lands = (n: number, ms: number) => Array.from({ length: n }, (_, i) => row('puzzle_land', `l${i}`, ms, 'other'))

  it('이벤트 이름은 클라이언트(SpillPlayer)·서버 허용 목록(worker/track.ts)과 같은 play_first_move', () => {
    expect(FIRST_MOVE_EVENT).toBe('play_first_move')
  })
  it('중앙값: 홀수는 가운데, 짝수는 두 가운데 평균 — 다른 이벤트 value(잉크·ticks)는 섞지 않는다', () => {
    const rs = parseRows([fm('a', T, 3000), fm('b', T, 1000), fm('c', T, 9000), { ...row('challenge_clear', 'a', T), v: 276 }, { ...row('challenge_start', 'a', T), v: 1 }])
    expect(firstMoveStats(rs)).toEqual({ rows: 3, n: 3, medianMs: 3000, lands: 0 })
    expect(firstMoveStats([...rs, ...parseRows([fm('d', T, 5000)])]).medianMs).toBe(4000)
    expect(firstMoveStats([])).toEqual({ rows: 0, n: 0, medianMs: null, lands: 0 })
  })
  it('중앙값은 가중치(_sample_interval)만큼 세고, 표본 표기는 실제 행 수로 정한다(샘플링된 1행이 N=10이 되지 않게)', () => {
    const rs = parseRows([fm('a', T, 1000, '3'), fm('b', T, 9000)])
    expect(firstMoveStats(rs)).toMatchObject({ rows: 2, n: 4, medianMs: 1000 })
    const one = firstRunLine(parseRows([fm('a', T, 1000, 10)]), NOW)
    expect(one).toContain('7일 — (N=1 표본 부족 · 가중 10건')
    expect(one).not.toContain('방향만')
  })
  it('N<10은 값을 적지 않고(표본 부족), 10≤N<30은 값과 방향만, 30 이상은 표시 없이 적는다 — 초 한 자리', () => {
    const many = (n: number) => parseRows(Array.from({ length: n }, (_, i) => fm(`d${i}`, T, 3000 + i * 100)))
    expect(firstRunLine(many(9), NOW)).toContain('7일 — (N=9 표본 부족')
    expect(firstRunLine(many(10), NOW)).toContain('7일 3.5초 (N=10 방향만') // (3400+3500)/2 = 3450ms → 3.5초
    expect(firstRunLine(many(31), NOW)).toContain('7일 4.5초 (N=31,')
  })
  it("값을 낼 수 있으면 '측정 불가'·'결함 조사 중'이라고 적지 않는다", () => {
    const line = firstRunLine(parseRows(Array.from({ length: 12 }, (_, i) => fm(`d${i}`, T, 2000))), NOW)
    expect(line).toContain('첫 Run까지 시간')
    expect(line).toContain('play_first_move')
    expect(line).not.toMatch(/측정 불가|결함 조사 중/)
  })
  it('7일 창과 누적 창을 나란히 적는다 — 7일 밖 첫 수는 누적에만', () => {
    const rs = parseRows([...Array.from({ length: 10 }, (_, i) => fm(`o${i}`, NOW - 8 * DAY, 9000)), fm('n', T, 1000)])
    const line = firstRunLine(rs, NOW)
    expect(line).toContain('7일 — (N=1 표본 부족')
    expect(line).toContain('배포 뒤 누적(12-03 02:43Z~) 9.0초 (N=11 방향만')
  })
  it('#296 원인 회귀: 같은 창 puzzle_land는 배포 뒤 것만 — 배포 전 착지를 첫 수의 분모로 나란히 놓지 않는다', () => {
    const now = DEPLOYED + 3 * DAY // 7일 창 시작이 배포 전으로 넘어간다
    const rs = parseRows([...lands(50, DEPLOYED - H), ...lands(2, DEPLOYED + H), fm('a', DEPLOYED + 2 * H, 4000)])
    const line = firstRunLine(rs, now)
    expect(line).toContain('7일 — (N=1 표본 부족, 같은 창 puzzle_land 2)')
    expect(line).toContain('배포 뒤 누적(12-03 02:43Z~) — (N=1 표본 부족, 같은 창 puzzle_land 2)')
    expect(line).not.toContain('puzzle_land 52')
    // 배포 전 시각에 찍힌 첫 수(있을 수 없지만 시계·재전송)도 창 밖
    expect(firstRunLine(parseRows([fm('z', DEPLOYED - H, 100)]), now)).toContain('7일 — (N=0 표본 부족')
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

describe('#301 힌트·Watch 노출·Par 달성', () => {
  it('challenge_clear x = [moves, par]: 둘 다 1 이상 정수일 때만(덧붙임 없음 = 0,0)', () => {
    expect(parseClearX([4, 3])).toEqual([4, 3])
    expect(parseClearX(['3', '3'])).toEqual([3, 3])
    expect(parseClearX([0, 0])).toBeNull()
    expect(parseClearX([2, 0])).toBeNull()
    expect(parseClearX([2.5, 3])).toBeNull()
    expect(parseClearX([2, 10000])).toBeNull()
    expect(parseClearX([2])).toBeNull()
  })
  it('parseRows는 challenge_clear의 x1·x2를 x로 읽고, 다른 이벤트는 그대로', () => {
    const rs = parseRows([row('challenge_clear', 'a', T0, '1-3', [4, 3, 0]), row('challenge_clear', 'b', T0, '1-3'), row('challenge_fail', 'c', T0, '1-3', [1, 2, 5])])
    expect(rs.map((r) => r.x)).toEqual([[4, 3], null, [1, 2, 5]])
  })
  it('줄: 힌트 노출·Watch 시작 건수·기기, 클리어 중 x 있음, Par 달성(moves ≤ par) 비율', () => {
    const rs = parseRows([
      row('hint_shown', 'a', T0, '1-3'),
      row('hint_shown', 'a', T0, '1-3'),
      row('watch_start', 'b', T0, '1-3'),
      row('challenge_clear', 'a', T0, '1-3', [3, 3, 0]),
      row('challenge_clear', 'b', T0, '1-3', [5, 3, 0]),
      row('challenge_clear', 'c', T0, '1-3'),
    ])
    expect(hintParLine(rs)).toBe('- 힌트·Watch·Par(#301): hint_shown 2건(기기 1) · watch_start 1건(기기 1) · challenge_clear 3건 중 x 있음 2 · Par 달성(moves ≤ par) 1/2 (표본 부족)')
  })
  it('지표 덩어리의 두 창에 줄이 붙는다', () => {
    const L = failRetryLines([], Date.parse('2026-12-09T12:00:00Z')).join('\n')
    expect(L.match(/힌트·Watch·Par\(#301\)/g)?.length).toBe(2)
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

// ── #344 일별 기기 퍼널(D-1210-03) ────────────────────────────────────────────
/** AE 행 하나. at = ISO 시각(Z), v = double2(landing 1=홈·0=그 밖, gpu_unsupported 0=홈 샌드박스) */
const ev = (e: string, d: string, at: string, o: { ref?: string; v?: number | string; w?: number } = {}) => ({
  e,
  ref: o.ref ?? '',
  d,
  t: at.replace('T', ' ').replace('Z', ''),
  v: o.v ?? 0,
  x1: 0,
  x2: 0,
  x3: 0,
  w: o.w ?? 1,
})
/** 한 기기의 같은 날 흐름. steps: home|nonhome|fs|ds|pl|cs|cc|gpu, 순서대로 1분 간격 */
const flow = (d: string, day: string, steps: string[], startHour = 10) =>
  steps.map((s, i) => {
    const at = `${day}T${String(startHour).padStart(2, '0')}:${String(i).padStart(2, '0')}:00Z`
    if (s === 'home') return ev('landing', d, at, { ref: 'direct', v: 1 })
    if (s === 'nonhome') return ev('landing', d, at, { ref: 'ref-search', v: 0 })
    if (s === 'fs') return ev('first_stroke', d, at, { ref: 'home', v: 1 })
    if (s === 'ds') return ev('daily_start', d, at, { ref: '1-9' })
    if (s === 'pl') return ev('puzzle_land', d, at, { ref: 'other' })
    if (s === 'cs') return ev('challenge_start', d, at, { ref: '1-9' })
    if (s === 'cc') return ev('challenge_clear', d, at, { ref: '1-9' })
    if (s === 'gpu') return ev('gpu_unsupported', d, at, { ref: 'other', v: 0 })
    throw new Error(s)
  })

describe('#344 퍼널 — 파싱·상한·표기', () => {
  it('parseRows가 v(double2)를 숫자로 보존한다', () => {
    const rs = parseRows([ev('landing', 'a', '2026-12-05T01:00:00Z', { v: 1 }), ev('landing', 'b', '2026-12-05T01:00:00Z', { v: '1' }), ev('landing', 'c', '2026-12-05T01:00:00Z', { v: 0 })])
    expect(rs.map((r) => r.v)).toEqual([1, 1, 0])
  })
  it('95% 상한: n=0이면 3/N(100%에서 자름), n>0이면 단측 정확(Clopper-Pearson) 상한', () => {
    expect(upper95(0, 20)).toBe(0.15)
    expect(upper95(0, 19)).toBe(3 / 19)
    expect(upper95(0, 2)).toBe(1)
    expect(upper95(1, 20)).toBeCloseTo(0.2161, 3)
    expect(upper95(10, 20)).toBeCloseTo(0.698, 3) // scipy beta.ppf(0.95, 11, 10)
    expect(upper95(20, 20)).toBe(1)
    expect(upper95(0, 0)).toBe(1)
  })
  it('funnelRatio: 표본 표기(D-1209-11)를 따르고 n=0이면 상한 3/N을 같이 적는다', () => {
    expect(funnelRatio(0, 20)).toBe('0/20 = 0% (방향만) · 상한 15%')
    expect(funnelRatio(0, 9)).toBe('0/9 (표본 부족) · 상한 33%')
    expect(funnelRatio(3, 9)).toBe('3/9 (표본 부족)')
    expect(funnelRatio(3, 10)).toBe('3/10 = 30% (방향만)')
    expect(funnelRatio(3, 29)).toBe('3/29 = 10% (방향만)')
    expect(funnelRatio(3, 30)).toBe('3/30 = 10%')
    expect(funnelRatio(0, 0)).toBe('0/0 (표본 부족)')
  })
})

describe('#344 퍼널 — 일별 기기 수', () => {
  const rows = parseRows([
    ...flow('a', '2026-12-05', ['home', 'fs', 'pl', 'cs', 'cc', 'home']), // 같은 날 landing 2번 = 기기 1
    ...flow('b', '2026-12-05', ['nonhome', 'ds']),
    ...flow('c', '2026-12-05', ['home', 'gpu']),
    ...flow('', '2026-12-05', ['home', 'pl', 'cs']), // 기기 id 없는 행은 세지 않는다
    ...flow('a', '2026-12-06', ['nonhome', 'pl']),
  ])
  it('기기 수로 센다 — 방문(landing)·홈·비홈·첫 붓기·데일리·puzzle_land·보드 진입·Run·클리어', () => {
    const t = dailyFunnel(rows, '2026-12-05', '2026-12-06')
    expect(t[0]).toMatchObject({ day: '2026-12-05', V: 3, H: 2, NH: 1, FS: 1, DS: 1, PL: 1, B: 2, R: 1, C: 1, HB: 1, H30: 1 })
    expect(t[1]).toMatchObject({ day: '2026-12-06', V: 1, H: 0, NH: 1, PL: 1, B: 1, HB: 0 })
  })
  it('창 합계는 기기-일 단위이고 홈 landing에서 시작하는 퍼널을 같은 날로 묶는다', () => {
    const w = windowFunnel(rows, '2026-12-05', '2026-12-06', '2026-12-09')
    expect(w).toMatchObject({ days: 2, V: 4, H: 2, NH: 2, PL: 2, HFS: 1, HB: 1, HBR: 1, HBRC: 1, instr: 0 })
    expect(w.gpu).toEqual({ with: { n: 0, N: 1 }, without: { n: 1, N: 1 } })
  })
  it('30분 창은 홈 landing 뒤 30분 안의 보드 진입만 센다(보조 열), 같은 날 열은 그대로', () => {
    const rs = parseRows([
      ev('landing', 'a', '2026-12-05T10:00:00Z', { v: 1 }),
      ev('puzzle_land', 'a', '2026-12-05T10:31:00Z'),
      ev('landing', 'b', '2026-12-05T10:00:00Z', { v: 1 }),
      ev('daily_start', 'b', '2026-12-05T10:30:00Z', { ref: '1-9' }),
      ev('landing', 'c', '2026-12-05T10:00:00Z', { v: 1 }),
      ev('puzzle_land', 'c', '2026-12-05T09:59:00Z'), // landing 전 보드 진입은 30분 창에 넣지 않는다
    ])
    const w = windowFunnel(rs, '2026-12-05', '2026-12-05', '2026-12-09')
    expect(w.HB).toBe(3)
    expect(w.H30).toBe(1) // b만(a는 31분 뒤, c는 landing 전)
  })
  it('계측 가지: puzzle_land 없이 challenge_start가 있는 기기-일을 센다', () => {
    const rs = parseRows([...flow('a', '2026-12-08', ['home', 'cs']), ...flow('b', '2026-12-08', ['home', 'pl', 'cs'])])
    expect(windowFunnel(rs, '2026-12-07', '2026-12-13', '2026-12-09').instr).toBe(1)
  })
  it('창 일수는 오늘에서 자른다(부분 창)', () => {
    expect(windowFunnel([], '2026-12-07', '2026-12-13', '2026-12-09').days).toBe(3)
    expect(windowFunnel([], '2026-11-20', '2026-12-06', '2026-12-09').days).toBe(17)
    expect(windowFunnel([], '2026-12-07', '2026-12-13', '2026-12-05').days).toBe(0)
  })
})

describe('#344 퍼널 — 상위 3기기 점유율·재론 트리거·QA', () => {
  it('상위 3기기 점유율 = puzzle_land·challenge_start 가중 건수 중 상위 3기기 몫', () => {
    const rs = parseRows([
      ev('puzzle_land', 'a', '2026-12-02T01:00:00Z', { w: 4 }),
      ev('challenge_start', 'b', '2026-12-02T01:00:00Z', { w: 2 }),
      ev('challenge_start', 'c', '2026-12-02T01:00:00Z'),
      ev('puzzle_land', 'd', '2026-12-02T01:00:00Z'),
      ev('puzzle_land', 'e', '2026-12-02T01:00:00Z'),
      ev('puzzle_land', 'f', '2026-12-02T01:00:00Z'),
      ev('landing', 'f', '2026-12-02T01:00:00Z', { w: 50 }), // 다른 이벤트는 세지 않는다
      ev('puzzle_land', '', '2026-12-02T01:00:00Z', { w: 9 }), // 기기 없는 행 제외
      ev('puzzle_land', 'g', '2026-12-04T01:00:00Z', { w: 9 }), // 창 밖
    ])
    expect(top3Share(rs, '2026-12-02', '2026-12-03')).toEqual({ top: 7, total: 10, devices: 6 })
  })
  it('재론 트리거: 14일 안에 번호 차이 9로 같은 판을 다시 조회한 기기, 14일 데일리 조회 기기 N', () => {
    const rs = parseRows([
      ev('daily_start', 'a', '2026-12-01T01:00:00Z', { ref: '1-7' }),
      ev('daily_start', 'a', '2026-12-10T01:00:00Z', { ref: '1-7' }), // 9일 차이·같은 판 → 셈
      ev('daily_start', 'b', '2026-12-01T01:00:00Z', { ref: '1-7' }),
      ev('daily_start', 'b', '2026-12-09T01:00:00Z', { ref: '1-7' }), // 8일 차이 → 안 셈
      ev('daily_start', 'c', '2026-11-20T01:00:00Z', { ref: '1-5' }),
      ev('daily_start', 'c', '2026-11-29T01:00:00Z', { ref: '1-5' }), // 짝(11-20)이 14일 창(11-28~12-11) 밖 → 안 셈
      ev('daily_start', 'e', '2026-12-02T01:00:00Z', { ref: '1-3' }),
      ev('daily_start', 'e', '2026-12-11T01:00:00Z', { ref: '1-4' }), // 다른 판 → 안 셈
    ])
    expect(relitigate(rs, Date.parse('2026-12-11T12:00:00Z'))).toEqual({ repeat: 1, dailyN: 4, fired: false }) // c는 11-29 조회가 창 안이라 N에 든다
    const many = parseRows(Array.from({ length: 10 }, (_, i) => ev('daily_start', `k${i}`, '2026-12-10T01:00:00Z', { ref: '1-9' })))
    expect(relitigate(many, Date.parse('2026-12-11T12:00:00Z')).fired).toBe(true) // 데일리 N=10
    const nine = parseRows(Array.from({ length: 9 }, (_, i) => ev('daily_start', `k${i}`, '2026-12-10T01:00:00Z', { ref: '1-9' })))
    expect(relitigate(nine, Date.parse('2026-12-11T12:00:00Z')).fired).toBe(false) // N=9
  })
  it('재론 트리거: 재조회 기기 3이면 발동, 2면 아니다', () => {
    const rep = (k: number) =>
      parseRows(
        Array.from({ length: k }, (_, i) => [
          ev('daily_start', `r${i}`, '2026-12-01T01:00:00Z', { ref: '1-7' }),
          ev('daily_start', `r${i}`, '2026-12-10T01:00:00Z', { ref: '1-7' }),
        ]).flat(),
      )
    expect(relitigate(rep(3), Date.parse('2026-12-11T12:00:00Z'))).toMatchObject({ repeat: 3, fired: true })
    expect(relitigate(rep(2), Date.parse('2026-12-11T12:00:00Z'))).toMatchObject({ repeat: 2, fired: false })
  })
})

/** 판정 입력 — 기준선 17일·비교 7일 기본값. 각 테스트가 필요한 칸만 바꾼다. */
const VBASE = { days: 17, NH: 0, PL: 0, H: 100, HB: 30 }
const VCMP = { days: 7, NH: 0, PL: 0, H: 10, HB: 3 }
const verdict = (o: { instr?: number; top?: number; total?: number; base?: Partial<typeof VBASE>; cmp?: Partial<typeof VCMP> } = {}) =>
  funnelVerdict({ instr: o.instr ?? 0, baseTop3: { top: o.top ?? 1, total: o.total ?? 10 }, base: { ...VBASE, ...o.base }, cmp: { ...VCMP, ...o.cmp } })

describe('#344 D-1210-03 판정 규칙(위에서부터 첫 해당)', () => {
  it('① 계측: puzzle_land 없는 challenge_start 기기-일 ≥1이면 다른 가지보다 먼저', () => {
    expect(verdict({ instr: 1, top: 10, total: 10 }).branch).toBe('계측')
    expect(verdict({ instr: 0 }).branch).not.toBe('계측')
  })
  it('② 기준선 오염: 상위 3기기 점유율 70%는 해당, 69%는 아님', () => {
    expect(verdict({ top: 7, total: 10 }).branch).toBe('기준선 오염')
    expect(verdict({ top: 69, total: 100 }).branch).toBe('판정 불가')
    expect(verdict({ top: 0, total: 0 }).branch).toBe('판정 불가')
  })
  it('③ 유입 구성 변화: 비홈 감소가 puzzle_land 감소의 70%면 해당, 그 아래는 아님(하루 평균)', () => {
    // 하루 평균 감소 = X_b/기준선 일수 − X_c/비교 일수. 기준선 17일·비교 5일(부분 창)로 정수를 맞춘다.
    // puzzle_land 34/17−0/5 = 2, 비홈 34/17−3/5 = 1.4 → 정확히 70%. 비홈 34/17−4/5 = 1.2 → 60%.
    expect(verdict({ base: { PL: 34, NH: 34 }, cmp: { days: 5, PL: 0, NH: 3 } }).branch).toBe('유입 구성 변화') // 2−0.6 = 1.4 = 70%
    expect(verdict({ base: { PL: 34, NH: 34 }, cmp: { days: 5, PL: 0, NH: 4 } }).branch).toBe('판정 불가') // 1.2 = 60%
    expect(verdict({ base: { PL: 0, NH: 34 }, cmp: { PL: 0, NH: 0 } }).branch).toBe('판정 불가') // puzzle_land 감소 없음
  })
  it('④ 동선: 홈 landing N=20이면 해당, N=19면 판정 불가(n=0 상한 3/N)', () => {
    // 기준선 비율 30% → 절반 15%. N=20: 상한 3/20=15%는 절반 '미만'이 아니다 → 기준선 비율을 40%로
    const base = { H: 100, HB: 40 }
    expect(verdict({ base, cmp: { H: 20, HB: 0 } }).branch).toBe('동선')
    expect(verdict({ base, cmp: { H: 19, HB: 0 } }).branch).toBe('판정 불가')
  })
  it('④ 동선: 상한이 기준선 비율의 정확히 절반이면 아님(미만)', () => {
    expect(verdict({ base: { H: 100, HB: 30 }, cmp: { H: 20, HB: 0 } }).branch).toBe('판정 불가')
    expect(verdict({ base: { H: 100, HB: 31 }, cmp: { H: 20, HB: 0 } }).branch).toBe('동선')
  })
  it('⑤ 그 밖은 판정 불가이고 근거를 적는다', () => {
    const v = verdict()
    expect(v.branch).toBe('판정 불가')
    expect(v.why).toContain('홈 landing 기기-일 10')
  })
})

describe('#344 보고 덩어리', () => {
  const NOW = Date.parse('2026-12-09T12:00:00Z')
  const base = Array.from({ length: 12 }, (_, i) => flow(`b${i}`, '2026-12-04', ['home', 'fs', 'pl', 'cs'])).flat()
  const cmp = Array.from({ length: 21 }, (_, i) => flow(`c${i}`, '2026-12-08', ['home', 'fs'])).flat()
  it('일별 표·창 요약·판정·재론 트리거 줄을 내고 기기 id를 적지 않는다', () => {
    const L = funnelLines(parseRows([...base, ...cmp]), NOW).join('\n')
    expect(L).toContain('### #344 일별 기기 퍼널')
    expect(L).toContain('| 2026-12-04 | 12 | 12 | 0 | 12 |')
    expect(L).toContain('기준선 11-20~12-06')
    expect(L).toContain('비교 12-07~12-13 (부분 3/7일)')
    expect(L).toContain('판정(D-1210-03, QA 제외 전): 동선')
    expect(L).toContain('판정(D-1210-03, QA 제외 후 · 기기 0): 동선')
    expect(L).toContain('재론 트리거')
    expect(L).not.toContain('미적용')
    expect(L).not.toMatch(/\b[bc]\d+\b/)
  })
  it('tag-qa landing 기기가 있으면 QA 제외 전·후 두 판정을 적는다', () => {
    const qa = [ev('landing', 'c0', '2026-11-25T01:00:00Z', { ref: 'tag-qa', v: 1 })]
    const L = funnelLines(parseRows([...base, ...cmp, ...qa]), NOW).join('\n')
    expect(L).toContain('판정(D-1210-03, QA 제외 전): 동선')
    expect(L).toContain('판정(D-1210-03, QA 제외 후 · 기기 1): 동선')
  })
  it('지표 파일 덩어리(failRetryLines) 끝에 붙는다 — daily-metrics.mjs는 바꾸지 않는다', () => {
    expect(failRetryLines([], NOW).join('\n')).toContain('### #344 일별 기기 퍼널')
  })
  it('퍼널이 실패해도 #296·#300 줄은 남고 실패 한 줄만 붙는다', () => {
    const L = failRetryLines([], NOW, () => {
      throw new Error('boom')
    }).join('\n')
    expect(L).toContain('### #296 play_first_move 진단')
    expect(L).toContain('### #344 일별 기기 퍼널: 실패 (boom)')
  })
})

// ── #312 QA 기기 제외(D-1209-11, 8·11회차) ───────────────────────────────────
// 제외 단위 = 기기(blob5). 제외 창 = 코호트 전체(11-20~), 7일 아님. QA 태그 = landing tag-qa·tag-other(src 변경 전 `?ref=qa` 값).
describe('#312 QA 기기 — 제외 집합', () => {
  it('QA 태그 = tag-qa(src 변경 뒤)와 tag-other(그 전까지 ?ref=qa가 기록되는 값)', () => {
    expect([...QA_LANDING_REFS].sort()).toEqual(['tag-other', 'tag-qa'])
  })
  it('코호트 안에 QA 태그 landing이 한 번이라도 있는 기기. 다른 유입·기기 id 없는 행·landing 밖 이벤트는 아니다', () => {
    const rs = parseRows([
      ev('landing', 'q', '2026-11-25T01:00:00Z', { ref: 'tag-qa', v: 1 }),
      ev('landing', 'p', '2026-12-08T01:00:00Z', { ref: 'tag-other', v: 0 }),
      ev('landing', 'p', '2026-12-09T01:00:00Z', { ref: 'direct', v: 1 }), // 같은 기기의 태그 없는 방문도 기기째 QA
      ev('landing', 'b', '2026-12-08T01:00:00Z', { ref: 'tag-bluesky', v: 1 }),
      ev('landing', 'r', '2026-12-08T01:00:00Z', { ref: 'ref-google', v: 0 }),
      ev('landing', 'n', '2026-12-08T01:00:00Z', { ref: 'direct', v: 1 }),
      ev('landing', '', '2026-12-08T01:00:00Z', { ref: 'tag-qa', v: 1 }), // 기기 id 없음 → 집합에 '' 없음
      ev('daily_start', 'x', '2026-12-08T01:00:00Z', { ref: 'tag-qa' }), // landing이 아니면 태그가 아니다
    ])
    expect([...qaDevices(rs)].sort()).toEqual(['p', 'q'])
  })
  it('tag-itch는 외부 유입 — QA 태그가 아니고, 그 기기는 퍼널 방문에 남는다(#427, D-1213-01)', () => {
    expect(QA_LANDING_REFS).not.toContain('tag-itch')
    const rs = parseRows([ev('landing', 'i', '2026-12-08T01:00:00Z', { ref: 'tag-itch', v: 1 })])
    expect(qaDevices(rs).size).toBe(0)
    expect(withoutDevices(rs, qaDevices(rs)).map((r) => r.d)).toEqual(['i'])
  })
  it('코호트 시작 경계: 11-19 23:59:59Z는 밖, 11-20 00:00:00Z는 안', () => {
    const rs = parseRows([
      ev('landing', 'before', '2026-11-19T23:59:59Z', { ref: 'tag-qa', v: 1 }),
      ev('landing', 'edge', '2026-11-20T00:00:00Z', { ref: 'tag-other', v: 1 }),
    ])
    expect([...qaDevices(rs)]).toEqual(['edge'])
  })
  it('기기째 뺀다 — landing 행만이 아니라 그 기기의 daily_start·challenge_* 행도. 기기 id 없는 행은 남긴다', () => {
    const rs = parseRows([
      ev('landing', 'q', '2026-12-05T01:00:00Z', { ref: 'tag-qa', v: 1 }),
      ev('daily_start', 'q', '2026-12-05T01:01:00Z', { ref: '1-9' }),
      ev('challenge_start', 'q', '2026-12-05T01:02:00Z', { ref: '1-9' }),
      ev('landing', 'a', '2026-12-05T01:00:00Z', { ref: 'direct', v: 1 }),
      ev('puzzle_land', '', '2026-12-05T01:00:00Z', { ref: 'other' }),
    ])
    const kept = withoutDevices(rs, qaDevices(rs))
    expect(kept.map((r) => `${r.e}:${r.d}`)).toEqual(['landing:a', 'puzzle_land:'])
    expect(withoutDevices(rs, new Set())).toBe(rs)
  })
  it("지표 파일 한 줄: 'QA 제외 기기 n'과 태그별 기기 수·적용 범위·한계", () => {
    const rs = parseRows([
      ev('landing', 'q', '2026-11-25T01:00:00Z', { ref: 'tag-qa', v: 1 }),
      ev('landing', 'p', '2026-12-08T01:00:00Z', { ref: 'tag-other', v: 0 }),
      ev('landing', 'p', '2026-12-09T01:00:00Z', { ref: 'tag-other', v: 1 }),
    ])
    const line = qaLine(rs, qaDevices(rs))
    expect(line).toMatch(/^- QA 제외 기기 2 /)
    expect(line).toContain('코호트 11-20~ 전체')
    expect(line).toContain('tag-qa 1 · tag-other 1')
    expect(line).toContain('태그 없이 들어온 팀 기기는 못 잡음')
    expect(qaLine([], new Set())).toMatch(/^- QA 제외 기기 0 /)
  })
})

describe('#312 QA 기기 — 재방문·데일리 연속(failRetryLines)', () => {
  const NOW = Date.parse('2026-12-09T12:00:00Z')
  // q: 11-21에 ?ref=qa로 한 번(7일 창 밖), 12-05·06에 태그 없이 다시 옴 + 데일리 조회 2일 → 7일 창에서도 빠져야 한다(코호트 전체 창)
  const rows = parseRows([
    ev('landing', 'q', '2026-11-21T01:00:00Z', { ref: 'tag-other', v: 1 }),
    ev('landing', 'q', '2026-12-05T01:00:00Z', { ref: 'direct', v: 1 }),
    ev('daily_start', 'q', '2026-12-05T01:01:00Z', { ref: '1-9' }),
    ev('landing', 'q', '2026-12-06T01:00:00Z', { ref: 'direct', v: 1 }),
    ev('daily_start', 'q', '2026-12-06T01:01:00Z', { ref: '1-2' }),
    ev('landing', 'a', '2026-12-05T02:00:00Z', { ref: 'direct', v: 1 }),
    ev('daily_start', 'a', '2026-12-05T02:01:00Z', { ref: '1-9' }),
  ])
  const L = failRetryLines(rows, NOW)
  const block = (name: string) => L.slice(L.indexOf(`**${name}**`) + 1, L.indexOf(`**${name}**`) + 7).join('\n')
  it("'QA 제외 기기 n' 한 줄이 #300 덩어리에 나온다", () => {
    expect(L.filter((l) => l.startsWith('- QA 제외 기기 '))).toHaveLength(1)
    expect(L.join('\n')).toContain('- QA 제외 기기 1 ')
  })
  it('7일 창: 7일 전에 태그가 찍힌 QA 기기도 빠진다 — 재방문·데일리 연속', () => {
    const b = block('7일')
    expect(b).toContain('재방문(코호트 1기기): D1 0/1 (표본 부족)')
    expect(b).toContain('2일 이상 0/1 (표본 부족)')
    expect(b).toContain('연속(조회 2일 이상) 0/1 (표본 부족)')
  })
  it('누적 창도 같은 집합으로 뺀다', () => {
    const b = block('누적 11-20~')
    expect(b).toContain('재방문(코호트 1기기)')
    expect(b).toContain('연속(조회 2일 이상) 0/1 (표본 부족)')
  })
  it('QA 기기만 있는 데이터: 코호트 0, 비율을 지어내지 않는다(NaN·Infinity 0)', () => {
    const only = parseRows([
      ev('landing', 'q', '2026-12-08T01:00:00Z', { ref: 'tag-qa', v: 1 }),
      ev('daily_start', 'q', '2026-12-08T01:01:00Z', { ref: '1-9' }),
      ev('daily_start', 'q', '2026-12-09T01:01:00Z', { ref: '1-2' }),
    ])
    const s = failRetryLines(only, NOW).join('\n')
    expect(s).toContain('재방문(코호트 0기기): D1 0/0 (표본 부족)')
    expect(s).toContain('연속(조회 2일 이상) 0/0 (표본 부족)')
    expect(s).not.toMatch(/NaN|Infinity/)
  })
})

describe('#312 QA 기기 — #344 퍼널 제외 전·후 두 판정', () => {
  const NOW = Date.parse('2026-12-09T12:00:00Z')
  // 기준선: 홈→보드 12/12. 비교: 홈 landing 19기기(보드 0) + QA 1기기 → 제외 전 N=20 '동선', 제외 후 N=19 '판정 불가'
  const base = Array.from({ length: 12 }, (_, i) => flow(`b${i}`, '2026-12-04', ['home', 'fs', 'pl', 'cs'])).flat()
  const cmp = Array.from({ length: 19 }, (_, i) => flow(`c${i}`, '2026-12-08', ['home', 'fs'])).flat()
  const qa = [ev('landing', 'q0', '2026-11-22T01:00:00Z', { ref: 'tag-other', v: 1 }), ...flow('q0', '2026-12-08', ['home', 'fs'])]
  it('QA 기기가 판정을 바꾸면 두 판정이 다르게 나온다', () => {
    const L = funnelLines(parseRows([...base, ...cmp, ...qa]), NOW).join('\n')
    expect(L).toContain('판정(D-1210-03, QA 제외 전): 동선')
    expect(L).toContain('판정(D-1210-03, QA 제외 후 · 기기 1): 판정 불가 — 홈 landing 기기-일 19 < 20')
    expect(L).toContain('제외 전과 다름')
  })
  it('퍼널 표·창 요약은 QA 제외 뒤 값이다', () => {
    const L = funnelLines(parseRows([...base, ...cmp, ...qa]), NOW).join('\n')
    expect(L).toContain('QA 제외 후')
    expect(L).toContain('| 2026-12-08 | 19 | 19 | 0 | 19 |')
    expect(L).toContain('| 2026-11-22 | 0 | 0 | 0 | 0 |') // QA 기기만 있던 날
  })
  it('QA 기기 0이면 두 판정이 같고 미적용이라 적지 않는다', () => {
    const L = funnelLines(parseRows([...base, ...cmp, ...flow('c19', '2026-12-08', ['home', 'fs'])]), NOW).join('\n')
    expect(L).toContain('판정(D-1210-03, QA 제외 전): 동선')
    expect(L).toContain('판정(D-1210-03, QA 제외 후 · 기기 0): 동선')
    expect(L).toContain('제외 전과 같음')
    expect(L).not.toContain('미적용')
  })
  it('QA 기기만 있는 날: 그 날 줄은 0이고 판정 두 줄은 그대로 나온다', () => {
    // puzzle_land 없는 Run → 제외 전 '계측', 제외 후에는 그 날이 비어 '판정 불가'
    const L = funnelLines(parseRows([ev('landing', 'q', '2026-12-08T01:00:00Z', { ref: 'tag-qa', v: 1 }), ...flow('q', '2026-12-08', ['home', 'cs'])]), NOW).join('\n')
    expect(L).toContain('| 2026-12-08 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0/0 (표본 부족) | 0/0 (표본 부족) |')
    expect(L).toContain('판정(D-1210-03, QA 제외 전): 계측')
    expect(L).toContain('판정(D-1210-03, QA 제외 후 · 기기 1): 판정 불가')
    expect(L).not.toMatch(/NaN|Infinity/)
  })
  it('재론 트리거도 QA 기기를 뺀 데일리 조회로 센다', () => {
    const many = Array.from({ length: 10 }, (_, i) => ev('daily_start', `k${i}`, '2026-12-08T01:00:00Z', { ref: '1-9' }))
    const tagged = [ev('landing', 'k0', '2026-11-30T01:00:00Z', { ref: 'tag-qa', v: 1 })]
    expect(funnelLines(parseRows(many), NOW).join('\n')).toContain('데일리 조회 기기 N=10(≥10) → 발동')
    expect(funnelLines(parseRows([...many, ...tagged]), NOW).join('\n')).toContain('데일리 조회 기기 N=9(≥10) → 미발동')
  })
})

// ── #344 남은 몫: 기간 병기(카드 정의 그대로 + 최근 7일) ──────────────────────
// 카드(12-10 작성)의 비교 창 12-07~13은 지났다. 판정 규칙·문턱·기준선(11-20~12-06)은 그대로 두고,
// 비교 창만 '최근 7일'(오늘 빼고 어제까지 완결된 UTC 7일)로 바꾼 판정을 한 줄 더 적는다.
describe('#344 기간 병기 — 카드 정의 그대로 + 최근 7일', () => {
  const NOW = Date.parse('2026-12-17T00:53:00Z') // 정기 지표 실행 시각 — 오늘(12-17)은 아직 거의 빈 날
  const lines = (rows: ReturnType<typeof ev>[]) => funnelLines(parseRows(rows), NOW)
  const recent = (L: string[]) => L.find((l) => l.startsWith('- 판정(D-1210-03, 최근 7일')) ?? ''
  const cardBefore = (L: string[]) => L.find((l) => l.startsWith('- 판정(D-1210-03, QA 제외 전)')) ?? ''
  const homes = (p: string, k: number, day: string) => Array.from({ length: k }, (_, i) => flow(`${p}${i}`, day, ['home', 'fs'])).flat()
  // 기준선(12-04): 홈→보드 12/12 = 100% → 절반 50%
  const base = Array.from({ length: 12 }, (_, i) => flow(`b${i}`, '2026-12-04', ['home', 'fs', 'pl', 'cs'])).flat()
  // 카드 비교 창(12-08): 홈 landing 20기기·보드 0 → 카드 정의 '동선'(상한 3/20 = 15% < 50%)
  const card = homes('c', 20, '2026-12-08')
  // 최근 7일(12-10~16): 홈 landing 19기기(첫날 10·끝날 9)·보드 0 + 비홈만 1기기. 창 밖: 12-09 홈 1(카드 창에만), 12-17 오늘 홈 1
  const rec19 = [...homes('r', 10, '2026-12-10'), ...homes('s', 9, '2026-12-16'), ...flow('n0', '2026-12-15', ['nonhome'])]
  const outside = [...homes('o', 1, '2026-12-09'), ...homes('t', 1, '2026-12-17')]

  it('최근 7일 = 오늘 빼고 어제까지 완결된 UTC 7일, 기준선(~12-06)과 겹치면 기준선 다음 날부터', () => {
    expect(RECENT_DAYS).toBe(7)
    expect(recentWindow('2026-12-17')).toEqual(['2026-12-10', '2026-12-16'])
    expect(recentWindow('2026-12-14')).toEqual(['2026-12-07', '2026-12-13']) // 카드 정의 창과 같아지는 날
    expect(recentWindow('2026-12-09')).toEqual(['2026-12-07', '2026-12-08'])
  })
  it('판정은 세 줄 — 카드 정의 그대로 두 줄(QA 제외 전·후) + 최근 7일 한 줄, 창 요약에도 최근 7일 줄', () => {
    const L = lines([...base, ...card, ...rec19, ...outside])
    expect(L.filter((l) => l.startsWith('- 판정(D-1210-03'))).toHaveLength(3)
    // 카드 창 12-07~13 = 12-08 20 + 12-09 1 + 12-10 10(두 창이 겹치는 날) = 31
    expect(cardBefore(L)).toMatch(/^- 판정\(D-1210-03, QA 제외 전\): 동선 — 홈→보드 진입 0\/31/)
    expect(L).toContain('- 비교 12-07~12-13 (7일): 방문 31 → 홈 landing 31/31 = 100% → 첫 붓기 31/31 = 100% · 보드 진입 0/31 = 0% · 상한 10% → Run 0/0 (표본 부족) → 클리어 0/0 (표본 부족)')
    // 최근 7일: 12-10·12-16 양끝 포함, 12-09·12-17(오늘) 제외 → 홈 19, 비홈 1
    expect(L.join('\n')).toContain('- 최근 7일 12-10~12-16 (7일): 방문 20 → 홈 landing 19/20 = 95% (방향만) → 첫 붓기 19/19 = 100% (방향만) · 보드 진입 0/19 = 0% (방향만) · 상한 16%')
    expect(recent(L)).toBe('- 판정(D-1210-03, 최근 7일 12-10~12-16 · 기준선·문턱 그대로, QA 제외 후 · 기기 0): 판정 불가 — 홈 landing 기기-일 19 < 20 · 홈→보드 상한 16% · 기준선 100% · 비홈 감소 -0.14/puzzle_land 감소 0.71 (제외 전 판정 불가 — 같음)')
    expect(L.join('\n')).not.toMatch(/\b[bcrsnot]\d+\b/) // 기기 id 미출력
  })
  it('최근 7일 N 경계: 홈 landing 20이면 동선, 19면 판정 불가(n=0 상한 3/N)', () => {
    expect(recent(lines([...base, ...rec19]))).toContain('): 판정 불가 — 홈 landing 기기-일 19 < 20')
    expect(recent(lines([...base, ...rec19, ...homes('x', 1, '2026-12-13')]))).toContain('): 동선 — 홈→보드 진입 0/20, 95% 상한 15% < 기준선 100%의 절반')
  })
  it('① 계측은 최근 7일 창에서 센다 — 카드 창이 깨끗하면 카드 줄은 계측이 아니다', () => {
    const L = lines([...base, ...card, ...flow('k0', '2026-12-15', ['home', 'cs'])])
    expect(recent(L)).toContain('): 계측 — 비교 창에 puzzle_land 없는 challenge_start 기기-일 1')
    expect(cardBefore(L)).toContain('): 동선')
  })
  it('② 기준선 오염은 기준선만 본다 — 점유율 70%면 두 창 모두 해당', () => {
    const top = [ev('puzzle_land', 'a', '2026-11-25T01:00:00Z', { w: 5 }), ...['b', 'c', 'd', 'e', 'f'].map((d) => ev('puzzle_land', d, '2026-11-25T01:00:00Z'))] // 상위 3 = 7/10
    const L = lines([...top, ...rec19])
    expect(cardBefore(L)).toContain('): 기준선 오염 — 기준선 상위 3기기 점유율 70% (7/10건)')
    expect(recent(L)).toContain('): 기준선 오염 — 기준선 상위 3기기 점유율 70% (7/10건)')
  })
  it('③ 유입 구성 변화: 최근 7일 하루 평균 비홈 감소가 puzzle_land 감소의 정확히 70%면 해당(카드 창은 아님)', () => {
    // 기준선 17일: puzzle_land 10기기-일, 비홈 7. 최근 7일: 둘 다 0 → 감소 10/17 대 7/17 = 70%. 카드 창(12-08): 비홈+puzzle_land 7 → 감소 음수
    const b = Array.from({ length: 10 }, (_, i) => flow(`p${i}`, '2026-11-25', i < 7 ? ['nonhome', 'pl'] : ['pl'])).flat()
    const c = Array.from({ length: 7 }, (_, i) => flow(`q${i}`, '2026-12-08', ['nonhome', 'pl'])).flat()
    const L = lines([...b, ...c, ...homes('h', 5, '2026-12-14')])
    expect(recent(L)).toContain('): 유입 구성 변화 — 하루 평균 비홈 landing 기기 감소 0.41 ≥ puzzle_land 기기 감소 0.59의 70%')
    expect(cardBefore(L)).toContain('): 판정 불가')
    // 최근 7일에 비홈 1기기-일이면 (7/17 − 1/7)/(10/17) ≈ 46% → 아님
    expect(recent(lines([...b, ...c, ...flow('h0', '2026-12-14', ['nonhome'])]))).toContain('): 판정 불가')
  })
  it('QA 기기가 최근 7일 판정을 바꾸면 제외 후 값과 제외 전 값을 한 줄에 적는다(#312)', () => {
    const qa = [ev('landing', 'q0', '2026-11-22T01:00:00Z', { ref: 'tag-qa', v: 1 }), ...flow('q0', '2026-12-12', ['home', 'fs'])]
    const line = recent(lines([...base, ...rec19, ...qa]))
    expect(line).toContain('QA 제외 후 · 기기 1): 판정 불가 — 홈 landing 기기-일 19 < 20')
    expect(line).toContain('(제외 전 동선 — 다름)')
  })
})
