#!/usr/bin/env node
/**
 * Stage 2 Live E2E & Screenshot Verification Script for Sandlab 3.0 Production Port.
 *
 * Strictly launches AT MOST 1 Headless Chromium browser (sequential desktop 1440×900 -> mobile 390×844)
 * with isolated `--user-data-dir=/tmp/pw-v30-prod-${process.pid}` and full cleanup in `finally`.
 */

import http from 'node:http'
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync } from 'node:fs'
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
  // Clean old screenshots so SHOT_DIR reflects this exact run
  for (const f of readdirSync(SHOT_DIR)) {
    if (f.endsWith('.png')) unlinkSync(path.join(SHOT_DIR, f))
  }

  const { server, baseUrl } = await startStaticServer()
  let context = null
  const errors = []
  const externalCdnRequests = []
  const externalOtherRequests = []
  const CDN_RE = /fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/i

  try {
    // 0. Verify /ads.txt HTTP 200 via loopback fetch
    const adsRes = await fetch(`${baseUrl}/ads.txt`)
    const adsText = await adsRes.text()
    assert(adsRes.status === 200 && adsText.includes('pub-9363381710674627'), `/ads.txt failed: status=${adsRes.status}`)
    console.log('[PASS] /ads.txt HTTP 200 containing pub-9363381710674627')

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
      if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:')) {
        return route.continue()
      }
      if (CDN_RE.test(url)) {
        externalCdnRequests.push(url)
        return route.abort()
      }
      if (url.includes('pagead2.googlesyndication.com')) {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed adsbygoogle verification loader */' })
      }
      externalOtherRequests.push(url)
      return route.abort()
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
      adUnits: document.querySelectorAll('ins.adsbygoogle, [data-sl-ad]').length,
      scrollY: window.scrollY,
    }))
    assert(deskMetrics.m.areaPct >= 90, `Desktop unobstructed canvas ${deskMetrics.m.areaPct}% < 90%`)
    assert(deskMetrics.m.pixelAspect >= 0.9 && deskMetrics.m.pixelAspect <= 1.1, `Pixel aspect ${deskMetrics.m.pixelAspect}`)
    assert(deskMetrics.overflow <= 0, `Desktop overflow ${deskMetrics.overflow}px`)
    assert(deskMetrics.reach.reachable === 44 && deskMetrics.reach.total === 44, `BFS reachability ${deskMetrics.reach.reachable}/44`)
    assert(deskMetrics.hasFieldGuideLink, 'Missing Field Guide link in desktop HUD')
    assert(deskMetrics.adUnits === 0, `Ad placeholders found on /: ${deskMetrics.adUnits}`)
    await page.screenshot({ path: path.join(SHOT_DIR, '01-desktop-lab-initial.png') })
    console.log(`[PASS] Desktop / Initial: canvas=${deskMetrics.m.areaPct}% (gross=${deskMetrics.m.grossAreaPct}%), aspect=${deskMetrics.m.pixelAspect}, overflow=${deskMetrics.overflow}px, reach=44/44`)

    // 2. Desktop Home Below-the-Fold Companion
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
    await page.screenshot({ path: path.join(SHOT_DIR, '02-desktop-lab-companion-scrolled.png') })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(200)
    console.log(`[PASS] Desktop Below-the-Fold Companion: ${compCheck.words} words, bg=${compCheck.bg}, overflow=${compCheck.overflow}px`)

    // Optics & Terrarium Dioramas + 0 Codex leaks
    await page.click('.scene-chip[data-diorama="1"]')
    await page.waitForTimeout(600)
    const opticsState = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(opticsState.discoveredCount === 6, `Diorama Codex leak: ${opticsState.discoveredCount}`)
    assert(opticsState.laserBeamCount >= 4, `Optics laser beams expected >=4, got ${opticsState.laserBeamCount}`)

    // Polish #3 Live Verification: godMode shared Diorama seed activeEco edge fix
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
    assert(godSeedCheck.vialCount === 6 && !godSeedCheck.godMode && godSeedCheck.discovered === 6, `Polish #3 failed: ${JSON.stringify(godSeedCheck)}`)
    console.log('[PASS] Polish #3 godMode Shared Diorama Seed activeEco Edge Fix: visitor opens onto 6 Primal vials cleanly')

    await page.click('.scene-chip[data-diorama="2"]')
    await page.waitForTimeout(500)
    const terraState = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(terraState.discoveredCount === 6, `Terrarium Codex leak: ${terraState.discoveredCount}`)
    console.log(`[PASS] Dioramas Optics (${opticsState.laserBeamCount} beams) & Terrarium: 0 Codex leaks`)

    // 3. Discovery Lab (6 -> 44), Glass synthesis, Parchment Codex & Whisper Hint, Non-Mutating All 44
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
    await page.screenshot({ path: path.join(SHOT_DIR, '04-desktop-codex-modal.png') })
    await page.click('#btnCloseCodex')

    await page.click('#btnGod')
    await page.waitForTimeout(150)
    const godCount = await page.evaluate(() => window.__SANDLAB__.getMetrics().discoveredCount)
    assert(godCount === labDisc, `All 44 mutated discoveredCount from ${labDisc} to ${godCount}`)
    await page.click('#btnGod')
    console.log(`[PASS] Lab Discovery (${labDisc}/44), Parchment Codex, Cycling Whisper Hint & Non-Mutating All 44`)

    // 4. Share Studio: Trophy PNG (1200x675), 3s WebM clip (+ external #recBadge), Reload-Safe RLE Seed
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
    await page.screenshot({ path: path.join(SHOT_DIR, '05-desktop-share-studio.png') })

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

    // 5. All 5 Daily Story Challenges on /daily (1440x900)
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
      const strip = document.getElementById('dailyStrip')
      const resetBtn = document.getElementById('btnDailyReset')
      const stripRect = strip?.getBoundingClientRect()
      const resetRect = resetBtn?.getBoundingClientRect()
      return {
        ch1Target,
        ch1UnquenchedFailed,
        ch2HasSteam,
        ch3WireBefore,
        ch3WireAfter,
        ch4Blocked,
        ch5Failed,
        areaPct: s.getMetrics().areaPct,
        aspect: s.getMetrics().pixelAspect,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        dailyStripClipped: Boolean(stripRect && resetRect && resetRect.right > stripRect.right + 1),
        dailyStripWidth: Math.round(stripRect?.width || 0),
      }
    })
    assert(dailyAudit.ch1Target >= 180 && dailyAudit.ch1UnquenchedFailed, `Ch1 failed: ${JSON.stringify(dailyAudit)}`)
    assert(!dailyAudit.ch2HasSteam, 'Ch2 allows EL.STEAM bypass')
    assert(dailyAudit.ch3WireAfter < dailyAudit.ch3WireBefore, 'Ch3 bare wire not corroded by acid')
    assert(dailyAudit.ch4Blocked, 'Ch4 vaultBox failed to block direct paint')
    assert(dailyAudit.ch5Failed, 'Ch5 failed to deterministically fail AFK')
    assert(dailyAudit.areaPct >= 90, `Desktop /daily unobstructed canvas ${dailyAudit.areaPct}% < 90%`)
    assert(dailyAudit.overflow <= 0, `Desktop /daily horizontal overflow ${dailyAudit.overflow}px`)
    assert(!dailyAudit.dailyStripClipped && dailyAudit.dailyStripWidth >= 420, `Desktop /daily #dailyStrip clipped or collapsed: width=${dailyAudit.dailyStripWidth}px`)
    await page.screenshot({ path: path.join(SHOT_DIR, '03-desktop-daily-challenge.png') })
    console.log(`[PASS] Desktop /daily: All 5 Daily Challenges + Anti-Cheat, canvas=${dailyAudit.areaPct}%, aspect=${dailyAudit.aspect}, dailyStrip=${dailyAudit.dailyStripWidth}px`)

    // 6. Editorial & Policy routes (1440x900) — Polish #1 (emblem chip), Polish #2 (SANDLAB. alignment), 0 ad slots
    const editorialRoutes = [
      ['/guide', '06-desktop-field-guide.png'],
      ['/recipes', '07-desktop-recipes.png'],
      ['/puzzles', '08-desktop-puzzles.png'],
      ['/changelog', '09-desktop-changelog.png'],
      ['/about', '10-desktop-about-parchment.png'],
      ['/privacy', null],
      ['/terms', null],
      ['/contact', null],
    ]
    const wmDeltas = {}
    for (const [route, shot] of editorialRoutes) {
      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      assert(resp && resp.status() === 200, `${route} returned ${resp?.status()}`)
      await page.evaluate(() => document.fonts?.ready)
      await page.waitForTimeout(300)
      const check = await page.evaluate(() => {
        const letters = [...document.querySelectorAll('.sl-wm-l')].map((el) => el.getBoundingClientRect().bottom)
        const wmDelta = letters.length > 1 ? Number((Math.max(...letters) - Math.min(...letters)).toFixed(2)) : 0
        const chip = document.querySelector('.v30-emblem-chip')
        const chipStyle = chip ? getComputedStyle(chip) : null
        const navLinks = [...document.querySelectorAll('.sl-nav .sl-nav-link')]
        const navLabels = navLinks.map((a) => a.textContent?.trim() || '')
        const navTops = navLinks.map((a) => a.getBoundingClientRect().top)
        const navWrapDelta = navTops.length > 1 ? Number((Math.max(...navTops) - Math.min(...navTops)).toFixed(2)) : 0
        const wmRect = document.querySelector('.sl-wm')?.getBoundingClientRect()
        const navRect = document.querySelector('.sl-nav')?.getBoundingClientRect()
        const endRect = document.querySelector('.sl-hdr-end')?.getBoundingClientRect()
        const navOverlaps = Boolean(
          wmRect && navRect && endRect && (navRect.left < wmRect.right + 4 || navRect.right > endRect.left - 4),
        )
        const quickLinks = [...document.querySelectorAll('.v30-quick-links a')]
        const quickTops = quickLinks.map((a) => a.getBoundingClientRect().top)
        const quickWrapDelta = quickTops.length > 1 ? Number((Math.max(...quickTops) - Math.min(...quickTops)).toFixed(2)) : 0
        return {
          ov: document.documentElement.scrollWidth - window.innerWidth,
          bg: getComputedStyle(document.body).backgroundColor,
          hasHomeLink: Boolean(document.querySelector('a[href="/"]')),
          adUnits: document.querySelectorAll('ins.adsbygoogle, [data-sl-ad]').length,
          wmDelta,
          chipBg: chipStyle?.backgroundColor ?? null,
          chipBorder: chipStyle?.borderTopColor ?? null,
          navLabels,
          navWrapDelta,
          navOverlaps,
          quickWrapDelta,
        }
      })
      wmDeltas[route] = check.wmDelta
      assert(check.ov <= 0, `${route} desktop horizontal overflow ${check.ov}px`)
      assert(check.bg === 'rgb(244, 236, 221)', `${route} expected warm parchment bg rgb(244, 236, 221), got ${check.bg}`)
      assert(check.hasHomeLink, `${route} missing 1-click link back to /`)
      assert(check.adUnits === 0, `${route} rendered ${check.adUnits} ad placeholders while ADS_ENABLED=false`)
      assert(check.wmDelta <= 1, `${route} SANDLAB. header wordmark vertical delta ${check.wmDelta}px > 1px`)
      assert(
        JSON.stringify(check.navLabels) === JSON.stringify(['Terrarium', 'Daily', 'Guide', 'Recipes', 'Puzzles', 'Learn']),
        `${route} top-nav labels mismatch: ${JSON.stringify(check.navLabels)}`,
      )
      assert(check.navWrapDelta <= 1 && !check.navOverlaps, `${route} top-nav wrapped (${check.navWrapDelta}px) or overlapped (${check.navOverlaps})`)
      if (route === '/guide') {
        assert(check.quickWrapDelta <= 1, `/guide .v30-quick-links wrapped onto multiple rows (delta ${check.quickWrapDelta}px)`)
      }
      if (route === '/guide' || route === '/recipes') {
        assert(check.chipBg === 'rgb(43, 31, 22)', `${route} .v30-emblem-chip bg ${check.chipBg} !== rgb(43, 31, 22)`)
        assert(check.chipBorder === 'rgb(184, 146, 74)', `${route} .v30-emblem-chip border ${check.chipBorder} !== rgb(184, 146, 74)`)
      }
      if (route === '/puzzles') {
        const puzzleCheck = await page.evaluate(() => {
          const det = document.querySelector('details.sl-cs-hint')
          const sum = det?.querySelector('summary')
          let opened = false
          if (det && sum) {
            sum.click()
            opened = det.open
          }
          const story1Kit = [...document.querySelectorAll('[data-puzzle-kit="0"] .v30-kit-pill')].map(
            (el) => el.textContent?.trim() || '',
          )
          return { opened, story1Kit }
        })
        assert(puzzleCheck.opened, '/puzzles <details class="sl-cs-hint"> failed to open on click')
        assert(
          JSON.stringify(puzzleCheck.story1Kit) === JSON.stringify(['Wire', 'Metal', 'Water', 'Obsidian', 'Stone', 'Powder']),
          `/puzzles Story I kit mismatch: ${JSON.stringify(puzzleCheck.story1Kit)}`,
        )
      }
      if (shot) await page.screenshot({ path: path.join(SHOT_DIR, shot) })
      if (route === '/guide') {
        await page.evaluate(() => document.getElementById('chapter-primal')?.scrollIntoView({ behavior: 'instant' }))
        await page.waitForTimeout(150)
        await page.screenshot({ path: path.join(SHOT_DIR, '06b-desktop-field-guide-table.png') })
      }
      if (route === '/recipes') {
        await page.evaluate(() => document.getElementById('weather-cycle')?.scrollIntoView({ behavior: 'instant' }))
        await page.waitForTimeout(150)
        await page.screenshot({ path: path.join(SHOT_DIR, '07b-desktop-recipes-table.png') })
      }
    }

    // 6b. /gallery curated Sandlab 3.0 showcase live navigation (2 distinct scenes) + legacy /#s=<id> graceful fallback
    const galResp = await page.goto(`${baseUrl}/gallery`, { waitUntil: 'networkidle' })
    assert(galResp && galResp.status() === 200, `/gallery returned ${galResp?.status()}`)
    await page.evaluate(() => document.fonts?.ready)
    await page.waitForTimeout(250)
    const galAudit = await page.evaluate(() => ({
      ov: document.documentElement.scrollWidth - window.innerWidth,
      legacyLinks: document.querySelectorAll('a[href^="/#s="]').length,
      seedLinks: document.querySelectorAll('a[data-showcase-link]').length,
      adUnits: document.querySelectorAll('ins.adsbygoogle, [data-sl-ad]').length,
    }))
    assert(galAudit.ov <= 0 && galAudit.legacyLinks === 0 && galAudit.seedLinks >= 6 && galAudit.adUnits === 0, `/gallery audit failed: ${JSON.stringify(galAudit)}`)
    await page.screenshot({ path: path.join(SHOT_DIR, '14-desktop-gallery.png') })

    // Click Card 2 (Optics & Prism Vault -> dioramaIdx 1)
    await page.click('a[data-showcase-link="optics-prism-vault"]')
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(350)
    const galOptics = await page.evaluate(() => window.__SANDLAB__.getMetrics())
    assert(galOptics.mode === 'diorama' && galOptics.dioramaIdx === 1, `Gallery Card 2 failed to load Optics diorama: ${JSON.stringify(galOptics)}`)

    // Return to /gallery and click Card 4 (Chromatic Prism Foundry -> sandbox RLE contraption)
    await page.goto(`${baseUrl}/gallery`, { waitUntil: 'networkidle' })
    await page.click('a[data-showcase-link="chromatic-prism-foundry"]')
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(350)
    const galFoundry = await page.evaluate(() => ({
      m: window.__SANDLAB__.getMetrics(),
      prisms: window.__SANDLAB__.countElement(window.__SANDLAB__.EL.PRISM),
      gold: window.__SANDLAB__.countElement(window.__SANDLAB__.EL.GOLD),
      lamps: window.__SANDLAB__.countElement(window.__SANDLAB__.EL.LAMP),
    }))
    assert(
      galFoundry.m.mode === 'sandbox' && galFoundry.prisms > 0 && galFoundry.gold > 0 && galFoundry.lamps > 0,
      `Gallery Card 4 failed to load Chromatic Prism Foundry RLE seed: ${JSON.stringify(galFoundry)}`,
    )

    // Verify legacy /#s=<id> fallback loads gracefully with 0 errors and 0 localStorage mutation
    const lsBeforeLegacy = await page.evaluate(() => localStorage.getItem('sandlab_v30_state_v1'))
    await page.goto(`${baseUrl}/#s=LmIK_BTArCk`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(250)
    const legacyFallback = await page.evaluate(() => ({
      m: window.__SANDLAB__.getMetrics(),
      lsAfter: localStorage.getItem('sandlab_v30_state_v1'),
    }))
    assert(legacyFallback.m.mode === 'diorama' && legacyFallback.lsAfter === lsBeforeLegacy, `Legacy #s= fallback failed: ${JSON.stringify(legacyFallback)}`)
    console.log('[PASS] /gallery live showcase (2 distinct scenes: Optics Diorama + Prism Foundry RLE) + legacy /#s= fallback')

    const legacyResp = await page.goto(`${baseUrl}/play/1-1`, { waitUntil: 'networkidle' })
    assert(legacyResp && legacyResp.status() === 200, 'Legacy /play/1-1 did not return 200')
    const legacyHtml = await legacyResp.text()
    const legacyRobots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute('content') || '')
    assert(/name="robots"[^>]*noindex/i.test(legacyHtml) && /noindex/i.test(legacyRobots), `Legacy /play/1-1 missing noindex: ${legacyRobots}`)
    console.log(`[PASS] Desktop Editorial & Policy routes: warm parchment, Polish #1 emblem chips rgb(43,31,22), Polish #2 SANDLAB. wmDeltas=${JSON.stringify(wmDeltas)}, Legacy /play/1-1 200 noindex`)

    // 7. Mobile Viewport (390×844) — / & Drawer & /daily & Editorial routes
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
      const chRect = chBtn?.getBoundingClientRect()
      const tlRect = tlBtn?.getBoundingClientRect()
      const drawerIcons = {
        chaptersVisible: chBtn ? getComputedStyle(chBtn).display !== 'none' : false,
        toolsVisible: tlBtn ? getComputedStyle(tlBtn).display !== 'none' : false,
        chaptersSize: chRect ? `${Math.round(chRect.width)}x${Math.round(chRect.height)}` : '0x0',
        toolsSize: tlRect ? `${Math.round(tlRect.width)}x${Math.round(tlRect.height)}` : '0x0',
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
    await page.waitForTimeout(250)
    const mobVialCount = await page.evaluate(() => document.querySelectorAll('#dockElements .vial-btn[data-el]').length)
    assert(mobVialCount === 6, `Mobile dock expected 6 Primal vials after leaving Daily Ch5, got ${mobVialCount}`)
    assert(mobAudit.m.areaPct >= 86, `Mobile unobstructed canvas ${mobAudit.m.areaPct}% < 86%`)
    assert(mobAudit.overflow <= 0, `Mobile horizontal overflow ${mobAudit.overflow}px`)
    assert(mobAudit.smallBtns.length === 0, `Mobile buttons < 44px: ${JSON.stringify(mobAudit.smallBtns)}`)
    assert(mobAudit.ch5MobFlowers >= 16, `Mobile Ch5 flowers ${mobAudit.ch5MobFlowers} < 16`)
    assert(
      mobAudit.drawerIcons.chaptersVisible &&
        mobAudit.drawerIcons.toolsVisible &&
        mobAudit.drawerIcons.chaptersIcon === 'chapters-grid' &&
        mobAudit.drawerIcons.toolsIcon === 'tools-sliders' &&
        mobAudit.drawerIcons.chaptersLabel !== mobAudit.drawerIcons.toolsLabel &&
        mobAudit.drawerIcons.chaptersSvg !== mobAudit.drawerIcons.toolsSvg,
      `Polish #4 Mobile left/right drawer icons check failed: ${JSON.stringify(mobAudit.drawerIcons)}`,
    )
    await page.screenshot({ path: path.join(SHOT_DIR, '11-mobile-lab-390.png') })

    // Open mobile Chapters drawer and verify >= 44px buttons & unclipped layout
    await page.click('#btnMobileChapters')
    await page.waitForTimeout(200)
    const drawerCheck = await page.evaluate(() => {
      const pop = document.getElementById('mobileChaptersPopover')
      const open = pop?.classList.contains('open') || false
      const btns = [...(pop?.querySelectorAll('button') || [])].map((b) => {
        const r = b.getBoundingClientRect()
        return { text: b.textContent?.trim(), w: Math.round(r.width), h: Math.round(r.height) }
      })
      return { open, btns, overflow: document.documentElement.scrollWidth - window.innerWidth }
    })
    assert(drawerCheck.open && drawerCheck.btns.length >= 2, `Mobile chapters drawer failed: ${JSON.stringify(drawerCheck)}`)
    assert(drawerCheck.btns.every((b) => b.w >= 44 && b.h >= 44), `Mobile chapters drawer small buttons: ${JSON.stringify(drawerCheck.btns)}`)
    assert(drawerCheck.overflow <= 0, `Mobile chapters drawer overflow ${drawerCheck.overflow}px`)
    await page.screenshot({ path: path.join(SHOT_DIR, '12-mobile-lab-drawer.png') })
    console.log(`[PASS] Mobile 390x844 /: canvas=${mobAudit.m.areaPct}%, aspect=${mobAudit.m.pixelAspect}, Polish #4 icons=${mobAudit.drawerIcons.chaptersSize} & ${mobAudit.drawerIcons.toolsSize}, Ch5 flowers=${mobAudit.ch5MobFlowers}`)

    // Mobile /daily (390x844)
    await page.goto(`${baseUrl}/daily`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => Boolean(window.__SANDLAB__))
    await page.waitForTimeout(450)
    const mobDaily = await page.evaluate(() => ({
      m: window.__SANDLAB__.getMetrics(),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }))
    assert(mobDaily.overflow <= 0, `Mobile /daily horizontal overflow ${mobDaily.overflow}px`)
    await page.screenshot({ path: path.join(SHOT_DIR, '13-mobile-daily-390.png') })
    console.log(`[PASS] Mobile 390x844 /daily: canvas=${mobDaily.m.areaPct}%, overflow=${mobDaily.overflow}px`)

    // Mobile Editorial & Policy routes 0px overflow check (including /gallery)
    for (const [route] of [...editorialRoutes, ['/gallery', null]]) {
      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      assert(resp && resp.status() === 200, `Mobile ${route} returned ${resp?.status()}`)
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      assert(ov <= 0, `Mobile ${route} horizontal overflow ${ov}px`)
    }
    console.log('[PASS] Mobile 390x844 Editorial, Gallery & Policy routes: 0px overflow across all 9 routes')

    assert(externalCdnRequests.length === 0, `External CDN requests detected: ${externalCdnRequests.join(', ')}`)
    assert(externalOtherRequests.length === 0, `Unexpected external requests detected: ${externalOtherRequests.join(', ')}`)
    assert(errors.length === 0, `Browser errors detected:\n${errors.join('\n')}`)
    console.log('ALL STAGE 2 PLAYWRIGHT E2E CHECKS PASSED & 15 SCREENSHOTS CAPTURED!')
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
