#!/usr/bin/env node
/**
 * #498 무GPU 공유 장면(#s= · #g=) E2E 검증:
 * - 무GPU 390×844 · 1366×768에서:
 *   1) #s=<pick id> (832_afMsVeU "After Hours"): 장면 그림·제목·작성자·안내 한 줄·Copy link·퍼즐 CTA 보임
 *   2) #g=<골든셋 링크>: decodeScene + makeThumb 디코드 그림(640×320 비어있지 않은 픽셀)·안내 한 줄 보임
 *   3) 해시 없음: 기존 무GPU 홈과 동일 (DOM 구조 스냅샷 일치, sl-nogpu-scene 0)
 *   4) 없는 id(#s=zzzzzzzz404x) · 깨진 #g=(#g=AAAA, #g=!!!!): 오류 문구·빈 틀 0, 해시 없는 무GPU 홈과 동일 DOM 스냅샷
 *   5) /gallery → 그림 클릭 → 홈에서 같은 장면 그림 보임
 *   6) KakaoTalk UA에서 Open in browser 링크에 해시 포함
 *   7) 무GPU 390 CLS ≤ 0.05, 44px 미만 탭 0, 16px 미만 입력 0, 가로 넘침 0
 *
 * 사용법:
 *   pnpm run build:prod && node scripts/qa/nogpu-scene-e2e.mjs [--out out] [--shots /tmp/shots] [--baseline-out ../base/out]
 */
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROOT, launch } from './lib/deps.mjs'
import { serve } from './lib/server.mjs'

const argv = process.argv.slice(2)
const opt = (k, d = '') => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const BASELINE_OUT = opt('--baseline-out', '') ? resolve(ROOT, opt('--baseline-out', '')) : ''
const SHOTS = opt('--shots', '')
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

const PICK_ID = '832_afMsVeU'
const PICK_TITLE = 'After Hours'
const GOLDEN_G = 'Y9zAeYOFYUuDGM8JRoYX7PQmpzwXZn8QCwA'
const NOTE = 'This scene can be poured live in a WebGPU browser.'

const results = []
const fails = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(`${name}: ${detail}`)
}

const srv = await serve(OUT)
const baseSrv = BASELINE_OUT ? await serve(BASELINE_OUT) : null
const browser = await launch()

async function newNoGpuContext(vp, userAgent) {
  const ctx = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: vp.width <= 420 ? 2 : 1,
    isMobile: vp.width <= 420,
    hasTouch: vp.width <= 420,
    ...(userAgent ? { userAgent } : {}),
  })
  await ctx.addInitScript(() => {
    try {
      Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true })
    } catch {}
    window.__cls = 0
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    } catch {}
  })
  await ctx.route('**/api/track**', (r) => r.abort())
  await ctx.route('**/api/**', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()))
  return ctx
}

/** 해시 없는 무GPU 홈의 안정적 DOM 스냅샷(방문자 수·날짜처럼 시간에 따라 변하지 않는 구조·텍스트). */
async function plainNoGpuSnapshot(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-sl-home]')
    const main = document.querySelector('main')
    if (!root || !main) return null
    const h1 = main.querySelector('h1')?.textContent?.trim() ?? ''
    const sub = main.querySelector('.sl-home-sub')?.textContent?.trim() ?? ''
    const nogpu = main.querySelector('.sl-nogpu')
    const nogpuImg = nogpu?.querySelector('img')?.getAttribute('src') ?? ''
    const nogpuKicker = nogpu?.querySelector('.sl-nogpu-kicker')?.textContent?.trim() ?? ''
    const nogpuH = nogpu?.querySelector('.sl-nogpu-h')?.textContent?.trim() ?? ''
    const nogpuP = [...(nogpu?.querySelectorAll('.sl-nogpu-p') ?? [])].map((el) => el.textContent?.trim())
    const sections = [...main.children].map((el) => `${el.tagName}.${el.className}`)
    return {
      home: root.getAttribute('data-sl-home'),
      sceneAttr: root.getAttribute('data-sl-nogpu-scene'),
      h1,
      sub,
      nogpuImg,
      nogpuKicker,
      nogpuH,
      nogpuP,
      sections,
      hasStartCta: !!main.querySelector('a[href="/play/1-1"]'),
      hasTodayCta: !!main.querySelector('a[href="/daily"]'),
    }
  })
}

