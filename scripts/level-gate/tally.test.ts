/**
 * #339(D-1210-02) — 새 후보 전용 `--fail-visual`과 `tally.mjs` 숫자 줄.
 * 기존 판정(플래그 없음)은 그대로이고, 새 후보 모드에서만 빈 칸 덩어리 >25%가 FAIL이다. 경계 25%는 통과다.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/lib/spill/levels'
import { candidateJsonl, candidateKey, gateM2, isNewCandidateId, m2Candidates, overall, selfCandidates, type GateRow, type M2Row } from './lib'
import { gridCheck, visualRows } from './visual'
import { formatTally, parseJsonl, tally } from './tally.mjs'

const ROOT = resolve(__dirname, '../..')
const TALLY = join(ROOT, 'scripts/level-gate/tally.mjs')

/** 10×10 격자, 왼쪽부터 빈 칸 n개가 한 덩어리(행 우선으로 채워 4-연결) */
const gridWithBlob = (n: number) => ({ mat: Array.from({ length: 100 }, (_, i) => (i < n ? 0 : 1)), w: 10, h: 10, empty: 0, dirt: 2 })
const blobRow = (rows: GateRow[]) => rows.find((r) => r.item === '빈 흙 최대 덩어리')!

describe('--fail-visual: 빈 칸 덩어리 >25%만 FAIL(새 후보 전용)', () => {
  it('경계: 정확히 25%는 통과, 25%+1칸은 탈락', () => {
    expect(gridCheck(gridWithBlob(25))).toEqual({ cells: 25, total: 100, pass: true })
    expect(gridCheck(gridWithBlob(26))).toEqual({ cells: 26, total: 100, pass: false })
    expect(blobRow(visualRows(null, gridWithBlob(25), 't.png', { failVisual: true })).verdict).toBe('PASS')
    expect(blobRow(visualRows(null, gridWithBlob(26), 't.png', { failVisual: true })).verdict).toBe('FAIL')
  })
  it('플래그 없음: 지금처럼 경고만(25% INFO, 26% WARN), overall은 FAIL이 되지 않는다', () => {
    expect(blobRow(visualRows(null, gridWithBlob(25), 't.png')).verdict).toBe('INFO')
    const warn = visualRows(null, gridWithBlob(26), 't.png')
    expect(blobRow(warn).verdict).toBe('WARN')
    expect(overall(warn)).toBe('PASS')
    expect(overall(visualRows(null, gridWithBlob(26), 't.png', { failVisual: true }))).toBe('FAIL')
  })
  it('L*<20 어두운 면적 행은 플래그와 무관하게 경고만', () => {
    const rgb = new Uint8Array(100 * 3) // 전부 검정 = 100% 어두움
    const rows = visualRows({ w: 10, h: 10, rgb }, gridWithBlob(0), 't.png', { failVisual: true })
    expect(rows[0].verdict).toBe('WARN')
  })
})

