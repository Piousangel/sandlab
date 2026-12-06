/**
 * #281(D-1204-06) level:gate 결과 보관(--out *.jsonl) + 정답 이웃 칸 대각 누수 기록 지표(D-1204-03 O3 ③).
 * 오답 검사 먼저: 대각 틈이 있는 픽스처에서 누수 지표 >0이고, 같은 지형에서 틈만 막으면 0인가.
 * 지표는 INFO라 판정(overall → exit)을 바꾸지 않는가. 라이브 판으로 JSONL = 표 수치인가.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defineLevel, type LevelDef } from '../../src/lib/spill/level/define'
import { parseLevel } from '../../src/lib/spill/level/parse'
import { W1_LEGEND, frame } from '../../src/lib/spill/levels/draw'
import { LEVELS } from '../../src/lib/spill/levels'
import { M } from '../../src/lib/spill/sim/materials'
import { diagonalLeaks, leakSummary, neighborLeakRuns, runWithLeak, type LeakRun } from './leak'
import { leakRows, overall, renderRows, splitOut, toJsonl, type GateRow } from './lib'

const SIM_MS = 60_000
const ROOT = resolve(__dirname, '../..')

/** 물 블록 아래 두 타일 두께 바닥. 위 구멍(20,20)과 아래 구멍(21,21)이 모서리만 맞댄다(pinch) — 아래는 해골 냄비 */
const fixture = (pinch: boolean): LevelDef => defineLevel({
  id: 'x-leak', v: 1, world: 9, name: 'Leak Fixture', salt: 1, legend: W1_LEGEND,
  map: frame((c) => {
    c.tile(1, 20, 38, 2, '#')
    c.tile(10, 10, 20, 10, 'w')
    c.tile(20, 20, 1, 1, '.')
    if (pinch) c.tile(21, 21, 1, 1, '.')
    c.tile(1, 40, 38, 1, '#')
  }),
  targets: [{ id: 'pot', kind: 'fill', rect: [2, 52, 4, 4], mat: 'water', need: 300 }, { id: 'skull', kind: 'bad', rect: [10, 36, 20, 4], mat: 'water', need: 16 }],
  verbs: { dig: { maxLen: 4 } }, legalTiles: 'auto',
})

describe('대각 누수 셀 판별(순수 함수)', () => {
  const { empty: E, wall: X, water: Wt, ice: I } = M
  it('오답: 물이 고체 두 칸 모서리 틈으로 대각 이동 → 1셀', () => {
    const prev = [Wt, X, E, I, E, E, E, E, E]
    const cur = [E, X, E, I, Wt, E, E, E, E]
    expect(diagonalLeaks(prev, cur, 3, 3)).toEqual([4])
  })
  it('직교 칸 하나가 비어 있으면 틈이 아니다 → 0', () => {
    expect(diagonalLeaks([Wt, E, E, I, E, E, E, E, E], [E, E, E, I, Wt, E, E, E, E], 3, 3)).toEqual([])
  })
  it('직교 이웃에서 흘러든 것은 세지 않는다 → 0', () => {
    expect(diagonalLeaks([Wt, X, E, I, E, Wt, E, E, E], [E, X, E, I, Wt, Wt, E, E, E], 3, 3)).toEqual([])
  })
  it('원래 물이던 칸·물 아닌 재료는 세지 않는다', () => {
    expect(diagonalLeaks([Wt, X, E, I, Wt, E, E, E, E], [E, X, E, I, Wt, E, E, E, E], 3, 3)).toEqual([])
    expect(diagonalLeaks([M.sand, X, E, I, E, E, E, E, E], [E, X, E, I, M.sand, E, E, E, E], 3, 3)).toEqual([])
  })
})

describe('시뮬 픽스처 — 대각 틈', () => {
  it('오답: 틈 있음 → 누수 셀 >0, 해골 냄비로 실패', () => {
    const r = runWithLeak(parseLevel(fixture(true)), [])
    expect(r.legal).toBe(true)
    expect(r.cleared).toBe(false)
    expect(r.reason).toBe('bad')
    expect(r.leakCells).toBeGreaterThan(0)
    expect(r.firstLeakTick).not.toBeNull()
  }, SIM_MS)
  it('같은 지형에서 아래 구멍만 막으면 → 누수 0', () => {
    const r = runWithLeak(parseLevel(fixture(false)), [])
    expect(r.leakCells).toBe(0)
    expect(r.firstLeakTick).toBeNull()
  }, SIM_MS)
})

