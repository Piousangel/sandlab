import { notFound } from 'next/navigation'
import SpillPlayer from '@/components/spill/SpillPlayer'
import { LEVELS } from '@/lib/spill/levels'
import { levelById, nextLevel, ordered, worldName } from '@/lib/spill/client/catalog'
import { describeLevel } from '@/lib/spill/client/describe'
import { isPull } from '@/lib/spill/client/coach'
import { materialStaticParams } from '@/lib/guide/reactions'
import { guideFor } from '@/lib/spill/guide/guides'
import { levelNoteFor } from '@/content/level-notes'
// 리디자인 P8: 새 셸(프리뷰 빌드)은 설명 패널을 LevelAside로(인라인 색 없음, 목표 → 방법 순), classic(prod)은 null → 아래 지금 패널 그대로
import { LevelAside } from '@ui-shell'
import { HintDetails } from '@/components/spill/AsideGate'
// 잠긴 판 띠(#413): 직접 URL도 맵·목록과 같은 잠김 판정을 보인다(플레이는 막지 않음, D-1212-01 B안). 정적 HTML은 비어 있다
import { LockBand } from '@/ui-next/play/LockBand'
import { seoMetadata } from '@/lib/seo-meta'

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
  // 검색 제목·설명은 src/lib/seo-meta.ts 표(#409, 레벨마다 고유 문장). 표에 없는 새 레벨만 아래 값 — og:title은 ' — Sandlab' 꼬리를 뺀다
  return seoMetadata(`/play/${l.id}`, { title: `${l.id} ${l.name}: a falling sand puzzle — Sandlab`, description })
}

const guidePages = new Set(materialStaticParams().map((p) => p.slug))

/** 시작 보드 이미지의 alt — 목표·피할 것·재료(D-1202-09: 처음 보는 화면 이미지에 alt) */
function boardAlt(id: string, name: string, d: ReturnType<typeof describeLevel>): string {
  const goal = [...new Set([...d.goals, ...d.warnings])].map((g) => g.charAt(0).toLowerCase() + g.slice(1)).join('; ')
  const mats = d.materials.length ? ` Built from ${d.materials.join(', ')}.` : ''
  return `The ${id} ${name} board before Run. Goal: ${goal}.${mats}`
}
const a = { color: '#A04F00', fontWeight: 700 } as const
/**
 * 잠김 판정에 쓰는 판 목록(id·월드·이름 + tier mid 이상이면 think: true 하나 — 레벨 정의는 클라이언트로 보내지 않는다).
 * 띠(LockBand)와 결과 판 다음 방(SpillPlayer, D-1217-01)이 같은 목록을 쓴다.
 */
const LOCK_REFS = ordered(LEVELS).map((l) => ({ id: l.id, world: l.world, name: l.name, ...(isPull(l) && { think: true }) }))

export default async function Page({ params }: Props) {
  const { id } = await params
  const level = levelById(LEVELS, id)
  if (!level) notFound()
  const d = describeLevel(level)
  const next = nextLevel(LEVELS, level.id)
  // <main> 하나(D-1202-09 #204): 플레이 화면 전체(헤더 h1·보드·설명 패널)가 이 쪽의 본문이다
  return (
    <main className="sl-play-main">
    <SpillPlayer level={level} nextId={next?.id ?? null} nextName={next?.name ?? null} lockRefs={LOCK_REFS} notice={<LockBand id={level.id} levels={LOCK_REFS} />}>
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