async function auditLayout(page) {
  return page.evaluate(() => {
    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    const smallTargets = []
    for (const el of document.querySelectorAll('main a, main button')) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      // UX-CHECKLIST.md 예외: 문장 속 인라인 링크(HomeAbout 본문 링크)는 44px 버튼 대상이 아님
      if (el.tagName === 'A' && cs.display === 'inline') continue
      if (r.width < 43.5 || r.height < 43.5) {
        smallTargets.push(`${el.tagName}.${el.className}(${Math.round(r.width)}x${Math.round(r.height)})`)
      }
    }
    const smallInputs = []
    for (const el of document.querySelectorAll('input, textarea, select')) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      const fs = parseFloat(getComputedStyle(el).fontSize)
      if (fs < 16) smallInputs.push(`${el.tagName}(${fs}px)`)
    }
    return { cls: window.__cls ?? 0, overflowPx, smallTargets, smallInputs }
  })
}

async function checkNonBlankImg(page, selector) {
  return page.evaluate(async (sel) => {
    const img = document.querySelector(sel)
    if (!img || !img.complete || img.naturalWidth === 0) return { ok: false, w: 0, h: 0, ratio: 0 }
    const cv = new OffscreenCanvas(img.naturalWidth, img.naturalHeight)
    const g = cv.getContext('2d')
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, img.naturalWidth, img.naturalHeight).data
    let nonEmpty = 0
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 7) + Math.abs(d[i + 1] - 9) + Math.abs(d[i + 2] - 13) > 24) nonEmpty++
    }
    return { ok: true, w: img.naturalWidth, h: img.naturalHeight, ratio: nonEmpty / (d.length / 4), src: img.getAttribute('src') }
  }, selector)
}

const VIEWPORTS = [
  { name: '390', vp: { width: 390, height: 844 } },
  { name: '1366', vp: { width: 1366, height: 768 } },
]

// 0) 기준선(옵션): origin/main 빌드의 해시 없는 무GPU 홈 스냅샷
const baselineSnaps = {}
if (baseSrv) {
  for (const { name, vp } of VIEWPORTS) {
    const c = await newNoGpuContext(vp)
    const p = await c.newPage()
    await p.goto(baseSrv.base + '/', { waitUntil: 'load' })
    await p.waitForSelector('[data-sl-home="no-gpu"]', { timeout: 15_000 })
    await p.waitForTimeout(400)
    baselineSnaps[name] = await plainNoGpuSnapshot(p)
    await c.close()
  }
}

