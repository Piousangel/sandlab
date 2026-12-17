import { describe, it, expect } from 'vitest'
import sitemap from './sitemap'
import { SITE } from '@/lib/site'
import { LEVELS } from '@/lib/spill/levels'
import { OLD_LEVEL_IDS } from '../../worker/spill-redirects'
import { guideFor } from '@/lib/spill/guide/guides'
import { PLAY_TEMPLATE_UPDATED, PLAY_LEVEL_UPDATED } from '@/lib/play-lastmod'

describe('sitemap', () => {
  const urls = sitemap().map((e) => e.url)
  it('콘텐츠 페이지를 모두 담는다', () => {
    for (const p of ['', '/gallery', '/learn', '/learn/margolus-falling-sand', '/learn/materials-as-data', '/learn/history-of-falling-sand-games', '/materials', '/materials/lava', '/materials/water', '/about', '/privacy', '/terms', '/contact', '/play', '/daily']) {
      expect(urls).toContain(`${SITE}${p}`)
    }
  })
  it('empty 재료 페이지와 중복 URL이 없다', () => {
    expect(urls).not.toContain(`${SITE}/materials/empty`)
    expect(urls).not.toContain(`${SITE}/materials/wall`) // page:false — 허브에만
    expect(urls).not.toContain(`${SITE}/play/verify`) // 개발용
    expect(new Set(urls).size).toBe(urls.length)
  })
  it('Spill 레벨을 전부 담고 301로 옮긴 옛 레벨 URL은 뺀다', () => {
    for (const l of LEVELS) expect(urls).toContain(`${SITE}/play/${l.id}`)
    for (const id of OLD_LEVEL_IDS) expect(urls).not.toContain(`${SITE}/play/${id}`)
    expect(urls.filter((u) => u.startsWith(`${SITE}/play/`) && !u.endsWith('/guide'))).toHaveLength(LEVELS.length)
    expect(urls).not.toContain(`${SITE}/spill/bench`)
  })
  it('레벨마다 공략 페이지를 담는다', () => {
    for (const l of LEVELS) expect(urls).toContain(`${SITE}/play/${l.id}/guide`)
  })
  // D-1204-02 조건 6 '바뀐 URL의 sitemap lastmod가 T 이후' — /play/<id>에도 lastmod가 있어야 잴 수 있다(#112)
  it('레벨 화면 /play/<id>마다 lastmod가 있고 형식·범위가 맞다', () => {
    const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10) // 날짜는 KST로 적는다
    const play = sitemap().filter((e) => /\/play\/[^/]+$/.test(e.url))
    expect(play).toHaveLength(LEVELS.length)
    for (const e of play) {
      const id = e.url.split('/').pop()!
      const d = String(e.lastModified ?? '')
      expect(d, id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(d <= today, `${id} 미래 날짜 ${d}`).toBe(true)
      // 공통 본문 틀이 바뀐 날보다 이를 수 없고, 판 고유 날짜·공략 링크가 생긴 날(공략 published)보다도 이를 수 없다.
      // 레벨 화면에는 공략 글이 아니라 링크만 있다 — 공략 글 수정(updated)은 공략 URL만 바꾼다(#475, 아래 공략 lastmod 단언·lastmod-main-changes '안 바뀐 URL')
      expect(d >= PLAY_TEMPLATE_UPDATED, id).toBe(true)
      const own = PLAY_LEVEL_UPDATED[id]
      if (own) expect(d >= own, id).toBe(true)
      const g = guideFor(id)
      if (g) expect(d >= g.published, id).toBe(true)
    }
  })
  it('공략 /play/<id>/guide lastmod는 그 공략 글 updated보다 이르지 않다(글을 고친 날 공략 URL 날짜가 따라 오른다)', () => {
    for (const l of LEVELS) {
      const g = guideFor(l.id)!
      const e = sitemap().find((x) => x.url === `${SITE}/play/${l.id}/guide`)
      expect(String(e?.lastModified ?? ''), l.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(String(e?.lastModified ?? '') >= g.updated, l.id).toBe(true)
    }
  })
  it('판 고유 날짜 표는 있는 레벨 id만 쓰고 날짜 형식이 맞다', () => {
    const ids = new Set(LEVELS.map((l) => l.id))
    for (const [id, d] of Object.entries(PLAY_LEVEL_UPDATED)) {
      expect(ids.has(id), id).toBe(true)
      expect(d, id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    expect(PLAY_TEMPLATE_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
