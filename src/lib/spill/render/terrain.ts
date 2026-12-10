/**
 * 보드 안쪽 렌더 2차(카드 #184, D-1202-02) — 정적 지형 층을 **기기 해상도**로 굽는다(`BOARD_STYLE = 'v2'`).
 *
 * 셀 하나가 약 2 CSS px라 셀 해상도 칠하기로는 테두리 빛·이음매·지층선이 안 보였다(1차 혹평 5.3 '좋아진 건 주로 색').
 * 그래서 정적 지형(빈 배경·돌·흙·냄비)을 셀당 s×s 기기 픽셀로 한 번 굽고, 프레임마다는 다시 칠하지 않는다(DOM 캔버스 겹침).
 * - 빈 배경: 세로 원근 그라데이션 + 위쪽 은은한 빛·가장자리 비네트 + 물결치는 지층(어두운 선 + 밝은 턱) + 모래 결·자갈,
 *   돌·흙 아래·옆으로 접촉 그림자, 냄비 위 따뜻한 빛.
 * - 돌: 둥근 모서리, 윗면 1 CSS px 빛 선 + 베벨, 아랫면 그림자, 돌덩이(보로노이)마다 색·명암 + 줄눈 + 돌마다 안쪽 베벨, 미세 결.
 * - 흙: 4셀 블록 결(부드럽게 보간) + 결 알갱이 + 자갈, 얕은 베벨, 돌과 맞닿는 이음매.
 * - 냄비: 지형에 박힌 도자기 그릇(바깥 접촉 그림자, 원통 명암, 넓은 입구 테), 안쪽은 크림 유약(위는 테 그림자), 채울 높이 선.
 * 같은 함수가 scale=1이면 셀 해상도 그림이 된다(썸네일·에디터·벤치·단일 캔버스 경로, 함수·팔레트 같음 — 픽셀 동일은 아님).
 * 시뮬·격자는 읽기만 한다(결정적: 같은 격자·같은 scale → 같은 픽셀).
 */
import { H, N, W } from '../sim/grid'
import { M, MATS, MOVE, MV_STATIC } from '../sim/materials'
import { hash32 } from '../sim/rng'
import { BOARD_COLOR_V1 } from './board'
import { boardStyle } from './style'

type RGB = [number, number, number]
const hexRgb = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
const cl = (v: number) => (v <= 0 ? 0 : v >= 255 ? 255 : v | 0)
const px = (r: number, g: number, b: number) => (0xff000000 | (cl(b) << 16) | (cl(g) << 8) | cl(r)) >>> 0
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** 렌더 버전 — 셰이딩 식을 바꾸면 올린다(썸네일 manifest `rv`) */
export const RENDER_VERSION_V2 = 'v2.3'

/** 빈 배경 원근 그라데이션(위 → 가운데 → 아래, 아래로 갈수록 깊고 어둡다). 근흑(luma < 20)이 아니게 */
export const BG2_TOP = '#382823'
export const BG2_MID = '#2E201D'
export const BG2_BOTTOM = '#261A19'
/** 냄비 바깥(도자기)·입구 테·안쪽 유약 */
export const POT2_BODY = '#B0603C'
export const POT2_RIM = '#EDC290'
export const POT2_GLAZE = '#E0D2B4'
/** 채울 높이 선(물색을 짙게) */
export const POT2_LINE = '#5FB0FF'
/** 돌덩이 따뜻한 쪽 색(돌마다 wall 표시색과 섞어 색 변화를 준다) */
const STONE_WARM: RGB = [0x70, 0x69, 0x67]
/**
 * 돌(`stone`, 무른 마개) 표시색(카드 #234, 2-8 판독 '돌 마개가 벽과 같은 회색·무늬만 달라 1366에서 거의 안 보임') — 밝은 사암 회색.
 * 벽(#6A7690 계열 푸른 슬레이트) 대비 안쪽 휘도비 ≥ 1.5(legibility.test.ts ③), 흙(주황)·얼음(하늘색 + 흰 테)·산(형광 연두)과는 색상으로 갈린다.
 * 시뮬 색(`MATS.color`)은 그대로 — 렌더에서만 덮는다
 */
export const STONE2 = '#B2A898'
const STONE_RGB = hexRgb(STONE2)

const TOP = hexRgb(BG2_TOP), MID = hexRgb(BG2_MID), BOT = hexRgb(BG2_BOTTOM)
const IS_STATIC = Uint8Array.from({ length: 256 }, (_, m) => (m < MATS.length && MOVE[m] === MV_STATIC ? 1 : 0))
const baseRgb = (m: number): RGB => hexRgb(BOARD_COLOR_V1[m] ?? MATS[m].color)
const BASE = MATS.map((m) => baseRgb(m.id))
const WALL = BASE[M.wall]
/** 얼음 테·결정 면 하이라이트(거의 흰 하늘색) */
const ICE_HI: RGB = [244, 252, 255]

// ---------- 셀 해상도 고정 무늬(모듈 로드 때 1회) ----------

/** 지터 격자 보로노이(칸 S셀) — 셀 중심의 경계 거리(edge), 돌 명암(k), 돌 색 섞기(t), 돌 안 왼쪽 위 방향(dome) */
function voronoi(S: number, salt: number) {
  const gw = Math.ceil(W / S) + 2, gh = Math.ceil(H / S) + 2
  const fx = new Float32Array(gw * gh), fy = new Float32Array(gw * gh), fk = new Float32Array(gw * gh), ft = new Float32Array(gw * gh)
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const h = hash32(i, j, 7, salt)
    fx[j * gw + i] = (i - 1 + 0.2 + ((h & 0xff) / 255) * 0.6) * S
    fy[j * gw + i] = (j - 1 + 0.2 + (((h >>> 8) & 0xff) / 255) * 0.6) * S
    fk[j * gw + i] = 0.9 + (((h >>> 16) & 0xff) / 255) * 0.2
    ft[j * gw + i] = ((h >>> 24) & 0xff) / 255
  }
  const edge = new Float32Array(N), k = new Float32Array(N), t = new Float32Array(N), dome = new Float32Array(N)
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
    edge[i] = (d2 - d1) / (2 * Math.sqrt(d2) + 1e-6) // 두 씨앗의 수직이등분선까지 거리(근사, 셀)
    k[i] = fk[best]
    t[i] = ft[best]
    dome[i] = -((x + 0.5 - fx[best]) + (y + 0.5 - fy[best])) / S
  }
  return { edge, k, t, dome }
}
const STONE = voronoi(8, 0x570e)
/**
 * 돌(`stone` — 산에 녹고 용암+물에서 생기는 무른 돌)은 벽(`wall`, 안 녹는 틀)과 **형태로** 갈린다(카드 #198, D-1202-07 판독 관문:
 * 둘의 휘도비는 1.1대라 색만으로는 못 가른다). 벽 = 큰 돌덩이(8셀) 줄눈, 돌 = 잔자갈(4셀) 줄눈 + 산에 패인 구멍.
 */
