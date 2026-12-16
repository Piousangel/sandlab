import { describe, expect, it } from 'vitest'
import { LEGACY_INTRO } from '../difficulty/rules'
import { LEVELS } from '../levels'
import { lastRunText } from './cause'
import { coachView, INTRO_HINT_AT } from './coach'
import { goalBrief, verbBrief } from './describe'
import { goalNames } from './dock'
import { trayVerbs } from './view'
import { keptText, plateView, type PlateIn } from './plate'

const base: PlateIn = { phase: 'setup', moves: 0, fails: 0, mode: 'play', goal: 'Fill the pot with water', verbs: 'Dig: drag through dirt, then Run', fail: null, toastText: null, hintText: null }

describe('메시지 판 상태 전환(#215, D-1203-03 표)', () => {
  it('첫 수 전: L1 목표, L2 동사', () => {
    expect(plateView(base)).toEqual({ state: 'brief', l1: { text: base.goal, tone: 'goal' }, l2: base.verbs, cause: null, kept: null })
  })
  it('설치 중: 목표·동사 유지, 거절 토스트는 L2만 대체', () => {
    expect(plateView({ ...base, moves: 1 }).state).toBe('setup')
    const t = plateView({ ...base, moves: 1, toastText: 'Dig only through dirt' })
    expect(t.l1?.text).toBe(base.goal)
    expect(t.l2).toBe('Dig only through dirt')
  })
  it('실행 중: 비움(높이는 판이 유지), 해답 재생이면 L1에 알림', () => {
    expect(plateView({ ...base, phase: 'run', moves: 1 })).toEqual({ state: 'run', l1: null, l2: null, cause: null, kept: null })
    expect(plateView({ ...base, phase: 'paused', moves: 1, mode: 'watch' }).l1?.text).toBe('Solution replay')
  })
  const fail = { cause: 'dry-split' as const, text: 'The left pot took it all', watch: 'Watch where the stream splits' }
  it('실패(#216): L1 원인 사실(fail 톤) · L2 관찰 지시 · 원인 코드', () => {
    const p = plateView({ ...base, phase: 'failed', moves: 1, fails: 1, fail })
    expect(p).toEqual({ state: 'fail', l1: { text: fail.text, tone: 'fail' }, l2: fail.watch, cause: 'dry-split', kept: null })
  })
  it('실패 화면에서 방금 연 힌트는 관찰 지시 자리(L2)에, 토스트가 그보다 먼저', () => {
    expect(plateView({ ...base, phase: 'failed', moves: 1, fails: 2, fail, hintText: 'Principle hint' }).l2).toBe('Principle hint')
    expect(plateView({ ...base, phase: 'failed', moves: 1, fails: 2, fail, hintText: 'Principle hint', toastText: 'Too long' }).l2).toBe('Too long')
  })
  it('Retry 뒤(#216): L1 "Last run:" 흐린 톤(직전 원인 유지), L2는 열린 힌트 > 동사, 원인 코드 없음(main: 목표 문장 + "One stream per pot.")', () => {
    const p = plateView({ ...base, moves: 1, fails: 1, fail, hintText: 'One stream per pot.' })
    expect(p.state).toBe('retry')
    expect(p.l1).toEqual({ text: 'Last run: left pot took it all', tone: 'last' })
    expect(p.l2).toBe('One stream per pot.')
    expect(p.cause).toBeNull()
    expect(plateView({ ...base, moves: 0, fails: 1, fail }).l2).toBe(base.verbs)
  })
  // #299(D-1204-03 O4) · #458(D-1216-02 안 B): Retry 뒤 '놓은 수 n개 유지' — L2 우선순위 토스트 > 유지 n개 > 힌트 > 동사
  it('Retry 뒤 유지 n개(#299): 힌트·토스트가 없으면 L2 = "n moves kept", L1은 Last run 그대로', () => {
    const p = plateView({ ...base, moves: 3, fails: 1, fail, kept: 3 })
    expect(p).toEqual({ state: 'retry', l1: { text: 'Last run: left pot took it all', tone: 'last' }, l2: '3 moves kept', cause: null, kept: '3 moves kept' })
    expect(plateView({ ...base, moves: 1, fails: 1, fail, kept: 1 }).l2).toBe('1 move kept')
  })
  it('Retry 뒤 유지 n개 우선순위(#458, D-1216-02): 토스트 > 유지 > 힌트 > 동사 — 첫 손대기 전엔 유지가 힌트보다 먼저, 손댄 뒤(kept 0) 힌트 복귀', () => {
    const hint = plateView({ ...base, moves: 2, fails: 1, fail, kept: 2, hintText: 'One stream per pot.' })
    expect(hint.l2).toBe('2 moves kept')
    expect(hint.kept).toBe('2 moves kept')
    const toast = plateView({ ...base, moves: 2, fails: 1, fail, kept: 2, hintText: 'One stream per pot.', toastText: 'Dig only through dirt' })
    expect(toast.l2).toBe('Dig only through dirt')
    expect(toast.kept).toBe('2 moves kept')
    expect(plateView({ ...base, moves: 2, fails: 1, fail, kept: 0, hintText: 'One stream per pot.' })).toMatchObject({ l2: 'One stream per pot.', kept: null })
    expect(plateView({ ...base, moves: 2, fails: 1, fail, kept: 0 })).toMatchObject({ l2: base.verbs, kept: null })
  })
  it('유지 n개는 Retry 뒤 준비 화면에서만(#299): 첫 수 전·설치 중·실행·실패·클리어는 kept null, L2에 "kept" 0', () => {
    const cases: PlateIn[] = [
      { ...base, moves: 0, fails: 0, kept: 2 },
      { ...base, moves: 2, fails: 0, kept: 2 },
      { ...base, phase: 'run', moves: 2, fails: 1, fail, kept: 2 },
      { ...base, phase: 'paused', moves: 2, fails: 1, fail, kept: 2 },
      { ...base, phase: 'failed', moves: 2, fails: 1, fail, kept: 2 },
      { ...base, phase: 'cleared', moves: 2, fails: 1, fail, kept: 2 },
    ]
    for (const c of cases) {
      const p = plateView(c)
      expect(p.kept, `${c.phase}/${c.fails}`).toBeNull()
      expect(p.l2 ?? '', `${c.phase}/${c.fails}`).not.toContain('kept')
      expect(p.l1?.text ?? '', `${c.phase}/${c.fails}`).not.toContain('kept')
    }
  })
  it('keptText: 1 move / n moves', () => {
    expect(keptText(1)).toBe('1 move kept')
    expect(keptText(2)).toBe('2 moves kept')
    expect(keptText(12)).toBe('12 moves kept')
  })
  it('다음 Run이면 Last run은 사라진다(실행 중 L1 비움)', () => {
    expect(plateView({ ...base, phase: 'run', moves: 1, fails: 1, fail }).l1).toBeNull()
  })
  it('클리어: 숨김', () => {
    expect(plateView({ ...base, phase: 'cleared', moves: 1 })).toEqual({ state: 'clear', l1: null, l2: null, cause: null, kept: null })
  })
})

