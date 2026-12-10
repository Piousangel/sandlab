/**
 * 보드 렌더 스타일 상태(D-1202-02) — canvas.ts와 terrain.ts가 같이 읽는다(terrain 배경 캐시 키 = (scale, 스타일), 카드 #363).
 * 'v2'   = 기기 해상도 정적 지형 층(terrain.ts) + 셀 층(cells2.ts) 겹침(카드 #184) — 기본값
 * 'v2r2' = v2와 같은 겹침 경로 + #297 ㉮′ 2회차 ② 시안 배경(D-1210-09: 지층 대비 ×0.5·cap 고정·좌우·아래 비네트 ≤0.15, 팔레트 그대로).
 *          `NEXT_PUBLIC_BOARD_STYLE=v2r2` 빌드에서만 켜진다 — 채점(#297) 전 기본값 변경 0
 * 'v1'   = 셀 해상도 덩어리 셰이딩(board.ts, 카드 #183), 'classic' = 카드 #151 렌더
 */
export type BoardStyle = 'v2' | 'v2r2' | 'v1' | 'classic'
export const BOARD_STYLES: readonly BoardStyle[] = ['v2', 'v2r2', 'v1', 'classic']

/** 플래그 값 → 스타일. 비어 있으면 기본 v2, 모르는 값은 throw(예전엔 조용히 v2로 바꿔 오타가 기본 렌더로 숨었다 — 카드 #363) */
export function parseBoardStyle(v: string | undefined): BoardStyle {
  if (v === undefined || v === '') return 'v2'
  if ((BOARD_STYLES as readonly string[]).includes(v)) return v as BoardStyle
  throw new Error(`NEXT_PUBLIC_BOARD_STYLE 모르는 값: ${JSON.stringify(v)} (허용: ${BOARD_STYLES.join('|')})`)
}

export const BOARD_STYLE: BoardStyle = parseBoardStyle(process.env.NEXT_PUBLIC_BOARD_STYLE)
let style: BoardStyle = BOARD_STYLE
/** 지금 렌더 스타일 */
export const boardStyle = (): BoardStyle => style
/** 스타일 상태만 바꾼다(표시색 표는 canvas.ts setBoardStyle이 같이 바꾼다) */
export function setStyleState(s: BoardStyle): void {
  style = parseBoardStyle(s)
}
/** 기기 해상도 지형 층 겹침 경로(v2 계열)인가 — 'v2' 문자열 비교 대신 이것 하나로 */
export const isLayeredStyle = (s: BoardStyle = style): boolean => s === 'v2' || s === 'v2r2'
