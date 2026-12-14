/**
 * #263(D-1203-14) level:gate 보강 — 오답 검사 먼저: 등록 함정 원인 코드가 1종뿐인 판이 FAIL로 나오는가(원인 일치 거짓 양성 차단),
 * 2-8(v9 픽스처, 함정별 bad·bad-gate·bad-acid)은 갈려 있어 초록인가, 2-8 이하는 INFO(소급 없음)인가,
 * 첫 프레임 시각은 경고만 내고 판정(overall → exit)을 바꾸지 않는가.
 */
import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import rainCheck from '../../src/lib/spill/client/fixtures/rain-check-v9'
import { LEVELS } from '../../src/lib/spill/levels'
import type { LevelMetrics } from '../../src/lib/spill/difficulty/judge'
import { thumbPixels } from '../../src/ui-next/play/thumbPixels'
import { decoyCauseRuns } from './causes'
import { causeGateApplies, causeRows, decoyCauseCell, numbersTable, overall, renderRows, type CauseRun, type GateRow } from './lib'
import { darkShare, decodePng, largestBlob, lstar, visualRows } from './visual'

const asNew = { ...rainCheck, id: '2-9' } // 같은 지형·함정을 '2-9부터' 규칙으로 본다(레벨 목록과 무관)
/** 시뮬을 돌리는 테스트 — pnpm verify 병렬 부하에서 5초 기본값을 넘었다(로컬 단독 <1초) */
const SIM_MS = 60_000
const run = (label: string, tap: CauseRun['tap'], cause: CauseRun['cause'], counted = true): CauseRun => ({ label, plan: 'p', tap, counted, cleared: false, cause, text: null, illegal: 0 })

describe('등록 함정 원인 코드 ≥2종', () => {
  it('오답: 원인 1종짜리(2-8 지형에 T2 우물 함정만 등록 → 탭 없음·탭 0 둘 다 bad) → FAIL', () => {
    const runs = decoyCauseRuns({ ...asNew, decoys: [rainCheck.decoys![0]] })
    expect(runs.filter((r) => r.counted).map((r) => r.cause)).toEqual(['bad', 'bad'])
    const rows = causeRows('2-9', runs)
    expect(rows[0].verdict).toBe('FAIL')
    expect(rows[0].got).toMatch(/^1종 \(bad\)/)
    expect(overall(rows)).toBe('FAIL')
  }, SIM_MS)
  it('오답: #262 당시 2-9(무행동·탭만·함정 3개 전부 bad) 꼴 → FAIL — 참고 런(무행동·탭만)은 종류에 넣지 않는다', () => {
    const runs = [run('T1', 'none', 'bad'), run('T1', '0', 'bad'), run('T2', 'none', 'bad'), run('T2', '0', 'bad'), run('무행동', 'none', 'bad-gate', false), run('탭만', '0', 'acid-water', false)]
    expect(causeRows('2-9', runs)[0].verdict).toBe('FAIL')
  })
  it('2-9 원인 분화 뒤 꼴(탭 없음 bad · 탭 0 bad-pool) → PASS', () => {
    const runs = ['T1', 'T2', 'T3'].flatMap((l) => [run(l, 'none', 'bad'), run(l, '0', 'bad-pool')])
    expect(causeRows('2-9', runs)[0].verdict).toBe('PASS')
    expect(decoyCauseCell(runs)).toBe('T1 bad / bad-pool<br>T2 bad / bad-pool<br>T3 bad / bad-pool')
  })
  it('2-8(v9 픽스처) 6런은 bad·bad-gate·bad-acid로 갈린다(play/cause.test.ts #216 ③과 같은 값) — 2-9 규칙으로 봐도 PASS', () => {
    const runs = decoyCauseRuns(rainCheck)
    expect(runs.filter((r) => r.counted).map((r) => `${r.label}${r.tap}:${r.cause}`)).toEqual(['T1none:bad', 'T10:bad', 'T2none:bad-gate', 'T20:bad-acid', 'T3none:bad-gate', 'T30:bad-acid'])
    expect(runs.filter((r) => !r.counted).map((r) => r.label)).toEqual(['무행동', '탭만'])
    expect(causeRows('2-9', runs)[0].verdict).toBe('PASS')
    // 2-8 이하는 기록만(INFO) — 1종이어도 관문을 바꾸지 않는다
    expect(causeRows('2-8', runs)[0].verdict).toBe('INFO')
    expect(causeRows('2-8', runs.map((r) => ({ ...r, cause: 'bad' as const })))[0].verdict).toBe('INFO')
  }, SIM_MS)
  it('적용 범위: 2-9부터(2-10·3-1·형식 밖 id 포함), 2-8·1-10 이하는 아님', () => {
    expect(['2-9', '2-10', '2-11', '3-1', '9-9', 'x'].map(causeGateApplies)).toEqual([true, true, true, true, true, true])
    expect(['2-8', '2-1', '1-10', '1-1'].map(causeGateApplies)).toEqual([false, false, false, false])
  })
  it('등록 함정 0개·클리어 런은 종류에 안 든다 → FAIL(2-9부터)', () => {
    expect(causeRows('2-9', [run('무행동', 'none', 'bad', false)])[0].verdict).toBe('FAIL')
    const cleared = [run('T1', 'none', 'bad'), { ...run('T1', '0', null), cleared: true }]
    expect(causeRows('2-9', cleared)[0].verdict).toBe('FAIL')
  })
  it('탭 판이 아니면 탭 없음 런만 돈다', () => {
    const def = LEVELS.find((l) => l.id === '2-7')!
    const runs = decoyCauseRuns({ ...def, decoys: [def.dev!] })
    expect(runs.map((r) => r.tap)).toEqual(['none', 'none'])
  }, SIM_MS)
  it('수치 표에 함정별 원인 코드 열', () => {
    const t = numbersTable({ par: 2, shorter: { tried: 1, clears: 0, exhaustive: true, example: null }, random: { n: 1, clears: 0, exhaustive: true }, knower: null, decoys: [], neighbor: { n: 1, clears: 1 }, ablation: { n: 1, clears: 0 }, clusters: 1, order: 'n/a', threeStar: true, sims: 1 } as unknown as LevelMetrics, [run('T1', 'none', 'bad'), run('T1', '0', 'bad-gate')])
    expect(t).toContain('함정별 원인 코드(탭 없음/탭 0)')
    expect(t).toContain('T1 bad / bad-gate')
  })
})

