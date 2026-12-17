export interface LevelRef {
  id: string
  world: number
  /**
   * tier mid 이상 판(Think path, D-1217-01). 서버가 레벨 정의의 tier에서 계산해 boolean 하나만 넘긴다
   * — difficulty.json·레벨 정의는 클라이언트로 보내지 않는다. Think 배지와 레인 해금이 이 값만 본다.
   */
  think?: boolean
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
 * Think path 레슨 2판(#212, D-1217-01) — 차례로 연다: 첫 판은 늘 열림, 둘째 판은 첫 판 클리어 뒤,
 * 같은 월드의 think 판(tier mid 이상) 전부는 둘 다 깬 뒤 함께(mid끼리 사슬 0). 월드 열림·맛보기·이미 깬 판 규칙에 OR로 더한다.
 * mid 판 목록은 tier에서 유도한다(id 하드코딩 0) — 새 mid 판이 들어와도 이 상수는 그대로다.
 */
export const THINK_LESSONS = ['2-5', '2-6'] as const

/** Think path 표시 3칸(상수, D-1217-01) — 화면(/play 잠긴 W2 간판 아래 한 줄)만 쓴다. 해금은 THINK_LESSONS + think 판. */
export const THINK_PATH = [...THINK_LESSONS, '2-8'] as const

/** 레인 규칙이 이 판을 여는 데 필요한 레슨 판 — 레인 밖이면 null. 레슨 판이 목록에 없으면 레인이 없다. */
function laneNeeds(l: LevelRef, levels: readonly LevelRef[]): readonly string[] | null {
  const first = levels.find((x) => x.id === THINK_LESSONS[0])
  if (!first || THINK_LESSONS.some((id) => !levels.some((x) => x.id === id))) return null
  const i = (THINK_LESSONS as readonly string[]).indexOf(l.id)
  if (i >= 0) return THINK_LESSONS.slice(0, i)
  return l.think && l.world === first.world ? THINK_LESSONS : null
}

/** 레인 규칙이 걸린 판이면 아직 안 깬 레슨 판(빈 배열 = 레인으로 열림), 레인 밖이면 null. */
function laneVia(l: LevelRef, levels: readonly LevelRef[], starsOf: (id: string) => number): string[] | null {
  const needs = laneNeeds(l, levels)
  return needs && needs.filter((id) => starsOf(id) === 0)
}

/**
 * 판 하나의 잠김 판정 — 맵·목록·직접 URL이 모두 이 함수 하나를 쓴다(#413).
 * 열림 = 월드가 열렸거나, 월드 첫 판(맛보기)이거나, 이미 깬 판(데일리로 먼저 깬 W2 판 등)이거나, Think path 레슨을 마친 판(D-1217-01).
 * 모르는 id는 잠글 근거가 없어 열림.
 */
export function levelUnlocked(id: string, levels: readonly LevelRef[], starsOf: (id: string) => number): boolean {
  const l = levels.find((x) => x.id === id)
  if (!l || starsOf(id) > 0) return true
  if (levelOpen(worldUnlocked(l.world, levels, starsOf), inWorld(levels, l.world).indexOf(l))) return true
  return laneVia(l, levels, starsOf)?.length === 0
}

/**
 * 잠긴 판의 해금 진척(앞 월드 클리어 수 have/need, 더 깰 수 있는 앞 월드 판 from — 앞에서부터 3개). 열린 판이면 null.
 * via = Think path 레인 규칙이 걸린 판(레슨 둘째 판·같은 월드 think 판)의 남은 레슨 판 — 있으면 띠는 'Clear 2-5 first' 한 문장만 보인다.
 */
export interface LockInfo {
  world: number
  need: number
  have: number
  from: string[]
  via?: string[]
}

export function lockInfo(id: string, levels: readonly LevelRef[], starsOf: (id: string) => number): LockInfo | null {
  const l = levels.find((x) => x.id === id)
  if (!l || levelUnlocked(id, levels, starsOf)) return null
  const via = laneVia(l, levels, starsOf)
  return via ? { ...worldLock(l.world, levels, starsOf), via } : worldLock(l.world, levels, starsOf)
}

/** 레인 띠·잠긴 칸 문장(D-1217-01): 'Clear 2-5 first' / 'Clear 2-5 and 2-6 first'. */
export function viaText(via: readonly string[]): string {
  return `Clear ${via.join(' and ')} first`
}

/**
 * 결과 판 '다음 방'(D-1217-01) — 다음 판이 열렸으면 그 판, 잠겼으면 목록 순서로 그 뒤 첫 '열림·미클리어' 판(W2 잠긴 기기에서 2-6 → 2-8),
 * 그것도 없으면 'hub'(/play). 마지막 판이면 null(지금처럼 오늘의 데일리). 서버 'Next:' 링크·설명 패널은 이 함수를 쓰지 않는다(기록을 모름).
 */
export function resultNext<T extends LevelRef>(levels: readonly T[], id: string, starsOf: (id: string) => number): T | 'hub' | null {
  const list = ordered(levels)
  const i = list.findIndex((l) => l.id === id)
  if (i < 0 || i + 1 >= list.length) return null
  if (levelUnlocked(list[i + 1].id, list, starsOf)) return list[i + 1]
  return list.slice(i + 1).find((l) => starsOf(l.id) === 0 && levelUnlocked(l.id, list, starsOf)) ?? 'hub'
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
