/**
 * /play 데스크톱(≥900) 첫 화면 배치 토글(#227 PR3b, D-1203-13 '같은 회차 3안 비교').
 *
 *  - 'side'  = ㉮ PR3(6ba9ef2) 그대로: 노트(aside)는 오른쪽 320 열, 첫 화면 안(D-1203-11 ③).
 *  - 'below' = ㉯ 노트만 첫 화면 아래 일반 흐름으로(CSS 배치만 — DOM·문장·hidden·details·display:none 0). 오른쪽 320 열은 빈 채로.
 *  - 'fill'  = ㉰ ㉯ + 무대 채움(무대 면이 헤더 띠·오른쪽 열까지, 밝은 면 줄임).
 *
 * 보드 rect는 셋 다 같다 — render/layout.ts가 stageW = vw − 320으로 재므로 오른쪽 열(그리드 2열)은 어느 안에서도 남긴다.
 * 390(모바일)은 셋 다 같은 그림이다(속성은 데스크톱에서만 붙는다). 빌드 때 `NEXT_PUBLIC_PLAY_DESK`로 고른다(Next가 상수로 굽는다).
 */
export type DeskLayout = 'side' | 'below' | 'fill'

export const DESK_LAYOUT_DEFAULT: DeskLayout = 'fill'

export function deskLayout(value: string | undefined = process.env.NEXT_PUBLIC_PLAY_DESK): DeskLayout {
  return value === 'side' || value === 'below' || value === 'fill' ? value : DESK_LAYOUT_DEFAULT
}

export const DESK_LAYOUT: DeskLayout = deskLayout()
