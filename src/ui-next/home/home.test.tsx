import { readdirSync, readFileSync, statSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { PRESETS } from '@/lib/sand/materials'
import { sceneIdFromHash, hasEmbeddedScene, decodeScene, URL_BUDGET, encodeScene } from '@/lib/sand/urlState'
import { gpuAdvice } from '@/lib/sand/gpuAdvice'
import type { Stratum } from '@/lib/strata'
import { LEVELS } from '@/lib/spill/levels'
import { levelUnlocked, ordered } from '@/lib/spill/client/catalog'
import { KEY_PREFIX } from '@/lib/spill/play/progress'
import atlas from '../../../public/ui-next/posters/atlas.json'
import { PICKS, SANDLAB_CREATOR, pickThumb } from '../gallery/picks'
import { HomePour, NoGpuSceneCard } from './HomePour'
import { ContinueCard, ContinueRoom, StartCard, TodayCard } from './HomeSections'
import { TUBE_GLASS } from './Rack'
import {
  BRUSH_SIZES,
  CONTINUE_ALL_HREF,
  DEFAULT_BRUSH,
  continueFrom,
  continueTarget,
  DEMO_MS,
  FIRST_LEVEL_ID,
  HEADLINE,
  HOME_START,
  NO_GPU_HEADLINE,
  NO_GPU_SCENE_NOTE,
  NO_GPU_SUB,
  PALE,
  PUZZLES_HREF,
  RACK_FRONT,
  WALL_FALLBACK_N,
  STRIP_FRAMES,
  STRIP_MS,
  STRIP_SLUGS,
  daysLabel,
  demoBrush,
  entryHeadline,
  hashNeedsReload,
  noGpuHeadline,
  rackOrder,
  resolveNoGpuScene,
  rovingNext,
  rovingStop,
  shouldDemo,
  shouldPour,
  startCells,
  strataBand,
  wallFallback,
  wantsStart,
  warmList,
  tabOf,
} from './model'

describe('시험관 랙(S7)', () => {
  const rack = rackOrder(PRESETS)
  it('18재료 전부, empty 없음, sand가 맨 앞', () => {
    expect(rack).toHaveLength(18)
    expect(rack.map((m) => m.slug)).not.toContain('empty')
    expect(rack[0].slug).toBe('sand')
  })
  it('#414 390 첫 화면 6칸 = 반응이 바로 보이는 재료(sand·water·lava·fire·seed·acid)', () => {
    expect(rack.slice(0, 6).map((m) => m.slug)).toEqual(['sand', 'water', 'lava', 'fire', 'seed', 'acid'])
    expect([...RACK_FRONT]).toEqual(rack.slice(0, 6).map((m) => m.slug))
  })
  it('앞 6칸 뒤는 가루 to 액체 to 고체 to 기체, static은 Solid', () => {
    const tabs = rack.slice(RACK_FRONT.length).map(tabOf)
    expect([...new Set(tabs)]).toEqual(['powder', 'liquid', 'solid', 'gas'])
    expect(tabOf({ movement: 'static' })).toBe('solid')
  })
  it('모든 관이 아틀라스(#67 실엔진 포스터)에 타일이 있다', () => {
    for (const m of rack) expect(atlas.tiles, m.slug).toHaveProperty(m.slug)
  })
  it('옅은 재료 4종(salt·steam·ice·metal)은 결 패턴 대상', () => {
    expect([...PALE].sort()).toEqual(['ice', 'metal', 'salt', 'steam'])
  })
})

describe('붓 크기 점 3개', () => {
  it('반경 3/6/12, 기본 6(옛 홈 기본값)', () => {
    expect(BRUSH_SIZES.map((b) => b.r)).toEqual([3, 6, 12])
    expect(DEFAULT_BRUSH).toBe(6)
  })
})

describe('첫 방문 붓기 데모', () => {
  it('1.5초 동안만, 위쪽(6%)에서, 격자 안에서 붓는다', () => {
    expect(DEMO_MS).toBe(1500)
    for (let t = 0; t < DEMO_MS; t += 50) {
      const b = demoBrush(t, 1200, 600)!
      expect(b.y).toBe(36)
      expect(b.x).toBeGreaterThan(500)
      expect(b.x).toBeLessThan(700)
    }
    expect(demoBrush(DEMO_MS, 1200, 600)).toBeNull()
    expect(demoBrush(-1, 1200, 600)).toBeNull()
  })
  it('#414 첫 장면 위 데모는 HOME_START.demo 자리(격자 안)에서 붓는다', () => {
    for (let t = 0; t < DEMO_MS; t += 50) {
      const b = demoBrush(t, 1200, 600, HOME_START.demo)!
      expect(b.y).toBe(Math.round(600 * HOME_START.demo.y))
      expect(b.x - b.r).toBeGreaterThanOrEqual(0)
      expect(b.x + b.r).toBeLessThan(1200)
      expect(Math.abs(b.x - 1200 * HOME_START.demo.x)).toBeLessThanOrEqual(1200 * (HOME_START.demo.sway ?? 0.06) + 1)
    }
  })
  it('첫 방문 + 움직임 허용 + 빈 캔버스일 때만', () => {
    expect(shouldDemo({ seen: false, reducedMotion: false, restored: false })).toBe(true)
    expect(shouldDemo({ seen: true, reducedMotion: false, restored: false })).toBe(false)
    expect(shouldDemo({ seen: false, reducedMotion: true, restored: false })).toBe(false)
    expect(shouldDemo({ seen: false, reducedMotion: false, restored: true })).toBe(false)
  })
})

describe('진입 상태 헤드라인(B4 ④)', () => {
  it('빈 홈 / #s= 장면 / #g= 링크', () => {
    expect(entryHeadline({ kind: 'blank' }).title).toBe(HEADLINE)
    const s = entryHeadline({ kind: 'scene', id: 'AbC123', title: 'Shelf, slipping', creatorName: 'sora', remixCount: 3 })
    expect(s).toEqual({ title: 'Shelf, slipping', sub: 'by sora · 3 remixes' })
    expect(entryHeadline({ kind: 'scene', id: 'AbC123', title: '', creatorName: null, remixCount: 1 })).toEqual({
      title: 'Untitled',
      sub: 'From the gallery · 1 remix',
    })
    expect(entryHeadline({ kind: 'link' }).title).toBe('A scene someone shared')
    expect(entryHeadline({ kind: 'start' })).toEqual(entryHeadline({ kind: 'blank' }))
  })
  it('홈 안 해시 이동: 다른 장면 링크로 바뀌면 새로고침, 같거나 장면이 아니면 그대로', () => {
    expect(hashNeedsReload('', '#s=AbC123', sceneIdFromHash)).toBe(true)
    expect(hashNeedsReload('#s=AbC123', '#s=XyZ789', sceneIdFromHash)).toBe(true)
    expect(hashNeedsReload('#s=AbC123', '#s=AbC123', sceneIdFromHash)).toBe(false)
    expect(hashNeedsReload('', '#g=AAAA', sceneIdFromHash)).toBe(true)
    expect(hashNeedsReload('', '#about', sceneIdFromHash)).toBe(false)
  })
})

describe('지층 띠', () => {
  const st = (dayNumber: number, missed: boolean): Stratum => ({ dayNumber, dateUTC: '', material: 'sand', stars: missed ? 0 : 2, missed })
  it('첫 기록일부터 오늘까지, 기록이 없으면 빈 띠', () => {
    expect(strataBand([st(1, true), st(2, true)])).toEqual([])
    const b = strataBand([st(1, true), st(2, false), st(3, true), st(4, false)])
    expect(b.map((s) => s.dayNumber)).toEqual([2, 3, 4])
    expect(daysLabel(b)).toBe('2 days')
    expect(daysLabel([st(5, false)])).toBe('1 day')
  })
})

describe('HomePour SSR(높이 예약·첫 화면)', () => {
  const html = renderToStaticMarkup(<HomePour />)
  it('헤드라인·우물 캔버스 1200x600·Share 흐림(aria-disabled)', () => {
    expect(html).toContain(`<h1 class="sl-home-h1">${HEADLINE}</h1>`)
    expect(html).toMatch(/<canvas[^>]*width="1200"[^>]*height="600"/)
    expect(html).toMatch(/aria-disabled="true"[^>]*><svg[^>]*><use href="#i-share"/)
  })
  it('랙 18관 + 탭 5개 + 붓 크기 3개, Undo 없음', () => {
    expect(html.match(/class="sl-tube-btn"/g)).toHaveLength(18)
    expect(html.match(/role="tab"/g)).toHaveLength(5)
    expect(html.match(/class="sl-size"/g)).toHaveLength(3)
    expect(html).not.toContain("<use href=\"#i-undo\"")
    expect(html).not.toMatch(/>Undo</)
  })
  it('오늘 카드·벽이 SSR에 자리를 잡는다(마운트 뒤 밀림 없음), 지층은 기록이 생긴 뒤에만(#414 빈 상태 0)', () => {
    expect(html).toContain('sl-today')
    expect(html).not.toContain('sl-strata')
    expect(html).not.toContain('Solve a daily puzzle to lay your first layer')
    expect(html.match(/class="sl-wall-frame"/g)).toHaveLength(2)
  })
  it('#414 모바일 첫 화면 퍼즐 진입점: 헤드라인 줄의 Puzzles 링크(/play, 44px 칸)', () => {
    expect(html).toMatch(new RegExp(`<a href="${PUZZLES_HREF}" class="sl-hit sl-home-puzzles"`))
    expect(html).toContain('>Puzzles<')
  })
})

describe('#414 첫 장면(빈 유리 0)', () => {
  it('해시에 장면 키가 없을 때만 — 형식이 틀린 링크도 빈 홈 그대로(골든셋 blank)', () => {
    expect(wantsStart('')).toBe(true)
    expect(wantsStart('#about')).toBe(true)
    expect(wantsStart('#s=AbC123')).toBe(false)
    expect(wantsStart('#ref=x&s=AbC123')).toBe(false)
    expect(wantsStart('#g=AAAA')).toBe(false)
    expect(wantsStart('#x=1&g=AAAA')).toBe(false)
    expect(wantsStart('#s=abc12')).toBe(false)
    expect(wantsStart('#g=!!!!')).toBe(false)
  })
  const W = 1200
  const H = 600
  const index = (slug: string) => PRESETS.findIndex((m) => m.slug === slug)
  const cells = startCells(W, H, index)
  const at = (x: number, y: number) => PRESETS[cells[y * W + x]].slug
  it('유리의 10% 넘게 차 있고, 기본 관(물)이 장면 속 재료와 반응한다(랙 첫 화면 6칸 안)', () => {
    expect(cells).toHaveLength(W * H)
    const slugs = new Set<string>()
    let filled = 0
    for (const c of cells) {
      const s = PRESETS[c].slug
      if (s !== 'empty') {
        filled++
        slugs.add(s)
      }
    }
    expect(filled / (W * H)).toBeGreaterThan(0.1)
    expect([...slugs].sort()).toEqual(['lava', 'stone', 'water'])
    const tube = PRESETS.find((m) => m.slug === HOME_START.tube)!
    expect(tube.reactions.some((x) => slugs.has(x.with))).toBe(true)
    expect(rackOrder(PRESETS).slice(0, 6).map((m) => m.slug)).toContain(HOME_START.tube)
  })
  it('공유 링크 예산: 장면만으로 예산의 5% 이하(그 위에 붓는 몫을 남긴다 — 갤러리 pick은 예산의 80%를 썼다)', async () => {
    const data = await encodeScene(cells, W, H)
    expect(data.length).toBeLessThanOrEqual(URL_BUDGET * 0.05)
  })
  it('데모 붓 자리 바로 아래(60칸 안)에 용암이 있다 — 첫 1초 안에 증기·돌', () => {
    for (let t = 0; t < DEMO_MS; t += 100) {
      const b = demoBrush(t, W, H, HOME_START.demo)!
      let y = b.y
      while (y < H && at(b.x, y) === 'empty') y++
      expect(at(b.x, y), `x=${b.x}`).toBe('lava')
      expect(y - b.y).toBeLessThanOrEqual(60)
    }
  })
})

describe('#414 무GPU 홈과 벽 대체', () => {
  it('시작 카드: 첫 레벨로 가는 주 CTA(Start the puzzles)', () => {
    const html = renderToStaticMarkup(<StartCard />)
    expect(html).toContain(`href="/play/${FIRST_LEVEL_ID}"`)
    expect(html).toContain('Start the puzzles')
    expect(html).toMatch(/class="sl-cta"/)
  })
  it('오늘 카드 quiet = 같은 링크, 보조 모양(주 CTA와 경쟁하지 않게)', () => {
    expect(renderToStaticMarkup(<TodayCard />)).toMatch(/<a href="\/daily" class="sl-cta">/)
    expect(renderToStaticMarkup(<TodayCard quiet />)).toMatch(/<a href="\/daily" class="sl-cta sl-cta-quiet">/)
  })
  it('벽 대체 = 큐레이션 앞 4점, 썸네일 파일이 있다', () => {
    const f = wallFallback(PICKS)
    expect(f).toHaveLength(WALL_FALLBACK_N)
    for (const p of f) expect(statSync(`public${pickThumb(p.id)}`).size).toBeGreaterThan(0)
  })
})

describe('P11 선택 관 한 번 붓기(S7)', () => {
  it('랙 스트립(rack/, 실제로 받는 파일)은 파일마다 20KB 이하이고 원본 strips/와 목록이 같다', () => {
    const rack = readdirSync('public/ui-next/posters/rack').filter((f) => f.endsWith('.webp'))
    expect(rack.sort()).toEqual(readdirSync('public/ui-next/posters/strips').sort())
    for (const f of rack) expect(statSync(`public/ui-next/posters/rack/${f}`).size, f).toBeLessThanOrEqual(20_000)
  })
  it('스트립 목록 = public/ui-next/posters/strips 파일, 고체 6종은 없음', () => {
    const files = readdirSync('public/ui-next/posters/strips')
      .map((f) => f.replace(/\.webp$/, ''))
      .sort()
    expect([...STRIP_SLUGS].sort()).toEqual(files)
    for (const m of rackOrder(PRESETS)) expect(STRIP_SLUGS.has(m.slug)).toBe(tabOf(m) !== 'solid')
  })
  it('재생 조건: 스트립 있음 + 새로 고름 + 움직임 허용 + Save-Data 아님(코어 수로 거르지 않음)', () => {
    const base = { slug: 'water', already: false, reducedMotion: false, saveData: false }
    expect(shouldPour(base)).toBe(true)
    expect(shouldPour({ ...base, slug: 'stone' })).toBe(false)
    expect(shouldPour({ ...base, already: true })).toBe(false)
    expect(shouldPour({ ...base, reducedMotion: true })).toBe(false)
    expect(shouldPour({ ...base, saveData: true })).toBe(false)
  })
  it('미리 받기: 보이는 순서 앞 6관 중 스트립 있는 것, Save-Data면 0', () => {
    const shown = rackOrder(PRESETS).map((m) => m.slug)
    const w = warmList(shown, false)
    expect(w.length).toBeGreaterThan(0)
    expect(w.length).toBeLessThanOrEqual(6)
    expect(w.every((s) => STRIP_SLUGS.has(s) && shown.indexOf(s) < 6)).toBe(true)
    expect(warmList(shown, true)).toEqual([])
    expect(warmList(['stone', 'wall', 'metal'], false)).toEqual([])
  })
  it('CSS 스트립 이동 = (프레임-1) x 관 폭, 길이는 보상 최대(900ms) 안', () => {
    const css = readFileSync('src/ui-next/home/home.css', 'utf8')
    expect(css).toContain(`translateX(-${(STRIP_FRAMES - 1) * TUBE_GLASS.w}px)`)
    expect(css).toContain(`steps(${STRIP_FRAMES}, jump-none)`)
    expect(STRIP_MS).toBeLessThanOrEqual(900)
  })
})

describe('P11 재료·도크 툴바 키보드(로빙)', () => {
  it('좌우 화살표는 감기, Home·End, 다른 키는 무시', () => {
    expect(rovingNext('ArrowRight', 17, 18)).toBe(0)
    expect(rovingNext('ArrowLeft', 0, 18)).toBe(17)
    expect(rovingNext('Home', 9, 18)).toBe(0)
    expect(rovingNext('End', 2, 18)).toBe(17)
    expect(rovingNext('Enter', 2, 18)).toBe(-1)
    expect(rovingNext('ArrowRight', 0, 0)).toBe(-1)
  })
  it('정지점: 마지막 포커스, 선택, 맨 앞 순(보이는 관 중에서)', () => {
    expect(rovingStop(['sand', 'water'], 'water', 'sand')).toBe('water')
    expect(rovingStop(['sand', 'water'], 'lava', 'water')).toBe('water')
    expect(rovingStop(['stone', 'wood'], null, 'sand')).toBe('stone')
    expect(rovingStop([], null, 'sand')).toBeNull()
  })
  const html = renderToStaticMarkup(<HomePour />)
  it('SSR: 재료 toolbar 하나, 관 18개 중 Tab 정지점은 선택된 sand 하나', () => {
    expect(html.match(/role="toolbar" aria-label="Material"/g)).toHaveLength(1)
    const tubes = html.match(/<button[^>]*class="sl-tube-btn"[^>]*>/g) ?? []
    expect(tubes).toHaveLength(18)
    const stops = tubes.filter((b) => b.includes('tabindex="0"'))
    expect(stops).toHaveLength(1)
    expect(stops[0]).toContain('aria-pressed="true"')
  })
  it('SSR: 엄지 도크 toolbar도 Tab 정지점 1개(Erase), 버튼 5개', () => {
    const dock = html.slice(html.indexOf('aria-label="Brush"'), html.indexOf('id="sl-share-why"'))
    const btns = dock.match(/<button[^>]*>/g) ?? []
    expect(btns).toHaveLength(5)
    expect(btns.filter((b) => b.includes('tabindex="0"'))).toHaveLength(1)
    expect(btns[0]).toContain('tabindex="0"')
  })
})

// ── #464(D-1217-01 리텐션 2순위) 홈 'Continue · 다음 방' ──
// 다시 온 사람(레벨 기록 = 깬 판이 하나라도 있는 기기)만, 마운트 뒤 클라이언트에서만 링크 하나. 서버 HTML·첫 렌더 변화 0(sitemap lastmod #467·AdSense ⑥).
// 다음 방 = ordered 순서의 첫 '열림(catalog.levelUnlocked)·미클리어' 판, 다 깼으면 /play. 저장 키(spill.v1.lvl.*)는 읽기만.
describe('#464 홈 Continue · 다음 방', () => {
  const LIST = ordered(LEVELS)
  const nameOf = (id: string) => LIST.find((l) => l.id === id)!.name
  const cleared = (...ids: string[]) => (id: string) => (ids.includes(id) ? 1 : 0)
  const REC = (stars: number) => JSON.stringify({ v: 1, stars, best: null, clears: 1 })
  /** 레벨 기록 저장소 가짜 — 읽기는 map, 쓰기(setItem·removeItem·clear)는 전부 writes로 센다 */
  const fake = (map: Record<string, string>) => {
    const writes = vi.fn()
    return { writes, storage: { getItem: (k: string) => map[k] ?? null, setItem: writes, removeItem: writes, clear: writes, key: () => null, length: 0 } }
  }
  const anchors = (html: string) =>
    [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attrs, inner]) => ({
      href: /href="([^"]*)"/.exec(attrs)?.[1] ?? null,
      cls: /class="([^"]*)"/.exec(attrs)?.[1] ?? '',
      text: inner.replace(/<[^>]+>/g, ''),
    }))
  afterEach(() => vi.unstubAllGlobals())

  it('no record -> no continue (DOM 변화 0)', () => {
    const empty = fake({})
    // 첫 단언 하나에 세 길을 묶는다 — 계산·저장소 읽기·서버/첫 렌더 중 어느 하나라도 기록 없이 그리면 여기서 빨강(오답 검사)
    expect({
      model: continueTarget(LEVELS, () => 0),
      read: continueFrom(LEVELS, empty.storage),
      ssr: renderToStaticMarkup(<ContinueRoom />),
    }).toEqual({ model: null, read: null, ssr: '' })
    // 저장소 막힘(null)·깨진 기록·별 0 기록도 '기록 없음'
    expect(continueFrom(LEVELS, null)).toBeNull()
    expect(continueFrom(LEVELS, fake({ [`${KEY_PREFIX}1-1`]: '{not json' }).storage)).toBeNull()
    expect(continueFrom(LEVELS, fake({ [`${KEY_PREFIX}1-1`]: REC(0) }).storage)).toBeNull()
    // 기록이 있어도 서버 HTML(SSR)·첫 렌더에는 없다 — 마운트 뒤에만 그린다(서버 `<main>` 해시 변화 0)
    const withRec = fake({ [`${KEY_PREFIX}1-1`]: REC(1) })
    vi.stubGlobal('localStorage', withRec.storage)
    expect(renderToStaticMarkup(<ContinueRoom />)).toBe('')
    const home = renderToStaticMarkup(<HomePour />)
    vi.unstubAllGlobals()
    expect(home).toBe(renderToStaticMarkup(<HomePour />))
    expect(home).not.toContain('sl-cont')
    expect(home).not.toContain('Continue')
    expect(empty.writes).not.toHaveBeenCalled()
    expect(withRec.writes).not.toHaveBeenCalled()
  })

  it('record -> one continue, href = first open uncleared', () => {
    // 1-1만 깸 → 1-2
    expect(continueTarget(LEVELS, cleared('1-1'))).toEqual({ href: '/play/1-2', label: `Continue · 1-2 ${nameOf('1-2')}` })
    // 마지막으로 깬 판 다음이 아니라 순서상 첫 미클리어(1-3 건너뛰고 1-4를 깼어도 1-3)
    expect(continueTarget(LEVELS, cleared('1-1', '1-2', '1-4'))?.href).toBe('/play/1-3')
    // 데일리로 W2 판만 깬 기기(W1 0판) — 기록은 있다, 다음 방은 W1 첫 판
    expect(continueTarget(LEVELS, cleared('2-2'))?.href).toBe('/play/1-1')
    // W1을 다 깨면 W2 첫 판
    const w1 = LIST.filter((l) => l.world === 1).map((l) => l.id)
    expect(continueTarget(LEVELS, cleared(...w1))?.href).toBe('/play/2-1')
    // 어떤 기록이든: 고른 판은 열림·미클리어이고, 그 앞 판은 전부 깼거나 잠김(levelUnlocked 그대로)
    for (const ids of [['1-1'], ['1-1', '1-2', '1-4'], ['2-2'], w1, [...w1, '2-1', '2-3']]) {
      const of = cleared(...ids)
      const t = continueTarget(LEVELS, of)!
      const id = t.href.replace('/play/', '')
      expect(of(id), ids.join()).toBe(0)
      expect(levelUnlocked(id, LEVELS, of), ids.join()).toBe(true)
      for (const l of LIST.slice(0, LIST.findIndex((x) => x.id === id))) expect(of(l.id) > 0 || !levelUnlocked(l.id, LEVELS, of), l.id).toBe(true)
    }
    // 저장소 길: 1-1 기록(별 마스크 1) → 1-2, 쓰기 0
    const f = fake({ [`${KEY_PREFIX}1-1`]: REC(1) })
    expect(continueFrom(LEVELS, f.storage)).toEqual(continueTarget(LEVELS, cleared('1-1')))
    expect(f.writes).not.toHaveBeenCalled()
    // 그리는 모양: 링크 하나(보조 모양 — 주 CTA ember는 오늘 카드의 Solve today 하나), 글자 'Continue · <id> <name>'
    const html = renderToStaticMarkup(<ContinueCard target={continueTarget(LEVELS, cleared('1-1'))!} />)
    const links = anchors(html)
    expect(links).toHaveLength(1)
    expect(links[0].href).toBe('/play/1-2')
    expect(links[0].text).toBe(`Continue · 1-2 ${nameOf('1-2')}`)
    expect(links[0].cls.split(' ')).toEqual(expect.arrayContaining(['sl-cta', 'sl-cta-quiet']))
  })

  it('all cleared -> /play', () => {
    const all = continueTarget(LEVELS, () => 1)
    expect(all).toEqual({ href: CONTINUE_ALL_HREF, label: 'Continue · Puzzles' })
    expect(CONTINUE_ALL_HREF).toBe('/play')
    // 마지막 판 하나만 남으면 그 판(데일리로 빠지지 않는다)
    const last = LIST[LIST.length - 1]
    expect(continueTarget(LEVELS, (id) => (id === last.id ? 0 : 1))?.href).toBe(`/play/${last.id}`)
    const links = anchors(renderToStaticMarkup(<ContinueCard target={all!} />))
    expect(links.map((a) => a.href)).toEqual(['/play'])
  })

  it('storage write 0 — 어떤 기록 상태로 읽어도 setItem·removeItem·clear 0', () => {
    const w1 = LIST.filter((l) => l.world === 1).map((l) => l.id)
    const maps: Record<string, string>[] = [{}, { [`${KEY_PREFIX}1-1`]: REC(7) }, Object.fromEntries(LIST.map((l) => [KEY_PREFIX + l.id, REC(3)])), Object.fromEntries(w1.map((id) => [KEY_PREFIX + id, REC(1)]))]
    for (const m of maps) {
      const f = fake(m)
      continueFrom(LEVELS, f.storage)
      expect(f.writes).not.toHaveBeenCalled()
    }
  })
})

