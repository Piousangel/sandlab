#!/usr/bin/env node
/**
 * pr4-gate 성능 측정(#356 2부, D-1210-08) — 두 빌드(A 기준·B 후보)를 **같은 회차에서 번갈아** 잰다. 판정은 perf-judge.mjs(순수 함수).
 *
 *   node scripts/qa/pr4-gate/perf.mjs --a <기준 out> [--b <PR out>] [--path /play/1-3] [--runs 3] [--json r.json] [--md r.md]
 *        [--lh-only | --shift-only] [--pad-css-b <bytes>] [--shift-b <px>]
 *   (gate.mjs --perf 가 같은 측정을 `<main>`·서체 뒤에 붙여 돈다)
 *
 *  ① lighthouse(performance만): 390 = mobile 390×844 dpr2 기본 스로틀링, 1366 = desktop 프리셋 1366×768. 칸마다 runs회,
 *     회차마다 A·B 순서를 뒤집는다(A,B / B,A / …) — 기계 부하 흐름을 상쇄. LCP·CLS 원값을 회차별로 남긴다.
 *  ② 준비 뒤 2초 layout-shift: Playwright 390(모바일·터치)·900×900·1366×768. 보드 준비(`.sl-spill[data-ready] [data-spill-board]`)
 *     + document.fonts.ready 순간부터 2000ms 동안 layout-shift 값(hadRecentInput 제외) 합. 같은 번갈아 순서.
 *  - 빌드 폴더는 scripts/qa/lib/server.mjs(gzip, `/api/**` 404 — 네트워크 0)로 띄운다. 분석·광고 요청은 막는다.
 *  - `--b`를 빼면 A를 두 번 잰다(자기 비교 — 반드시 PASS여야 도구를 믿는다).
 *  - 양성 대조(도구가 나쁜 B를 FAIL로 잡는지): `--pad-css-b 150000` = B의 CSS마다 압축 안 되는 주석 150KB(렌더 막는 바이트↑ → LCP↑. lighthouse 모의 스로틀링은 응답 지연이 아니라 바이트로 계산해서 지연 주입은 못 잡힌다) ·
 *    `--shift-b 120` = B에서 준비 400ms 뒤 `<main>` 맨 위에 120px 띠를 끼움(준비 뒤 shift↑). 둘 다 PR 증거용이고 관문 판정에는 쓰지 않는다.
 *  - 리눅스 컨테이너: QA_CHROMIUM=/opt/pw-browsers/chromium/chrome-linux/chrome(또는 설치 경로), QA_GPU_ARGS='--use-angle=swiftshader --enable-unsafe-swiftshader'.
 *    lighthouse의 크롬도 같은 실행 파일(CHROME_PATH)·같은 GPU 인자를 쓴다.
 * exit: PASS 0 · FAIL 1 · 측정 실패 2.
 */
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { serve } from '../lib/server.mjs'
import { judgePerf, LH_VIEWS, renderPerfMd, SHIFT_VIEWS } from './perf-judge.mjs'

const BLOCK = ['*googlesyndication*', '*googletagmanager*', '*google-analytics*', '*doubleclick*', '*adtrafficquality*', '*cloudflareinsights*', '*/cdn-cgi/*']
const BLOCK_RE = /\/api\/|cdn-cgi\/|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality|cloudflareinsights/
const SHIFT_VIEW = {
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  900: { viewport: { width: 900, height: 900 } },
  1366: { viewport: { width: 1366, height: 768 } },
}
const READY = '.sl-spill[data-ready] [data-spill-board]'
const gpuArgs = () => (process.env.QA_GPU_ARGS ? process.env.QA_GPU_ARGS.split(' ') : ['--enable-unsafe-webgpu', '--use-angle=metal'])
/** 회차 i의 순서 — 짝수 회차 A,B / 홀수 회차 B,A */
export const order = (i) => (i % 2 ? ['b', 'a'] : ['a', 'b'])

async function lighthouseOnce(bin, url, view, file) {
  const screen =
    view === '390'
      ? ['--form-factor=mobile', '--screenEmulation.mobile', '--screenEmulation.width=390', '--screenEmulation.height=844', '--screenEmulation.deviceScaleFactor=2']
      : ['--preset=desktop', '--screenEmulation.width=1366', '--screenEmulation.height=768', '--screenEmulation.deviceScaleFactor=1']
  const chromeFlags = ['--headless=new', '--no-sandbox', ...gpuArgs()].join(' ')
  const env = { ...process.env }
  if (process.env.QA_CHROMIUM) env.CHROME_PATH = process.env.QA_CHROMIUM
  // 비동기 필수: 동기 실행은 같은 프로세스의 정적 서버를 막아 Lighthouse가 페이지를 못 받는다(lighthouse.mjs 관례)
  await promisify(execFile)(
    bin,
    [url, '--only-categories=performance', ...screen, `--chrome-flags=${chromeFlags}`, `--blocked-url-patterns=${BLOCK.join(',')}`, '--output=json', `--output-path=${file}`, '--quiet'],
    { maxBuffer: 1 << 26, env, timeout: 180_000 },
  )
  const a = JSON.parse(readFileSync(file, 'utf8')).audits
  const lcp = a['largest-contentful-paint']?.numericValue
  const cls = a['cumulative-layout-shift']?.numericValue
  if (!Number.isFinite(lcp) || !Number.isFinite(cls)) throw new Error(`lighthouse ${view} ${url}: LCP·CLS 값이 없다(${a['largest-contentful-paint']?.errorMessage ?? '오류 문구 없음'})`)
  return { lcp: Math.round(lcp), cls: Math.round(cls * 1000) / 1000 }
}