const PEBBLE = voronoi(4, 0x9b3c)

/** 흙 결: 4셀 블록 값(가장자리 1칸 더) — 기기 픽셀에서 양선형 보간 */
const DB_W = W / 4 + 2, DB_H = H / 4 + 2
const DIRT_BLOCK = (() => {
  const out = new Float32Array(DB_W * DB_H)
  for (let j = 0; j < DB_H; j++) for (let i = 0; i < DB_W; i++) out[j * DB_W + i] = 0.92 + ((hash32(i, j, 3, 0xd127) & 0xff) / 255) * 0.12
  return out
})()

/** 셀 하나에 박힌 자갈(흙·배경) — 반지름(셀, 0 = 없음)·중심 오프셋 */
function pebbleTable(salt: number, rate: number, rMin: number, rMax: number) {
  const r = new Float32Array(N), ox = new Float32Array(N), oy = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const h = hash32(i % W, (i / W) | 0, 11, salt)
    if ((h & 0xff) < rate) {
      r[i] = rMin + (((h >>> 8) & 0xff) / 255) * (rMax - rMin)
      ox[i] = 0.3 + (((h >>> 16) & 0xff) / 255) * 0.4
      oy[i] = 0.3 + (((h >>> 24) & 0xff) / 255) * 0.4
    }
  }
  return { r, ox, oy }
}
const DIRT_PEB = pebbleTable(0x9e11, 22, 0.45, 0.85)
const BG_PEB = pebbleTable(0x5b0b, 3, 0.4, 0.75)

/** 값 노이즈(격자 S셀) 셀 해상도 표 — 배경 얼룩(±1) */
function valueNoise(S: number, salt: number): Float32Array {
  const v = (i: number, j: number) => ((hash32(i, j, 5, salt) & 0xff) / 255) * 2 - 1
  const out = new Float32Array((W + 1) * (H + 1))
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const gx = x / S, gy = y / S
    const i = Math.floor(gx), j = Math.floor(gy)
    const sx = smooth(gx - i), sy = smooth(gy - j)
    const a = v(i, j) + (v(i + 1, j) - v(i, j)) * sx
    const b = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * sx
    out[y * (W + 1) + x] = a + (b - a) * sy
  }
  return out
}
const BG_NOISE_L = valueNoise(26, 0xb6d0)
const BG_NOISE_M = valueNoise(7, 0x3c11)

/**
 * 빈 배경 변형 — v2(기본)와 #297 ㉮′ 2회차 ② 시안(`v2r2`, D-1210-09·카드 #363). 팔레트(BG2_*·재료색)는 같고 배경 굽기 상수만 다르다.
 * ② = 지층 대비 ×0.5(층 색조 편차·층 명암 편차·단단한 경계 선/턱) + cap 고정(BG_KMAX/1.07 — 색조를 줄여도 가장 밝은 배경이 오르지 않게:
 * 층 색조 최댓값으로 나누면 board-v2 3:1이 2.996으로 FAIL) + 좌우·아래 비네트 ≤0.15(위 제외 — 네 변이면 board-v3 ④ 세로 휘도비 1.177 FAIL).
 * v2 값은 리터럴 그대로 둔다(식으로 다시 만들면 부동소수 1ulp로 기본 픽셀이 바뀔 수 있다 — style.test.ts가 v2 픽셀 해시를 고정).
 */
interface BgSpec {
  /** 층 색조(황토·회갈·붉은 흙·중간) */
  tints: RGB[]
  /** 층 명암 = shade0 + u·shadeK(u = 해시 0..1) */
  shade0: number
  shadeK: number
  /** 단단한 경계: 어두운 선·밝은 턱 배율 */
  lineK: number
  ledgeK: number
  /** 밝기 상한을 층 색조로 나누지 않고 이 값으로 고정(0 = 층 색조 최댓값으로 나눈다, v2) */
  capDiv: number
  /** 좌우·아래 비네트 깊이(0 = 없음). 위 변은 넣지 않는다 */
  vignette: number
}
const BG_V2: BgSpec = { tints: [[1.07, 0.99, 0.9], [0.95, 0.98, 1.05], [1.06, 0.95, 0.95], [1, 1, 1]], shade0: 0.8, shadeK: 0.24, lineK: 0.74, ledgeK: 1.08, capDiv: 0, vignette: 0 }
/**
 * ② 시안: 위 v2 편차(색조 −1·명암 −0.92·선 1−·턱 −1)를 ×0.5.
 * cap 1.075: 사양 1.07이면 썸네일 2-3 L*<20이 23.46%(9008px)로 범위 8.1~23.4 상한을 넘었다(32색 양자화가 벽 12px을 배경색에 묶음).
 * 카드 #363 '상수 미세 조정'으로 +0.005 — 가장 밝은 배경이 0.5% 어두워질 뿐 3:1·board-v3 ④·근흑 판정은 그대로 초록. 기준은 그대로다.
 */
const BG_R2: BgSpec = { tints: [[1.035, 0.995, 0.95], [0.975, 0.99, 1.025], [1.03, 0.975, 0.975], [1, 1, 1]], shade0: 0.86, shadeK: 0.12, lineK: 0.87, ledgeK: 1.04, capDiv: 1.075, vignette: 0.15 }
/** 지금 스타일의 배경 변형과 캐시 키 접두 */
const bgVariant = (): { key: 'v2' | 'r2'; spec: BgSpec } => (boardStyle() === 'v2r2' ? { key: 'r2', spec: BG_R2 } : { key: 'v2', spec: BG_V2 })

/** 지층 경계(셀 y) — 층 k의 윗경계가 x에서 물결친다. 명암·색조는 변형(BgSpec)마다 */
function strataOf(spec: BgSpec) {
  // 층마다 명암 + 색조(황토·회갈·붉은 흙·중간) — 같은 색조 층이 이어지면 나뭇결로 읽혔다
  const TINTS = spec.tints
  const base: number[] = [], shade: number[] = [], f1: number[] = [], p1: number[] = [], tr: number[] = [], tg: number[] = [], tb: number[] = [], hard: boolean[] = []
  for (let y = -6, k = 0; y < H + 14; k++) {
    base.push(y)
    const h = hash32(k, 0, 9, 0x57a7)
    shade.push(spec.shade0 + ((h & 0xff) / 255) * spec.shadeK)
    const t = TINTS[(k + ((h >>> 8) & 1)) % 4]
    tr.push(t[0]); tg.push(t[1]); tb.push(t[2])
    hard.push(((h >>> 12) & 3) !== 0)
    f1.push(1 / (10 + (hash32(k, 2, 9, 0x57a7) % 9)))
    p1.push(((hash32(k, 3, 9, 0x57a7) & 0xff) / 255) * 6.28)
    y += 4 + (hash32(k, 1, 9, 0x57a7) % 9)
  }
  return { base, shade, f1, p1, tr, tg, tb, hard, n: base.length }
}
const STRATA_V2 = strataOf(BG_V2)
const STRATA_R2 = strataOf(BG_R2)
const strataY = (k: number, x: number) => STRATA_V2.base[k] + Math.sin(x * STRATA_V2.f1[k] + STRATA_V2.p1[k]) * 2.2 + Math.sin(x * 0.21 + k * 2.3) * 0.8 + Math.sin(x * 0.73 + k) * 0.25

