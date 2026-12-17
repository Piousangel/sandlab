// 허브 lastmod(#371, D-1210-11 조건 ⑥) — 값은 실제 `<main>` 변경일(근거 커밋)이거나 비어 있어야 한다. 빌드일로 채우면 빨강.
import { afterEach, describe, expect, it, vi } from 'vitest'
import sitemap from '@/app/sitemap'
import { SITE } from '@/lib/site'
import { HUB_MAIN_UPDATED, HUB_PATHS, PRIVACY_MAIN_UPDATED, hubLastmod } from './hub-lastmod'
import { PLAY_TEMPLATE_UPDATED } from './play-lastmod'

const kstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10)
const urlOf = (p: string) => (p === '/' ? SITE : `${SITE}${p}`)
const hubEntries = () => new Map(sitemap().filter((e) => HUB_PATHS.some((p) => urlOf(p) === e.url)).map((e) => [e.url, e]))

afterEach(() => {
  vi.useRealTimers()
})

describe('허브 lastmod — 근거 있는 날짜만', () => {
  it('허브 5곳(/·/gallery·/daily·/play·/learn)을 모두 적는다(값 또는 null)', () => {
    expect([...HUB_PATHS].sort()).toEqual(['/', '/daily', '/gallery', '/learn', '/play'])
    for (const p of HUB_PATHS) expect(p in HUB_MAIN_UPDATED, p).toBe(true)
  })

  it('날짜가 있으면 근거 커밋(7자 이상 SHA)·PR이 붙고, 유효한 KST 날짜이며 미래가 아니다(/privacy 표 포함, #477)', () => {
    for (const p of [...HUB_PATHS, '/privacy' as const]) {
      const e = p === '/privacy' ? PRIVACY_MAIN_UPDATED : HUB_MAIN_UPDATED[p]
      if (!e) continue
      expect(e.date, p).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(e.date)), p).toBe(false)
      expect(e.date <= kstToday(), `${p} 미래 날짜 ${e.date}`).toBe(true)
      expect(e.commit, p).toMatch(/^[0-9a-f]{7,40}$/)
      expect(e.pr, p).toMatch(/^#\d+$/)
    }
  })

  it('sitemap 허브 항목의 lastmod = 표의 날짜, 증명 못 한 허브는 lastmod 없음', () => {
    const m = hubEntries()
    expect(m.size).toBe(HUB_PATHS.length)
    for (const p of HUB_PATHS) {
      const e = m.get(urlOf(p))!
      const want = HUB_MAIN_UPDATED[p]?.date
      if (want) expect(e.lastModified, p).toBe(want)
      else expect(e.lastModified, `${p}: 증명 못 한 허브에 lastmod가 붙었다`).toBeUndefined()
      expect(hubLastmod(p), p).toBe(want)
    }
  })

  it('증명 못 한 허브(null)는 lastmod가 비고, 빌드일·오늘·다른 허브 날짜로 채우지 않는다', () => {
    const table = { ...HUB_MAIN_UPDATED, '/gallery': null, '/daily': null }
    expect(hubLastmod('/gallery', table)).toBeUndefined()
    expect(hubLastmod('/daily', table)).toBeUndefined()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2030-01-01T03:00:00Z'))
    expect(hubLastmod('/gallery', table)).toBeUndefined()
    expect(hubLastmod('/', table)).toBe(HUB_MAIN_UPDATED['/']?.date)
  })

  it('빌드 시계와 무관하다 — 시스템 시각을 2030-01-01로 바꿔도 허브 lastmod가 같다(빌드일로 채우지 않는다)', () => {
    const before = [...hubEntries()].map(([u, e]) => [u, e.lastModified])
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2030-01-01T03:00:00Z'))
    const after = [...hubEntries()].map(([u, e]) => [u, e.lastModified])
    expect(after).toEqual(before)
    for (const [, d] of after) expect(String(d ?? '')).not.toMatch(/^2030-/)
  })

  // 이슈 #371 범위 4의 '/play 허브 ≥ PLAY_TEMPLATE_UPDATED' 규칙은 넣지 않는다: 실측상 /play 허브 `<main>`은 12-02(#180) 뒤로 그대로고
  // #256(12-09)은 레벨 화면만 바꿨다. 그 규칙을 지키려면 /play 허브 날짜를 사실보다 올려야 한다(D-1210-11 '실제 변경일만'과 충돌).
  // (12-17 재실측: /play 허브는 12-14 #445 등으로 바뀌었다. 허브와 레벨 화면은 따로 바뀐다는 위 이유는 그대로다.
  //  레벨 공개 → /play 허브 규칙은 lastmod-main-changes.test.ts '/play 허브 ≥ 모든 공개일'.)
})

describe('/play/<id> lastmod 정정', () => {
  it('공통 틀 날짜는 #256(12-09) — 12-03이 아니다', () => {
    expect(PLAY_TEMPLATE_UPDATED).toBe('2026-12-09')
    for (const e of sitemap().filter((x) => /\/play\/[^/]+$/.test(x.url))) expect(String(e.lastModified) >= '2026-12-09', e.url).toBe(true)
  })
})
