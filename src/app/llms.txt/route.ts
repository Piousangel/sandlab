import sitemap from '../sitemap'
import { buildLlmsTxt } from '@/lib/llms-txt'

// 정적 export에 필요 — 빌드 때 out/llms.txt 파일로 굽는다(#105). 목록은 sitemap과 같다(llms.test.ts).
export const dynamic = 'force-static'

export async function GET(): Promise<Response> {
  return new Response(buildLlmsTxt(sitemap().map((e) => e.url)), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}
