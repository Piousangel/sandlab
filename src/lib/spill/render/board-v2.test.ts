/**
 * 카드 #184(D-1202-02 2차) 보드 안쪽 렌더 — 기기 해상도 정적 지형 층(terrain.ts) + 셀 층(cells2.ts).
 *
 * 오답 검사(1차 v1 = 지금 main 후보 #194에서 실패, 이 브랜치 v2에서 통과):
 * ① 물 연결감 — 1-1·1-3 실행 60/90/120틱, 떨어지는 구역(y ≥ 70)의 물 색 칸 중 4이웃에 물 색이 없는 외톨이 ≤ 12% (v1 13~34%)
 * ② 냄비가 지형에 박힘 — 기기 해상도(scale 5) 지형 층의 냄비 벽 자리가 도자기 색, 빈 안쪽은 따뜻한 색(R ≥ B)이고 옆 배경보다 3배 이상 밝다
 *    (v1: 냄비는 덮개 벡터라 지형 층에 없고, 안쪽은 남색 B > R)
 * ③ 셀 2 CSS px 한계를 넘는 디테일 — scale 5에서 돌 윗면 셀 하나 안 기기 픽셀 휘도 폭 ≥ 20, 배경 셀 안에도 지층선·결 (v1은 셀 = 단색)
 * ④ 크롬 보석 = 보드 루비 — HUD 보석 칸·결과 시트가 보드와 같은 루비(GEM_COLOR)를 쓰고, 청록(#8fd0c8·#1f7d74)이 없다
 * 1차 수락 기준(근흑·휘도 서열·마개 대비·대비·색약·썸네일 ΔE)은 v2 그림에서 다시 잰다.
 */
import { describe, it, expect, afterAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { BOARD_STYLE, bakeBackdrop, boardStyle, paintCells, potsOf, setBoardStyle } from './canvas'
import { GEM_COLOR, PALETTE_V1, StaticBake } from './board'
import { POT2, POT2_BODY, POT2_GLAZE, Terrain, backdropBase, bakeStatic, potFillRows } from './terrain'
import { paintCellsV2 } from './cells2'
import { deltaE2000, fourSteps, luma709, lumaGrid, probeTwoPots, simulateCvd } from './lumaprobe'
import { SpillController } from '../play/controller'
import { startAutoplay } from '../play/autoplay'
import { H, W, createGrid } from '../sim/grid'
import { M } from '../sim/materials'
import { LEVELS } from '../levels'
import { thumbPixels } from '@/ui-next/play/thumbPixels'
import { GemRuby } from '@/ui-next/icons/GemRuby'
import { PAIRS } from '../../../../scripts/check-contrast.mjs'
import firstDrop from '../levels/w1/first-drop'
import detour from '../levels/w1/detour'
import twoPots from '../levels/w1/two-pots'

afterAll(() => setBoardStyle(BOARD_STYLE))

const lumaOf = (c: number) => luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff)
const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0')
const pxHex = (c: number) => `#${hex2(c & 0xff)}${hex2((c >>> 8) & 0xff)}${hex2((c >>> 16) & 0xff)}`.toUpperCase()
const ch = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const relPx = (c: number) => 0.2126 * ch(c & 0xff) + 0.7152 * ch((c >>> 8) & 0xff) + 0.0722 * ch((c >>> 16) & 0xff)
const relHex = (h: string) => 0.2126 * ch(parseInt(h.slice(1, 3), 16)) + 0.7152 * ch(parseInt(h.slice(3, 5), 16)) + 0.0722 * ch(parseInt(h.slice(5, 7), 16))
const wcag = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

