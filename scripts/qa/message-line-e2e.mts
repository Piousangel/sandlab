#!/usr/bin/env -S npx tsx
/**
 * /play 메시지 줄(종이 판) DOM 단언 — 카드 #215, D-1203-03 단언 1~9. prod 빌드(out/, ui-next 셸)를 4뷰포트로 연다.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/message-line-e2e.mts [--out <dir>] [--json r.json] [--shots <dir>] [--mutate grow|lines3|auto] [--quick]
 *
 * 뷰포트 390×844 DPR2 · 375×667 DPR2 · 1366×768 · 1440×900(+ 판 단계 표만 360×640), 레벨 1-1·1-3·1-5·2-2·2-7.
 * `/api/**`·분석·광고 요청은 route abort(서버도 /api를 404). 시계는 `page.clock`으로 고정한다(첫 화면 = runFor(3000)).
 *   1 보드 rect = 320×480 / 240×360 / 320×480 / 480×720, 그린 진행 줄·도구 줄 높이 = 예산(chrome.ts)
 *   2 판 rect: top ≥ 액자 bottom, bottom ≤ 진행 줄 top, bottom ≤ vh, data-lines = 2/2/2/card(360×640 = 1). card(1440) = 레벨 카드 안·카드 right ≤ 액자 left − 12
 *   3 runFor(3000) 뒤 L1 = goalBrief(level), L2에 그 판의 모든 동사 이름(1440은 사이드바 맨 위 L2)
 *   4 390 2-2·1-5: 모든 .sl-sp-verb innerText에 라벨
 *   5 가로 넘침 0: 문서·목표 칩 줄·.sl-sp-tools(scrollWidth ≤ clientWidth), 판 글자 줄도 잘림 0
 *   6 대비: 판 글자 ≥4.5(픽셀 바탕 최악값), 실패 아이콘 ≥3
 *   7 판 높이가 상태 6종(첫 수 전·설치 중·실행 중·실패·Retry 뒤·클리어)에서 ±0, 실행 중 layout-shift 합 <0.001, 로드 CLS 0
 *   8 축소 모션: 판 animation ≤0.01ms, 보이는 버튼 전부 ≥44×44
 *   9 목표 칩 순서 = 목표 rect의 x 순서, 칩 이름 = 위치 명사(goalNames)
 * 보고 전용(#322 1부, 판정 불변): 375 전 판 L1·L2 실측/칸(복제 Range 폭, 소수)·375·390 × DPR 1·2·3 표·fonts.check — 로그 `INFO`와 --json의 fit·dpr·fonts.
 *   측정 전 document.fonts.ready를 기다린다(리눅스는 Arial 폴백이 없어 폰트 전에 재면 넓은 서체로 잰다).
 * --mutate 오답 검사(빨개야 정상): grow = 데스크톱 진행 줄 +5px(1440 보드 축소), lines3 = 판 3줄(72px), auto = 판 height:auto
 * 하나라도 틀리면 exit 1.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from './lib/server.mjs'
import { LEVELS } from '../../src/lib/spill/levels'
import { goalBrief } from '../../src/lib/spill/client/describe'
import { goalNames } from '../../src/lib/spill/client/dock'
import { trayVerbs } from '../../src/lib/spill/client/view'
import type { LevelDef } from '../../src/lib/spill/level/define'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const JSON_OUT = opt('--json', '')
const SHOTS = opt('--shots', '')
const MUTATE = opt('--mutate', '')
const QUICK = argv.includes('--quick')
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

interface View { name: string; viewport: { width: number; height: number }; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean; board: number; lines: string }
const VIEWS: View[] = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, board: 320, lines: '2' },
  { name: '375x667', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, board: 240, lines: '2' },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, board: 320, lines: 'card' },
  // 1440(띠 4px): #227 PR3부터 진행 줄 안(inline)이 아니라 보드 왼쪽 레벨 카드 머리(data-lines="card")
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, board: 480, lines: 'card' },
]
/** 판 단계 표만 보는 뷰포트(1줄 판) */
const V360: View = { name: '360x640', viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, board: 0, lines: '1' }
const IDS = QUICK ? ['1-1', '2-2'] : ['1-1', '1-3', '1-5', '2-2', '2-7']
const level = (id: string) => (LEVELS as LevelDef[]).find((l) => l.id === id)!

