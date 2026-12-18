#!/usr/bin/env -S npx tsx
/**
 * /play 혹평 관문 캡처 세트(카드 #229, D-1203-05·07·09) — 같은 빌드면 같은 8장. 채점 절차는 docs/s1/crit/README.md.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/crit-set.mts --out out --dest <폴더> [--anchors <앵커 폴더>] [--seed <문자열>]
 *   npx tsx scripts/qa/crit-set.mts --out out --det            # 결정성: 8장을 두 번 찍어 raw 픽셀 차이가 모두 0이어야 exit 0
 *   npx tsx scripts/qa/crit-set.mts --out out --det --mutate clock   # 오답 검사: 시계를 멈추지 않으면 빨강(exit 1)이어야 정상
 *   (클라우드 리눅스: QA_CHROMIUM=/opt/pw-browsers/chromium QA_GPU_ARGS="--enable-unsafe-webgpu --use-angle=swiftshader")
 *
 * 장면 8 = 390×844 DPR2(터치) · 1366×768 × ① /play 목록 ② 1-3 첫 화면 ③ 2-5 수 없이 Run 실패 ④ 1-1 클리어(dev 해답 끌기 → Run).
 *   D-1203-09 기준점 측정과 같은 장면이다(카드 본문의 '1-3 오답 실패'는 기준점에서 '2-5 수 없이 Run'으로 바뀌었다 — 기준과 같아야 델타가 된다).
 *   찍는 범위는 뷰포트(플레이어가 보는 첫 화면). 스크롤 아래는 채점 대상이 아니다.
 * 고정: `/api/**`·분석·광고 요청 abort(서버도 /api 404) · page.clock install+pauseAt(시간은 16ms 격자 runFor로만) · CPU 래스터 ·
 *   찍기 직전 유한 CSS 애니메이션을 끝 상태로 굳힘 · 소리 끔. play-chrome-e2e.mts(#280)의 결정성 처리와 같다.
 * 익명화(--dest): 장면·앵커를 seed로 섞어 `<dest>/set/01.png…`에 쓰고, 어느 번호가 무엇인지는 `<dest>/key.json`에만 둔다.
 *   reviewer에게는 set/ 폴더만 준다(key.json·파일 이름에 장면·빌드·sandlab이 드러나지 않게).
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { extname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from './lib/server.mjs'
import { LEVELS } from '../../src/lib/spill/levels'
import type { LevelDef } from '../../src/lib/spill/level/define'

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const DEST = opt('--dest', '')
const ANCHORS = opt('--anchors', '')
const SEED = opt('--seed', 'crit')
const DET = argv.includes('--det')
const MUTATE = opt('--mutate', '')
if (!DET && !DEST) {
  console.error('--dest <폴더> 또는 --det 중 하나가 필요합니다')
  process.exit(2)
}
if (!existsSync(join(OUT, 'play'))) {
  console.error(`빌드가 없습니다: ${OUT}/play — pnpm run build:prod 먼저`)
  process.exit(2)
}

const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
interface View { name: string; viewport: { width: number; height: number }; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean }
export const VIEWS: View[] = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
]
type Scene = 'list' | 'ready-1-3' | 'fail-2-5' | 'clear-1-1'
export const SCENES: Scene[] = ['list', 'ready-1-3', 'fail-2-5', 'clear-1-1']
const level = (id: string) => (LEVELS as LevelDef[]).find((l) => l.id === id)!

const T0 = Date.parse('2026-12-03T00:00:00Z')
const FRAME_MS = 16
const tick = (page: any, ms: number) => (MUTATE === 'clock' ? page.waitForTimeout(ms) : page.clock.runFor(Math.ceil(ms / FRAME_MS) * FRAME_MS))

/** 찍기 직전 유한 CSS 애니메이션·전환을 끝 상태로 굳힌다(play-chrome-e2e snap과 같은 이유, #280) */
async function snap(page: any): Promise<Buffer> {
  // 썸네일 <img> 디코드가 늦으면 목록 장면이 찍을 때마다 달랐다(8b9a7b4 1366 목록 raw 96~144) — 디코드를 기다린 뒤 실시간 한 번 쉰다
  // loading=lazy인 화면 밖 <img>는 decode()가 끝나지 않고, 페이지 setTimeout은 멈춘 시계(page.clock)라 돌지 않는다 —
  // 뷰포트 안 이미지만 기다리고, 상한 2초는 Node 쪽 실시간으로 건다
  const decoded = page.evaluate(() =>
    Promise.all(
      [...document.images]
        .filter((i) => {
          const r = i.getBoundingClientRect()
          return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
        })
        .map((i) => {
          // decoding="async" 썸네일은 첫 래스터 시점에 따라 둥근 모서리가 두 상태로 갈렸다 — 동기 디코드로 바꿔 한 경로로 그린다(그림 자체는 같다)
          i.decoding = 'sync'
          return i.decode().catch(() => {})
        }),
    ).then(() => true),
  )
  await Promise.race([decoded, new Promise((r) => setTimeout(r, 2000))])
  // 디코드 전에 래스터된 타일은 무효화되지 않으면 그 상태로 남는다 — 이미지마다 칠하기를 한 번 무효화해 같은 경로로 다시 그린다
  await page.evaluate(() => {
    for (const i of document.images) i.style.outline = '0 solid transparent'
    void document.body.offsetHeight
    for (const i of document.images) i.style.outline = ''
  })
  await page.waitForTimeout(300)
  await page.evaluate(() => {
    for (const a of document.getAnimations()) {
      const ef = a.effect as KeyframeEffect | null
      if (!ef) continue
      // 무한 애니메이션(목록 첫 판 빛 맥동 등)은 0ms에 세운다 — 합성기 위상에 따라 래스터가 달라지지 않게
      if (ef.getTiming().iterations === Infinity) {
        a.pause()
        a.currentTime = 0
        continue
      }
      a.finish()
      if (!ef.target || ef.pseudoElement) continue
      try {
        a.commitStyles()
        a.cancel()
      } catch {}
    }
  })
  // 첫 스크린숏은 버린다: 썸네일 <img> 둥근 모서리 안티에일리어싱이 첫 래스터에서만 두 상태로 갈렸다(1366 목록 raw 96~774, 최대 채널 25 — #229)
  await page.screenshot({ animations: 'disabled', caret: 'hide' })
  await page.waitForTimeout(200)
  return page.screenshot({ animations: 'disabled', caret: 'hide' })
}