function ctlAt(level: typeof firstDrop, ticks: number): SpillController {
  const ctl = new SpillController(level, { now: () => 0 })
  if (ticks) { startAutoplay(ctl); ctl.advance(ticks) }
  return ctl
}
/** 지금 스타일의 단일 캔버스 그림(160×240) */
function frame(level: typeof firstDrop, ticks = 0): Uint32Array {
  const ctl = ctlAt(level, ticks)
  const out = new Uint32Array(W * H)
  paintCells(ctl.sim.grid, out, ctl.sim.tick, bakeBackdrop(ctl.level.targets), new StaticBake())
  return out
}
const isWaterPx = (c: number) => { const r = c & 0xff, b = (c >>> 16) & 0xff; return b > r + 50 && b > 120 }
/** 떨어지는 구역(y ≥ 70)의 외톨이 물 색 칸 비율 */
function lonelyWater(px: Uint32Array): { ratio: number; n: number } {
  let n = 0, lone = 0
  for (let y = 70; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x
    if (!isWaterPx(px[i])) continue
    n++
    if (!isWaterPx(px[i - 1]) && !isWaterPx(px[i + 1]) && !isWaterPx(px[i - W]) && !isWaterPx(px[i + W])) lone++
  }
  return { ratio: lone / Math.max(1, n), n }
}
const RUNS = [[firstDrop, 60], [firstDrop, 90], [firstDrop, 120], [twoPots, 60], [twoPots, 90], [twoPots, 120]] as const

describe('기본 스타일 = v2, v1·classic으로 되돌릴 수 있다', () => {
  // 스타일 인자(카드 #363): vitest.config.ts render-v2r2 프로젝트는 이 파일을 NEXT_PUBLIC_BOARD_STYLE=v2r2로 다시 돈다 — 플래그 값 그대로여야 한다
  it('BOARD_STYLE 기본값 v2(NEXT_PUBLIC_BOARD_STYLE=v2r2|v1|classic이면 그 렌더)', () => {
    expect(BOARD_STYLE).toBe(process.env.NEXT_PUBLIC_BOARD_STYLE || 'v2')
    expect(boardStyle()).toBe(BOARD_STYLE)
  })
})

describe('오답 검사 ① 물 연결감(떨어지는 물 외톨이 ≤ 12%)', () => {
  it.each(RUNS.map(([l, t]) => [`${l.id}@${t}`, l, t] as const))('v2 %s', (_k, level, t) => {
    const r = lonelyWater(frame(level, t))
    expect(r.n).toBeGreaterThan(200)
    expect(r.ratio).toBeLessThanOrEqual(0.12)
  })
  it('대조: 같은 측정으로 v1(#194)은 실패한다(측정이 차이를 잡는다)', () => {
    setBoardStyle('v1')
    try {
      expect(Math.max(...RUNS.map(([l, t]) => lonelyWater(frame(l, t)).ratio))).toBeGreaterThan(0.12)
    } finally { setBoardStyle(BOARD_STYLE) }
  })
  it('시뮬 불변: 칠하기는 격자를 바꾸지 않고 물 셀 수를 그대로 둔다(잇기는 빈 칸에만 그림)', () => {
    const ctl = ctlAt(twoPots, 90)
    const before = ctl.sim.grid.mat.slice()
    const t = new Terrain(1, potsOf(ctl.level.targets))
    t.bake(ctl.sim.grid.mat)
    const out = new Uint32Array(W * H)
    paintCellsV2(ctl.sim.grid, out, ctl.sim.tick, t, null)
    expect(ctl.sim.grid.mat).toEqual(before)
    let water = 0, opaqueOnEmpty = 0
    for (let i = 0; i < W * H; i++) {
      if (before[i] === M.water) water++
      if (before[i] === 0 && out[i] >>> 24 === 255) opaqueOnEmpty++
    }
    expect(water).toBeGreaterThan(0)
    expect(opaqueOnEmpty).toBe(0) // 잇기 칸은 반투명뿐 — 물 칸으로 오인될 불투명 칸을 만들지 않는다
  })
})

