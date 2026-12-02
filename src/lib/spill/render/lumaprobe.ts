/**
 * 흑백 명암 측정(카드 #151 오답 검사) — 160×240 셀 휘도 격자에서 1-3 Two Pots의 재료 영역 평균을 잰다.
 * 같은 함수를 단위 테스트(paintCells 출력)와 캡처 스크립트(`scripts/qa/spill-luma.mts`, 스크린숏을 셀 중심 표본으로 줄인 것)가 쓴다.
 *
 * 휘도 = Rec.709 luma(감마 값 그대로 0~255) — r3 채점(docs/design/critiques/slice13-g3-score-1127.md)과 같은 정의.
 * 영역은 레벨 지도(levels/w1/two-pots.ts)의 타일 좌표(1타일 = 4셀) 그대로다.
 */
import { H, W } from '../sim/grid'

export const luma709 = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b

/** ImageData 순서 Uint32(RGBA 리틀엔디언) → 셀 휘도 격자 */
export function lumaGrid(px: Uint32Array): Float32Array {
  const out = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) {
    const c = px[i]
    out[i] = luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff)
  }
  return out
}

type TileRect = readonly [number, number, number, number]
const T = 4

/** 1-3 Two Pots 측정 영역(타일 [x, y, w, h]) */
export const TWO_POTS_REGIONS = {
  /** 저수조 물 */
  water: [[8, 7, 24, 4]] as TileRect[],
  /** 흙 마개 3개 */
  plug: [[9, 11, 3, 2], [28, 11, 3, 2], [19, 11, 2, 2]] as TileRect[],
  /** 마개 줄의 나머지 wall + 좌·우 기둥 */
  wall: [[8, 11, 1, 2], [12, 11, 7, 2], [21, 11, 7, 2], [31, 11, 1, 2], [7, 1, 1, 13], [32, 1, 1, 13]] as TileRect[],
  /** 저수조 위 빈 공간 */
  empty: [[8, 2, 24, 4]] as TileRect[],
} as const

function mean(gray: ArrayLike<number>, rects: readonly TileRect[]): number {
  let s = 0, n = 0
  for (const [tx, ty, tw, th] of rects) {
    for (let y = ty * T; y < (ty + th) * T; y++) for (let x = tx * T; x < (tx + tw) * T; x++) { s += gray[y * W + x]; n++ }
  }
  return s / n
}

export interface TwoPotsLuma {
  empty: number
  wall: number
  plug: number
  water: number
  /** 오답 검사: 흙 마개 ÷ 주변 wall — < 1.5면 실패 */
  plugOverWall: number
  waterOverPlug: number
  wallOverEmpty: number
}

export function probeTwoPots(gray: ArrayLike<number>): TwoPotsLuma {
  const r = TWO_POTS_REGIONS
  const empty = mean(gray, r.empty), wall = mean(gray, r.wall), plug = mean(gray, r.plug), water = mean(gray, r.water)
  return { empty, wall, plug, water, plugOverWall: plug / wall, waterOverPlug: water / plug, wallOverEmpty: wall / empty }
}

/** 오답 검사 기준(카드 #151) */
export const PLUG_OVER_WALL_MIN = 1.5
/** 4단 구분: 빈 공간·wall·흙·물을 휘도 순으로 세웠을 때 이웃 단 휘도 비 ≥ 1.25 그리고 차 ≥ 30(0~255). 순서는 묻지 않는다 */
export const STEP_RATIO_MIN = 1.25
export const STEP_DELTA_MIN = 30

export function fourSteps(p: TwoPotsLuma): { ok: boolean; steps: { pair: string; ratio: number; delta: number; ok: boolean }[] } {
  const ladder: [string, number][] = ([['empty', p.empty], ['wall', p.wall], ['dirt', p.plug], ['water', p.water]] as [string, number][]).sort((a, b) => a[1] - b[1])
  const steps = ladder.slice(1).map(([name, v], k) => {
    const [lo, lv] = ladder[k]
    const ratio = v / Math.max(lv, 1e-6)
    const delta = v - lv
    return { pair: `${name}/${lo}`, ratio, delta, ok: ratio >= STEP_RATIO_MIN && delta >= STEP_DELTA_MIN }
  })
  return { ok: steps.every((s) => s.ok), steps }
}

/** '#RRGGBB' → CIELAB(D65) */
function hexLab(hex: string): [number, number, number] {
  const lin = (i: number) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const r = lin(1), g = lin(3), b = lin(5)
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}

/** CIEDE2000 색차(Sharma 2005). 2.3 ≈ 겨우 구분, 10 이상이면 다른 색으로 읽힌다 */
export function deltaE2000(hexA: string, hexB: string): number {
  const [L1, a1, b1] = hexLab(hexA), [L2, a2, b2] = hexLab(hexB)
  const rad = Math.PI / 180
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)))
  const ap1 = a1 * (1 + G), ap2 = a2 * (1 + G)
  const Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2)
  const h = (bb: number, ap: number) => { if (bb === 0 && ap === 0) return 0; const v = Math.atan2(bb, ap) / rad; return v < 0 ? v + 360 : v }
  const hp1 = h(b1, ap1), hp2 = h(b2, ap2)
  const dL = L2 - L1, dC = Cp2 - Cp1
  let dh = 0
  if (Cp1 * Cp2 !== 0) { dh = hp2 - hp1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360 }
  const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin((dh / 2) * rad)
  const Lm = (L1 + L2) / 2, Cpm = (Cp1 + Cp2) / 2
  let hm = hp1 + hp2
  if (Cp1 * Cp2 !== 0) hm = Math.abs(hp1 - hp2) <= 180 ? hm / 2 : hm < 360 ? (hm + 360) / 2 : (hm - 360) / 2
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad)
  const dTheta = 30 * Math.exp(-(((hm - 275) / 25) ** 2))
  const Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7))
  const Sl = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2)
  const Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T
  const Rt = -Math.sin(2 * dTheta * rad) * Rc
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh))
}

/** 물 vs 얼음 표시색 분리 기준(PR #153 리뷰) — 색(ΔE2000)과 흑백(휘도비) 둘 다 */
export const WATER_ICE_DE_MIN = 20
export const WATER_ICE_LUMA_RATIO_MIN = 1.3

/**
 * 2색각 시뮬(Machado·Oliveira·Fernandes 2009, 심도 1.0, 선형 RGB) — '#RRGGBB' → 그 눈에 보이는 '#rrggbb'.
 * 카드 #183: 1형(protan)·2형(deutan)에서도 물·흙·돌·냄비·보석이 갈리는지(board-v1.test.ts).
 */
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
} as const
export type CvdKind = keyof typeof CVD
export function simulateCvd(hex: string, kind: CvdKind): string {
  const lin = (i: number) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const enc = (c: number) => { const v = Math.min(1, Math.max(0, c)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)) }
  const v = [lin(1), lin(3), lin(5)]
  return `#${CVD[kind].map((r) => enc(r[0] * v[0] + r[1] * v[1] + r[2] * v[2]).toString(16).padStart(2, '0')).join('')}`
}