const results: { name: string; ok: boolean; detail: string; n?: number }[] = []
const fails: string[] = []
const by: Record<string, { ok: number; n: number }> = {}
const check = (n: number, name: string, ok: boolean, detail = '') => {
  results.push({ name: `[${n}] ${name}`, ok, detail, n })
  by[n] = by[n] ?? { ok: 0, n: 0 }
  by[n].n++
  if (ok) by[n].ok++
  console.log(`${ok ? 'OK  ' : 'FAIL'} [${n}] ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(`[${n}] ${name} ${detail}`)
}

const MUT_CSS: Record<string, string> = {
  grow: '.sl-spill[data-desk] .sl-sp-line{height:29px!important}',
  lines3: '.sl-sp-plate{height:72px!important}',
  auto: '.sl-sp-plate{height:auto!important}',
}

const srv = await serve(OUT, 0, { api: 'none' })
const BASE: string = srv.base
const browser = await launch()
console.log(`base ${BASE} (out ${OUT})${MUTATE ? ` [mutate ${MUTATE}]` : ''}`)

async function open(view: View, path: string, extra: Record<string, unknown> = {}) {
  const { name: _n, board: _b, lines: _l, ...ctxOpt } = view
  const ctx = await browser.newContext({ ...ctxOpt, ...extra })
  let blocked = 0
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => {
    blocked++
    return r.abort()
  })
  // tsx(esbuild keepNames)가 evaluate 함수에 __name(...)을 끼워 넣는다 — 페이지에 같은 이름을 둔다
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
    // 로드 CLS·실행 중 layout-shift를 처음부터 모은다
    ;(window as unknown as { __ls: { t: number; v: number; input: boolean }[] }).__ls = []
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { startTime: number; value: number; hadRecentInput: boolean }[])
          (window as unknown as { __ls: { t: number; v: number; input: boolean }[] }).__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput })
      }).observe({ type: 'layout-shift', buffered: true })
    } catch {}
  })
  if (MUTATE && MUT_CSS[MUTATE]) {
    const css = MUT_CSS[MUTATE]
    await ctx.addInitScript((c: string) => {
      addEventListener('DOMContentLoaded', () => {
        const s = document.createElement('style')
        s.textContent = c
        document.head.appendChild(s)
      })
    }, css)
  }
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date('2026-12-03T00:00:00Z') })
  await page.goto(BASE + path, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  // 글꼴이 다 붙은 뒤에 잰다(#322) — page.clock은 페이지 타이머만 멈추므로 시간 상한은 Node 쪽에서 건다
  await Promise.race([page.evaluate(() => document.fonts.ready.then(() => true)), new Promise((r) => setTimeout(r, 5000))])
  await page.clock.runFor(3000)
  return { ctx, page, blocked: () => blocked }
}

type Rect = { top: number; bottom: number; left: number; right: number; width: number; height: number }
async function snap(page: any) {
  return page.evaluate(() => {
    const r = (el: Element | null): Rect | null => (el ? (el.getBoundingClientRect().toJSON() as Rect) : null)
    const q = (s: string) => document.querySelector(s)
    const plate = q('.sl-sp-plate')
    const side = q('.sl-sp-aside .sl-sp-l2')
    const ovf = (el: Element | null) => (el ? { sw: el.scrollWidth, cw: el.clientWidth } : null)
    const txt = (el: Element | null) => (el ? (el as HTMLElement).innerText.trim() : null)
    const lines = [...document.querySelectorAll('.sl-sp-plate .sl-sp-l1, .sl-sp-plate .sl-sp-l2, .sl-sp-aside .sl-sp-l2')].map((e) => ({
      cls: e.className,
      sw: e.scrollWidth,
      cw: e.clientWidth,
      sh: e.scrollHeight,
      ch: e.clientHeight,
    }))
    return {
      board: r(q('[data-spill-board]')),
      glass: r(q('.sl-sp-glass')),
      card: r(q('.sl-sp-card')),
      line: r(q('.sl-sp-line')),
      lineBudget: parseFloat((q('.sl-sp-line') as HTMLElement | null)?.style.height || 'NaN'),
      toolsH: (q('.sl-sp-tools') as HTMLElement | null)?.getBoundingClientRect().height ?? NaN,
      toolsBudget: parseFloat((q('.sl-sp-tools') as HTMLElement | null)?.style.height || 'NaN'),
      plate: r(plate),
      plateLines: plate?.getAttribute('data-lines') ?? null,
      plateState: plate?.getAttribute('data-state') ?? null,
      l1: txt(q('.sl-sp-plate .sl-sp-l1')),
      l2: txt(q('.sl-sp-plate .sl-sp-l2')) ?? null,
      side: txt(side),
      sideRect: r(side),
      msg: txt(q('.sl-sp-msg')),
      doc: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth },
      goals: ovf(q('.sl-sp-goals')),
      tools: ovf(q('.sl-sp-tools')),
      textLines: lines,
      verbs: [...document.querySelectorAll('.sl-sp-verb')].map((v) => ({ text: (v as HTMLElement).innerText.trim(), aria: v.getAttribute('aria-label') ?? '', h: v.getBoundingClientRect().height })),
      // 헤더 겹침: 헤더·목표 띠의 이웃 상자끼리 가로로 겹치지 않고, 위 줄(World · Room)이 잘리지 않는다
      hdrOverlap: (() => {
        const boxes = [...document.querySelectorAll('.sl-sp-hdr > *, .sl-sp-hdr .sl-sp-strip > *, .sl-sp-hdr .sl-sp-goals > *, .sl-sp-hdr .sl-sp-stars > *')]
          .map((e) => ({ e, r: e.getBoundingClientRect() }))
          .filter((b) => b.r.width > 0 && getComputedStyle(b.e).position !== 'absolute')
        const out: string[] = []
        for (const a of boxes)
          for (const b of boxes)
            if (a !== b && !a.e.contains(b.e) && !b.e.contains(a.e) && a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom - 0.5 && b.r.top < a.r.bottom - 0.5)
              out.push(`${a.e.className || a.e.tagName}×${b.e.className || b.e.tagName}`)
        const eb = document.querySelector('.sl-sp-eyebrow')
        if (eb && eb.scrollWidth > eb.clientWidth + 1) out.push(`eyebrow ${eb.scrollWidth}/${eb.clientWidth}`)
        return [...new Set(out)]
      })(),
      chips: [...document.querySelectorAll('.sl-sp-goals .sl-sp-goal')].map((c) => (c.getAttribute('aria-label') ?? '').split(',')[0]),
      vh: innerHeight,
    }
  })
}

/** 판 글자 줄마다 실제 글자 폭(소수)과 칸(내용 폭). 줄을 복제해 같은 부모에 max-content·nowrap으로 띄우고 Range로 잰다 — 말줄임에 잘리기 전 폭(#322). */
type Fit = { cls: string; real: number; slot: number }
async function fitOf(page: any): Promise<{ lines: Fit[]; fonts: { check: boolean; status: string } }> {
  return page.evaluate(() => {
    const lines = [...document.querySelectorAll('.sl-sp-plate .sl-sp-l1, .sl-sp-plate .sl-sp-l2')]
      .filter((e) => (e as HTMLElement).getBoundingClientRect().width > 0)
      .map((e) => {
        const cs = getComputedStyle(e)
        const slot = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        const c = e.cloneNode(true) as HTMLElement
        c.style.cssText += ';position:absolute;visibility:hidden;left:0;top:0;width:max-content;max-width:none;white-space:nowrap;overflow:visible;text-overflow:clip'
        e.parentElement!.appendChild(c)
        const rg = document.createRange()
        rg.selectNodeContents(c)
        const real = rg.getBoundingClientRect().width
        c.remove()
        return { cls: (e.className.match(/sl-sp-l[12]/) ?? [e.className])[0], real: Math.round(real * 100) / 100, slot: Math.round(slot * 100) / 100 }
      })
    return { lines, fonts: { check: document.fonts.check('14px "SL Bricolage"'), status: document.fonts.status } }
  })
}
const fitText = (ls: Fit[]) => ls.map((l) => `${l.cls.replace('sl-sp-', '')} ${l.real}/${l.slot}`).join(' · ')
const fitLog: { id: string; lines: Fit[] }[] = []
const dprLog: { view: string; dpr: number; id: string; board: number; plateLines: string | null; l2Shown: boolean; lines: Fit[] }[] = []
const fontLog: { at: string; check: boolean; status: string }[] = []

/** 글자를 투명하게 만든 뒤 그 줄 상자를 찍어 바탕 픽셀마다 대비를 잰다 — 최악값(그라데이션·언덕 포함). */
async function contrastOf(page: any, sel: string, iconSel?: string) {
  const info = await page.evaluate(
    ([s, i]: [string, string | undefined]) => {
      const el = document.querySelector(s) as HTMLElement | null
      if (!el || !el.getBoundingClientRect().width) return null
      const fg = getComputedStyle(el).color
      const ic = i ? (document.querySelector(i) as HTMLElement | null) : null
      const icon = ic && ic.getBoundingClientRect().width ? getComputedStyle(ic).color : null
      el.dataset.qaHide = '1'
      const st = document.createElement('style')
      st.id = 'qa-hide'
      st.textContent = '[data-qa-hide], [data-qa-hide] *{color:transparent!important;text-shadow:none!important}[data-qa-hide] svg{visibility:hidden!important}'
      document.head.appendChild(st)
      // 글자가 놓이는 곳 = 내용 상자(padding 안쪽) — 판 가장자리 베벨 그림자는 글자 바탕이 아니다
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      const [pt, pr, pb, pl] = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(parseFloat)
      return { fg, icon, clip: { x: r.left + pl, y: r.top + pt, width: r.width - pl - pr, height: r.height - pt - pb } }
    },
    [sel, iconSel],
  )
  if (!info) return null
  await page.waitForTimeout(50)
  const png: Buffer = await page.screenshot({ clip: info.clip, scale: 'css', animations: 'disabled' })
  const res = await page.evaluate(
    async ([b64, fg, icon]: [string, string, string | null]) => {
      document.getElementById('qa-hide')?.remove()
      document.querySelectorAll('[data-qa-hide]').forEach((e) => delete (e as HTMLElement).dataset.qaHide)
      const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob())
      const c = new OffscreenCanvas(bmp.width, bmp.height)
      const x = c.getContext('2d')!
      x.drawImage(bmp, 0, 0)
      const d = x.getImageData(0, 0, bmp.width, bmp.height).data
      const ch = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      const lum = (r: number, g: number, b: number) => 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
      const parse = (s: string) => s.match(/[\d.]+/g)!.map(Number)
      const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      const [fr, fgG, fb] = parse(fg)
      const lf = lum(fr, fgG, fb)
      const li = icon ? lum(...(parse(icon).slice(0, 3) as [number, number, number])) : null
      let worst = Infinity
      let worstIcon = Infinity
      let worstBg = ''
      for (let k = 0; k < d.length; k += 4) {
        const lb = lum(d[k], d[k + 1], d[k + 2])
        const q = ratio(lf, lb)
        if (q < worst) {
          worst = q
          worstBg = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`
        }
        if (li !== null) worstIcon = Math.min(worstIcon, ratio(li, lb))
      }
      return { worst, worstBg, worstIcon: li === null ? null : worstIcon }
    },
    [png.toString('base64'), info.fg, info.icon],
  )
  return { ...res, fg: info.fg }
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5

