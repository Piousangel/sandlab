// check:og(카드 #293) — '실패해야 할 때 실패'하는지. 고치기 전 main 빌드는 64쪽 실패(og:url 25·og:image 39)였다.
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { OG_SIZE, analyzeOut, checkPage, imageProblems, isLevelOrGuide, metaValues, titleMatches } from './og-meta.mjs'

const page = ({ canonical = 'https://sandlab.app/about', ogUrl = canonical, title = 'About Sandlab', ogTitle = title, image = true, img = 'https://sandlab.app/og.png', twImg = img } = {}) =>
  `<html><head><title>${title}</title><link rel="canonical" href="${canonical}"/>` +
  (ogUrl === null ? '' : `<meta property="og:url" content="${ogUrl}"/>`) +
  (ogTitle === null ? '' : `<meta property="og:title" content="${ogTitle}"/>`) +
  (image ? `<meta property="og:image" content="${img}"/><meta name="twitter:image" content="${twImg}"/>` : '') +
  '</head><body></body></html>'

/** PNG 머리(시그니처 + IHDR 너비·높이)만 있는 가짜 파일 — imageProblems는 머리와 바이트 수만 본다 */
const fakePng = (w, h, bytes = 64) => {
  const b = Buffer.alloc(bytes)
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(b, 0)
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}

describe('check:og', () => {
  it('자기 주소·제목·이미지면 통과', () => {
    expect(checkPage(page()).problems).toEqual([])
  })
  it('홈 og:url을 물려받은 하위 페이지(12-09 버그)는 실패', () => {
    const r = checkPage(page({ ogUrl: 'https://sandlab.app', ogTitle: 'Sandlab — falling sand you can share as a link' }))
    expect(r.problems).toHaveLength(2)
  })
  it('og:image가 없으면 실패, og:url이 없어도 실패', () => {
    expect(checkPage(page({ image: false })).problems).toEqual(['og:image 없음'])
    expect(checkPage(page({ ogUrl: null })).problems).toHaveLength(1)
  })
  it('사이트 꼬리만 뺀 og:title은 허용, 다른 글자는 실패', () => {
    expect(titleMatches('1-1 First Drop', '1-1 First Drop — Sandlab Spill')).toBe(true)
    expect(titleMatches('A short history', 'A short history — Sandlab')).toBe(true)
    expect(titleMatches('1-1 First', '1-1 First Drop — Sandlab Spill')).toBe(false)
  })
  it('홈은 끝 슬래시 차이만 같게 본다', () => {
    expect(checkPage(page({ canonical: 'https://sandlab.app', ogUrl: 'https://sandlab.app/' })).problems).toEqual([])
  })
  it('&amp; 등 엔티티를 풀어 비교한다', () => {
    expect(metaValues('<meta content="Oil &amp; water" property="og:title">', 'og:title')).toEqual(['Oil & water'])
  })
  it('sitemap 밖 쪽은 og:url만, sitemap에 있는데 html이 없으면 실패', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'og-meta-'))
    mkdirSync(path.join(dir, 'spill'))
    writeFileSync(path.join(dir, 'sitemap.xml'), '<urlset><url><loc>https://sandlab.app/about</loc></url><url><loc>https://sandlab.app/terms</loc></url></urlset>')
    writeFileSync(path.join(dir, 'og.png'), fakePng(1200, 630))
    writeFileSync(path.join(dir, 'about.html'), page())
    writeFileSync(path.join(dir, 'spill', 'bench.html'), page({ canonical: 'https://sandlab.app/spill/bench', title: 'Spill bench — Sandlab', ogTitle: 'Sandlab', image: false }))
    const pages = analyzeOut(dir)
    const by = Object.fromEntries(pages.map((p) => [p.file, p.problems]))
    expect(by['about.html']).toEqual([])
    expect(by['spill/bench.html']).toEqual([])
    expect(by['terms.html']).toHaveLength(1)
  })
  it('카드 #412: og:image 파일이 없거나 1200×630이 아니거나 300KB를 넘으면 실패', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'og-img-'))
    mkdirSync(path.join(dir, 'og', 'play'), { recursive: true })
    writeFileSync(path.join(dir, 'og', 'play', 'ok.png'), fakePng(1200, 630))
    writeFileSync(path.join(dir, 'og', 'play', 'small.png'), fakePng(600, 315))
    writeFileSync(path.join(dir, 'og', 'play', 'big.png'), fakePng(1200, 630, OG_SIZE.maxBytes + 1))
    expect(imageProblems(dir, 'https://sandlab.app/og/play/ok.png')).toEqual([])
    expect(imageProblems(dir, 'https://sandlab.app/og/play/none.png')).toEqual(['og:image 파일 없음 /og/play/none.png'])
    expect(imageProblems(dir, 'https://sandlab.app/og/play/small.png')).toEqual(['og:image 600×315 ≠ 1200×630 /og/play/small.png'])
    expect(imageProblems(dir, 'https://sandlab.app/og/play/big.png')[0]).toMatch(/^og:image 301KB > 300KB/)
    // 다른 출처(갤러리 썸네일 API 등)는 out/ 파일이 아니라 대상 밖
    expect(imageProblems(dir, 'https://example.com/x.png')).toEqual([])
  })
  it('카드 #412: sitemap 쪽은 twitter:image가 og:image와 같아야 한다, 레벨·공략 쪽 판별', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'og-tw-'))
    writeFileSync(path.join(dir, 'sitemap.xml'), '<urlset><url><loc>https://sandlab.app/about</loc></url></urlset>')
    writeFileSync(path.join(dir, 'og.png'), fakePng(1200, 630))
    writeFileSync(path.join(dir, 'about.html'), page({ twImg: 'https://sandlab.app/other.png' }))
    const [about] = analyzeOut(dir)
    expect(about.problems).toEqual(['twitter:image ["https://sandlab.app/other.png"] ≠ og:image https://sandlab.app/og.png'])
    expect(['play/1-3.html', 'play/2-10/guide.html'].every(isLevelOrGuide)).toBe(true)
    expect(['play.html', 'play/verify.html', 'learn/x.html'].some(isLevelOrGuide)).toBe(false)
  })
})
