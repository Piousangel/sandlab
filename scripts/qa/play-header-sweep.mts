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
 *  - H8 트레이(#306, D-1209-06): 메시지 판·진행 줄이 보드 액자와 겹치지 않고(top ≥ 액자 bottom), 진행 줄·도구 줄이 트레이 안·뷰포트 안(잘림 0).
 *       레벨 카드 모드(data-card — 트레이에 진행 줄·도구 줄만)는 보드 액자 아래 → 진행 줄 간격 ≤ 16px(1366×768 112px 띠 재발 방지)
 * 레벨 카드가 생기는 폭(data-card)은 헤더에 칩이 없다 — 같은 단언을 그대로 돈다(겹칠 것이 없어 초록).
 * M1(#288 01:24 리뷰): 1-3·2-5 × 900·1024·1190·1340(--quick은 900·1190) × vh 768·900·910(--quick은 768·900)에서 수 없이 Run → 실패 → Retry를 Solution이 나올 때까지(≤8번) 되풀이한 뒤
 *  - M1 Solution·Hint 버튼이 첫 화면 안(rect ⊂ 뷰포트), 가운데 점 elementFromPoint = 그 버튼, 헤더·보드 액자와 겹침 0
 *  - M1 메시지 판 L1(원인 문장 'Last run: …') 잘림 0 — vh 900·910은 inline 판(L1이 진행 줄 안, #288 2차 리뷰), 별 묶음이 첫 화면에 있음
 * --mutate overlap: 목표 칩 줄에 min-width 900px을 줘서 일부러 겹치게 한다 → H1·H4 빨강이어야 정상(오답 검사).
 * --mutate wing: 날개 열을 첫 화면 아래로 민다(옛 aside 자리) → M1 빨강이어야 정상(오답 검사).
 * --mutate tray: 카드 모드 트레이를 옛 정렬(flex-end, 남는 띠가 액자 아래)로 되돌린다 → H8 빨강이어야 정상(오답 검사).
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
  frame: Box; tray: Box; tools: Box; plate: Box | null; vh: number
}
/** H8 카드 모드 보드 액자 아래 → 진행 줄 간격 상한(#306 수락 기준) */
const GAP_MAX = 16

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
  await styles(page)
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
    // H8(#306): 트레이 안 메시지 판(카드가 없는 폭의 첫 자식)·진행 줄·도구 줄과 보드 액자
    const trayPlate = document.querySelector('.sl-sp-tray > .sl-sp-plate')
    const plateOn = !!trayPlate && trayPlate.getBoundingClientRect().height > 0
    return {
      frame: box(document.querySelector('.sl-sp-glass')!),
      tray: box(document.querySelector('.sl-sp-tray')!),
      tools: box(document.querySelector('.sl-sp-tools')!),
      plate: plateOn ? box(trayPlate!) : null,
      vh: innerHeight,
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

async function styles(page: any) {
  if (MUTATE === 'overlap') await page.addStyleTag({ content: '.sl-spill[data-desk] .sl-sp-hdr .sl-sp-goals{min-width:900px!important}' })
  if (MUTATE === 'wing') await page.addStyleTag({ content: '.sl-sp-wing{top:1000px!important}' })
  if (MUTATE === 'tray') await page.addStyleTag({ content: '.sl-spill[data-desk][data-card] .sl-sp-tray{justify-content:flex-end!important}.sl-spill[data-desk][data-card] .sl-sp-tray::before{display:none!important}' })
  if (INJECT) await page.addStyleTag({ content: INJECT })
}

const M1_W = QUICK ? [900, 1190] : [900, 1024, 1190, 1340]
const M1_IDS = ['1-3', '2-5']
/** M1 창 높이: 768(2줄 판) + 900·910(inline 판 — L1 원인 문장이 진행 줄 안, 2차 리뷰에서 별 묶음이 판을 줄여 잘림) */
const M1_H = QUICK ? [768, 900] : [768, 900, 910]
interface M1Cell { w: number; h: number; id: string; card: boolean; fails: number; vw: number; vh: number; hdr: Box; frame: Box; btns: { k: string; box: Box; hit: boolean }[]; l1: string[]; stars: boolean }
async function m1(browser: any, base: string, w: number, h: number, id: string): Promise<M1Cell> {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  // hud-text/run.mts와 같은 시계: 멈춘 뒤 runFor로만 시뮬을 나아가게 한다(실패까지 기다림이 기계마다 같게)
  await page.clock.install({ time: new Date('2026-12-03T00:00:00Z') })
  await page.goto(`${base}/play/${id}`, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  await page.clock.runFor(3000)
  const until = async (fn: string, step = 250, max = 60_000) => {
    for (let t = 0; t <= max; t += step) {
      if (await page.evaluate(fn)) return true
      await page.clock.runFor(step)
    }
    return false
  }
  const run = () => page.locator('[data-spill-run]').click()
  let fails = 0
  while (fails < 8 && !(await page.locator('.sl-sp-solve').count())) {
    await run()
    if (!(await until(`document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'`))) break
    fails++
    await page.clock.runFor(300)
    await run() // 실패 화면 주 버튼 = Retry
    await until(`document.querySelector('[data-spill-run]')?.innerText.trim() === 'Run'`, 100, 5000)
    await page.clock.runFor(300)
  }
  await styles(page)
  await page.waitForTimeout(600)
  const cell = await page.evaluate(() => {
    const box = (e: Element) => {
      const r = e.getBoundingClientRect()
      return { x: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, y: Math.round(r.top * 10) / 10, b: Math.round(r.bottom * 10) / 10 }
    }
    const btns: { k: string; box: ReturnType<typeof box>; hit: boolean }[] = []
    for (const [k, sel] of [['solution', '.sl-sp-solve'], ['hint', '.sl-sp-hintbtn']] as const)
      document.querySelectorAll(sel).forEach((e) => {
        const r = e.getBoundingClientRect()
        if (!(r.width > 0 && r.height > 0) || getComputedStyle(e).visibility === 'hidden') return
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        btns.push({ k, box: box(e), hit: !!t && (t === e || e.contains(t)) })
      })
    // L1 원인 문장 잘림(2차 리뷰): 보이는 메시지 판 L1마다 scrollWidth ≤ clientWidth — 'Last run: both pots got no…'
    const l1 = [...document.querySelectorAll('.sl-sp-main .sl-sp-plate .sl-sp-l1')]
      .filter((e) => (e as HTMLElement).getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden')
      .filter((e) => (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 0.5)
      .map((e) => `${((e as HTMLElement).textContent ?? '').trim().slice(0, 40)} ${(e as HTMLElement).scrollWidth}/${(e as HTMLElement).clientWidth}`)
    const stars = [...document.querySelectorAll('.sl-sp-main .sl-sp-stars')].some((e) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden'
    })
    return { card: !!document.querySelector('.sl-spill[data-card]'), vw: innerWidth, vh: innerHeight, hdr: box(document.querySelector('.sl-sp-hdr')!), frame: box(document.querySelector('.sl-sp-glass')!), btns, l1, stars }
  })
  await ctx.close()
  return { w, h, id, fails, ...cell }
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
const m1Cells: M1Cell[] = []
{
  const srv = await serve(OUT, 0, { api: 'none' })
  for (const h of M1_H) for (const w of M1_W) for (const id of M1_IDS) m1Cells.push(await m1(browser, srv.base, w, h, id))
  srv.close?.()
}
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
  if (c.line) {
    const first = c.plate ?? c.line
    if (first.y < c.frame.b - 0.5) bad.push(`H8 ${c.plate ? '메시지 판' : '진행 줄'}×보드 액자 ${(c.frame.b - first.y).toFixed(1)}px`)
    const gap = c.line.y - c.frame.b
    if (c.card && gap > GAP_MAX + 0.5) bad.push(`H8 액자 아래→진행 줄 ${gap.toFixed(1)}px > ${GAP_MAX}`)
    for (const [k, b] of [['진행 줄', c.line], ['도구 줄', c.tools]] as const)
      if (b.y < c.tray.y - 0.5 || b.b > c.tray.b + 0.5 || b.b > c.vh + 0.5) bad.push(`H8 ${k} 잘림(${b.y}..${b.b} / 트레이 ${c.tray.y}..${c.tray.b} · vh ${c.vh})`)
  } else bad.push('H8 진행 줄 없음')
  const r = ref?.get(`${c.w}x${c.h}/${c.id}`)
  if (r && JSON.stringify(r.board) !== JSON.stringify(c.board)) bad.push(`H5 보드 ${JSON.stringify(c.board)} ≠ 기준 ${JSON.stringify(r.board)}`)
  if (bad.length) {
    fail++
    rows.push(`✗ ${c.w}×${c.h} ${c.id}${c.card ? ' (card)' : ''}: ${bad.join(' · ')}`)
  }
}
for (const c of m1Cells) {
  const bad: string[] = []
  const sol = c.btns.filter((b) => b.k === 'solution')
  if (!sol.length) bad.push(`M1 실패 ${c.fails}번 뒤 Solution 없음`)
  for (const t of c.l1) bad.push(`M1 L1 잘림 '${t}'`)
  if (!c.stars) bad.push('M1 별 묶음이 첫 화면에 없음')
  for (const b of c.btns) {
    const where = `${b.box.x}..${b.box.r} × ${b.box.y}..${b.box.b}`
    if (b.box.x < -0.5 || b.box.y < -0.5 || b.box.r > c.vw + 0.5 || b.box.b > c.vh + 0.5) bad.push(`M1 ${b.k} 첫 화면 밖(${where} / ${c.vw}×${c.vh})`)
    if (!b.hit) bad.push(`M1 ${b.k} 가운데 점이 다른 요소`)
    if (overlap(b.box, c.hdr) > 0.5) bad.push(`M1 ${b.k}×헤더`)
    if (overlap(b.box, c.frame) > 0.5) bad.push(`M1 ${b.k}×보드 액자`)
  }
  if (bad.length) {
    fail++
    rows.push(`✗ M1 ${c.w}×${c.h} ${c.id}${c.card ? ' (card)' : ''} 실패 ${c.fails}번: ${bad.join(' · ')}`)
  }
}
console.log(`M1 ${m1Cells.length}칸: ${m1Cells.map((c) => `${c.w} ${c.id} 실패${c.fails} ${c.btns.map((b) => `${b.k}@${b.box.x},${b.box.y}`).join(' ') || '버튼 0'}`).join(' | ')}`)
const chipCells = cells.filter((c) => !c.card).length
console.log(`헤더 측정 ${cells.length}칸(칩 모드 ${chipCells} · 카드 ${cells.length - chipCells})${REF ? ' · 보드 rect 기준 대조' : ''}${MUTATE ? ` [mutate ${MUTATE}]` : ''}`)
// H8 표(#306): 창 높이 × 모드별 보드 액자 아래 → 진행 줄 간격 범위(카드 모드 ≤ GAP_MAX가 단언, 칩 모드는 메시지 판이 그 사이라 기록만)
for (const h of HEIGHTS)
  for (const card of [true, false]) {
    const g = cells.filter((c) => c.h === h && c.card === card && c.line).map((c) => c.line!.y - c.frame.b)
    if (g.length) console.log(`H8 vh ${h} ${card ? '카드' : '칩'} ${g.length}칸: 액자 아래→진행 줄 ${Math.min(...g).toFixed(1)}~${Math.max(...g).toFixed(1)}px`)
  }
for (const r of rows.slice(0, 60)) console.log(r)
if (rows.length > 60) console.log(`… ${rows.length - 60}줄 더`)
const total = cells.length + m1Cells.length
console.log(fail ? `FAIL ${fail}/${total}` : `PASS ${total}/${total}`)
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ cells, m1: m1Cells, fail }, null, 1))
process.exit(fail ? 1 : 0)
