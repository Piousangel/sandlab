// 난도 등급 게이트(D-1202-03, #185) — 리포트(difficulty.json)와 판정만 본다. 시뮬은 돌리지 않는다(unit, ≤5초).
// 리포트는 `pnpm spill:difficulty`가 만들고 커밋한다. 레벨을 바꾸면 lh가 바뀌어 여기서 '리포트 낡음'으로 실패한다.
import { describe, expect, it } from 'vitest'
import { levelHash } from '../level/hash'
import { LEVELS } from '../levels'
import report from '../levels/difficulty.json'
import { judgeLevel, judgeShares, tierOf, type LevelMetrics, type Report } from './judge'
import { LEGACY_INTRO, SIM_VERSION, TIER_RULES } from './rules'

const R = report as unknown as Report

/** hard 기준을 딱 만족하는 합성 판(시뮬 없음 — 판정 로직만 검사한다). */
function synthetic(over: Partial<LevelMetrics> = {}): LevelMetrics {
  return {
    id: 'x-1', lh: '00000000', sim: SIM_VERSION, tier: 'hard', legacy: false,
    par: 3, gemTotal: 1,
    shorter: { clears: 0, tried: 900, exhaustive: true, example: null },
    random: { n: 1000, clears: 20, exhaustive: false },
    knower: { n: 25, clears: 2 },
    decoys: [{ plan: 'dig 1,1→1,1', tried: 400, parClears: 0, exhaustive: true }],
    clusters: 2,
    order: 'n/a',
    neighbor: { n: 10, clears: 7 },
    ablation: { n: 3, clears: 0 },
    threeStar: true,
    sims: 0,
    ...over,
  }
}

describe('오답 검사 — 쉬운 판을 hard로 선언하면 관문이 떨어뜨린다', () => {
  it('2-7 Dry Well(par 1)을 hard로 판정하면 FAIL: par·무작위·계획 표본·Gem이 걸린다', () => {
    const m = R.levels['2-7']
    expect(m, '2-7 리포트 없음').toBeDefined()
    const v = judgeLevel({ ...m, tier: 'hard', legacy: false })
    expect(v.pass).toBe(false)
    const failed = v.checks.filter((c) => !c.pass).map((c) => c.id)
    for (const id of ['par', 'random', 'knower', 'gem']) expect(failed, id).toContain(id)
  })
  it('같은 2-7을 legacy intro로 판정하면 PASS(기존 17판은 기준선만)', () => {
    expect(judgeLevel(R.levels['2-7']).pass).toBe(true)
  })
  it('hard 기준을 만족하는 합성 판은 PASS', () => {
    const v = judgeLevel(synthetic())
    expect(v.checks.filter((c) => !c.pass)).toEqual([])
    expect(v.pass).toBe(true)
  })
  it('경계: 기준을 한 칸씩 넘기면 해당 검사만 FAIL', () => {
    const cases: [Partial<LevelMetrics>, string][] = [
      [{ par: 2 }, 'par'],
      [{ shorter: { clears: 1, tried: 900, exhaustive: true, example: 'dig 0,0→0,0' } }, 'shorter'],
      [{ shorter: { clears: 0, tried: 900, exhaustive: false, example: null } }, 'shorter'],
      [{ random: { n: 1000, clears: 21, exhaustive: false } }, 'random'],
      [{ knower: { n: 25, clears: 3 } }, 'knower'],
      [{ knower: null }, 'knower'],
      [{ decoys: [{ plan: 'p', tried: 10, parClears: 1, exhaustive: true }] }, 'decoys'],
      [{ gemTotal: 0 }, 'gem'],
      [{ clusters: 4 }, 'clusters'],
      [{ clusters: 0 }, 'clusters'],
      [{ neighbor: { n: 10, clears: 6 } }, 'neighbor'],
      [{ ablation: { n: 3, clears: 1 } }, 'ablation'],
      [{ threeStar: false }, 'threeStar'],
    ]
    for (const [over, id] of cases) {
      const failed = judgeLevel(synthetic(over)).checks.filter((c) => !c.pass).map((c) => c.id)
      expect(failed, JSON.stringify(over)).toEqual([id])
    }
  })
  it('탭만 있는 dev(놓기 0개)는 neighbor 해당 없음 = PASS', () => {
    expect(judgeLevel(synthetic({ neighbor: { n: 0, clears: 0 } })).pass).toBe(true)
  })
  it('mid 기준: par 2·무작위 5%·계획 표본 15%까지 PASS, 넘으면 FAIL', () => {
    const mid = synthetic({ tier: 'mid', par: 2, gemTotal: 0, clusters: 9, random: { n: 1000, clears: 50, exhaustive: false }, knower: { n: 20, clears: 3 } })
    expect(judgeLevel(mid).pass).toBe(true)
    expect(judgeLevel({ ...mid, random: { n: 1000, clears: 51, exhaustive: false } }).pass).toBe(false)
    expect(judgeLevel({ ...mid, knower: { n: 20, clears: 4 } }).pass).toBe(false)
    expect(judgeLevel({ ...mid, par: 1 }).pass).toBe(false)
  })
})

