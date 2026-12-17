// /learn/materials-as-data 도식·수치(#271, D-1204-02 소급). npx tsx scripts/learn-figures/materials-as-data.mts
// 숫자는 전부 src/lib/sand/materials.ts의 PRESETS·packMaterials()를 실제로 불러 읽는다(손으로 적은 값 없음).
import { MAX_REACTIONS, MOVEMENT_ID, PRESETS, SELF_SENTINEL, packMaterials } from '../../src/lib/sand/materials.ts'
import { BONE, EMBER, INK, INK2, LINE, lines, minFont, save, svgDoc, text, textWidth, wrap } from './lib.mts'

const SLUG = 'materials-as-data'
const { props, rx } = packMaterials(PRESETS)
const idOf = (slug: string) => PRESETS.findIndex((m) => m.slug === slug)
const slugOf = (id: number) => (id === SELF_SENTINEL ? 'self' : PRESETS[id].slug)
const box = (x: number, y: number, w: number, h: number, fill = '#FFFFFF', stroke = LINE) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`
const arrow = (x1: number, y1: number, x2: number, y2: number) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${INK2}" stroke-width="1.5" fill="none"/><path d="M${x2 - 6} ${y2 - 4}L${x2} ${y2}L${x2 - 6} ${y2 + 4}" stroke="${INK2}" stroke-width="1.5" fill="none"/>`

