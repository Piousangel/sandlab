#!/usr/bin/env node
/**
 * 누른 셀 = 반영 셀(오너 12-03 버그: "Spark가 누른 곳보다 위에 놓인다") — /play/[id] 보드에 마우스·터치로 알려진 타일 중심을 눌러
 * 실제로 잡힌 타일(누르는 동안 그려지는 고스트 = 손을 떼면 ctl.act에 들어가는 그 action)과의 오차를 잰다.
 *
 *   pnpm run build:prod && node scripts/qa/input-cell-e2e.mjs [--base https://sandlab.app] [--json r.json] [--quick]
 *
 * 기본: out/ 정적 서버(/api/*는 404). --base를 주면 그 주소(라이브)를 연다 — 브라우저에서 /api/**·분석·광고를 route abort(지표 오염 금지).
 * 뷰포트: 390×844(dpr 2·3)·375×667·1366×768·1440×900 × 입력(mouse·touch) × 판(2-4 spark·2-5 ice·2-6 acid·1-1 dig 기준선)
 *        + 상황: 페이지 스크롤 뒤, 창 크기 변경 뒤(1440→1366), 메시지 줄이 뜬 뒤(불법 타일 거절 → 다시 누르기).
 * 측정: 오버레이 2D 컨텍스트의 fillRect를 감싸 고스트 색(OK·BAD) 사각형만 모은다 — 렌더 코드는 건드리지 않는다.
 * 판정: 스탬프(ice는 2×2)가 누른 타일을 덮으면 오차 0셀. 하나라도 0이 아니면 exit 1.
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROOT, launch } from './lib/deps.mjs'
import { serve } from './lib/server.mjs'

const argv = process.argv.slice(2)
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const BASE_ARG = opt('--base', '')
const JSON_OUT = opt('--json', '')
const QUICK = argv.includes('--quick')
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality|clarity\.ms|posthog/
const TW = 40
const TH = 60

const VIEWS = [
  { name: '390@2', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '390@3', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: '375x667', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, hasTouch: true },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, hasTouch: true },
]
const LEVELS = [
  { id: '2-4', verb: /spark/i, size: 1 },
  { id: '2-5', verb: /ice/i, size: 2 },
  { id: '2-6', verb: /acid/i, size: 1 },
  { id: '1-1', verb: /dig/i, size: 1, line: true },
]
// 보드 위·가운데·아래(빈 칸이든 아니든 고스트는 그 타일에 그려진다 — 합법 여부는 색만 다르다)
const CELLS = [[20, 6], [6, 30], [33, 52]]

let srv = null
let BASE = BASE_ARG
if (!BASE) {
  srv = await serve(resolve(ROOT, 'out'), 0, { api: 'none' })
  BASE = srv.base
}
const browser = await launch()
console.log(`base ${BASE}`)

const rows = []
let bad = 0

/** 오버레이의 고스트 사각형만 모은다(fillRect 래핑). 색은 overlay.ts OK·BAD와 같다. */
function hook() {
  const norm = (s) => String(s).replace(/\s+/g, '')
  const GHOST = new Set(['rgba(238,241,246,0.55)', 'rgba(255,72,64,0.62)'])
  const orig = CanvasRenderingContext2D.prototype.fillRect
  window.__ghost = []
  CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) {
    if (this.canvas.style.cursor === 'crosshair' && GHOST.has(norm(this.fillStyle))) {
      const t = this.getTransform()
      // 돋보기 안의 확대 사본(transform 배율 ≠ dpr)은 빼고 보드 좌표 그대로인 것만
      if (Math.abs(t.a - devicePixelRatio) < 1e-6 && Math.abs(t.e) < 1e-6 && Math.abs(t.f) < 1e-6) window.__ghost.push({ x, y, w, h, at: performance.now() })
    }
    return orig.call(this, x, y, w, h)
  }
}

async function open(view, id) {
  const { name: _n, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  await ctx.route(BLOCK, (r) => r.abort())
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  await ctx.addInitScript(hook)
  const page = await ctx.newPage()
  await page.goto(`${BASE}/play/${id}`, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.waitForTimeout(700)
  return { ctx, page }
}

const overlayRect = (page) => page.evaluate(() => document.querySelector('[data-spill-board] canvas[style*="crosshair"]').getBoundingClientRect().toJSON())

async function selectVerb(page, re) {
  const btns = page.locator('button.sl-sp-verb')
  const n = await btns.count()
  for (let i = 0; i < n; i++) {
    const label = (await btns.nth(i).getAttribute('aria-label')) ?? ''
    if (re.test(label)) {
      if ((await btns.nth(i).getAttribute('aria-pressed')) !== 'true') await btns.nth(i).click()
      return
    }
  }
  throw new Error(`verb ${re} 없음`)
}

/** 누르고(down) 두 프레임 기다려 고스트를 읽고 손을 뗀다(up 직전 고스트 = ctl.act에 들어가는 action). 놓이지 않게 Esc 대신 보드 밖으로 끌고 나가지 않는다 — 놓인 수는 Undo로 되돌린다. */
async function press(page, input, x, y) {
  await page.evaluate(() => (window.__ghost = []))
  let cdp = null
  if (input === 'mouse') {
    await page.mouse.move(x, y)
    await page.waitForTimeout(40)
    // 호버 미리보기 고스트는 빼고 누른 뒤의 고스트만 잰다
    await page.evaluate(() => (window.__ghost = []))
    await page.mouse.down()
  } else {
    cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] })
  }
  await page.waitForTimeout(80)
  const g = await page.evaluate(() => window.__ghost.slice(-8))
  // 손을 떼지 않고 취소 — 판 상태(수·남은 개수)를 바꾸지 않는다. 마우스는 up 대신 보드 밖 cancel이 없어서 up 뒤 Undo.
  if (input === 'mouse') {
    await page.mouse.up()
  } else {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await cdp.detach()
  }
  await page.waitForTimeout(60)
  return g
}

