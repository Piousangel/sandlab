import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { parseDevice, parseTrack } from './track'
import worker from './index'
import { trackEvent } from '../src/lib/sand/gallery'
import { LANDING_REFS } from '../src/lib/sand/landing'
import { SHARE_SURFACES, UA_CLASSES } from '../src/lib/sand/ua'
import { TOUCH_EVENTS } from '../scripts/north-star.mjs'
import { FIRST_MOVE_EVENT, firstMoveStats, parseRows, rawEventsSql } from '../scripts/metrics-report.mjs'

describe('parseTrack — /api/track 화이트리스트', () => {
  it('kofi_click은 ref 없이 허용', () => {
    expect(parseTrack({ event: 'kofi_click' })).toEqual({ event: 'kofi_click', ref: '', value: 0 })
  })
  it('챌린지 이벤트는 levelId(ref)와 잉크(value)를 싣는다', () => {
    expect(parseTrack({ event: 'challenge_clear', ref: 'fill-cup', value: 9294 })).toEqual({ event: 'challenge_clear', ref: 'fill-cup', value: 9294 })
    expect(parseTrack({ event: 'challenge_start', ref: 'lava-bridge' })).toEqual({ event: 'challenge_start', ref: 'lava-bridge', value: 0 })
    expect(parseTrack({ event: 'challenge_reset', ref: 'd-001' })?.ref).toBe('d-001')
    expect(parseTrack({ event: 'daily_start', ref: '1-4' })?.event).toBe('daily_start')
    expect(parseTrack({ event: 'daily_clear', ref: 'Bad Ref' })).toBeNull()
  })
  it('play_first_move(#215): 레벨 id + 첫 수까지 ms', () => {
    expect(parseTrack({ event: 'play_first_move', ref: '1-1', value: 4210 })).toEqual({ event: 'play_first_move', ref: '1-1', value: 4210 })
    expect(parseTrack({ event: 'play_first_move' })).toBeNull()
  })
  it('챌린지 이벤트에 ref가 없거나 형식이 틀리면 거부(AE 카디널리티 보호)', () => {
    expect(parseTrack({ event: 'challenge_start' })).toBeNull()
    expect(parseTrack({ event: 'challenge_start', ref: 'Fill Cup' })).toBeNull()
    expect(parseTrack({ event: 'challenge_start', ref: 'x'.repeat(41) })).toBeNull()
  })
  it('value는 0..1e7 정수만, 아니면 0', () => {
    expect(parseTrack({ event: 'challenge_clear', ref: 'a', value: -5 })?.value).toBe(0)
    expect(parseTrack({ event: 'challenge_clear', ref: 'a', value: 1.5 })?.value).toBe(0)
    expect(parseTrack({ event: 'challenge_clear', ref: 'a', value: 1e8 })?.value).toBe(0)
    expect(parseTrack({ event: 'challenge_clear', ref: 'a', value: '9' })?.value).toBe(0)
  })
  it('모르는 이벤트·잘못된 본문은 null', () => {
    expect(parseTrack({ event: 'pageview' })).toBeNull()
    expect(parseTrack(null)).toBeNull()
    expect(parseTrack('kofi_click')).toBeNull()
  })
})

