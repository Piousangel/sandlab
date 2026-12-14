#!/usr/bin/env node
/**
 * P12 컷오버 e2e — prod 빌드(out/, 새 셸)에서 ① 골든셋 공유 링크 10개 ② 옛 저장 데이터 읽힘 ③ 읽기 전용·noindex 흔적 0
 * ④ 홈 첫 5초(#414): 해시 없는 첫 로드 1초 뒤 우물이 10% 넘게 차 있다(첫 장면) · 무GPU 홈(390)에 /play/1-1 링크가 보이고,
 *   첫 로드 CLS ≤ 0.05 · 보조 CTA(Solve today)에 포커스 링이 있다.
 * ⑤ 오늘 카드 피할 목표(#311): No.60~75 날짜마다(page.clock) 기본 홈(WebGPU)의 390·1366과 무GPU 홈 390에서 피할 목표 줄
 *   (.sl-today-avoid)이 레벨 데이터의 문장과 같고, 말줄임·잘림 없이 카드 안에 전부 그려진다(줄마다 rect ⊂ 카드). 피할 목표가 없는
 *   날은 줄이 없다. 같은 날 /daily 시작 화면의 피할 줄(.sl-ds-avoid)과 글자가 같다. 정답 문장은 `npx tsx`로 소스에서 만든다.
 *
 *   pnpm run build:prod && node scripts/qa/cutover-e2e.mjs [--out <dir>] [--base https://sandlab.app] [--json r.json]
 *
 * - 기본은 out/을 gzip 정적 서버로 띄우고 `/api/*` GET만 prod로 프록시(쓰기 403 — scripts/qa/lib/server.mjs).
 *   `--base`를 주면 그 주소(라이브)를 연다 — 배포 뒤 라이브 확인용. 쓰기 요청은 브라우저에서 막는다(route abort).
 * - 골든셋 기대값은 src/lib/sand/shareLinks.golden.test.ts 표와 같다(#s= 우선, 5자 id·깨진 #g=는 빈 홈 — 첫 장면도 올리지 않는다).
 *   장면이 실제로 캔버스에 올라왔는지는 우물 캔버스 캡처의 '빈 색(#07090D)이 아닌 픽셀 비율'로 본다(WebGPU 어댑터 필요 — 맥 Metal 헤드리스).
 * - 옛 저장 데이터: 컷오버 전 prod(classic)가 쓰던 키와 모양 그대로 심고 새 화면이 읽는지 본다.
 *   sandlab.spill-daily.v1(ticks·mask 없는 옛 모양) · sandlab.daily.v1(옛 챌린지 {stars, ink}) · spill.v1.lvl.<id> · sandlab.mine · sandlab.voted.
 * 하나라도 틀리면 exit 1.
 */
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROOT, launch } from './lib/deps.mjs'
import { serve } from './lib/server.mjs'

const argv = process.argv.slice(2)
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const LIVE = opt('--base', '')
const JSON_OUT = opt('--json', '')

const PICK = ['LmIK_BTArCk', 'm71SWxdb9sc', 'rIxeixvTdzg', 'byF1YyDKtUo'] // src/ui-next/gallery/picks.ts 앞 4점(prod에 있는 팀 작품)
const GOLDEN_G = 'Y9zAeYOFYUuDGM8JRoYX7PQmpzwXZn8QCwA' // shareLinks.golden.test.ts — 바닥 sand 10줄 + 가운데 water
/** 골든셋 10: 해시 → 기대 진입(kind)·제목 일부·캔버스에 무언가 있는가 */
const GOLDEN = [
  { hash: `#s=${PICK[0]}`, kind: 'scene', title: 'molten cascade', drawn: true },
  { hash: `#s=${PICK[1]}`, kind: 'scene', title: 'deep drift', drawn: true },
  { hash: `#ref=x&s=${PICK[2]}`, kind: 'scene', title: 'Bramble Crown', drawn: true },
  { hash: `#s=${PICK[3]}&g=${GOLDEN_G}`, kind: 'scene', title: 'Descending Glowvines', drawn: true }, // s 우선
  { hash: `#g=${GOLDEN_G}`, kind: 'link', drawn: true },
  { hash: `#x=1&g=${GOLDEN_G}`, kind: 'link', drawn: true },
  { hash: '#s=abc12', kind: 'blank', drawn: false }, // 5자 → 갤러리 경로 아님
  { hash: '#g=!!!!', kind: 'blank', drawn: false }, // 문자 집합 밖
  { hash: '#g=AAAA', kind: 'blank', drawn: false }, // 디코드 실패
  { hash: '#s=zzzzzzzz404x', kind: 'blank', drawn: false }, // 없는 id → 빈 홈(오류 화면 아님)
]

