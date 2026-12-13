/**
 * 첫 프레임 시각 경고(#263, D-1203-14) — PASS/FAIL이 아니라 경고만(판정·exit 불변). 렌더는 동결이지만 판 구성은 아니다.
 * 예외(#339, D-1210-02): 새 후보 전용 `--fail-visual`이면 빈 흙 덩어리 >25%만 FAIL(exit 1). 플래그가 없으면 위와 같다.
 *  - 어두운 면적: 썸네일 PNG(`public/ui-next/levels/<id>.png`, 시작 보드 160×240) 픽셀 중 CIE L* < 20 비율 ≤ 55%
 *  - 빈 흙 덩어리: 시작 격자에서 빈 칸(empty — v2 렌더에서 갈색 흙빛 배경 #382823→#261A19로 칠해지는 면)의 가장 큰
 *    4-연결 덩어리 ≤ 보드 25%. 썸네일 픽셀 = 격자 셀 1:1이라 덩어리는 색 분류 대신 같은 지도(parseLevel)에서 센다
 *    (썸네일은 32색 양자화·배경 16단 그라데이션이라 색으로 면을 가르면 흔들린다). 흙(dirt) 재료 최대 덩어리는 참고로 같이 적는다
 *    — 라이브 17판 최대 2.5%라 25% 기준의 대상이 될 수 없다.
 */
import { inflateSync } from 'node:zlib'
import type { GateRow } from './lib'

export const DARK_L = 20
export const DARK_MAX = 0.55
export const DIRT_BLOB_MAX = 0.25

export interface Rgb {
  w: number
  h: number
  /** 행 우선 RGB 바이트 */
  rgb: Uint8Array
}

/** 8비트 PNG(팔레트·RGB·RGBA·회색) → RGB. 썸네일은 팔레트 PNG(gen-level-thumbs.mts)지만 필터 5종을 다 푼다. */
export function decodePng(buf: Uint8Array): Rgb {
  const b = Buffer.from(buf)
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('PNG 아님')
  let p = 8
  let w = 0, h = 0, depth = 0, type = 0
  let pal: Uint8Array | null = null
  const idat: Buffer[] = []
  while (p < b.length) {
    const len = b.readUInt32BE(p)
    const t = b.toString('ascii', p + 4, p + 8)
    const d = b.subarray(p + 8, p + 8 + len)
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; if (d[12]) throw new Error('인터레이스 PNG 미지원') }
    else if (t === 'PLTE') pal = Uint8Array.from(d)
    else if (t === 'IDAT') idat.push(d)
    else if (t === 'IEND') break
    p += 12 + len
  }
  if (depth !== 8) throw new Error(`비트 깊이 ${depth} 미지원`)
  const ch = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[type]
  if (!ch) throw new Error(`색 형식 ${type} 미지원`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = w * ch
  const px = new Uint8Array(stride * h)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]
    const src = y * (stride + 1) + 1
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[y * stride + x - ch] : 0
      const up = y ? px[(y - 1) * stride + x] : 0
      const c = y && x >= ch ? px[(y - 1) * stride + x - ch] : 0
      let v = raw[src + x]
      if (f === 1) v += a
      else if (f === 2) v += up
      else if (f === 3) v += (a + up) >> 1
      else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c }
      px[y * stride + x] = v & 0xff
    }
  }
  const rgb = new Uint8Array(w * h * 3)
  for (let i = 0; i < w * h; i++) {
    if (type === 3) { const k = px[i] * 3; rgb.set(pal ? [pal[k], pal[k + 1], pal[k + 2]] : [0, 0, 0], i * 3) }
    else if (type === 0 || type === 4) rgb.fill(px[i * ch], i * 3, i * 3 + 3)
    else rgb.set(px.subarray(i * ch, i * ch + 3), i * 3)
  }
  return { w, h, rgb }
}

/** sRGB 8비트 → CIE L*(D65) */
export function lstar(r: number, g: number, b: number): number {
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y
}

