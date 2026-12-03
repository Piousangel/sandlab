/**
 * 카드 #234(D-1202-11 렌더 동결의 '판독 관문' 예외, 2-8 출시 조건) — 2-8 판독에서 새 reviewer가 실패한 두 가지.
 *
 * 오답 검사(main에서 실패, 이 브랜치에서 통과):
 * ① 떨어지는 물 = 고인 물(한 재질): 실제 레벨 실행 프레임에서 화면 합성 색(떨어지는 물은 끈적 필터 JS판 `gooUpscale` 출력,
 *    고인 물은 셀 층) 중앙값의 ΔE2000 ≤ WATER_ONE_DE. main은 떨어지는 물을 '줄기색'(×1.1 + 8)·표면 흰빛(깊이 0·1)으로 칠해 연한 하늘색 덩어리였다.
 * ② 같은 윤곽: 떨어지는 물의 필터 윤곽이 셀 계단이다 — 필터 출력(알파 ≥ 0.5, s = 6)이 덮은 셀 중 일부만(15~85%) 덮인 셀의 비율
 *    ≤ GOO_PARTIAL_MAX. 매끈한 덩어리 윤곽은 가장자리 셀을 비스듬히 자른다. main은 흐림 0.85셀 + 양선형 확대로 매끈한 덩어리(고인 물은 셀 계단)였다.
 * ③ 돌 마개 ↔ 벽 대비: 같은 크기 덩어리 안쪽 기기 픽셀 휘도 중앙값의 WCAG 비 ≥ PLUG_WALL_MIN(scale 1·2·3 — 썸네일·1366·390).
 *    main은 1.1대(같은 회색, 무늬만 다름 — 1366에서 거의 안 보임).
 * ④ 돌 마개 윤곽: 돌 ↔ 벽 이음매가 돌 안쪽에서 어둡다(이음매 1셀 띠 ÷ 돌 안쪽 ≤ 0.7).
 * 가드(main에서도 통과, 회귀 방지): ⑤ 마개 옆 빈칸에는 테두리를 그리지 않는다 — 돌을 벽으로 바꿔 구운 그림과 빈 칸 픽셀이 같다
 *    (물·산이 마개를 우회하는 빈 칸에 선이 생기면 벽으로 오독된다).
 */
import { describe, it, expect } from 'vitest'
import { Terrain, bakeStatic } from './terrain'
import { GOO_MAT, paintCellsV2 } from './cells2'
import { gooUpscale } from './goo'
import { potsOf } from './canvas'
import { deltaE2000 } from './lumaprobe'
import { SpillController } from '../play/controller'
import { startAutoplay } from '../play/autoplay'
import { H, N, W, createGrid } from '../sim/grid'
import { M } from '../sim/materials'
import type { LevelDef } from '../level/define'
import twoPots from '../levels/w1/two-pots'
import firstDrop from '../levels/w1/first-drop'
import dryWell from '../levels/w2/dry-well'
import cascade from '../levels/w1/cascade'

export const WATER_ONE_DE = 6
export const GOO_PARTIAL_MAX = 0.15
export const PLUG_WALL_MIN = 1.5

const ch = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const relPx = (c: number) => 0.2126 * ch(c & 0xff) + 0.7152 * ch((c >>> 8) & 0xff) + 0.0722 * ch((c >>> 16) & 0xff)
const wcag = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1] }
const hex = (c: number) => `#${[c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff].map((v) => v.toString(16).padStart(2, '0')).join('')}`
/** 채널별 중앙값 색 */
const medColor = (cs: number[]) => {
  const ch3 = [0, 8, 16].map((sh) => median(cs.map((c) => (c >>> sh) & 0xff)))
  return (0xff000000 | (ch3[2] << 16) | (ch3[1] << 8) | ch3[0]) >>> 0
}