describe('#498 무GPU 공유 장면 미리보기', () => {
  const GOLDEN_G = 'Y9zAeYOFYUuDGM8JRoYX7PQmpzwXZn8QCwA'
  const pick = PICKS.find((p) => p.id === '832_afMsVeU')!

  const makeDeps = (over: Partial<Parameters<typeof resolveNoGpuScene>[1]> = {}): Parameters<typeof resolveNoGpuScene>[1] => ({
    w: 1200,
    h: 600,
    sceneId: sceneIdFromHash,
    hasLink: hasEmbeddedScene,
    getScene: vi.fn().mockResolvedValue({ title: pick.title, creatorName: null }),
    pickOf: (id) => PICKS.find((p) => p.id === id),
    pickThumb,
    sandlabCreator: SANDLAB_CREATOR,
    readShare: vi.fn().mockImplementation(() => decodeScene(GOLDEN_G)),
    renderThumb: vi.fn().mockResolvedValue('iVBORw0KGgoAAAANSUhEUg=='),
    ...over,
  })

  it('헤드라인: 장면 없으면 기존 무GPU 그대로, 있으면 제목·작성자(있을 때) 또는 공유 링크 문구', () => {
    expect(noGpuHeadline(null)).toEqual({ title: NO_GPU_HEADLINE, sub: NO_GPU_SUB })
    expect(
      noGpuHeadline({ kind: 'scene', id: pick.id, title: 'After Hours', creatorName: 'Sandlab', imgSrc: pickThumb(pick.id), alt: pick.alt }),
    ).toEqual({ title: 'After Hours', sub: 'by Sandlab' })
    expect(
      noGpuHeadline({ kind: 'scene', id: 'AbC123', title: '', creatorName: null, imgSrc: '/api/scenes/AbC123/thumb', alt: 'Untitled' }),
    ).toEqual({ title: 'Untitled', sub: 'From the gallery' })
    expect(noGpuHeadline({ kind: 'link', imgSrc: 'data:image/png;base64,AA==', alt: 'A shared falling-sand scene' })).toEqual({
      title: 'A scene someone shared',
      sub: 'Made in Sandlab, sent as a link.',
    })
  })

  it('해시 없음·무관 해시 -> null (API·디코드 호출 0)', async () => {
    const deps = makeDeps()
    expect(await resolveNoGpuScene('', deps)).toBeNull()
    expect(await resolveNoGpuScene('#about', deps)).toBeNull()
    expect(await resolveNoGpuScene('#s=abc12', deps)).toBeNull()
    expect(deps.getScene).not.toHaveBeenCalled()
    expect(deps.readShare).not.toHaveBeenCalled()
    expect(deps.renderThumb).not.toHaveBeenCalled()
  })

  it('#s=<pick id>: 정적 픽 즉시 반환 (불필요한 API 호출·4초 대기 0)', async () => {
    const deps = makeDeps()
    const res = await resolveNoGpuScene(`#s=${pick.id}`, deps)
    expect(deps.getScene).not.toHaveBeenCalled()
    expect(res).toEqual({
      kind: 'scene',
      id: pick.id,
      title: pick.title,
      creatorName: SANDLAB_CREATOR,
      imgSrc: pickThumb(pick.id),
      alt: pick.alt,
    })
  })

  it('#s=<사용자 장면 id>: 단건 API 제목·작성자 + /api/scenes/<id>/thumb, 없는 id면 null', async () => {
    const ac = new AbortController()
    const userDeps = makeDeps({
      getScene: vi.fn().mockResolvedValue({ title: 'Lava bridge', creatorName: 'sora' }),
      signal: ac.signal,
    })
    expect(await resolveNoGpuScene('#s=UserSc01', userDeps)).toEqual({
      kind: 'scene',
      id: 'UserSc01',
      title: 'Lava bridge',
      creatorName: 'sora',
      imgSrc: '/api/scenes/UserSc01/thumb',
      alt: 'Lava bridge',
    })
    expect(userDeps.getScene).toHaveBeenCalledWith('UserSc01', ac.signal)

    const missingDeps = makeDeps({
      getScene: vi.fn().mockRejectedValue(new Error('HTTP 404')),
    })
    expect(await resolveNoGpuScene('#s=zzzzzzzz404x', missingDeps)).toBeNull()
  })

  it('AbortSignal: 이미 취소됐거나 in-flight 중 취소되면 null 반환 (늦은 응답 오염 차단)', async () => {
    const preAborted = new AbortController()
    preAborted.abort()
    const preDeps = makeDeps({ signal: preAborted.signal })
    expect(await resolveNoGpuScene('#s=UserSc01', preDeps)).toBeNull()
    expect(preDeps.getScene).not.toHaveBeenCalled()

    const midAborted = new AbortController()
    let finish!: (v: { title: string; creatorName: string }) => void
    const midDeps = makeDeps({
      signal: midAborted.signal,
      getScene: vi.fn(
        () =>
          new Promise<{ title: string; creatorName: string }>((resolve) => {
            finish = resolve
          }),
      ),
    })
    const pending = resolveNoGpuScene('#s=SlowSc01', midDeps)
    midAborted.abort()
    finish({ title: 'Stale Scene', creatorName: 'late' })
    expect(await pending).toBeNull()
  })

  it('#s=와 #g=가 둘 다 있으면 #s= 우선(readShare 호출 0)', async () => {
    const deps = makeDeps()
    const res = await resolveNoGpuScene(`#s=${pick.id}&g=${GOLDEN_G}`, deps)
    expect(res?.kind).toBe('scene')
    expect(deps.readShare).not.toHaveBeenCalled()
  })

  it('#g=<골든셋>: decodeScene + makeThumb data URL, 깨진 #g=·크기 불일치면 null', async () => {
    const deps = makeDeps()
    const res = await resolveNoGpuScene(`#g=${GOLDEN_G}`, deps)
    expect(res).toEqual({
      kind: 'link',
      imgSrc: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
      alt: 'A shared falling-sand scene',
    })
    expect(deps.renderThumb).toHaveBeenCalledTimes(1)

    const badDecode = makeDeps({ readShare: vi.fn().mockResolvedValue(null) })
    expect(await resolveNoGpuScene('#g=AAAA', badDecode)).toBeNull()

    const wrongSize = makeDeps({ readShare: vi.fn().mockResolvedValue({ cells: new Uint32Array(100), w: 10, h: 10 }) })
    expect(await resolveNoGpuScene(`#g=${GOLDEN_G}`, wrongSize)).toBeNull()

    const thumbFail = makeDeps({ renderThumb: vi.fn().mockRejectedValue(new Error('canvas failed')) })
    expect(await resolveNoGpuScene(`#g=${GOLDEN_G}`, thumbFail)).toBeNull()
  })

  it('NoGpuSceneCard 마크업: 그림·한 줄 안내·Copy link·Kakao Open in browser 유지, SSR HomePour 변화 0', () => {
    const ssr = renderToStaticMarkup(<HomePour />)
    expect(ssr).not.toContain('sl-nogpu-scene')
    expect(ssr).not.toContain(NO_GPU_SCENE_NOTE)

    const firefox = gpuAdvice('Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0')
    const url = `https://sandlab.app/#s=${pick.id}`
    const sceneHtml = renderToStaticMarkup(
      <NoGpuSceneCard
        scene={{ kind: 'scene', id: pick.id, title: pick.title, creatorName: SANDLAB_CREATOR, imgSrc: pickThumb(pick.id), alt: pick.alt }}
        advice={firefox}
        here={url}
        toast={null}
        onCopy={() => {}}
      />,
    )
    expect(sceneHtml).toContain(`src="${pickThumb(pick.id)}"`)
    expect(sceneHtml).toContain(NO_GPU_SCENE_NOTE)
    expect(sceneHtml).toContain('Copy link')
    expect(sceneHtml).not.toContain('kakaotalk://web/openExternal')

    const kakao = gpuAdvice('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 KAKAOTALK 10.0')
    const kakaoHtml = renderToStaticMarkup(
      <NoGpuSceneCard
        scene={{ kind: 'link', imgSrc: 'data:image/png;base64,AA==', alt: 'A shared falling-sand scene' }}
        advice={kakao}
        here={`https://sandlab.app/#g=${GOLDEN_G}`}
        toast={null}
        onCopy={() => {}}
      />,
    )
    expect(kakaoHtml).toContain('data:image/png;base64,AA==')
    expect(kakaoHtml).toContain('Open in browser')
    expect(kakaoHtml).toContain(encodeURIComponent(`https://sandlab.app/#g=${GOLDEN_G}`))
    expect(kakaoHtml).toContain('Copy link')
  })
})
