// /learn 장문 도식 공통 도우미(D-1203-06). 퍼즐 시뮬(src/lib/spill/sim)을 실제로 돌려 격자를 SVG로 굽고,
// 실측 수치는 표준 출력으로 찍는다. 글마다 scripts/learn-figures/<slug>.mts가 이 파일만 import한다.
//   npx tsx scripts/learn-figures/<slug>.mts   → public/learn/<slug>/*.svg + 수치 출력
// 결정적이다: 시뮬은 salt·틱이 같으면 비트 단위로 같고, 여기에는 난수·시각이 없다. 이미지 생성 API 없음.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MATS } from '../../src/lib/spill/sim/materials.ts'
import { W } from '../../src/lib/spill/sim/grid.ts'
import { Sim } from '../../src/lib/spill/sim/sim.ts'
import { MapCanvas } from '../../src/lib/spill/level/mapcanvas.ts'
import { defineLevel, type LevelDef, type SpoutDef } from '../../src/lib/spill/level/define.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

/** 실험 장면 범례(src/lib/spill/sim/sim.test.ts와 같은 글자) */
export const LEGEND: Record<string, string> = {
  '.': 'empty', '#': 'wall', d: 'dirt', k: 'stone', s: 'sand', w: 'water', o: 'oil', l: 'lava', i: 'ice', a: 'acid',
  f: 'fire', t: 'steam', p: 'plank', u: 'fuse', W: 'wood', v: 'vent', m: 'metal', G: 'gate:g1', S: 'spout:s1',
}

/** 벽으로 두른 빈 상자(맵 문자 80×120, 문자 1개 = 2×2셀)에 draw로 그린 실험 장면 */
export function scene(draw: (c: MapCanvas) => void, opts: { salt?: number; spouts?: Record<string, SpoutDef> } = {}): LevelDef {
  const c = new MapCanvas()
  c.box(0, 0, 80, 120, '#')
  draw(c)
  return defineLevel({
    id: 'learn-fig', v: 1, world: 0, name: 'learn figure', salt: opts.salt ?? 7, legend: LEGEND, map: c.toString(), targets: [],
    spouts: opts.spouts ?? { s1: { mat: 'water', rate: 2, total: 0 } },
  })
}

export function load(def: LevelDef): Sim {
  const sim = new Sim()
  sim.load(def)
  return sim
}

