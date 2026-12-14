/**
 * check:thin — 얇은 페이지 결정적 검사(D-1202-09 ②, 카드 #205). 빌드 산출물(out/) 기준, verify-ads 옆에 붙는다.
 *
 * 왜: AdSense 2차 반려(11-25, '가치가 별로 없는 콘텐츠'). 11-16 점검은 분량만 봤고, 새 레벨은 노트 없이 출시되면
 * 조용히 '틀 문장만 있는 얇은 페이지'가 됐다. 이 검사는 out/sitemap.xml의 모든 URL을 빌드 HTML에 대응시켜 본다.
 *
 * FAIL
 *  - `<main>`이나 `<h1>`이 정확히 1개가 아님(sitemap 전 URL)
 *  - `<main>` 본문 300단어 미만 쪽이 3개 초과(contact·terms 제외)
 *  - 홈 `<main>` 350단어 미만
 *  - 레벨 화면(/play/<id>) 쌍의 5-단어 shingle Jaccard > 0.35
 *  - W1 레벨 화면(/play/1-<n>) `<main>` 320단어 미만(카드 #227 단언 7, D-1203-07 — 크롬 정리가 문장을 옮기다 지우지 않게).
 *    12-03 main 빌드에서 모자랐던 판(1-6 319·1-10 317)의 래칫(W1_FLOOR)은 #227 PR3에서 320을 채워 지웠다.
 * WARN: 레벨 화면 쌍 Jaccard > 0.30(W1 1-6·1-9가 반올림 0.30 근처라 상한으로 두면 CI가 흔들린다).
 *
 * 단어 수는 `<main>` 안의 글자(스크립트·스타일 제외, hidden 포함 — 서버 HTML에 있는 글은 크롤러가 읽는다)를 센다.
 * 실행: pnpm run build:prod && pnpm check:thin   (--json: 쪽별 수치를 JSON으로)
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const LIMITS = {
  minWords: 300,
  maxThin: 3,
  homeMin: 350,
  jaccardFail: 0.35,
  jaccardWarn: 0.3,
  shingle: 5,
  w1Min: 320,
}
/** W1 레벨 화면 — 크롬 정리(#227)가 문장을 '옮기고 지우지 않는다'를 지키는 쪽 */
export const isW1Level = (pathname) => /^\/play\/1-\d+$/.test(pathname)
/** W1 판 중 12-03 main에서 320 미만인 판의 바닥(래칫, #227 PR1) — 내리지 말고, 320을 넘기면 줄을 지운다 */
// #227 PR3에서 1-6·1-10이 320을 넘어(About 요약 'Your goal:' 문장) 래칫 줄을 지웠다 — 비어 있으면 모든 W1 판이 320
export const W1_FLOOR = {}
export const w1MinFor = (pathname, limits = LIMITS) => Math.min(limits.w1Min, W1_FLOOR[pathname] ?? limits.w1Min)
/** 300단어 검사에서 빼는 쪽(D-1202-09: 정책·연락처는 짧은 것이 정상) */
export const THIN_EXEMPT = new Set(['/contact', '/terms'])

/** sitemap URL → out/ 안 HTML 상대 경로 */
export function htmlPathFor(url) {
  const p = new URL(url).pathname.replace(/\/+$/, '')
  return p === '' ? 'index.html' : `${p.slice(1)}.html`
}

export function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])
}

