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
/** 4단 구분: 빈 공간 < wall < 흙 < 물, 이웃 단 휘도 비 ≥ 1.25 그리고 차 ≥ 30(0~255) */
export const STEP_RATIO_MIN = 1.25
export const STEP_DELTA_MIN = 30

export function fourSteps(p: TwoPotsLuma): { ok: boolean; steps: { pair: string; ratio: number; delta: number; ok: boolean }[] } {
  const ladder: [string, number][] = [['empty', p.empty], ['wall', p.wall], ['dirt', p.plug], ['water', p.water]]
  const steps = ladder.slice(1).map(([name, v], k) => {
    const [lo, lv] = ladder[k]
    const ratio = v / Math.max(lv, 1e-6)
    const delta = v - lv
    return { pair: `${name}/${lo}`, ratio, delta, ok: ratio >= STEP_RATIO_MIN && delta >= STEP_DELTA_MIN }
  })
  return { ok: steps.every((s) => s.ok), steps }
}