const results = []
const fails = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(`${name} ${detail}`)
}

const srv = LIVE ? null : await serve(OUT)
const BASE = LIVE || srv.base
const browser = await launch()
console.log(`base ${BASE}${LIVE ? ' (라이브)' : ` (out ${OUT})`}`)

async function ctx(seed = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await c.addInitScript((s) => {
    try {
      localStorage.setItem('sl.pourdemo.v1', '1') // 첫 방문 붓기 데모 끄기(빈 홈 캔버스가 비어 있어야 한다)
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v)
    } catch {}
  }, seed)
  // 라이브에서도 쓰기 0: GET·HEAD 아닌 /api/* 요청은 브라우저에서 끊는다(계측 비콘 포함)
  await c.route('**/api/**', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()))
  return c
}

/** 우물 캔버스에서 빈 색이 아닌 픽셀 비율(0~1) */
async function inkRatio(page) {
  const canvas = page.locator('.sl-well canvas').first()
  const png = await canvas.screenshot().catch(() => null)
  if (!png) return -1
  return page.evaluate(async (b64) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + b64
    await img.decode()
    const cv = new OffscreenCanvas(img.width, img.height)
    const g = cv.getContext('2d')
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, img.width, img.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 7) + Math.abs(d[i + 1] - 9) + Math.abs(d[i + 2] - 13) > 24) n++
    return n / (d.length / 4)
  }, png.toString('base64'))
}

// ① 골든셋 10
console.log('\n== 골든셋 공유 링크 10개(홈)')
{
  const c = await ctx()
  const page = await c.newPage()
  const gpu = await page.goto(BASE + '/').then(() => page.evaluate(async () => !!(await navigator.gpu?.requestAdapter?.())))
  check('WebGPU 어댑터(캔버스 검사 전제)', gpu, gpu ? '' : 'QA_GPU_ARGS 확인')
  // 기준선: 빈 유리의 비율(우물 가장자리·유리 반사 등 UI 픽셀). 장면 = 기준선 + 1%p 넘게.
  // #414부터 해시 없는 홈은 첫 장면으로 시작한다 → Clear로 비운 유리를 잰다
  await page.goto(BASE + '/', { waitUntil: 'load' })
  await page.waitForSelector('.sl-well[data-ready]', { timeout: 30_000 }).catch(() => {})
  const cleared = await page
    .getByRole('button', { name: 'Clear', exact: true })
    .click({ timeout: 10_000 })
    .then(() => true)
    .catch(() => false)
  await page.waitForTimeout(700)
  const blank = await inkRatio(page)
  console.log(`  빈 홈 기준선 ${(blank * 100).toFixed(1)}%`)
  // 기준선이 첫 장면(≈20%)을 품으면 아래 blank·장면 판정이 전부 뜻을 잃는다 — 여기서 멈춘다
  check('빈 유리 기준선(Clear 뒤 < 5%)', cleared && blank < 0.05, `cleared=${cleared} blank=${(blank * 100).toFixed(1)}%`)
  for (const g of GOLDEN) {
    const errors = []
    const onErr = (e) => errors.push(String(e).slice(0, 120))
    page.on('pageerror', onErr)
    await page.goto('about:blank')
    await page.goto(BASE + '/' + g.hash, { waitUntil: 'load' })
    await page.waitForFunction(() => {
      const k = document.querySelector('[data-sl-home]')?.getAttribute('data-sl-home')
      return k && k !== 'opening' && document.querySelector('.sl-well[data-ready]')
    }, null, { timeout: 30_000 }).catch(() => {})
    await page.waitForTimeout(700)
    const kind = await page.getAttribute('[data-sl-home]', 'data-sl-home').catch(() => null)
    const text = await page.locator('body').innerText().catch(() => '')
    const ink = await inkRatio(page)
    page.off('pageerror', onErr)
    const titleOk = !g.title || text.includes(g.title)
    const drawnOk = g.drawn ? ink > blank + 0.01 : ink >= 0 && ink < blank + 0.003
    check(`${g.hash.slice(0, 40)}${g.hash.length > 40 ? '…' : ''}`, kind === g.kind && titleOk && drawnOk && errors.length === 0, `kind=${kind}${g.title ? ` title=${titleOk}` : ''} ink=${(ink * 100).toFixed(1)}%${errors.length ? ' errors=' + errors.join('; ') : ''}`)
  }
  await c.close()
}

