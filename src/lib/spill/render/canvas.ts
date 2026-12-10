/**
 * 본 레이어 렌더 (§7.4): ImageData(160×240) → putImageData → CSS 정수 배율 + pixelated.
 *
 * - 색 노이즈는 셀 좌표 해시로 고정(같은 격자 → 같은 픽셀, 반짝임 없음).
 * - 액체 윗면 1셀은 하이라이트.
 * - 불은 남은 수명에 따라 노랑→주황→빨강, 타는 나무는 불빛으로 깜빡인다.
 * - 기체(증기·연기)는 배경과 섞어 반투명하게.
 * 발광은 glow.ts가 따로 저해상으로 얹는다.
 */
import type { Grid } from '../sim/grid'
import { H, W } from '../sim/grid'
import { BURN, LIFETIME, M, MATS, MOVE, MV_GAS, MV_LIQUID, MV_STATIC } from '../sim/materials'
import { hash32 } from '../sim/rng'
import { GlowLayer } from './glow'
import { BOARD_COLOR_V1, backdropTintHexV1, bakeBackdropV1, paintCellsV1, PLAIN_BACKDROP_V1, StaticBake } from './board'
import { backdropBase, Terrain, union, type CellRegion, type PotSpec } from './terrain'
import { paintCellsV2 } from './cells2'
import { gooUpscale, liqRows, shareStatic } from './goo'
import { boardStyle, isLayeredStyle, setStyleState, type BoardStyle } from './style'

/** 결과·공유 이미지 합성 배율(160×240 → 480×720, 카드 #198) */
export const SHARE_SCALE = 3
/**
 * 보드 안쪽 렌더 스타일(D-1202-02) — 상태는 style.ts(terrain.ts도 읽는다). 'v2' = 기기 해상도 정적 지형 층(terrain.ts) + 셀 층(cells2.ts) 겹침(카드 #184),
 * 'v2r2' = v2 겹침 + #297 ② 시안 배경(카드 #363, 플래그로만), 'v1' = 셀 해상도 덩어리 셰이딩·따뜻한 배경(board.ts, 카드 #183), 'classic' = 카드 #151 렌더.
 * 되돌리기: 빌드 환경 변수 `NEXT_PUBLIC_BOARD_STYLE=v1`(1차) 또는 `=classic` — 시뮬·격자·URL과 무관, 썸네일은
 * `npx tsx scripts/gen-level-thumbs.mts`로 다시 굽는다(manifest `rv`가 스타일을 기록해 --check가 어긋남을 잡는다). 모르는 값은 throw.
 */
export { BOARD_STYLE, BOARD_STYLES, boardStyle, isLayeredStyle, parseBoardStyle, type BoardStyle } from './style'

export const GRID_W = W
export const GRID_H = H

type RGB = [number, number, number]

export function hexRgb(hex: string): RGB {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v))
/** ImageData 바이트 순서(RGBA)를 리틀엔디언 Uint32로 */
export const pack = ([r, g, b]: RGB) => ((255 << 24) | (clamp(b) << 16) | (clamp(g) << 8) | clamp(r)) >>> 0
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const scale = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k]

const VARIANTS = 8
const BG = hexRgb(MATS[M.empty].color)

/**
 * 보드 표시색(카드 #151, 구현 지도 3장 표) — 현 크롬(빈 보드 #07090D) 기준. `MATS.color`는 시뮬·썸네일 값이라 그대로 두고
 * 렌더에서만 덮는다. 흑백 명도 사다리: 빈 공간(≈8) < wall(≈106) < 물(≈136) < 흙(≈185) — 이웃 단 비 ≥ 1.25.
 * 물은 채도 있는 파랑 — 얼음(#A8E4EC)과 ΔE2000 ≥ 20·휘도비 ≥ 1.3(PR #153 리뷰, material.test.ts).
 * 노이즈 가장 어두운 단도 빈 보드 대비 ≥ 3:1(scripts/check-contrast.mjs PAIRS가 지킨다, material.test.ts가 일치 확인).
 */
