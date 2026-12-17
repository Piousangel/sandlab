// /learn/margolus-falling-sand 도식·수치(#271, D-1204-02 소급). npx tsx scripts/learn-figures/margolus-falling-sand.mts
// 샌드박스(GPU) 규칙은 브라우저 밖에서 못 돌리므로, 글이 인용하는 CPU 레퍼런스 포트 scripts/verify-margolus.mjs의
// step()을 그대로 불러 돌린다(파일의 '검증' 앞부분만 평가 — 복사본을 하나 더 만들지 않는다). 결정적이다.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRESETS } from '../../src/lib/sand/materials.ts'
import { BLUE, EMBER, INK, INK2, LINE, lines, minFont, save, svgDoc, text, wrap } from './lib.mts'

const SLUG = 'margolus-falling-sand'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const src = readFileSync(resolve(root, 'scripts/verify-margolus.mjs'), 'utf8')
const cut = src.indexOf('// ── 검증 ──')
if (cut < 0) throw new Error('verify-margolus.mjs: 검증 구획 표식을 못 찾음')
type Step = (g: Int32Array, w: number, h: number, tick: number) => Int32Array
const port = new Function(`${src.slice(0, cut)}\nreturn { step, M }`)() as { step: Step; M: Record<string, { id: number }> }
const { step, M } = port

const color = (slug: string) => PRESETS.find((m) => m.slug === slug)!.color
const COL: Record<number, string> = { [M.empty.id]: color('empty'), [M.sand.id]: color('sand'), [M.water.id]: color('water'), [M.oil.id]: color('oil') }

function cells(g: Int32Array, w: number, h: number, scale: number, ox: number, oy: number): string {
  let out = `<g shape-rendering="crispEdges"><rect x="${ox}" y="${oy}" width="${w * scale}" height="${h * scale}" fill="${COL[M.empty.id]}"/>`
  for (let y = 0; y < h; y++) {
    let x = 0
    while (x < w) {
      const m = g[y * w + x]
      let e = x + 1
      while (e < w && g[y * w + e] === m) e++
      if (m !== M.empty.id) out += `<rect x="${ox + x * scale}" y="${oy + y * scale}" width="${(e - x) * scale}" height="${scale}" fill="${COL[m]}"/>`
      x = e
    }
  }
  return out + '</g>'
}

