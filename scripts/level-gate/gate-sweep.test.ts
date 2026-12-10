/**
 * #350(D-1210-06) 새 후보 종이 탈락 ①② — causes salt 스윕과 첫 직관 수(C1) 칸.
 * 오답 검사 먼저: 경계(16/16 대 15/16, 최빈 15/16 대 14/16, 원인 1종 대 2종, C1 원인 같음 대 다름)가 갈리는가.
 * 픽스처는 합성 런과 공개 W1 판(1-3)에 합성 함정을 얹은 것뿐이다. 플래그 없는 기존 causes 판정은 gate-cause·tally 테스트가 지킨다.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ActionTuple, LevelDef } from '../../src/lib/spill/level/define'
import { LEVELS } from '../../src/lib/spill/levels'
import { sweepCauseRuns } from './causes'
import { c1Sweep, candidateJsonl, causeSweep, sweepPrint, sweepRows, trapModes, type CauseRun, type SaltCauseRuns } from './lib'
import { c1Pass, causePass, formatTally, modeNeed, parseJsonl, tally } from './tally.mjs'

const ROOT = resolve(__dirname, '../..')
const SIM_MS = 120_000
const run = (label: string, tap: CauseRun['tap'], cause: string | null, extra: Partial<CauseRun> = {}): CauseRun => ({ label, plan: 'p', tap, counted: true, cleared: false, cause, text: null, illegal: 0, ...extra })
/** salt n개 — f(i)가 그 salt의 등록 함정 런 */
const sweep = (n: number, f: (i: number) => CauseRun[], c1?: { label: string; runs: (i: number) => CauseRun[] }): SaltCauseRuns[] =>
  Array.from({ length: n }, (_, i) => {
    const runs = f(i)
    return { salt: i, runs, c1: c1 ? c1.runs(i).length ? c1.runs(i) : runs.filter((r) => r.label === c1.label) : null, c1Label: c1?.label ?? null }
  })
/** 탭 없음 bad · 탭 0 bad-pool(2종) */
const twoKinds = () => [run('T1', 'none', 'bad'), run('T1', '0', 'bad-pool')]

describe('종이 ① 원인 ≥2종 salt 16/16 · 함정마다 최빈 ≥15/16', () => {
  it('경계: 16/16 salt가 2종이면 PASS, 한 salt만 1종이어도(15/16) FAIL', () => {
    const all = sweep(16, twoKinds)
    expect(causeSweep(all)).toEqual({ salts: 16, pass: 16, mode: 16 })
    expect(causePass(causeSweep(all))).toBe(true)
    const one = sweep(16, (i) => (i === 7 ? [run('T1', 'none', 'bad'), run('T1', '0', 'bad')] : twoKinds()))
    expect(causeSweep(one)).toEqual({ salts: 16, pass: 15, mode: 15 })
    expect(causePass(causeSweep(one))).toBe(false)
  })
  it('원인 1종 대 2종: 함정이 여럿이어도 원인이 하나면 0/16', () => {
    const same = sweep(16, () => [run('T1', 'none', 'bad'), run('T2', 'none', 'bad')])
    expect(causeSweep(same).pass).toBe(0)
    expect(causePass(causeSweep(same))).toBe(false)
    const two = sweep(16, () => [run('T1', 'none', 'bad'), run('T2', 'none', 'dry')])
    expect(causePass(causeSweep(two))).toBe(true)
  })
  it('경계: 함정 하나의 최빈 원인 15/16은 PASS, 14/16은 FAIL(그 salt들도 2종이어도)', () => {
    const flip = (k: number) => sweep(16, (i) => [run('T1', 'none', 'bad'), run('T1', '0', i < k ? 'acid-water' : 'bad-pool')])
    expect(causeSweep(flip(1))).toEqual({ salts: 16, pass: 16, mode: 15 })
    expect(causePass(causeSweep(flip(1)))).toBe(true)
    expect(causeSweep(flip(2))).toEqual({ salts: 16, pass: 16, mode: 14 })
    expect(causePass(causeSweep(flip(2)))).toBe(false)
  })
  it('최빈은 함정 × 탭 런마다 따로 센다 — 가장 흔들리는 런이 기준', () => {
    const per = sweep(16, (i) => [run('T1', 'none', 'bad'), run('T1', '0', i < 3 ? 'dry' : 'bad-pool'), run('T2', 'none', 'dry')])
    expect(trapModes(per)).toEqual([{ key: 'T1', cause: 'bad', n: 16 }, { key: 'T1+탭0', cause: 'bad-pool', n: 13 }, { key: 'T2', cause: 'dry', n: 16 }])
    expect(causeSweep(per).mode).toBe(13)
  })
  it('클리어·끝나지 않음은 원인이 아니다: 최빈에서 빠지고 종류에도 안 든다', () => {
    const per = sweep(16, (i) => [run('T1', 'none', 'bad'), i < 2 ? run('T1', '0', null, { cleared: true }) : run('T1', '0', 'bad-pool')])
    expect(causeSweep(per)).toEqual({ salts: 16, pass: 14, mode: 14 })
    const never = sweep(16, () => [run('T1', 'none', 'bad'), run('T1', '0', null)])
    expect(causeSweep(never)).toEqual({ salts: 16, pass: 0, mode: 0 })
  })
  it('설치 거절이 있는 salt는 2종이어도 통과가 아니다, 참고 런(counted=false)은 종류에 안 든다', () => {
    expect(causeSweep(sweep(16, (i) => [run('T1', 'none', 'bad', { illegal: i === 0 ? 1 : 0 }), run('T1', '0', 'bad-pool')])).pass).toBe(15)
    expect(causeSweep(sweep(16, () => [run('T1', 'none', 'bad'), run('무행동', 'none', 'dry', { counted: false })])).pass).toBe(0)
  })
  it('salt 16개 미만은 전부 통과해도 FAIL, 32개면 최빈 기준이 30으로 비례한다', () => {
    expect(causePass(causeSweep(sweep(15, twoKinds)))).toBe(false)
    expect(modeNeed(16)).toBe(15)
    expect(modeNeed(32)).toBe(30)
    expect(causePass({ salts: 32, pass: 32, mode: 30 })).toBe(true)
    expect(causePass({ salts: 32, pass: 32, mode: 29 })).toBe(false)
    expect(causePass(causeSweep([]))).toBe(false)
  })
})

