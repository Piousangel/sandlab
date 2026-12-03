/**
 * 카드 #216 첫 PR(D-1203-08 2-8 최소분) 오답 검사 — 실패 원인이 '그럴듯하지만 틀린' 경우를 떨어뜨린다.
 * ① fail 이벤트 시점의 원인 = 끝난 뒤 원인(상태 구독이 있으면 getState 캐시가 실패 직전 틱이라 gates·bad가 dry로 나왔다)
 * ② 해골 실패 문장이 함정마다 다르다(시각·게이트·목표 진행 = 보드에서 보이는 사실, 방향·명령형 없음)
 * ③ 해골 칩 'hit'은 실패 임계(need) 도달 때만 — 그 아래 튐은 경고 단계. 칩 'hit' ⇔ 원인 bad
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../levels'
import type { Verb } from '../level/define'
import { SpillController } from './controller'
import { observeFail, type CauseLine } from '../client/cause'
import { dockRows } from '../client/dock'

type Move = [Verb, number, number, number, number, string?]
const tap = (g: string): Move => ['trigger', 0, 0, 0, 0, g]

function failRun(id: string, moves: Move[]) {
  const def = LEVELS.find((l) => l.id === id)!
  const c = new SpillController(def)
  c.subscribe(() => {}) // SpillPlayer처럼 상태 구독이 있다 — getState 캐시가 매 틱 채워진다
  let atEvent: CauseLine | null = null
  c.onEvent((e) => { if (e.type === 'fail') atEvent = observeFail(c, def) })
  for (const [verb, tx, ty, tx2, ty2, arg] of moves.filter((m) => m[0] !== 'trigger')) expect(c.act({ verb, tx, ty, tx2, ty2, arg }).ok).toBe(true)
  c.run()
  for (const [verb, tx, ty, tx2, ty2, arg] of moves.filter((m) => m[0] === 'trigger')) expect(c.act({ verb, tx, ty, tx2, ty2, arg }).ok).toBe(true)
  c.advance(3000)
  const s = c.getState()
  expect(s.phase).toBe('failed')
  return { def, s, atEvent: atEvent as CauseLine | null, after: observeFail(c, def) }
}

const SKULL_FAILS: [string, Move[]][] = [['2-5', []], ['1-5', [tap('g1')]], ['1-7', [tap('g2')]], ['1-7', [tap('g1'), tap('g2')]]]
const OTHER_FAILS: [string, Move[]][] = [['1-5', []], ['1-7', []], ['1-8', []], ['1-3', [['dig', 9, 9, 9, 12]]]]

describe('#216 ① fail 이벤트 시점 원인 = 끝난 뒤 원인', () => {
  it.each([...SKULL_FAILS, ...OTHER_FAILS])('%s %j', (id, moves) => {
    const r = failRun(id, moves)
    expect(r.atEvent).not.toBeNull()
    expect(r.atEvent!.cause).toBe(r.after.cause)
    expect(r.atEvent!.text).toBe(r.after.text)
  })
  it('게이트 판 미탭 실패 → 화면 원인은 gates(dry가 아니다)', () => {
    expect(failRun('1-5', []).atEvent!.cause).toBe('gates')
  })
  it('해골 판 실패 → 화면 원인은 bad', () => {
    expect(failRun('2-5', []).atEvent!.cause).toBe('bad')
  })
})

describe('#216 ② 해골 실패 문장 — 함정마다 다르고, 보이는 사실만', () => {
  const texts = SKULL_FAILS.map(([id, m]) => failRun(id, m).atEvent!)
  it('모두 bad, 문장은 서로 다르다', () => {
    expect(texts.map((t) => t.cause)).toEqual(texts.map(() => 'bad'))
    expect(new Set(texts.map((t) => t.text)).size).toBe(texts.length)
  })
  it('모양: "<재료> reached the skull pot in N.Ns, <사실>" — 방향·좌표·명령형 없음', () => {
    for (const t of texts) {
      expect(t.text).toMatch(/^Water reached the skull pot in \d+\.\ds, /)
      expect(t.text).not.toMatch(/\b(left|right|up|down|above|below|tile|open the|dig|tap|try|use)\b/i)
    }
  })
  it('게이트 사실: 2-5(게이트 없음) 목표 진행 · 1-5 탭 → 열린 뒤 · 1-7 g2만 → 하나는 닫힘', () => {
    const [noGate, opened, oneShut, bothOpen] = texts
    expect(noGate.text).toMatch(/before any reached the pot$/)
    expect(opened.text).toMatch(/after the gate opened$/)
    expect(oneShut.text).toMatch(/with one gate still shut$/)
    expect(bothOpen.text).toMatch(/after both gates opened$/)
  })
  it('헛수: 2-5 얼음을 실패 순간 물과 맞닿지 않은 자리(11,10)에 → "the ice stayed dry"(아무것도 안 둔 실패와 다른 문장)', () => {
    const idle = failRun('2-5', []).atEvent!
    const wasted = failRun('2-5', [['drop', 11, 10, 11, 10, 'ice']]).atEvent!
    expect(wasted.cause).toBe('bad')
    expect(wasted.text).toMatch(/^Water reached the skull pot in \d+\.\ds; the ice stayed dry$/)
    expect(wasted.text).not.toBe(idle.text)
  })
})

describe('#216 ③ 해골 칩 — 실패 임계 대비 진행', () => {
  const def = LEVELS.find((l) => l.id === '2-5')!
  const k = def.targets.findIndex((t) => t.kind === 'bad')
  const at = (progress: number) => {
    const s = new SpillController(def).getState()
    const targets = s.targets.map((t, i) => (i === k ? { ...t, progress } : t))
    return dockRows({ ...s, targets }, def)[k]
  }
  it('0 → safe, 임계 미만 튐 → hit 아님(진행 숫자), 임계 도달 → hit', () => {
    expect(at(0).value).toBe('safe')
    expect(at(5).value).not.toBe('hit')
    expect(at(5).value).toBe('5/16')
    expect(at(5).warn).toBe(true)
    expect(at(16).value).toBe('hit')
    expect(at(0).warn).toBeFalsy()
  })
  it.each([...SKULL_FAILS, ...OTHER_FAILS])('칩 hit ⇔ 원인 bad: %s %j', (id, moves) => {
    const r = failRun(id, moves)
    const rows = dockRows(r.s, r.def).filter((x) => x.kind === 'bad')
    const hit = rows.some((x) => x.value === 'hit')
    expect(hit).toBe(r.atEvent!.cause === 'bad')
  })
  it('모든 판 정답(dev) 클리어 중 해골 칩은 한 번도 hit가 아니다', () => {
    for (const def of LEVELS.filter((l) => l.targets.some((t) => t.kind === 'bad') && l.dev?.length)) {
      const c = new SpillController(def)
      const setup = def.dev!.filter((a) => a[1] !== 'trigger')
      for (const [, verb, tx, ty, tx2, ty2, arg] of setup) c.act({ verb, tx, ty, tx2, ty2, arg })
      c.run()
      const taps = def.dev!.filter((a) => a[1] === 'trigger')
      let hit = false
      for (let t = 0; t < 2000 && c.getState().phase === 'run'; t++) {
        for (const [at, verb, tx, ty, tx2, ty2, arg] of taps) if (at === c.getState().tick) c.act({ verb, tx, ty, tx2, ty2, arg })
        c.advance(1)
        if (dockRows(c.getState(), def).some((x) => x.kind === 'bad' && x.value === 'hit')) hit = true
      }
      expect(c.getState().phase, def.id).toBe('cleared')
      expect(hit, def.id).toBe(false)
    }
  })
})
