// sitemap lastmod = 그 URL `<main>`이 실제로 바뀐 날(#371, D-1210-11 · D-1217-01 조건 ⑥). 빌드일·오늘로 채우지 않는다.
// 관측 표는 check-live 예약 run 아티팩트의 라이브 mainHash를 이어 비교한 결과다(12-17 재실측, run 14개 12-09 48247009611 ~ 12-17 49923222901).
// 그날 `<main>`이 바뀌거나 생긴 URL은 lastmod가 그날 이후여야 하고, 그 창 내내 안 바뀐 URL은 날짜가 올라가면 안 된다.
import { afterEach, describe, expect, it, vi } from 'vitest'
import sitemap from '@/app/sitemap'
import { SITE } from '@/lib/site'
import { ARTICLES } from '@/lib/learn/articles'
import { LEVELS } from '@/lib/spill/levels'
import { ordered } from '@/lib/spill/client/catalog'
import { hubLastmod } from './hub-lastmod'
import { GUIDE_PAGE_UPDATED, LEVEL_RELEASED, guideLastmod, playLastmod, type LevelRelease } from './play-lastmod'
import { LEARN_LIST_EDITED, articleLastmod, learnListUpdated } from './learn-lastmod'

const kstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10)
const lastmods = () => new Map(sitemap().map((e) => [e.url.slice(SITE.length) || '/', e.lastModified === undefined ? undefined : String(e.lastModified)]))

// run 49094119159(12-13 18:43 KST) → 49221722357(12-14 14:45 KST): `<main>` 바뀜 19 + 생김 5. 그 창의 사이트 배포는 모두 12-14 KST.
const OBSERVED: ReadonlyArray<{ date: string; changed: readonly string[]; created: readonly string[] }> = [
  {
    date: '2026-12-14',
    changed: [
      '/', '/daily', '/play', '/learn',
      '/play/2-2', '/play/2-3', '/play/2-4', '/play/2-5', '/play/2-6', '/play/2-7', '/play/2-7/guide',
      '/learn/history-of-falling-sand-games', '/learn/how-sand-piles-in-spill', '/learn/how-spill-puzzles-are-checked',
      '/learn/how-water-flows-in-spill', '/learn/ice-steam-and-lava', '/learn/margolus-falling-sand',
      '/learn/materials-as-data', '/learn/spill-reaction-rules',
    ],
    created: ['/play/2-8', '/play/2-8/guide', '/play/2-9', '/play/2-9/guide', '/learn/acid-versus-stone'],
  },
  // #245(9225894, 12-17 10:06 KST 머지): 로컬 build:prod `<main>` 해시 vs 12-17 07:41 라이브 run 49923222901 — 다른 URL은 이 11개뿐
  {
    date: '2026-12-17',
    changed: [
      '/learn',
      '/learn/acid-versus-stone', '/learn/history-of-falling-sand-games', '/learn/how-sand-piles-in-spill',
      '/learn/how-spill-puzzles-are-checked', '/learn/how-water-flows-in-spill', '/learn/ice-steam-and-lava',
      '/learn/margolus-falling-sand', '/learn/materials-as-data', '/learn/spill-reaction-rules',
    ],
    created: ['/learn/measuring-puzzle-difficulty'],
  },
  // #475 copy-audit-1217(12-17 머지 전제): 공개 글 사실 정정. 로컬 build:prod pr4-gate --main-only(main 7e05af3 → b3d77f4) changed 15 · added 0 · removed 0
  {
    date: '2026-12-17',
    changed: [
      '/daily', '/learn',
      '/learn/acid-versus-stone', '/learn/how-spill-puzzles-are-checked', '/learn/how-water-flows-in-spill',
      '/learn/margolus-falling-sand', '/learn/spill-reaction-rules',
      '/play/1-1/guide', '/play/1-5/guide', '/play/1-7', '/play/1-7/guide',
      '/play/2-2', '/play/2-2/guide', '/play/2-8', '/play/2-9/guide',
    ],
    created: [],
  },
  // #479(#477, 12-17 머지 전제): /privacy 전송·저장 목록 정정 + /daily 클리어·방문자 수 문장. pr4-gate --main-only(main 224a6f5 → 5c96dba) changed 2 · added 0 · removed 0
  { date: '2026-12-17', changed: ['/daily', '/privacy'], created: [] },
  // #664(12-29 Sandlab 3.0 prod port & AdSense editorial expansion): /, /daily, /gallery, /privacy updated; /guide, /recipes, /puzzles, /changelog created
  { date: '2026-12-29', changed: ['/', '/daily', '/gallery', '/privacy'], created: ['/guide', '/recipes', '/puzzles', '/changelog'] },
]