describe('종이 ② 첫 직관 수(C1) decoy 16/16 실패 · 원인이 다른 함정과 다름', () => {
  const others = () => [run('T1', 'none', 'bad'), run('T1', '0', 'bad-pool')]
  const withC1 = (f: (i: number) => CauseRun[]) => sweep(16, others, { label: 'C1', runs: f })
  it('C1 원인이 다른 함정과 다르면 PASS, 같으면 FAIL(실패는 16/16이어도)', () => {
    const diff = c1Sweep(withC1(() => [run('C1', 'none', 'dry', { counted: false })]))
    expect(diff).toEqual({ salts: 16, fail: 16, distinct: 16 })
    expect(c1Pass(diff!)).toBe(true)
    const same = c1Sweep(withC1(() => [run('C1', 'none', 'bad', { counted: false })]))
    expect(same).toEqual({ salts: 16, fail: 16, distinct: 0 })
    expect(c1Pass(same!)).toBe(false)
  })
  it('경계: C1이 한 salt에서 클리어하면 실패 15/16 → FAIL, 한 salt에서 원인이 겹치면 상이 15/16 → FAIL', () => {
    const clr = c1Sweep(withC1((i) => [run('C1', 'none', i === 4 ? null : 'dry', { counted: false, cleared: i === 4 })]))
    expect(clr).toEqual({ salts: 16, fail: 15, distinct: 15 })
    expect(c1Pass(clr!)).toBe(false)
    const overlap = c1Sweep(withC1((i) => [run('C1', 'none', i === 4 ? 'bad-pool' : 'dry', { counted: false })]))
    expect(overlap).toEqual({ salts: 16, fail: 16, distinct: 15 })
    expect(c1Pass(overlap!)).toBe(false)
  })
  it('C1의 탭 0 런이 클리어하면 그 salt는 실패가 아니다(탭 없음·탭 0 모두 져야 한다)', () => {
    const tap = c1Sweep(withC1(() => [run('C1', 'none', 'dry', { counted: false }), run('C1', '0', null, { counted: false, cleared: true })]))
    expect(tap!.fail).toBe(0)
  })
  it('C1이 등록 함정 번호면 그 함정은 비교 대상에서 빠진다(자기 자신과 같다고 치지 않는다)', () => {
    const per = sweep(16, () => [run('T1', 'none', 'bad'), run('T2', 'none', 'dry')], { label: 'T2', runs: () => [] })
    expect(c1Sweep(per)).toEqual({ salts: 16, fail: 16, distinct: 16 })
    const dup = sweep(16, () => [run('T1', 'none', 'dry'), run('T2', 'none', 'dry')], { label: 'T2', runs: () => [] })
    expect(c1Sweep(dup)!.distinct).toBe(0)
  })
  it('C1 메타가 없으면 null(②는 N/A), 설치 거절 C1은 실패로 치지 않는다', () => {
    expect(c1Sweep(sweep(16, others))).toBeNull()
    expect(c1Sweep(withC1(() => [run('C1', 'none', 'dry', { counted: false, illegal: 1 })]))!.fail).toBe(0)
    expect(c1Pass({ salts: 15, fail: 15, distinct: 15 })).toBe(false)
    expect(c1Pass({ salts: 16, fail: 15, distinct: 16 })).toBe(false) // 손으로 고친 기록도 실패 16/16을 따로 본다
  })
})

