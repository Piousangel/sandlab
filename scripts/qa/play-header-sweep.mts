#!/usr/bin/env -S npx tsx
/**
 * /play 데스크톱 헤더 칩 겹침 측정(#288, D-1209-04) — prod 빌드(out/)를 900~1400폭 × 창 높이 × 판으로 연다.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/play-header-sweep.mts [--out <dir>] [--ref <dir>] [--json r.json] [--quick] [--mutate overlap]
 *
 * 칸마다 단언(빨강이면 exit 1):
 *  - H1 헤더 요소(뒤로·제목 묶음·목표 칩 하나하나·별 묶음·Solution·소리·메뉴) rect가 서로 겹치지 않고 헤더 안(좌우)에 든다
 *  - H2 제목·눈썹 한 줄, 잘림 0(scrollWidth ≤ clientWidth, 높이 = 한 줄)
 *  - H3 칩 잘림 0 — 목표 칩 줄(.sl-sp-goals) scrollWidth ≤ clientWidth(가로 스크롤로 숨은 칩 0)
 *  - H4 소리·메뉴 버튼 가운데 점의 elementFromPoint가 그 버튼(덮인 칩이 클릭을 가로채지 않음)
 *  - H5 (--ref) 보드 rect가 기준 빌드와 같은 칸에서 같다(보드 크기 불변)
 *  - H6 별 묶음이 첫 화면에 보인다(헤더 칩 모드 = 진행 줄, 카드 모드 = 오른쪽 카드) — 칩을 줄이다 별을 잃지 않게
 *  - H7 진행 줄 요소(진행 글자·inline 메시지 판·별 묶음)가 서로 겹치지 않고 줄 안에 들며, 진행 글자가 잘리지 않는다
 * 레벨 카드가 생기는 폭(data-card)은 헤더에 칩이 없다 — 같은 단언을 그대로 돈다(겹칠 것이 없어 초록).
 * --mutate overlap: 목표 칩 줄에 min-width 900px을 줘서 일부러 겹치게 한다 → H1·H4 빨강이어야 정상(오답 검사).
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from './lib/server.mjs'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const REF = opt('--ref', '')
const JSON_OUT = opt('--json', '')
const QUICK = argv.includes('--quick')
const MUTATE = opt('--mutate', '')
/** --inject <css>: 해법 시험용 CSS 주입(측정만 — 판정은 빌드로) */
const INJECT = opt('--inject', '')
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/

const WIDTHS = QUICK ? [900, 960, 1024, 1180, 1280, 1366] : Array.from({ length: 26 }, (_, k) => 900 + k * 20)
const HEIGHTS = QUICK ? [768, 900] : [720, 768, 800, 900]
// 1-8 = 목표가 가장 많은 판(항아리 4) — 칩 줄 최악 경우 · 1-5 = 해골 칩(이름 유지) 판(hud-text 장면)
const IDS = ['1-1', '1-3', '2-5', '1-8', '1-5']

interface Box { x: number; r: number; y: number; b: number }
interface Cell {
  w: number; h: number; id: string; card: boolean
  items: { k: string; box: Box }[]; hdr: Box; board: Box
  titleClip: boolean; titleLines: boolean; chipClip: boolean; hit: Record<string, boolean>
  stars: boolean; line: Box | null; lineItems: { k: string; box: Box }[]; progClip: boolean
}

