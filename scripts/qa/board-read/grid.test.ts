/**
 * 보드 판독 셀 격자(#337) — 결정성(같은 입력 2회 = 같은 해시·같은 지표)과 장면 불변식. 공개 판만.
 * 실제 수치는 로그로 남긴다(기준선은 PR 본문·#297). 시뮬을 수백 틱 돌리므로 시간 한도를 넉넉히 둔다.
 */
import { describe, expect, it } from 'vitest'
import { M } from '../../../src/lib/spill/sim/materials'
import { LEFT_PLUG_ONLY, devMoves, failGrid, traceCells, fallingCells, gridReport, levelDef, readyCells, readyGrid, runGrid, waterInRect, type LevelId } from './grid'

const T = 120_000

describe('보드 판독 셀 격자 — 결정성', () => {
  it('같은 입력 2회 → 해시·지표 일치(전 장면)', () => {
    const a = gridReport(), b = gridReport()
    expect(b).toEqual(a)
    for (const [k, v] of Object.entries(a)) console.log(`[#337 grid] ${k} ${JSON.stringify(v)}`)
  }, T)
  it('다른 입력이면 해시가 다르다(해시가 격자를 본다)', () => {
    expect(runGrid('1-3', devMoves('1-3'), 192).hash).not.toBe(runGrid('1-3', [], 192).hash)
    expect(runGrid('1-3', devMoves('1-3'), 191).hash).not.toBe(runGrid('1-3', devMoves('1-3'), 192).hash)
  }, T)
})

describe('보드 판독 셀 격자 — 장면 불변식', () => {
  it('공개 판 목록 밖은 거부', () => {
    expect(() => levelDef('9-9' as LevelId)).toThrow()
  })
  it('1-3 준비: 빈 칸 + 흙 + 나머지 = 1, 흙은 마개 타일 합(16타일 = 256셀)', () => {
    const r = readyGrid('1-3')
    const c = readyCells(r.mat)
    expect(c.dirtCellShare).toBeCloseTo(256 / r.mat.length, 9)
    expect(c.emptyCellShare).toBeGreaterThan(0)
    expect(c.emptyCellShare + c.dirtCellShare).toBeLessThanOrEqual(1)
  })
  it('1-3 Run 틱 192: 떨어지는 셀 ≤ 물 셀, 성분 ≤ 셀, 외톨이 ≤ 성분', () => {
    const g = runGrid('1-3', devMoves('1-3'), 192)
    expect(g.tick).toBe(192)
    const f = fallingCells(g.mat)
    const water = g.mat.reduce((n, v) => n + (v === M.water ? 1 : 0), 0)
    expect(f.fallCells).toBeGreaterThan(0)
    expect(f.fallCells).toBeLessThanOrEqual(water)
    expect(f.fallComps).toBeLessThanOrEqual(f.fallCells)
    expect(f.fallSmall).toBeLessThanOrEqual(f.fallComps)
  }, T)
  it('1-3 왼쪽 마개만 → 실패, 흔적 셀 = 경로 ∩ 준비·끝 빈 칸(비어 있지 않음, 마개·고인 물 제외)', () => {
    const r = readyGrid('1-3')
    const f = failGrid('1-3', LEFT_PLUG_ONLY)
    const t = traceCells(f.path, r.mat, f.mat)
    let n = 0
    for (let i = 0; i < t.length; i++) if (t[i]) { n++; expect(f.path[i]).toBe(1); expect(r.mat[i]).toBe(M.empty); expect(f.mat[i]).toBe(M.empty) }
    expect(n).toBeGreaterThan(100)
    expect(f.hazards).toHaveLength(0)
  }, T)
  it('2-5 수 없이 Run → 실패, 위험 상자 1개, 실패 순간 상자 안 물 > 0, 경로가 상자 위에 닿는다', () => {
    const f = failGrid('2-5', [])
    expect(f.hazards).toHaveLength(1)
    const h = f.hazards[0]
    expect(waterInRect(f.mat, h)).toBeGreaterThan(0)
    let above = 0
    for (let x = h.x0; x < h.x1; x++) for (let y = Math.max(0, h.y0 - 8); y < h.y0; y++) above += f.path[y * 160 + x]
    expect(above).toBeGreaterThan(0)
  }, T)
})
