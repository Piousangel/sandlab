/**
 * /play 전시실 레벨 썸네일의 픽셀(리디자인 P8). 순수 함수 — 페이지는 이 모듈을 import하지 않고,
 * scripts/gen-level-thumbs.mts가 빌드 전에 PNG로 굽는다(라이브 캔버스 금지, 개당 ≤ 15KB).
 *
 * BOARD_STYLE 'v1'(카드 #183): 보드와 **같은 색 함수**(render/canvas.ts paintCells + bakeBackdrop)로 시작 보드를 칠하고,
 * 보석 자리에 보석색 4×4 점을 얹고, 2×2셀 평균(썸네일은 ≈110px로 보여 셀 노이즈가 안 보인다 — PNG가 작아진다) 뒤
 * 중앙값 분할로 32색 팔레트에 맞춘다(팔레트 PNG, 17장 합계가 classic과 비슷한 크기). 배경 그라데이션은 보드에서부터 16단. 보드 첫 프레임과 축소 평균
 * ΔE2000 ≤ 5(board-v1.test.ts). 아래 설명은 'classic'(카드 #151 이전 썸네일) 경로.
 *
 * - 시작 보드 그대로: parseLevel(정의 → 160×240 셀) + 엔진 팔레트·셀 노이즈(render/canvas.ts와 같은 식)로 칠한다.
 *   액체 윗면 하이라이트·발광은 뺀다(썸네일 크기 ≈110px에서 안 보인다).
 * - 목표(fill·ignite·reach·protect)는 1셀 윤곽(재료색을 어둠과 섞은 색), 'bad'는 붉은 윤곽, 보석은 금색 2×2 점.
 *   플레이 화면 오버레이(링·스프라이트)의 축약 — 어디를 채우는지만 보인다. 정답 경로(dev 해)는 그리지 않는다(스포일러 0).
 */
import type { LevelDef } from '@/lib/spill/level/define'
import { parseLevel } from '@/lib/spill/level/parse'
import { H, W, createGrid } from '@/lib/spill/sim/grid'
import { M, MATS } from '@/lib/spill/sim/materials'
import { hash32 } from '@/lib/spill/sim/rng'
import { BOARD_COLOR, bakeBackdrop, boardStyle, isLayeredStyle, paintCells } from '@/lib/spill/render/canvas'
import { BACKDROP_BOTTOM, BACKDROP_TOP, GEM_COLOR, POT_COLOR, RENDER_VERSION_V1, StaticBake } from '@/lib/spill/render/board'
import { BG2_BOTTOM, BG2_MID, BG2_TOP, POT2_BODY, POT2_GLAZE, POT2_LINE, POT2_RIM, RENDER_VERSION_V2 } from '@/lib/spill/render/terrain'

export const THUMB_W = W
export const THUMB_H = H

type RGB = [number, number, number]

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
]

const EMPTY = hex(MATS[0].color)
const GEM: RGB = [0xe8, 0xb3, 0x3a]
const BAD: RGB = [0xd0, 0x4a, 0x3a]

/** 셀 하나의 색(시작 보드). 엔진과 같은 식의 좌표 고정 노이즈(±6%, 8단계 — render/canvas.ts NOISE·PALETTE)를 맵 문자 단위(2×2셀)로 쓴다 — 셀 단위면 흙 많은 레벨이 12KB(15KB 상한 근처), 2×2면 4.6KB. 기체는 바탕과 섞는다. */
function cellColor(m: number, x: number, y: number): RGB {
  if (m === 0) return EMPTY
  const def = MATS[m]
  const k = 1 + ((hash32(x >> 1, y >> 1, 0, 0x51ab) & 7) - 3.5) * 0.018
  const b = hex(def.color)
  const c: RGB = [Math.min(255, Math.round(b[0] * k)), Math.min(255, Math.round(b[1] * k)), Math.min(255, Math.round(b[2] * k))]
  return def.movement === 'gas' ? mix(EMPTY, c, 0.62) : c
}

/** 썸네일 렌더 버전 — manifest `rv`. 스타일·셰이딩 식이 바뀌면 달라져 `gen-level-thumbs --check`가 잡는다 */
export const thumbRenderVersion = (): string => (boardStyle() === 'v2r2' ? `${RENDER_VERSION_V2}-r2` : isLayeredStyle() ? RENDER_VERSION_V2 : boardStyle() === 'v1' ? RENDER_VERSION_V1 : 'classic')