// ② 옛 저장 데이터
console.log('\n== 옛 저장 데이터(컷오버 전 prod 키·모양 그대로)')
{
  const DAY = 86_400_000
  const LAUNCH = Date.UTC(2026, 9, 9)
  const today = Math.max(1, Math.floor((Date.now() - LAUNCH) / DAY) + 1)
  // 옛 Spill 데일리: ticks·mask 없음. 어제·그제(연속) + 5일 전. 옛 챌린지 데일리: 10·11일 전 {stars, ink}
  const spill = { [today - 1]: { stars: 3, moves: 4 }, [today - 2]: { stars: 2, moves: 7 }, [today - 5]: { stars: 1, moves: 12 } }
  const legacy = { [today - 10]: { stars: 3, ink: 1200 }, [today - 11]: { stars: 1, ink: 3400 } }
  const solved = Object.keys(spill).length + Object.keys(legacy).length
  const seed = {
    'sandlab.spill-daily.v1': JSON.stringify(spill),
    'sandlab.daily.v1': JSON.stringify(legacy),
    'spill.v1.lvl.1-1': JSON.stringify({ v: 1, stars: 0b111, best: { moves: 3, ticks: 400, dug: 0 }, clears: 2 }),
    'spill.v1.lvl.1-2': JSON.stringify({ v: 1, stars: 0b001, best: { moves: 9, ticks: 900, dug: 0 }, clears: 1 }),
    'sandlab.mine': JSON.stringify([{ id: PICK[0], title: 'molten cascade', at: Date.now() - 86_400_000, seenVotes: 0, seenRemix: 0 }]),
    'sandlab.voted': JSON.stringify([PICK[1]]),
  }
  const c = await ctx(seed)
  const page = await c.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)))

  await page.goto(BASE + '/daily', { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  const count = await page.locator('.sl-st-count').innerText().catch(() => '')
  check('/daily 지층 병: 옛 두 키 합쳐 solved 수', count.toLowerCase().startsWith(`${solved} solved`), JSON.stringify(count))
  const run = await page.locator('.sl-st-run').innerText().catch((e) => 'ERR ' + e.message.slice(0, 80))
  check('/daily 연속(어제·그제 = 2-day run)', /2-day run/i.test(run), (run.match(/\d+-day run[^\n]*/i) ?? [run.slice(0, 200)])[0])

  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  const band = await page.getAttribute('.sl-strata', 'aria-label').catch(() => null)
  check('홈 지층 띠: N days', band === `${solved} days of daily puzzles`, JSON.stringify(band))

  await page.goto(BASE + '/play', { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  const s11 = await page.getAttribute('a.sl-pg-card[href="/play/1-1"]', 'data-stars').catch(() => null)
  const s12 = await page.getAttribute('a.sl-pg-card[href="/play/1-2"]', 'data-stars').catch(() => null)
  check('/play 별: spill.v1.lvl.1-1 = 3, 1-2 = 1', s11 === '3' && s12 === '1', `1-1=${s11} 1-2=${s12}`)

  await page.goto(BASE + '/gallery', { waitUntil: 'networkidle' })
  const yours = page.getByRole('tab', { name: /Yours/ }).or(page.getByRole('button', { name: /Yours/ })).first()
  await yours.click().catch(() => {})
  await page.waitForTimeout(2500)
  const wall = await page.locator('body').innerText().catch(() => '')
  check('/gallery Yours: sandlab.mine 장면이 보인다', wall.includes('molten cascade'), wall.includes('Nothing of yours') ? '빈 상태' : '')
  check('옛 저장 데이터 화면들 페이지 오류 0', errors.length === 0, errors.join('; '))
  await c.close()
}

// ③ prod 흔적
console.log('\n== prod 흔적(읽기 전용 안내·noindex 0)')
{
  const c = await ctx()
  const page = await c.newPage()
  for (const p of ['/', '/gallery', '/daily', '/play/1-1']) {
    await page.goto(BASE + p, { waitUntil: 'networkidle' })
    const ro = await page.locator('[data-sl-read-only]').count()
    const noindex = await page.locator('meta[name="robots"][content*="noindex"]').count()
    const shell = await page.evaluate(() => document.documentElement.className)
    check(`${p} 읽기 전용 안내 0 · noindex 0 · 새 셸`, ro === 0 && noindex === 0 && !!shell, `ro=${ro} noindex=${noindex} html.class=${JSON.stringify(shell.slice(0, 40))}`)
  }
  await c.close()
}

// ④ 홈 첫 5초(#414)
console.log('\n== 홈 첫 5초(#414): 첫 장면 · 무GPU 1-1')
{
  const c = await ctx() // 데모 붓기 끔 — 첫 장면만으로 차 있어야 한다
  const page = await c.newPage()
  await page.goto(BASE + '/', { waitUntil: 'load' })
  const t0 = Date.now()
  // 엔진 준비(WebGPU init)를 기다린다 — 느린 기계에서 준비 전을 재서 '빈 유리'로 오판하지 않게. 준비까지 걸린 시간은 함께 적는다
  await page.waitForSelector('.sl-well[data-ready]', { timeout: 30_000 }).catch(() => {})
  const readyMs = Date.now() - t0
  await page.waitForTimeout(Math.max(0, 1000 - readyMs))
  const kind = await page.getAttribute('[data-sl-home]', 'data-sl-home').catch(() => null)
  const ink = await inkRatio(page)
  check('첫 로드 1초 뒤(엔진 준비 뒤) 우물 비어 있지 않은 픽셀 ≥ 10%', kind === 'start' && ink >= 0.1, `kind=${kind} ink=${(ink * 100).toFixed(1)}% ready=${readyMs}ms`)
  await c.close()
}
{
  const c = await ctx() // 390×844
  await c.addInitScript(() => {
    try {
      Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true })
    } catch {}
    // 첫 로드 CLS — SSR은 GPU 쪽으로 그리고 마운트 뒤 무GPU 쪽으로 바뀐다.
    // hadRecentInput으로 거르지 않는다: 헤드리스는 입력이 없어도 첫 로드 직후 이동에 hadRecentInput=true를 단다(#423 리뷰 재현에서 0.143이 걸러져 0으로 보였다).
    // 아래 CLS를 읽기 전까지 입력을 주지 않으니 전부 더한다
    window.__cls = 0
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    } catch {}
  })
  const page = await c.newPage()
  await page.goto(BASE + '/', { waitUntil: 'load' })
  await page.waitForSelector('[data-sl-home="no-gpu"]', { timeout: 15_000 }).catch(() => {})
  const kind = await page.getAttribute('[data-sl-home]', 'data-sl-home').catch(() => null)
  const l11 = page.locator('main a[href="/play/1-1"]').first()
  const seen = await l11.isVisible().catch(() => false)
  const text = seen ? (await l11.innerText()).trim() : ''
  check('무GPU 홈에 /play/1-1 링크가 보인다', kind === 'no-gpu' && seen, `kind=${kind} text=${JSON.stringify(text)}`)
  // 실루엣(load 뒤 유휴)·벽 목록까지 자리 잡을 때를 기다려 잰다
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2000)
  const cls = await page.evaluate(() => window.__cls)
  check('무GPU 홈 390 첫 로드 CLS ≤ 0.05', kind === 'no-gpu' && cls <= 0.05, `cls=${cls.toFixed(4)}`)
  // 포커스 링: Tab으로 'Solve today'(보조 CTA)에 가서, 포커스 있을 때와 없을 때 모양이 다른지(preview keys 검사와 같은 판정)
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' })
  await page.evaluate(() => {
    document.activeElement?.blur?.()
    window.scrollTo(0, 0)
  })
  // 보조 CTA의 모양(포커스 중이 아니면 null — 판정은 포커스 있을 때와 없을 때의 차이)
  const look = (onlyFocused) => {
    const el = document.querySelector('main a.sl-cta-quiet')
    if (!el || (onlyFocused && document.activeElement !== el)) return null
    const cs = getComputedStyle(el)
    return `${cs.outlineStyle}|${cs.outlineWidth}|${cs.boxShadow}`
  }
  let focused = null
  for (let i = 0; i < 40 && !focused; i++) {
    await page.keyboard.press('Tab')
    focused = await page.evaluate(look, true)
  }
  await page.evaluate(() => document.activeElement?.blur?.())
  const rest = await page.evaluate(look, false)
  check('무GPU 홈 Solve today(보조 CTA) 포커스 링', !!focused && focused !== rest, `focus=${focused} rest=${rest}`)
  await c.close()
}