describe('표 행·후보 줄·tally 칸', () => {
  it('sweepRows: ① 숫자 문장과 판정, ②는 메타 있을 때만 판정(없으면 N/A)', () => {
    const rows = sweepRows('#1', sweep(16, twoKinds, { label: 'C1', runs: () => [run('C1', 'none', 'dry', { counted: false })] }))
    expect(rows.map((r) => [r.item, r.verdict])).toEqual([['#1', 'PASS'], ['#1', 'PASS']])
    expect(rows[0].got).toMatch(/^≥2종 PASS 16\/16 · 함정별 최빈 16\/16 \(기준 15\)/)
    expect(rows[1].got).toBe('C1 실패 16/16 · 원인 상이 Y (16/16)')
    const none = sweepRows('#2', sweep(15, twoKinds))
    expect(none.map((r) => r.verdict)).toEqual(['FAIL', 'N/A'])
    expect(none[0].got).toContain('salt 16개 미만')
  })
  it('candidateJsonl: cause·c1을 실을 때만 싣는다(기존 후보 줄 모양 그대로)', () => {
    const meta = { id: '1-3', cmd: 'causes', commit: 'c', at: 't' }
    const grid = { cells: 1, total: 4, pass: true }
    expect(JSON.parse(candidateJsonl(meta, { key: 'k', grid }))).toEqual({ kind: 'candidate', ...meta, key: 'k', grid })
    expect(JSON.parse(candidateJsonl(meta, { key: 'k', grid, cause: { salts: 16, pass: 16, mode: 15 }, c1: { salts: 16, fail: 16, distinct: 16 } }))).toMatchObject({ cause: { salts: 16, pass: 16, mode: 15 }, c1: { salts: 16, fail: 16, distinct: 16 } })
  })
  it('#368 sweepPrint: 종이 ①② 정의 지문(등록 함정 + C1 메타, sha256 앞 12자) — salt와 무관, 정의가 다르면 다르다', () => {
    const d = synth([[], dev.slice(1)])
    const p = sweepPrint(d, 1)
    expect(p).toMatch(/^[0-9a-f]{12}$/)
    expect(sweepPrint({ ...d, salt: 99 }, 1)).toBe(p)
    expect(sweepPrint(d, [])).not.toBe(p)
    expect(sweepPrint(d, undefined)).not.toBe(p) // ② N/A 변형도 지문이 있다
    expect(sweepPrint(synth([[]]), 1)).not.toBe(p)
    const meta = { id: '1-3', cmd: 'causes', commit: 'c', at: 't' }
    expect(JSON.parse(candidateJsonl(meta, { key: 'k', grid: { cells: 1, total: 4, pass: true }, cause: { salts: 16, pass: 16, mode: 16 }, c1def: p })).c1def).toBe(p)
  })
  const cand = (key: string, extra: Record<string, unknown> = {}) => JSON.stringify({ kind: 'candidate', id: 'x', cmd: 'causes', commit: 'c', at: 't', key, grid: { cells: 1, total: 4, pass: true }, ...extra })
  it('tally: 스윕 기록이 있으면 D-1210-10 숫자 줄 — 15/16·최빈 14/16·원인 같음은 통과가 아니다, ② N/A는 따로', () => {
    const text = [
      cand('k1', { c1def: 'a'.repeat(12), cause: { salts: 16, pass: 16, mode: 15 }, c1: { salts: 16, fail: 16, distinct: 16 } }),
      cand('k2', { c1def: 'b'.repeat(12), cause: { salts: 16, pass: 15, mode: 16 }, c1: { salts: 16, fail: 15, distinct: 15 } }),
      cand('k3', { c1def: 'c'.repeat(12), cause: { salts: 16, pass: 16, mode: 14 }, c1: { salts: 16, fail: 16, distinct: 0 } }),
      cand('k4', { c1def: 'd'.repeat(12), cause: { salts: 16, pass: 16, mode: 16 } }), // C1 메타 없음 = ② N/A
      cand('k2', { c1def: 'b'.repeat(12), cause: { salts: 16, pass: 16, mode: 16 }, c1: { salts: 16, fail: 15, distinct: 15 } }), // 같은 정의 재측정 — 한 기록이라도 통과면 통과
    ].join('\n')
    expect(tally(parseJsonl(text))).toEqual({ candidates: 4, grid: 4, m2: 0, rounds: 0, cause: 3, c1: 1, c1na: 1, unsealed: 0 })
    expect(formatTally(tally(parseJsonl(text)))).toBe('후보 4 · 격자 4 · M2 0 · r 0 · 종이① 3 · 종이② 1(N/A 1) · 종이③ 손표 · 결정 프레임 경고 손표(기록)')
  })
  it('tally: 스윕 기록이 없으면 기존 줄 그대로(칸을 덧붙이지 않는다)', () => {
    expect(formatTally(tally(parseJsonl(cand('k'))))).toBe('후보 1 · 격자 통과 1 · M2 통과 0 · r 회차 0')
  })
})

