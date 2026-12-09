import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import { ARTICLES, wordCount } from '@/lib/learn/articles'
import { shareMeta } from '@/lib/site'

const TITLE = 'Learn — how Sandlab and falling-sand games work'
const META_DESCRIPTION =
  'Long-form articles on how Sandlab simulates falling sand on the GPU, how its materials are defined, and where the genre came from.'

export const metadata = {
  title: TITLE,
  description: META_DESCRIPTION,
  alternates: { canonical: '/learn' },
  // 공유 미리보기(#293): 자기 og:url·og:title — 없으면 루트 layout의 홈 값을 물려받는다
  ...shareMeta({ title: TITLE, description: META_DESCRIPTION, path: '/learn' }),
}

const fmt = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export default function Page() {
  return (
    // 목록 페이지라 광고 없음 — 얇은 화면 광고 = 9-21 반려 사유(2026-11-16 점검). 글별 요약·캡처는 #204(D-1202-09)로 300단어 이상
    <ContentShell ads={false} kind="index">
      <h1 style={{ fontSize: 30, lineHeight: 1.2, margin: '0 0 12px' }}>Learn</h1>
      <p style={{ opacity: 0.85 }}>
        Sandlab is small enough that one person can explain all of it. These articles go through how the
        simulation actually works, with the code and the test results behind each claim, and where the
        falling-sand genre came from. They are written for curious players and for developers who want to
        build something similar. Every article lists its sources at the end.
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '28px 0 0', display: 'grid', gap: 22 }}>
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link href={`/learn/${a.slug}`} style={{ color: '#eef1f6', fontSize: 19, fontWeight: 650, textDecoration: 'none' }}>
              {a.title}
            </Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="sl-cs-cover" src={a.cover.src} alt={a.cover.alt} width={a.cover.width} height={a.cover.height} loading="lazy" decoding="async" />
            <p style={{ margin: '6px 0 2px', opacity: 0.75 }}>{a.description}</p>
            <p style={{ margin: '6px 0 2px', opacity: 0.85 }}>{a.summary}</p>
            <p style={{ margin: 0, fontSize: 13, opacity: 0.5 }}>
              {fmt(a.updated)} · about {Math.round(wordCount(a) / 220)} min read
            </p>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: 32, opacity: 0.85 }}>
        Looking for a specific element instead? The <Link href="/materials" style={{ color: '#eef1f6' }}>materials guide</Link>{' '}
        covers every material and what it reacts with.
      </p>
    </ContentShell>
  )
}
