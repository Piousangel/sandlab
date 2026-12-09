/**
 * 준비 상태 보드 crop 캡처·비교(카드 #325, D-1209-15). src 변경 0. 기준과 후보를 반드시 이 스크립트 하나로 뜬다(렌더 조건을 같게).
 *
 * 캡처:
 *   npx tsx scripts/qa/board-crop.mts --url https://sandlab-preview.piousangel.workers.dev --level 2-8 \
 *     --out <저장소 밖 폴더> [--viewports 375x667,390x844,1440x900] [--dpr 2] [--run-id 48270561930] [--baseline <기준 JSON>]
 *   - `<url>/play/<level>?ref=qa`를 뷰포트·DPR별로 새 컨텍스트에서 연다. `/api/**`와 분석·광고 요청은 abort한다(호출 수를 JSON에 남긴다).
 *   - 준비 상태 = `[data-spill-run]`이 보이고 `document.fonts.ready`가 끝난 뒤, 보드(`[data-spill-board]`) rect만 PNG로 자른다.
 *   - 시계: Playwright `clock.install`로 Date·타이머를 고정 시각에 묶고 고정 단계만큼만 흘린다(결과 JSON `clock`).
 *   - 출력: <out>/board-<level>-<W>x<H>@<dpr>.png + <out>/board-<level>.json(sha256·rect·브라우저·폰트·시각·run id).
 *   - `--baseline`을 주면 폭마다 sha256 일치 여부와 다른 픽셀 수를 출력하고, 하나라도 다르면 exit 1.
 *
 * 두 파일 비교(브라우저 없음):
 *   npx tsx scripts/qa/board-crop.mts --diff a.png b.png   → 다른 픽셀 수 출력, 0이 아니면 exit 1
 *
 * PNG는 저장소에 커밋하지 않는다(카드 #325: 저장소 밖 보관, sha256만 #289에 기록).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { cropRgba, decodePng, diffPng, encodePng, sha256 } from './board-crop/png.ts'

const argv = process.argv.slice(2)
const arg = (k: string, d?: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)

type Shot = {
  viewport: { width: number; height: number }
  dpr: number
  file: string
  sha256: string
  png: { width: number; height: number }
  rect: { x: number; y: number; width: number; height: number } // CSS px, 문서 기준
  fonts: { status: string; loaded: string[] }
  blocked: { api: number; other: number }
}

function printDiff(label: string, a: Uint8Array, b: Uint8Array) {
  const d = diffPng(a, b)
  const sha = sha256(a) === sha256(b)
  console.log(
    `${label}: sha256 ${sha ? '일치' : '불일치'} · 다른 픽셀 ${d.diffPixels ?? `비교 불가(크기 ${d.sizeA.join('×')} ≠ ${d.sizeB.join('×')})`}` +
      (d.bbox ? ` · 상자 (${d.bbox.x0},${d.bbox.y0})–(${d.bbox.x1},${d.bbox.y1})` : '') +
      ` → ${d.same ? 'diff 0' : 'diff ≠ 0'}`,
  )
  return d.same
}

if (argv.includes('--diff')) {
  const i = argv.indexOf('--diff')
  const [a, b] = [argv[i + 1], argv[i + 2]]
  if (!a || !b) throw new Error('--diff a.png b.png')
  process.exit(printDiff(`${a} ↔ ${b}`, readFileSync(a), readFileSync(b)) ? 0 : 1)
}

const URL_BASE = arg('--url')
const OUT = arg('--out')
if (!URL_BASE || !OUT) throw new Error('--url <base> --out <dir> 가 필요하다')
const LEVEL = arg('--level', '2-8')!
const DPR = Number(arg('--dpr', '2'))
const VIEWPORTS = arg('--viewports', '375x667,390x844,1440x900')!.split(',').map((s) => {
  const [width, height] = s.split('x').map(Number)
  return { width, height }
})
const RUN_ID = arg('--run-id', null as unknown as string) ?? null
const BASELINE = arg('--baseline')
// 시계: 고정 시각(UTC) + 준비 뒤 흘릴 ms. 기준·후보가 같은 값을 쓴다.
const CLOCK_AT = arg('--clock', '2026-12-10T00:00:00Z')!
const SETTLE_MS = Number(arg('--settle', '1500'))

const { launch } = await import('./lib/deps.mjs')
mkdirSync(OUT, { recursive: true })
const browser = await launch()
const browserVersion = browser.version()
const shots: Shot[] = []
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: DPR, isMobile: vp.width < 600, hasTouch: vp.width < 600, reducedMotion: 'reduce' })
  const blocked = { api: 0, other: 0 }
  await ctx.route(/\/api\//, (r) => (blocked.api++, r.abort()))
  await ctx.route(/cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/, (r) => (blocked.other++, r.abort()))
  const page = await ctx.newPage()
  // 시계를 고정 시각에 멈춘 채로 연다(install만 하면 실제 시간만큼 흐른다 → 보드 오버레이 맥동 위상이 매번 달라진다).
  // 준비 판정은 실시간 폴링으로 하고, 그 뒤 가짜 시계를 SETTLE_MS만큼만 흘린다 → rAF 시각이 매 실행 같다.
  const t0 = new Date(CLOCK_AT).getTime()
  await page.clock.install({ time: t0 })
  await page.clock.pauseAt(t0 + 1000)
  const url = new URL(`/play/${LEVEL}`, URL_BASE)
  url.searchParams.set('ref', 'qa')
  await page.goto(url.toString(), { waitUntil: 'load' })
  await page.locator('[data-spill-run]').waitFor({ state: 'visible' })
  await page.locator('[data-spill-board] canvas').first().waitFor({ state: 'visible' })
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return { status: document.fonts.status, loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`).sort() }
  })
  // rAF·타이머도 가짜 시계로 흐른다 — 고정 ms만큼만 흘려 그림을 끝낸다
  await page.clock.runFor(SETTLE_MS)
  const board = page.locator('[data-spill-board]')
  await board.scrollIntoViewIfNeeded()
  const vr = await board.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { left: r.left, top: r.top, sx: scrollX, sy: scrollY, width: r.width, height: r.height }
  })
  const rect = { x: vr.left + vr.sx, y: vr.top + vr.sy, width: vr.width, height: vr.height }
  // 요소 스크린샷은 CSS px로 반올림해 자른다(375에서 x=67.5 → 482px). 뷰포트 한 장을 디바이스 px로 떠서 Node에서 정확히 자른다.
  const full = await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'device' })
  const dev = { x: vr.left * DPR, y: vr.top * DPR, width: vr.width * DPR, height: vr.height * DPR }
  const png = encodePng(cropRgba(decodePng(full), dev))
  const file = `board-${LEVEL}-${vp.width}x${vp.height}@${DPR}.png`
  writeFileSync(join(OUT, file), png)
  const pw = png.readUInt32BE(16), ph = png.readUInt32BE(20)
  shots.push({ viewport: vp, dpr: DPR, file, sha256: sha256(png), png: { width: pw, height: ph }, rect, fonts, blocked })
  console.log(`${vp.width}×${vp.height}@${DPR}: ${pw}×${ph} rect ${JSON.stringify(rect)} sha256 ${sha256(png)} · 폰트 ${fonts.status}(${fonts.loaded.length}) · /api abort ${blocked.api}`)
  await ctx.close()
}
await browser.close()

const report = {
  card: '#325',
  url: URL_BASE,
  level: LEVEL,
  query: '?ref=qa',
  runId: RUN_ID,
  browser: `chromium ${browserVersion}`,
  platform: `${process.platform}-${process.arch}`,
  clock: { installedAt: CLOCK_AT, pausedAt: '+1000ms', settleMs: SETTLE_MS, note: 'Date·performance·타이머·rAF 고정(Playwright clock)' },
  reducedMotion: 'reduce',
  capturedAt: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }) + ' KST',
  shots,
}
const jsonPath = join(OUT, `board-${LEVEL}.json`)
writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n')
console.log(`→ ${jsonPath}`)

if (BASELINE) {
  const base = JSON.parse(readFileSync(BASELINE, 'utf8')) as { shots: Shot[] }
  let ok = true
  for (const s of shots) {
    const b = base.shots.find((x) => x.viewport.width === s.viewport.width && x.viewport.height === s.viewport.height && x.dpr === s.dpr)
    const label = `${s.viewport.width}×${s.viewport.height}@${s.dpr}`
    if (!b) {
      console.log(`${label}: 기준 없음 → diff ≠ 0`)
      ok = false
      continue
    }
    const bf = isAbsolute(b.file) ? b.file : resolve(dirname(BASELINE), b.file)
    if (!existsSync(bf)) {
      const same = b.sha256 === s.sha256
      console.log(`${label}: 기준 PNG 없음 — sha256 ${same ? '일치 → diff 0' : '불일치 → diff ≠ 0(픽셀 수는 기준 PNG가 있어야 센다)'}`)
      ok &&= same
      continue
    }
    ok = printDiff(label, readFileSync(bf), readFileSync(join(OUT, s.file))) && ok
  }
  process.exit(ok ? 0 : 1)
}
