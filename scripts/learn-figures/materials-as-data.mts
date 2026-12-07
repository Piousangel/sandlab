// /learn/materials-as-data 도식·수치(#271, D-1204-02 소급). npx tsx scripts/learn-figures/materials-as-data.mts
// 숫자는 전부 src/lib/sand/materials.ts의 PRESETS·packMaterials()를 실제로 불러 읽는다(손으로 적은 값 없음).
import { MAX_REACTIONS, MOVEMENT_ID, PRESETS, SELF_SENTINEL, packMaterials } from '../../src/lib/sand/materials.ts'
import { BONE, EMBER, INK, INK2, LINE, save, svgDoc, text } from './lib.mts'

const SLUG = 'materials-as-data'
const { props, rx } = packMaterials(PRESETS)
const idOf = (slug: string) => PRESETS.findIndex((m) => m.slug === slug)
const slugOf = (id: number) => (id === SELF_SENTINEL ? 'self' : PRESETS[id].slug)
const box = (x: number, y: number, w: number, h: number, fill = '#FFFFFF', stroke = LINE) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`
const arrow = (x1: number, y1: number, x2: number, y2: number) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${INK2}" stroke-width="1.5" fill="none"/><path d="M${x2 - 6} ${y2 - 4}L${x2} ${y2}L${x2 - 6} ${y2 + 4}" stroke="${INK2}" stroke-width="1.5" fill="none"/>`

// 1) 물 행 → props(vec4 두 개) + rx(슬롯 네 개)
{
  const water = idOf('water')
  const m = PRESETS[water]
  const W = 640, H = 426
  let body = text(12, 20, `The water row (material ID ${water}) as packMaterials() writes it into the two buffers.`, { size: 12, fill: INK2 })
  // 왼쪽: 행
  const rows: [string, string][] = [
    ['color', m.color], ['density', String(m.density)], ['movement', `${m.movement} (= ${MOVEMENT_ID[m.movement]})`], ['lifetime', String(m.lifetime)], ['emissive', String(m.emissive)],
    ...m.reactions.map((r, i): [string, string] => [`reaction ${i}`, `${r.with} ${r.chance}`]),
  ]
  const lx = 12, ly = 38, rowH = 26, lw = 214
  body += box(lx, ly, lw, 30 + rows.length * rowH, '#FFFFFF', INK2)
  body += `<rect x="${lx}" y="${ly}" width="8" height="${30 + rows.length * rowH}" fill="${m.color}"/>`
  body += text(lx + 16, ly + 20, `PRESETS[${water}]  '${m.slug}'`, { size: 13, weight: 700 })
  rows.forEach(([k, v], i) => {
    body += text(lx + 16, ly + 48 + i * rowH, k, { size: 12, fill: INK2 })
    body += text(lx + lw - 10, ly + 48 + i * rowH, v, { size: 12, anchor: 'end' })
  })
  // 오른쪽 위: props
  const px = 268, pw = 360
  const p0 = [...props.slice(water * 8, water * 8 + 4)]
  const p1 = [...props.slice(water * 8 + 4, water * 8 + 8)]
  body += text(px, 50, `props[${water * 2}], props[${water * 2 + 1}]  (two vec4<f32>)`, { size: 12, weight: 700 })
  const cell = (x: number, y: number, s: string, hi = false) => box(x, y, pw / 4 - 4, 26, hi ? '#FCE6D6' : '#FFFFFF', hi ? EMBER : LINE) + text(x + (pw / 4 - 4) / 2, y + 17, s, { size: 12, anchor: 'middle', weight: hi ? 700 : 400 })
  p0.forEach((v, i) => (body += cell(px + i * (pw / 4), 58, i < 3 ? v.toFixed(3) : String(v), i === 3)))
  p1.forEach((v, i) => (body += cell(px + i * (pw / 4), 88, String(Number(v.toFixed(3))))))
  body += text(px, 132, `packed = ${MOVEMENT_ID[m.movement]} + ${m.density} × 10 + ${m.lifetime ?? 0} × 100 = ${p0[3]}`, { size: 12, fill: '#9E3F0A', weight: 600 })
  body += text(px, 150, 'r, g, b = colour ÷ 255; second vec4 = (emissive, 0, 0, 0)', { size: 12, fill: INK2 })
  // 오른쪽 아래: rx 슬롯
  body += text(px, 186, `rx[${water * MAX_REACTIONS}..${water * MAX_REACTIONS + 3}]  (four vec4<u32>: with, become, other, chanceQ)`, { size: 12, weight: 700 })
  for (let j = 0; j < MAX_REACTIONS; j++) {
    const b = (water * MAX_REACTIONS + j) * 4
    const [w, be, o, q] = [rx[b], rx[b + 1], rx[b + 2], rx[b + 3]]
    const y = 196 + j * 48
    const used = q > 0
    body += box(px, y, pw, 40, used ? '#FFFFFF' : BONE, used ? INK2 : LINE)
    body += text(px + 10, y + 17, `slot ${j}: (${w}, ${be}, ${o}, ${q})`, { size: 12, weight: 600, fill: used ? INK : INK2 })
    body += text(px + 10, y + 33, used ? `${slugOf(w)} → ${slugOf(be)} + ${slugOf(o)}, ${(q / 65535).toFixed(2)} per check` : 'unused: chance 0, the shader skips it', { size: 12, fill: INK2 })
  }
  body += arrow(lx + lw + 4, ly + 40, px - 6, 72)
  body += arrow(lx + lw + 4, ly + 48 + 5 * rowH - 4, px - 6, 216)
  body += text(12, H - 14, `chanceQ = chance × 65535, rounded. Every material owns exactly ${MAX_REACTIONS} slots at index ID × ${MAX_REACTIONS}.`, { size: 12, fill: INK2 })
  save(SLUG, 'water-row-packed', { svg: svgDoc(W, H, 'How the water row becomes numbers in the props and rx GPU buffers', body), w: W, h: H })
  console.log('water props', p0.map((v) => v.toFixed(3)).join(','), '|', p1.join(','), ' rx', [...rx.slice(water * 16, water * 16 + 16)].join(','))
}

