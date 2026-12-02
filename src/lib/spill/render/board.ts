/**
 * 보드 안쪽 렌더 1차(카드 #183, D-1202-02) — `BOARD_STYLE = 'v1'`일 때 본 층 셀 색.
 *
 * 셀이 약 2 CSS px라 셀 하나짜리 효과는 안 보인다(r3·r4 채점). 그래서 덩어리 단위로 굽는다:
 * - 정적 재료(돌·흙 등): 레벨 로드·Dig·정적 재료 변화(얼음→물, 나무 소멸) 때만 '구움 표'를 만들고, 프레임마다는 조회만 한다.
 *   돌 = 윗면 빛 4셀·아랫면 그림자 4셀·왼쪽 빛/오른쪽 그림자 2셀·가장자리 선 + 돌덩이 무늬(지터 격자 보로노이, 줄눈).
 *   흙 = 4×4셀 저주파 결 + 2×2셀 점박이·자갈 + 얕은 베벨(마개 대비를 깎지 않게 윗면 빛은 2셀).
 * - 물(액체): 열마다 위에서부터 잠긴 깊이로 그라데이션(표면 2행 하이라이트 → 깊을수록 어둡게). 프레임마다 열 카운터 1개.
 * - 빈 배경: 따뜻한 세로 그라데이션 16단 + 옅은 저주파 얼룩·가장자리 비네트(bakeBackdropV1). 썸네일도 같은 함수.
 * 시뮬·격자는 읽기만 한다(결정적, 같은 격자 → 같은 픽셀).
 */
import type { Grid } from '../sim/grid'
import { H, N, W } from '../sim/grid'
import { BURN, LIFETIME, M, MATS, MOVE, MV_GAS, MV_LIQUID, MV_STATIC } from '../sim/materials'
import { hash32 } from '../sim/rng'
import type { Terrain } from './terrain'

type RGB = [number, number, number]
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v))
const pack = ([r, g, b]: RGB) => ((255 << 24) | (clamp(b) << 16) | (clamp(g) << 8) | clamp(r)) >>> 0
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const scale = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k]
export const hexRgbV1 = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

/**
 * v1 보드 표시색. 흑백 휘도 서열 빈 공간(≈25~33) < wall(≈112) < 물(≈150) < 흙(≈204) — 이웃 단 비 ≥ 1.25·차 ≥ 30,
 * 1-3 흙 마개 ÷ wall ≥ 1.8. 색약(1형·2형 2색각) 시뮬에서도 물·흙·돌·냄비·보석 ΔE2000 ≥ 10(board-v1.test.ts).
 */
export const BOARD_COLOR_V1: Partial<Record<number, string>> = {
  [M.wall]: '#6A7690',
  [M.dirt]: '#FFBF7A',
  [M.water]: '#4799EE',
}
/** 빈 배경 그라데이션 — 위(차가운 자주) → 아래(따뜻한 흑갈). 근흑(luma < 20)이 아니면서 wall과 3:1 */
export const BACKDROP_TOP = '#2C2026'
export const BACKDROP_BOTTOM = '#33241C'
/** 냄비(목표 그릇)·보석 — overlay 벡터가 쓴다 */
export const POT_COLOR = '#F3EEE6'
export const GEM_COLOR = '#FF5A6E'
/** 보석 면 색(보드 drawGemV1·크롬 GemRuby 공용) */
export const GEM_FACETS = { shade: '#C2304A', crown: '#FF8C9A', table: '#FFB3BD', ink: '#3A0F1A' } as const
/** 목표 안쪽 틴트 비율(classic 0.15 → v1 0.4, 목표 안쪽 vs 빈 공간 ≥ 1.5:1 — 혹평 r1 '빈 그릇이 어두운 패널') */
export const BACKDROP_TINT_V1 = 0.4
/** 렌더 버전 — 셰이딩 식을 바꾸면 올린다(썸네일 manifest `rv`가 비교) */
export const RENDER_VERSION_V1 = 'v1.2'

export const boardRgbV1 = (m: number): RGB => hexRgbV1(BOARD_COLOR_V1[m] ?? MATS[m].color)