// #458(D-1216-02 안 B 수락): intro 17판은 실패 1회 뒤 자동 힌트(coach INTRO_HINT_AT)가 준비 화면에 늘 있다 —
// 그래도 Retry 직후 첫 손대기 전까지 L2 = 유지 n개, 첫 손대기(수 놓기·Undo·전부 지우기 → SpillPlayer kept 0) 뒤 L2 = 자동 힌트
describe('intro 17판 Retry 뒤 L2(#458, D-1216-02): 유지 n개 먼저, 첫 손대기 뒤 자동 힌트', () => {
  const fail = { cause: 'dry' as const, text: 'The pot stayed dry', watch: 'Watch where the water goes' }
  it('intro = 1-1~2-7 17판', () => {
    expect(LEGACY_INTRO).toHaveLength(17)
    expect([LEGACY_INTRO[0], LEGACY_INTRO[16]]).toEqual(['1-1', '2-7'])
  })
  for (const id of LEGACY_INTRO) {
    it(`${id}: Retry 직후 L2 = "n moves kept"(자동 힌트보다 먼저) → 첫 손대기 뒤 L2 = 자동 힌트`, () => {
      const def = LEVELS.find((l) => l.id === id)!
      const hintAt = (fails: number) => coachView({ level: def, fails, opened: 0, phase: 'setup', mode: 'play' }).hintText
      const hint = hintAt(INTRO_HINT_AT)
      expect(hint, `${id} 실패 1회 뒤 자동 힌트`).toBeTruthy() // 없으면 이 판에선 순서가 갈리지 않아 루프가 아무것도 못 잡는다
      const at = (moves: number, kept: number, over: Partial<PlateIn> = {}) =>
        plateView({ ...base, goal: goalBrief(def), verbs: verbBrief(def), moves, fails: INTRO_HINT_AT, fail, hintText: hint, kept, ...over })
      for (const n of [1, 3]) {
        expect(at(n, n), `${id} Retry 직후 ${n}수`).toMatchObject({ state: 'retry', l2: keptText(n), kept: keptText(n) })
      }
      // 첫 손대기: 수 하나 더(1 → 2) · Undo(1 → 0) · 전부 지우기(3 → 0) — 모두 kept 0
      for (const moves of [2, 0]) {
        expect(at(moves, 0), `${id} 첫 손대기 뒤 수 ${moves}`).toMatchObject({ state: 'retry', l2: hint, kept: null })
      }
      expect(at(0, 0).l1).toEqual({ text: lastRunText(fail.text), tone: 'last' })
      expect(at(1, 1, { toastText: 'Dig only through dirt' }).l2, `${id} 토스트 > 유지`).toBe('Dig only through dirt')
      expect(at(1, 1, { fails: INTRO_HINT_AT + 1, hintText: hintAt(INTRO_HINT_AT + 1) }).l2, `${id} 실패 2회째 Retry`).toBe(keptText(1))
    })
  }
})

