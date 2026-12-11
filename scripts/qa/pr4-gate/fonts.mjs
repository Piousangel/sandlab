/**
 * pr4-gate 서체 관문(#356 3부, D-1210-08) — 두 빌드(out/)의 서체 사실을 비교한다. PR4(#316) 기계 관문 중 서체 몫.
 *
 * 관문(#316 본문 '기계 관문'):
 *  - woff2 바이트 Δ ≤ +40KB(40,960B) — 빌드 폴더 안 모든 *.woff2 파일 크기 합의 차
 *  - /play 밖에서 새 서체 참조 0 — 디스플레이 서체는 /play 전용, 전역 layout에 넣지 않는다
 *  - font preload ≤2/쪽 — 3개째는 lighthouse LCP 증거(main 대비 +0.1s 이하)가 PR 본문에 있을 때만(`--allow-preload3`)
 *
 * '새 서체' = A 빌드에 없는 woff2 **내용**(sha256). 파일 이름(Next 해시)·가족 이름이 아니라 내용으로 본다 —
 * 같은 가족 이름에 글자를 더 넣은 파일도 새 서체다(전역에 붙으면 모든 쪽이 다시 받는다).
 * 쪽이 '참조한다' = 그 쪽 HTML의 `<link rel="stylesheet">` CSS 또는 인라인 `<style>`의 @font-face src가 그 파일을 가리킨다.
 * /play 쪽 = 경로가 `/play` 또는 `/play/…`.
 *
 * 오답 검사(테스트가 빨강이어야 하는 변형): PR4_FONTS_MUTANT=
 *   name → 내용 대신 가족 이름으로 새 서체 판정 · global → /play 밖 판정을 끔 · preload → rel 없이 .woff2 href면 preload로 셈 · bytes → 바이트 한도 무시
 *   PR4_FONTS_MUTANT=name pnpm vitest run scripts/qa/pr4-gate/fonts.test.ts   # FAIL이어야 정상
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { loadPages } from '../../checks/thin.mjs'

const MUTANT = process.env.PR4_FONTS_MUTANT ?? ''
export const LIMITS = { woff2DeltaMax: 40 * 1024, preloadsMax: 2 }

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v != null)
const relOf = (tag) => (attr(tag, 'rel') ?? '').toLowerCase().split(/\s+/)

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name)
    if (e.isDirectory()) walk(f, out)
    else out.push(f)
  }
  return out
}

/** CSS 글 → [{ family, url }] (@font-face 블록마다 src의 url 전부) */
export function fontFaces(css) {
  const faces = []
  for (const m of css.matchAll(/@font-face\s*\{([^}]*)\}/gi)) {
    const body = m[1]
    const family = body.match(/font-family\s*:\s*(?:"([^"]+)"|'([^']+)'|([^;]+))/i)?.slice(1).find((v) => v != null)?.trim() ?? '?'
    for (const u of body.matchAll(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s]+))\s*\)/gi)) faces.push({ family, url: u.slice(1).find((v) => v != null) })
  }
  return faces
}

/** 쪽 HTML → font preload 수 */
export function countPreloads(html) {
  let n = 0
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0]
    const href = attr(tag, 'href') ?? ''
    if (MUTANT === 'preload') {
      if (/\.woff2?(\?|$)/i.test(href)) n++
      continue
    }
    if (relOf(tag).includes('preload') && (attr(tag, 'as') ?? '').toLowerCase() === 'font') n++
  }
  return n
}

/**
 * 빌드 폴더 → { dir, woff2Bytes, woff2: Map<내용 sha, { file, bytes }>, families: Set, pages: [{ path, preloads, fonts: [{ family, sha|null, url }] }] }
 */
export function loadFonts(dir) {
  const woff2 = new Map()
  const bySha = new Map() // 파일 절대 경로 → sha
  let woff2Bytes = 0
  for (const f of walk(dir).filter((f) => f.toLowerCase().endsWith('.woff2'))) {
    const buf = readFileSync(f)
    const sha = createHash('sha256').update(buf).digest('hex').slice(0, 16)
    woff2Bytes += buf.length
    bySha.set(path.resolve(f), sha)
    if (!woff2.has(sha)) woff2.set(sha, { file: path.relative(dir, f), bytes: buf.length })
  }
  const cssCache = new Map()
  const resolveUrl = (url, baseFile) => {
    const clean = url.split(/[?#]/)[0]
    if (/^(data|https?):/i.test(clean)) return null
    return clean.startsWith('/') ? path.resolve(dir, '.' + clean) : path.resolve(path.dirname(baseFile), clean)
  }
  const facesOf = (css, baseFile) => fontFaces(css).map((f) => ({ family: f.family, url: f.url, sha: bySha.get(resolveUrl(f.url, baseFile) ?? '') ?? null }))
  const families = new Set()
  const pages = loadPages(dir)
    .filter((p) => p.html != null)
    .map(({ path: p, html }) => {
      const fonts = []
      for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
        if (!relOf(m[0]).includes('stylesheet')) continue
        const href = attr(m[0], 'href')
        const file = href && resolveUrl(href, path.join(dir, 'index.html'))
        if (!file || !existsSync(file) || !statSync(file).isFile()) continue
        if (!cssCache.has(file)) cssCache.set(file, facesOf(readFileSync(file, 'utf8'), file))
        fonts.push(...cssCache.get(file))
      }
      for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) fonts.push(...facesOf(m[1], path.join(dir, 'index.html')))
      for (const f of fonts) families.add(f.family)
      return { path: p, preloads: countPreloads(html), fonts }
    })
  return { dir, woff2Bytes, woff2, families, pages }
}

