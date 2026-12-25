/**
 * 새 홈 「Pour」(리디자인 P6)의 순수 규칙 — 화면 컴포넌트(HomePour.tsx)는 이 값을 그리기만 한다. 테스트 home.test.tsx.
 */
import type { Material } from '@/lib/sand/materials'
import type { Stratum } from '@/lib/strata'
import { levelUnlocked, ordered, type LevelRef } from '@/lib/spill/client/catalog'
import { loadRecord, type StorageLike } from '@/lib/spill/play/progress'
import { starCount } from '@/lib/spill/play/score'

/* ---------- 시험관 랙(S7) ---------- */

export type RackTab = 'all' | 'powder' | 'liquid' | 'solid' | 'gas'
export const RACK_TABS: readonly { id: RackTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'powder', label: 'Powder' },
  { id: 'liquid', label: 'Liquid' },
  { id: 'solid', label: 'Solid' },
  { id: 'gas', label: 'Gas' },
]

/** 엔진 movement → 랙 탭. static은 사람 말로 Solid. */
export function tabOf(m: Pick<Material, 'movement'>): Exclude<RackTab, 'all'> {
  return m.movement === 'static' ? 'solid' : m.movement
}

/**
 * 랙 맨 앞 6관(#414): 390폭 첫 화면에 보이는 칸 수 = 6. 붓자마자 반응이 보이는 재료만 — 물+용암(증기·돌), 불, 씨앗+물(풀), 산.
 * 옛 순서(가루 5종 → water)에서는 lava·fire·acid가 가로 스크롤 뒤에 있었다(12-12 감사).
 */
export const RACK_FRONT = ['sand', 'water', 'lava', 'fire', 'seed', 'acid'] as const

/** 랙 순서: RACK_FRONT 먼저, 나머지는 가루 → 액체 → 고체 → 기체(같은 탭 안은 materials.ts 순서). 탭(Powder 등)은 이 순서를 거른다. */
const TAB_ORDER: Record<Exclude<RackTab, 'all'>, number> = { powder: 0, liquid: 1, solid: 2, gas: 3 }
export function rackOrder<T extends Pick<Material, 'movement' | 'slug'>>(mats: readonly T[]): T[] {
  const front = (s: string) => {
    const i = (RACK_FRONT as readonly string[]).indexOf(s)
    return i < 0 ? RACK_FRONT.length : i
  }
  return mats
    .filter((m) => m.slug !== 'empty')
    .map((m, i) => ({ m, i }))
    .sort((a, b) => front(a.m.slug) - front(b.m.slug) || TAB_ORDER[tabOf(a.m)] - TAB_ORDER[tabOf(b.m)] || a.i - b.i)
    .map((x) => x.m)
}

/** 옅은 재료(S1 보완): Bone 위에서 사라지는 색 — 관 안에 결 패턴을 깐다(이름 라벨은 모든 관에 항상). */
export const PALE: ReadonlySet<string> = new Set(['salt', 'steam', 'ice', 'metal'])

/* ---------- 붓 크기 점 3개 ---------- */

/** 점 3개 → 엔진 붓 반경(셀). 6이 옛 홈 기본값. */
export const BRUSH_SIZES = [
  { r: 3, label: 'Small brush' },
  { r: 6, label: 'Medium brush' },
  { r: 12, label: 'Large brush' },
] as const
export const DEFAULT_BRUSH = 6

/* ---------- 첫 방문 붓기 데모 ---------- */

export const DEMO_KEY = 'sl.pourdemo.v1'
export const DEMO_MS = 1500
export const NO_BRUSH = 0xffffffff

/** 데모 붓 자리(격자 비율, sway = 좌우로 흔드는 폭). 기본 = 빈 유리의 위쪽 가운데, 폭 ±6%. */
export type DemoAt = { x: number; y: number; sway?: number }
export const DEMO_AT_BLANK: DemoAt = { x: 0.5, y: 0.06 }

