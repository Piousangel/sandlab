/**
 * /play 전시실(리디자인 P8) 순수 계산 — 월드 카드·잠금·'곧 공개' 칸·주 행동 하나.
 * 잠금 규칙은 목록(LevelIndex)·직접 URL 띠(LockBand)와 같은 catalog 함수 하나(levelUnlocked·worldLock)를 그대로 쓴다(#413).
 * 안내 문구만 여기서 말로 만든다(새 셸 규칙: 기호 아이콘 금지).
 */
import { THINK_PATH, clearsNeeded, groupByWorld, levelUnlocked, lockInfo, viaText, worldLock, worldUnlocked } from '@/lib/spill/client/catalog'
import type { PlayGalleryLevel } from '../shell/playTypes'

/** 마지막 월드가 이 수보다 적으면 '곧 공개' 칸을 붙인다(월드 1 = 10칸 기준). */
export const WORLD_SIZE = 10
/** '곧 공개' 칸 수 상한 — 실제 레벨이 아닌 칸을 늘어놓지 않는다(가짜 레벨 금지, 줄 하나를 채우는 정도). */
export const SOON_MAX = 2

/**
 * 칸 상태 4단(play-ui-v3 #161) — 화면은 색이 아니라 형태로 가른다:
 * clear = 깬 방(채운 별, 3별이면 금빛 액자) · next = 지금 방(하나뿐, 들림+깃발) · open = 열렸지만 안 깬 방(음각 빈 별) · locked = 걸쇠.
 */
export type CellState = 'clear' | 'next' | 'open' | 'locked'

export interface GalleryCell {
  id: string
  name: string
  /** 월드 안 순번(1부터) */
  n: number
  stars: number
  open: boolean
  guide: boolean
  state: CellState
  /** tier mid 이상 — 명판 아래 'Think' 글줄(D-1217-01). 서버가 계산한 refs의 think 그대로 */
  think: boolean
  /** 'New' 표 — 빌드 시점 목록 마지막 1판, 걸쇠 칸·잠긴 월드 작은 칸에는 0(날짜 기반 0, D-1217-01) */
  isNew: boolean
  /** 잠긴 칸 안내 — Think path 레인 규칙이 걸린 칸은 남은 레슨 판('Clear 2-5 first …'), 나머지는 월드 문장(GalleryWorld.lock) */
  lock: string
}

/** 월드 간판 한 줄 소개(#162, 시안 A2) — 없는 월드는 빈 문자열(간판에서 줄을 그리지 않는다). */
export const WORLD_BLURB: Record<number, string> = {
  1: 'Water finds the lowest way down.',
  2: 'Heat changes what holds and what gives.',
}

export interface GalleryWorld {
  world: number
  name: string
  blurb: string
  got: number
  total: number
  cells: GalleryCell[]
  soon: number
  /** 잠긴 칸을 눌렀을 때 안내 */
  lock: string
  /**
   * 월드가 잠겼으면(첫 칸만 맛보기로 열림) 해금 조건 — 화면은 걸쇠 간판 + 접힌 한 줄로 그린다.
   * need·have = 앞 월드 클리어 수(필요·지금), from = 앞 월드에서 아직 안 깬 방(앞에서부터 3개). 값은 catalog.worldLock 그대로.
   */
  sealed: { need: number; have: number; from: string[] } | null
  /** 방이 다 3별(더 할 일 없음) — 화면은 간판 + 요약 한 줄로 접는다(펼치기 가능, 접힘 상태는 저장하지 않는다) */
  done: boolean
  /**
   * Think path 표시 칸 id(상수 THINK_PATH 3칸, D-1217-01) — 이 월드가 잠겼고 세 판이 다 이 월드에 있을 때만, 아니면 null.
   * 화면은 간판 바로 아래 한 줄로 그리고 선반에서는 뺀다(같은 칸 두 번 0). 월드가 열리면 null(지도에 그대로 있다).
   */
  path: string[] | null
}

/** 잠긴 칸 안내 — 조건은 catalog.worldUnlocked와 같다(앞 월드 클리어 수, #413). */
export function lockText(world: number, levels: readonly { id: string; world: number }[]): string {
  return `Clear ${clearsNeeded(world, levels)} rooms in World ${world - 1} to open this room.`
}

/**
 * 잠긴 월드 간판 문장(lockText 확장, #162) — 몇 방을 깨면 열리는지 + 지금 몇 방인지 + 어느 방을 깨면 되는지.
 * 수치는 galleryWorlds가 catalog.worldLock으로 채운 sealed에서만 읽는다. 직접 URL 띠(LockBand)도 같은 문장을 쓴다.
 */
