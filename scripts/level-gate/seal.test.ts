/**
 * #395(D-1211-04) level:gate seal-check — 오답 검사 먼저: 봉인 '사전'·'사후'를 기계로 가르는가.
 *   ① 봉인보다 1초 앞선 causes `.at`(같은 c1def) → 사후
 *   ② 편집된 봉인 댓글(updated_at ≠ created_at) → 사후
 *   ③ 다른 c1def의 이른 `.at`은 무시 → 사전
 * 픽스처는 합성 변형만 쓴다(2-8·#281·2-11 변형 파일은 저장소에 넣지 않는다).
 */
import { describe, expect, it } from 'vitest'
import type { ActionTuple, LevelDef } from '../../src/lib/spill/level/define'
import { sweepPrint } from './lib'
import { firstSessionAt, parseJsonlText, renderSeal, sealCheck, sealPrints, type SealInput } from './seal'

const decoy = (x: number): ActionTuple[] => [[0, 'place', x, 1, 0, 0]] as unknown as ActionTuple[]
/** 합성 변형 — 지형은 판정과 무관하다(c1def는 decoys + c1만 본다) */
const variant = (x: number, c1?: number): LevelDef & { c1?: number } =>
  ({ id: 'z-1', name: 'synthetic', legend: {}, map: '.', spouts: [], targets: [], decoys: [decoy(x), decoy(x + 1)], ...(c1 === undefined ? {} : { c1 }) }) as unknown as LevelDef & { c1?: number }

const A = variant(3, 0)
const B = variant(7, 1)
const SEAL = '2026-12-11T08:00:00Z'
const ms = (iso: string, d: number) => new Date(Date.parse(iso) + d).toISOString()
const cand = (c1def: string | undefined, at: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ kind: 'candidate', id: 'z-1', cmd: 'causes', commit: 'x', at, key: 'k', grid: { cells: 1, total: 2, pass: true }, ...(c1def ? { c1def } : {}), ...extra })
const base = (over: Partial<SealInput> = {}): SealInput => ({ prints: sealPrints([A, B]), sealAt: SEAL, updatedAt: SEAL, lines: [], sessions: [], ...over })

describe('c1def 지문', () => {
  it('변형마다 sweepPrint(decoys, c1)와 같은 12hex — causes --variants가 jsonl에 남기는 값과 같다', () => {
    const p = sealPrints([A, B])
    expect(p.map((x) => x.label)).toEqual(['#1', '#2'])
    expect(p[0].c1def).toBe(sweepPrint(A, 0))
    expect(p[1].c1def).toBe(sweepPrint(B, 1))
    expect(p[0].c1def).toMatch(/^[0-9a-f]{12}$/)
    expect(p[0].c1def).not.toBe(p[1].c1def)
  })
  it('c1 메타가 없으면 c1=null 지문(② N/A 정의)', () => {
    expect(sealPrints([variant(3)])[0].c1def).toBe(sweepPrint(variant(3)))
  })
})