export const BOARD_COLOR_CLASSIC: Partial<Record<number, string>> = {
  [M.wall]: '#5C6B84',
  [M.dirt]: '#F2AE78',
  [M.water]: '#3C93F5',
}
/** 지금 스타일의 보드 표시색(setBoardStyle이 갈아 끼운다) */
export const BOARD_COLOR: Partial<Record<number, string>> = { ...(boardStyle() !== 'classic' ? BOARD_COLOR_V1 : BOARD_COLOR_CLASSIC) }
/** 스타일 전환(테스트·캡처용). 표시색 표 BOARD_COLOR도 같이 바뀐다. 모르는 값은 throw */
export function setBoardStyle(s: BoardStyle): void {
  setStyleState(s)
  for (const k of Object.keys(BOARD_COLOR)) delete BOARD_COLOR[+k]
  Object.assign(BOARD_COLOR, s !== 'classic' ? BOARD_COLOR_V1 : BOARD_COLOR_CLASSIC)
}
/** 재료의 classic 보드 표시색 RGB — 덮은 값이 없으면 MATS.color */
const boardRgb = (m: number): RGB => hexRgb(BOARD_COLOR_CLASSIC[m] ?? MATS[m].color)
/** 지금 스타일의 표시색 RGB */
const activeRgb = (m: number): RGB => hexRgb((boardStyle() !== 'classic' ? BOARD_COLOR_V1 : BOARD_COLOR_CLASSIC)[m] ?? MATS[m].color)

const noiseK = (v: number) => 1 + (v - 3.5) * 0.018 // ±6%

/** PALETTE[mat][variant] — 노이즈 단계 8개 */
export const PALETTE: Uint32Array[] = MATS.map((m) => {
  const base = boardRgb(m.id)
  const out = new Uint32Array(VARIANTS)
  for (let v = 0; v < VARIANTS; v++) {
    if (m.id === M.empty) { out[v] = pack(BG); continue }
    let c = scale(base, noiseK(v))
    if (MOVE[m.id] === MV_GAS) c = mix(BG, c, 0.55 + v * 0.03)
    out[v] = pack(c)
  }
  return out
})

/**
 * 솔리드 깊이(카드 #151) — 셀이 약 2 CSS px라 1셀 효과는 안 보인다(r3·r4 채점). 그래서 2셀 띠로:
 * 윗면(위가 빈 공간·기체) 2행 빛, 아랫면(아래가 솔리드 아님) 2행 그림자. 물에 잠긴 윗면은 빛 없음(흙 마개가 물과 휘도로 붙지 않게).
 * 그림자 단은 wall 노이즈 가장 어두운 단도 3:1을 넘게 얕게 둔다(×0.88).
 */
const LIGHT = [1.24, 1.12] as const
const SHADE = [0.88, 0.92] as const
const shaded = (k: number) => MATS.map((m) => {
  const base = boardRgb(m.id)
  const out = new Uint32Array(VARIANTS)
  for (let v = 0; v < VARIANTS; v++) out[v] = pack(scale(base, noiseK(v) * k))
  return out
})
const LIT1 = shaded(LIGHT[0])
const LIT2 = shaded(LIGHT[1])
const SHADE1 = shaded(SHADE[0])
const SHADE2 = shaded(SHADE[1])
/** 흙 점박이: 2×2셀 덩어리(약 4 CSS px), 흙 셀의 약 12%, 휘도 ×0.8 */
const SPECK_K = 0.8
const DIRT_SPECK = (() => {
  const base = boardRgb(M.dirt)
  const out = new Uint32Array(VARIANTS)
  for (let v = 0; v < VARIANTS; v++) out[v] = pack(scale(base, noiseK(v) * SPECK_K))
  return out
})()
const IS_STATIC = Uint8Array.from(MATS, (m) => (MOVE[m.id] === MV_STATIC ? 1 : 0))
const IS_GAS = Uint8Array.from(MATS, (m) => (MOVE[m.id] === MV_GAS ? 1 : 0))

const hex2 = (v: number) => clamp(v).toString(16).padStart(2, '0')
const rgbHex = (c: RGB) => `#${hex2(c[0])}${hex2(c[1])}${hex2(c[2])}`.toUpperCase()
/** 표시색 hex — 'darkest'는 노이즈 가장 어두운 단(대비 검사용) */
export function boardHex(m: number, variant: 'base' | 'darkest' = 'base'): string {
  const c = activeRgb(m)
  return rgbHex(variant === 'darkest' ? scale(c, noiseK(0)).map(Math.round) as RGB : c)
}