// 2) 반응 슬롯 표: 19행 × 4칸. 칸 = 상대 재료(색 띠)와 확률. 꽉 찬 행은 주황 테두리
{
  const L = 116, cw = 128, rh = 22, T = 52
  const W = L + MAX_REACTIONS * cw + 12
  const H = T + PRESETS.length * rh + 44
  let body = text(12, 20, 'Each material\'s four reaction slots, in table order. A filled slot names the partner and the chance per check.', { size: 12, fill: INK2 })
  for (let j = 0; j < MAX_REACTIONS; j++) body += text(L + j * cw + cw / 2, T - 8, `slot ${j}`, { size: 12, anchor: 'middle', fill: INK2 })
  const full: string[] = []
  PRESETS.forEach((m, i) => {
    const y = T + i * rh
    const n = m.reactions.length
    if (n >= MAX_REACTIONS) full.push(m.slug)
    body += `<rect x="12" y="${y + 5}" width="10" height="${rh - 10}" fill="${m.color}" stroke="${INK2}" stroke-width="0.5"/>`
    body += text(28, y + 15, `${i} ${m.slug}`, { size: 12, weight: n >= MAX_REACTIONS ? 700 : 400 })
    for (let j = 0; j < MAX_REACTIONS; j++) {
      const b = (i * MAX_REACTIONS + j) * 4
      const q = rx[b + 3]
      const x = L + j * cw
      body += `<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${rh - 2}" fill="${q ? '#FFFFFF' : BONE}" stroke="${LINE}"/>`
      if (!q) continue
      body += `<rect x="${x + 4}" y="${y + 6}" width="8" height="${rh - 12}" fill="${PRESETS[rx[b]].color}" stroke="${INK2}" stroke-width="0.5"/>`
      body += text(x + 17, y + 15, `${slugOf(rx[b])} ${Math.round((q / 65535) * 100)}%`, { size: 11 })
    }
    if (n >= MAX_REACTIONS) body += `<rect x="${L}" y="${y}" width="${MAX_REACTIONS * cw}" height="${rh}" fill="none" stroke="${EMBER}" stroke-width="2"/>`
  })
  body += `<rect x="12" y="${H - 26}" width="22" height="12" fill="none" stroke="${EMBER}" stroke-width="2"/>`
  body += text(40, H - 16, `all ${MAX_REACTIONS} slots used (${full.join(', ')}): a fifth reaction would be dropped by slice(0, ${MAX_REACTIONS})`, { size: 12, fill: INK })
  save(SLUG, 'reaction-slots', { svg: svgDoc(W, H, `Reaction slots: ${PRESETS.length} materials × ${MAX_REACTIONS} fixed slots`, body), w: W, h: H })
  console.log('full rows', full.join(','), 'used slots', PRESETS.reduce((n, m) => n + m.reactions.length, 0), 'of', PRESETS.length * MAX_REACTIONS)
}

