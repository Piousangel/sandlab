/**
 * 보드 판독 지표(#337, D-1210-01) — 순수 함수. 셀 격자(시뮬 재료 배열)와 보드 캡처(RGBA)를 함께 읽는다.
 * src/** 는 import만 하고 바꾸지 않는다. 브라우저·시뮬이 필요한 일은 grid.ts·../board-read.mts가 한다.
 *
 * 회의(12-10 10회차)가 꼽은 '읽기 어려운 지점' 3개를 잰다.
 * ① 빈 공간이 흙으로 읽힘: 갈색 픽셀 비율(isBrownPx), 빈 칸·흙 칸 비율(cellShare), 빈 칸과 흙 칸 색 차(cellSamples → deltaE76)
 * ② 실패 증거: 위험 표식 윤곽 ΔL*(markerContrast), 상자 안 물(pxShare), 끝 프레임 물줄기 흔적(trace — 준비 화면 대비)
 * ③ 떨어지는 물 조각남: 떨어지는 물 마스크(fallingMask)의 연결 성분, 2셀 이하 비율(fragmentation)
 * 분류 규칙(isBrownPx·isWaterPx)은 회의 측정 스크립트(art/px)와 같은 식이다 — 기준선이 이어지게 바꾸지 않는다.
 * 스타일이 바뀌어 물 색이 규칙 밖으로 나가면 waterAgreement(격자 대비 recall·precision)가 떨어져 드러난다.
 */
import type { Rgba } from '../board-crop/png'

export type Lab = [number, number, number]
export interface Rect { x0: number; y0: number; x1: number; y1: number } // 기기 px, [x0, x1) × [y0, y1)

// ---------- 색 ----------

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)

/** sRGB(0–255) → CIELAB(D65) */
export function srgbToLab(r: number, g: number, b: number): Lab {
  const R = lin(r), G = lin(g), B = lin(b)
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883
  const fx = f(x), fy = f(y), fz = f(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}
export const deltaE76 = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** 중앙값(짝수 개면 가운데 둘 평균). 빈 배열은 0 */
export function median(xs: readonly number[]): number {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const medianLab = (ls: readonly Lab[]): Lab => [median(ls.map((l) => l[0])), median(ls.map((l) => l[1])), median(ls.map((l) => l[2]))]
const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b

/** 회의 PX 규칙: 어두운 갈색(빈 공간이 흙처럼 보이는 색) = r>g>b, Rec.709 luma < 70, r−b > 8 */
export const isBrownPx = (r: number, g: number, b: number) => r > g && g > b && luma(r, g, b) < 70 && r - b > 8
/** 회의 아트 규칙: 물 = b > r+60, b > g+15, b > 120 */
export const isWaterPx = (r: number, g: number, b: number) => b > r + 60 && b > g + 15 && b > 120

// ---------- 셀 격자 ----------

/** 마스크(≠0)의 연결 성분 크기, 내림차순. 4-연결(셀 격자 기본) 또는 8-연결(픽셀). 행 끝에서 넘어가지 않는다 */
export function components(mask: Uint8Array, w: number, h: number, conn: 4 | 8 = 4): number[] {
  const seen = new Uint8Array(w * h)
  const out: number[] = []
  const st: number[] = []
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || seen[s]) continue
    let n = 0
    seen[s] = 1
    st.push(s)
    while (st.length) {
      const i = st.pop()!
      n++
      const x = i % w, y = (i - x) / w
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || (conn === 4 && dx && dy)) continue
        const nx = x + dx, ny = y + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
        const j = ny * w + nx
        if (mask[j] && !seen[j]) { seen[j] = 1; st.push(j) }
      }
    }
    out.push(n)
  }
  return out.sort((a, b) => b - a)
}

export interface Frag {
  /** 마스크 셀(픽셀) 수 */
  cells: number
  comps: number
  /** 크기 ≤ smallMax인 성분 수 */
  small: number
  /** small ÷ comps */
  smallShare: number
  /** 가장 큰 성분 ÷ cells */
  largestShare: number
}
export function fragmentation(mask: Uint8Array, w: number, h: number, o: { conn: 4 | 8; smallMax: number }): Frag {
  const c = components(mask, w, h, o.conn)
  const cells = c.reduce((a, b) => a + b, 0)
  const small = c.filter((n) => n <= o.smallMax).length
  return { cells, comps: c.length, small, smallShare: c.length ? small / c.length : 0, largestShare: cells ? c[0] / cells : 0 }
}

/**
 * 떨어지는 물(공중에 뜬 물) = 물 셀 중 아래로 물만 이어지다 빈 칸을 만나는 셀. 아래에서 위로 한 번 훑는다.
 * '바로 아래가 빈 칸'만 세면(회의 eng 초안) 세로로 쌓인 줄기는 맨 아래 셀만 남아 성분이 늘 가로 구간이 된다 — 줄기 길이를 못 본다.
 * 맨 아랫줄 물은 아래가 없으므로 받쳐진 것으로 본다.
 */
