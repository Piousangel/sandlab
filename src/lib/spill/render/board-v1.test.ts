/**
 * 카드 #183(D-1202-02) 보드 안쪽 렌더 1차 — 오답 검사(main에서 실패, 이 브랜치에서 통과):
 * ① 1-1~1-3 첫 프레임(본 층)에서 근흑(Rec.709 luma < 20) 셀 ≤ 보드의 10% — main은 약 60~70%(새까만 배경).
 * ② 레벨 썸네일(thumbPixels) vs 플레이 첫 프레임을 4×4셀 블록으로 줄여 잰 평균 ΔE2000 ≤ 5 — main은 썸네일 흙 #5C4632 vs 보드 흙 #F2AE78.
 */
import { describe, it, expect } from 'vitest'
import { bakeBackdrop, paintCells } from './canvas'
import { deltaE2000, luma709 } from './lumaprobe'
import { SpillController } from '../play/controller'
import { W, H } from '../sim/grid'
import { LEVELS } from '../levels'
import { thumbPixels } from '@/ui-next/play/thumbPixels'
import firstDrop from '../levels/w1/first-drop'
import detour from '../levels/w1/detour'
import twoPots from '../levels/w1/two-pots'

// 이 파일은 1차(v1) 렌더 고정 검사 — 기본 스타일이 v2(카드 #184)가 된 뒤에도 NEXT_PUBLIC_BOARD_STYLE=v1 되돌리기 경로가 그대로인지 본다.
// (import는 끌어올려지므로 아래 setBoardStyle 호출이 describe 본문보다 먼저 돈다. v2 검사는 board-v2.test.ts)
setBoardStyle('v1')

function firstFrame(level: typeof firstDrop): Uint32Array {
  const ctl = new SpillController(level)
  const out = new Uint32Array(W * H)
  paintCells(ctl.sim.grid, out, 0, bakeBackdrop(ctl.level.targets))
  return out
}

