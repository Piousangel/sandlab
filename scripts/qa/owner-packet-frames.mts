/**
 * 오너 10분 패킷(카드 #211, D-1202-11) 3번 — '배경만 다른 정지 프레임'을 오프라인으로 합성한다. src 변경 0.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/owner-packet-frames.mts [--out docs/s1/owner-packet-211]
 *
 * 1. prod 빌드(out/)의 /play/1-3을 390×844 dpr 2로 연다(/api 404, 분석·광고 요청 차단).
 *    왼쪽 마개를 파고(board-size-e2e 오답 런과 같은 수) Run → 1.6초 뒤 보드 캔버스 한 장을 PNG로 찍는다(= 현행 프레임).
 * 2. 같은 판의 배경 지도(Terrain(4, 냄비).bg — 지층·냄비 위 빛까지 포함)를 Node에서 굽는다.
 * 3. 배경 픽셀 = 화면 픽셀이 배경 지도와 '같은 색조, 명도만 다름'(채널별 비율 차 < 0.06, 비율 0.3~1.1)인 칸 중
 *    처음 지도에서 빈 칸이거나 판 흙 칸인 것(냄비는 색조·명도가 달라 비율 검사에서 빠진다). 다른 픽셀(물·돌·벽·냄비·보석)은 손대지 않는다.
 * 4. 변형 C = 배경 픽셀만 L* →28(선형 휘도 배율 = 목표 ÷ 현행 중앙값, 색조 유지) + 벽 안쪽 AO(정적 칸에서 4칸 이내 배경을 최대 35% 어둡게).
 *    변형 B(생성 텍스처)는 Gemini 비용이 들어 만들지 않는다 — 카드 수락 기준대로 '오너 지원 요청'.
 * 5. 차이 마스크(현행 대비 바뀐 픽셀 = 흰색)와 '배경 밖 차이 픽셀 수'(0이어야 통과)를 출력한다. 0이 아니면 exit 1.
 */
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const argv = process.argv.slice(2)
const OUTDIR = resolve(ROOT, argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'docs/s1/owner-packet-211')
mkdirSync(OUTDIR, { recursive: true })

const { LEVELS } = await import('../../src/lib/spill/levels/index.ts')
const { parseLevel } = await import('../../src/lib/spill/level/parse.ts')
const { Terrain, potBounds } = await import('../../src/lib/spill/render/terrain.ts')
const { M } = await import('../../src/lib/spill/sim/materials.ts')
const { serve } = await import('./lib/server.mjs')

const W = 160, H = 240, S = 4
const lvl = parseLevel(LEVELS.find((l: { id: string }) => l.id === '1-3'))
const pots = lvl.targets.filter((t) => t.kind === 'fill').map((t) => ({ x: t.x, y: t.y, w: t.w, h: t.h, need: t.need }))
const terrain = new Terrain(S, pots)
const bg: Uint32Array = (terrain as unknown as { bg: Uint32Array }).bg
const potCells = new Uint8Array(W * H)
for (const p of pots) {
  const b = potBounds(p)
  for (let y = Math.max(0, Math.floor(b.y0)); y < Math.min(H, Math.ceil(b.y1)); y++) for (let x = Math.max(0, Math.floor(b.x0)); x < Math.min(W, Math.ceil(b.x1)); x++) potCells[y * W + x] = 1
}
// 0 = 빈 칸, 1 = 판 수 있는 흙(파면 배경이 드러남), 2 = 그 밖의 정적 재료(AO 원천)
const cls = new Uint8Array(W * H)
for (let i = 0; i < W * H; i++) cls[i] = lvl.mat[i] === M.empty ? 0 : lvl.mat[i] === M.dirt ? 1 : lvl.mat[i] === M.water ? 0 : 2

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const srv = await serve(resolve(ROOT, 'out'), 0, { api: 'none' })
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await ctx.route(/\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/, (r) => r.abort())
const page = await ctx.newPage()
await page.goto(`${srv.base}/play/1-3`)
await page.waitForFunction(() => document.querySelector<HTMLElement>('[data-spill-run]')?.innerText.trim() === 'Run')
await page.waitForTimeout(600)
const ov = page.locator('[data-spill-board] canvas').last()
const q = (await ov.boundingBox())!
const px = (tx: number, ty: number) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
const [ax, ay] = px(9, 9), [bx, by] = px(9, 12)
await page.mouse.move(ax, ay)
await page.mouse.down()
for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
await page.mouse.up()
await page.waitForTimeout(300)
await page.locator('[data-spill-run]').click()
await page.waitForTimeout(1600)
const board = page.locator('[data-spill-board] canvas').first()
const bb = (await board.boundingBox())!
const shot: Buffer = await page.screenshot({ clip: bb, animations: 'disabled' })
console.log(`보드 캔버스 ${bb.width}×${bb.height} css → PNG ${bb.width * 2}×${bb.height * 2}`)