export const isPlay = (p) => p === '/play' || p.startsWith('/play/')

/**
 * A(기준)·B(PR) loadFonts 결과 → { woff2BytesA, woff2BytesB, woff2Delta, bytesOver, newFamilies, newFiles, offPlayNew: [{ path, fonts }], maxPreloads, preloadOver: [{ path, preloads }], pass }
 */
export function diffFonts(A, B, { allowPreload3 = false } = {}) {
  const newShas = new Set([...B.woff2.keys()].filter((s) => !A.woff2.has(s)))
  const newFamilies = [...B.families].filter((f) => !A.families.has(f)).sort()
  const isNew = (f) => (MUTANT === 'name' ? newFamilies.includes(f.family) : f.sha != null && newShas.has(f.sha))
  const offPlayNew = []
  for (const p of B.pages) {
    if (isPlay(p.path) || MUTANT === 'global') continue
    const hits = [...new Set(p.fonts.filter(isNew).map((f) => `${f.family} ${f.url}`))]
    if (hits.length) offPlayNew.push({ path: p.path, fonts: hits })
  }
  offPlayNew.sort((x, y) => (x.path < y.path ? -1 : 1))
  const woff2Delta = B.woff2Bytes - A.woff2Bytes
  const bytesOver = MUTANT === 'bytes' ? false : woff2Delta > LIMITS.woff2DeltaMax
  const limit = allowPreload3 ? LIMITS.preloadsMax + 1 : LIMITS.preloadsMax
  const preloadOver = B.pages.filter((p) => p.preloads > limit).map((p) => ({ path: p.path, preloads: p.preloads }))
  const maxPreloads = B.pages.reduce((m, p) => Math.max(m, p.preloads), 0)
  const maxPreloadsA = A.pages.reduce((m, p) => Math.max(m, p.preloads), 0)
  return {
    woff2BytesA: A.woff2Bytes,
    woff2BytesB: B.woff2Bytes,
    woff2Delta,
    bytesOver,
    newFamilies,
    newFiles: [...newShas].map((s) => ({ sha: s, ...B.woff2.get(s) })),
    offPlayNew,
    maxPreloadsA,
    maxPreloads,
    preloadOver,
    allowPreload3,
    pass: !bytesOver && !offPlayNew.length && !preloadOver.length,
  }
}

export function renderFontsMd(d) {
  const kb = (n) => `${n >= 0 ? '+' : ''}${n.toLocaleString('en-US')}B`
  const lines = [
    `**pr4-gate 서체** — ${d.pass ? 'PASS' : 'FAIL'} · woff2 ${d.woff2BytesA.toLocaleString('en-US')}B → ${d.woff2BytesB.toLocaleString('en-US')}B (${kb(d.woff2Delta)}, 한도 +${LIMITS.woff2DeltaMax.toLocaleString('en-US')}B${d.bytesOver ? ' **초과**' : ''}) · /play 밖 새 서체 참조 ${d.offPlayNew.length}쪽 · font preload 최대 ${d.maxPreloadsA}→${d.maxPreloads}/쪽(한도 ${LIMITS.preloadsMax}${d.allowPreload3 ? '+1, LCP 증거 첨부' : ''})`,
  ]
  if (d.newFamilies.length) lines.push('', `새 가족: ${d.newFamilies.map((f) => `\`${f}\``).join(' ')}`)
  if (d.newFiles.length) lines.push('', `새 woff2(내용 기준): ${d.newFiles.map((f) => `\`${f.file}\` ${f.bytes.toLocaleString('en-US')}B`).join(' · ')}`)
  if (d.offPlayNew.length) {
    lines.push('', '| /play 밖 쪽 | 새 서체 |', '|---|---|')
    for (const o of d.offPlayNew.slice(0, 30)) lines.push(`| \`${o.path}\` | ${o.fonts.map((f) => `\`${f}\``).join(' ')} |`)
    if (d.offPlayNew.length > 30) lines.push(`| … ${d.offPlayNew.length - 30}쪽 더 | |`)
  }
  if (d.preloadOver.length) lines.push('', `preload 초과: ${d.preloadOver.map((p) => `\`${p.path}\` ${p.preloads}`).join(' · ')}`)
  return lines.join('\n')
}