// 1~3) 각 뷰포트(390 · 1366)에서 해시 없음 / #s= / #g= 검증
const plainSnaps = {}
for (const { name, vp } of VIEWPORTS) {
  // 1) 해시 없음
  {
    const c = await newNoGpuContext(vp)
    const p = await c.newPage()
    const errs = []
    p.on('pageerror', (e) => errs.push(String(e)))
    await p.goto(srv.base + '/', { waitUntil: 'load' })
    await p.waitForSelector('[data-sl-home="no-gpu"]', { timeout: 15_000 })
    await p.waitForLoadState('networkidle').catch(() => {})
    await p.waitForTimeout(1200)
    const snap = await plainNoGpuSnapshot(p)
    plainSnaps[name] = snap
    const lay = await auditLayout(p)
    const baseMatch = !baselineSnaps[name] || JSON.stringify(snap) === JSON.stringify(baselineSnaps[name])
    check(
      `${name} 해시 없음: 기존 무GPU 홈 유지`,
      snap?.home === 'no-gpu' &&
        snap.sceneAttr === null &&
        snap.h1 === 'The puzzles work here.' &&
        snap.nogpuImg === '/ui-next/home/still.webp' &&
        snap.hasStartCta &&
        snap.hasTodayCta &&
        baseMatch &&
        errs.length === 0,
      `h1=${JSON.stringify(snap?.h1)} img=${snap?.nogpuImg} baseMatch=${baseMatch} errs=${errs.length}`,
    )
    check(
      `${name} 해시 없음 레이아웃 (CLS≤0.05, 44px, 16px, 넘침0)`,
      lay.cls <= 0.05 && lay.overflowPx === 0 && lay.smallTargets.length === 0 && lay.smallInputs.length === 0,
      `cls=${lay.cls.toFixed(4)} overflow=${lay.overflowPx} smallTargets=${lay.smallTargets.join(',')} smallInputs=${lay.smallInputs.join(',')}`,
    )
    if (SHOTS) await p.screenshot({ path: resolve(SHOTS, `nogpu-plain-${name}.png`), fullPage: false })
    await c.close()
  }

  // 2) #s=<pick id>
  {
    const c = await newNoGpuContext(vp)
    const p = await c.newPage()
    const errs = []
    p.on('pageerror', (e) => errs.push(String(e)))
    await p.goto(`${srv.base}/#s=${PICK_ID}`, { waitUntil: 'load' })
    await p.waitForSelector('[data-sl-home="no-gpu"][data-sl-nogpu-scene="scene"]', { timeout: 15_000 }).catch(() => {})
    await p.waitForLoadState('networkidle').catch(() => {})
    await p.waitForTimeout(800)
    const img = await checkNonBlankImg(p, '.sl-nogpu-scene-frame img')
    const info = await p.evaluate(() => ({
      home: document.querySelector('[data-sl-home]')?.getAttribute('data-sl-home'),
      sceneAttr: document.querySelector('[data-sl-home]')?.getAttribute('data-sl-nogpu-scene'),
      h1: document.querySelector('h1')?.textContent?.trim() ?? '',
      sub: document.querySelector('.sl-home-sub')?.textContent?.trim() ?? '',
      note: document.querySelector('#sl-nogpu-h')?.textContent?.trim() ?? '',
      hasCopy: [...document.querySelectorAll('.sl-nogpu-acts button')].some((b) => b.textContent?.includes('Copy link')),
      hasStart: !!document.querySelector('main a[href="/play/1-1"]'),
      hasToday: !!document.querySelector('main a[href="/daily"]'),
    }))
    const lay = await auditLayout(p)
    check(
      `${name} #s=${PICK_ID}: 장면 그림·제목·작성자·안내·CTA`,
      info.home === 'no-gpu' &&
        info.sceneAttr === 'scene' &&
        info.h1 === PICK_TITLE &&
        info.sub === 'by Sandlab' &&
        info.note === NOTE &&
        info.hasCopy &&
        info.hasStart &&
        info.hasToday &&
        img.ok &&
        img.src === `/ui-next/wall/${PICK_ID}.webp` &&
        img.ratio > 0.01 &&
        errs.length === 0,
      `h1=${JSON.stringify(info.h1)} sub=${JSON.stringify(info.sub)} img=${img.w}x${img.h}(${(img.ratio * 100).toFixed(1)}%) errs=${errs.length}`,
    )
    check(
      `${name} #s=${PICK_ID} 레이아웃 (CLS≤0.05, 44px, 16px, 넘침0)`,
      lay.cls <= 0.05 && lay.overflowPx === 0 && lay.smallTargets.length === 0 && lay.smallInputs.length === 0,
      `cls=${lay.cls.toFixed(4)} overflow=${lay.overflowPx} smallTargets=${lay.smallTargets.join(',')} smallInputs=${lay.smallInputs.join(',')}`,
    )
    if (SHOTS) await p.screenshot({ path: resolve(SHOTS, `nogpu-s-${name}.png`), fullPage: false })
    await c.close()
  }

  // 3) #g=<골든셋>
  {
    const c = await newNoGpuContext(vp)
    const p = await c.newPage()
    const errs = []
    p.on('pageerror', (e) => errs.push(String(e)))
    await p.goto(`${srv.base}/#g=${GOLDEN_G}`, { waitUntil: 'load' })
    await p.waitForSelector('[data-sl-home="no-gpu"][data-sl-nogpu-scene="link"]', { timeout: 15_000 }).catch(() => {})
    await p.waitForTimeout(800)
    const img = await checkNonBlankImg(p, '.sl-nogpu-scene-frame img')
    const info = await p.evaluate(() => ({
      home: document.querySelector('[data-sl-home]')?.getAttribute('data-sl-home'),
      sceneAttr: document.querySelector('[data-sl-home]')?.getAttribute('data-sl-nogpu-scene'),
      h1: document.querySelector('h1')?.textContent?.trim() ?? '',
      note: document.querySelector('#sl-nogpu-h')?.textContent?.trim() ?? '',
      hasCopy: [...document.querySelectorAll('.sl-nogpu-acts button')].some((b) => b.textContent?.includes('Copy link')),
      hasStart: !!document.querySelector('main a[href="/play/1-1"]'),
      hasToday: !!document.querySelector('main a[href="/daily"]'),
    }))
    const lay = await auditLayout(p)
    check(
      `${name} #g=<golden>: 디코드 그림(640x320)·안내·CTA`,
      info.home === 'no-gpu' &&
        info.sceneAttr === 'link' &&
        info.h1 === 'A scene someone shared' &&
        info.note === NOTE &&
        info.hasCopy &&
        info.hasStart &&
        info.hasToday &&
        img.ok &&
        img.w === 640 &&
        img.h === 320 &&
        img.src?.startsWith('data:image/png;base64,') &&
        img.ratio > 0.01 &&
        errs.length === 0,
      `h1=${JSON.stringify(info.h1)} img=${img.w}x${img.h}(${(img.ratio * 100).toFixed(1)}%) errs=${errs.length}`,
    )
    check(
      `${name} #g=<golden> 레이아웃 (CLS≤0.05, 44px, 16px, 넘침0)`,
      lay.cls <= 0.05 && lay.overflowPx === 0 && lay.smallTargets.length === 0 && lay.smallInputs.length === 0,
      `cls=${lay.cls.toFixed(4)} overflow=${lay.overflowPx} smallTargets=${lay.smallTargets.join(',')} smallInputs=${lay.smallInputs.join(',')}`,
    )
    if (SHOTS) await p.screenshot({ path: resolve(SHOTS, `nogpu-g-${name}.png`), fullPage: false })
    await c.close()
  }
}

