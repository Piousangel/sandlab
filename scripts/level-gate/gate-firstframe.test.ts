/**
 * #351(D-1210-06) 새 후보 종이 탈락 ③ — 첫 프레임 L*·재료 쌍·배경 대비 경고 행.
 * 오답 검사 먼저: 경계(ΔE00 20, 휘도비 1.3, 대비 3:1)가 갈리는가, 경고가 FAIL·exit로 새지 않는가, 변형이 없으면 새 행 0인가.
 * CLI 경로(변형 있음/없음)는 gate-sweep.test.ts의 causes --variants CLI 테스트가 같이 본다.
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/lib/spill/levels'
import { M } from '../../src/lib/spill/sim/materials'
import { brightestBackground, firstFrameRows, pairWarn, touchingPairs, variantFirstFrameRows, wcagContrast } from './firstframe'
import { overall } from './lib'

const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
/** 격자 w×h를 한 색으로 칠한 시작 픽셀(빈 칸만 bg, 나머지는 fg) */
const paint = (mat: number[], bg: string, fg = '#FFFFFF') => Uint8Array.from(mat.flatMap((m) => hexRgb(m === 0 ? bg : fg)))

describe('재료 쌍 경계 — ΔE00 <20 그리고 휘도비 <1.3일 때만 경고', () => {
  it('오답: 둘 다 미달(회색 #808080·#8A8A8A, ΔE 3.7·휘도비 1.08)이면 경고', () => {
    const p = pairWarn('#808080', '#8A8A8A')
    expect(p.de).toBeLessThan(20)
    expect(p.luma).toBeLessThan(1.3)
    expect(p.warn).toBe(true)
  })
  it('ΔE00 ≥20이면 휘도비가 1.14여도 통과(#808080·#5A9AE0)', () => {
    const p = pairWarn('#808080', '#5A9AE0')
    expect(p.de).toBeGreaterThanOrEqual(20)
    expect(p.luma).toBeLessThan(1.3)
    expect(p.warn).toBe(false)
  })
  it('휘도비 ≥1.3이면 ΔE00이 13이어도 통과(#808080·#A8A8A8 = 168/128 = 1.3125)', () => {
    const p = pairWarn('#808080', '#A8A8A8')
    expect(p.de).toBeLessThan(20)
    expect(p.luma).toBeCloseTo(1.3125, 4)
    expect(p.warn).toBe(false)
  })
})

