/**
 * Pure-Node Stage 1 Zero-JS Static Crawler Audit for Sandlab 3.0 Production Port.
 * Parses EVERY built HTML file listed in out/sitemap.xml WITHOUT executing JS:
 *  - Prints a full route-by-route table: Route, File, Title(len), Desc(len), Canonical, Robots, VisibleWords
 *  - Asserts strict zero-JS visible static word-count minimums (stripping script/style/noscript/template & display:none/sr-only):
 *      / >= 450, /guide >= 1800, /recipes >= 1100, /puzzles >= 900, /changelog >= 650,
 *      /about >= 500, /contact >= 400, /privacy >= 600, /terms >= 500, /daily >= 350
 *  - Asserts 0 broken internal links, 0 thin /play/<id> or /s/<id> in sitemap.xml
 *  - Asserts legacy /play/<id> & /play/<id>/guide remain built (HTTP 200) with noindex, follow
 *  - Asserts 0 active/empty ad slots (<ins class="adsbygoogle">, data-sl-ad, >Advertisement<)
 *  - Asserts 0 external CDN URLs, 0 forbidden copy, 100% valid JSON-LD, unique title <= 60c, unique desc <= 155c
 *  - Asserts public/ads.txt intact (pub-9363381710674627) and dark-walnut .v30-emblem-chip class in /guide & /recipes
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const OUT = path.resolve(process.cwd(), 'out')
const SITE = 'https://sandlab.app'

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else acc.push(p)
  }
  return acc
}

const decode = (s) =>
  s
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&middot;/g, '·')
    .replace(/&ldquo;|&rdquo;/g, '"')

function stripHiddenBlocks(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<template[\s\S]*?<\/template>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    // Strip closed modal scrims / display:none blocks / sr-only blocks so word count reflects truly visible static HTML
    .replace(/<div[^>]+class="[^"]*modal-scrim[^"]*"[^>]*>[\s\S]*?<\/div>\s*(?=<div[^>]+id="puzzleResultOverlay"|<\/div>\s*<section[^>]+id="studioCompanion")/gi, ' ')
    .replace(/<section[^>]+class="codex-notes"[^>]*>[\s\S]*?<\/section>/gi, ' ')
    .replace(/<footer[^>]+class="v30-sr-only"[^>]*>[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<h1[^>]+class="v30-sr-only"[^>]*>[\s\S]*?<\/h1>/gi, ' ')
}

function visibleWordCount(html) {
  const clean = stripHiddenBlocks(html)
  const m = clean.match(/<main(?=[\s>])[^>]*>([\s\S]*)<\/main>/i)
  const scope = m ? m[1] : clean
  const txt = decode(scope.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  return txt.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length
}

function companionWordCount(html) {
  const m = html.match(/<section[^>]+id="studioCompanion"[^>]*>([\s\S]*?)<\/section>/i)
  if (!m) return 0
  const txt = decode(m[1].replace(/<svg[\s\S]*?<\/svg>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
  return txt.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length
}

const MIN_WORDS = {
  '/': 450,
  '/daily': 350,
  '/gallery': 400,
  '/guide': 1800,
  '/recipes': 1100,
  '/puzzles': 900,
  '/changelog': 650,
  '/about': 500,
  '/contact': 400,
  '/privacy': 600,
  '/terms': 500,
}

const failures = []
const files = walk(OUT)
const htmlFiles = files.filter((f) => f.endsWith('.html'))

// 1. Sitemap check
const sitemapXml = readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8')
const sitemapUrls = [...sitemapXml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])
const thinInSitemap = sitemapUrls.filter((u) => /\/play\/[^/]+|\/s\//.test(u))
if (thinInSitemap.length > 0) failures.push(`Thin URLs in sitemap: ${thinInSitemap.join(', ')}`)
for (const reqPath of ['', '/daily', '/guide', '/recipes', '/puzzles', '/changelog', '/materials', '/learn', '/about', '/privacy', '/terms', '/contact']) {
  if (!sitemapUrls.includes(`${SITE}${reqPath}`)) failures.push(`Missing required URL in sitemap: ${SITE}${reqPath}`)
}

// 2. Legacy /play/<id> and /play/<id>/guide stay built (HTTP 200) with noindex, follow
const legacyPlayFiles = htmlFiles.filter(
  (f) => /^play\/[^/]+(\/guide)?\.html$/.test(path.relative(OUT, f)) && path.relative(OUT, f) !== 'play/verify.html',
)
if (legacyPlayFiles.length < 40) failures.push(`Expected >= 40 legacy /play/* HTML files (zero 404s), got ${legacyPlayFiles.length}`)
for (const f of legacyPlayFiles) {
  const html = readFileSync(f, 'utf8')
  const rel = path.relative(OUT, f)
  if (!/<meta[^>]+name="robots"[^>]+content="noindex,\s*follow"/i.test(html) && !/<meta[^>]+content="noindex,\s*follow"[^>]+name="robots"/i.test(html)) {
    failures.push(`${rel}: missing noindex, follow robots meta`)
  }
}

// 3. Per-sitemap-page metadata, canonical, robots, JSON-LD, OG/Twitter, internal links, visible word counts
const seenTitles = new Map()
const seenDescs = new Map()
const FORBIDDEN_RE = /Noita-grade|Classroom & Pro Edition|Trust Nothing/i
const CDN_RE = /https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)/i
const rows = []

for (const u of sitemapUrls) {
  const pathname = new URL(u).pathname.replace(/\/+$/, '') || '/'
  const rel = pathname === '/' ? 'index.html' : `${pathname.slice(1)}.html`
  const full = path.join(OUT, rel)
  if (!existsSync(full)) {
    failures.push(`Sitemap URL missing built HTML: ${rel}`)
    rows.push({ pathname, rel, present: false, titleLen: 0, descLen: 0, canonicalOk: false, robots: 'missing', words: 0 })
    continue
  }
  const html = readFileSync(full, 'utf8')

  const titleM = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  const title = titleM ? decode(titleM[1]).trim() : ''
  if (!title || title.length > 60) failures.push(`${rel}: invalid title length ${title.length} (${title})`)
  if (seenTitles.has(title)) failures.push(`${rel}: duplicate title with ${seenTitles.get(title)}`)
  seenTitles.set(title, rel)

  const descTag = (html.match(/<meta\b[^>]*name="description"[^>]*>/gi) ?? [])[0] ?? ''
  const desc = decode(descTag.match(/content="([^"]*)"/i)?.[1] ?? '').trim()
  if (!desc || desc.length > 155) failures.push(`${rel}: invalid description length ${desc.length}`)
  if (seenDescs.has(desc)) failures.push(`${rel}: duplicate description with ${seenDescs.get(desc)}`)
  seenDescs.set(desc, rel)

  const canTag = (html.match(/<link\b[^>]*rel="canonical"[^>]*>/gi) ?? [])[0] ?? ''
  const canonical = decode(canTag.match(/href="([^"]*)"/i)?.[1] ?? '').replace(/\/+$/, '')
  const expectedCan = u.replace(/\/+$/, '')
  const canonicalOk = canonical === expectedCan
  if (!canonicalOk) failures.push(`${rel}: canonical ${canonical} !== ${expectedCan}`)

  const robotsTag = (html.match(/<meta\b[^>]*name="robots"[^>]*>/gi) ?? [])[0] ?? ''
  const robotsVal = decode(robotsTag.match(/content="([^"]*)"/i)?.[1] ?? '').trim() || 'index, follow'
  if (/noindex/i.test(robotsVal)) failures.push(`${rel}: sitemap URL has robots="${robotsVal}"`)

  if (!/property="og:title"/i.test(html) || !/property="og:image"/i.test(html) || !/name="twitter:card"/i.test(html)) {
    failures.push(`${rel}: missing OG/Twitter tags`)
  }

  // Validate every JSON-LD block
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      JSON.parse(m[1])
    } catch (e) {
      failures.push(`${rel}: invalid JSON-LD (${e.message})`)
    }
  }

  // Verify 0 active or placeholder ad units (<ins class="adsbygoogle">, data-sl-ad, >Advertisement<)
  if (/class="adsbygoogle/i.test(html) || /data-sl-ad/i.test(html) || />Advertisement</i.test(html)) {
    failures.push(`${rel}: active or empty ad placeholder found while ADS_ENABLED=false`)
  }

  // Check internal links resolve
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/gi)) {
    const href = m[1].replace(/\/+$/, '') || '/'
    if (href.startsWith('/_next/') || href.startsWith('/s/') || href.startsWith('/api/')) continue
    const targetFile = href === '/' ? path.join(OUT, 'index.html') : path.join(OUT, `${href.slice(1)}.html`)
    const targetStatic = path.join(OUT, href.slice(1))
    if (!existsSync(targetFile) && !existsSync(targetStatic)) {
      failures.push(`${rel}: broken internal link ${href}`)
    }
  }

  const words = pathname === '/' || pathname === '/daily' ? companionWordCount(html) : visibleWordCount(html)
  if (pathname in MIN_WORDS && words < MIN_WORDS[pathname]) {
    failures.push(`${pathname} (${rel}): static visible word count ${words} < ${MIN_WORDS[pathname]}`)
  }

  rows.push({
    pathname,
    rel,
    present: true,
    titleLen: title.length,
    descLen: desc.length,
    canonicalOk,
    robots: robotsVal,
    words,
  })
}

// 4. Verify dark walnut .v30-emblem-chip class present in /guide, /recipes, /puzzles, /gallery
for (const r of ['guide.html', 'recipes.html', 'puzzles.html', 'gallery.html']) {
  const html = readFileSync(path.join(OUT, r), 'utf8')
  if (!html.includes('class="v30-emblem-chip"')) {
    failures.push(`${r}: missing .v30-emblem-chip class for high-contrast emblem badges`)
  }
}

// 4b. Verify /gallery has 0 broken legacy /#s= links and >= 6 live #sandlab= links
const galleryHtml = readFileSync(path.join(OUT, 'gallery.html'), 'utf8')
if (/href="\/#s=/i.test(galleryHtml)) {
  failures.push('gallery.html: contains broken legacy /#s= link')
}
const gallerySeedLinks = [...galleryHtml.matchAll(/href="\/#sandlab=[^"]+"/gi)]
if (gallerySeedLinks.length < 6) {
  failures.push(`gallery.html: expected >= 6 #sandlab= links, got ${gallerySeedLinks.length}`)
}

// 4c. Verify updated sitemap lastmod dates for 2026-12-29 updated routes
const lastmodByUrl = new Map(
  [...sitemapXml.matchAll(/<url>\s*<loc>\s*([^<\s]+)\s*<\/loc>(?:\s*<lastmod>\s*([^<\s]+)\s*<\/lastmod>)?/gi)].map((m) => [
    m[1],
    m[2] || '',
  ]),
)
for (const p of ['', '/daily', '/gallery', '/guide', '/recipes', '/puzzles', '/changelog', '/about', '/privacy', '/terms', '/contact']) {
  const u = `${SITE}${p}`
  if (lastmodByUrl.get(u) !== '2026-12-29') {
    failures.push(`sitemap.xml: expected ${u} lastmod=2026-12-29, got "${lastmodByUrl.get(u) || ''}"`)
  }
}

// 4d. Verify no legacy dark-theme inline #eef1f6 link colors on policy/about pages
for (const r of ['about.html', 'privacy.html', 'terms.html', 'contact.html']) {
  const html = readFileSync(path.join(OUT, r), 'utf8')
  if (html.includes('#eef1f6')) {
    failures.push(`${r}: leftover dark-theme #eef1f6 inline style detected`)
  }
}

// 5. External CDN & forbidden copy scan across ALL built HTML and CSS/JS bundles
for (const f of files) {
  if (!/\.(html|js|css)$/.test(f)) continue
  const rel = path.relative(OUT, f)
  const content = readFileSync(f, 'utf8')
  if (CDN_RE.test(content)) failures.push(`${rel}: external CDN URL detected`)
  if (FORBIDDEN_RE.test(content)) failures.push(`${rel}: forbidden copy detected (${content.match(FORBIDDEN_RE)?.[0]})`)
}

// 6. ads.txt integrity
const adsTxtPath = path.join(OUT, 'ads.txt')
if (!existsSync(adsTxtPath) || !readFileSync(adsTxtPath, 'utf8').includes('pub-9363381710674627')) {
  failures.push('out/ads.txt missing or missing pub-9363381710674627')
}

// Print exact route-by-route table
console.log('\n| Route | File | Title | Desc | Canonical | Robots | Visible Words |')
console.log('| --- | --- | ---: | ---: | :---: | --- | ---: |')
for (const r of rows) {
  console.log(
    `| ${r.pathname} | ${r.present ? 'OK' : 'MISS'} | ${r.titleLen}c | ${r.descLen}c | ${r.canonicalOk ? 'OK' : 'FAIL'} | ${r.robots} | ${r.words} |`,
  )
}

console.log(
  `\naudit-v30-out — sitemap: ${sitemapUrls.length} URLs (0 thin /play/* or /s/*), legacy noindex /play/*: ${legacyPlayFiles.length}, failures: ${failures.length}`,
)
if (failures.length > 0) {
  for (const f of failures) console.error('  FAIL:', f)
  process.exit(1)
}
console.log('AUDIT OK — 0 broken links, 0 external CDNs, 0 forbidden copy, 0 ad placeholders, 100% valid JSON-LD/meta/canonical!')
