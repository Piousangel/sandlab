// pr4-gate 성능 판정(#356 2부, #316 기계 관문) — 기대값을 먼저 정한 테스트. 측정 없이 회차 값만 넣는다.
// 오답 검사: PR4_PERF_MUTANT=mean|abs|clsA 로 판정을 바꾸면 이 파일이 빨강이어야 한다(perf-judge.mjs 머리말).
import { describe, expect, it } from 'vitest'
import { judgePerf, PERF_LIMITS, renderPerfMd } from './perf-judge.mjs'

const lh = (lcps: number[], cls = 0) => lcps.map((lcp) => ({ lcp, cls }))
const both = (a: { lcp: number; cls: number }[], b: { lcp: number; cls: number }[]) => ({
  lighthouse: ['390', '1366'].map((view) => ({ view, a, b })),
  shift: [],
})
const failed = (d: ReturnType<typeof judgePerf>) => d.checks.filter((c) => !c.ok).map((c) => `${c.k}@${c.view}`)

describe('pr4-gate 성능 판정 (#356 2부)', () => {
  it('관문 수치는 #316 본문 그대로: LCP Δ ≤ +100ms · CLS ≤ 0.05 · 준비 뒤 shift ≤ 0.05', () => {
    expect(PERF_LIMITS).toEqual({ dLcp: 100, cls: 0.05, shift: 0.05 })
  })

  it('같은 값 두 쪽(자기 비교) → PASS·Δ0', () => {
    const d = judgePerf({ ...both(lh([1800, 1900, 2000], 0.01), lh([1800, 1900, 2000], 0.01)), shift: [{ view: '390', a: [0, 0, 0], b: [0, 0, 0] }] })
    expect(d.lighthouse.map((r: { dLcp: number }) => r.dLcp)).toEqual([0, 0])
    expect(d.pass).toBe(true)
  })

  it('경계: Δ +100ms는 PASS, +101ms는 FAIL', () => {
    expect(judgePerf(both(lh([2000, 2000, 2000]), lh([2100, 2100, 2100]))).pass).toBe(true)
    const d = judgePerf(both(lh([2000, 2000, 2000]), lh([2101, 2101, 2101])))
    expect(failed(d)).toEqual(['dLcp@390', 'dLcp@1366'])
  })

  it('튀는 회차 하나는 중앙값이 흡수 — B [1000,1000,5000] vs A [1000,1000,1000] → PASS (평균이면 +1333ms로 FAIL)', () => {
    const d = judgePerf(both(lh([1000, 1000, 1000]), lh([1000, 1000, 5000])))
    expect(d.lighthouse[0].dLcp).toBe(0)
    expect(d.pass).toBe(true)
  })

  it('절대값이 아니라 차이 — 느린 기계(A 3.0s, B 3.05s)는 PASS, 빠른 기계에서 +1s 늘면 FAIL', () => {
    expect(judgePerf(both(lh([3000, 3000, 3000]), lh([3050, 3050, 3050]))).pass).toBe(true)
    const d = judgePerf(both(lh([1000, 1000, 1000]), lh([2000, 2000, 2000])))
    expect(d.lighthouse[0].dLcp).toBe(1000)
    expect(d.pass).toBe(false)
  })

  it('CLS는 B 쪽을 본다 — A 0.2·B 0.01 → PASS, A 0·B 0.06 → FAIL', () => {
    expect(judgePerf(both(lh([1000, 1000, 1000], 0.2), lh([1000, 1000, 1000], 0.01))).pass).toBe(true)
    const d = judgePerf(both(lh([1000, 1000, 1000], 0), lh([1000, 1000, 1000], 0.06)))
    expect(failed(d)).toEqual(['cls@390', 'cls@1366'])
  })

  it('준비 뒤 2초 shift: 한 회차만 튀면 PASS, 중앙값이 넘으면 FAIL(해당 칸만)', () => {
    const d = judgePerf({
      lighthouse: [],
      shift: [
        { view: '390', a: [0, 0, 0], b: [0, 0, 0.08] },
        { view: '900', a: [0, 0, 0], b: [0.06, 0.07, 0.06] },
        { view: '1366', a: [0.01, 0.01, 0.01], b: [0.01, 0.01, 0.01] },
      ],
    })
    expect(failed(d)).toEqual(['shift@900'])
    expect(d.shift.map((r: { b: number }) => r.b)).toEqual([0, 0.06, 0.01])
  })

  it('짝수 회차·두 쪽 회차 수 다름·빈 측정은 오류(판정 0)', () => {
    expect(() => judgePerf(both(lh([1, 2]), lh([1, 2])))).toThrow(/홀수/)
    expect(() => judgePerf(both(lh([1, 2, 3]), lh([1])))).toThrow(/홀수/)
    expect(() => judgePerf({ lighthouse: [], shift: [] })).toThrow(/잰 값이 없다/)
  })

  it('표(md)에 칸마다 A→B·Δ·판정과 어긴 것 목록', () => {
    const d = judgePerf({ ...both(lh([2000, 2000, 2000]), lh([2300, 2300, 2300])), shift: [{ view: '900', a: [0, 0, 0], b: [0.1, 0.1, 0.1] }] })
    const md = renderPerfMd(d, { runs: 3 })
    expect(md).toContain('**pr4-gate 성능** — FAIL')
    expect(md).toContain('| 390 | 2000→2300ms (+300) | 0→0 | FAIL |')
    expect(md).toContain('| 900 | 0 | 0.1 (+0.1) | FAIL |')
    expect(md).toContain('어긴 것: 390 LCP Δ +300ms ≤ +100')
  })
})