/** 썸네일 팔레트 해시 — manifest `ph`. 보드 표시색·배경·보석색이 바뀌면 달라진다(FNV-1a 32비트) */
export function thumbPaletteHash(): string {
  const v2 = isLayeredStyle() ? { bg: [BG2_TOP, BG2_MID, BG2_BOTTOM], pot: [POT2_BODY, POT2_RIM, POT2_GLAZE, POT2_LINE] } : undefined
  const sig = JSON.stringify({ style: boardStyle(), board: BOARD_COLOR, top: BACKDROP_TOP, bottom: BACKDROP_BOTTOM, gem: GEM_COLOR, pot: POT_COLOR, mats: MATS.map((m) => m.color), ...(v2 ? { v2 } : {}) })
  let h = 0x811c9dc5
  for (let i = 0; i < sig.length; i++) h = Math.imul(h ^ sig.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16).padStart(8, '0')
}

/**
 * 중앙값 분할(median cut) — RGB 키(r<<16|g<<8|b) 빈도표 → 키별 대표색(≤ max색). 결정적(정렬 키 고정).
 * 가장 넓은 채널 범위 × 픽셀 수가 큰 상자부터 픽셀 수 중앙값에서 자른다.
 */
function medianCut(counts: Map<number, number>, max: number, keep: readonly number[] = []): Map<number, number> {
  type Box = { keys: number[]; n: number }
  const ch = (k: number, c: number) => (k >> (16 - c * 8)) & 0xff
  const range = (b: Box) => {
    let best = 0, bc = 0
    for (let c = 0; c < 3; c++) {
      let lo = 255, hi = 0
      for (const k of b.keys) { const v = ch(k, c); if (v < lo) lo = v; if (v > hi) hi = v }
      if (hi - lo > best) { best = hi - lo; bc = c }
    }
    return { span: best, c: bc }
  }
  const all = [...counts.keys()].sort((a, b) => a - b)
  const boxes: Box[] = [{ keys: all, n: all.reduce((s, k) => s + counts.get(k)!, 0) }]
  while (boxes.length < max) {
    let pick = -1, score = 0
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].keys.length < 2) continue
      const s = range(boxes[i]).span * boxes[i].n
      if (s > score) { score = s; pick = i }
    }
    if (pick < 0) break
    const b = boxes[pick]
    const { c } = range(b)
    const keys = [...b.keys].sort((x, y) => ch(x, c) - ch(y, c) || x - y)
    let acc = 0, cut = 1
    for (let i = 0; i < keys.length - 1; i++) { acc += counts.get(keys[i])!; if (acc * 2 >= b.n) { cut = i + 1; break } }
    const a = keys.slice(0, cut), z = keys.slice(cut)
    const n = (ks: number[]) => ks.reduce((s, k) => s + counts.get(k)!, 0)
    boxes.splice(pick, 1, { keys: a, n: n(a) }, { keys: z, n: n(z) })
  }
  // 대표색 = 상자 가중 평균 + 꼭 남길 색(보석 등 드문 색). 각 색은 가장 가까운 대표색으로(상자 소속으로 묶으면 드문 색이 엉뚱한 색에 먹힌다)
  const pal: number[] = [...keep]
  for (const b of boxes) {
    let r = 0, g = 0, bl = 0
    for (const k of b.keys) { const w = counts.get(k)!; r += ch(k, 0) * w; g += ch(k, 1) * w; bl += ch(k, 2) * w }
    pal.push((Math.round(r / b.n) << 16) | (Math.round(g / b.n) << 8) | Math.round(bl / b.n))
  }
  const map = new Map<number, number>()
  for (const k of all) {
    let best = pal[0], bd = Infinity
    for (const q of pal) {
      const dr = ch(k, 0) - ch(q, 0), dg = ch(k, 1) - ch(q, 1), db = ch(k, 2) - ch(q, 2)
      const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db
      if (d < bd) { bd = d; best = q }
    }
    map.set(k, best)
  }
  return map
}

/** 레벨 → RGB 바이트(행 우선, 160×240×3). */
export function thumbPixels(def: LevelDef): Uint8Array {
  return boardStyle() !== 'classic' ? thumbPixelsV1(def) : thumbPixelsClassic(def)
}

