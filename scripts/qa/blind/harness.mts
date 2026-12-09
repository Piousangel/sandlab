/**
 * 화면 캡처 대리 하네스(#222, D-1203-02·D-1203-04). 세션 하나 = 브라우저 하나. 대리는 play.sh로 명령하고 PNG만 본다.
 *
 *   npx tsx scripts/qa/blind/prepare.mts                       # 고정 커밋 정적 빌드(1회)
 *   npx tsx scripts/qa/blind/harness.mts <세션> <포트> [빌드 폴더] [저장 폴더]
 *   scripts/qa/blind/play.sh <포트> open id=2-5 …             # 대리 명령
 *   npx tsx scripts/qa/blind/check.mts <저장 폴더>/<세션>/record.json   # 재검증 + 기록 MD
 *
 * - 정적 out/ 로컬 서빙(scripts/qa/lib/server.mjs, api:'none'), 페이지의 모든 `**\/api/**`는 abort하고 건수를 기록한다.
 * - 390×844 DPR 2 본판(PNG 780×1688). 판을 열 때 1440×900 판독 점검 1장.
 * - page.clock으로 시간을 멈추고 하네스만 돌린다: 실행 중 프레임은 0.5초(벽시계) 간격, 틱은 페이지 컨트롤러에서 읽는다.
 * - 탭('지금') = 마지막 프레임 틱 + 15틱 × 그 프레임의 표시 배속(#219) — 컨트롤러 틱이 거기 닿을 때까지 16ms씩 돌린 뒤 누른다.
 * - 대리 입력은 PNG 픽셀과 '지금'뿐. 타일·틱 변환은 기록(record.json)에만 남고 대리에게 출력하지 않는다.
 */
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { ROOT, launch } from '../lib/deps.mjs'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { serve } from '../lib/server.mjs'
import type { Browser, BrowserContext, Page } from 'playwright'
import { LEVELS } from '../../../src/lib/spill/levels'
import { FRAME_MS, READ_VIEW, VIEW, expectedTapTick, frameName, inputToAction, pngToCss, shownSpeed, verbForLabel, defaultVerb } from './convert'
import { probePage, type Probe } from './probe'
import type { InputEvent, ScreenEnd } from './rerun'
import { HARNESS_VERSION, BRIEF_VERSION, type BlindRecord, type ScreenAttempt } from './record'

const [, , SESS = 's1', PORT = '4870', OUT_ARG, DEST_ARG] = process.argv
const build = JSON.parse(readFileSync(resolve(OUT_ARG ?? join(ROOT, 'node_modules/.cache/sandlab-blind/current'), 'build.json'), 'utf8')) as { commit: string; levelCommit: string; renderCommit: string; out: string }
const DIR = resolve(DEST_ARG ?? join(ROOT, 'node_modules/.cache/sandlab-blind/sessions'), SESS)
mkdirSync(DIR, { recursive: true })
const REC = join(DIR, 'record.json')
const rec: BlindRecord = existsSync(REC) ? JSON.parse(readFileSync(REC, 'utf8')) : {
  harness: HARNESS_VERSION, brief: BRIEF_VERSION, session: SESS, startedAt: new Date().toISOString(),
  meta: { commit: build.commit, levelCommit: build.levelCommit, renderCommit: build.renderCommit, viewport: `${VIEW.width}×${VIEW.height} DPR${VIEW.dpr}`, readView: `${READ_VIEW.width}×${READ_VIEW.height}`, apiBlocked: 0, probe: null },
  levels: {}, notes: [],
}
if (rec.meta.commit !== build.commit) { console.error(`세션 ${SESS}는 빌드 ${rec.meta.commit}로 시작했다 — 지금 빌드 ${build.commit}로 이어 쓰지 않는다. 새 세션 이름을 쓴다.`); process.exit(1) }
const save = () => writeFileSync(REC, JSON.stringify(rec, null, 2))

const site = await serve(build.out, 0, { api: 'none' })
const browser: Browser = await launch()
let ctx: BrowserContext | null = null
let page: Page | null = null
let level = ''
/** 기록 키 — 같은 판을 다시 열면 새 컨트롤러라 '2-5#2'처럼 따로 둔다 */
let lkey = ''
// 같은 세션을 다시 띄우면 이어서 번호를 매긴다(이전 프레임을 덮어쓰지 않게)
let shotN = readdirSync(DIR).reduce((m, f) => Math.max(m, Number(/^(\d{3})-/.exec(f)?.[1] ?? 0)), 0)
let lastFrame: Probe | null = null
let cur: ScreenAttempt | null = null
let hints = 0