/** 액체 윗면 하이라이트 */
const SURFACE = MATS.map((m) => pack(mix(boardRgb(m.id), [255, 255, 255], 0.28)))

/** 불: 수명 비율 → 색 (새 불 = 밝은 노랑, 꺼져 가는 불 = 어두운 빨강) */
const FIRE_RAMP = (() => {
  const n = LIFETIME[M.fire] + 1
  const hot: RGB = [255, 226, 120]
  const mid = hexRgb(MATS[M.fire].color)
  const cold: RGB = [150, 34, 10]
  const out = new Uint32Array(n)
  for (let l = 0; l < n; l++) {
    const t = l / (n - 1)
    out[l] = pack(t > 0.5 ? mix(mid, hot, (t - 0.5) * 2) : mix(cold, mid, t * 2))
  }
  return out
})()

/** 타는 나무: 재료색 ↔ 불색 사이 8단계 */
const BURNING = MATS.map((m) => {
  const out = new Uint32Array(VARIANTS)
  if (BURN[m.id] === 0) return out
  const base = hexRgb(m.color)
  const fire = hexRgb(MATS[M.fire].color)
  for (let v = 0; v < VARIANTS; v++) out[v] = pack(mix(base, fire, 0.35 + v * 0.08))
  return out
})

/**
 * 목표 = 셀 영역(구현 지도 #137 2장, 카드 #139). 레벨 로드 때 빈 셀 색 지도(backdrop)를 한 번 굽고,
 * paintCells는 빈 셀에서 상수 대신 그 배열을 읽는다(프레임당 분기·곱셈 추가 0).
 * - 목표 rect 안 = 재료색 15% 틴트, 안쪽 둘레 1셀 = 재료색 윤곽, 좌·우 안쪽 열 need 25·50·75% 높이 = 눈금 1셀.
 * - 셀이 재료로 차면 재료색이 덮으므로 '차오름'이 셀 단위로 보인다.
 * - 색은 지금 크롬(#07090D) 기준 — 보드 방향(B2/A2) 결정 뒤 테마 팔레트로 바꾼다. 대비는 check-contrast PAIRS가 지킨다.
 */
export const BACKDROP_TINT = 0.15
/** 굽는 목표 종류 — 'fill'만(물 채우기). 해골('bad')·점화 등은 덮개의 점선 그대로 */
export function isBackdropTarget(t: { kind: string; mat: number }): boolean {
  return t.kind === 'fill' && t.mat !== M.empty
}
/** 목표 틴트 색(#hex) — 배경 위 재료 표시색 15% */
export function backdropTintHex(mat: number): string {
  if (boardStyle() !== 'classic') return backdropTintHexV1(mat)
  return rgbHex(mix(BG, boardRgb(mat), BACKDROP_TINT))
}

export interface BackdropTarget { x: number; y: number; w: number; h: number; kind: string; mat: number; need?: number }

/**
 * 지금 구울 목표 — 채움이 끝난(latched) 목표는 뺀다(카드 #155). 완료 뒤에도 rect 윗부분의 남은 빈 칸이 틴트·윤곽으로 남으면
 * 수면 위에 어두운 가로띠로 읽혔다(결과 시트 액자에도 그대로 복사됨). 완료 표시는 덮개의 완료 테두리(보드 물색) 하나가 맡는다.
 */
export function liveBackdropTargets<T extends BackdropTarget>(targets: readonly T[], state: readonly { latched: boolean }[]): T[] {
  return targets.filter((_, k) => !state[k]?.latched)
}

/** 빈 셀 상수 1색 — setBackdrop을 부르지 않는 렌더러(에디터·벤치)는 이것을 그대로 쓴다 */
export const PLAIN_BACKDROP: Uint32Array = new Uint32Array(W * H).fill(PALETTE[M.empty][0])

