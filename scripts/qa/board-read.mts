#!/usr/bin/env -S npx tsx
/**
 * 보드 판독 측정(#337, D-1210-01) — 회의가 꼽은 '읽기 어려운 지점' 3개를 캡처 + 셀 격자로 잰다. 결정적 틱 캡처(page.clock, 벽시계 대기 0).
 *
 *   # 라이브(/api/** 차단)
 *   npx tsx scripts/qa/board-read.mts --base https://sandlab.app --query ref=qa --label live --sha <배포 SHA> --json live.json
 *   # 로컬 빌드(out/ 정적 서버, /api 404) — 같은 빌드의 플래그 끔/켬은 --query(런타임 플래그) 또는 --style 라벨로 두 번 돌린다
 *   pnpm run build:prod && npx tsx scripts/qa/board-read.mts --out out --label off --json off.json
 *   npx tsx scripts/qa/board-read.mts --out out --query <플래그> --label on --json on.json
 *   # 비교 표(같은 장면 × 지표, 켬 − 끔)
 *   npx tsx scripts/qa/board-read.mts --compare off.json on.json
 *
 * 옵션: --views 390,1366  --repeat N(같은 빌드 N회, 지표 흔들림 ≤5% 아니면 exit 1)  --shots <dir>(보드 PNG 저장)  --style <라벨>
 *
 * 장면(공개 판만) × 뷰(390×844 DPR2, 1366×768 DPR1)
 * - 1-3 준비 ①: 갈색 픽셀 비율(brownPxShare), 빈 칸·흙 칸 비율(격자), 빈 칸·흙 칸 L*와 ΔE(흙으로 읽히는 정도)
 * - 1-3 Run ③: dev 설치 수(마개 둘) → Run → 192틱(3200ms 시계). 물 픽셀 8-연결 성분, 2셀 이하 비율, 최대 성분 비율 + 같은 틱 셀 격자(4-연결)
 * - 2-5 준비·실패 ②: 해골 냄비 윤곽 ΔL*(바깥·안쪽)·CSS 크기, 실패 화면(실패 + 500ms, 섬광 뒤) 상자 안 물(픽셀·격자)
 * - 1-3 왼쪽 마개만 실패 ②: 끝 프레임(실패 + 10000ms)에 물줄기가 지나간 빈 자리가 준비 화면과 달라 보이는 비율(흔적)
 * 출력 JSON 하나: meta(boardStyle·SHA·틱·뷰·차단 수) + scenes(뷰/장면 → 지표) + grid(셀 격자 장면) + repeat.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { serve } from './lib/server.mjs'
import { decodePng, type Rgba } from './board-crop/png'
import { M } from '../../src/lib/spill/sim/materials'
import {
  cellSamples, compareRows, deltaE76, fragmentation, isBrownPx, isWaterPx, markerContrast, medianLab, pxShare, spread, trace, waterAgreement,
  type MetricTable, type Rect,
} from './board-read/metrics'
import { GH, GW, LEFT_PLUG_ONLY, SMALL_MAX_CELLS, devMoves, failGrid, fallingCells, gridReport, readyCells, readyGrid, runGrid, traceCells, waterInRect } from './board-read/grid'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)

/** 1-3 Run 측정 틱(회의 셀 격자 측정과 같은 틱) → 시계 ms(60틱/초) */
const RUN_TICK = 192
const RUN_MS = (RUN_TICK * 1000) / 60
/** 끝 프레임 = 실패 + 10초(회의 캡처의 끝 프레임과 같은 쯤). 실패하면 시뮬은 멈춘다(잔광 시뮬은 성공 때만) */
const END_MS = 10_000
/** 실패 화면 = 실패 + 500ms(실패 섬광 90ms가 걷힌 뒤) */
const FAIL_SETTLE_MS = 500
/** 표식 띠·고리(CSS px) */
const BAND_CSS = 3, RING_CSS = 6, DE_MIN = 12
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/

interface View { name: string; viewport: { width: number; height: number }; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean }
const ALL_VIEWS: View[] = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
]

const r4 = (v: number) => Math.round(v * 1e4) / 1e4
const round = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r4(v)]))