const runLabel = `document.querySelector('[data-spill-run]')?.innerText.trim()`
const clearedJs = `!!document.querySelector('.sl-spill [data-state="clear"]') || ${runLabel} === 'Next' || !!document.querySelector('[role=dialog]')`
async function until(page: any, fn: string, step = 500, max = 120_000) {
  for (let t = 0; t < max; t += step) {
    if (await page.evaluate(fn)) return true
    await tick(page, step)
  }
  return false
}

/** dev 해답의 dig·line을 마우스 끌기로 놓는다(play-chrome-e2e playDev와 같은 방식) */
async function playDev(page: any, def: LevelDef) {
  const q = await page.locator('[data-spill-board] canvas').last().boundingBox()
  const px = (tx: number, ty: number) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
  for (const a of (def.dev ?? []).filter((x) => x[1] === 'dig' || x[1] === 'line')) {
    const [ax, ay] = px(a[2] as number, a[3] as number)
    const [bx, by] = px(a[4] as number, a[5] as number)
    await page.mouse.move(ax, ay)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
    await page.mouse.up()
    await tick(page, 100)
  }
}

const srv = await serve(OUT, 0, { api: 'none' })
const browser = await launch(['--disable-gpu-rasterization'])

async function capture(view: View, scene: Scene): Promise<Buffer> {
  const { name: _n, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  if (MUTATE !== 'clock') {
    await page.clock.install({ time: T0 })
    await page.clock.pauseAt(T0 + 1000)
  }
  try {
    if (scene === 'list') {
      await page.goto(srv.base + '/play', { waitUntil: 'load' })
      await tick(page, 2000)
      return await snap(page)
    }
    const id = scene.slice(-3)
    await page.goto(srv.base + `/play/${id}`, { waitUntil: 'load' })
    await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
    await tick(page, 3000)
    if (scene === 'fail-2-5') {
      await page.locator('[data-spill-run]').click()
      if (!(await until(page, `${runLabel} === 'Retry'`, 500, 90_000))) throw new Error(`${view.name} ${scene}: 실패 도달 못 함`)
      await tick(page, 600)
    }
    if (scene === 'clear-1-1') {
      await playDev(page, level('1-1'))
      await page.locator('[data-spill-run]').click()
      if (!(await until(page, clearedJs, 500, 90_000))) throw new Error(`${view.name} ${scene}: 클리어 도달 못 함`)
      await tick(page, 1500)
    }
    return await snap(page)
  } finally {
    await ctx.close()
  }
}

/** raw 픽셀 차이(PNG 바이트가 아니라 디코드한 RGB) — 빈 페이지 canvas로 푼다(외부 의존 0) */
async function pdiff(x: Buffer, y: Buffer): Promise<{ n: number; size: string }> {
  const ctx = await browser.newContext()
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  const p = await ctx.newPage()
  await p.goto('about:blank')
  const r = await p.evaluate(async ([a, b]: string[]) => {
    const load = async (src: string) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const g = c.getContext('2d')!
      g.drawImage(img, 0, 0)
      return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }
    }
    const A = await load(a)
    const B = await load(b)
    if (A.w !== B.w || A.h !== B.h) return { size: `${A.w}×${A.h} / ${B.w}×${B.h}`, n: -1 }
    let n = 0
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
    for (let i = 0, j = 0; i < A.d.length; i += 4, j++)
      if (A.d[i] !== B.d[i] || A.d[i + 1] !== B.d[i + 1] || A.d[i + 2] !== B.d[i + 2]) {
        n++
        const x = j % A.w, y = (j / A.w) | 0
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
      }
    return { size: `${A.w}×${A.h}${n ? ` 다른 곳 (${x0},${y0})~(${x1},${y1})` : ''}`, n }
  }, [`data:image/png;base64,${x.toString('base64')}`, `data:image/png;base64,${y.toString('base64')}`])
  await ctx.close()
  return r
}

