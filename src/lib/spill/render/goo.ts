/**
 * 끈적 필터(JS판, 카드 #198 D-1202-07 '공유 이미지에 물 필터') — 화면의 CSS SVG 필터 `#sl-goo`(흐림 → 알파 문턱)와 같은 모양을
 * 캔버스 없이 계산한다. 공유 이미지·결과 액자는 `ctx.filter = url(#…)`가 브라우저마다 달라(사파리 미지원) JS로 굽는다.
 *
 * 카드 #234(2-8 판독 '떨어지는 물과 고인 물이 두 재질'): 화면 액체 층을 **픽셀 그대로 확대**(pixelated)하고 흐림을 0.45셀로 줄였다 —
 * 떨어지는 물 윤곽이 고인 물처럼 셀 계단(모서리만 살짝 둥근)으로 읽힌다. 물방울 잇기는 셀 층의 물줄기 잇기 칸(cells2.ts)이 맡는다.
 *
 * 순서(화면과 같다): 액체 층(160×240, 비곱셈 RGBA)을 s배 최근접 확대 → 가우스 흐림(σ = GOO_SIGMA셀, 곱셈 알파) →
 * 픽셀마다 알파 문턱 a' = clamp(14a − 5.5)(SVG feColorMatrix와 같은 값), 색은 흐린 곱셈 색 ÷ a.
 * 최근접 확대 뒤 흐림 = 셀 칸(상자)마다 가우스 적분 가중치의 합이라, 셀 해상도에서 바로 분리형으로 계산한다
 * (가로: 셀 행 × 기기 열 × 5칸, 세로: 기기 행 × 기기 열 × 5칸, 빈 행은 건너뜀).
 */
import { H, W } from '../sim/grid'

/** 흐림 반경(셀) — 화면 필터 stdDeviation = cssPerCell × GOO_SIGMA(SpillPlayer `#sl-goo`) */
export const GOO_SIGMA = 0.45
const GOO_GAIN = 14
const GOO_BIAS = -5.5

/** 흐림이 닿는 이웃 셀 수(한쪽) — 2셀 = 4.4σ */
const KR = 2

/** 표준 정규 누적분포(Abramowitz–Stegun 7.1.26, 오차 1.5e-7) */
function phi(x: number): number {
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z)
  const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)
  return x >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e)
}

/** 가중치 표 [q * (2KR+1) + (k + KR)] — 셀 안 q번째 기기 픽셀 중심이 이웃 셀 k(−KR..KR) 상자에서 받는 가우스 적분 */
const WEIGHTS = new Map<number, Float32Array>()
function weights(s: number): Float32Array {
  const hit = WEIGHTS.get(s)
  if (hit) return hit
  const n = 2 * KR + 1, w = new Float32Array(s * n)
  for (let q = 0; q < s; q++) {
    const f = (q + 0.5) / s
    for (let k = -KR; k <= KR; k++) w[q * n + k + KR] = phi((k + 1 - f) / GOO_SIGMA) - phi((k - f) / GOO_SIGMA)
  }
  WEIGHTS.set(s, w)
  return w
}

/** 작업 버퍼(배율별 1벌, 호출마다 쓰는 행만 다시 채운다) — 셀 해상도 곱셈 알파 4채널 + 가로 흐림(셀 행 × 기기 열) 4채널 */
const BUF = new Map<number, { pr: Float32Array; pg: Float32Array; pb: Float32Array; pa: Float32Array; hr: Float32Array; hg: Float32Array; hb: Float32Array; ha: Float32Array }>()
function buffers(s: number) {
  let b = BUF.get(s)
  if (!b) {
    const n = W * H, m = H * W * s
    b = { pr: new Float32Array(n), pg: new Float32Array(n), pb: new Float32Array(n), pa: new Float32Array(n), hr: new Float32Array(m), hg: new Float32Array(m), hb: new Float32Array(m), ha: new Float32Array(m) }
    BUF.set(s, b)
  }
  return b
}

/**
 * 액체 층 → s배 크기 RGBA(Uint32, 비곱셈 알파, W·s × H·s). 액체가 없으면 모두 0.
 * `liq`는 paintCellsV2의 액체 층 출력과 같은 형식(0xAABBGGRR).
 */
