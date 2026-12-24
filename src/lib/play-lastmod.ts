/**
 * /play/<id> 레벨 화면과 /play/<id>/guide 공략의 sitemap lastmod(#112·#371, D-1204-02 '재심사 가능' 조건 6, D-1210-11).
 *
 * 값 = 그 URL 서버 `<main>`이 실제로 마지막으로 바뀐 날(KST, main 머지 = 배포일). 빌드일·오늘로 채우지 않는다.
 * 레벨 화면 `<main>` = 공통 틀(describe.ts 문장·LevelAside·How to play·SpillPlayer 머리) + 판 고유(레벨 데이터·Notes) + 다음 판 링크.
 * 공략 `<main>` = 공략 글(updated) + 레벨 사실 줄(describeLevel: 목표·피할 것·동사·par) + 앞·뒤 판 공략 링크(판 id·이름).
 * 그래서 새 판이 공개되면 그 판 화면·공략이 생기고, **앞 판의 화면(다음 판 링크)과 앞 판 공략(next 링크)도 그날 바뀐다**
 * (12-14 2-8·2-9 공개 때 /play/2-7·/play/2-7/guide가 실측으로 바뀜). 판을 순서 중간에 넣으면 뒤 판 공략의 prev 링크도 바뀐다.
 *  - /play/<id>       = max(공통 틀 날짜, 판 고유 날짜, 공략 published(공략 링크가 생긴 날), 그 판 공개일, 다음 판 공개일)
 *  - /play/<id>/guide = max(공략 updated, 공략 화면 날짜, 그 판 공개일, 앞 판·다음 판 공개일)
 * 공략 `updated`·`published`(글에 찍히는 날짜)는 여기서 올리지 않는다 — 이웃 링크 변경은 sitemap 날짜에만 반영한다(D-1209-13 'updated 더 올리기 금지').
 *
 * 언제 고치나(손으로, 같은 PR에서. 날짜는 그 PR의 main 머지일 KST YYYY-MM-DD):
 *  - **레벨 공개 PR(2-10·2-11 …)** → LEVEL_RELEASED에 새 판 한 줄 + src/lib/hub-lastmod.ts의 '/play'(목록에 새 칸).
 *    이 두 곳이면 새 판 화면·공략, 앞 판 화면·공략, /play 허브가 모두 그 날짜가 된다. 공략 published·updated도 머지일로 적는다.
 *    한 줄을 빠뜨리면 lastmod-main-changes.test.ts가 빨강이다('첫 공개일 행 뒤의 판은 모두 공개일이 있다', '/play 허브 ≥ 최신 공개일').
 *  - 모든 레벨 화면 본문이 바뀌는 PR(describe.ts·LevelAside 공통 문장·page.tsx 본문) → PLAY_TEMPLATE_UPDATED를 머지일로.
 *    describe.ts 문장(목표·피할 것·동사·par)이 바뀌면 공략 사실 줄도 바뀐다 → 바뀐 판들의 GUIDE_PAGE_UPDATED[id]도 머지일로.
 *  - 일부 판의 화면만 바뀌는 PR(Notes·이름·힌트·보드, 특정 판에만 보이는 절) → PLAY_LEVEL_UPDATED[id]를 머지일로.
 *    목표·par가 바뀌면 그 판 GUIDE_PAGE_UPDATED[id]도. 판 이름을 바꾸면 앞 판 화면(PLAY_LEVEL_UPDATED[앞 판])과
 *    그 판·앞 판·뒤 판 공략(GUIDE_PAGE_UPDATED 세 칸)도 바뀐다.
 *  - 한 공략 글만 바뀌는 PR → 그 공략의 updated(글 날짜)를 머지일로. 여기 표는 그대로(레벨 화면 날짜는 안 움직인다).
 * 머지 전 확인: `node scripts/qa/pr4-gate/gate.mjs --a <main 빌드 out> --b out`의 changed 목록에 있는 /play/** URL이 위 규칙으로 모두 그 날짜가 되는지 본다.
 */
import { guideFor } from '@/lib/spill/guide/guides'
import { LEVELS } from '@/lib/spill/levels'
import { nextLevel, ordered } from '@/lib/spill/client/catalog'

/**
 * 공통 틀이 마지막으로 바뀐 날 — 12-09 #256(/play 크롬 정리 PR2, 2a0d49e)이 레벨 화면 `<main>`을 모두 바꿨다
 * (#371: 12-08·12-09 마지막 main 커밋 빌드의 `<main>` 해시가 /play/<id> 전부 다르다, scripts/qa/pr4-gate/last-change.mjs).
 * 그 전: 12-03 #255(How to play 동사 이름)·#237(판별 노트·본문 보강)·#250(실패 줄).
 * 12-09 run 48247009611 ~ 12-17 run 49923222901 check-live mainHash에서 1-1~1-10·2-1은 바뀜 0 — 12-09가 그대로 맞다.
 */
export const PLAY_TEMPLATE_UPDATED = '2026-12-09'