describe('첫 프레임 시각 경고', () => {
  const img = (w: number, h: number, f: (i: number) => [number, number, number]) => {
    const rgb = new Uint8Array(w * h * 3)
    for (let i = 0; i < w * h; i++) rgb.set(f(i), i * 3)
    return { w, h, rgb }
  }
  it('L*: 검정 0, 흰색 100, 배경 #382823 < 20', () => {
    expect(lstar(0, 0, 0)).toBeCloseTo(0)
    expect(lstar(255, 255, 255)).toBeCloseTo(100, 1)
    expect(lstar(0x38, 0x28, 0x23)).toBeLessThan(20)
  })
  it('오답: 어두운 면 60%·빈 칸 한 덩어리 60% → 둘 다 경고, 그래도 판정은 PASS(exit 불변)', () => {
    const w = 10, h = 10
    const dark = img(w, h, (i) => (i < 60 ? [0x26, 0x1a, 0x19] : [200, 200, 200]))
    expect(darkShare(dark)).toBeCloseTo(0.6)
    const mat = Array.from({ length: w * h }, (_, i) => (i < 60 ? 0 : 1))
    const rows = visualRows(dark, { mat, w, h, empty: 0, dirt: 2 }, 't.png')
    expect(rows.map((r) => r.verdict)).toEqual(['WARN', 'WARN'])
    const pass: GateRow = { layer: 'x', item: 'y', need: '', got: '', verdict: 'PASS' }
    expect(overall([pass, ...rows])).toBe('PASS')
    expect(renderRows(rows)).toContain('**경고**')
  })
  it('기준 안(어두운 면 50%, 빈 칸이 25% 이하 조각들) → INFO', () => {
    const w = 10, h = 10
    const half = img(w, h, (i) => (i < 50 ? [0, 0, 0] : [255, 255, 255]))
    // 빈 칸 70%지만 세로 벽 3줄로 4조각(가장 큰 것 20%)
    const mat = Array.from({ length: w * h }, (_, i) => (i % 10 === 2 || i % 10 === 5 || i % 10 === 8 ? 1 : 0))
    expect(largestBlob(Uint8Array.from(mat, (m) => (m === 0 ? 1 : 0)), w, h)).toBe(20)
    expect(visualRows(half, { mat, w, h, empty: 0, dirt: 2 }, 't.png').map((r) => r.verdict)).toEqual(['INFO', 'INFO'])
  })
  it('PNG 해독: 썸네일(팔레트 PNG) = thumbPixels 그대로', () => {
    const def = LEVELS.find((l) => l.id === '2-7')!
    const got = decodePng(readFileSync(new URL('../../public/ui-next/levels/2-7.png', import.meta.url)))
    expect([got.w, got.h]).toEqual([160, 240])
    expect(Buffer.from(got.rgb).equals(Buffer.from(thumbPixels(def)))).toBe(true)
  })
  it('PNG 해독: RGB 필터 0~4', () => {
    const w = 3, rows = [[10, 20, 30, 40, 50, 60, 70, 80, 90], [15, 25, 35, 45, 55, 65, 75, 85, 95], [200, 1, 2, 3, 250, 5, 6, 7, 255], [9, 9, 9, 1, 2, 3, 100, 100, 100], [0, 255, 0, 255, 0, 255, 1, 2, 3]]
    const h = rows.length, ch = 3
    const paeth = (a: number, b: number, c: number) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
    const raw: number[] = []
    rows.forEach((r, y) => {
      raw.push(y)
      r.forEach((v, x) => {
        const a = x >= ch ? r[x - ch] : 0, b = y ? rows[y - 1][x] : 0, c = y && x >= ch ? rows[y - 1][x - ch] : 0
        const pred = [0, a, b, (a + b) >> 1, paeth(a, b, c)][y]
        raw.push((v - pred) & 0xff)
      })
    })
    const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); return Buffer.concat([l, Buffer.from(t, 'ascii'), d, Buffer.alloc(4)]) }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))])
    expect([...decodePng(png).rgb]).toEqual(rows.flat())
  })
})