async function measure(browser: any, base: string, w: number, h: number, id: string): Promise<Cell> {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  await page.goto(`${base}/play/${id}`)
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.evaluate(() => document.fonts.ready)
  if (MUTATE === 'overlap') await page.addStyleTag({ content: '.sl-spill[data-desk] .sl-sp-hdr .sl-sp-goals{min-width:900px!important}' })
  if (INJECT) await page.addStyleTag({ content: INJECT })
  await page.waitForTimeout(50)
  const cell = await page.evaluate(() => {
    const box = (e: Element) => {
      const r = e.getBoundingClientRect()
      return { x: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, y: Math.round(r.top * 10) / 10, b: Math.round(r.bottom * 10) / 10 }
    }
    const hdr = document.querySelector('.sl-sp-hdr')!
    const items: { k: string; box: ReturnType<typeof box> }[] = []
    const add = (k: string, e: Element | null) => {
      if (!e) return
      const r = e.getBoundingClientRect()
      if (r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden') items.push({ k, box: box(e) })
    }
    add('back', hdr.querySelector(':scope > a'))
    add('titles', hdr.querySelector('.sl-sp-titles'))
    hdr.querySelectorAll('.sl-sp-goals > li').forEach((e, k) => add(`chip${k}`, e))
    add('stars', hdr.querySelector('.sl-sp-stars'))
    add('solution', hdr.querySelector('.sl-sp-solve'))
    const btns = [...hdr.querySelectorAll(':scope > button, :scope > * > button.sl-icon-btn, :scope > button.sl-icon-btn')]
    const sound = hdr.querySelector('button[aria-label="Sound"]')
    const menu = btns.find((b) => b !== sound && b.getAttribute('aria-label') !== 'Sound') ?? null
    add('sound', sound)
    add('menu', menu)
    const name = hdr.querySelector('.sl-sp-name') as HTMLElement | null
    const eyebrow = hdr.querySelector('.sl-sp-eyebrow') as HTMLElement | null
    const title = hdr.querySelector('.sl-sp-title') as HTMLElement | null
    const clip = (e: HTMLElement | null) => !!e && e.getBoundingClientRect().width > 0 && e.scrollWidth > e.clientWidth + 0.5
    const lh = (e: HTMLElement | null) => (e ? parseFloat(getComputedStyle(e).lineHeight) || 0 : 0)
    const titleLines = !!title && (lh(title) === 0 || title.getBoundingClientRect().height <= lh(title) + 1)
    const goals = hdr.querySelector('.sl-sp-goals') as HTMLElement | null
    const hit: Record<string, boolean> = {}
    for (const [k, e] of [['sound', sound], ['menu', menu]] as const) {
      if (!e) continue
      const r = e.getBoundingClientRect()
      if (r.width === 0) continue
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      hit[k] = !!t && (t === e || e.contains(t))
    }
    const lineEl = document.querySelector('.sl-sp-line')
    const lineItems: typeof items = []
    if (lineEl)
      for (const [k, sel] of [['prog', '.sl-sp-prog'], ['plate', '.sl-sp-plate'], ['stars', ':scope > .sl-sp-stars']] as const) {
        const e = lineEl.querySelector(sel)
        if (!e) continue
        const r = e.getBoundingClientRect()
        if (r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden') lineItems.push({ k, box: box(e) })
      }
    const prog = document.querySelector('.sl-sp-line .sl-sp-prog') as HTMLElement | null
    const starsOn = [...document.querySelectorAll('.sl-sp-main .sl-sp-stars')].some((e) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden'
    })
    return {
      stars: starsOn,
      line: lineEl ? box(lineEl) : null,
      lineItems,
      progClip: !!prog && prog.scrollWidth > prog.clientWidth + 0.5,
      card: !!document.querySelector('.sl-spill[data-card]'),
      items,
      hdr: box(hdr),
      board: box(document.querySelector('[data-spill-board]')!),
      titleClip: clip(name) || clip(eyebrow) || clip(title),
      titleLines,
      chipClip: !!goals && goals.getBoundingClientRect().width > 0 && goals.scrollWidth > goals.clientWidth + 0.5,
      hit,
    }
  })
  await ctx.close()
  return { w, h, id, ...cell }
}

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * (Math.min(a.b, b.b) > Math.max(a.y, b.y) ? 1 : 0)

const browser = await launch(['--disable-gpu-rasterization'])
async function sweep(dir: string) {
  const srv = await serve(dir, 0, { api: 'none' })
  const cells: Cell[] = []
  for (const h of HEIGHTS) for (const w of WIDTHS) for (const id of IDS) cells.push(await measure(browser, srv.base, w, h, id))
  srv.close?.()
  return cells
}
const cells = await sweep(OUT)
const ref = REF ? new Map((await sweep(resolve(ROOT, REF))).map((c) => [`${c.w}x${c.h}/${c.id}`, c])) : null
await browser.close()

let fail = 0
const rows: string[] = []
for (const c of cells) {
  const bad: string[] = []
  for (let i = 0; i < c.items.length; i++) {
    const a = c.items[i]
    if (a.box.x < c.hdr.x - 0.5 || a.box.r > c.hdr.r + 0.5) bad.push(`H1 ${a.k} 헤더 밖(${a.box.x}..${a.box.r} / ${c.hdr.x}..${c.hdr.r})`)
    for (let j = i + 1; j < c.items.length; j++) {
      const b = c.items[j]
      const o = overlap(a.box, b.box)
      if (o > 0.5) bad.push(`H1 ${a.k}×${b.k} ${o.toFixed(0)}px`)
    }
  }
  if (c.titleClip || !c.titleLines) bad.push(`H2 제목 ${c.titleClip ? '잘림' : ''}${c.titleLines ? '' : ' 두 줄'}`)
  if (c.chipClip) bad.push('H3 칩 잘림(가로 스크롤)')
  for (const [k, ok] of Object.entries(c.hit)) if (!ok) bad.push(`H4 ${k} 가운데 점이 다른 요소`)
  if (!c.stars) bad.push('H6 별 묶음이 첫 화면에 없음')
  for (let i = 0; i < c.lineItems.length; i++) {
    const a = c.lineItems[i]
    if (c.line && (a.box.x < c.line.x - 0.5 || a.box.r > c.line.r + 0.5 || a.box.y < c.line.y - 0.5 || a.box.b > c.line.b + 0.5)) bad.push(`H7 ${a.k} 진행 줄 밖`)
    for (let j = i + 1; j < c.lineItems.length; j++) {
      const o = overlap(a.box, c.lineItems[j].box)
      if (o > 0.5) bad.push(`H7 ${a.k}×${c.lineItems[j].k} ${o.toFixed(0)}px`)
    }
  }
  if (c.progClip) bad.push('H7 진행 글자 잘림')
  const r = ref?.get(`${c.w}x${c.h}/${c.id}`)
  if (r && JSON.stringify(r.board) !== JSON.stringify(c.board)) bad.push(`H5 보드 ${JSON.stringify(c.board)} ≠ 기준 ${JSON.stringify(r.board)}`)
  if (bad.length) {
    fail++
    rows.push(`✗ ${c.w}×${c.h} ${c.id}${c.card ? ' (card)' : ''}: ${bad.join(' · ')}`)
  }
}
const chipCells = cells.filter((c) => !c.card).length
console.log(`헤더 측정 ${cells.length}칸(칩 모드 ${chipCells} · 카드 ${cells.length - chipCells})${REF ? ' · 보드 rect 기준 대조' : ''}${MUTATE ? ` [mutate ${MUTATE}]` : ''}`)
for (const r of rows.slice(0, 60)) console.log(r)
if (rows.length > 60) console.log(`… ${rows.length - 60}줄 더`)
console.log(fail ? `FAIL ${fail}/${cells.length}` : `PASS ${cells.length}/${cells.length}`)
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ cells, fail }, null, 1))
process.exit(fail ? 1 : 0)
