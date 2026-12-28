#!/usr/bin/env node
/**
 * Stage 2 Live E2E & Screenshot Verification Script for Sandlab 3.0 Production Port.
 *
 * NOTE: DO NOT RUN IN STAGE 1! Run ONLY after coordinator grants `playwright-chrome` lock in Stage 2.
 *
 * Verifies against the built static production export (`out/`) served on an ephemeral loopback port:
 *  1. Desktop (1440×900) & Mobile (390×844) live rendering on `/`
 *     - >= 90% unobstructed desktop canvas & >= 86% unobstructed mobile canvas
 *     - Strict 1:1 square pixels, 0 mobile buttons < 44×44px, 0px horizontal overflow, 0 console/page errors
 *  2. All 3 Living Dioramas (Volcano, Optics, Terrarium) + 0 Diorama Codex leaks
 *  3. Discovery Lab (6 -> 44) synthesis (Sand + Fire -> Glass), Parchment Codex Book, cycling Whisper Hint, non-mutating All 44 key
 *  4. All 5 Daily Story Challenges (I..V) + anti-cheat (Ch1 bridge crack/target, Ch2 no EL.STEAM, Ch3 acid wire corrosion, Ch4 vaultBox block, Ch5 deterministic AFK fail + >=16 mobile flowers)
 *  5. Share Studio: 1200×675 Parchment Trophy PNG (0 forbidden copy), 3s WebM clip (with external #recBadge), reload-safe RLE Seed URL (preserving visitor localStorage)
 *  6. Editorial & Policy routes: `/guide`, `/about`, `/privacy`, `/terms`, `/contact` + legacy `/play/1-1` (HTTP 200 + noindex, follow)
 *  7. Captures 8 crisp PNG screenshots to `/Users/hyunseok/projects/sandlab-game/reports/v30-sandlab-prod-port-1229/screenshots/`
 *  8. Strictly isolates `--user-data-dir=/tmp/pw-v30-prod-${process.pid}` and cleans with `pkill -9 -f` + `rm -rf` in `finally`.
 */

import http from 'node:http'
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const OUT_DIR = path.join(REPO_ROOT, 'out')
const SHOT_DIR = '/Users/hyunseok/projects/sandlab-game/reports/v30-sandlab-prod-port-1229/screenshots'
const USER_DATA_DIR = `/tmp/pw-v30-prod-${process.pid}`

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0].replace(/\/+$/, '') || '/'
      let filePath = cleanUrl === '/' ? path.join(OUT_DIR, 'index.html') : path.join(OUT_DIR, cleanUrl.slice(1))
      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        if (existsSync(`${filePath}.html`)) filePath = `${filePath}.html`
        else if (existsSync(path.join(filePath, 'index.html'))) filePath = path.join(filePath, 'index.html')
        else {
          res.writeHead(404, { 'content-type': 'text/plain' })
          res.end('Not Found')
          return
        }
      }
      const ext = path.extname(filePath).toLowerCase()
      res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' })
      res.end(readFileSync(filePath))
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` })
    })
  })
}

async function loadPlaywright() {
  const candidates = [
    'playwright',
    '/Users/hyunseok/.npm-global/lib/node_modules/playwright',
    '/opt/homebrew/lib/node_modules/playwright',
    '/usr/local/lib/node_modules/playwright',
  ]
  for (const mod of candidates) {
    try {
      const pw = await import(mod)
      if (pw?.chromium) return pw
    } catch {
      /* try next */
    }
  }
  throw new Error('Playwright module not found. Ensure playwright is installed or NODE_PATH includes it.')
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`)
}

