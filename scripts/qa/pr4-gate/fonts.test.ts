// pr4-gate 서체 관문(#356 3부, #316 기계 관문) — 기대값을 먼저 정한 테스트. 픽스처는 합성 빌드 폴더(out/ 모양)만 쓴다.
// 오답 검사: PR4_FONTS_MUTANT=name|global|preload|bytes 로 판정을 바꾸면 이 파일이 빨강이어야 한다(fonts.mjs 머리말).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { diffFonts, LIMITS, loadFonts } from './fonts.mjs'

/** 합성 빌드 하나 — files: { 'rel/path': 내용 }, sitemap은 pages의 경로로 만든다 */
function build(pages: Record<string, string>, files: Record<string, string | Buffer>) {
  const dir = mkdtempSync(join(tmpdir(), 'pr4-fonts-'))
  const put = (rel: string, body: string | Buffer) => {
    const f = join(dir, rel)
    mkdirSync(join(f, '..'), { recursive: true })
    writeFileSync(f, body)
  }
  const urls = Object.keys(pages).map((p) => `<url><loc>https://sandlab.app${p === '/' ? '/' : p}</loc></url>`).join('')
  put('sitemap.xml', `<?xml version="1.0"?><urlset>${urls}</urlset>`)
  for (const [p, html] of Object.entries(pages)) put(p === '/' ? 'index.html' : `${p.slice(1)}.html`, html)
  for (const [rel, body] of Object.entries(files)) put(rel, body)
  return dir
}
const page = (css: string[], extra = '') =>
  `<!doctype html><html><head>${css.map((h) => `<link rel="stylesheet" href="${h}" data-precedence="next"/>`).join('')}${extra}</head><body><main><h1>x</h1></main></body></html>`
const face = (family: string, file: string) => `@font-face{font-family:'${family}';src:url(/_next/static/media/${file}) format("woff2");font-display:swap}`
const bytes = (n: number, seed: string) => Buffer.alloc(n, seed)
const preload = (file: string) => `<link rel="preload" href="/_next/static/media/${file}" as="font" crossorigin="" type="font/woff2"/>`

// 기준(main 모양): 전역 CSS에 본문 서체 2파일, preload 0
const baseFiles = {
  '_next/static/css/global.css': face('SL Bricolage', 'a1.woff2') + face('SL Mono', 'b2.woff2'),
  '_next/static/media/a1.woff2': bytes(30000, 'a'),
  '_next/static/media/b2.woff2': bytes(20388, 'b'),
}
const basePages = { '/': page(['/_next/static/css/global.css']), '/play': page(['/_next/static/css/global.css']), '/play/1-3': page(['/_next/static/css/global.css']), '/about': page(['/_next/static/css/global.css']) }
const A = () => loadFonts(build(basePages, baseFiles))

