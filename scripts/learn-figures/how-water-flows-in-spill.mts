// /learn/how-water-flows-in-spill 도식·수치. npx tsx scripts/learn-figures/how-water-flows-in-spill.mts
import { BLUE, EMBER, INK2, barChart, lineChart, load, panels, save, scene } from './lib.mts'
import { M } from '../../src/lib/spill/sim/materials.ts'
import { H, W } from '../../src/lib/spill/sim/grid.ts'
import { FALL, PRESS } from '../../src/lib/spill/sim/spread.ts'

const SLUG = 'how-water-flows-in-spill'
// 댐 붕괴: 왼쪽 벽에 붙은 물 기둥 20×82셀(1,640셀), 바닥은 상자 벽
const dam = () => load(scene((c) => { c.rect(1, 78, 10, 41, 'w') }))
const front = (mat: Uint8Array) => { let fx = 0; for (let i = 0; i < W * H; i++) if (mat[i] === M.water) fx = Math.max(fx, i % W); return fx }
const heights = (mat: Uint8Array) => Array.from({ length: 156 }, (_, k) => { let n = 0; for (let y = 0; y < H; y++) if (mat[y * W + k + 2] === M.water) n++; return n })

// 1) 장면 4장
{
  const s = dam()
  const frames: { mat: Uint8Array; label: string }[] = [{ mat: s.grid.mat.slice(), label: 'tick 0' }]
  let settle = -1
  for (let t = 1; t <= 1800; t++) {
    s.step()
    if (t === 30 || t === 120) frames.push({ mat: s.grid.mat.slice(), label: `tick ${t} (${t / 60} s), front x=${front(s.grid.mat)}` })
    if (settle < 0 && t > 30 && s.lastMoved === 0) { settle = t; frames.push({ mat: s.grid.mat.slice(), label: `tick ${t}: nothing moves` }) }
  }
  console.log('settle tick', settle, 'front at 15/30/60/120', '(see frames)')
  save(SLUG, 'dam-break', panels('Water column collapsing on a flat floor', frames, { x: 0, y: 150, w: 160, h: 90 }, 2, [M.water, M.wall], 2))
}
// 2) 정지 후 수면 높이: 정상 vs 압력 전달 끔
{
  const out: { label: string; color: string; points: [number, number][] }[] = []
  for (const [label, press, color] of [['shipped (PRESS = 8)', 8, BLUE], ['pressure transfer off', 0, EMBER]] as const) {
    PRESS[M.water] = press
    const s = dam()
    let settle = -1
    const fr: number[] = []
    for (let t = 1; t <= 1800; t++) { s.step(); if (t % 60 === 0) fr.push(front(s.grid.mat)); if (settle < 0 && t > 30 && s.lastMoved === 0) settle = t }
    const hs = heights(s.grid.mat)
    console.log(label, 'settle', settle, 'front per s', fr.slice(0, 10).join(','), 'h at x=2,40,80,120,150', hs[0], hs[38], hs[78], hs[118], hs[148], 'moved at 1800', s.lastMoved)
    out.push({ label, color, points: hs.map((h, i) => [i + 2, h]) })
  }
  PRESS[M.water] = 8
  save(SLUG, 'surface-profile', lineChart({
    title: 'Water depth across the floor after 30 seconds', xLabel: 'column (cells from the left wall)', yLabel: 'water depth (cells)',
    xTicks: [0, 40, 80, 120, 160], yTicks: [0, 10, 20, 30], series: out,
  }))
}
// 3) 구멍 유량: 폭·수심·추가 낙하
{
  const hole = (k: number, depth: number) => {
    const s = load(scene((c) => { c.rect(10, 40 - depth, 60, depth, 'w'); c.rect(1, 40, 78, 2, '#'); c.rect(40 - k, 40, 2 * k, 2, '.') }))
    for (let t = 0; t < 120; t++) s.step()
    let n = 0
    for (let i = 84 * W; i < W * H; i++) if (s.grid.mat[i] === M.water) n++
    return n / 2 // 2초 평균, 셀/초
  }
  const rows: { label: string; value: number; text: string; color?: string }[] = []
  for (const k of [1, 2, 3, 4]) { const v = hole(k, 30); rows.push({ label: `${k}-tile hole, 60 deep`, value: v, text: `${Math.round(v)} cells/s`, color: BLUE }) }
  for (const d of [5, 10]) { const v = hole(1, d); rows.push({ label: `1-tile hole, ${d * 2} deep`, value: v, text: `${Math.round(v)} cells/s`, color: BLUE }) }
  FALL[M.water] = 0
  { const v = hole(1, 30); rows.push({ label: '1-tile, 60 deep, no extra fall', value: v, text: `${Math.round(v)} cells/s`, color: INK2 }) }
  FALL[M.water] = 1
  for (const r of rows) console.log(r.label, r.text)
  save(SLUG, 'hole-flow', barChart({ title: 'Flow through a hole in a tank floor', rows, max: 1300, labelW: 200, caption: 'Average over the first 2 seconds (120 ticks). Depth = water above the hole, in cells.' }))
}
