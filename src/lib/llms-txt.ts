/**
 * /llms.txt 본문(#105, llmstxt.org 형식) — AI 검색·답변 엔진이 사이트 구조를 한 번에 읽게 하는 색인.
 *
 * URL 목록은 직접 들고 있지 않고 sitemap 항목을 그대로 받아 절로 나눈다. 그래서 새 페이지는 sitemap에만 넣으면
 * 여기에도 나온다(llms.test.ts가 두 목록이 같은지 본다). 여기서 하는 일은 URL마다 제목·한 줄 설명을 붙이는 것뿐이다.
 */
import { SITE, TAGLINE } from '@/lib/site'
import { LEVELS } from '@/lib/spill/levels'
import { guideFor } from '@/lib/spill/guide/guides'
import { ARTICLES } from '@/lib/learn/articles'
import { materialBySlug } from '@/lib/guide/reactions'
import { COPY } from '@/lib/guide/copy'

/** robots.txt에서 명시적으로 허용하는 AI 검색·답변·학습 봇(정책: 전부 허용 — 유입이 병목이라 노출을 막지 않는다). */
export const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
]

type Section = 'Start here' | 'Spill puzzle levels' | 'Level guides' | 'Learn' | 'Materials' | 'About'
const ORDER: Section[] = ['Start here', 'Spill puzzle levels', 'Level guides', 'Learn', 'Materials', 'About']

const HUBS: Record<string, [Section, string, string]> = {
  '': ['Start here', 'Sandlab 3.0 Terrarium', '44-element emergent physics glass terrarium in the browser with 3 living dioramas and shareable seed links'],
  '/guide': ['Start here', 'Sandlab 3.0 Field Guide', 'complete player reference for all 5 ecosystems, 44 element recipes, and 5 daily alchemy stories'],
  '/recipes': ['Start here', '44-Element Reaction Compendium', 'physical mechanisms, multi-step emergence chains, and complete discovery matrix for all 44 Sandlab 3.0 elements'],
  '/puzzles': ['Start here', '5 Daily Alchemy Story Puzzles', 'designer engineering commentary, failure-mode breakdowns, and progressive spoiler-free hints for Daily Stories I-V'],
  '/changelog': ['About', 'Studio Changelog', 'dated release history and ongoing engineering stewardship notes from July 2026 through Sandlab 3.0'],
  '/play': ['Start here', 'Spill puzzles', 'world map of hand-made levels: guide the falling material into the goal in as few moves as possible'],
  '/daily': ['Start here', 'Daily Alchemy Stories', 'five sculpted visual story physics challenges playable directly in the browser'],
  '/gallery': ['Start here', 'Gallery', 'scenes shared by players, playable in the browser'],
  '/learn': ['Learn', 'Learn hub', 'long-form articles on how the simulation and the puzzles work'],
  '/materials': ['Materials', 'Materials hub', 'every material, how it moves and what it reacts with'],
  '/about': ['About', 'About Sandlab', 'who makes it and how it works'],
  '/privacy': ['About', 'Privacy', 'what data the site collects and why'],
  '/terms': ['About', 'Terms', 'terms of use'],
  '/contact': ['About', 'Contact', 'how to reach the maker'],
}

function describe(path: string): [Section, string, string?] {
  const hub = HUBS[path]
  if (hub) return hub
  let m = path.match(/^\/play\/([^/]+)\/guide$/)
  if (m) {
    const g = guideFor(m[1])
    return ['Level guides', g?.title ?? `Level ${m[1]} guide`, g?.description]
  }
  m = path.match(/^\/play\/([^/]+)$/)
  if (m) {
    const l = LEVELS.find((x) => x.id === m![1])
    return ['Spill puzzle levels', l ? `Level ${l.id}: ${l.name}` : `Level ${m[1]}`, guideFor(m[1])?.lesson]
  }
  m = path.match(/^\/learn\/([^/]+)$/)
  if (m) {
    const a = ARTICLES.find((x) => x.slug === m![1])
    return ['Learn', a?.title ?? m[1], a?.description]
  }
  m = path.match(/^\/materials\/([^/]+)$/)
  if (m) {
    const mat = materialBySlug(m[1])
    return ['Materials', mat?.name ?? m[1], COPY[m[1]]?.summary]
  }
  return ['About', path]
}

/** 설명은 한 줄로 — 줄바꿈·연속 공백을 접는다. */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

export function buildLlmsTxt(urls: string[]): string {
  const bySection = new Map<Section, string[]>(ORDER.map((s) => [s, []]))
  for (const url of urls) {
    const path = url.startsWith(SITE) ? url.slice(SITE.length) : url
    const [section, title, note] = describe(path)
    bySection.get(section)!.push(`- [${oneLine(title)}](${url})${note ? `: ${oneLine(note)}` : ''}`)
  }
  const out = [
    '# Sandlab',
    '',
    `> ${TAGLINE} Sandlab also hosts Spill, a set of physics puzzles built on the same falling-sand simulation, with a written guide for every level.`,
    '',
    'All pages are static and in English. Shared scene links (`/s/<id>`, `#s=`) are user content and are not listed.',
  ]
  for (const s of ORDER) {
    const lines = bySection.get(s)!
    if (lines.length) out.push('', `## ${s}`, '', ...lines)
  }
  return out.join('\n') + '\n'
}
