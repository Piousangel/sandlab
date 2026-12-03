/**
 * 보드 안쪽 렌더 2차(카드 #184) — 셀 층(움직이는 재료). 정적 지형은 terrain.ts가 기기 해상도로 굽고, 여기서는
 * 물·모래·산·불·기체만 셀 해상도로 칠한다.
 *
 * - `under`가 없으면(겹침 캔버스): 빈 칸·정적 칸은 투명(0), 셀 층 캔버스(alpha)가 지형 층 위에 겹친다.
 * - `under`가 있으면(단일 캔버스 — 썸네일·에디터·벤치·홈): 그 칸은 under(scale 1 지형) 그대로, 반투명 칸은 섞는다.
 * - 겹침 모드 액체 층(`liq`, 끈적 필터)에는 떨어지는 물(아래로 받쳐지지 않은 물) 칸·그 잇기 칸만 보낸다(GOO_MAT, 카드 #198).
 *   고인 물·산·기름·용암은 셀 층에 또렷하게.
 * - 물: 1차의 열별 깊이 그라데이션 그대로 + **연결감**(혹평 '떨어지는 물이 흩어진 점'): 떨어지는 물 칸(아래가 빈 칸)마다
 *   주위 8칸과 위 2칸(꼬리)에 표를 던지고, 표를 2개 이상 받은 빈 칸을 물줄기 색 반투명(표가 많을수록 진하게)으로 채운다 —
 *   흩어진 방울이 이어진 물줄기·물보라 막으로 읽힌다. 이웃이 하나도 없는 외톨이 방울은 옅게.
 *   시뮬 격자는 읽기만 한다(물 셀 수·위치 불변 — 렌더에서만 잇는다). 비용은 떨어지는 물 칸 수에 비례(빈 칸마다 검사하지 않음).
 */
import type { Grid } from '../sim/grid'
import { N, W } from '../sim/grid'
import { BURN, M, MATS, MOVE, MV_GAS, MV_LIQUID, MV_STATIC } from '../sim/materials'
import { BURNING, DEPTH_STEPS, FIRE_RAMP, FLAT, LIQF, NOISE, boardRgbV1 } from './board'
import type { Terrain } from './terrain'

const cl = (v: number) => (v <= 0 ? 0 : v >= 255 ? 255 : v | 0)
/** RGBA(비곱셈 알파) */
const rgba = (r: number, g: number, b: number, a: number) => ((cl(a * 255) << 24) | (cl(b) << 16) | (cl(g) << 8) | cl(r)) >>> 0

/** 물줄기 잇기 색(재료별, 표 수 2..8 → 투명도) / 외톨이 방울 */
const BRIDGE = MATS.map((m) => { const c = boardRgbV1(m.id); return Uint32Array.from({ length: 9 }, (_, v) => rgba(c[0] * 1.06, c[1] * 1.05, c[2] * 1.02, Math.min(0.85, 0.2 + 0.13 * v))) })
const LONE = MATS.map((m) => { const c = boardRgbV1(m.id); return rgba(c[0], c[1], c[2], 0.4) })
/** 떨어지는 물(아래가 빈 칸) — 조금 밝은 줄기색 */
const FALLING = MATS.map((m) => { const c = boardRgbV1(m.id); return rgba(c[0] * 1.1 + 8, c[1] * 1.08 + 8, c[2] * 1.02 + 4, 1) })
/**
 * 고인 **물** 깊이 표(v2, 카드 #234) — 물만(산·기름·용암은 1차 표 그대로: 얼음↔산 휘도비 등 판독 쌍을 지킨다). 표면 2행 하이라이트는 1차(board.ts LIQ)와 같고, 몸통은 깊이에 따라 1.02 → 0.86배로 완만히 어두워진다.
 * 1차의 1.08 → 0.74배는 깊은 웅덩이를 진한 파랑으로 만들어, 떨어지는 물과 두 재질로 읽혔다(2-8 판독 1/3). [mat][depth * 8 + noise]
 */