/**
 * 데모 붓의 시간표: 0~1.5초 동안 `at`(기본 위쪽 가운데)에서 한 줄기 붓는다(살짝 좌우로 흔들림).
 * 엔진의 기존 붓 API(brush.x/y/r/mat)를 사람 손 대신 세팅할 뿐 — 엔진 코드는 바꾸지 않는다.
 * 반환 null = 데모 끝(붓을 뗀다).
 */
export function demoBrush(elapsedMs: number, W: number, H: number, at: DemoAt = DEMO_AT_BLANK): { x: number; y: number; r: number } | null {
  if (elapsedMs < 0 || elapsedMs >= DEMO_MS) return null
  const f = elapsedMs / DEMO_MS
  return { x: Math.round(W * (at.x + (at.sway ?? 0.06) * Math.sin(f * Math.PI * 2))), y: Math.round(H * at.y), r: 9 }
}

/* ---------- 첫 장면(#414): 빈 유리 대신 용암 계단 ---------- */

/**
 * 해시에 장면이 없는 홈은 빈 검은 유리 대신 이 장면으로 시작한다(첫 5초 안에 'It reacts'가 보이게).
 *
 * 왜 갤러리 pick 그대로가 아닌가(카드 #414는 pick 1점이었다): 첫 후보 'molten cascade'(picks.ts 첫 점)를 그대로 올리면 그 위에 붓고 Share할 때
 * #g= 링크가 URL 예산(6000자)을 넘는다 — 실측 붓고 0.5~5초에 1.1~1.6배, 화약·불을 뺀 판도 1.0~1.3배(장면만 4.9KB, 돌아가며 입자가 늘어난다).
 * 그래서 molten cascade의 돌 선반 4장 구도(x·y 그대로)에 턱 있는 평평한 용암 웅덩이를 얹고, 턱 틈으로 아래 선반에 가는 용암 줄기가 떨어지게,
 * 바닥 선반엔 물 웅덩이를 둔 장면을 코드로 만든다: 정지 상태 170자, 그 위에 용암·물을 부어도 링크 1.5~2.1KB(빈 유리에서 같은 획 0.9~1.4KB).
 * 유리 칸 16~18%가 찬다. 직사각형뿐이라 파일·네트워크 없이 마운트 때 만들고 `#s=` 복원과 같은 `restored → eng.upload` 길로 올린다.
 * 팀 큐레이션 작품이 아니라 시작 소품이라 리믹스 계보(parent)는 달지 않는다.
 *
 * - tube = 장면이 올라오면 고를 관(사람이 먼저 고른 관이 있으면 그대로): 물은 용암에 닿으면 증기·돌이 된다 → 첫 붓기가 바로 반응한다.
 *   모래(옛 기본값)는 아무것과도 반응하지 않는다.
 * - demo = 첫 방문 데모 붓 자리: 맨 위 선반 용암 바로 위(약 30칸 위 — 1칸/틱이라 1초 안에 닿는다), 선반 폭을 훑어
 *   새 용암에 계속 닿게 한다(한 곳에 부으면 돌 껍질 위에 물이 고여 반응이 멈춘다).
 * 깨진 링크(없는 #s= id·디코드 실패 #g=)는 이 장면을 쓰지 않고 빈 홈 그대로다(골든셋 shareLinks.golden.test.ts) — 공유받은 장면으로 오해하지 않게.
 */
export const HOME_START = {
  tube: 'water',
  demo: { x: 0.74, y: 0.16, sway: 0.1 } as DemoAt,
} as const

/** 선반: 돌판 x0~x1(끝 포함), 윗면 y, 넘침 틈(L·R = 그쪽 턱 아래쪽이 뚫려 아래 선반으로 줄기가 떨어진다). */
const START_SHELVES: readonly { x0: number; x1: number; y: number; gap?: 'L' | 'R' }[] = [
  { x0: 720, x1: 1069, y: 151, gap: 'L' }, // → 둘째 선반 오른쪽
  { x0: 391, x1: 760, y: 271, gap: 'L' }, // → 셋째 선반 오른쪽
  { x0: 120, x1: 547, y: 401, gap: 'R' }, // → 넷째 선반 왼쪽
  { x0: 300, x1: 1040, y: 511 },
]
const SLAB = 18 // 돌판 두께
const POOL = 26 // 용암 깊이
const LIP = { w: 6, h: POOL + 6 } // 양 끝 턱
const GAP = 7 // 넘침 틈 높이

