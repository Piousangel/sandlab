import { describe, it, expect } from 'vitest'
import {
  THINK_LESSONS,
  THINK_PATH,
  UNLOCK_CLEARS,
  clearsNeeded,
  groupByWorld,
  levelById,
  levelOpen,
  levelUnlocked,
  lockInfo,
  lockMessage,
  nextLevel,
  ordered,
  resultNext,
  worldLock,
  worldName,
  worldUnlocked,
  type LevelRef,
} from './catalog'
import { LEVELS } from '../levels'
import { KEY_PREFIX } from '../play/progress'
import { isPull } from './coach'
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
  it('표시 3칸 상수는 레슨 2판으로 시작하고 판 id는 실제 W2 판(id 하드코딩은 이 두 상수뿐)', () => {
    expect(THINK_PATH.slice(0, 2)).toEqual([...THINK_LESSONS])
    expect(THINK_PATH).toHaveLength(3)
    for (const id of THINK_PATH) expect(LEVELS.find((l) => l.id === id)?.world, id).toBe(2)
  })
  it('잠금 문구 "Clear 5 levels in W1"(classic 목록)', () => {
    const eight = Array.from({ length: 8 }, (_, i) => lv(`1-${i + 1}`, 1))
    expect(lockMessage(2, [...eight, lv('2-1', 2)])).toBe('Clear 5 levels in W1')
    expect(lockMessage(2, [lv('1-1', 1), lv('1-2', 1), lv('2-1', 2)])).toBe('Clear 2 levels in W1')
  })
})

