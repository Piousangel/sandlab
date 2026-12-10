/**
 * 레벨 관문(#257) 순수 판정 — 오답 검사 먼저: 관문에 걸려야 할 것(라이브 intro 판을 mid로, knower null, 얇은 Notes,
 * 틀 문장, 이웃과 닮은 본문, 첫 시도에 깬 대리, 하네스 불일치)이 FAIL로 나오는지.
 */
import { describe, expect, it } from 'vitest'
import { LEVEL_NOTES, type LevelNote } from '../../src/content/level-notes'
import type { LevelMetrics } from '../../src/lib/spill/difficulty/judge'
import { judgeLevel } from '../../src/lib/spill/difficulty/judge'
import report from '../../src/lib/spill/levels/difficulty.json'
import { LEVELS } from '../../src/lib/spill/levels'
import type { CheckRow } from '../qa/blind/record'
import { blindRows, fillBrief, gateTier, notesRows, overall, pageRows, parseSalts, solverRows, type BlindSession } from './lib'
import { m2Plans } from './m2'
import { readFileSync } from 'node:fs'

const REP = (report as unknown as { levels: Record<string, LevelMetrics> }).levels
const others = Object.values(REP)
/** 라이브 intro 판만(판 묶음 decoy 비율의 모집단) — mid로 낸 새 판(2-8·2-9)이 들어오면 묶음 비율이 PASS로 바뀌는 게 맞다 */
const introOthers = others.filter((m) => m.tier === 'intro')
const fail = (rows: { item: string; verdict: string }[]) => rows.filter((r) => r.verdict === 'FAIL').map((r) => r.item)

/** mid 기준을 모두 넘는 가짜 측정값(새 판) */
const goodMid = (): LevelMetrics => ({
  id: '9-9', lh: 'x', sim: 1, tier: 'mid', legacy: false, par: 2, gemTotal: 0,
  shorter: { tried: 500, clears: 0, exhaustive: true, example: null },
  random: { n: 200, clears: 1, exhaustive: false },
  knower: { n: 15, clears: 1 },
  decoys: [{ plan: 'drop 1,1', tried: 300, parClears: 0, exhaustive: true }],
  clusters: 1, order: 'n/a', neighbor: { n: 8, clears: 8 }, ablation: { n: 2, clears: 0 }, threeStar: true, sims: 1000,
})

describe('(a) 솔버', () => {
  it('등급: intro 선언 판도 mid로 본다, 더 높은 선언은 그대로', () => {
    expect(gateTier('intro')).toBe('mid')
    expect(gateTier('hard')).toBe('hard')
    expect(gateTier('intro', 'hard')).toBe('hard')
  })
  it('오답: 라이브 intro 판 1-6을 mid로 보면 FAIL — par·M2·knower·decoy (spill:difficulty --as mid와 같은 항목, 묶음은 intro 판만)', () => {
    const rows = solverRows(REP['1-6'], 'mid', introOthers, true)
    expect(fail(rows)).toEqual(['par', 'random', 'knower', 'decoy 비율(판 묶음)', 'decoy 등록'])
    const same = judgeLevel({ ...REP['1-6'], tier: 'mid', legacy: false }).checks
    for (const c of same) expect(rows.find((r) => r.item === c.id)?.verdict).toBe(c.pass ? 'PASS' : 'FAIL')
  })
  it('라이브 intro 판 전부 mid 관문 FAIL(mid로 낸 새 판 2-8·2-9는 관문 PASS가 목표라 뺀다)', () => {
    const intro = LEVELS.filter((l) => REP[l.id]?.tier === 'intro')
    expect(intro.length).toBeGreaterThanOrEqual(17)
    for (const l of intro) expect(overall(solverRows(REP[l.id], 'mid', introOthers, true)), l.id).toBe('FAIL')
  })
  it('기준을 넘는 판은 PASS, 같은 판에 knower만 null이면 FAIL(D-1203-12 실측 강제)', () => {
    expect(fail(solverRows(goodMid(), 'mid', [], true))).toEqual([])
    expect(fail(solverRows({ ...goodMid(), knower: null }, 'mid', [], true))).toEqual(['knower'])
    // intro로 판정해도 knower null은 막는다
    expect(fail(solverRows({ ...goodMid(), knower: null }, 'intro', [], true))).toContain('knower')
  })
  it('difficulty.json이 낡으면 FAIL(노트 수치 대조 근거가 없다)', () => {
    expect(fail(solverRows(goodMid(), 'mid', [], false))).toEqual(['difficulty.json 최신'])
  })
  it('M2 ≤2%는 기록 지표 — 3%여도 관문은 PASS', () => {
    const rows = solverRows({ ...goodMid(), random: { n: 100, clears: 3, exhaustive: false } }, 'mid', [], true)
    expect(rows.find((r) => r.item.startsWith('M2'))?.verdict).toBe('INFO')
    expect(overall(rows)).toBe('PASS')
  })
})