/** 기기 픽셀 결(−1..1) — 64×64 타일을 되풀이(픽셀마다 해시하면 굽기가 3배 느리다) */
const GRAIN_N = 64
const GRAIN = (() => {
  const out = new Float32Array(GRAIN_N * GRAIN_N * 4)
  for (let k = 0; k < 4; k++) for (let y = 0; y < GRAIN_N; y++) for (let x = 0; x < GRAIN_N; x++) out[k * GRAIN_N * GRAIN_N + y * GRAIN_N + x] = ((hash32(x, y, 1, 0x6a1 + k) & 0xff) / 255) * 2 - 1
  return out
})()
const grain = (x: number, y: number, k: number) => GRAIN[(k & 3) * GRAIN_N * GRAIN_N + (y & (GRAIN_N - 1)) * GRAIN_N + (x & (GRAIN_N - 1))]

const bilin = (f: Float32Array, stride: number, x: number, y: number) => {
  const i = x | 0, j = y | 0, tx = x - i, ty = y - j
  const o = j * stride + i
  const a = f[o] + (f[o + 1] - f[o]) * tx
  const b = f[o + stride] + (f[o + stride + 1] - f[o + stride]) * tx
  return a + (b - a) * ty
}

// ---------- 빈 배경(scale마다 1회, 레벨과 무관) ----------

/** 키 = (스타일 변형, scale) — scale만 키로 쓰면 스타일을 바꿔도 앞 스타일 배경이 나온다(카드 #363 함정 ③) */
const BACKDROP_CACHE = new Map<string, Uint32Array>()
/** 배경 배율 상한 — 가장 밝은 배경 픽셀도 wall 대비 3:1을 지킨다(board-v2.test.ts) */
const BG_KMAX = 1.0

/** scale s의 빈 배경(목표 빛·그림자 전) — 지금 스타일의 변형(v2 / ② 시안) */
export function backdropBase(s: number): Uint32Array {
  const { key, spec } = bgVariant()
  const ck = `${key}:${s}`
  const hit = BACKDROP_CACHE.get(ck)
  if (hit) return hit
  const STRATA = key === 'r2' ? STRATA_R2 : STRATA_V2
  const DW = W * s, DH = H * s
  const out = new Uint32Array(DW * DH)
  const line = Math.max(0.5, 2 / s) // 지층 선 두께(셀) — 머리카락 선이 아니라 2톤 띠로 읽히게(혹평 R2), 최소 2 기기 픽셀
  // 행 우선으로 칠한다(열 우선은 쓰기 보폭이 커서 3배 느렸다). 열마다 지층 경계 y와 지금 층 번호를 들고 내려간다
  const n = STRATA.n
  const ys = new Float32Array(DW * n)
  const kc = new Int16Array(DW)
  const side = new Float32Array(DW)
  for (let X = 0; X < DW; X++) {
    const x = (X + 0.5) / s
    for (let k = 0; k < n; k++) ys[X * n + k] = strataY(k, x)
    const ex = Math.abs(x - W / 2) / (W / 2)
    side[X] = 1 - 0.18 * ex * ex * ex
  }
  // 부드러운 2D 배율(빛·비네트·얼룩)은 셀 모서리 격자(W+1)×(H+1)에서 구해 보간한다
  const SM = new Float32Array((W + 1) * (H + 1))
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const lx = (x - W * 0.5) / (W * 0.6), ly = (y - H * 0.06) / (H * 0.45)
    const light = 1 + 0.1 * Math.max(0, 1 - (lx * lx + ly * ly))
    const t = y / H
    const vy = t > 0.68 ? 1 - 0.12 * ((t - 0.68) / 0.32) ** 2 : 1
    const o = y * (W + 1) + x
    let sm = light * vy
    if (spec.vignette) {
      // ② 비네트: 좌우는 가장자리 40%, 아래는 아래쪽 절반에서만 — 위 변은 빼서 위 띠 밝기(board-v3 ④ 세로 휘도비)를 그대로 둔다
      const ex = Math.abs(x - W / 2) / (W / 2), ey = y > H / 2 ? (y - H / 2) / (H / 2) : 0
      sm *= 1 - spec.vignette * smooth((Math.max(ex, ey) - 0.6) / 0.4)
    }
    SM[o] = sm * (1 + 0.08 * BG_NOISE_L[o] + 0.05 * BG_NOISE_M[o])
  }
  const rowR = new Float32Array(DH), rowG = new Float32Array(DH), rowB = new Float32Array(DH)
  for (let Y = 0; Y < DH; Y++) {
    const t = (Y + 0.5) / s / H
    // 원근 그라데이션: 위 0~45% TOP→MID, 그 아래 MID→BOT
    const [A, B, u] = t < 0.45 ? [TOP, MID, smooth(t / 0.45)] : [MID, BOT, smooth((t - 0.45) / 0.55)]
    rowR[Y] = (A[0] + (B[0] - A[0]) * u) * 1.02; rowG[Y] = A[1] + (B[1] - A[1]) * u; rowB[Y] = (A[2] + (B[2] - A[2]) * u) * 0.98
  }
  for (let Y = 0; Y < DH; Y++) {
    const y = (Y + 0.5) / s
    const yi = Math.min(H - 1, y | 0), ty = y - yi
    const r0 = rowR[Y], g0 = rowG[Y], b0 = rowB[Y]
    const o = Y * DW
    for (let X = 0; X < DW; X++) {
      let k = kc[X]
      const base = X * n
      while (k + 1 < n && y >= ys[base + k + 1]) k++
      kc[X] = k
      // 지층: 층 명암 + 경계 어두운 선 + 바로 아래 밝은 턱
      const d = y - ys[base + k]
      let st = STRATA.shade[k]
      // 단단한 경계 = 어두운 선 + 밝은 턱, 무른 경계 = 위층 명암에서 1셀 동안 번진다
      if (STRATA.hard[k]) { if (d < line) st *= spec.lineK; else if (d < line * 2) st *= spec.ledgeK }
      else if (d < 1 && k > 0) st = STRATA.shade[k - 1] + (st - STRATA.shade[k - 1]) * d
      const x = (X + 0.5) / s
      const xi = Math.min(W - 1, x | 0), tx = x - xi
      const q = yi * (W + 1) + xi
      const a = SM[q] + (SM[q + 1] - SM[q]) * tx
      const bb = SM[q + W + 1] + (SM[q + W + 2] - SM[q + W + 1]) * tx
      const g = grain(X, Y, 0)
      // 모래 알갱이: 밝은 기기 픽셀 몇 %
      let kk = st * (a + (bb - a) * ty) * side[X] * (1 + 0.04 * g) * (g > 0.94 ? 1.12 : 1)
      const tr = STRATA.tr[k], tg = STRATA.tg[k], tb = STRATA.tb[k]
      const cap = BG_KMAX / (spec.capDiv || Math.max(tr, tg, tb)) // 색조까지 곱한 뒤에도 상한을 넘지 않게(② = 고정)
      if (kk > cap) kk = cap
      out[o + X] = px(r0 * kk * tr, g0 * kk * tg, b0 * kk * tb)
    }
  }
  // 자갈: 셀마다 드물게, 윗쪽 밝게·아랫쪽 어둡게
  for (let i = 0; i < N; i++) {
    const R = BG_PEB.r[i]
    if (!R) continue
    const cx = (i % W) + BG_PEB.ox[i], cy = ((i / W) | 0) + BG_PEB.oy[i]
    const x0 = Math.max(0, Math.floor((cx - R) * s)), x1 = Math.min(DW - 1, Math.ceil((cx + R) * s))
    const y0 = Math.max(0, Math.floor((cy - R) * s)), y1 = Math.min(DH - 1, Math.ceil((cy + R) * s))
    for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
      const dx = (X + 0.5) / s - cx, dy = ((Y + 0.5) / s - cy) * 1.35
      const q = (dx * dx + dy * dy) / (R * R)
      if (q > 1) continue
      const k = dy < 0 ? 1.0 : 0.78
      const o = Y * DW + X, c = out[o]
      out[o] = px((c & 0xff) * k, ((c >>> 8) & 0xff) * k, ((c >>> 16) & 0xff) * k)
    }
  }
  BACKDROP_CACHE.set(ck, out)
  return out
}

