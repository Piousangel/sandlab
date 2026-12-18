import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'
import { materialStaticParams } from '@/lib/guide/reactions'
import { ARTICLES } from '@/lib/learn/articles'
import { LEVELS } from '@/lib/spill/levels'
import { ordered } from '@/lib/spill/client/catalog'
import { guideFor } from '@/lib/spill/guide/guides'
import { guideLastmod, playLastmod } from '@/lib/play-lastmod'
import { articleLastmod } from '@/lib/learn-lastmod'
import { PRIVACY_MAIN_UPDATED, hubLastmod } from '@/lib/hub-lastmod'

// 정적 export에 필요 — 빌드 때 sitemap.xml 파일로 굽는다.
export const dynamic = 'force-static'

// 정적 export 시 빌드 때 sitemap.xml로 생성된다. 씬 페이지(/s/:id)는 무한·동적이라 넣지 않는다
// (색인할 UGC가 쌓이면 그때 동적 사이트맵을 연다 — references/discovery 참조).
// lastmod는 실제 `<main>` 변경일만 쓴다(#371, D-1210-11). 빌드일로 채우지 않는다. 이웃 목록·링크가 바뀐 날도 `<main>` 변경일이다.
//  허브 src/lib/hub-lastmod.ts(증명 못 한 허브는 비움) · /play/<id>·공략 src/lib/play-lastmod.ts · 장문 src/lib/learn-lastmod.ts — 각 파일 머리에 '언제 고치나'.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, lastModified: hubLastmod('/'), changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/gallery`, lastModified: hubLastmod('/gallery'), changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE}/daily`, lastModified: hubLastmod('/daily'), changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE}/play`, lastModified: hubLastmod('/play'), changeFrequency: 'weekly', priority: 0.9 },
    ...ordered(LEVELS).map((l) => ({ url: `${SITE}/play/${l.id}`, lastModified: playLastmod(l.id), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...ordered(LEVELS).flatMap((l) => guideFor(l.id) ?? []).map((g) => ({ url: `${SITE}/play/${g.id}/guide`, lastModified: guideLastmod(g.id), changeFrequency: 'monthly' as const, priority: 0.7 })),
    { url: `${SITE}/learn`, lastModified: hubLastmod('/learn'), changeFrequency: 'weekly', priority: 0.8 },
    ...ARTICLES.map((a) => ({
      url: `${SITE}/learn/${a.slug}`,
      lastModified: articleLastmod(a),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${SITE}/materials`, changeFrequency: 'monthly', priority: 0.7 },
    ...materialStaticParams().map(({ slug }) => ({
      url: `${SITE}/materials/${slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    { url: `${SITE}/about`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE}/privacy`, lastModified: PRIVACY_MAIN_UPDATED.date, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/contact`, changeFrequency: 'yearly', priority: 0.2 },
  ]
}
