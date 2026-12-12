import { describe, it, expect } from 'vitest'
import {
  UNLOCK_CLEARS,
  clearsNeeded,
  groupByWorld,
  levelById,
  levelOpen,
  levelUnlocked,
  lockInfo,
  lockMessage,
  nextLevel,
  worldLock,
  worldName,
  worldUnlocked,
} from './catalog'
import { LEVELS } from '../levels'
import { KEY_PREFIX } from '../play/progress'
import type { LevelDef } from '../level/define'

const lv = (id: string, world: number): LevelDef => ({ id, world, v: 1, name: id, salt: 1, legend: {}, map: '', targets: [] })
const L = [lv('1-1', 1), lv('1-2', 1), lv('2-1', 2), lv('1-3', 1), lv('2-2', 2)]

describe('catalog', () => {
  it('월드별로 묶고 월드 안에서는 정의 순서', () => {
    const g = groupByWorld(L)
    expect(g.map((w) => w.world)).toEqual([1, 2])
    expect(g[0].levels.map((l) => l.id)).toEqual(['1-1', '1-2', '1-3'])
    expect(g[0].name).toBe(worldName(1))
  })
  it('월드 이름', () => {
    expect(worldName(1)).toBe('Flow')
    expect(worldName(2)).toBe('Spark')
    expect(worldName(99)).toBe('World 99')
  })
  it('다음 레벨은 목록 순서(같은 월드 우선 정렬된 순서)', () => {
    expect(nextLevel(L, '1-1')?.id).toBe('1-2')
    expect(nextLevel(L, '1-3')?.id).toBe('2-1')
    expect(nextLevel(L, '2-2')).toBeNull()
    expect(nextLevel(L, 'nope')).toBeNull()
  })
  it('levelById', () => {
    expect(levelById(L, '2-1')?.world).toBe(2)
    expect(levelById(L, 'x')).toBeUndefined()
  })
  it('W1은 항상 열림, 다음 월드는 이전 월드 클리어 min(5, 레벨 수)판에서 열림(#413)', () => {
    const stars: Record<string, number> = { '1-1': 3, '1-2': 2, '1-3': 0 }
    const of = (id: string) => stars[id] ?? 0
    expect(worldUnlocked(1, L, of)).toBe(true)
    expect(clearsNeeded(2, L)).toBe(3) // W1이 3판뿐이면 3판 전부
    expect(worldUnlocked(2, L, of)).toBe(false)
    stars['1-3'] = 1
    expect(worldUnlocked(2, L, of)).toBe(true)
  })
  it('실제 레벨: W2는 W1 5판 클리어에서 열린다 — 별 수가 아니라 클리어 수', () => {
    expect(UNLOCK_CLEARS).toBe(5)
    expect(clearsNeeded(2, LEVELS)).toBe(5)
    const w1 = LEVELS.filter((l) => l.world === 1).map((l) => l.id)
    const of = (m: Record<string, number>) => (id: string) => m[id] ?? 0
    const first = (n: number, s: number) => Object.fromEntries(w1.slice(0, n).map((id) => [id, s]))
    expect(worldUnlocked(2, LEVELS, of(first(4, 3)))).toBe(false) // 12별·4판
    expect(worldUnlocked(2, LEVELS, of(first(5, 1)))).toBe(true) // 5별·5판
    expect(worldUnlocked(2, LEVELS, of(Object.fromEntries(w1.slice(5).map((id) => [id, 1]))))).toBe(true) // 뒤쪽 5판도 같다
  })
  it('예전 규칙(앞 월드 레벨당 2별)으로 W2를 연 저장 상태는 새 규칙에서도 모두 열려 있다(W1 10판 별 0~3 전수 4^10)', () => {
    const w1 = LEVELS.filter((l) => l.world === 1).map((l) => l.id)
    expect(w1).toHaveLength(10)
    const old = (st: number[]) => st.reduce((a, b) => a + b, 0) >= w1.length * 2
    const st = new Array<number>(w1.length).fill(0)
    const idx = new Map(w1.map((id, i) => [id, i]))
    const of = (id: string) => st[idx.get(id) ?? -1] ?? 0
    let oldOpen = 0
    let lost = 0
    for (let code = 0; code < 4 ** w1.length; code++) {
      for (let i = 0, c = code; i < w1.length; i++, c >>= 2) st[i] = c & 3
      if (!old(st)) continue
      oldOpen++
      if (!worldUnlocked(2, LEVELS, of)) lost++
    }
    expect(oldOpen).toBeGreaterThan(0)
    expect(lost).toBe(0)
  })
  it('저장 키는 그대로(spill.v1.lvl.<id>) — 해금 규칙은 기록을 읽기만 한다', () => {
    expect(KEY_PREFIX).toBe('spill.v1.lvl.')
  })
  it('잠긴 월드도 첫 레벨은 맛보기로 열린다', () => {
    expect(levelOpen(false, 0)).toBe(true)
    expect(levelOpen(false, 1)).toBe(false)
    expect(levelOpen(true, 3)).toBe(true)
  })
  it('levelUnlocked: 월드 열림 || 월드 첫 판 || 이미 깬 판, 모르는 id는 열림', () => {
    const none = () => 0
    expect(levelUnlocked('1-3', L, none)).toBe(true)
    expect(levelUnlocked('2-1', L, none)).toBe(true)
    expect(levelUnlocked('2-2', L, none)).toBe(false)
    expect(levelUnlocked('2-2', L, (id) => (id === '2-2' ? 1 : 0))).toBe(true)
    expect(levelUnlocked('nope', L, none)).toBe(true)
    const w1 = (id: string) => (id.startsWith('1-') ? 1 : 0)
    expect(levelUnlocked('2-2', L, w1)).toBe(true)
  })
  it('lockInfo·worldLock: 잠긴 판이면 앞 월드 클리어 have/need와 안 깬 앞 월드 판(앞 3개), 열린 판이면 null', () => {
    const of = (m: Record<string, number>) => (id: string) => m[id] ?? 0
    const m = { '1-1': 2, '1-4': 1 }
    expect(lockInfo('2-3', LEVELS, of(m))).toEqual({ world: 2, need: 5, have: 2, from: ['1-2', '1-3', '1-5'] })
    expect(lockInfo('2-1', LEVELS, of(m))).toBeNull()
    expect(lockInfo('1-7', LEVELS, of(m))).toBeNull()
    expect(lockInfo('2-3', LEVELS, of({ ...m, '2-3': 1 }))).toBeNull()
    expect(worldLock(2, LEVELS, of(m))).toEqual(lockInfo('2-3', LEVELS, of(m)))
  })
  it('맵·목록·직접 URL이 같은 판정: 모든 판·여러 진행 상태에서 levelUnlocked = (lockInfo === null)', () => {
    const w1 = LEVELS.filter((l) => l.world === 1).map((l) => l.id)
    const states = [0, 1, 3, 4, 5, 7, 10].map((n) => Object.fromEntries(w1.slice(0, n).map((id) => [id, 1])))
    states.push({ '2-5': 2 })
    for (const st of states) {
      const of = (id: string) => (st as Record<string, number>)[id] ?? 0
      for (const l of LEVELS) expect(levelUnlocked(l.id, LEVELS, of), l.id).toBe(lockInfo(l.id, LEVELS, of) === null)
    }
  })
  it('잠금 문구 "Clear 5 levels in W1"(classic 목록)', () => {
    const eight = Array.from({ length: 8 }, (_, i) => lv(`1-${i + 1}`, 1))
    expect(lockMessage(2, [...eight, lv('2-1', 2)])).toBe('Clear 5 levels in W1')
    expect(lockMessage(2, [lv('1-1', 1), lv('1-2', 1), lv('2-1', 2)])).toBe('Clear 2 levels in W1')
  })
})
