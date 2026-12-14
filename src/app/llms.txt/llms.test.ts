import { describe, it, expect } from 'vitest'
import sitemap from '../sitemap'
import robots from '../robots'
import { GET } from './route'
import { SITE } from '@/lib/site'
import { AI_CRAWLERS } from '@/lib/llms-txt'

// #105: /llms.txt는 sitemap과 같은 URL 목록이어야 한다 — 한쪽에만 생긴 페이지는 AI 검색에 안 보이거나 죽은 링크가 된다.
describe('/llms.txt', () => {
  const read = async () => (await GET()).text()
  const linked = (txt: string) => [...txt.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].map((m) => m[1])

  it('sitemap의 URL을 빠짐없이, 중복 없이, 그 밖의 URL 없이 담는다', async () => {
    const txt = await read()
    const urls = linked(txt)
    const map = sitemap().map((e) => e.url)
    expect(new Set(urls).size).toBe(urls.length)
    expect([...urls].sort()).toEqual([...map].sort())
  })

  it('llms.txt 형식: H1 한 줄 → 요약 인용 → H2 절, 링크마다 제목이 있다', async () => {
    const txt = await read()
    const lines = txt.split('\n')
    expect(lines[0]).toBe('# Sandlab')
    expect(lines.filter((l) => l.startsWith('# '))).toHaveLength(1)
    expect(txt).toMatch(/^> .{40,}/m)
    expect(lines.filter((l) => l.startsWith('## ')).length).toBeGreaterThanOrEqual(4)
    expect(txt).not.toMatch(/undefined|\[\]\(/)
    for (const l of lines.filter((x) => x.startsWith('- '))) expect(l, l).toMatch(/^- \[[^\]]{3,}\]\(https:\/\/sandlab\.app[^)]*\)(: .+)?$/)
  })

  it('text/plain으로 낸다', async () => {
    expect((await GET()).headers.get('content-type')).toMatch(/^text\/plain/)
  })
})

describe('robots AI 크롤러 정책', () => {
  it('주요 AI 검색·학습 봇을 명시적으로 허용하고 전체 허용·sitemap은 그대로다', () => {
    const r = robots()
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules]
    expect(rules[0]).toEqual({ userAgent: '*', allow: '/' })
    const ai = rules.find((x) => Array.isArray(x.userAgent))
    expect(ai?.allow).toBe('/')
    expect(ai?.disallow).toBeUndefined()
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(ai?.userAgent, bot).toContain(bot)
    expect(AI_CRAWLERS).toEqual(ai?.userAgent)
    expect(r.sitemap).toBe(`${SITE}/sitemap.xml`)
  })
})
