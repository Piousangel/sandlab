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

/**
 * 글자 하한(#317, D-1209-13): 390 화면에서 도식 <img>의 안쪽 폭은 356 CSS px(본문 칸 358 − 테두리 1px×2, 12-17 실측).
 * 그 폭에서 글자가 10 CSS px 이상으로 그려지려면 viewBox 단위 font-size ≥ 10 × 폭 / 356(640폭 → 18). svgDoc이 이보다 작은 글자를 거부한다.
 * 맞추는 순서: 같은 비율 안에서 글자를 키우고 줄바꿈하고 격자·여백을 줄인다 → 그래도 줄 간격 ≥1.15×글자·막대 행 ≥글자+4·격자 ≥0.6배를
 * 지킬 수 없는 도식만 높이를 키우고 글 데이터 width·height 숫자를 같이 고친다(폭·글자·alt·title은 그대로 — 12-17 메인 결정 (A)).
 */
export const NARROW_IMG_PX = 356
export const MIN_TEXT_PX = 10
export const minFont = (w: number) => Math.ceil((MIN_TEXT_PX * w) / NARROW_IMG_PX)

/** 글자 폭 어림(system-ui 계열, 넉넉하게). 줄바꿈·칸 폭 계산용 — 실제 폭보다 조금 크게 잡는다. */
export function textWidth(s: string, size: number, weight = 400): number {
  let em = 0
  for (const ch of s) em += /[iljtfr.,:;'|!()[\] ]/.test(ch) ? 0.32 : /[mwMW@%]/.test(ch) ? 0.86 : /[A-Z]/.test(ch) ? 0.68 : /[0-9]/.test(ch) ? 0.58 : 0.56
  return em * size * (weight >= 600 ? 1.06 : 1)
}

/** 단어 단위 줄바꿈(maxW 안에 들어가게) */
export function wrap(s: string, maxW: number, size: number, weight = 400): string[] {
  const out: string[] = []
  let line = ''
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && textWidth(next, size, weight) > maxW) {
      out.push(line)
      line = word
    } else line = next
  }
  if (line) out.push(line)
  return out
}

/** 여러 줄 글자. y = 첫 줄 기준선, lh = 줄 간격 */
export function lines(x: number, y: number, ls: string[], lh: number, o: { size?: number; fill?: string; anchor?: string; weight?: number } = {}): string {
  return ls.map((l, i) => text(x, y + i * lh, l, o)).join('')
}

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
  const min = minFont(w)
  const small = [...body.matchAll(/font-size="([\d.]+)"[^>]*>([^<]*)/g)].filter((m) => +m[1] < min)
  if (small.length) throw new Error(`${title}: 글자 ${small.length}개가 하한 ${min}(폭 ${w}) 미만 — 예: ${small[0][1]} "${small[0][2]}"`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(title)}</title><rect width="${w}" height="${h}" fill="${BONE}"/>${body}</svg>\n`
}

/** 색 견본 범례([색, 이름] 목록). maxW 안에서 줄을 바꾼다. 돌려주는 h = 범례가 차지한 높이 */
export function swatches(items: [string, string][], x: number, y: number, maxW: number, size: number): { svg: string; h: number } {
  const lh = Math.round(size * 1.35)
  const sw = Math.round(size * 0.8)
  let svg = ''
  let lx = x
  let row = 0
  for (const [color, label] of items) {
    const iw = sw + 6 + textWidth(label, size) + size
    if (lx > x && lx + iw - size > x + maxW) {
      lx = x
      row++
    }
    const by = y + row * lh
    svg += `<rect x="${lx}" y="${by + (lh - sw) / 2 - 1}" width="${sw}" height="${sw}" fill="${color}" stroke="${INK2}" stroke-width="0.5"/>`
    svg += text(lx + sw + 6, by + lh / 2 + size * 0.35, label, { size, fill: INK2 })
    lx += iw
  }
  return { svg, h: (row + 1) * lh }
}

/**
 * 시뮬 장면 여러 장을 격자로 늘어놓는다(cols열, 캡션은 각 장 위). legend = 아래에 색 견본을 둘 재료 id.
 * 전체 크기는 예전 식(캡션 24·범례 30·격자 crop×scale)으로 정한다 — 글 데이터 width·height가 이 값이다.
 * 그 안에서 글자를 minFont로 키우고(긴 캡션은 줄바꿈), 남는 높이에 맞춰 격자를 같은 비율로 줄인다(#317).
 */
export function panels(title: string, frames: { mat: Uint8Array; label: string }[], crop: Crop, scale: number, legend: number[] = [], cols = frames.length): { svg: string; w: number; h: number } {
  const pad = 12
  const pw = crop.w * scale
  const ph = crop.h * scale
  const rows = Math.ceil(frames.length / cols)
  const w = pad + cols * (pw + pad)
  const h = rows * (24 + ph) + pad + (legend.length ? 30 : 0)
  const F = minFont(w)
  const lh = Math.round(F * 1.2)
  const labels = frames.map((f) => wrap(f.label, pw, F, 600))
  const heads = Array.from({ length: rows }, (_, r) => Math.max(...labels.slice(r * cols, r * cols + cols).map((l) => l.length)) * lh + 6)
  const leg = legend.length ? swatches(legend.map((m) => [MATS[m].color, MATS[m].slug]), pad, 0, w - 2 * pad, F) : { svg: '', h: 0 }
  const gridH = (h - pad - leg.h - heads.reduce((a, b) => a + b, 0)) / rows
  const k = Math.min(scale, gridH / crop.h)
  if (k < scale * 0.45) throw new Error(`${title}: 격자가 ${(k / scale).toFixed(2)}배로 너무 작아진다 — 높이를 키울 것`)
  const gh = crop.h * k
  let body = ''
  let oy = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      if (i >= frames.length) break
      const ox = pad + c * (pw + pad)
      body += lines(ox, oy + F, labels[i], lh, { size: F, fill: INK, weight: 600 })
      body += `<g transform="translate(${ox} ${+(oy + heads[r]).toFixed(1)}) scale(${+k.toFixed(4)})">${gridRects(frames[i].mat, crop, 1, 0, 0)}</g>`
    }
    oy += heads[r] + gh
  }
  if (leg.h) body += `<g transform="translate(0 ${+(h - leg.h - 2).toFixed(1)})">${leg.svg}</g>`
  return { svg: svgDoc(w, h, title, body), w, h }
}

export interface Series {
  label: string
  color: string
  points: [number, number][]
}

/** 단순 꺾은선 그래프. x·y 범위는 데이터에서. 축 눈금은 ticks로 준다. 글자는 minFont(w), 범례는 y축 제목 아래 한 줄(넘치면 줄바꿈). */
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
  const F = minFont(w)
  const lh = Math.round(F * 1.35)
  const L = Math.ceil(Math.max(...o.yTicks.map((t) => textWidth(String(t), F)))) + 16
  const R = Math.ceil(textWidth(String(o.xTicks[o.xTicks.length - 1]), F) / 2) + 6
  const leg = swatches(o.series.map((s) => [s.color, s.label]), L, F + 8, w - L - R, F)
  const T = F + 8 + leg.h + Math.round(F * 0.6)
  const B = F + 10 + lh
  const xs = [o.xTicks[0], o.xTicks[o.xTicks.length - 1]]
  const ys = [o.yTicks[0], o.yTicks[o.yTicks.length - 1]]
  const px = (x: number) => L + ((x - xs[0]) / (xs[1] - xs[0])) * (w - L - R)
  const py = (y: number) => h - B - ((y - ys[0]) / (ys[1] - ys[0])) * (h - T - B)
  let body = ''
  for (const t of o.yTicks) {
    body += `<line x1="${L}" x2="${w - R}" y1="${py(t)}" y2="${py(t)}" stroke="${LINE}" stroke-width="1"/>`
    body += text(L - 8, py(t) + F * 0.35, String(t), { size: F, fill: INK2, anchor: 'end' })
  }
  for (const t of o.xTicks) body += text(px(t), h - B + F + 6, String(t), { size: F, fill: INK2, anchor: 'middle' })
  body += `<line x1="${L}" x2="${w - R}" y1="${h - B}" y2="${h - B}" stroke="${INK2}" stroke-width="1"/>`
  body += text((L + w - R) / 2, h - 6, o.xLabel, { size: F, fill: INK2, anchor: 'middle' })
  body += text(12, F + 2, o.yLabel, { size: F, fill: INK2 })
  for (const m of o.marks ?? []) {
    body += `<line x1="${px(m.x)}" x2="${px(m.x)}" y1="${T}" y2="${h - B}" stroke="${INK2}" stroke-width="1" stroke-dasharray="3 3"/>`
    body += text(px(m.x) + 4, T + F, m.label, { size: F, fill: INK2 })
  }
  for (const s of o.series) {
    const d = s.points.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('')
    body += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.6" stroke-linejoin="round"/>`
  }
  body += leg.svg
  return { svg: svgDoc(w, h, o.title, body), w, h }
}