describe('콘텐츠 Notes', () => {
  const DR = ['2-2', '2-3', '2-4', '2-5', '2-6', '2-7']
  it('2-7(설계 노트 있음, 수치 = 리포트)은 PASS', () => {
    expect(fail(notesRows('2-7', LEVEL_NOTES, REP['2-7'], DR))).toEqual([])
  })
  it('오답: 얇은 Notes 변이(design 없음) → FAIL', () => {
    const n: Record<string, LevelNote> = { ...LEVEL_NOTES, '2-7': { ...LEVEL_NOTES['2-7'], design: undefined } }
    expect(fail(notesRows('2-7', n, REP['2-7'], DR))).toContain('설계 노트(design)')
  })
  it('오답: 함정 문장이 짧다 / 다른 판 문장 복사 / 수치가 리포트와 다르다', () => {
    const d = LEVEL_NOTES['2-7'].design!
    const short = { ...LEVEL_NOTES, '2-7': { ...LEVEL_NOTES['2-7'], design: { ...d, trap: 'Open the hole under the stream.' } } }
    expect(fail(notesRows('2-7', short, REP['2-7'], DR))).toContain('설계 노트(design)')
    const copy = { ...LEVEL_NOTES, '2-7': { ...LEVEL_NOTES['2-7'], design: { ...d, rule: LEVEL_NOTES['2-6'].design!.rule } } }
    expect(fail(notesRows('2-7', copy, REP['2-7'], DR))).toContain('고유 문장')
    expect(fail(notesRows('2-7', LEVEL_NOTES, { ...REP['2-7'], random: { ...REP['2-7'].random, clears: 28 } }, DR))).toContain('Notes 수치 = difficulty')
  })
  it('오답: 노트 없는 판, DESIGN_REQUIRED 미등록', () => {
    expect(fail(notesRows('9-9', LEVEL_NOTES, null, DR))).toEqual(['노트'])
    expect(fail(notesRows('2-7', LEVEL_NOTES, REP['2-7'], DR.slice(0, 5)))).toEqual(['DESIGN_REQUIRED 등록'])
  })
})

