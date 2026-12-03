/**
 * 캡처 대리 하네스(#222, D-1203-02) — 대리 입력(스크린숏 픽셀·'지금')을 게임 입력으로 바꾸는 순수 함수.
 *
 * 페이지의 실제 입력 경로(SpillPlayer ghostFor·onDown)와 같은 함수(pointerAction·pointerToTile·hitGate)를 쓴다.
 * 여기서 타일을 '추정'하지 않는다 — 같은 픽셀이면 페이지와 같은 수가 나와야 하고, 다르면 재검증(rerun.ts)이 불일치로 잡는다.
 */
import type { LevelDef, Verb } from '../../../src/lib/spill/level/define'
import type { ActionInput, CssRect } from '../../../src/lib/spill/play/input'
import { pointerAction, pointerToTile } from '../../../src/lib/spill/play/input'
import { TILE, W } from '../../../src/lib/spill/sim/grid'

/** 본판: 390×844 CSS, DPR 2 → 스크린숏 PNG는 780×1688. 대리가 주는 좌표는 PNG 픽셀이다. */
export const VIEW = { width: 390, height: 844, dpr: 2 } as const
/** 판독 점검용 1장(첫 화면) */
export const READ_VIEW = { width: 1440, height: 900, dpr: 2 } as const
/** 실행 중 프레임 간격(벽시계 ms, 1배속이면 30틱) */
export const FRAME_MS = 500
/** '지금' 탭 = 본 프레임의 틱 + 반응 15틱(250ms) × 그 프레임의 표시 배속(#219 진전 없음 4배 포함) */
export const REACT_TICKS = 15
export const BOOST = 4

export const pngToCss = (px: number, dpr: number = VIEW.dpr): number => px / dpr
export const cssToPng = (css: number, dpr: number = VIEW.dpr): number => Math.round(css * dpr)

/** 컨트롤러가 실제로 도는 배속(controller.ts shownSpeed와 같은 규칙: boost면 min(4, cap), 아니면 사용자 배속). */
export function shownSpeed(s: { speed: number; speedCap: number; boost: boolean }): number {
  return s.boost ? Math.min(BOOST, s.speedCap) : s.speed
}

/** '지금'의 틱: 대리가 본 마지막 프레임 틱 + 15틱 × 그 프레임의 표시 배속. 끝 틱을 넘지 않는다. */
export function expectedTapTick(frameTick: number, speed: number, endTick: number | null = null): number {
  const t = frameTick + REACT_TICKS * speed
  return endTick !== null && t > endTick ? endTick : t
}

/** 페이지 첫 선택 도구(SpillPlayer selected 초기값과 같은 순서) */
export function defaultVerb(def: LevelDef): Verb | null {
  const v = def.verbs ?? {}
  return v.dig ? 'dig' : v.line ? 'line' : v.drop ? 'drop' : null
}

/** 도구 버튼 이름(화면 라벨: Dig·Ice·Acid·Plank·Gate …) → 동사. 버튼이 아니면 null. */
export function verbForLabel(def: LevelDef, name: string): Verb | null {
  const v = def.verbs ?? {}
  const n = name.trim().toLowerCase().replace(/,.*$/, '')
  if (v.dig && n === 'dig') return 'dig'
  if (v.drop && n === v.drop.kind.toLowerCase()) return 'drop'
  if (v.line && n === v.line.mat.toLowerCase()) return 'line'
  if (v.trigger?.length && n === 'gate') return 'trigger'
  return null
}

export interface PxPoint { x: number; y: number }

/**
 * 설치 입력(누르기·끌기) → 게임 수. 페이지 ghostFor와 같은 함수(pointerAction):
 * 드롭은 손을 뗀 점의 타일(놓인 타일 = 누른 타일, 12-03 손가락 보정 제거), 파기·선은 누른 점 → 뗀 점을 snapLine.
 * 좌표는 PNG 픽셀, rect는 그 순간 보드(오버레이 캔버스)의 CSS 박스.
 */
export function inputToAction(def: LevelDef, verb: Verb | null, down: PxPoint, up: PxPoint, rect: CssRect, dpr: number = VIEW.dpr): ActionInput | null {
  if (!verb) return null
  const start = pointerToTile(pngToCss(down.x, dpr), pngToCss(down.y, dpr), rect)
  return pointerAction(def.verbs, verb, pngToCss(up.x, dpr), pngToCss(up.y, dpr), rect, start)
}

/** 타일 중심의 PNG 픽셀(운영자 자가 점검·단위 테스트용 역변환 — 대리에게는 주지 않는다). 드롭도 보정 없음 — 누른 타일에 놓인다. */
export function tileToPng(tx: number, ty: number, rect: CssRect, opts: { dpr?: number } = {}): PxPoint {
  const css = rect.width / (W / TILE)
  const x = rect.left + (tx + 0.5) * css
  const y = rect.top + (ty + 0.5) * css
  const dpr = opts.dpr ?? VIEW.dpr
  return { x: cssToPng(x, dpr), y: cssToPng(y, dpr) }
}

/** 프레임 이름(docs/design/board-v* 규약: <폭>-<레벨>-<a-plan|a-ready|b-run|c-result>) */
export function frameName(n: number, width: number, level: string, kind: 'a-plan' | 'a-ready' | 'b-run' | 'c-result', extra = ''): string {
  return `${String(n).padStart(3, '0')}-${width}-${level}-${kind}${extra ? '-' + extra : ''}.png`
}