// ---------- 냄비 ----------

export interface PotSpec { x: number; y: number; w: number; h: number; need: number; latched?: boolean }

/** 냄비 치수(셀) — 390(셀 ≈ 1.67~2.1 CSS px)에서 벽 ≥ 3 CSS px, 테 ≥ 4 CSS px */
export const POT2 = { wall: 2, bottom: 2, rimH: 2.5, lip: 0.9, flare: 1.3, radius: 2.4, shadow: 1.8 } as const

/** 채울 높이(바닥에서 셀) — 안쪽 너비로 need 셀이 차는 높이. 0이면 선 없음(rect를 넘거나 거의 꼭대기) */
export function potFillRows(p: PotSpec): number {
  const rows = p.need / Math.max(1, p.w)
  return rows > 0.5 && rows < p.h - 0.75 ? rows : 0
}

/** 아래 둥근 모서리 상자 부호 거리(음수 = 안쪽), 셀 단위 */
function sdBowl(x: number, y: number, x0: number, y0: number, x1: number, y1: number, r: number): number {
  const dx = Math.max(x0 - x, x - x1), dy = Math.max(y0 - y, y - y1)
  if (y > y1 - r && (x < x0 + r || x > x1 - r)) {
    const cx = x < x0 + r ? x0 + r : x1 - r, cy = y1 - r
    return Math.hypot(x - cx, y - cy) - r
  }
  return Math.max(dx, dy)
}
/** 테: 모서리를 0.4셀만 굴린 상자(알약 모양은 벡터 스티커로 읽혔다 — 혹평 R2) */
function sdPill(x: number, y: number, x0: number, y0: number, x1: number, y1: number, r = 0.4): number {
  const qx = Math.max(x0 + r - x, x - (x1 - r), 0), qy = Math.max(y0 + r - y, y - (y1 - r), 0)
  const inside = Math.min(Math.max(x0 + r - x, x - (x1 - r), y0 + r - y, y - (y1 - r)), 0)
  return Math.hypot(qx, qy) + inside - r
}

/** 냄비가 그려지는 셀 범위(그림자 포함) */
export function potBounds(p: PotSpec): { x0: number; y0: number; x1: number; y1: number } {
  const m = POT2.wall + POT2.flare + POT2.lip + POT2.shadow + 1
  return { x0: Math.floor(p.x - m), y0: Math.floor(p.y - POT2.rimH - POT2.shadow - 1), x1: Math.ceil(p.x + p.w + m), y1: Math.ceil(p.y + p.h + POT2.bottom + POT2.shadow + 1) }
}

/** 입구 타원 세로 반지름(셀) */
const MOUTH_RY = 3
const BODY = hexRgb(POT2_BODY), RIM = hexRgb(POT2_RIM), GLAZE = hexRgb(POT2_GLAZE), LINE = hexRgb(POT2_LINE)

function blend(c: number, r: number, g: number, b: number, a: number): number {
  if (a >= 1) return px(r, g, b)
  const cr = c & 0xff, cg = (c >>> 8) & 0xff, cb = (c >>> 16) & 0xff
  return px(cr + (r - cr) * a, cg + (g - cg) * a, cb + (b - cb) * a)
}