/** v2 계열 목표 없는 빈 셀 지도(scale 1 배경) — 스타일마다 다르다(terrain 캐시 키 = (scale, 스타일)). 같은 스타일이면 같은 객체 */
const plainBackdropV2 = (): Uint32Array => backdropBase(1)
/** v2: bakeBackdrop이 돌려준 지도 → 냄비 목록(단일 캔버스 경로가 scale 1 지형에 냄비를 굽는다) */
const POTS_OF = new WeakMap<Uint32Array, PotSpec[]>()
export const potsOf = (t: readonly BackdropTarget[], latched?: readonly boolean[]): PotSpec[] =>
  t.map((x, k) => ({ x, k })).filter(({ x }) => isBackdropTarget(x)).map(({ x, k }) => ({ x: x.x, y: x.y, w: x.w, h: x.h, need: x.need ?? 0, latched: !!latched?.[k] }))

/** 지금 스타일의 목표 없는 빈 셀 지도(v1 = 그라데이션 배경, v2 = 지형 배경 scale 1) */
export const plainBackdrop = (): Uint32Array => (isLayeredStyle() ? plainBackdropV2() : boardStyle() === 'v1' ? PLAIN_BACKDROP_V1 : PLAIN_BACKDROP)

/** 목표 rect → 빈 셀 색 지도. 굽는 목표가 없으면 plainBackdrop()을 그대로 돌려준다 */
export function bakeBackdrop(targets: readonly BackdropTarget[]): Uint32Array {
  const ts = targets.filter(isBackdropTarget)
  if (isLayeredStyle()) {
    if (!ts.length) return plainBackdropV2()
    const t = new Terrain(1, potsOf(ts))
    t.bake(new Uint8Array(W * H))
    POTS_OF.set(t.px, potsOf(ts))
    return t.px
  }
  if (boardStyle() === 'v1') return bakeBackdropV1(ts)
  if (!ts.length) return PLAIN_BACKDROP
  const out = PLAIN_BACKDROP.slice()
  for (const t of ts) {
    const line = pack(boardRgb(t.mat))
    const tint = pack(hexRgb(backdropTintHex(t.mat)))
    const x0 = Math.max(0, t.x), y0 = Math.max(0, t.y)
    const x1 = Math.min(W, t.x + t.w), y1 = Math.min(H, t.y + t.h)
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const edge = x === t.x || y === t.y || x === t.x + t.w - 1 || y === t.y + t.h - 1
        out[y * W + x] = edge ? line : tint
      }
    }
    // 눈금: 바닥(안쪽 윤곽 위)에서 안쪽 높이의 25·50·75% 행, 좌·우 안쪽 열(윤곽 바로 안) 1셀씩
    const inner = t.h - 2
    if (inner >= 4 && t.w >= 4) {
      for (const f of [0.25, 0.5, 0.75]) {
        const y = t.y + t.h - 2 - Math.round(inner * f)
        if (y <= t.y || y >= y1) continue
        for (const x of [t.x + 1, t.x + t.w - 2]) if (x >= 0 && x < W) out[y * W + x] = line
      }
    }
  }
  return out
}

/** 셀 좌표 고정 노이즈 단계 */
const NOISE = (() => {
  const n = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) n[y * W + x] = hash32(x, y, 0, 0x51ab) & 7
  return n
})()

/** 흙 점박이 위치: 2×2셀 블록 해시, 약 12% */
const SPECK = (() => {
  const n = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) n[y * W + x] = (hash32(x >> 1, y >> 1, 0, 0x5e3d) & 0xff) < 31 ? 1 : 0
  return n
})()

/**
 * 격자 → 픽셀(Uint32 RGBA). tick은 깜빡임 위상용. v1은 board.ts(정적 재료 구움 표 조회 — `bake`를 안 넘기면 공용 표).
 */
export function paintCells(g: Grid, out: Uint32Array, tick: number, backdrop?: Uint32Array, bake?: StaticBake): void {
  if (isLayeredStyle()) return paintCellsV2Flat(g, out, tick, backdrop ?? plainBackdropV2(), bake ?? SHARED_V2)
  if (boardStyle() === 'v1') return paintCellsV1(g, out, tick, backdrop ?? PLAIN_BACKDROP_V1, bake)
  paintCellsClassic(g, out, tick, backdrop ?? PLAIN_BACKDROP)
}

const SHARED_V2 = new StaticBake()

