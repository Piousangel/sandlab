import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ARTICLES, articleBySlug } from './articles'
import { PRESS } from '@/lib/spill/sim/spread'
import { LIQ_MOM_MAX, M } from '@/lib/spill/sim/materials'

const words = (a: (typeof ARTICLES)[number]) =>
  a.sections.flatMap((s) => [s.heading, ...s.paragraphs]).join(' ').split(/\s+/).filter(Boolean).length

describe('learn 기사', () => {
  it('네 편 이상이고 slug가 유일하며 URL-safe하다', () => {
    const slugs = ARTICLES.map((a) => a.slug)
    expect(slugs).toEqual(expect.arrayContaining(['margolus-falling-sand', 'materials-as-data', 'history-of-falling-sand-games', 'how-spill-puzzles-are-checked']))
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/)
  })
  it('각 기사는 900단어 이상, 설명 155자 이하, 날짜 형식, 출처 있음', () => {
    for (const a of ARTICLES) {
      expect(words(a), a.slug).toBeGreaterThanOrEqual(900)
      expect(a.description.length, a.slug).toBeLessThanOrEqual(155)
      expect(a.published, a.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(a.updated >= a.published, a.slug).toBe(true)
      expect(a.sources.length, a.slug).toBeGreaterThan(0)
    }
  })
  it('목록 요약(#204)은 30단어 이상이고 description과 다르며, 캡처는 실제 파일·alt가 있다', () => {
    for (const a of ARTICLES) {
      expect(a.summary.split(/\s+/).length, a.slug).toBeGreaterThanOrEqual(30)
      expect(a.summary, a.slug).not.toBe(a.description)
      expect(existsSync(`public${a.cover.src}`), a.cover.src).toBe(true)
      expect(a.cover.alt.split(/\s+/).length, a.slug).toBeGreaterThanOrEqual(6)
    }
  })
  it('자리표시자·미완성 흔적이 없다', () => {
    for (const a of ARTICLES) {
      const all = JSON.stringify(a)
      expect(all, a.slug).not.toMatch(/\[maker name\]|\[date\]|TODO|TBD|lorem/i)
    }
  })
  it('도식: 파일이 있고 alt·캡션이 비지 않으며 크기가 파일과 같다. 모든 글이 편마다 2개 이상(D-1203-06, 소급 D-1204-02 #271)', () => {
    for (const a of ARTICLES) {
      const figs = a.sections.flatMap((s) => s.figures ?? [])
      expect(figs.length, a.slug).toBeGreaterThanOrEqual(2)
      for (const f of figs) {
        expect(f.src, a.slug).toMatch(new RegExp(`^/learn/${a.slug}/[a-z0-9-]+\\.svg$`))
        const file = join(process.cwd(), 'public', f.src)
        expect(existsSync(file), f.src).toBe(true)
        const svg = readFileSync(file, 'utf8')
        expect(svg, f.src).toContain(`width="${f.width}" height="${f.height}"`)
        // 파일을 따로 열어도 읽히게: role="img" + 비지 않은 <title>(#271)
        expect(svg, f.src).toMatch(/^<svg[^>]*\srole="img"/)
        expect(svg, f.src).toMatch(/<title>[^<]{8,}<\/title>/)
        expect(f.alt.trim().split(/\s+/).length, f.src).toBeGreaterThanOrEqual(8)
        expect(f.caption.trim().length, f.src).toBeGreaterThan(0)
      }
    }
  })
  it('본문 링크는 사이트 안 경로이고 라벨이 있다', () => {
    for (const a of ARTICLES)
      for (const l of a.sections.flatMap((s) => s.links ?? [])) {
        expect(l.href, a.slug).toMatch(/^\/[a-z0-9/-]*$/)
        expect(l.label.trim().length, a.slug).toBeGreaterThan(0)
      }
  })
  it('articleBySlug는 없는 slug에 undefined', () => {
    expect(articleBySlug('nope')).toBeUndefined()
    expect(articleBySlug('materials-as-data')?.title).toBeTruthy()
  })
})

// 공개 글 사실 점검(copy-audit-1217)에서 고친 숫자 중 코드 상수로 바로 대조되는 것 — 상수가 바뀌면 글도 같이 고쳐야 한다
describe('장문 숫자 = 엔진 상수(copy-audit-1217)', () => {
  const text = (slug: string) => JSON.stringify(articleBySlug(slug)?.sections ?? [])
  const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
  it('물 장문: 압력 탐색은 목적 칸을 포함해 PRESS칸(같은 액체를 지나), 관성은 LIQ_MOM_MAX', () => {
    expect(text('how-water-flows-in-spill')).toContain(`looks up to ${WORD[PRESS[M.water]]} cells along its row, past cells of that same liquid`)
    expect(text('how-water-flows-in-spill')).toContain(`has its counter set to ${LIQ_MOM_MAX}`)
  })
})
