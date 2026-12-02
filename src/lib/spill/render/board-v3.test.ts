/**
 * 카드 #198(D-1202-07) 보드 렌더 3차 — **퍼즐 판독 관문**(아트 점수보다 먼저) + 냄비·배경 수치.
 *
 * 오답 검사(지금 main #196에서 실패, 이 브랜치에서 통과):
 * ① 끈적 필터는 떨어지는 물에만 — 겹침 모드 액체 층(`liq`, CSS 끈적 필터)에 고인 물·산·기름·용암이 들어가면 실패.
 *    main은 모든 액체를 액체 층에 보내 산·물 경계가 흐림으로 섞이고 고인 물 모서리가 알약처럼 굴렀다.
 * ② 2-7 Dry Well 실행 프레임: 시뮬 산 셀 중 셀 층에 산 색으로 또렷이 찍힌 비율 ≥ 90%, 액체 층에는 물 색만(섞일 색 0).
 * ③ 돌 ↔ 벽은 형태로 갈린다 — 같은 크기 덩어리에서 줄눈(어두운 기기 픽셀) 밀도가 1.8배 이상 다르다(main은 같은 무늬 → 약 1.0배).
 * ④ 배경 세로 휘도비(WCAG, 위 ÷ 아래) ≥ 1.2 — 끝점 색과 실제 굽힌 위·아래 10% 띠 평균 둘 다(main 1.03 / 1.09).
 * ⑤ 냄비 = 그릇: 안쪽 유약이 바깥 몸통보다 밝다(main은 더 어두워 '갈색 상자'), 테(양쪽 입술) ÷ 그 자리 빈 배경 ≥ 4:1, 안쪽 ÷ 빈 배경 ≥ 3:1(WCAG),
 *    안쪽 채움 영역은 직사각형 그대로(목표 rect 안에 몸통 색 픽셀 0), 입구는 열려 있다(테 ÷ 입구 가운데 ≥ 3 — main은 밝은 테 띠가 입구를 덮음).
 */
import { describe, it, expect } from 'vitest'
import { BG2_BOTTOM, BG2_TOP, backdropBase, bakeStatic, Terrain } from './terrain'
import { GOO_MAT, paintCellsV2 } from './cells2'
import { potsOf } from './canvas'
import { luma709 } from './lumaprobe'
import { SpillController } from '../play/controller'
import { startAutoplay } from '../play/autoplay'
import { H, W, createGrid } from '../sim/grid'
import { M } from '../sim/materials'
import twoPots from '../levels/w1/two-pots'
import firstDrop from '../levels/w1/first-drop'
import dryWell from '../levels/w2/dry-well'

const ch = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const relPx = (c: number) => 0.2126 * ch(c & 0xff) + 0.7152 * ch((c >>> 8) & 0xff) + 0.0722 * ch((c >>> 16) & 0xff)
const relHex = (h: string) => 0.2126 * ch(parseInt(h.slice(1, 3), 16)) + 0.7152 * ch(parseInt(h.slice(3, 5), 16)) + 0.0722 * ch(parseInt(h.slice(5, 7), 16))
const wcag = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const lumaOf = (c: number) => luma709(c & 0xff, (c >>> 8) & 0xff, (c >>> 16) & 0xff)
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1] }