describe('첫 수 전 문장 출처(describe.ts) — 모든 판', () => {
  for (const def of LEVELS) {
    it(`${def.id}: L1 목표에 수치 없음, L2에 도구 버튼 이름 전부`, () => {
      const g = goalBrief(def)
      expect(g).toMatch(/^[A-Z]/)
      expect(g).not.toMatch(/\d{2,}|cells|Pot \d/) // 칩이 수치를 보인다 — 문장은 '무엇을'만
      const v = verbBrief(def)
      for (const t of trayVerbs(def, { drops: 0, lines: 0 })) expect(v).toContain(`${t.label}:`)
    })
  }
  it('예: 1-1·1-3·1-5·2-2', () => {
    const by = (id: string) => LEVELS.find((l) => l.id === id)!
    expect(goalBrief(by('1-1'))).toBe('Fill the pot with water')
    expect(verbBrief(by('1-1'))).toBe('Dig: drag through dirt, then Run')
    expect(goalBrief(by('1-3'))).toBe('Fill both pots with water')
    expect(goalBrief(by('1-5'))).toBe('Fill the pot, not the skull pot')
    expect(verbBrief(by('1-5'))).toBe('Dig: drag dirt · Gate: tap as it runs')
    expect(verbBrief(by('1-7'))).toBe('Gate: press Run, then tap it')
    expect(verbBrief(by('2-2'))).toBe('Spark: tap a spot · Fuse: drag a line')
  })
})

describe('목표 이름 = 화면 위치 명사(goalNames)', () => {
  const by = (id: string) => LEVELS.find((l) => l.id === id)!
  it('둘이면 Left/Right, 셋이면 Left/Middle/Right, 하나면 Pot, 해골은 Skull pot', () => {
    expect(goalNames(by('1-1'))).toEqual(['Pot'])
    expect(goalNames(by('1-3'))).toEqual(['Left pot', 'Right pot'])
    expect(goalNames(by('1-5'))).toEqual(['Pot', 'Skull pot'])
    expect(goalNames(by('1-8'))).toEqual(['Left pot', 'Middle pot', 'Right pot', 'Skull pot'])
  })
  it('세로로 쌓이면 Upper/Lower', () => {
    const def = { ...by('1-3'), targets: [{ id: 'a', kind: 'fill' as const, rect: [10, 40, 8, 4] as [number, number, number, number], mat: 'water' as const }, { id: 'b', kind: 'fill' as const, rect: [12, 20, 8, 4] as [number, number, number, number], mat: 'water' as const }] }
    expect(goalNames(def)).toEqual(['Lower pot', 'Upper pot'])
  })
})