// ---------- Think path(#212, D-1217-01): 레슨 2판 차례 해금 → W2 tier≥mid 판 전부. 판정은 levelUnlocked 한 곳 ----------
describe('Think path 해금 — levelUnlocked 한 곳', () => {
  // 서버(page.tsx)와 같은 방법으로 think를 붙인다: tier에서 유도(isPull), 판 id 하드코딩 0 — 2-10·2-11이 들어와도 그대로 맞는다
  const R: LevelRef[] = ordered(LEVELS).map((l) => ({ id: l.id, world: l.world, ...(isPull(l) && { think: true }) }))
  const w1 = R.filter((l) => l.world === 1).map((l) => l.id)
  const w2 = R.filter((l) => l.world === 2)
  const [lesson1, lesson2] = THINK_LESSONS
  const mids = w2.filter((l) => l.think).map((l) => l.id)
  const intros = w2.filter((l) => !l.think && l.id !== w2[0].id && !(THINK_LESSONS as readonly string[]).includes(l.id)).map((l) => l.id)
  const of = (m: Record<string, number>) => (id: string) => m[id] ?? 0
  const openW2 = (m: Record<string, number>, refs: readonly LevelRef[] = R) =>
    refs.filter((l) => l.world === 2 && levelUnlocked(l.id, refs, of(m))).map((l) => l.id)

  it('전제: W2에 mid 판이 있고 레슨 2판은 intro(배지 0)다', () => {
    expect(mids.length).toBeGreaterThanOrEqual(1)
    expect(w2.find((l) => l.id === lesson1)?.think).toBeUndefined()
    expect(w2.find((l) => l.id === lesson2)?.think).toBeUndefined()
    expect(intros.length).toBeGreaterThanOrEqual(1)
  })
  it('기록 0 → 맛보기 첫 판 + 레슨 첫 판만 열림, 레슨 둘째 판·mid 판 잠김', () => {
    expect(levelUnlocked(lesson1, R, of({}))).toBe(true)
    expect(levelUnlocked(lesson2, R, of({}))).toBe(false)
    for (const id of mids) expect(levelUnlocked(id, R, of({})), id).toBe(false)
    expect(openW2({})).toEqual([w2[0].id, lesson1])
  })
  it('레슨 1판 클리어 → 레슨 둘째 판 열림, mid 판은 아직 잠김', () => {
    expect(openW2({ [lesson1]: 1 })).toEqual([w2[0].id, lesson1, lesson2])
    for (const id of mids) expect(levelUnlocked(id, R, of({ [lesson1]: 3 })), id).toBe(false)
  })
  it('레슨 2판 클리어 → W2 mid 판 전부 함께 열림(mid끼리 사슬 0), W2 intro 판은 W1 5판 규칙 그대로 잠김', () => {
    const st = { [lesson1]: 1, [lesson2]: 1 }
    for (const id of mids) expect(levelUnlocked(id, R, of(st)), id).toBe(true)
    for (const id of intros) expect(levelUnlocked(id, R, of(st)), id).toBe(false)
    expect(openW2(st)).toEqual(R.filter((l) => [w2[0].id, lesson1, lesson2, ...mids].includes(l.id)).map((l) => l.id))
  })
  it('레슨 둘째 판만 깬 기록(데일리 등) → 그 판은 열림(이미 깬 판), mid 판은 첫 판도 깨야 열림', () => {
    expect(levelUnlocked(lesson2, R, of({ [lesson2]: 2 }))).toBe(true)
    for (const id of mids) expect(levelUnlocked(id, R, of({ [lesson2]: 2 })), id).toBe(false)
  })
  it('W1 5판 클리어 → 지금과 같음(W2 전부 열림), 이미 깬 판은 늘 열림', () => {
    const five = Object.fromEntries(w1.slice(0, 5).map((id) => [id, 1]))
    expect(openW2(five)).toEqual(w2.map((l) => l.id))
    expect(openW2({ [intros[0]]: 1 })).toContain(intros[0])
  })
  it('새 판도 tier로 판정: 새 W2 mid 판은 레슨 뒤 열리고, 새 W2 intro 판·다른 월드 mid 판은 레인 밖', () => {
    const refs: LevelRef[] = [...R, { id: 'w2-new-mid', world: 2, think: true }, { id: 'w2-new-intro', world: 2 }, { id: 'w3-first', world: 3 }, { id: 'w3-mid', world: 3, think: true }]
    const st = { [lesson1]: 1, [lesson2]: 1 }
    expect(levelUnlocked('w2-new-mid', refs, of({}))).toBe(false)
    expect(levelUnlocked('w2-new-mid', refs, of(st))).toBe(true)
    expect(levelUnlocked('w2-new-intro', refs, of(st))).toBe(false)
    expect(levelUnlocked('w3-mid', refs, of(st))).toBe(false)
  })
  it('레슨 판이 목록에 없으면 레인 규칙 없음(think 판도 월드 규칙만)', () => {
    const refs: LevelRef[] = [lv('1-1', 1), lv('2-1', 2), { id: '2-2', world: 2, think: true }]
    expect(levelUnlocked('2-2', refs, of({}))).toBe(false)
  })
  it('lockInfo.via = 남은 레슨 판(레인 규칙이 걸린 판만), 다른 잠긴 판은 via 없음', () => {
    expect(lockInfo(lesson2, R, of({}))?.via).toEqual([lesson1])
    expect(lockInfo(mids[0], R, of({}))?.via).toEqual([lesson1, lesson2])
    expect(lockInfo(mids[0], R, of({ [lesson1]: 1 }))?.via).toEqual([lesson2])
    expect(lockInfo(intros[0], R, of({}))).not.toHaveProperty('via')
    expect(lockInfo(lesson1, R, of({}))).toBeNull()
  })
  it('맵·목록·직접 URL이 같은 판정: 레인 상태에서도 levelUnlocked = (lockInfo === null)', () => {
    const states: Record<string, number>[] = [{}, { [lesson1]: 1 }, { [lesson2]: 1 }, { [lesson1]: 1, [lesson2]: 2 }, { [mids[0]]: 1 }]
    for (const st of states) for (const l of R) expect(levelUnlocked(l.id, R, of(st)), l.id).toBe(lockInfo(l.id, R, of(st)) === null)
  })
  it('결과 판 다음 방: 다음 판이 열렸으면 그대로, 잠겼으면 그 뒤 첫 열림·미클리어 판, 없으면 hub, 마지막 판이면 null', () => {
    const st = { [lesson1]: 1, [lesson2]: 1 }
    const after2 = R.slice(R.findIndex((l) => l.id === lesson2) + 1)
    // W2가 잠긴 기기에서 레슨 둘째 판 클리어 → 바로 다음 intro 판(잠김)을 건너 첫 mid 판
    expect(after2[0].think).toBeUndefined()
    expect(resultNext(R, lesson2, of(st))).toMatchObject({ id: after2.find((l) => l.think)!.id })
    expect(resultNext(R, lesson1, of({ [lesson1]: 1 }))).toMatchObject({ id: lesson2 })
    // W2가 열렸으면 다음 판 그대로(지금과 같다)
    const five = Object.fromEntries(w1.slice(0, 5).map((id) => [id, 1]))
    expect(resultNext(R, lesson2, of({ ...five, ...st }))).toMatchObject({ id: after2[0].id })
    // 열린 판이 다 깨졌으면 /play
    expect(resultNext(R, lesson2, of({ ...st, ...Object.fromEntries(mids.map((id) => [id, 1])) }))).toBe('hub')
    expect(resultNext(R, R[R.length - 1].id, of({}))).toBeNull()
    expect(resultNext(R, w1[0], of({}))).toMatchObject({ id: w1[1] })
  })
})