describe('오답 검사 ② 냄비가 기기 해상도 지형 층에 박혀 있다', () => {
  const S = 5
  for (const level of [firstDrop, twoPots]) {
    it(`${level.id}: 벽 자리 = 도자기, 빈 안쪽 = 따뜻한 유약(R ≥ B), 안쪽 ÷ 옆 배경 휘도 ≥ 3`, () => {
      const ctl = ctlAt(level, 0)
      const pots = potsOf(ctl.level.targets)
      const px = bakeStatic(ctl.sim.grid.mat, pots, S)
      const DW = W * S
      const at = (x: number, y: number) => px[Math.round(y * S) * DW + Math.round(x * S)]
      for (const p of pots) {
        const wall = at(p.x - POT2.wall / 2, p.y + p.h / 2)
        const body = POT2_BODY
        expect(deltaE2000(pxHex(wall), body)).toBeLessThan(25)
        const inner = at(p.x + p.w / 2, p.y + p.h * 0.75)
        expect(inner & 0xff).toBeGreaterThanOrEqual((inner >>> 16) & 0xff)
        expect(deltaE2000(pxHex(inner), POT2_GLAZE)).toBeLessThan(20)
        const bg = bakeStatic(new Uint8Array(W * H), [], S)[Math.round((p.y + p.h * 0.75) * S) * DW + Math.round((p.x + p.w / 2) * S)]
        expect(lumaOf(inner) / lumaOf(bg)).toBeGreaterThanOrEqual(3)
      }
    })
  }
  it('채울 높이 선: need ÷ 안쪽 너비 행(1-1 = 12.5행, 1-3 = 7.5행), 채움이 끝나면 선을 뺀다', () => {
    const [a] = potsOf(ctlAt(firstDrop, 0).level.targets)
    const [b] = potsOf(ctlAt(twoPots, 0).level.targets)
    expect(potFillRows(a)).toBeCloseTo(12.5)
    expect(potFillRows(b)).toBeCloseTo(7.5)
    const S2 = 3
    const mat = ctlAt(twoPots, 0).sim.grid.mat
    const lineY = Math.round((b.y + b.h - potFillRows(b)) * S2)
    const open = bakeStatic(mat, [b], S2)[lineY * W * S2 + Math.round((b.x + b.w / 2) * S2)]
    const done = bakeStatic(mat, [{ ...b, latched: true }], S2)[lineY * W * S2 + Math.round((b.x + b.w / 2) * S2)]
    expect((open >>> 16) & 0xff).toBeGreaterThan((open & 0xff) + 40) // 선 = 짙은 물색
    expect(done & 0xff).toBeGreaterThanOrEqual((done >>> 16) & 0xff) // 완료 = 유약 그대로
  })
  it('대조: v1의 목표 안쪽은 남색(B > R) — 고치기 전 상태', () => {
    setBoardStyle('v1')
    try {
      const ctl = ctlAt(firstDrop, 0)
      const t = ctl.level.targets[0]
      const c = bakeBackdrop(ctl.level.targets)[(t.y + 10) * W + t.x + 10]
      expect((c >>> 16) & 0xff).toBeGreaterThan(c & 0xff)
    } finally { setBoardStyle(BOARD_STYLE) }
  })
})

describe('오답 검사 ③ 셀 안 기기 픽셀 디테일(scale 5)', () => {
  const S = 5
  const ctl = ctlAt(twoPots, 0)
  const px = bakeStatic(ctl.sim.grid.mat, potsOf(ctl.level.targets), S)
  const DW = W * S
  const cellRange = (cx: number, cy: number) => {
    let lo = 999, hi = 0
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) { const l = lumaOf(px[(cy * S + sy) * DW + cx * S + sx]); lo = Math.min(lo, l); hi = Math.max(hi, l) }
    return hi - lo
  }
  it('1-3 아래 돌판 윗면 셀: 윗줄 빛 선 ↔ 셀 안쪽 휘도 폭 ≥ 20', () => {
    // 아래 돌판 윗면 y = 46타일 × 4 = 184, 가운데 돌판 x ≈ 80
    expect(cellRange(80, 184)).toBeGreaterThanOrEqual(20)
  })
  it('넓은 배경: 셀 안 픽셀이 모두 같은 셀이 절반 미만(지층선·결·자갈)', () => {
    let flat = 0, n = 0
    for (let cy = 70; cy < 170; cy += 3) for (let cx = 40; cx < 120; cx += 3) { n++; if (cellRange(cx, cy) < 1) flat++ }
    expect(flat / n).toBeLessThan(0.5)
  })
})