function drawPot(out: Uint32Array, s: number, p: PotSpec, mat: Uint8Array, clip: { x0: number; y0: number; x1: number; y1: number }): void {
  const DW = W * s
  const bx0 = p.x - POT2.wall, bx1 = p.x + p.w + POT2.wall, by0 = p.y - 0.6, by1 = p.y + p.h + POT2.bottom
  // 입구 테 = 양쪽 벽 위 밖으로 벌어진 입술 두 개(카드 #198 혹평 '위가 닫힌 액자') — 입구 사이는 비워 위가 열린 그릇으로
  const rx0 = bx0 - POT2.flare - POT2.lip, rx1 = bx1 + POT2.flare + POT2.lip, ry0 = p.y - POT2.rimH, ry1 = p.y + 0.35
  const mx0 = p.x + 0.15, mx1 = p.x + p.w - 0.15
  const fill = p.latched ? 0 : potFillRows(p)
  const lineY = p.y + p.h - fill
  const lineT = Math.max(0.3, 1.2 / s)
  const b = potBounds(p)
  const cx0 = Math.max(b.x0, clip.x0, 0), cy0 = Math.max(b.y0, clip.y0, 0)
  const cx1 = Math.min(b.x1, clip.x1, W), cy1 = Math.min(b.y1, clip.y1, H)
  const aa = 1 / s
  for (let Y = cy0 * s; Y < cy1 * s; Y++) {
    const y = (Y + 0.5) / s
    for (let X = cx0 * s; X < cx1 * s; X++) {
      const x = (X + 0.5) / s
      const o = Y * DW + X
      let c = out[o]
      const ci = (y | 0) * W + (x | 0)
      // 몸통은 위가 넓고 아래로 좁아지는 화분 실루엣(바깥만 — 안쪽 채움 영역은 직사각형 그대로), 바닥 모서리는 둥글게
      const fl = POT2.flare * (1 - smooth((y - by0) / (by1 - by0)))
      const sdB = sdBowl(x, y, bx0 - fl, by0, bx1 + fl, by1, POT2.radius)
      const sdR = Math.min(sdPill(x, y, rx0, ry0, mx0, ry1, 1), sdPill(x, y, mx1, ry0, rx1, ry1, 1))
      const mouth = x >= p.x && x < p.x + p.w && y < p.y
      const sd = Math.min(sdB, sdR)
      // 바깥 접촉 그림자(지형에 박힌 느낌) — 아래·오른쪽으로 조금 더
      if (sd > -aa && sd < POT2.shadow + 0.6) {
        const d = Math.max(0, sd - 0.15 * (y - p.y > 0 ? 1 : 0))
        const k = 0.38 + 0.62 * smooth(d / POT2.shadow)
        if (k < 1) c = px((c & 0xff) * k, ((c >>> 8) & 0xff) * k, ((c >>> 16) & 0xff) * k)
      }
      const inside = x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h
      if (mouth && !IS_STATIC[mat[ci]]) {
        // 열린 입구(위에서 살짝 내려다본 타원의 윗반): 뒤쪽 테(어두운 띠) + 그 아래 그릇 속 그늘. 시뮬 칸은 빈 칸 그대로(장식만)
        const ry = Math.min(MOUTH_RY, Math.max(2, p.w * 0.08))
        const ex = (x - (p.x + p.w / 2)) / (p.w / 2 + 0.3), ey = (y - p.y) / ry
        const e = ex * ex + ey * ey
        if (e < 1) {
          const back = e > 0.5
          const k = back ? 0.8 : 0.26 + 0.16 * smooth(1 + ey)
          const T = back ? RIM : GLAZE
          c = blend(c, T[0] * k, T[1] * k, T[2] * k, smooth((1 - e) * s * 0.8))
        }
      }
      if (inside) {
        // 안쪽 유약: 테 아래 그림자 → 밝게, 좌우 곡면, 바닥 조금 어둡게, 물레 자국
        if (!IS_STATIC[mat[ci]]) {
          const vy = (y - p.y) / p.h, ux = (x - p.x) / p.w
          let k = (0.78 + 0.22 * smooth(vy / 0.4)) * (0.8 + 0.2 * Math.sin(ux * Math.PI)) * (1 - 0.08 * vy * vy)
          // 깊이: 입구 바로 아래 2셀은 테 그림자로 더 어둡게(위가 열린 통 안쪽)
          k *= 0.66 + 0.34 * smooth((y - p.y) / 2)
          if (((y - p.y) * 0.8) % 1 < 0.1) k *= 0.97
          k *= 1 + 0.025 * grain(X, Y, 1)
          let r = GLAZE[0] * k, g = GLAZE[1] * k, bl = GLAZE[2] * k
          if (fill && Math.abs(y - lineY) < lineT && x > p.x + 0.4 && x < p.x + p.w - 0.4) { r = LINE[0]; g = LINE[1]; bl = LINE[2] }
          c = px(r, g, bl)
        }
      } else if (sdB < aa && !mouth) {
        // 몸통(원통 명암: 왼쪽 위 빛), 가장자리 진한 선, 물레 자국
        const u = (x - bx0) / (bx1 - bx0)
        let k = 0.66 + 0.4 * Math.max(0, Math.cos((u - 0.3) * 2.6))
        k *= 1 - 0.22 * smooth((y - p.y) / (by1 - p.y))
        if (-sdB < 0.35) k *= 0.72
        if (((y - p.y) * 0.7) % 1 < 0.12) k *= 0.96
        k *= 1 + 0.02 * grain(X, Y, 2)
        c = blend(c, BODY[0] * k, BODY[1] * k, BODY[2] * k, smooth(0.5 - sdB * s))
      }
      if (sdR < aa) {
        // 입구 테: 윗면 밝고 아랫면 어두운 둥근 띠
        const v = (y - ry0) / (ry1 - ry0)
        let k = v < 0.3 ? 1.04 : 1.0 - 0.3 * smooth((v - 0.3) / 0.7)
        const u = (x - rx0) / (rx1 - rx0)
        k *= 0.86 + 0.16 * Math.max(0, Math.cos((u - 0.3) * 2.4))
        if (-sdR < 0.28) k *= 0.7
        c = blend(c, RIM[0] * k, RIM[1] * k, RIM[2] * k, smooth(0.5 - sdR * s))
      }
      out[o] = c
    }
  }
}

// ---------- scale별 표(레벨과 무관, 처음 쓸 때 1회) ----------

interface Bevel { top: Float32Array; bot: Float32Array; left: Float32Array; right: Float32Array }
interface ScaleTabs {
  wall: Bevel
  dirt: Bevel
  /** 셀 단위로 처음 쓸 때 채우는 무늬(값/128 = 배율): 0 = 벽 돌덩이(줄눈·돌 명암·결), 1 = 흙(블록 결·알갱이·자갈), 2 = 돌 잔자갈(줄눈·구멍) */
  pat: [Uint8Array, Uint8Array, Uint8Array]
  done: [Uint8Array, Uint8Array, Uint8Array]
  s: number
}
const TABS = new Map<number, ScaleTabs>()

/** 거리 d(1..8칸, 8 = 없음)·셀 안 기기 픽셀 위치 → 베벨 배율 표 [d*s + sub] */
function bevel(s: number, f: (dist: number) => number, fromFar: boolean): Float32Array {
  const out = new Float32Array(9 * s)
  for (let d = 0; d <= 8; d++) for (let q = 0; q < s; q++) {
    const fr = (q + 0.5) / s
    const dist = fromFar ? d - fr : d - 1 + fr
    out[d * s + q] = d >= 8 ? 1 : f(dist)
  }
  return out
}

function scaleTabs(s: number): ScaleTabs {
  const hit = TABS.get(s)
  if (hit) return hit
  // 윗면 빛 선 두께(셀) — 최소 1 기기 픽셀. scale 1(셀 = 픽셀)에는 선이 없다(셀 한 줄 전체가 밝아져 마개 대비를 깎는다)
  const hiT = s === 1 ? 0 : Math.max(0.26, 1 / s)
  const wall: Bevel = {
    top: bevel(s, (d) => (d < 2 ? 1 + 0.3 * (1 - d / 2) ** 2 : 1) * (d < hiT ? 1.28 : 1), false),
    bot: bevel(s, (d) => (d < 2.6 ? 1 - 0.42 * (1 - d / 2.6) ** 2 : 1) * (d < hiT ? 0.82 : 1), true),
    left: bevel(s, (d) => (d < 1.3 ? 1 + 0.12 * (1 - d / 1.3) : 1), false),
    right: bevel(s, (d) => (d < 1.8 ? 1 - 0.3 * (1 - d / 1.8) ** 2 : 1), true),
  }
  const dirt: Bevel = {
    top: bevel(s, (d) => (d < 1.1 ? 1 + 0.1 * (1 - d / 1.1) : 1) * (d < hiT ? 1.1 : 1), false),
    bot: bevel(s, (d) => (d < 1.8 ? 1 - 0.3 * (1 - d / 1.8) ** 2 : 1), true),
    left: bevel(s, (d) => (d < 0.6 ? 0.93 : 1), false),
    right: bevel(s, (d) => (d < 0.8 ? 0.86 : 1), true),
  }
  const t: ScaleTabs = { wall, dirt, pat: [new Uint8Array(N * s * s), new Uint8Array(N * s * s), new Uint8Array(N * s * s)], done: [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)], s }
  TABS.set(s, t)
  return t
}