export function run(sim: Sim, n: number): void {
  for (let i = 0; i < n; i++) sim.step()
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
export const INK = '#2A2118'
export const INK2 = '#5E5040'
export const BONE = '#F4ECDD'
export const LINE = '#D9CBB2'
export const EMBER = '#C4520F'
export const BLUE = '#2E6FD9'

export interface Crop {
  x: number
  y: number
  w: number
  h: number
}

/** 격자의 crop 영역을 같은 색 가로 구간(run)으로 묶은 rect들로 그린다. ox·oy는 SVG 좌표 원점. */
export function gridRects(mat: Uint8Array, crop: Crop, scale: number, ox: number, oy: number): string {
  const out: string[] = []
  out.push(`<rect x="${ox}" y="${oy}" width="${crop.w * scale}" height="${crop.h * scale}" fill="${MATS[0].color}"/>`)
  for (let y = 0; y < crop.h; y++) {
    let x = 0
    while (x < crop.w) {
      const m = mat[(crop.y + y) * W + crop.x + x]
      let e = x + 1
      while (e < crop.w && mat[(crop.y + y) * W + crop.x + e] === m) e++
      if (m !== 0) out.push(`<rect x="${ox + x * scale}" y="${oy + y * scale}" width="${(e - x) * scale}" height="${scale}" fill="${MATS[m].color}"/>`)
      x = e
    }
  }
  return out.join('')
}

export function text(x: number, y: number, s: string, o: { size?: number; fill?: string; anchor?: string; weight?: number } = {}): string {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${o.size ?? 13}" fill="${o.fill ?? INK}" text-anchor="${o.anchor ?? 'start'}"${o.weight ? ` font-weight="${o.weight}"` : ''}>${esc(s)}</text>`
}

export function svgDoc(w: number, h: number, title: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(title)}</title><rect width="${w}" height="${h}" fill="${BONE}"/>${body}</svg>\n`
}

/** 시뮬 장면 여러 장을 격자로 늘어놓는다(cols열, 캡션은 각 장 위). legend = 아래에 색 견본을 둘 재료 id. */
export function panels(title: string, frames: { mat: Uint8Array; label: string }[], crop: Crop, scale: number, legend: number[] = [], cols = frames.length): { svg: string; w: number; h: number } {
  const pad = 12
  const head = 24
  const pw = crop.w * scale
  const ph = crop.h * scale
  const rows = Math.ceil(frames.length / cols)
  const legH = legend.length ? 30 : 0
  const w = pad + cols * (pw + pad)
  const h = rows * (head + ph) + pad + legH
  let body = ''
  frames.forEach((f, i) => {
    const ox = pad + (i % cols) * (pw + pad)
    const oy = Math.floor(i / cols) * (head + ph)
    body += text(ox, oy + 17, f.label, { size: 13, fill: INK, weight: 600 })
    body += gridRects(f.mat, crop, scale, ox, oy + head)
  })
  let lx = pad
  const ly = rows * (head + ph) + pad
  for (const m of legend) {
    body += `<rect x="${lx}" y="${ly + 4}" width="14" height="14" fill="${MATS[m].color}" stroke="${INK2}" stroke-width="0.5"/>`
    body += text(lx + 19, ly + 16, MATS[m].slug, { size: 12, fill: INK2 })
    lx += 30 + MATS[m].slug.length * 7
  }
  return { svg: svgDoc(w, h, title, body), w, h }
}

export interface Series {
  label: string
  color: string
  points: [number, number][]
}

/** 단순 꺾은선 그래프. x·y 범위는 데이터에서. 축 눈금은 ticks로 준다. */
export function lineChart(o: {
  title: string
  w?: number
  h?: number
  xLabel: string
  yLabel: string
  xTicks: number[]
  yTicks: number[]
  series: Series[]
  marks?: { x: number; label: string }[]
}): { svg: string; w: number; h: number } {
  const w = o.w ?? 640
  const h = o.h ?? 320
  const L = 58, R = 16, T = 34, B = 46
  const xs = [o.xTicks[0], o.xTicks[o.xTicks.length - 1]]
  const ys = [o.yTicks[0], o.yTicks[o.yTicks.length - 1]]
  const px = (x: number) => L + ((x - xs[0]) / (xs[1] - xs[0])) * (w - L - R)
  const py = (y: number) => h - B - ((y - ys[0]) / (ys[1] - ys[0])) * (h - T - B)
  let body = ''
  for (const t of o.yTicks) {
    body += `<line x1="${L}" x2="${w - R}" y1="${py(t)}" y2="${py(t)}" stroke="${LINE}" stroke-width="1"/>`
    body += text(L - 6, py(t) + 4, String(t), { size: 11, fill: INK2, anchor: 'end' })
  }
  for (const t of o.xTicks) body += text(px(t), h - B + 16, String(t), { size: 11, fill: INK2, anchor: 'middle' })
  body += `<line x1="${L}" x2="${w - R}" y1="${h - B}" y2="${h - B}" stroke="${INK2}" stroke-width="1"/>`
  body += text((L + w - R) / 2, h - 8, o.xLabel, { size: 12, fill: INK2, anchor: 'middle' })
  body += text(L, 20, o.yLabel, { size: 12, fill: INK2 })
  for (const m of o.marks ?? []) {
    body += `<line x1="${px(m.x)}" x2="${px(m.x)}" y1="${T}" y2="${h - B}" stroke="${INK2}" stroke-width="1" stroke-dasharray="3 3"/>`
    body += text(px(m.x) + 4, T + 12, m.label, { size: 11, fill: INK2 })
  }
  let ly = T + 4
  for (const s of o.series) {
    const d = s.points.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('')
    body += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round"/>`
    body += `<rect x="${w - R - 170}" y="${ly}" width="12" height="3" fill="${s.color}"/>`
    body += text(w - R - 152, ly + 5, s.label, { size: 12, fill: INK })
    ly += 18
  }
  return { svg: svgDoc(w, h, o.title, body), w, h }
}

/** 가로 막대 그래프(라벨 왼쪽, 값 오른쪽 끝에 글자). */
export function barChart(o: { title: string; w?: number; labelW?: number; rows: { label: string; value: number; text: string; color?: string }[]; max: number; caption?: string }): { svg: string; w: number; h: number } {
  const w = o.w ?? 640
  const rowH = 24
  const L = o.labelW ?? 150, R = 130, T = o.caption ? 30 : 12
  const h = T + o.rows.length * rowH + 12
  let body = o.caption ? text(12, 20, o.caption, { size: 12, fill: INK2 }) : ''
  o.rows.forEach((r, i) => {
    const y = T + i * rowH
    const bw = Math.max(1, (r.value / o.max) * (w - L - R))
    body += text(L - 8, y + 16, r.label, { size: 12, fill: INK, anchor: 'end' })
    body += `<rect x="${L}" y="${y + 4}" width="${bw.toFixed(1)}" height="${rowH - 8}" fill="${r.color ?? EMBER}"/>`
    body += text(L + bw + 6, y + 16, r.text, { size: 12, fill: INK2 })
  })
  return { svg: svgDoc(w, h, o.title, body), w, h }
}

/** public/learn/<slug>/<name>.svg에 쓰고 크기를 찍는다(글의 figures에 같은 width·height를 적는다). */
export function save(slug: string, name: string, fig: { svg: string; w: number; h: number }): void {
  const file = resolve(root, 'public/learn', slug, `${name}.svg`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, fig.svg)
  console.log(`wrote /learn/${slug}/${name}.svg ${fig.w}x${fig.h} ${(fig.svg.length / 1024).toFixed(1)}KB`)
}

/** 재료 셀 수 */
export function count(mat: Uint8Array, m: number): number {
  let n = 0
  for (let i = 0; i < mat.length; i++) if (mat[i] === m) n++
  return n
}