const L = () => rec.levels[lkey]
const def = () => LEVELS.find((l) => l.id === level)!
const probe = async (): Promise<Probe> => page!.evaluate(probePage)
const shot = async (kind: 'a-plan' | 'a-ready' | 'b-run' | 'c-result', extra = '', p: Page = page!, width: number = VIEW.width) => {
  const f = join(DIR, frameName(++shotN, width, level, kind, extra))
  if (await p.evaluate(() => window.scrollY !== 0)) throw new Error('화면이 스크롤됐다 — 390 본판이 아니다')
  await p.screenshot({ path: f })
  return f
}

async function newPage(view: { width: number; height: number; dpr: number }): Promise<{ c: BrowserContext; p: Page }> {
  const mobile = view.width < 600
  const c = await browser.newContext({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: view.dpr, hasTouch: mobile, isMobile: mobile })
  // tsx(esbuild keepNames)가 함수에 __name()을 넣는다 — evaluate로 보낸 함수가 브라우저에서 돌게 빈 함수를 둔다
  await c.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f: unknown) => f })
  const p = await c.newPage()
  await p.route('**/api/**', (r) => { rec.meta.apiBlocked++; return r.abort() })
  await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') })
  await p.goto(`${site.base}/play/${level}`, { waitUntil: 'load' })
  await p.clock.runFor(2500)
  await p.clock.pauseAt(new Date('2026-12-01T01:00:00Z'))
  await p.clock.runFor(500)
  return { c, p }
}

function startAttempt() {
  const l = L()
  cur = { n: l.attempts.length + 1, inputs: [], frames: [], hints, watch: false, screen: null, abandoned: false, setupBefore: (lastProbeActions ?? []).filter((a) => a.verb !== 'trigger') }
}
let lastProbeActions: Probe['actions'] | null = null

function pushEvent(e: InputEvent) { L().events.push(e) }

async function endIfDone(p: Probe): Promise<boolean> {
  if (!cur || (p.phase !== 'failed' && p.phase !== 'cleared')) return false
  if (cur.screen) return true
  await page!.clock.runFor(1500) // 결과 카드·원인 줄이 뜰 시간
  const q = await probe()
  const s: ScreenEnd = {
    cleared: q.phase === 'cleared', reason: q.failReason as ScreenEnd['reason'], endTick: q.resultTicks ?? q.tick,
    salt: q.salt ?? -1, lh: q.lh ?? '', cause: q.cause as ScreenEnd['cause'], causeSrc: q.causeSrc, causeText: q.msgTone === 'fail' ? q.msg : null, actions: q.actions,
  }
  cur.screen = s
  cur.resultShot = await shot('c-result')
  L().attempts.push(cur)
  save()
  return true
}

/** 보드 밖 누르기·버튼 뒤 상태 변화를 이벤트로 남긴다(도구 선택·Run·Retry·Undo·Clear all·해답 보기) — 페이지 상태 전이로 판정한다 */
function afterTouch(before: Probe, after: Probe) {
  lastProbeActions = after.actions
  const v = after.selected ? verbForLabel(def(), after.selected) : null
  if (v && v !== 'trigger' && v !== L().verb) { L().verb = v; pushEvent({ k: 'verb', verb: v }) }
  const watchStart = after.watching && !before.watching
  if (watchStart) pushEvent({ k: 'watch' })
  if (before.phase === 'setup' && after.phase === 'setup' && after.setupCount === before.setupCount - 1) pushEvent({ k: 'undo' })
  else if (before.phase === 'setup' && after.phase === 'setup' && after.setupCount === 0 && before.setupCount > 1) pushEvent({ k: 'clear' })
  if (before.phase === 'setup' && after.phase === 'run') { pushEvent({ k: 'run' }); cur!.runAt = after.tick; lastFrame = after }
  if (before.phase !== 'setup' && after.phase === 'setup') {
    if (cur && !cur.screen && cur.runAt !== undefined) { cur.abandoned = true; L().attempts.push(cur) }
    if (!watchStart) pushEvent({ k: 'retry' })
    startAttempt()
  }
  if (watchStart) cur!.watch = true
}

const onBoard = (r: Probe['rect'], x: number, y: number) => !!r && x >= r.left && x < r.left + r.width && y >= r.top && y < r.top + r.height

