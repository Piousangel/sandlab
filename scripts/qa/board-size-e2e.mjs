#!/usr/bin/env node
/**
 * /play/[id] 보드 크기·크롬 DOM 단언(카드 #187, D-1202-13) — prod 빌드(out/, ui-next 셸)를 4뷰포트로 열어 잰다.
 *
 *   pnpm run build:prod && node scripts/qa/board-size-e2e.mjs [--out <dir>] [--json r.json] [--mutate] [--fails] [--mid 1-3]
 *
 * 기본(빠름): 390×844·375×667(모바일 dpr 2) · 1366×768·1440×900(dpr 1) × /play/1-1·1-3·2-2
 *   - 보드(`[data-spill-board]`) = 320/240/320/480 폭(높이 ×1.5), 단위 px 그대로(boardSize.test.ts 표와 같다)
 *   - 그린 높이 = 예산: 진행 줄·도구 트레이 높이가 인라인 예산과 같고, 진행 줄 안 버튼이 줄 밖으로 넘치지 않는다
 *   - 보드 밖 크롬(헤더~도구)이 첫 화면(vh) 안 — 스크롤 없이 Run
 * --mutate  오답 검사: 데스크톱 진행 줄에 5px을 더하는 CSS를 주입해 위 단언이 빨개지는지 본다(빨개야 정상, exit 1).
 * --fails   1-3 왼쪽 마개만 판 오답 런을 반복해 Hint·Watch 문을 잰다(intro 3회 / --mid면 5회 + 힌트 2단 열기):
 *   - Watch: 44×44 이상(데스크톱 포함), Hint와 다른 자리(진행 줄 밖)·다른 모양(class), 누르면 바로 재생하지 않고 확인 1단계
 *   - 같은 이름(접근 이름)의 버튼 0
 * --mid <id> 그 판이 tier mid로 빌드된 out/(임시 빌드)이라고 보고 힌트 게이트를 잰다:
 *   - 실패 0회: 레벨 힌트·'If you are stuck' 문장이 화면 글자(innerText)에 0개, 서버 HTML에는 그대로(단어 수 유지)
 *   - 실패 2회 → 'Show a hint' 열림, 실패 4회 → stuck 문장 열림
 *   mid가 아닌 판(intro)은 지금 그대로 보이는지 같이 본다.
 *
 * 분석 요청은 보내지 않는다: 서버는 /api/*를 404로 끊고(prod 프록시 없음), 브라우저도 분석·광고 요청을 route abort.
 * 하나라도 틀리면 exit 1.
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROOT, launch } from './lib/deps.mjs'
import { serve } from './lib/server.mjs'

const argv = process.argv.slice(2)
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const JSON_OUT = opt('--json', '')
const SHOTS = opt('--shots', '')
const MUTATE = argv.includes('--mutate')
const FAILS = argv.includes('--fails')
const MID = opt('--mid', '')
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/

export const VIEWS = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, board: 320 },
  { name: '375x667', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, board: 240 },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, board: 320 },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, board: 480 },
]
const PAGES = ['/play/1-1', '/play/1-3', '/play/2-2']

const results = []
const fails = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) fails.push(`${name} ${detail}`)
}

const srv = await serve(OUT, 0, { api: 'none' })
const BASE = srv.base
const browser = await launch()
console.log(`base ${BASE} (out ${OUT})${MUTATE ? ' [mutate: 데스크톱 진행 줄 +5px]' : ''}`)

async function open(view, path) {
  const { name: _n, board: _b, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  await ctx.route(BLOCK, (r) => r.abort())
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  const page = await ctx.newPage()
  if (MUTATE) await ctx.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style')
      s.textContent = '.sl-spill[data-desk] .sl-sp-line{height:29px!important}'
      document.head.appendChild(s)
    })
  })
  await page.goto(BASE + path, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await page.waitForTimeout(600)
  return { ctx, page }
}

/** 보드·크롬 기하 */
async function geometry(page) {
  return page.evaluate(() => {
    const r = (el) => (el ? el.getBoundingClientRect().toJSON() : null)
    const q = (s) => document.querySelector(s)
    const line = q('.sl-sp-line')
    const lineR = r(line)
    const overflow = [...(line?.querySelectorAll('button') ?? [])]
      .map((b) => ({ name: b.getAttribute('aria-label') || b.innerText.trim(), r: b.getBoundingClientRect() }))
      .filter((b) => b.r.width > 0 && (b.r.top < lineR.top - 0.5 || b.r.bottom > lineR.bottom + 0.5))
      .map((b) => `${b.name} ${Math.round(b.r.height)}px`)
    return {
      board: r(q('[data-spill-board]')),
      line: lineR,
      lineBudget: parseFloat(line?.style.height || 'NaN'),
      tools: r(q('.sl-sp-tools')),
      toolsBudget: parseFloat(q('.sl-sp-tools')?.style.height || 'NaN'),
      lineOverflow: overflow,
      vh: innerHeight,
    }
  })
}

