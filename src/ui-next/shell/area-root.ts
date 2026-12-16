/**
 * 새 셸 영역: 루트 layout(모든 페이지). 토큰·서체·셸 크롬(헤더·시트·푸터·광고 안내판) CSS만.
 * 페이지별 CSS·컴포넌트는 같은 폴더의 area-*.ts — `@ui-shell`을 누가 import하느냐로 next.config.ts가 고른다(P11 LCP).
 * 서체는 next/font가 아니라 fonts.css의 @font-face(글자 범위 core/ext 분리 — P12 LCP). <html> class는 프리뷰 빌드 표식이다
 * (scripts/preview-headers.mjs·qa:preview가 `<html class>`로 새 셸이 들어갔는지 본다).
 */
import '../tokens.css'
import '../fonts.css'
import './shell.css'

export const shellHtmlProps: { className?: string } = { className: 'sl-next' }

/**
 * #253 PR ①: 첫 화면 글자(영문)가 쓰는 Bricolage 400·700 core woff2 두 개를 <head>에서 preload한다 — 지금은 CSS를 받은 뒤에야 폰트 요청이 시작된다.
 * `new URL(…, import.meta.url)`은 webpack이 fonts.css의 url()과 **같은 asset 모듈**로 묶어 같은 해시 경로(/_next/static/media/…)를 준다
 * (경로가 갈리면 같은 폰트를 두 번 받는다 — out/ 대조는 #253 PR 본문, shell.test.tsx는 파일·개수를 본다).
 * 페이지당 preload ≤2(D-1209-12·13): JetBrains Mono·ext는 넣지 않는다.
 */
export const shellFontPreloads: readonly string[] = [
  new URL('../fonts/bricolage-grotesque-400-core.woff2', import.meta.url).href,
  new URL('../fonts/bricolage-grotesque-700-core.woff2', import.meta.url).href,
]
