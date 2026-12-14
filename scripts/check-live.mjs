/**
 * check:live — 라이브 sandlab.app 매일 점검(카드 #230, D-1203-06·D-1204-02 조건 4). `.github/workflows/check-live.yml`이 하루 1회 부른다.
 *
 * 왜: ci.yml은 PR·수동에서만, verify-ads는 배포(push)에서만 돈다. 배포 없는 날은 증거가 없다. 이 검사는 빌드가 아니라
 * '지금 크롤러가 받는 HTML'을 sitemap 전 URL에서 본다. 7회 연속 초록(T 다음 날부터)이 '재심사 가능' 조건 4의 증거다.
 *
 * 관문(하나라도 걸리면 exit 1 → 워크플로 실패)
 *  - sitemap.xml 200·URL ≥1, robots.txt 200·전체 차단 아님
 *  - sitemap URL마다 응답 200(리다이렉트도 실패), 메타 robots/googlebot·X-Robots-Tag noindex 0, canonical 정확히 1개 = 자기 URL
 *  - check:thin과 같은 계산(thin.mjs `analyze` 재사용): `<main>`·`<h1>` 정확히 1개, 300단어 미만 ≤3(contact·terms 제외),
 *    홈 ≥350, W1 레벨 바닥, 레벨 화면 쌍 Jaccard ≤0.35
 *  - 빈 alt 0: `<img>`에 alt가 없거나 비어 있으면 실패. 장식은 role="presentation"|"none", 자기·조상 aria-hidden="true"로 표시한다
 *  - 광고: 로더는 verify-ads 허용 목록(scripts/checks/ads-rules.mjs) 안에서만, 광고 단위(<ins class="adsbygoogle">) 0
 *    (= ADS_ENABLED=false 라이브 증거). `--ads-config <파일>`이면 소스의 `ADS_ENABLED = false`도 확인한다
 * 보고(관문 아님, --strict면 관문) — D-1204-02 '재심사 가능' 조건 3·6
 *  - sitemap `/learn/<slug>` ≥10, 편마다 SVG 도식(`<figure>` 안 인라인 `<svg>` 또는 `.svg` 이미지) ≥2, 도식 SVG 응답 200
 *  - lastmod: 없는 URL(현재 `/play/*`), 잘못된 날짜·미래 날짜
 *  - `--compare <이전 JSON>`: `<main>` 텍스트가 바뀐 URL 수·생기거나 없어진 URL(기준일 T 판정 재료, ≥5면 T 후보)
 *
 * 요청 규칙: GET만, 같은 origin만, `/api/**`·`/s/*` 0(분석 이벤트·공유 계측을 건드리지 않는다), 동시 ≤4, 요청 사이 지연,
 * 실패(네트워크·5xx·429) 시 재시도 1회. User-Agent는 일반 봇 이름(개인정보 0) — 'bot'이 들어 있어 방문자 집계
 * (src/lib/visitors.ts isBotUA)에서도 빠진다. JS를 실행하지 않으므로 /api/visit·/api/track 비콘도 나가지 않는다.
 *
 * 실행: pnpm check:live [--base https://sandlab.app] [--json out.json] [--summary out.md] [--compare prev.json] [--strict]
 *       [--ads-config src/ui-next/ads/config.ts] [--concurrency 4] [--delay 300]
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyze, htmlPathFor, mainText, words, LIMITS as THIN } from './checks/thin.mjs'
import { AD_LOADER_MARK, AD_UNIT_MARK, adAllowed } from './checks/ads-rules.mjs'

export const USER_AGENT = 'Mozilla/5.0 (compatible; check-live-bot/1.0)'
export const LIMITS = { learnMin: 10, figuresMin: 2, maxConcurrency: 4 }

// ── 순수 함수(테스트 대상) ──

/** sitemap.xml → [{ loc, lastmod }] */
export function parseSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1] ?? '',
    lastmod: m[1].match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1] ?? null,
  })).filter((e) => e.loc)
}

export const pathOf = (url) => new URL(url).pathname.replace(/\/+$/, '') || '/'
const norm = (url) => {
  const u = new URL(url)
  return `${u.origin}${pathOf(url) === '/' ? '' : pathOf(url)}`
}

/**
 * 라이브 요청 허용 판정 — GET 대상 URL이 base와 같은 origin이고 `/api/`·`/s/`가 아니어야 한다.
 * 어기면 throw(점검 자체를 멈춘다 — 분석 오염·쓰기 엔드포인트 호출을 코드로 막는다).
 */