/** 레벨 실행 프레임 중 떨어지는 물(액체 층)과 고인 물(셀 층)이 둘 다 충분한 프레임들 */
function waterFrames(level: LevelDef, want = 4) {
  const ctl = new SpillController(level, { now: () => 0 })
  startAutoplay(ctl)
  const t = new Terrain(1, potsOf(ctl.level.targets))
  const frames: { g: ReturnType<typeof createGrid>; out: Uint32Array; liq: Uint32Array }[] = []
  for (let k = 0; k < 120 && frames.length < want; k++) {
    ctl.advance(8)
    const g = ctl.sim.grid
    t.bake(g.mat)
    const out = new Uint32Array(N), liq = new Uint32Array(N)
    paintCellsV2(g, out, ctl.sim.tick, t, null, liq)
    let fall = 0, pool = 0
    for (let i = 0; i < N; i++) if (g.mat[i] === GOO_MAT) { if (liq[i] >>> 24) fall++; else pool++ }
    if (fall >= 20 && pool >= 40) frames.push({ g: { ...g, mat: g.mat.slice(), life: g.life.slice() } as ReturnType<typeof createGrid>, out: out.slice(), liq: liq.slice() })
  }
  return frames
}

const LEVELS: LevelDef[] = [firstDrop, twoPots, cascade, dryWell]

describe('오답 검사 ① 떨어지는 물과 고인 물은 같은 색(한 재질)', () => {
  for (const level of LEVELS) {
    it(`${level.id}: 화면 합성 색 중앙값 ΔE2000 ≤ ${WATER_ONE_DE}`, () => {
      const frames = waterFrames(level)
      expect(frames.length).toBeGreaterThan(0)
      const s = 3, DW = W * s
      const fallPx: number[] = [], poolPx: number[] = []
      for (const { g, out, liq } of frames) {
        const goo = gooUpscale(liq, s)
        for (let p = 0; p < goo.length; p++) if (goo[p] >>> 24 >= 230) { const i = Math.floor(p / DW / s) * W + Math.floor((p % DW) / s); if (g.mat[i] === GOO_MAT) fallPx.push(goo[p]) }
        for (let i = 0; i < N; i++) if (g.mat[i] === GOO_MAT && !(liq[i] >>> 24) && out[i] >>> 24 === 255) poolPx.push(out[i])
      }
      const a = hex(medColor(fallPx)), b = hex(medColor(poolPx))
      const de = deltaE2000(a, b)
      console.log(`[#234 ①] ${level.id} falling ${a} (${fallPx.length}px) pooled ${b} (${poolPx.length} cells) ΔE2000 ${de.toFixed(2)}`)
      expect(de).toBeLessThanOrEqual(WATER_ONE_DE)
    })
  }
})

describe('오답 검사 ② 떨어지는 물 윤곽 = 셀 계단(필터가 덩어리로 굴리지 않는다)', () => {
  for (const level of LEVELS) {
    it(`${level.id}: 필터 출력이 셀을 일부만 덮는(곡선 윤곽) 칸 ÷ 덮인 칸 ≤ ${GOO_PARTIAL_MAX * 100}%`, () => {
      const frames = waterFrames(level)
      expect(frames.length).toBeGreaterThan(0)
      // 390 DPR3 화면 배율에 가까운 s = 6. 셀 계단 윤곽이면 셀은 전부 덮이거나 전부 비고, 매끈한 덩어리면 가장자리 셀이 일부만 덮인다
      const s = 6, DW = W * s, ss = s * s
      let partial = 0, covered = 0
      for (const { liq } of frames) {
        const goo = gooUpscale(liq, s)
        for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
          let on = 0
          for (let sy = 0; sy < s; sy++) for (let sx = 0; sx < s; sx++) if (goo[(cy * s + sy) * DW + cx * s + sx] >>> 24 >= 128) on++
          if (on < ss * 0.15) continue
          covered++
          if (on < ss * 0.85) partial++
        }
      }
      const r = partial / covered
      console.log(`[#234 ②] ${level.id} partial-cell ${(r * 100).toFixed(1)}% (${partial}/${covered})`)
      expect(r).toBeLessThanOrEqual(GOO_PARTIAL_MAX)
    })
  }
})

