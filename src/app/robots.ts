import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'
import { NOINDEX } from '@/ui-next/flag'
import { AI_CRAWLERS } from '@/lib/llms-txt'

// 정적 export에 필요 — 빌드 때 robots.txt 파일로 굽는다.
export const dynamic = 'force-static'

// 빌드 때 robots.txt로 생성된다. 전체 허용 + sitemap 선언(현재 없어서 크롤러가 sitemap을 못 찾음).
export default function robots(): MetadataRoute.Robots {
  // 프리뷰 Worker(NEXT_PUBLIC_NOINDEX=1)는 전부 막는다 — 같은 콘텐츠가 workers.dev에 중복 색인되지 않게.
  // 컷오버(P12) 뒤 prod도 NEXT_PUBLIC_UI=next라 UI 플래그로 가르면 prod가 통째로 색인 차단된다 — 별도 플래그.
  if (NOINDEX) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    // AI 검색·답변 봇은 명시적으로 허용한다(#105 정책 — 유입이 병목이라 막지 않는다). 사이트 구조는 /llms.txt.
    rules: [
      { userAgent: '*', allow: '/' },
      { userAgent: AI_CRAWLERS, allow: '/' },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  }
}
