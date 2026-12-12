// /learn/measuring-puzzle-difficulty 도식·수치. npx tsx scripts/learn-figures/measuring-puzzle-difficulty.mts
// 시뮬을 새로 돌리지 않는다 — 커밋된 리포트(src/lib/spill/levels/difficulty.json)와 후보 격자 크기만 읽는다.
import { readFileSync } from 'node:fs'
import { BLUE, EMBER, INK, INK2, LINE, barChart, save, svgDoc, text } from './lib.mts'
import { LEVELS } from '../../src/lib/spill/levels/index.ts'
import { parseLevel } from '../../src/lib/spill/level/parse.ts'
import { allCandidates } from '../../src/lib/spill/verify/candidates.ts'
import { comboCount } from '../../src/lib/spill/verify/space.ts'
import { TIER_RULES, TRIGGER_MAX, TRIGGER_STEP } from '../../src/lib/spill/difficulty/rules.ts'

const SLUG = 'measuring-puzzle-difficulty'
const rep = JSON.parse(readFileSync(new URL('../../src/lib/spill/levels/difficulty.json', import.meta.url), 'utf8')).levels as Record<string, any>

// 1) 무작위 par수 계획 클리어율(M2), 17판, mid 상한 5% 선
{
  const rows = LEVELS.map((d) => {
    const r = rep[d.id]
    const p = r.random.clears / r.random.n
    return { id: d.id, name: d.name, par: r.par, p, txt: `${(100 * p).toFixed(1)}% (${r.random.clears}/${r.random.n})` }
  })
  for (const r of rows) console.log(r.id, r.name, 'par', r.par, r.txt)
  const w = 680, rowH = 22, L = 170, R = 150, T = 34
  const h = T + rows.length * rowH + 28
  const px = (p: number) => L + p * (w - L - R)
  let body = text(12, 20, 'Share of random Par-move plans that clear each level (M2). Dashed line: mid-tier ceiling, 5%.', { size: 12, fill: INK2 })
  rows.forEach((r, i) => {
    const y = T + i * rowH
    body += text(L - 8, y + 15, `${r.id} ${r.name} (par ${r.par})`, { size: 12, anchor: 'end' })
    body += `<rect x="${L}" y="${y + 4}" width="${Math.max(1.5, px(r.p) - L).toFixed(1)}" height="${rowH - 8}" fill="${r.p <= TIER_RULES.mid.randomMax! ? EMBER : BLUE}"/>`
    body += text(Math.max(px(r.p), px(0.05)) + 6, y + 15, r.txt, { size: 11, fill: INK2 })
  })
  body += `<line x1="${px(0.05)}" x2="${px(0.05)}" y1="${T}" y2="${T + rows.length * rowH}" stroke="${INK}" stroke-dasharray="4 3"/>`
  body += text(px(0.05) + 4, h - 10, '5%', { size: 11, fill: INK })
  body += `<line x1="${L}" x2="${L}" y1="${T}" y2="${T + rows.length * rowH}" stroke="${LINE}"/>`
  save(SLUG, 'random-clear-rate', { svg: svgDoc(w, h, 'Random-plan clear rate for the 17 Spill levels', body), w, h })
}
// 2) 탐색 공간: 후보 수(1수), par수 조합 수, par−1 탐색이 실제로 돈 계획 수
{
  const rows: { label: string; value: number; text: string; color?: string }[] = []
  for (const d of LEVELS) {
    const items = allCandidates(parseLevel(d), TRIGGER_STEP, TRIGGER_MAX)
    const par = rep[d.id].par
    const full = comboCount(items, par)
    const shorter = par > 1 ? comboCount(items, par - 1) : 0
    console.log(d.id, 'candidates', items.length, 'par', par, 'par-move plans', full, 'par-1 plans', shorter, 'shorter tried', rep[d.id].shorter.tried, 'exhaustive', rep[d.id].shorter.exhaustive, 'sims', rep[d.id].sims)
    rows.push({ label: `${d.id} (par ${par})`, value: Math.log10(Math.max(1, full)), text: `${full.toLocaleString('en-US')} plans`, color: par >= 2 ? EMBER : BLUE })
  }
  save(SLUG, 'plan-space', barChart({ title: 'Number of Par-move combinations per level (log scale)', rows, max: 8, labelW: 110, caption: 'Combinations of exactly Par candidate moves, before verb limits are applied. Bar length is log10.' }))
}
