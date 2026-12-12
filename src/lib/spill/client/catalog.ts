export interface LevelRef {
  id: string
  world: number
}

const NAMES: Record<number, string> = { 1: 'Flow', 2: 'Spark', 3: 'Frost & Magma', 4: 'Corrode' }

export interface WorldGroup<T extends LevelRef = LevelRef> {
  world: number
  name: string
  levels: T[]
}

export function worldName(world: number): string {
  return NAMES[world] ?? `World ${world}`
}

export function groupByWorld<T extends LevelRef>(levels: readonly T[]): WorldGroup<T>[] {
  const map = new Map<number, T[]>()
  for (const l of levels) {
    const g = map.get(l.world)
    if (g) g.push(l)
    else map.set(l.world, [l])
  }
  return [...map.keys()].sort((a, b) => a - b).map((world) => ({ world, name: worldName(world), levels: map.get(world)! }))
}

export function ordered<T extends LevelRef>(levels: readonly T[]): T[] {
  return groupByWorld(levels).flatMap((g) => g.levels)
}

export function levelById<T extends LevelRef>(levels: readonly T[], id: string): T | undefined {
  return levels.find((l) => l.id === id)
}

export function nextLevel<T extends LevelRef>(levels: readonly T[], id: string): T | null {
  const list = ordered(levels)
  const i = list.findIndex((l) => l.id === id)
  return i >= 0 && i + 1 < list.length ? list[i + 1] : null
}

/**
 * 다음 월드가 열리는 앞 월드 클리어 판 수(D-1212-01: 'W1 20★' → 'W1 5판 클리어'). 앞 월드 판이 이보다 적으면 그 월드 전부.
 * 예전 규칙(앞 월드 레벨당 2★)을 채운 사람은 새 규칙도 채운다 — W1 10판에서 20★면 최소 7판 클리어(3★×6 + 2★). 저장 키·형식은 그대로.
 */
export const UNLOCK_CLEARS = 5

const inWorld = (levels: readonly LevelRef[], world: number) => levels.filter((l) => l.world === world)

/** world를 여는 데 필요한 앞 월드 클리어 수. */
export function clearsNeeded(world: number, levels: readonly LevelRef[]): number {
  return Math.min(UNLOCK_CLEARS, inWorld(levels, world - 1).length)
}

/** world 안에서 깬 판 수(별 ≥1 = 클리어). */
export function clearsIn(world: number, levels: readonly LevelRef[], starsOf: (id: string) => number): number {
  return inWorld(levels, world).filter((l) => starsOf(l.id) > 0).length
}

export function worldUnlocked(world: number, levels: readonly LevelRef[], starsOf: (id: string) => number): boolean {
  if (world <= 1) return true
  if (inWorld(levels, world - 1).length === 0) return true
  return clearsIn(world - 1, levels, starsOf) >= clearsNeeded(world, levels) && worldUnlocked(world - 1, levels, starsOf)
}

/** 잠긴 월드도 첫 레벨은 맛보기로 항상 열려 있다(2-1이 잠금 뒤에 숨어 아무도 못 보는 것을 막는다). */
export function levelOpen(worldOpen: boolean, indexInWorld: number): boolean {
  return worldOpen || indexInWorld === 0
}

/**
 * 판 하나의 잠김 판정 — 맵·목록·직접 URL이 모두 이 함수 하나를 쓴다(#413).
 * 열림 = 월드가 열렸거나, 월드 첫 판(맛보기)이거나, 이미 깬 판(데일리로 먼저 깬 W2 판 등). 모르는 id는 잠글 근거가 없어 열림.
 */
export function levelUnlocked(id: string, levels: readonly LevelRef[], starsOf: (id: string) => number): boolean {
  const l = levels.find((x) => x.id === id)
  if (!l || starsOf(id) > 0) return true
  return levelOpen(worldUnlocked(l.world, levels, starsOf), inWorld(levels, l.world).indexOf(l))
}

/** 잠긴 판의 해금 진척(앞 월드 클리어 수 have/need, 더 깰 수 있는 앞 월드 판 from — 앞에서부터 3개). 열린 판이면 null. */
export interface LockInfo {
  world: number
  need: number
  have: number
  from: string[]
}

export function lockInfo(id: string, levels: readonly LevelRef[], starsOf: (id: string) => number): LockInfo | null {
  const l = levels.find((x) => x.id === id)
  if (!l || levelUnlocked(id, levels, starsOf)) return null
  return worldLock(l.world, levels, starsOf)
}

/** 월드 단위 해금 진척 — 맵 간판(잠긴 월드)과 lockInfo가 같은 값을 쓴다. */
export function worldLock(world: number, levels: readonly LevelRef[], starsOf: (id: string) => number): LockInfo {
  const prev = inWorld(levels, world - 1)
  return {
    world,
    need: clearsNeeded(world, levels),
    have: clearsIn(world - 1, levels, starsOf),
    from: prev.filter((p) => starsOf(p.id) === 0 && levelUnlocked(p.id, levels, starsOf)).slice(0, 3).map((p) => p.id),
  }
}

export function lockMessage(world: number, levels: readonly LevelRef[]): string {
  return `Clear ${clearsNeeded(world, levels)} levels in W${world - 1}`
}
