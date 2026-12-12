// 데일리 매핑 고정(#345, D-1210-04 → #413 데일리 풀 v2). 데일리 No.1~400의 판을 리터럴 값으로 고정한다.
// 매핑은 `(k*step) % len`이라 풀 길이·순서가 바뀌면 그 구간의 모든 번호의 판이 함께 바뀐다
// (1판 추가: 과거 63일 중 58일). 지난 기록(localStorage 번호 키)과 공유한 번호가 다른 판을 가리키게 된다.
// #413(D-1212-01): v1 풀은 그대로 두고, 아직 오지 않은 9판 주기 경계 No.73(2026-12-20 UTC)부터 v2 풀(끝에 2-1~2-7, 16판)을 쓴다.
//   - No.1~72: 아래 v1 표(ROWS, #345 그대로·해시 그대로)와 하나라도 다르면 빨강 — 과거 번호 불변.
//   - No.73~400: v2 16판 주기 표(V2_CYCLE)와 하나라도 다르면 빨강.
// 이 테스트가 빨강이면 표를 새 값으로 덮어 초록으로 만들지 않는다. 시작 번호를 옮길 때(배포가 No.73 날을 넘긴 경우)는
// V2_START와 daily.ts DAILY_V2_START를 함께 다음 경계(82…)로 올린다. v1 표 범위가 그만큼 늘어날 뿐 v1 표 자체는 그대로다.
// 범위는 고정 No.1~400이다('오늘+365'처럼 실행 날짜에 따라 기대값이 움직이지 않게).
// 위치는 scripts/checks다 — src/lib/spill/**의 테스트는 blind-paths 경로라 측정 창에 넣을 수 없다(LOCK 1a8c00b 실측).
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { DAILY_V2_START, LAUNCH_UTC, dailyIdFor, dayNumber } from '../../src/lib/spill/client/daily'

const FIRST = 1
const LAST = 400

/** No.1~400의 레벨 id. 한 줄에 10개, 공백으로 나눈다. 구현을 import하지 않고 계산해 적었다(len 9, 보폭 2). */
const ROWS = [
  '1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2', // No.1~10
  '1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4', // No.11~20
  '1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6', // No.21~30
  '1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8', // No.31~40
  '1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10', // No.41~50
  '1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3', // No.51~60
  '1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5', // No.61~70
  '1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7', // No.71~80
  '1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9', // No.81~90
  '1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2', // No.91~100
  '1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4', // No.101~110
  '1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6', // No.111~120
  '1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8', // No.121~130
  '1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10', // No.131~140
  '1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3', // No.141~150
  '1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5', // No.151~160
  '1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7', // No.161~170
  '1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9', // No.171~180
  '1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2', // No.181~190
  '1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4', // No.191~200
  '1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6', // No.201~210
  '1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8', // No.211~220
  '1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10', // No.221~230
  '1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3', // No.231~240
  '1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5', // No.241~250
  '1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7', // No.251~260
  '1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9', // No.261~270
  '1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2', // No.271~280
  '1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4', // No.281~290
  '1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6', // No.291~300
  '1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8', // No.301~310
  '1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10', // No.311~320
  '1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3', // No.321~330
  '1-5 1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5', // No.331~340
  '1-7 1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7', // No.341~350
  '1-9 1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9', // No.351~360
  '1-2 1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2', // No.361~370
  '1-4 1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4', // No.371~380
  '1-6 1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6', // No.381~390
  '1-8 1-10 1-3 1-5 1-7 1-9 1-2 1-4 1-6 1-8', // No.391~400
]
const EXPECTED = ROWS.join(' ').split(' ')
/** EXPECTED.join(',')의 sha256 — 표를 손으로 고치면 여기서 먼저 걸린다. */
const EXPECTED_SHA256 = '5fd2d4cee85603bfa713858b07e8eee4e3a757d2a44c50fb68cbaa168508e5b3'

/** v2 시작 번호(#413). No.1~V2_START-1은 v1 표, V2_START~400은 V2_CYCLE. */
const V2_START = 73
/**
 * v2 한 바퀴(16일) — No.73부터 이 순서로 돈다. 구현을 import하지 않고 계산해 적었다
 * (풀 = v1 9판 + 2-1~2-7, 보폭 9: 0 9 2 11 4 13 6 15 8 1 10 3 12 5 14 7번째 판).
 */
const V2_CYCLE = '1-2 2-1 1-4 2-3 1-6 2-5 1-8 2-7 1-10 1-3 2-2 1-5 2-4 1-7 2-6 1-9'.split(' ')
/** No.73~400(328개)의 기대값 sha256 — V2_CYCLE을 손으로 고치면 여기서 걸린다. */
const V2_SHA256 = '01a83baae9656a3262b41cc098712ab356ac307daade5478576432d380ad8681'

const sha256 = (ids: string[]) => createHash('sha256').update(ids.join(',')).digest('hex')
const actual = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => dailyIdFor(from + i))
const v2Expected = () => Array.from({ length: LAST - V2_START + 1 }, (_, i) => V2_CYCLE[i % V2_CYCLE.length])
const diff = (got: string[], want: string[], from: number) =>
  got.flatMap((id, i) => (id === want[i] ? [] : [`No.${from + i} ${want[i]}→${id}`]))

