// 라이브 sandlab.app /play·/play/1-1 진단 캡처. node live.mjs <repo> <out>
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
const [,, repo, out] = process.argv
const { launch } = await import(join(repo, 'scripts/qa/lib/deps.mjs'))
mkdirSync(out, { recursive: true })
const B = 'https://sandlab.app'
const b = await launch()
const seed = () => { try { localStorage.setItem('spill.v1.sound', '0'); const r = (s) => JSON.stringify({ v: 1, stars: s, best: null, clears: 1 });
  for (const [id, s] of [['1-1',7],['1-2',7],['1-3',7],['1-4',3],['1-5',7],['1-6',1],['1-7',3]]) localStorage.setItem('spill.v1.lvl.' + id, r(s)) } catch {} }
for (const [vw, vh, mob] of [[390, 844, true], [1440, 900, false]]) {
  for (const prog of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: mob, hasTouch: mob })
    const p = await ctx.newPage()
    if (prog) await p.addInitScript(seed)
    await p.goto(`${B}/play`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
    await p.screenshot({ path: `${out}/play-${prog ? 'prog' : 'new'}-${vw}.png` })
    if (prog) await p.screenshot({ path: `${out}/play-prog-${vw}-full.png`, fullPage: true })
    await ctx.close()
  }
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: mob, hasTouch: mob })
  const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('spill.v1.sound', '0') } catch {} })
  await p.goto(`${B}/play/1-1`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2200)
  await p.screenshot({ path: `${out}/1-1-start-${vw}.png` })
  const ov = p.locator('canvas').nth(1); await ov.scrollIntoViewIfNeeded(); const r = await ov.boundingBox()
  const px = (tx, ty) => [r.x + (tx + 0.5) / 40 * r.width, r.y + (ty + 0.5) / 60 * r.height]
  const [ax, ay] = px(26, 11), [bx, by] = px(26, 14)
  await p.mouse.move(ax, ay); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(ax + (bx - ax) * i / 8, ay + (by - ay) * i / 8); await p.mouse.up(); await p.waitForTimeout(500)
  await p.screenshot({ path: `${out}/1-1-planned-${vw}.png` })
  const run = p.getByRole('button', { name: /run/i }).first()
  if (mob) await run.tap(); else await run.click()
  await p.waitForTimeout(2500)
  await p.screenshot({ path: `${out}/1-1-running-${vw}.png` })
  await p.waitForTimeout(6000)
  await p.screenshot({ path: `${out}/1-1-result-${vw}.png` })
  console.log(vw, 'sheet', await p.locator('.sl-rs').count())
  await ctx.close()
}
await b.close()