describe('후보 기록(JSONL kind=candidate)', () => {
  const def = LEVELS.find((l) => l.id === '2-7')!
  it('candidateKey: salt·id·이름·dev·par·tier만 다른 정의는 같은 후보, 지형·재료가 다르면 다른 후보', () => {
    expect(candidateKey({ ...def, salt: 1 })).toBe(candidateKey({ ...def, salt: 99 }))
    expect(candidateKey({ ...def, id: '9-9', name: 'other', dev: [], par: { moves: 9, secs: 9 }, tier: 'mid', hint: 'h' } as typeof def)).toBe(candidateKey(def))
    expect(candidateKey({ ...def, map: 'x' + def.map })).not.toBe(candidateKey(def))
    expect(candidateKey({ ...def, legend: { ...def.legend, '?': 'stone' } })).not.toBe(candidateKey(def))
  })
  it('라이브 17판은 새 후보가 아니다', () => {
    expect(['1-1', '1-10', '2-1', '2-7'].map(isNewCandidateId)).toEqual([false, false, false, false])
    expect(isNewCandidateId('2-11')).toBe(true)
  })
  it('selfCandidates: --fail-visual이고 새 id일 때만 후보 하나(관문 M2 포함), 플래그 없음·라이브 판은 0', () => {
    const g = { cells: 1, total: 4, pass: true }
    const fresh = { ...def, id: '2-11' }
    expect(selfCandidates(fresh, true, g)).toEqual([{ key: candidateKey(def), grid: g }])
    expect(selfCandidates(fresh, true, g, { n: 100, clears: 3 })).toEqual([{ key: candidateKey(def), grid: g, m2: { salts: 1, pass: 1 } }])
    expect(selfCandidates(fresh, false, g)).toEqual([])
    expect(selfCandidates(def, true, g)).toEqual([])
  })
  it('gateM2: 관문이 잰 현재 salt M2 — 5% 경계는 통과, 표본 0은 통과 아님', () => {
    expect(gateM2({ n: 100, clears: 5 })).toEqual({ salts: 1, pass: 1 })
    expect(gateM2({ n: 100, clears: 6 })).toEqual({ salts: 1, pass: 0 })
    expect(gateM2({ n: 0, clears: 0 })).toEqual({ salts: 1, pass: 0 })
  })
  it('m2Candidates: 변형마다 한 기록, 통과 salt 수 = dev 클리어 그리고 ≤5%', () => {
    const row = (variant: string, salt: number, clears: number, devClears = true): M2Row => ({ variant, salt, par: 2, devClears, n: 100, clears, exhaustive: false, secs: 1 })
    const rows = [row('base', 0, 0), row('a #1', 0, 5), row('a #1', 1, 6), row('b #2', 0, 0, false), row('b #2', 1, 50)]
    const g = (pass: boolean) => ({ cells: 1, total: 4, pass })
    const got = m2Candidates(rows, { 'a #1': { key: 'k1', grid: g(true) }, 'b #2': { key: 'k2', grid: g(true) }, 'c #3': { key: 'k3', grid: g(false) } })
    expect(got).toEqual([
      { key: 'k1', grid: g(true), m2: { salts: 2, pass: 1 } },
      { key: 'k2', grid: g(true), m2: { salts: 2, pass: 0 } }, // dev 클리어 실패 salt는 0%여도 통과 아님
      { key: 'k3', grid: g(false), m2: { salts: 0, pass: 0 } }, // 격자 탈락으로 M2를 건너뛴 변형도 후보다
    ])
  })
  it('candidateJsonl: 한 줄, 메타 + round(있을 때만)', () => {
    const meta = { id: '2-7', cmd: 'm2', commit: 'abc', at: 't' }
    const a = JSON.parse(candidateJsonl(meta, { key: 'k', grid: { cells: 1, total: 4, pass: true } }, 'p1-r2'))
    expect(a).toEqual({ kind: 'candidate', ...meta, key: 'k', grid: { cells: 1, total: 4, pass: true }, round: 'p1-r2' })
    expect(JSON.parse(candidateJsonl(meta, { key: 'k', grid: { cells: 1, total: 4, pass: true } }))).not.toHaveProperty('round')
  })
})