describe('콘텐츠 빌드', () => {
  // 서로 다른 단어 n개(이웃과 shingle이 겹치지 않게 접두어를 다르게)
  const body = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}${i}`).join(' ')
  const page = (path: string, text: string) => ({ path, html: `<html><body><main><h1>x</h1><p>${text}</p></main><script>${body('js', 500)}</script></body></html>` })
  const base = [page('/play/2-7', body('b', 400)), page('/play/2-6', body('c', 400))]
  it('≥320단어·이웃과 다르면 PASS', () => {
    expect(fail(pageRows('9-9', [...base, page('/play/9-9', body('a', 330))], 't'))).toEqual([])
  })
  it('오답: 얇은 변이(Notes를 뺀 본문 300단어) → FAIL, 스크립트 글자는 세지 않는다', () => {
    const rows = pageRows('9-9', [...base, page('/play/9-9', body('a', 300))], 't')
    expect(fail(rows)).toEqual(['<main> 단어'])
    expect(rows[0].got).toMatch(/^301 /) // h1 1단어 + 본문 300, script 500단어는 빠진다
  })
  it('오답: 이웃 판 본문을 거의 그대로 쓰면 Jaccard FAIL', () => {
    const near = body('b', 360) + ' ' + body('z', 40)
    const rows = pageRows('9-9', [...base, page('/play/9-9', near)], 't')
    expect(fail(rows)).toEqual(['이웃 Jaccard 최대'])
    expect(rows[1].got).toMatch(/↔ \/play\/2-7/)
  })
  it('빌드에 그 쪽이 없으면 FAIL', () => {
    expect(fail(pageRows('9-9', base, 't'))).toEqual(['<main> 단어'])
  })
})

describe('(b) 대리 채점', () => {
  const run = (level: string, n: number, cleared: boolean, status: CheckRow['status'] = 'OK', cause: string | null = cleared ? null : 'gates'): CheckRow =>
    ({ level, n, status, screen: { cleared } as CheckRow['screen'], rerun: null, integrity: { ok: status === 'OK', diffs: [], cause, causeSrc: null, uiCauseMismatch: null } }) as unknown as CheckRow
  const warm = [run('2-5', 1, true), run('2-6', 1, false), run('2-6', 2, true)]
  const sess = (name: string, target: boolean[], causeMatch: boolean | null = true): BlindSession => ({ name, rows: [...warm, ...target.map((c, i) => run('2-8', i + 1, c))], causeMatch })
  it('셋 다 첫 시도 실패 → 2·3·5번째 클리어, 원인 일치 3/3 → PASS(손풀기 판은 세지 않는다)', () => {
    const rows = blindRows([sess('A', [false, true]), sess('B', [false, false, true]), sess('C', [false, false, false, false, true])], '2-8')
    expect(fail(rows)).toEqual([])
    expect(overall(rows)).toBe('PASS')
  })
  it('오답: 2명이 첫 시도에 클리어 → FAIL(재설계 1의 실제 결과)', () => {
    const rows = blindRows([sess('A', [true]), sess('B', [true]), sess('C', [false, true])], '2-8')
    expect(fail(rows)).toEqual(['첫 시도 클리어'])
  })
  it('오답: 8회 안 클리어 1/3 → FAIL, 9번째 클리어는 세지 않는다', () => {
    const nine = [...Array(8).fill(false), true]
    const rows = blindRows([sess('A', nine), sess('B', nine), sess('C', [false, true])], '2-8')
    expect(fail(rows)).toEqual(['8회 안 클리어'])
  })
  it('원인 일치: 사람 판정 전 PENDING, 1/3이면 FAIL, 실패 대리 1명이면 N/A(D-1203-10)', () => {
    expect(blindRows([sess('A', [false, true], null), sess('B', [false, true]), sess('C', [false, true])], '2-8').at(-1)!.verdict).toBe('PENDING')
    expect(blindRows([sess('A', [false, true], false), sess('B', [false, true], false), sess('C', [false, true])], '2-8').at(-1)!.verdict).toBe('FAIL')
    expect(blindRows([sess('A', [true]), sess('B', [false, true]), sess('C', [true])], '2-8').find((r) => r.item.startsWith('원인'))!.verdict).toBe('N/A')
  })
  it('오답: 하네스 불일치·대리 2명·목표 판 안 함·해답 보기 클리어 → FAIL', () => {
    const bad = { ...sess('A', [false, true]), rows: [...warm, run('2-8', 1, false, 'MISMATCH'), run('2-8', 2, true)] }
    expect(fail(blindRows([bad, sess('B', [false, true]), sess('C', [false, true])], '2-8'))).toContain('무결성(check.mts)')
    expect(fail(blindRows([sess('A', [false, true]), sess('B', [false, true])], '2-8'))).toContain('대리 수')
    expect(fail(blindRows([{ name: 'A', rows: warm, causeMatch: null }, sess('B', [false, true]), sess('C', [false, true])], '2-8'))).toContain('대리 수')
    const watched = { ...sess('A', [false]), rows: [...warm, run('2-8', 1, false), run('2-8', 2, true, 'WATCHED')] }
    const w = { ...sess('B', [false]), rows: watched.rows }
    expect(fail(blindRows([watched, w, sess('C', [false, true])], '2-8'))).toContain('8회 안 클리어')
  })
  it('같은 판을 다시 연 기록(2-8#2)도 목표 판 시도로 센다', () => {
    const s = { name: 'A', rows: [...warm, run('2-8', 1, false), run('2-8#2', 1, true)], causeMatch: true }
    const rows = blindRows([s, sess('B', [false, true]), sess('C', [false, true])], '2-8')
    expect(fail(rows)).toEqual([])
  })
})

describe('도구', () => {
  it('salt 목록', () => {
    expect(parseSalts('0-3,7,2')).toEqual([0, 1, 2, 3, 7])
    expect(parseSalts('0x2a07,0x2a08-0x2a09')).toEqual([0x2a07, 0x2a08, 0x2a09])
    expect(() => parseSalts('5-1')).toThrow()
    expect(() => parseSalts('a')).toThrow()
  })
  it('brief: 머리 주석을 지우고 칸을 모두 채운다(목표 판 해답 금지 문장 유지)', () => {
    const tpl = readFileSync(new URL('../qa/blind/brief.md', import.meta.url), 'utf8')
    const b = fillBrief(tpl, { SESS: 'A', PLAY: 'sh /tmp/x/play.sh', PORT: 4870, BOARDS: '2-5, 2-6, 2-8', TARGET: '2-8' })
    expect(b).not.toMatch(/<!--|\{(SESS|PLAY|PORT|BOARDS|TARGET)\}/)
    expect(b).toContain('sh /tmp/x/play.sh 4870')
    expect(b).toContain('2-8에서는 해답 보기')
    expect(() => fillBrief('{SESS} {NOPE}', { SESS: 'A', PLAY: '', PORT: 1, BOARDS: '', TARGET: '' })).not.toThrow()
  })
  it('M2 계획: 1-6은 전수(리포트 random.exhaustive와 같다)', () => {
    const def = LEVELS.find((l) => l.id === '1-6')!
    const p = m2Plans(def)
    expect(p.exhaustive).toBe(REP['1-6'].random.exhaustive)
    expect(p.plans.length).toBeGreaterThanOrEqual(REP['1-6'].random.n)
    expect(p.par).toBe(REP['1-6'].par)
  })
})
