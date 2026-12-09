import { describe, expect, it } from 'vitest'
import { LIMITS, frameStats, judge } from './judge.mjs'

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