// 12-09 run ~ 12-17 run 내내(+ #245 로컬 빌드) `<main>` 바뀜 0 — 이 URL들의 날짜를 올리면 신선도 조작이다(lastmod가 있으면 12-14보다 앞이어야 한다)
// 그 뒤 관측 표(OBSERVED)에 바뀐 것으로 올라간 URL만 뺀다 — 나머지(예: 공략만 고친 /play/1-1·1-5 레벨 화면)는 계속 날짜가 그대로여야 한다
const OLD_LEVELS = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10', '2-1']
const CHANGED_LATER = new Set(OBSERVED.flatMap((o) => [...o.changed, ...o.created]))
const UNCHANGED_SINCE_1209 = [
  '/gallery',
  ...OLD_LEVELS.map((id) => `/play/${id}`),
  ...[...OLD_LEVELS, '2-2', '2-3', '2-4', '2-5', '2-6'].map((id) => `/play/${id}/guide`),
].filter((p) => !CHANGED_LATER.has(p))

afterEach(() => {
  vi.useRealTimers()
})

describe('관측된 `<main>` 변경 → sitemap lastmod', () => {
  const m = lastmods()
  const isIndexed = (p: string) => !/^\/play\/[^/]+(\/guide)?$/.test(p)
  for (const o of OBSERVED) {
    const indexedUrls = [...o.changed, ...o.created].filter(isIndexed)
    it(`${o.date}에 바뀌거나 생긴 색인 ${indexedUrls.length}개 URL의 lastmod ≥ ${o.date}`, () => {
      const late = indexedUrls.filter((p) => !(m.has(p) && (m.get(p) ?? '') >= o.date)).map((p) => `${p}=${m.get(p)}`)
      expect(late, `lastmod가 ${o.date}보다 이르거나 없다`).toEqual([])
    })
  }

  it('안 바뀐 색인 URL(/learn)은 12-29로 근거 없이 올라가지 않았다', () => {
    expect(m.get('/learn')).toBe('2026-12-17')
  })

  it('빌드 시계와 무관하다 — 시스템 시각을 2030-01-01로 바꿔도 모든 lastmod가 같다', () => {
    const before = [...lastmods()]
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2030-01-01T03:00:00Z'))
    const after = [...lastmods()]
    expect(after).toEqual(before)
    for (const [p, d] of after) {
      expect(String(d ?? ''), p).not.toMatch(/^2030-/)
      if (d) expect(d <= kstToday(), `${p} 미래 날짜 ${d}`).toBe(true)
    }
  })
})