describe('parseTrack — S1 계측(gpu_unsupported · puzzle_land · share_click)', () => {
  it('gpu_unsupported·puzzle_land는 UA 분류(kakao|insta|other)를 ref로 싣는다', () => {
    for (const ev of ['gpu_unsupported', 'puzzle_land']) {
      for (const ua of ['kakao', 'insta', 'other']) {
        expect(parseTrack({ event: ev, ref: ua })).toEqual({ event: ev, ref: ua, value: 0 })
      }
    }
    expect(parseTrack({ event: 'gpu_unsupported', ref: 'other', value: 1 })?.value).toBe(1)
  })
  it('UA 분류 밖의 ref·ref 없음은 거부(원시 UA 문자열이 AE로 새지 않게)', () => {
    expect(parseTrack({ event: 'gpu_unsupported' })).toBeNull()
    expect(parseTrack({ event: 'gpu_unsupported', ref: 'chrome' })).toBeNull()
    expect(parseTrack({ event: 'puzzle_land', ref: 'Mozilla/5.0 KAKAOTALK' })).toBeNull()
  })
  it('#301 hint_shown·watch_start: 레벨 id(ref) + 값, ref 없으면 거부', () => {
    expect(parseTrack({ event: 'hint_shown', ref: '1-3', value: 1 })).toEqual({ event: 'hint_shown', ref: '1-3', value: 1 })
    expect(parseTrack({ event: 'watch_start', ref: '2-5' })).toEqual({ event: 'watch_start', ref: '2-5', value: 0 })
    expect(parseTrack({ event: 'hint_shown' })).toBeNull()
    expect(parseTrack({ event: 'watch_start', ref: 'Bad Ref' })).toBeNull()
  })
  it('#301 challenge_clear x = [moves, par] 작은 정수 2개만 싣고, 틀리면 x만 버린다(이벤트는 받는다)', () => {
    expect(parseTrack({ event: 'challenge_clear', ref: '1-3', value: 900, x: [4, 3] })).toEqual({ event: 'challenge_clear', ref: '1-3', value: 900, extra: [4, 3] })
    for (const x of [[4], [4, 3, 1], [4.5, 3], [-1, 3], [4, 10000], ['4', 3], 'x', null]) {
      expect(parseTrack({ event: 'challenge_clear', ref: '1-3', value: 900, x })).toEqual({ event: 'challenge_clear', ref: '1-3', value: 900 })
    }
    // 다른 이벤트의 x는 계속 버린다 — challenge_fail만 3개, challenge_clear만 2개
    expect(parseTrack({ event: 'challenge_start', ref: '1-3', x: [4, 3] })).toEqual({ event: 'challenge_start', ref: '1-3', value: 0 })
    expect(parseTrack({ event: 'challenge_fail', ref: '1-3', x: [4, 3] })).toEqual({ event: 'challenge_fail', ref: '1-3', value: 0 })
    expect(parseTrack({ event: 'challenge_fail', ref: '1-3', x: [1, 2, 5] })?.extra).toEqual([1, 2, 5])
  })
  it('share_click은 정해진 공유 지점만 ref로 허용', () => {
    for (const s of ['sandbox-link', 'sandbox-copy', 'sandbox-share', 'daily', 'level']) {
      expect(parseTrack({ event: 'share_click', ref: s })).toEqual({ event: 'share_click', ref: s, value: 0 })
    }
    expect(parseTrack({ event: 'share_click' })).toBeNull()
    expect(parseTrack({ event: 'share_click', ref: 'twitter' })).toBeNull()
  })
})

describe('parseTrack — landing(유입 분류)', () => {
  it('고정 분류만 허용', () => {
    for (const r of ['tag-bluesky', 'tag-other', 'ref-google', 'ref-other', 'direct']) {
      expect(parseTrack({ event: 'landing', ref: r })).toEqual({ event: 'landing', ref: r, value: 0 })
    }
  })
  it('임의 호스트·태그·ref 없음은 거부(카디널리티 보호)', () => {
    expect(parseTrack({ event: 'landing', ref: 'evil.example.com' })).toBeNull()
    expect(parseTrack({ event: 'landing', ref: 'tag-whatever' })).toBeNull()
    // #312: 사람 QA 태그는 허용 목록 안(지표 스크립트가 기기째 뺀다)
    expect(parseTrack({ event: 'landing', ref: 'tag-qa', value: 1 })).toEqual({ event: 'landing', ref: 'tag-qa', value: 1 })
    expect(parseTrack({ event: 'landing' })).toBeNull()
  })
})

describe('parseTrack — S1 value는 화면 코드만(리뷰 5)', () => {
  it('gpu_unsupported value는 0(홈)·1(퍼즐)만, 그 밖은 거부', () => {
    expect(parseTrack({ event: 'gpu_unsupported', ref: 'kakao', value: 0 })?.value).toBe(0)
    expect(parseTrack({ event: 'gpu_unsupported', ref: 'kakao', value: 1 })?.value).toBe(1)
    expect(parseTrack({ event: 'gpu_unsupported', ref: 'kakao', value: 5 })).toBeNull()
    expect(parseTrack({ event: 'gpu_unsupported', ref: 'kakao', value: 9294 })).toBeNull()
  })
  it('puzzle_land value는 0만, 그 밖은 거부', () => {
    expect(parseTrack({ event: 'puzzle_land', ref: 'insta' })?.value).toBe(0)
    expect(parseTrack({ event: 'puzzle_land', ref: 'insta', value: 1 })).toBeNull()
  })
})