/**
 * 판 고유 화면이 공통 틀보다 늦게 바뀐 판(KST 머지일). 근거: check-live mainHash run 49094119159(12-13 18:43 KST) → 49221722357(12-14 14:45 KST)
 * 사이에 2-2~2-7 `<main>`이 바뀌었다. 그 창의 배포는 모두 12-14 KST다. 원인 = 12-14 #443(4452ad4): 판별 노트가 있는 판(2-2~2-9)의
 * 'What this level tests' 절을 실패 문 안으로 옮김(LevelAside). 노트 없는 1-x·2-1은 그대로다.
 */
export const PLAY_LEVEL_UPDATED: Readonly<Record<string, string>> = {
  '2-2': '2026-12-17', // #475 copy-audit-1217 Notes 정정(그 전 12-14 #443 4452ad4)
  '2-3': '2026-12-14', // #443 4452ad4
  '2-4': '2026-12-14', // #443 4452ad4
  '2-5': '2026-12-14', // #443 4452ad4
  '2-6': '2026-12-14', // #443 4452ad4
  '2-7': '2026-12-14', // #443 4452ad4 (같은 날 #218이 다음 판 링크도 바꿈 — LEVEL_RELEASED['2-8']로도 잡힌다)
  // 12-17 #475 copy-audit-1217: Notes 문장 정정(1-7 stuck 게이트 표현, 2-2 failSite 정체 판정·솔버 수(위 줄), 2-8 솔버 수)
  '1-7': '2026-12-17',
  '2-8': '2026-12-17',
}

/**
 * 공략 화면이 공략 글(updated) 밖의 이유로 바뀐 판(KST 머지일) — 레벨 사실 줄(목표·par·동사)이나 이웃 판 이름이 바뀐 날.
 * 지금은 없음: 12-09 run ~ 12-17 run에서 공략 `<main>` 변경은 2-7(next 링크)·2-8·2-9(생김)뿐이고, 셋 다 LEVEL_RELEASED로 잡힌다.
 */
export const GUIDE_PAGE_UPDATED: Readonly<Record<string, string>> = {}

/** 레벨 공개일 근거: 날짜(KST, 그 판을 넣은 PR의 main 머지일 = 배포일)·PR */
export interface LevelRelease {
  readonly date: string
  readonly pr: string
}

/**
 * 판이 공개된 날(= /play/<id>·/play/<id>/guide가 생긴 날). 증명된 판만 적는다.
 * 2-8·2-9: check-live run 49094119159(12-13) → 49221722357(12-14)에서 두 판 화면·공략 URL이 새로 생겼고, 넣은 PR의 머지·배포가 모두 12-14 KST다.
 * 그 전 판의 공개일은 공통 틀(12-09)·공략 날짜보다 앞이라 lastmod에 영향이 없어 적지 않는다.
 */
export const LEVEL_RELEASED: Readonly<Record<string, LevelRelease>> = {
  '2-8': { date: '2026-12-14', pr: '#218' },
  '2-9': { date: '2026-12-14', pr: '#445' },
  '2-10': { date: '2026-12-21', pr: '#500' },
  '2-11': { date: '2026-12-25', pr: '#501' },
}

const latest = (dates: readonly (string | undefined)[]): string =>
  dates.filter((d): d is string => !!d).reduce((a, b) => (b > a ? b : a), '')

/** 그 판과 다음 판(앞 판 화면·공략에 링크로 들어간다)의 공개일 */
function releaseDates(id: string, released: Readonly<Record<string, LevelRelease>>): (string | undefined)[] {
  return [released[id]?.date, released[nextLevel(LEVELS, id)?.id ?? '']?.date]
}

/** 앞 판(공략 prev 링크) id — 공략 화면과 같은 ordered(LEVELS) 순서 */
function prevId(id: string): string | undefined {
  const list = ordered(LEVELS)
  const i = list.findIndex((l) => l.id === id)
  return i > 0 ? list[i - 1].id : undefined
}

/** /play/<id>의 lastmod(YYYY-MM-DD) */
export function playLastmod(id: string, released: Readonly<Record<string, LevelRelease>> = LEVEL_RELEASED): string {
  // 레벨 화면에는 공략 글이 아니라 'Read the <id> guide' 링크만 있다 — 링크가 생긴 날(공략 published)만 화면을 바꾼다.
  // 공략 updated(글 수정)는 공략 URL만 바꾸므로 여기 넣지 않는다(#475: 1-1·1-5·2-9 공략만 고친 날 /play/<id> 날짜가 안 바뀐 채 올라가지 않게).
  return latest([PLAY_TEMPLATE_UPDATED, PLAY_LEVEL_UPDATED[id], guideFor(id)?.published, ...releaseDates(id, released)])
}

/** /play/<id>/guide의 lastmod(YYYY-MM-DD) — 공략이 없으면 undefined */
export function guideLastmod(id: string, released: Readonly<Record<string, LevelRelease>> = LEVEL_RELEASED): string | undefined {
  const g = guideFor(id)
  return g && latest([g.updated, GUIDE_PAGE_UPDATED[id], ...releaseDates(id, released), released[prevId(id) ?? '']?.date])
}