async function pointer(kind: 'place' | 'drag', a: { x: number; y: number }, b: { x: number; y: number }) {
  const before = await probe()
  const verb = L().verb
  const rect = before.rect!
  if ((before.phase === 'run' || before.phase === 'paused') && onBoard(rect, pngToCss(a.x), pngToCss(a.y))) return 'It is moving now. To press something on the board while it moves, use tap.'
  await page!.mouse.move(pngToCss(a.x), pngToCss(a.y))
  await page!.mouse.down()
  if (kind === 'drag') for (let i = 1; i <= 8; i++) { await page!.mouse.move(pngToCss(a.x + ((b.x - a.x) * i) / 8), pngToCss(a.y + ((b.y - a.y) * i) / 8)); await page!.clock.runFor(16) }
  else await page!.clock.runFor(100)
  await page!.mouse.up()
  await page!.clock.runFor(300)
  const after = await probe()
  if (!onBoard(rect, pngToCss(a.x), pngToCss(a.y))) {
    // 보드 밖(도구·버튼 줄 등): 보드 수가 아니다 — 상태 변화만 기록(그 사이 실행이 끝났으면 결과부터)
    await endIfDone(after)
    afterTouch(before, after)
    save()
    return `Screen after the touch: ${await shot(after.phase === 'run' ? 'b-run' : 'a-ready')}`
  }
  lastProbeActions = after.actions
  pushEvent(kind === 'place' ? { k: 'place', at: a, rect } : { k: 'drag', from: a, to: b, rect })
  const conv = inputToAction(def(), verb, a, b, rect)
  cur!.inputs.push({ kind, px: kind === 'place' ? [a.x, a.y] : [a.x, a.y, b.x, b.y], verb, tile: conv ? [conv.tx, conv.ty, conv.tx2, conv.ty2] : null, accepted: after.actions.length > before.actions.length, tick: 0 })
  save()
  return `Screen after the touch: ${await shot('a-ready')}`
}

