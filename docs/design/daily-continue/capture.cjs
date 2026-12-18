// #486 목업 캡처: 저장소 루트에서 `node docs/design/daily-continue/capture.cjs` → 같은 폴더에 PNG 2장 + measure.json
// 측정: 주 행동(.sl-rs-go) 위치(전후 같아야 함), .sl-rs-go 개수(Ember 1), Continue pill 높이(≥44)·가로 넘침, 390 시트 안 스크롤 여부
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const DIR = __dirname
const url = (qs) => 'file://' + path.join(DIR, 'mock.html') + '?' + qs
;(async () => {
  const b = await chromium.launch()
  const out = {}
  for (const [name, qs, vw] of [['390', 'w=390&h=844', 2600], ['1366', 'w=1366&h=768&desk=1&only=before,B,B-practice', 1400]]) {
    const p = await b.newPage({ viewport: { width: vw, height: 1000 }, deviceScaleFactor: 1 })
    await p.goto(url(qs))
    await p.evaluate(() => document.fonts.ready)
    out[name] = await p.evaluate(() => [...document.querySelectorAll('.frame')].map((f) => {
      const fr = f.getBoundingClientRect()
      const rs = f.querySelector('.sl-rs')
      const rel = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x - fr.x), y: Math.round(r.y - fr.y), w: Math.round(r.width), h: Math.round(r.height) } }
      const c = f.querySelector('[data-rs-continue]')
      return {
        key: f.dataset.key,
        primary: rel(f.querySelector('[data-primary]')),
        ember: f.querySelectorAll('.sl-rs-go').length,
        cont: rel(c),
        contOverflow: c ? c.scrollWidth > c.clientWidth || c.getBoundingClientRect().right > rs.getBoundingClientRect().right : null,
        sheet: rel(rs),
        sheetScroll: rs.scrollHeight > rs.clientHeight + 1 ? rs.scrollHeight - rs.clientHeight : 0,
        sheetBottomInFrame: rs.getBoundingClientRect().bottom - fr.y <= fr.height,
      }
    }))
    const el = await p.$('#root')
    await el.screenshot({ path: path.join(DIR, `mock-${name}.png`) })
    await p.close()
  }
  fs.writeFileSync(path.join(DIR, 'measure.json'), JSON.stringify(out, null, 1) + '\n')
  console.log(JSON.stringify(out, null, 1))
  await b.close()
})()
