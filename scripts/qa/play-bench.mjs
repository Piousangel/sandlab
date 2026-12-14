/**
 * /play 장면 bench(카드 #338, D-1210-01) — 두 빌드(끈 쪽 A / 켠 쪽 B)를 **같은 회차**에서 번갈아 재고 D-1210-01 판정 4개를 낸다.
 * #295(fx 클리어 카드)·#297(다음 렌더 ㉮′)가 같이 쓰는 판정 도구다. src 변경 0, `scripts/qa/**`만.
 *
 *   npx tsx scripts/qa/play-bench.mjs --a <URL|빌드 폴더> [--b <URL|빌드 폴더>] [--path /play/1-3] [--scenes ready,run,clear]
 *     [--ms 3000] [--runs 3] [--cpu 4] [--query-a ?x] [--query-b ?y] [--sha-a <sha>] [--sha-b <sha>]
 *     [--style-a v2] [--style-b v2] [--burn-b <ms>] [--real-date] [--json <파일>]
 *   - 시계 고정(#341 `scripts/qa/board-read.mts` 관례): 페이지의 Date를 board-read와 같은 고정 시각(2026-12-10T00:00:00Z)에서 시작시키고
 *     시간대를 Asia/Seoul로 고정한다(play-bench/clock.mjs). rAF·performance.now·타이머는 진짜 그대로라 프레임 간격을 그대로 잰다
 *     (page.clock은 rAF까지 가짜로 바꿔 bench에 못 쓴다 — 회차마다 가짜 시계가 아닌지 확인하고, 가짜면 멈춘다). `--real-date`면 날짜 고정을 끈다.
 *   - 판정 장면(run·clear)을 하나도 재지 않으면 '참고만'이고 exit 3, JSON pass = null.
 *   - `--burn-b 6`: B에 프레임마다 6ms 바쁜 루프를 넣는 양성 대조 — 도구가 무거운 쪽을 FAIL로 잡는지 확인할 때만 쓴다.
 *   - A = 기준(끈 빌드·main), B = 후보(켠 빌드·브랜치). `--b`를 빼면 A를 두 번 잰다(자기 비교 — 반드시 PASS여야 도구를 믿는다).
 *   - 같은 SHA에서 플래그만 켜고 끄려면 `--a out --b out --query-b '?board=…'`처럼 쿼리만 다르게 준다.
 *   - 빌드 폴더는 `scripts/qa/lib/server.mjs`로 띄운다(`/api/**` 404). URL이면 `?ref=qa`를 붙이고 `/api/**`·분석·광고 요청은 abort.
 *   - 390×844 dpr2(모바일·터치), CDP CPU 스로틀 4배, 회차 `--runs`번. 회차마다 A·B 순서를 뒤집는다(A,B / B,A / …) — 기계 부하 흐름을 상쇄.
 *   - 장면(한 페이지에서 차례로):
 *       ready = 보드 준비 + 1000ms 뒤부터 `--ms`
 *       run   = 레벨의 dev 해답(dig·line)을 끌기로 놓고 Run을 누른 순간부터 `--ms`(먼저 클리어되면 거기까지)
 *       clear = 클리어(결과 판 `.sl-rs` 또는 data-state=clear)가 나타난 순간부터 `--ms` — fx 카드 등장·별 찍힘 구간
 *   - 지표(장면마다): rAF 간격 p95(ms)·fps·50ms 넘는 프레임 수, 메인 스레드 점유율 = CDP `Performance.getMetrics` TaskDuration 증가 ÷ 벽시계 구간(%).
 *     회차 중앙값을 쓰고, 회차 간 흔들림(최대−최소)을 p95·점유율 모두 출력한다.
 *
 * 판정(D-1210-01, 넷 다 같은 회차, 판정 장면 = run·clear. ready는 참고):
 *   ① p95(B) − p95(A) ≤ +1ms  ② p95(B) ≤ 17.5ms  ③ 점유율(B) − 점유율(A) ≤ +3%p  ④ B의 50ms+ 프레임 = 0(전 회차 합)
 *   하나라도 어기면 exit 1. 기준(A) 점유율 ≥85%(기계 포화)면 PASS·FAIL 없이 '측정 무효' exit 2. 결과 JSON에 두 쪽의 SHA·boardStyle·브라우저·회차별 원값을 남긴다.
 *
 * 왜 p95 ≤16.7이 아닌가: 라이브 /play/1-3은 CPU 4배·1배 모두 p95 16.7/16.8ms — 60Hz 프레임 간격에 묶여 현행 렌더도 FAIL한다(#338 본문).
 * 리눅스 컨테이너에서는 GPU가 없어 `QA_GPU_ARGS`(예: '--use-angle=swiftshader')를 준다. 절대값은 기계마다 다르므로 같은 기계·같은 회차의 차이로 판정한다.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { ROOT, launch } from './lib/deps.mjs'
import { serve } from './lib/server.mjs'
import { LEVELS } from '../../src/lib/spill/levels'
import { JUDGED, LIMITS, SATURATED_OCC, benchOutcome, frameStats, judge, r1 } from './play-bench/judge.mjs'
import { CLOCK_T0, TIMEZONE, fixDate } from './play-bench/clock.mjs'

const argv = process.argv.slice(2)
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)

const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality|cloudflareinsights/
const VIEW = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

function isDir(x) {
  try {
    return statSync(resolve(ROOT, x)).isDirectory()
  } catch {
    return false
  }
}
function guessSha(src) {
  if (!isDir(src)) return null
  const dir = resolve(ROOT, src)
  // scripts/qa/blind/prepare.mts가 만든 폴더면 build.json에 commit이 있다
  for (const f of [join(dir, 'build.json'), join(dir, '..', 'build.json')])
    if (existsSync(f)) {
      try {
        return JSON.parse(readFileSync(f, 'utf8')).commit ?? null
      } catch {}
    }
  if (dir === resolve(ROOT, 'out')) {
    try {
      const sha = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { cwd: ROOT }).toString().trim()
      const dirty = execFileSync('git', ['status', '--porcelain', '--', 'src'], { cwd: ROOT }).toString().trim()
      return dirty ? `${sha}+dirty(src)` : sha
    } catch {}
  }
  return null
}

async function main() {
  const A_SRC = arg('--a')
  if (!A_SRC) throw new Error('--a <URL|빌드 폴더> 가 필요하다 (--b를 빼면 자기 비교)')
  const B_SRC = arg('--b', A_SRC)
  const PATH = arg('--path', '/play/1-3')
  const SCENES = arg('--scenes', 'ready,run,clear').split(',')
  const MS = Number(arg('--ms', '3000'))
  const RUNS = Number(arg('--runs', '3'))
  const CPU = Number(arg('--cpu', '4'))
  const JSON_OUT = arg('--json', '')
  const CLOCK = argv.includes('--real-date') ? null : CLOCK_T0
  const levelId = PATH.match(/\/play\/([^/?#]+)/)?.[1]
  const def = LEVELS.find((l) => l.id === levelId)
  if (!def) throw new Error(`레벨 ${levelId} 없음 — --path /play/<id>`)
  const moves = (def.dev ?? []).filter((x) => x[1] === 'dig' || x[1] === 'line')
  if (SCENES.some((s) => s !== 'ready') && !moves.length) throw new Error(`${levelId}에 dev 해답(dig·line)이 없어 run·clear를 잴 수 없다`)

  const servers = []
  const side = async (key, src) => {
    let base
    let ref = ''
    if (isDir(src)) {
      const srv = await serve(resolve(ROOT, src), 0, { api: 'none' })
      servers.push(srv)
      base = srv.base
    } else {
      base = src.replace(/\/$/, '')
      ref = 'ref=qa'
    }
    const q = arg(`--query-${key}`, '').replace(/^\?/, '')
    const query = [q, ref].filter(Boolean).join('&')
    return { key, src, url: base + PATH + (query ? `?${query}` : ''), sha: arg(`--sha-${key}`) ?? (key === 'b' && !argv.includes('--b') ? arg('--sha-a') : undefined) ?? guessSha(src) ?? 'unknown', styleArg: arg(`--style-${key}`), burn: Number(arg(`--burn-${key}`, '0')) }
  }
  const sides = { a: await side('a', A_SRC), b: await side('b', B_SRC) }
  const browser = await launch()
  const browserVersion = browser.version()
  console.log(`play-bench ${PATH} · 장면 ${SCENES.join(',')} · ${MS}ms × ${RUNS}회 · CPU ${CPU}배 · 390 dpr2 · ${browserVersion} · 날짜 ${CLOCK === null ? '진짜' : `고정 ${new Date(CLOCK).toISOString()}부터`}`)
  for (const s of Object.values(sides)) console.log(`  ${s.key.toUpperCase()} ${s.url}  sha ${s.sha}${s.burn ? `  burn ${s.burn}ms/프레임(양성 대조)` : ''}`)

  async function once(s) {
    const ctx = await browser.newContext({ ...VIEW, reducedMotion: 'no-preference', timezoneId: TIMEZONE })
    await ctx.route(BLOCK, (r) => r.abort())
    // 시계 고정 — 앱 스크립트보다 먼저(첫 init script). Date만 옮긴다
    await ctx.addInitScript({ content: 'window.__name = (f) => f' }) // tsx keepNames(board-read.mts와 같다)
    if (CLOCK !== null) await ctx.addInitScript(fixDate, CLOCK)
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('spill.v1.sound', '0')
      } catch {}
      window.__benchF = null
      const loop = (t) => {
        if (window.__benchF) window.__benchF.push(t)
        requestAnimationFrame(loop)
      }
      requestAnimationFrame(loop)
    })
    // 판별력 검사(양성 대조): 프레임마다 burn ms씩 메인 스레드를 붙잡는다 — 일부러 무거운 B가 FAIL하는지 본다
    if (s.burn > 0)
      await ctx.addInitScript((ms) => {
        const hog = () => {
          const t = performance.now()
          while (performance.now() - t < ms);
          requestAnimationFrame(hog)
        }
        requestAnimationFrame(hog)
      }, s.burn)
    const page = await ctx.newPage()
    await page.goto(s.url, { waitUntil: 'load' })
    await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]', { timeout: 60_000 })
    await page.evaluate(() => document.fonts.ready)
    const style = s.styleArg ?? (await page.evaluate(() => (document.querySelector('[data-spill-terrain]') ? 'v2' : 'v1|classic')))
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Performance.enable', { timeDomain: 'timeTicks' })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
    await page.waitForTimeout(1000)
    const metric = async () => {
      const { metrics } = await cdp.send('Performance.getMetrics')
      const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]))
      return { task: m.TaskDuration, ts: m.Timestamp }
    }
    /** stop()이 참이 되면 일찍 끝낸다(run 장면: 클리어 순간) */
    const measure = async (stopJs) => {
      const m0 = await metric()
      await page.evaluate(() => (window.__benchF = []))
      const t0 = Date.now()
      while (Date.now() - t0 < MS) {
        await page.waitForTimeout(100)
        if (stopJs && (await page.evaluate(stopJs))) break
      }
      const times = await page.evaluate(() => {
        const f = window.__benchF
        window.__benchF = null
        return f
      })
      const m1 = await metric()
      const st = frameStats(times)
      return { ...st, occ: r1(((m1.task - m0.task) / (m1.ts - m0.ts)) * 100), ms: Math.round((m1.ts - m0.ts) * 1000) }
    }
    // 시계 확인: 페이지가 보는 현지 날짜(고정이면 CLOCK_T0의 서울 날짜) + rAF·performance.now가 진짜인지(가짜면 프레임 간격이 16ms 흉내라 잴 수 없다)
    const probe = await page.evaluate(() => {
      const d = new Date()
      const p = (n) => String(n).padStart(2, '0')
      const native = (f) => typeof f === 'function' && /\[native code\]/.test(Function.prototype.toString.call(f))
      return { pageDate: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, realTimers: native(requestAnimationFrame) && native(performance.now) && !Date.isFake }
    })
    if (!probe.realTimers) throw new Error(`${s.key}: 페이지의 rAF·performance.now가 가짜다(page.clock 등) — 프레임 간격을 잴 수 없다`)
    const out = { style, pageDate: probe.pageDate }
    const cleared = `!!document.querySelector('.sl-rs') || !!document.querySelector('.sl-spill [data-state="clear"]')`
    if (SCENES.includes('ready')) out.ready = await measure(null)
    if (SCENES.includes('run') || SCENES.includes('clear')) {
      const q = await page.locator('[data-spill-board] canvas').last().boundingBox()
      const px = (tx, ty) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
      for (const mv of moves) {
        const [ax, ay] = px(mv[2], mv[3])
        const [bx, by] = px(mv[4], mv[5])
        await page.mouse.move(ax, ay)
        await page.mouse.down()
        for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
        await page.mouse.up()
        await page.waitForTimeout(300)
      }
      await page.locator('[data-spill-run]').click()
      if (SCENES.includes('run')) out.run = await measure(cleared)
      if (SCENES.includes('clear')) {
        const t0 = Date.now()
        while (!(await page.evaluate(cleared))) {
          if (Date.now() - t0 > 120_000) throw new Error(`${s.key} ${levelId} dev 해답으로 120초 안에 클리어하지 못함`)
          await page.waitForTimeout(16)
        }
        out.clear = await measure(null)
      }
    }
    await ctx.close()
    return out
  }

  const raw = { a: [], b: [] }
  for (let i = 0; i < RUNS; i++) {
    const order = i % 2 ? ['b', 'a'] : ['a', 'b']
    for (const k of order) {
      const r = await once(sides[k])
      raw[k].push(r)
      console.log(`  회차 ${i + 1} ${k.toUpperCase()} (${r.style}) ` + SCENES.map((sc) => `${sc} p95 ${r[sc].p95} fps ${r[sc].fps} 점유 ${r[sc].occ}% 50ms+ ${r[sc].long} ${r[sc].ms}ms`).join(' · '))
    }
  }
  await browser.close()
  for (const srv of servers) srv.close()

  const verdict = {}
  let pass = true
  let saturated = false
  console.log('\n판정(D-1210-01 — B가 A 대비, 같은 회차 중앙값)')
  for (const sc of SCENES) {
    const j = judge(raw.a.map((r) => r[sc]), raw.b.map((r) => r[sc]))
    verdict[sc] = j
    const judged = JUDGED.has(sc)
    if (judged && !j.pass) pass = false
    if (judged && j.saturated) saturated = true
    console.log(
      `  ${sc.padEnd(5)} ${judged ? (j.saturated ? '무효' : j.pass ? 'PASS' : 'FAIL') : '참고'}  A p95 ${j.A.p95}(±${j.A.p95Spread}) 점유 ${j.A.occ}%(±${j.A.occSpread}) · B p95 ${j.B.p95}(±${j.B.p95Spread}) 점유 ${j.B.occ}%(±${j.B.occSpread})`,
    )
    for (const c of j.checks) console.log(`        ${c.ok ? 'OK  ' : 'FAIL'} ${c.text}`)
  }
  const styles = (k) => [...new Set(raw[k].map((r) => r.style))].join(',')
  if (saturated) console.log(`\n측정 무효 — 기준(A) 점유율 ≥${SATURATED_OCC}%: 기계가 포화돼 차이를 잴 수 없다. --cpu를 낮추거나 GPU가 있는 기계에서 다시 잰다(exit 2)`)
  const judgedScenes = SCENES.filter((s) => JUDGED.has(s))
  const outcome = benchOutcome({ judged: judgedScenes.length, saturated, pass })
  if (outcome.label === '참고만') console.log(`\n참고만 — 판정 장면(run·clear)을 재지 않았다(exit 3)`)
  else console.log(`\n${outcome.label} — 판정 장면 ${judgedScenes.join('·')} · A ${sides.a.sha} (${styles('a')}) vs B ${sides.b.sha} (${styles('b')})`)
  if (JSON_OUT) {
    const report = {
      card: '#338',
      rule: 'D-1210-01',
      limits: LIMITS,
      path: PATH,
      scenes: SCENES,
      ms: MS,
      runs: RUNS,
      cpu: CPU,
      view: VIEW,
      browser: browserVersion,
      gpuArgs: process.env.QA_GPU_ARGS ?? null,
      clock: CLOCK === null ? { t0: 'real', timezone: TIMEZONE } : { t0: new Date(CLOCK).toISOString(), timezone: TIMEZONE, scope: 'Date만(rAF·performance.now·타이머는 진짜)' },
      at: new Date().toISOString(),
      a: { src: sides.a.src, url: sides.a.url, sha: sides.a.sha, burn: sides.a.burn, boardStyle: styles('a'), runs: raw.a },
      b: { src: sides.b.src, url: sides.b.url, sha: sides.b.sha, burn: sides.b.burn, boardStyle: styles('b'), runs: raw.b },
      verdict,
      saturated,
      pass: outcome.pass,
    }
    writeFileSync(resolve(ROOT, JSON_OUT), JSON.stringify(report, null, 2))
    console.log(`→ ${JSON_OUT}`)
  }
  process.exit(outcome.exit)
}

await main()