/** 1-1 첫 dev 수(파기)를 보드에 끌어 놓는다 */
async function playDev(page: any, def: LevelDef, upto = 1) {
  const ov = page.locator('[data-spill-board] canvas').last()
  const q = await ov.boundingBox()
  const px = (tx: number, ty: number) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
  for (const a of (def.dev ?? []).filter((x) => x[1] === 'dig' || x[1] === 'line').slice(0, upto)) {
    const [ax, ay] = px(a[2], a[3])
    const [bx, by] = px(a[4], a[5])
    await page.mouse.move(ax, ay)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
    await page.mouse.up()
    await page.clock.runFor(200)
  }
}
async function until(page: any, fn: string, step = 500, max = 120_000) {
  for (let t = 0; t < max; t += step) {
    if (await page.evaluate(fn)) return true
    await page.clock.runFor(step)
  }
  return false
}
const runLabel = `document.querySelector('[data-spill-run]')?.innerText.trim()`

// ---------- 1·2·3·4·5·9: 첫 화면 ----------
for (const view of VIEWS) {
  for (const id of IDS) {
    const def = level(id)
    const { ctx, page, blocked } = await open(view, `/play/${id}`)
    const g = await snap(page)
    const tag = `${view.name} ${id}`
    if (SHOTS && (id === '1-1' || id === '2-2')) await page.waitForTimeout(400)
    if (SHOTS && (id === '1-1' || id === '2-2')) await page.screenshot({ path: `${SHOTS}/${view.name}-${id}.png` })
    // 1
    check(1, `${tag} 보드 ${view.board}×${view.board * 1.5}`, near(g.board.width, view.board) && near(g.board.height, view.board * 1.5), `${g.board.width}×${g.board.height}`)
    // 1(그린 크롬 = 예산): 진행 줄·도구 줄 높이가 chrome.ts 예산과 같다 — 판이 띠를 넘쳐 줄을 누르거나 CSS로 줄이 커지면 빨개진다
    check(1, `${tag} 진행 줄·도구 줄 높이 = 예산`, near(g.line.height, g.lineBudget) && near(g.toolsH, g.toolsBudget), `line ${g.line.height}/${g.lineBudget} tools ${g.toolsH}/${g.toolsBudget}`)
    // 2
    if (!g.plate) check(2, `${tag} 판 있음`, false, '판(.sl-sp-plate) 없음')
    else {
      const inline = g.plateLines === 'inline'
      check(2, `${tag} data-lines = ${view.lines}`, g.plateLines === view.lines, `${g.plateLines}`)
      if (g.plateLines === 'card') {
        const c = g.card
        check(2, `${tag} 판 ⊆ 레벨 카드 · 카드 right ≤ 액자 left − 12 · 카드 bottom ≤ vh`, !!c && g.plate.top >= c.top - 0.5 && g.plate.bottom <= c.bottom + 0.5 && g.plate.left >= c.left - 0.5 && g.plate.right <= c.right + 0.5 && c.right <= g.glass.left - 12 + 0.5 && c.bottom <= g.vh, c ? `판 ${g.plate.left}~${g.plate.right}×${g.plate.top}~${g.plate.bottom} / 카드 ${c.left}~${c.right}×${c.top}~${c.bottom} · 액자 left ${g.glass.left}` : '카드 없음')
      } else {
      check(2, `${tag} 판 top ≥ 액자 bottom`, g.plate.top >= g.glass.bottom - 0.5, `${g.plate.top} / ${g.glass.bottom}`)
      check(
        2,
        `${tag} 판 bottom ≤ 진행 줄 ${inline ? 'bottom(안)' : 'top'}`,
        inline ? g.plate.bottom <= g.line.bottom + 0.5 && g.plate.top >= g.line.top - 0.5 : g.plate.bottom <= g.line.top + 0.5,
        `${g.plate.bottom} / line ${g.line.top}~${g.line.bottom}`,
      )
      check(2, `${tag} 판 bottom ≤ vh`, g.plate.bottom <= g.vh + 0.5, `${g.plate.bottom} / ${g.vh}`)
      if (!inline) check(2, `${tag} 판 폭 = 액자 폭`, near(g.plate.width, g.glass.width), `${g.plate.width} / ${g.glass.width}`)
      }
    }
    // 3
    const goal = goalBrief(def)
    const l2 = g.plateLines === 'inline' ? g.side : g.l2
    check(3, `${tag} L1 = goalBrief`, g.l1 === goal, `"${g.l1 ?? g.msg ?? ''}" / "${goal}"`)
    const names = trayVerbs(def, { drops: 0, lines: 0 }).map((v) => v.label)
    check(3, `${tag} L2에 동사 ${names.join('·')}`, !!l2 && names.every((n) => l2.includes(n)), `"${l2 ?? ''}"`)
    if (g.plateLines === 'inline' && g.sideRect) check(3, `${tag} 사이드바 L2가 첫 화면 안`, g.sideRect.bottom <= g.vh && g.sideRect.top >= 0, `${g.sideRect.top}~${g.sideRect.bottom}`)
    // 4
    if (view.name === '390' && (id === '2-2' || id === '1-5'))
      check(4, `${tag} .sl-sp-verb innerText에 라벨`, g.verbs.length === names.length && g.verbs.every((v: { text: string }, k: number) => v.text.includes(names[k])), g.verbs.map((v: { text: string }) => JSON.stringify(v.text)).join(' '))
    // 5
    check(5, `${tag} 문서 가로 넘침 0`, g.doc.sw <= g.doc.cw, `${g.doc.sw}/${g.doc.cw}`)
    check(5, `${tag} 목표 칩 줄 넘침 0`, !!g.goals && g.goals.sw <= g.goals.cw, JSON.stringify(g.goals))
    check(5, `${tag} 도구 줄 넘침 0`, !!g.tools && g.tools.sw <= g.tools.cw, `${g.tools?.sw}/${g.tools?.cw}`)
    check(5, `${tag} 헤더 겹침·잘림 0`, g.hdrOverlap.length === 0, g.hdrOverlap.join(', '))
    const cut = g.textLines.filter((t: { sw: number; cw: number; sh: number; ch: number }) => t.sw > t.cw + 1 || t.sh > t.ch + 1)
    check(5, `${tag} 판 글자 잘림 0`, g.textLines.length > 0 && cut.length === 0, cut.map((c: { cls: string; sw: number; cw: number }) => `${c.cls} ${c.sw}/${c.cw}`).join(', ') || (g.textLines.length ? '' : '판 글자 줄 없음'))
    // 9
    const want = goalNames(def)
    const order = def.targets
      .map((t, k) => ({ k, x: t.rect[0] + t.rect[2] / 2 }))
      .sort((a, b) => a.x - b.x || a.k - b.k)
      .map((o) => want[o.k])
    check(9, `${tag} 칩 순서·이름 = x 순서·위치 명사`, JSON.stringify(g.chips.map((c: string) => c.split(' · ')[0])) === JSON.stringify(order), `${JSON.stringify(g.chips)} / ${JSON.stringify(order)}`)
    void blocked
    await ctx.close()
  }
}