const LIQ2_TOP = 1.02, LIQ2_BOTTOM = 0.86
/** 떨어지는 물(끈적 필터 액체 층) 몸통 배율 — 고인 물 몸통 범위의 가운데. 같은 노이즈 ±1%라 같은 결로 읽힌다 */
const STREAM_K = 0.94
const liqRgb = (c: number[], k: number, v: number) => { const nz = k * (1 + (v - 3.5) * 0.01); return rgba(c[0] * nz, c[1] * nz, c[2] * nz, 1) }
const LIQF2 = MATS.map((m) => {
  const out = new Uint32Array(DEPTH_STEPS * 8)
  if (m.id !== M.water) return LIQF[m.id]
  const c = boardRgbV1(m.id)
  const white = (t: number) => [c[0] + (255 - c[0]) * t, c[1] + (255 - c[1]) * t, c[2] + (255 - c[2]) * t]
  for (let d = 0; d < DEPTH_STEPS; d++) for (let v = 0; v < 8; v++) {
    out[d * 8 + v] = d === 0 ? liqRgb(white(0.42), 1, v) : d === 1 ? liqRgb(white(0.16), 1, v) : liqRgb(c, LIQ2_TOP - (LIQ2_TOP - LIQ2_BOTTOM) * Math.min(1, (d - 2) / 14), v)
  }
  return out
})
/** 떨어지는 물 색(액체 층, 카드 #234) [mat][noise] — 줄기색(×1.1 + 8)·표면 흰빛 대신 고인 물 몸통과 같은 색·결 */
const STREAM = MATS.map((m) => { const c = boardRgbV1(m.id); return Uint32Array.from({ length: 8 }, (_, v) => liqRgb(c, STREAM_K, v)) })
/**
 * 물줄기 잇기 색(액체 층) — 같은 몸통 색, **불투명 셀**(표 ≥ 3). 반투명 잇기 칸은 알파 문턱(0.39) 근처에서 셀 안쪽만 둥글게 남아
 * 곡선 윤곽을 만들었다 — 셀 단위로 채워야 고인 물과 같은 계단 윤곽이다. 표 2개(가장자리 물보라)는 그리지 않는다
 */
const STREAM_BRIDGE_MIN = 3
const STREAM_BRIDGE = MATS.map((m) => { const c = boardRgbV1(m.id); return rgba(c[0] * STREAM_K, c[1] * STREAM_K, c[2] * STREAM_K, 1) })
/** 기체 — 투명도로(배경과 섞던 1차와 같은 비율) */
const GAS = MATS.map((m) => { const c = boardRgbV1(m.id); return rgba(c[0], c[1], c[2], 0.6) })

/**
 * 끈적 필터(액체 층) 대상 = **떨어지는 물**만(카드 #198, D-1202-07 퍼즐 판독 관문). 고인 물·산·기름·용암은 셀 층에 또렷하게 —
 * 흐림이 산·물 경계를 섞어(2-7) 퍼즐을 잘못 읽게 하고, 고인 물 모서리를 알약 모양으로 굴리던 것도 함께 사라진다.
 */
export const GOO_MAT = M.water
const DEPTH = new Uint8Array(N)
/** 받쳐진 액체(아래로 정적·모래 등 비기체 칸까지 액체가 이어짐) — 아니면 떨어지는 중(끈적 필터 대상) */
const SUP = new Uint8Array(N)
const IS_LIQ = Uint8Array.from({ length: 256 }, (_, m) => (m < MATS.length && MOVE[m] === MV_LIQUID ? 1 : 0))
const IS_AIR = Uint8Array.from({ length: 256 }, (_, m) => (m === 0 || (m < MATS.length && MOVE[m] === MV_GAS) ? 1 : 0))
/** 떨어지는 물 칸 목록·표·표 받은 칸 목록(프레임마다 재사용) */
const FALL = new Int32Array(N)
const VOTE = new Uint8Array(N)
const VOTED = new Int32Array(N)
const VOTE_MAT = new Uint8Array(N)

/** 반투명 RGBA를 불투명 under 위에 섞는다 */
function over(under: number, c: number): number {
  const a = (c >>> 24) / 255
  if (a >= 1) return c
  const ur = under & 0xff, ug = (under >>> 8) & 0xff, ub = (under >>> 16) & 0xff
  return (0xff000000 | (cl(ub + (((c >>> 16) & 0xff) - ub) * a) << 16) | (cl(ug + (((c >>> 8) & 0xff) - ug) * a) << 8) | cl(ur + ((c & 0xff) - ur) * a)) >>> 0
}

/**
 * 셀 층 칠하기. 정적 재료가 지형을 구울 때와 달라졌으면 true(셀 수·위치 서명 — 셀마다 비교하지 않는다).
 * under가 있으면 under(scale 1 지형 픽셀) 위에 합성한 불투명 그림, 없으면 투명 구멍이 있는 셀 층.
 */
