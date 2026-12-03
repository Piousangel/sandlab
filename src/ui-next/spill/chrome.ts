/**
 * 새 Spill HUD의 세로 예산 — 순수 함수(테스트가 390·360·414·1440 배치를 직접 잰다).
 * SpillHud.tsx가 그리는 높이와 반드시 같아야 한다(Frame이 같은 hudDims를 다시 불러 같은 값을 쓴다).
 *
 * v3(카드 #163, 시안 A2「모래 길」):
 *  모바일:  헤더 44(World·Room + 이름) · 목표 띠 56(항아리·보석·별 조건) = 크롬 100 · 사암 액자 위 | 보드 | 액자 아래 · 진행 줄 · 받침 위 도구 트레이 · 아래 여백 8
 *  데스크톱(≥900): 헤더 52(제목 + 항아리·보석·별 조건 한 줄) · 액자 20 | 보드 | 액자 20 · 진행 줄 24 · 도구 트레이 56 · 아래 4 = 176(v2와 같음)
 *
 * 보드는 2:3 정수 장치 픽셀 배율(computeScale)이라 크롬이 몇 px만 늘어도 배율 한 단이 떨어질 수 있다.
 * 그래서 모바일 액자·트레이는 '단(tier)'으로 고른다: 두꺼운 액자(A)부터 시도해 보드 폭이 v2 예산(LEAN = 210·6)보다
 * 줄어들면 다음 단으로. 마지막 단(C)은 v2와 세로·가로 합이 같아 보드가 절대 줄지 않는다(카드 #163 불변: 셀 영역 축소 0).
 */
import { DESKTOP_MIN, computeLayout, type LayoutChrome } from '@/lib/spill/render/layout'

export interface HudDims {
  tier: 'A' | 'B' | 'C' | 'D'
  header: number
  /** 목표 띠(모바일). 데스크톱은 헤더 안에 들어가 0. */
  strip: number
  /** 액자 위·아래 두께 */
  frameV: number
  /** 액자 좌우 두께 */
  frameH: number
  line: number
  tools: number
  padBottom: number
}

const MOBILE: HudDims[] = [
  { tier: 'A', header: 44, strip: 56, frameV: 20, frameH: 8, line: 44, tools: 64, padBottom: 8 },
  { tier: 'B', header: 44, strip: 56, frameV: 12, frameH: 6, line: 44, tools: 64, padBottom: 8 },
  // C = v2(#151)와 같은 합: 위 103 + 아래 107 = 210, 좌우 6
  { tier: 'C', header: 44, strip: 56, frameV: 3, frameH: 3, line: 40, tools: 56, padBottom: 8 },
]
const DESK: HudDims[] = [
  { tier: 'D', header: 52, strip: 0, frameV: 20, frameH: 20, line: 24, tools: 56, padBottom: 4 },
  // 좁고 긴 데스크톱(가로가 보드 폭을 정할 때)만 — 좌우 4 = v2 데스크톱 side 8
  { tier: 'D', header: 52, strip: 0, frameV: 20, frameH: 4, line: 24, tools: 56, padBottom: 4 },
]

/** 구버전(v2) 호환 상수 — 문서·테스트용. 모바일 크롬(헤더+목표 띠) ≤ 100(R2 r2 고칠 것 3). */
export const HUD = { header: 44, headerDesk: 52, strip: 56, frameDesk: 20 } as const

export function chromeOf(d: HudDims): LayoutChrome {
  return {
    top: d.header + d.strip + d.frameV,
    bottom: d.frameV + d.line + d.tools + d.padBottom,
    side: d.frameH * 2,
  }
}

/** v2(카드 #151 시점) 예산 — 보드가 이보다 작아지면 안 된다. */
export const LEAN_V2: LayoutChrome = { top: 95, bottom: 115, side: 6 }
export const LEAN_V2_DESK: LayoutChrome = { top: 60, bottom: 116, side: 8 }

/** vw만 알 때(서버 그림) — 첫 단. vh·dpr를 알면 보드가 v2보다 작아지지 않는 가장 두꺼운 단. */
export function hudDims(vw: number, vh?: number, dpr = 1, safeBottom = 0): HudDims {
  const desk = vw >= DESKTOP_MIN
  const tiers = desk ? DESK : MOBILE
  if (vh === undefined) return tiers[0]
  const floor = computeLayout({ vw, vh, dpr, safeBottom, chrome: desk ? LEAN_V2_DESK : LEAN_V2 }).cssW
  for (const d of tiers) {
    if (computeLayout({ vw, vh, dpr, safeBottom, chrome: chromeOf(d) }).cssW >= floor) return d
  }
  return tiers[tiers.length - 1]
}

export function spillChrome(vw: number, vh?: number, dpr?: number, safeBottom?: number): LayoutChrome {
  return chromeOf(hudDims(vw, vh, dpr, safeBottom))
}

/**
 * 메시지 판(카드 #215·D-1203-03)의 줄 수 — 보드 액자와 진행 줄 사이 빈 띠 높이로 결정적으로 고른다. **최대 2줄**.
 * 띠는 트레이(flex-end) 안의 남는 공간이라 판을 거기 두면 크롬 예산(chromeOf)·보드 크기는 그대로다.
 *  - 띠 ≥ 50: 2줄 판 48px(L1 15/20 굵게 + L2 14/20, 위아래 4) — 390·375×667·1280·1366
 *  - 띠 22~49: 1줄 판 24px(L1만) — 360×640
 *  - 띠 < 22: inline — L1은 진행 줄(24) 안, L2는 사이드바 맨 위 — 1440×900(띠 4)
 */
export type BandLines = 2 | 1 | 'inline'
export interface Band {
  lines: BandLines
  /** 판 높이(px). inline은 0(진행 줄 안). */
  h: number
}
export const BAND_TWO = 50
export const BAND_ONE = 22
export const PLATE_H = { two: 48, one: 24 } as const

export function bandOf(band: number): Band {
  if (band >= BAND_TWO) return { lines: 2, h: PLATE_H.two }
  if (band >= BAND_ONE) return { lines: 1, h: PLATE_H.one }
  return { lines: 'inline', h: 0 }
}

/** 빈 띠 높이 = 트레이 높이(layout.trayH, safe-area 포함) − 액자 아래 − 진행 줄 − 도구 − 아래 여백 − safe-area. */
export function bandPx(trayH: number, d: HudDims, safeBottom = 0): number {
  return Math.max(0, trayH - safeBottom - chromeOf(d).bottom)
}