export function assertSafeUrl(url, base) {
  const u = new URL(url)
  if (u.origin !== new URL(base).origin) throw new Error(`다른 origin 요청 금지: ${url}`)
  if (/^\/(api|s)(\/|$)/.test(u.pathname)) throw new Error(`/api/**·/s/* 요청 금지: ${url}`)
  return u.toString()
}

/** `<tag ...>` 하나의 속성 → { name: value } (소문자 이름, 값 없는 속성은 '') */
export function attrs(tag) {
  const out = {}
  for (const m of tag.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g).drop(1)) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? ''
  return out
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

/**
 * 장식이 아닌데 alt가 없거나 빈 `<img>`들의 속성. 장식 = 자기 또는 조상에 aria-hidden="true", 자기 role="presentation"|"none".
 * (조상 aria-hidden 아래 그림은 보조기술 트리에서 빠진다 — 링크의 aria-label이 이름을 준다.)
 */
export function imgsWithoutAlt(doc) {
  const stack = []
  const bad = []
  for (const m of doc.matchAll(/<(\/?)([a-zA-Z][\w:-]*)\b[^>]*?(\/?)>/g)) {
    const [tag, close, rawName, selfClose] = m
    const name = rawName.toLowerCase()
    if (close) {
      const i = stack.findLastIndex((e) => e.name === name)
      if (i >= 0) stack.length = i
      continue
    }
    const a = attrs(tag)
    const hiddenAncestor = stack.some((e) => e.hidden)
    if (name === 'img') {
      const decorative = hiddenAncestor || a['aria-hidden'] === 'true' || /^(presentation|none)$/i.test(a.role ?? '')
      if (!decorative && !(a.alt ?? '').trim()) bad.push(a)
      continue
    }
    if (VOID.has(name) || selfClose) continue
    stack.push({ name, hidden: a['aria-hidden'] === 'true' })
  }
  return bad
}

const stripCode = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<template[\s\S]*?<\/template>/gi, ' ')

