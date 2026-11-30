/**
 * 카드 #151 — 재료 명암·HUD 정리. 오답 검사:
 * 1-3 첫 프레임(본 층)을 흑백(Rec.709 luma)으로 바꿨을 때 흙 마개 3개 평균 ÷ 주변 wall 평균 < 1.5면 실패,
 * 빈 공간 < wall < 흙 < 물 4단이 안 갈리면 실패, 1-1~1-3 재료가 빈 보드 대비 3:1 미만이면 실패.
 * 깊이 단서(윗면 빛·아랫면 그림자·흙 점박이)는 2셀 이상이어야 한다 — 셀이 약 2 CSS px라 1셀 효과는 안 보인다(r3·r4 채점).
 */
import { describe, it, expect } from 'vitest'
import { BOARD_COLOR, bakeBackdrop, boardHex, paintCells, PALETTE } from './canvas'
import { fourSteps, lumaGrid, luma709, PLUG_OVER_WALL_MIN, probeTwoPots } from './lumaprobe'
import { SpillController } from '../play/controller'
import { createGrid, W, H } from '../sim/grid'
import { M } from '../sim/materials'
import { PAIRS } from '../../../../scripts/check-contrast.mjs'
import firstDrop from '../levels/w1/first-drop'
import detour from '../levels/w1/detour'
import twoPots from '../levels/w1/two-pots'

function firstFrame(level: typeof twoPots) {
  const ctl = new SpillController(level)
  const out = new Uint32Array(W * H)
  paintCells(ctl.sim.grid, out, 0, bakeBackdrop(ctl.level.targets))
  return { ctl, out }
}

const lum = (c: number) => luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff)
const ch = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const relL = (c: number) => 0.2126 * ch(c & 0xff) + 0.7152 * ch((c >>> 8) & 0xff) + 0.0722 * ch((c >>> 16) & 0xff)
const wcag = (a: number, b: number) => { const x = relL(a), y = relL(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

describe('재료 명암 — 흑백 4단(1-3 Two Pots)', () => {
  it(`오답 검사: 흙 마개 ÷ 주변 wall ≥ ${PLUG_OVER_WALL_MIN}`, () => {
    const p = probeTwoPots(lumaGrid(firstFrame(twoPots).out))
    expect(p.plugOverWall).toBeGreaterThanOrEqual(PLUG_OVER_WALL_MIN)
  })
  it('빈 공간 < wall < 흙 < 물, 이웃 단 비 ≥ 1.25·차 ≥ 30', () => {
    const r = fourSteps(probeTwoPots(lumaGrid(firstFrame(twoPots).out)))
    expect(r.steps.filter((s) => !s.ok)).toEqual([])
  })
})

describe('재료 × 빈 보드 대비 ≥ 3:1 (1-1~1-3, 노이즈 가장 어두운 단)', () => {
  const bg = PALETTE[M.empty][0]
  for (const m of [M.wall, M.dirt, M.water]) {
    it(`mat ${m}: 노이즈 8단 전부 ≥ 3:1, check-contrast PAIRS가 같은 hex를 잰다`, () => {
      for (const c of PALETTE[m]) expect(wcag(c, bg)).toBeGreaterThanOrEqual(3)
      const dark = boardHex(m, 'darkest')
      expect(PAIRS.some(([f, g, min]) => String(f).toUpperCase() === dark && String(g).toUpperCase() === '#07090D' && Number(min) >= 3)).toBe(true)
    })
  }
  it('1-1~1-3 지도에 쓰인 재료는 전부 덮은 표시색이 있다(빈 공간 제외)', () => {
    for (const level of [firstDrop, detour, twoPots]) {
      const ctl = new SpillController(level)
      const used = new Set(ctl.sim.grid.mat)
      used.delete(M.empty)
      for (const m of used) expect(BOARD_COLOR[m], `mat ${m} in ${level.id}`).toBeDefined()
    }
  })
})

describe('깊이 단서는 2셀 이상(2px 셀에서 보이는 크기)', () => {
  // 빈 공간 위에 놓인 8셀 두께 wall 판
  function slab(mat: number) {
    const g = createGrid()
    for (let y = 100; y < 108; y++) for (let x = 20; x < 140; x++) g.mat[y * W + x] = mat
    const out = new Uint32Array(W * H)
    paintCells(g, out, 0)
    const row = (y: number) => { let s = 0; for (let x = 30; x < 130; x++) s += lum(out[y * W + x]); return s / 100 }
    return { row, out }
  }
  it('윗면 빛 2행이 안쪽보다 밝고, 아랫면 그림자 2행이 안쪽보다 어둡다(각 행 차 ≥ 8)', () => {
    const { row } = slab(M.wall)
    const mid = (row(103) + row(104)) / 2
    expect(row(100) - mid).toBeGreaterThanOrEqual(8)
    expect(row(101) - mid).toBeGreaterThanOrEqual(8)
    expect(mid - row(106)).toBeGreaterThanOrEqual(8)
    expect(mid - row(107)).toBeGreaterThanOrEqual(8)
  })
  it('물에 잠긴 솔리드 윗면은 빛을 받지 않는다(흙 마개가 물과 휘도로 붙지 않게)', () => {
    const g = createGrid()
    for (let y = 90; y < 100; y++) for (let x = 20; x < 140; x++) g.mat[y * W + x] = M.water
    for (let y = 100; y < 108; y++) for (let x = 20; x < 140; x++) g.mat[y * W + x] = M.dirt
    const out = new Uint32Array(W * H)
    paintCells(g, out, 0)
    const row = (y: number) => { let s = 0; for (let x = 30; x < 130; x++) s += lum(out[y * W + x]); return s / 100 }
    expect(row(100)).toBeLessThanOrEqual((row(102) + row(103)) / 2 + 2)
  })
  it('흙 점박이는 2×2셀 덩어리, 흙 셀의 8~20%', () => {
    const { out } = slab(M.dirt)
    const plain = new Set(PALETTE[M.dirt])
    let speck = 0, total = 0, lonely = 0
    for (let y = 102; y < 106; y++) for (let x = 20; x < 140; x++) {
      total++
      const i = y * W + x
      if (plain.has(out[i])) continue
      speck++
      // 같은 2×2 블록의 짝 셀도 점박이여야 한다
      const bx = x & ~1, by = y & ~1
      let same = 0
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (!plain.has(out[(by + dy) * W + bx + dx])) same++
      if (same < 4) lonely++
    }
    expect(lonely).toBe(0)
    expect(speck / total).toBeGreaterThanOrEqual(0.08)
    expect(speck / total).toBeLessThanOrEqual(0.2)
  })
})
