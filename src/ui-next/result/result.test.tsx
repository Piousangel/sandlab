import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLayout } from '@/lib/spill/render/layout'
import { POT_LEVEL } from '@/lib/spill/play/fixtures'
import { LEVELS } from '@/lib/spill/levels'
import { DAILY_KEY, DAILY_POOL_IDS, dailyIdFor, dayNumber } from '@/lib/spill/client/daily'
import { nextLevel } from '@/lib/spill/client/catalog'
import { levelShareText, shareTextV2 } from '@/lib/spill/client/share'
import { findViolations } from '../../../scripts/lint-ui-rules.mjs'
import { spillChrome } from '../spill/chrome'
import {
  MIN_STANDING_SAMPLE, PNG_BUDGET, SHARE_FORMATS, caption, officialNote, practiceLabel, shareFileName, shareLayout, shareRoute, standingLine, missedGemLine, shareSurface, savedStatus,
  type ShareFormat,
  revealPlan,
  REWARD_MAX_MS,
  STAR_GAP_MAX,
} from './model'
import { SpillResult, recordStat } from './SpillResult'
import type { SpillResultProps } from '../shell/spillTypes'

const STARS2 = { clear: true, gems: true, par: false, count: 2 }

describe('캡션 문구(caption)', () => {
  it('데일리는 Daily No.N · World, 레벨 모드는 World만 — 레벨 id 없음', () => {
    for (const id of DAILY_POOL_IDS) {
      const lv = LEVELS.find((x) => x.id === id)!
      const d = caption({ name: lv.name, world: lv.world, moves: 2, ticks: 366, stars: STARS2, daily: { n: 43 }, solution: false })
      expect(d.kicker).toBe(`Daily No.43 · World ${lv.world}`)
      const all = [d.kicker, d.title, d.starsLabel, d.stat, ...d.parts.map((x) => x.label)].join(' ')
      expect(all.includes(id), id).toBe(false)
    }
    const l = caption({ name: 'First Dig', world: 1, moves: 1, ticks: 348, stars: { clear: true, gems: true, par: true, count: 3 }, daily: null, solution: false })
    expect(l).toMatchObject({ kicker: 'World 1', title: 'First Dig', starsLabel: '3 of 3 stars', stat: '1 move · 5.8s' })
  })
  it('별 내역은 Clear·Gems·Par 순서, 받은 것만 got', () => {
    const c = caption({ name: 'x', world: 1, moves: 2, ticks: 60, stars: STARS2, daily: null, solution: false })
    expect(c.parts).toEqual([
      { label: 'Clear', got: true },
      { label: 'Gems', got: true },
      { label: 'Par', got: false },
    ])
  })
})

describe('상위 N% 한 줄(standingLine) — 자리와 인터페이스만, 가짜 수치 금지', () => {
  it('데이터가 없으면 null(줄 자체를 그리지 않는다)', () => {
    expect(standingLine(null)).toBeNull()
    expect(standingLine(undefined)).toBeNull()
  })
  it('표본이 작거나 값이 이상하면 null', () => {
    expect(standingLine({ topPercent: 18, sample: MIN_STANDING_SAMPLE - 1 })).toBeNull()
    expect(standingLine({ topPercent: 0, sample: 100 })).toBeNull()
    expect(standingLine({ topPercent: 101, sample: 100 })).toBeNull()
    expect(standingLine({ topPercent: Number.NaN, sample: 100 })).toBeNull()
  })
  it('값이 있으면 반올림한 정수 퍼센트(최소 1)', () => {
    expect(standingLine({ topPercent: 17.6, sample: 60 })).toBe('Top 18% of today’s clears')
    expect(standingLine({ topPercent: 0.2, sample: 400 })).toBe('Top 1% of today’s clears')
  })
})