describe('등급별 함정 비율(판 묶음 기준)', () => {
  it('mid 판이 함정 없이만 있으면 FAIL, 40% 이상이면 PASS', () => {
    const noDecoy = synthetic({ tier: 'mid', decoys: [] })
    const withDecoy = synthetic({ tier: 'mid' })
    expect(judgeShares([noDecoy]).every((s) => s.pass)).toBe(false)
    expect(judgeShares([noDecoy, withDecoy]).every((s) => s.pass)).toBe(true) // 50% ≥ 40%
    expect(judgeShares([noDecoy, noDecoy, withDecoy]).every((s) => s.pass)).toBe(false) // 33% < 40%
  })
  it('legacy intro는 함정 비율 0%(면제)', () => {
    expect(TIER_RULES.intro.decoyShare).toBe(0)
  })
})

describe('게이트 — 모든 레벨이 리포트와 일치하고 선언 등급을 통과한다', () => {
  it('리포트 SIM_VERSION이 지금 값', () => {
    expect(R.sim).toBe(SIM_VERSION)
  })
  for (const def of LEVELS) {
    it(`${def.id} ${def.name}`, () => {
      const m = R.levels[def.id]
      expect(m, `${def.id}: difficulty.json에 없음 — pnpm spill:difficulty ${def.id}`).toBeDefined()
      expect(m.lh, `${def.id}: 리포트가 낡았다(lh) — pnpm spill:difficulty ${def.id}`).toBe(levelHash(def))
      expect(m.sim, `${def.id}: 리포트가 낡았다(SIM_VERSION)`).toBe(SIM_VERSION)
      expect(m.tier).toBe(tierOf(def))
      const v = judgeLevel(m)
      expect(v.checks.filter((c) => !c.pass).map((c) => `${c.id}: ${c.detail}`)).toEqual([])
    })
  }
  it('등급별 함정 비율', () => {
    const fails = judgeShares(LEVELS.map((d) => R.levels[d.id]).filter(Boolean)).filter((s) => !s.pass)
    expect(fails.map((s) => s.detail)).toEqual([])
  })
  it('리포트에 지워진 레벨이 남아 있지 않다', () => {
    const ids = new Set(LEVELS.map((l) => l.id))
    expect(Object.keys(R.levels).filter((id) => !ids.has(id))).toEqual([])
  })
})

describe('등급 선언', () => {
  const ORIGINAL_17 = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10', '2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7']
  it('legacy intro 목록은 줄이기만 한다(처음 17판의 부분집합)', () => {
    for (const id of LEGACY_INTRO) expect(ORIGINAL_17).toContain(id)
  })
  it('legacy 판은 intro, tier를 정의에 적지 않는다(적으면 lh가 바뀌어 기록·리플레이가 깨진다)', () => {
    for (const def of LEVELS.filter((l) => (LEGACY_INTRO as readonly string[]).includes(l.id))) {
      expect(def.tier).toBeUndefined()
      expect(tierOf(def)).toBe('intro')
    }
  })
  it('새 판(legacy 밖)은 tier 선언 필수', () => {
    const def = { ...LEVELS[0], id: '9-9' }
    expect(() => tierOf(def)).toThrow(/tier/)
    expect(tierOf({ ...def, tier: 'mid' })).toBe('mid')
  })
})