/** v2 단일 캔버스(scale 1 지형 + 셀 층 합성) — 썸네일·에디터·벤치·홈·데일리 미리보기. 지형은 bake 객체에 붙여 둔다 */
function paintCellsV2Flat(g: Grid, out: Uint32Array, tick: number, backdrop: Uint32Array, bake: StaticBake): void {
  let t = bake.terrain1
  if (!t || bake.terrainFor !== backdrop) {
    t = new Terrain(1, POTS_OF.get(backdrop) ?? [])
    t.bake(g.mat)
    bake.terrain1 = t
    bake.terrainFor = backdrop
  }
  if (paintCellsV2(g, out, tick, t, t.px)) {
    t.bake(g.mat, t.diff(g.mat))
    paintCellsV2(g, out, tick, t, t.px)
  }
}

function paintCellsClassic(g: Grid, out: Uint32Array, tick: number, backdrop: Uint32Array): void {
  const { mat, life } = g
  const n = W * H
  const noise = NOISE
  const speck = SPECK
  const fireMax = FIRE_RAMP.length - 1
  for (let i = 0; i < n; i++) {
    const m = mat[i]
    if (m === 0) { out[i] = backdrop[i]; continue }
    if (m === M.fire) { const l = life[i]; out[i] = FIRE_RAMP[l > fireMax ? fireMax : l]; continue }
    if (BURN[m] !== 0 && life[i] !== 0) { out[i] = BURNING[m][(noise[i] + (tick >> 2)) & 7]; continue }
    if (MOVE[m] === MV_LIQUID && i >= W) {
      const up = mat[i - W]
      if (up !== m && MOVE[up] !== MV_LIQUID && up !== M.sand) { out[i] = SURFACE[m]; continue }
    }
    if (IS_STATIC[m] !== 0) {
      const v = noise[i]
      // 윗면 빛 2행: 위 1·2칸이 빈 공간·기체(격자 밖은 같은 솔리드로 본다)
      if (i >= W && IS_GAS[mat[i - W]] !== 0) { out[i] = LIT1[m][v]; continue }
      if (i >= 2 * W && IS_STATIC[mat[i - W]] !== 0 && IS_GAS[mat[i - 2 * W]] !== 0) { out[i] = LIT2[m][v]; continue }
      // 아랫면 그림자 2행: 아래 1·2칸이 솔리드가 아님
      if (i + W < n && IS_STATIC[mat[i + W]] === 0) { out[i] = SHADE1[m][v]; continue }
      if (i + 2 * W < n && IS_STATIC[mat[i + W]] !== 0 && IS_STATIC[mat[i + 2 * W]] === 0) { out[i] = SHADE2[m][v]; continue }
      if (m === M.dirt && speck[i] !== 0) { out[i] = DIRT_SPECK[v]; continue }
      out[i] = PALETTE[m][v]
      continue
    }
    out[i] = PALETTE[m][noise[i]]
  }
}

export interface Scale {
  /** 셀 하나의 기기 픽셀 수(정수) */
  devicePerCell: number
  /** 셀 하나의 CSS px */
  cssPerCell: number
  cssW: number
  cssH: number
}

/**
 * §3 공통 규칙: s = floor(min(availW, availH*2/3) * dpr / 160) / dpr.
 * 기기 픽셀 기준 정수 배율이 되게 해서 pixelated 확대가 고르게 보인다. 최소 1 기기 픽셀.
 */
export function computeScale(availW: number, availH: number, dpr: number): Scale {
  const devicePerCell = Math.max(1, Math.floor((Math.min(availW, (availH * 2) / 3) * dpr) / W))
  const cssPerCell = devicePerCell / dpr
  return { devicePerCell, cssPerCell, cssW: W * cssPerCell, cssH: H * cssPerCell }
}

/** 정적 층 굽기 측정(카드 #184 수락 기준 — 전체 굽기·부분 재굽기 ms) */
export interface BakeStat { full: number; partialLast: number; partialCount: number; partialMax: number }

/**
 * 브라우저 전용: 160×240 캔버스에 본 레이어 + 발광 레이어를 그린다.
 * v2 + 정적 캔버스(staticCanvas)를 주면 **겹침 모드**(카드 #184): 정적 캔버스 = 기기 해상도 지형 층(레벨 로드·정적 변화 때만 굽고
 * 바뀐 범위만 putImageData), 본 캔버스 = 셀 층(alpha, 빈 칸·정적 칸 투명). 브라우저가 두 캔버스를 합성하므로 프레임당 추가 칠하기 0.
 */