export type StartRect = readonly [slug: string, x0: number, y0: number, x1: number, y1: number]
/** 첫 장면 직사각형 표(격자 좌표, 끝 포함, 뒤가 앞을 덮는다). */
export const START_RECTS: readonly StartRect[] = [
  ...START_SHELVES.flatMap((s): StartRect[] => [
    ['stone', s.x0, s.y, s.x1, s.y + SLAB - 1],
    ['stone', s.x0, s.y - LIP.h, s.x0 + LIP.w - 1, s.y - 1],
    ['stone', s.x1 - LIP.w + 1, s.y - LIP.h, s.x1, s.y - 1],
    ['lava', s.x0 + LIP.w, s.y - POOL, s.x1 - LIP.w, s.y - 1],
    ...(s.gap === 'L' ? [['lava', s.x0, s.y - GAP, s.x0 + LIP.w - 1, s.y - 1] as StartRect] : []),
    ...(s.gap === 'R' ? [['lava', s.x1 - LIP.w + 1, s.y - GAP, s.x1, s.y - 1] as StartRect] : []),
  ]),
  ['stone', 120, 560, 1080, 577],
  ['stone', 120, 530, 125, 559],
  ['stone', 1075, 530, 1080, 559],
  ['water', 126, 540, 1074, 559],
]

/** 첫 장면 격자(셀 = 재료 번호, 수명 비트 0 — 링크 복원과 같은 모양). index는 slug → 엔진 재료 번호. */
export function startCells(W: number, H: number, index: (slug: string) => number): Uint32Array<ArrayBuffer> {
  const cells = new Uint32Array(W * H)
  for (const [slug, x0, y0, x1, y1] of START_RECTS) {
    const m = index(slug)
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) cells.fill(m, y * W + Math.max(0, x0), y * W + Math.min(W - 1, x1) + 1)
  }
  return cells
}

/**
 * 첫 장면을 올릴까: 해시에 장면 키(s=·g=)가 아예 없을 때만. 형식이 틀린 링크(5자 #s=·깨진 #g=)도 장면을 기대하고 온 것이라
 * 빈 홈 그대로 둔다(골든셋의 'blank' 기대값 유지).
 */