// 4) 없는 id(#s=zzzzzzzz404x) · 깨진 #g=(#g=AAAA, #g=!!!!) → 해시 없는 무GPU 홈과 동일, 오류 문구·빈 틀 0
for (const badHash of ['#s=zzzzzzzz404x', '#g=AAAA', '#g=!!!!']) {
  const c = await newNoGpuContext({ width: 390, height: 844 })
  const p = await c.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(`${srv.base}/${badHash}`, { waitUntil: 'load' })
  await p.waitForSelector('[data-sl-home="no-gpu"]', { timeout: 15_000 })
  await p.waitForTimeout(800)
  const snap = await plainNoGpuSnapshot(p)
  const previewFrames = await p.locator('.sl-nogpu-scene-frame').count()
  const sameAsPlain = JSON.stringify(snap) === JSON.stringify(plainSnaps['390'])
  check(
    `390 ${badHash}: 오류 문구·빈 틀 0, 일반 무GPU 홈 폴백`,
    sameAsPlain && previewFrames === 0 && errs.length === 0,
    `sameAsPlain=${sameAsPlain} frames=${previewFrames} errs=${errs.length}`,
  )
  await c.close()
}

// 5) /gallery → 그림 클릭 → 홈에서 같은 장면 그림 보임(무GPU 390)
{
  const c = await newNoGpuContext({ width: 390, height: 844 })
  const p = await c.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(`${srv.base}/gallery`, { waitUntil: 'load' })
  const firstPick = p.locator('.sl-gw-open').first()
  await firstPick.waitFor({ state: 'visible', timeout: 15_000 })
  const href = await firstPick.getAttribute('href')
  const clickedTitle = (await firstPick.locator('.sl-gw-title').innerText()).trim()
  const expectedId = href?.replace('/#s=', '') ?? ''
  await firstPick.click()
  await p.waitForSelector('[data-sl-home="no-gpu"][data-sl-nogpu-scene="scene"]', { timeout: 15_000 }).catch(() => {})
  await p.waitForTimeout(800)
  const img = await checkNonBlankImg(p, '.sl-nogpu-scene-frame img')
  const homeTitle = (await p.locator('h1').innerText().catch(() => '')).trim()
  check(
    `390 /gallery → 그림 클릭(${expectedId}): 홈에 같은 장면 그림 보임`,
    homeTitle === clickedTitle && img.ok && img.src === `/ui-next/wall/${expectedId}.webp` && img.ratio > 0.01 && errs.length === 0,
    `clicked=${JSON.stringify(clickedTitle)} home=${JSON.stringify(homeTitle)} src=${img.src} ratio=${(img.ratio * 100).toFixed(1)}% errs=${errs.length}`,
  )
  await c.close()
}

