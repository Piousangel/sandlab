import { describe, expect, it } from 'vitest'
import { LIMITS, benchOutcome, frameStats, judge } from './judge.mjs'

// 오답 검사(#338): '그럴듯하지만 틀린 판정'을 떨어뜨린다 — 넷 중 하나만 어겨도 FAIL, 회차 중앙값·전 회차 합으로 본다.
const run = (p95: number, occ: number, long = 0) => ({ p95, occ, long })
const base = [run(16.8, 25.3), run(16.8, 26.1), run(16.7, 24.9)]

describe('play-bench judge (D-1210-01)', () => {
  it('문턱은 D-1210-01 값 그대로', () => {
    expect(LIMITS).toEqual({ dP95: 1, p95: 17.5, dOcc: 3, long: 0 })
  })
  it('자기 비교(같은 값)는 PASS', () => {
    expect(judge(base, base).pass).toBe(true)
  })
  it('라이브 기준값(p95 16.7~16.8)은 옛 문턱 16.7로는 떨어지지만 17.5로는 통과', () => {
    expect(judge(base, base).checks.find((c) => c.k === 'p95')!.ok).toBe(true)
    expect(judge(base, base, { ...LIMITS, p95: 16.7 }).checks.find((c) => c.k === 'p95')!.ok).toBe(false)
  })
  it('p95 +1.2ms면 절대값이 17.5 안이어도 FAIL', () => {
    const j = judge([run(15, 20), run(15, 20), run(15, 20)], [run(16.2, 20), run(16.2, 20), run(16.2, 20)])
    expect(j.dP95).toBe(1.2)
    expect(j.pass).toBe(false)
  })
  it('p95가 17.6이면 차가 +0.8이어도 FAIL', () => {
    const j = judge([run(16.8, 20), run(16.8, 20), run(16.8, 20)], [run(17.6, 20), run(17.6, 20), run(17.6, 20)])
    expect(j.checks.map((c) => c.ok)).toEqual([true, false, true, true])
  })
  it('점유율 +3.2%p면 FAIL, +3.0%p는 PASS', () => {
    expect(judge([run(16.7, 25)], [run(16.7, 28.2)]).pass).toBe(false)
    expect(judge([run(16.7, 25)], [run(16.7, 28)]).pass).toBe(true)
  })
  it('경계값: p95 차 정확히 +1.0ms·p95 정확히 17.5ms·점유율 차 정확히 +3.0%p는 PASS', () => {
    const j = judge([run(16.5, 25)], [run(17.5, 28)])
    expect([j.dP95, j.B.p95, j.dOcc]).toEqual([1, 17.5, 3])
    expect(j.checks.map((c) => c.ok)).toEqual([true, true, true, true])
    expect(judge([run(16.5, 25)], [run(17.6, 28)]).checks.map((c) => c.ok)).toEqual([false, false, true, true])
  })
  it('A가 B보다 무거우면(음수 차) PASS — 판정은 B가 더 나빠진 쪽만 본다', () => {
    expect(judge([run(19, 40)], [run(16.7, 25)]).pass).toBe(true) // p95 −2.3ms·점유율 −15%p 개선
    expect(judge([run(19, 40)], [run(16.7, 25)]).dP95).toBe(-2.3)
    expect(judge([run(16.7, 25)], [run(17.4, 40)]).pass).toBe(false)
  })
  it('50ms+ 프레임은 한 회차에만 1개여도 FAIL(중앙값이 아니라 합)', () => {
    const j = judge(base, [run(16.7, 25.3), run(16.8, 26.1, 1), run(16.7, 24.9)])
    expect(j.B.long).toBe(1)
    expect(j.pass).toBe(false)
  })
  it('중앙값을 쓴다 — 한 회차 튐(+5ms)은 p95 판정을 뒤집지 않지만 흔들림으로 보인다', () => {
    const j = judge(base, [run(16.7, 25.3), run(21.7, 26.1), run(16.8, 24.9)])
    expect(j.checks.find((c) => c.k === 'dP95')!.ok).toBe(true)
    expect(j.B.p95Spread).toBe(5)
  })
})

describe('포화', () => {
  it('기준 점유율 ≥85%면 saturated — 리눅스 CPU 4배 실측(89.7~99.2%)은 무효로 떨어진다', () => {
    expect(judge([run(50, 97.9, 1)], [run(50, 99.2, 3)]).saturated).toBe(true)
    expect(judge(base, base).saturated).toBe(false)
  })
})

describe('frameStats', () => {
  it('50ms 정확히는 긴 프레임이 아니다(D-1210-01 "50ms 넘는"), 50.1ms는 긴 프레임', () => {
    expect(frameStats([0, 16.7, 66.7]).long).toBe(0)
    expect(frameStats([0, 16.7, 66.8]).long).toBe(1)
  })
  it('프레임이 없으면 0프레임·p95 NaN(판정에서 PASS로 새지 않음)', () => {
    const s = frameStats([5])
    expect(s.frames).toBe(0)
    expect(Number.isNaN(s.p95)).toBe(true)
    expect(judge([run(16.7, 25)], [{ ...run(16.7, 25), p95: s.p95 }]).pass).toBe(false)
  })
  it('rAF 시각 → p95·fps·50ms+', () => {
    const t = [0]
    for (let i = 0; i < 99; i++) t.push(t.at(-1)! + 16.7)
    t.push(t.at(-1)! + 60)
    const s = frameStats(t)
    expect(s.frames).toBe(100)
    expect(s.p95).toBe(16.7)
    expect(s.long).toBe(1)
    expect(s.fps).toBeGreaterThan(55)
  })
})

describe('benchOutcome', () => {
  it('판정 장면 0개면 참고만 — PASS로 새지 않는다(pass null, exit 3)', () => {
    expect(benchOutcome({ judged: 0, saturated: false, pass: true })).toEqual({ label: '참고만', pass: null, exit: 3 })
  })
  it('포화면 무효(exit 2), 아니면 PASS 0 / FAIL 1', () => {
    expect(benchOutcome({ judged: 2, saturated: true, pass: true })).toEqual({ label: '무효', pass: null, exit: 2 })
    expect(benchOutcome({ judged: 2, saturated: false, pass: true })).toEqual({ label: 'PASS', pass: true, exit: 0 })
    expect(benchOutcome({ judged: 1, saturated: false, pass: false })).toEqual({ label: 'FAIL', pass: false, exit: 1 })
  })
})