describe('오답 검사 ① 끈적 필터(액체 층)는 떨어지는 물에만', () => {
  function scene() {
    const g = createGrid()
    // 바닥 벽 위에 고인 물·산·기름·용암 웅덩이(각 10×4), 그 위 빈 공중에 떨어지는 물 기둥과 산 기둥
    for (let x = 0; x < W; x++) for (let y = 200; y < 210; y++) g.mat[y * W + x] = M.wall
    const pools: [number, number][] = [[M.water, 10], [M.acid, 40], [M.oil, 70], [M.lava, 100]]
    for (const [m, x0] of pools) for (let y = 196; y < 200; y++) for (let x = x0; x < x0 + 10; x++) g.mat[y * W + x] = m
    for (let y = 120; y < 150; y++) { g.mat[y * W + 14] = M.water; g.mat[y * W + 44] = M.acid }
    return { g, pools }
  }
  it('고인 액체는 전부 셀 층(불투명), 액체 층은 0 — 떨어지는 물만 액체 층', () => {
    const { g, pools } = scene()
    const t = new Terrain(1, [])
    t.bake(g.mat)
    const out = new Uint32Array(W * H), liq = new Uint32Array(W * H)
    paintCellsV2(g, out, 0, t, null, liq)
    for (const [, x0] of pools) for (let y = 196; y < 200; y++) for (let x = x0; x < x0 + 10; x++) {
      const i = y * W + x
      expect(liq[i], `pool (${x},${y})`).toBe(0)
      expect(out[i] >>> 24).toBe(255)
    }
    // 떨어지는 물 기둥: 액체 층에 있고 셀 층은 비움
    let inLiq = 0
    for (let y = 120; y < 150; y++) { const i = y * W + 14; if (liq[i] >>> 24) inLiq++; expect(out[i]).toBe(0) }
    expect(inLiq).toBe(30)
    // 떨어지는 산 기둥: 셀 층(또렷)
    for (let y = 120; y < 150; y++) { const i = y * W + 44; expect(liq[i]).toBe(0); expect(out[i] >>> 24).toBeGreaterThan(0) }
    // 액체 층 전체에 물 아닌 재료 자리 0
    for (let i = 0; i < W * H; i++) if (liq[i] >>> 24) expect(g.mat[i] === GOO_MAT || g.mat[i] === 0).toBe(true)
  })
})

describe('오답 검사 ② 2-7 Dry Well — 산·물 경계가 섞이지 않는다', () => {
  it('실행 프레임(산이 있는 틱): 산 셀 ≥ 90%가 셀 층에 불투명, 액체 층 칸은 물 칸 또는 물줄기 잇기(빈 칸)뿐', () => {
    const ctl = new SpillController(dryWell, { now: () => 0 })
    startAutoplay(ctl)
    const t = new Terrain(1, potsOf(ctl.level.targets))
    let frames = 0
    for (let k = 0; k < 40 && frames < 6; k++) {
      ctl.advance(10)
      const g = ctl.sim.grid
      let acid = 0
      for (let i = 0; i < W * H; i++) if (g.mat[i] === M.acid) acid++
      if (acid < 5) continue
      frames++
      t.bake(g.mat)
      const out = new Uint32Array(W * H), liq = new Uint32Array(W * H)
      paintCellsV2(g, out, ctl.sim.tick, t, null, liq)
      let crisp = 0
      for (let i = 0; i < W * H; i++) {
        if (g.mat[i] === M.acid && out[i] >>> 24 === 255 && liq[i] === 0) crisp++
        if (liq[i] >>> 24) expect(g.mat[i] === M.water || g.mat[i] === 0).toBe(true)
      }
      expect(crisp / acid).toBeGreaterThanOrEqual(0.9)
    }
    expect(frames).toBeGreaterThan(0)
  })
})

describe('오답 검사 ③ 돌 ↔ 벽 형태 차이(줄눈 밀도)', () => {
  it('scale 3: 같은 60×80셀 덩어리에서 돌 줄눈 밀도 ÷ 벽 줄눈 밀도 ≥ 1.8', () => {
    const g = createGrid()
    for (let y = 60; y < 140; y++) for (let x = 10; x < 70; x++) g.mat[y * W + x] = M.wall
    for (let y = 60; y < 140; y++) for (let x = 90; x < 150; x++) g.mat[y * W + x] = M.stone
    const s = 3, px = bakeStatic(g.mat, [], s), DW = W * s
    const seam = (x0: number, x1: number) => {
      const v: number[] = []
      for (let Y = 70 * s; Y < 130 * s; Y++) for (let X = (x0 + 6) * s; X < (x1 - 6) * s; X++) v.push(lumaOf(px[Y * DW + X]))
      const med = median(v)
      return v.filter((l) => l < med * 0.75).length / v.length
    }
    const wall = seam(10, 70), stone = seam(90, 150)
    expect(stone / wall).toBeGreaterThanOrEqual(1.8)
  })
})