const decode = (s) =>
  s
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|#x27|apos);/g, (m) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&apos;': "'" })[m])
    .replace(/&[a-z#0-9]+;/gi, ' ')

/** 태그를 센다 — `<main>`·`<main class=…>`는 세고 `<mainx>`는 세지 않는다 */
export const countTag = (html, tag) => (html.match(new RegExp(`<${tag}(?=[\\s>/])`, 'gi')) ?? []).length

/** `<main>` 안(정확히 1개일 때) 또는 `<body>` 전체의 읽히는 글자 */
export function mainText(html) {
  const noCode = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<template[\s\S]*?<\/template>/gi, ' ')
  const m = countTag(noCode, 'main') === 1 ? noCode.match(/<main(?=[\s>])[^>]*>([\s\S]*)<\/main>/i) : null
  const scope = m ? m[1] : (noCode.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? noCode)
  return decode(scope.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/** 단어 = 글자·숫자가 하나라도 있는 공백 단위 토큰(구두점·기호만인 것은 빼고) */
export function words(text) {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter((w) => /[\p{L}\p{N}]/u.test(w))
}

export function shingles(ws, k = LIMITS.shingle) {
  const s = new Set()
  for (let i = 0; i + k <= ws.length; i++) s.add(ws.slice(i, i + k).join(' '))
  return s
}

export function jaccard(a, b) {
  if (a.size === 0 && b.size === 0) return 0
  let inter = 0
  for (const x of a) if (b.has(x)) inter++
  return inter / (a.size + b.size - inter)
}

/** 레벨 화면(/play/<id>) — 공략(/play/<id>/guide)·목록(/play)은 아니다 */
export const isLevelPage = (pathname) => /^\/play\/[^/]+$/.test(pathname)

/**
 * pages: [{ path, html }] (path는 URL 경로, html이 null이면 빌드에 없음)
 * → { rows, pairs, failures, warnings }
 */
export function analyze(pages, limits = LIMITS) {
  const failures = []
  const warnings = []
  const rows = []
  for (const { path: p, html } of pages) {
    if (html == null) {
      failures.push(`${p}: sitemap에 있는데 빌드 HTML이 없다`)
      continue
    }
    const mains = countTag(html.replace(/<script[\s\S]*?<\/script>/gi, ' '), 'main')
    const h1s = countTag(html.replace(/<script[\s\S]*?<\/script>/gi, ' '), 'h1')
    const ws = words(mainText(html))
    rows.push({ path: p, words: ws.length, mains, h1s, ws })
    if (mains !== 1) failures.push(`${p}: <main> ${mains}개(정확히 1개여야 한다)`)
    if (h1s !== 1) failures.push(`${p}: <h1> ${h1s}개(정확히 1개여야 한다)`)
  }
  const thin = rows.filter((r) => !THIN_EXEMPT.has(r.path) && r.words < limits.minWords)
  if (thin.length > limits.maxThin)
    failures.push(`${limits.minWords}단어 미만 ${thin.length}쪽 > ${limits.maxThin}: ${thin.map((r) => `${r.path} ${r.words}`).join(', ')}`)
  for (const r of rows.filter((x) => isW1Level(x.path) && x.words < w1MinFor(x.path, limits)))
    failures.push(`${r.path}: W1 레벨 <main> ${r.words}단어 < ${w1MinFor(r.path, limits)}(#227)`)
  const home = rows.find((r) => r.path === '/')
  if (!home) failures.push('홈(/)이 sitemap에 없다')
  else if (home.words < limits.homeMin) failures.push(`홈 ${home.words}단어 < ${limits.homeMin}`)

  const levels = rows.filter((r) => isLevelPage(r.path)).map((r) => ({ path: r.path, sh: shingles(r.ws, limits.shingle) }))
  const pairs = []
  for (let i = 0; i < levels.length; i++)
    for (let j = i + 1; j < levels.length; j++) {
      const v = jaccard(levels[i].sh, levels[j].sh)
      pairs.push({ a: levels[i].path, b: levels[j].path, j: v })
      if (v > limits.jaccardFail) failures.push(`${levels[i].path} ↔ ${levels[j].path}: Jaccard ${v.toFixed(3)} > ${limits.jaccardFail}`)
      else if (v > limits.jaccardWarn) warnings.push(`${levels[i].path} ↔ ${levels[j].path}: Jaccard ${v.toFixed(3)} > ${limits.jaccardWarn}`)
    }
  pairs.sort((x, y) => y.j - x.j)
  return { rows: rows.map(({ ws: _ws, ...r }) => r), thin: thin.map((r) => r.path), pairs, failures, warnings }
}

export function loadPages(outDir) {
  const xmlPath = path.join(outDir, 'sitemap.xml')
  if (!existsSync(xmlPath)) throw new Error(`${xmlPath} 없음 — pnpm run build:prod 먼저`)
  return sitemapUrls(readFileSync(xmlPath, 'utf8')).map((u) => {
    const f = path.join(outDir, htmlPathFor(u))
    const p = new URL(u).pathname.replace(/\/+$/, '') || '/'
    return { path: p, html: existsSync(f) ? readFileSync(f, 'utf8') : null }
  })
}

function main() {
  const args = process.argv.slice(2)
  const outDir = args.find((a) => !a.startsWith('--')) ?? 'out'
  const r = analyze(loadPages(outDir))
  if (args.includes('--json')) {
    console.log(JSON.stringify({ rows: r.rows, pairs: r.pairs.slice(0, 20), failures: r.failures, warnings: r.warnings }, null, 1))
  } else {
    const levelMax = r.pairs[0]
    console.log(`check:thin — ${r.rows.length}쪽, ${LIMITS.minWords}단어 미만 ${r.thin.length}쪽(${r.thin.join(', ') || '없음'}), 레벨 쌍 최대 Jaccard ${levelMax ? `${levelMax.j.toFixed(3)} (${levelMax.a} ↔ ${levelMax.b})` : '-'}`)
    for (const w of r.warnings) console.log(`  WARN ${w}`)
  }
  if (r.failures.length) {
    console.error(`FAIL (${r.failures.length})\n` + r.failures.map((f) => '  - ' + f).join('\n'))
    process.exit(1)
  }
  if (!args.includes('--json')) console.log('OK')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