describe('보조 문구(S4)', () => {
  it('데일리 재도전 = 연습, 공식 기록은 첫 클리어라고 문구로 말한다', () => {
    expect(practiceLabel(true, 2)).toBe('Practice for 3 stars')
    expect(practiceLabel(true, 3)).toBe('Practice again')
    expect(practiceLabel(false, 1)).toBe('Retry for 3 stars')
    expect(officialNote({ official: true })).toMatch(/first clear stays today.s official record/)
    expect(officialNote({ official: false })).toMatch(/^Practice run\./)
    expect(officialNote(null)).toBeNull()
  })
  it('공식 기록의 수·시간(시간은 ticks가 있을 때만)', () => {
    expect(recordStat({ stars: 2, moves: 2, ticks: 366, mask: 3 })).toBe('2 moves · 6.1s')
    expect(recordStat({ stars: 1, moves: 1 })).toBe('1 move')
  })
})

describe('공유 이미지 배치(shareLayout)', () => {
  it('1:1 = 1080x1080, OG = 1200x630 두 포맷만', () => {
    expect(Object.keys(SHARE_FORMATS)).toEqual(['square', 'wide'])
    expect(SHARE_FORMATS.square).toMatchObject({ w: 1080, h: 1080 })
    expect(SHARE_FORMATS.wide).toMatchObject({ w: 1200, h: 630 })
  })
  it('액자·못·글 칸이 캔버스 안에 있고 서로 겹치지 않는다(배율을 낮춰도)', () => {
    for (const f of ['square', 'wide'] as ShareFormat[]) {
      for (let k = f === 'square' ? 3 : 2; k >= 1; k--) {
        const L = shareLayout(f, k)
        const F = L.frame
        expect(F.w).toBe(160 * k + F.mat * 2)
        expect(F.h).toBe(240 * k + F.mat * 2)
        expect(F.x).toBeGreaterThanOrEqual(0)
        expect(F.y + F.h).toBeLessThanOrEqual(L.h)
        expect(L.nail.y - L.nail.r).toBeGreaterThanOrEqual(0)
        expect(L.nail.y).toBeLessThan(F.y)
        expect(F.x + F.w).toBeLessThan(L.text.x)
        expect(L.text.x + L.text.w).toBeLessThanOrEqual(L.w)
        expect(L.text.siteY).toBeLessThanOrEqual(L.h)
        for (const y of [L.text.kickerY, L.text.titleY, L.text.beadsY, L.text.statY]) expect(y).toBeLessThan(L.text.siteY)
      }
    }
  })
})

describe('#305 L1 놓친 보석 문장', () => {
  it('보석 1개 판은 단수 그대로, 2개 이상이면 남은 수에 맞춘 복수형', () => {
    expect(missedGemLine({ got: 1, total: 1 })).toBe('')
    expect(missedGemLine({ got: 0, total: 1 })).toBe('The gem is still in the room.')
    expect(missedGemLine({ got: 0, total: 2 })).toBe('2 gems are still in the room.')
    expect(missedGemLine({ got: 1, total: 3 })).toBe('2 gems are still in the room.')
    expect(missedGemLine({ got: 2, total: 3 })).toBe('1 gem is still in the room.')
    expect(missedGemLine({ got: 0, total: 0 })).toBe('')
  })
})