for (const view of VIEWS) {
  for (const path of PAGES) {
    const { ctx, page } = await open(view, path)
    const g = await geometry(page)
    const tag = `${view.name} ${path}`
    check(`${tag} 보드 ${view.board}×${view.board * 1.5}`, Math.abs(g.board.width - view.board) < 0.5 && Math.abs(g.board.height - view.board * 1.5) < 0.5, `${g.board.width}×${g.board.height}`)
    check(`${tag} 진행 줄 높이 = 예산`, Math.abs(g.line.height - g.lineBudget) < 0.5, `${g.line.height} vs ${g.lineBudget}`)
    check(`${tag} 도구 트레이 높이 = 예산`, Math.abs(g.tools.height - g.toolsBudget) < 0.5, `${g.tools.height} vs ${g.toolsBudget}`)
    check(`${tag} 진행 줄 버튼 넘침 0`, g.lineOverflow.length === 0, g.lineOverflow.join(', '))
    check(`${tag} 도구가 첫 화면 안`, g.tools.bottom <= g.vh + 0.5, `tools bottom ${g.tools.bottom} / vh ${g.vh}`)
    await ctx.close()
  }
}

// ---------- 힌트 게이트(--mid) ----------
async function serverText(path) {
  const html = await (await fetch(BASE + path)).text()
  return html
}
/** 서버 HTML에서 판별 문장(레벨 힌트·stuck) 뽑기 — 화면 상태와 무관하게 '무엇을 숨겨야 하나'의 정답지 */
async function secrets(page, path) {
  const html = await serverText(path)
  return page.evaluate((h) => {
    const d = new DOMParser().parseFromString(h, 'text/html')
    const hint = d.querySelector('.sl-la-hint p')?.textContent?.trim() || null
    const h3 = [...d.querySelectorAll('h3')].find((e) => /If you are stuck/.test(e.textContent))
    const stuck = h3 ? [...(h3.nextElementSibling?.querySelectorAll('li') ?? [])].map((li) => li.textContent.trim()) : []
    return { hint, stuck }
  }, html)
}
const visibleText = (page, screens = 2) =>
  page.evaluate((n) => {
    // 첫 n 화면 안에 그려진 글자만(innerText는 hidden·display:none을 뺀다)
    const out = []
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const t = walk.currentNode
      const el = t.parentElement
      if (!el || !t.textContent.trim()) continue
      if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ visibilityProperty: true })) continue
      const rg = document.createRange()
      rg.selectNodeContents(t)
      const rr = rg.getBoundingClientRect()
      if (rr.width === 0 || rr.top + scrollY > innerHeight * n) continue
      out.push(t.textContent.trim())
    }
    return out.join('\n')
  }, screens)