describe('북극성 계측(11-20) — first_stroke · landing 홈 표시 · 기기 id', () => {
  it('first_stroke는 ref home만, value는 1(홈 landing 세션)·0만', () => {
    expect(parseTrack({ event: 'first_stroke', ref: 'home' })).toEqual({ event: 'first_stroke', ref: 'home', value: 0 })
    expect(parseTrack({ event: 'first_stroke', ref: 'home', value: 1 })?.value).toBe(1)
    expect(parseTrack({ event: 'first_stroke', ref: 'home', value: 999 })?.value).toBe(0)
    expect(parseTrack({ event: 'first_stroke' })).toBeNull()
    expect(parseTrack({ event: 'first_stroke', ref: 'gallery' })).toBeNull()
  })
  it('landing value는 1(홈 진입)만 살리고 나머지는 0 — 옛 클라이언트(value 없음)도 받는다', () => {
    expect(parseTrack({ event: 'landing', ref: 'direct', value: 1 })?.value).toBe(1)
    expect(parseTrack({ event: 'landing', ref: 'direct' })?.value).toBe(0)
    expect(parseTrack({ event: 'landing', ref: 'direct', value: 7 })?.value).toBe(0)
    expect(parseTrack({ event: 'landing', ref: 'tag-threads', value: 1 })).toEqual({ event: 'landing', ref: 'tag-threads', value: 1 })
    expect(parseTrack({ event: 'landing', ref: 'ref-threads' })?.ref).toBe('ref-threads')
  })
  it('parseDevice: UUID·폴백 형식만, 그 밖은 빈 값(원시 문자열이 AE로 새지 않는다)', () => {
    expect(parseDevice({ event: 'x', d: '3f2b8c1e-9a4d-4e7b-8c2a-1b2c3d4e5f60' })).toBe('3f2b8c1e-9a4d-4e7b-8c2a-1b2c3d4e5f60')
    expect(parseDevice({ d: 'm3x9k2-ab12cd34ef' })).toBe('m3x9k2-ab12cd34ef')
    expect(parseDevice({ d: 'short' })).toBe('')
    expect(parseDevice({ d: 'x'.repeat(41) })).toBe('')
    expect(parseDevice({ d: 'Mozilla/5.0 (iPhone)' })).toBe('')
    expect(parseDevice({ d: 'user@example.com' })).toBe('')
    expect(parseDevice({ d: 12345678 })).toBe('')
    expect(parseDevice({})).toBe('')
    expect(parseDevice(null)).toBe('')
  })
  it('봇 UA(JS 실행 크롤러·헤드리스)는 기기 id를 버린다 — 렌더마다 새 id로 북극성이 부풀지 않게', () => {
    const d = '3f2b8c1e-9a4d-4e7b-8c2a-1b2c3d4e5f60'
    expect(parseDevice({ d }, 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe('')
    expect(parseDevice({ d }, 'Mozilla/5.0 HeadlessChrome/120.0')).toBe('')
    expect(parseDevice({ d }, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1')).toBe(d)
  })
  it('기기 id가 있어도 parseTrack 판정은 그대로(이벤트 화이트리스트가 우선)', () => {
    expect(parseTrack({ event: 'pageview', d: '3f2b8c1e-9a4d-4e7b-8c2a-1b2c3d4e5f60' })).toBeNull()
    expect(parseTrack({ event: 'kofi_click', d: 'bad id!' })).toEqual({ event: 'kofi_click', ref: '', value: 0 })
  })
})

// #296: '7일 누적 1'을 결함으로 의심했던 세 고리 — 클라이언트 이름 ↔ 서버 허용 목록 ↔ 지표 스크립트 열 — 가 끊기면 빨개진다.
const SRC = join(__dirname, '../src')
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const f = join(dir, e.name)
    if (e.isDirectory()) return sources(f)
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [f] : []
  })
}
/** 클라이언트가 보내는 이벤트 이름: trackEvent('…') 리터럴 + 이벤트 헬퍼(src/lib/spill/client)의 event: '…'. */
function sentEvents(): Set<string> {
  const out = new Set<string>()
  for (const f of sources(SRC)) {
    const text = readFileSync(f, 'utf8')
    for (const m of text.matchAll(/trackEvent\(\s*'([a-z_]+)'/g)) out.add(m[1])
    if (f.includes(join('lib', 'spill', 'client'))) for (const m of text.matchAll(/\bevent:\s*'([a-z_]+)'/g)) out.add(m[1])
  }
  return out
}

describe('#296 계측 계약 — 클라이언트가 보내는 이벤트 = 서버가 받는 이벤트 = 지표가 세는 이벤트', () => {
  const sent = sentEvents()
  it('클라이언트 소스에서 이벤트 이름을 찾는다(스캔이 비어 조용히 통과하지 않게)', () => {
    expect(sent.has(FIRST_MOVE_EVENT)).toBe(true)
    expect(sent.has('puzzle_land')).toBe(true)
    expect(sent.has('challenge_fail')).toBe(true) // 헬퍼(stuck.ts) 쪽
    expect(sent.size).toBeGreaterThanOrEqual(15)
  })
  it('클라이언트가 보내는 이벤트는 모두 허용 목록이 받는다(허용 목록 누락·이름 바뀜 = 빨강)', () => {
    const refs: (string | undefined)[] = ['1-3', ...UA_CLASSES, ...LANDING_REFS, ...SHARE_SURFACES, 'home', undefined]
    const dropped = [...sent].filter((event) => !refs.some((ref) => parseTrack({ event, ref, value: 0 }) !== null))
    expect(dropped).toEqual([])
  })
  it('지표 스크립트가 세는 이벤트 이름은 클라이언트가 실제로 보내는 이름이다', () => {
    for (const e of [FIRST_MOVE_EVENT, 'puzzle_land', 'challenge_start', 'challenge_clear', 'challenge_fail', ...TOUCH_EVENTS]) expect(sent.has(e), e).toBe(true)
  })
})

describe('#296 play_first_move 비컨 → 워커 → AE 열 → 지표 스크립트(첫 Run까지 시간)', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('클라이언트 본문이 그대로 AE에 blob4=판·blob5=기기·double2=ms로 쓰이고, 지표 쿼리가 같은 열을 읽어 중앙값을 낸다', async () => {
    const beacons: Blob[] = []
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) })
    vi.stubGlobal('navigator', { sendBeacon: (url: string, b: Blob) => (url === '/api/track' ? beacons.push(b) > 0 : false) })
    trackEvent(FIRST_MOVE_EVENT, '1-3', 3244) // SpillPlayer 'action' 분기와 같은 인자 모양(이벤트, 레벨 id, 착지→첫 수 ms)
    expect(beacons).toHaveLength(1)
    const body = await beacons[0].text()
    const device = JSON.parse(body).d
    expect(device).toMatch(/^[0-9a-f-]{36}$/)

    const points: { blobs: string[]; doubles: number[] }[] = []
    const env = { AE: { writeDataPoint: (p: { blobs: string[]; doubles: number[] }) => void points.push(p) }, ASSETS: { fetch: async () => new Response('') }, DB: {} }
    const req = new Request('https://sandlab.app/api/track', {
      method: 'POST',
      body,
      headers: { 'content-type': 'application/json', referer: 'https://sandlab.app/play/1-3', 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1' },
    })
    expect((await worker.fetch(req, env as never)).status).toBe(204)
    expect(points).toHaveLength(1)
    expect(points[0].blobs).toEqual([FIRST_MOVE_EVENT, 'sandlab.app', '', '1-3', device])
    expect(points[0].doubles).toEqual([1, 3244])

    // AE SQL이 돌려줄 행을 지표 쿼리의 열 이름(blobN/doubleN AS 별칭) 그대로 만든다 — 쿼리가 다른 열을 읽으면 여기서 어긋난다
    const row: Record<string, unknown> = { t: '2026-12-14 08:00:00', w: 1 }
    for (const [, kind, n, alias] of rawEventsSql(30).matchAll(/\b(blob|double)(\d+) AS (\w+)/g)) {
      row[alias] = kind === 'blob' ? points[0].blobs[Number(n) - 1] : points[0].doubles[Number(n) - 1]
    }
    const rows = parseRows([row])
    expect(rows[0]).toMatchObject({ e: FIRST_MOVE_EVENT, ref: '1-3', d: device, v: 3244 })
    expect(firstMoveStats(rows)).toMatchObject({ n: 1, medianMs: 3244 })
  })
})