export function sealText(w: Pick<GalleryWorld, 'world' | 'sealed'>): string {
  if (!w.sealed) return ''
  const { need, have, from } = w.sealed
  const head = `Opens after ${need} cleared rooms in World ${w.world - 1}. You have ${have}`
  if (have >= need) return `${head}. Open World ${w.world - 1} first.`
  if (have === 0 || from.length === 0) return `${head}.`
  const rooms = from.length === 1 ? from[0] : `${from.slice(0, -1).join(', ')} or ${from[from.length - 1]}`
  return `${head}: ${need - have} more from ${rooms}.`
}

export function clampStars(n: number | undefined): number {
  return Math.max(0, Math.min(3, Math.round(n ?? 0)))
}

/** 잠긴 칸 안내 문장 — 레인 규칙이 걸린 칸(via)은 남은 레슨 판, 나머지는 월드 문장. */
export function cellLockText(via: readonly string[] | undefined, world: number, levels: readonly { id: string; world: number }[]): string {
  return via ? `${viaText(via)} to open this room.` : lockText(world, levels)
}

export function galleryWorlds(levels: readonly PlayGalleryLevel[], starsOf: (id: string) => number): GalleryWorld[] {
  const of = (id: string) => clampStars(starsOf(id))
  const groups = groupByWorld(levels)
  const newest = groups[groups.length - 1]?.levels.at(-1)?.id
  const worlds = groups.map((g, gi) => {
    const open = worldUnlocked(g.world, levels, of)
    const lock = open ? null : worldLock(g.world, levels, of)
    const last = gi === groups.length - 1
    return {
      world: g.world,
      name: g.name,
      blurb: WORLD_BLURB[g.world] ?? '',
      got: g.levels.reduce((n, l) => n + of(l.id), 0),
      total: g.levels.length * 3,
      cells: g.levels.map((l, i): GalleryCell => {
        const o = levelUnlocked(l.id, levels, of)
        const stars = of(l.id)
        return {
          id: l.id,
          name: l.name,
          n: i + 1,
          stars,
          open: o,
          guide: l.guide,
          state: !o ? 'locked' : stars > 0 ? 'clear' : 'open',
          think: !!l.think,
          isNew: o && !lock && l.id === newest,
          lock: o ? '' : cellLockText(lockInfo(l.id, levels, of)?.via, g.world, levels),
        }
      }),
      soon: last && g.world > 1 ? Math.min(SOON_MAX, Math.max(0, WORLD_SIZE - g.levels.length)) : 0,
      lock: lockText(g.world, levels),
      sealed: lock && { need: lock.need, have: lock.have, from: lock.from },
      done: g.levels.length > 0 && g.levels.every((l) => of(l.id) === 3),
      path: lock && THINK_PATH.every((id) => g.levels.some((l) => l.id === id)) ? [...THINK_PATH] : null,
    }
  })
  const nx = nextRoom(worlds)
  if (nx) nx.state = 'next'
  return worlds
}

/**
 * '지금 방' 하나: 열린 칸 중 아직 안 깬 첫 방 → 없으면 3별 아닌 첫 열린 방 → 없으면 null(전부 3별).
 * 앞쪽 1~2별 방은 '별 더 따기'라 진행 방향이 아니다(v3 #161 — 17/30 진행이면 1-4가 아니라 1-8).
 */
export function nextRoom(worlds: readonly { cells: GalleryCell[] }[]): GalleryCell | null {
  const cells = worlds.flatMap((w) => w.cells)
  return cells.find((c) => c.open && c.stars === 0) ?? cells.find((c) => c.open && c.stars < 3) ?? null
}

/**
 * 화면의 주 행동 하나(높이 고정 — 진행 상태가 읽힌 뒤 문구만 바뀐다, CLS 0).
 * 기록 없음 → 첫 레벨, 진행 중 → '지금 방'(nextRoom), 전부 3별 → 오늘의 데일리.
 */
export function primaryAction(worlds: readonly GalleryWorld[]): { href: string; label: string } {
  const cells = worlds.flatMap((w) => w.cells)
  if (cells.length === 0) return { href: '/daily', label: "Play today's daily" }
  const any = cells.some((c) => c.stars > 0)
  const first = cells[0]
  if (!any) return { href: `/play/${first.id}`, label: `Start with ${first.id} ${first.name}` }
  const next = nextRoom(worlds)
  if (!next) return { href: '/daily', label: "Every room solved. Play today's daily" }
  return { href: `/play/${next.id}`, label: `Continue with ${next.id} ${next.name}` }
}