describe('공유 경로(shareRoute)', () => {
  it('Web Share Level 2(files)면 파일 공유, 아니면 데스크톱 다운로드, 폰은 텍스트 복사', () => {
    expect(shareRoute({ canShareFiles: true, finePointer: true })).toBe('share-file')
    expect(shareRoute({ canShareFiles: true, finePointer: false })).toBe('share-file')
    expect(shareRoute({ canShareFiles: false, finePointer: true })).toBe('download')
    expect(shareRoute({ canShareFiles: false, finePointer: false })).toBe('copy-text')
  })
  it('#305 L2: 데스크톱 다운로드 뒤 결과 글자도 복사 — 상태 문구가 둘 다 말한다(복사 실패면 저장만)', () => {
    expect(savedStatus('a.png', true)).toBe('Image saved as a.png. Result text copied too.')
    expect(savedStatus('a.png', false)).toBe('Image saved as a.png.')
  })
  it('#305 레벨 모드 Share도 share_click — 공유 지점 daily | level(worker SHARE_SURFACES 안)', () => {
    expect(shareSurface({ n: 3 })).toBe('daily')
    expect(shareSurface(null)).toBe('level')
    const src = readFileSync('src/ui-next/result/SpillResult.tsx', 'utf8')
    expect(src).not.toMatch(/if \(daily\) trackEvent\('share_click'/)
    expect(src).toMatch(/trackEvent\('share_click', shareSurface\(daily\)\)/)
  })
  it('파일 이름에 레벨 id가 없다', () => {
    expect(shareFileName({ n: 43 }, 'Two Pots', 'square')).toBe('sandlab-daily-43-square.png')
    expect(shareFileName(null, 'First Dig!', 'wide')).toBe('sandlab-spill-first-dig-wide.png')
  })
})

describe('공유 텍스트', () => {
  it('데일리 텍스트(shareTextV2)에 레벨 id가 없다 — prod 결과 카드·새 결과 화면이 같은 것을 쓴다', () => {
    for (let n = 1; n <= 9; n++) expect(shareTextV2({ stars: 2, moves: 2, ticks: 366, mask: 3 }, n).includes(dailyIdFor(n))).toBe(false)
  })
  it('레벨 모드 텍스트는 이름·레벨 링크(이모지 없음, 글자 단위 검사는 share.test.ts)', () => {
    const t = levelShareText({ id: '1-1', name: 'First Dig' }, 3, 1, 348)
    expect(t.startsWith('Sandlab Spill · First Dig ')).toBe(true)
    expect(t.endsWith(' 1 move · 5.8s\nhttps://sandlab.app/play/1-1')).toBe(true)
    expect(/\p{Extended_Pictographic}/u.test(t)).toBe(false)
  })
})

// ── 컴포넌트 SSR ──
const layout = computeLayout({ vw: 390, vh: 844, dpr: 3, chrome: spillChrome(390) })
const base: SpillResultProps = {
  layout,
  level: POT_LEVEL,
  moves: 2,
  ticks: 366,
  stars: STARS2,
  gems: { got: 1, total: 1 },
  board: () => null,
  starGapMs: 0,
  onStar: () => {},
  onSkip: () => {},
  solution: false,
  daily: null,
  nextHref: '/play/t-gate',
  nextName: 'Gate',
  onPractice: () => {},
}
const dailyProps = (official: boolean, standing: SpillResultProps['daily'] extends infer D ? (D extends { standing: infer S } ? S : never) : never = null): SpillResultProps => ({
  ...base,
  daily: { n: 43, official, record: { stars: 2, moves: 2, ticks: 366, mask: 3 }, text: shareTextV2({ stars: 2, moves: 2, ticks: 366, mask: 3 }, 43), standing },
})

describe('SpillResult 렌더(SSR)', () => {
  it('데일리 공식 기록: 숨은 공유 재료 캔버스·Daily No.N·+1 stratum·Share image(Ember 하나)·Copy·Practice, Next room 없음, 레벨 id 없음', () => {
    const html = renderToStaticMarkup(<SpillResult {...dailyProps(true)} />)
    expect(html).toMatch(/<canvas[^>]*class="sl-rs-board"[^>]*hidden/)
    expect(html).toContain('Daily No.43')
    expect(html).toContain('+1 stratum')
    expect(html).toContain('Share image')
    expect(html).toContain('aria-label="Copy result text"')
    expect(html).toContain('aria-label="Practice for 3 stars"')
    expect(html).toMatch(/first clear stays today.s official record/)
    expect(html).not.toContain('Next room')
    expect(html.match(/class="sl-rs-go"/g)?.length).toBe(1)
    expect(html.includes(POT_LEVEL.id)).toBe(false)
    expect(html).toContain('aria-label="Level cleared"')
  })
  it('상위 N%: 데이터 없으면 줄이 없다, 있으면 한 줄', () => {
    expect(renderToStaticMarkup(<SpillResult {...dailyProps(true)} />)).not.toContain('sl-rs-standing')
    expect(renderToStaticMarkup(<SpillResult {...dailyProps(true, { topPercent: 18, sample: 80 })} />)).toContain('Top 18% of today')
  })
  it('연습 판: +1 stratum 없음, 연습 문구, 이미지 공유 없음(보드는 연습 판·기록은 공식 — 섞지 않는다), 주 행동 = 공식 기록 텍스트', () => {
    const html = renderToStaticMarkup(<SpillResult {...dailyProps(false)} />)
    expect(html).not.toContain('+1 stratum')
    expect(html).toContain('Practice run.')
    expect(html).not.toContain('Share image')
    expect(html).not.toContain('sl-rs-fmt')
    expect(html).toContain('Copy today&#x27;s result')
    expect(html.match(/class="sl-rs-go"/g)?.length).toBe(1)
  })
  it('레벨 모드: 주 행동 Next room 링크 + Share·Copy·Retry, 데일리 모드 문구 없음(#463 보조 링크 1곳뿐), 마지막 방이면 데일리', () => {
    const html = renderToStaticMarkup(<SpillResult {...base} />)
    expect(html).toContain('href="/play/t-gate"')
    expect(html).toContain('Next room · t-gate Gate')
    expect(html).toContain('aria-label="Retry for 3 stars"')
    expect(html).toContain('aria-label="Share image"')
    // #463: 데일리 모드 문구(키커 'Daily No.N cleared'·stratum)는 없다. 'Daily No.'는 오늘 데일리 보조 링크의 접근 이름 한 곳뿐(아래 '#463' 묶음)
    expect(html).not.toMatch(/Daily No\.\d+ cleared/)
    expect(html.match(/Daily No\./g)?.length).toBe(1)
    expect(html).toMatch(/<a[^>]*href="\/daily"[^>]*aria-label="Play today’s daily, Daily No\.\d+"/)
    expect(html).not.toContain('stratum')
    const last = renderToStaticMarkup(<SpillResult {...base} nextHref={null} nextName={null} />)
    expect(last).toContain('href="/daily"')
  })
  it('해답 보기: 공유 없이 Try it yourself 하나', () => {
    const html = renderToStaticMarkup(<SpillResult {...base} solution />)
    expect(html).toContain('Try it yourself')
    expect(html).not.toContain('Share image')
    expect(html).toContain('aria-label="Solution replay"')
  })
  it('별은 HUD와 같은 모래 별(StarMark) 한 벌, 이모지·기호 없음', () => {
    const html = renderToStaticMarkup(<SpillResult {...dailyProps(true)} />)
    expect(html.match(/data-shape="got"/g)?.length).toBe(2)
    expect(html.match(/data-shape="lost"/g)?.length).toBe(1)
    expect(html).not.toContain('#i-star-full')
    // 별·유리알 문자(U+2605·2606·25CF·25CB)를 글자로 그리지 않는다 — 코드포인트로 만들어 검사(이 파일도 린트 대상)
    const glyphs = [0x2605, 0x2606, 0x25cf, 0x25cb].map((c) => String.fromCodePoint(c))
    expect(/\p{Extended_Pictographic}/u.test(html)).toBe(false)
    for (const g of glyphs) expect(html.includes(g), g).toBe(false)
  })
})

// ── #463(D-1217-01) 레벨 결과 판 → 오늘 데일리 보조 줄 ──
// 오늘 데일리를 안 풀었으면 'Play today’s daily' 링크(/daily, 접근 이름에 Daily No.N), 풀었으면 'Next daily in HH:MM' 글줄(링크 0).
// 주 행동(.sl-rs-go = 다음 방)은 그대로, 데일리 결과 판 변화 0, 마지막 방(주 행동이 이미 /daily)이면 보조 줄 0. 데일리 저장 키는 읽기만.
describe('#463 레벨 결과 판의 오늘 데일리 보조 줄', () => {
  const NOW = Date.UTC(2026, 11, 17, 21, 30) // 다음 UTC 자정까지 02:30
  const TODAY = dayNumber(NOW)
  const REC = { stars: 2, moves: 3, ticks: 400, mask: 3 }
  let writes: ReturnType<typeof vi.fn>
  /** 데일리 저장 키(DAILY_KEY)에 날짜별 기록 맵을 둔 가짜 저장소 — 쓰기는 전부 writes로 센다 */
  const storage = (map: Record<number, unknown>) =>
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k === DAILY_KEY ? JSON.stringify(map) : null),
      setItem: writes,
      removeItem: writes,
      clear: writes,
      key: () => null,
      length: 0,
    })
  const solvedToday = () => storage({ [TODAY - 1]: REC, [TODAY]: REC })
  const notSolvedToday = () => storage({ [TODAY - 1]: REC }) // 어제 기록은 오늘 푼 것이 아니다
  const levelProps = (id: string): SpillResultProps => {
    const level = LEVELS.find((x) => x.id === id)!
    const nx = nextLevel(LEVELS, id)
    return { ...base, level, nextHref: nx ? `/play/${nx.id}` : null, nextName: nx?.name ?? null }
  }
  const anchors = (html: string) =>
    [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attrs, inner]) => ({
      href: /href="([^"]*)"/.exec(attrs)?.[1] ?? null,
      cls: /class="([^"]*)"/.exec(attrs)?.[1] ?? '',
      aria: /aria-label="([^"]*)"/.exec(attrs)?.[1] ?? null,
      text: inner.replace(/<[^>]+>/g, ''),
    }))
  const primary = (html: string) => anchors(html).filter((a) => a.cls.split(' ').includes('sl-rs-go'))
  const LAST = LEVELS.find((l) => !nextLevel(LEVELS, l.id))!

  beforeEach(() => {
    writes = vi.fn()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('level sheet daily link — 오늘 안 풂: /daily 링크 1개(Play today’s daily, 접근 이름에 Daily No.N), 주 행동은 다음 방 그대로', () => {
    notSolvedToday()
    const nx = nextLevel(LEVELS, '1-1')!
    const html = renderToStaticMarkup(<SpillResult {...levelProps('1-1')} />)
    // 주 행동 먼저: .sl-rs-go 하나, href = nextLevel 그대로(보조 줄을 주 행동으로 바꾸면 여기서 빨강)
    const go = primary(html)
    expect(go).toHaveLength(1)
    expect(go[0].href).toBe(`/play/${nx.id}`)
    expect(html.match(/class="sl-rs-go"/g)?.length).toBe(1)
    // 보조 줄: /daily 링크 하나
    const daily = anchors(html).filter((a) => a.href === '/daily')
    expect(daily).toHaveLength(1)
    expect(daily[0].text).toBe('Play today’s daily')
    // 접근 이름은 보이는 글자로 시작(label-in-name) + 오늘 번호
    expect(daily[0].aria).toBe(`Play today’s daily, Daily No.${TODAY}`)
    expect(daily[0].cls.split(' ')).not.toContain('sl-rs-go')
    expect(html).not.toContain('Next daily in')
    expect(writes).not.toHaveBeenCalled()
  })

  it('level sheet countdown — 오늘 풂: /daily 링크 0, Next daily in HH:MM 글줄 1개(기존 .sl-rs-until)', () => {
    solvedToday()
    const nx = nextLevel(LEVELS, '1-1')!
    const html = renderToStaticMarkup(<SpillResult {...levelProps('1-1')} />)
    expect(anchors(html).filter((a) => a.href === '/daily')).toHaveLength(0)
    expect(html).not.toContain('Play today’s daily')
    expect(html.match(/Next daily in \d\d:\d\d/g)).toEqual(['Next daily in 02:30'])
    expect(html).toMatch(/<p class="sl-rs-until"[^>]*>Next daily in 02:30<\/p>/)
    const go = primary(html)
    expect(go).toHaveLength(1)
    expect(go[0].href).toBe(`/play/${nx.id}`)
    expect(writes).not.toHaveBeenCalled()
  })

  it('daily sheet unchanged — 데일리 결과 판(공식·연습)은 오늘 기록이 있든 없든 같은 마크업, 보조 줄 0', () => {
    for (const official of [true, false]) {
      notSolvedToday()
      const a = renderToStaticMarkup(<SpillResult {...dailyProps(official)} />)
      solvedToday()
      const b = renderToStaticMarkup(<SpillResult {...dailyProps(official)} />)
      vi.unstubAllGlobals()
      const c = renderToStaticMarkup(<SpillResult {...dailyProps(official)} />)
      expect(b, `official=${official}`).toBe(a)
      expect(c, `official=${official}`).toBe(a)
      expect(a).not.toContain('Play today’s daily')
      expect(a).not.toContain('Next daily in')
      expect(a).not.toContain('href="/daily"')
      expect(a.match(/class="sl-rs-until"/g)?.length).toBe(1)
      expect(a).toContain('Next puzzle at midnight UTC')
    }
    expect(writes).not.toHaveBeenCalled()
  })

  it('last room no duplicate — 마지막 방: 주 행동만 /daily, 보조 줄 0(안 풂·풂 모두)', () => {
    for (const set of [notSolvedToday, solvedToday]) {
      set()
      const html = renderToStaticMarkup(<SpillResult {...levelProps(LAST.id)} />)
      const daily = anchors(html).filter((a) => a.href === '/daily')
      expect(daily, set.name).toHaveLength(1)
      expect(daily[0].cls.split(' '), set.name).toContain('sl-rs-go')
      expect(html.match(/Play today’s daily/g)?.length, set.name).toBe(1)
      expect(html, set.name).not.toContain('Next daily in')
      expect(html, set.name).not.toContain('Daily No.')
    }
    expect(writes).not.toHaveBeenCalled()
  })
})

