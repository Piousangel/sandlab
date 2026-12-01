/**
 * /play 전시실(리디자인 P8) 순수 계산 — 월드 카드·잠금·'곧 공개' 칸·주 행동 하나.
 * 잠금 규칙은 prod 목록(LevelList)과 같은 catalog 함수(worldUnlocked·levelOpen)를 그대로 쓴다.
 * 안내 문구만 새로: prod lockMessage는 별 기호 글리프를 쓰므로 새 셸 규칙(기호 아이콘 금지)에 걸린다 → 같은 조건을 말로.
 */
import { groupByWorld, levelOpen, worldUnlocked } from '@/lib/spill/client/catalog'
import type { PlayGalleryLevel } from '../shell/playTypes'

/** 마지막 월드가 이 수보다 적으면 '곧 공개' 칸을 붙인다(월드 1 = 10칸 기준). */
export const WORLD_SIZE = 10
/** '곧 공개' 수 상한 — 화면은 이제 수와 상관없이 길 끝 '파는 중' 표지 하나만 그린다(#175). 0이면 표지 없음. */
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
   * from = 앞 월드에서 아직 3별이 아닌 방(별을 더 딸 수 있는 곳, 앞에서부터). 잠김 여부 자체는 catalog.worldUnlocked가 정한다.
   */
  sealed: { need: number; have: number; from: string[] } | null
  /** 방이 다 3별(더 할 일 없음) — 화면은 간판 + 요약 한 줄로 접는다(펼치기 가능, 접힘 상태는 저장하지 않는다) */
  done: boolean
}

/** 잠긴 칸 안내 — 조건은 catalog.worldUnlocked와 같다(앞 월드 레벨당 2별). */
export function lockText(world: number, levels: readonly { world: number }[]): string {
  const need = levels.filter((l) => l.world === world - 1).length * 2
  return `Earn ${need} stars in World ${world - 1} to open this room.`
}

/**
 * 잠긴 월드 간판 문장(lockText 확장, #162·#175) — 어느 방이 몇 별에서 열리는지 + 지금 몇 별인지 + 어느 방에서 더 딸 수 있는지.
 * 맛보기로 열린 첫 방은 문장에서 빼고 잠긴 방 범위만 말한다('SEALED'와 '2-1 is open'이 모순으로 읽히던 지적, #175).
 * 조건 수치는 galleryWorlds가 worldUnlocked와 같은 규칙(앞 월드 레벨당 2별)으로 채운 sealed에서만 읽는다.
 */
export function sealText(w: Pick<GalleryWorld, 'world' | 'sealed' | 'cells'>): string {
  if (!w.sealed) return ''
  const { need, have, from } = w.sealed
  const shut = w.cells.filter((c) => !c.open)
  const what = shut.length === 0 ? 'The rest' : shut.length === 1 ? shut[0].id : `Rooms ${shut[0].id} to ${shut[shut.length - 1].id}`
  const head = `${what} open${shut.length === 1 ? 's' : ''} at ${need} stars from World ${w.world - 1}`
  if (have >= need) return `${head}. Open World ${w.world - 1} first.`
  if (have === 0 || from.length === 0) return `${head}.`
  const rooms = from.length === 1 ? from[0] : `${from.slice(0, -1).join(', ')} or ${from[from.length - 1]}`
  return `${head}: ${need - have} more from ${rooms}.`
}

/** 잠긴 월드 간판 머리 라벨(#175) — 'SEALED' 대신 열리기까지 남은 별(맛보기 방과 모순 없음). */
export function sealKicker(w: Pick<GalleryWorld, 'world' | 'sealed'>): string {
  if (!w.sealed) return `World ${w.world}`
  const left = w.sealed.need - w.sealed.have
  return left > 0 ? `World ${w.world} · ${left} ${left === 1 ? 'star' : 'stars'} to open` : `World ${w.world} · not open yet`
}

export function clampStars(n: number | undefined): number {
  return Math.max(0, Math.min(3, Math.round(n ?? 0)))
}

export function galleryWorlds(levels: readonly PlayGalleryLevel[], starsOf: (id: string) => number): GalleryWorld[] {
  const of = (id: string) => clampStars(starsOf(id))
  const groups = groupByWorld(levels)
  const worlds = groups.map((g, gi) => {
    const open = worldUnlocked(g.world, levels, of)
    const last = gi === groups.length - 1
    const prev = levels.filter((l) => l.world === g.world - 1)
    return {
      world: g.world,
      name: g.name,
      blurb: WORLD_BLURB[g.world] ?? '',
      got: g.levels.reduce((n, l) => n + of(l.id), 0),
      total: g.levels.length * 3,
      cells: g.levels.map((l, i): GalleryCell => {
        const o = levelOpen(open, i)
        const stars = of(l.id)
        return { id: l.id, name: l.name, n: i + 1, stars, open: o, guide: l.guide, state: !o ? 'locked' : stars > 0 ? 'clear' : 'open' }
      }),
      soon: last && g.world > 1 ? Math.min(SOON_MAX, Math.max(0, WORLD_SIZE - g.levels.length)) : 0,
      lock: lockText(g.world, levels),
      sealed: open
        ? null
        : {
            need: prev.length * 2,
            have: prev.reduce((n, l) => n + of(l.id), 0),
            // 별을 더 딸 수 있는 방: 깬 방 중 3별 아닌 것 먼저(이미 아는 방), 없으면 안 깬 방 — 문장에는 앞 3개만
            from: [...prev.filter((l) => of(l.id) > 0 && of(l.id) < 3), ...prev.filter((l) => of(l.id) === 0)].slice(0, 3).map((l) => l.id),
          },
      done: g.levels.length > 0 && g.levels.every((l) => of(l.id) === 3),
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