export class SpillRenderer {
  private ctx: CanvasRenderingContext2D
  private img: ImageData
  private px: Uint32Array
  private glow: GlowLayer
  private backdrop: Uint32Array = plainBackdrop()
  private bake = new StaticBake()
  /** 겹침 모드 지형(기기 해상도) */
  private terrain: Terrain | null = null
  private sctx: CanvasRenderingContext2D | null = null
  private simg: ImageData | null = null
  private pots: PotSpec[] = []
  private pending: CellRegion | null = null
  readonly layered: boolean
  readonly bakeStat: BakeStat = { full: 0, partialLast: 0, partialCount: 0, partialMax: 0 }
  glowOn = true

  /** 겹침 모드 액체 층(물·산·기름) — 끈적 필터가 걸린 캔버스. 없으면 액체도 셀 층에 */
  private lctx: CanvasRenderingContext2D | null = null
  private limg: ImageData | null = null
  private lpx: Uint32Array | null = null

  constructor(readonly canvas: HTMLCanvasElement, readonly staticCanvas: HTMLCanvasElement | null = null, readonly liquidCanvas: HTMLCanvasElement | null = null) {
    canvas.width = W
    canvas.height = H
    this.layered = isLayeredStyle() && !!staticCanvas
    canvas.style.imageRendering = 'pixelated'
    const ctx = canvas.getContext('2d', { alpha: this.layered })
    if (!ctx) throw new Error('2d context unavailable')
    this.ctx = ctx
    this.img = ctx.createImageData(W, H)
    this.px = new Uint32Array(this.img.data.buffer)
    this.glow = new GlowLayer()
    if (this.layered) {
      this.sctx = staticCanvas!.getContext('2d', { alpha: false })
      if (!this.sctx) throw new Error('2d context unavailable')
      if (liquidCanvas) {
        liquidCanvas.width = W
        liquidCanvas.height = H
        this.lctx = liquidCanvas.getContext('2d', { alpha: true })
        if (this.lctx) {
          this.limg = this.lctx.createImageData(W, H)
          this.lpx = new Uint32Array(this.limg.data.buffer)
        }
      }
    }
  }

  /** 목표 = 셀 영역을 켠다(레벨 로드 때 1회). 빈 배열이면 상수 배경으로 돌아간다 */
  setBackdrop(targets: readonly BackdropTarget[]): void {
    this.backdrop = bakeBackdrop(targets)
  }

  /**
   * 목표 전체 + 채움 완료 여부. 단일 캔버스는 완료되지 않은 목표만 셀 영역으로 굽고(liveBackdropTargets와 같다),
   * 겹침 모드는 냄비를 늘 그리고 완료된 냄비만 채울 높이 선을 뺀다.
   */
  setTargets(targets: readonly BackdropTarget[], latched: readonly boolean[]): void {
    this.backdrop = bakeBackdrop(targets.filter((_, k) => !latched[k]))
    this.pots = potsOf(targets, latched)
    if (this.terrain) {
      const r = this.terrain.setPots(this.pots)
      if (r) this.pending = this.pending ? union(this.pending, r) : r
    }
  }

  /** 목표 셀 영역이 구워졌나 — 덮개가 점선을 생략할지 정한다 */
  get hasBackdrop(): boolean {
    if (this.layered) return this.pots.length > 0
    return this.backdrop !== plainBackdrop()
  }

  /** 겹침 모드: 셀당 기기 픽셀 수가 바뀌면 지형 층을 새로 만든다(다음 draw에서 전체 굽기) */
  resizeStatic(devicePerCell: number): void {
    if (!this.layered) return
    const s = Math.max(1, Math.round(devicePerCell))
    if (this.terrain && this.terrain.s === s) return
    this.terrain = new Terrain(s, this.pots)
    const c = this.staticCanvas!
    c.width = W * s
    c.height = H * s
    this.simg = new ImageData(new Uint8ClampedArray(this.terrain.px.buffer as ArrayBuffer), W * s, H * s)
    this.pending = null
  }

