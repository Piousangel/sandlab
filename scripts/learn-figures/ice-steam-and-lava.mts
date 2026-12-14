// /learn/ice-steam-and-lava 도식·수치. npx tsx scripts/learn-figures/ice-steam-and-lava.mts
import { BLUE, EMBER, INK2, barChart, lineChart, load, panels, save, scene } from './lib.mts'
import { MATS, M } from '../../src/lib/spill/sim/materials.ts'
import { W } from '../../src/lib/spill/sim/grid.ts'
import { applyAction } from '../../src/lib/spill/sim/actions.ts'

const SLUG = 'ice-steam-and-lava'
const stat = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return { min: b[0], med: b[b.length >> 1], max: b[b.length - 1], mean: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) } }

// 1) 벽 수조 안 용암(80×30셀) 위로 물 1,200셀(틱당 4셀)
{
  const s = load(scene((c) => { c.rect(18, 90, 2, 29, '#'); c.rect(60, 90, 2, 29, '#'); c.rect(20, 104, 40, 15, 'l'); c.rect(39, 40, 2, 1, 'S') }, { spouts: { s1: { mat: 'water', rate: 4, total: 1200 } } }))
  const lava0 = s.count(M.lava)
  const frames: { mat: Uint8Array; label: string }[] = []
  const series = { water: [] as [number, number][], steam: [] as [number, number][], stone: [] as [number, number][] }
  let first = -1
  for (let t = 1; t <= 900; t++) {
    s.step()
    if (first < 0 && s.count(M.stone) > 0) { first = t; frames.push({ mat: s.grid.mat.slice(), label: `tick ${t}: first contact` }) }
    if (first > 0 && t === first + 60) frames.push({ mat: s.grid.mat.slice(), label: `tick ${t}` })
    if (t % 10 === 0) { series.water.push([t / 60, s.count(M.water)]); series.steam.push([t / 60, s.count(M.steam)]); series.stone.push([t / 60, s.count(M.stone)]) }
    if (t === 900) frames.push({ mat: s.grid.mat.slice(), label: 'tick 900 (15 s)' })
  }
  console.log('lava0', lava0, 'first contact', first, 'end water', s.count(M.water), 'stone', s.count(M.stone), 'lava', s.count(M.lava), 'steam', s.count(M.steam), 'steam peak', Math.max(...series.steam.map((p) => p[1])))
  // 껍질 두께: 각 열에서 돌 셀 수
  const crust: number[] = []
  for (let x = 40; x < 120; x++) { let n = 0; for (let y = 0; y < 240; y++) if (s.grid.mat[y * W + x] === M.stone) n++; crust.push(n) }
  console.log('crust cells per column min/med/max', stat(crust))
  save(SLUG, 'lava-crust', panels('Water poured onto a lava pool', frames, { x: 48, y: 176, w: 64, h: 48 }, 3, [M.water, M.lava, M.stone, M.steam], 3))
  save(SLUG, 'lava-counts', lineChart({
    title: 'Cells of water, steam and stone while water is poured onto lava', xLabel: 'seconds', yLabel: 'cells',
    xTicks: [0, 3, 6, 9, 12, 15], yTicks: [0, 300, 600, 900, 1200],
    series: [{ label: 'water', color: BLUE, points: series.water }, { label: 'steam', color: INK2, points: series.steam }, { label: 'stone (crust)', color: MATS[M.stone].color, points: series.stone }],
  }))
}
// 2) 얼음 판(80×8셀) 아래 불씨 하나가 녹이는 칸 수, 거리별(32 salt)
{
  const rows: { label: string; value: number; text: string; color?: string }[] = []
  for (const gap of [0, 1, 2, 4]) {
    const r = Array.from({ length: 32 }, (_, k) => {
      const s = load(scene((c) => { c.rect(20, 60, 40, 4, 'i') }, { salt: k + 1 }))
      applyAction(s.grid, { verb: 'drop', tx: 19, ty: 32 + gap, tx2: 19, ty2: 32 + gap, arg: 'spark' }, [])
      const i0 = s.count(M.ice)
      for (let t = 1; t < 200; t++) s.step()
      return i0 - s.count(M.ice)
    })
    const st = stat(r)
    console.log('spark gap', gap, 'ice melted', st)
    rows.push({ label: gap ? `spark ${gap} tile${gap > 1 ? 's' : ''} below` : 'spark touching', value: st.mean, text: `${st.mean} cells (${st.min}-${st.max})`, color: MATS[M.ice].color })
  }
  // 용암 띠가 얼음 판 바로 아래
  {
    const s = load(scene((c) => { c.rect(20, 60, 40, 4, 'i'); c.rect(20, 64, 40, 2, 'l'); c.rect(18, 66, 44, 2, '#') }, { salt: 3 }))
    const i0 = s.count(M.ice)
    for (let t = 1; t <= 600; t++) s.step()
    const melted = i0 - s.count(M.ice)
    console.log('lava strip under ice: ice', i0, 'melted', melted, 'stone', s.count(M.stone), 'lava left', s.count(M.lava))
    rows.push({ label: 'lava strip touching', value: melted, text: `${melted} cells, then sealed by stone`, color: MATS[M.lava].color })
  }
  save(SLUG, 'ice-melt', barChart({ title: 'Ice melted by one spark, and by a strip of lava', rows, max: 100, labelW: 160, caption: 'Ice slab 80 cells wide and 8 thick (640 cells). Spark rows: mean of 32 salts after 200 ticks, range in brackets.' }))
}
// 3) 증기: 수명과 상승
{
  const s = load(scene((c) => { c.rect(30, 80, 20, 10, 't') }))
  const row: string[] = []
  for (let t = 0; t <= 100; t += 10) {
    if (t) for (let k = 0; k < 10; k++) s.step()
    let sy = 0, n = 0
    for (let i = 0; i < s.grid.mat.length; i++) if (s.grid.mat[i] === M.steam) { sy += (i / W) | 0; n++ }
    row.push(`${t}:${n}@y${n ? (sy / n).toFixed(0) : '-'}`)
  }
  console.log('steam block 800 cells', row.join(' '))
}