// ---------- 오답 런(1-3 왼쪽 마개만) ----------
async function failOnce(page) {
  const run = page.locator('[data-spill-run]')
  if ((await run.innerText()).trim() === 'Retry') {
    await run.click()
    await page.waitForFunction(() => document.querySelector('[data-spill-run]')?.innerText.trim() === 'Run')
  }
  const placed = await page.evaluate(() => document.querySelector('[data-testid=hud-moves]')?.innerText ?? '')
  if (!/^1\b|\b1 move|1\s*\/|1 \//.test(placed)) {
    const ov = page.locator('[data-spill-board] canvas').last()
    const q = await ov.boundingBox()
    const px = (tx, ty) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
    const [ax, ay] = px(9, 9)
    const [bx, by] = px(9, 12)
    await page.mouse.move(ax, ay)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
    await page.mouse.up()
    await page.waitForTimeout(200)
  }
  await run.click()
  // 배속(있으면 4x) — 실패 판정 벽시계만 줄인다
  for (let k = 0; k < 2; k++) {
    await page.waitForTimeout(400)
    const sp = page.locator('.sl-sp-speed')
    if (await sp.isEnabled().catch(() => false)) await sp.click().catch(() => {})
  }
  try {
    await page.waitForFunction(() => document.querySelector('[data-spill-run]')?.innerText.trim() === 'Retry', null, { timeout: 300_000 }) // 부하(load 40+)에서 시뮬이 느려 실패 판정이 늦다
  } catch (e) {
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/timeout-${Date.now()}.png` })
    console.log('timeout 상태:', await page.evaluate(() => [document.querySelector('[data-spill-run]')?.innerText, document.querySelector('.sl-sp-msg')?.innerText, document.querySelector('[data-testid=hud-moves]')?.innerText]))
    throw e
  }
  await run.click() // Retry → 준비 화면(놓은 수 유지)
  await page.waitForFunction(() => document.querySelector('[data-spill-run]')?.innerText.trim() === 'Run')
  await page.waitForTimeout(250)
}

async function buttons(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, a[href]')]
      .filter((b) => {
        const r = b.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && b.checkVisibility?.({ visibilityProperty: true }) !== false && !b.closest('[inert],[hidden]')
      })
      .map((b) => {
        const r = b.getBoundingClientRect()
        return { tag: b.tagName, name: (b.getAttribute('aria-label') || b.innerText || '').trim().replace(/\s+/g, ' '), cls: b.className, w: r.width, h: r.height, top: r.top, inLine: !!b.closest('.sl-sp-line') }
      }),
  )
}

if (FAILS || MID) {
  for (const view of VIEWS.filter((v) => v.name !== '375x667')) {
    const path = '/play/1-3'
    const { ctx, page } = await open(view, path)
    const tag = `${view.name} ${path}${MID ? ' (mid)' : ''}`
    const sec = await secrets(page, path)
    const shot = (n) => SHOTS && page.screenshot({ path: `${SHOTS}/${view.name}-1-3${MID ? '-mid' : ''}-${n}.png`, fullPage: false })
    const allSec = [sec.hint, ...sec.stuck].filter(Boolean)
    const seen = async () => {
      const t = await visibleText(page)
      return allSec.filter((s) => t.includes(s))
    }
    await shot('fail0')
    if (MID) {
      check(`${tag} 서버 HTML에 힌트·stuck 문장 그대로(단어 수 유지)`, !!sec.hint && sec.stuck.length > 0, `hint ${!!sec.hint} stuck ${sec.stuck.length}`)
      const s0 = await seen()
      check(`${tag} 실패 0회: 첫 두 화면 글자에 판별 문장 0개`, s0.length === 0, s0.join(' | ').slice(0, 160))
      const full0 = await page.evaluate(() => document.body.innerText)
      check(`${tag} 실패 0회: 페이지 전체 글자에도 0개`, allSec.every((s) => !full0.includes(s)))
    } else {
      const full0 = await page.evaluate(() => document.body.innerText)
      check(`${tag} intro: 'Show a hint'·stuck 문장 지금 그대로 보임`, full0.includes('Show a hint') && sec.stuck.every((s) => full0.includes(s)))
    }
    const need = MID ? 5 : 3
    for (let k = 1; k <= need; k++) {
      await failOnce(page)
      if (MID && k === 2) {
        const full = await page.evaluate(() => document.body.innerText)
        check(`${tag} 실패 2회: 'Show a hint' 열림·stuck은 아직 닫힘`, full.includes('Show a hint') && sec.stuck.every((s) => !full.includes(s)))
        await shot('fail2')
        // 힌트 1단 열기(Hint 버튼 — 모바일 진행 줄, 데스크톱 판 오른쪽·사이드바, #216)
        await page.locator('.sl-sp-hintbtn', { hasText: /^Hint$/ }).click()
      }
      if (MID && k === 4) {
        const full = await page.evaluate(() => document.body.innerText)
        check(`${tag} 실패 4회: stuck 문장 열림`, sec.stuck.every((s) => full.includes(s)))
        const h2 = page.locator('.sl-sp-hintbtn', { hasText: /^Hint 2$/ })
        if (await h2.count()) await h2.click()
      }
    }
    await page.waitForTimeout(300)
    await shot('watch')
    const bs = await buttons(page)
    const watch = bs.find((b) => /watch|solution/i.test(b.name))
    const hint = bs.find((b) => /^Show hint|^Hint/.test(b.name))
    check(`${tag} Watch 버튼 보임`, !!watch, bs.map((b) => b.name).join(','))
    if (watch) {
      check(`${tag} Watch ≥44×44`, watch.w >= 44 && watch.h >= 44, `${Math.round(watch.w)}×${Math.round(watch.h)}`)
      check(`${tag} Watch는 진행 줄(Hint 자리) 밖`, !watch.inLine)
      check(`${tag} Watch 모양 ≠ Hint 모양`, !/\bsl-sp-watch\b/.test(watch.cls) && !/\bsl-sp-stone\b/.test(watch.cls), watch.cls)
    }
    // 같은 이름 '버튼'(링크는 같은 곳으로 가는 같은 이름이 정상 — 헤더 뒤로·패널 All levels)
    const names = bs.filter((b) => b.tag === 'BUTTON').map((b) => b.name).filter(Boolean)
    const dup = names.filter((n, i) => names.indexOf(n) !== i)
    check(`${tag} 같은 이름 버튼 0`, dup.length === 0, [...new Set(dup)].join(', '))
    if (watch) {
      await page.getByRole('button', { name: watch.name, exact: true }).click()
      await page.waitForTimeout(500)
      const replay = await page.evaluate(() => document.querySelector('.sl-sp-msg')?.innerText.includes('Solution replay') ?? false)
      check(`${tag} Watch 한 번 탭으로 바로 재생하지 않음(확인 1단계)`, !replay)
      await shot('confirm')
      const confirm = page.getByRole('button', { name: /Play the solution/ })
      if (await confirm.count()) {
        const cb = await confirm.boundingBox()
        check(`${tag} 확인 버튼 ≥44px`, cb.height >= 44 && cb.width >= 44, `${Math.round(cb.width)}×${Math.round(cb.height)}`)
        await confirm.click()
        await page.waitForTimeout(800)
        const replay2 = await page.evaluate(() => document.querySelector('.sl-sp-msg')?.innerText.includes('Solution replay') ?? false)
        check(`${tag} 확인 뒤 해답 재생`, replay2)
      } else check(`${tag} 확인 버튼 있음`, false)
    }
    void hint
    await ctx.close()
  }
}

await browser.close()
srv.close()
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ base: BASE, mutate: MUTATE, mid: MID, results }, null, 2))
console.log(`\n${results.length - fails.length}/${results.length} OK`)
if (fails.length) {
  console.log('실패:\n' + fails.map((f) => '  - ' + f).join('\n'))
  process.exit(1)
}