const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0')
const toHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`

/** 4×4셀 블록 평균 RGB(40×60) */
function shrink(get: (i: number) => [number, number, number]): string[] {
  const out: string[] = []
  for (let by = 0; by < H / 4; by++) for (let bx = 0; bx < W / 4; bx++) {
    let r = 0, g = 0, b = 0
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const c = get((by * 4 + y) * W + bx * 4 + x)
      r += c[0]; g += c[1]; b += c[2]
    }
    out.push(toHex(r / 16, g / 16, b / 16))
  }
  return out
}

describe('오답 검사 ① 근흑 면적(1-1~1-3 첫 프레임)', () => {
  for (const level of [firstDrop, detour, twoPots]) {
    it(`${level.id}: luma < 20 셀 ≤ 10%`, () => {
      const px = firstFrame(level)
      let dark = 0
      for (let i = 0; i < W * H; i++) {
        const c = px[i]
        if (luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff) < 20) dark++
      }
      expect(dark / (W * H)).toBeLessThanOrEqual(0.1)
    })
  }
})

describe('오답 검사 ② 썸네일 = 플레이 첫 프레임(축소 평균 ΔE2000 ≤ 5)', () => {
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s', (_id, level) => {
    const frame = firstFrame(level)
    const thumb = thumbPixels(level)
    const a = shrink((i) => { const c = frame[i]; return [c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff] })
    const b = shrink((i) => [thumb[i * 3], thumb[i * 3 + 1], thumb[i * 3 + 2]])
    let s = 0
    for (let k = 0; k < a.length; k++) s += deltaE2000(a[k], b[k])
    expect(s / a.length).toBeLessThanOrEqual(5)
  })
})

// ---------- v1 수락 기준(카드 #183) ----------
import { BOARD_COLOR, BOARD_STYLE, boardStyle, setBoardStyle, PLAIN_BACKDROP } from './canvas'
import { BACKDROP_TINT_V1, BOARD_COLOR_V1, GEM_COLOR, POT_COLOR, PALETTE_V1, PLAIN_BACKDROP_V1, StaticBake, backdropExtremes, paintCellsV1 } from './board'
import { fourSteps, lumaGrid, probeTwoPots, simulateCvd } from './lumaprobe'
import { potGeom, spriteBox, SPRITE_MIN } from './overlay'
import { createGrid } from '../sim/grid'
import { M } from '../sim/materials'
import { PAIRS } from '../../../../scripts/check-contrast.mjs'

const ch = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const relHex = (h: string) => 0.2126 * ch(parseInt(h.slice(1, 3), 16)) + 0.7152 * ch(parseInt(h.slice(3, 5), 16)) + 0.0722 * ch(parseInt(h.slice(5, 7), 16))
const relPx = (c: number) => 0.2126 * ch(c & 0xff) + 0.7152 * ch((c >>> 8) & 0xff) + 0.0722 * ch((c >>> 16) & 0xff)
const wcag = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const pxHex = (c: number) => toHex(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff)

describe('v1으로 되돌릴 수 있고, classic으로도 즉시 되돌릴 수 있다(BOARD_STYLE)', () => {
  it('기본 = v2(카드 #184), v1 고정 시 표시색 표가 v1', () => {
    expect(BOARD_STYLE).toBe('v2')
    expect(boardStyle()).toBe('v1')
    expect(BOARD_COLOR[M.water]).toBe(BOARD_COLOR_V1[M.water])
  })
  it("setBoardStyle('classic')이면 빈 셀이 classic 상수(#07090D), 다시 v1이면 그라데이션", () => {
    setBoardStyle('classic')
    try {
      const px = firstFrame(firstDrop)
      expect(px[(H - 30) * W + 60]).toBe(PLAIN_BACKDROP[0])
    } finally { setBoardStyle('v1') }
    const px = firstFrame(firstDrop)
    expect(px[(H - 30) * W + 60]).not.toBe(PLAIN_BACKDROP[0])
  })
})

describe('흑백 휘도 서열·마개 대비(1-3 첫 프레임)', () => {
  const p = probeTwoPots(lumaGrid(firstFrame(twoPots)))
  it('빈 공간 < wall < 물 < 흙, 이웃 단 비 ≥ 1.25·차 ≥ 30', () => {
    expect(p.empty).toBeLessThan(p.wall)
    expect(p.wall).toBeLessThan(p.water)
    expect(p.water).toBeLessThan(p.plug)
    expect(fourSteps(p).steps.filter((s) => !s.ok)).toEqual([])
  })
  it('흙 마개 ÷ wall ≥ 1.8(classic 1.70)', () => {
    expect(p.plugOverWall).toBeGreaterThanOrEqual(1.8)
  })
})

describe('대비(v1 팔레트)', () => {
  const { brightest, darkest } = backdropExtremes()
  it('빈 배경 가장 어두운 셀도 근흑 아님(luma ≥ 20)', () => {
    expect(luma709(parseInt(darkest.slice(1, 3), 16), parseInt(darkest.slice(3, 5), 16), parseInt(darkest.slice(5, 7), 16))).toBeGreaterThanOrEqual(20)
  })
  for (const m of [M.wall, M.dirt, M.water]) {
    it(`mat ${m}: 노이즈 8단 전부 가장 밝은 배경 대비 ≥ 3:1, check-contrast PAIRS가 같은 hex를 잰다`, () => {
      for (const c of PALETTE_V1[m]) expect(wcag(relPx(c), relHex(brightest))).toBeGreaterThanOrEqual(3)
      const dark = pxHex(PALETTE_V1[m][0]).toUpperCase()
      expect(PAIRS.some(([f, g, min]) => String(f).toUpperCase() === dark && String(g).toUpperCase() === brightest && Number(min) >= 3)).toBe(true)
    })
  }
  it('목표 안쪽(가장 옅은 틴트) vs 빈 공간(가장 밝은 셀) ≥ 1.5:1', () => {
    const ctl = new SpillController(firstDrop)
    const t = ctl.level.targets[0]
    const bd = bakeBackdrop(ctl.level.targets)
    let minRatio = 99
    for (let x = t.x + 2; x < t.x + t.w - 2; x++) minRatio = Math.min(minRatio, wcag(relPx(bd[(t.y + 1) * W + x]), relHex(brightest)))
    expect(minRatio).toBeGreaterThanOrEqual(1.5)
    expect(BACKDROP_TINT_V1).toBeGreaterThan(0.15)
  })
})

describe('색약(2색각) 시뮬에서 물·흙·돌·냄비·보석·배경 구분', () => {
  const bg = backdropExtremes().brightest
  const named: [string, string][] = [['wall', BOARD_COLOR_V1[M.wall]!], ['dirt', BOARD_COLOR_V1[M.dirt]!], ['water', BOARD_COLOR_V1[M.water]!], ['pot', POT_COLOR], ['gem', GEM_COLOR], ['bg', bg]]
  for (const kind of ['normal', 'protan', 'deutan'] as const) {
    it(`${kind}: 모든 쌍 ΔE2000 ≥ 10`, () => {
      const col = (h: string) => (kind === 'normal' ? h : simulateCvd(h, kind))
      const bad: string[] = []
      for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) {
        const d = deltaE2000(col(named[i][1]), col(named[j][1]))
        if (d < 10) bad.push(`${named[i][0]}-${named[j][0]} ${d.toFixed(1)}`)
      }
      expect(bad).toEqual([])
    })
  }
  it('보석: 물 표시색과 ΔE2000 ≥ 20, 빈 공간 대비 ≥ 3:1', () => {
    expect(deltaE2000(GEM_COLOR, BOARD_COLOR_V1[M.water]!)).toBeGreaterThanOrEqual(20)
    expect(wcag(relHex(GEM_COLOR), relHex(bg))).toBeGreaterThanOrEqual(3)
  })
})

describe('냄비·보석 크기(390: 셀 = 6/2.8125 CSS px)', () => {
  const cpc = 6 / 2.8125
  it('냄비 입구 테 높이·벽 두께 ≥ 3 CSS px, 테가 몸통보다 넓다', () => {
    const g = potGeom({ x: 96, y: 192, w: 24, h: 16 }, cpc)
    expect(g.rim.h).toBeGreaterThanOrEqual(3)
    expect(g.wall).toBeGreaterThanOrEqual(3)
    expect(g.rim.w).toBeGreaterThan(g.body.w)
    expect(g.rim.y + g.rim.h).toBeLessThanOrEqual(192 * cpc) // 테가 물 차는 자리를 덮지 않는다
  })
  it('보석 상자 ≥ 24 CSS px', () => {
    const b = spriteBox({ x: 8, y: 168, w: 8, h: 8 }, cpc)
    expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(SPRITE_MIN)
    expect(SPRITE_MIN).toBeGreaterThanOrEqual(24)
  })
})

describe('정적 재료 구움 표', () => {
  function slab() {
    const g = createGrid()
    for (let y = 100; y < 124; y++) for (let x = 20; x < 140; x++) g.mat[y * W + x] = M.wall
    return g
  }
  it('돌 베벨: 윗면 4셀 밝게, 아랫면 4셀 어둡게(각 행 휘도 차 ≥ 4, 가장자리 행 ≥ 15)', () => {
    const out = new Uint32Array(W * H)
    paintCellsV1(slab(), out, 0, PLAIN_BACKDROP_V1, new StaticBake())
    const row = (y: number) => { let s = 0; for (let x = 40; x < 120; x++) { const c = out[y * W + x]; s += luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff) } return s / 80 }
    const mid = (row(110) + row(111) + row(112) + row(113)) / 4
    expect(row(100) - mid).toBeGreaterThanOrEqual(15)
    for (const y of [101, 102, 103]) expect(row(y) - mid).toBeGreaterThanOrEqual(4)
    expect(mid - row(123)).toBeGreaterThanOrEqual(15)
    for (const y of [120, 121, 122]) expect(mid - row(y)).toBeGreaterThanOrEqual(4)
  })
  it('같은 격자 → 같은 픽셀, 물만 움직이면 다시 굽지 않는다, 돌을 파면 다시 굽는다', () => {
    const g = slab()
    const bake = new StaticBake()
    const a = new Uint32Array(W * H), b = new Uint32Array(W * H)
    paintCellsV1(g, a, 0, PLAIN_BACKDROP_V1, bake)
    paintCellsV1(g, b, 0, PLAIN_BACKDROP_V1, bake)
    expect(a).toEqual(b)
    const n0 = bake.bakes
    g.mat[50 * W + 50] = M.water
    paintCellsV1(g, b, 0, PLAIN_BACKDROP_V1, bake)
    expect(bake.bakes).toBe(n0)
    // 판 가운데를 위에서 5셀 파면, 판 아래 5번째 행이 새 윗면(가장 밝은 단)이 된다
    for (let y = 100; y < 105; y++) g.mat[y * W + 80] = 0
    paintCellsV1(g, b, 0, PLAIN_BACKDROP_V1, bake)
    expect(bake.bakes).toBe(n0 + 1)
    expect(b[100 * W + 80]).toBe(PLAIN_BACKDROP_V1[100 * W + 80])
    const fresh = new Uint32Array(W * H)
    paintCellsV1(g, fresh, 0, PLAIN_BACKDROP_V1, new StaticBake())
    expect(b).toEqual(fresh)
  })
  it('물 깊이: 표면 행이 가장 밝고, 깊을수록 어두워진다', () => {
    const g = createGrid()
    for (let y = 100; y < 130; y++) for (let x = 0; x < W; x++) g.mat[y * W + x] = M.water
    const out = new Uint32Array(W * H)
    paintCellsV1(g, out, 0, PLAIN_BACKDROP_V1, new StaticBake())
    const row = (y: number) => { let s = 0; for (let x = 0; x < W; x++) { const c = out[y * W + x]; s += luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff) } return s / W }
    expect(row(100)).toBeGreaterThan(row(101))
    expect(row(103) - row(128)).toBeGreaterThanOrEqual(20)
  })
})

describe('썸네일 팔레트 = 보드 팔레트', () => {
  it('1-1 보석 자리 = 보석색 그대로(드문 색이 다른 색에 먹히지 않는다)', () => {
    const px = thumbPixels(firstDrop)
    const g = firstDrop.gems![0].rect
    const x = g[0] * 4 + g[2] * 2, y = g[1] * 4 + g[3] * 2
    const i = (y * W + x) * 3
    expect(toHex(px[i], px[i + 1], px[i + 2]).toUpperCase()).toBe(GEM_COLOR)
  })
})