// ---------- 비교 모드 ----------
if (argv.includes('--compare')) {
  const [a, b] = argv.slice(argv.indexOf('--compare') + 1)
  const A = JSON.parse(readFileSync(a, 'utf8')), B = JSON.parse(readFileSync(b, 'utf8'))
  const tag = (x: { meta: { label: string; boardStyle: string; sha: string } }) => `${x.meta.label} (boardStyle ${x.meta.boardStyle}, sha ${x.meta.sha})`
  console.log(`끔: ${tag(A)}\n켬: ${tag(B)}`)
  if (A.meta.sha !== B.meta.sha) console.log(`주의: SHA가 다르다 — 같은 빌드의 플래그 끔/켬 비교가 아니다`)
  console.log('\n| 장면 | 지표 | 끔 | 켬 | 켬 − 끔 |\n|---|---|---:|---:|---:|')
  const f = (v: number | null) => (v === null ? '' : String(r4(v)))
  for (const r of compareRows(A.scenes as MetricTable, B.scenes as MetricTable)) console.log(`| ${r.scene} | ${r.metric} | ${f(r.off)} | ${f(r.on)} | ${f(r.delta)} |`)
  process.exit(0)
}

// ---------- 측정 모드 ----------
const BASE_ARG = opt('--base', '')
const OUT = resolve(ROOT, opt('--out', 'out'))
const QUERY = opt('--query', BASE_ARG ? 'ref=qa' : '')
const LABEL = opt('--label', BASE_ARG ? 'live' : 'local')
const JSON_OUT = opt('--json', '')
const SHOTS = opt('--shots', '')
const REPEAT = Math.max(1, Number(opt('--repeat', '1')))
const VIEWS = ALL_VIEWS.filter((v) => opt('--views', '390,1366').split(',').includes(v.name))
const git = (...a: string[]) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim() } catch { return 'unknown' } }
const SHA = opt('--sha', BASE_ARG ? 'unknown' : git('rev-parse', '--short', 'HEAD'))
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

const srv = BASE_ARG ? null : await serve(OUT, 0, { api: 'none' })
const BASE: string = BASE_ARG || srv.base
const browser = await launch()
let blocked = 0
console.log(`base ${BASE}${QUERY ? `?${QUERY}` : ''} · label ${LABEL} · sha ${SHA} · views ${VIEWS.map((v) => v.name)} · repeat ${REPEAT}`)

const T0 = Date.parse('2026-12-10T00:00:00Z')
const PAUSE_AFTER_MS = 60_000
async function open(view: View, id: string) {
  const { name: _n, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => { blocked++; return r.abort() })
  await ctx.addInitScript({ content: 'window.__name = (f) => f' }) // tsx keepNames
  await ctx.addInitScript(() => { try { localStorage.setItem('spill.v1.sound', '0') } catch {} })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date(T0) })
  await page.goto(`${BASE}/play/${id}${QUERY ? `?${QUERY}` : ''}`, { waitUntil: 'load', timeout: 60_000 })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]', { timeout: 60_000 })
  // 시계를 고정 시각(설치 + 60초)에 멈춘다 — 이후 시간은 runFor로만 흐른다. 멈춘 시각이 로딩 속도와 무관해야 애니메이션 위상(점선 등)도 회차마다 같다
  const now: number = await page.evaluate(() => Date.now())
  if (now >= T0 + PAUSE_AFTER_MS) throw new Error(`로딩이 ${PAUSE_AFTER_MS}ms를 넘었다 — 고정 시각에 멈출 수 없다`)
  await page.clock.pauseAt(new Date(T0 + PAUSE_AFTER_MS))
  await page.clock.runFor(3000)
  return { ctx, page }
}
/** 보드(첫 캔버스) 영역 캡처 → RGBA. 흔들림·확대 transform이 걸려도 지금 상자를 다시 잰다 */
async function board(page: any, view: View, name: string): Promise<Rgba> {
  const bb = await page.locator('[data-spill-board] canvas').first().boundingBox()
  const buf: Buffer = await page.screenshot({ clip: bb })
  if (SHOTS) writeFileSync(join(SHOTS, `${LABEL}-${view.name}-${name}.png`), buf)
  return decodePng(buf)
}
async function drag(page: any, tx: number, ty: number, tx2: number, ty2: number) {
  const q = await page.locator('[data-spill-board] canvas').last().boundingBox()
  const at = (x: number, y: number) => [q.x + ((x + 0.5) / 40) * q.width, q.y + ((y + 0.5) / 60) * q.height]
  const [ax, ay] = at(tx, ty), [bx, by] = at(tx2, ty2)
  await page.mouse.move(ax, ay)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
  await page.mouse.up()
  await page.clock.runFor(300)
}
const canvasCount = (page: any): Promise<number> => page.evaluate(() => document.querySelectorAll('[data-spill-board] canvas').length)
const cellRectPx = (img: Rgba, r: Rect): Rect => {
  const sx = img.width / GW, sy = img.height / GH
  return { x0: Math.round(r.x0 * sx), y0: Math.round(r.y0 * sy), x1: Math.round(r.x1 * sx), y1: Math.round(r.y1 * sy) }
}

