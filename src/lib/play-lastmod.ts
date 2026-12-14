/**
 * /play/<id> 레벨 화면의 sitemap lastmod(#112, D-1204-02 '재심사 가능' 조건 6).
 *
 * 레벨 화면 서버 `<main>` = 공통 틀(describe.ts 문장·LevelAside·How to play·SpillPlayer 머리) + 판 고유(레벨 데이터·Notes).
 * lastmod = max(공통 틀 날짜, 판 고유 날짜, 공략 updated). 새 판은 공략과 같은 날 나가므로 표에 없어도 공략 날짜로 잡힌다
 * — 그래서 레벨 출시 PR(예: #218)은 이 파일을 건드리지 않아도 된다.
 *
 * 언제 고치나(손으로, 같은 PR에서):
 *  - 모든 레벨 화면 본문이 바뀌는 PR(describe.ts·LevelAside·page.tsx 본문 문장) → PLAY_TEMPLATE_UPDATED를 머지 날짜로.
 *  - 한 판의 Notes·이름·힌트·보드만 바뀌는 PR → PLAY_LEVEL_UPDATED[id]를 머지 날짜로.
 * 날짜는 KST 기준 YYYY-MM-DD. 미래 날짜·없는 id는 sitemap.test.ts가 막는다.
 */
import { guideFor } from '@/lib/spill/guide/guides'

/**
 * 공통 틀이 마지막으로 바뀐 날 — 12-09 #256(/play 크롬 정리 PR2, 2a0d49e)이 레벨 화면 `<main>`을 모두 바꿨다
 * (#371: 12-08·12-09 마지막 main 커밋 빌드의 `<main>` 해시가 /play/<id> 전부 다르다, scripts/qa/pr4-gate/last-change.mjs).
 * 그 전: 12-03 #255(How to play 동사 이름)·#237(판별 노트·본문 보강)·#250(실패 줄).
 */
export const PLAY_TEMPLATE_UPDATED = '2026-12-09'

/** 판 고유 내용이 공통 틀보다 늦게 바뀐 판만 적는다(지금은 없음 — 12-09 이후 판 고유 변경 0) */
export const PLAY_LEVEL_UPDATED: Readonly<Record<string, string>> = {}

/** /play/<id>의 lastmod(YYYY-MM-DD) */
export function playLastmod(id: string): string {
  const dates = [PLAY_TEMPLATE_UPDATED, PLAY_LEVEL_UPDATED[id], guideFor(id)?.updated]
  return dates.filter((d): d is string => !!d).reduce((a, b) => (b > a ? b : a))
}
