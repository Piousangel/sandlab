#!/usr/bin/env -S npx tsx
/**
 * #297 ㉮′ 2회차 채점용 캡처 세트(카드 #363, D-1210-09) — 같은 SHA의 플래그 끔/켬 빌드에서 같은 장면을 결정적으로 찍는다.
 *
 *   pnpm run build:prod && mv out /tmp/out-off
 *   NEXT_PUBLIC_BOARD_STYLE=v2r2 pnpm run build:prod && mv out /tmp/out-on
 *   npx tsx scripts/qa/board-next/score-set.mts --out /tmp/out-off --label off --style v2   --dir <캡처 폴더>
 *   npx tsx scripts/qa/board-next/score-set.mts --out /tmp/out-on  --label on  --style v2r2 --dir <캡처 폴더>
 *
 * 장면(공개 판만, 2-8 0): 390×844 DPR2 — ① 1-3 준비 ② 1-3 왼쪽 마개만 파고 Run 1.6초(1회차 채점 프레임과 같은 수·시각) ③ 2-5 수 없이 Run → 실패 + 500ms.
 * 참고 1장: 1366×768 — 1-3 Run 1.6초.
 * 시계는 board-read.mts와 같이 고정 시각에 멈추고 runFor로만 흐른다(벽시계 대기 0). 같은 빌드를 --repeat N회 찍어 바이트가 같아야 통과(exit 1).
 * 지형 캔버스 `data-board-style`이 --style과 다르면 exit 1(끔/켬 빌드를 바꿔 찍는 실수 방지). 결과: PNG + `<label>.json`(sha256·SHA·스타일).
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { ROOT, launch } from '../lib/deps.mjs'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { serve } from '../lib/server.mjs'
import { LEFT_PLUG_ONLY } from '../board-read/grid'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const LABEL = opt('--label', 'local')
const STYLE = opt('--style', '')
const DIR = resolve(opt('--dir', 'score-set'))
const REPEAT = Math.max(1, Number(opt('--repeat', '2')))
if (!STYLE) throw new Error('--style <v2|v2r2> 필요(지형 캔버스 data-board-style과 대조)')
mkdirSync(DIR, { recursive: true })
const git = (...a: string[]) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim() } catch { return 'unknown' } }
const SHA = opt('--sha', git('rev-parse', 'HEAD'))

const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
const V390 = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const V1366 = { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }
const T0 = Date.parse('2026-12-10T00:00:00Z')
const RUN_MS = 1600
const FAIL_SETTLE_MS = 500

const srv = await serve(OUT, 0, { api: 'none' })
const browser = await launch()
let blocked = 0

async function open(view: object, id: string) {
  const ctx = await browser.newContext(view)
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => { blocked++; return r.abort() })
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => { try { localStorage.setItem('spill.v1.sound', '0') } catch {} })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date(T0) })
  await page.goto(`${srv.base}/play/${id}`, { waitUntil: 'load', timeout: 60_000 })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]', { timeout: 60_000 })
  if ((await page.evaluate(() => Date.now())) >= T0 + 60_000) throw new Error('로딩 60초 초과 — 고정 시각에 멈출 수 없다')
  await page.clock.pauseAt(new Date(T0 + 60_000))
  await page.clock.runFor(3000)
  const seen: string | null = await page.evaluate(() => document.querySelector('[data-spill-terrain]')?.getAttribute('data-board-style') ?? null)
  if (seen !== STYLE) throw new Error(`data-board-style ${seen} ≠ --style ${STYLE} (${id}) — 다른 빌드를 찍고 있다`)
  return { ctx, page }
}
async function shot(page: any): Promise<Buffer> {
  const bb = await page.locator('[data-spill-board] canvas').first().boundingBox()
  return page.screenshot({ clip: bb, animations: 'disabled' })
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
const isFail = () => document.querySelector('.sl-sp-plate')?.getAttribute('data-state') === 'fail'

async function captureOnce(): Promise<Record<string, Buffer>> {
  const out: Record<string, Buffer> = {}
  {
    const { ctx, page } = await open(V390, '1-3')
    out['390-1-3-ready'] = await shot(page)
    for (const m of LEFT_PLUG_ONLY) await drag(page, m.tx, m.ty, m.tx2, m.ty2)
    await page.locator('[data-spill-run]').click()
    await page.clock.runFor(RUN_MS)
    out['390-1-3-run-1600ms'] = await shot(page)
    await ctx.close()
  }
  {
    const { ctx, page } = await open(V390, '2-5')
    await page.locator('[data-spill-run]').click()
    let t = 0
    while (!(await page.evaluate(isFail))) { if ((t += 17) > 60_000) throw new Error('2-5 실패 화면이 60초 안에 안 왔다'); await page.clock.runFor(17) }
    await page.clock.runFor(FAIL_SETTLE_MS)
    out['390-2-5-fail'] = await shot(page)
    await ctx.close()
  }
  {
    const { ctx, page } = await open(V1366, '1-3')
    for (const m of LEFT_PLUG_ONLY) await drag(page, m.tx, m.ty, m.tx2, m.ty2)
    await page.locator('[data-spill-run]').click()
    await page.clock.runFor(RUN_MS)
    out['ref-1366-1-3-run-1600ms'] = await shot(page)
    await ctx.close()
  }
  return out
}

const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex')
const runs: Record<string, Buffer>[] = []
for (let k = 0; k < REPEAT; k++) runs.push(await captureOnce())
await browser.close()
srv.close?.()

const files: Record<string, { file: string; sha256: string; bytes: number; repeatSame: boolean }> = {}
let unstable = 0
for (const [name, buf] of Object.entries(runs[0])) {
  const same = runs.every((r) => r[name].equals(buf))
  if (!same) unstable++
  const file = `${LABEL}-${name}.png`
  writeFileSync(join(DIR, file), buf)
  files[name] = { file, sha256: sha256(buf), bytes: buf.length, repeatSame: same }
}
const meta = { card: '#363', decision: 'D-1210-09', label: LABEL, boardStyle: STYLE, sha: SHA, build: OUT, repeat: REPEAT, blocked, clock: { t0: new Date(T0).toISOString(), runMs: RUN_MS, failSettleMs: FAIL_SETTLE_MS }, moves13: LEFT_PLUG_ONLY, files }
writeFileSync(join(DIR, `${LABEL}.json`), JSON.stringify(meta, null, 2) + '\n')
for (const f of Object.values(files)) console.log(`${f.sha256}  ${f.file}${f.repeatSame ? '' : '  (반복 불일치)'}`)
if (unstable) { console.error(`반복 ${REPEAT}회 중 바이트가 다른 장면 ${unstable}개 — 봉인 불가`); process.exit(1) }