describe('배경 대비 경계 3:1 (WCAG)', () => {
  it('기준값: 흑·백 21, #949494/흰 3.03(통과), #959595/흰 2.995(미달)', () => {
    expect(wcagContrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(wcagContrast('#949494', '#FFFFFF')).toBeGreaterThanOrEqual(3)
    expect(wcagContrast('#959595', '#FFFFFF')).toBeLessThan(3)
  })
  it('배경은 3×3 이웃이 모두 빈 칸인 칸 중 가장 밝은 픽셀, 재료 옆(번짐)·skip 칸은 뺀다', () => {
    const mat = [M.wall, 0, 0, 0, 0]
    const rgb = Uint8Array.from(['#000000', '#FFFFFF', '#303030', '#101010', '#505050'].flatMap(hexRgb))
    expect(brightestBackground({ mat, w: 5, h: 1, rgb })).toBe('#505050') // #FFFFFF는 wall 옆이라 빠진다
    expect(brightestBackground({ mat, w: 5, h: 1, rgb, skip: (i) => i === 4 })).toBe('#303030')
  })
})

describe('맞닿은 쌍 — 4-이웃, 서로 다른 비기체 재료만', () => {
  it('빈 칸·기체(증기)와의 경계는 쌍이 아니다, 대각은 맞닿음이 아니다', () => {
    // 3×2: wall stone | steam / empty water ice
    const mat = [M.wall, M.stone, M.steam, M.empty, M.water, M.ice]
    const pairs = [...touchingPairs(mat, 3, 2).keys()].sort()
    expect(pairs).toEqual([`${M.wall}-${M.stone}`, `${M.stone}-${M.water}`, `${Math.min(M.water, M.ice)}-${Math.max(M.water, M.ice)}`].sort())
    expect(pairs).not.toContain(`${Math.min(M.wall, M.water)}-${Math.max(M.wall, M.water)}`) // 대각
  })
})

describe('경고 행 — WARN·INFO만, 판정·exit 불변', () => {
  // 8×1: wall stone wall stone wall stone empty empty — wall(#6A7690)·stone(#79808C)은 ΔE 6.8·휘도비 1.09로 미달 쌍.
  // 시작 픽셀은 재료 칸을 근흑(#05050A)으로 칠해 L*<20 = 6/8 = 75% > 55%. 배경 표본은 마지막 칸 하나(#5A6070)
  const mat = [M.wall, M.stone, M.wall, M.stone, M.wall, M.stone, 0, 0]
  it('오답: 미달 쌍·어두운 면적·낮은 배경 대비가 모두 WARN으로 나오고 overall은 PASS', () => {
    const rows = firstFrameRows('#1', { mat, w: 8, h: 1, rgb: paint(mat, '#5A6070', '#05050A') })
    expect(rows.find((r) => r.item === '#1 L*<20 면적')).toMatchObject({ verdict: 'WARN', got: '75.0%' })
    expect(rows.find((r) => r.item === '#1 맞닿은 쌍 wall·stone')).toMatchObject({ verdict: 'WARN' })
    expect(rows.filter((r) => r.item.startsWith('#1 배경 대비 ')).map((r) => r.verdict)).toEqual(['WARN', 'WARN'])
    expect(rows.every((r) => r.verdict === 'WARN' || r.verdict === 'INFO')).toBe(true)
    expect(overall(rows)).toBe('PASS')
  })
  it('배경 대비 행 경계: wall(#6A7690) / 배경 #303030 = 2.8:1이면 WARN, #202020 = 3.4:1이면 INFO', () => {
    const one = [M.wall, 0, 0] // 표본은 wall에서 두 칸 떨어진 마지막 칸
    expect(wcagContrast('#6A7690', '#303030')).toBeGreaterThan(2.5)
    expect(wcagContrast('#6A7690', '#303030')).toBeLessThan(3)
    expect(wcagContrast('#6A7690', '#202020')).toBeGreaterThanOrEqual(3)
    const low = firstFrameRows('#3', { mat: one, w: 3, h: 1, rgb: paint(one, '#303030') })
    expect(low.find((r) => r.item === '#3 배경 대비 wall')?.verdict).toBe('WARN')
    const ok = firstFrameRows('#3', { mat: one, w: 3, h: 1, rgb: paint(one, '#202020') })
    expect(ok.find((r) => r.item === '#3 배경 대비')).toMatchObject({ verdict: 'INFO', got: expect.stringContaining('미달 0/1종') })
  })
  it('미달이 없으면 쌍·배경 각 INFO 1행(0/n)', () => {
    const ok = [M.wall, M.dirt, 0, 0]
    const rows = firstFrameRows('#2', { mat: ok, w: 2, h: 2, rgb: paint(ok, '#000000', '#FFFFFF') })
    expect(rows.map((r) => [r.item, r.verdict])).toEqual([
      ['#2 L*<20 면적', 'INFO'],
      ['#2 맞닿은 쌍', 'INFO'],
      ['#2 배경 대비', 'INFO'],
    ])
    expect(rows[1].got).toBe('미달 0/1쌍')
  })
  it('공개 W1 판(1-3)을 변형으로 넣으면 행이 나오고 판 이름은 안 나온다', () => {
    const def = LEVELS.find((l) => l.id === '1-3')!
    const rows = variantFirstFrameRows('#1', def)
    expect(rows[0].item).toBe('#1 L*<20 면적')
    expect(JSON.stringify(rows)).not.toContain(def.name)
    expect(overall(rows)).toBe('PASS')
  })
})
