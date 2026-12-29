import { describe, it, expect } from 'vitest'
import sitemap from './sitemap'
import { SITE } from '@/lib/site'
import { LEVELS } from '@/lib/spill/levels'
import { OLD_LEVEL_IDS } from '../../worker/spill-redirects'
import { PLAY_TEMPLATE_UPDATED, PLAY_LEVEL_UPDATED } from '@/lib/play-lastmod'

describe('sitemap', () => {
  const urls = sitemap().map((e) => e.url)
  it('콘텐츠 페이지를 모두 담는다', () => {
    for (const p of ['', '/guide', '/recipes', '/puzzles', '/changelog', '/gallery', '/learn', '/learn/margolus-falling-sand', '/learn/materials-as-data', '/learn/history-of-falling-sand-games', '/materials', '/materials/lava', '/materials/water', '/about', '/privacy', '/terms', '/contact', '/play', '/daily']) {
      expect(urls).toContain(`${SITE}${p}`)
    }
  })
  it('empty 재료 페이지와 중복 URL이 없다', () => {
    expect(urls).not.toContain(`${SITE}/materials/empty`)
    expect(urls).not.toContain(`${SITE}/materials/wall`)
    expect(urls).not.toContain(`${SITE}/play/verify`)
    expect(urls).not.toContain(`${SITE}/spill/bench`)
    expect(new Set(urls).size).toBe(urls.length)
  })
  it('얇은 레거시 /play/<id>·/play/<id>/guide·/s/<id> 페이지는 sitemap에서 프루닝한다 (경로 자체는 200 noindex 유지)', () => {
    for (const l of LEVELS) {
      expect(urls).not.toContain(`${SITE}/play/${l.id}`)
      expect(urls).not.toContain(`${SITE}/play/${l.id}/guide`)
    }
    for (const id of OLD_LEVEL_IDS) expect(urls).not.toContain(`${SITE}/play/${id}`)
    expect(urls.filter((u) => u.startsWith(`${SITE}/play/`))).toHaveLength(0)
    expect(urls.filter((u) => u.startsWith(`${SITE}/s/`))).toHaveLength(0)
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