const H: Record<string, (q: Record<string, string>) => Promise<string>> = {
  async open(q) {
    if (!LEVELS.some((l) => l.id === q.id)) return `ERROR unknown board ${q.id}`
    // 끝나지 않은 시도는 중단으로 남긴다
    if (cur && !cur.screen && cur.runAt !== undefined) { cur.abandoned = true; L().attempts.push(cur); save() }
    if (ctx) await ctx.close()
    level = q.id
    lastFrame = null
    // 판독 점검 1장(1440×900, 첫 화면) — 운영자 판독용. 대리에게는 390만 준다
    const wide = await newPage(READ_VIEW)
    const wideShot = await shot('a-plan', '', wide.p, READ_VIEW.width)
    await wide.c.close()
    ;({ c: ctx, p: page } = await newPage(VIEW))
    const p0 = await probe()
    rec.meta.probe = p0.src
    lkey = level
    for (let k = 2; rec.levels[lkey]; k++) lkey = `${level}#${k}`
    rec.levels[lkey] = { lh: p0.lh, salt: p0.salt, rect: p0.rect, events: [], attempts: [], readShot: wideShot, verb: defaultVerb(def()) }
    L().verb = defaultVerb(def())
    hints = 0
    lastProbeActions = []
    startAttempt()
    save()
    return `Opened ${level}. Screen: ${await shot('a-plan')}`
  },
  place: (q) => pointer('place', { x: +q.x, y: +q.y }, { x: +q.x, y: +q.y }),
  drag: (q) => pointer('drag', { x: +q.x1, y: +q.y1 }, { x: +q.x2, y: +q.y2 }),
  async button(q) {
    const name = q.name ?? ''
    const before = await probe()
    const verb = verbForLabel(def(), name)
    // 화면(390×844) 안에 보이는 버튼만 누른다 — 스크롤하지 않는다(대리는 스크롤 명령이 없다). 마우스로 그 자리를 누른다.
    const re = new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i')
    const loc = verb ? page!.locator('button.sl-sp-verb') : page!.getByRole('button', { name: re })
    let hit = false
    for (const b of await loc.all()) {
      const label = verb ? ((await b.getAttribute('aria-label')) ?? '') : ''
      if (verb && verbForLabel(def(), label) !== verb) continue
      // 결과 카드처럼 CSS 전환으로 움직이는 중이면(실시간) 멈출 때까지 기다린다 — 움직이는 버튼을 누르면 빗나간다
      let box = await b.boundingBox()
      for (let k = 0; k < 20 && box; k++) {
        await new Promise((ok) => setTimeout(ok, 100))
        const nb = await b.boundingBox()
        const still = !!nb && Math.abs(nb.x - box.x) < 0.5 && Math.abs(nb.y - box.y) < 0.5
        box = nb
        if (still) break
      }
      if (!box || box.width === 0) continue
      // 화면에 보이는 부분이 90% 이상이면 사람도 누른다(390 실패 화면 Retry가 1.4px 넘침, D-1203-10 리허설) — 보이는 부분의 가운데를 누른다
      const vx0 = Math.max(0, box.x), vy0 = Math.max(0, box.y), vx1 = Math.min(VIEW.width, box.x + box.width), vy1 = Math.min(VIEW.height, box.y + box.height)
      if (vx1 <= vx0 || vy1 <= vy0 || (vx1 - vx0) * (vy1 - vy0) < 0.9 * box.width * box.height) continue
      const cx = (vx0 + vx1) / 2, cy = (vy0 + vy1) / 2
      // 다른 것(결과 카드 등)에 덮인 버튼은 사람도 못 누른다 — 그 점의 맨 위 요소가 이 버튼이어야 한다
      const top = await b.evaluate((el, [x, y]) => { const t = document.elementFromPoint(x, y); return !!t && el.contains(t) }, [cx, cy] as const)
      if (!top) continue
      await page!.mouse.click(cx, cy)
      hit = true
      break
    }
    await page!.clock.runFor(300)
    if (!hit) return `No button named "${name}" on screen. Screen: ${await shot(before.phase === 'run' ? 'b-run' : 'a-ready', 'btn')}`
    const after = await probe()
    if (/^hint/i.test(name)) { hints++; cur!.hints = hints }
    await endIfDone(after) // 누르는 300ms 사이에 실행이 끝났으면 결과부터 남긴다
    afterTouch(before, after)
    save()
    return `Screen: ${await shot(after.phase === 'run' ? 'b-run' : 'a-ready', 'btn')}`
  },
  async go(q) {
    const out: string[] = []
    let p = await probe()
    for (let i = 0; i < Math.max(1, Math.min(40, Math.floor(Number(q.n)) || 1)); i++) {
      if (p.phase !== 'run') break
      await page!.clock.runFor(FRAME_MS)
      p = await probe()
      lastFrame = p
      const f = await shot('b-run', `f${String(cur!.frames.length + 1).padStart(2, '0')}`) // 파일 이름에 틱을 넣지 않는다(대리가 본다)
      cur!.frames.push({ file: f, tick: p.tick, speed: shownSpeed(p) })
      out.push(f)
      if (p.phase === 'failed' || p.phase === 'cleared') break
    }
    const done = await endIfDone(p)
    save()
    return (done ? `The run has ended. Result screen: ${cur!.resultShot}\n` : '') + `Frames (each +0.5s): ${out.join(' ')}`
  },
  async tap(q) {
    const f = lastFrame ?? (await probe())
    if (f.phase !== 'run') return 'Nothing is running. Press Run first.'
    const want = expectedTapTick(f.tick, shownSpeed(f))
    let p = await probe()
    const at = { x: +q.x, y: +q.y }
    if (!onBoard(p.rect, pngToCss(at.x), pngToCss(at.y))) return 'tap is for the game board while it moves. Use button for buttons.'
    // 4ms씩 돌려 컨트롤러 틱이 want에 닿는 순간 누른다(4배속에서도 1틱 안쪽)
    for (let i = 0; i < 400 && p.phase === 'run' && p.tick < want; i++) { await page!.clock.runFor(4); p = await probe() }
    const before = p.actions.length
    if (p.phase === 'run') await page!.touchscreen.tap(pngToCss(at.x), pngToCss(at.y))
    const after = await probe()
    lastProbeActions = after.actions
    const got = after.actions.length > before ? after.actions[after.actions.length - 1] : null
    const tick = got ? got.tick : p.tick
    pushEvent({ k: 'tap', at, rect: p.rect!, tick, frameTick: f.tick, speed: shownSpeed(f) })
    cur!.inputs.push({ kind: 'tap', px: [at.x, at.y], verb: 'trigger', tile: null, accepted: !!got, tick, expectedTick: want, frameTick: f.tick })
    save()
    await endIfDone(after)
    return 'Tapped (just after the last frame you saw, after a human reaction delay). Continue with "go".'
  },
  async note(q) {
    rec.notes.push({ level: lkey, attempt: cur ? cur.n : 0, kind: q.kind ?? 'say', text: q.text ?? '', at: new Date().toISOString() })
    save()
    return 'Noted.'
  },
  async record() {
    save()
    return 'Saved.'
  },
}

const srv = createServer(async (req, res) => {
  const u = new URL(req.url ?? '/', 'http://x')
  const cmd = u.pathname.slice(1)
  const q = Object.fromEntries(u.searchParams)
  try {
    if (cmd === 'end') {
      save()
      res.end(`ok ${REC}`)
      await browser.close()
      site.close()
      srv.close()
      return
    }
    if (cmd !== 'open' && !page) return void res.end('ERROR open a board first: open id=2-5')
    const h = H[cmd]
    res.end(h ? await h(q) : `ERROR unknown command ${cmd}`)
  } catch (e) {
    res.end('ERROR ' + (e as Error).message)
  }
})
srv.listen(Number(PORT), '127.0.0.1', () => console.log(`ready ${PORT} session=${SESS} build=${build.commit} → ${DIR}`))
