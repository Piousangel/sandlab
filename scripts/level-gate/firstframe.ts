/**
 * 새 후보 첫 프레임 대비 경고(#351, D-1210-06 종이 탈락 ③) — `m2 --variants`·`causes --variants` 변형 전용. 판정·exit 불변(WARN·INFO만).
 *
 *  - L*<20 면적: 변형 정의로 그린 시작 픽셀(src/ui-next/play/thumbPixels.ts — 라이브 썸네일과 같은 함수, 읽기만)에서 잰다.
 *    기준은 visual.ts와 같은 ≤55%(D-1203-14). 라이브 판은 썸네일 PNG로 재던 기존 행 그대로이고 여기 행은 변형에만 붙는다.
 *  - 재료 쌍: 시작 격자에서 4-이웃으로 맞닿은 서로 다른 비기체 재료(정적·가루·액체) 쌍마다 표시색(BOARD_COLOR ?? MATS.color)의
 *    ΔE2000과 휘도비(Rec.709 luma, material.test.ts와 같은 정의)를 잰다. 둘 다 미달(ΔE00 <20 그리고 휘도비 <1.3)이면 경고.
 *    관례는 src/lib/spill/render/canvas.ts:56·material.test.ts(물 vs 얼음)와 같은 값이다. 기체(빈 칸·불·증기·연기)는 쌍에서 뺀다.
 *  - 배경 대비: 시작 격자에 있는 비기체 재료마다 표시색 × 배경의 WCAG 대비 <3:1이면 경고. 배경 = 배경 표본 픽셀 중 가장 밝은 것
 *    (scripts/check-contrast.mjs 보드 PAIRS와 같은 최악 조건). 표본은 '3×3 이웃이 모두 빈 칸'이고 목표·보석 사각형에서
 *    BG_MARGIN셀 밖인 칸만 — 썸네일의 2×2 평균이 재료색을, 냄비·목표 틴트·보석 점이 덮개색을 빈 칸에 번지게 해서다.
 *    형태 단서 예외는 사람 판정이라 행에 적기만 한다.
 *  재료 이름은 내되 판 이름·지형·key는 내지 않는다(#339 위생).
 */
import type { LevelDef } from '../../src/lib/spill/level/define'
import { parseLevel } from '../../src/lib/spill/level/parse'
import { BOARD_COLOR } from '../../src/lib/spill/render/canvas'
import { deltaE2000, luma709, WATER_ICE_DE_MIN, WATER_ICE_LUMA_RATIO_MIN } from '../../src/lib/spill/render/lumaprobe'
import { H, W } from '../../src/lib/spill/sim/grid'
import { MATS } from '../../src/lib/spill/sim/materials'
import { thumbPixels } from '../../src/ui-next/play/thumbPixels'
import type { GateRow } from './lib'
import { DARK_L, DARK_MAX, darkShare } from './visual'

export const PAIR_DE_MIN = WATER_ICE_DE_MIN
export const PAIR_LUMA_MIN = WATER_ICE_LUMA_RATIO_MIN
export const BG_CONTRAST_MIN = 3
/** 배경 표본에서 목표·보석 사각형 둘레로 뺄 셀 수(냄비 테·틴트 번짐) */
export const BG_MARGIN = 6

const LAYER = '첫 프레임 대비(새 후보 경고)'
const hexOf = (m: number) => BOARD_COLOR[m] ?? MATS[m].color
const rgbOf = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
const toHex = ([r, g, b]: readonly number[]) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0').toUpperCase()).join('')

/** 휘도비(≥1) — Rec.709 luma, 감마 값 그대로(material.test.ts 물 vs 얼음과 같은 정의) */
export function lumaRatio(a: string, b: string): number {
  const la = luma709(...rgbOf(a)), lb = luma709(...rgbOf(b))
  return Math.max(la, lb) / Math.max(1e-9, Math.min(la, lb))
}