async function shiftOnce(browser, url, view, shiftPx) {
  const ctx = await browser.newContext({ ...SHIFT_VIEW[view], reducedMotion: 'no-preference' })
  try {
    await ctx.route('**/*', (r) => (BLOCK_RE.test(r.request().url()) ? r.abort() : r.continue()))
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('spill.v1.sound', '0')
      } catch {}
      window.__pr4ls = []
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) window.__pr4ls.push([e.startTime, e.value])
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const page = await ctx.newPage()
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForSelector(READY, { timeout: 60_000 })
    const t0 = await page.evaluate(async () => {
      await document.fonts.ready
      return performance.now()
    })
    if (shiftPx > 0)
      await page.evaluate(
        (px) =>
          setTimeout(() => {
            const d = document.createElement('div')
            d.style.height = `${px}px`
            const main = document.querySelector('main') ?? document.body
            main.prepend(d)
          }, 400),
        shiftPx,
      )
    await page.waitForTimeout(2000)
    return await page.evaluate((t) => Math.round(window.__pr4ls.filter(([s]) => s >= t && s <= t + 2000).reduce((n, [, v]) => n + v, 0) * 1000) / 1000, t0)
  } finally {
    await ctx.close()
  }
}

/** 측정 → 판정 입력. log(줄)로 회차마다 진행을 찍는다 */
export async function measurePerf({ a, b = a, pathname = '/play/1-3', runs = 3, lh = true, shift = true, padB = 0, shiftB = 0, log = console.log }) {
  if (!Number.isInteger(runs) || runs < 1 || runs % 2 === 0) throw new Error('--runs는 1 이상 홀수')
  const srv = { a: await serve(path.resolve(a), 0, { api: 'none' }), b: await serve(path.resolve(b), 0, { api: 'none', padCss: padB }) }
  const url = (k) => srv[k].base + pathname
  const out = { lighthouse: [], shift: [] }
  const tmp = mkdtempSync(path.join(tmpdir(), 'pr4-perf-'))
  try {
    if (lh) {
      const { LIGHTHOUSE_BIN } = await import('../lib/deps.mjs')
      for (const view of LH_VIEWS) {
        const got = { a: [], b: [] }
        for (let i = 0; i < runs; i++)
          for (const k of order(i)) {
            const r = await lighthouseOnce(LIGHTHOUSE_BIN, url(k), view, path.join(tmp, `${view}-${i}-${k}.json`))
            got[k].push(r)
            log(`  lighthouse ${view} 회차 ${i + 1} ${k.toUpperCase()}: LCP ${r.lcp}ms CLS ${r.cls}`)
          }
        out.lighthouse.push({ view, ...got })
      }
    }
    if (shift) {
      const { launch } = await import('../lib/deps.mjs')
      const browser = await launch()
      try {
        for (const view of SHIFT_VIEWS) {
          const got = { a: [], b: [] }
          for (let i = 0; i < runs; i++)
            for (const k of order(i)) {
              const v = await shiftOnce(browser, url(k), view, k === 'b' ? shiftB : 0)
              got[k].push(v)
              log(`  shift ${view} 회차 ${i + 1} ${k.toUpperCase()}: ${v}`)
            }
          out.shift.push({ view, ...got })
        }
      } finally {
        await browser.close()
      }
    }
  } finally {
    srv.a.close()
    srv.b.close()
    rmSync(tmp, { recursive: true, force: true })
  }
  return out
}

async function main() {
  const argv = process.argv.slice(2)
  const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
  const a = opt('--a')
  if (!a) {
    console.error('사용법: node scripts/qa/pr4-gate/perf.mjs --a <기준 out> [--b <PR out>] [--path /play/1-3] [--runs 3] [--lh-only|--shift-only] [--pad-css-b bytes] [--shift-b px] [--json f] [--md f]')
    process.exit(2)
  }
  const b = opt('--b', a)
  const pathname = opt('--path', '/play/1-3')
  const runs = Number(opt('--runs', '3'))
  const padB = Number(opt('--pad-css-b', '0'))
  const shiftB = Number(opt('--shift-b', '0'))
  let m
  try {
    m = await measurePerf({ a, b, pathname, runs, lh: !argv.includes('--shift-only'), shift: !argv.includes('--lh-only'), padB, shiftB })
  } catch (e) {
    console.error('측정 실패:', e.stderr || e.message)
    process.exit(2)
  }
  const d = judgePerf(m)
  const note = [a === b && !padB && !shiftB ? '자기 비교' : '', a === b && (padB || shiftB) ? '같은 빌드' : '', padB ? `양성 대조 B CSS +${padB}B` : '', shiftB ? `양성 대조 B 띠 ${shiftB}px` : ''].filter(Boolean).join(' · ')
  const md = renderPerfMd(d, { path: pathname, runs, note })
  console.log(md)
  const json = opt('--json')
  if (json) writeFileSync(json, JSON.stringify({ at: new Date().toISOString(), a, b, path: pathname, runs, padB, shiftB, ...d }, null, 1))
  const mdOut = opt('--md')
  if (mdOut) writeFileSync(mdOut, md + '\n')
  process.exit(d.pass ? 0 : 1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