/** 바닥 벽 위에 벽 덩어리와 돌 덩어리(각 24×16), 그 사이 빈 칸 — 돌이 가운데 끼인 마개 장면도 */
function plugScene() {
  const g = createGrid()
  for (let x = 0; x < W; x++) for (let y = 200; y < 210; y++) g.mat[y * W + x] = M.wall
  for (let y = 150; y < 200; y++) for (let x = 10; x < 70; x++) g.mat[y * W + x] = M.wall
  // 벽 몸통에 박힌 돌 마개(가로 8 × 세로 6) — 2-8처럼 우물 바닥을 막는 꼴
  for (let y = 150; y < 156; y++) for (let x = 36; x < 44; x++) g.mat[y * W + x] = M.stone
  // 따로 선 돌 덩어리(대비 측정)
  for (let y = 150; y < 200; y++) for (let x = 90; x < 150; x++) g.mat[y * W + x] = M.stone
  return g
}

describe('오답 검사 ③ 돌 마개 ↔ 벽 휘도 대비', () => {
  for (const s of [1, 2, 3]) {
    it(`scale ${s}: 안쪽 휘도 중앙값 WCAG 비 ≥ ${PLUG_WALL_MIN}`, () => {
      const g = plugScene()
      const px = bakeStatic(g.mat, [], s), DW = W * s
      const inner = (x0: number, x1: number) => { const v: number[] = []; for (let Y = 165 * s; Y < 190 * s; Y++) for (let X = (x0 + 6) * s; X < (x1 - 6) * s; X++) v.push(relPx(px[Y * DW + X])); return median(v) }
      const r = wcag(inner(90, 150), inner(10, 30))
      console.log(`[#234 ③] s=${s} stone/wall WCAG ${r.toFixed(2)}`)
      expect(r).toBeGreaterThanOrEqual(PLUG_WALL_MIN)
    })
  }
})

describe('오답 검사 ④ 돌 마개 윤곽(벽과 맞닿는 이음매가 돌 안쪽에서 어둡다)', () => {
  it('scale 3: 마개 가장자리 1셀 띠(벽과 맞닿는 쪽) ÷ 마개 안쪽 ≤ 0.7', () => {
    const g = plugScene()
    const s = 3, px = bakeStatic(g.mat, [], s), DW = W * s
    const edge: number[] = [], core: number[] = []
    // 마개 왼쪽·오른쪽·아래 1셀 띠(벽과 맞닿음), 안쪽 = 가운데 4×2셀
    for (let y = 151; y < 155; y++) for (const x of [36, 43]) for (let sy = 0; sy < s; sy++) for (let sx = 0; sx < s; sx++) edge.push(relPx(px[(y * s + sy) * DW + x * s + sx]))
    for (let x = 37; x < 43; x++) for (let sy = 0; sy < s; sy++) for (let sx = 0; sx < s; sx++) edge.push(relPx(px[(155 * s + sy) * DW + x * s + sx]))
    for (let y = 152; y < 154; y++) for (let x = 38; x < 42; x++) for (let sy = 0; sy < s; sy++) for (let sx = 0; sx < s; sx++) core.push(relPx(px[(y * s + sy) * DW + x * s + sx]))
    const r = (median(edge) + 0.05) / (median(core) + 0.05)
    console.log(`[#234 ④] plug edge/core ${r.toFixed(2)}`)
    expect(r).toBeLessThanOrEqual(0.7)
  })
})

describe('가드 ⑤ 마개 옆 빈칸에는 테두리를 그리지 않는다', () => {
  for (const s of [1, 3]) {
    it(`scale ${s}: 돌을 벽으로 바꿔 구워도 빈 칸 픽셀이 같다`, () => {
      const g = plugScene()
      const asWall = g.mat.map((m) => (m === M.stone ? M.wall : m))
      const a = bakeStatic(g.mat, [], s), b = bakeStatic(asWall, [], s), DW = W * s
      let bad = 0
      for (let Y = 0; Y < H * s; Y++) for (let X = 0; X < DW; X++) if (!g.mat[Math.floor(Y / s) * W + Math.floor(X / s)] && a[Y * DW + X] !== b[Y * DW + X]) bad++
      expect(bad).toBe(0)
    })
  }
})