/** WCAG 2.x 대비(상대 휘도, 선형화) — check-contrast.mjs와 같은 식 */
export function wcagContrast(a: string, b: string): number {
  const rel = (hex: string) => {
    const [r, g, bl] = rgbOf(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const x = rel(a), y = rel(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

const solid = (m: number) => m > 0 && m < MATS.length && MATS[m].movement !== 'gas'

/** 시작 격자에서 4-이웃으로 맞닿은 서로 다른 비기체 재료 쌍(작은 id 먼저, 맞닿은 칸 경계 수) */
export function touchingPairs(mat: ArrayLike<number>, w: number, h: number): Map<string, { a: number; b: number; edges: number }> {
  const out = new Map<string, { a: number; b: number; edges: number }>()
  const add = (p: number, q: number) => {
    if (p === q || !solid(p) || !solid(q)) return
    const a = Math.min(p, q), b = Math.max(p, q)
    const k = `${a}-${b}`
    const e = out.get(k)
    if (e) e.edges++
    else out.set(k, { a, b, edges: 1 })
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (x + 1 < w) add(mat[i], mat[i + 1])
      if (y + 1 < h) add(mat[i], mat[i + w])
    }
  return out
}

/** 쌍 하나의 경고 판정 — ΔE00 <20 그리고 휘도비 <1.3이면 경고(둘 중 하나라도 넘으면 구분된다) */
export function pairWarn(a: string, b: string): { de: number; luma: number; warn: boolean } {
  const de = deltaE2000(a, b), luma = lumaRatio(a, b)
  return { de, luma, warn: de < PAIR_DE_MIN && luma < PAIR_LUMA_MIN }
}

export interface FirstFrameInput {
  mat: ArrayLike<number>
  w: number
  h: number
  /** 시작 픽셀(행 우선 RGB, w×h×3) — thumbPixels */
  rgb: Uint8Array
  /** 배경 표본에서 뺄 칸(목표·보석 둘레 — 덮개색이 번진다) */
  skip?: (i: number) => boolean
}

/** 3×3 이웃(보드 밖은 빈 칸으로 본다)이 모두 빈 칸인 빈 칸 중, skip이 아닌 픽셀에서 가장 밝은 것(luma) — 배경 대비의 최악 조건 */
export function brightestBackground({ mat, w, h, rgb, skip }: FirstFrameInput): string | null {
  const interior = (i: number) => {
    const x = i % w, y = (i - x) / w
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const u = x + dx, v = y + dy
      if (u >= 0 && v >= 0 && u < w && v < h && mat[v * w + u] !== 0) return false
    }
    return true
  }
  let best = -1, hex: string | null = null
  for (let i = 0; i < w * h; i++) {
    if (mat[i] !== 0 || skip?.(i) || !interior(i)) continue
    const l = luma709(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2])
    if (l > best) { best = l; hex = toHex([rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]) }
  }
  return hex
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const name = (m: number) => MATS[m].slug

/** 변형 하나의 경고 행 — L*<20 면적 1행 + 미달 쌍·미달 재료마다 1행(없으면 '0쌍'·'0종' INFO 1행씩). FAIL·PENDING은 내지 않는다 */
export function firstFrameRows(label: string, input: FirstFrameInput): GateRow[] {
  const { mat, w, h, rgb } = input
  const rows: GateRow[] = []
  const dark = darkShare({ w, h, rgb })
  rows.push({ layer: LAYER, item: `${label} L*<${DARK_L} 면적`, need: `≤${Math.round(DARK_MAX * 100)}% (변형 시작 픽셀, 경고만)`, got: pct(dark), verdict: dark > DARK_MAX + 1e-12 ? 'WARN' : 'INFO' })

  const pairs = [...touchingPairs(mat, w, h).values()].sort((p, q) => p.a - q.a || p.b - q.b)
  const needPair = `ΔE00 ≥${PAIR_DE_MIN} 또는 휘도비 ≥${PAIR_LUMA_MIN} (경고만)`
  const badPairs = pairs.map((p) => ({ ...p, ...pairWarn(hexOf(p.a), hexOf(p.b)) })).filter((p) => p.warn)
  for (const p of badPairs)
    rows.push({ layer: LAYER, item: `${label} 맞닿은 쌍 ${name(p.a)}·${name(p.b)}`, need: needPair, got: `ΔE00 ${p.de.toFixed(1)} · 휘도비 ${p.luma.toFixed(2)} (경계 ${p.edges}칸)`, verdict: 'WARN' })
  if (!badPairs.length) rows.push({ layer: LAYER, item: `${label} 맞닿은 쌍`, need: needPair, got: `미달 0/${pairs.length}쌍`, verdict: 'INFO' })

  const bg = brightestBackground(input)
  const present = [...new Set(Array.from(mat))].filter(solid).sort((a, b) => a - b)
  const needBg = `배경 대비 ≥${BG_CONTRAST_MIN}:1, 아니면 형태 단서(사람 확인, 경고만)`
  if (!bg) rows.push({ layer: LAYER, item: `${label} 배경 대비`, need: needBg, got: '빈 칸 없음', verdict: 'INFO' })
  else {
    const low = present.map((m) => ({ m, c: wcagContrast(hexOf(m), bg) })).filter((x) => x.c < BG_CONTRAST_MIN)
    for (const x of low) rows.push({ layer: LAYER, item: `${label} 배경 대비 ${name(x.m)}`, need: needBg, got: `${x.c.toFixed(2)}:1 (${hexOf(x.m)} / 배경 최밝 ${bg})`, verdict: 'WARN' })
    if (!low.length) rows.push({ layer: LAYER, item: `${label} 배경 대비`, need: needBg, got: `미달 0/${present.length}종 (배경 최밝 ${bg})`, verdict: 'INFO' })
  }
  return rows
}

/** 변형 정의 → 시작 픽셀(thumbPixels) + 격자로 경고 행 */
export function variantFirstFrameRows(label: string, def: LevelDef): GateRow[] {
  const p = parseLevel(def)
  const near = new Uint8Array(W * H)
  for (const r of [...p.targets, ...p.gems])
    for (let y = Math.max(0, r.y - BG_MARGIN); y < Math.min(H, r.y + r.h + BG_MARGIN); y++)
      for (let x = Math.max(0, r.x - BG_MARGIN); x < Math.min(W, r.x + r.w + BG_MARGIN); x++) near[y * W + x] = 1
  return firstFrameRows(label, { mat: p.mat, w: W, h: H, rgb: thumbPixels(def), skip: (i) => near[i] === 1 })
}

/** 경고 건수 한 줄(없으면 빈 문자열) */
export const firstFrameLine = (rows: readonly GateRow[]): string => {
  const n = rows.filter((r) => r.verdict === 'WARN').length
  return rows.length ? `첫 프레임 대비(새 후보, #351): 경고 ${n}건 — 판정·exit 불변` : ''
}