describe('사전·사후 판정', () => {
  it('측정 기록이 모두 봉인 뒤 → 사전(exit 0)', () => {
    const [a, b] = sealPrints([A, B]).map((p) => p.c1def)
    const r = sealCheck(base({ lines: parseJsonlText([cand(a, ms(SEAL, 1000)), cand(b, ms(SEAL, 60_000))].join('\n')) }))
    expect(r.rows.map((x) => x.verdict)).toEqual(['사전', '사전'])
    expect(r.exit).toBe(0)
  })
  it('오답 ①: 봉인보다 1초 앞선 causes .at(같은 c1def) → 그 변형만 사후(exit 1)', () => {
    const [a, b] = sealPrints([A, B]).map((p) => p.c1def)
    const r = sealCheck(base({ lines: parseJsonlText([cand(a, ms(SEAL, -1000)), cand(b, ms(SEAL, 1000))].join('\n')) }))
    expect(r.rows.map((x) => x.verdict)).toEqual(['사후', '사전'])
    expect(r.rows[0].firstAt).toBe(ms(SEAL, -1000))
    expect(r.exit).toBe(1)
  })
  it('봉인과 같은 시각의 .at도 사후 — "앞서야" 사전이다', () => {
    const [a] = sealPrints([A]).map((p) => p.c1def)
    const r = sealCheck(base({ prints: sealPrints([A]), lines: parseJsonlText(cand(a, SEAL)) }))
    expect(r.rows[0].verdict).toBe('사후')
  })
  it('오답 ②: 편집된 댓글(updated_at ≠ created_at) → 측정 기록이 없어도 전부 사후', () => {
    const r = sealCheck(base({ updatedAt: ms(SEAL, 5000) }))
    expect(r.rows.map((x) => x.verdict)).toEqual(['사후', '사후'])
    expect(r.edited).toBe(true)
    expect(r.exit).toBe(1)
  })
  it('오답 ③: 다른 c1def의 이른 .at(같은 지형 key라도)·c1def 없는 줄(m2·summary)은 무시 → 사전', () => {
    const other = sweepPrint(variant(3, 1)) // 같은 decoys, 다른 C1 = 다른 정의
    const text = [
      cand(other, ms(SEAL, -86_400_000)),
      cand(undefined, ms(SEAL, -3_600_000), { cmd: 'm2', m2: { salts: 64, pass: 3 } }),
      JSON.stringify({ kind: 'summary', at: ms(SEAL, -3_600_000) }),
      JSON.stringify({ kind: 'row', at: ms(SEAL, -3_600_000), c1def: sealPrints([A])[0].c1def }),
    ].join('\n')
    const r = sealCheck(base({ prints: sealPrints([A]), lines: parseJsonlText(text) }))
    expect(r.rows[0].verdict).toBe('사전')
    expect(r.rows[0].firstAt).toBeNull()
    expect(r.skipped).toBe(1) // m2 후보 줄 1개만 '세지 않음'으로 센다(summary·판정 행은 후보 줄이 아니다)
    expect(r.exit).toBe(0)
  })
  it('대리 startedAt이 봉인보다 앞서면 전 변형 사후', () => {
    const r = sealCheck(base({ sessions: [ms(SEAL, 30_000), ms(SEAL, -1000)] }))
    expect(r.rows.map((x) => x.verdict)).toEqual(['사후', '사후'])
    expect(r.rows[0].firstSession).toBe(ms(SEAL, -1000))
  })
  it('대리 startedAt이 봉인 뒤면 사전', () => {
    expect(sealCheck(base({ sessions: [ms(SEAL, 1000)] })).exit).toBe(0)
  })
})

describe('입력 오류 → exit 2', () => {
  it('ISO가 아닌 시각', () => {
    expect(sealCheck(base({ sealAt: 'yesterday' })).exit).toBe(2)
    expect(sealCheck(base({ updatedAt: '' })).exit).toBe(2)
  })
  it('깨진 jsonl 줄·잘못된 .at', () => {
    expect(() => parseJsonlText('{"kind":"candidate"')).toThrow(/1번째 줄/)
    const [a] = sealPrints([A]).map((p) => p.c1def)
    expect(sealCheck(base({ lines: parseJsonlText(cand(a, 'nope')) })).exit).toBe(2)
  })
  it('대리 기록 startedAt이 시각이 아니면', () => {
    expect(sealCheck(base({ sessions: ['x'] })).exit).toBe(2)
  })
  it('변형 0개', () => {
    expect(sealCheck(base({ prints: [] })).exit).toBe(2)
  })
})

describe('출력 위생 — 해시·시각·판정만', () => {
  it('표에 변형 이름·함정·좌표·c1 내용이 없다', () => {
    const v = { ...variant(911, 0), name: 'SECRET-NAME' } as LevelDef & { c1?: number }
    const md = renderSeal(sealCheck(base({ prints: sealPrints([v]), updatedAt: ms(SEAL, 1) })))
    expect(md).not.toMatch(/SECRET|911|place|decoy/)
    expect(md).toContain(sealPrints([v])[0].c1def)
    expect(md).toMatch(/사후/)
  })
  it('firstSessionAt: 기록들의 startedAt 중 가장 이른 것', () => {
    expect(firstSessionAt([ms(SEAL, 5), ms(SEAL, -5), ms(SEAL, 0)])).toBe(ms(SEAL, -5))
    expect(firstSessionAt([])).toBeNull()
  })
})
