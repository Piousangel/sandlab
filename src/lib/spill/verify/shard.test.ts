// CI spill:verify 자동 샤딩(#206, D-1202-10)의 오답 검사.
// '그럴듯하지만 틀린' 샤딩 = 레벨이나 시뮬 하나가 빠지거나 두 번 돌아도 초록인 것. 아래가 그걸 떨어뜨린다.
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../levels'
import TIMES from '../../../../scripts/spill-verify-times.json'
import type { Outcome } from './evaluate'
import { PLUG_GATE_LEVEL, PLUG_LEVEL } from './fixtures'
import {
  SHARD_BUDGET_SECS, SPLIT_STAGES, cacheKey, cachedRunner, checkPlan, checkReports, parseUnits, planShards, sliceRunner, unitLabel,
  type Plan,
} from './shard'
import { CHECK_IDS, formatReport, localRunner, verifyLevel, type BatchRunner, type Stage, type VerifyReport } from './verify'

const IDS = LEVELS.map((l) => l.id)
const times = TIMES.secs as Record<string, number>
const clone = (p: Plan): Plan => JSON.parse(JSON.stringify(p))
const load = (p: Plan) => p.shards.map((s) => s.secs)

describe('planShards — 레벨 묶음 자동 샤딩', () => {
  const plan = planShards(IDS, times)

  it('지금 전 레벨: 합집합 = LEVELS, 교집합 0 (checkPlan 오류 0)', () => {
    expect(checkPlan(plan, IDS)).toEqual([])
    const whole = plan.shards.flatMap((s) => s.units).map((u) => u.id)
    expect(new Set(whole)).toEqual(new Set(IDS))
  })

  it('샤드마다 실측 합이 예산 이하, 무거운 판(2-3·1-8)은 시뮬 단위로 쪼갠다', () => {
    for (const s of load(plan)) expect(s).toBeLessThanOrEqual(SHARD_BUDGET_SECS)
    expect(plan.splits['2-3']).toBeGreaterThanOrEqual(2)
    expect(plan.splits['1-8']).toBeGreaterThanOrEqual(2)
  })

  it('결정적이다(같은 입력 → 같은 계획, plan job과 merge job이 따로 계산해도 같다)', () => {
    expect(planShards(IDS, times)).toEqual(plan)
  })

  it('오답: 레벨 하나를 빼면 실패', () => {
    const p = clone(plan)
    const s = p.shards.find((x) => x.units.some((u) => u.of === 1))!
    const dropped = s.units.find((u) => u.of === 1)!
    s.units = s.units.filter((u) => u !== dropped)
    expect(checkPlan(p, IDS).join('\n')).toContain(`${dropped.id}: missing`)
  })

  it('오답: 레벨이 두 샤드에서 돌면 실패', () => {
    const p = clone(plan)
    const u = p.shards[0].units[0]
    p.shards[p.shards.length - 1].units.push({ ...u })
    expect(checkPlan(p, IDS).join('\n')).toContain(`${u.id}: `)
  })

  it('오답: 쪼갠 판의 조각 하나가 빠지거나 겹치면 실패', () => {
    const p = clone(plan)
    const s = p.shards.find((x) => x.units.some((u) => u.id === '2-3'))!
    s.units = s.units.filter((u) => u.id !== '2-3')
    expect(checkPlan(p, IDS).join('\n')).toMatch(/2-3: slice/)
    const q = clone(plan)
    const t = q.shards.find((x) => x.units.some((u) => u.id === '2-3' && u.slice === 0))!
    t.units.push({ id: '2-3', slice: 0, of: plan.splits['2-3'] })
    expect(checkPlan(q, IDS).join('\n')).toMatch(/2-3: slice 1\/\d+ runs 2 times/)
  })

  it('오답: 모르는 레벨 id(오타·이름 바뀜)는 실패', () => {
    const p = clone(plan)
    p.shards[0].units.push({ id: '9-9', slice: 0, of: 1 })
    expect(checkPlan(p, IDS).join('\n')).toContain('9-9: not a level')
  })

  it('실측 없는 새 레벨은 보수 추정치로 들어가고 한 샤드(옛 "나머지")에 몰리지 않는다', () => {
    const fresh = Array.from({ length: 8 }, (_, i) => `9-${i + 1}`)
    const p = planShards([...IDS, ...fresh], times)
    expect(checkPlan(p, [...IDS, ...fresh])).toEqual([])
    expect(p.unmeasured).toEqual(fresh)
    const homes = new Set(p.shards.filter((s) => s.units.some((u) => fresh.includes(u.id))).map((s) => s.index))
    expect(homes.size).toBeGreaterThan(1)
    for (const s of load(p)) expect(s).toBeLessThanOrEqual(SHARD_BUDGET_SECS)
  })

  it('레벨이 늘면 샤드 수가 늘어난다(수동 matrix 수정 없음)', () => {
    const many = [...IDS, ...Array.from({ length: 20 }, (_, i) => `9-${i + 1}`)]
    expect(planShards(many, times).shards.length).toBeGreaterThan(plan.shards.length)
  })

  it('unit 표기는 되읽힌다', () => {
    const units = plan.shards.flatMap((s) => s.units)
    expect(parseUnits(units.map(unitLabel).join(','))).toEqual(units)
    expect(() => parseUnits('2-3#0/3')).toThrow()
    expect(() => parseUnits('2-3#4/3')).toThrow()
  })
})

