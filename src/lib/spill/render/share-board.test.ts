/**
 * 카드 #198 / D-1202-11 회귀 고정 — 공유 PNG에서 보드가 1080 캔버스의 약 1/5로 줄어든 문제(A3 빌드).
 * 원인: 결과·공유 보드 사본에 기기 해상도 지형(알갱이 노이즈)을 그대로 담아 PNG가 예산(250KB)을 넘었고, renderSharePng가 보드 배율을 3 → 1로 낮췄다.
 *
 * 오답 검사: 공유 보드 바탕(shareStatic S배 + 끈적 물 + 셀 층, flatten()과 같은 합성)의 PNG 추정 크기(행 Sub 필터 + deflate 6)가 BOARD_EST_MAX 이하 → 브라우저 인코더(실측 약 2배)와
 * 카드 글자를 더해도 예산 안 → 배율 3 유지 → 보드 면적 비율이 main과 같다. 대조: 기기 해상도 지형을 그대로 담은 A3 방식은 이 기준을 넘는다(검사가 회귀를 잡는다).
 * 실측(Chrome, 1-3 정사각): main 161KB·k=3 / A3 >250KB → k=1(보드 160×240) / 이 수정 163KB·k=3.
 */
import { describe, it, expect } from 'vitest'
import { deflateSync } from 'node:zlib'
import { Terrain } from './terrain'
import { paintCellsV2 } from './cells2'
import { gooUpscale, liqRows, shareStatic } from './goo'
import { potsOf, SHARE_SCALE } from './canvas'
import { SpillController } from '../play/controller'
import { startAutoplay } from '../play/autoplay'
import { H, W } from '../sim/grid'
import { defaultScale, shareLayout } from '../../../ui-next/result/model'
import firstDrop from '../levels/w1/first-drop'
import twoPots from '../levels/w1/two-pots'

const BOARD_EST_MAX = 120 * 1024
const est = (px: Uint32Array, w: number, h: number) => {
  const raw = Buffer.alloc(h * (w * 3 + 1))
  for (let y = 0; y < h; y++) {
    const o = y * (w * 3 + 1)
    raw[o] = 1
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
      const v = (px[y * w + x] >>> (c * 8)) & 0xff, a = x ? (px[y * w + x - 1] >>> (c * 8)) & 0xff : 0
      raw[o + 1 + x * 3 + c] = (v - a) & 0xff
    }
  }
  return deflateSync(raw, { level: 6 }).length
}
const over = (u: number, c: number) => {
  const a = (c >>> 24) / 255
  if (!a) return u
  const m = (sh: number) => Math.round(((u >>> sh) & 0xff) * (1 - a) + ((c >>> sh) & 0xff) * a)
  return (0xff000000 | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0
}

describe('공유 PNG 보드 면적 비율이 main보다 줄지 않는다(D-1202-11)', () => {
  it('공유 보드 사본 = 480×720, 정사각 카드에서 보드 면적 비율 = 배율 3 기준(main과 같음)', () => {
    const L = shareLayout('square', defaultScale('square'))
    expect(SHARE_SCALE).toBe(defaultScale('square'))
    expect((W * L.k * H * L.k) / (L.w * L.h)).toBeGreaterThan(0.29)
  })
  for (const level of [firstDrop, twoPots]) {
    it(`${level.id}: 클리어 무렵 프레임의 공유 보드 PNG 추정 ≤ ${BOARD_EST_MAX / 1024}KB(배율 3 유지), 기기 해상도 지형 방식은 초과(대조)`, () => {
      const ctl = new SpillController(level, { now: () => 0 })
      startAutoplay(ctl)
      ctl.advance(600)
      const g = ctl.sim.grid, S = SHARE_SCALE
      const t = new Terrain(5, potsOf(ctl.level.targets)) // 390@3x 화면 scale
      t.bake(g.mat)
      const cells = new Uint32Array(W * H), liq = new Uint32Array(W * H)
      paintCellsV2(g, cells, ctl.sim.tick, t, null, liq)
      const withCells = (b: Uint32Array) => { for (let i = 0; i < b.length; i++) { const X = i % (W * S), Y = (i / (W * S)) | 0; b[i] = over(b[i], cells[((Y / S) | 0) * W + ((X / S) | 0)]) } return b }
      // flatten()과 같은 합성: 셀 해상도 지형 S배 + 물 있는 행의 끈적 물 + 셀 층
      const st = shareStatic(t.px, t.s), goo0 = gooUpscale(liq, S), rows = liqRows(liq)
      const base = new Uint32Array(W * S * H * S)
      for (let i = 0; i < base.length; i++) { const X = i % (W * S), Y = (i / (W * S)) | 0; base[i] = st[((Y / S) | 0) * W + ((X / S) | 0)]; if (rows && Y >= rows[0] * S && Y < rows[1] * S) base[i] = over(base[i], goo0[i]) }
      const fixed = withCells(base)
      expect(fixed.length).toBe(W * S * H * S)
      expect(est(fixed, W * S, H * S)).toBeLessThanOrEqual(BOARD_EST_MAX)
      // 대조(A3 회귀): 기기 해상도 지형(scale 3) + 끈적 물 그대로
      const t3 = new Terrain(S, potsOf(ctl.level.targets))
      t3.bake(g.mat)
      const goo = gooUpscale(liq, S)
      const hi = new Uint32Array(W * S * H * S)
      for (let i = 0; i < hi.length; i++) hi[i] = over(t3.px[i], goo[i])
      expect(est(withCells(hi), W * S, H * S)).toBeGreaterThan(BOARD_EST_MAX)
    })
  }
})
