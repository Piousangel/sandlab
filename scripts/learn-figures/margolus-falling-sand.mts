// /learn/margolus-falling-sand 도식·수치(#271, D-1204-02 소급). npx tsx scripts/learn-figures/margolus-falling-sand.mts
// 샌드박스(GPU) 규칙은 브라우저 밖에서 못 돌리므로, 글이 인용하는 CPU 레퍼런스 포트 scripts/verify-margolus.mjs의
// step()을 그대로 불러 돌린다(파일의 '검증' 앞부분만 평가 — 복사본을 하나 더 만들지 않는다). 결정적이다.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRESETS } from '../../src/lib/sand/materials.ts'
import { BLUE, EMBER, INK, INK2, LINE, save, svgDoc, text } from './lib.mts'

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
  const H = head + ph + 84
  let body = ''
  frames.forEach((f, i) => {
    const ox = pad + i * (pw + pad)
    const gx = ox + s // 격자 (0,0)의 화면 좌표
    const gy = head + s
    const o = f.tick % 2
    body += text(ox, 18, `Tick ${f.tick} (${o ? 'odd' : 'even'})`, { size: 13, weight: 600 })
    body += text(ox, 35, `blocks start at (${o}, ${o})`, { size: 12, fill: INK })
    body += text(ox, 52, f.next.y > f.at.y ? `grain falls to row ${f.next.y}` : `grain stays: below is another block`, { size: 12, fill: INK2 })
    // 격자 밖(셰이더가 벽으로 읽는 곳)
    body += `<rect x="${ox}" y="${head}" width="${pw}" height="${ph}" fill="#E4D8C3"/>`
    body += `<rect x="${gx}" y="${gy}" width="${w * s}" height="${h * s}" fill="${color('empty')}"/>`
    for (let y = 0; y <= h; y++) body += `<line x1="${gx}" x2="${gx + w * s}" y1="${gy + y * s}" y2="${gy + y * s}" stroke="#2A2F3A" stroke-width="1"/>`
    for (let x = 0; x <= w; x++) body += `<line x1="${gx + x * s}" x2="${gx + x * s}" y1="${gy}" y2="${gy + h * s}" stroke="#2A2F3A" stroke-width="1"/>`
    // 블록 테두리: 셀 (bx*2-o, by*2-o)부터 2×2. 바깥으로 반쯤 나간 블록은 점선
    const bw = Math.floor(w / 2) + 1, bh = Math.floor(h / 2) + 1
    for (let by = 0; by < bh; by++)
      for (let bx = 0; bx < bw; bx++) {
        const x0 = bx * 2 - o, y0 = by * 2 - o
        if (x0 + 1 < 0 || y0 + 1 < 0 || x0 >= w || y0 >= h) continue
        const outside = x0 < 0 || y0 < 0 || x0 + 1 >= w || y0 + 1 >= h
        const mine = f.at.x >= x0 && f.at.x <= x0 + 1 && f.at.y >= y0 && f.at.y <= y0 + 1
        body += `<rect x="${gx + x0 * s + 2}" y="${gy + y0 * s + 2}" width="${2 * s - 4}" height="${2 * s - 4}" fill="none" stroke="${mine ? EMBER : BLUE}" stroke-width="${mine ? 3 : 2}"${outside ? ' stroke-dasharray="5 4"' : ''}/>`
      }
    body += `<rect x="${gx + f.at.x * s + 5}" y="${gy + f.at.y * s + 5}" width="${s - 10}" height="${s - 10}" fill="${color('sand')}"/>`
    if (f.next.y > f.at.y) body += `<path d="M${gx + f.at.x * s + s / 2} ${gy + f.at.y * s + s - 3}v${s - 4}m-5 -6l5 6l5 -6" fill="none" stroke="${EMBER}" stroke-width="2"/>`
  })
  const ly = head + ph + 22
  const key: [string, string][] = [
    [`fill="none" stroke="${BLUE}" stroke-width="2"`, '2×2 block, one GPU thread each (orange: the grain\'s block)'],
    [`fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="5 4"`, 'extra edge block, half outside the grid'],
    [`fill="#E4D8C3" stroke="${LINE}"`, 'outside the grid: read as wall'],
  ]
  key.forEach(([attr, label], k) => {
    body += `<rect x="${pad}" y="${ly - 11 + k * 20}" width="22" height="12" ${attr}/>`
    body += text(pad + 30, ly + k * 20, label, { size: 12, fill: INK })
  })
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
  const scale = 3, pad = 14, head = 26, pw = w * scale, ph = h * scale
  const W = pad + shots.length * (pw + pad)
  const H = head + ph + 118
  let body = ''
  const mats: [string, number][] = [['oil', M.oil.id], ['water', M.water.id], ['sand', M.sand.id]]
  shots.forEach((sh, i) => {
    const ox = pad + i * (pw + pad)
    body += text(ox, 18, `Tick ${sh.tick.toLocaleString('en-US')}`, { size: 13, weight: 600 })
    body += cells(sh.g, w, h, scale, ox, head)
    mats.forEach(([name, id], k) => {
      const y = head + ph + 22 + k * 20
      body += `<rect x="${ox}" y="${y - 11}" width="12" height="12" fill="${COL[id]}" stroke="${INK2}" stroke-width="0.5"/>`
      body += text(ox + 18, y, `${name}: ${census(sh.g, id)} cells, row ${meanY(sh.g, id).toFixed(1)}`, { size: 12, fill: INK })
    })
  })
  body += text(pad, H - 12, 'Row = average row of that material, 0 at the top and 47 at the bottom. Cell counts never change.', { size: 12, fill: INK2 })
  save(SLUG, 'layering-test', { svg: svgDoc(W, H, 'Layering test: an upside-down grid of sand, water and oil sorts itself by weight', body), w: W, h: H })
  for (const sh of shots) console.log('layering', sh.tick, mats.map(([n, id]) => `${n} ${census(sh.g, id)} @${meanY(sh.g, id).toFixed(1)}`).join(', '))
}