/** seed로 정해지는 섞기(같은 seed = 같은 번호) */
function shuffle<T>(xs: T[], seed: string): T[] {
  const key = (s: string) => createHash('sha256').update(seed + '\0' + s).digest('hex')
  return [...xs].sort((a, b) => key(JSON.stringify(a)).localeCompare(key(JSON.stringify(b))))
}

let code = 0
const sha = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim()
  } catch {
    return 'unknown'
  }
})()
console.log(`crit-set out ${OUT} (HEAD ${sha})${MUTATE ? ` [mutate ${MUTATE}]` : ''}`)

if (DET) {
  let bad = 0
  for (const view of VIEWS)
    for (const scene of SCENES) {
      const d = await pdiff(await capture(view, scene), await capture(view, scene))
      const ok = d.n === 0
      if (!ok) bad++
      console.log(`${ok ? 'OK  ' : 'FAIL'} 결정성 ${view.name} ${scene} 같은 빌드 두 번(${d.size}) raw ${d.n} = 0`)
    }
  console.log(`\n결정성 ${8 - bad}/8 raw 0`)
  code = bad ? 1 : 0
} else {
  const tmp = join(DEST, '.raw')
  mkdirSync(tmp, { recursive: true })
  const items: { src: string; what: string; kind: 'sandlab' | 'anchor' }[] = []
  for (const view of VIEWS)
    for (const scene of SCENES) {
      const f = join(tmp, `${view.name}-${scene}.png`)
      writeFileSync(f, await capture(view, scene))
      items.push({ src: f, what: `${view.name} ${scene}`, kind: 'sandlab' })
      console.log(`찍음 ${view.name} ${scene}`)
    }
  if (ANCHORS)
    for (const f of readdirSync(ANCHORS).filter((x) => /\.(png|jpe?g|webp)$/i.test(x)).sort())
      items.push({ src: join(ANCHORS, f), what: `anchor ${f}`, kind: 'anchor' })
  const set = join(DEST, 'set')
  mkdirSync(set, { recursive: true })
  const key: Record<string, { what: string; kind: string }> = {}
  shuffle(items, SEED).forEach((it, i) => {
    const name = `${String(i + 1).padStart(2, '0')}${extname(it.src).toLowerCase()}`
    copyFileSync(it.src, join(set, name))
    key[name] = { what: it.what, kind: it.kind }
  })
  writeFileSync(join(DEST, 'key.json'), JSON.stringify({ head: sha, seed: SEED, anchors: ANCHORS ? 'included' : 'none', key }, null, 2) + '\n')
  console.log(`\n익명 세트 ${Object.keys(key).length}장 → ${set} (key.json은 reviewer에게 주지 않는다)`)
}

await browser.close()
srv.close()
process.exit(code)