/** 무늬 값 하나(배율): 셀 (cx, cy) 안 (fx, fy) 위치, 기기 좌표 (Xg, Yg) */
function patternValue(kind: 0 | 1 | 2, cx: number, cy: number, fx: number, fy: number, Xg: number, Yg: number): number {
  const i = cy * W + cx
  let k: number
  if (kind === 2) {
    // 잔자갈: 4셀 보로노이 줄눈(벽보다 두 배 촘촘) + 자갈마다 둥근 명암 + 드문 구멍(산 자국)
    const e = bilin(PEBBLE.edge, W, Math.min(W - 1.001, Math.max(0, cx + fx - 0.5)), Math.min(H - 1.001, Math.max(0, cy + fy - 0.5)))
    k = PEBBLE.k[i] * (1 + PEBBLE.dome[i] * 0.16)
    if (e < 0.32) k *= 0.55
    else if (e < 0.8) k *= PEBBLE.dome[i] > 0 ? 1.1 : 0.9
    const ph = hash32(cx, cy, 13, 0x7175) & 0xff
    if (ph < 26) { const dx = fx - 0.5, dy = fy - 0.5; if (dx * dx + dy * dy < 0.12) k *= 0.5 }
    k *= 1 + 0.05 * grain(Xg + 41, Yg + 7, 1)
  } else if (kind === 0) {
    const e = bilin(STONE.edge, W, Math.min(W - 1.001, Math.max(0, cx + fx - 0.5)), Math.min(H - 1.001, Math.max(0, cy + fy - 0.5)))
    k = STONE.k[i] * (1 + STONE.dome[i] * 0.07)
    if (e < 0.42) k *= 0.6
    else if (e < 1.25) k *= STONE.dome[i] > 0 ? 1 + 0.12 * (1 - (e - 0.42) / 0.83) : 1 - 0.14 * (1 - (e - 0.42) / 0.83)
    k *= 1 + 0.04 * grain(Xg + 17, Yg + 29, 1)
  } else {
    k = bilin(DIRT_BLOCK, DB_W, (cx + fx) / 4 + 0.5, (cy + fy) / 4 + 0.5) * (1 + 0.07 * grain(Xg, Yg, 3))
    // 흙 반점(1차의 2×2셀 점박이를 둥근 반점으로) + 밝은 알갱이
    const sp = hash32(cx >> 1, cy >> 1, 0, 0x5e3d) & 0xff
    if (sp < 40) { const ox = ((sp * 7) % 10) / 10, oy = ((sp * 3) % 10) / 10, dx = ((cx & 1) + fx) / 2 - 0.3 - ox * 0.4, dy = ((cy & 1) + fy) / 2 - 0.3 - oy * 0.4; if (dx * dx + dy * dy < 0.06) k *= 0.8 }
    if (grain(Xg + 5, Yg + 11, 2) > 0.9) k *= 1.1
    const pr = DIRT_PEB.r[i]
    if (pr) {
      const dx = fx - DIRT_PEB.ox[i], dy = (fy - DIRT_PEB.oy[i]) * 1.3
      if (dx * dx + dy * dy < pr * pr * 0.25) k *= dy < -0.05 ? 1.08 : 0.8
    }
  }
  return k
}

/** 셀 (cx, cy)의 무늬 s×s(행 우선) — 처음이면 계산해 둔다 */
function patternCell(t: ScaleTabs, kind: 0 | 1 | 2, cx: number, cy: number): Uint8Array {
  const s = t.s, i = cy * W + cx
  const view = t.pat[kind].subarray(i * s * s, (i + 1) * s * s)
  if (t.done[kind][i]) return view
  t.done[kind][i] = 1
  for (let sy = 0; sy < s; sy++) for (let sx = 0; sx < s; sx++) {
    const v = patternValue(kind, cx, cy, (sx + 0.5) / s, (sy + 0.5) / s, cx * s + sx, cy * s + sy)
    view[sy * s + sx] = Math.max(0, Math.min(255, Math.round(v * 128)))
  }
  return view
}

// ---------- 지형 굽기 ----------

export interface CellRegion { x0: number; y0: number; x1: number; y1: number }
const FULL: CellRegion = { x0: 0, y0: 0, x1: W, y1: H }

const fall = (d: number, R: number) => (d >= R ? 0 : (1 - d / R) * (1 - d / R))

/**
 * 정적 지형 층 — scale s(셀당 기기 픽셀)로 굽는 표. 레벨 로드 때 `bake(mat)` 1회, 정적 재료가 바뀌면 `diff` → `bake(mat, region)`.
 * `px`는 W·s × H·s RGBA(Uint32, 불투명). 셀 층은 빈 칸·정적 칸을 투명으로 두고 이 위에 겹친다.
 */
export class Terrain {
  readonly DW: number
  readonly DH: number
  readonly px: Uint32Array
  /** 구울 때의 정적 재료 키(비정적 = 0) */
  readonly key = new Uint8Array(N)
  count = 0
  sig = 0
  bakes = 0
  valid = false
  private bg: Uint32Array
  private pots: PotSpec[] = []
  /** 같은 열·행에서 반대 성질 칸(정적 ↔ 빈)까지 거리 1..8 */
  private readonly up = new Uint8Array(N)
  private readonly dn = new Uint8Array(N)
  private readonly lf = new Uint8Array(N)
  private readonly rt = new Uint8Array(N)

  constructor(readonly s: number, pots: readonly PotSpec[] = []) {
    this.DW = W * s
    this.DH = H * s
    this.px = new Uint32Array(this.DW * this.DH)
    this.bg = backdropBase(s)
    this.setPots(pots)
  }