describe('오답 검사 ④ 크롬 보석 = 보드 루비', () => {
  it('GemRuby가 보드 보석색(GEM_COLOR)으로 칠한다', () => {
    const html = renderToStaticMarkup(GemRuby({ size: 18 }))
    expect(html).toContain(`fill="${GEM_COLOR}"`)
  })
  it('HUD 보석 칸·결과 시트가 GemRuby를 쓰고, 청록 판·글자색이 없다', () => {
    const hud = readFileSync('src/ui-next/spill/SpillHud.tsx', 'utf8')
    const res = readFileSync('src/ui-next/result/SpillResult.tsx', 'utf8')
    expect(hud).toMatch(/<GemRuby size=\{18\}/)
    expect(res).toMatch(/<GemRuby size=\{16\}/)
    expect(hud).not.toMatch(/<Icon name="gem"/)
    expect(res).not.toMatch(/<Icon name="gem"/)
    const css = readFileSync('src/ui-next/spill/spill.css', 'utf8') + readFileSync('src/ui-next/result/result.css', 'utf8')
    for (const teal of ['#8fd0c8', '#d9f2ef', '#1f7d74', '#155e57', '#3f8c84']) expect(css.toLowerCase()).not.toContain(teal)
  })
})

// ---------- 1차 수락 기준을 v2 그림에서 ----------

describe('근흑(luma < 20) 면적 ≤ 10% — 첫 프레임(scale 1)과 기기 해상도 지형(scale 5)', () => {
  for (const level of [firstDrop, detour, twoPots]) {
    it(level.id, () => {
      const f = frame(level)
      let dark = 0
      for (const c of f) if (lumaOf(c) < 20) dark++
      expect(dark / f.length).toBeLessThanOrEqual(0.1)
      const ctl = ctlAt(level, 0)
      const d = bakeStatic(ctl.sim.grid.mat, potsOf(ctl.level.targets), 5)
      let dd = 0
      for (let i = 0; i < d.length; i += 7) if (lumaOf(d[i]) < 20) dd++
      expect(dd / Math.ceil(d.length / 7)).toBeLessThanOrEqual(0.1)
    })
  }
})

describe('흑백 휘도 서열·마개 대비(1-3 첫 프레임)', () => {
  const p = probeTwoPots(lumaGrid(frame(twoPots)))
  it('빈 공간 < wall < 물 < 흙, 이웃 단 비 ≥ 1.25·차 ≥ 30', () => {
    expect(p.empty).toBeLessThan(p.wall)
    expect(p.wall).toBeLessThan(p.water)
    expect(p.water).toBeLessThan(p.plug)
    expect(fourSteps(p).steps.filter((s) => !s.ok)).toEqual([])
  })
  it('흙 마개 ÷ wall ≥ 1.8', () => {
    expect(p.plugOverWall).toBeGreaterThanOrEqual(1.8)
  })
})