// 375×667(가장 좁은 판): 모든 판의 첫 화면 L1·L2가 한 줄에 든다(잘림 0) — 문장 길이 상한을 실제 글꼴로
if (!QUICK) {
  for (const def of LEVELS as LevelDef[]) {
    const { ctx, page } = await open(VIEWS[1], `/play/${def.id}`)
    const g = await snap(page)
    const f = await fitOf(page)
    fitLog.push({ id: def.id, lines: f.lines })
    fontLog.push({ at: `375x667 ${def.id}`, ...f.fonts })
    const cut = g.textLines.filter((t: { sw: number; cw: number; sh: number; ch: number }) => t.sw > t.cw + 1 || t.sh > t.ch + 1)
    // 판정은 그대로(잘림 0), 상세에 실측/칸을 OK 줄에도 남긴다(#322 1부)
    const cutText = cut.map((c: { cls: string; sw: number; cw: number }) => `${c.cls} ${c.sw}/${c.cw}`).join(', ')
    check(5, `375x667 ${def.id} 판 글자 잘림 0(전 판)`, g.textLines.length > 0 && cut.length === 0, [fitText(f.lines) && `실측/칸 ${fitText(f.lines)}`, cutText].filter(Boolean).join(' — '))
    await ctx.close()
  }
  // 여유 = 칸 − 실측. 2부(2-8 확정 뒤) 차단선 4px의 기준 표 — 지금은 보고만
  const rows = fitLog.flatMap((r) => r.lines.map((l) => ({ id: r.id, cls: l.cls, m: Math.round((l.slot - l.real) * 100) / 100 })))
  const under = rows.filter((r) => r.m < 4).sort((a, b) => a.m - b.m)
  const min = rows.length ? rows.reduce((a, b) => (b.m < a.m ? b : a)) : null
  console.log(`INFO 375x667 판 여유(칸−실측) 최소 ${min ? `${min.m}px (${min.id} ${min.cls})` : '없음'} · 4px 미만 ${under.length}줄${under.length ? ': ' + under.map((r) => `${r.id} ${r.cls.replace('sl-sp-', '')} ${r.m}`).join(', ') : ''}`)
  const badFont = fontLog.filter((x) => !x.check)
  console.log(`INFO fonts.check('14px "SL Bricolage"') false ${badFont.length}/${fontLog.length}${badFont.length ? ': ' + badFont.map((x) => `${x.at}(${x.status})`).join(', ') : ''} (보고 전용)`)
}