/**
 * 가로 막대 그래프(라벨 왼쪽, 값 오른쪽 끝에 글자). 높이는 예전 식(행 24·캡션 30)이고, 글자는 minFont(w).
 * 라벨·값 칸 폭은 글자 폭에서 잰다(labelW는 최소값). h를 주면 그 높이를 쓴다(비율 안에 안 들어가는 도식만, #317).
 */
export function barChart(o: { title: string; w?: number; h?: number; labelW?: number; rows: { label: string; value: number; text: string; color?: string }[]; max: number; caption?: string }): { svg: string; w: number; h: number } {
  const w = o.w ?? 640
  const h = o.h ?? (o.caption ? 30 : 12) + o.rows.length * 24 + 12
  const F = minFont(w)
  const cl = Math.round(F * 1.15)
  const cap = o.caption ? wrap(o.caption, w - 24, F) : []
  const T = cap.length ? 6 + cap.length * cl : 6
  const rowH = (h - T - 4) / o.rows.length
  if (rowH < F + 4) throw new Error(`${o.title}: 행 높이 ${rowH.toFixed(1)} < 글자+4 — h를 키울 것`)
  const L = Math.max(o.labelW ?? 0, Math.ceil(Math.max(...o.rows.map((r) => textWidth(r.label, F)))) + 20)
  const R = Math.ceil(Math.max(...o.rows.map((r) => textWidth(r.text, F)))) + 12
  if (w - L - R < w * 0.2) throw new Error(`${o.title}: 막대 칸이 ${w - L - R}로 좁다`)
  const bh = Math.max(6, Math.round(rowH * 0.5))
  let body = cap.length ? lines(12, 6 + F * 0.95, cap, cl, { size: F, fill: INK2 }) : ''
  o.rows.forEach((r, i) => {
    const y = T + i * rowH
    const mid = y + rowH / 2
    const bw = Math.max(1, (r.value / o.max) * (w - L - R))
    body += text(L - 8, +(mid + F * 0.35).toFixed(1), r.label, { size: F, fill: INK, anchor: 'end' })
    body += `<rect x="${L}" y="${+(mid - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh}" fill="${r.color ?? EMBER}"/>`
    body += text(+(L + bw + 6).toFixed(1), +(mid + F * 0.35).toFixed(1), r.text, { size: F, fill: INK2 })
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
