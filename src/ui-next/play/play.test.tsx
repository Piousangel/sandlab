import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { levelHash } from '@/lib/spill/level/hash'
import { THINK_LESSONS, THINK_PATH, ordered, worldUnlocked } from '@/lib/spill/client/catalog'
import { isPull } from '@/lib/spill/client/coach'
import { M } from '@/lib/spill/sim/materials'
import { SOON_MAX, WORLD_SIZE, galleryWorlds, primaryAction, sealText } from './galleryModel'
import { WorldsView, foldScript } from './PlayWorlds'
import { loadRecord } from '@/lib/spill/play/progress'
import { trailSegments } from './trail'
import { THUMB_H, THUMB_W, thumbPixels } from './thumbPixels'
import { LEVEL_READ_ONLY_NOTE, LevelAside } from './LevelAside'
import { LEVEL_NOTES, levelNoteFor } from '@/content/level-notes'
import { CoachGateContext } from '@/lib/spill/client/coachGate'
import { PlayWorlds } from './PlayWorlds'
import type { LevelAsideProps, PlayGalleryLevel } from '../shell/playTypes'
import { imgsWithoutAlt } from '../../../scripts/check-live.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const levels: PlayGalleryLevel[] = ordered(LEVELS).map((l) => ({ id: l.id, world: l.world, name: l.name, line: 'x', guide: true }))
const starsMap = (m: Record<string, number>) => (id: string) => m[id] ?? 0
const all = (n: number) => Object.fromEntries(levels.map((l) => [l.id, n]))

describe('전시실 모델', () => {
  it('월드별 칸 = 실제 레벨 수, 마지막 월드만 곧 공개 칸(상한 SOON_MAX, 가짜 레벨 없음)', () => {
    const ws = galleryWorlds(levels, starsMap({}))
    expect(ws.map((w) => w.cells.length)).toEqual(ws.map((w) => levels.filter((l) => l.world === w.world).length))
    const last = ws[ws.length - 1]
    expect(last.soon).toBe(Math.min(SOON_MAX, WORLD_SIZE - last.cells.length))
    expect(ws[0].soon).toBe(0)
    expect(ws.flatMap((w) => w.cells.map((c) => c.id))).toEqual(levels.map((l) => l.id))
  })
  it('잠금 = catalog 규칙(#413·D-1217-01): 월드 첫 칸·Think path 첫 판은 늘 열림, 나머지는 앞 월드 5판 클리어, 이미 깬 칸은 열림', () => {
    // W2 둘째 칸(2-2 Fuse, 11-26 출시)이 실제로 있으니 가짜 레벨 없이 실제 목록으로 본다
    const extra: PlayGalleryLevel[] = levels
    expect(extra.filter((l) => l.world === 2).length).toBeGreaterThanOrEqual(2)
    const locked = galleryWorlds(extra, starsMap({}))
    const w2 = locked.find((w) => w.world === 2)!
    expect(w2.cells.map((c) => c.open)).toEqual(w2.cells.map((c, i) => i === 0 || c.id === THINK_LESSONS[0]))
    expect(w2.lock).toBe('Clear 5 rooms in World 1 to open this room.')
    const opened = galleryWorlds(extra, starsMap(all(2)))
    expect(opened.find((w) => w.world === 2)!.cells.every((c) => c.open)).toBe(true)
    // 경계: W1 4판(3별씩 12별) = 잠김, 5판(1별씩 5별) = 열림 — 별 수가 아니라 클리어 수
    const w1 = levels.filter((l) => l.world === 1).map((l) => l.id)
    const clears = (n: number, stars: number) => Object.fromEntries(w1.slice(0, n).map((id) => [id, stars]))
    expect(galleryWorlds(extra, starsMap(clears(4, 3)))[1].cells.slice(1).filter((c) => c.open).map((c) => c.id)).toEqual([THINK_LESSONS[0]])
    expect(galleryWorlds(extra, starsMap(clears(5, 1)))[1].cells.every((c) => c.open)).toBe(true)
    // 데일리로 먼저 깬 W2 칸은 월드가 잠겨 있어도 열린 칸(clear)
    const pre = galleryWorlds(extra, starsMap({ '2-4': 1 }))[1]
    expect(pre.sealed).not.toBeNull()
    expect(pre.cells.find((c) => c.id === '2-4')).toMatchObject({ open: true, state: 'clear' })
    expect(pre.cells.find((c) => c.id === '2-3')?.state).toBe('locked')
  })
  it('별 합계·범위 고정(0~3)', () => {
    const ws = galleryWorlds(levels, starsMap({ '1-1': 3, '1-2': 9, '1-3': -1 }))
    expect(ws[0].got).toBe(6)
    expect(ws[0].total).toBe(ws[0].cells.length * 3)
  })
  it('주 행동: 기록 없음 -> 첫 레벨, 진행 중 -> 3별 아닌 첫 열린 칸, 전부 3별 -> 데일리', () => {
    expect(primaryAction(galleryWorlds(levels, starsMap({})))).toEqual({ href: '/play/1-1', label: 'Start with 1-1 First Drop' })
    // v3(#161): '다음 방' = 열린 칸 중 아직 안 깬 첫 방(앞쪽 1~2별 방은 별 더 따기 — 진행 방향이 아니다)
    expect(primaryAction(galleryWorlds(levels, starsMap({ '1-1': 3, '1-2': 1 }))).href).toBe('/play/1-3')
    // W1 전부 1별(10판 클리어) → W2가 열려 다음 방은 안 깬 첫 W2 방
    const w1 = Object.fromEntries(levels.filter((l) => l.world === 1).map((l) => [l.id, 1]))
    expect(primaryAction(galleryWorlds(levels, starsMap({ ...w1, '2-1': 1 }))).href).toBe('/play/2-2')
    // 열린 칸을 다 깼으면(별 < 3 남음) 그 첫 칸
    expect(primaryAction(galleryWorlds(levels, starsMap(all(1)))).href).toBe('/play/1-1')
    expect(primaryAction(galleryWorlds(levels, starsMap(all(3)))).href).toBe('/daily')
  })
})

