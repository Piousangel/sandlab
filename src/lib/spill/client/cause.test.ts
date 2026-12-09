/**
 * #216 원인 문장 표(D-1203-03 단언 12·13) — 원인 코드마다 L1(사실)이 서로 다르고, L2(관찰 지시)는 고정 표 안에 있고 금지어가 0이며,
 * 가장 좁은 판(375×667)에 한 줄로 드는 글자 수 상한을 지킨다. 실제 글꼴 잘림은 scripts/qa/fail-line-e2e.mts가 같은 문장(causeSamples)으로 잰다.
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../levels'
import type { LevelDef } from '../level/define'
import rainCheck from './fixtures/rain-check-v9'
import { CAUSE_CODES, LIVE_CAUSES, WATCH, causeSamples, failCause, lastRunText, type FailCause, type FailObs } from './cause'

const ALL: LevelDef[] = [...LEVELS, rainCheck]
/**
 * 글자 수 상한 — 375×667 판(폭 256, 글자 칸 236px)에서 실측(main 빌드, 15px 굵게 + 아이콘 21px / 14px 보통):
 * L1 'The middle pot got only 99%'(27) 맞음 · 'Almost no water reached the right pot'(37) 288/236 넘침.
 * Retry 뒤 'Last run: middle pot got a trickle'(34)는 14px로 맞음, 'Last run: The left pot took all the water'(41) 252/236 넘침.
 */
const CAP = { l1: 28, last: 37, l2: 32 }

/**
 * L2 금지어(D-1203-03): 방향·위치·시점 비교·첫 탭·여기, 숫자·타일, 동사+대상 명령형(Dig/Drop/Tap/Open … at/the).
 * 'Watch …'는 관찰 지시라 허용. 기존 'open the gate sooner'는 폐기.
 */
const BANNED = [
  /\bleft\b/i, /\bright\b/i, /\btop\b/i, /\bbottom\b/i, /\bupper\b/i, /\blower\b/i, /\bmiddle\b/i,
  /\bsooner\b/i, /\blater\b/i, /\bearlier\b/i, /\bcloser\b/i, /\bshorter\b/i, /\bfirst tap\b/i, /\bhere\b/i,
  /\d/, /\btiles?\b/i, /\b(dig|drop|tap|open|place|move|put|pour|block|seal|wait)\b/i,
]

const obs = (o: Partial<FailObs>): FailObs => ({
  reason: 'stalled', targetsLeft: 1, gatesClosed: 0, targets: [{ kind: 'fill', latched: false, best: 0, need: 250 }],
  acidUsed: false, acidLeft: 0, sparks: false, woodIntact: true, gateWet: false, ...o,
})
const one = LEVELS.find((l) => l.id === '2-7')!

describe('원인 코드 표', () => {
  it('새 코드는 끝에만 붙었다(기존 0..13 불변, #208 bad-pool 14)', () => {
    expect(CAUSE_CODES).toEqual({
      other: 0, bad: 1, crate: 2, gates: 3, timeout: 4, acid: 5, spark: 6, dry: 7, short: 8,
      'acid-water': 9, 'acid-stone': 10, 'dry-split': 11, 'bad-acid': 12, 'bad-gate': 13, 'bad-pool': 14,
    })
  })
  it('L2는 고정 표(WATCH)의 값이고 원인마다 하나', () => {
    for (const def of ALL) for (const c of causeSamples(def)) expect(c.watch).toBe(WATCH[c.cause])
  })
  it('모든 판에서 만드는 원인 코드 전부가 L1 문장 집합이 서로 겹치지 않는다(원인이 다르면 문장도 다르다)', () => {
    const byText = new Map<string, FailCause>()
    const seen = new Set<FailCause>()
    for (const def of ALL)
      for (const c of causeSamples(def)) {
        seen.add(c.cause)
        const prev = byText.get(c.text)
        expect(prev === undefined || prev === c.cause, `"${c.text}" = ${prev} · ${c.cause}`).toBe(true)
        byText.set(c.text, c.cause)
      }
    expect([...seen].sort()).toEqual([...LIVE_CAUSES].sort())
  })
  it('대표 문장 14종(살아 있는 원인 × 1)의 L1이 모두 다르다', () => {
    const rep = new Map<FailCause, string>()
    for (const def of ALL) for (const c of causeSamples(def)) if (!rep.has(c.cause)) rep.set(c.cause, c.text)
    expect(rep.size).toBe(LIVE_CAUSES.length)
    expect(new Set(rep.values()).size).toBe(rep.size)
  })
})

