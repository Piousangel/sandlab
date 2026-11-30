/**
 * Spill 보드 흑백 명암 캡처·측정(카드 #151 오답 검사 — 눈대중 금지).
 *
 *   pnpm run build:prod && npx tsx scripts/qa/spill-luma.mts [out 디렉터리=out] [저장 디렉터리] [접두어=cap]
 *
 * - out/을 정적 서버(scripts/qa/lib/server.mjs, API는 404)로 띄우고 Playwright(DPR 2, reduced-motion)로 /play/1-1~1-3 첫 화면을 390·1440 캡처.
 * - 390 보드 영역 스크린숏을 셀 중심 표본으로 160×240에 줄여 Rec.709 luma 격자를 만들고(r3 채점과 같은 규칙),
 *   1-3에서 흙 마개 ÷ 주변 wall(< 1.5면 실패)·4단 구분을 잰다(src/lib/spill/render/lumaprobe.ts — 단위 테스트와 같은 함수).
 * - 390에서 레벨별 보드 CSS 폭도 적는다(D5: 1-1·1-2·1-3 같아야 함).
 * 결과: <저장>/<접두어>-<레벨>-<폭>.png, <접두어>-1-3-390-gray.png(흑백 격자 사본 2배), <접두어>-luma.json. 실패하면 exit 1.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { serve } from './lib/server.mjs'
import { fourSteps, PLUG_OVER_WALL_MIN, probeTwoPots } from '../../src/lib/spill/render/lumaprobe'

const outDir = resolve(ROOT, process.argv[2] ?? 'out')
const dest = resolve(process.argv[3] ?? resolve(ROOT, 'node_modules/.cache/spill-luma'))
const tag = process.argv[4] ?? 'cap'
mkdirSync(dest, { recursive: true })

const LEVELS = ['1-1', '1-2', '1-3']
const VIEWS = [{ w: 390, h: 844 }, { w: 1440, h: 900 }]

/** 브라우저 안: 보드 PNG(base64) → 셀 중심 표본 160×240 luma + 흑백 격자 사본 PNG(2배) */
async function sampleInPage(page: import('playwright').Page, b64: string) {
  return page.evaluate(async (src: string) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + src
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const x = c.getContext('2d')!
    x.drawImage(img, 0, 0)
    const d = x.getImageData(0, 0, c.width, c.height).data
    const W = 160, H = 240
    const gray: number[] = new Array(W * H)
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
      const px = Math.min(c.width - 1, Math.floor(((cx + 0.5) * c.width) / W))
      const py = Math.min(c.height - 1, Math.floor(((cy + 0.5) * c.height) / H))
      const k = (py * c.width + px) * 4
      gray[cy * W + cx] = 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]
    }
    const g = document.createElement('canvas')
    g.width = W * 2
    g.height = H * 2
    const gx = g.getContext('2d')!
    for (let i = 0; i < W * H; i++) {
      const v = Math.round(gray[i])
      gx.fillStyle = `rgb(${v},${v},${v})`
      gx.fillRect((i % W) * 2, Math.floor(i / W) * 2, 2, 2)
    }
    return { gray, png: g.toDataURL('image/png').split(',')[1], w: c.width, h: c.height }
  }, b64)
}

const { base, close } = await serve(outDir, 0, { api: 'none' })
const browser = await launch()
const report: Record<string, unknown> = { outDir, boardCssW390: {} as Record<string, number> }
let fail = false
try {
  for (const v of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    for (const id of LEVELS) {
      await page.goto(`${base}/play/${id}`, { waitUntil: 'networkidle' })
      const board = page.locator('[data-spill-board]').first()
      await board.waitFor({ state: 'visible' })
      await page.waitForTimeout(600)
      await page.screenshot({ path: resolve(dest, `${tag}-${id}-${v.w}.png`) })
      if (v.w !== 390) continue
      const box = (await board.boundingBox())!
      ;(report.boardCssW390 as Record<string, number>)[id] = Math.round(box.width * 100) / 100
      if (id !== '1-3') continue
      const shot = await board.screenshot()
      const s = await sampleInPage(page, shot.toString('base64'))
      writeFileSync(resolve(dest, `${tag}-1-3-390-gray.png`), Buffer.from(s.png, 'base64'))
      const p = probeTwoPots(s.gray)
      const steps = fourSteps(p)
      // 깊이 단서: 1-3 바닥 판(타일 x13..26) 윗면 2행 vs 안쪽 4행
      const row = (y: number) => { let t = 0; for (let x = 13 * 4; x < 27 * 4; x++) t += s.gray[y * 160 + x]; return t / (14 * 4) }
      const inner = (row(190) + row(191) + row(192) + row(193)) / 4
      report.twoPots390 = { ...p, steps: steps.steps, fourStepsOk: steps.ok, litRow1MinusInner: row(184) - inner, litRow2MinusInner: row(185) - inner, devicePx: [s.w, s.h] }
      if (p.plugOverWall < PLUG_OVER_WALL_MIN) { fail = true; console.log(`실패: 흙 마개 ÷ wall = ${p.plugOverWall.toFixed(2)} < ${PLUG_OVER_WALL_MIN}`) }
      if (!steps.ok) { fail = true; console.log('실패: 4단 구분', JSON.stringify(steps.steps)) }
    }
    await ctx.close()
  }
  const widths = Object.values(report.boardCssW390 as Record<string, number>)
  report.sameBoardWidth390 = widths.every((w) => w === widths[0])
  if (!report.sameBoardWidth390) { fail = true; console.log('실패: 390 보드 폭이 레벨마다 다름', JSON.stringify(report.boardCssW390)) }
} finally {
  await browser.close()
  close()
}
writeFileSync(resolve(dest, `${tag}-luma.json`), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
process.exit(fail ? 1 : 0)