describe('금지 규칙 린트', () => {
  it('result 폴더 소스에 이모지·기호·회색 패널 중첩 없음', async () => {
    const { readFileSync, readdirSync } = await import('node:fs')
    const { join } = await import('node:path')
    const dir = join(__dirname)
    for (const f of readdirSync(dir).filter((x) => /\.(tsx?|css)$/.test(x) && !x.endsWith('.test.tsx'))) {
      const src = readFileSync(join(dir, f), 'utf8')
      expect(findViolations(src, f), f).toEqual([])
    }
  })
})

vi.mock('@/lib/sand/gallery', () => ({ trackEvent: () => {} }))

describe('결과 시트 등장 순서 (카드 #155)', () => {
  it('별은 하나씩 찍히고(간격 > 0), 판 등장부터 마지막 별이 자리 잡을 때까지 ≤ 900ms(#227 PR3, D-1203-09)', () => {
    const r = revealPlan(250) // fx.ts starGapMs(렌더 동결) — 여기서 상한 200으로 줄인다
    expect(r.starAt).toHaveLength(3)
    expect(r.starAt[0]).toBeGreaterThanOrEqual(r.sideAt + r.sideMs)
    expect(r.starAt[1] - r.starAt[0]).toBe(STAR_GAP_MAX)
    expect(r.starAt[2] - r.starAt[1]).toBeGreaterThan(0)
    expect(r.labelAt).toBeGreaterThanOrEqual(r.starAt[2] + r.popMs)
    expect(r.labelAt).toBeLessThanOrEqual(REWARD_MAX_MS)
    expect(revealPlan(120).starAt[1] - revealPlan(120).starAt[0]).toBe(120)
  })
  it("'N of 3 stars' 줄 없음 · 별 3개 알갱이는 마지막 별 뒤에(순차) / 즉시 공개면 처음부터", () => {
    const seq = renderToStaticMarkup(<SpillResult {...base} starGapMs={250} />)
    expect(seq).not.toContain('sl-rs-starsl')
    expect(seq).toMatch(/class="sl-rs-plate"(?![^>]*data-done)/)
    const now = renderToStaticMarkup(<SpillResult {...base} />)
    expect(now).toMatch(/class="sl-rs-plate"[^>]*data-done="1"/)
  })
})