export function fallingMask(mat: Uint8Array, w: number, h: number, water: number, empty: number): Uint8Array {
  const out = new Uint8Array(w * h)
  for (let y = h - 2; y >= 0; y--) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (mat[i] !== water) continue
    const b = mat[i + w]
    if (b === empty || (b === water && out[i + w])) out[i] = 1
  }
  return out
}

/** 행마다 마스크의 가로 연속 구간 길이 */
export function runs(mask: Uint8Array, w: number, h: number): number[] {
  const out: number[] = []
  for (let y = 0; y < h; y++) {
    let run = 0
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) run++
      else if (run) { out.push(run); run = 0 }
    }
    if (run) out.push(run)
  }
  return out
}
/** 줄기 가로 폭 중앙값(셀) */
export const medianRun = (mask: Uint8Array, w: number, h: number) => median(runs(mask, w, h))

/** 재료 ids에 속하는 셀 비율 */
export function cellShare(mat: Uint8Array, ids: readonly number[]): number {
  let n = 0
  for (let i = 0; i < mat.length; i++) if (ids.includes(mat[i])) n++
  return mat.length ? n / mat.length : 0
}

// ---------- 캡처 × 격자 ----------

/** 셀 (cx, cy)의 중심 기기 픽셀 오프셋(RGBA 배열 인덱스) — 보드 캡처가 gw×gh 격자를 정수배·비정수배로 덮어도 같은 규칙 */
export function centerOffset(img: Rgba, gw: number, gh: number, cx: number, cy: number): number {
  const px = Math.min(img.width - 1, Math.floor(((cx + 0.5) * img.width) / gw))
  const py = Math.min(img.height - 1, Math.floor(((cy + 0.5) * img.height) / gh))
  return (py * img.width + px) * 4
}

/** 재료 id 셀의 중심 픽셀 Lab. interior면 4-이웃이 모두 같은 재료인 셀만(가장자리 베벨·윤곽 제외) */
export function cellSamples(img: Rgba, mat: Uint8Array, gw: number, gh: number, id: number, interior: boolean): Lab[] {
  const out: Lab[] = []
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) {
    const i = cy * gw + cx
    if (mat[i] !== id) continue
    if (interior && (cx === 0 || cy === 0 || cx === gw - 1 || cy === gh - 1 || mat[i - 1] !== id || mat[i + 1] !== id || mat[i - gw] !== id || mat[i + gw] !== id)) continue
    const o = centerOffset(img, gw, gh, cx, cy)
    out.push(srgbToLab(img.data[o], img.data[o + 1], img.data[o + 2]))
  }
  return out
}

/** 사각형 안 기기 픽셀 중 pred를 만족하는 비율 */
export function pxShare(img: Rgba, r: Rect, pred: (r: number, g: number, b: number) => boolean): number {
  let n = 0, t = 0
  for (let y = Math.max(0, r.y0); y < Math.min(img.height, r.y1); y++) for (let x = Math.max(0, r.x0); x < Math.min(img.width, r.x1); x++) {
    const o = (y * img.width + x) * 4
    t++
    if (pred(img.data[o], img.data[o + 1], img.data[o + 2])) n++
  }
  return t ? n / t : 0
}

/**
 * 물 픽셀 판정(셀 중심) vs 격자 물 셀. recall = 격자 물 셀 중 화면에서 물로 보이는 비율(떨어지는 물을 필터가 덩어리로 다시 그리면 낮다),
 * precision = 물로 보이는 셀 중 격자도 물인 비율. 스타일이 물 색을 규칙 밖으로 옮기면 둘 다 무너진다.
 */
export function waterAgreement(img: Rgba, mat: Uint8Array, gw: number, gh: number, water: number): { recall: number; precision: number } {
  let tp = 0, gridN = 0, pxN = 0
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) {
    const o = centerOffset(img, gw, gh, cx, cy)
    const p = isWaterPx(img.data[o], img.data[o + 1], img.data[o + 2])
    const g = mat[cy * gw + cx] === water
    if (g) gridN++
    if (p) pxN++
    if (p && g) tp++
  }
  return { recall: gridN ? tp / gridN : 1, precision: pxN ? tp / pxN : 1 }
}

/**
 * 끝 프레임 흔적: 셀 마스크(물줄기가 지나갔고 준비·끝 둘 다 빈 칸인 셀) 중 끝 프레임 중심 픽셀이 준비 화면과 ΔE76 > deMin으로 달라 보이는 비율.
 * 물 색 규칙에 기대지 않는다 — 젖은 자국·선 등 어떤 표시든 '지나간 자리가 보이면' 센다. 표시가 없으면 0.
 */
