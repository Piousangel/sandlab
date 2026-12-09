/**
 * check:og — 공유 미리보기 메타 검사(카드 #293). 빌드 산출물(out/) 기준, check:thin 옆에 붙는다.
 *
 * 왜: Next 메타데이터는 openGraph 객체를 '통째로' 물려받거나 덮는다. 자기 openGraph가 없는 하위 페이지는 루트
 * layout의 og:url(홈)·og:title(홈 제목)을 그대로 냈고, 하위 페이지 링크를 SNS·메신저·AI 검색에 붙이면 홈으로 보였다
 * (12-09 실측 9쪽). 반대로 openGraph를 덮은 페이지는 루트의 og:image·siteName을 잃는다.
 *
 * FAIL
 *  - (out/ 아래 canonical이 있는 모든 html) og:url ≠ canonical(절대 주소 비교, 끝 슬래시 무시)
 *  - (sitemap.xml의 모든 URL) og:title ≠ <title> — 단 기존 공략·learn 글처럼 <title>의 사이트 꼬리
 *    (' — Sandlab' · ' — Sandlab Spill')만 뺀 og:title은 허용(TITLE_TAILS)
 *  - (sitemap.xml의 모든 URL) og:image 0개
 *  404·도구 쪽(spill/bench 등)은 sitemap 밖이라 og:url만 본다.
 * 실행: pnpm run build:prod && pnpm check:og   (--json: 쪽별 값을 JSON으로)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { htmlPathFor, sitemapUrls } from './thin.mjs'

/** <title> 끝에서 og:title이 빼도 되는 사이트 꼬리(기존 공략·learn 글의 규칙) */
export const TITLE_TAILS = [' — Sandlab Spill', ' — Sandlab']

export const titleMatches = (ogTitle, title) =>
  ogTitle != null && title != null && (ogTitle === title || TITLE_TAILS.some((t) => title === ogTitle + t))

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

/** <meta property|name="key" content="..."> 값 전부(속성 순서 무관) */
export function metaValues(html, key) {
  const out = []
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0]
    const k = tag.match(/\b(?:property|name)="([^"]*)"/i)?.[1]
    if (k !== key) continue
    const c = tag.match(/\bcontent="([^"]*)"/i)?.[1]
    if (c !== undefined) out.push(decode(c))
  }
  return out
}

export function canonicalOf(html) {
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/\brel="canonical"/i.test(m[0])) continue
    const h = m[0].match(/\bhref="([^"]*)"/i)?.[1]
    if (h !== undefined) return decode(h)
  }
  return null
}

export const titleOf = (html) => {
  const m = html.match(/<title[^>]*>([^<]*)<\/title>/i)
  return m ? decode(m[1]) : null
}

/** 끝 슬래시 차이만 같게 본다(홈 'https://sandlab.app' vs 'https://sandlab.app/') */
const norm = (u) => (u ?? '').replace(/\/+$/, '')

/** 한 쪽 검사 — 문제 목록(빈 배열이면 통과). canonical 없는 html은 대상 밖 → null. full=false면 og:url만 */
export function checkPage(html, full = true) {
  const canonical = canonicalOf(html)
  if (canonical === null) return null
  const ogUrl = metaValues(html, 'og:url')
  const ogTitle = metaValues(html, 'og:title')
  const title = titleOf(html)
  const problems = []
  if (ogUrl.length !== 1 || norm(ogUrl[0]) !== norm(canonical)) problems.push(`og:url ${JSON.stringify(ogUrl)} ≠ canonical ${canonical}`)
  if (full && (ogTitle.length !== 1 || !titleMatches(ogTitle[0], title))) problems.push(`og:title ${JSON.stringify(ogTitle)} ≠ <title> ${JSON.stringify(title)}`)
  if (full && metaValues(html, 'og:image').length === 0) problems.push('og:image 없음')
  return { canonical, ogUrl: ogUrl[0] ?? null, ogTitle: ogTitle[0] ?? null, title, problems }
}

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else if (e.name.endsWith('.html')) acc.push(p)
  }
  return acc
}

export function analyzeOut(outDir) {
  const xml = path.join(outDir, 'sitemap.xml')
  const inSitemap = new Set(existsSync(xml) ? sitemapUrls(readFileSync(xml, 'utf8')).map(htmlPathFor) : [])
  const pages = []
  for (const f of walk(outDir).sort()) {
    const rel = path.relative(outDir, f)
    const r = checkPage(readFileSync(f, 'utf8'), inSitemap.has(rel))
    if (r) pages.push({ file: rel, sitemap: inSitemap.has(rel), ...r })
  }
  const found = new Set(pages.map((p) => p.file))
  // sitemap에 있는데 빌드 html이 없거나 canonical이 없으면 그것도 실패
  for (const rel of inSitemap) if (!found.has(rel)) pages.push({ file: rel, sitemap: true, problems: ['빌드 html 없음 또는 canonical 없음'] })
  return pages
}

function main() {
  const args = process.argv.slice(2)
  const outDir = args.find((a) => !a.startsWith('--')) ?? 'out'
  if (!existsSync(outDir)) {
    console.error(`check:og: ${outDir}/ 없음 — 먼저 pnpm run build:prod`)
    process.exit(2)
  }
  const pages = analyzeOut(outDir)
  const failed = pages.filter((p) => p.problems.length)
  if (args.includes('--json')) console.log(JSON.stringify({ pages, failed: failed.length }, null, 2))
  else {
    for (const p of failed) console.log(`FAIL ${p.file}: ${p.problems.join(' · ')}`)
    console.log(`check:og — ${pages.length}쪽 검사, ${failed.length} failed`)
  }
  if (pages.length === 0) {
    console.error('check:og: canonical 있는 html 0쪽 — 빌드가 비었다')
    process.exit(1)
  }
  if (failed.length) process.exit(1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