// 1) 물 행 → props(vec4 두 개) + rx(슬롯 네 개)
// #317: 글자 18이면 오른쪽 칸(360)에 props·rx 설명이 두 줄씩 접혀 예전 높이(426)에 안 들어간다 → rx 슬롯을 아래 전폭으로 내리고 높이만 키운다
{
  const water = idOf('water')
  const m = PRESETS[water]
  const W = 640
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const intro = wrap(`The water row (material ID ${water}) as packMaterials() writes it into the two buffers.`, W - 24, F)
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  const T = 8 + intro.length * lh + 10
  // 왼쪽: 행
  const rows: [string, string][] = [
    ['color', m.color], ['density', String(m.density)], ['movement', `${m.movement} (= ${MOVEMENT_ID[m.movement]})`], ['lifetime', String(m.lifetime)], ['emissive', String(m.emissive)],
    ...m.reactions.map((r, i): [string, string] => [`reaction ${i}`, `${r.with} ${r.chance}`]),
  ]
  const head = `PRESETS[${water}]  '${m.slug}'`
  const rowH = lh + 4
  const lx = 12, ly = T
  const lw = Math.ceil(Math.max(textWidth(head, F, 700), ...rows.map(([k, v]) => textWidth(k, F) + 16 + textWidth(v, F)))) + 26
  const lh0 = F + 16
  const boxH = lh0 + rows.length * rowH + 6
  body += box(lx, ly, lw, boxH, '#FFFFFF', INK2)
  body += `<rect x="${lx}" y="${ly}" width="8" height="${boxH}" fill="${m.color}"/>`
  body += text(lx + 16, ly + F + 6, head, { size: F, weight: 700 })
  const rowY = (i: number) => ly + lh0 + i * rowH + F
  rows.forEach(([k, v], i) => {
    body += text(lx + 16, rowY(i), k, { size: F, fill: INK2 })
    body += text(lx + lw - 10, rowY(i), v, { size: F, anchor: 'end' })
  })
  // 오른쪽: props
  const px = lx + lw + 44, pw = W - 12 - px
  const p0 = [...props.slice(water * 8, water * 8 + 4)]
  const p1 = [...props.slice(water * 8 + 4, water * 8 + 8)]
  const ph = wrap(`props[${water * 2}], props[${water * 2 + 1}]  (two vec4<f32>)`, pw, F, 700)
  body += lines(px, ly + F, ph, lh, { size: F, weight: 700 })
  const cy = ly + ph.length * lh + 8
  const cell = (x: number, y: number, s: string, hi = false) => box(+x.toFixed(1), y, +(pw / 4 - 4).toFixed(1), F + 12, hi ? '#FCE6D6' : '#FFFFFF', hi ? EMBER : LINE) + text(+(x + (pw / 4 - 4) / 2).toFixed(1), y + F + 3, s, { size: F, anchor: 'middle', weight: hi ? 700 : 400 })
  p0.forEach((v, i) => (body += cell(px + i * (pw / 4), cy, i < 3 ? v.toFixed(3) : String(v), i === 3)))
  p1.forEach((v, i) => (body += cell(px + i * (pw / 4), cy + F + 16, String(Number(v.toFixed(3))))))
  const pk = wrap(`packed = ${MOVEMENT_ID[m.movement]} + ${m.density} × 10 + ${m.lifetime ?? 0} × 100 = ${p0[3]}`, pw, F, 600)
  const ny = cy + 2 * (F + 16) + 8 + F
  body += lines(px, ny, pk, lh, { size: F, fill: '#9E3F0A', weight: 600 })
  const cn = wrap('r, g, b = colour ÷ 255; second vec4 = (emissive, 0, 0, 0)', pw, F)
  body += lines(px, ny + pk.length * lh, cn, lh, { size: F, fill: INK2 })
  body += arrow(lx + lw + 4, rowY(0) - F * 0.35, px - 6, cy + (F + 12) / 2)
  // 아래: rx 슬롯(전폭)
  let y = Math.max(ly + boxH, ny + (pk.length + cn.length - 1) * lh + 6) + 18
  const rh = wrap(`rx[${water * MAX_REACTIONS}..${water * MAX_REACTIONS + 3}]  (four vec4<u32>: with, become, other, chanceQ)`, W - 24, F, 700)
  body += lines(12, y + F, rh, lh, { size: F, weight: 700 })
  // 행의 reaction 줄 → rx 제목으로 내려가는 화살표
  const ax = lx + lw - 24
  body += `<path d="M${ax} ${ly + boxH + 2}V${y - 2}" stroke="${INK2}" stroke-width="1.5" fill="none"/><path d="M${ax - 4} ${y - 8}L${ax} ${y - 2}L${ax + 4} ${y - 8}" stroke="${INK2}" stroke-width="1.5" fill="none"/>`
  y += rh.length * lh + 8
  const sh = 2 * lh + 12
  for (let j = 0; j < MAX_REACTIONS; j++) {
    const b = (water * MAX_REACTIONS + j) * 4
    const [w, be, o, q] = [rx[b], rx[b + 1], rx[b + 2], rx[b + 3]]
    const used = q > 0
    body += box(12, y, W - 24, sh, used ? '#FFFFFF' : BONE, used ? INK2 : LINE)
    body += text(22, y + 6 + F, `slot ${j}: (${w}, ${be}, ${o}, ${q})`, { size: F, weight: 600, fill: used ? INK : INK2 })
    body += text(22, y + 6 + F + lh, used ? `${slugOf(w)} → ${slugOf(be)} + ${slugOf(o)}, ${(q / 65535).toFixed(2)} per check` : 'unused: chance 0, the shader skips it', { size: F, fill: INK2 })
    y += sh + 6
  }
  const foot = wrap(`chanceQ = chance × 65535, rounded. Every material owns exactly ${MAX_REACTIONS} slots at index ID × ${MAX_REACTIONS}.`, W - 24, F)
  body += lines(12, y + 6 + F, foot, lh, { size: F, fill: INK2 })
  const H = Math.ceil(y + 6 + F + (foot.length - 1) * lh + 10)
  save(SLUG, 'water-row-packed', { svg: svgDoc(W, H, 'How the water row becomes numbers in the props and rx GPU buffers', body), w: W, h: H })
  console.log('water props', p0.map((v) => v.toFixed(3)).join(','), '|', p1.join(','), ' rx', [...rx.slice(water * 16, water * 16 + 16)].join(','))
}

