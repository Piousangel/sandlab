// /learn/spill-reaction-rules 도식·수치. npx tsx scripts/learn-figures/spill-reaction-rules.mts
import { BONE, EMBER, FONT, INK, INK2, LINE, barChart, load, panels, save, scene, svgDoc, text } from './lib.mts'
import { MATS, M } from '../../src/lib/spill/sim/materials.ts'
import { W } from '../../src/lib/spill/sim/grid.ts'
import { RULES } from '../../src/lib/spill/sim/react.ts'
import { applyAction } from '../../src/lib/spill/sim/actions.ts'

const SLUG = 'spill-reaction-rules'
const name = (m: number) => MATS[m].slug
const pct = (q: number) => Math.round((q * 100) / 65536)

// 1) 반응표 격자: 행 = actor(a), 열 = 상대(b). 칸 = 확률 + 결과
{
  const actors = [...new Set(RULES.map((r) => r.a))]
  const targets = [...new Set(RULES.map((r) => r.b))]
  const cw = 70, ch = 50, L = 70, T = 64
  const w = L + targets.length * cw + 12
  const h = T + actors.length * ch + 40
  let body = text(12, 20, 'Row touches column: chance per contact check per tick. Below: row result + column result (one name = only the column changes).', { size: 12, fill: INK2 })
  targets.forEach((b, j) => {
    body += `<rect x="${L + j * cw + 2}" y="${T - 30}" width="${cw - 4}" height="8" fill="${MATS[b].color}"/>`
    body += text(L + j * cw + cw / 2, T - 8, name(b), { size: 11, anchor: 'middle' })
  })
  actors.forEach((a, i) => {
    body += `<rect x="10" y="${T + i * ch + 8}" width="8" height="${ch - 16}" fill="${MATS[a].color}"/>`
    body += text(24, T + i * ch + ch / 2 + 4, name(a), { size: 12, weight: 600 })
    targets.forEach((b, j) => {
      const r = RULES.find((x) => x.a === a && x.b === b)
      const x = L + j * cw, y = T + i * ch
      body += `<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${ch - 2}" fill="${r ? '#FFFFFF' : BONE}" stroke="${LINE}"/>`
      if (!r) return
      body += text(x + cw / 2, y + 19, `${pct(r.chance)}%`, { size: 13, anchor: 'middle', weight: 700, fill: r.bIgnite ? EMBER : INK })
      const out = r.bIgnite ? 'ignites' : r.aConsume ? `${name(r.bTo)}` : r.aTo === 255 ? name(r.bTo) : r.bTo === 0 ? `${name(r.aTo)}, out` : `${name(r.aTo)}+${name(r.bTo)}`
      body += text(x + cw / 2, y + 36, out, { size: 10, anchor: 'middle', fill: INK2 })
    })
  })
  body += text(12, h - 14, 'Orange = sets the solid burning (wood 120 ticks, plank 100, fuse 8). Acid bites use up the acid 25% of the time.', { size: 11, fill: INK2 })
  const fig = { svg: svgDoc(w, h, 'Spill reaction table: 15 rules', body), w, h }
  save(SLUG, 'reaction-table', fig)
  console.log('rules', RULES.length, RULES.map((r) => `${name(r.a)}+${name(r.b)} ${pct(r.chance)}%`).join(', '))
}

// 2) 마개 태우기: 판자·나무 마개(80×4셀) 아래 불씨 거리별 구멍이 뚫리는 틱(salt 1..16 중앙값)
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] }
function plug(m: 'p' | 'W', gap: number, salt: number, frames?: { mat: Uint8Array; label: string }[]) {
  const s = load(scene((c) => { c.rect(1, 50, 78, 2, '#'); c.rect(30, 50, 20, 2, m) }, { salt }))
  applyAction(s.grid, { verb: 'drop', tx: 19, ty: 26 + gap, tx2: 19, ty2: 26 + gap, arg: 'spark' }, [])
  if (frames) frames.push({ mat: s.grid.mat.slice(), label: 'tick 0: spark placed' })
  for (let t = 1; t < 1200; t++) {
    s.step()
    if (frames && (t === 40 || t === 90)) frames.push({ mat: s.grid.mat.slice(), label: `tick ${t}` })
    for (let x = 60; x < 100; x++) {
      let open = true
      for (let y = 100; y < 104; y++) { const q = s.grid.mat[y * W + x]; if (q === M.plank || q === M.wood) { open = false; break } }
      if (open) { if (frames) frames.push({ mat: s.grid.mat.slice(), label: `tick ${t}: first gap` }); return t }
    }
  }
  return -1
}
{
  const rows: { label: string; value: number; text: string; color?: string }[] = []
  for (const [m, label, color] of [['p', 'plank', MATS[M.plank].color], ['W', 'wood', MATS[M.wood].color]] as const)
    for (const gap of [0, 2, 5]) {
      const ts = Array.from({ length: 16 }, (_, k) => plug(m, gap, k + 1))
      const ok = ts.filter((t) => t > 0)
      const v = med(ok)
      console.log(label, 'gap', gap, 'ticks', ts.join(','), 'median', v, 'opened', ok.length, '/16')
      rows.push({ label: gap ? `${label}, spark ${gap} tiles below` : `${label}, spark touching`, value: v, text: `${(v / 60).toFixed(2)} s (${ok.length}/16 open)`, color })
    }
  save(SLUG, 'burn-through', barChart({ title: 'Time for one spark to open a plank or wood plug', rows, max: 220, labelW: 190, caption: 'Median ticks until the first column of the 4-cell-thick plug is gone, 16 salts each.' }))
  const frames: { mat: Uint8Array; label: string }[] = []
  plug('p', 1, 3, frames)
  save(SLUG, 'plank-burn', panels('A spark burning through a plank plug', frames, { x: 40, y: 80, w: 80, h: 40 }, 3, [M.plank, M.fire, M.wall], 2))
}
// 3) 도화선 속도
{
  const fuse = (dir: 'h' | 'up' | 'down', salt: number) => {
    const s = load(scene((c) => {
      if (dir === 'h') { c.rect(10, 60, 60, 1, 'u'); c.rect(9, 60, 1, 1, 'f') }
      else { c.rect(40, 20, 1, 60, 'u'); if (dir === 'up') c.rect(40, 80, 1, 1, 'f'); else c.rect(40, 19, 1, 1, 'f') }
    }, { salt }))
    for (let t = 1; t < 2000; t++) { s.step(); if (s.count(M.fuse) === 0) return t }
    return -1
  }
  for (const d of ['h', 'up', 'down'] as const) { const ts = Array.from({ length: 16 }, (_, k) => fuse(d, k + 1)); console.log('fuse 120 cells', d, 'median', med(ts), 'min', Math.min(...ts), 'max', Math.max(...ts)) }
}