  /** 냄비 목록(채움 완료 여부 포함)을 바꾼다 — 바뀐 냄비 범위를 돌려준다(다시 구울 곳) */
  setPots(pots: readonly PotSpec[]): CellRegion | null {
    const sig = (ps: readonly PotSpec[]) => ps.map((p) => `${p.x},${p.y},${p.w},${p.h},${p.need},${p.latched ? 1 : 0}`).join('|')
    if (sig(pots) === sig(this.pots)) return null
    let r: CellRegion | null = null
    for (const p of [...this.pots, ...pots]) r = union(r, potBounds(p))
    this.pots = pots.map((p) => ({ ...p }))
    // 냄비 위 따뜻한 빛(배경에만) — 레벨마다 1회
    this.bg = backdropBase(this.s)
    if (this.pots.length) {
      const bg = this.bg.slice()
      const s = this.s, DW = this.DW
      for (const p of this.pots) {
        const cx = p.x + p.w / 2, cy = p.y - 2, R = Math.max(18, p.w * 1.3)
        const x0 = Math.max(0, Math.floor((cx - R) * s)), x1 = Math.min(DW, Math.ceil((cx + R) * s))
        const y0 = Math.max(0, Math.floor((cy - R) * s)), y1 = Math.min(this.DH, Math.ceil((cy + R * 0.7) * s))
        for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
          const dx = ((X + 0.5) / s - cx) / R, dy = ((Y + 0.5) / s - cy) / (R * 0.75)
          const q = 1 - (dx * dx + dy * dy)
          if (q <= 0) continue
          const k = 1 + 0.03 * q * q
          const o = Y * DW + X, c = bg[o]
          bg[o] = px((c & 0xff) * k * 1.04, ((c >>> 8) & 0xff) * k, ((c >>> 16) & 0xff) * k * 0.94)
        }
      }
      this.bg = bg
      r = FULL // 빛이 넓게 퍼지므로 다음 굽기는 전체
    }
    this.valid = false
    return r
  }

  /** 지금 격자의 정적 재료가 구운 것과 다른 셀 범위(없으면 null) */
  diff(mat: Uint8Array): CellRegion | null {
    let x0 = W, y0 = H, x1 = -1, y1 = -1
    const key = this.key
    for (let i = 0; i < N; i++) {
      const m = mat[i], k = IS_STATIC[m] ? m : 0
      if (k !== key[i]) {
        const x = i % W, y = (i / W) | 0
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
    return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 }
  }

  /**
   * 굽기. region(셀)을 주면 그 범위 + 베벨·그림자 여유(6셀)만 다시 칠한다. 다시 칠한 셀 범위를 돌려준다.
   * 거리 표는 셀 해상도 전체를 다시 센다(38,400셀, 싸다).
   */
  bake(mat: Uint8Array, region: CellRegion | null = null): CellRegion {
    this.bakes++
    const key = this.key
    let count = 0, sig = 0
    for (let i = 0; i < N; i++) { const k = IS_STATIC[mat[i]] ? mat[i] : 0; key[i] = k; if (k) { count++; sig = (sig + Math.imul(i + 1, k)) | 0 } }
    this.count = count
    this.sig = sig
    const R = !this.valid || !region ? FULL : grow(region, 6)
    this.valid = true
    // 같은 열·행에서 반대 성질 칸까지 거리(정적 칸: 열린 칸까지, 빈 칸: 정적 칸까지), 1..7, 8 = 없음. 격자 밖은 정적으로 본다
    const { up, dn, lf, rt } = this
    const CAP = 8
    // 다시 칠할 범위 R의 거리만 맞으면 된다 — 범위 ± CAP 행·열만 다시 센다(거리는 CAP에서 잘리므로 그 밖은 영향 없음)
    const ya = Math.max(0, R.y0 - CAP), yb = Math.min(H, R.y1 + CAP), xa = Math.max(0, R.x0 - CAP), xb = Math.min(W, R.x1 + CAP)
    for (let x = R.x0; x < R.x1; x++) {
      let d = CAP, prev = ya === 0 ? 1 : key[(ya - 1) * W + x] ? 1 : 0
      for (let y = ya; y < yb; y++) { const i = y * W + x, st = key[i] ? 1 : 0; d = st === prev ? Math.min(CAP, d + 1) : 1; if (y === 0 && st) d = CAP; up[i] = d; prev = st }
      d = CAP; prev = yb === H ? 1 : key[yb * W + x] ? 1 : 0
      for (let y = yb - 1; y >= ya; y--) { const i = y * W + x, st = key[i] ? 1 : 0; d = st === prev ? Math.min(CAP, d + 1) : 1; if (y === H - 1 && st) d = CAP; dn[i] = d; prev = st }
    }
    for (let y = R.y0; y < R.y1; y++) {
      let d = CAP, prev = xa === 0 ? 1 : key[y * W + xa - 1] ? 1 : 0
      for (let x = xa; x < xb; x++) { const i = y * W + x, st = key[i] ? 1 : 0; d = st === prev ? Math.min(CAP, d + 1) : 1; if (x === 0 && st) d = CAP; lf[i] = d; prev = st }
      d = CAP; prev = xb === W ? 1 : key[y * W + xb] ? 1 : 0
      for (let x = xb - 1; x >= xa; x--) { const i = y * W + x, st = key[i] ? 1 : 0; d = st === prev ? Math.min(CAP, d + 1) : 1; if (x === W - 1 && st) d = CAP; rt[i] = d; prev = st }
    }
    // 빈 칸 첫 행/열에서 '정적 칸까지 거리'가 격자 가장자리 때문에 1이 되지 않게: 빈 칸의 prev=1 시작은 격자 밖 정적 → 가장자리 그림자(의도)

    const s = this.s, DW = this.DW, out = this.px, bg = this.bg
    const inv = 1 / s
    const tabs = scaleTabs(s)
    // 먼 빈 칸은 배경 그대로 — 범위의 기기 픽셀 행을 통째로 복사하고, 아래 루프는 나머지 칸만 칠한다
    if (R === FULL) out.set(bg)
    else for (let Y = R.y0 * s; Y < R.y1 * s; Y++) out.set(bg.subarray(Y * DW + R.x0 * s, Y * DW + R.x1 * s), Y * DW + R.x0 * s)
    const hiT = s === 1 ? 0 : Math.max(0.26, 1 / s) // 이음매 두께(셀) — 최소 1 기기 픽셀, scale 1에는 없음
    // 돌 마개 윤곽(카드 #234): 다른 정적 재료(벽 등)와 맞닿는 쪽은 돌 안쪽 2/3셀을 어둡게 — 벽에 박힌 마개의 테두리. scale 1(썸네일)은 색만
    const stoneT = s === 1 ? 0 : Math.max(0.67, 1 / s)
    const iceT = Math.max(0.34, 1 / s) // 얼음 테 두께(셀) — scale 1이면 가장자리 칸 전체
    const iceF = Math.max(1, Math.round(s * 0.3)) // 얼음 결정 면 줄 두께(기기 픽셀)
    for (let cy = R.y0; cy < R.y1; cy++) for (let cx = R.x0; cx < R.x1; cx++) {
      const i = cy * W + cx
      const m = key[i]
      const U = up[i], D = dn[i], L = lf[i], Rr = rt[i]
      if (!m) {
        // 빈 칸: 배경 × 접촉 그림자(위·왼쪽 정적에서 아래·오른쪽으로 떨어지는 그림자)
        const near = U < 5 || D < 2 || L < 4 || Rr < 3
        for (let sy = 0; sy < s; sy++) {
          const fy = (sy + 0.5) * inv
          const o0 = (cy * s + sy) * DW + cx * s
          if (!near) break
          for (let sx = 0; sx < s; sx++) {
            const fx = (sx + 0.5) * inv
            let k = 1 - 0.55 * fall(U - 1 + fy, 4) - 0.34 * fall(L - 1 + fx, 2.6) - 0.26 * fall(Rr - fx, 2) - 0.18 * fall(D - fy, 1.2)
            if (k < 0.52) k = 0.52
            const c = bg[o0 + sx]
            out[o0 + sx] = px((c & 0xff) * k, ((c >>> 8) & 0xff) * k, ((c >>> 16) & 0xff) * k)
          }
        }
        continue
      }
      const base = BASE[m]
      const isWall = m === M.wall || m === M.stone
      const isDirt = m === M.dirt
      const isIce = m === M.ice
      const T = isDirt ? tabs.dirt : tabs.wall
      const pat = isDirt ? patternCell(tabs, 1, cx, cy) : m === M.stone ? patternCell(tabs, 2, cx, cy) : isWall ? patternCell(tabs, 0, cx, cy) : null
      // 다른 정적 재료와 맞닿는 이음매(위·왼쪽·오른쪽·아래 이웃)
      const seamU = cy > 0 && key[i - W] !== 0 && key[i - W] !== m
      const seamD = cy < H - 1 && key[i + W] !== 0 && key[i + W] !== m
      const seamL = cx > 0 && key[i - 1] !== 0 && key[i - 1] !== m
      const seamR = cx < W - 1 && key[i + 1] !== 0 && key[i + 1] !== m
      const seam = seamU || seamD || seamL || seamR
      let r0 = base[0], g0 = base[1], b0 = base[2]
      if (m === M.stone) {
        r0 = STONE_RGB[0]; g0 = STONE_RGB[1]; b0 = STONE_RGB[2]
      } else if (isWall) {
        // 돌마다 따뜻한 회색 쪽으로 섞고, 줄눈·베벨 빛을 더한 평균이 1차 wall 휘도와 같게 0.95(1-3 마개 ÷ wall ≥ 1.8)
        const t = STONE.t[i] * 0.55
        r0 = (base[0] + (STONE_WARM[0] - base[0]) * t) * 0.95; g0 = (base[1] + (STONE_WARM[1] - base[1]) * t) * 0.95; b0 = (base[2] + (STONE_WARM[2] - base[2]) * t) * 0.95
      }
      const rad = isDirt ? 0.6 : 0.9
      const corner = (U <= 1 || D <= 1) && (L <= 1 || Rr <= 1)
      const patW = isDirt ? 1 : Math.min(U, D, L, Rr) <= 2 ? 0.45 : 1
      const u8 = U * s, d8 = D * s, l8 = L * s, r8 = Rr * s
      for (let sy = 0; sy < s; sy++) {
        const kv = T.top[u8 + sy] * T.bot[d8 + sy]
        const o0 = (cy * s + sy) * DW + cx * s
        const pRow = sy * s
        for (let sx = 0; sx < s; sx++) {
          let k = kv * T.left[l8 + sx] * T.right[r8 + sx]
          if (pat) k *= 1 + (pat[pRow + sx] / 128 - 1) * patW
          let r = r0 * k, g = g0 * k, b = b0 * k
          if (isIce) {
            // 얼음 형태 단서(카드 #198, D-1202-08 판독): 드러난 가장자리에 밝은 테(광원 왼쪽 위 — 위·왼쪽 진하게), 안쪽에 45° 결정 면 줄.
            // 증기(기체, 반투명 셀)·산(셀 액체)은 테도 면도 없어 색이 비슷해도 형태로 갈린다
            const fx = (sx + 0.5) * inv, fy = (sy + 0.5) * inv
            let w = 0
            if ((U <= 1 && fy < iceT) || (L <= 1 && fx < iceT)) w = 0.8
            else if ((Rr <= 1 && 1 - fx < iceT) || (D <= 1 && 1 - fy < iceT)) w = 0.4
            else if ((cx * s + sx + cy * s + sy) % (3 * s) < iceF) w = 0.5
            if (w) { r += (ICE_HI[0] - r) * w; g += (ICE_HI[1] - g) * w; b += (ICE_HI[2] - b) * w }
          }
          if (seam && m === M.stone) {
            const fx = (sx + 0.5) * inv, fy = (sy + 0.5) * inv
            if ((seamU && fy < stoneT) || (seamD && 1 - fy < stoneT) || (seamL && fx < stoneT) || (seamR && 1 - fx < stoneT)) { r *= 0.5; g *= 0.5; b *= 0.5 }
          } else if (seam) {
            const fx = (sx + 0.5) * inv, fy = (sy + 0.5) * inv
            if ((seamU && fy < hiT) || (seamD && 1 - fy < hiT) || (seamL && fx < hiT) || (seamR && 1 - fx < hiT)) { r *= 0.62; g *= 0.62; b *= 0.62 }
          }
          if (corner) {
            // 둥근 모서리: 두 방향이 모두 열린 칸에 가까우면 원 밖은 배경(접촉 그림자 짙게)
            const fx = (sx + 0.5) * inv, fy = (sy + 0.5) * inv
            let cut = 0
            if (U <= 1 && fy < rad) {
              if (L <= 1 && fx < rad) cut = Math.hypot(rad - fx, rad - fy) - rad
              else if (Rr <= 1 && 1 - fx < rad) cut = Math.hypot(rad - (1 - fx), rad - fy) - rad
            } else if (D <= 1 && 1 - fy < rad) {
              if (L <= 1 && fx < rad) cut = Math.hypot(rad - fx, rad - (1 - fy)) - rad
              else if (Rr <= 1 && 1 - fx < rad) cut = Math.hypot(rad - (1 - fx), rad - (1 - fy)) - rad
            }
            if (cut > 0) {
              const c = bg[o0 + sx]
              out[o0 + sx] = blend(px((c & 0xff) * 0.62, ((c >>> 8) & 0xff) * 0.62, ((c >>> 16) & 0xff) * 0.62), r, g, b, smooth(0.5 - cut * s))
              continue
            }
          }
          out[o0 + sx] = px(r, g, b)
        }
      }
    }
    for (const p of this.pots) drawPot(out, s, p, mat, R)
    return R
  }
}

