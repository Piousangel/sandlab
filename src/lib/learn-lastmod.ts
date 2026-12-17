/**
 * /learn/<slug> 장문의 sitemap lastmod(#371, D-1210-11 · D-1204-02 조건 6).
 *
 * 장문 화면 `<main>`에는 글 본문(updated)뿐 아니라 다른 글 목록(others)과 앞·뒤 글 링크가 들어 있다(src/app/learn/[slug]/page.tsx).
 * 그래서 새 글이 공개되는 날 **모든 장문의 `<main>`이 바뀐다**(check-live mainHash 실측: 12-10 #243·12-14 #244 공개 날 기존 글 전부 바뀜).
 *  - /learn/<slug> = max(그 글 updated, 목록 날짜) · 목록 날짜 = max(모든 장문 published 중 최신, LEARN_LIST_EDITED)
 * 글에 찍히는 updated·dateModified는 올리지 않는다 — 목록 변경은 sitemap 날짜에만 반영한다(D-1209-13 'updated 더 올리기 금지').
 *
 * 언제 고치나: 손댈 것 없음. 장문 공개 PR이 새 글 published·updated를 머지일(KST)로 적으면(D-1209-13 머지 조건 2) 나머지 글이 따라 올라간다.
 * 같은 PR에서 src/lib/hub-lastmod.ts '/learn'도 머지일로 올린다(빠뜨리면 lastmod-main-changes.test.ts 빨강).
 * published가 머지일보다 이르면 모든 장문 lastmod가 같이 이르다 — D-1209-13 머지 조건 2(published·updated = 머지일)가 막는다. 테스트는 머지일을 모른다.
 * 기존 글의 제목·순서를 바꾸는 PR(다른 글 목록·앞뒤 링크 글자가 바뀜) → LEARN_LIST_EDITED를 머지일로(그 글 updated도 머지일로).
 */
import type { Article } from '@/lib/learn/types'
import { ARTICLES } from '@/lib/learn/articles'

/** 기존 글의 제목·순서만 바뀐 마지막 날(KST 머지일). 지금은 없음 — 12-09~12-17 run에서 장문 `<main>`은 새 글 공개 날(12-10·12-14)에만 바뀌었다 */
export const LEARN_LIST_EDITED: string | null = null

/** 장문 목록(다른 글 목록·앞뒤 링크)이 마지막으로 바뀐 날 = max(가장 최근에 공개된 글의 published, LEARN_LIST_EDITED) */
export function learnListUpdated(all: readonly Pick<Article, 'published'>[] = ARTICLES, edited: string | null = LEARN_LIST_EDITED): string {
  return all.reduce((d, a) => (a.published > d ? a.published : d), edited ?? '')
}

/** /learn/<slug>의 lastmod(YYYY-MM-DD) */
export function articleLastmod(a: Pick<Article, 'updated'>, all: readonly Pick<Article, 'published'>[] = ARTICLES): string {
  const list = learnListUpdated(all)
  return list > a.updated ? list : a.updated
}