async function undoAll(page) {
  for (let i = 0; i < 3; i++) {
    const u = page.locator('button[aria-label^="Undo"]').first()
    if ((await u.count()) && (await u.isEnabled())) await u.click().catch(() => {})
  }
}

function measure(g, rect, tx, ty, size) {
  if (!g.length) return { got: null, err: null }
  const s = rect.width / TW
  const xs = g.map((r) => Math.round(r.x / s))
  const ys = g.map((r) => Math.round(r.y / s))
  const gx0 = Math.min(...xs), gx1 = Math.max(...xs), gy0 = Math.min(...ys), gy1 = Math.max(...ys)
  const dx = tx < gx0 ? tx - gx0 : tx > gx1 ? tx - gx1 : 0
  const dy = ty < gy0 ? ty - gy0 : ty > gy1 ? ty - gy1 : 0
  return { got: `${gx0},${gy0}${size > 1 ? `+${size}` : ''}`, err: { dx, dy, px: Math.round(dy * s * 10) / 10 } }
}

async function probe(page, view, lv, input, situation) {
  const rect = await overlayRect(page)
  const s = rect.width / TW
  let measured = 0
  for (const [tx, ty] of QUICK ? CELLS.slice(1, 2) : CELLS) {
    const x = rect.left + (tx + 0.5) * s
    const y = rect.top + (ty + 0.5) * s
    if (y < 0 || y > (page.viewportSize()?.height ?? view.viewport.height)) continue
    measured++
    const g = await press(page, input, x, y)
    if (input === 'mouse') await undoAll(page)
    const m = measure(lv.line ? g.slice(0, 1) : g, rect, tx, ty, lv.size)
    const ok = m.err && m.err.dx === 0 && m.err.dy === 0
    if (!ok) bad++
    const row = { view: view.name, level: lv.id, input, situation, cell: `${tx},${ty}`, got: m.got, dCells: m.err ? `${m.err.dx},${m.err.dy}` : 'none', abovePx: m.err?.px ?? null, cssPerTile: Math.round(s * 100) / 100, ok }
    rows.push(row)
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${view.name} ${lv.id} ${input} ${situation} 누른 ${row.cell} → 고스트 ${row.got} (오차 ${row.dCells}셀, 위로 ${row.abovePx}px, 타일 ${row.cssPerTile}px)`)
  }
  if (!measured) {
    bad++
    console.log(`FAIL ${view.name} ${lv.id} ${input} ${situation} 잰 칸 0개(전부 화면 밖) — 통과로 치지 않는다`)
  }
}

const views = QUICK ? VIEWS.filter((v) => v.name === '390@2' || v.name === '1366') : VIEWS
const levels = QUICK ? LEVELS.slice(0, 1) : LEVELS
for (const view of views) {
  for (const lv of levels) {
    const { ctx, page } = await open(view, lv.id)
    await selectVerb(page, lv.verb)
    for (const input of view.isMobile ? ['touch', 'mouse'] : ['mouse', 'touch']) await probe(page, view, lv, input, 'base')
    if (!QUICK && lv.id === '2-4') {
      // 페이지 스크롤 뒤(보드가 위로 밀린 상태)
      await page.evaluate(() => scrollBy(0, 120))
      await page.waitForTimeout(200)
      await probe(page, view, lv, view.isMobile ? 'touch' : 'mouse', 'scrolled')
      await page.evaluate(() => scrollTo(0, 0))
      // 메시지 줄이 뜬 뒤 — 불법 타일(벽)에 놓아 거절 메시지를 띄운다
      const rect = await overlayRect(page)
      await page.mouse.click(rect.left + 1, rect.top + rect.height - 2)
      await page.waitForTimeout(150)
      await undoAll(page) // 그 칸이 합법이라 놓였으면 되돌린다
      await probe(page, view, lv, view.isMobile ? 'touch' : 'mouse', 'message')
      // 창 크기 변경 뒤
      await page.setViewportSize({ width: view.viewport.width === 1440 ? 1366 : view.viewport.width - 15, height: view.viewport.height - 60 })
      await page.waitForTimeout(400)
      await probe(page, view, lv, view.isMobile ? 'touch' : 'mouse', 'resized')
    }
    await ctx.close()
  }
}

await browser.close()
srv?.close?.()
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(rows, null, 2))
console.log(`\n${rows.length}건 중 오차≠0: ${bad}건`)
process.exit(bad ? 1 : 0)
