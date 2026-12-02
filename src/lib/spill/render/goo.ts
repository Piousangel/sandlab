/**
 * 끈적 필터(JS판, 카드 #198 D-1202-07 '공유 이미지에 물 필터') — 화면의 CSS SVG 필터 `#sl-goo`(흐림 → 알파 문턱)와 같은 모양을
 * 캔버스 없이 계산한다. 공유 이미지·결과 액자는 `ctx.filter = url(#…)`가 브라우저마다 달라(사파리 미지원) JS로 굽는다.
 *
 * 순서: 액체 층(160×240, 비곱셈 RGBA)을 셀 해상도에서 가우스 흐림(σ = GOO_SIGMA셀, 곱셈 알파) → 양선형으로 s배 확대 →
 * 픽셀마다 알파 문턱 a' = clamp(14a − 5.5)(SVG feColorMatrix와 같은 값), 색은 흐린 곱셈 색 ÷ a.
 * 흐림을 셀 해상도에서 해서 480×720 합성도 비용이 작다(흐림 3.8만 칸 + 확대·문턱 34.6만 픽셀, 빈 행은 건너뜀).
 */
import { H, W } from '../sim/grid'

/** 흐림 반경(셀) — 화면 필터 stdDeviation = cssPerCell × 0.85와 같은 비율 */
export const GOO_SIGMA = 0.85
const GOO_GAIN = 14
const GOO_BIAS = -5.5

const KR = 3
const KERNEL = (() => {
  const k = new Float32Array(KR * 2 + 1)
  let sum = 0
  for (let i = -KR; i <= KR; i++) { k[i + KR] = Math.exp(-(i * i) / (2 * GOO_SIGMA * GOO_SIGMA)); sum += k[i + KR] }
  for (let i = 0; i < k.length; i++) k[i] /= sum
  return k
})()

/**
 * 액체 층 → s배 크기 RGBA(Uint32, 비곱셈 알파, W·s × H·s). 액체가 없으면 모두 0.
 * `liq`는 paintCellsV2의 액체 층 출력과 같은 형식(0xAABBGGRR).
 */
export function gooUpscale(liq: Uint32Array, s: number): Uint32Array {
  const DW = W * s, DH = H * s
  const out = new Uint32Array(DW * DH)
  // 액체가 있는 행 범위(± 흐림 반경)만 계산
  let y0 = H, y1 = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (liq[y * W + x] >>> 24) { if (y < y0) y0 = y; if (y > y1) y1 = y; break }
  if (y1 < 0) return out
  y0 = Math.max(0, y0 - KR - 1); y1 = Math.min(H - 1, y1 + KR + 1)
  // 곱셈 알파 4채널(0..1)
  const n = W * H
  const pr = new Float32Array(n), pg = new Float32Array(n), pb = new Float32Array(n), pa = new Float32Array(n)
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = liq[i], a = (c >>> 24) / 255
    if (!a) continue
    pa[i] = a; pr[i] = ((c & 0xff) / 255) * a; pg[i] = (((c >>> 8) & 0xff) / 255) * a; pb[i] = (((c >>> 16) & 0xff) / 255) * a
  }
  const tr = new Float32Array(n), tg = new Float32Array(n), tb = new Float32Array(n), ta = new Float32Array(n)
  // 가로 흐림
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0
    for (let k = -KR; k <= KR; k++) {
      const xx = x + k
      if (xx < 0 || xx >= W) continue
      const j = y * W + xx, w = KERNEL[k + KR]
      if (!pa[j]) continue
      r += pr[j] * w; g += pg[j] * w; b += pb[j] * w; a += pa[j] * w
    }
    const i = y * W + x
    tr[i] = r; tg[i] = g; tb[i] = b; ta[i] = a
  }
  // 세로 흐림(결과를 p*에 다시 씀)
  pr.fill(0); pg.fill(0); pb.fill(0); pa.fill(0)
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0
    for (let k = -KR; k <= KR; k++) {
      const yy = y + k
      if (yy < y0 || yy > y1) continue
      const j = yy * W + x, w = KERNEL[k + KR]
      if (!ta[j]) continue
      r += tr[j] * w; g += tg[j] * w; b += tb[j] * w; a += ta[j] * w
    }
    const i = y * W + x
    pr[i] = r; pg[i] = g; pb[i] = b; pa[i] = a
  }
  // 양선형 확대 + 알파 문턱
  const inv = 1 / s
  for (let Y = y0 * s; Y < (y1 + 1) * s; Y++) {
    const fy = Math.min(H - 1, Math.max(0, (Y + 0.5) * inv - 0.5))
    const ya = Math.floor(fy), yb = Math.min(H - 1, ya + 1), ty = fy - ya
    for (let X = 0; X < DW; X++) {
      const fx = Math.min(W - 1, Math.max(0, (X + 0.5) * inv - 0.5))
      const xa = Math.floor(fx), xb = Math.min(W - 1, xa + 1), tx = fx - xa
      const i00 = ya * W + xa, i01 = ya * W + xb, i10 = yb * W + xa, i11 = yb * W + xb
      const w00 = (1 - tx) * (1 - ty), w01 = tx * (1 - ty), w10 = (1 - tx) * ty, w11 = tx * ty
      const a = pa[i00] * w00 + pa[i01] * w01 + pa[i10] * w10 + pa[i11] * w11
      if (a <= 0.39) continue // 14a − 5.5 ≤ 0
      let na = GOO_GAIN * a + GOO_BIAS
      if (na > 1) na = 1
      const r = (pr[i00] * w00 + pr[i01] * w01 + pr[i10] * w10 + pr[i11] * w11) / a
      const g = (pg[i00] * w00 + pg[i01] * w01 + pg[i10] * w10 + pg[i11] * w11) / a
      const b = (pb[i00] * w00 + pb[i01] * w01 + pb[i10] * w10 + pb[i11] * w11) / a
      out[Y * DW + X] = ((Math.round(na * 255) << 24) | (Math.min(255, Math.round(b * 255)) << 16) | (Math.min(255, Math.round(g * 255)) << 8) | Math.min(255, Math.round(r * 255))) >>> 0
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
