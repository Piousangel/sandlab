/**
 * 카드 #164 오답 검사 — 결과 시트 v3(시안 A2「모래 길」).
 * ① 시트의 별 상태 = HUD 별 조건 칩 상태(클리어 순간) = 실제 판정(score.ts stars) — 조합 전수 + 1-1(3별)·1-3(1별) 실제 플레이.
 * ② 주 행동 '다음 방' href = 실제 다음 레벨(catalog.nextLevel), 마지막 방이면 데일리.
 * ③ 기록 칸(수·시간·보석)의 par 대비 표시 = 판정과 같은 기준.
 * ④ 재질: 기본 베이지 알약(bone-2 면·--sl-lift) 없음, 누름 ≥44px, Ember 하나.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { nextLevel } from '@/lib/spill/client/catalog'
import { SpillController } from '@/lib/spill/play/controller'
import { startAutoplay } from '@/lib/spill/play/autoplay'
import { parTicks, stars as judge } from '@/lib/spill/play/score'
import type { RunResult } from '@/lib/spill/play/attempt'
import { computeLayout } from '@/lib/spill/render/layout'
import { spillChrome } from '../spill/chrome'
import { starConds } from '../spill/hudModel'
import { nextAction, sheetStars, statCells } from './model'
import { SpillResult } from './SpillResult'
import type { SpillResultProps } from '../shell/spillTypes'

vi.mock('@/lib/sand/gallery', () => ({ trackEvent: () => {} }))

const lv = (id: string) => {
  const l = LEVELS.find((x) => x.id === id)
  if (!l) throw new Error(id)
  return l
}
const run = (o: Partial<RunResult>): RunResult => ({
  id: 'x', lh: '', outcome: 'cleared', reason: null, ticks: 0, moves: 0, dug: 0, gems: 0, gemTotal: 0, gemMask: [], latched: [], targetsLeft: 0, hash: '', ...o,
})
/** 클리어 순간 HUD 칩 상태(SpillPlayer가 Frame에 넘기는 것과 같은 입력) */
const hudAtClear = (r: RunResult, par: { moves: number; secs: number } | null) =>
  starConds({ phase: 'cleared', gemsGot: r.gems, gemTotal: r.gemTotal, moves: r.moves, ticks: r.ticks, par }).map((c) => c.state)

const layout = computeLayout({ vw: 390, vh: 844, dpr: 3, chrome: spillChrome(390) })
const props = (level: ReturnType<typeof lv>, r: RunResult): SpillResultProps => {
  const nx = nextLevel(LEVELS, level.id)
  return {
    layout, level, moves: r.moves, ticks: r.ticks, stars: judge(r, level), gems: { got: r.gems, total: r.gemTotal },
    board: () => null, starGapMs: 0, onStar: () => {}, onSkip: () => {}, solution: false, daily: null,
    nextHref: nx ? `/play/${nx.id}` : null, nextName: nx?.name ?? null, onPractice: () => {},
  }
}
const renderedStars = (html: string) => [...html.matchAll(/data-rs-star="(\w+)" data-state="(\w+)"/g)].map((m) => `${m[1]}:${m[2]}`)

describe('① 시트 별 = HUD 칩 = 판정', () => {
  it('조합 전수(보석 0~2/총 0~2, 수 par±1, 시간 par±1틱, par 없음)', () => {
    let n = 0
    for (const par of [{ moves: 2, secs: 5.3 }, null])
      for (const total of [0, 1, 2])
        for (let got = 0; got <= total; got++)
          for (const moves of [1, 2, 3])
            for (const dt of [-1, 0, 1]) {
              const r = run({ gems: got, gemTotal: total, moves, ticks: parTicks(5.3) + dt })
              const s = judge(r, { par: par ?? undefined })
              const want = [s.clear, s.gems, s.par].map((g) => (g ? 'got' : 'lost'))
              expect(sheetStars(s), JSON.stringify({ par, total, got, moves, dt })).toEqual(want)
              expect(hudAtClear(r, par), JSON.stringify({ par, total, got, moves, dt })).toEqual(want)
              n++
            }
    expect(n).toBeGreaterThan(100)
  })

  it('1-1 실제 해답, 3별: 시트·HUD·판정 모두 got got got', () => {
    const level = lv('1-1')
    const c = new SpillController(level, { now: () => 0 })
    startAutoplay(c)
    c.advance(3000)
    const r = c.getState().result!
    expect(r.outcome).toBe('cleared')
    const html = renderToStaticMarkup(<SpillResult {...props(level, r)} />)
    expect(renderedStars(html)).toEqual(['clear:got', 'gem:got', 'par:got'])
    expect(hudAtClear(r, level.par ?? null)).toEqual(['got', 'got', 'got'])
  })

  it('1-3 실제 플레이(양쪽 Dig + 쓸모없는 Dig 하나, 가운데 안 팜), 1별: 시트·HUD 모두 clear:got gem:lost par:lost', () => {
    const level = lv('1-3')
    const c = new SpillController(level, { now: () => 0 })
    for (const [tx, ty, tx2, ty2] of [[9, 9, 9, 12], [10, 9, 10, 12], [29, 10, 29, 13]]) expect(c.act({ verb: 'dig', tx, ty, tx2, ty2 }).ok).toBe(true)
    c.run()
    c.advance(3000)
    const r = c.getState().result!
    expect(r.outcome).toBe('cleared')
    const s = judge(r, level)
    expect(s.count).toBe(1)
    const html = renderToStaticMarkup(<SpillResult {...props(level, r)} />)
    expect(renderedStars(html)).toEqual(['clear:got', 'gem:lost', 'par:lost'])
    // HUD: 클리어 뒤 못 먹은 보석은 open(아직 가능)이 아니라 lost — 시트와 같은 모양
    expect(hudAtClear(r, level.par ?? null)).toEqual(['got', 'lost', 'lost'])
    // 'N of 3 stars' 줄은 지웠다(#227 PR3) — 별 판 접근 이름 + 놓친 별 이유 한 줄
    expect(html).toContain('aria-label="Stars: Clear earned, Gems missed, Par missed"')
    expect(html).toContain('class="sl-rs-why"')
  })
})