// 375·390 × DPR 1·2·3 표(보고 전용, #322 1부): 보드 폭·판 줄 수·L2 표시·실측/칸
if (!QUICK) {
  for (const base of [VIEWS[1], VIEWS[0]])
    for (const dpr of [1, 2, 3])
      for (const id of IDS) {
        const { ctx, page } = await open({ ...base, deviceScaleFactor: dpr }, `/play/${id}`)
        const g = await snap(page)
        const f = await fitOf(page)
        const l2Shown = f.lines.some((l) => l.cls === 'sl-sp-l2')
        const row = { view: base.name, dpr, id, board: Math.round(g.board?.width ?? 0), plateLines: g.plateLines, l2Shown, lines: f.lines }
        dprLog.push(row)
        fontLog.push({ at: `${base.name}@${dpr} ${id}`, ...f.fonts })
        console.log(`INFO dpr ${base.name}@${dpr} ${id} 보드 ${row.board} · 판 ${row.plateLines} · L2 ${l2Shown ? '표시' : '없음'} · ${fitText(f.lines) || '판 글자 없음'}`)
        await ctx.close()
      }
  const over = dprLog.flatMap((r) => r.lines.filter((l) => l.real > l.slot).map((l) => `${r.view}@${r.dpr} ${r.id} ${l.cls.replace('sl-sp-', '')} ${l.real}/${l.slot}`))
  const noL2 = dprLog.filter((r) => !r.l2Shown).map((r) => `${r.view}@${r.dpr}`)
  console.log(`INFO dpr 표 말줄임(실측>칸) ${over.length}줄${over.length ? ': ' + over.join(', ') : ''} · L2 없음 ${[...new Set(noL2)].join(', ') || '0'} (보고 전용)`)
}