describe('tally — 후보 n · 격자 통과 n · M2 통과 n · r 회차', () => {
  const cand = (key: string, gridPass: boolean, m2pass?: number, round?: string) =>
    JSON.stringify({ kind: 'candidate', id: 'x', cmd: 'm2', commit: 'c', at: 't', key, grid: { cells: 1, total: 4, pass: gridPass }, ...(m2pass === undefined ? {} : { m2: { salts: 4, pass: m2pass } }), ...(round ? { round } : {}) })

  it('빈 입력은 0 줄', () => {
    expect(formatTally(tally(parseJsonl('')))).toBe('후보 0 · 격자 통과 0 · M2 통과 0 · r 회차 0')
    expect(formatTally(tally([]))).toBe('후보 0 · 격자 통과 0 · M2 통과 0 · r 회차 0')
  })
  it('행·summary 줄은 세지 않는다(기존 --out 기록은 후보가 아니다)', () => {
    const lines = [JSON.stringify({ kind: 'row', id: '2-7', verdict: 'WARN' }), JSON.stringify({ kind: 'summary', id: '2-7', verdict: 'PASS' })].join('\n')
    expect(tally(parseJsonl(lines))).toEqual({ candidates: 0, grid: 0, m2: 0, rounds: 0 })
  })
  it('같은 후보(key)는 한 번만, 격자 탈락 후보는 M2를 통과해도 M2 통과에 넣지 않는다(깔때기)', () => {
    const text = [
      cand('k1', true, 1, 'p1-r1'),
      cand('k1', true, 0, 'p1-r1'), // 같은 후보 재측정 — 한 번이라도 통과 salt가 있으면 통과
      cand('k2', false, 3, 'p1-r2'), // 격자 탈락
      cand('k3', true, 0),
      cand('k4', true), // causes/gate 기록 — M2 측정 없음
    ].join('\n')
    expect(tally(parseJsonl(text))).toEqual({ candidates: 4, grid: 3, m2: 1, rounds: 2 })
    expect(formatTally(tally(parseJsonl(text)))).toBe('후보 4 · 격자 통과 3 · M2 통과 1 · r 회차 2')
  })
  it('격자는 한 기록이라도 통과면 통과(같은 지형이면 결정적이라 갈리지 않는다)', () => {
    expect(tally(parseJsonl([cand('k', false), cand('k', true)].join('\n'))).grid).toBe(1)
  })
  it('깨진 줄은 줄 번호와 함께 실패한다(조용히 건너뛰지 않음)', () => {
    expect(() => parseJsonl(`${cand('k', true)}\n{oops`)).toThrow(/2번째 줄/)
  })
  it('CLI: 빈 파일 → 0 줄 exit 0, 여러 파일을 합친다, 판 이름·key·꼬리표를 찍지 않는다', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tally-'))
    const empty = join(dir, 'e.jsonl')
    const a = join(dir, 'a.jsonl')
    const b = join(dir, 'b.jsonl')
    writeFileSync(empty, '')
    writeFileSync(a, cand('secret-key-1', true, 2, 'secret-round') + '\n')
    writeFileSync(b, cand('secret-key-2', false, 0) + '\n')
    const run = (...f: string[]) => spawnSync(process.execPath, [TALLY, ...f], { encoding: 'utf8' })
    const e = run(empty)
    expect([e.status, e.stdout.trim()]).toEqual([0, '후보 0 · 격자 통과 0 · M2 통과 0 · r 회차 0'])
    const ab = run(a, b, empty)
    expect([ab.status, ab.stdout.trim()]).toEqual([0, '후보 2 · 격자 통과 1 · M2 통과 1 · r 회차 1'])
    expect(ab.stdout + ab.stderr).not.toMatch(/secret|2-7|"x"/)
    expect(run().status).toBe(1) // 파일 없이 부르면 사용법
    expect(run(join(dir, 'none.jsonl')).status).toBe(1)
  })
})

describe('라이브 판: 플래그 없으면 그대로, --fail-visual은 판정만 새 후보 모드(후보 줄은 0)', () => {
  const cli = (id: string, extra: string[]) => spawnSync('npx', ['tsx', join(ROOT, 'scripts/level-gate/gate.mts'), 'causes', id, ...extra], { cwd: ROOT, encoding: 'utf8' })
  it('2-1(빈 칸 65.9%): 플래그 없음 exit 0·경고, --fail-visual exit 1·FAIL / 2-7(6.8%)은 --fail-visual에서도 exit 0', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gate-fv-'))
    const out = join(dir, 'r.jsonl')
    const plain = cli('2-1', [])
    expect(plain.status).toBe(0)
    expect(plain.stdout).toMatch(/빈 흙 최대 덩어리.*\*\*경고\*\*/)
    const fv = cli('2-1', ['--fail-visual', '--round', 'p9-r1', '--out', out])
    expect(fv.status).toBe(1)
    expect(fv.stdout).toMatch(/빈 흙 최대 덩어리.*\*\*FAIL\*\*/)
    expect(fv.stdout).toMatch(/함정 원인·첫 프레임 — 2-1 .*\*\*FAIL\*\*/)
    const ok = cli('2-7', ['--fail-visual', '--out', out])
    expect(ok.status).toBe(0)
    expect(ok.stdout).toMatch(/빈 흙 최대 덩어리.*\| PASS \|/)
    // 라이브 판은 후보가 아니다 — 숫자 줄은 0 그대로
    const lines = readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
    expect(lines.filter((l) => l.kind === 'candidate')).toHaveLength(0)
    expect(lines.filter((l) => l.kind === 'summary').map((l) => l.verdict)).toEqual(['FAIL', 'PASS'])
    const t = spawnSync(process.execPath, [TALLY, out], { encoding: 'utf8' })
    expect(t.stdout.trim()).toBe('후보 0 · 격자 통과 0 · M2 통과 0 · r 회차 0')
  }, 120_000)
})
