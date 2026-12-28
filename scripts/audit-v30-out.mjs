/**
 * Pure-Node Stage 1 Built-Output Audit for Sandlab 3.0 Production Port.
 * Verifies out/ with ZERO browser/Chrome launch:
 *  - 0 broken internal links
 *  - 0 thin /play/<id> or /s/<id> URLs in sitemap.xml
 *  - All legacy /play/<id> & /play/<id>/guide pages built (HTTP 200) with noindex, follow
 *  - 0 external CDN URLs (Google Fonts, unpkg, jsdelivr, cdnjs)
 *  - 0 forbidden copy (Noita-grade, Classroom & Pro Edition, Trust Nothing)
 *  - 100% valid JSON-LD, unique title <= 60, unique description <= 155, self-referencing canonical, OG/Twitter
 *  - /guide >= 1,200 words, /contact >= 350 words
 *  - public/ads.txt intact (pub-9363381710674627) & 0 active <ins class="adsbygoogle"> units
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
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
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')

function mainWordCount(html) {
  const noCode = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  const m = noCode.match(/<main(?=[\s>])[^>]*>([\s\S]*)<\/main>/i)
  const scope = m ? m[1] : noCode
  const txt = decode(scope.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  return txt.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length
}

const failures = []
const files = walk(OUT)
const htmlFiles = files.filter((f) => f.endsWith('.html'))

// 1. Sitemap check
const sitemapXml = readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8')
const sitemapUrls = [...sitemapXml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])
const thinInSitemap = sitemapUrls.filter((u) => /\/play\/[^/]+|\/s\//.test(u))
if (thinInSitemap.length > 0) failures.push(`Thin URLs in sitemap: ${thinInSitemap.join(', ')}`)
for (const reqPath of ['', '/guide', '/daily', '/about', '/privacy', '/terms', '/contact']) {
  if (!sitemapUrls.includes(`${SITE}${reqPath}`)) failures.push(`Missing required URL in sitemap: ${SITE}${reqPath}`)
}

// 2. Legacy /play/<id> and /play/<id>/guide stay built (HTTP 200) with noindex, follow
const legacyPlayFiles = htmlFiles.filter((f) => /^play\/[^/]+(\/guide)?\.html$/.test(path.relative(OUT, f)) && path.relative(OUT, f) !== 'play/verify.html')
if (legacyPlayFiles.length < 40) failures.push(`Expected >= 40 legacy /play/* HTML files (zero 404s), got ${legacyPlayFiles.length}`)
for (const f of legacyPlayFiles) {
  const html = readFileSync(f, 'utf8')
  const rel = path.relative(OUT, f)
  if (!/<meta[^>]+name="robots"[^>]+content="noindex,\s*follow"/i.test(html) && !/<meta[^>]+content="noindex,\s*follow"[^>]+name="robots"/i.test(html)) {
    failures.push(`${rel}: missing noindex, follow robots meta`)
  }
}

// 3. Per-sitemap-page metadata, canonical, JSON-LD, OG/Twitter, internal links
const seenTitles = new Map()
const seenDescs = new Map()
const FORBIDDEN_RE = /Noita-grade|Classroom & Pro Edition|Trust Nothing/i
const CDN_RE = /https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)/i

for (const u of sitemapUrls) {
  const pathname = new URL(u).pathname.replace(/\/+$/, '') || '/'
  const rel = pathname === '/' ? 'index.html' : `${pathname.slice(1)}.html`
  const full = path.join(OUT, rel)
  if (!existsSync(full)) {
    failures.push(`Sitemap URL missing built HTML: ${rel}`)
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
  if (canonical !== expectedCan) failures.push(`${rel}: canonical ${canonical} !== ${expectedCan}`)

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

  // Verify 0 active ad units (<ins class="adsbygoogle">)
  if (/class="adsbygoogle/i.test(html)) {
    failures.push(`${rel}: active adsbygoogle unit found while ADS_ENABLED=false`)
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
}

// 4. Word count checks for /guide (>= 1,200) and /contact (>= 350)
const guideWords = mainWordCount(readFileSync(path.join(OUT, 'guide.html'), 'utf8'))
const contactWords = mainWordCount(readFileSync(path.join(OUT, 'contact.html'), 'utf8'))
const homeWords = mainWordCount(readFileSync(path.join(OUT, 'index.html'), 'utf8'))
if (guideWords < 1200) failures.push(`guide.html word count ${guideWords} < 1200`)
if (contactWords < 350) failures.push(`contact.html word count ${contactWords} < 350`)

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

console.log(
  `audit-v30-out — sitemap: ${sitemapUrls.length} URLs (0 thin /play/*), legacy noindex /play/*: ${legacyPlayFiles.length}, words: home=${homeWords} guide=${guideWords} contact=${contactWords}, failures: ${failures.length}`,
)
if (failures.length > 0) {
  for (const f of failures) console.error('  FAIL:', f)
  process.exit(1)
}
console.log('AUDIT OK — 0 broken links, 0 external CDNs, 0 forbidden copy, 100% valid JSON-LD/meta/canonical!')