const BG_TOP = hexRgbV1(BACKDROP_TOP)
const BG_BOT = hexRgbV1(BACKDROP_BOTTOM)
const BG_MID = mix(BG_TOP, BG_BOT, 0.5)
const BANDS = 16

const IS_STATIC = Uint8Array.from(MATS, (m) => (MOVE[m.id] === MV_STATIC ? 1 : 0))
/** 정적 재료면 그 id, 아니면 0 — 구움 표와의 비교 키 */
const STATIC_KEY = Uint8Array.from({ length: 256 }, (_, m) => (m < MATS.length && MOVE[m] === MV_STATIC ? m : 0))

// ---------- 고정 무늬(격자와 무관, 모듈 로드 때 1회) ----------

/** 셀 좌표 고정 노이즈 0..7 */
export const NOISE = (() => {
  const n = new Uint8Array(N)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) n[y * W + x] = hash32(x, y, 0, 0x51ab) & 7
  return n
})()

/** 지터 격자 보로노이(칸 S셀) — 셀마다 경계까지 거리(edge), 칸 명암(k, 0.92~1.08), 칸 안 왼쪽 위 빛(dome) */
function voronoi(S: number, salt: number): { edge: Float32Array; k: Float32Array; dome: Float32Array } {
  const gw = Math.ceil(W / S) + 2, gh = Math.ceil(H / S) + 2
  const fx = new Float32Array(gw * gh), fy = new Float32Array(gw * gh), fk = new Float32Array(gw * gh)
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const h = hash32(i, j, 7, salt)
    fx[j * gw + i] = (i - 1 + 0.2 + ((h & 0xff) / 255) * 0.6) * S
    fy[j * gw + i] = (j - 1 + 0.2 + (((h >>> 8) & 0xff) / 255) * 0.6) * S
    fk[j * gw + i] = 0.92 + (((h >>> 16) & 0xff) / 255) * 0.16
  }
  const edge = new Float32Array(N), k = new Float32Array(N), dome = new Float32Array(N)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ci = Math.floor(x / S) + 1, cj = Math.floor(y / S) + 1
    let d1 = 1e9, d2 = 1e9, best = 0
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const q = (cj + dj) * gw + ci + di
      const dx = x + 0.5 - fx[q], dy = y + 0.5 - fy[q]
      const d = dx * dx + dy * dy
      if (d < d1) { d2 = d1; d1 = d; best = q } else if (d < d2) d2 = d
    }
    const i = y * W + x
    edge[i] = Math.sqrt(d2) - Math.sqrt(d1)
    k[i] = fk[best]
    dome[i] = -((x + 0.5 - fx[best]) + (y + 0.5 - fy[best])) / S
  }
  return { edge, k, dome }
}

/** 돌덩이 무늬: 9셀 보로노이. 돌마다 명암(0.92~1.08) × 돌 안 둥근 빛(왼쪽 위 밝게 ±6%), 줄눈(경계 1셀)은 0.74, 줄눈 옆은 0.9 */
const STONE_K = (() => {
  const v = voronoi(9, 0x570e)
  const out = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const e = v.edge[i]
    out[i] = e < 1.1 ? 0.74 : v.k[i] * (1 + v.dome[i] * 0.06) * (e < 2.2 ? 0.9 : 1)
  }
  return out
})()

/** 흙 결: 4×4셀 블록 명암 + 2×2셀 점박이(어둡게)·자갈(밝게) */
const DIRT_K = (() => {
  const out = new Float32Array(N)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const b = hash32(x >> 2, y >> 2, 3, 0xd127) & 0xff
    let k = 0.93 + (b / 255) * 0.1
    const s = hash32(x >> 1, y >> 1, 0, 0x5e3d) & 0xff
    if (s < 26) k *= 0.8
    else if (s > 246) k *= 1.08
    out[y * W + x] = k
  }
  return out
})()

/**
 * 흙 단면 지층(혹평 r1: 보로노이 배경이 돌과 같은 무늬라 '돌 벽'으로 읽혔다) — 두께 5~11셀 가로 층마다 명암(0.9~1.0),
 * 층 경계는 x에 따라 ±2셀 물결치는 1셀 어두운 선(×0.86), 드문 2×2 자갈(×0.84). 밝게는 안 한다(재료 대비 유지).
 */
