import { notFound } from 'next/navigation'
import SpillPlayer from '@/components/spill/SpillPlayer'
import { LEVELS } from '@/lib/spill/levels'
import { levelById, nextLevel, ordered, worldName } from '@/lib/spill/client/catalog'
import { describeLevel } from '@/lib/spill/client/describe'
import { materialStaticParams } from '@/lib/guide/reactions'
import { guideFor } from '@/lib/spill/guide/guides'
import { levelNoteFor } from '@/content/level-notes'
// 리디자인 P8: 새 셸(프리뷰 빌드)은 설명 패널을 LevelAside로(인라인 색 없음, 목표 → 방법 순), classic(prod)은 null → 아래 지금 패널 그대로
import { LevelAside } from '@ui-shell'
import { HintDetails } from '@/components/spill/AsideGate'
import { shareMeta } from '@/lib/site'

export const dynamicParams = false

export function generateStaticParams() {
  return ordered(LEVELS).map((l) => ({ id: l.id }))
}

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const l = levelById(LEVELS, id)
  if (!l) return {}
  const d = describeLevel(l)
  const description = d.summary.slice(0, 155).replace(/\s\S*$/, '') + '…'
  const path = `/play/${l.id}`
  return {
    title: `${l.id} ${l.name} — Sandlab Spill`,
    description,
    alternates: { canonical: path },
    // 공유 미리보기(#293): 자기 og:url — og:title은 공략 페이지처럼 ' — Sandlab Spill' 꼬리를 뺀다
    ...shareMeta({ title: `${l.id} ${l.name}`, description, path }),
  }
}

const guidePages = new Set(materialStaticParams().map((p) => p.slug))

/** 시작 보드 이미지의 alt — 목표·피할 것·재료(D-1202-09: 처음 보는 화면 이미지에 alt) */
function boardAlt(id: string, name: string, d: ReturnType<typeof describeLevel>): string {
  const goal = [...new Set([...d.goals, ...d.warnings])].map((g) => g.charAt(0).toLowerCase() + g.slice(1)).join('; ')
  const mats = d.materials.length ? ` Built from ${d.materials.join(', ')}.` : ''
  return `The ${id} ${name} board before Run. Goal: ${goal}.${mats}`
}
const a = { color: '#A04F00', fontWeight: 700 } as const

export default async function Page({ params }: Props) {
  const { id } = await params
  const level = levelById(LEVELS, id)
  if (!level) notFound()
  const d = describeLevel(level)
  const next = nextLevel(LEVELS, level.id)
  // <main> 하나(D-1202-09 #204): 플레이 화면 전체(헤더 h1·보드·설명 패널)가 이 쪽의 본문이다
  return (
    <main className="sl-play-main">
    <SpillPlayer level={level} nextId={next?.id ?? null} nextName={next?.name ?? null}>
      {LevelAside ? (
        <LevelAside
          id={level.id}
          name={level.name}
          world={level.world}
          worldName={worldName(level.world)}
          summary={d.summary}
          verbs={d.verbs}
          materials={d.materials.map((m) => ({ slug: m, page: guidePages.has(m) }))}
          hint={level.hint ?? null}
          notes={levelNoteFor(level.id)}
          thumb={{ src: `/ui-next/levels/${level.id}.png`, alt: boardAlt(level.id, level.name, d) }}
          guide={!!guideFor(level.id)}
          next={next ? { id: next.id, name: next.name } : null}
        />
      ) : (
      <section>
        <h2>About this level</h2>
        <p>{d.summary}</p>
        <h2>How to play</h2>
        <ul>
          {d.verbs.map((v) => (
            <li key={v}>{v}</li>
          ))}
          <li>Press Run to start the scene. Undo is free before you run; Retry keeps your placements.</li>
        </ul>
        {d.materials.length > 0 && (
          <>
            <h2>Materials</h2>
            <ul>
              {d.materials.map((m) => (
                <li key={m}>{guidePages.has(m) ? <a href={`/materials/${m}`} style={a}>{m}</a> : m}</li>
              ))}
            </ul>
          </>
        )}
        {level.hint && (
          // mid 이상 판은 실패 문 뒤(#187 ②) — 서버 HTML에는 hidden으로 남는다(단어 수 그대로)
          <HintDetails hint={level.hint} style={{ marginTop: 18 }} summaryStyle={{ cursor: 'pointer' }} />
        )}
        <p style={{ marginTop: 22, opacity: 0.75 }}>
          World {level.world}: {worldName(level.world)} · <a href="/play" style={a}>All levels</a>
          {guideFor(level.id) && (
            <>
              {' · '}
              <a href={`/play/${level.id}/guide`} style={a} data-sl-track="guide">Read the {level.id} guide</a>
            </>
          )}
          {next && (
            <>
              {' · '}
              <a href={`/play/${next.id}`} style={a}>Next: {next.id} {next.name}</a>
            </>
          )}
        </p>
      </section>
      )}
    </SpillPlayer>
    </main>
  )
}
