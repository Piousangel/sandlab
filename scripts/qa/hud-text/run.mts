#!/usr/bin/env -S npx tsx
/**
 * PR4 글자 선검사(#355, D-1210-08) — 9장면 × {목표 수량 · 피할 것 · Par} = 27칸. 사람 5초 판독(#316) 앞의 기계 관문.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/hud-text/run.mts [--head out] [--base <dir>] [--json r.json] [--shots <dir>] [--mutate <kind>]
 *
 * 장면(judge.ts SCENES × WIDTHS): 1-8 준비 첫 화면 · 1-5 Retry 뒤 · 2-5 Run 결정 틱 × 390(DPR2 모바일)·900·1366(×768).
 *  - 준비: 로드 뒤 page.clock 3000ms.
 *  - Retry 뒤: 수 없이 Run → 실패 → Retry(같은 버튼) → 준비로 돌아온 화면.
 *  - Run 결정 틱: 수 없이 Run → page.clock RUN_MS(800ms) 고정 — 판이 아직 run인 틱(수 없는 2-5는 약 1.4~1.6초에 실패로 끝난다).
 *    판 상태가 run이 아니면 장면을 만들지 못한 것으로 보고 멈춘다(실패 화면을 Run 장면으로 재지 않는다).
 * 칸 판정(judge.ts): 정답(레벨 데이터에서 만든 정답표, sha256 봉인) 글자가 HUD(.sl-sp-main) 안에 '그려져' 있고(픽셀 잉크 — clip·opacity·
 * visibility·뷰 밖·가림·말줄임이면 잉크 0), 낱말마다 ≥12px, 픽셀 대비 ≥4.5(≥24px 3.0). 수량은 fill 목표 전부가 PASS여야 칸 PASS.
 * 옆 노트(aside)·aria-label은 보지 않는다. 2-8·2-9 판은 쓰지 않는다.
 *
 * --base <dir>: 같은 회차에 기준 빌드도 잰다(기록만 — exit는 head로). --shots: 장면마다 뷰포트 PNG(사람 판독 입력과 같은 화면).
 * --mutate clip|visibility|opacity|offscreen|small|aria: 정답이 맞은 HUD 요소를 그 방식으로 숨긴다 → 27칸 전부 FAIL이어야 정상(오답 검사).
 * exit: 보통은 head FAIL 칸이 있으면 1. --mutate면 PASS 칸이 하나라도 있으면 1.
 * 같은 빌드를 두 번 돌리면 JSON이 같다(시각 필드 at 제외).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from '../lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from '../lib/server.mjs'
import { LEVELS } from '../../../src/lib/spill/levels'
import type { LevelDef } from '../../../src/lib/spill/level/define'
import { answerKey, CELLS, keyHash, SCENES, SEAL, WIDTHS, type CellKey, type Verdict } from './judge'
import { measure, mutate } from './probe'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const HEAD = resolve(ROOT, opt('--head', 'out'))
const BASE = opt('--base', '')
const JSON_OUT = opt('--json', '')
const SHOTS = opt('--shots', '')
const MUTATE = opt('--mutate', '')
const SCOPE = '.sl-sp-main'
const RUN_MS = 800
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

const VIEW: Record<number, { viewport: { width: number; height: number }; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean }> = {
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  900: { viewport: { width: 900, height: 768 }, deviceScaleFactor: 1 },
  1366: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
}

const key = answerKey(LEVELS as LevelDef[])
const hash = keyHash(key)
console.log(`정답표 sha256 ${hash} ${hash === SEAL ? '(봉인과 같음)' : `≠ 봉인 ${SEAL} — 정답표가 바뀌었다`}`)
for (const k of key) console.log(`  ${k.id} ${k.name}: 수량 ${k.cells.qty.map((w) => w.label).join('·')} / 피할 것 ${k.cells.avoid.map((w) => w.label).join('·')} / ${k.cells.par.map((w) => w.label).join('·')}`)

interface CellOut { ok: boolean; items: (Verdict & { want: string; candidates: number })[] }
interface SceneOut { id: string; state: string; width: number; plate: string | null; run: string | null; cells: Record<CellKey, CellOut> }

const isFail = `document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'`
const runLabel = `document.querySelector('[data-spill-run]')?.innerText.trim()`
async function until(page: any, fn: string, step = 250, max = 60_000) {
  for (let t = 0; t <= max; t += step) {
    if (await page.evaluate(fn)) return t
    await page.clock.runFor(step)
  }
  return -1
}

async function scene(browser: any, base: string, id: string, state: string, width: number, tag: string): Promise<SceneOut> {
  const ctx = await browser.newContext(VIEW[width])
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date('2026-12-03T00:00:00Z') })
  await page.goto(`${base}/play/${id}`, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.evaluate(() => document.fonts.ready)
  // 시계를 멈춘다: install만 하면 가짜 시간도 실제로 흘러(rAF 루프 = 시뮬) 기다림·캡처 시간만큼 판이 더 돈다 — 2회 결과가 달랐다.
  // 이 뒤로 시뮬은 runFor로만 나아간다(React 커밋·CSS 전환은 실제 시간이라 아래 600ms 기다림으로 끝낸다)
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  await page.clock.runFor(3000)
  const run = () => page.locator('[data-spill-run]').click()
  if (state === 'retry') {
    await run()
    if ((await until(page, isFail)) < 0) throw new Error(`${id} ${width}: 실패 화면에 닿지 않았다`)
    await page.clock.runFor(300)
    await run() // 실패 화면 주 버튼 = Retry
    if ((await until(page, `${runLabel} === 'Run'`, 100, 5000)) < 0) throw new Error(`${id} ${width}: Retry 뒤 준비로 돌아오지 않았다`)
    await page.clock.runFor(300)
  } else if (state === 'run') {
    await run()
    await page.clock.runFor(RUN_MS)
    const st = await page.evaluate(() => document.querySelector('.sl-sp-plate')?.getAttribute('data-state'))
    if (st !== 'run') throw new Error(`${id} ${width}: Run ${RUN_MS}ms 뒤 판이 run이 아니다(${st}) — RUN_MS를 다시 정한다`)
  }
  // 글자 나타남(opacity 전환)은 page.clock 밖 실제 시간으로 돈다 — 끝나게 기다린다
  await page.waitForTimeout(600)
  const facts = await page.evaluate(() => ({
    plate: document.querySelector('.sl-sp-plate')?.getAttribute('data-state') ?? null,
    run: (document.querySelector('[data-spill-run]') as HTMLElement | null)?.innerText.trim() ?? null,
  }))
  const k = key.find((e) => e.id === id)!
  const wants = CELLS.flatMap((c) => k.cells[c].map((w) => ({ c, w })))
  if (MUTATE) await mutate(page, SCOPE, wants.map((x) => x.w), MUTATE)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${tag}-${id}-${state}-${width}.png`, animations: 'disabled', caret: 'hide' })
  const res = await measure(page, SCOPE, wants.map((x) => x.w))
  await ctx.close()
  const cells = {} as Record<CellKey, CellOut>
  for (const c of CELLS) {
    const items = res.filter((_, i) => wants[i].c === c).map((r) => ({ want: r.want.label, candidates: r.candidates, ...r.verdict }))
    cells[c] = { ok: items.every((v) => v.ok), items }
  }
  return { id, state, width, plate: facts.plate, run: facts.run, cells }
}

const browser = await launch(['--disable-gpu-rasterization'])
async function build(dir: string, tag: string) {
  const srv = await serve(dir, 0, { api: 'none' })
  const out: SceneOut[] = []
  for (const s of SCENES) for (const w of WIDTHS) out.push(await scene(browser, srv.base, s.id, s.state, w, tag))
  srv.close?.()
  return out
}
const head = await build(HEAD, 'head')
const base = BASE ? await build(resolve(ROOT, BASE), 'base') : null
await browser.close()

const NAME: Record<CellKey, string> = { qty: '수량', avoid: '피할 것', par: 'Par' }
function report(tag: string, rows: SceneOut[]) {
  const n = rows.length * CELLS.length
  const pass = rows.reduce((a, r) => a + CELLS.filter((c) => r.cells[c].ok).length, 0)
  console.log(`\n[${tag}] ${pass}/${n} PASS${MUTATE ? ` [mutate ${MUTATE}]` : ''}`)
  for (const r of rows) {
    const line = CELLS.map((c) => `${NAME[c]} ${r.cells[c].ok ? 'PASS' : 'FAIL'}`).join(' · ')
    console.log(`  ${String(r.width).padStart(4)} ${r.id} ${r.state.padEnd(5)} (판 ${r.plate}, 버튼 ${r.run}): ${line}`)
    for (const c of CELLS)
      for (const v of r.cells[c].items)
        if (!v.ok) console.log(`       ✗ ${NAME[c]} '${v.want}': ${v.why.join(' · ')}${v.el ? ` [${v.el}]` : ''}`)
  }
  return { pass, n }
}
const h = report('head', head)
const b = base ? report('base', base) : null
if (JSON_OUT)
  writeFileSync(JSON_OUT, JSON.stringify({ at: new Date().toISOString(), keySha256: hash, seal: SEAL, mutate: MUTATE || null, runMs: RUN_MS, head: { dir: HEAD, ...h, scenes: head }, base: base ? { dir: BASE, ...b, scenes: base } : null }, null, 1))
if (MUTATE) {
  console.log(h.pass === 0 ? `오답 검사 OK — mutate ${MUTATE}: ${h.n}/${h.n} FAIL` : `오답 검사 실패 — mutate ${MUTATE}인데 PASS ${h.pass}칸`)
  process.exit(h.pass === 0 ? 0 : 1)
}
process.exit(h.pass === h.n && hash === SEAL ? 0 : 1)