// ⑤ 오늘 카드 피할 목표(#311 리뷰: 2줄 말줄임에 밀려 390 No.62에서 'skull pot' 앞에서 잘리고 No.67에서는 390·1366 모두 안 보였다)
console.log('\n== 오늘 카드 피할 목표(#311): No.60~75 × 기본 홈 390·1366 · 무GPU 390')
{
  const DAY = 86_400_000
  const LAUNCH = Date.UTC(2026, 9, 9)
  const NS = Array.from({ length: 16 }, (_, k) => 60 + k)
  // 정답: 날짜 → 판 → 피할 목표 문장(소스의 dailyIdFor·describeLevel·avoidLine). 화면 글자를 정답으로 쓰지 않는다
  const code = `import { dailyIdFor } from '@/lib/spill/client/daily'; import { levelById } from '@/lib/spill/client/catalog'; import { describeLevel } from '@/lib/spill/client/describe'; import { LEVELS } from '@/lib/spill/levels'; import { avoidLine } from '@/ui-next/spill/goalLine'; console.log(JSON.stringify(Object.fromEntries(${JSON.stringify(NS)}.map((n) => { const l = levelById(LEVELS, dailyIdFor(n)); return [n, { id: l.id, avoid: avoidLine(describeLevel(l).warnings) }] }))))`
  const want = JSON.parse(execFileSync('npx', ['tsx', '--eval', code], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').pop())
  const withAvoid = NS.filter((n) => want[n].avoid)
  check('정답표: No.60~75에 피할 목표가 있는 날 ≥ 4', withAvoid.length >= 4, withAvoid.map((n) => `No.${n} ${want[n].id}`).join(', '))
  const VIEWS = [
    { name: '390', home: 'gpu', opt: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { name: '1366', home: 'gpu', opt: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 } },
    { name: '390 무GPU', home: 'no-gpu', opt: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
  ]
  for (const v of VIEWS) {
    const c = await browser.newContext(v.opt)
    await c.addInitScript((noGpu) => {
      try {
        localStorage.setItem('sl.pourdemo.v1', '1')
        if (noGpu) Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true })
      } catch {}
    }, v.home === 'no-gpu')
    await c.route('**/api/**', (r) => r.abort()) // 이 구역은 API가 필요 없다(방문자 줄은 빈 줄)
    const page = await c.newPage()
    const bad = []
    for (const n of NS) {
      await page.clock.setFixedTime(new Date(LAUNCH + (n - 1) * DAY + 12 * 3_600_000))
      await page.goto(BASE + '/', { waitUntil: 'load' })
      await page
        .waitForFunction((n) => document.querySelector('#sl-today-h')?.closest('section')?.querySelector('.sl-today-kicker')?.textContent?.includes(`No.${n}`), n, { timeout: 15_000 })
        .catch(() => {})
      const r = await page.evaluate(() => {
        const sec = document.querySelector('#sl-today-h')?.closest('section')
        const cardEl = sec?.querySelector('.sl-today')
        if (!sec || !cardEl) return null
        const card = cardEl.getBoundingClientRect()
        const goal = sec.querySelector('.sl-today-goal')
        const el = sec.querySelector('.sl-today-avoid')
        const out = { kind: document.querySelector('[data-sl-home]')?.getAttribute('data-sl-home'), kicker: sec.querySelector('.sl-today-kicker')?.textContent, cardH: Math.round(card.height), goalH: goal ? Math.round(goal.getBoundingClientRect().height) : -1, avoid: null }
        if (!el) return out
        const cs = getComputedStyle(el)
        const range = document.createRange()
        range.selectNodeContents(el)
        const lines = [...range.getClientRects()].filter((q) => q.width > 0 && q.height > 0)
        // 잘림: 요소 안 넘침(말줄임·line-clamp·overflow) · 줄 rect가 카드 밖 · 보이지 않음
        const inCard = (q) => q.left >= card.left - 0.5 && q.right <= card.right + 0.5 && q.top >= card.top - 0.5 && q.bottom <= card.bottom + 0.5
        let clipAnc = ''
        for (let a = el.parentElement; a && a !== cardEl.parentElement; a = a.parentElement) {
          const s = getComputedStyle(a)
          if (s.overflow !== 'visible' || s.overflowX !== 'visible' || s.overflowY !== 'visible') {
            const b = a.getBoundingClientRect()
            if (lines.some((q) => q.top < b.top - 0.5 || q.bottom > b.bottom + 0.5 || q.left < b.left - 0.5 || q.right > b.right + 0.5)) clipAnc = a.className
          }
        }
        out.avoid = {
          text: el.textContent,
          lines: lines.length,
          overflow: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
          clamp: cs.webkitLineClamp && cs.webkitLineClamp !== 'none' ? cs.webkitLineClamp : '',
          ellipsis: cs.textOverflow === 'ellipsis',
          hidden: cs.visibility !== 'visible' || Number(cs.opacity) < 1 || cs.display === 'none',
          outside: lines.filter((q) => !inCard(q)).length,
          clipAnc,
          px: parseFloat(cs.fontSize),
        }
        return out
      })
      const w = want[n].avoid
      const why = []
      if (!r) why.push('오늘 카드 없음')
      else {
        // 기본 홈 = GPU 쪽(start·blank·scene 등 진입 종류는 무관), 무GPU 홈 = 'no-gpu'
        if (v.home === 'no-gpu' ? r.kind !== 'no-gpu' : !r.kind || r.kind === 'no-gpu') why.push(`홈=${r.kind}`)
        if (!r.kicker?.includes(`No.${n}`)) why.push(`kicker=${JSON.stringify(r.kicker)}`)
        if (r.cardH !== 152) why.push(`카드 높이 ${r.cardH}≠152`)
        if (r.goalH > 40) why.push(`목표 줄 ${r.goalH}px > 2줄`)
        if (!w && r.avoid) why.push(`피할 목표 없는 날인데 줄 ${JSON.stringify(r.avoid.text)}`)
        if (w && !r.avoid) why.push(`피할 줄 없음(정답 ${JSON.stringify(w)})`)
        if (w && r.avoid) {
          const a = r.avoid
          if (a.text !== w) why.push(`글자 ${JSON.stringify(a.text)}≠${JSON.stringify(w)}`)
          if (a.overflow || a.clamp || a.ellipsis) why.push(`잘림 overflow=${a.overflow} clamp=${a.clamp} ellipsis=${a.ellipsis}`)
          if (a.hidden) why.push('안 보임')
          if (a.outside || a.clipAnc) why.push(`카드 밖 줄 ${a.outside}${a.clipAnc ? ` 조상 잘림 ${a.clipAnc}` : ''}`)
          if (a.px < 12) why.push(`${a.px}px < 12`)
        }
      }
      if (why.length) bad.push(`No.${n} ${want[n].id}: ${why.join(' · ')}`)
      // 같은 날 데일리 시작 화면(같은 규칙)의 피할 줄과 글자가 같다 — 기본 홈 뷰만(시작 화면은 GPU와 무관)
      if (v.home === 'gpu' && w) {
        await page.goto(BASE + '/daily', { waitUntil: 'load' })
        const ds = await page.locator('.sl-ds-avoid').first().innerText({ timeout: 10_000 }).catch(() => null)
        if (ds?.trim() !== w) bad.push(`No.${n} ${want[n].id}: /daily 피할 줄 ${JSON.stringify(ds)}≠${JSON.stringify(w)}`)
      }
    }
    check(`${v.name} 오늘 카드 피할 목표 전부 보임 · 카드 152 · 목표 ≤2줄 (No.60~75, 피할 날 ${withAvoid.length})`, bad.length === 0, bad.join(' | '))
    await c.close()
  }
}

await browser.close()
srv?.close?.()
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ base: BASE, when: new Date().toISOString(), results, fails }, null, 2))
console.log(`\n${results.length - fails.length}/${results.length} 통과`)
process.exit(fails.length ? 1 : 0)