// 셀 격자(시뮬)는 뷰·회차와 무관하게 한 번
const G = {
  ready13: readyGrid('1-3'),
  run13: runGrid('1-3', devMoves('1-3'), RUN_TICK),
  fail25: failGrid('2-5', []),
  split13: failGrid('1-3', LEFT_PLUG_ONLY),
}
const trace13 = traceCells(G.split13.path, G.ready13.mat, G.split13.mat)
const isFail = () => document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'
/** 판이 실패 상태가 될 때까지 시계를 step ms씩 민다. 걸린 시계 ms(못 찾으면 −1) */
async function untilFail(page: any, step: number, max = 60_000): Promise<number> {
  for (let t = 0; t <= max; t += step) {
    if (await page.evaluate(isFail)) return t
    await page.clock.runFor(step)
  }
  return -1
}
let boardStyleSeen = ''

async function measureOnce(): Promise<MetricTable> {
  const out: MetricTable = {}
  for (const view of VIEWS) {
    const dpr = view.deviceScaleFactor
    // ① 1-3 준비
    {
      const { ctx, page } = await open(view, '1-3')
      const n = await canvasCount(page)
      boardStyleSeen = n >= 4 ? 'v2' : `v1|classic(${n} canvas)`
      const img = await board(page, view, '1-3-ready')
      const empty = cellSamples(img, G.ready13.mat, GW, GH, M.empty, true), dirt = cellSamples(img, G.ready13.mat, GW, GH, M.dirt, true)
      const e = medianLab(empty), d = medianLab(dirt)
      out[`${view.name}/1-3-ready`] = round({
        brownPxShare: pxShare(img, { x0: 0, y0: 0, x1: img.width, y1: img.height }, isBrownPx),
        ...readyCells(G.ready13.mat),
        emptyL: e[0], dirtL: d[0], emptyDirtDL: Math.abs(e[0] - d[0]), emptyDirtDE: deltaE76(e, d),
        emptyWarmShare: empty.length ? empty.filter((l) => l[1] > 0 && l[2] > 0).length / empty.length : 0,
        cellPx: img.width / GW,
      })
      // ③ 1-3 Run(같은 페이지에서 이어서)
      for (const m of devMoves('1-3')) await drag(page, m.tx, m.ty, m.tx2, m.ty2)
      await page.locator('[data-spill-run]').click()
      await page.clock.runFor(RUN_MS)
      const run = await board(page, view, `1-3-run-t${RUN_TICK}`)
      const cp = run.width / GW
      // 낙하 구간(마개 아래 ~ 냄비 방 위, 타일 13~46행) 물 픽셀 8-연결 성분
      const y0 = Math.round(52 * (run.height / GH)), y1 = Math.round(184 * (run.height / GH))
      const msk = new Uint8Array(run.width * (y1 - y0))
      for (let y = y0; y < y1; y++) for (let x = 0; x < run.width; x++) {
        const o = (y * run.width + x) * 4
        msk[(y - y0) * run.width + x] = isWaterPx(run.data[o], run.data[o + 1], run.data[o + 2]) ? 1 : 0
      }
      const fr = fragmentation(msk, run.width, y1 - y0, { conn: 8, smallMax: SMALL_MAX_CELLS * cp * cp })
      const ag = waterAgreement(run, G.run13.mat, GW, GH, M.water)
      out[`${view.name}/1-3-run`] = round({
        pxFallPx: fr.cells, pxFallComps: fr.comps, pxFallSmallShare: fr.smallShare, pxFallLargestShare: fr.largestShare,
        ...fallingCells(G.run13.mat),
        pxWaterRecall: ag.recall, pxWaterPrecision: ag.precision,
      })
      await ctx.close()
    }
    // ② 2-5 준비 → 수 없이 Run → 실패 → 끝 프레임
    {
      const { ctx, page } = await open(view, '2-5')
      const hz = G.fail25.hazards[0]
      const mk = (img: Rgba) => markerContrast(img, cellRectPx(img, hz), { band: BAND_CSS * dpr, ring: RING_CSS * dpr, deMin: DE_MIN, dpr })
      const ready = await board(page, view, '2-5-ready')
      const m0 = mk(ready)
      await page.locator('[data-spill-run]').click()
      const failMs = await untilFail(page, 17)
      // 실패 섬광(90ms)이 걷힌 뒤 — 실패하면 시뮬이 멈추므로 물 위치는 실패 순간 그대로다
      await page.clock.runFor(FAIL_SETTLE_MS)
      const fail = await board(page, view, '2-5-fail')
      const m1 = mk(fail)
      const inner = (img: Rgba) => { const r = cellRectPx(img, hz), b = BAND_CSS * dpr; return { x0: r.x0 + b, y0: r.y0 + b, x1: r.x1 - b, y1: r.y1 - b } }
      out[`${view.name}/2-5-fail`] = round({
        readyMarkerDLOut: m0.dLOut, readyMarkerDLIn: m0.dLIn, readyMarkerDE: m0.dE, readyMarkerCssW: m0.cssW, readyMarkerCssH: m0.cssH,
        failMarkerDLOut: m1.dLOut, failMarkerDLIn: m1.dLIn, failMarkerDE: m1.dE,
        failMs, gridFailTick: G.fail25.failTick,
        skullWaterPxShare: pxShare(fail, inner(fail), isWaterPx), skullWaterCellShare: waterInRect(G.fail25.mat, hz),
      })
      await ctx.close()
    }
    // ② 1-3 왼쪽 마개만 → 실패('Watch where the stream splits') → 끝 프레임(실패 + END_MS): 물줄기가 지나간 빈 자리가 준비 화면과 달라 보이는가
    {
      const { ctx, page } = await open(view, '1-3')
      const ready = await board(page, view, '1-3-split-ready')
      for (const m of LEFT_PLUG_ONLY) await drag(page, m.tx, m.ty, m.tx2, m.ty2)
      await page.locator('[data-spill-run]').click()
      const failMs = await untilFail(page, 50)
      await page.clock.runFor(END_MS)
      const end = await board(page, view, '1-3-split-end')
      out[`${view.name}/1-3-split`] = round({
        failMs, gridFailTick: G.split13.failTick,
        traceAtEnd: trace(end, ready, trace13, GW, GH, DE_MIN),
        traceCells: trace13.reduce((a, b) => a + b, 0),
      })
      await ctx.close()
    }
  }
  return out
}