// 1) 블록 격자 이동: 8×6 격자에 모래 한 알, 실제 step()으로 3틱. 짝수 틱 블록 (0,0) 기준, 홀수 틱 (1,1) 기준(가장자리 반쪽 블록 포함).
{
  const w = 8, h = 6, s = 20, pad = 14, head = 62
  let g = new Int32Array(w * h).fill(M.empty.id)
  g[1 * w + 3] = M.sand.id
  const pos = (gg: Int32Array) => { const i = gg.indexOf(M.sand.id); return { x: i % w, y: Math.floor(i / w) } }
  const frames: { tick: number; at: { x: number; y: number }; next: { x: number; y: number } }[] = []
  for (let t = 0; t < 3; t++) {
    const at = pos(g)
    g = step(g, w, h, t)
    frames.push({ tick: t, at, next: pos(g) })
  }
  const pw = (w + 2) * s // 바깥 반쪽 블록이 보이게 좌우 1칸씩 여유
  const ph = (h + 2) * s
  const W = pad + frames.length * (pw + pad)
  const H0 = head + ph + 84 // 예전 높이(글 데이터 height)
  // #317: 글자 minFont(19). 머리글·범례를 줄바꿈해 넣고 남는 높이에 격자 그림을 줄인다. 0.6배보다 작아지면 높이를 키워 원래 크기로 그린다
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const heads = frames.map((f) => {
    const o = f.tick % 2
    return [wrap(`Tick ${f.tick} (${o ? 'odd' : 'even'})`, pw, F, 600), wrap(`blocks start at (${o}, ${o})`, pw, F), wrap(f.next.y > f.at.y ? `grain falls to row ${f.next.y}` : `grain stays: below is another block`, pw, F)]
  })
  const headH = Math.max(...heads.map((hs) => hs.flat().length)) * lh + 8
  const key: [string, string][] = [
    [`fill="none" stroke="${BLUE}" stroke-width="2"`, '2×2 block, one GPU thread each (orange: the grain\'s block)'],
    [`fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="5 4"`, 'extra edge block, half outside the grid'],
    [`fill="#E4D8C3" stroke="${LINE}"`, 'outside the grid: read as wall'],
  ]
  const keyLines = key.map(([, label]) => wrap(label, W - pad * 2 - 30, F))
  const keyH = keyLines.flat().length * lh + 10
  const fit = (H0 - headH - keyH - 6) / ph
  const k = fit >= 0.6 ? Math.min(1, fit) : 1
  const H = fit >= 0.6 ? H0 : Math.ceil(headH + ph + keyH + 6)
  let body = ''
  frames.forEach((f, i) => {
    const ox = pad + i * (pw + pad)
    const [h1, h2, h3] = heads[i]
    body += lines(ox, F, h1, lh, { size: F, weight: 600 })
    body += lines(ox, F + h1.length * lh, h2, lh, { size: F, fill: INK })
    body += lines(ox, F + (h1.length + h2.length) * lh, h3, lh, { size: F, fill: INK2 })
    const o = f.tick % 2
    let g = ''
    const gx = s // 격자 (0,0)의 그림 안 좌표
    const gy = s
    // 격자 밖(셰이더가 벽으로 읽는 곳)
    g += `<rect x="0" y="0" width="${pw}" height="${ph}" fill="#E4D8C3"/>`
    g += `<rect x="${gx}" y="${gy}" width="${w * s}" height="${h * s}" fill="${color('empty')}"/>`
    for (let y = 0; y <= h; y++) g += `<line x1="${gx}" x2="${gx + w * s}" y1="${gy + y * s}" y2="${gy + y * s}" stroke="#2A2F3A" stroke-width="1"/>`
    for (let x = 0; x <= w; x++) g += `<line x1="${gx + x * s}" x2="${gx + x * s}" y1="${gy}" y2="${gy + h * s}" stroke="#2A2F3A" stroke-width="1"/>`
    // 블록 테두리: 셀 (bx*2-o, by*2-o)부터 2×2. 바깥으로 반쯤 나간 블록은 점선
    const bw = Math.floor(w / 2) + 1, bh = Math.floor(h / 2) + 1
    for (let by = 0; by < bh; by++)
      for (let bx = 0; bx < bw; bx++) {
        const x0 = bx * 2 - o, y0 = by * 2 - o
        if (x0 + 1 < 0 || y0 + 1 < 0 || x0 >= w || y0 >= h) continue
        const outside = x0 < 0 || y0 < 0 || x0 + 1 >= w || y0 + 1 >= h
        const mine = f.at.x >= x0 && f.at.x <= x0 + 1 && f.at.y >= y0 && f.at.y <= y0 + 1
        g += `<rect x="${gx + x0 * s + 2}" y="${gy + y0 * s + 2}" width="${2 * s - 4}" height="${2 * s - 4}" fill="none" stroke="${mine ? EMBER : BLUE}" stroke-width="${mine ? 3 : 2}"${outside ? ' stroke-dasharray="5 4"' : ''}/>`
      }
    g += `<rect x="${gx + f.at.x * s + 5}" y="${gy + f.at.y * s + 5}" width="${s - 10}" height="${s - 10}" fill="${color('sand')}"/>`
    if (f.next.y > f.at.y) g += `<path d="M${gx + f.at.x * s + s / 2} ${gy + f.at.y * s + s - 3}v${s - 4}m-5 -6l5 6l5 -6" fill="none" stroke="${EMBER}" stroke-width="2"/>`
    body += `<g transform="translate(${ox} ${headH})${k < 1 ? ` scale(${+k.toFixed(4)})` : ''}">${g}</g>`
  })
  let ky = headH + ph * k + 6 + F
  key.forEach(([attr], j) => {
    body += `<rect x="${pad}" y="${+(ky - F * 0.65).toFixed(1)}" width="22" height="12" ${attr}/>`
    body += lines(pad + 30, +ky.toFixed(1), keyLines[j], lh, { size: F, fill: INK })
    ky += keyLines[j].length * lh
  })
  console.log('block-shift scale', k.toFixed(3), 'fit', fit.toFixed(3), 'H', H0, '->', H)
  save(SLUG, 'block-shift', { svg: svgDoc(W, H, 'Margolus blocks shift by one cell every tick, so a grain can leave its block', body), w: W, h: H })
  console.log('block-shift', frames.map((f) => `t${f.tick} (${f.at.x},${f.at.y})→(${f.next.x},${f.next.y})`).join(' '))
}