// 6) KakaoTalk UA: Open in browser 링크에 #s= 해시 그대로 포함
{
  const c = await newNoGpuContext(
    { width: 390, height: 844 },
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Mobile KAKAOTALK 10.5.0',
  )
  const p = await c.newPage()
  await p.goto(`${srv.base}/#s=${PICK_ID}`, { waitUntil: 'load' })
  await p.waitForSelector('[data-sl-home="no-gpu"][data-sl-nogpu-scene="scene"]', { timeout: 15_000 }).catch(() => {})
  await p.waitForTimeout(400)
  const extHref = await p.locator('.sl-nogpu-acts a').first().getAttribute('href').catch(() => null)
  check(
    'Kakao UA #s=: Open in browser에 해시 URL 유지',
    !!extHref && extHref.startsWith('kakaotalk://web/openExternal?url=') && decodeURIComponent(extHref).includes(`/#s=${PICK_ID}`),
    String(extHref),
  )
  await c.close()
}

// 7) #s= · #g= → 빈 / 뒤로가기(hashchange) 시 기본 무GPU 홈 복원
for (const [label, startHash, expectedAttr] of [
  ['#s=', `#s=${PICK_ID}`, 'scene'],
  ['#g=', `#g=${GOLDEN_G}`, 'link'],
]) {
  const c = await newNoGpuContext({ width: 390, height: 844 })
  const p = await c.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(`${srv.base}/`, { waitUntil: 'load' })
  await p.waitForSelector('[data-sl-home="no-gpu"]', { timeout: 15_000 })
  await p.evaluate((h) => {
    location.hash = h
  }, startHash)
  await p.waitForSelector(`[data-sl-home="no-gpu"][data-sl-nogpu-scene="${expectedAttr}"]`, { timeout: 15_000 }).catch(() => {})
  const shownBefore = await p.getAttribute('[data-sl-home]', 'data-sl-nogpu-scene')
  await p.goBack()
  await p.waitForFunction(
    () => !document.querySelector('[data-sl-home]')?.hasAttribute('data-sl-nogpu-scene') && document.querySelector('h1')?.textContent?.trim() === 'The puzzles work here.',
    null,
    { timeout: 10_000 },
  ).catch(() => {})
  await p.waitForTimeout(300)
  const snap = await plainNoGpuSnapshot(p)
  const frames = await p.locator('.sl-nogpu-scene-frame').count()
  const sameAsPlain = JSON.stringify(snap) === JSON.stringify(plainSnaps['390'])
  check(
    `390 ${label} → 빈 / hashchange 뒤로가기: 기본 무GPU 홈 복원`,
    shownBefore === expectedAttr && sameAsPlain && frames === 0 && errs.length === 0,
    `before=${shownBefore} sameAsPlain=${sameAsPlain} frames=${frames} errs=${errs.length}`,
  )
  await c.close()
}

