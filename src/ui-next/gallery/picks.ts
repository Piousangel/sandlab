/**
 * 갤러리 큐레이션 "Sandlab pick" 12점(계획서 P9). 저장소 안 정적 데이터 — prod D1에 새 장면을 쓰지 않는다.
 *
 * - 장면 = 이미 공개된 갤러리 id. 전부 팀(아트 카운슬, 2026-08 라운드 1~6 — 인계서 이력)이 만들어 올린 작품이라
 *   작성자 표기 "Sandlab"이 사실이다(올릴 때 이름 없이 올려 D1의 creator_name은 비어 있다 → 홈 진입 부제는 이 목록으로 채운다).
 *   존재 확인은 prod GET(/api/scenes/:id)으로만 했다(2026-11-20).
 * - 썸네일 = 로컬 실엔진 캡처(프리뷰 홈 `/#s=<id>`를 헤드리스 크로미움 Metal WebGPU로 열어 1.5초 돌린 우물 캔버스) → webp 640×320(1점만 560),
 *   개당 ≤ 20KB. 재생성: scripts/capture-wall.cjs(설명은 그 파일 머리말).
 * - 제목은 D1에 올린 그대로(소문자 포함) — 홈 진입 제목과 같게.
 * - 순서 = 이웃끼리 색조가 겹치지 않게(따뜻함·차가움·무채를 번갈아). `tone`은 캡처에서 잰 대표 색(채도 0.25 이상 픽셀의 평균 색상각)
 *   + 눈으로 본 팔레트 — 화면에는 안 쓰고 다양성 검토·테스트용.
 */
export const SANDLAB_CREATOR = 'Sandlab'

/**
 * alt·note(D-1202-09 #204): 캡처에 실제로 보이는 것만 쓴다(재료 이름은 제목·tone·캡처 색과 맞는 것만). 화면 카드에 note 한두 문장,
 * 썸네일 alt에 장면 묘사 — /gallery 본문이 큐레이션 12점의 설명을 갖게 한다(12-02 실측 132단어).
 */
export type Pick = { id: string; title: string; tone: string; alt: string; note: string }

export const PICKS: readonly Pick[] = [
  { id: 'LmIK_BTArCk', title: 'molten cascade', tone: 'yellow lava 49°', alt: 'Glowing yellow lava spread across four grey stone shelves, dripping in orange streams from the shelf edges', note: 'Lava poured onto stacked stone shelves heaps up in soft mounds, then spills off each edge in bright drips. The still shows it 1.5 seconds in; press Play to watch it keep moving.' },
  { id: 'm71SWxdb9sc', title: 'deep drift', tone: 'sky-blue water 204°', alt: 'A wide blue pool with two pale round stones floating on its surface and a white lattice sunk below one plume', note: 'A calm blue sea with two moon-like stones resting on top. A pale column sinks under the right-hand stone and settles as a white lattice on the way down.' },
  { id: 'rIxeixvTdzg', title: 'Bramble Crown', tone: 'amber wood 34°', alt: 'A brown tree of branching wood lines fanning up and left from a single root, with faint dotted twigs between them', note: 'One stroke of wood at the bottom splits again and again into a crown of branches. The dotted lines between them are thin twigs that fill the empty sky.' },
  { id: 'byF1YyDKtUo', title: 'Descending Glowvines', tone: 'lime glow on slate 90°', alt: 'Dark slate columns hanging from the top, wrapped in orange spirals with white beads and dripping lime-green glow', note: 'Grey pillars hang from the ceiling like roots, each wound with a spiral vine. Green glow seeps from the coils and gathers in small piles on the floor.' },
  { id: 'laZ7c3B20l4', title: 'Quench', tone: 'orange beam into teal 177°', alt: 'An orange beam of fire slanting down into dark teal water, bursting into a glowing splash at the waterline', note: 'A single diagonal stream of fire dives into still water. Where it lands the surface boils into a flare of sparks, and a grey haze drifts off to the left.' },
  { id: 'iSYHbdYprI8', title: 'Frozen Tide', tone: 'silver monochrome', alt: 'A grey monochrome landscape of layered zigzag mountains under a large pale moon', note: 'Three bands of grey peaks stacked from light to dark, with a full moon caught in the top ridge. The whole scene is drawn in greys, with no colour at all.' },
  { id: 'OrvXQ1OIu9E', title: 'light waves', tone: 'green, orange and white bands 53°', alt: 'Wavy bands of white, green and orange crossing a black field, with green dust falling between the waves', note: 'Three ribbons of material weave over and under each other across the glass. Green grains shake loose where the bands cross and fall in thin curtains.' },
  { id: 'KrL2Zri9mFk', title: 'Abyssal Bell', tone: 'navy with green tendrils 202°', alt: 'A huge jellyfish under a band of blue water, with a glowing core and long white tendrils, and a small jellyfish to its right', note: 'A giant jellyfish hangs under the surface with a glowing heart and trailing white tendrils, while green growth climbs its strands. A tiny one drifts on the right.' },
  { id: 'YVMAgr-Rhko', title: 'Bioluminescent Mushroom Grove', tone: 'grey field, lime caps 75°', alt: 'Pale-capped mushrooms with brown stems inside dark cases on a grey field, under a strip of bright green growth', note: 'Small mushrooms with white caps and wooden stems sit in dark pockets of a grey field. Lime light leaks from a few of them and from the moss band above.' },
  { id: 'PAwj98FASEE', title: 'crystal grotto', tone: 'white ice over pale blue 204°', alt: 'White ice spikes hanging from the ceiling and rising from a blue pool, with a bright starburst of ice in the middle', note: 'A cave of icicles above and below, framing a thin strip of blue water. In the open space between them a single snowflake of ice bursts outward.' },
  { id: 'rEi8KjPA8mU', title: 'Narrow Gauge', tone: 'warm wood lines on black 33°', alt: 'A wooden railway track drawn in perspective toward a vanishing point, lined with small lamps, on black', note: 'Thin wooden rails and sleepers run straight into the distance, with little lamp posts along both sides. A tiny cart waits at the bottom right.' },
  { id: '832_afMsVeU', title: 'After Hours', tone: 'slate city, lit windows', alt: 'A skyline of pale grey stone towers on black, with small warm lights in the windows', note: 'A night city built from columns of stone, one tower taller than the rest. Warm sparks dot the windows, like a few offices still lit late at night.' },
]

const PICK_IDS = new Set(PICKS.map((p) => p.id))

export function isSandlabPick(id: string | null | undefined): boolean {
  return !!id && PICK_IDS.has(id)
}

export const pickThumb = (id: string) => `/ui-next/wall/${id}.webp`
/**
 * 큐레이션 썸네일 두 크기(P12 LCP): 320 폭(폰 2열 카드 CSS 약 170px — DPR 2 미만)과 원본(640 폭, 한 장은 20KB 한도 때문에 560).
 * 원본 12장 125KB가 폰 첫 방문에 다 받혔다(lazy여도 첫 화면 근처라) — 작은 쪽은 12장 36KB. `capture-wall.cjs --small-only`로 만든다.
 */
export const pickSrcSet = (id: string) => `/ui-next/wall/${id}-320.webp 320w, /ui-next/wall/${id}.webp 640w`
/** 액자 유리 폭(gallery.css 그리드 — 2열 <720, 3열 <1100, 4열, 본문 최대 1200px, 액자 테두리 5px×2). */
export const PICK_SIZES = '(min-width: 1200px) 260px, (min-width: 1100px) calc(25vw - 40px), (min-width: 720px) calc(33vw - 42px), calc(50vw - 34px)'
