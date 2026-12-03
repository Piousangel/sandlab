/** /learn 기사 데이터 형식. 본문은 src/content/learn/*.ts에 데이터로 두고 페이지 하나가 렌더한다. */
export interface ArticleSection {
  heading: string
  paragraphs: string[]
  /** 저장소 코드 인용(그대로 복사한 것만). 문단 뒤에 렌더된다. */
  code?: string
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