export function trace(end: Rgba, ready: Rgba, cells: Uint8Array, gw: number, gh: number, deMin: number): number {
  let n = 0, t = 0
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) {
    if (!cells[cy * gw + cx]) continue
    t++
    const o = centerOffset(end, gw, gh, cx, cy), q = centerOffset(ready, gw, gh, cx, cy)
    const de = deltaE76(srgbToLab(end.data[o], end.data[o + 1], end.data[o + 2]), srgbToLab(ready.data[q], ready.data[q + 1], ready.data[q + 2]))
    if (de > deMin) n++
  }
  return t ? n / t : 0
}

export interface Marker {
  /** |L*(윤곽 중앙값) − L*(바깥 고리 중앙값)| — 회의 ②의 'ΔL*≈5' */
  dLOut: number
  /** |L*(윤곽) − L*(상자 안쪽)| */
  dLIn: number
  /** ΔE76(윤곽, 바깥 고리) — 색상 차까지 포함 */
  dE: number
  /** 윤곽으로 잡힌 기기 픽셀 수 */
  px: number
  /** 윤곽 픽셀 외접 상자 CSS 크기 */
  cssW: number
  cssH: number
}

/**
 * 위험 표식(상자 윤곽) 대비. rect = 위험 상자(기기 px).
 * - 띠: 상자 경계에서 안팎 band px 안. 바깥 고리: 띠 바깥 ring px. 안쪽: 띠 안쪽 전부.
 * - 띠 픽셀 중 바깥 고리 중앙값·안쪽 중앙값 둘 다와 ΔE76 > deMin인 것 = 표식 픽셀(윤곽선). 색에 기대지 않아 스타일이 바뀌어도 같은 식.
 */
export function markerContrast(img: Rgba, rect: Rect, o: { band: number; ring: number; deMin: number; dpr: number }): Marker {
  const { band, ring } = o
  const inBox = (x: number, y: number, r: Rect) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1
  const outer: Rect = { x0: rect.x0 - band, y0: rect.y0 - band, x1: rect.x1 + band, y1: rect.y1 + band }
  const inner: Rect = { x0: rect.x0 + band, y0: rect.y0 + band, x1: rect.x1 - band, y1: rect.y1 - band }
  const far: Rect = { x0: outer.x0 - ring, y0: outer.y0 - ring, x1: outer.x1 + ring, y1: outer.y1 + ring }
  const ringL: Lab[] = [], innerL: Lab[] = [], bandPx: [number, number, Lab][] = []
  for (let y = Math.max(0, far.y0); y < Math.min(img.height, far.y1); y++) for (let x = Math.max(0, far.x0); x < Math.min(img.width, far.x1); x++) {
    const k = (y * img.width + x) * 4
    const l = srgbToLab(img.data[k], img.data[k + 1], img.data[k + 2])
    if (!inBox(x, y, outer)) ringL.push(l)
    else if (inBox(x, y, inner)) innerL.push(l)
    else bandPx.push([x, y, l])
  }
  const ringM = medianLab(ringL), innerM = medianLab(innerL)
  const hits = bandPx.filter(([, , l]) => deltaE76(l, ringM) > o.deMin && (!innerL.length || deltaE76(l, innerM) > o.deMin))
  if (!hits.length) return { dLOut: 0, dLIn: 0, dE: 0, px: 0, cssW: 0, cssH: 0 }
  const m = medianLab(hits.map((h) => h[2]))
  const xs = hits.map((h) => h[0]), ys = hits.map((h) => h[1])
  return {
    dLOut: Math.abs(m[0] - ringM[0]),
    dLIn: innerL.length ? Math.abs(m[0] - innerM[0]) : 0,
    dE: deltaE76(m, ringM),
    px: hits.length,
    cssW: (Math.max(...xs) - Math.min(...xs) + 1) / o.dpr,
    cssH: (Math.max(...ys) - Math.min(...ys) + 1) / o.dpr,
  }
}

// ---------- 반복·비교 ----------

/** 반복 측정 상대 폭 = (최대 − 최소) ÷ |평균|. 모두 같으면 0 */
export function spread(xs: readonly number[]): number {
  const mx = Math.max(...xs), mn = Math.min(...xs)
  if (mx === mn) return 0
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length
  return mean ? (mx - mn) / Math.abs(mean) : Infinity
}

export type MetricTable = Record<string, Record<string, number>>
export interface CompareRow { scene: string; metric: string; off: number | null; on: number | null; delta: number | null }
/** 끔(off)·켬(on) 두 결과의 장면 × 지표 비교 행. 한쪽에만 있으면 delta null */
export function compareRows(off: MetricTable, on: MetricTable): CompareRow[] {
  const rows: CompareRow[] = []
  const r6 = (v: number) => Math.round(v * 1e6) / 1e6
  for (const scene of [...new Set([...Object.keys(off), ...Object.keys(on)])]) {
    const a = off[scene] ?? {}, b = on[scene] ?? {}
    for (const metric of [...new Set([...Object.keys(a), ...Object.keys(b)])]) {
      const x = metric in a ? a[metric] : null, y = metric in b ? b[metric] : null
      rows.push({ scene, metric, off: x, on: y, delta: x === null || y === null ? null : r6(y - x) })
    }
  }
  return rows
}
