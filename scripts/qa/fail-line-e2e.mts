#!/usr/bin/env -S npx tsx
/**
 * /play 실패 줄 DOM 단언 — 카드 #216, D-1203-03 단언 10~16 + D-1203-05 '칩 ↔ 원인 일치'. prod 빌드(out/, ui-next 셸)를 4뷰포트로 연다.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/fail-line-e2e.mts [--out <dir>] [--json r.json] [--shots <dir>] [--quick] [--mutate tail]
 *
 * 뷰포트 390×844 DPR2 · 375×667 DPR2 · 1366×768 · 1440×900. `/api/**`·분석·광고 요청은 route abort(서버도 /api 404), 시계는 `page.clock`.
 *  10 1-3 왼쪽 마개만 → Run부터 판 data-state=fail까지 ≤9000ms(시계), data-cause=dry-split, L1에 'left pot', L1·L2 잘림 0
 *  11 2-7 수 없이 Run → dry, 산을 x31에 → acid-*(물/돌), 두 L1이 다르다
 *  12 375×667·1440: 모든 판의 원인 문장(causeSamples L1·Last run·L2)을 실제 글꼴로 판에 넣어 잘림 0(vitest 글자 수 상한의 실측판)
 *  14 Retry 뒤 L1이 'Last run:'으로 시작하고 직전 사실을 담는다, aria-live 밖, data-cause 없음, 다음 Run에서 한 프레임(17ms) 안에 사라진다
 *     #299(D-1211-02): '…로 시작'으로 바꾸고 꼬리를 따로 맞춘다 — 2줄·card는 꼬리 0, 1줄 띠(360×640)는 꼬리 ' · 1 move kept'
 *     (L2가 없어 L1 뒤, 꼬리는 잘림 0·판 안, Undo 뒤 사라짐). --mutate tail = L1 문장 뒤에 글자를 덧붙인다 → '…로 시작'은 초록 그대로, 꼬리 단언이 빨개야 정상(오답 검사, exit 1)
 *     #458(D-1216-02 안 B): 2줄·card L2 = Retry 직후 '1 move kept'(토스트 > 유지 > 힌트) → 첫 손대기(Undo) 뒤 자동 힌트(1-3 intro), 잘림 0.
 *     화면 읽기 알림(aria-live)도 L2와 같은 때 — Retry 직후 힌트 0, 첫 손대기 뒤 힌트.
 *     순서를 되돌린 빌드(main 45dbafd)에 돌리면 'Retry 직후 L2' 4칸이 빨개야 정상(오답 검사)
 *  15 실패 화면 Hint: pull(mid 이상) 판이 있으면 실패 2회 뒤 실패 화면에 Hint가 보이고 44×44(데스크톱 포함). pull 판이 없는 빌드는 건너뛴다
 *     (--mid <id>: 그 판을 tier mid로 임시 빌드한 out/이라고 보고 잰다 — board-size-e2e --mid와 같은 방식)
 *  16 실패 화면에서 이름(접근 이름) 첫 단어가 같은 보이는 버튼 0 — Retry/Reset
 *  C  칩 ↔ 원인: 1-5 탭만(해골) → data-cause bad* ⇔ 해골 칩 data-state=hit, 1-5 탭 없음(gates)·1-3(dry-split) → 해골 hit 아님
 * 하나라도 틀리면 exit 1.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from './lib/server.mjs'
import { LEVELS } from '../../src/lib/spill/levels'
import { causeSamples, lastRunText } from '../../src/lib/spill/client/cause'
import { keptText } from '../../src/lib/spill/client/plate'
import { isPull } from '../../src/lib/spill/client/coach'
import { gateBoxes } from '../../src/lib/spill/play/input'
import { parseLevel } from '../../src/lib/spill/level/parse'
import { W, H } from '../../src/lib/spill/sim/grid'
import type { LevelDef } from '../../src/lib/spill/level/define'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const JSON_OUT = opt('--json', '')
const SHOTS = opt('--shots', '')
const QUICK = argv.includes('--quick')
const MID = opt('--mid', '')
const MUTATE = opt('--mutate', '')
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

interface View { name: string; viewport: { width: number; height: number }; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean }
const VIEWS: View[] = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '375x667', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
]
const level = (id: string) => (LEVELS as LevelDef[]).find((l) => l.id === id)!
/** 판 단계 1줄(L2 없음)인 뷰포트 — [14] Retry 뒤 꼬리만 잰다(#299) */
const V360: View = { name: '360x640', viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

const results: { name: string; ok: boolean; detail: string; n: string }[] = []
const fails: string[] = []
const by: Record<string, { ok: number; n: number }> = {}
const check = (n: string, name: string, ok: boolean, detail = '') => {
  results.push({ name: `[${n}] ${name}`, ok, detail, n })
  by[n] = by[n] ?? { ok: 0, n: 0 }
  by[n].n++
  if (ok) by[n].ok++
  console.log(`${ok ? 'OK  ' : 'FAIL'} [${n}] ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(`[${n}] ${name} ${detail}`)
}

const srv = await serve(OUT, 0, { api: 'none' })
const BASE: string = srv.base
const browser = await launch()
console.log(`base ${BASE} (out ${OUT})${MID ? ` [mid ${MID}]` : ''}`)

async function open(view: View, path: string) {
  const { name: _n, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  // tsx(esbuild keepNames)가 evaluate 함수에 __name(...)을 끼워 넣는다 — 페이지에 같은 이름을 둔다
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date('2026-12-03T00:00:00Z') })
  await page.goto(BASE + path, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.clock.runFor(3000)
  return { ctx, page }
}

/** 타일 → 화면 좌표(오버레이 캔버스 기준) */
async function tilePx(page: any) {
  const q = await page.locator('[data-spill-board] canvas').last().boundingBox()
  return {
    tile: (tx: number, ty: number) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height] as const,
    cell: (cx: number, cy: number) => [q.x + (cx / W) * q.width, q.y + (cy / H) * q.height] as const,
  }
}
async function drag(page: any, tx: number, ty: number, tx2: number, ty2: number) {
  const { tile } = await tilePx(page)
  const [ax, ay] = tile(tx, ty)
  const [bx, by2] = tile(tx2, ty2)
  await page.mouse.move(ax, ay)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by2 - ay) * i) / 8)
  await page.mouse.up()
  await page.clock.runFor(300)
}
/** 떨구기(얼음·산·불꽃): 누른 칸 = 놓인 칸(#248 — 손가락 보정 제거) */
async function drop(page: any, tx: number, ty: number) {
  const { tile } = await tilePx(page)
  const [x, y] = tile(tx, ty)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.up()
  await page.clock.runFor(300)
}
async function until(page: any, fn: string, step = 250, max = 60_000) {
  for (let t = 0; t <= max; t += step) {
    if (await page.evaluate(fn)) return t
    await page.clock.runFor(step)
  }
  return -1
}
const run = (page: any) => page.locator('[data-spill-run]').click()
const isFail = `document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'`
const runLabel = `document.querySelector('[data-spill-run]')?.innerText.trim()`

async function snap(page: any) {
  return page.evaluate(() => {
    const plate = document.querySelector('.sl-sp-plate')
    const l1 = document.querySelector('.sl-sp-plate .sl-sp-l1') as HTMLElement | null
    const l2 = (document.querySelector('.sl-sp-plate[data-lines="2"] .sl-sp-l2, .sl-sp-plate[data-lines="card"] .sl-sp-l2') ?? document.querySelector('.sl-sp-aside .sl-sp-l2')) as HTMLElement | null
    const box = (e: HTMLElement | null) => (e ? { text: e.innerText.trim(), sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, tone: e.getAttribute('data-tone') } : null)
    const skull = [...document.querySelectorAll('.sl-sp-goals .sl-sp-goal')].find((c) => /^Skull pot/.test(c.getAttribute('aria-label') ?? ''))
    const buttons = [...document.querySelectorAll('button')]
      .filter((b) => {
        const r = b.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && b.checkVisibility?.({ visibilityProperty: true }) !== false
      })
      .map((b) => ({ name: (b.getAttribute('aria-label') || b.innerText).trim(), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height, cls: b.className }))
    const live = [...document.querySelectorAll('[aria-live]')].map((e) => (e as HTMLElement).innerText)
    return {
      state: plate?.getAttribute('data-state') ?? null,
      cause: plate?.getAttribute('data-cause') ?? null,
      anyCause: document.querySelectorAll('[data-cause]').length,
      l1: box(l1),
      l2: box(l2),
      skull: skull ? skull.getAttribute('data-state') ?? 'safe' : null,
      buttons,
      live,
    }
  })
}
const cut = (b: { sw: number; cw: number; sh: number; ch: number } | null) => !!b && (b.sw > b.cw + 1 || b.sh > b.ch + 1)
const shot = async (page: any, n: string) => {
  if (!SHOTS) return
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${SHOTS}/${n}.png` })
}

/** [14] 1-3 Retry 뒤 공통 — 수 1개(왼쪽 마개)를 남긴 Retry. one = 1줄 띠(L2 없음 → 유지 n개가 L1 꼬리) */
const KEEP = keptText(1)
async function retryCheck(page: any, tag: string, lastL1: string, one: boolean) {
  await run(page)
  await until(page, `${runLabel} === 'Run'`, 100, 5000)
  await page.clock.runFor(300)
  // 오답 검사(#299): L1 문장 뒤에 글자를 덧붙인다 — '…로 시작'만으로는 못 잡고 꼬리 단언이 잡아야 한다
  if (MUTATE === 'tail') await page.evaluate(() => { const e = document.querySelector('.sl-sp-plate .sl-sp-l1 > span'); if (e) e.textContent += ' · 9 moves kept' })
  const r = await snap(page)
  await shot(page, `${tag}-1-3-retry`)
  const last = lastRunText(lastL1)
  // 1줄 띠의 L1은 flex(꼬리 span 따로) — innerText가 칸 사이에 줄바꿈을 넣을 수 있어 공백을 하나로 접는다
  const l1 = (r.l1?.text ?? '').replace(/\s+/g, ' ')
  check('14', `${tag} Retry 뒤 L1이 "Last run:"으로 시작·직전 사실`, !!r.l1 && l1.startsWith(last) && last.startsWith('Last run: '), `"${l1}" / "${last}"`)
  const tail = one ? ` · ${KEEP}` : ''
  check('14', `${tag} Retry 뒤 L1 꼬리 = ${one ? `"${tail}"(1줄 띠, #299)` : '없음(2줄·card)'} — 다른 글자 0`, !!r.l1 && l1.slice(last.length) === tail, `꼬리 "${l1.slice(last.length)}"`)
  if (!one) {
    // L2 우선순위(#458, D-1216-02 안 B): 토스트 > 유지 n개 > 힌트 > 동사 — 1-3(intro)은 실패 1회 뒤 자동 힌트가 있어도 첫 손대기 전엔 유지 n개
    check('14', `${tag} Retry 직후 L2 = "${KEEP}"(유지 > 자동 힌트, #458)`, !!r.l2 && r.l2.text === KEEP, `"${r.l2?.text}"`)
    check('14', `${tag} Retry 직후 화면 읽기 알림에 힌트 0(L2에 아직 없음, #458)`, !r.live.some((t: string) => t.includes(level('1-3').hint ?? '\u0000')), `live ${JSON.stringify(r.live)}`)
  }
  check('14', `${tag} Retry 뒤 "Last run" 줄은 aria-live 밖, data-cause 없음`, !r.live.some((t: string) => /Last run|kept/.test(t)) && r.anyCause === 0, `live ${JSON.stringify(r.live)} cause ${r.anyCause}`)
  return r
}
/** [14] #458: 첫 손대기(Undo) 뒤 2줄·card L2 = 자동 힌트(1-3 intro), 유지 n개는 사라지고 Last run은 남는다 */
async function touchCheck(page: any, tag: string) {
  const hint = level('1-3').hint
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await page.clock.runFor(300)
  const u = await snap(page)
  await shot(page, `${tag}-1-3-retry-touch`)
  const ut = (u.l1?.text ?? '').replace(/\s+/g, ' ')
  check('14', `${tag} 첫 손대기(Undo) 뒤 L2 = 자동 힌트(#458)`, !!hint && !!u.l2 && u.l2.text === hint, `"${u.l2?.text}" / 힌트 "${hint}"`)
  check('14', `${tag} 첫 손대기 뒤 화면 읽기 알림 = 자동 힌트(L2와 같은 때, #458)`, u.live.some((t: string) => t.trim() === hint), `live ${JSON.stringify(u.live)}`)
  check('14', `${tag} 첫 손대기 뒤 유지 n개 사라짐·Last run은 남음·줄 잘림 0`, ut.startsWith('Last run: ') && !/kept/.test(`${ut} ${u.l2?.text ?? ''}`) && !cut(u.l1) && !cut(u.l2), `"${ut}" · L2 ${u.l2?.sw}/${u.l2?.cw} ${u.l2?.sh}/${u.l2?.ch}`)
}
async function nextRunCheck(page: any, tag: string) {
  await run(page)
  await page.clock.runFor(17)
  const n = await snap(page)
  check('14', `${tag} 다음 Run 한 프레임(17ms) 안에 Last run·유지 n개 사라짐`, !n.l1?.text?.startsWith('Last run') && !/kept/.test(`${n.l1?.text ?? ''} ${n.l2?.text ?? ''}`), `"${n.l1?.text ?? ""}" / "${n.l2?.text ?? ""}"`)
}

for (const view of VIEWS) {
  const tag = view.name
  // ---------- 10 · 14 · 16 · C: 1-3 왼쪽 마개만 ----------
  {
    const { ctx, page } = await open(view, '/play/1-3')
    await drag(page, 9, 9, 9, 12)
    await run(page)
    const ms = await until(page, isFail, 100, 30_000)
    check('10', `${tag} 1-3 Run → 판 data-state=fail ≤9000ms(시계)`, ms >= 0 && ms <= 9000, `${ms}ms`)
    await page.clock.runFor(300)
    const f = await snap(page)
    await shot(page, `${tag}-1-3-fail`)
    check('10', `${tag} 1-3 data-cause = dry-split`, f.cause === 'dry-split', `${f.cause}`)
    check('10', `${tag} 1-3 L1에 위치 명사(left pot)`, !!f.l1 && /left pot/i.test(f.l1.text), `"${f.l1?.text}"`)
    check('10', `${tag} 1-3 실패 L1·L2 잘림 0(sh ≤ ch+1 · sw ≤ cw+1)`, !!f.l1 && !!f.l2 && !cut(f.l1) && !cut(f.l2), `L1 ${f.l1?.sw}/${f.l1?.cw} ${f.l1?.sh}/${f.l1?.ch} · L2 "${f.l2?.text}" ${f.l2?.sw}/${f.l2?.cw}`)
    check('10', `${tag} 1-3 실패 L2 = 관찰 지시(Watch …)`, !!f.l2 && /^Watch /.test(f.l2.text), `"${f.l2?.text}"`)
    const first = (n: string) => n.split(/[\s(]/)[0].toLowerCase()
    const names = f.buttons.map((b: { name: string }) => b.name).filter(Boolean)
    const dupe = names.filter((n: string, i: number) => names.findIndex((m: string) => first(m) === first(n)) !== i)
    check('16', `${tag} 1-3 실패 화면: 첫 단어가 같은 보이는 버튼 0`, dupe.length === 0, dupe.join(' | ') || names.join(' | '))
    // 14: Retry 뒤
    const r = await retryCheck(page, tag, f.l1?.text ?? '', false)
    check('14', `${tag} Retry 뒤 줄 잘림 0`, !cut(r.l1) && !cut(r.l2), `L1 ${r.l1?.sw}/${r.l1?.cw}`)
    await touchCheck(page, tag)
    await nextRunCheck(page, tag)
    await ctx.close()
  }
  // ---------- 11: 2-7 수 없음 → dry, 산 x31 → acid-* ----------
  {
    const out: Record<string, { cause: string | null; l1: string | null }> = {}
    for (const k of ['none', 'x31'] as const) {
      const { ctx, page } = await open(view, '/play/2-7')
      if (k === 'x31') await drop(page, 31, 25)
      await run(page)
      const ms = await until(page, isFail, 250, 30_000)
      await page.clock.runFor(300)
      const s = await snap(page)
      out[k] = { cause: s.cause, l1: s.l1?.text ?? null }
      if (k === 'x31') await shot(page, `${tag}-2-7-acid`)
      check('11', `${tag} 2-7 ${k} 실패 도달`, ms >= 0, `${ms}ms`)
      check('11', `${tag} 2-7 ${k} 실패 L1·L2 잘림 0`, !cut(s.l1) && !cut(s.l2), `"${s.l1?.text}" ${s.l1?.sw}/${s.l1?.cw}`)
      await ctx.close()
    }
    check('11', `${tag} 2-7 수 없음 → dry`, out.none.cause === 'dry', `${out.none.cause}`)
    check('11', `${tag} 2-7 산 x31 → acid-*`, /^acid-/.test(out.x31.cause ?? ''), `${out.x31.cause}`)
    check('11', `${tag} 2-7 두 L1이 다르다`, !!out.none.l1 && !!out.x31.l1 && out.none.l1 !== out.x31.l1, `"${out.none.l1}" / "${out.x31.l1}"`)
  }
  // ---------- C: 칩 ↔ 원인(1-5 탭만 = 해골, 1-5 탭 없음 = gates) ----------
  if (!QUICK || view.name === '390' || view.name === '1366') {
    const def = level('1-5')
    const g = gateBoxes(parseLevel(def))[0]
    for (const k of ['tap', 'none'] as const) {
      const { ctx, page } = await open(view, '/play/1-5')
      await run(page)
      if (k === 'tap') {
        await page.clock.runFor(50)
        const { cell } = await tilePx(page)
        const [x, y] = cell(g.x + g.w / 2, g.y + g.h / 2)
        await page.mouse.click(x, y)
      }
      const ms = await until(page, isFail, 250, 30_000)
      await page.clock.runFor(300)
      const s = await snap(page)
      if (k === 'tap') await shot(page, `${tag}-1-5-skull`)
      check('C', `${tag} 1-5 ${k} 실패 도달`, ms >= 0, `${ms}ms`)
      check('C', `${tag} 1-5 ${k}: 해골 칩 hit ⇔ data-cause bad*`, s.skull !== null && (s.skull === 'hit') === /^bad/.test(s.cause ?? ''), `chip ${s.skull} · cause ${s.cause} · "${s.l1?.text}"`)
      check('C', `${tag} 1-5 ${k}: 원인 = ${k === 'tap' ? 'bad' : 'gates'}`, k === 'tap' ? /^bad/.test(s.cause ?? '') : s.cause === 'gates', `${s.cause}`)
      await ctx.close()
    }
  }
}

// ---------- 14(1줄 띠, #299): 360×640 — L2가 없어 유지 n개가 L1 꼬리. 꼬리는 잘림 0·판 안, 앞 문장 말줄임은 보고(INFO) ----------
{
  const tag = V360.name
  const { ctx, page } = await open(V360, '/play/1-3')
  await drag(page, 9, 9, 9, 12)
  await run(page)
  const ms = await until(page, isFail, 100, 30_000)
  await page.clock.runFor(300)
  const f = await snap(page)
  check('14', `${tag} 1-3 실패 도달·판 1줄`, ms >= 0 && (await page.locator('.sl-sp-plate').getAttribute('data-lines')) === '1', `${ms}ms`)
  await retryCheck(page, tag, f.l1?.text ?? '', true)
  const m = await page.evaluate(() => {
    const plate = document.querySelector('.sl-sp-plate') as HTMLElement
    const l1 = plate.querySelector('.sl-sp-l1') as HTMLElement
    const head = l1.querySelector('span:not(.sl-sp-kept)') as HTMLElement | null
    const kept = l1.querySelector('.sl-sp-kept') as HTMLElement | null
    const pr = plate.getBoundingClientRect()
    const kr = kept?.getBoundingClientRect()
    return {
      lines: plate.getAttribute('data-lines'),
      kept: kept ? { sw: kept.scrollWidth, cw: kept.clientWidth, left: kr!.left, right: kr!.right, plateRight: pr.right, vis: kept.checkVisibility?.({ visibilityProperty: true }) !== false } : null,
      head: head ? { sw: head.scrollWidth, cw: head.clientWidth } : null,
      l1: { sw: l1.scrollWidth, cw: l1.clientWidth, sh: l1.scrollHeight, ch: l1.clientHeight },
    }
  })
  check('14', `${tag} Retry 뒤 꼬리 "· ${KEEP}" 잘림 0·판 안·보임`, !!m.kept && m.kept.vis && m.kept.sw <= m.kept.cw + 1 && m.kept.right <= m.kept.plateRight + 0.5, JSON.stringify(m.kept))
  check('14', `${tag} Retry 뒤 L1 줄 넘침 0(꼬리 붙은 줄 자체)`, m.l1.sw <= m.l1.cw + 1 && m.l1.sh <= m.l1.ch + 1, `${m.l1.sw}/${m.l1.cw} ${m.l1.sh}/${m.l1.ch}`)
  console.log(`INFO [14] ${tag} 앞 문장(Last run) 실측/칸 ${m.head?.sw}/${m.head?.cw}${m.head && m.head.sw > m.head.cw + 1 ? ' — 말줄임(꼬리 우선, 판정 밖)' : ''}`)
  // 첫 손대기(Undo)면 유지 n개는 사라지고 Last run은 남는다(SpillPlayer kept — 같은 시도·같은 수일 때만)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await page.clock.runFor(300)
  const u = await snap(page)
  const ut = (u.l1?.text ?? '').replace(/\s+/g, ' ')
  check('14', `${tag} Undo 뒤 꼬리 사라짐·Last run은 남음`, ut.startsWith('Last run: ') && !/kept/.test(ut), `"${ut}"`)
  await nextRunCheck(page, tag)
  await ctx.close()
}

// ---------- 12: 가장 좁은 판(375×667)·1440 레벨 카드 판(#227 PR3, 옛 inline)에 모든 판의 원인 문장을 넣어 잘림 0 ----------
{
  const lines = new Map<string, { l1: string; last: string; l2: string }>()
  for (const def of LEVELS as LevelDef[]) for (const c of causeSamples(def)) lines.set(c.text, { l1: c.text, last: lastRunText(c.text), l2: c.watch })
  const all = [...lines.values()]
  for (const view of [VIEWS[1], VIEWS[3]]) {
    const { ctx, page } = await open(view, '/play/1-3')
    const bad = await page.evaluate((all: { l1: string; last: string; l2: string }[]) => {
      const l1 = document.querySelector('.sl-sp-plate .sl-sp-l1') as HTMLElement
      const l2 = (document.querySelector('.sl-sp-plate[data-lines="2"] .sl-sp-l2, .sl-sp-plate[data-lines="card"] .sl-sp-l2') ?? document.querySelector('.sl-sp-aside .sl-sp-l2')) as HTMLElement
      const icon = '<svg class="sl-sp-msg-i" width="16" height="16" aria-hidden="true"></svg>'
      const over = (e: HTMLElement) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1
      const out: string[] = []
      for (const s of all) {
        l1.removeAttribute('data-off')
        l1.setAttribute('data-tone', 'fail')
        l1.innerHTML = `${icon}<span>${s.l1}</span>`
        if (over(l1)) out.push(`L1 "${s.l1}" ${l1.scrollWidth}/${l1.clientWidth}`)
        l1.setAttribute('data-tone', 'last')
        l1.innerHTML = `<span>${s.last}</span>`
        if (over(l1)) out.push(`Last "${s.last}" ${l1.scrollWidth}/${l1.clientWidth}`)
        if (l2) {
          l2.removeAttribute('data-off')
          l2.innerHTML = `<span>${s.l2}</span>`
          if (over(l2)) out.push(`L2 "${s.l2}" ${l2.scrollWidth}/${l2.clientWidth}`)
        }
      }
      return out
    }, all)
    check('12', `${view.name} 모든 판 원인 문장 ${all.length}개(L1·Last run·L2) 잘림 0`, bad.length === 0, bad.slice(0, 6).join(', '))
    await ctx.close()
  }
}

// ---------- 15: 실패 화면 Hint(pull 판) ----------
{
  const pull = MID ? level(MID) : (LEVELS as LevelDef[]).find((l) => isPull(l))
  if (!pull) console.log('SKIP [15] 이 빌드에 pull(mid 이상) 판이 없다 — --mid <id> 임시 빌드나 2-8 머지 뒤 자동')
  else if (MID && pull.id !== '1-3') console.log('SKIP [15] --mid는 1-3만 지원(왼쪽 마개 오답 런)')
  else {
    for (const view of VIEWS) {
      const { ctx, page } = await open(view, `/play/${pull.id}`)
      const failOnce = async () => {
        if (pull.id === '1-3') await drag(page, 9, 9, 9, 12)
        await run(page)
        await until(page, isFail, 250, 60_000)
        await page.clock.runFor(300)
      }
      await failOnce()
      const s1 = await snap(page)
      check('15', `${view.name} ${pull.id} 실패 1회: Hint 없음`, !s1.buttons.some((b: { name: string }) => /^Show hint/.test(b.name)), s1.buttons.map((b: { name: string }) => b.name).join(','))
      await run(page) // Retry
      await until(page, `${runLabel} === 'Run'`, 100, 5000)
      await failOnce()
      const s2 = await snap(page)
      const hint = s2.buttons.find((b: { name: string }) => /^Show hint 1/.test(b.name))
      await shot(page, `${view.name}-${pull.id}-fail2-hint`)
      check('15', `${view.name} ${pull.id} 실패 2회: 실패 화면에 Hint`, !!hint, s2.buttons.map((b: { name: string }) => b.name).join(','))
      if (hint) check('15', `${view.name} ${pull.id} 실패 화면 Hint ≥44×44`, hint.w >= 44 - 0.01 && hint.h >= 44 - 0.01, `${Math.round(hint.w)}×${Math.round(hint.h)}`)
      check('15', `${view.name} ${pull.id} 실패 2회: 판 L1·L2 잘림 0(Hint 옆)`, !cut(s2.l1) && !cut(s2.l2), `L1 ${s2.l1?.sw}/${s2.l1?.cw} L2 ${s2.l2?.sw}/${s2.l2?.cw}`)
      if (hint) {
        await page.getByRole('button', { name: /^Show hint 1/ }).click()
        await page.clock.runFor(200)
        const s3 = await snap(page)
        check('15', `${view.name} ${pull.id} 실패 화면에서 연 힌트가 L2에`, !!s3.l2 && s3.l2.text === (pull.hint ?? ''), `"${s3.l2?.text}"`)
      }
      await ctx.close()
    }
  }
}

await browser.close()
srv.close()
const table = Object.entries(by).map(([n, v]) => `[${n}] ${v.ok}/${v.n}`).join('  ')
console.log(`\n단언별: ${table}`)
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ base: BASE, by, results }, null, 2))
console.log(`${results.length - fails.length}/${results.length} OK`)
if (fails.length) {
  console.log('실패:\n' + fails.map((f) => '  - ' + f).join('\n'))
  process.exit(1)
}