// 가짜 러너: 시뮬 없이 잡 목록만 본다. dev(빈 수 아님)는 깨고 빈 수는 실패 → devOk 경로 전부가 열린다.
function fakeRunner(seen: { stage: Stage | undefined; key: string }[]): BatchRunner {
  return async (_def, jobs, stage) => jobs.map((j) => {
    seen.push({ stage, key: cacheKey(j) })
    const cleared = j.actions.length > 0
    return { legal: true, cleared, ticks: 300 + j.actions.length, moves: j.actions.length, gems: 0, gemTotal: 1, reason: cleared ? null : 'timeout', hash: '' } as Outcome
  })
}

describe('sliceRunner — 한 판의 시뮬을 조각으로 나눌 때 모든 시뮬이 정확히 한 번', () => {
  for (const def of [PLUG_LEVEL, PLUG_GATE_LEVEL])
    for (const of of [2, 3, 5])
      it(`${def.id} ÷${of}: 조각 합집합 = 전체, 교집합 0 (base만 조각마다)`, async () => {
        const all: { stage: Stage | undefined; key: string }[] = []
        await verifyLevel(def, fakeRunner(all), { solverLimit: 120, windowRange: 25 })
        const want = all.filter((x) => SPLIT_STAGES.has(x.stage!)).map((x) => `${x.stage}|${x.key}`).sort()
        expect(want.length).toBeGreaterThan(20)
        const got: string[] = []
        for (let slice = 0; slice < of; slice++) {
          const seen: { stage: Stage | undefined; key: string }[] = []
          await verifyLevel(def, sliceRunner(fakeRunner(seen), slice, of, () => {}), { solverLimit: 120, windowRange: 25 })
          for (const x of seen) if (x.stage !== 'base') got.push(`${x.stage}|${x.key}`)
          expect(seen.some((x) => x.stage === 'gem-bypass')).toBe(false)
        }
        expect(got.sort()).toEqual(want)
      })

  it('오답: 조각 하나를 빼면 합집합이 전체가 아니다', async () => {
    const all: { stage: Stage | undefined; key: string }[] = []
    await verifyLevel(PLUG_LEVEL, fakeRunner(all), { solverLimit: 120, windowRange: 25 })
    const want = all.filter((x) => SPLIT_STAGES.has(x.stage!)).length
    let got = 0
    for (const slice of [0, 1]) {
      const seen: { stage: Stage | undefined; key: string }[] = []
      await verifyLevel(PLUG_LEVEL, sliceRunner(fakeRunner(seen), slice, 3, () => {}), { solverLimit: 120, windowRange: 25 })
      got += seen.filter((x) => x.stage !== 'base').length
    }
    expect(got).toBeLessThan(want)
  })
})

describe('합본 판정 — 조각 캐시로 다시 돈 verifyLevel이 한 번에 돈 것과 글자까지 같다(실제 시뮬)', () => {
  for (const def of [PLUG_LEVEL, PLUG_GATE_LEVEL])
    it(`${def.id}: formatReport 동일, 조각에서 못 본 시뮬은 gem-bypass뿐`, async () => {
      const opts = { solverLimit: 60, windowRange: 15 }
      const direct = await verifyLevel(def, localRunner(), opts)
      const cache = new Map<string, Outcome>()
      for (let slice = 0; slice < 3; slice++)
        await verifyLevel(def, sliceRunner(localRunner(), slice, 3, (j, o) => cache.set(cacheKey(j), o)), opts)
      const stats = { hits: 0, misses: {} as Record<string, number> }
      const merged = await verifyLevel(def, cachedRunner(localRunner(), cache, stats), opts)
      expect(formatReport(merged)).toBe(formatReport(direct))
      expect(merged).toEqual(direct)
      expect(Object.keys(stats.misses).filter((s) => s !== 'gem-bypass')).toEqual([])
      expect(stats.hits).toBeGreaterThan(0)
    })
})

describe('checkReports — 합본 job의 마지막 관문(전 레벨 1번씩, 검사 항목 13개 전부)', () => {
  const rep = (id: string): VerifyReport => ({
    id, name: id, pass: true, warnings: [], devTicks: 1, bestTicks: 1, suggestedParSecs: 1, sims: 1,
    checks: CHECK_IDS.map((c) => ({ id: c, pass: true, detail: '' })),
  })
  it('전부 있으면 오류 0', () => expect(checkReports(IDS.map(rep), IDS)).toEqual([]))
  it('오답: 레벨 하나 빠짐 → 실패', () => expect(checkReports(IDS.slice(1).map(rep), IDS)).toEqual([`${IDS[0]}: no report`]))
  it('오답: 같은 레벨 두 번 → 실패', () => expect(checkReports([...IDS, IDS[0]].map(rep), IDS)).toEqual([`${IDS[0]}: 2 reports`]))
  it('오답: 검사 항목 하나 빠짐 → 실패', () => {
    const rs = IDS.map(rep)
    rs[1] = { ...rs[1], checks: rs[1].checks.filter((c) => c.id !== 'solver') }
    expect(checkReports(rs, IDS)).toEqual([`${IDS[1]}: checks missing solver`])
  })
  it('오답: 모르는 레벨 리포트 → 실패', () => expect(checkReports([...IDS, '9-9'].map(rep), IDS)).toEqual(['9-9: not a level']))
})