describe('대비(v2 배경)', () => {
  // 가장 밝은 배경 = 1-1~1-3 첫 프레임 빈 칸(냄비 위 빛 포함)과 기본 배경 중 최댓값
  let brightest = backdropBase(1)[0]
  for (const c of backdropBase(1)) if (relPx(c) > relPx(brightest)) brightest = c
  for (const level of [firstDrop, detour, twoPots]) {
    const ctl = ctlAt(level, 0)
    const f = frame(level)
    const pots = potsOf(ctl.level.targets)
    for (let i = 0; i < W * H; i++) {
      if (ctl.sim.grid.mat[i] !== 0) continue
      const x = i % W, y = (i / W) | 0
      if (pots.some((q) => x >= q.x - 4 && x < q.x + q.w + 4 && y >= q.y - 4 && y < q.y + q.h + 4)) continue // 냄비 자체는 제외
      if (relPx(f[i]) > relPx(brightest)) brightest = f[i]
    }
  }
  const bHex = pxHex(brightest)
  for (const m of [M.wall, M.dirt, M.water]) {
    it(`mat ${m}: 노이즈 8단 전부 가장 밝은 배경(${bHex}) 대비 ≥ 3:1, check-contrast PAIRS가 같은 쌍을 잰다`, () => {
      for (const c of PALETTE_V1[m]) expect(wcag(relPx(c), relHex(bHex))).toBeGreaterThanOrEqual(3)
      const dark = pxHex(PALETTE_V1[m][0])
      expect(PAIRS.some(([f, g, min]) => String(f).toUpperCase() === dark && relHex(String(g)) >= relHex(bHex) - 1e-9 && Number(min) >= 3)).toBe(true)
    })
  }
  it('보석: 가장 밝은 배경 대비 ≥ 3:1', () => {
    expect(wcag(relHex(GEM_COLOR), relHex(bHex))).toBeGreaterThanOrEqual(3)
  })
  it('냄비 안쪽(가장 어두운 유약, 테 그림자) vs 가장 밝은 배경 ≥ 1.5:1', () => {
    const ctl = ctlAt(firstDrop, 0)
    const [p] = potsOf(ctl.level.targets)
    const px = bakeStatic(ctl.sim.grid.mat, [p], 1)
    let min = 99
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x + 1; x < p.x + p.w - 1; x++) min = Math.min(min, wcag(relPx(px[y * W + x]), relHex(bHex)))
    expect(min).toBeGreaterThanOrEqual(1.5)
  })
})

describe('색약(2색각)에서 물·흙·돌·냄비 바깥·냄비 안쪽·보석·배경 구분', () => {
  const bg = pxHex(backdropBase(1)[(H / 2) * W + W / 2])
  const named: [string, string][] = [['wall', '#6A7690'], ['dirt', '#FFBF7A'], ['water', '#4799EE'], ['pot', POT2_BODY], ['glaze', POT2_GLAZE], ['gem', GEM_COLOR], ['bg', bg]]
  // 냄비 바깥·안쪽은 같은 그릇이라 서로는 재지 않는다
  const skip = new Set(['pot-glaze'])
  for (const kind of ['normal', 'protan', 'deutan'] as const) {
    it(`${kind}: 모든 쌍 ΔE2000 ≥ 10`, () => {
      const col = (h: string) => (kind === 'normal' ? h : simulateCvd(h, kind))
      const bad: string[] = []
      for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) {
        if (skip.has(`${named[i][0]}-${named[j][0]}`)) continue
        const d = deltaE2000(col(named[i][1]), col(named[j][1]))
        if (d < 10) bad.push(`${named[i][0]}-${named[j][0]} ${d.toFixed(1)}`)
      }
      expect(bad).toEqual([])
    })
  }
})

describe('냄비 크기(390@3x: 셀 = 5/3 CSS px)', () => {
  it('몸통 벽 ≥ 3 CSS px, 입구 테 ≥ 4 CSS px', () => {
    const cpc = 5 / 3
    expect(POT2.wall * cpc).toBeGreaterThanOrEqual(3)
    expect(POT2.rimH * cpc).toBeGreaterThanOrEqual(4)
  })
})

describe('썸네일 = 플레이 첫 프레임(4×4셀 축소 평균 ΔE2000 ≤ 5, v2 scale 1 지형)', () => {
  const shrink = (get: (i: number) => [number, number, number]) => {
    const out: string[] = []
    for (let by = 0; by < H / 4; by++) for (let bx = 0; bx < W / 4; bx++) {
      let r = 0, g = 0, b = 0
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const c = get((by * 4 + y) * W + bx * 4 + x); r += c[0]; g += c[1]; b += c[2] }
      out.push(`#${hex2(r / 16)}${hex2(g / 16)}${hex2(b / 16)}`)
    }
    return out
  }
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s', (_id, level) => {
    const f = frame(level)
    const t = thumbPixels(level)
    const a = shrink((i) => [f[i] & 0xff, (f[i] >>> 8) & 0xff, (f[i] >>> 16) & 0xff])
    const b = shrink((i) => [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]])
    let s = 0
    for (let k = 0; k < a.length; k++) s += deltaE2000(a[k], b[k])
    expect(s / a.length).toBeLessThanOrEqual(5)
  })
})

