import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { SITE } from '@/lib/site'
import { SEO, SITE_JSON_LD, ogTitleOf, seoMetadata } from './seo-meta'

// 카드 #409 오답 검사: title 30~60자, description 70~160자 밖인 쪽 0. 내부 이름 'Spill'은 검색어가 아니다(D-1212-01).
describe('검색 제목·설명 표(SEO)', () => {
  const rows = Object.entries(SEO)
  const paths = new Set(sitemap().map((e) => e.url.slice(SITE.length) || '/'))

  it('title은 30~60자, description은 70~160자', () => {
    const bad = rows.flatMap(([p, s]) => [
      ...(s.title.length < 30 || s.title.length > 60 ? [`${p} title ${s.title.length}자`] : []),
      ...(s.description.length < 70 || s.description.length > 160 ? [`${p} description ${s.description.length}자`] : []),
    ])
    expect(bad).toEqual([])
  })

  it('제목·설명이 쪽마다 다르다', () => {
    expect(new Set(rows.map(([, s]) => s.title)).size).toBe(rows.length)
    expect(new Set(rows.map(([, s]) => s.description)).size).toBe(rows.length)
  })

  it("내부 이름 'Spill'을 쓰지 않는다", () => {
    expect(rows.filter(([, s]) => /\bspill\b/i.test(`${s.title} ${s.description}`)).map(([p]) => p)).toEqual([])
  })

  it('표의 경로는 모두 sitemap에 있다(지운 쪽이 남지 않게)', () => {
    expect(rows.map(([p]) => p).filter((p) => !paths.has(p))).toEqual([])
  })

  it('og:title은 <title>에서 사이트 꼬리 " — Sandlab"만 뺀다(check:og 규칙)', () => {
    expect(ogTitleOf('Hourglass (1-4): a sand puzzle — Sandlab')).toBe('Hourglass (1-4): a sand puzzle')
    expect(ogTitleOf('Falling sand game | Sandlab.app')).toBe('Falling sand game | Sandlab.app')
  })

  it('표에 없는 쪽은 넘겨받은 값(fallback)을 쓰고, canonical·og:url은 경로 그대로', () => {
    const m = seoMetadata('/play/9-9', { title: '9-9 Test level — Sandlab', description: 'd' })
    expect(m.title).toBe('9-9 Test level — Sandlab')
    expect(m.alternates.canonical).toBe('/play/9-9')
    expect(m.openGraph.url).toBe('/play/9-9')
    expect(m.openGraph.title).toBe('9-9 Test level')
    const play = seoMetadata('/play', { title: 'old', description: 'old' })
    expect(play.title).toBe(SEO['/play'].title)
    expect(play.twitter.description).toBe(SEO['/play'].description)
  })

  it('고정 쪽이 표에 없으면 빌드에서 실패한다(fallback 없이 부를 때)', () => {
    expect(() => seoMetadata('/nope')).toThrow(/nope/)
  })
})

describe('홈 구조화 데이터(동명 게임과 구분)', () => {
  it("Organization에 'Sandlab.app' 이름과 GitHub sameAs, WebSite에 다른 이름", () => {
    const org = SITE_JSON_LD['@graph'].find((n) => n['@type'] === 'Organization')!
    const web = SITE_JSON_LD['@graph'].find((n) => n['@type'] === 'WebSite')!
    expect(org.alternateName).toBe('Sandlab.app')
    expect(org.sameAs).toContain('https://github.com/Piousangel/sandlab')
    expect(web.alternateName).toContain('Sandlab.app')
    expect(web.url).toBe(`${SITE}/`)
  })
})