describe('레벨 썸네일(정적 PNG)', () => {
  const manifest = JSON.parse(readFileSync(`${root}public/ui-next/levels/levels.json`, 'utf8')) as Record<string, { lh: string; bytes: number }>
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s: 파일 있음·15KB 이하·레벨 해시 일치(바뀌면 gen-level-thumbs 재실행)', (id, l) => {
    const f = `${root}public/ui-next/levels/${id}.png`
    expect(existsSync(f)).toBe(true)
    expect(statSync(f).size).toBeLessThanOrEqual(15 * 1024)
    expect(manifest[id]?.lh).toBe(levelHash(l))
  })
  it('픽셀 = 시작 보드: 160x240, 벽 테두리는 벽 색, 정답(dev) 경로를 그리지 않는다', () => {
    const l = LEVELS[0]
    const px = thumbPixels(l)
    expect(px.length).toBe(THUMB_W * THUMB_H * 3)
    // (0,0)은 프레임 벽 — 회청색(빨강 < 파랑)
    expect(px[2]).toBeGreaterThan(px[0])
    // dev 해의 첫 칸(파낸 자리)은 여전히 흙/벽 색 — 빈칸(엔진 empty #07090D)이 아니다
    const dig = l.dev![0]
    const i = ((dig[3] * 4 + 1) * THUMB_W + dig[2] * 4 + 1) * 3
    expect(px[i] + px[i + 1] + px[i + 2]).toBeGreaterThan(7 + 9 + 13)
    expect(M.empty).toBe(0)
  })
})

