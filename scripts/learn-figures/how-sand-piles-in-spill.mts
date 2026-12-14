// /learn/how-sand-piles-in-spill 도식·수치. npx tsx scripts/learn-figures/how-sand-piles-in-spill.mts
import { BLUE, EMBER, INK2, lineChart, load, panels, save, scene } from './lib.mts'
import { M } from '../../src/lib/spill/sim/materials.ts'
import { H, W } from '../../src/lib/spill/sim/grid.ts'

const SLUG = 'how-sand-piles-in-spill'
// 1) spout 더미: 1,600셀을 틱당 2셀로
{
  const s = load(scene((c) => { c.rect(39, 10, 2, 1, 'S') }, { spouts: { s1: { mat: 'sand', rate: 2, total: 1600 } } }))
  const frames: { mat: Uint8Array; label: string }[] = []
  let stop = -1
  for (let t = 1; t <= 4000; t++) {
    s.step()
    if (t === 200 || t === 500) frames.push({ mat: s.grid.mat.slice(), label: `tick ${t}` })
    if (t > 800 && s.lastMoved === 0) { stop = t; break }
  }
  const hs: number[] = []
  for (let x = 2; x < 158; x++) { let top = 238; for (let y = 0; y < 238; y++) if (s.grid.mat[y * W + x] === M.sand) { top = y; break } hs.push(238 - top) }
  const nz = hs.map((h, i) => [i + 2, h]).filter(([, h]) => h > 0)
  const left = nz[0][0], right = nz[nz.length - 1][0], peak = Math.max(...hs)
  console.log('pile stop', stop, 'peak', peak, 'base', left, right, 'width', right - left + 1, 'cells', s.count(M.sand))
  frames.push({ mat: s.grid.mat.slice(), label: `tick ${stop}: at rest, ${peak} high, ${right - left + 1} wide` })
  save(SLUG, 'pile', panels('Sand from a spout forming a pile', frames, { x: 20, y: 180, w: 120, h: 60 }, 2, [M.sand, M.wall], 3))
}
// 2) 쟁반 배수: 구멍 폭별 시간에 따른 빠진 양
{
  const series: { label: string; color: string; points: [number, number][] }[] = []
  const colors = [EMBER, BLUE, INK2]
  const shots: { mat: Uint8Array; label: string }[] = []
  ;[1, 2, 4].forEach((k, ci) => {
    const s = load(scene((c) => { c.rect(10, 30, 60, 20, 's'); c.rect(1, 50, 78, 2, '#'); c.rect(40 - k, 50, 2 * k, 2, '.') }))
    const tot = s.count(M.sand)
    const below = () => { let n = 0; for (let i = 104 * W; i < W * H; i++) if (s.grid.mat[i] === M.sand) n++; return n }
    if (k === 1) shots.push({ mat: s.grid.mat.slice(), label: 'tick 0: tray full, 1-tile hole' })
    const pts: [number, number][] = [[0, 0]]
    let stop = -1
    for (let t = 1; t <= 3600; t++) { s.step(); if (t % 30 === 0) pts.push([t / 60, Math.round((100 * below()) / tot)]); if (stop < 0 && t > 60 && s.lastMoved === 0) { stop = t; break } }
    const per = [60, 120, 600, 1200, 1800].map((t) => pts.find((p) => p[0] === t / 60)?.[1])
    console.log('tray hole', k, 'tiles; total', tot, '% out at 1,2,10,20,30s', per.join(','), 'final %', pts[pts.length - 1][1], 'stop', stop, 'out cells', below())
    if (k === 1) shots.push({ mat: s.grid.mat.slice(), label: `tick ${stop}: stopped, ${Math.round((100 * below()) / tot)}% drained` })
    series.push({ label: `${k}-tile hole`, color: colors[ci], points: pts })
  })
  save(SLUG, 'tray-wedges', panels('A sand tray before and after draining through one hole', shots, { x: 0, y: 50, w: 160, h: 70 }, 2, [M.sand, M.wall], 2))
  save(SLUG, 'tray-drain', lineChart({
    title: 'How much of a sand tray drains through one hole', xLabel: 'seconds after the hole opens', yLabel: 'sand through the hole (% of 4,800 cells)',
    xTicks: [0, 5, 10, 15, 20, 25, 30], yTicks: [0, 10, 20, 30, 40, 50, 60], series,
  }))
}
// 2b) 같은 총 폭: 2타일 구멍 하나 vs 1타일 구멍 둘(60셀 떨어짐)
for (const [label, holes] of [['one 2-tile hole', [[38, 4]]], ['two 1-tile holes 60 cells apart', [[24, 2], [54, 2]]]] as const) {
  const s = load(scene((c) => { c.rect(10, 30, 60, 20, 's'); c.rect(1, 50, 78, 2, '#'); for (const [x, w] of holes) c.rect(x, 50, w, 2, '.') }))
  const below = () => { let n = 0; for (let i = 104 * W; i < W * H; i++) if (s.grid.mat[i] === M.sand) n++; return n }
  const r: number[] = []
  for (let t = 1; t <= 1800; t++) { s.step(); if (t === 300 || t === 600 || t === 1800) r.push(Math.round((100 * below()) / 4800)) }
  console.log(label, '% drained at 5 s, 10 s, 30 s', r.join(','))
}
// 3) 물 컵에 모래: 수위 상승
{
  const s = load(scene((c) => { c.rect(28, 80, 2, 30, '#'); c.rect(50, 80, 2, 30, '#'); c.rect(28, 110, 24, 2, '#'); c.rect(30, 100, 20, 10, 'w'); c.rect(30, 40, 20, 10, 's') }))
  const lvl = () => { let top = H; for (let i = 0; i < W * H; i++) if (s.grid.mat[i] === M.water) top = Math.min(top, (i / W) | 0); return top }
  const l0 = lvl()
  for (let t = 1; t <= 600; t++) s.step()
  console.log('cup water surface row', l0, '->', lvl(), 'rise', l0 - lvl(), 'water', s.count(M.water), 'sand', s.count(M.sand))
}
