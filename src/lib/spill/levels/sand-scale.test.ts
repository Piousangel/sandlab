/**
 * 카드 #439 — 2-10 Sand Scale(W2 셋째 mid, #281 r3) 오답 검사. main(2-9까지)에는 2-10이 없어 이 파일 전체가 실패한다.
 * ① 난도 관문: 리포트(difficulty.json) 판정 mid PASS + knower 실측(null 금지, D-1203-12)
 * ② 함정: 등록 decoy 2개는 실패, Run→실패 ≤540틱(D-1203-01)
 * ③ 무행동은 실패, dev는 par 시간 안에 클리어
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

const def = LEVELS.find((l) => l.id === '2-10')!
const R = report as unknown as Report

describe('2-10 Sand Scale', () => {
  it('W2 마지막에 새 id로 더해졌다(2-9 바로 다음), tier mid', () => {
    expect(def).toBeDefined()
    expect(LEVELS[LEVELS.length - 1].id).toBe('2-10')
    expect(LEVELS.findIndex((l) => l.id === '2-10')).toBe(LEVELS.findIndex((l) => l.id === '2-9') + 1)
    expect(def.tier).toBe('mid')
  })

  it('① 난도 관문 mid PASS, knower 실측', () => {
    const m = R.levels['2-10']
    expect(judgeLevel(m).checks.filter((c) => !c.pass).map((c) => c.detail)).toEqual([])
    expect(m.random.clears / m.random.n).toBeLessThanOrEqual(TIER_RULES.mid.randomMax!)
    expect(m.knower).not.toBeNull()
    expect(m.knower!.n).toBeGreaterThanOrEqual(KNOWER_MIN)
    expect(m.knower!.clears / m.knower!.n).toBeLessThanOrEqual(TIER_RULES.mid.knowerMax!)
    expect(m.shorter.exhaustive).toBe(true)
  })

  it('② 등록 함정은 실패하고, Run에서 실패 판정까지 ≤540틱', () => {
    expect(def.decoys?.length).toBe(2)
    for (const d of def.decoys!) {
      const r = simulate(def, tupleActions(d))
      expect(r.outcome, JSON.stringify(d)).toBe('failed')
      expect(r.ticks, JSON.stringify(d)).toBeLessThanOrEqual(540)
    }
  })

  it('③ 무행동은 실패, dev는 par 시간 안에 클리어', () => {
    expect(simulate(def, []).outcome).toBe('failed')
    const r = simulate(def, devActions(def))
    expect(r.outcome).toBe('cleared')
    expect(r.ticks).toBeLessThanOrEqual(def.par!.secs * 60)
  })

  it('④ 판별 노트가 있다', () => {
    const n = LEVEL_NOTES['2-10']
    expect(n).toBeDefined()
    expect(n.stuck.length).toBeGreaterThanOrEqual(2)
    expect(n.design).toBeDefined()
  })
})
