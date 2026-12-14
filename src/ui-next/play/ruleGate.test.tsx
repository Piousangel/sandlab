/**
 * 카드 #441(D-1214-01) 오답 검사 — pull 판 'What this level tests'(design.rule)는 실패 뒤 열리는 stuck 문(AsideGate) 안.
 * 실제 판(2-8·2-9) 노트를 열지 않는다 — 합성 노트 fixture만 쓴다.
 *  - pull 실패 0회: rule 제목·문장 화면 0(서버 HTML에는 hidden으로 남음 — check:thin 단어 수 그대로), Solver numbers는 보인다
 *  - pull 실패 4회(문 열림): rule이 보이고, 'The first move that fails' 바로 앞
 *  - intro 판(pull 아님)·게이트 없음: 보이는 글자가 지금과 같다(rule·수치·함정·stuck 모두)
 * main에서는 첫 단언(실패 0회 rule 숨김)과 순서 단언이 빨갛다.
 */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { CoachGateContext, type CoachGate } from '@/lib/spill/client/coachGate'
import type { LevelNote } from '@/content/level-notes'
import { LevelAside } from './LevelAside'

const NOTE: LevelNote = {
  setup: 'FIXTURE setup sentence for a synthetic board.',
  principle: 'FIXTURE principle sentence.',
  stuck: ['FIXTURE stuck line one.'],
  design: {
    trap: 'FIXTURE trap sentence.',
    failSite: 'FIXTURE fail site sentence.',
    rule: 'FIXTURE rule sentence that names what the level tests.',
    numbers: [
      { stat: 'random', text: 'FIXTURE number random.' },
      { stat: 'neighbor', text: 'FIXTURE number neighbor.' },
      { stat: 'shorter', text: 'FIXTURE number shorter.' },
    ],
  },
}
const D = NOTE.design!

const visible = (html: string) => html.replace(/<div hidden=""[^>]*>[\s\S]*?<\/div>/g, '')
const gate = (g: Partial<CoachGate>): CoachGate => ({ pull: true, fails: 0, opened: 0, openHint: () => {}, ...g })
const withGate = (g: CoachGate | null, node: ReactNode) =>
  renderToStaticMarkup(g ? <CoachGateContext.Provider value={g}>{node}</CoachGateContext.Provider> : <>{node}</>)
const aside = (
  <LevelAside
    id="9-9" name="Fixture" world={9} worldName="Fixture" summary="s" verbs={[]} materials={[]}
    hint="FIXTURE hint." notes={NOTE} guide={false} next={null} readOnly={false}
  />
)

describe('#441 What this level tests — 실패 뒤 문 안', () => {
  it('pull 실패 0회: rule 제목·문장 화면 0, 서버 HTML에는 남음, Solver numbers는 보임', () => {
    const html = withGate(gate({ fails: 0 }), aside)
    const v = visible(html)
    expect(v).not.toContain('What this level tests')
    expect(v).not.toContain(D.rule)
    expect(html).toContain(D.rule)
    expect(v).toContain('Solver numbers')
    for (const x of D.numbers) expect(v).toContain(x.text)
  })
  it('pull 실패 4회(문 열림): rule이 보이고 함정 제목 바로 앞', () => {
    const v = visible(withGate(gate({ fails: 4 }), aside))
    expect(v).toContain(D.rule)
    const iRule = v.indexOf('What this level tests')
    const iTrap = v.indexOf('The first move that fails')
    expect(iRule).toBeGreaterThan(v.indexOf('Solver numbers'))
    expect(iRule).toBeLessThan(iTrap)
    expect(v.slice(iRule, iTrap)).toContain(D.rule)
  })
  it('intro 판·게이트 없음: 보이는 내용 같음(rule·수치·함정·stuck 모두)', () => {
    for (const g of [gate({ pull: false }), null]) {
      const v = visible(withGate(g, aside))
      for (const t of ['What this level tests', D.rule, D.trap, D.failSite, ...D.numbers.map((x) => x.text), ...NOTE.stuck]) expect(v).toContain(t)
    }
  })
  it('서버 HTML 글자 집합은 실패 횟수와 무관(hidden 보존 — check:thin 영향 0)', () => {
    const strip = (h: string) => h.replace(/<[^>]+>/g, ' ')
    const closed = strip(withGate(gate({ fails: 0 }), aside))
    for (const t of [D.rule, D.trap, D.failSite, ...D.numbers.map((x) => x.text), ...NOTE.stuck]) expect(closed).toContain(t)
  })
})
