import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'
import { materialStaticParams } from '@/lib/guide/reactions'
import { ARTICLES } from '@/lib/learn/articles'
import { articleLastmod } from '@/lib/learn-lastmod'
import { PRIVACY_MAIN_UPDATED, hubLastmod } from '@/lib/hub-lastmod'

// 정적 export에 필요 — 빌드 때 sitemap.xml 파일로 굽는다.
export const dynamic = 'force-static'

/**
 * High-value, original, AdSense-grade sitemap.
 * Legacy thin `/play/[id]`, `/play/[id]/guide`, and `/s/[id]` share pages remain live (HTTP 200, never 404)
 * with `noindex, follow`, and are pruned from sitemap.xml so 100% of indexed URLs are rich editorial/studio pages.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, lastModified: hubLastmod('/'), changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/daily`, lastModified: hubLastmod('/daily'), changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE}/guide`, lastModified: '2026-12-29', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/recipes`, lastModified: '2026-12-29', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/puzzles`, lastModified: '2026-12-29', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/changelog`, lastModified: '2026-12-29', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/gallery`, lastModified: hubLastmod('/gallery'), changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE}/play`, lastModified: hubLastmod('/play'), changeFrequency: 'weekly', priority: 0.8 },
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
    { url: `${SITE}/about`, lastModified: '2026-12-29', changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE}/privacy`, lastModified: PRIVACY_MAIN_UPDATED.date, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE}/terms`, lastModified: '2026-12-29', changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE}/contact`, lastModified: '2026-12-29', changeFrequency: 'yearly', priority: 0.3 },
  ]
}
