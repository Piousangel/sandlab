#!/usr/bin/env -S npx tsx
/**
 * PR4 글자 선검사 자기 검사(#355) — 합성 DOM을 실제 크로미움에 그려 probe·judge가 숨긴 글자를 잡는지 본다(레벨·빌드 0).
 *
 *   npx tsx scripts/qa/hud-text/selftest.mts [--json r.json]
 *
 * 같은 글자 'Par 4 moves in 8.8s'를 경우마다 다르게 그린다. FAIL이어야 하는 경우:
 *  clip(sr-only)·clip-path · opacity 0 · visibility:hidden · 화면 밖(왼쪽·첫 화면 아래) · 다른 요소에 가림 · 말줄임 · aria 전용 · 11px · 16px×scale(0.6) ·
 *  대비 4.4(#787878 on 흰) · 24px 대비 2.96
 * PASS여야 하는 경우: 16px #222 · 12px #767676(4.54) · 24px #949494(3.03) · 어두운 바탕 밝은 글자 · 숫자만 <b>로 나뉜 글자
 * DPR 1·2 두 번 돈다. innerText·checkVisibility로는 clip 경우가 '보임'으로 나온다는 것도 같이 적는다(대조).
 * 하나라도 기대와 다르면 exit 1.
 */
import { writeFileSync } from 'node:fs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { launch } from '../lib/deps.mjs'
import { measure } from './probe'

const argv = process.argv.slice(2)
const JSON_OUT = argv.includes('--json') ? argv[argv.indexOf('--json') + 1] : ''
const PAR = 'Par <b>4</b> moves in <b>8.8s</b>'
const WANT = [{ label: 'Par 4 moves in 8.8s', re: 'Par:?\\s*4\\s+moves?\\s+in\\s+8\\.8s', flags: '' }]

const CASES: { id: string; ok: boolean; html: string }[] = [
  { id: 'base-16px', ok: true, html: `<p style="font:16px/1.4 Arial;color:#222">${PAR}</p>` },
  { id: 'base-12px-4.54', ok: true, html: `<p style="font:bold 12px/1.4 Arial;color:#767676">${PAR}</p>` },
  { id: 'large-24px-3.03', ok: true, html: `<p style="font:bold 24px/1.2 Arial;color:#949494">${PAR}</p>` },
  { id: 'dark-bg', ok: true, html: `<p style="font:bold 14px/1.4 Arial;color:#f0f0f0;background:#141414">${PAR}</p>` },
  { id: 'clip-sronly', ok: false, html: `<p style="font:16px Arial;color:#222"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">${PAR}</span></p>` },
  { id: 'clip-path', ok: false, html: `<p style="font:16px Arial;color:#222;clip-path:inset(50%)">${PAR}</p>` },
  { id: 'opacity-0', ok: false, html: `<p style="font:16px Arial;color:#222;opacity:0">${PAR}</p>` },
  { id: 'visibility-hidden', ok: false, html: `<p style="font:16px Arial;color:#222;visibility:hidden">${PAR}</p>` },
  { id: 'offscreen', ok: false, html: `<p style="font:16px Arial;color:#222;position:absolute;left:-2000px">${PAR}</p>` },
  { id: 'below-fold', ok: false, html: `<p style="font:16px Arial;color:#222;position:absolute;top:3000px">${PAR}</p>` },
  { id: 'covered', ok: false, html: `<div style="position:relative"><p style="font:16px Arial;color:#222;margin:0">${PAR}</p><div style="position:absolute;inset:0;background:#fff"></div></div>` },
  { id: 'ellipsis', ok: false, html: `<p style="font:16px Arial;color:#222;width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${PAR}</p>` },
  { id: 'aria-only', ok: false, html: `<p style="font:16px Arial;color:#222" aria-label="Par 4 moves in 8.8s"><svg width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="8"/></svg></p>` },
  { id: 'scaled-0.6', ok: false, html: `<p style="font:bold 16px/1.4 Arial;color:#111;transform:scale(0.6);transform-origin:0 0">${PAR}</p>` },
  { id: 'size-11px', ok: false, html: `<p style="font:bold 11px/1.4 Arial;color:#111">${PAR}</p>` },
  { id: 'contrast-4.4', ok: false, html: `<p style="font:bold 20px/1.4 Arial;color:#787878">${PAR}</p>` },
  { id: 'large-24px-2.96', ok: false, html: `<p style="font:bold 24px/1.2 Arial;color:#969696">${PAR}</p>` },
]
const page0 = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff}section{padding:8px 12px;min-height:40px}</style></head><body>${CASES.map((c) => `<section id="${c.id}">${c.html}</section>`).join('')}</body></html>`

const browser = await launch()
const rows: { dpr: number; id: string; want: boolean; got: boolean; why: string[]; innerTextVisible: boolean }[] = []
for (const dpr of [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 1600 }, deviceScaleFactor: dpr })
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  const page = await ctx.newPage()
  await page.setContent(page0)
  await page.evaluate(() => document.fonts.ready)
  for (const c of CASES) {
    const [r] = await measure(page, `[id="${c.id}"]`, WANT)
    // 대조: innerText에 글자가 있고 checkVisibility가 true면 옛 검사는 '보임'
    const naive = await page.evaluate((id: string) => {
      const s = document.getElementById(id)!
      const el = [...s.querySelectorAll('*')].find((e) => /Par\s*4/.test((e as HTMLElement).innerText ?? '')) as HTMLElement | undefined
      return !!el && el.checkVisibility()
    }, c.id)
    rows.push({ dpr, id: c.id, want: c.ok, got: r.verdict.ok, why: r.verdict.why, innerTextVisible: naive })
  }
  await ctx.close()
}
await browser.close()

let bad = 0
for (const r of rows) {
  const ok = r.want === r.got
  if (!ok) bad++
  console.log(`${ok ? 'OK  ' : 'BAD '} dpr${r.dpr} ${r.id.padEnd(18)} 기대 ${r.want ? 'PASS' : 'FAIL'} · 판정 ${r.got ? 'PASS' : 'FAIL'}${r.why.length ? ` — ${r.why.join(' · ')}` : ''}${!r.want && r.innerTextVisible ? '  [innerText·checkVisibility는 보임]' : ''}`)
}
const fooled = rows.filter((r) => !r.want && r.innerTextVisible).map((r) => `dpr${r.dpr} ${r.id}`)
console.log(`\ninnerText·checkVisibility가 '보임'이라 한 FAIL 경우: ${fooled.length}개(${[...new Set(fooled.map((f) => f.split(' ')[1]))].join(', ')})`)
console.log(bad ? `selftest FAIL ${bad}/${rows.length}` : `selftest OK ${rows.length}/${rows.length}`)
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ rows }, null, 1))
process.exit(bad ? 1 : 0)
