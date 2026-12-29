/**
 * 허브 URL의 sitemap lastmod(#371, D-1210-11 · D-1204-02 '재심사 가능' 조건 6).
 *
 * 값 = 그 URL 서버 `<main>` 텍스트가 실제로 마지막으로 바뀐 날(KST, main 머지 = 배포일)과 근거 커밋.
 * 근거는 #359 `<main>` 해시(check:live mainHash)로 main 커밋별 build:prod를 비교해 정한다 — scripts/qa/pr4-gate/last-change.mjs.
 * **증명하지 못한 허브는 null(lastmod 없음).** 빌드일·배포일·오늘로 채우지 않는다(신선도 조작, D-1210-11).
 *
 * 언제 고치나(손으로, 같은 PR에서): 그 허브의 `<main>` 글자를 바꾸는 PR이 머지일(KST)과 PR 번호로 올린다.
 * commit 칸은 그 PR 브랜치의 마지막 커밋 SHA(7자)를 적는다 — squash SHA는 머지 뒤에야 생긴다. 다음 실측 PR이 main SHA로 바로잡는다.
 *  - /learn: **장문 공개 PR**(새 글 = /learn 목록에 한 칸). 새 글 published·updated도 머지일로 적는다(D-1209-13).
 *    다른 글들의 lastmod는 src/lib/learn-lastmod.ts가 최신 published로 따라 올린다(글마다 손댈 것 없음).
 *    /learn 목록에는 글마다 updated 날짜·읽는 시간·설명이 찍힌다 → **기존 글을 고쳐 updated를 올리는 PR도** '/learn'을 머지일로.
 *  - /play: **레벨 공개 PR(2-10·2-11 …)**(목록에 새 칸) — src/lib/play-lastmod.ts LEVEL_RELEASED 한 줄과 함께. #212·#228처럼 목록 문장·칸을 바꾸는 PR도.
 *  - /·/daily·/gallery: 홈·데일리·갤러리 서버 `<main>` 문장·구성을 바꾸는 PR(예: 12-14 #423·#429·#315).
 * 빠뜨림 막이: lastmod-main-changes.test.ts가 '/learn 허브 ≥ 모든 장문 published·updated', '/play 허브 ≥ 모든 LEVEL_RELEASED'를 본다.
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
 *
 * 12-17 재실측(#371, D-1217-01): check-live 예약 run 14개(12-09 48247009611 ~ 12-17 49923222901) 아티팩트의 라이브 `<main>` 해시(mainHash)를 이어 비교했다.
 *  - /·/daily·/play·/learn: run 49094119159(12-13 18:43 KST) → 49221722357(12-14 14:45 KST) 사이에 바뀜. 그 창의 사이트 배포는 모두 12-14 KST
 *    (12-13 22:05 배포 aea7c8f는 DECISIONS.md만). 그 뒤 12-17 run까지 바뀜 0. 커밋은 그날 그 허브의 서버 `<main>` 입력을 마지막으로 바꾼 머지:
 *    / ·/daily = #315 2eeec03(오늘 카드·DAILY_LEDE, 커밋 본문 '<main> 변경 URL은 / · /daily'), /play = #445 a4c82c6(2-9 칸), /learn = #244 7d5e055(새 글 칸).
 *  - /gallery: 14 run 내내 바뀜 0 → 12-03 그대로.
 *  - /learn 12-17: #245(9225894, 10:06 KST 머지)가 새 글 칸을 더했다. 로컬 build:prod `<main>` 해시를 12-17 07:41 라이브 run 49923222901과 비교해
 *    /learn·장문 9편이 바뀌고 새 글 1편이 생긴 것 말고는 71 URL이 같음을 확인했다(#371 PR 본문).
 * 12-17 copy-audit-1217(#475, b3d77f4): /daily 규칙 절 개인정보 문장, /learn 소개 문장·장문 5편 updated가 바뀐다(pr4-gate --main-only, PR 본문).
 * /play 허브는 /play/<id>(src/lib/play-lastmod.ts)와 다른 쪽이다 — #256(12-09)은 레벨 화면만 바꿨다.
 */
export const HUB_MAIN_UPDATED: Readonly<Record<HubPath, HubEvidence | null>> = {
  '/': { date: '2026-12-29', commit: 'a9f9654', pr: '#664' }, // Sandlab 3.0 Glass Terrarium + below-the-fold Studio Companion
  '/gallery': { date: '2026-12-29', commit: 'a9f9654', pr: '#664' }, // Sandlab 3.0 Living Dioramas & Contraptions Showcase (#sandlab= seeds)
  '/daily': { date: '2026-12-29', commit: 'a9f9654', pr: '#664' }, // Sandlab 3.0 5 Daily Alchemy Stories + companion notes
  '/play': { date: '2026-12-25', commit: 'ae22b35', pr: '#503' }, // 2-11 공개(#440, D-1217-01 · D-1218-01)
  '/learn': { date: '2026-12-17', commit: 'b3d77f4', pr: '#475' }, // 같은 날 #245(9225894) 새 글 칸 뒤, 소개 문장·장문 5편 updated 정정(copy-audit-1217)
}

/**
 * /privacy 본문(`<main>`)이 실제로 바뀐 날(#477 → #664). 화면의 'Last updated'도 이 날짜를 쓴다(src/app/privacy/page.tsx).
 */
export const PRIVACY_MAIN_UPDATED: HubEvidence = { date: '2026-12-29', commit: 'a9f9654', pr: '#664' }

/** 허브의 lastmod(YYYY-MM-DD) — 증명 못 했으면 undefined(sitemap에 lastmod를 쓰지 않는다) */
export function hubLastmod(p: HubPath, table: Readonly<Record<HubPath, HubEvidence | null>> = HUB_MAIN_UPDATED): string | undefined {
  return table[p]?.date
}
