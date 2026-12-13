// 갤러리 = 「The Wall」(리디자인 P9, P12 컷오버). 옛 GalleryBrowser는 #108에서 지웠다 — classic 빌드는 next.config.ts가 막는다.
import { GalleryWall } from '@ui-shell'
import { seoMetadata } from '@/lib/seo-meta'

// 검색 제목·설명·canonical·공유 미리보기 = src/lib/seo-meta.ts 표(#409)
export const metadata = seoMetadata('/gallery')

export default function Page() {
  // 보이는 h1("The Wall")은 GalleryWall이 직접 그린다
  return GalleryWall ? <GalleryWall /> : null
}
