#!/usr/bin/env -S npx tsx
/**
 * #296 play_first_move e2e — prod 빌드(out/)를 /api 없이 열고 `/api/track` 비컨을 가로채 센다(라이브 /api 호출 0).
 *   pnpm run build:prod && npx tsx scripts/qa/track-296-e2e.mts [--out <dir>]
 *   (클라우드 리눅스: QA_CHROMIUM=/opt/pw-browsers/chromium QA_GPU_ARGS="--enable-unsafe-webgpu --use-angle=swiftshader")
 *  L /play/1-3 첫 수 전 0건 → 첫 수 1건(ref 1-3, value = 착지→첫 수 ms) → Run 실패 → Retry → 둘째 수 → 클리어까지 1건 그대로(페이지당 1회)
 *  D /daily(1-3인 날) "Solve today" → 첫 수 1건(ref 1-3)
 * 입력: 1440 마우스 · 390 터치(CDP Input.dispatchTouchEvent → Pointer Events, pointerType touch). 하나라도 틀리면 exit 1.
 */
import { resolve } from 'node:path'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from './lib/server.mjs'

const argv = process.argv.slice(2)
const OUT = resolve(ROOT, argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'out')
const BLOCK = /cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
const VIEWS = [
  { name: '1440 mouse', input: 'mouse', ctx: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
  { name: '390 touch', input: 'touch', ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
] as const
// 1-3이 데일리인 날: No.60 = 2026-12-07 UTC (daily.ts v1 풀, 보폭 2)
const DAILY_1_3 = '2026-12-07T00:00:00Z'
const fails: string[] = []
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(name)
}

const srv = await serve(OUT, 0, { api: 'none' })
const browser = await launch()
type Ev = { event: string; ref?: string; value?: number; d?: string }

async function open(view: (typeof VIEWS)[number], path: string, time: string) {
  const ctx = await browser.newContext(view.ctx)
  const got: Ev[] = []
  const leaked: string[] = []
  await ctx.route(BLOCK, (r: any) => r.abort())
  await ctx.route('**/api/**', (r: any) => {
    const req = r.request()
    if (new URL(req.url()).pathname === '/api/track' && req.method() === 'POST') {
      try {
        got.push(JSON.parse(req.postData() ?? '{}'))
      } catch {}
      return r.fulfill({ status: 204, body: '' })
    }
    return r.abort()
  })
  ctx.on('request', (req: any) => {
    if (!req.url().startsWith(srv.base) && /sandlab\.app\/api\//.test(req.url())) leaked.push(req.url())
  })
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date(time) })
  await page.goto(srv.base + path, { waitUntil: 'load' })
  return { ctx, page, got, leaked }
}

/** 보드 타일(40×60) (tx,ty)→(tx2,ty2) 끌기. 마우스 또는 CDP 터치. */
async function drag(page: any, input: 'mouse' | 'touch', tx: number, ty: number, tx2: number, ty2: number) {
  const q = await page.locator('[data-spill-board] canvas').last().boundingBox()
  const t = (x: number, y: number) => [q.x + ((x + 0.5) / 40) * q.width, q.y + ((y + 0.5) / 60) * q.height]
  const [ax, ay] = t(tx, ty)
  const [bx, by] = t(tx2, ty2)
  const pts = Array.from({ length: 9 }, (_, i) => [ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8])
  if (input === 'mouse') {
    await page.mouse.move(ax, ay)
    await page.mouse.down()
    for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y)
    await page.mouse.up()
  } else {
    const cdp = await page.context().newCDPSession(page)
    const tp = (x: number, y: number) => [{ x, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }]
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(ax, ay) })
    for (const [x, y] of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(x, y) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
  }
  await page.clock.runFor(300)
}
async function until(page: any, fn: string, step = 100, max = 60_000) {
  for (let t = 0; t <= max; t += step) {
    if (await page.evaluate(fn)) return t
    await page.clock.runFor(step)
  }
  return -1
}
const isSetup = `document.querySelector('[data-spill-run]')?.innerText.trim() === 'Run'`
const isFail = `document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'`
const fm = (got: Ev[]) => got.filter((g) => g.event === 'play_first_move')
const brief = (got: Ev[]) => got.map((g) => `${g.event}${g.ref ? ':' + g.ref : ''}${g.value !== undefined ? '=' + g.value : ''}`).join(', ')

