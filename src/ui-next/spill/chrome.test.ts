/**
 * 크롬 예산 불변식(카드 #227 단언 10, D-1203-07) — /play 크롬 정리(PR1~3)는 높이 안의 글자·모양·가로 배치만 바꾸고
 * chrome.ts의 높이 숫자(MOBILE·DESK 단, LEAN_V2, HUD)는 하나도 바꾸지 않는다. 1440은 여유 4px, 375×667은 1px이라
 * 숫자 하나가 늘면 보드 배율 한 단이 통째로 떨어진다(boardSize.test.ts). 그 표가 '결과'를 지키고, 이 파일은 '입력 숫자'를 못 박는다.
 *
 * - hudDims 표: 390·360·375·414(모바일 dpr 2)·1366·1440(데스크톱 dpr 1) + 서버 그림(vh 없음).
 * - 원문 숫자: chrome.ts의 단 배열·LEAN·HUD 줄을 소스에서 그대로 읽어 비교한다(단 C·좁은 데스크톱 단처럼 표 뷰포트로 닿지 않는 단도 잡는다).
 * 바꾸려면 결정(DECISIONS)으로 남기고 boardSize.test의 보드 표와 2-5 재보정을 같이 한다.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { HUD, LEAN_V2, LEAN_V2_DESK, chromeOf, hudDims } from './chrome'

const A = { tier: 'A', header: 44, strip: 56, frameV: 20, frameH: 8, line: 44, tools: 64, padBottom: 8 }
const B = { tier: 'B', header: 44, strip: 56, frameV: 12, frameH: 6, line: 44, tools: 64, padBottom: 8 }
const D = { tier: 'D', header: 52, strip: 0, frameV: 20, frameH: 20, line: 24, tools: 56, padBottom: 4 }

const TABLE = [
  { name: '390x844', vw: 390, vh: 844, dpr: 2, d: A, chrome: { top: 120, bottom: 136, side: 16 } },
  { name: '360x640', vw: 360, vh: 640, dpr: 2, d: A, chrome: { top: 120, bottom: 136, side: 16 } },
  { name: '375x667', vw: 375, vh: 667, dpr: 2, d: A, chrome: { top: 120, bottom: 136, side: 16 } },
  { name: '414x896', vw: 414, vh: 896, dpr: 2, d: B, chrome: { top: 112, bottom: 128, side: 12 } },
  { name: '1366x768', vw: 1366, vh: 768, dpr: 1, d: D, chrome: { top: 72, bottom: 104, side: 40 } },
  { name: '1440x900', vw: 1440, vh: 900, dpr: 1, d: D, chrome: { top: 72, bottom: 104, side: 40 } },
] as const

describe('hudDims 표(#227 단언 10)', () => {
  for (const v of TABLE) {
    it(`${v.name} = 단 ${v.d.tier}, 크롬 ${v.chrome.top}/${v.chrome.bottom}/${v.chrome.side}`, () => {
      const d = hudDims(v.vw, v.vh, v.dpr)
      expect(d).toEqual(v.d)
      expect(chromeOf(d)).toEqual(v.chrome)
    })
  }
  it('서버 그림(vh 없음) = 첫 단', () => {
    expect(hudDims(390)).toEqual(A)
    expect(hudDims(1440)).toEqual(D)
  })
})

describe('chrome.ts 높이 숫자 원문(#227 — 변경 0)', () => {
  const src = readFileSync(fileURLToPath(new URL('./chrome.ts', import.meta.url)), 'utf8')
  it('MOBILE·DESK 단 배열 5줄이 그대로다', () => {
    const tiers = [...src.matchAll(/^\s*\{ tier: '[A-D]'[^}]*\},?$/gm)].map((m) => m[0].trim())
    expect(tiers).toEqual([
      "{ tier: 'A', header: 44, strip: 56, frameV: 20, frameH: 8, line: 44, tools: 64, padBottom: 8 },",
      "{ tier: 'B', header: 44, strip: 56, frameV: 12, frameH: 6, line: 44, tools: 64, padBottom: 8 },",
      "{ tier: 'C', header: 44, strip: 56, frameV: 3, frameH: 3, line: 40, tools: 56, padBottom: 8 },",
      "{ tier: 'D', header: 52, strip: 0, frameV: 20, frameH: 20, line: 24, tools: 56, padBottom: 4 },",
      "{ tier: 'D', header: 52, strip: 0, frameV: 20, frameH: 4, line: 24, tools: 56, padBottom: 4 },",
    ])
  })
  it('LEAN_V2·LEAN_V2_DESK·HUD 상수가 그대로다', () => {
    expect(LEAN_V2).toEqual({ top: 95, bottom: 115, side: 6 })
    expect(LEAN_V2_DESK).toEqual({ top: 60, bottom: 116, side: 8 })
    expect(HUD).toEqual({ header: 44, headerDesk: 52, strip: 56, frameDesk: 20 })
  })
})