const runs: MetricTable[] = []
for (let k = 0; k < REPEAT; k++) {
  runs.push(await measureOnce())
  console.log(`회차 ${k + 1}/${REPEAT} 완료`)
}
await browser.close()
srv?.close?.()

// 반복 흔들림: 상대 폭 ≤ 5% 또는 절대 폭 ≤ 0.005(0 근처 비율)
const repeat: { metric: string; spread: number; range: number; ok: boolean }[] = []
if (REPEAT > 1) for (const scene of Object.keys(runs[0])) for (const m of Object.keys(runs[0][scene])) {
  const xs = runs.map((r) => r[scene][m])
  const range = Math.max(...xs) - Math.min(...xs)
  const s = spread(xs)
  repeat.push({ metric: `${scene}.${m}`, spread: r4(s), range: r4(range), ok: s <= 0.05 || range <= 0.005 })
}
const scenes = runs[0]
const result = {
  meta: {
    card: '#337', label: LABEL, boardStyle: opt('--style', boardStyleSeen), inferredStyle: boardStyleSeen, sha: SHA,
    renderCommit: git('log', '-1', '--format=%h', SHA === 'unknown' ? 'HEAD' : SHA, '--', 'src/lib/spill/render', 'src/components/spill', 'src/ui-next/spill'),
    base: BASE_ARG || `local:${OUT}`, query: QUERY, views: VIEWS.map((v) => `${v.viewport.width}x${v.viewport.height}@${v.deviceScaleFactor}`),
    ticks: { run13: RUN_TICK, runMs: RUN_MS, fail25Grid: G.fail25.failTick, failSettleMs: FAIL_SETTLE_MS, split13Grid: G.split13.failTick, endMs: END_MS },
    hashes: { ready13: G.ready13.hash, run13: G.run13.hash, fail25: G.fail25.hash, split13: G.split13.hash },
    rules: { brown: 'r>g>b, luma<70, r-b>8', water: 'b>r+60, b>g+15, b>120', smallCells: SMALL_MAX_CELLS, marker: `band ${BAND_CSS}css ring ${RING_CSS}css dE>${DE_MIN}`, trace: `경로 ∩ 준비·끝 빈 칸, 준비 화면 대비 ΔE76>${DE_MIN}` },
    blockedRequests: blocked, repeat: REPEAT, at: new Date().toISOString(),
  },
  scenes,
  grid: gridReport(),
  repeat,
}
for (const [k, v] of Object.entries(scenes)) console.log(`${k} ${JSON.stringify(v)}`)
for (const [k, v] of Object.entries(result.grid)) console.log(`${k} ${JSON.stringify(v)}`)
const bad = repeat.filter((r) => !r.ok)
if (REPEAT > 1) console.log(`반복 ${REPEAT}회: 지표 ${repeat.length}개 중 흔들림 >5% ${bad.length}개${bad.length ? ' — ' + bad.map((b) => `${b.metric} ${b.spread}`).join(', ') : ''}`)
if (JSON_OUT) { writeFileSync(JSON_OUT, JSON.stringify(result, null, 2)); console.log(`→ ${JSON_OUT}`) }
if (bad.length) process.exit(1)