describe('② 다음 방 = 실제 다음 레벨, 마지막이면 데일리', () => {
  it('모든 레벨: 시트의 주 행동 href·글자 = nextLevel', () => {
    for (const level of LEVELS) {
      const nx = nextLevel(LEVELS, level.id)
      const a = nextAction(nx ? `/play/${nx.id}` : null, nx?.name ?? null)
      if (nx) {
        expect(a.href).toBe(`/play/${nx.id}`)
        expect(a.label).toBe(`Next room · ${nx.id} ${nx.name}`)
      } else expect(a.href).toBe('/daily')
    }
  })
  it("Think path(D-1217-01): 다음 판이 잠겼고 그 뒤 열린 안 깬 판도 없으면 /play 'All levels'", () => {
    expect(nextAction('/play', null)).toEqual({ href: '/play', label: 'All levels' })
  })
  it('1-1 렌더: data-rs-next href="/play/1-2", Ember 주 행동 하나', () => {
    const level = lv('1-1')
    const html = renderToStaticMarkup(<SpillResult {...props(level, run({ moves: 1, ticks: 200, gems: 1, gemTotal: 1 }))} />)
    expect(html).toMatch(/<a[^>]*class="sl-rs-go"[^>]*data-rs-next="1"[^>]*href="\/play\/1-2"|<a[^>]*href="\/play\/1-2"[^>]*data-rs-next/)
    expect(html).toContain('1-2 Detour')
    expect(html.match(/class="sl-rs-go"/g)?.length).toBe(1)
  })
})

describe('③ 기록 칸 par 대비 = 판정 기준', () => {
  it('수·시간 각각 ≤ par면 ok, 넘으면 아님 / 보석 found·missed', () => {
    const par = { moves: 2, secs: 5.3 }
    const a = statCells({ moves: 2, ticks: parTicks(5.3), par, gems: { got: 1, total: 1 } })
    expect(a.map((c) => [c.key, c.value, c.note, c.ok])).toEqual([
      ['moves', '2', 'target 2', true],
      ['time', '5.3s', 'target 5.3s', true],
      ['gem', '1/1', 'found', true],
    ])
    const b = statCells({ moves: 3, ticks: parTicks(5.3) + 1, par, gems: { got: 0, total: 1 } })
    expect(b.map((c) => c.ok)).toEqual([false, false, false])
    expect(b[2].note).toBe('missed')
    const c = statCells({ moves: 1, ticks: 60, par: null, gems: { got: 0, total: 0 } })
    expect(c.map((x) => x.ok)).toEqual([null, null, true])
    expect(c[2].note).toBe('free star')
  })
})

describe('④ 재질·크기 규칙(CSS 정적 — 실측은 PR의 390 e2e)', () => {
  const css = readFileSync('src/ui-next/result/result.css', 'utf8')
  // #227 PR3(D-1203-07 버튼 2종): 보조 = pill 44(--sl-stone 면 + 1px 선 + --sl-lift 한 겹), 주 = ember pill 52. bone-2 면 알약은 여전히 없음
  it('bone-2 면 알약 없음 · 보조 pill은 돌 면 + 선', () => {
    expect(css).not.toMatch(/background:\s*var\(--sl-bone-2\)/)
    const m = css.match(/\n\.sl-rs-btn \{([^}]*)\}/)
    expect(m![1]).toMatch(/background:\s*var\(--sl-stone\)/)
    expect(m![1]).toMatch(/border:\s*1px solid var\(--sl-stone-line\)/)
  })
  it('누름 면 높이 ≥44(주 pill = --sl-btn-primary-h 52, 보조 = --sl-btn-round 44)', () => {
    const go = css.match(/\n\.sl-rs-go \{([^}]*)\}/)![1]
    expect(go).toMatch(/min-height:\s*var\(--sl-btn-primary-h\)/)
    expect(go).toMatch(/border-radius:\s*var\(--sl-r-pill\)/)
    const btn = css.match(/\n\.sl-rs-btn \{([^}]*)\}/)![1]
    expect(btn).toMatch(/height:\s*var\(--sl-btn-round\)/)
    expect(btn).toMatch(/border-radius:\s*var\(--sl-r-pill\)/)
  })
})