const w13 = LEVELS.find((l) => l.id === '1-3')!
const dev = w13.dev as ActionTuple[]
/** 공개 W1 1-3에 합성 함정: T1 = 무행동(마름), T2 = 정답에서 첫 수를 뺀 계획(갈라져 마름) */
const synth = (decoys: ActionTuple[][]): LevelDef => ({ ...w13, decoys })
const SALTS = Array.from({ length: 16 }, (_, i) => i)

describe('시뮬: 공개 W1 판(1-3)에 합성 함정을 얹어 salt 0-15 스윕', () => {
  it('함정 2개 원인 2종 → ① PASS 16/16, C1 = 2번째 함정이면 ② PASS', () => {
    const per = sweepCauseRuns(synth([[], dev.slice(1)]), SALTS, 1)
    expect(per.map((p) => p.salt)).toEqual(SALTS)
    expect(per.every((p) => p.runs.every((r) => r.counted))).toBe(true) // 스윕은 참고 런을 돌리지 않는다
    expect(causePass(causeSweep(per))).toBe(true)
    expect(c1Sweep(per)).toEqual({ salts: 16, fail: 16, distinct: 16 })
  }, SIM_MS)
  it('오답: 함정 1개(원인 1종) → ① 0/16 FAIL, C1이 정답(클리어) → ② 실패 0/16, C1 원인이 함정과 같음 → 상이 0/16', () => {
    expect(causeSweep(sweepCauseRuns(synth([[]]), SALTS))).toMatchObject({ salts: 16, pass: 0 })
    expect(c1Sweep(sweepCauseRuns(synth([[]]), SALTS, dev))).toMatchObject({ fail: 0 })
    expect(c1Sweep(sweepCauseRuns(synth([[]]), SALTS, []))).toEqual({ salts: 16, fail: 16, distinct: 0 })
  }, SIM_MS)
  it('salt마다 그 salt를 박은 정의로 돈다(W1은 salt에 결과가 안 갈려 주입으로 확인)', () => {
    const seen: number[] = []
    const per = sweepCauseRuns(synth([[]]), [0, 5, 15], undefined, (def) => (seen.push(def.salt), { runs: [], c1: null, c1Label: null }))
    expect(seen).toEqual([0, 5, 15])
    expect(per.map((p) => p.salt)).toEqual([0, 5, 15])
  })
  it('없는 함정 번호를 C1로 주면 에러', () => {
    expect(() => sweepCauseRuns(synth([[]]), [0], 3)).toThrow(/등록 함정 3번/)
  })
})