function grow(r: CellRegion, m: number): CellRegion {
  return { x0: Math.max(0, r.x0 - m), y0: Math.max(0, r.y0 - m), x1: Math.min(W, r.x1 + m), y1: Math.min(H, r.y1 + m) }
}
export function union(a: CellRegion | null, b: CellRegion): CellRegion {
  if (!a) return { ...b }
  return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }
}

/** 순수 함수: 격자 정적 재료 + 냄비 → scale s 지형 픽셀(W·s × H·s). 테스트·썸네일(scale=1)용 */
export function bakeStatic(mat: Uint8Array, pots: readonly PotSpec[], s: number): Uint32Array {
  const t = new Terrain(s, pots)
  t.bake(mat)
  return t.px
}

/** 지형 층 배경 가장 밝은·어두운 픽셀(scale 1, 목표 빛 전) — 대비 검사용 */
export function backdropExtremesV2(): { brightest: number; darkest: number } {
  const l = (c: number) => 0.2126 * (c & 0xff) + 0.7152 * ((c >>> 8) & 0xff) + 0.0722 * ((c >>> 16) & 0xff)
  const b = backdropBase(1)
  let hi = b[0], lo = b[0]
  for (const c of b) { if (l(c) > l(hi)) hi = c; if (l(c) < l(lo)) lo = c }
  return { brightest: hi, darkest: lo }
}