export function darkShare(img: Rgb, limit = DARK_L): number {
  let n = 0
  for (let i = 0; i < img.w * img.h; i++) if (lstar(img.rgb[i * 3], img.rgb[i * 3 + 1], img.rgb[i * 3 + 2]) < limit) n++
  return n / (img.w * img.h)
}

/** 마스크(1 = 대상 칸)의 가장 큰 4-연결 덩어리 셀 수 */
export function largestBlob(mask: Uint8Array, w: number, h: number): number {
  const seen = new Uint8Array(mask.length)
  const stack: number[] = []
  let best = 0
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue
    let n = 0
    seen[s] = 1
    stack.push(s)
    while (stack.length) {
      const i = stack.pop()!
      n++
      const x = i % w, y = (i - x) / w
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && mask[j] && !seen[j]) { seen[j] = 1; stack.push(j) }
    }
    if (n > best) best = n
  }
  return best
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

export interface Grid {
  mat: ArrayLike<number>
  w: number
  h: number
  empty: number
  dirt: number
}

/** 빈 칸 최대 4-연결 덩어리와 25% 기준(경계 25%는 통과) — 시각 행과 후보 기록(tally)이 같은 판정을 쓴다 */
export function gridCheck(grid: Grid): { cells: number; total: number; pass: boolean } {
  const cells = largestBlob(Uint8Array.from(grid.mat, (m) => (m === grid.empty ? 1 : 0)), grid.w, grid.h)
  const total = grid.w * grid.h
  return { cells, total, pass: !(cells / total > DIRT_BLOB_MAX + 1e-12) }
}

/**
 * 시각 경고 행 — 넘으면 WARN, 아니면 INFO. 플래그 없이는 FAIL을 내지 않는다(overall·exit 불변).
 * img: 썸네일 PNG(없으면 null), grid: 시작 격자 재료(w×h, 썸네일과 같은 크기), empty·dirt: 재료 번호.
 * failVisual(#339, D-1210-02 — 새 후보 전용 `--fail-visual`): 빈 칸 덩어리 행만 >25%면 FAIL, 아니면 PASS. L*<20 행은 그대로 경고만.
 */
export function visualRows(img: Rgb | null, grid: Grid | null, src: string, opts: { failVisual?: boolean } = {}): GateRow[] {
  const L = '첫 프레임 시각(경고)'
  const need = `≤${Math.round(DARK_MAX * 100)}% (D-1203-14, 경고만)`
  const rows: GateRow[] = []
  if (!img) rows.push({ layer: L, item: `L*<${DARK_L} 면적`, need, got: `썸네일 없음 (${src})`, verdict: 'INFO' })
  else {
    const d = darkShare(img)
    rows.push({ layer: L, item: `L*<${DARK_L} 면적`, need, got: `${pct(d)} (${src} ${img.w}×${img.h})`, verdict: d > DARK_MAX + 1e-12 ? 'WARN' : 'INFO' })
  }
  if (grid) {
    const blob = (id: number) => largestBlob(Uint8Array.from(grid.mat, (m) => (m === id ? 1 : 0)), grid.w, grid.h)
    const { cells: b, total: n, pass } = gridCheck(grid)
    const share = b / n
    const fv = !!opts.failVisual
    rows.push({
      layer: fv ? '첫 프레임 시각(새 후보)' : L,
      item: '빈 흙 최대 덩어리',
      need: `≤ 보드 ${Math.round(DIRT_BLOB_MAX * 100)}% (빈 칸 4-연결, ${fv ? '새 후보 탈락 --fail-visual, D-1210-02' : '경고만'})`,
      got: `${pct(share)} = ${b}/${n}셀 (참고: 흙 재료 최대 ${pct(blob(grid.dirt) / n)})`,
      verdict: pass ? (fv ? 'PASS' : 'INFO') : fv ? 'FAIL' : 'WARN',
    })
  }
  return rows
}