describe('오답 검사 ④ 배경 세로 휘도비 ≥ 1.2', () => {
  it('끝점 색(BG2_TOP ÷ BG2_BOTTOM)', () => {
    expect(wcag(relHex(BG2_TOP), relHex(BG2_BOTTOM))).toBeGreaterThanOrEqual(1.2)
  })
  it('굽힌 배경 위 10% 띠 평균 ÷ 아래 10% 띠 평균', () => {
    const b = backdropBase(1)
    const band = (y0: number, y1: number) => { let s = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) s += relPx(b[y * W + x]); return s / ((y1 - y0) * W) }
    expect(wcag(band(0, H / 10), band(H - H / 10, H))).toBeGreaterThanOrEqual(1.2)
  })
})

describe('오답 검사 ⑤ 냄비가 그릇으로 읽힌다', () => {
  for (const level of [firstDrop, twoPots]) {
    it(`${level.id}: 안쪽 > 몸통, 테 ÷ 옆 배경 ≥ 4, 안쪽 ÷ 옆 배경 ≥ 3, 목표 rect 안 몸통 색 0`, () => {
      const ctl = new SpillController(level, { now: () => 0 })
      const pots = potsOf(ctl.level.targets)
      const s = 3, DW = W * s
      const px = bakeStatic(ctl.sim.grid.mat, pots, s)
      const empty = bakeStatic(new Uint8Array(W * H), [], s)
      for (const p of pots) {
        const at = (x: number, y: number) => px[Math.floor(y * s) * DW + Math.floor(x * s)]
        // 안쪽(빈 칸, 테 그림자 아래 중간 높이)·몸통(옆 벽 가운데)·테 윗면·옆 배경(냄비 바깥 7셀)
        const inner: number[] = [], body: number[] = [], rim: number[] = [], side: number[] = []
        for (let y = p.y + p.h * 0.45; y < p.y + p.h * 0.8; y += 0.34) for (let x = p.x + 1; x < p.x + p.w - 1; x += 0.34) if (!ctl.sim.grid.mat[Math.floor(y) * W + Math.floor(x)]) inner.push(relPx(at(x, y)))
        for (let y = p.y + 1; y < p.y + p.h; y += 0.34) for (const x of [p.x - 1.2, p.x + p.w + 0.6]) body.push(relPx(at(x, y)))
        // 테 = 양쪽 벽 위 입술(입구는 열려 있다 — 아래 '입구 열림' 검사)
        for (const x0 of [p.x - 2.4, p.x + p.w + 0.4]) for (let x = x0; x < x0 + 2; x += 0.34) rim.push(relPx(at(x, p.y - 1.2)))
        // 옆 배경 = 그 자리 빈 배경(지형 없이 구운 같은 scale 배경, 냄비 높이 범위)
        for (let y = p.y - 2; y < p.y + p.h; y += 0.34) for (let x = p.x; x < p.x + p.w; x += 0.34) side.push(relPx(empty[Math.floor(y * s) * DW + Math.floor(x * s)]))
        expect(inner.length).toBeGreaterThan(10)
        expect(side.length).toBeGreaterThan(5)
        const bg = median(side)
        expect(median(inner)).toBeGreaterThan(median(body))
        expect(wcag(median(rim), bg)).toBeGreaterThanOrEqual(4)
        expect(wcag(median(inner), bg)).toBeGreaterThanOrEqual(3)
        // 안쪽 채움 영역은 직사각형 — rect 안(빈 칸)에 몸통처럼 어두운 기기 픽셀 0
        const bodyMax = Math.max(...body)
        let dark = 0
        for (let y = p.y + 1; y < p.y + p.h - 0.5; y += 0.34) for (let x = p.x + 0.5; x < p.x + p.w - 0.5; x += 0.34) if (!ctl.sim.grid.mat[Math.floor(y) * W + Math.floor(x)] && relPx(at(x, y)) <= bodyMax) dark++
        expect(dark).toBe(0)
        // 입구 열림(카드 #198 혹평 '위가 닫힌 액자'): 입구 가운데(테 높이 아래쪽)는 밝은 테 띠가 덮지 않은 어두운 구멍 — 테 ÷ 입구 ≥ 3
        const mouth: number[] = []
        for (let x = p.x + p.w * 0.3; x < p.x + p.w * 0.7; x += 0.34) mouth.push(relPx(at(x, p.y - 0.4)))
        expect(wcag(median(rim), median(mouth))).toBeGreaterThanOrEqual(3)
      }
    })
  }
})