  /**
   * 결과 시트·공유 이미지용 합성 그림. 겹침 모드는 SHARE_SCALE배(480×720) — 지형 층은 셀 해상도로 평균해 픽셀 그대로 깔고(shareStatic), 액체 층은 화면과 같은 끈적 필터를
   * JS로 구운 뒤(`gooUpscale`, 카드 #198 '공유 이미지에 물 필터'), 셀 층을 픽셀 그대로 확대해 얹는다(투명 구멍 없음).
   * 단일 캔버스 모드는 160×240 엔진 캔버스 그대로.
   */
  flatten(): HTMLCanvasElement {
    if (!this.layered || !this.staticCanvas) return this.canvas
    const s = SHARE_SCALE
    const c = document.createElement('canvas')
    c.width = W * s
    c.height = H * s
    const x = c.getContext('2d', { alpha: false })
    if (!x) return this.canvas
    // 바탕 = 지형 셀 해상도 평균을 픽셀 그대로 s배(shareStatic) + 물 끈적 필터(JS, 물 있는 행만) — 기기 해상도 지형을 담으면
    // PNG 예산을 넘어 공유 카드의 보드 배율이 1로 떨어졌다(D-1202-11)
    const t = this.terrain
    const tmp = (w: number, h: number) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k }
    x.imageSmoothingEnabled = false
    if (t) {
      const sc = tmp(W, H)
      sc.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(shareStatic(t.px, t.s).buffer as ArrayBuffer), W, H), 0, 0)
      x.drawImage(sc, 0, 0, W * s, H * s)
    } else x.drawImage(this.staticCanvas, 0, 0, W * s, H * s)
    const rows = this.lpx ? liqRows(this.lpx) : null
    if (rows) {
      const lc = tmp(W * s, H * s)
      const goo = gooUpscale(this.lpx!, s)
      lc.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(goo.buffer as ArrayBuffer), W * s, H * s), 0, 0, 0, rows[0] * s, W * s, (rows[1] - rows[0]) * s)
      x.drawImage(lc, 0, rows[0] * s, W * s, (rows[1] - rows[0]) * s, 0, rows[0] * s, W * s, (rows[1] - rows[0]) * s)
    }
    x.imageSmoothingEnabled = false
    x.drawImage(this.canvas, 0, 0, W * s, H * s)
    return c
  }

  /** 확대경이 그릴 층(아래 → 위) */
  get layers(): CanvasImageSource[] {
    if (!this.layered || !this.staticCanvas) return [this.canvas]
    return this.liquidCanvas && this.lctx ? [this.staticCanvas, this.liquidCanvas, this.canvas] : [this.staticCanvas, this.canvas]
  }

  draw(g: Grid, tick: number): void {
    if (this.layered) {
      if (!this.terrain) this.resizeStatic(1)
      const t = this.terrain!
      if (!t.valid) {
        const t0 = performance.now()
        t.bake(g.mat)
        this.sctx!.putImageData(this.simg!, 0, 0)
        this.bakeStat.full = performance.now() - t0
        this.pending = null
      }
      const moved = paintCellsV2(g, this.px, tick, t, null, this.lpx)
      if (moved || this.pending) {
        const t0 = performance.now()
        let r = moved ? t.diff(g.mat) : null
        if (this.pending) r = r ? union(r, this.pending) : this.pending
        this.pending = null
        const rr = t.bake(g.mat, r)
        const s = t.s
        this.sctx!.putImageData(this.simg!, 0, 0, rr.x0 * s, rr.y0 * s, (rr.x1 - rr.x0) * s, (rr.y1 - rr.y0) * s)
        const ms = performance.now() - t0
        this.bakeStat.partialLast = ms
        this.bakeStat.partialCount++
        this.bakeStat.partialMax = Math.max(this.bakeStat.partialMax, ms)
      }
      this.ctx.putImageData(this.img, 0, 0)
      if (this.lctx) this.lctx.putImageData(this.limg!, 0, 0)
      if (this.glowOn) this.glow.compose(this.ctx, g, tick, true)
      return
    }
    paintCells(g, this.px, tick, this.backdrop, this.bake)
    this.ctx.putImageData(this.img, 0, 0)
    if (this.glowOn) this.glow.compose(this.ctx, g, tick)
  }
}