describe('문구 원칙(D-1203-03)', () => {
  it('L2 금지어 0 — 모든 원인 × 모든 판', () => {
    for (const w of Object.values(WATCH)) {
      expect(w.startsWith('Watch ')).toBe(true)
      for (const b of BANNED) expect(w, `${w} ~ ${b}`).not.toMatch(b)
    }
    for (const def of ALL) for (const c of causeSamples(def)) for (const b of BANNED) expect(c.watch).not.toMatch(b)
  })
  it('폐기 문구 "open the gate sooner"는 어디에도 없다', () => {
    for (const def of ALL) for (const c of causeSamples(def)) expect(`${c.text} ${c.watch}`).not.toMatch(/sooner/i)
  })
  it(`글자 수 상한: L1 ≤ ${CAP.l1} · Retry 뒤 ≤ ${CAP.last} · L2 ≤ ${CAP.l2} (모든 판)`, () => {
    for (const def of ALL)
      for (const c of causeSamples(def)) {
        expect(c.text.length, `${def.id} ${c.text}`).toBeLessThanOrEqual(CAP.l1)
        expect(lastRunText(c.text).length, `${def.id} ${lastRunText(c.text)}`).toBeLessThanOrEqual(CAP.last)
        expect(c.watch.length).toBeLessThanOrEqual(CAP.l2)
      }
  })
  it('Retry 뒤 L1은 "Last run:"으로 시작하고 직전 사실을 담는다', () => {
    expect(lastRunText('The left pot took it all')).toBe('Last run: left pot took it all')
    expect(lastRunText('Water hit the skull pot')).toBe('Last run: water hit the skull pot')
  })
})

describe('우선순위·게이트 탓(D-1203-01·03 단언 13)', () => {
  it('닫힌 게이트가 있어도 그 옆에 목표의 물이 없으면 gates가 아니다(main: gates)', () => {
    expect(failCause(one, obs({ gatesClosed: 1, gateWet: false })).cause).toBe('dry')
    expect(failCause(one, obs({ gatesClosed: 1, gateWet: true })).cause).toBe('gates')
  })
  it('산 소멸과 닫힌 게이트가 겹치면 산(main: gates)', () => {
    const o = obs({ gatesClosed: 1, gateWet: true, acidUsed: true, acidLeft: 0, acidTotal: 16, waterLost: 12 })
    expect(failCause(one, o).cause).toBe('acid-water')
    expect(failCause(one, { ...o, waterLost: 3 }).cause).toBe('acid-stone')
  })
  it('해골이 먼저: bad > crate > acid > spark > gates(정지일 때) > timeout > dry', () => {
    expect(failCause(one, obs({ reason: 'bad', acidUsed: true, gatesClosed: 1, gateWet: true })).cause).toBe('bad-acid')
    expect(failCause(one, obs({ reason: 'bad', gatesClosed: 1, gateWet: true })).cause).toBe('bad-gate')
    expect(failCause(one, obs({ reason: 'bad', gatesClosed: 1, gateWet: false })).cause).toBe('bad')
    // #208 산 고임: 산 소멸·닫힌 게이트 다음, 그 밖(bad) 앞. 산이 0이면 고임이 아니다
    const pool = { reason: 'bad', acidUsed: true, acidLeft: 200, acidPooled: true } as const
    expect(failCause(one, obs(pool)).cause).toBe('bad-pool')
    expect(failCause(one, obs(pool)).text).toBe('Acid pooled · skull pot hit')
    expect(failCause(one, obs({ ...pool, gatesClosed: 1, gateWet: true })).cause).toBe('bad-gate')
    expect(failCause(one, obs({ ...pool, acidLeft: 0 })).cause).toBe('bad-acid')
    expect(failCause(one, obs({ ...pool, acidPooled: false })).cause).toBe('bad')
    expect(failCause(one, obs({ ...pool, reason: 'stalled' })).cause).not.toBe('bad-pool')
    expect(failCause(one, obs({ reason: 'crate', acidUsed: true })).cause).toBe('crate')
    expect(failCause(one, obs({ sparks: true, gatesClosed: 1, gateWet: true })).cause).toBe('spark')
    expect(failCause(one, obs({ reason: 'timeout', gatesClosed: 1, gateWet: true })).cause).toBe('timeout')
    expect(failCause(one, obs({ reason: 'timeout' })).cause).toBe('timeout')
  })
})