const FAR = (() => {
  const out = new Float32Array(N)
  // 층 경계 y 목록(결정적)
  const bounds: number[] = []
  const shade: number[] = []
  for (let y = 0, k = 0; y < H + 12; k++) {
    bounds.push(y)
    shade.push(0.9 + ((hash32(k, 0, 9, 0x57a7) & 0xff) / 255) * 0.1)
    y += 5 + (hash32(k, 1, 9, 0x57a7) % 7)
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let band = 0
    for (let k = 0; k < bounds.length; k++) {
      const wave = Math.round(Math.sin(x / (13 + (k % 4) * 3) + k * 1.7) * 2)
      if (y >= bounds[k] + wave) band = k
    }
    const wave = Math.round(Math.sin(x / (13 + (band % 4) * 3) + band * 1.7) * 2)
    const line = y === bounds[band] + wave
    let v = line ? 0.86 : shade[band]
    if (!line && (hash32(x >> 1, y >> 1, 4, 0x9eb1) & 0xff) < 4) v *= 0.84
    out[y * W + x] = v
  }
  return out
})()

/** 배경 무늬: 24셀 격자 값 노이즈(양선형) ±8% × 좌우 비네트(가장자리 −10%) × 먼 동굴 벽 */
const BG_K = (() => {
  const S = 24
  const v = (i: number, j: number) => ((hash32(i, j, 5, 0xb6d0) & 0xff) / 255) * 2 - 1
  const out = new Float32Array(N)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = x / S, gy = y / S
    const i = Math.floor(gx), j = Math.floor(gy)
    const tx = gx - i, ty = gy - j
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
    const a = v(i, j) + (v(i + 1, j) - v(i, j)) * sx
    const b = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * sx
    const n = a + (b - a) * sy
    const ex = Math.abs(x + 0.5 - W / 2) / (W / 2)
    out[y * W + x] = Math.min(1, 1 + n * 0.05) * (1 - 0.08 * ex * ex) * FAR[y * W + x]
  }
  return out
})()

// ---------- 빈 배경 ----------

/** 행 y의 배경 그라데이션 색(16단) */
export function backdropRowRgb(y: number): RGB {
  const band = Math.min(BANDS - 1, Math.floor((y * BANDS) / H))
  return mix(BG_TOP, BG_BOT, band / (BANDS - 1))
}