// 360×640: 1줄 판
{
  const { ctx, page } = await open(V360, '/play/1-1')
  const g = await snap(page)
  check(2, `360x640 1-1 data-lines = 1`, g.plateLines === '1', `${g.plateLines}`)
  if (g.plate) check(2, `360x640 1-1 판 top ≥ 액자 bottom·bottom ≤ 진행 줄 top`, g.plate.top >= g.glass.bottom - 0.5 && g.plate.bottom <= g.line.top + 0.5, `${g.plate.top}~${g.plate.bottom} / ${g.glass.bottom} ${g.line.top}`)
  await ctx.close()
}

// ---------- 6·7: 상태 6종 + 대비 + layout-shift ----------
for (const view of VIEWS) {
  const tag = view.name
  const heights: Record<string, number | null> = {}
  // 1-1: 첫 수 전 → 설치 중 → 실행 중 → 클리어
  {
    const def = level('1-1')
    const { ctx, page } = await open(view, '/play/1-1')
    const h = async (k: string) => {
      const s = await snap(page)
      heights[k] = s.plate ? Math.round(s.plate.height * 100) / 100 : null
      return s
    }
    const load = await page.evaluate(() => (window as any).__ls.filter((e: { input: boolean }) => !e.input).reduce((a: number, e: { v: number }) => a + e.v, 0))
    check(7, `${tag} 로드 CLS 0`, load === 0, `${load}`)
    await h('brief')
    // 대비 — 첫 화면 L1·L2(판 없으면 main 진행 줄 글자 자리)
    const plate = await page.evaluate(() => !!document.querySelector('.sl-sp-plate .sl-sp-l1'))
    if (plate) {
      for (const sel of ['.sl-sp-plate .sl-sp-l1', view.lines === 'inline' ? '.sl-sp-aside .sl-sp-l2' : '.sl-sp-plate .sl-sp-l2']) {
        const c = await contrastOf(page, sel)
        check(6, `${tag} 1-1 ${sel} 대비 ≥4.5`, !!c && c.worst >= 4.5, c ? `${c.worst.toFixed(2)}:1 (${c.fg} on ${c.worstBg})` : '없음')
      }
    } else {
      // main: 메시지 자리(.sl-sp-lt)에 ink-2 글자를 놓았을 때의 바탕 — 언덕 위
      await page.evaluate(() => {
        const m = document.querySelector('.sl-sp-msg') as HTMLElement | null
        if (m) {
          m.style.display = 'flex'
          m.textContent = 'Fill the pot with water'
        }
      })
      const c = await contrastOf(page, '.sl-sp-msg')
      check(6, `${tag} 1-1 메시지 자리 대비 ≥4.5`, !!c && c.worst >= 4.5, c ? `${c.worst.toFixed(2)}:1 (${c.fg} on ${c.worstBg})` : '없음')
      await page.evaluate(() => {
        const m = document.querySelector('.sl-sp-msg') as HTMLElement | null
        if (m) {
          m.textContent = ''
          m.style.display = ''
        }
      })
    }
    const ls0 = await page.evaluate(() => (window as any).__ls.length)
    await playDev(page, def)
    await h('setup')
    await page.locator('[data-spill-run]').click()
    await page.clock.runFor(800)
    await h('run')
    const cleared = await until(page, `!!document.querySelector('.sl-spill [data-state="clear"]') || ${runLabel} === 'Next' || !!document.querySelector('[role=dialog]')`, 500, 60_000)
    await page.clock.runFor(1500)
    await h('clear')
    if (!cleared) check(7, `${tag} 1-1 클리어 도달`, false)
    const ls = await page.evaluate((n: number) => (window as any).__ls.slice(n).filter((e: { input: boolean }) => !e.input).reduce((a: number, e: { v: number }) => a + e.v, 0), ls0)
    check(7, `${tag} 첫 화면→설치→Run→결과 layout-shift 합 <0.001`, ls < 0.001, `${ls}`)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${tag}-1-1-clear.png` })
    await ctx.close()
  }
  // 1-3: 왼쪽 마개만 → 실패 → Retry 뒤
  {
    const { ctx, page } = await open(view, '/play/1-3')
    const ov = page.locator('[data-spill-board] canvas').last()
    const q = await ov.boundingBox()
    const px = (tx: number, ty: number) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
    const [ax, ay] = px(9, 9)
    const [bx, by] = px(9, 12)
    await page.mouse.move(ax, ay)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
    await page.mouse.up()
    await page.clock.runFor(300)
    await page.locator('[data-spill-run]').click()
    const failed = await until(page, `${runLabel} === 'Retry'`, 500, 60_000)
    check(7, `${tag} 1-3 실패 도달`, failed)
    await page.clock.runFor(300)
    const s = await snap(page)
    heights.fail = s.plate ? Math.round(s.plate.height * 100) / 100 : null
    check(5, `${tag} 1-3 실패 화면 헤더 겹침·잘림 0`, s.hdrOverlap.length === 0, s.hdrOverlap.join(', '))
    // 글자 나타남(opacity 160ms)은 실제 시간으로 돈다(page.clock 밖) — 캡처 전에 끝나게
    if (SHOTS) await page.waitForTimeout(400)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${tag}-1-3-fail.png` })
    if (s.plate) {
      const c = await contrastOf(page, '.sl-sp-plate .sl-sp-l1', '.sl-sp-plate .sl-sp-l1 .sl-sp-msg-i')
      check(6, `${tag} 1-3 실패 L1 대비 ≥4.5`, !!c && c.worst >= 4.5, c ? `${c.worst.toFixed(2)}:1` : '없음')
      check(6, `${tag} 1-3 실패 아이콘 대비 ≥3`, !!c && c.worstIcon !== null && c.worstIcon >= 3, c ? `${c.worstIcon?.toFixed(2)}:1` : '없음')
    }
    await page.locator('[data-spill-run]').click()
    await until(page, `${runLabel} === 'Run'`, 200, 5000)
    await page.clock.runFor(300)
    const r = await snap(page)
    heights.retry = r.plate ? Math.round(r.plate.height * 100) / 100 : null
    await ctx.close()
  }
  const hs = Object.values(heights)
  check(7, `${tag} 판 높이 상태 6종 ±0`, hs.length === 6 && hs.every((x) => x !== null && x === hs[0]), JSON.stringify(heights))
}

