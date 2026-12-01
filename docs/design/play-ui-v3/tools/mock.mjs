// 목업 캡처: node mock.mjs <repo> <html> <prefix> <outDir>
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
const [,, repo, html, prefix, out] = process.argv
const { launch } = await import(join(repo, 'scripts/qa/lib/deps.mjs'))
mkdirSync(out, { recursive: true })
const b = await launch()
const url = 'file://' + resolve(html)
for (const [vw, vh, mob] of [[390, 844, true], [1440, 900, false]]) {
  for (const s of ['select', 'hud', 'result']) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1.5, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' })
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
    await p.goto(`${url}?screen=${s}`); await p.waitForTimeout(500)
    await p.screenshot({ path: `${out}/${prefix}-${s}-${vw}.png`, fullPage: s === 'select' })
    if (errs.length) console.log(vw, s, errs)
    await ctx.close()
  }
}
await b.close()
