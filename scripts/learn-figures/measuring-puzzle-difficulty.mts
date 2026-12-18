// /learn/measuring-puzzle-difficulty 도식·수치. npx tsx scripts/learn-figures/measuring-puzzle-difficulty.mts
// 시뮬을 새로 돌리지 않는다 — 커밋된 리포트(src/lib/spill/levels/difficulty.json)와 후보 격자 크기만 읽는다.
// 본문은 12-02 기준선(그때 공개된 17판)으로 시점을 고정한다 — 그 뒤 공개된 판은 LEGACY_INTRO로 걸러 도식에 넣지 않는다.
import { readFileSync } from 'node:fs'
import { BLUE, EMBER, INK, INK2, LINE, barChart, lines, minFont, save, svgDoc, text, textWidth, wrap } from './lib.mts'
import { LEVELS } from '../../src/lib/spill/levels/index.ts'
import { parseLevel } from '../../src/lib/spill/level/parse.ts'
import { allCandidates } from '../../src/lib/spill/verify/candidates.ts'
import { comboCount } from '../../src/lib/spill/verify/space.ts'
import { LEGACY_INTRO, TIER_RULES, TRIGGER_MAX, TRIGGER_STEP } from '../../src/lib/spill/difficulty/rules.ts'

const SLUG = 'measuring-puzzle-difficulty'
const rep = JSON.parse(readFileSync(new URL('../../src/lib/spill/levels/difficulty.json', import.meta.url), 'utf8')).levels as Record<string, any>
const BASELINE = LEVELS.filter((d) => (LEGACY_INTRO as readonly string[]).includes(d.id))
if (BASELINE.length !== 17) throw new Error(`12-02 기준선은 17판이어야 한다: ${BASELINE.length}`)

// 1) 무작위 par수 계획 클리어율(M2), 17판, mid 상한 5% 선
{
  const rows = BASELINE.map((d) => {
    const r = rep[d.id]
    const p = r.random.clears / r.random.n
    return { id: d.id, name: d.name, par: r.par, p, txt: `${(100 * p).toFixed(1)}% (${r.random.clears}/${r.random.n})` }
  })
  for (const r of rows) console.log(r.id, r.name, 'par', r.par, r.txt)
  // #317: 폭 680 그대로 390에서 글자 ≥10px(20단위). 17행 × (글자+6)이 예전 높이에 안 들어가 높이만 커진다.
  const w = 680
  const F = minFont(w)
  const lh = Math.round(F * 1.2)
  const rowH = F + 6
  const intro = wrap('Share of random Par-move plans that clear each level (M2). Dashed line: mid-tier ceiling, 5%.', w - 24, F)
  const T = 8 + intro.length * lh + 6
  const L = Math.ceil(Math.max(...rows.map((r) => textWidth(`${r.id} ${r.name} (par ${r.par})`, F)))) + 20
  const R = Math.ceil(Math.max(...rows.map((r) => textWidth(r.txt, F)))) + 10
  const h = T + rows.length * rowH + F + 12
  const px = (p: number) => L + p * (w - L - R)
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  rows.forEach((r, i) => {
    const y = T + i * rowH
    const base = +(y + rowH / 2 + F * 0.35).toFixed(1)
    body += text(L - 8, base, `${r.id} ${r.name} (par ${r.par})`, { size: F, anchor: 'end' })
    body += `<rect x="${L}" y="${y + 5}" width="${Math.max(1.5, px(r.p) - L).toFixed(1)}" height="${rowH - 10}" fill="${r.p <= TIER_RULES.mid.randomMax! ? EMBER : BLUE}"/>`
    body += text(+(Math.max(px(r.p), px(0.05)) + 6).toFixed(1), base, r.txt, { size: F, fill: INK2 })
  })
  body += `<line x1="${px(0.05)}" x2="${px(0.05)}" y1="${T}" y2="${T + rows.length * rowH}" stroke="${INK}" stroke-dasharray="4 3"/>`
  body += text(px(0.05) + 4, h - 8, '5%', { size: F, fill: INK })
  body += `<line x1="${L}" x2="${L}" y1="${T}" y2="${T + rows.length * rowH}" stroke="${LINE}"/>`
  save(SLUG, 'random-clear-rate', { svg: svgDoc(w, h, 'Random-plan clear rate for the 17 Spill levels', body), w, h })
}
// 2) 탐색 공간(12-02 기준선 17판): 후보 수(1수), par수 조합 수, par−1 탐색이 실제로 돈 계획 수
{
  const rows: { label: string; value: number; text: string; color?: string }[] = []
  for (const d of BASELINE) {
    const items = allCandidates(parseLevel(d), TRIGGER_STEP, TRIGGER_MAX)
    const par = rep[d.id].par
    const full = comboCount(items, par)
    const shorter = par > 1 ? comboCount(items, par - 1) : 0
    console.log(d.id, 'candidates', items.length, 'par', par, 'par-move plans', full, 'par-1 plans', shorter, 'shorter tried', rep[d.id].shorter.tried, 'exhaustive', rep[d.id].shorter.exhaustive, 'sims', rep[d.id].sims)
    rows.push({ label: `${d.id} (par ${par})`, value: Math.log10(Math.max(1, full)), text: `${full.toLocaleString('en-US')} plans`, color: par >= 2 ? EMBER : BLUE })
  }
  save(SLUG, 'plan-space', barChart({ title: 'Number of Par-move combinations per level (log scale)', rows, max: 8, labelW: 110, caption: 'Combinations of exactly Par candidate moves, before verb limits are applied. Bar length is log10.' }))
}