// ---------- 8: 축소 모션 ----------
for (const view of VIEWS) {
  const { ctx, page } = await open(view, '/play/2-2', { reducedMotion: 'reduce' })
  const m = await page.evaluate(() => {
    const p = document.querySelector('.sl-sp-plate')
    const els = p ? [p, ...p.querySelectorAll('*')] : []
    const dur = els.map((e) => {
      const cs = getComputedStyle(e)
      return cs.animationName === 'none' ? 0 : Math.max(...cs.animationDuration.split(',').map((v) => parseFloat(v) * (v.trim().endsWith('ms') ? 1 : 1000)))
    })
    const small = [...document.querySelectorAll('button')]
      .filter((b) => {
        const r = b.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && r.top < innerHeight && b.checkVisibility?.({ visibilityProperty: true }) !== false
      })
      .map((b) => ({ n: (b.getAttribute('aria-label') || b.innerText).trim(), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height }))
      .filter((b) => b.w < 44 - 0.01 || b.h < 44 - 0.01)
    return { has: !!p, maxDur: dur.length ? Math.max(...dur) : null, small }
  })
  check(8, `${view.name} 2-2 축소 모션: 판 animation ≤0.01ms`, m.has && m.maxDur !== null && m.maxDur <= 0.01, m.has ? `${m.maxDur}ms` : '판 없음')
  check(8, `${view.name} 2-2 보이는 버튼 ≥44×44`, m.small.length === 0, m.small.map((b: { n: string; w: number; h: number }) => `${b.n} ${Math.round(b.w)}×${Math.round(b.h)}`).join(', '))
  await ctx.close()
}

await browser.close()
srv.close()
const table = Object.entries(by).map(([n, v]) => `[${n}] ${v.ok}/${v.n}`).join('  ')
console.log(`\n단언별: ${table}`)
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ base: BASE, mutate: MUTATE, by, results, fit: fitLog, dpr: dprLog, fonts: fontLog }, null, 2))
console.log(`${results.length - fails.length}/${results.length} OK`)
if (fails.length) {
  console.log('실패:\n' + fails.map((f) => '  - ' + f).join('\n'))
  process.exit(1)
}