describe('pr4-gate 서체 관문 (#356 3부)', () => {
  it('기준 빌드 사실: woff2 합 50,388B·preload 0·서체 2가족', () => {
    const a = A()
    expect(a.woff2Bytes).toBe(50388)
    expect(a.pages.every((p: { preloads: number }) => p.preloads === 0)).toBe(true)
    expect([...a.families].sort()).toEqual(['SL Bricolage', 'SL Mono'])
  })

  it('빌드 폴더를 상대 경로(out)로 줘도 절대 url(/_next/…)이 파일 내용으로 이어진다 — sha null 0', () => {
    const rel = relative(process.cwd(), build(basePages, baseFiles))
    const a = loadFonts(rel)
    const fonts = a.pages.flatMap((p: { fonts: { sha: string | null }[] }) => p.fonts)
    expect(fonts.length).toBe(4 * 2)
    expect(fonts.filter((f: { sha: string | null }) => f.sha == null)).toEqual([])
  })

  it('같은 빌드를 두 번 비교하면 PASS·Δ0', () => {
    const d = diffFonts(A(), A())
    expect(d.woff2Delta).toBe(0)
    expect(d.offPlayNew).toEqual([])
    expect(d.preloadOver).toEqual([])
    expect(d.pass).toBe(true)
  })

  it('/play 전용 CSS에 새 서체(+30KB) + /play 쪽 preload 2 → PASS', () => {
    const files = { ...baseFiles, '_next/static/css/play.css': face('SL Display', 'd9.woff2'), '_next/static/media/d9.woff2': bytes(30000, 'd') }
    const playCss = ['/_next/static/css/global.css', '/_next/static/css/play.css']
    const pages = { ...basePages, '/play': page(playCss, preload('d9.woff2') + preload('a1.woff2')), '/play/1-3': page(playCss, preload('d9.woff2')) }
    const d = diffFonts(A(), loadFonts(build(pages, files)))
    expect(d.woff2Delta).toBe(30000)
    expect(d.newFamilies).toEqual(['SL Display'])
    expect(d.offPlayNew).toEqual([])
    expect(d.maxPreloads).toBe(2)
    expect(d.pass).toBe(true)
  })

  it('새 서체가 전역 CSS로 들어가 /play 밖(/, /about)에서도 참조 → FAIL·두 쪽 목록', () => {
    const files = { ...baseFiles, '_next/static/css/global.css': baseFiles['_next/static/css/global.css'] + face('SL Display', 'd9.woff2'), '_next/static/media/d9.woff2': bytes(30000, 'd') }
    const d = diffFonts(A(), loadFonts(build(basePages, files)))
    expect(d.offPlayNew.map((x: { path: string }) => x.path)).toEqual(['/', '/about'])
    expect(d.pass).toBe(false)
  })

  it('가족 이름은 같은데 파일 내용만 바뀐 서체(이름 바꿔치기 없이 글자 추가)도 /play 밖이면 새 서체 → FAIL', () => {
    const files = { ...baseFiles, '_next/static/css/global.css': face('SL Bricolage', 'a1x.woff2') + face('SL Mono', 'b2.woff2'), '_next/static/media/a1x.woff2': bytes(31000, 'z') }
    const d = diffFonts(A(), loadFonts(build(basePages, files)))
    expect(d.newFamilies).toEqual([])
    expect(d.offPlayNew.length).toBe(2)
    expect(d.pass).toBe(false)
  })

  it('woff2 +40KB 초과(+41,000B, /play 전용) → FAIL, 정확히 +40,960B는 PASS', () => {
    const mk = (n: number) => {
      const files = { ...baseFiles, '_next/static/css/play.css': face('SL Display', 'd9.woff2'), '_next/static/media/d9.woff2': bytes(n, 'd') }
      const playCss = ['/_next/static/css/global.css', '/_next/static/css/play.css']
      return diffFonts(A(), loadFonts(build({ ...basePages, '/play': page(playCss), '/play/1-3': page(playCss) }, files)))
    }
    expect(LIMITS.woff2DeltaMax).toBe(40960)
    expect(mk(41000).bytesOver).toBe(true)
    expect(mk(41000).pass).toBe(false)
    expect(mk(40960).pass).toBe(true)
  })

  it('preload 3개째 → FAIL(LCP 증거 전), preload 가 아닌 rel(prefetch·modulepreload)·as=style은 세지 않는다', () => {
    const p3 = preload('a1.woff2') + preload('b2.woff2') + `<link href="/_next/static/media/a1.woff2" as="font" rel="preload"/>`
    const noise = `<link rel="prefetch" href="/_next/static/media/a1.woff2" as="font"/><link rel="modulepreload" href="/x.js"/><link rel="preload" href="/_next/static/css/global.css" as="style"/>`
    const d = diffFonts(A(), loadFonts(build({ ...basePages, '/play/1-3': page(['/_next/static/css/global.css'], p3), '/about': page(['/_next/static/css/global.css'], noise) }, baseFiles)))
    expect(d.preloadOver).toEqual([{ path: '/play/1-3', preloads: 3 }])
    expect(d.pass).toBe(false)
    const ok = diffFonts(A(), loadFonts(build({ ...basePages, '/about': page(['/_next/static/css/global.css'], noise) }, baseFiles)))
    expect(ok.maxPreloads).toBe(0)
    expect(ok.pass).toBe(true)
  })

  it('HTML 안 인라인 <style>의 @font-face도 참조로 센다', () => {
    const files = { ...baseFiles, '_next/static/media/d9.woff2': bytes(100, 'd') }
    const d = diffFonts(A(), loadFonts(build({ ...basePages, '/about': page(['/_next/static/css/global.css'], `<style>${face('SL Display', 'd9.woff2')}</style>`) }, files)))
    expect(d.offPlayNew.map((x: { path: string }) => x.path)).toEqual(['/about'])
  })
})