function thumbPixelsV1(def: LevelDef): Uint8Array {
  const p = parseLevel(def)
  const g = createGrid()
  g.mat.set(p.mat)
  g.life.set(p.life)
  const px = new Uint32Array(W * H)
  paintCells(g, px, 0, bakeBackdrop(p.targets), new StaticBake())
  // v2: 냄비는 지형 층(scale 1)에 이미 구워져 있다(카드 #184). 썸네일(≈110px)에서는 어두운 안쪽이 안 보여(혹평 R2 '냄비를 못 찾음')
  // 안쪽 빈 칸을 물색 쪽으로 밝혀 '물 담을 곳'을 한 덩어리로 보이게 한다
  const v2 = isLayeredStyle()
  if (v2) {
    const wc = hex(BOARD_COLOR[M.water] ?? '#4799EE')
    for (const t of p.targets) {
      if (t.kind !== 'fill' || t.mat === 0) continue
      for (let y = t.y; y < t.y + t.h; y++) for (let x = t.x; x < t.x + t.w; x++) {
        const i = y * W + x
        if (p.mat[i] !== 0) continue
        const c = px[i]
        const m = mix([c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff], wc, 0.55)
        px[i] = ((255 << 24) | (m[2] << 16) | (m[1] << 8) | m[0]) >>> 0
      }
    }
  }
  // 냄비(물 채우기 목표): 보드 덮개의 도자기 그릇 축약 — 좌·우·아래 1셀 벽 + 양옆 1셀 넓은 입구 테(보드와 같은 POT_COLOR)
  const pot = hex(POT_COLOR)
  const potPx = (255 << 24) | (pot[2] << 16) | (pot[1] << 8) | pot[0]
  const setPx = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = potPx }
  for (const t of v2 ? [] : p.targets) {
    if (t.kind !== 'fill' || t.mat === 0) continue
    for (let y = t.y; y <= t.y + t.h; y++) { setPx(t.x - 1, y); setPx(t.x - 2, y); setPx(t.x + t.w, y); setPx(t.x + t.w + 1, y) }
    for (let x = t.x - 2; x <= t.x + t.w + 1; x++) { setPx(x, t.y + t.h); setPx(x, t.y + t.h + 1) }
    for (let x = t.x - 4; x <= t.x + t.w + 3; x++) { setPx(x, t.y - 2); setPx(x, t.y - 1) }
  }
  const gem = hex(GEM_COLOR)
  for (const r of p.gems) {
    const cx = r.x + (r.w >> 1) - 2
    const cy = r.y + (r.h >> 1) - 2
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
      const x = cx + dx, y = cy + dy
      if (x >= 0 && y >= 0 && x < W && y < H && p.mat[y * W + x] === 0) px[y * W + x] = (255 << 24) | (gem[2] << 16) | (gem[1] << 8) | gem[0]
    }
  }
  // 2×2셀 평균 → RGB 키
  const key = new Int32Array(W * H)
  const counts = new Map<number, number>()
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    let r = 0, g = 0, b = 0
    for (const i of [y * W + x, y * W + x + 1, (y + 1) * W + x, (y + 1) * W + x + 1]) { const c = px[i]; r += c & 0xff; g += (c >>> 8) & 0xff; b += (c >>> 16) & 0xff }
    const k = (Math.round(r / 4) << 16) | (Math.round(g / 4) << 8) | Math.round(b / 4)
    key[y * W + x] = k
    counts.set(k, (counts.get(k) ?? 0) + 4)
  }
  const gemKey = (gem[0] << 16) | (gem[1] << 8) | gem[2]
  const potKey = (pot[0] << 16) | (pot[1] << 8) | pot[2]
  const pal = medianCut(counts, v2 ? 31 : 30, [gemKey, ...(v2 ? [] : [potKey])].filter((k) => counts.has(k)))
  const out = new Uint8Array(W * H * 3)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = pal.get(key[(y & ~1) * W + (x & ~1)])!
    const i = (y * W + x) * 3
    out[i] = (c >> 16) & 0xff
    out[i + 1] = (c >> 8) & 0xff
    out[i + 2] = c & 0xff
  }
  return out
}

function thumbPixelsClassic(def: LevelDef): Uint8Array {
  const p = parseLevel(def)
  const out = new Uint8Array(W * H * 3)
  const put = (x: number, y: number, c: RGB) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return
    const i = (y * W + x) * 3
    out[i] = c[0]
    out[i + 1] = c[1]
    out[i + 2] = c[2]
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, cellColor(p.mat[y * W + x], x, y))

  const outline = (r: { x: number; y: number; w: number; h: number }, c: RGB) => {
    for (let x = r.x; x < r.x + r.w; x++) {
      if (p.mat[r.y * W + x] === 0) put(x, r.y, c)
      if (p.mat[(r.y + r.h - 1) * W + x] === 0) put(x, r.y + r.h - 1, c)
    }
    for (let y = r.y; y < r.y + r.h; y++) {
      if (p.mat[y * W + r.x] === 0) put(r.x, y, c)
      if (p.mat[y * W + r.x + r.w - 1] === 0) put(r.x + r.w - 1, y, c)
    }
  }
  for (const t of p.targets) {
    const base = t.kind === 'bad' ? BAD : t.mat > 0 ? hex(MATS[t.mat].color) : GEM
    outline(t, mix(EMPTY, base, t.kind === 'bad' ? 0.8 : 0.55))
  }
  for (const g of p.gems) {
    const cx = g.x + (g.w >> 1) - 2
    const cy = g.y + (g.h >> 1) - 2
    for (let dy = 0; dy < 4; dy++)
      for (let dx = 0; dx < 4; dx++) {
        const x = cx + dx
        const y = cy + dy
        if (x >= 0 && y >= 0 && x < W && y < H && p.mat[y * W + x] === 0) put(x, y, GEM)
      }
  }
  return out
}
