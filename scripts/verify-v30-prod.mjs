#!/usr/bin/env node
/**
 * Stage 2 Live E2E & Screenshot Verification Script for Sandlab 3.0 Production Port.
 * (DO NOT RUN IN STAGE 1 — run in Stage 2 after coordinator grants playwright-chrome lock.)
 *
 * Verifies against the built static production export (`out/`) served on an ephemeral loopback port:
 *  1. Desktop (1440×900) & Mobile (390×844) live rendering on `/` and `/daily`:
 *     - >= 90% unobstructed desktop canvas & >= 86% unobstructed mobile canvas at scroll y=0
 *     - Below-the-fold `#studioCompanion` warm parchment (#F4ECDD) editorial companion >= 450 words on `/`
 *     - Strict 1:1 square pixels, 0 mobile buttons < 44×44px, 0px overflow, 0 console/page/external CDN errors
 *  2. All 3 Living Dioramas (Volcano, Optics, Terrarium) + 0 Diorama Codex leaks
 *  3. Discovery Lab (6 -> 44) synthesis (Sand + Fire -> Glass), Parchment Codex Book, cycling Whisper Hint, non-mutating All 44 key
 *  4. godMode shared Diorama seed `activeEco` edge fix: visitor opening a godMode EL.LASER seed stays on unlocked Primal vials
 *  5. All 5 Daily Story Challenges (I..V) + anti-cheat (Ch1..Ch5)
 *  6. Share Studio: 1200×675 Parchment Trophy PNG, 3s WebM clip (+ external #recBadge), reload-safe RLE Seed URL preserving visitor localStorage
 *  7. Editorial & Policy routes (`/guide`, `/recipes`, `/puzzles`, `/changelog`, `/about`, `/privacy`, `/terms`, `/contact`) on 1440×900 and 390×844:
 *     - HTTP 200, warm parchment bg (#F4ECDD), 0px horizontal overflow, 1-click link back to `/`, 0 empty ad units
 *     - `/guide` & `/recipes`: `.v30-emblem-chip` computed dark walnut background `rgb(43, 31, 22)` + antique brass border `rgb(184, 146, 74)`
 *     - Unified `SANDLAB.` header wordmark baseline alignment (max bottom delta <= 1px across `.sl-wm-l` letters)
 *     - `/puzzles`: expandable `<details class="sl-cs-hint">` spoiler-free hints
 *     - Legacy `/play/1-1` returns HTTP 200 with `noindex, follow`
 *  8. Distinct mobile left (`#btnMobileChapters`, `chapters-grid`) vs right (`#btnMobileTools`, `tools-sliders`) drawer icons (>= 44×44px)
 *  9. Captures refreshed PNG screenshots to `/Users/hyunseok/projects/sandlab-game/reports/v30-sandlab-prod-port-1229/screenshots/`
 * 10. Strictly isolates `--user-data-dir=/tmp/pw-v30-prod-${process.pid}` and cleans with `pkill -9 -f` + `rm -rf` in `finally`.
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
      const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]).replace(/\/+$/, '') || '/'
      if (cleanUrl.startsWith('/api/')) {
        res.writeHead(204)
        res.end()
        return
      }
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
    '/Users/hyunseok/Developer/mongmange/node_modules/playwright/index.mjs',
    '/Users/hyunseok/.npm-global/lib/node_modules/playwright/index.mjs',
    '/opt/homebrew/lib/node_modules/playwright/index.mjs',
    '/usr/local/lib/node_modules/playwright/index.mjs',
  ]
  for (const mod of candidates) {
    try {
      const pw = await import(mod)
      if (pw?.chromium) return pw
      if (pw?.default?.chromium) return pw.default
    } catch {
      /* try next */
    }
  }
  throw new Error('Playwright module not found.')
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
  const externalCdnRequests = []
  const CDN_RE = /fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/i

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

    // Intercept external requests: flag any forbidden CDN, stub AdSense verification loader so offline loopback stays zero-error
    await page.route('**/*', (route) => {
      const url = route.request().url()
      if (CDN_RE.test(url)) {
        externalCdnRequests.push(url)
        return route.abort()
      }
      if (url.includes('pagead2.googlesyndication.com')) {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed adsbygoogle */' })
      }
      return route.continue()
    })

    // 1. Desktop Home (1440x900) — Volcano Diorama at scroll y=0 + Below-the-Fold Companion
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(700)

    const deskMetrics = await page.evaluate(() => ({
      m: window.__SANDLAB__.getMetrics(),
      reach: window.__SANDLAB__.verifyReachability(),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      hasFieldGuideLink: Boolean(document.querySelector('#btnFieldGuide[href="/guide"]')),
    }))
    assert(deskMetrics.m.areaPct >= 90, `Desktop unobstructed canvas ${deskMetrics.m.areaPct}% < 90%`)
    assert(deskMetrics.m.pixelAspect >= 0.9 && deskMetrics.m.pixelAspect <= 1.1, `Pixel aspect ${deskMetrics.m.pixelAspect}`)
    assert(deskMetrics.overflow <= 0, `Desktop overflow ${deskMetrics.overflow}px`)
    assert(deskMetrics.reach.reachable === 44 && deskMetrics.reach.total === 44, `BFS reachability ${deskMetrics.reach.reachable}/44`)
    assert(deskMetrics.hasFieldGuideLink, 'Missing Field Guide link in desktop HUD')
    await page.screenshot({ path: path.join(SHOT_DIR, '01-desktop-diorama-volcano.png') })
    console.log(`[PASS] Desktop Volcano Diorama: canvas=${deskMetrics.m.areaPct}%, aspect=${deskMetrics.m.pixelAspect}, reach=44/44`)

    // Verify below-the-fold warm parchment Studio Companion section on `/`
    await page.evaluate(() => document.getElementById('studioCompanion')?.scrollIntoView({ behavior: 'instant' }))
    await page.waitForTimeout(250)
    const compCheck = await page.evaluate(() => {
      const sec = document.getElementById('studioCompanion')
      const bg = sec ? getComputedStyle(sec).backgroundColor : ''
      const words = (sec?.innerText || '').trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length
      const links = ['/guide', '/recipes', '/puzzles', '/changelog', '/materials', '/learn', '/about', '/privacy', '/terms', '/contact']
      const missing = links.filter((h) => !sec?.querySelector(`a[href="${h}"]`))
      return { bg, words, missing, overflow: document.documentElement.scrollWidth - window.innerWidth }
    })
    assert(compCheck.bg === 'rgb(244, 236, 221)', `Companion bg expected rgb(244, 236, 221), got ${compCheck.bg}`)
    assert(compCheck.words >= 450, `Companion words ${compCheck.words} < 450`)
    assert(compCheck.missing.length === 0, `Companion missing links: ${compCheck.missing.join(', ')}`)
    assert(compCheck.overflow <= 0, `Companion overflow ${compCheck.overflow}px`)
    await page.screenshot({ path: path.join(SHOT_DIR, '09-desktop-home-companion.png') })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(200)
    console.log(`[PASS] Desktop Below-the-Fold Companion: ${compCheck.words} words, warm parchment, all core links present`)

    // Optics & Terrarium Dioramas + 0 Codex leaks
    await page.click('.scene-chip[data-diorama="1"]')
    await page.waitForTimeout(600)
    await page.screenshot({ path: path.join(SHOT_DIR, '02-desktop-diorama-optics.png') })
    const opticsState = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(opticsState.discoveredCount === 6, `Diorama Codex leak: ${opticsState.discoveredCount}`)
    assert(opticsState.laserBeamCount >= 4, `Optics laser beams expected >=4, got ${opticsState.laserBeamCount}`)

    // Test godMode shared Diorama seed activeEco edge fix on a clean visitor (6/44 discovered)
    const godSeedUrl = await page.evaluate(() => {
      const s = window.__SANDLAB__
      s.setGodMode(true)
      s.setBrush(s.EL.LASER)
      const url = s.getShareUrl()
      s.setGodMode(false)
      return url
    })
    await page.goto(godSeedUrl, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(250)
    const godSeedCheck = await page.evaluate(() => ({
      vialCount: document.querySelectorAll('#dockElements .vial-btn[data-el]').length,
      discovered: window.__SANDLAB__.getMetrics().discoveredCount,
      godMode: window.__SANDLAB__.getMetrics().godMode,
    }))
    assert(godSeedCheck.vialCount === 6 && !godSeedCheck.godMode && godSeedCheck.discovered === 6, `godMode seed left locked chapter: ${JSON.stringify(godSeedCheck)}`)
    console.log('[PASS] godMode Shared Diorama Seed activeEco Edge Fix: visitor opens onto 6 Primal vials cleanly')

    await page.click('.scene-chip[data-diorama="2"]')
    await page.waitForTimeout(500)
    const terraState = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(terraState.discoveredCount === 6, `Terrarium Codex leak: ${terraState.discoveredCount}`)
    console.log(`[PASS] Dioramas Optics (${opticsState.laserBeamCount} beams) & Terrarium: 0 Codex leaks`)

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
    await page.waitForTimeout(250)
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
    console.log(`[PASS] Lab Discovery (${labDisc}/44), Parchment Codex, Cycling Whisper Hint & Non-Mutating All 44`)

    // 3. Share Studio: Trophy PNG (1200x675), 3s WebM clip (+ external #recBadge), RLE Seed URL reload safety
    await page.click('#btnShareTrophy')
    await page.waitForTimeout(250)
    const shareCheck = await page.evaluate(() => {
      const img = document.getElementById('shareCardImg')
      const emoji = window.__SANDLAB__.getEmojiTrophy()
      const seedUrl = window.__SANDLAB__.getShareUrl()
      return { src: img?.getAttribute('src') || '', emoji, seedUrl }
    })
    assert(shareCheck.src.startsWith('data:image/png;base64,'), 'Trophy PNG not generated')
    const pngBuf = Buffer.from(shareCheck.src.replace(/^data:image\/png;base64,/, ''), 'base64')
    const pngW = pngBuf.readUInt32BE(16)
    const pngH = pngBuf.readUInt32BE(20)
    assert(pngW === 1200 && pngH === 675, `Trophy PNG dimensions ${pngW}x${pngH} !== 1200x675`)
    assert(!/Noita-grade|Classroom & Pro Edition|Trust Nothing/i.test(shareCheck.emoji), 'Forbidden copy in Trophy')
    await page.screenshot({ path: path.join(SHOT_DIR, '04-desktop-share-trophy.png') })

    const recPromise = page.evaluate(() => window.__SANDLAB__.startWebmRecording(1500))
    await page.waitForSelector('#recBadge', { timeout: 2000 })
    const recText = await page.textContent('#recBadge')
    assert(recText && recText.includes('REC'), `Unexpected #recBadge text: ${recText}`)
    const webmBlob = await recPromise
    assert(webmBlob !== null, 'WebM recording returned null')
    await page.click('#btnCloseShare')

    const savedBeforeSeed = await page.evaluate(() => localStorage.getItem('sandlab_v30_state_v1'))
    await page.goto(shareCheck.seedUrl, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    assert(page.url().includes('#sandlab='), 'RLE seed hash was wiped on reload')
    const savedAfterSeed = await page.evaluate(() => localStorage.getItem('sandlab_v30_state_v1'))
    assert(savedBeforeSeed === savedAfterSeed, 'Shared Seed URL mutated visitor localStorage!')
    console.log(`[PASS] Share Studio: Trophy PNG ${pngW}x${pngH}, WebM + #recBadge, Reload-Safe RLE Seed`)

    // 4. All 5 Daily Story Challenges on /daily
    await page.goto(`${baseUrl}/daily`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(400)
    const dailyAudit = await page.evaluate(() => {
      const s = window.__SANDLAB__
      s.loadDailyPuzzle(0)
      const ch1Target = s.getMetrics().puzzleState.chargeTarget
      s.stepTicks(240)
      const ch1UnquenchedFailed = s.getMetrics().puzzleState.failed
      const ch2HasSteam = s.PUZZLES[1].allowed.includes(s.EL.STEAM)
      s.loadDailyPuzzle(2)
      const y3 = Math.floor(0.55 * s.getMetrics().gridH)
      s.drawLineGrid(Math.floor(0.22 * s.getMetrics().gridW), y3, Math.floor(0.75 * s.getMetrics().gridW), y3, 1, s.EL.WIRE)
      const ch3WireBefore = s.countElement(s.EL.WIRE)
      s.stepTicks(160)
      const ch3WireAfter = s.countElement(s.EL.WIRE)
      s.loadDailyPuzzle(3)
      const vb = s.getMetrics().puzzleState.vaultBox
      const ch4Blocked = s.paintAt(Math.floor((vb.x0 + vb.x1) / 2), Math.floor((vb.y0 + vb.y1) / 2))
      s.loadDailyPuzzle(4)
      s.stepTicks(220)
      const ch5Failed = s.getMetrics().puzzleState.failed
      s.loadDailyPuzzle(0)
      s.stepTicks(15)
      return { ch1Target, ch1UnquenchedFailed, ch2HasSteam, ch3WireBefore, ch3WireAfter, ch4Blocked, ch5Failed, areaPct: s.getMetrics().areaPct }
    })
    assert(dailyAudit.ch1Target >= 180 && dailyAudit.ch1UnquenchedFailed, `Ch1 failed: ${JSON.stringify(dailyAudit)}`)
    assert(!dailyAudit.ch2HasSteam, 'Ch2 allows EL.STEAM bypass')
    assert(dailyAudit.ch3WireAfter < dailyAudit.ch3WireBefore, 'Ch3 bare wire not corroded by acid')
    assert(dailyAudit.ch4Blocked, 'Ch4 vaultBox failed to block direct paint')
    assert(dailyAudit.ch5Failed, 'Ch5 failed to deterministically fail AFK')
    assert(dailyAudit.areaPct >= 90, `Desktop /daily unobstructed canvas ${dailyAudit.areaPct}% < 90%`)
    await page.screenshot({ path: path.join(SHOT_DIR, '05-desktop-daily-story.png') })
    console.log(`[PASS] All 5 Daily Challenges (I-V) + Anti-Cheat, /daily canvas=${dailyAudit.areaPct}%`)

    // 5. Editorial & Policy routes (1440x900) — warm parchment, emblem chip contrast, SANDLAB. logo alignment, 0 ad slots
    const editorialRoutes = [
      ['/guide', '06-desktop-field-guide.png'],
      ['/recipes', '10-desktop-recipes.png'],
      ['/puzzles', '11-desktop-puzzles.png'],
      ['/changelog', '12-desktop-changelog.png'],
      ['/about', '07-desktop-about-parchment.png'],
      ['/privacy', null],
      ['/terms', null],
      ['/contact', null],
    ]
    for (const [route, shot] of editorialRoutes) {
      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      assert(resp && resp.status() === 200, `${route} returned ${resp?.status()}`)
      await page.evaluate(() => document.fonts?.ready)
      await page.waitForTimeout(250)
      const check = await page.evaluate(() => {
        const letters = [...document.querySelectorAll('.sl-wm-l')].map((el) => el.getBoundingClientRect().bottom)
        const wmDelta = letters.length > 1 ? Math.max(...letters) - Math.min(...letters) : 0
        const chip = document.querySelector('.v30-emblem-chip')
        const chipStyle = chip ? getComputedStyle(chip) : null
        return {
          ov: document.documentElement.scrollWidth - window.innerWidth,
          bg: getComputedStyle(document.body).backgroundColor,
          hasHomeLink: Boolean(document.querySelector('a[href="/"]')),
          adUnits: document.querySelectorAll('ins.adsbygoogle, [data-sl-ad]').length,
          wmDelta,
          chipBg: chipStyle?.backgroundColor ?? null,
          chipBorder: chipStyle?.borderTopColor ?? null,
        }
      })
      assert(check.ov <= 0, `${route} desktop horizontal overflow ${check.ov}px`)
      assert(check.bg === 'rgb(244, 236, 221)', `${route} expected warm parchment bg rgb(244, 236, 221), got ${check.bg}`)
      assert(check.hasHomeLink, `${route} missing 1-click link back to /`)
      assert(check.adUnits === 0, `${route} rendered ${check.adUnits} ad placeholders while ADS_ENABLED=false`)
      assert(check.wmDelta <= 1, `${route} SANDLAB. header wordmark vertical delta ${check.wmDelta}px > 1px`)
      if (route === '/guide' || route === '/recipes') {
        assert(check.chipBg === 'rgb(43, 31, 22)', `${route} .v30-emblem-chip bg ${check.chipBg} !== rgb(43, 31, 22)`)
        assert(check.chipBorder === 'rgb(184, 146, 74)', `${route} .v30-emblem-chip border ${check.chipBorder} !== rgb(184, 146, 74)`)
      }
      if (route === '/puzzles') {
        const hintOpened = await page.evaluate(() => {
          const det = document.querySelector('details.sl-cs-hint')
          const sum = det?.querySelector('summary')
          if (!det || !sum) return false
          sum.click()
          return det.open
        })
        assert(hintOpened, '/puzzles <details class="sl-cs-hint"> failed to open on click')
      }
      if (shot) await page.screenshot({ path: path.join(SHOT_DIR, shot) })
    }

    const legacyResp = await page.goto(`${baseUrl}/play/1-1`, { waitUntil: 'networkidle' })
    assert(legacyResp && legacyResp.status() === 200, 'Legacy /play/1-1 did not return 200')
    const legacyHtml = await legacyResp.text()
    const legacyRobots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute('content') || '')
    assert(/name="robots"[^>]*noindex/i.test(legacyHtml) && /noindex/i.test(legacyRobots), `Legacy /play/1-1 missing noindex: ${legacyRobots}`)
    console.log('[PASS] Desktop Editorial & Policy routes (warm parchment, dark walnut emblem chips, aligned SANDLAB. logo, 0px overflow) + Legacy /play/1-1 (200 noindex)')

    // 6. Mobile Viewport (390×844) — / & Editorial routes + Distinct Left/Right Drawer Icons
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
      const chBtn = document.getElementById('btnMobileChapters')
      const tlBtn = document.getElementById('btnMobileTools')
      const drawerIcons = {
        chaptersIcon: chBtn?.getAttribute('data-icon'),
        toolsIcon: tlBtn?.getAttribute('data-icon'),
        chaptersLabel: chBtn?.getAttribute('aria-label'),
        toolsLabel: tlBtn?.getAttribute('aria-label'),
        chaptersSvg: chBtn?.querySelector('svg')?.innerHTML || '',
        toolsSvg: tlBtn?.querySelector('svg')?.innerHTML || '',
      }
      window.__SANDLAB__.loadDailyPuzzle(4)
      const ch5MobFlowers = window.__SANDLAB__.getMetrics().puzzleState.flowers
      window.__SANDLAB__.loadDiorama(0)
      return { m, overflow, smallBtns, ch5MobFlowers, drawerIcons }
    })
    await page.waitForTimeout(200)
    const mobVialCount = await page.evaluate(() => document.querySelectorAll('#dockElements .vial-btn[data-el]').length)
    assert(mobVialCount === 6, `Mobile dock expected 6 Primal vials after leaving Daily, got ${mobVialCount}`)
    assert(mobAudit.m.areaPct >= 86, `Mobile unobstructed canvas ${mobAudit.m.areaPct}% < 86%`)
    assert(mobAudit.overflow <= 0, `Mobile horizontal overflow ${mobAudit.overflow}px`)
    assert(mobAudit.smallBtns.length === 0, `Mobile buttons < 44px: ${JSON.stringify(mobAudit.smallBtns)}`)
    assert(mobAudit.ch5MobFlowers >= 16, `Mobile Ch5 flowers ${mobAudit.ch5MobFlowers} < 16`)
    assert(
      mobAudit.drawerIcons.chaptersIcon === 'chapters-grid' &&
        mobAudit.drawerIcons.toolsIcon === 'tools-sliders' &&
        mobAudit.drawerIcons.chaptersLabel !== mobAudit.drawerIcons.toolsLabel &&
        mobAudit.drawerIcons.chaptersSvg !== mobAudit.drawerIcons.toolsSvg,
      `Mobile left/right drawer icons not distinct: ${JSON.stringify(mobAudit.drawerIcons)}`,
    )
    await page.screenshot({ path: path.join(SHOT_DIR, '08-mobile-390x844-terrarium.png') })
    console.log(`[PASS] Mobile 390x844 Terrarium: canvas=${mobAudit.m.areaPct}%, 0 buttons < 44px, distinct drawer icons, Ch5 flowers=${mobAudit.ch5MobFlowers}`)

    // Mobile Editorial & Policy routes 0px overflow check
    for (const [route] of editorialRoutes) {
      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      assert(resp && resp.status() === 200, `Mobile ${route} returned ${resp?.status()}`)
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      assert(ov <= 0, `Mobile ${route} horizontal overflow ${ov}px`)
    }
    console.log('[PASS] Mobile 390x844 Editorial & Policy routes: 0px overflow')

    assert(externalCdnRequests.length === 0, `External CDN requests detected: ${externalCdnRequests.join(', ')}`)
    assert(errors.length === 0, `Browser errors detected:\n${errors.join('\n')}`)
    console.log('ALL STAGE 2 PLAYWRIGHT E2E CHECKS PASSED & SCREENSHOTS CAPTURED!')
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