for (const view of VIEWS) {
  const tag = view.name
  {
    const { ctx, page, got, leaked } = await open(view, '/play/1-3', '2026-12-03T00:00:00Z')
    await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
    await page.clock.runFor(3000)
    check(`${tag} L 착지 puzzle_land 1건·첫 수 전 play_first_move 0`, got.filter((g) => g.event === 'puzzle_land').length === 1 && fm(got).length === 0, brief(got))
    await drag(page, view.input, 9, 9, 9, 12) // 왼쪽 마개 — 유효한 dig(이것만으로는 실패)
    const f1 = fm(got)
    check(`${tag} L 첫 수 → play_first_move 1건(ref 1-3, value ≥3000ms)`, f1.length === 1 && f1[0].ref === '1-3' && (f1[0].value ?? -1) >= 3000 && (f1[0].value ?? 0) <= 1e7 && typeof f1[0].d === 'string', JSON.stringify(f1))
    await page.locator('[data-spill-run]').click()
    const failMs = await until(page, isFail)
    await page.clock.runFor(500)
    check(`${tag} L Run → 실패 뒤에도 1건`, failMs >= 0 && fm(got).length === 1, `fail ${failMs}ms · ${fm(got).length}`)
    await page.locator('[data-spill-run]').click() // Retry
    const setupMs = await until(page, isSetup, 100, 5000)
    await drag(page, view.input, 29, 10, 29, 13) // 오른쪽 마개 — Retry 뒤 둘째 수(해답 완성)
    check(`${tag} L Retry 뒤 둘째 수에도 1건(페이지당 1회)`, setupMs >= 0 && fm(got).length === 1, `setup ${setupMs}ms · ${fm(got).length}`)
    await page.locator('[data-spill-run]').click()
    let t = 0
    while (t < 60_000 && !got.some((g) => g.event === 'challenge_clear')) {
      await page.clock.runFor(250)
      t += 250
    }
    await page.clock.runFor(2000)
    check(`${tag} L 클리어 뒤에도 1건`, got.some((g) => g.event === 'challenge_clear') && fm(got).length === 1, `${t}ms · ${fm(got).length}`)
    console.log(`     ${tag} L 요청 기록: ${brief(got)}`)
    check(`${tag} L 라이브 /api 호출 0`, leaked.length === 0, leaked.join(' '))
    await ctx.close()
  }
  {
    const { ctx, page, got, leaked } = await open(view, '/daily', DAILY_1_3)
    await page.clock.runFor(1500)
    const go = page.locator('.sl-ds-go')
    if (await go.count()) await go.click()
    await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]', { timeout: 20_000 })
    await page.clock.runFor(2000)
    check(`${tag} D 데일리 판이 1-3(daily_start:1-3)`, got.some((g) => g.event === 'daily_start' && g.ref === '1-3'), brief(got))
    check(`${tag} D 첫 수 전 play_first_move 0`, fm(got).length === 0, brief(got))
    await drag(page, view.input, 9, 9, 9, 12)
    const f1 = fm(got)
    check(`${tag} D 첫 수 → play_first_move 1건(ref 1-3)`, f1.length === 1 && f1[0].ref === '1-3' && (f1[0].value ?? -1) >= 0, JSON.stringify(f1))
    console.log(`     ${tag} D 요청 기록: ${brief(got)}`)
    check(`${tag} D 라이브 /api 호출 0`, leaked.length === 0, leaked.join(' '))
    await ctx.close()
  }
}
await browser.close()
await srv.close?.()
console.log(fails.length ? `\n${fails.length} FAIL` : '\nALL OK')
process.exit(fails.length ? 1 : 0)