export function gooUpscale(liq: Uint32Array, s: number): Uint32Array {
  const DW = W * s, DH = H * s
  const out = new Uint32Array(DW * DH)
  const rows = liqRows(liq)
  if (!rows) return out
  const [y0, y1] = rows
  const nk = 2 * KR + 1, w = weights(s)
  const { pr, pg, pb, pa, hr, hg, hb, ha } = buffers(s)
  // 곱셈 알파 4채널(0..1), 셀 해상도 + 셀 행마다 액체가 있는 x 범위(그 밖 기기 열은 건너뜀)
  const xl = new Int16Array(H).fill(W), xr = new Int16Array(H).fill(-1)
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = liq[i], a = (c >>> 24) / 255
    if (!a) { pa[i] = 0; continue }
    pa[i] = a; pr[i] = ((c & 0xff) / 255) * a; pg[i] = (((c >>> 8) & 0xff) / 255) * a; pb[i] = (((c >>> 16) & 0xff) / 255) * a
    if (x < xl[y]) xl[y] = x
    xr[y] = x
  }
  // 가로: 셀 행 y × 기기 열 X(액체 x 범위 ± KR)
  for (let y = y0; y < y1; y++) {
    hr.fill(0, y * DW, (y + 1) * DW); hg.fill(0, y * DW, (y + 1) * DW); hb.fill(0, y * DW, (y + 1) * DW); ha.fill(0, y * DW, (y + 1) * DW)
    if (xr[y] < 0) continue
    const X0 = Math.max(0, xl[y] - KR) * s, X1 = Math.min(W, xr[y] + KR + 1) * s
    for (let X = X0; X < X1; X++) {
      const cx = (X / s) | 0, wo = (X - cx * s) * nk
      let r = 0, g = 0, b = 0, a = 0
      for (let k = -KR; k <= KR; k++) {
        const xx = cx + k
        if (xx < 0 || xx >= W) continue
        const j = y * W + xx
        if (!pa[j]) continue
        const wk = w[wo + k + KR]
        r += pr[j] * wk; g += pg[j] * wk; b += pb[j] * wk; a += pa[j] * wk
      }
      const o = y * DW + X
      hr[o] = r; hg[o] = g; hb[o] = b; ha[o] = a
    }
  }
  // 세로 + 알파 문턱: 기기 행 Y × 기기 열 X(위아래 KR셀 행의 x 범위 합)
  for (let cy = y0; cy < y1; cy++) {
    let lo = W, hi = -1
    for (let k = -KR; k <= KR; k++) { const yy = cy + k; if (yy >= y0 && yy < y1 && xr[yy] >= 0) { if (xl[yy] < lo) lo = xl[yy]; if (xr[yy] > hi) hi = xr[yy] } }
    if (hi < 0) continue
    const X0 = Math.max(0, lo - KR) * s, X1 = Math.min(W, hi + KR + 1) * s
    for (let Y = cy * s; Y < (cy + 1) * s; Y++) {
      const wo = (Y - cy * s) * nk
      for (let X = X0; X < X1; X++) {
        let r = 0, g = 0, b = 0, a = 0
        for (let k = -KR; k <= KR; k++) {
          const yy = cy + k
          if (yy < y0 || yy >= y1) continue
          const o = yy * DW + X
          if (!ha[o]) continue
          const wk = w[wo + k + KR]
          r += hr[o] * wk; g += hg[o] * wk; b += hb[o] * wk; a += ha[o] * wk
        }
        if (a <= 0.39) continue // 14a − 5.5 ≤ 0
        let na = GOO_GAIN * a + GOO_BIAS
        if (na > 1) na = 1
        out[Y * DW + X] = ((Math.round(na * 255) << 24) | (Math.min(255, Math.round((b / a) * 255)) << 16) | (Math.min(255, Math.round((g / a) * 255)) << 8) | Math.min(255, Math.round((r / a) * 255))) >>> 0
      }
    }
  }
  return out
}

/** 액체 층에서 액체가 있는 행 범위(셀, 흐림 반경 포함) — 없으면 null. 공유 합성이 그 행만 그리게 */
export function liqRows(liq: Uint32Array): [number, number] | null {
  let y0 = H, y1 = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (liq[y * W + x] >>> 24) { if (y < y0) y0 = y; if (y > y1) y1 = y; break }
  return y1 < 0 ? null : [Math.max(0, y0 - KR - 1), Math.min(H, y1 + KR + 2)]
}

/**
 * 공유 이미지 보드 바탕의 지형(카드 #198, D-1202-11 회귀 수정): 지형 층(scale s 기기 픽셀)을 셀 해상도(W×H)로 상자 평균한다.
 * 호출자는 이것을 픽셀 그대로 S배로 깔고, 그 위에 끈적 필터 물(gooUpscale)과 셀 층을 얹는다.
 * 지형을 기기 해상도 그대로 담으면 알갱이 노이즈로 PNG가 예산을 넘어 공유 카드의 보드 배율이 1로 떨어졌다(1080 캔버스의 약 1/5).
 */
export function shareStatic(terrainPx: Uint32Array, s: number): Uint32Array {
  const DW = W * s, n = s * s
  const out = new Uint32Array(W * H)
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    let r = 0, g = 0, b = 0
    for (let sy = 0; sy < s; sy++) {
      const o = (cy * s + sy) * DW + cx * s
      for (let sx = 0; sx < s; sx++) { const c = terrainPx[o + sx]; r += c & 0xff; g += (c >>> 8) & 0xff; b += (c >>> 16) & 0xff }
    }
    out[cy * W + cx] = (0xff000000 | (Math.round(b / n) << 16) | (Math.round(g / n) << 8) | Math.round(r / n)) >>> 0
  }
  return out
}
