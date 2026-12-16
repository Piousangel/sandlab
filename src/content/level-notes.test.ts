/**
 * LEVEL_NOTES 전수(D-1202-09 ②, 카드 #205) — 노트 없는 판은 sitemap에서 '틀 문장만 있는 얇은 레벨 화면'이 된다
 * (12-02 실측: 2-2~2-7이 208~229단어, Jaccard 0.38~0.51). 새 판은 노트 없이 머지할 수 없다.
 * 판별 설계 노트(#204)의 솔버 수치는 difficulty.json과 대조한다 — 손으로 옮긴 숫자가 리포트와 어긋나면 실패.
 * main(노트 11판)에서는 '전수'가 2-2~2-7 여섯 판으로 빨갛다.
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '@/lib/spill/levels'
import report from '@/lib/spill/levels/difficulty.json'
import { isPull } from '@/lib/spill/client/coach'
import { LEVEL_NOTES, type LevelNote, type SolverStat } from './level-notes'
import { guideFor, guideText } from '@/lib/spill/guide/guides'

type Rep = {
  random: { n: number; clears: number }
  neighbor: { n: number; clears: number }
  shorter: { tried: number; clears: number }
  ablation: { n: number; clears: number }
  clusters: number
}
const REP = (report as unknown as { levels: Record<string, Rep> }).levels

/** 판별 설계 노트가 있어야 하는 판 — W2 둘째 판부터(2-1은 W2 도입 판, 기존 노트로 충분). 새 판은 여기 더한다. */
export const DESIGN_REQUIRED = ['2-2', '2-3', '2-4', '2-5', '2-6', '2-7', '2-8', '2-9', '2-10', '2-11']

const nums = (s: string) => new Set((s.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((x) => x.replace(/,/g, '')))
function expected(stat: SolverStat, r: Rep): number[] {
  switch (stat) {
    case 'random': return [r.random.n, r.random.clears]
    case 'neighbor': return [r.neighbor.n, r.neighbor.clears]
    case 'shorter': return [r.shorter.tried, r.shorter.clears]
    case 'ablation': return [r.ablation.n, r.ablation.clears]
    case 'clusters': return [r.clusters]
  }
}

describe('LEVEL_NOTES 전수', () => {
  it('모든 LEVELS id에 노트가 있다(빠지면 그 판 레벨 화면이 얇은 틀 페이지가 된다)', () => {
    const missing = LEVELS.map((l) => l.id).filter((id) => !LEVEL_NOTES[id])
    expect(missing).toEqual([])
  })
  it('노트마다 setup·principle이 비어 있지 않고 서로 다르다', () => {
    for (const [id, n] of Object.entries(LEVEL_NOTES)) {
      expect(n.setup.split(/\s+/).length, id).toBeGreaterThanOrEqual(15)
      expect(n.principle.split(/\s+/).length, id).toBeGreaterThanOrEqual(12)
      expect(n.setup, id).not.toBe(n.principle)
    }
  })
})

describe('판별 설계 노트(#204)', () => {
  it.each(DESIGN_REQUIRED)('%s: 함정·실패 자리·원리·수치 3개가 있다', (id) => {
    const d = LEVEL_NOTES[id]?.design
    expect(d, id).toBeTruthy()
    for (const t of [d!.trap, d!.failSite, d!.rule]) expect(t.split(/\s+/).length, id).toBeGreaterThanOrEqual(15)
    expect(d!.numbers).toHaveLength(3)
    expect(new Set(d!.numbers.map((x) => x.stat)).size).toBe(3)
  })
  it.each(DESIGN_REQUIRED)('%s: 수치 문장 속 숫자가 difficulty.json과 같다', (id) => {
    const r = REP[id]
    expect(r, `${id} difficulty.json 없음`).toBeTruthy()
    for (const { stat, text } of LEVEL_NOTES[id].design!.numbers) {
      const got = nums(text)
      for (const v of expected(stat, r)) expect(got.has(String(v)), `${id} ${stat}: "${text}"에 ${v} 없음`).toBe(true)
    }
  })
  it('설계 노트 문장은 판끼리 겹치지 않는다(틀 문장 금지)', () => {
    const seen = new Map<string, string>()
    for (const id of DESIGN_REQUIRED) {
      const d = LEVEL_NOTES[id].design!
      for (const t of [d.trap, d.failSite, d.rule, ...d.numbers.map((x) => x.text)]) {
        expect(seen.get(t), `${id}와 ${seen.get(t)}가 같은 문장`).toBeUndefined()
        seen.set(t, id)
      }
    }
  })
})

/**
 * 실패 전 노트(#218 리뷰 ②) — mid 이상(pull) 판은 함정·실패 자리·stuck을 실패 뒤 문(AsideGate) 안에 둔다(LevelAside).
 * 문 밖 필드(setup·principle·design.rule·수치)는 실패 전에도 보이므로 원리·관찰 수준만 — 정답 위치(칸·좌표·'어디',
 * 물길이 만나는 지점)를 말하면 잠긴 힌트 2단보다 먼저 풀이가 샌다. 위치를 짚는 문장은 trap·failSite·stuck으로 옮긴다.
 * intro 판(LEGACY_INTRO)은 문이 처음부터 열려 있어 대상이 아니다.
 */
const ANSWER_SPOT: [RegExp, string][] = [
  [/\(\s*\d+\s*,\s*\d+\s*\)/, '좌표'],
  [/\b(?:tile|square|cell|row|column)s?\s+\d+/i, '칸 번호'],
  [/\bwhere(?:ver)?\b/i, "'어디'"],
  [/\b(?:meet|meets|join|joins|junction|passes? through)\b/i, '합류 지점'],
]
function visibleBeforeFail(n: LevelNote): [string, string][] {
  const out: [string, string][] = [['setup', n.setup], ['principle', n.principle]]
  if (n.design) out.push(['design.rule', n.design.rule], ...n.design.numbers.map((x): [string, string] => [`numbers.${x.stat}`, x.text]))
  return out
}

describe('실패 전 노트에 정답 위치 없음(#218 리뷰 ②)', () => {
  const pull = LEVELS.filter(isPull)
  it('대상(mid 이상 판)이 비어 있지 않다', () => {
    expect(pull.map((l) => l.id)).toContain('2-8')
  })
  it.each(pull.map((l) => l.id))('%s: 문 밖 필드에 칸·좌표·어디·합류 지점 말이 없다', (id) => {
    for (const [field, text] of visibleBeforeFail(LEVEL_NOTES[id])) {
      for (const [rx, what] of ANSWER_SPOT) expect(rx.test(text), `${id} ${field}: ${what}`).toBe(false)
    }
  })
  it.each(pull.map((l) => l.id))('%s: 문 밖 필드가 잠긴 힌트 문장을 옮겨 적지 않는다', (id) => {
    const def = LEVELS.find((l) => l.id === id)!
    for (const [field, text] of visibleBeforeFail(LEVEL_NOTES[id])) {
      for (const h of [def.hint, def.hintZone]) if (h) expect(text.includes(h), `${id} ${field}`).toBe(false)
    }
  })
})

// 공략 속 솔버 수도 difficulty.json과 같다(copy-audit-1217 #27) — 0수(가만히)도 '더 적은 수' 계획에 들어간다(measure.ts shorterPlans)
describe('공략 솔버 수치', () => {
  it('2-9 공략: 더 적은 수 계획 수 = shorter.tried', () => {
    expect(guideText(guideFor('2-9')!)).toContain(`all ${REP['2-9'].shorter.tried} plans with fewer moves fail`)
  })
})
