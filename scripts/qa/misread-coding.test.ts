// #309 판독 혼동 사후 코딩 계산 — 가상 기록으로 PENDING 규칙 경계(기준표 5절)를 고정한다.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { runCheck } from './misread-check.mjs'
import { applyRule, infoLine, mergeCodes, misreadRule, ruleHit, type Code, type CodedSession } from './misread-coding'

/** 가상 대리 3명, 모두 첫 시도 실패. 두 코더가 같은 값을 냈다. */
const same = (...codes: Code[]): CodedSession[] => codes.map((c, i) => ({ name: `V-${i + 1}`, inDenominator: true, coderA: c, coderB: c }))

describe('PENDING 규칙 경계(d = 3)', () => {
  it('오독 1/3 → 해당 없음', () => {
    const r = misreadRule(same('오독', '맞음', '맞음'))
    expect([r.d, r.misread, r.unsure, r.hit]).toEqual([3, 1, 0, '해당 없음'])
  })
  it('오독 2/3 → PENDING', () => {
    expect(misreadRule(same('오독', '오독', '맞음')).hit).toBe('PENDING')
  })
  it('오독 3/3 → PENDING', () => {
    expect(misreadRule(same('오독', '오독', '오독')).hit).toBe('PENDING')
  })
  it('오독 0/3 → 해당 없음', () => {
    expect(misreadRule(same('맞음', '맞음', '맞음')).hit).toBe('해당 없음')
  })
  it('판단 불가는 오독 쪽으로 센다: 오독 1 + 판단 불가 1 → PENDING', () => {
    const r = misreadRule(same('오독', '판단 불가', '맞음'))
    expect([r.misread, r.unsure, r.hit]).toEqual([1, 1, 'PENDING'])
  })
  it('판단 불가 1/3만 → 해당 없음', () => {
    expect(misreadRule(same('판단 불가', '맞음', '맞음')).hit).toBe('해당 없음')
  })
})

describe('분모', () => {
  it('첫 시도 클리어 대리는 분모 밖: d = 2, 오독 1/2 → 해당 없음', () => {
    const s = same('오독', '맞음', '오독')
    s[2].inDenominator = false
    const r = misreadRule(s)
    expect([r.d, r.misread, r.hit]).toEqual([2, 1, '해당 없음'])
  })
  it('d = 2, 오독 2/2 → PENDING', () => {
    const s = same('오독', '오독', '맞음')
    s[2].inDenominator = false
    expect(misreadRule(s).hit).toBe('PENDING')
  })
  it('d = 1, 오독 1/1 → PENDING(예외 없음)', () => {
    expect(ruleHit(1, 1, 0)).toBe('PENDING')
    expect(ruleHit(1, 0, 0)).toBe('해당 없음')
  })
  it('d = 0 → N/A', () => {
    const s = same('오독', '오독', '오독').map((x) => ({ ...x, inDenominator: false }))
    expect(misreadRule(s).hit).toBe('N/A')
  })
})

describe('두 코더 합치기', () => {
  it('다르면 판단 불가, 같으면 그 값', () => {
    expect(mergeCodes('오독', '맞음')).toBe('판단 불가')
    expect(mergeCodes('맞음', '맞음')).toBe('맞음')
  })
  it('불일치 2건이 판정을 PENDING으로 보내고 일치율 1/3', () => {
    const s: CodedSession[] = [
      { name: 'V-1', inDenominator: true, coderA: '오독', coderB: '맞음' },
      { name: 'V-2', inDenominator: true, coderA: '맞음', coderB: '판단 불가' },
      { name: 'V-3', inDenominator: true, coderA: '맞음', coderB: '맞음' },
    ]
    const r = misreadRule(s)
    expect([r.agree, r.m, r.unsure, r.hit]).toEqual([1, 3, 2, 'PENDING'])
    expect(r.merged.map((x) => x.split)).toEqual(['판단 불가', '판단 불가', '풀이(퍼즐)'])
  })
  it('모르는 값·이름 겹침은 거절한다', () => {
    expect(() => misreadRule([{ name: 'V-1', inDenominator: true, coderA: '오독?' as Code, coderB: '오독' }])).toThrow()
    expect(() => misreadRule([...same('맞음'), ...same('맞음')])).toThrow()
  })
})

describe('대리 행 적용', () => {
  it('PASS만 PENDING으로 바뀐다', () => {
    expect(applyRule('PASS', 'PENDING', false)).toBe('PENDING')
    expect(applyRule('FAIL', 'PENDING', false)).toBe('FAIL')
    expect(applyRule('PASS', '해당 없음', false)).toBe('PASS')
    expect(applyRule('PASS', 'N/A', false)).toBe('PASS')
  })
  it('소급 기준선은 판정 변경 0', () => {
    expect(applyRule('PASS', 'PENDING', true)).toBe('PASS')
  })
  it('봉인 해시가 맞을 때만 계산한다(misread-check.mts)', () => {
    const criteria = '가상 기준표'
    const sha = createHash('sha256').update(criteria).digest('hex')
    const input = { sealedSha256: sha.toUpperCase(), proxyVerdict: 'PASS' as const, baseline: false, sessions: same('오독', '오독', '맞음') }
    const ok = runCheck(input, criteria)
    expect(ok.ok && [ok.result.hit, ok.before, ok.after]).toEqual(['PENDING', 'PASS', 'PENDING'])
    expect(ok.ok && ok.info.endsWith(sha.slice(0, 12))).toBe(true)
    const base = runCheck({ ...input, baseline: true }, criteria)
    expect(base.ok && base.after).toBe('PASS')
    expect(runCheck(input, criteria + ' 수정').ok).toBe(false)
    expect(runCheck({ ...input, sealedSha256: '' }, criteria).ok).toBe(false)
    expect(runCheck({ ...input, proxyVerdict: 'OK' as unknown as 'PASS' }, criteria).ok).toBe(false)
  })
  it('INFO 줄은 숫자와 해시 앞 12자만 담는다', () => {
    const r = misreadRule(same('오독', '판단 불가', '맞음'))
    expect(infoLine(r, 'a'.repeat(64))).toBe('INFO 판독 혼동(#309 v1): 오독 1/3 · 판단 불가 1/3 · 규칙 PENDING · 코더 일치 3/3 · 기준표 sha256 aaaaaaaaaaaa')
  })
})
