/** /learn 기사 데이터 형식. 본문은 src/content/learn/*.ts에 데이터로 두고 페이지 하나가 렌더한다. */
export interface ArticleSection {
  heading: string
  paragraphs: string[]
  /** 저장소 코드 인용(그대로 복사한 것만). 문단 뒤에 렌더된다. */
  code?: string
  /** 도식(D-1203-06: 새 장문은 편마다 ≥2). 문단 뒤·코드 앞에 렌더된다. src는 public/ 아래 정적 파일(scripts/learn-figures가 시뮬을 돌려 굽는다). */
  figures?: ArticleFigure[]
  /** 문단 뒤 링크 목록(플레이 링크 등, 사이트 안 경로만). 도식 뒤·코드 앞에 렌더된다. */
  links?: { href: string; label: string }[]
}

export interface ArticleFigure {
  /** /learn/<slug>/<name>.svg — public/ 기준 절대 경로 */
  src: string
  /** 그림이 보여 주는 것을 문장으로(빈 alt 금지) */
  alt: string
  /** 그림 아래 한두 문장 — 실측 조건(틱·salt 등)을 적는다 */
  caption: string
  width: number
  height: number
}

export interface Article {
  slug: string
  title: string
  /** meta description, 155자 이하 */
  description: string
  /** /learn 목록의 글별 요약(2~3문장, description과 다른 문장 — D-1202-09 #204: 목록이 링크 모음으로 얇지 않게) */
  summary: string
  /** /learn 목록 썸네일 — 저장소에 이미 있는 실제 캡처만(생성 이미지 금지). alt는 그림에 보이는 것 */
  cover: { src: string; alt: string; width: number; height: number }
  /** YYYY-MM-DD */
  published: string
  updated: string
  sections: ArticleSection[]
  /** 주장의 근거. 저장소 파일은 url이 빈 문자열일 수 있다(레포 비공개). */
  sources: { label: string; url: string }[]
}
