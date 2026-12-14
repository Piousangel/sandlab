/**
 * /play/[id] 설명 패널(aside) 문장 중복 0 — 카드 #227 단언 6(D-1203-07). **지금은 기대 실패(xfail)**: PR3(D, 사이드바 정리)이 통과시킨다.
 *
 * 패널 = SpillPlayer가 머리에 그리는 'How to win'(목표·피할 것)·'Stars'(Clear·보석·Par) + LevelAside(page.tsx와 같은 props).
 * 12-03 실측: 목표 문장이 How to win과 About(요약)에 두 번 나온다. 문장은 지우지 않고 옮기거나 고유 문장으로 바꾼다(SEO — check:thin·W1 ≥320).
 * 서버 HTML에 남는 hidden 문장(mid 판 힌트·stuck 문)도 센다 — 크롤러가 읽는 글이라 같은 문장 반복은 그대로 중복이다.
 *
 * PR3에서 할 일: 아래 `it.fails`를 `it`으로 바꾼다(통과하는데 it.fails로 두면 이 테스트가 빨개져 알려 준다).
 * 브라우저 DOM 기록(3판 × 3폭 × 준비·실패·클리어)은 scripts/qa/play-chrome-e2e.mts [6].
 */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { ordered, nextLevel, worldName } from '@/lib/spill/client/catalog'
import { describeLevel } from '@/lib/spill/client/describe'
import { levelNoteFor } from '@/content/level-notes'
import { guideFor } from '@/lib/spill/guide/guides'
import { materialStaticParams } from '@/lib/guide/reactions'
import type { LevelDef } from '@/lib/spill/level/define'
import { LevelAside } from './LevelAside'

const guidePages = new Set(materialStaticParams().map((p) => p.slug))

/** SpillPlayer.tsx 새 셸 aside 머리(How to win·Stars)와 같은 문장 — sameGoalsOnce 규칙 포함 */
function headSentences(def: LevelDef): string[] {
  const d = describeLevel(def)
  const n = new Map<string, number>()
  for (const g of d.goals) n.set(g, (n.get(g) ?? 0) + 1)
  const goals = [...n].map(([g, k]) => (k === 1 ? g : g.startsWith('Fill the pot ') ? g.replace('Fill the pot ', `Fill each of the ${k} pots `) : `${g} (${k} times)`))
  const gems = def.gems?.length ?? 0
  return [...goals, ...d.warnings, 'Clear the level', gems ? `Collect ${gems === 1 ? 'the gem' : `all ${gems} gems`}` : 'Gems (none in this level)', d.par ? `Beat par on ${def.name} for the third star` : 'No par for this level']
}

function asideHtml(def: LevelDef): string {
  const d = describeLevel(def)
  const next = nextLevel(LEVELS, def.id)
  return renderToStaticMarkup(
    <LevelAside
      id={def.id}
      name={def.name}
      world={def.world}
      worldName={worldName(def.world)}
      summary={d.summary}
      verbs={d.verbs}
      materials={d.materials.map((m) => ({ slug: m, page: guidePages.has(m) }))}
      hint={def.hint ?? null}
      notes={levelNoteFor(def.id)}
      guide={!!guideFor(def.id)}
      next={next ? { id: next.id, name: next.name } : null}
      readOnly={false}
    />,
  )
}

/** 블록·문장 단위로 자르고 대소문자·구두점을 무시해 비교한다. 3단어 미만 조각(버튼·링크 이름)은 뺀다. */
function sentencesOf(htmlOrText: string): string[] {
  return htmlOrText
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(p|li|h[1-6]|ul|ol|div|section|figure|figcaption|summary|details|br)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.toLowerCase().replace(/[.,;:!?'"’]/g, '').replace(/\s+/g, ' ').trim())
    .filter((s) => s.split(' ').length >= 3)
}

function duplicates(ss: string[]): string[] {
  return [...new Set(ss.filter((s, i) => ss.indexOf(s) !== i))]
}

const all = ordered(LEVELS as LevelDef[])
const dupByLevel = () =>
  all
    .map((def) => ({ id: def.id, dup: duplicates([...sentencesOf(headSentences(def).join('\n')), ...sentencesOf(asideHtml(def))]) }))
    .filter((r) => r.dup.length > 0)

describe('aside 문장 중복(#227 단언 6)', () => {
  it('문장 자르기·비교 규칙(오답 검사): 같은 문장은 구두점·대소문자가 달라도 중복, 다른 문장은 아니다', () => {
    expect(duplicates(sentencesOf('<li>Fill the pot with water</li><p>Intro here. Fill the pot with water. Then run it now.</p>'))).toEqual(['fill the pot with water'])
    expect(duplicates(sentencesOf('<li>Fill the pot with water</li><p>Fill both pots with water.</p><a>All levels</a><a>All levels</a>'))).toEqual([])
  })

  // PR3(#227)에서 켰다: About 요약의 목표·피할 것 문장을 How to win과 다른 문장으로(describe.ts)
  it(`전 레벨(${all.length}판) aside 문장 중복 0`, () => {
    const bad = dupByLevel()
    expect(bad.map((r) => `${r.id}: ${r.dup.join(' | ')}`)).toEqual([])
  })
})