describe('데일리 매핑 고정 No.1~400(#345·#413)', () => {
  it('v1 표는 400개이고 해시가 #345 그대로다', () => {
    expect(EXPECTED).toHaveLength(LAST - FIRST + 1)
    expect(sha256(EXPECTED)).toBe(EXPECTED_SHA256)
  })

  it('v2 시작 번호는 73(2026-12-20 UTC, v1 9판 주기 경계)이고 구현과 같다', () => {
    expect(DAILY_V2_START).toBe(V2_START)
    expect((V2_START - 1) % 9).toBe(0)
    expect(dayNumber(Date.UTC(2026, 11, 20))).toBe(V2_START)
  })

  it('과거 번호 불변: No.1~72 모두 v1 표와 같은 판이다', () => {
    const got = actual(FIRST, V2_START - 1)
    const changed = diff(got, EXPECTED, FIRST)
    expect(changed, `바뀐 번호 ${changed.length}개(앞 10개): ${changed.slice(0, 10).join(', ')}`).toEqual([])
  })

  it('No.73~400은 v2 16판 주기 표와 같은 판이다', () => {
    expect(V2_CYCLE).toHaveLength(16)
    expect(new Set(V2_CYCLE).size).toBe(16)
    const got = actual(V2_START, LAST)
    const changed = diff(got, v2Expected(), V2_START)
    expect(changed, `바뀐 번호 ${changed.length}개(앞 10개): ${changed.slice(0, 10).join(', ')}`).toEqual([])
    expect(sha256(got)).toBe(V2_SHA256)
  })

  it('v2: 2-1~2-7을 모두 담고, 2-1~2-7 밖의 W2 판은 없다', () => {
    const w2 = [...new Set(actual(FIRST, LAST))].filter((id) => id.startsWith('2-')).sort()
    expect(w2).toEqual(['2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7'])
  })

  it('연속한 두 날은 다른 판이다(No.1~400, 72→73 경계 포함)', () => {
    const got = actual(FIRST, LAST)
    const same = got.flatMap((id, i) => (i > 0 && id === got[i - 1] ? [`No.${FIRST + i - 1}·${FIRST + i} ${id}`] : []))
    expect(same).toEqual([])
    expect(dailyIdFor(72)).not.toBe(dailyIdFor(73))
  })

  it('반복 주기: v2 구간에서 같은 판은 정확히 16일마다(9일 → 16일), 경계를 넘어도 9일 미만으로 다시 나오지 않는다', () => {
    const got = actual(V2_START, LAST)
    for (let i = 0; i + 16 < got.length; i++) {
      expect(got[i + 16], `No.${V2_START + i}`).toBe(got[i])
      expect(got.slice(i + 1, i + 16), `No.${V2_START + i}`).not.toContain(got[i])
    }
    const last = new Map<string, number>()
    let minGap = Infinity
    for (let n = 55; n <= V2_START + 32; n++) {
      const id = dailyIdFor(n)
      const prev = last.get(id)
      if (prev !== undefined) minGap = Math.min(minGap, n - prev)
      last.set(id, n)
    }
    expect(minGap).toBeGreaterThanOrEqual(9)
  })

  it('앵커: No.62=1-7, No.63=1-9, No.65=1-4(12-12), No.66=1-6, No.72=1-9 / No.73=1-2, No.74=2-1', () => {
    expect(dailyIdFor(62)).toBe('1-7')
    expect(dailyIdFor(63)).toBe('1-9')
    expect(dailyIdFor(65)).toBe('1-4')
    expect(dailyIdFor(66)).toBe('1-6')
    expect(dailyIdFor(72)).toBe('1-9')
    expect(dailyIdFor(73)).toBe('1-2')
    expect(dailyIdFor(74)).toBe('2-1')
  })

  it('경계: 첫 번호·마지막 번호, 0 이하는 No.1과 같다', () => {
    expect(dailyIdFor(FIRST)).toBe('1-2')
    expect(dailyIdFor(LAST)).toBe(V2_CYCLE[(LAST - V2_START) % 16])
    expect(dailyIdFor(LAST)).toBe('2-7')
    expect(dailyIdFor(0)).toBe(dailyIdFor(1))
    expect(dailyIdFor(-3)).toBe(dailyIdFor(1))
  })

  it('날짜 → 번호 → 판: 출시일 No.1, 12-09 No.62, 12-10 No.63, 12-19 No.72(v1 끝), 12-20 No.73(v2 시작)(UTC 자정 경계 포함)', () => {
    const utc = (m: number, d: number, ms = 0) => Date.UTC(2026, m - 1, d) + ms
    expect(dayNumber(LAUNCH_UTC)).toBe(1)
    expect(dailyIdFor(dayNumber(LAUNCH_UTC))).toBe('1-2')
    expect(dayNumber(utc(12, 9))).toBe(62)
    expect(dailyIdFor(dayNumber(utc(12, 9)))).toBe('1-7')
    expect(dayNumber(utc(12, 10))).toBe(63)
    expect(dayNumber(utc(12, 10, 86_400_000 - 1))).toBe(63)
    expect(dayNumber(utc(12, 11))).toBe(64)
    expect(dailyIdFor(dayNumber(utc(12, 10)))).toBe('1-9')
    expect(dailyIdFor(dayNumber(utc(12, 19, 86_400_000 - 1)))).toBe('1-9')
    expect(dailyIdFor(dayNumber(utc(12, 20)))).toBe('1-2')
    expect(dailyIdFor(dayNumber(utc(12, 21)))).toBe('2-1')
  })
})