/** 쪽 하나의 사실(관문 판정 전). headers는 Headers 또는 { name: value } */
export function pageFacts(html, headers = {}) {
  const get = (k) => (typeof headers.get === 'function' ? headers.get(k) : headers[k]) ?? ''
  const doc = stripCode(html)
  const metas = (doc.match(/<meta\b[^>]*>/gi) ?? []).map(attrs)
  const noindexMeta = metas.some((a) => /^(robots|googlebot)$/i.test(a.name ?? '') && /noindex/i.test(a.content ?? ''))
  const noindexHeader = /noindex/i.test(get('x-robots-tag'))
  const canonicals = (doc.match(/<link\b[^>]*>/gi) ?? []).map(attrs).filter((a) => (a.rel ?? '').toLowerCase().split(/\s+/).includes('canonical')).map((a) => a.href ?? '')
  const badAlt = imgsWithoutAlt(doc).map((a) => (!('alt' in a) ? `alt 없음 ${a.src ?? '?'}` : `alt="" ${a.src ?? '?'}`))
  const main = doc.match(/<main(?=[\s>])[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? ''
  const figures = (main.match(/<figure\b[\s\S]*?<\/figure>/gi) ?? []).map((f) => {
    const inline = /<svg\b/i.test(f)
    const srcs = (f.match(/<img\b[^>]*>/gi) ?? []).map((t) => attrs(t).src ?? '').filter((s) => /\.svg(\?|#|$)/i.test(s))
    return { svg: inline || srcs.length > 0, inline, srcs }
  })
  return {
    noindex: noindexMeta || noindexHeader,
    noindexWhere: [noindexMeta && 'meta', noindexHeader && 'X-Robots-Tag'].filter(Boolean),
    canonicals,
    badAlt,
    // 광고 흔적은 원문 기준(스크립트 태그 안 src도 잡는다)
    adLoader: html.includes(AD_LOADER_MARK),
    adUnits: html.split(AD_UNIT_MARK).length - 1,
    figures,
  }
}

/** robots.txt가 `User-agent: *` 그룹에서 전체를 막는가 */
export function robotsBlocksAll(txt) {
  let star = false
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim()
    const ua = line.match(/^user-agent:\s*(.+)$/i)
    if (ua) { star = ua[1].trim() === '*'; continue }
    if (star && /^disallow:\s*\/\s*$/i.test(line)) return true
  }
  return false
}

export const mainHash = (html) => createHash('sha256').update(mainText(html)).digest('hex').slice(0, 16)

/** lastmod 날짜 검사 — W3C datetime(YYYY-MM-DD[...]) */
export function lastmodIssue(lastmod, now = new Date()) {
  if (lastmod == null) return 'missing'
  const t = Date.parse(lastmod)
  if (!/^\d{4}-\d{2}-\d{2}/.test(lastmod) || Number.isNaN(t)) return 'invalid'
  if (t > now.getTime() + 86_400_000) return 'future'
  return null
}

/** 이전 run JSON과 비교 — `<main>` 텍스트 해시가 바뀐 URL, 생기거나 없어진 URL */
export function compareRuns(prev, cur) {
  const p = new Map((prev?.rows ?? []).map((r) => [r.path, r.mainHash]))
  const c = new Map((cur.rows ?? []).map((r) => [r.path, r.mainHash]))
  const changed = [...c].filter(([k, h]) => p.has(k) && p.get(k) !== h && h && p.get(k)).map(([k]) => k)
  const added = [...c.keys()].filter((k) => !p.has(k))
  const removed = [...p.keys()].filter((k) => !c.has(k))
  return { prevAt: prev?.at ?? null, changed, added, removed, tCandidate: changed.length >= 5 || added.length + removed.length > 0 }
}

/**
 * 판정. input = { base, sitemap: {status, entries}, robots: {status, text}, pages: [{url, status, html, headers, error}],
 *   assets: [{url, status, type}], adsConfig: string|null, now }
 * → { gate: string[], report: string[], rows, learn, ... }
 */
export function evaluate(input, opts = {}) {
  const gate = []
  const report = []
  const now = input.now ?? new Date()
  const { sitemap, robots } = input
  if (sitemap.status !== 200) gate.push(`sitemap.xml 응답 ${sitemap.status}`)
  if (!sitemap.entries.length) gate.push('sitemap.xml에 URL이 없다')
  if (robots.status !== 200) gate.push(`robots.txt 응답 ${robots.status}`)
  else if (robotsBlocksAll(robots.text)) gate.push('robots.txt가 전체 차단(User-agent: * / Disallow: /)')

  const rows = []
  const okPages = []
  for (const pg of input.pages) {
    const p = pathOf(pg.url)
    const row = { path: p, status: pg.status, lastmod: pg.lastmod ?? null }
    rows.push(row)
    if (pg.status !== 200 || pg.html == null) {
      gate.push(`${p}: 응답 ${pg.status ?? '없음'}${pg.location ? ` → ${pg.location}` : ''}${pg.error ? ` (${pg.error})` : ''}`)
      continue
    }
    const f = pageFacts(pg.html, pg.headers)
    Object.assign(row, {
      words: words(mainText(pg.html)).length,
      mainHash: mainHash(pg.html),
      noindex: f.noindex,
      canonical: f.canonicals.length === 1 ? f.canonicals[0] : f.canonicals.length,
      badAlt: f.badAlt.length,
      adLoader: f.adLoader,
      adUnits: f.adUnits,
      figures: f.figures.length,
      svgFigures: f.figures.filter((x) => x.svg).length,
    })
    row._figureSrcs = f.figures.flatMap((x) => x.srcs)
    if (f.noindex) gate.push(`${p}: noindex(${f.noindexWhere.join('·')})`)
    if (f.canonicals.length !== 1) gate.push(`${p}: canonical ${f.canonicals.length}개(정확히 1개여야 한다)`)
    else if (norm(new URL(f.canonicals[0], pg.url).toString()) !== norm(pg.loc ?? pg.url)) gate.push(`${p}: canonical ${f.canonicals[0]} ≠ 자기 URL`)
    if (f.badAlt.length) gate.push(`${p}: 빈 alt ${f.badAlt.length}개(예: ${f.badAlt[0]})`)
    const rel = htmlPathFor(pg.url)
    if (f.adLoader && !adAllowed(rel)) gate.push(`${p}: 허용 목록 밖인데 광고 로더 있음`)
    if (f.adUnits > 0) gate.push(`${p}: 광고 단위 <ins class="adsbygoogle"> ${f.adUnits}개 — ADS_ENABLED=false면 0이어야 한다`)
    if (!f.adLoader && adAllowed(rel)) report.push(`${p}: 광고 허용 페이지인데 로더 없음(verify-ads는 빌드에서 이것을 실패로 본다)`)
    okPages.push({ path: p, html: pg.html })
  }

  // check:thin과 같은 계산 — 응답 200인 쪽만(나머지는 위에서 이미 실패)
  const thin = analyze(okPages)
  gate.push(...thin.failures)
  const levelMax = thin.pairs[0] ?? null

  // ADS_ENABLED 소스 확인
  if (input.adsConfig != null && !/export const ADS_ENABLED\s*=\s*false\b/.test(input.adsConfig)) gate.push('src/ui-next/ads/config.ts에 `export const ADS_ENABLED = false`가 없다')

  // ── 보고: learn·도식·lastmod ──
  const strictFail = []
  const learn = rows.filter((r) => /^\/learn\/[^/]+$/.test(r.path))
  if (learn.length < LIMITS.learnMin) strictFail.push(`/learn 장문 ${learn.length}편 < ${LIMITS.learnMin}(조건 3)`)
  for (const r of learn) if ((r.svgFigures ?? 0) < LIMITS.figuresMin) strictFail.push(`${r.path}: SVG 도식 ${r.svgFigures ?? 0}개 < ${LIMITS.figuresMin}(조건 3)`)
  for (const a of input.assets ?? []) if (a.status !== 200) strictFail.push(`도식 ${pathOf(a.url)}: 응답 ${a.status}`)
  const lastmod = { missing: [], invalid: [], future: [] }
  for (const e of sitemap.entries) {
    const issue = lastmodIssue(e.lastmod, now)
    if (issue) lastmod[issue].push(pathOf(e.loc))
  }
  if (lastmod.invalid.length) strictFail.push(`lastmod 형식 오류 ${lastmod.invalid.length}개: ${lastmod.invalid.join(', ')}`)
  if (lastmod.future.length) strictFail.push(`lastmod 미래 날짜 ${lastmod.future.length}개: ${lastmod.future.join(', ')}`)
  if (lastmod.missing.length) report.push(`lastmod 없음 ${lastmod.missing.length}개(조건 6 재료): ${summarizePaths(lastmod.missing)}`)
  if (opts.strict) gate.push(...strictFail)
  else report.push(...strictFail)

  for (const w of thin.warnings) report.push(`WARN ${w}`)
  const thinRow = new Map(thin.rows.map((r) => [r.path, r]))
  for (const r of rows) if (thinRow.has(r.path)) Object.assign(r, { mains: thinRow.get(r.path).mains, h1s: thinRow.get(r.path).h1s })
  return {
    gate,
    report,
    rows,
    thin: { under300: thin.thin, levelMax, pairs: thin.pairs.slice(0, 10) },
    learn: learn.map((r) => ({ path: r.path, svgFigures: r.svgFigures ?? 0 })),
    lastmod,
  }
}

function summarizePaths(ps) {
  const play = ps.filter((p) => /^\/play\/[^/]+$/.test(p))
  const rest = ps.filter((p) => !/^\/play\/[^/]+$/.test(p))
  return [play.length ? `/play/<id> ${play.length}개` : '', ...rest].filter(Boolean).join(', ')
}

/** 결과 → 마크다운 요약(run 요약·PR용) */
export function toMarkdown(res, meta) {
  const ok = res.gate.length === 0
  const n = res.rows.length
  const count = (fn) => res.rows.filter(fn).length
  const lm = res.thin.levelMax
  const lines = [
    `## check:live ${ok ? 'PASS' : 'FAIL'} — ${meta.base}`,
    '',
    `${meta.at} · sitemap ${n} URL · 요청 ${meta.requests}회(전부 GET, /api·/s 0) · UA \`${USER_AGENT}\``,
    '',
    '| 항목 | 기준 | 결과 | 판정 |',
    '|---|---|---|---|',
    `| 응답 200 | 전 URL | ${count((r) => r.status === 200)}/${n} | ${count((r) => r.status !== 200) ? 'FAIL' : 'ok'} |`,
    `| noindex | 0 | ${count((r) => r.noindex)} | ${count((r) => r.noindex) ? 'FAIL' : 'ok'} |`,
    `| canonical = 자기 URL | 전 URL | ${count((r) => typeof r.canonical === 'string')}/${n} (불일치 판정은 아래 목록) | ${res.gate.some((g) => /canonical/.test(g)) ? 'FAIL' : 'ok'} |`,
    `| \`<main>\`·\`<h1>\` 정확히 1개 | 누락·중복 0 | main≠1 ${count((r) => r.mains !== undefined && r.mains !== 1)} · h1≠1 ${count((r) => r.h1s !== undefined && r.h1s !== 1)} | ${res.gate.some((g) => /<(main|h1)>/.test(g)) ? 'FAIL' : 'ok'} |`,
    `| \`<main>\` ${THIN.minWords}단어 미만(contact·terms 제외) | ≤${THIN.maxThin} | ${res.thin.under300.length}${res.thin.under300.length ? ` (${res.thin.under300.join(', ')})` : ''} | ${res.thin.under300.length > THIN.maxThin ? 'FAIL' : 'ok'} |`,
    `| 레벨 쌍 Jaccard | ≤${THIN.jaccardFail} | ${lm ? `${lm.j.toFixed(3)} (${lm.a} ↔ ${lm.b})` : '-'} | ${lm && lm.j > THIN.jaccardFail ? 'FAIL' : 'ok'} |`,
    `| 빈 alt | 0 | ${res.rows.reduce((s, r) => s + (r.badAlt ?? 0), 0)} | ${count((r) => r.badAlt) ? 'FAIL' : 'ok'} |`,
    `| 광고 로더 허용 목록 밖 | 0 | ${res.gate.filter((g) => /허용 목록 밖/.test(g)).length} | ${res.gate.some((g) => /허용 목록 밖/.test(g)) ? 'FAIL' : 'ok'} |`,
    `| 광고 단위(ADS_ENABLED=false) | 0 | ${res.rows.reduce((s, r) => s + (r.adUnits ?? 0), 0)} | ${res.gate.some((g) => /ADS_ENABLED|광고 단위/.test(g)) ? 'FAIL' : 'ok'} |`,
    `| /learn 장문(보고, 조건 3) | ≥${LIMITS.learnMin} | ${res.learn.length} | ${res.learn.length >= LIMITS.learnMin ? 'ok' : '미달'} |`,
    `| 편마다 SVG 도식(보고, 조건 3) | ≥${LIMITS.figuresMin} | ${res.learn.map((l) => `${l.path.replace('/learn/', '')} ${l.svgFigures}`).join(' · ') || '-'} | ${res.learn.every((l) => l.svgFigures >= LIMITS.figuresMin) && res.learn.length ? 'ok' : '미달'} |`,
    `| lastmod(보고, 조건 6) | 있음·유효 | 없음 ${res.lastmod.missing.length} · 오류 ${res.lastmod.invalid.length} · 미래 ${res.lastmod.future.length} | ${res.lastmod.missing.length + res.lastmod.invalid.length + res.lastmod.future.length ? '미달' : 'ok'} |`,
  ]
  if (meta.compare) {
    const c = meta.compare
    lines.push(`| 이전 run 대비(T 판정 재료) | 바뀐 \`<main>\` ≥5 또는 URL 증감 = T 후보 | 바뀜 ${c.changed.length} · 생김 ${c.added.length} · 없어짐 ${c.removed.length} (이전 ${c.prevAt ?? '-'}) | ${c.tCandidate ? 'T 후보' : '-'} |`)
  }
  if (res.gate.length) lines.push('', `### 관문 실패 ${res.gate.length}`, ...res.gate.map((g) => `- ${g}`))
  if (res.report.length) lines.push('', `### 보고(관문 아님${meta.strict ? '' : ', --strict면 관문'})`, ...res.report.map((g) => `- ${g}`))
  if (meta.compare?.changed.length) lines.push('', `바뀐 \`<main>\`: ${meta.compare.changed.join(', ')}`)
  return lines.join('\n') + '\n'
}

// ── 라이브 요청 ──

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function makeFetcher({ base, delay = 300, timeout = 20_000, fetchImpl = fetch }) {
  const log = []
  async function get(url) {
    const safe = assertSafeUrl(url, base)
    let last
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt) await sleep(2000)
      log.push({ method: 'GET', url: safe })
      try {
        const res = await fetchImpl(safe, { method: 'GET', redirect: 'manual', headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xml;q=0.9,*/*;q=0.8' }, signal: AbortSignal.timeout(timeout) })
        const text = await res.text()
        last = { status: res.status, headers: res.headers, text, location: res.headers.get('location') }
        if (res.status >= 500 || res.status === 429) continue
        break
      } catch (e) {
        last = { status: null, headers: new Headers(), text: null, error: String(e?.cause?.code ?? e?.name ?? e) }
      }
    }
    await sleep(delay)
    return last
  }
  return { get, log }
}

async function pool(items, n, fn) {
  const out = new Array(items.length)
  let i = 0
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const k = i++
      out[k] = await fn(items[k], k)
    }
  }))
  return out
}

/** 라이브(또는 픽스처 서버) 점검 실행 → { res, meta, json } */
export async function runLive({ base = 'https://sandlab.app', concurrency = LIMITS.maxConcurrency, delay = 300, adsConfig = null, prev = null, strict = false, fetchImpl } = {}) {
  const n = Math.min(Math.max(1, concurrency), LIMITS.maxConcurrency)
  const f = makeFetcher({ base, delay, fetchImpl })
  const origin = new URL(base).origin
  // sitemap의 loc가 다른 호스트(prod 도메인)여도 base origin으로 요청한다(픽스처·프리뷰 점검용). canonical 비교는 loc 기준.
  const toBase = (loc) => { const u = new URL(loc); return `${origin}${u.pathname}${u.search}` }
  const sm = await f.get(`${origin}/sitemap.xml`)
  const robots = await f.get(`${origin}/robots.txt`)
  const entries = sm.status === 200 && sm.text ? parseSitemap(sm.text) : []
  const pages = await pool(entries, n, async (e) => {
    const r = await f.get(toBase(e.loc))
    return { url: toBase(e.loc), loc: e.loc, lastmod: e.lastmod, status: r.status, html: r.status === 200 ? r.text : null, headers: r.headers, location: r.location, error: r.error }
  })
  // learn 도식 SVG가 실제로 뜨는가(같은 origin 정적 파일만)
  const figSrcs = new Set()
  for (const pg of pages) {
    if (!/^\/learn\/[^/]+$/.test(pathOf(pg.url)) || pg.status !== 200) continue
    for (const fig of pageFacts(pg.html).figures) for (const s of fig.srcs) {
      const u = new URL(s, pg.url)
      if (u.origin === origin) figSrcs.add(u.toString())
    }
  }
  const assets = await pool([...figSrcs], n, async (u) => ({ url: u, status: (await f.get(u)).status }))
  const now = new Date()
  const res = evaluate({ sitemap: { status: sm.status, entries }, robots: { status: robots.status, text: robots.text ?? '' }, pages, assets, adsConfig, now }, { strict })
  for (const r of res.rows) delete r._figureSrcs
  const json = { at: now.toISOString(), base, ok: res.gate.length === 0, gate: res.gate, report: res.report, rows: res.rows, thin: res.thin, learn: res.learn, lastmod: res.lastmod, requests: f.log.length }
  const compare = prev ? compareRuns(prev, json) : null
  if (compare) json.compare = compare
  const meta = { base, at: json.at, requests: f.log.length, strict, compare }
  if (f.log.some((l) => l.method !== 'GET' || /^\/(api|s)(\/|$)/.test(new URL(l.url).pathname))) throw new Error('GET 외 요청 또는 /api·/s 요청이 기록됐다')
  return { res, meta, json, log: f.log }
}

function arg(args, name) {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

async function main() {
  const args = process.argv.slice(2)
  const base = arg(args, '--base') ?? 'https://sandlab.app'
  const adsPath = arg(args, '--ads-config')
  const prevPath = arg(args, '--compare')
  const prev = prevPath && existsSync(prevPath) ? JSON.parse(readFileSync(prevPath, 'utf8')) : null
  if (prevPath && !prev) console.log(`(--compare ${prevPath} 없음 — 이전 run 비교 생략)`)
  const { res, meta, json } = await runLive({
    base,
    concurrency: Number(arg(args, '--concurrency') ?? LIMITS.maxConcurrency),
    delay: Number(arg(args, '--delay') ?? 300),
    adsConfig: adsPath ? readFileSync(adsPath, 'utf8') : null,
    prev,
    strict: args.includes('--strict'),
  })
  const md = toMarkdown(res, meta)
  process.stdout.write(md)
  const jsonPath = arg(args, '--json')
  if (jsonPath) writeFileSync(jsonPath, JSON.stringify(json, null, 1))
  const sumPath = arg(args, '--summary')
  if (sumPath) writeFileSync(sumPath, md)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md)
  if (res.gate.length) process.exit(1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => {
  console.error(e)
  process.exit(2)
})