describe('지형 굽기(Terrain)', () => {
  function slab() {
    const g = createGrid()
    for (let y = 100; y < 124; y++) for (let x = 20; x < 140; x++) g.mat[y * W + x] = M.wall
    for (let y = 104; y < 112; y++) for (let x = 60; x < 72; x++) g.mat[y * W + x] = M.dirt
    return g
  }
  it('같은 격자·같은 scale → 같은 픽셀', () => {
    const g = slab()
    expect(bakeStatic(g.mat, [], 3)).toEqual(bakeStatic(g.mat, [], 3))
  })
  it('부분 재굽기(diff 범위) = 전체 굽기 — 파기 전후', () => {
    for (const S of [1, 3, 5]) {
      const g = slab()
      const t = new Terrain(S, [{ x: 90, y: 112, w: 20, h: 8, need: 100 }])
      t.bake(g.mat)
      for (let y = 98; y < 108; y++) for (let x = 64; x < 67; x++) g.mat[y * W + x] = 0
      const r = t.diff(g.mat)
      expect(r).toEqual({ x0: 64, y0: 100, x1: 67, y1: 108 })
      t.bake(g.mat, r)
      expect(t.diff(g.mat)).toBeNull()
      expect(t.px).toEqual(bakeStatic(g.mat, [{ x: 90, y: 112, w: 20, h: 8, need: 100 }], S))
    }
  }, 30_000) // 픽셀 전수 비교 3배율 — CI 러너에서 ~7.6s(#196 CI), 검사 강도는 그대로
  it('셀 층: 빈 칸·정적 칸은 투명(0), 물은 불투명, 물만 움직이면 정적 변화 없음, 돌을 파면 변화', () => {
    const g = slab()
    const t = new Terrain(1, [])
    t.bake(g.mat)
    for (let y = 50; y < 53; y++) for (let x = 50; x < 53; x++) g.mat[y * W + x] = M.water
    g.mat[30 * W + 30] = M.water // 외톨이 방울(아래가 빈 칸, 이웃 없음) = 반투명
    const out = new Uint32Array(W * H)
    expect(paintCellsV2(g, out, 0, t, null)).toBe(false)
    expect(out[10 * W + 10]).toBe(0)
    expect(out[110 * W + 30]).toBe(0)
    expect(out[51 * W + 51] >>> 24).toBe(255)
    expect(out[30 * W + 30] >>> 24).toBeLessThan(255)
    g.mat[100 * W + 30] = 0
    expect(paintCellsV2(g, out, 0, t, null)).toBe(true)
  })
  it('냄비 목록이 같으면 다시 굽지 않고, 채움 완료가 바뀌면 다시 굽는다', () => {
    const t = new Terrain(1, [{ x: 10, y: 10, w: 8, h: 8, need: 40 }])
    expect(t.setPots([{ x: 10, y: 10, w: 8, h: 8, need: 40 }])).toBeNull()
    expect(t.setPots([{ x: 10, y: 10, w: 8, h: 8, need: 40, latched: true }])).not.toBeNull()
  })
  it('v2 단일 캔버스(scale 1 합성)는 셀 층이 투명한 곳에 지형을 그대로 보인다', () => {
    const ctl = ctlAt(twoPots, 0)
    const f = frame(twoPots)
    const terrain = bakeStatic(ctl.sim.grid.mat, potsOf(ctl.level.targets), 1)
    let same = 0, n = 0
    for (let i = 0; i < W * H; i++) { if (ctl.sim.grid.mat[i] === M.water) continue; n++; if (f[i] === terrain[i]) same++ }
    expect(same / n).toBeGreaterThan(0.99)
  })
})
