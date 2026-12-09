// 갤러리 = 「The Wall」(리디자인 P9, P12 컷오버). 옛 GalleryBrowser는 #108에서 지웠다 — classic 빌드는 next.config.ts가 막는다.
import { GalleryWall } from '@ui-shell'
import { shareMeta } from '@/lib/site'

const TITLE = 'Sandlab Gallery — scenes people made'
const META_DESCRIPTION = 'Browse falling-sand scenes made in Sandlab. Vote for the ones you like.'

export const metadata = {
  title: TITLE,
  description: META_DESCRIPTION,
  // 루트 레이아웃의 canonical(=홈)을 덮어쓴다 — sitemap은 /gallery를 싣는데 canonical이 홈이면 신호 충돌.
  alternates: { canonical: '/gallery' },
  // og:image·siteName까지(#293) — openGraph를 덮으면 루트 값을 잃는다
  ...shareMeta({ title: TITLE, description: META_DESCRIPTION, path: '/gallery' }),
}

export default function Page() {
  // 보이는 h1("The Wall")은 GalleryWall이 직접 그린다
  return GalleryWall ? <GalleryWall /> : null
}