export function wantsStart(hash: string): boolean {
  return !/[#&][sg]=/.test(hash)
}

/** 데모를 돌릴까: 첫 방문(키 없음) + reduced-motion 아님 + 빈 캔버스(링크로 연 장면이 아님). */
export function shouldDemo(o: { seen: boolean; reducedMotion: boolean; restored: boolean }): boolean {
  return !o.seen && !o.reducedMotion && !o.restored
}

/* ---------- 진입 상태(B4 ④) ---------- */

export type Entry =
  | { kind: 'blank' }
  | { kind: 'start' } // 해시 없음 → 첫 장면(START_RECTS)을 올렸다. 헤드라인은 빈 홈과 같다
  | { kind: 'opening' } // 해시에 장면 링크가 있고 아직 불러오는 중
  | { kind: 'scene'; id: string; title: string; creatorName: string | null; remixCount: number }
  | { kind: 'link' }

export const HEADLINE = 'Pour something. It reacts.'
// 390에서 오른쪽 Puzzles 칩(#414)과 한 줄에 들어가는 길이(360폭까지 말줄임 없음)
export const HEADLINE_SUB = 'Pick a tube, drag on the glass.'
/** 무GPU(B4 ③, #414): 데일리만이 아니라 퍼즐 전체가 된다 — 1-1부터 시작하는 길이 주 CTA. */
export const NO_GPU_HEADLINE = 'The puzzles work here.'
export const NO_GPU_SUB = 'The sandbox can’t start in this browser, but every puzzle can.'
/** 무GPU 공유 장면(#498): 해시 장면이 있을 때만 표시하는 한 줄 안내. */
export const NO_GPU_SCENE_NOTE = 'This scene can be poured live in a WebGPU browser.'

export type NoGpuScene =
  | { kind: 'scene'; id: string; title: string; creatorName: string | null; imgSrc: string; alt: string }
  | { kind: 'link'; imgSrc: string; alt: string }

/** 무GPU 홈 헤드라인: 공유 장면이 열렸을 때만 그 장면의 제목·작성자(있을 때), 없으면 기존 무GPU 헤드라인 그대로. */
export function noGpuHeadline(scene: NoGpuScene | null): { title: string; sub: string } {
  if (!scene) return { title: NO_GPU_HEADLINE, sub: NO_GPU_SUB }
  if (scene.kind === 'scene') {
    return {
      title: scene.title || 'Untitled',
      sub: scene.creatorName ? `by ${scene.creatorName}` : 'From the gallery',
    }
  }
  return { title: 'A scene someone shared', sub: 'Made in Sandlab, sent as a link.' }
}

/**
 * 무GPU 분기(#498)에서 해시의 공유 장면(#s= · #g=)을 GPU 없이 읽어 미리보기 데이터로 만든다.
 * 정적 Sandlab pick은 네트워크 없이 즉시 반환하고, 일반 장면(#s=)은 AbortSignal과 함께 단건 API를 조회한다.
 * 해시에 장면이 없거나 취소됨·없는 id·깨진 #g=이면 null(오류 문구·빈 틀 0 — 기존 무GPU 홈 그대로 폴백).
 */
export async function resolveNoGpuScene(
  hash: string,
  deps: {
    w: number
    h: number
    sceneId: (h: string) => string | null
    hasLink: (h: string) => boolean
    getScene: (id: string, signal?: AbortSignal) => Promise<{ title?: string | null; creatorName?: string | null }>
    pickOf: (id: string) => { id: string; title: string; alt: string } | undefined
    pickThumb: (id: string) => string
    sandlabCreator: string
    readShare: () => Promise<{ cells: Uint32Array<ArrayBuffer>; w: number; h: number } | null>
    renderThumb: (cells: Uint32Array<ArrayBuffer>, w: number, h: number) => Promise<string>
    signal?: AbortSignal
  },
): Promise<NoGpuScene | null> {
  if (deps.signal?.aborted) return null
  const sid = deps.sceneId(hash)
  if (sid) {
    const pick = deps.pickOf(sid)
    if (pick) {
      return {
        kind: 'scene',
        id: pick.id,
        title: pick.title,
        creatorName: deps.sandlabCreator,
        imgSrc: deps.pickThumb(pick.id),
        alt: pick.alt,
      }
    }
    try {
      const sc = await deps.getScene(sid, deps.signal)
      if (deps.signal?.aborted) return null
      const title = (sc.title || '').trim() || 'Untitled'
      const creatorName = sc.creatorName ?? null
      return {
        kind: 'scene',
        id: sid,
        title,
        creatorName,
        imgSrc: `/api/scenes/${encodeURIComponent(sid)}/thumb`,
        alt: title,
      }
    } catch {
      return null
    }
  }
  if (deps.hasLink(hash)) {
    try {
      const dec = await deps.readShare()
      if (deps.signal?.aborted || !dec || dec.w !== deps.w || dec.h !== deps.h) return null
      const png = await deps.renderThumb(dec.cells, dec.w, dec.h)
      if (deps.signal?.aborted || !png) return null
      return {
        kind: 'link',
        imgSrc: `data:image/png;base64,${png}`,
        alt: 'A shared falling-sand scene',
      }
    } catch {
      return null
    }
  }
  return null
}
/** 모바일 첫 화면 퍼즐 진입점(#414) — 헤더 내비가 메뉴 시트에 숨는 폭(< 840px)에서만 보인다. */
export const PUZZLES_HREF = '/play'
/** 첫 레벨(무GPU 홈의 주 CTA). 레벨 id는 바꾸지 않는다. */
export const FIRST_LEVEL_ID = '1-1'

/** 헤드라인 두 줄(제목·부제). 높이는 항상 두 줄로 예약한다(CLS). */
export function entryHeadline(e: Entry): { title: string; sub: string } {
  if (e.kind === 'scene') {
    // 단건 조회 API가 creatorName을 싣는다(P9). 이름 없이 올린 작품은 null — 그때 '익명'이라고 단정하지 않는다
    const by = e.creatorName ? `by ${e.creatorName}` : 'From the gallery'
    const rx = e.remixCount === 1 ? '1 remix' : `${e.remixCount} remixes`
    return { title: e.title || 'Untitled', sub: `${by} · ${rx}` }
  }
  if (e.kind === 'opening') return { title: 'Opening a shared scene…', sub: 'One moment.' }
  if (e.kind === 'link') return { title: 'A scene someone shared', sub: 'Made in Sandlab, sent as a link.' }
  return { title: HEADLINE, sub: HEADLINE_SUB }
}

/* ---------- 벽 미리보기 대체(#414) ---------- */

/** 벽 목록이 실패하거나 비면 큐레이션 몇 점을 대신 건다(빈 상태 문구 0). picks.ts 순서(이웃 색조가 겹치지 않게 짠 순서) 앞에서. */
export const WALL_FALLBACK_N = 4
export function wallFallback<T>(picks: readonly T[], n = WALL_FALLBACK_N): T[] {
  return picks.slice(0, n)
}

/* ---------- 지층 띠(P2 readStrata — 띠 + "N days"만) ---------- */
// #414: 기록이 하나도 없으면(새 방문자) 띠를 그리지 않는다 — 'Your strata 0 days' 빈 상자는 '아무것도 없음'으로 읽혔다(12-12 감사).

/** 첫 기록일부터 오늘까지의 층(빠진 날 포함). 기록이 하나도 없으면 빈 배열. */
export function strataBand(strata: readonly Stratum[]): Stratum[] {
  const first = strata.findIndex((s) => !s.missed)
  return first < 0 ? [] : strata.slice(first)
}

export function daysLabel(strata: readonly Stratum[]): string {
  const n = strata.filter((s) => !s.missed).length
  return n === 1 ? '1 day' : `${n} days`
}

/* ---------- Continue · 다음 방(#464, D-1217-01 리텐션 2순위) ---------- */
// 지층 띠와 같은 규칙: 기록이 없으면(새 방문자·저장소 막힘) 구역째 없다. 서버 HTML·첫 렌더에는 늘 없다(HomeSections.ContinueRoom).

export type ContinueTarget = { href: string; label: string }
/** 다 깬 기기의 Continue — 전시실(/play)이 별 더 딸 '지금 방'을 고른다. 헤드라인 줄 Puzzles 칩과 같은 곳·같은 말. */
export const CONTINUE_ALL_HREF = PUZZLES_HREF

/**
 * 다시 온 사람이 홈에서 바로 이어 할 방 하나. 깬 판(별 ≥1)이 하나도 없으면 null.
 * 다음 방 = ordered 순서의 첫 '열림·미클리어' 판 — 열림은 catalog.levelUnlocked 그대로(복사 0, 해금 규칙이 바뀌면 저절로 따른다).
 * 다 깼으면 /play. 문구는 'Continue · <id> <name>' 하나.
 */
export function continueTarget<T extends LevelRef & { name: string }>(levels: readonly T[], starsOf: (id: string) => number): ContinueTarget | null {
  const list = ordered(levels)
  if (!list.some((l) => starsOf(l.id) > 0)) return null
  const next = list.find((l) => starsOf(l.id) === 0 && levelUnlocked(l.id, list, starsOf))
  if (!next) return { href: CONTINUE_ALL_HREF, label: 'Continue · Puzzles' }
  return { href: `/play/${next.id}`, label: `Continue · ${next.id} ${next.name}` }
}

/** 이 기기의 레벨 기록(spill.v1.lvl.*)을 읽기만 해서 continueTarget. 값 판정은 progress.loadRecord(깨진 기록 = 없음), 쓰기 0. */
export function continueFrom<T extends LevelRef & { name: string }>(levels: readonly T[], storage: StorageLike | null): ContinueTarget | null {
  const stars = new Map<string, number>()
  for (const l of levels) {
    const r = loadRecord(l.id, storage)
    if (r) stars.set(l.id, starCount(r.stars))
  }
  return continueTarget(levels, (id) => stars.get(id) ?? 0)
}

/* ---------- 해시 진입 ---------- */

/**
 * 같은 페이지에서 해시만 바뀐 경우(홈의 갤러리 카드 /#s=… 클릭) 장면을 다시 읽어야 하나.
 * 엔진은 마운트 때 한 번만 해시를 읽는다(옛 홈과 같음) — 그래서 장면 링크로 바뀌었으면 새로고침한다.
 * 우리가 replaceState로 바꾼 해시(공유 링크 만들기)는 hashchange가 안 나므로 여기 오지 않는다.
 */
export function hashNeedsReload(prev: string, next: string, sceneId: (h: string) => string | null): boolean {
  if (prev === next) return false
  const a = sceneId(prev)
  const b = sceneId(next)
  if (b && b !== a) return true
  return /[#&]g=/.test(next) && next !== prev
}

/**
 * P11 선택 관 붓기(S7): 12프레임 가로 스트립이 있는 재료(고체 6종은 없음 — scripts/capture-posters.mjs --strips).
 * 파일 목록과 같아야 한다(home.test가 public/ui-next/posters/strips/와 대조).
 */
export const STRIP_SLUGS: ReadonlySet<string> = new Set(['acid', 'ash', 'fire', 'gunpowder', 'lava', 'oil', 'salt', 'sand', 'seed', 'smoke', 'steam', 'water'])
export const STRIP_FRAMES = 12
/** 한 번 붓는 길이. 900ms(보상 최대 토큰) 안, 12프레임 ≈ 15fps — 엔진 캔버스 옆 주변 시야에서 짧게. */
export const STRIP_MS = 720
/** 누른 뒤 이 안에 스트립이 도착(디코드까지)하면 재생, 늦으면 건너뛴다(뒤늦게 혼자 움직이는 관 없음). */
export const STRIP_WAIT_MS = 300
/** 첫 획 뒤 유휴 시간에 미리 받는 관 수(지금 탭 앞쪽 = 390폭 첫 화면에 보이는 관 수). */
export const STRIP_WARM = 6

/**
 * 붓기 재생 여부. hardwareConcurrency로 저사양을 거르지 않는다 — WebKit은 코어 8개 미만이면 늘 4를 돌려줘
 * 모든 iPhone이 '저사양'이 되고 옥타코어 저가 안드로이드는 통과한다(P11 반증 리서치, NavigatorBase.cpp).
 */
export function shouldPour(o: { slug: string; already: boolean; reducedMotion: boolean; saveData: boolean }): boolean {
  return STRIP_SLUGS.has(o.slug) && !o.already && !o.reducedMotion && !o.saveData
}

/** 유휴 시간에 미리 받을 스트립: 지금 보이는 순서 앞쪽에서 스트립 있는 것만 n개. Save-Data면 0. */
export function warmList(shown: readonly string[], saveData: boolean, n = STRIP_WARM): string[] {
  if (saveData) return []
  return shown.slice(0, n).filter((s) => STRIP_SLUGS.has(s))
}

/**
 * 툴바 로빙(WAI-ARIA toolbar): 좌우 화살표·Home·End로 포커스만 옮긴다(선택은 Enter/Space = 버튼 클릭).
 * radiogroup이 아닌 이유: 화살표가 곧 선택이라 18관을 지나며 재료가 계속 바뀌고, Erase 때 '선택 없음'을 못 나타낸다.
 */
export function rovingNext(key: string, i: number, n: number): number {
  if (n <= 0) return -1
  if (key === 'ArrowRight') return (i + 1) % n
  if (key === 'ArrowLeft') return (i - 1 + n) % n
  if (key === 'Home') return 0
  if (key === 'End') return n - 1
  return -1
}

/** Tab 정지점이 될 관: 마지막으로 포커스한 관 → 선택된 관 → 맨 앞(지금 탭에 보이는 것 중에서). */
export function rovingStop(shown: readonly string[], focused: string | null, sel: string): string | null {
  if (focused && shown.includes(focused)) return focused
  if (shown.includes(sel)) return sel
  return shown[0] ?? null
}
