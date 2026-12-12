#!/usr/bin/env -S npx tsx
/**
 * #301 클라이언트 계측 e2e — prod 빌드(out/)를 /api 없이 열고 `/api/track` 비컨을 가로채 센다(라이브 /api 호출 0).
 *   pnpm run build:prod && npx tsx scripts/qa/track-301-e2e.mts [--out <dir>]
 *   (클라우드 리눅스: QA_CHROMIUM=/opt/pw-browsers/chromium QA_GPU_ARGS="--enable-unsafe-webgpu --use-angle=swiftshader")
 *  A 1-3 실패 1회 → Retry: hint_shown 정확히 1건(value 1). 실패 2회 더 → Retry 반복에도 1건 그대로
 *  B 실패 3회 뒤 Solution → Play the solution: watch_start 1건(value 3), Watch 재생 클리어는 challenge_clear 0
 *  C 새 페이지에서 해답 두 수 → Run → 클리어: challenge_clear 1건, x = [2, 2](moves, par)
 * 390×844 DPR2 · 1440×900. 하나라도 틀리면 exit 1.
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
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
]
const fails: string[] = []
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(name)
}

const srv = await serve(OUT, 0, { api: 'none' })
const browser = await launch()
type Ev = { event: string; ref?: string; value?: number; x?: number[] }

async function open(view: (typeof VIEWS)[number]) {
  const { name: _n, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  const got: Ev[] = []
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
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date('2026-12-03T00:00:00Z') })
  await page.goto(srv.base + '/play/1-3', { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.clock.runFor(3000)
  return { ctx, page, got }
}
async function drag(page: any, tx: number, ty: number, tx2: number, ty2: number) {
  const q = await page.locator('[data-spill-board] canvas').last().boundingBox()
  const t = (x: number, y: number) => [q.x + ((x + 0.5) / 40) * q.width, q.y + ((y + 0.5) / 60) * q.height]
  const [ax, ay] = t(tx, ty)
  const [bx, by] = t(tx2, ty2)
  await page.mouse.move(ax, ay)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
  await page.mouse.up()
  await page.clock.runFor(300)
}
async function until(page: any, fn: string, step = 100, max = 60_000) {
  for (let t = 0; t <= max; t += step) {
    if (await page.evaluate(fn)) return t
    await page.clock.runFor(step)
  }
  return -1
}
const isFail = `document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'`
const isSetup = `document.querySelector('[data-spill-run]')?.innerText.trim() === 'Run'`
const n = (got: Ev[], e: string) => got.filter((g) => g.event === e)
const settle = (page: any) => page.clock.runFor(500)

for (const view of VIEWS) {
  const tag = view.name
  {
    const { ctx, page, got } = await open(view)
    await drag(page, 9, 9, 9, 12) // 왼쪽 마개만 → 실패(dry-split)
    for (let i = 1; i <= 3; i++) {
      await page.locator('[data-spill-run]').click()
      const ms = await until(page, isFail)
      await page.locator('[data-spill-run]').click() // Retry
      await until(page, isSetup, 100, 5000)
      await settle(page)
      if (i === 1) check(`${tag} A 실패 1회 → hint_shown 1건(value 1)`, ms >= 0 && n(got, 'hint_shown').length === 1 && n(got, 'hint_shown')[0].value === 1, JSON.stringify(n(got, 'hint_shown')))
    }
    check(`${tag} A 실패 3회 뒤에도 hint_shown 1건(페이지당 1회)`, n(got, 'hint_shown').length === 1, `${n(got, 'hint_shown').length}`)
    check(`${tag} A challenge_fail 3건(기존 계측 그대로)`, n(got, 'challenge_fail').length === 3, `${n(got, 'challenge_fail').length}`)
    await page.locator('.sl-sp-solve:visible').first().click()
    await page.locator('.sl-sp-solve-go').click()
    await settle(page)
    const w = n(got, 'watch_start')
    check(`${tag} B Watch 시작 → watch_start 1건(value 3)`, w.length === 1 && w[0].value === 3 && w[0].ref === '1-3', JSON.stringify(w))
    const done = await until(page, `!!document.body.dataset.autoplay || !!document.querySelector('.sl-rs, [data-spill-result]')`, 250, 60_000)
    await page.clock.runFor(3000)
    check(`${tag} B Watch 재생 클리어는 challenge_clear 0`, n(got, 'challenge_clear').length === 0, `wait ${done}ms · ${n(got, 'challenge_clear').length}`)
    await ctx.close()
  }
  {
    const { ctx, page, got } = await open(view)
    await drag(page, 9, 9, 9, 12)
    await drag(page, 29, 10, 29, 13)
    await page.locator('[data-spill-run]').click()
    let t = 0
    while (t < 60_000 && n(got, 'challenge_clear').length === 0) {
      await page.clock.runFor(250)
      t += 250
    }
    const c = n(got, 'challenge_clear')
    check(`${tag} C 해답 클리어 → challenge_clear 1건 x=[2,2]`, c.length === 1 && JSON.stringify(c[0].x) === '[2,2]' && (c[0].value ?? 0) > 0, JSON.stringify(c))
    check(`${tag} C hint_shown·watch_start 0(실패 없이 클리어)`, n(got, 'hint_shown').length + n(got, 'watch_start').length === 0)
    await ctx.close()
  }
}
await browser.close()
await srv.close?.()
console.log(fails.length ? `\n${fails.length} FAIL` : '\nALL OK')
process.exit(fails.length ? 1 : 0)
