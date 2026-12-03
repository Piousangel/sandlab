/**
 * 카드 #198(D-1202-07) 공유 이미지 물 필터 — JS 끈적 필터(gooUpscale)가 화면 CSS 필터처럼 떨어지는 물방울을 줄기로 잇는다.
 * 오답 검사: main에는 JS 필터가 없어(공유 이미지는 160×240 셀 그대로) 이 파일이 실패한다.
 */
import { describe, it, expect } from 'vitest'
import { gooUpscale } from './goo'
import { H, W, createGrid } from '../sim/grid'
import { M } from '../sim/materials'
import { paintCellsV2 } from './cells2'
import { Terrain } from './terrain'

describe('gooUpscale — 공유 이미지 끈적 필터', () => {
  it('액체 없음 → 전부 투명, 크기 W·s × H·s', () => {
    const o = gooUpscale(new Uint32Array(W * H), 3)
    expect(o.length).toBe(W * 3 * H * 3)
    expect(o.some((v) => v !== 0)).toBe(false)
  })
  it('한 칸씩 띄운 떨어지는 물방울 기둥(셀 층 출력 그대로) → 3배 확대에서 끊김 없는 줄기(가운데 열 이어진 행 100%)', () => {
    const g = createGrid()
    for (let y = 40; y < 100; y += 2) g.mat[y * W + 81] = M.water
    const t = new Terrain(1, [])
    t.bake(g.mat)
    const out = new Uint32Array(W * H), liq = new Uint32Array(W * H)
    paintCellsV2(g, out, 0, t, null, liq)
    const s = 3, o = gooUpscale(liq, s), DW = W * s
    const X = 81 * s + 1
    let on = 0, n = 0
    for (let Y = 41 * s; Y < 98 * s; Y++) { n++; if (o[Y * DW + X] >>> 24 > 128) on++ }
    expect(on / n).toBe(1)
    // 색은 물 계열 그대로(파랑 > 빨강 — 흐림이 투명 검정과 섞여 어두워지지 않게 곱셈 알파를 나눠 되돌림)
    const c = o[60 * s * DW + X]
    expect(((c >>> 16) & 0xff) - (c & 0xff)).toBeGreaterThan(100)
    expect(((c >>> 16) & 0xff)).toBeGreaterThan(200)
    // 윤곽(카드 #234가 #198의 '알약 윤곽'을 뒤집었다): 떨어지는 물도 고인 물처럼 셀 계단 — 줄기 폭은 셀 1칸(s 픽셀) 그대로,
    // 반투명 가장자리 픽셀은 거의 없다(2-8 판독 '연한 매끈한 덩어리 vs 셀 계단' 두 재질 1/3)
    let soft = 0, edge = 0
    for (let Y = 41 * s; Y < 98 * s; Y++) {
      let w = 0
      for (let X2 = 79 * s; X2 < 84 * s; X2++) { const a = o[Y * DW + X2] >>> 24; if (a > 0 && a < 255) soft++; if (a > 128) w++; edge++ }
      expect(w).toBe(s)
    }
    expect(soft / edge).toBeLessThan(0.05)
  })
  it('외톨이 반투명 방울(α 0.4)은 문턱 아래로 사라진다 — 화면 필터와 같다', () => {
    const liq = new Uint32Array(W * H)
    liq[120 * W + 30] = ((102 << 24) | 0xee << 16 | 0x99 << 8 | 0x47) >>> 0
    const o = gooUpscale(liq, 3)
    expect(o.some((v) => v >>> 24 > 0)).toBe(false)
  })
})

