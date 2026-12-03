/**
 * 보드 크기 불변식(카드 #187 첫 커밋, D-1202-13) — 이후 S1 카드(#190·#215·#216·#212)가 보드 밖 UI를 고치다 보드를 줄이지 않게.
 *
 * 보드는 2:3 정수 장치 픽셀 배율이라 크롬이 몇 px만 늘어도 배율 한 단이 통째로 떨어진다.
 * 1440x900은 여유가 4px다 — 데스크톱 크롬이 5px 늘면 보드가 480 → 320(−33%)이 된다.
 * 그래서 '보드 폭 = 표의 값'을 4뷰포트에 못 박고, 여유(px)도 함께 적어 둔다(여유가 줄면 어디가 위험한지 보이게).
 *
 * 이 테스트는 예산(chrome.ts) 쪽이다. 그린 높이가 예산과 같은지는 브라우저 DOM 단언(scripts/qa/board-size-e2e.mjs)이 본다
 * — 예산은 그대로인데 CSS만 커지면(예: 데스크톱 진행 줄 24px 안에 44px 버튼) 여기서는 안 보이고 DOM에서 넘친다.
 */
import { describe, expect, it } from 'vitest'
import { computeLayout } from '@/lib/spill/render/layout'
import { spillChrome, type HudDims, hudDims, chromeOf, bandOf, bandPx } from './chrome'

/** 실측 뷰포트(모바일 dpr 2, 데스크톱 dpr 1) → 보드 CSS 폭. D-1202-13 표. */
const BOARD_INVARIANT = [
  { name: '390x844', vw: 390, vh: 844, dpr: 2, cssW: 320, cssH: 480 },
  { name: '375x667', vw: 375, vh: 667, dpr: 2, cssW: 240, cssH: 360 },
  { name: '1366x768', vw: 1366, vh: 768, dpr: 1, cssW: 320, cssH: 480 },
  { name: '1440x900', vw: 1440, vh: 900, dpr: 1, cssW: 480, cssH: 720 },
] as const

const boardOf = (v: { vw: number; vh: number; dpr: number }, grow = 0) => {
  const c = spillChrome(v.vw, v.vh, v.dpr)
  return computeLayout({ vw: v.vw, vh: v.vh, dpr: v.dpr, chrome: { ...c, bottom: c.bottom + grow } })
}

/** 지금 크롬에서 몇 px까지 늘어도 보드가 그대로인가(세로) */
const slack = (v: { vw: number; vh: number; dpr: number }) => {
  const w = boardOf(v).cssW
  let g = 0
  while (g < 400 && boardOf(v, g + 1).cssW === w) g++
  return g
}

describe('보드 크기 불변식(4뷰포트)', () => {
  for (const v of BOARD_INVARIANT) {
    it(`${v.name} 보드 = ${v.cssW}x${v.cssH}`, () => {
      const l = boardOf(v)
      expect(l.cssW).toBe(v.cssW)
      expect(l.cssH).toBe(v.cssH)
    })
  }

  it('1440x900 여유는 4px — 데스크톱 크롬 +5px이면 보드가 줄어든다(이 표가 지키는 것)', () => {
    const v = BOARD_INVARIANT[3]
    expect(slack(v)).toBe(4)
    expect(boardOf(v, 5).cssW).toBeLessThan(v.cssW)
  })

  it('데스크톱 예산 = 헤더 52 + 액자 20 | 보드 | 액자 20 + 진행 줄 24 + 도구 56 + 아래 4(176)', () => {
    // 예산 숫자 하나라도 늘면 1440 보드가 줄어든다 — 바꾸려면 위 표·여유를 같이 고치고 결정으로 남긴다
    const d: HudDims = hudDims(1440, 900, 1)
    expect([d.header, d.frameV, d.frameH, d.line, d.tools, d.padBottom]).toEqual([52, 20, 20, 24, 56, 4])
    const c = chromeOf(d)
    expect(c.top + c.bottom).toBe(176)
  })
})

/** 메시지 판 단계(#215·D-1203-03 표) — 띠는 실측(12-03)과 같아야 하고, 판을 둬도 보드는 위 표 그대로다. */
const BAND_TABLE = [
  { name: '390x844', vw: 390, vh: 844, dpr: 2, band: 108, lines: 2 },
  { name: '375x667', vw: 375, vh: 667, dpr: 2, band: 51, lines: 2 },
  { name: '360x640', vw: 360, vh: 640, dpr: 2, band: 24, lines: 1 },
  { name: '1280x720', vw: 1280, vh: 720, dpr: 1, band: 64, lines: 2 },
  { name: '1366x768', vw: 1366, vh: 768, dpr: 1, band: 112, lines: 2 },
  { name: '1440x900', vw: 1440, vh: 900, dpr: 1, band: 4, lines: 'inline' },
] as const

describe('메시지 판 단계(bandOf) — 최대 2줄', () => {
  it('경계: 50 이상 2줄 48px, 22~49 1줄 24px, 22 미만 inline', () => {
    expect(bandOf(50)).toEqual({ lines: 2, h: 48 })
    expect(bandOf(49)).toEqual({ lines: 1, h: 24 })
    expect(bandOf(22)).toEqual({ lines: 1, h: 24 })
    expect(bandOf(21)).toEqual({ lines: 'inline', h: 0 })
    expect(bandOf(0)).toEqual({ lines: 'inline', h: 0 })
    expect(bandOf(400).h).toBeLessThanOrEqual(48) // 3줄 단계 없음
  })
  for (const v of BAND_TABLE) {
    it(`${v.name} 띠 ${v.band}px = ${v.lines}, 판이 띠 안에 든다`, () => {
      const d = hudDims(v.vw, v.vh, v.dpr)
      const l = computeLayout({ vw: v.vw, vh: v.vh, dpr: v.dpr, chrome: chromeOf(d) })
      const band = bandPx(l.trayH, d)
      expect(band).toBe(v.band)
      const b = bandOf(band)
      expect(b.lines).toBe(v.lines)
      expect(b.h).toBeLessThanOrEqual(band)
    })
  }
})