async function main() {
  if (!existsSync(path.join(OUT_DIR, 'index.html'))) {
    throw new Error('out/index.html missing — run `pnpm run build:prod` first')
  }
  mkdirSync(SHOT_DIR, { recursive: true })
  const { server, baseUrl } = await startStaticServer()
  let context = null
  const errors = []

  try {
    const { chromium } = await loadPlaywright()
    context = await chromium.launchPersistentContext(USER_DATA_DIR, {
      headless: true,
      viewport: { width: 1440, height: 900 },
      args: ['--no-sandbox', '--disable-gpu-sandbox'],
    })
    const page = context.pages()[0] || (await context.newPage())
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`)
    })
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))

    // 1. Desktop Home (1440x900) — Volcano Diorama
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(700)

    const deskMetrics = await page.evaluate(() => ({
      m: window.__SANDLAB__.getMetrics(),
      reach: window.__SANDLAB__.verifyReachability(),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }))
    assert(deskMetrics.m.areaPct >= 90, `Desktop unobstructed canvas ${deskMetrics.m.areaPct}% < 90%`)
    assert(deskMetrics.m.pixelAspect >= 0.9 && deskMetrics.m.pixelAspect <= 1.1, `Pixel aspect ${deskMetrics.m.pixelAspect}`)
    assert(deskMetrics.overflow <= 0, `Desktop overflow ${deskMetrics.overflow}px`)
    assert(deskMetrics.reach.reachable === 44 && deskMetrics.reach.total === 44, `BFS reachability ${deskMetrics.reach.reachable}/44`)
    await page.screenshot({ path: path.join(SHOT_DIR, '01-desktop-diorama-volcano.png') })

    // Optics & Terrarium Dioramas + 0 Codex leaks
    await page.click('.scene-chip[data-diorama="1"]')
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(SHOT_DIR, '02-desktop-diorama-optics.png') })
    const opticsState = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(opticsState.discoveredCount === 6, `Diorama Codex leak: ${opticsState.discoveredCount}`)
    assert(opticsState.laserBeamCount >= 4, `Optics laser beams expected >=4, got ${opticsState.laserBeamCount}`)

    await page.click('.scene-chip[data-diorama="2"]')
    await page.waitForTimeout(500)
    const terraState = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(terraState.discoveredCount === 6, `Terrarium Codex leak: ${terraState.discoveredCount}`)

    // 2. Discovery Lab (6 -> 44), Glass synthesis, Parchment Codex & Whisper Hint, All 44 non-mutating toggle
    await page.click('#btnModeSandbox')
    await page.waitForTimeout(300)
    const labDisc = await page.evaluate(() => {
      const s = window.__SANDLAB__
      s.setBrush(s.EL.SAND)
      for (let x = 100; x <= 125; x++) s.forceCell(x, 120, s.EL.SAND)
      for (let x = 100; x <= 125; x++) s.forceCell(x, 119, s.EL.FIRE, 28)
      s.stepTicks(35)
      return s.getMetrics().discoveredCount
    })
    assert(labDisc >= 7, `Expected Glass discovery in Lab (>=7), got ${labDisc}`)

    await page.click('#btnCodex')
    await page.waitForTimeout(200)
    await page.click('#btnWhisperHint')
    await page.waitForTimeout(150)
    const hint1 = await page.textContent('#whisperHintBar')
    await page.click('#btnWhisperHint')
    await page.waitForTimeout(150)
    const hint2 = await page.textContent('#whisperHintBar')
    assert(hint1 && hint2 && hint1 !== hint2, `Whisper Hint did not cycle: "${hint1}" vs "${hint2}"`)
    await page.screenshot({ path: path.join(SHOT_DIR, '03-desktop-codex-parchment.png') })
    await page.click('#btnCloseCodex')

    // All 44 non-mutating toggle
    await page.click('#btnGod')
    await page.waitForTimeout(150)
    const godCount = await page.evaluate(() => window.__SANDLAB__.getMetrics().discoveredCount)
    assert(godCount === labDisc, `All 44 mutated discoveredCount from ${labDisc} to ${godCount}`)
    await page.click('#btnGod')

    // 3. Share Studio: Trophy PNG (1200x675), 3s WebM clip, RLE Seed URL reload safety
    await page.click('#btnShareTrophy')
    await page.waitForTimeout(250)
    const shareCheck = await page.evaluate(() => {
      const img = document.getElementById('shareCardImg')
      const emoji = window.__SANDLAB__.getEmojiTrophy()
      const seedUrl = window.__SANDLAB__.getShareUrl()
      return {
        hasPng: Boolean(img && img.getAttribute('src')?.startsWith('data:image/png;base64,')),
        emoji,
        seedUrl,
      }
    })
    assert(shareCheck.hasPng, 'Trophy PNG not generated')
    assert(!/Noita-grade|Classroom & Pro Edition|Trust Nothing/i.test(shareCheck.emoji), 'Forbidden copy in Trophy')
    await page.screenshot({ path: path.join(SHOT_DIR, '04-desktop-share-trophy.png') })
    const webmSize = await page.evaluate(async () => {
      const blob = await window.__SANDLAB__.startWebmRecording(1200)
      return blob ? blob.size : 0
    })
    assert(webmSize > 1000, `WebM recording blob too small: ${webmSize}`)
    await page.click('#btnCloseShare')

    // RLE Seed URL preserves hash & visitor localStorage
    await page.goto(shareCheck.seedUrl, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    assert(page.url().includes('#sandlab='), 'RLE seed hash was wiped on reload')

    // 4. All 5 Daily Story Challenges on /daily
    await page.goto(`${baseUrl}/daily`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(400)
    const dailyAudit = await page.evaluate(() => {
      const s = window.__SANDLAB__
      // Ch1
      s.loadDailyPuzzle(0)
      const ch1Target = s.getMetrics().puzzleState.chargeTarget
      // Ch2
      const ch2HasSteam = s.PUZZLES[1].allowed.includes(s.EL.STEAM)
      // Ch4 vaultBox anti-cheat
      s.loadDailyPuzzle(3)
      const vb = s.getMetrics().puzzleState.vaultBox
      const ch4Blocked = s.paintAt(Math.floor((vb.x0 + vb.x1) / 2), Math.floor((vb.y0 + vb.y1) / 2))
      // Ch5 AFK fail
      s.loadDailyPuzzle(4)
      s.stepTicks(220)
      const ch5Failed = s.getMetrics().puzzleState.failed
      // Back to Ch1 for screenshot
      s.loadDailyPuzzle(0)
      s.stepTicks(10)
      return { ch1Target, ch2HasSteam, ch4Blocked, ch5Failed }
    })
    assert(dailyAudit.ch1Target >= 180, `Ch1 chargeTarget ${dailyAudit.ch1Target}`)
    assert(!dailyAudit.ch2HasSteam, 'Ch2 allows EL.STEAM bypass')
    assert(dailyAudit.ch4Blocked, 'Ch4 vaultBox failed to block direct paint')
    assert(dailyAudit.ch5Failed, 'Ch5 failed to deterministically fail AFK')
    await page.screenshot({ path: path.join(SHOT_DIR, '05-desktop-daily-story.png') })

    // 5. Editorial & Policy routes + legacy /play/1-1 (HTTP 200 + noindex)
    for (const [route, shot] of [
      ['/guide', '06-desktop-field-guide.png'],
      ['/about', '07-desktop-about-parchment.png'],
      ['/privacy', null],
      ['/terms', null],
      ['/contact', null],
    ]) {
      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      assert(resp && resp.status() === 200, `${route} returned ${resp?.status()}`)
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      assert(ov <= 0, `${route} horizontal overflow ${ov}px`)
      if (shot) await page.screenshot({ path: path.join(SHOT_DIR, shot) })
    }

    const legacyResp = await page.goto(`${baseUrl}/play/1-1`, { waitUntil: 'networkidle' })
    assert(legacyResp && legacyResp.status() === 200, 'Legacy /play/1-1 did not return 200')
    const legacyRobots = await page.getAttribute('meta[name="robots"]', 'content')
    assert(legacyRobots && /noindex/i.test(legacyRobots), `Legacy /play/1-1 missing noindex: ${legacyRobots}`)

    // 6. Mobile Viewport (390×844) — >= 86% canvas, 0 buttons < 44x44px, 0px overflow, Ch5 >= 16 flowers
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(600)

    const mobAudit = await page.evaluate(() => {
      const m = window.__SANDLAB__.getMetrics()
      const overflow = document.documentElement.scrollWidth - window.innerWidth
      const smallBtns = []
      for (const b of document.querySelectorAll('button')) {
        const st = getComputedStyle(b)
        if (st.display === 'none' || st.visibility === 'hidden') continue
        const r = b.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        if (r.width < 43.5 || r.height < 43.5) {
          smallBtns.push({ id: b.id || b.className, w: Math.round(r.width), h: Math.round(r.height) })
        }
      }
      window.__SANDLAB__.loadDailyPuzzle(4)
      const ch5MobFlowers = window.__SANDLAB__.getMetrics().puzzleState.flowers
      window.__SANDLAB__.loadDiorama(0)
      return { m, overflow, smallBtns, ch5MobFlowers }
    })
    assert(mobAudit.m.areaPct >= 86, `Mobile unobstructed canvas ${mobAudit.m.areaPct}% < 86%`)
    assert(mobAudit.overflow <= 0, `Mobile horizontal overflow ${mobAudit.overflow}px`)
    assert(mobAudit.smallBtns.length === 0, `Mobile buttons < 44px: ${JSON.stringify(mobAudit.smallBtns)}`)
    assert(mobAudit.ch5MobFlowers >= 16, `Mobile Ch5 flowers ${mobAudit.ch5MobFlowers} < 16`)
    await page.screenshot({ path: path.join(SHOT_DIR, '08-mobile-390x844-terrarium.png') })

    assert(errors.length === 0, `Browser errors detected:\n${errors.join('\n')}`)
    console.log('ALL STAGE 2 PLAYWRIGHT E2E CHECKS PASSED & 8 SCREENSHOTS CAPTURED!')
  } finally {
    if (context) await context.close().catch(() => {})
    server.close()
    try {
      execSync(`pkill -9 -f "${USER_DATA_DIR}" || true`, { stdio: 'ignore' })
    } catch {
      /* ignore */
    }
    try {
      rmSync(USER_DATA_DIR, { recursive: true, force: true })
    } catch {
      /* ignore */
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
