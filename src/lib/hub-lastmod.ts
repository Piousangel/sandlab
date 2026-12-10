/**
 * 허브 URL의 sitemap lastmod(#371, D-1210-11 · D-1204-02 '재심사 가능' 조건 6).
 *
 * 값 = 그 URL 서버 `<main>` 텍스트가 실제로 마지막으로 바뀐 날(KST, main 머지 = 배포일)과 근거 커밋.
 * 근거는 #359 `<main>` 해시(check:live mainHash)로 main 커밋별 build:prod를 비교해 정한다 — scripts/qa/pr4-gate/last-change.mjs.
 * **증명하지 못한 허브는 null(lastmod 없음).** 빌드일·배포일·오늘로 채우지 않는다(신선도 조작, D-1210-11).
 *
 * 언제 고치나(손으로, 같은 PR에서): 그 허브의 `<main>` 글자를 바꾸는 PR이 머지일(KST)과 자기 커밋·PR 번호로 올린다.
 *  - /learn: 장문 PR(#245·#244 등)이 /learn 목록을 바꾸면 그 PR에서.
 *  - /play: #212·#228 등 /play 허브 `<main>`을 바꾸는 PR에서.
 * 머지 전 확인: `node scripts/qa/pr4-gate/gate.mjs --a <main 빌드 out> --b out`의 changed 목록에 허브가 있으면 여기 날짜도 바뀌어야 한다.
 */

export const HUB_PATHS = ['/', '/gallery', '/daily', '/play', '/learn'] as const
export type HubPath = (typeof HUB_PATHS)[number]

/** 근거: 날짜(KST YYYY-MM-DD)·그날 `<main>`을 바꾼 main 커밋·PR */
export interface HubEvidence {
  readonly date: string
  readonly commit: string
  readonly pr: string
}

/**
 * 12-10 실측(#371): main 커밋 54개(11-21~12-10 날마다 마지막 커밋 20 + 변경일 안 빌드 입력 커밋 34)를 build:prod 해 `<main>` 해시를 비교했다.
 * 같은 커밋 두 번 빌드 diff 0(결정적). 창 시작(11-21) 이후 다섯 허브 모두 변경이 잡혀 비운 허브는 없다. 근거 커밋의 deploy.yml은 모두 같은 KST 날 success.
 * /play 허브는 /play/<id>(PLAY_TEMPLATE_UPDATED, #256 12-09)와 다른 쪽이다 — #256은 레벨 화면만 바꿨고 /play 목록 `<main>`은 12-02 뒤로 그대로다.
 */
export const HUB_MAIN_UPDATED: Readonly<Record<HubPath, HubEvidence | null>> = {
  '/': { date: '2026-12-03', commit: '3684557', pr: '#237' },
  '/gallery': { date: '2026-12-03', commit: '3684557', pr: '#237' },
  '/daily': { date: '2026-12-03', commit: '3684557', pr: '#237' },
  '/play': { date: '2026-12-02', commit: 'e95ac92', pr: '#180' },
  '/learn': { date: '2026-12-10', commit: 'f25d64e', pr: '#243' },
}

/** 허브의 lastmod(YYYY-MM-DD) — 증명 못 했으면 undefined(sitemap에 lastmod를 쓰지 않는다) */
export function hubLastmod(p: HubPath, table: Readonly<Record<HubPath, HubEvidence | null>> = HUB_MAIN_UPDATED): string | undefined {
  return table[p]?.date
}