// 8) 느린 in-flight #s= 응답이 hashchange(/) 이후 늦게 도착해도 화면 미오염 + 요청 취소 확인
{
  const c = await newNoGpuContext({ width: 390, height: 844 })
  let aborted = false
  let releaseSlow
  let markStarted
  const slowStarted = new Promise((r) => {
    markStarted = r
  })
  const slowGate = new Promise((r) => {
    releaseSlow = r
  })
  await c.route('**/api/scenes/SlowUser01', async (route) => {
    markStarted()
    await slowGate
    try {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'SlowUser01', title: 'Stale Late Scene', creatorName: 'ghost', w: 1200, h: 600, votes: 0, createdAt: 0 }),
      })
    } catch {
      aborted = true
    }
  })
  const p = await c.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  p.on('requestfailed', (req) => {
    if (req.url().includes('/api/scenes/SlowUser01')) aborted = true
  })
  await p.goto(`${srv.base}/`, { waitUntil: 'load' })
  await p.waitForSelector('[data-sl-home="no-gpu"]', { timeout: 15_000 })
  await p.evaluate(() => {
    location.hash = '#s=SlowUser01'
  })
  await Promise.race([slowStarted, p.waitForTimeout(3000)])
  await p.goBack()
  await p.waitForTimeout(100)
  releaseSlow()
  await p.waitForTimeout(500)
  const snap = await plainNoGpuSnapshot(p)
  const body = await p.locator('body').innerText()
  const sameAsPlain = JSON.stringify(snap) === JSON.stringify(plainSnaps['390'])
  check(
    '390 느린 in-flight #s= hashchange(/) 이후 늦은 응답 미오염',
    sameAsPlain && aborted && !body.includes('Stale Late Scene') && errs.length === 0,
    `sameAsPlain=${sameAsPlain} aborted=${aborted} staleVisible=${body.includes('Stale Late Scene')} errs=${errs.length}`,
  )
  await c.close()
}

// 9) 썸네일 onError 시 오류 문구·빈 틀 0건으로 기본 무GPU 홈 폴백
{
  const c = await newNoGpuContext({ width: 390, height: 844 })
  await c.route('**/api/scenes/BrokenThmb01', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'BrokenThmb01', title: 'Missing Thumb Scene', creatorName: 'tester', w: 1200, h: 600, votes: 0, createdAt: 0 }),
    }),
  )
  await c.route('**/api/scenes/BrokenThmb01/thumb', (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' }))
  const p = await c.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(`${srv.base}/#s=BrokenThmb01`, { waitUntil: 'load' })
  await p.waitForFunction(
    () =>
      document.querySelector('[data-sl-home]')?.getAttribute('data-sl-home') === 'no-gpu' &&
      !document.querySelector('[data-sl-home]')?.hasAttribute('data-sl-nogpu-scene') &&
      document.querySelector('.sl-nogpu-scene-frame') === null,
    null,
    { timeout: 15_000 },
  ).catch(() => {})
  await p.waitForTimeout(400)
  const snap = await plainNoGpuSnapshot(p)
  const frames = await p.locator('.sl-nogpu-scene-frame').count()
  const sameAsPlain = JSON.stringify(snap) === JSON.stringify(plainSnaps['390'])
  check(
    '390 썸네일 onError: 오류 문구·빈 틀 0, 기본 무GPU 홈 폴백',
    sameAsPlain && frames === 0 && errs.length === 0,
    `sameAsPlain=${sameAsPlain} frames=${frames} errs=${errs.length}`,
  )
  await c.close()
}

await browser.close()
srv.close()
baseSrv?.close()
console.log(`\n${results.length - fails.length}/${results.length} 통과`)
process.exit(fails.length ? 1 : 0)
