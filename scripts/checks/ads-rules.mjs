/**
 * 광고 로더 허용 목록 — verify-ads(빌드 out/)와 check:live(라이브 sitemap URL, #230)가 같은 규칙을 쓴다.
 * 경로는 out/ 기준 HTML 상대 경로(`play.html`, `learn/<slug>.html`). 라이브 URL은 thin.mjs `htmlPathFor`로 바꿔 맞춘다.
 */
// 광고 코드 흔적 — 로더 URL뿐 아니라 광고 단위(<ins class="adsbygoogle">)도 잡는다.
export const AD_LOADER_MARK = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'
export const AD_UNIT_MARK = 'class="adsbygoogle'
export const MARKS = [AD_LOADER_MARK, AD_UNIT_MARK]

// 광고 허용 페이지 (out/ 기준 상대 경로). 정규식은 동적 세그먼트용.
// /privacy·/terms·/contact는 광고 없음(정책 페이지에 광고 = 인벤토리 부풀리기로 보인다, 2026-10-09 감사).
// /learn 목록은 링크 모음이라 본문이 얇다(약 216단어) — 광고 없음(2026-11-16 AdSense 재검토 점검).
export const ALLOW = [
  /^guide\.html$/,
  /^recipes\.html$/,
  /^puzzles\.html$/,
  /^changelog\.html$/,
  /^play\.html$/,
  /^play\/[^/]+\/guide\.html$/,
  /^learn\/[a-z0-9-]+\.html$/,
  /^materials\.html$/,
  /^materials\/[a-z]+\.html$/,
  /^about\.html$/,
]
export const CANVAS = [/^play\/(?!.*\/guide\.html$).+\.html$/, /^spill\//, /^d\//]

/** out/ 상대 경로가 광고 허용 페이지인가(퍼즐·캔버스 화면은 허용 정규식에 걸려도 아니다) */
export const adAllowed = (rel) => !CANVAS.some((re) => re.test(rel)) && ALLOW.some((re) => re.test(rel))