describe('레벨 공개 → 새 판·앞 판 화면·공략·/play 허브', () => {
  const ids = ordered(LEVELS).map((l) => l.id)

  it('LEVEL_RELEASED·GUIDE_PAGE_UPDATED는 있는 판 id만, 유효한 KST 날짜(미래 아님)·PR 번호', () => {
    const dates: [string, string][] = [
      ...Object.entries(LEVEL_RELEASED).map(([id, r]): [string, string] => [id, r.date]),
      ...Object.entries(GUIDE_PAGE_UPDATED),
    ]
    for (const [id, d] of dates) {
      expect(ids, id).toContain(id)
      expect(d, id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(d)), id).toBe(false)
      expect(d <= kstToday(), `${id} 미래 날짜 ${d}`).toBe(true)
    }
    for (const [id, r] of Object.entries(LEVEL_RELEASED)) expect(r.pr, id).toMatch(/^#\d+$/)
  })

  it('첫 공개일 행 뒤의 판은 모두 공개일이 있다 — 레벨 공개 PR이 한 줄을 빠뜨리면 빨강', () => {
    const first = ids.findIndex((id) => id in LEVEL_RELEASED)
    expect(first).toBeGreaterThanOrEqual(0)
    expect(ids.slice(first).filter((id) => !(id in LEVEL_RELEASED))).toEqual([])
  })

  it('/play 허브 ≥ 모든 공개일(새 판 = 목록에 새 칸) — hub-lastmod.ts /play를 빠뜨리면 빨강', () => {
    const newest = Object.values(LEVEL_RELEASED).reduce((d, r) => (r.date > d ? r.date : d), '')
    expect(hubLastmod('/play') ?? '').toBeTruthy()
    expect((hubLastmod('/play') ?? '') >= newest, `/play ${hubLastmod('/play')} < ${newest}`).toBe(true)
  })

  it('공개일 하나가 새 판 화면·공략, 앞 판 화면·공략(다음 판 링크), 뒤 판 공략(prev 링크)만 올린다', () => {
    const t: Record<string, LevelRelease> = { '2-5': { date: '2026-12-16', pr: '#1' } }
    expect(playLastmod('2-5', t)).toBe('2026-12-16')
    expect(guideLastmod('2-5', t)).toBe('2026-12-16')
    expect(playLastmod('2-4', t)).toBe('2026-12-16') // 앞 판 화면의 다음 판 링크
    expect(guideLastmod('2-4', t)).toBe('2026-12-16') // 앞 판 공략의 next 링크
    expect(guideLastmod('2-6', t)).toBe('2026-12-16') // 순서 중간에 넣은 판 → 뒤 판 공략의 prev 링크
    expect(playLastmod('2-6', t)).toBe(playLastmod('2-6', {})) // 레벨 화면에는 앞 판 링크가 없다
    expect(playLastmod('2-3', t)).toBe(playLastmod('2-3', {}))
    expect(guideLastmod('2-3', t)).toBe(guideLastmod('2-3', {}))
    expect(guideLastmod('no-such-level', t)).toBeUndefined()
  })
})

describe('장문 공개 → 모든 장문(다른 글 목록)·/learn 허브', () => {
  it('모든 장문 lastmod ≥ 최신 published(목록이 `<main>` 안), 그 글 updated보다 이르지 않다', () => {
    const list = learnListUpdated()
    for (const a of ARTICLES) {
      expect(articleLastmod(a) >= list, a.slug).toBe(true)
      expect(articleLastmod(a) >= a.updated, a.slug).toBe(true)
    }
  })

  it('/learn 허브 ≥ 모든 장문 published·updated(목록에 글마다 updated가 찍힌다) — 장문 공개·수정 PR이 hub-lastmod.ts /learn을 빠뜨리면 빨강', () => {
    const newest = ARTICLES.reduce((d, a) => [a.published, a.updated, d].reduce((x, y) => (y > x ? y : x)), learnListUpdated())
    expect((hubLastmod('/learn') ?? '') >= newest, `/learn ${hubLastmod('/learn')} < ${newest}`).toBe(true)
  })

  it('새 글 하나가 목록 날짜를 그 글 published로 올리고, 그보다 늦은 updated는 그대로 둔다', () => {
    const all = [{ published: '2026-10-09' }, { published: '2026-12-17' }]
    expect(learnListUpdated(all)).toBe('2026-12-17')
    expect(articleLastmod({ updated: '2026-12-04' }, all)).toBe('2026-12-17')
    expect(articleLastmod({ updated: '2026-12-20' }, all)).toBe('2026-12-20')
    // 기존 글 제목·순서만 바뀐 날(LEARN_LIST_EDITED)도 목록 날짜다
    expect(learnListUpdated(all, '2026-12-21')).toBe('2026-12-21')
    // 표 값은 비었거나 유효한 KST 날짜(미래 아님)
    if (LEARN_LIST_EDITED !== null) {
      expect(LEARN_LIST_EDITED).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(LEARN_LIST_EDITED <= kstToday()).toBe(true)
    }
  })
})