// 합성은 빈 페이지 캔버스에서(외부 이미지 라이브러리 없이)
const work = await ctx.newPage()
await work.setContent('<canvas id=c></canvas>')
await work.evaluate('window.__name = (f) => f') // tsx(esbuild)가 이름 붙은 화살표 함수에 __name을 끼운다
const res = await work.evaluate(
  async ({ png, bgB64, cls, potCells, W, H }) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const DW = img.width, DH = img.height, s = DW / W
    const c = document.getElementById('c') as HTMLCanvasElement
    c.width = DW; c.height = DH
    const g = c.getContext('2d')!
    g.drawImage(img, 0, 0)
    const cur = g.getImageData(0, 0, DW, DH)
    const bgBytes = Uint8Array.from(atob(bgB64), (ch) => ch.charCodeAt(0))
    const bgRef = new Uint32Array(bgBytes.buffer)
    const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    const enc = (v: number) => { v = Math.max(0, Math.min(1, v)); return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255) }
    const Y = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b)
    const Lstar = (y: number) => (y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y)
    const mask = new Uint8Array(DW * DH)
    const bgCell = new Uint8Array(W * H) // 배경 픽셀이 하나라도 있는 칸(판 흙 칸이 파였는지 판정)
    for (let Yp = 0; Yp < DH; Yp++) for (let X = 0; X < DW; X++) {
      const ci = ((Yp / s) | 0) * W + ((X / s) | 0)
      if (cls[ci] === 2) continue // 냄비 몸통·테·유약은 배경 지도보다 훨씬 밝거나 색조가 달라 아래 비율 검사에서 빠진다
      const i = Yp * DW + X, o = i * 4
      const ref = bgRef[i]
      const rr = ref & 255, rg = (ref >> 8) & 255, rb = (ref >> 16) & 255
      if (!rr || !rg || !rb) continue
      const a = cur.data[o] / rr, b = cur.data[o + 1] / rg, d = cur.data[o + 2] / rb
      const mx = Math.max(a, b, d), mn = Math.min(a, b, d)
      if (mx - mn < 0.06 && mn > 0.3 && mx < 1.1) { mask[i] = 1; bgCell[ci] = 1 }
    }
    // AO 원천 = 처음 정적(흙 포함) 칸 중 배경으로 드러나지 않은 칸
    const solid = new Uint8Array(W * H)
    for (let i = 0; i < W * H; i++) solid[i] = cls[i] === 2 || (cls[i] === 1 && !bgCell[i]) ? 1 : 0
    // 셀 거리(체비쇼프, 4칸까지)
    const dist = new Uint8Array(W * H).fill(9)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!solid[y * W + x]) continue
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const yy = y + dy, xx = x + dx
        if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue
        const d = Math.max(Math.abs(dx), Math.abs(dy))
        if (d < dist[yy * W + xx]) dist[yy * W + xx] = d
      }
    }
    // 배율 = 목표 L* 28의 선형 휘도 ÷ 현행 배경 휘도 중앙값(색조 유지). AO가 없는 픽셀의 중앙값이 28이 된다
    const ys: number[] = []
    for (let i = 0; i < DW * DH; i += 7) if (mask[i]) { const o = i * 4; ys.push(Y(cur.data[o], cur.data[o + 1], cur.data[o + 2])) }
    ys.sort((p, q) => p - q)
    const yT = ((28 + 16) / 116) ** 3
    const GAIN = yT / ys[ys.length >> 1]
    const outC = new ImageData(new Uint8ClampedArray(cur.data), DW, DH)
    const diff = new ImageData(DW, DH)
    let changed = 0, outside = 0
    const Lb: number[] = [], La: number[] = []
    for (let i = 0; i < DW * DH; i++) {
      const o = i * 4
      diff.data[o + 3] = 255
      if (!mask[i]) continue
      const ci = (((i / DW) | 0) / s | 0) * W + (((i % DW) / s) | 0)
      const dd = dist[ci]
      const ao = dd <= 4 ? 1 - 0.35 * (1 - (dd - 0.5) / 4.5) : 1
      const k = GAIN * ao
      const r = enc(lin(cur.data[o]) * k), gg = enc(lin(cur.data[o + 1]) * k), b = enc(lin(cur.data[o + 2]) * k)
      outC.data[o] = r; outC.data[o + 1] = gg; outC.data[o + 2] = b
      if (i % 7 === 0) { Lb.push(Lstar(Y(cur.data[o], cur.data[o + 1], cur.data[o + 2]))); La.push(Lstar(Y(r, gg, b))) }
    }
    for (let i = 0; i < DW * DH; i++) {
      const o = i * 4
      const ch = outC.data[o] !== cur.data[o] || outC.data[o + 1] !== cur.data[o + 1] || outC.data[o + 2] !== cur.data[o + 2]
      if (ch) { changed++; if (!mask[i]) outside++; diff.data[o] = diff.data[o + 1] = diff.data[o + 2] = 255 }
    }
    // 벽 대비(정적 칸 중앙 픽셀 L* 중앙값 vs 배경 L* 중앙값)
    const Lw: number[] = []
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (cls[y * W + x] === 2 && !potCells[y * W + x]) {
      const o = ((y * s + (s >> 1)) * DW + x * s + (s >> 1)) * 4
      Lw.push(Lstar(Y(cur.data[o], cur.data[o + 1], cur.data[o + 2])))
    }
    const med = (v: number[]) => { const t = [...v].sort((p, q) => p - q); return t[t.length >> 1] }
    const toUrl = (d: ImageData) => { g.putImageData(d, 0, 0); return c.toDataURL('image/png') }
    let bgN = 0
    for (const m of mask) bgN += m
    return {
      DW, DH, bgShare: bgN / (DW * DH), changed, outside,
      Lbg: med(Lb), LbgC: med(La), Lwall: med(Lw), gain: GAIN,
      C: toUrl(outC), D: toUrl(diff), A: toUrl(cur),
    }
  },
  { png: shot.toString('base64'), bgB64: Buffer.from(bg.buffer).toString('base64'), cls: Array.from(cls), potCells: Array.from(potCells), W, H },
)
const save = (name: string, url: string) => writeFileSync(resolve(OUTDIR, name), Buffer.from(url.split(',')[1], 'base64'))
save('frame-a-current.png', res.A)
save('frame-c-bg-l28-ao.png', res.C)
save('frame-c-diff-mask.png', res.D)
const report = {
  size: `${res.DW}×${res.DH}`,
  backgroundPixelShare: +res.bgShare.toFixed(3),
  changedPixels: res.changed,
  changedOutsideBackground: res.outside,
  linearGain: +res.gain.toFixed(2),
  medianLstar: { backgroundCurrent: +res.Lbg.toFixed(1), backgroundC: +res.LbgC.toFixed(1), wall: +res.Lwall.toFixed(1) },
}
writeFileSync(resolve(OUTDIR, 'frames-report.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
await browser.close()
srv.close?.()
if (res.outside !== 0) { console.log('FAIL 배경 밖 픽셀이 바뀌었다'); process.exit(1) }
console.log('OK 배경 밖 차이 0')
process.exit(0)