// 2) 반응 슬롯 표: 19행 × 4칸. 칸 = 상대 재료(색 띠)와 확률. 꽉 찬 행은 주황 테두리
// #317: 글자 18이면 19행 × (글자+4)가 예전 높이(514)에 안 들어간다 → 높이만 키운다
{
  const W = 640
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const rh = F + 6
  const L = 28 + Math.ceil(Math.max(...PRESETS.map((m, i) => textWidth(`${i} ${m.slug}`, F, 700)))) + 10
  const cw = (W - L - 12) / MAX_REACTIONS
  const intro = wrap('Each material\'s four reaction slots, in table order. A filled slot names the partner and the chance per check.', W - 24, F)
  const T = 8 + intro.length * lh + 8 + lh + 4
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  for (let j = 0; j < MAX_REACTIONS; j++) body += text(+(L + j * cw + cw / 2).toFixed(1), T - 8, `slot ${j}`, { size: F, anchor: 'middle', fill: INK2 })
  const full: string[] = []
  PRESETS.forEach((m, i) => {
    const y = T + i * rh
    const n = m.reactions.length
    if (n >= MAX_REACTIONS) full.push(m.slug)
    body += `<rect x="12" y="${y + 5}" width="10" height="${rh - 10}" fill="${m.color}" stroke="${INK2}" stroke-width="0.5"/>`
    body += text(28, +(y + rh / 2 + F * 0.35).toFixed(1), `${i} ${m.slug}`, { size: F, weight: n >= MAX_REACTIONS ? 700 : 400 })
    for (let j = 0; j < MAX_REACTIONS; j++) {
      const b = (i * MAX_REACTIONS + j) * 4
      const q = rx[b + 3]
      const x = +(L + j * cw).toFixed(1)
      body += `<rect x="${x + 1}" y="${y + 1}" width="${+(cw - 2).toFixed(1)}" height="${rh - 2}" fill="${q ? '#FFFFFF' : BONE}" stroke="${LINE}"/>`
      if (!q) continue
      const label = `${slugOf(rx[b])} ${Math.round((q / 65535) * 100)}%`
      if (17 + textWidth(label, F) > cw - 2) throw new Error(`reaction-slots: '${label}'가 칸(${cw})을 넘는다`)
      body += `<rect x="${x + 4}" y="${y + 6}" width="8" height="${rh - 12}" fill="${PRESETS[rx[b]].color}" stroke="${INK2}" stroke-width="0.5"/>`
      body += text(+(x + 17).toFixed(1), +(y + rh / 2 + F * 0.35).toFixed(1), label, { size: F })
    }
    if (n >= MAX_REACTIONS) body += `<rect x="${L}" y="${y}" width="${MAX_REACTIONS * cw}" height="${rh}" fill="none" stroke="${EMBER}" stroke-width="2"/>`
  })
  const fy = T + PRESETS.length * rh + 14
  const foot = wrap(`all ${MAX_REACTIONS} slots used (${full.join(', ')}): a fifth reaction would be dropped by slice(0, ${MAX_REACTIONS})`, W - 52, F)
  body += `<rect x="12" y="${fy + F * 0.25}" width="22" height="12" fill="none" stroke="${EMBER}" stroke-width="2"/>`
  body += lines(40, fy + F, foot, lh, { size: F, fill: INK })
  const H = Math.ceil(fy + F + (foot.length - 1) * lh + 10)
  save(SLUG, 'reaction-slots', { svg: svgDoc(W, H, `Reaction slots: ${PRESETS.length} materials × ${MAX_REACTIONS} fixed slots`, body), w: W, h: H })
  console.log('full rows', full.join(','), 'used slots', PRESETS.reduce((n, m) => n + m.reactions.length, 0), 'of', PRESETS.length * MAX_REACTIONS)
}