export function paintCellsV2(g: Grid, out: Uint32Array, tick: number, terrain: Terrain, under: Uint32Array | null, liq: Uint32Array | null = null): boolean {
  // liq(겹침 모드): 액체·물줄기 잇기는 따로 액체 층에 — 그 층만 끈적 필터(흐림 + 알파 문턱)로 이어 그린다(혹평 R2 '물을 줄기로')
  const L = !under && liq ? liq : null
  if (L) L.fill(0)
  const { mat, life } = g
  const noise = NOISE
  const depth = DEPTH
  const fireMax = FIRE_RAMP.length - 1
  const last = DEPTH_STEPS - 1
  const key = terrain.key
  let count = 0, sig = 0, moved = false, nf = 0
  if (L) {
    // 아래에서 위로: 액체 칸이 받쳐졌나(맨 아랫줄·비기체 고체 위·받쳐진 액체 위)
    for (let i = N - 1; i >= 0; i--) {
      if (!IS_LIQ[mat[i]]) { SUP[i] = 0; continue }
      const b = i + W
      SUP[i] = b >= N ? 1 : IS_LIQ[mat[b]] ? SUP[b] : IS_AIR[mat[b]] ? 0 : 1
    }
  }
  for (let i = 0; i < N; i++) {
    const m = mat[i]
    if (m === 0) { out[i] = under ? under[i] : 0; continue }
    const mv = MOVE[m]
    if (mv === MV_LIQUID) {
      let d = 0
      if (i >= W) {
        const up = mat[i - W]
        if (MOVE[up] === MV_LIQUID) { d = depth[i - W] + 1; if (d > last) d = last } else if (up === M.sand) d = 2
      }
      const below = i + W < N ? mat[i + W] : M.wall
      let c: number, lone = false
      const falling = below === 0 && d < 3
      if (falling) {
        // 떨어지는 물: 표면 하이라이트 대신 줄기색, 사방에 같은 액체가 없으면 외톨이(옅게)
        const x = i % W
        lone = (i < W || mat[i - W] !== m) && mat[i + W] !== m && (x === 0 || mat[i - 1] !== m) && (x === W - 1 || mat[i + 1] !== m)
          && (i < 2 * W || mat[i - 2 * W] !== m) && (i + 2 * W >= N || mat[i + 2 * W] !== m)
        c = lone ? LONE[m] : FALLING[m]
        d = 3
        if (!lone) FALL[nf++] = i
      } else c = LIQF2[m][d * 8 + noise[i]]
      depth[i] = d
      if (L && m === GOO_MAT && !SUP[i]) { L[i] = lone ? (STREAM[m][noise[i]] & 0xffffff) | (c & 0xff000000) : STREAM[m][noise[i]]; out[i] = 0 } else out[i] = under ? over(under[i], c) : c
      continue
    }
    if (mv === MV_STATIC) {
      count++
      sig = (sig + Math.imul(i + 1, m)) | 0
      if (key[i] !== m) moved = true
      if (BURN[m] !== 0 && life[i] !== 0) { out[i] = BURNING[m][(noise[i] + (tick >> 2)) & 7]; continue }
      out[i] = under ? under[i] : 0
      continue
    }
    if (m === M.fire) { const l = life[i]; out[i] = FIRE_RAMP[l > fireMax ? fireMax : l]; continue }
    if (mv === MV_GAS) { out[i] = under ? over(under[i], GAS[m]) : GAS[m]; continue }
    out[i] = FLAT[m][noise[i]]
  }
  // 물줄기 잇기: 떨어지는 물 칸마다 주위 8칸 + 위 2칸(꼬리)에 표, 표 ≥ 2인 빈 칸을 칠한다
  let nv = 0
  for (let k = 0; k < nf; k++) {
    const i = FALL[k], x = i % W, lm = mat[i]
    for (let dy = -3; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dy <= -2 && dx !== 0) continue
      if (dx === 0 && dy === 0) continue
      const xx = x + dx
      if (xx < 0 || xx >= W) continue
      const j = i + dy * W + dx
      if (j < 0 || j >= N || mat[j] !== 0) continue
      if (VOTE[j] === 0) { VOTED[nv++] = j; VOTE_MAT[j] = lm }
      // 위(꼬리) 표는 2배 — 떨어지는 방향으로 이어 보이게
      VOTE[j] += dx === 0 && dy < 0 ? 2 : 1
    }
  }
  for (let k = 0; k < nv; k++) {
    const j = VOTED[k], v = VOTE[j]
    VOTE[j] = 0
    if (v < 2) continue
    const c = BRIDGE[VOTE_MAT[j]][v > 8 ? 8 : v]
    if (L && VOTE_MAT[j] === GOO_MAT) { if (v >= STREAM_BRIDGE_MIN) L[j] = STREAM_BRIDGE[GOO_MAT] }
    else out[j] = under ? over(under[j], c) : c
  }
  return moved || count !== terrain.count || sig !== terrain.sig
}
