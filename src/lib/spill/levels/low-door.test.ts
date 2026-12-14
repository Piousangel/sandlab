/**
 * 카드 #208 — 2-9 Low Door(W2 둘째 mid) 오답 검사. #218 브랜치(2-8까지)에는 2-9가 없어 이 파일 전체가 실패한다.
 * ① 난도 관문: 리포트(difficulty.json) 판정 mid PASS + knower 실측(null 금지, D-1203-12)
 * ② 함정: 등록 decoy 3개는 '탭 없음'·'탭 0' 모두 실패, Run→실패 ≤540틱(D-1203-01)
 * ③ 탭만(얼음 없이)은 실패 — 산이 깊은 구덩이로 다 빠진다. dev는 par 안 클리어
 * ④ 판별 노트(LEVEL_NOTES)
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '.'
import report from './difficulty.json'
import { judgeLevel, type Report } from '../difficulty/judge'
import { KNOWER_MIN, TIER_RULES } from '../difficulty/rules'
import { tupleActions } from '../difficulty/measure'
import { simulate, devActions } from '../play/attempt'
import { LEVEL_NOTES } from '../../../content/level-notes'
import type { ActionTuple } from '../level/define'

const def = LEVELS.find((l) => l.id === '2-9')!
const R = report as unknown as Report
const tap0: ActionTuple = [0, 'trigger', 0, 0, 0, 0, 'g1']

describe('2-9 Low Door', () => {
  it('W2 마지막에 새 id로 더해졌다, tier mid', () => {
    expect(def).toBeDefined()
    expect(LEVELS.findIndex((l) => l.id === '2-9')).toBe(LEVELS.findIndex((l) => l.id === '2-8') + 1)
    expect(def.tier).toBe('mid')
  })

  it('① 난도 관문 mid PASS, knower 실측', () => {
    const m = R.levels['2-9']
    expect(judgeLevel(m).checks.filter((c) => !c.pass).map((c) => c.detail)).toEqual([])
    expect(m.random.clears / m.random.n).toBeLessThanOrEqual(TIER_RULES.mid.randomMax!)
    expect(m.knower).not.toBeNull()
    expect(m.knower!.n).toBeGreaterThanOrEqual(KNOWER_MIN)
    expect(m.knower!.clears / m.knower!.n).toBeLessThanOrEqual(TIER_RULES.mid.knowerMax!)
    expect(m.shorter.exhaustive).toBe(true)
  })

  it('② 등록 함정은 탭 없음·탭 0 모두 실패하고, Run에서 실패 판정까지 ≤540틱', () => {
    expect(def.decoys?.length).toBe(3)
    for (const d of def.decoys!) {
      for (const plan of [d, [...d, tap0]]) {
        const r = simulate(def, tupleActions(plan))
        expect(r.outcome, JSON.stringify(plan)).toBe('failed')
        expect(r.ticks, JSON.stringify(plan)).toBeLessThanOrEqual(540)
      }
    }
  })

  it('③ 탭만(얼음 없이)은 실패, dev는 par 안에 클리어', () => {
    for (const t of [0, 40, 120]) expect(simulate(def, tupleActions([[t, 'trigger', 0, 0, 0, 0, 'g1']])).outcome).toBe('failed')
    const r = simulate(def, devActions(def))
    expect(r.outcome).toBe('cleared')
    expect(r.ticks).toBeLessThanOrEqual(720)
  })

  it('④ 판별 노트가 있다', () => {
    const n = LEVEL_NOTES['2-9']
    expect(n).toBeDefined()
    expect(n.stuck.length).toBeGreaterThanOrEqual(2)
  })
})