// 2) 무게 성층: verify-margolus 3번 검사와 같은 판(64×48, 위 모래·가운데 물·아래 기름)을 0·20·3000틱에 찍는다(20틱 = 섞이는 중).
{
  const w = 64, h = 48
  let g = new Int32Array(w * h).fill(M.empty.id)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (y < h * 0.3) g[y * w + x] = M.sand.id
      else if (y < h * 0.6) g[y * w + x] = M.water.id
      else g[y * w + x] = M.oil.id
    }
  const meanY = (gg: Int32Array, id: number) => { let s = 0, n = 0; for (let i = 0; i < gg.length; i++) if (gg[i] === id) { s += Math.floor(i / w); n++ } return s / n }
  const census = (gg: Int32Array, id: number) => gg.reduce((n, v) => n + (v === id ? 1 : 0), 0)
  const shots: { tick: number; g: Int32Array }[] = [{ tick: 0, g: g.slice() }]
  for (let t = 0; t < 3000; t++) {
    g = step(g, w, h, t)
    if (t + 1 === 20 || t + 1 === 3000) shots.push({ tick: t + 1, g: g.slice() })
  }
  const scale = 3, pad = 14, pw = w * scale, ph = h * scale
  const W = pad + shots.length * (pw + pad)
  const H = 26 + ph + 118 // 예전 크기(글 데이터 width·height)
  // #317: 글자 18이면 장마다 'water: 896 cells, row 25.5'가 칸 폭(192)을 넘는다. 셀 수는 세 장 모두 같으므로(아래에서 확인)
  // 장마다 평균 행만 적고 셀 수는 아래 설명 한 번으로 모은다 — 크기는 그대로, 격자를 남는 높이에 맞춘다
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const mats: [string, number][] = [['oil', M.oil.id], ['water', M.water.id], ['sand', M.sand.id]]
  for (const [name, id] of mats) if (new Set(shots.map((sh) => census(sh.g, id))).size !== 1) throw new Error(`layering-test: ${name} 셀 수가 장마다 다르다`)
  const foot = [
    ...wrap(`Cells in every frame: ${mats.map(([name, id]) => `${name} ${census(shots[0].g, id)}`).join(', ')}.`, W - pad * 2, F),
    ...wrap('Row = average row of that material, 0 at the top and 47 at the bottom.', W - pad * 2, F),
  ]
  const headH = lh + 6
  const rowsH = mats.length * lh + 6
  const footH = foot.length * lh + 4
  const k = Math.min(1, (H - headH - rowsH - footH - 10) / ph)
  if (k < 0.6) throw new Error(`layering-test: 격자 ${k.toFixed(2)}배`)
  const gh = ph * k
  let body = ''
  shots.forEach((sh, i) => {
    const ox = pad + i * (pw + pad)
    body += text(ox, F, `Tick ${sh.tick.toLocaleString('en-US')}`, { size: F, weight: 600 })
    body += `<g transform="translate(${ox} ${headH}) scale(${+k.toFixed(4)})">${cells(sh.g, w, h, scale, 0, 0)}</g>`
    mats.forEach(([name, id], j) => {
      const y = +(headH + gh + 6 + F + j * lh).toFixed(1)
      body += `<rect x="${ox}" y="${+(y - F * 0.75).toFixed(1)}" width="14" height="14" fill="${COL[id]}" stroke="${INK2}" stroke-width="0.5"/>`
      body += text(ox + 20, y, `${name}: row ${meanY(sh.g, id).toFixed(1)}`, { size: F, fill: INK })
    })
  })
  body += lines(pad, +(H - 8 - (foot.length - 1) * lh - F * 0.25).toFixed(1), foot, lh, { size: F, fill: INK2 })
  console.log('layering-test scale', k.toFixed(3))
  save(SLUG, 'layering-test', { svg: svgDoc(W, H, 'Layering test: an upside-down grid of sand, water and oil sorts itself by weight', body), w: W, h: H })
  for (const sh of shots) console.log('layering', sh.tick, mats.map(([n, id]) => `${n} ${census(sh.g, id)} @${meanY(sh.g, id).toFixed(1)}`).join(', '))
}