describe('CLI: causes --variants --salts 0-15', () => {
  const cli = (extra: string[]) => spawnSync('npx', ['tsx', join(ROOT, 'scripts/level-gate/gate.mts'), 'causes', '1-3', ...extra], { cwd: ROOT, encoding: 'utf8' })
  it('변형마다 ①② 행, 이름·경로를 남기지 않는다, 후보 줄 → tally 칸', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gate-sweep-'))
    const vf = join(dir, 'secretfile.ts')
    const ok = { ...synth([[], dev.slice(1)]), name: 'secretname-a', c1: 1 }
    const bad = { ...synth([[]]), name: 'secretname-b', c1: [] } // 같은 지형이라 tally에서는 같은 후보다
    writeFileSync(vf, `export default ${JSON.stringify([ok, bad])}\n`)
    const out = join(dir, 'r.jsonl')
    const r = cli(['--variants', vf, '--only-variants', '--salts', '0-15', '--out', out, '--md', join(dir, 'r.md')])
    expect(r.status).toBe(1) // #2가 ①에서 떨어진다
    expect(r.stdout).toMatch(/\| 종이 ① 함정 원인 \| #1 \|.*≥2종 PASS 16\/16 · 함정별 최빈 16\/16.*\| PASS \|/)
    expect(r.stdout).toMatch(/\| 종이 ② 첫 직관 수 \| #1 \|.*C1 실패 16\/16 · 원인 상이 Y \(16\/16\).*\| PASS \|/)
    expect(r.stdout).toMatch(/\| 종이 ① 함정 원인 \| #2 \|.*≥2종 PASS 0\/16.*\*\*FAIL\*\*/)
    expect(r.stdout).toMatch(/\| 종이 ② 첫 직관 수 \| #2 \|.*C1 실패 16\/16 · 원인 상이 N \(0\/16\).*\*\*FAIL\*\*/)
    expect(r.stdout).not.toContain('현재 지형') // --only-variants
    // #351 종이 ③: 변형마다 첫 프레임 대비 경고 행(WARN·INFO만 — exit 1은 ① 때문이다)
    expect(r.stdout).toMatch(/\| 첫 프레임 대비\(새 후보 경고\) \| #1 L\*<20 면적 \|/)
    expect(r.stdout).toMatch(/\| 첫 프레임 대비\(새 후보 경고\) \| #2 L\*<20 면적 \|/)
    const files = r.stdout + readFileSync(out, 'utf8') + readFileSync(join(dir, 'r.md'), 'utf8')
    expect(files).not.toMatch(/secret|Two Pots|dig /i) // 변형 name·변형 파일 경로·판 이름·계획 0 (--out·--md 경로는 쓰는 사람이 정한다)
    expect(readFileSync(out, 'utf8')).toContain('--variants <variants>')
    const lines = parseJsonl(readFileSync(out, 'utf8'))
    const cands = lines.filter((l) => l.kind === 'candidate')
    expect(cands.map((l) => [l.cause, l.c1])).toEqual([
      [{ salts: 16, pass: 16, mode: 16 }, { salts: 16, fail: 16, distinct: 16 }],
      [{ salts: 16, pass: 0, mode: 16 }, { salts: 16, fail: 16, distinct: 0 }],
    ])
    expect(cands.map((l) => l.c1def)).toEqual([sweepPrint(ok, 1), sweepPrint(bad, [])])
    // #368: 같은 지형 key에 정의가 다른 두 줄 — OR로 합쳐 '통과 1'로 세지 않고 정의 미봉인
    const tallyCli = (...a: string[]) => spawnSync(process.execPath, [join(ROOT, 'scripts/level-gate/tally.mjs'), ...a], { encoding: 'utf8' }).stdout.trim()
    expect(tallyCli(out)).toBe('후보 1 · 격자 0 · M2 0 · r 0 · 종이① 0 · 종이② 0(N/A 0) · 종이③ 손표 · 결정 프레임 경고 손표(기록) · 정의 미봉인 1')
    expect(tallyCli('--seal', sweepPrint(ok, 1), out)).toBe('후보 1 · 격자 0 · M2 0 · r 0 · 종이① 1 · 종이② 1(N/A 0) · 종이③ 손표 · 결정 프레임 경고 손표(기록)')
    expect(tallyCli('--seal', sweepPrint(bad, []), out)).toBe('후보 1 · 격자 0 · M2 0 · r 0 · 종이① 0 · 종이② 0(N/A 0) · 종이③ 손표 · 결정 프레임 경고 손표(기록)')
  }, SIM_MS)
  it('--salts만 주면 현재 지형을 스윕한다(②는 N/A), 플래그가 없으면 기존 표 그대로(스윕 행 0)', () => {
    const s = cli(['--salts', '0-1'])
    expect(s.stdout).toMatch(/\| 종이 ① 함정 원인 \| 1-3 \(현재 지형\) \|.*0\/2.*\*\*FAIL\*\*/)
    expect(s.stdout).toMatch(/\| 종이 ② 첫 직관 수 \| 1-3 \(현재 지형\) \|.*C1 메타 없음 \| N\/A \|/)
    const plain = cli([])
    expect(plain.status).toBe(0)
    expect(plain.stdout).toMatch(/^## 함정 원인·첫 프레임 — 1-3 /)
    expect(plain.stdout).not.toContain('종이 ①')
    expect(s.stdout + plain.stdout).not.toContain('첫 프레임 대비') // #351: 변형이 없으면 새 행 0
  }, SIM_MS)
})