/** 정적 + 셀 층(+ 액체 층)을 화면처럼 합성한 scale s 기기 픽셀(셀 층은 셀 → s×s 그대로 확대, 반투명은 섞기) */
function composite(g: ReturnType<typeof createGrid>, s: number) {
  const t = new Terrain(s, [])
  t.bake(g.mat)
  const out = new Uint32Array(W * H), liq = new Uint32Array(W * H)
  paintCellsV2(g, out, 0, t, null, liq)
  const DW = W * s
  const over = (u: number, c: number) => {
    const a = (c >>> 24) / 255
    if (!a) return u
    const mx = (sh: number) => Math.round(((u >>> sh) & 0xff) * (1 - a) + ((c >>> sh) & 0xff) * a)
    return (0xff000000 | (mx(16) << 16) | (mx(8) << 8) | mx(0)) >>> 0
  }
  return (X: number, Y: number) => { const i = Math.floor(Y / s) * W + Math.floor(X / s); return over(over(t.px[Y * DW + X], liq[i]), out[i]) }
}

describe('오답 검사 ⑥ 얼음은 형태 단서(밝은 테 + 결정 면)를 갖는다', () => {
  it('scale 3: 드러난 윗면·왼쪽 테 ÷ 안쪽 휘도 ≥ 1.25, 안쪽에 결정 면 줄(안쪽 중앙값보다 12% 밝은 픽셀) ≥ 5%', () => {
    const g = createGrid()
    for (let x = 0; x < W; x++) for (let y = 200; y < 210; y++) g.mat[y * W + x] = M.wall
    for (let y = 170; y < 200; y++) for (let x = 40; x < 60; x++) g.mat[y * W + x] = M.ice
    const s = 3, px = bakeStatic(g.mat, [], s), DW = W * s
    const rim: number[] = [], inner: number[] = []
    for (let X = 42 * s; X < 58 * s; X++) rim.push(relPx(px[170 * s * DW + X]))
    for (let Y = 172 * s; Y < 198 * s; Y++) rim.push(relPx(px[Y * DW + 40 * s]))
    for (let Y = 175 * s; Y < 195 * s; Y++) for (let X = 44 * s; X < 56 * s; X++) inner.push(relPx(px[Y * DW + X]))
    const mi = median(inner)
    expect(wcag(median(rim), mi)).toBeGreaterThanOrEqual(1.25)
    expect(inner.filter((l) => l > mi * 1.12).length / inner.length).toBeGreaterThanOrEqual(0.05)
  })
})

describe('오답 검사 ⑦ 2-7·2-8 재료 쌍 화면 휘도비 ≥ 1.5(합성 픽셀 중앙값)', () => {
  it('얼음↔증기 · 얼음↔산 · 산↔물', () => {
    const g = createGrid()
    for (let x = 0; x < W; x++) for (let y = 200; y < 210; y++) g.mat[y * W + x] = M.wall
    const blocks: [number, number][] = [[M.ice, 10], [M.steam, 40], [M.acid, 70], [M.water, 100]]
    for (const [m, x0] of blocks) for (let y = 170; y < 200; y++) for (let x = x0; x < x0 + 20; x++) g.mat[y * W + x] = m
    const s = 3, at = composite(g, s)
    const med = (x0: number) => { const v: number[] = []; for (let Y = 175 * s; Y < 195 * s; Y++) for (let X = (x0 + 4) * s; X < (x0 + 16) * s; X++) v.push(relPx(at(X, Y))); return median(v) }
    const [ice, steam, acid, water] = blocks.map(([, x0]) => med(x0))
    expect(wcag(ice, steam), 'ice/steam').toBeGreaterThanOrEqual(1.5)
    expect(wcag(ice, acid), 'ice/acid').toBeGreaterThanOrEqual(1.5)
    expect(wcag(acid, water), 'acid/water').toBeGreaterThanOrEqual(1.5)
  })
})