const hexOf = (c: number) => `#${[c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()

/** 목표 없는 v1 배경(그라데이션 + 무늬) */
export const PLAIN_BACKDROP_V1: Uint32Array = (() => {
  const out = new Uint32Array(N)
  for (let y = 0; y < H; y++) {
    const row = backdropRowRgb(y)
    for (let x = 0; x < W; x++) out[y * W + x] = pack(scale(row, BG_K[y * W + x]))
  }
  return out
})()

/** 배경에서 가장 밝은·어두운 셀 색(#hex) — 대비 검사(check-contrast PAIRS·board-v1.test.ts)가 쓴다 */
export function backdropExtremes(): { brightest: string; darkest: string } {
  const l = (c: number) => 0.2126 * (c & 0xff) + 0.7152 * ((c >>> 8) & 0xff) + 0.0722 * ((c >>> 16) & 0xff)
  let hi = PLAIN_BACKDROP_V1[0], lo = hi
  for (const c of PLAIN_BACKDROP_V1) { if (l(c) > l(hi)) hi = c; if (l(c) < l(lo)) lo = c }
  return { brightest: hexOf(hi), darkest: hexOf(lo) }
}

export interface BackdropTargetV1 { x: number; y: number; w: number; h: number; kind: string; mat: number }

/** v1 목표 틴트 색(#hex) — 배경 가운데 색 위 재료 표시색 40% */
export function backdropTintHexV1(mat: number): string {
  const c = mix(BG_MID, boardRgbV1(mat), BACKDROP_TINT_V1).map(clamp)
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

/**
 * 목표 rect → 빈 셀 색 지도(v1). 안쪽 = 그 자리 배경 위 재료색 40~48%(아래로 갈수록 조금 더 진하게 — 물이 고일 자리),
 * 둘레 1셀 = 재료색 윤곽, 좌·우 안쪽 열 25·50·75% 눈금.
 */
export function bakeBackdropV1(targets: readonly BackdropTargetV1[]): Uint32Array {
  if (!targets.length) return PLAIN_BACKDROP_V1
  const out = PLAIN_BACKDROP_V1.slice()
  for (const t of targets) {
    const mc = boardRgbV1(t.mat)
    const line = pack(mc)
    const x0 = Math.max(0, t.x), y0 = Math.max(0, t.y)
    const x1 = Math.min(W, t.x + t.w), y1 = Math.min(H, t.y + t.h)
    for (let y = y0; y < y1; y++) {
      const f = t.h > 1 ? (y - t.y) / (t.h - 1) : 1
      const tint = mix(backdropRowRgb(y), mc, BACKDROP_TINT_V1 + 0.08 * f)
      for (let x = x0; x < x1; x++) {
        const edge = x === t.x || y === t.y || x === t.x + t.w - 1 || y === t.y + t.h - 1
        out[y * W + x] = edge ? line : pack(tint)
      }
    }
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

// ---------- 정적 재료 구움 ----------

const TOP_LIGHT = [1.3, 1.2, 1.12, 1.05] // 윗면에서 1..4셀
const BOT_SHADE = [0.64, 0.76, 0.86, 0.93] // 아랫면에서 1..4셀
const LEFT_LIGHT = [1.1, 1.04]
const RIGHT_SHADE = [0.74, 0.88]
// 흙: 얕게(마개가 물·벽과 휘도로 붙지 않게, 윗면 빛 2셀)
const DIRT_TOP = [1.08, 1.04]
const DIRT_BOT = [0.84, 0.93, 0.98]
const DIRT_SIDE = 0.9
/** 물에 잠긴 윗면(빛 대신) */
const WET_K = 0.94

/** 구움 표: 정적 셀 색·잠긴 윗면 색·윗면까지 거리 */
export class StaticBake {
  /** 구울 때의 정적 재료 키(비정적 = 0) */
  readonly key = new Uint8Array(N)
  readonly color = new Uint32Array(N)
  readonly wet = new Uint32Array(N)
  /** 윗면 빛 띠면 위로 몇 셀 위가 열린 칸인지(1..4), 아니면 0 */
  readonly top = new Uint8Array(N)
  valid = false
  bakes = 0
  /** v2 단일 캔버스 경로: scale 1 지형(terrain.ts)과 그 지형을 만든 배경 지도 */
  terrain1: Terrain | null = null
  terrainFor: Uint32Array | null = null
  /** 구울 때 정적 셀 수·위치 서명 — 칠하기가 정적 셀에서만 같은 값을 다시 세어 비교한다(셀마다 비교하지 않게) */
  count = 0
  sig = 0

  bake(mat: Uint8Array): void {
    this.bakes++
    const key = this.key
    let count = 0, sig = 0
    for (let i = 0; i < N; i++) { const k = STATIC_KEY[mat[i]]; key[i] = k; if (k) { count++; sig = (sig + Math.imul(i + 1, k)) | 0 } }
    this.count = count
    this.sig = sig
    const up = new Uint8Array(N), dn = new Uint8Array(N), lf = new Uint8Array(N), rt = new Uint8Array(N)
    // 같은 정적 덩어리 안에서 열린 칸(비정적)까지 거리, 5 이상은 5. 격자 밖은 솔리드로 본다(테두리는 베벨 없음)
    for (let x = 0; x < W; x++) {
      let d = 5
      for (let y = 0; y < H; y++) { const i = y * W + x; if (key[i]) { d = Math.min(5, d + (y === 0 ? 5 : 1)); up[i] = d } else d = 0 }
      d = 5
      for (let y = H - 1; y >= 0; y--) { const i = y * W + x; if (key[i]) { d = Math.min(5, d + (y === H - 1 ? 5 : 1)); dn[i] = d } else d = 0 }
    }
    for (let y = 0; y < H; y++) {
      let d = 5
      for (let x = 0; x < W; x++) { const i = y * W + x; if (key[i]) { d = Math.min(5, d + (x === 0 ? 5 : 1)); lf[i] = d } else d = 0 }
      d = 5
      for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (key[i]) { d = Math.min(5, d + (x === W - 1 ? 5 : 1)); rt[i] = d } else d = 0 }
    }
    for (let i = 0; i < N; i++) {
      const m = key[i]
      if (!m) { this.top[i] = 0; continue }
      const base = boardRgbV1(m)
      const nz = 1 + (NOISE[i] - 3.5) * 0.008
      const dirtLike = m === M.dirt
      let k: number, kWet: number
      if (dirtLike) {
        const t = up[i] <= 2 ? DIRT_TOP[up[i] - 1] : 1
        const b = dn[i] <= 3 ? DIRT_BOT[dn[i] - 1] : 1
        const s = lf[i] === 1 || rt[i] === 1 ? DIRT_SIDE : 1
        k = DIRT_K[i] * nz * t * b * s
        kWet = DIRT_K[i] * nz * (up[i] <= 2 ? WET_K : 1) * b * s
        this.top[i] = up[i] <= 2 ? up[i] : 0
      } else {
        const t = up[i] <= 4 ? TOP_LIGHT[up[i] - 1] : 1
        const b = dn[i] <= 4 ? BOT_SHADE[dn[i] - 1] : 1
        const l = lf[i] <= 2 ? LEFT_LIGHT[lf[i] - 1] : 1
        const r = rt[i] <= 2 ? RIGHT_SHADE[rt[i] - 1] : 1
        // 돌덩이 무늬는 wall·stone만, 가장자리 4셀 안쪽에서는 줄눈을 흐리게(덩어리 윤곽이 우선)
        const pat = m === M.wall || m === M.stone ? STONE_K[i] : 1
        const rim = Math.min(up[i], dn[i], lf[i], rt[i])
        const p = rim <= 2 ? 1 + (pat - 1) * 0.35 : pat
        k = p * nz * t * b * l * r
        kWet = p * nz * (up[i] <= 4 ? WET_K : 1) * b * l * r
        this.top[i] = up[i] <= 4 ? up[i] : 0
      }
      this.color[i] = pack(scale(base, k))
      this.wet[i] = pack(scale(base, kWet))
    }
    this.valid = true
  }
}

/** 렌더러가 따로 표를 안 넘기면 쓰는 공용 구움(테스트·썸네일·에디터) */
const SHARED = new StaticBake()

// ---------- 액체 깊이 ----------

export const DEPTH_STEPS = 24
/** LIQ[mat][depth 0..23][noise 0..7] — depth 0 = 표면 */
const LIQ: Uint32Array[][] = MATS.map((m) => {
  if (MOVE[m.id] !== MV_LIQUID) return []
  const base = boardRgbV1(m.id)
  const rows: Uint32Array[] = []
  for (let d = 0; d < DEPTH_STEPS; d++) {
    const out = new Uint32Array(8)
    for (let v = 0; v < 8; v++) {
      const nz = 1 + (v - 3.5) * 0.01
      let c: RGB
      if (d === 0) c = mix(base, [255, 255, 255], 0.42)
      else if (d === 1) c = mix(base, [255, 255, 255], 0.16)
      else c = scale(base, (1.08 - 0.34 * Math.min(1, (d - 2) / 14)) * nz)
      out[v] = pack(c)
    }
    rows.push(out)
  }
  return rows
})

// ---------- 그 밖(classic과 같은 식, 배경만 v1) ----------

const VARIANTS = 8
const noiseK = (v: number) => 1 + (v - 3.5) * 0.018
export const FLAT = MATS.map((m) => {
  const base = boardRgbV1(m.id)
  const out = new Uint32Array(VARIANTS)
  for (let v = 0; v < VARIANTS; v++) {
    let c = scale(base, noiseK(v))
    if (MOVE[m.id] === MV_GAS) c = mix(BG_MID, c, 0.55 + v * 0.03)
    out[v] = pack(c)
  }
  return out
})
export const FIRE_RAMP = (() => {
  const n = LIFETIME[M.fire] + 1
  const hot: RGB = [255, 226, 120]
  const mid = hexRgbV1(MATS[M.fire].color)
  const cold: RGB = [150, 34, 10]
  const out = new Uint32Array(n)
  for (let l = 0; l < n; l++) {
    const t = l / (n - 1)
    out[l] = pack(t > 0.5 ? mix(mid, hot, (t - 0.5) * 2) : mix(cold, mid, t * 2))
  }
  return out
})()
export const BURNING = MATS.map((m) => {
  const out = new Uint32Array(VARIANTS)
  if (BURN[m.id] === 0) return out
  const base = hexRgbV1(m.color)
  const fire = hexRgbV1(MATS[M.fire].color)
  for (let v = 0; v < VARIANTS; v++) out[v] = pack(mix(base, fire, 0.35 + v * 0.08))
  return out
})

/** v1 노이즈 단(8단) 표 — 대비 검사용(정적 재료 기본색 × 노이즈, 구움 무늬 전) */
export const PALETTE_V1: Uint32Array[] = MATS.map((m, id) => {
  if (MOVE[id] !== MV_STATIC && MOVE[id] !== MV_LIQUID) return FLAT[id]
  const base = boardRgbV1(id)
  const out = new Uint32Array(VARIANTS)
  for (let v = 0; v < VARIANTS; v++) out[v] = pack(scale(base, 1 + (v - 3.5) * (MOVE[id] === MV_STATIC ? 0.008 : 0.01)))
  return out
})

/** 액체 깊이(위에서부터 잠긴 셀 수, 0 = 표면) — 액체 셀에만 쓴다 */
const DEPTH = new Uint8Array(N)
/** LIQF[mat][depth * 8 + noise] — 평탄화한 액체 표 */
export const LIQF: Uint32Array[] = LIQ.map((rows) => {
  const out = new Uint32Array(DEPTH_STEPS * 8)
  rows.forEach((r, d) => out.set(r, d * 8))
  return out
})

/** 격자 → 픽셀(v1). 정적 재료는 구움 표 조회, 정적 재료가 바뀌었으면(셀 수·위치 서명) 다시 굽고 한 번 더 칠한다. */
export function paintCellsV1(g: Grid, out: Uint32Array, tick: number, backdrop: Uint32Array = PLAIN_BACKDROP_V1, bake: StaticBake = SHARED): void {
  if (!bake.valid) bake.bake(g.mat)
  if (paintPass(g, out, tick, backdrop, bake)) {
    bake.bake(g.mat)
    paintPass(g, out, tick, backdrop, bake)
  }
}

function paintPass(g: Grid, out: Uint32Array, tick: number, backdrop: Uint32Array, bake: StaticBake): boolean {
  const { mat, life } = g
  const key = bake.key, col = bake.color, wet = bake.wet, top = bake.top
  const noise = NOISE
  const depth = DEPTH
  const fireMax = FIRE_RAMP.length - 1
  const last = DEPTH_STEPS - 1
  let count = 0, sig = 0, moved = false
  for (let i = 0; i < N; i++) {
    const m = mat[i]
    if (m === 0) { out[i] = backdrop[i]; continue }
    const mv = MOVE[m]
    if (mv === MV_LIQUID) {
      let d = 0
      if (i >= W) {
        const up = mat[i - W]
        if (MOVE[up] === MV_LIQUID) { d = depth[i - W] + 1; if (d > last) d = last } else if (up === M.sand) d = 2 // 모래가 떨어지는 중이면 표면 아님(classic 규칙)
      }
      // 공중 물방울(아래가 빈 칸)은 표면 하이라이트 대신 기본 물색 — 1셀 흰 점이 노이즈처럼 반짝이지 않게(혹평 r1)
      if (d === 0 && i + W < N && mat[i + W] === 0) d = 3
      depth[i] = d
      out[i] = LIQF[m][d * 8 + noise[i]]
      continue
    }
    if (mv === MV_STATIC) {
      count++
      sig = (sig + Math.imul(i + 1, m)) | 0
      if (key[i] !== m) moved = true
      if (BURN[m] !== 0 && life[i] !== 0) { out[i] = BURNING[m][(noise[i] + (tick >> 2)) & 7]; continue }
      const t = top[i]
      out[i] = t !== 0 && MOVE[mat[i - t * W]] === MV_LIQUID ? wet[i] : col[i]
      continue
    }
    if (m === M.fire) { const l = life[i]; out[i] = FIRE_RAMP[l > fireMax ? fireMax : l]; continue }
    out[i] = FLAT[m][noise[i]]
  }
  return moved || count !== bake.count || sig !== bake.sig
}