describe('기록 지표 행 — INFO, 판정 불변', () => {
  const lr = (over: Partial<LeakRun>): LeakRun => ({ plan: 'p', legal: true, cleared: true, reason: null, leakCells: 0, firstLeakTick: null, ticks: 1, ...over })
  it('오답: 이웃 4개 중 누수 실패 2 → 2/4 = 50.0%, 그래도 INFO·overall PASS', () => {
    const s = leakSummary({ dev: lr({}), neighbors: [lr({ cleared: false, reason: 'bad', leakCells: 5, firstLeakTick: 30 }), lr({ cleared: false, reason: 'bad', leakCells: 2, firstLeakTick: 12 }), lr({ cleared: false, reason: 'stalled' }), lr({ leakCells: 1, firstLeakTick: 40 })] })
    expect(s).toMatchObject({ n: 4, fails: 3, leakFails: 2, leakFailRate: 0.5, leakRuns: 3, leakCells: 8, firstLeakTick: 12 })
    const rows = leakRows(s)
    expect(rows.map((r) => r.verdict)).toEqual(['INFO'])
    expect(rows[0].got).toMatch(/^2\/4 = 50\.0% \(이웃 실패 3, 누수 런 3, 누수 셀 8, 첫 누수 틱 12;/)
    const pass: GateRow = { layer: 'x', item: 'y', need: '', got: '', verdict: 'PASS' }
    expect(overall([pass, ...rows])).toBe('PASS')
  })
  it('이웃 0개 → 0/0, 비율 0', () => {
    expect(leakSummary({ dev: lr({}), neighbors: [] })).toMatchObject({ n: 0, leakFailRate: 0, firstLeakTick: null })
  })
  it('라이브 판 이웃 분모·클리어 = difficulty.json neighbor (measure.ts와 같은 계획·순서)', () => {
    const rep = JSON.parse(readFileSync(join(ROOT, 'src/lib/spill/levels/difficulty.json'), 'utf8')) as { levels: Record<string, { neighbor: { n: number; clears: number } }> }
    for (const id of ['2-1', '2-7']) {
      const s = leakSummary(neighborLeakRuns(LEVELS.find((l) => l.id === id)!))
      expect({ n: s.n, clears: s.n - s.fails }).toEqual(rep.levels[id].neighbor)
    }
    // 2-1은 정답 이웃에서 대각 누수가 있다(클리어는 됨) — 지표가 실제 판에서 0만 내지 않는다
    expect(leakSummary(neighborLeakRuns(LEVELS.find((l) => l.id === '2-1')!)).leakRuns).toBeGreaterThan(0)
  }, SIM_MS)
})

describe('--out 결과 보관', () => {
  it('splitOut: .jsonl이면 보관 파일, 아니면 기존 빌드 폴더', () => {
    expect(splitOut('r/2-7.jsonl')).toEqual({ jsonl: 'r/2-7.jsonl' })
    expect(splitOut('out')).toEqual({ buildDir: 'out' })
    expect(splitOut(undefined)).toEqual({})
  })
  it('toJsonl: 행마다 한 줄 + summary 한 줄, 값이 행 그대로', () => {
    const rows: GateRow[] = [{ layer: 'a', item: 'b', need: 'c', got: '1/2 = 50.0%', verdict: 'FAIL' }, { layer: 'a', item: 'd', need: 'e', got: 'x|y', verdict: 'INFO' }]
    const lines = toJsonl({ id: '2-7', cmd: 'gate', commit: 'abc', at: 't' }, rows, { machine: 'FAIL' }).trim().split('\n').map((l) => JSON.parse(l))
    expect(lines).toHaveLength(3)
    expect(lines.slice(0, 2).map((l) => [l.kind, l.id, l.item, l.got, l.verdict])).toEqual([['row', '2-7', 'b', '1/2 = 50.0%', 'FAIL'], ['row', '2-7', 'd', 'x|y', 'INFO']])
    expect(lines[2]).toMatchObject({ kind: 'summary', rows: 2, machine: 'FAIL' })
  })
  it('라이브 2-7 `causes --out x.jsonl`: JSONL 행 = 마크다운 표 행, 덧붙이기, exit은 --out 없을 때와 같다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gate-out-'))
    const out = join(dir, 'r.jsonl')
    const md = join(dir, 'r.md')
    const cli = (extra: string[]) => spawnSync('npx', ['tsx', join(ROOT, 'scripts/level-gate/gate.mts'), 'causes', '2-7', ...extra], { cwd: ROOT, encoding: 'utf8' })
    const plain = cli([])
    const a = cli(['--out', out, '--md', md])
    cli(['--out', out])
    expect(a.status).toBe(plain.status)
    expect(a.stdout).toBe(plain.stdout.replace(/· 커밋/, `--out ${out} --md ${md} · 커밋`))
    const lines = readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
    const rows = lines.filter((l) => l.kind === 'row')
    const sums = lines.filter((l) => l.kind === 'summary')
    expect(sums).toHaveLength(2) // 두 번 돌려 덧붙였다
    expect(rows.length).toBe(sums[0].rows * 2)
    const first = rows.slice(0, sums[0].rows) as GateRow[]
    expect(readFileSync(md, 'utf8')).toContain(renderRows(first))
    const leak = first.find((r) => r.item === '정답 이웃 칸 대각 누수 실패율')!
    expect(leak.verdict).toBe('INFO')
    expect(leak.got).toBe(leakRows(sums[0].leak)[0].got)
    expect(sums[0]).toMatchObject({ id: '2-7', cmd: 'causes', verdict: overall(first) })
  }, 120_000)
})