describe('PlayWorlds 정적 HTML(기록 없음 상태)', () => {
  const html = renderToStaticMarkup(<PlayWorlds levels={levels} />)
  it('열린 레벨마다 링크 하나, 잠긴 레벨은 링크 없이 잠금 버튼 + 썸네일 img(크기 고정·alt 빈 값), 라이브 캔버스 없음', () => {
    const cells = galleryWorlds(levels, () => 0).flatMap((w) => w.cells)
    for (const c of cells.filter((x) => x.open)) expect(html).toContain(`href="/play/${c.id}"`)
    for (const c of cells.filter((x) => !x.open)) {
      expect(html).not.toContain(`href="/play/${c.id}"`)
      expect(html).toContain(`aria-label="${c.id} ${c.name}, locked.`)
    }
    expect(cells.length).toBe(levels.length)
    // 칸마다 하나 + 맨 위 '다음 방' 카드 썸네일 하나(v3 #161)
    expect(html.match(/<img /g)?.length).toBe(levels.length + 1)
    expect(html).toContain('width="160"')
    expect(html).not.toContain('<canvas')
  })
  it('썸네일 img는 장식(빈 alt + aria-hidden) — check:live 빈 alt 0, 이름은 부모 링크·버튼 aria-label이 준다(#286 조건 4)', () => {
    // 라이브 /play 서버 HTML과 같은 판정 함수로 센다(장식 = 자기·조상 aria-hidden="true" 또는 role presentation/none)
    expect(imgsWithoutAlt(html)).toEqual([])
    const imgs = html.match(/<img [^>]*>/g) ?? []
    expect(imgs.length).toBe(levels.length + 1)
    for (const t of imgs) expect(t).toContain('alt=""') // 서술형 alt를 넣지 않는다(aria-label과 중복 낭독)
    const cells = galleryWorlds(levels, () => 0).flatMap((w) => w.cells)
    for (const c of cells) expect(html).toContain(`aria-label="${c.id} ${c.name}, `)
  })
  it('곧 공개 칸은 링크·이미지 없이 lock + Soon', () => {
    const soonOf = (ls: PlayGalleryLevel[]) => galleryWorlds(ls, () => 0).reduce((n, w) => n + w.soon, 0)
    expect(html).toContain('sl-pg-msg')
    expect(html.match(/sl-pg-soon"/g)?.length ?? 0).toBe(soonOf(levels))
    // W2가 10판(WORLD_SIZE)으로 차면 곧 공개 칸이 0이다(2-10, #439) — 칸 렌더는 마지막 판을 뺀 목록으로도 본다
    const fewer = levels.slice(0, -1)
    const h = renderToStaticMarkup(<PlayWorlds levels={fewer} />)
    expect(soonOf(fewer)).toBeGreaterThan(0)
    expect(h).toContain('coming soon')
    expect(h.match(/sl-pg-soon"/g)?.length).toBe(soonOf(fewer))
  })
  it('이모지·별 기호 없음(아이콘은 스프라이트)', () => {
    expect(html).not.toMatch(/[★☆🔒▶]/u) // lint-ui-allow: 기호가 없는지 검사
  })
})

describe('LevelAside(/play/[id] 새 셸 패널)', () => {
  const props: LevelAsideProps = {
    id: '1-1', name: 'First Drop', world: 1, worldName: 'Flow', summary: 'Sum.', verbs: ['Dig: drag'],
    materials: [{ slug: 'water', page: true }, { slug: 'dirt', page: false }], hint: 'Dig straight down.', guide: true, next: { id: '1-2', name: 'Detour' },
  }
  it('방법이 요약보다 먼저(목표 -> 방법 순서), prod 패널의 링크를 모두 가진다, 인라인 style 없음', () => {
    const html = renderToStaticMarkup(<LevelAside {...props} readOnly={false} />)
    expect(html.indexOf('How to play')).toBeLessThan(html.indexOf('About this level'))
    for (const href of ['/materials/water', '/play', '/play/1-1/guide', '/play/1-2']) expect(html).toContain(`href="${href}"`)
    expect(html).not.toContain('style=')
    expect(html).not.toContain(LEVEL_READ_ONLY_NOTE)
  })
  it('프리뷰 읽기 전용이면 안내 한 줄', () => {
    expect(renderToStaticMarkup(<LevelAside {...props} readOnly />)).toContain('data-sl-read-only')
  })
  it('레벨 노트: 있으면 절·막힘 목록을 그리고, 없으면 절을 숨긴다(#112 2단계)', () => {
    const note = levelNoteFor('1-1')!
    const html = renderToStaticMarkup(<LevelAside {...props} notes={note} />)
    expect(html).toContain('Notes on 1-1 First Drop')
    expect(html).toContain('If you are stuck')
    for (const t of note.stuck) expect(html).toContain(`<li>${t}</li>`)
    expect(renderToStaticMarkup(<LevelAside {...props} notes={null} />)).not.toContain('Notes on')
  })
  it('판별 설계 노트(#204·#441): 솔버 수치는 노트 절에, 원리·함정·실패 자리는 stuck 문 안(mid 이상은 실패 전 hidden)', () => {
    const note = levelNoteFor('2-5')!
    const d = note.design!
    const open = renderToStaticMarkup(<LevelAside {...props} notes={note} />)
    for (const t of [d.rule, d.trap, d.failSite, ...d.numbers.map((x) => x.text)]) expect(open).toContain(t)
    // mid 이상(pull) 실패 0회: 원리·함정·실패 자리는 hidden 안(서버 HTML에는 남는다), 수치는 보인다(D-1214-01)
    const locked = renderToStaticMarkup(
      <CoachGateContext.Provider value={{ pull: true, fails: 0, opened: 0, openHint: () => {} }}>
        <LevelAside {...props} notes={note} />
      </CoachGateContext.Provider>,
    )
    const visible = locked.replace(/<div hidden=""[^>]*>[\s\S]*?<\/div>/g, '')
    expect(visible).not.toContain(d.trap)
    expect(visible).not.toContain(d.failSite)
    expect(visible).not.toContain(d.rule)
    for (const x of d.numbers) expect(visible).toContain(x.text)
    expect(locked).toContain(d.trap)
    expect(locked).toContain(d.rule)
  })
  it('시작 보드 이미지: alt·크기·lazy(CLS 0)', () => {
    const html = renderToStaticMarkup(<LevelAside {...props} thumb={{ src: '/ui-next/levels/1-1.png', alt: 'The 1-1 First Drop board before Run.' }} />)
    expect(html).toMatch(/<img src="\/ui-next\/levels\/1-1.png" alt="The 1-1 First Drop board before Run." width="160" height="240" loading="lazy"/)
    expect(renderToStaticMarkup(<LevelAside {...props} />)).not.toContain('<img')
  })
  it('노트 id는 실제 레벨 id만, 막힘 1~3줄', () => {
    const ids = new Set(LEVELS.map((l) => l.id))
    for (const [id, n] of Object.entries(LEVEL_NOTES)) {
      expect(ids.has(id), id).toBe(true)
      expect(n.stuck.length).toBeGreaterThanOrEqual(1)
      expect(n.stuck.length).toBeLessThanOrEqual(3)
    }
  })
  it('spill.css의 인라인 덮어쓰기(!important) 두 규칙이 지워졌다', () => {
    const css = readFileSync(`${root}src/ui-next/spill/spill.css`, 'utf8')
    expect(css).not.toMatch(/a\[style\]/)
    expect(css).not.toMatch(/p\[style\*=/)
  })
})

// ---------- 오답 검사(#161 v3 레벨 선택): 상태 4단이 색이 아니라 DOM 구조·aria로 갈린다 ----------
describe('v3 레벨 선택 — 상태 4단(W1 4판 클리어, W2 봉인)', () => {
  // 1-1·1-2 = 3별, 1-3 = 2, 1-4 = 1 -> 9/30, 클리어 4판(W2 해금 5판에 하나 모자람, #413)
  const PROG = { '1-1': 3, '1-2': 3, '1-3': 2, '1-4': 1 }
  const ws = galleryWorlds(levels, starsMap(PROG))
  const cells = ws.flatMap((w) => w.cells)
  const st = (id: string) => cells.find((c) => c.id === id)!.state
  it('모델: next는 정확히 1개(1-5), 1-6~1-10 = open, 1-1~1-4 = clear, 2-1·2-5(Think path 첫 판) = open, 나머지 W2 = locked', () => {
    expect(cells.filter((c) => c.state === 'next').map((c) => c.id)).toEqual(['1-5'])
    for (const id of ['1-1', '1-2', '1-3', '1-4']) expect(st(id)).toBe('clear')
    expect(['1-6', '1-7', '1-8', '1-9', '1-10', '2-1'].map(st)).toEqual(['open', 'open', 'open', 'open', 'open', 'open'])
    expect(st(THINK_LESSONS[0])).toBe('open')
    for (const c of cells.filter((x) => x.id.startsWith('2-') && x.id !== '2-1' && x.id !== THINK_LESSONS[0])) expect(c.state).toBe('locked')
    expect(primaryAction(ws).href).toBe('/play/1-5')
    expect(ws[1].sealed).toEqual({ need: 5, have: 4, from: ['1-5', '1-6', '1-7'] })
  })
  it('모델: 기록 없음 -> next = 1-1 하나, 전부 3별 -> next 없음', () => {
    expect(galleryWorlds(levels, () => 0).flatMap((w) => w.cells).filter((c) => c.state === 'next').map((c) => c.id)).toEqual(['1-1'])
    expect(galleryWorlds(levels, () => 3).flatMap((w) => w.cells).some((c) => c.state === 'next')).toBe(false)
  })

  const html = renderToStaticMarkup(<WorldsView worlds={ws} msg={null} onLocked={() => {}} />)
  /** 칸 하나의 마크업(data-id 칸 시작 ~ 다음 칸 시작) */
  const cellHtml = (id: string) => {
    const i = html.indexOf(`data-id="${id}"`)
    expect(i, id).toBeGreaterThan(-1)
    const j = html.indexOf('data-id="', i + 10)
    return html.slice(i, j === -1 ? undefined : j)
  }
  it('지금 방(1-5)만 깃발·aria-current, 1-9·1-10은 깃발 없음 + 음각 빈 별 3개', () => {
    expect(html.match(/sl-pg-flag/g)?.length).toBe(1)
    expect(html.match(/aria-current="step"/g)?.length).toBe(1)
    expect(cellHtml('1-5')).toContain('sl-pg-flag')
    expect(cellHtml('1-5')).toContain('aria-current="step"')
    expect(cellHtml('1-5')).toMatch(/aria-label="1-5 Gatekeeper, next room/)
    for (const id of ['1-9', '1-10']) {
      expect(cellHtml(id)).not.toContain('sl-pg-flag')
      expect(cellHtml(id).match(/sl-pg-star is-empty/g)?.length).toBe(3)
      expect(cellHtml(id)).toMatch(/not played yet/)
    }
  })
  it('클리어 칸은 채운 별 수 = 기록, 3별만 금빛 액자(data-stars=3)', () => {
    expect(cellHtml('1-1').match(/sl-pg-star is-full/g)?.length).toBe(3)
    expect(cellHtml('1-4').match(/sl-pg-star is-full/g)?.length).toBe(1)
    expect(cellHtml('1-4')).toMatch(/aria-label="1-4 [^"]*, cleared, 1 of 3 stars/)
  })
  it('잠긴 칸(2-2~)은 링크 없는 버튼 + 놋쇠 걸쇠 + locked aria, 별 없음', () => {
    for (const c of cells.filter((x) => x.state === 'locked')) {
      const h = cellHtml(c.id)
      expect(h).toContain('sl-pg-latch')
      expect(h).not.toContain('sl-pg-star')
      expect(html).not.toContain(`href="/play/${c.id}"`)
      expect(html).toContain(`aria-label="${c.id} ${c.name}, locked.`)
    }
  })
  it('네 상태의 마크업 지문이 서로 다르다(색 클래스 제외: 요소 구성만 비교)', () => {
    const shape = (id: string) =>
      [/sl-pg-flag/, /sl-pg-latch/, /sl-pg-star is-full/, /sl-pg-star is-empty/, /<button/, /aria-current/].map((r) => (r.test(cellHtml(id)) ? 1 : 0)).join('')
    const shapes = new Set(['1-1', '1-5', '1-9', '2-2'].map(shape))
    expect(shapes.size).toBe(4)
  })
  it('열린 칸 링크 = /play/<id> 그대로, 칸 수 = 레벨 수, 이모지 0', () => {
    for (const c of cells.filter((x) => x.state !== 'locked')) expect(html).toContain(`href="/play/${c.id}"`)
    expect(html.match(/data-id="/g)?.length).toBe(levels.length)
    expect(html).not.toMatch(/[★☆🔒▶⚑]/u) // lint-ui-allow: 기호가 없는지 검사
  })
})

describe('v3 모래 길 경로(trailSegments)', () => {
  const box = (cx: number, cy: number, state: 'clear' | 'next' | 'open' | 'locked' = 'clear') => ({ cx, cy, top: cy - 120, bottom: cy + 120, state })
  it('같은 행은 왼->오 곡선, 행이 바뀌면 행 사이 틈(가운데 y)에서 돌아오고 x는 칸 중심 범위 밖으로 안 나간다', () => {
    const segs = trailSegments([box(80, 200), box(260, 200), box(80, 500, 'next'), box(260, 500, 'open')])
    expect(segs.map((s) => s.kind)).toEqual(['worn', 'worn', 'plain'])
    const xs = segs.flatMap((s) => [...s.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => +m[1]))
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(80)
    expect(Math.max(...xs)).toBeLessThanOrEqual(260)
    expect(segs[1].d).toContain(' 350') // 행 사이 틈 y = (320 + 380) / 2
  })
  it('잠긴 방으로 가는 길은 점선', () => {
    expect(trailSegments([box(0, 0, 'open'), box(100, 0, 'locked')])[0].kind).toBe('dotted')
  })
})

describe('v3 다음 방 카드(첫 화면)', () => {
  it('정적 HTML: 다음 방 카드가 첫 월드보다 먼저, 썸네일·이름·Continue 한 링크', () => {
    const html = renderToStaticMarkup(<PlayWorlds levels={levels} />)
    const card = html.indexOf('data-sl-pg-cta')
    expect(card).toBeGreaterThan(-1)
    expect(card).toBeLessThan(html.indexOf('sl-pg-world'))
    const a = html.slice(html.lastIndexOf('<a', card), html.indexOf('</a>', card))
    expect(a).toContain('href="/play/1-1"')
    expect(a).toContain('src="/ui-next/levels/1-1.png"')
    expect(a).toContain('First Drop')
    expect(a).toContain('Start')
  })
})

// ---------- 오답 검사(#162 월드 간판·다 깬 월드 접기): 간판 숫자 = 실제 합계, 잠김 조건 = catalog.worldUnlocked ----------
describe('v3 월드 간판 — W1 클리어 0 / 4(12별) / 5(5별) / 10(30별)', () => {
  const w1ids = levels.filter((l) => l.world === 1).map((l) => l.id)
  const w2ids = levels.filter((l) => l.world === 2).map((l) => l.id)
  // c4 = 1-1~1-4 3별(12별, 4판) / c5 = 1-1~1-5 1별(5별, 5판) — 해금은 별 수가 아니라 클리어 수(#413) / s30 = W1 전부 3별
  const STATES: Record<string, Record<string, number>> = {
    s0: {},
    c4: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3 },
    c5: { '1-1': 1, '1-2': 1, '1-3': 1, '1-4': 1, '1-5': 1 },
    s30: Object.fromEntries(w1ids.map((id) => [id, 3])),
  }
  it.each(Object.entries(STATES))('%s: W2 봉인 여부·해금 관 값 = worldUnlocked, 간판 별 = 실제 합계', (_, m) => {
    const of = starsMap(m)
    const ws = galleryWorlds(levels, of)
    const sum1 = w1ids.reduce((n, id) => n + of(id), 0)
    const clears1 = w1ids.filter((id) => of(id) > 0).length
    const open2 = worldUnlocked(2, levels, of)
    const w2 = ws.find((w) => w.world === 2)!
    expect(w2.sealed === null).toBe(open2)
    if (w2.sealed) expect(w2.sealed).toMatchObject({ need: 5, have: clears1 })
    const html = renderToStaticMarkup(<WorldsView worlds={ws} msg={null} onLocked={() => {}} />)
    const sign = (w: number) => html.slice(html.indexOf(`id="sl-pg-sign-${w}"`), html.indexOf('</header>', html.indexOf(`id="sl-pg-sign-${w}"`)))
    expect(sign(1)).toContain(`${sum1} / ${w1ids.length * 3}`)
    if (open2) {
      expect(sign(2)).toContain(`${w2ids.reduce((n, id) => n + of(id), 0)} / ${w2ids.length * 3}`)
      expect(sign(2)).not.toContain('sl-pg-latch')
    } else {
      expect(sign(2)).toContain('sl-pg-latch')
      expect(sign(2)).toContain(`${clears1} / 5`)
      expect(sign(2)).toContain('rooms cleared in World 1')
    }
  })
  it('W1 5판 클리어(1별씩)면 W2가 펼쳐진다(봉인 아님, 2-2 링크), 4판(12별)이면 봉인', () => {
    const ws = galleryWorlds(levels, starsMap(STATES.c5))
    expect(ws[1].sealed).toBeNull()
    expect(renderToStaticMarkup(<WorldsView worlds={ws} msg={null} onLocked={() => {}} />)).toContain('href="/play/2-2"')
    expect(galleryWorlds(levels, starsMap(STATES.c4))[1].sealed).toEqual({ need: 5, have: 4, from: ['1-5', '1-6', '1-7'] })
  })
  it('잠김 문장: 모자란 클리어 수와 깰 방(안 깬 W1 방, 앞에서 3개)을 말한다', () => {
    expect(sealText(galleryWorlds(levels, starsMap({ '1-1': 3, '1-2': 1, '1-4': 2 }))[1])).toBe(
      'Opens after 5 cleared rooms in World 1. You have 3: 2 more from 1-3, 1-5 or 1-6.',
    )
    expect(sealText(galleryWorlds(levels, starsMap(STATES.c4))[1])).toBe('Opens after 5 cleared rooms in World 1. You have 4: 1 more from 1-5, 1-6 or 1-7.')
    // 클리어 0이면 방 목록 대신 '세계 1을 깨라'
    expect(sealText(galleryWorlds(levels, starsMap({}))[1])).toBe('Opens after 5 cleared rooms in World 1. You have 0.')
  })
  it('다 깬 월드(전부 3별)만 접힘: 간판 + 요약 한 줄 + 펼치기 버튼, 방 링크는 DOM에 그대로', () => {
    const ws = galleryWorlds(levels, starsMap(STATES.s30))
    expect(ws.map((w) => w.done)).toEqual([true, false])
    expect(galleryWorlds(levels, starsMap(STATES.c4)).some((w) => w.done)).toBe(false)
    const html = renderToStaticMarkup(<WorldsView worlds={ws} msg={null} onLocked={() => {}} />)
    expect(html.match(/sl-pg-world is-folded/g)?.length).toBe(1)
    expect(html).toContain('aria-expanded="false"')
    for (const id of w1ids) expect(html).toContain(`href="/play/${id}"`)
    const open = renderToStaticMarkup(<WorldsView worlds={ws} msg={null} onLocked={() => {}} expanded={{ 1: true }} />)
    expect(open).not.toMatch(/class="sl-pg-world is-folded/)
    expect(open).toContain('aria-expanded="true"')
  })
  it('첫 칠(pre-paint) 접기 스크립트: 기록이 전부 3별인 월드에만 is-folded, 저장 키는 읽기만', () => {
    const src = foldScript(w1ids)
    const store: Record<string, string> = Object.fromEntries(w1ids.map((id) => [`spill.v1.lvl.${id}`, JSON.stringify({ v: 1, stars: 7, best: null, clears: 1 })]))
    const run = (s: Record<string, string>) => {
      const cls = new Set<string>()
      const ls = { getItem: (k: string) => s[k] ?? null, setItem: () => { throw new Error('write') } }
      const doc = { currentScript: { parentElement: { classList: { add: (c: string) => cls.add(c) } } } }
      new Function('localStorage', 'document', src)(ls, doc)
      return cls.has('is-folded')
    }
    expect(run(store)).toBe(true)
    expect(run({ ...store, 'spill.v1.lvl.1-10': JSON.stringify({ v: 1, stars: 3, best: null, clears: 1 }) })).toBe(false)
    expect(run({})).toBe(false)
    // loadRecord(validRecord)가 null로 버리는 값이면 접지 않는다(#174 리뷰 ②)
    const bad = [{ v: 1, stars: 15, best: null, clears: 1 }, { v: 1, stars: '7', best: null, clears: 1 }, { v: 1, stars: 7.5, best: null, clears: 1 },
      { v: 1, stars: 7, best: null }, { v: 1, stars: 7, best: {}, clears: 1 }, [7]]
    for (const b of bad) {
      expect(loadRecord('1-10', { getItem: () => JSON.stringify(b), setItem: () => {} })).toBeNull()
      expect(run({ ...store, 'spill.v1.lvl.1-10': JSON.stringify(b) })).toBe(false)
    }
    expect(run({ ...store, 'spill.v1.lvl.1-10': JSON.stringify({ v: 1, stars: 7, best: { moves: 1, ticks: 300, dug: 2 }, clears: 3 }) })).toBe(true)
  })
})

// ---------- #170·#175 다듬기: 잠긴 월드 문법·모순 문구·걸쇠 띠 ----------
describe('잠긴 월드(W1 4판 클리어) — 맛보기 방 -> 잠긴 방, 모순 문구 없음', () => {
  const PROG = { '1-1': 3, '1-2': 3, '1-3': 2, '1-4': 1 }
  const ws = galleryWorlds(levels, starsMap(PROG))
  const html = renderToStaticMarkup(<WorldsView worlds={ws} msg={null} onLocked={() => {}} />)
  const w2 = html.slice(html.indexOf('id="sl-pg-sign-2"'))
  it('간판 라벨은 "sealed past 2-1"이고 "is open to try" 같은 덧말이 없다', () => {
    expect(w2).toContain('· sealed past 2-1')
    expect(w2).not.toContain('is open to try')
  })
  it('줄 순서 = 열린 2-1 -> 잠긴 방들(잠긴 칸은 링크 없는 버튼)', () => {
    const iOpen = w2.indexOf('data-id="2-1"')
    const iLocked = w2.indexOf('data-id="2-2"')
    expect(iOpen).toBeGreaterThan(-1)
    expect(iLocked).toBeGreaterThan(iOpen)
    expect(w2).not.toContain('href="/play/2-2"')
  })
  it('작은 칸도 World 1과 같은 문법: 열린 칸은 별 문장이 액자 앞(위)에 온다', () => {
    const c = w2.slice(w2.indexOf('data-id="2-1"'), w2.indexOf('data-id="2-2"'))
    expect(c.indexOf('sl-pg-crown')).toBeGreaterThan(-1)
    expect(c.indexOf('sl-pg-crown')).toBeLessThan(c.indexOf('sl-pg-frame'))
  })
})

// ---------- Think path(#212, D-1217-01): 표시 3칸·Think 배지·NEW 마지막 1판 ----------
describe('Think path 표시 — W2 잠김만 3칸, Think 배지 = tier mid 이상 판 수, NEW = 목록 마지막 1판', () => {
  // think = 서버(page.tsx)와 같은 tier 유도(isPull) — 판 id 하드코딩 0
  const T: PlayGalleryLevel[] = ordered(LEVELS).map((l) => ({ id: l.id, world: l.world, name: l.name, line: 'x', guide: true, ...(isPull(l) && { think: true }) }))
  const thinkIds = T.filter((l) => l.think).map((l) => l.id)
  const newest = T[T.length - 1].id
  const w1 = T.filter((l) => l.world === 1).map((l) => l.id)
  const five = Object.fromEntries(w1.slice(0, 5).map((id) => [id, 1]))
  const [lesson1, lesson2] = THINK_LESSONS
  const render = (m: Record<string, number>) => renderToStaticMarkup(<WorldsView worlds={galleryWorlds(T, starsMap(m))} msg={null} onLocked={() => {}} />)
  const pathHtml = (html: string) => {
    const i = html.indexOf('class="sl-pg-path"')
    return i < 0 ? '' : html.slice(i, html.indexOf('</ol>', i))
  }
  const ids = (html: string) => [...html.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1])

  it('전제: tier mid 이상 판이 있고 1-3·1-4·2-2는 Think가 아니다(M2만 통과한 판에 Think 0)', () => {
    expect(thinkIds.length).toBeGreaterThanOrEqual(1)
    for (const id of ['1-3', '1-4', '2-2']) expect(thinkIds).not.toContain(id)
  })
  it('모델: W2 잠김(기록 0) -> path = 상수 3칸, W2 열림 -> null', () => {
    expect(galleryWorlds(T, starsMap({}))[1].path).toEqual([...THINK_PATH])
    expect(galleryWorlds(T, starsMap({ [lesson1]: 1, [lesson2]: 1 }))[1].path).toEqual([...THINK_PATH])
    expect(galleryWorlds(T, starsMap(five))[1].path).toBeNull()
    expect(galleryWorlds(T, starsMap({}))[0].path).toBeNull()
  })
  it('화면: W2 잠김이면 간판 바로 아래(선반보다 앞) 한 줄 3칸, 열리면 레인 0 — 선반·지도와 같은 칸 두 번 0', () => {
    const sealed = render({})
    expect(ids(pathHtml(sealed))).toEqual([...THINK_PATH])
    expect(pathHtml(sealed)).toContain('Think path')
    const sign2 = sealed.indexOf('id="sl-pg-sign-2"')
    expect(sealed.indexOf('class="sl-pg-path"')).toBeGreaterThan(sign2)
    expect(sealed.indexOf('class="sl-pg-path"')).toBeLessThan(sealed.indexOf('class="sl-pg-seal"', sign2))
    expect(ids(sealed)).toHaveLength(T.length)
    expect(new Set(ids(sealed)).size).toBe(T.length)
    const open = render(five)
    expect(open).not.toContain('sl-pg-path')
    expect(open).not.toContain('Think path')
    expect(ids(open)).toHaveLength(T.length)
  })
  it('레인 길: 잠긴 단계는 점선 길 + 걸쇠, 깬 단계는 밟힌 길(지도 길과 같은 문법)', () => {
    const fresh = pathHtml(render({}))
    const cell = (h: string, id: string) => h.slice(h.indexOf(`data-id="${id}"`), h.indexOf('</li>', h.indexOf(`data-id="${id}"`)))
    expect(fresh).toMatch(new RegExp(`data-id="${lesson2}"[^>]*data-road="dotted"`))
    expect(cell(fresh, lesson2)).toContain('sl-pg-latch')
    expect(cell(fresh, THINK_PATH[2])).toContain('sl-pg-latch')
    expect(fresh).not.toMatch(new RegExp(`data-id="${lesson1}"[^>]*data-road`))
    const done = pathHtml(render({ [lesson1]: 2, [lesson2]: 1 }))
    expect(done).toMatch(new RegExp(`data-id="${lesson2}"[^>]*data-road="worn"`))
    expect(cell(done, THINK_PATH[2])).not.toContain('sl-pg-latch')
    expect(done).toContain(`href="/play/${THINK_PATH[2]}"`)
  })
  it('잠긴 레인 칸 안내 = 남은 레슨 판(누르면 그 문장), 레인 밖 잠긴 칸은 월드 문장 그대로', () => {
    const w2 = galleryWorlds(T, starsMap({}))[1]
    expect(w2.cells.find((c) => c.id === lesson2)?.lock).toBe(`Clear ${lesson1} first to open this room.`)
    expect(w2.cells.find((c) => c.id === THINK_PATH[2])?.lock).toBe(`Clear ${lesson1} and ${lesson2} first to open this room.`)
    expect(w2.cells.find((c) => c.id === '2-3')?.lock).toBe(w2.lock)
    expect(render({})).toContain(`aria-label="${lesson2} ${T.find((l) => l.id === lesson2)!.name}, locked. Clear ${lesson1} first to open this room."`)
  })
  it('Think 배지 수 = tier mid 이상 판 수(W2 잠김·열림 모두), 그 칸에만 — 접근 이름에도 Think', () => {
    for (const m of [{}, five, { [lesson1]: 1, [lesson2]: 1 }]) {
      const html = render(m)
      expect(html.match(/class="sl-pg-tier">Think</g)?.length).toBe(thinkIds.length)
      for (const id of thinkIds) {
        const c = html.slice(html.indexOf(`data-id="${id}"`), html.indexOf('</li>', html.indexOf(`data-id="${id}"`)))
        expect(c, id).toContain('class="sl-pg-tier">Think<')
        expect(c, id).toMatch(/aria-label="[^"]*Think/)
      }
    }
  })
  it('NEW: W2 열림 -> 목록 마지막 1판 1칸, W2 잠김(작은 칸·걸쇠 칸) -> 0', () => {
    const open = render(five)
    expect(open.match(/class="sl-pg-new"/g)?.length).toBe(1)
    const c = open.slice(open.indexOf(`data-id="${newest}"`), open.indexOf('</li>', open.indexOf(`data-id="${newest}"`)))
    expect(c).toContain('class="sl-pg-new">New<')
    expect(galleryWorlds(T, starsMap(five)).flatMap((w) => w.cells).filter((x) => x.isNew).map((x) => x.id)).toEqual([newest])
    expect(render({})).not.toContain('sl-pg-new')
    expect(render({ [lesson1]: 1, [lesson2]: 1 })).not.toContain('sl-pg-new')
  })
})
