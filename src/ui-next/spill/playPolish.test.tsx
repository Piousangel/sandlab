/**
 * 카드 #168·#173 오답 검사 — 플레이 HUD·결과 시트 다듬기.
 * ① 보석 없는 레벨(데일리·2-4 등)은 HUD에 Gem 칩이 없다. 보이는 칩 상태 = 시트 별 상태 = 실제 판정(키별 대조).
 * ② 390(좁은 칩)에서도 Par 칩에 기준값(수·시간)이 보인다 — 진행 줄을 숨기는 1-1·1-2 포함.
 * ③ 별 칩: 1440도 사암 판 재질(투명 외곽선 판 금지), 놓친 칩에 취소선 없음, got 별에 광택 빛선(획) 없음.
 * ④ 포커스 링 1겹: 플레이·결과 시트의 :focus-visible 규칙은 outline을 켜지 않는다(링은 --sl-focus 그림자 하나).
 * ⑤ 보조 버튼 이름: 레벨 모드는 별 수와 상관없이 'Retry' 하나(390·1440 같은 컴포넌트, 'Replay' 없음).
 * ⑥ 결과가 뜨면(도구 숨김) 보드 아래 진행 줄을 그리지 않는다 — 시트 기록 칸과 같은 정보가 두 번 보이지 않게.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { nextLevel } from '@/lib/spill/client/catalog'
import { parTicks, stars as judge } from '@/lib/spill/play/score'
import type { RunResult } from '@/lib/spill/play/attempt'
import { computeLayout } from '@/lib/spill/render/layout'
import { spillChrome } from './chrome'
import { StarMark } from './HudArt'
import { hudConds } from './hudModel'
import { Frame, ProgressLine, StarConds } from './SpillHud'
import { sheetStars } from '../result/model'
import { SpillResult } from '../result/SpillResult'
import type { SpillFrameProps, SpillResultProps } from '../shell/spillTypes'

vi.mock('@/lib/sand/gallery', () => ({ trackEvent: () => {} }))
vi.mock('next/navigation', () => ({ usePathname: () => '/play/1-1' }))

const lv = (id: string) => {
  const l = LEVELS.find((x) => x.id === id)
  if (!l) throw new Error(id)
  return l
}
const run = (o: Partial<RunResult>): RunResult => ({
  id: 'x', lh: '', outcome: 'cleared', reason: null, ticks: 0, moves: 0, dug: 0, gems: 0, gemTotal: 0, gemMask: [], latched: [], targetsLeft: 0, hash: '', ...o,
})
const css = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

describe('① Gem 칩 숨김 + 보이는 칩 = 시트 별 = 판정', () => {
  it('보석 0인 레벨은 Clear·Par 두 칩, 보석 있는 레벨은 세 칩', () => {
    const base = { phase: 'setup' as const, gemsGot: 0, moves: 0, ticks: 0, par: { moves: 1, secs: 4.7 } }
    expect(hudConds({ ...base, gemTotal: 0 }).map((c) => c.key)).toEqual(['clear', 'par'])
    expect(hudConds({ ...base, gemTotal: 1 }).map((c) => c.key)).toEqual(['clear', 'gem', 'par'])
    const html = renderToStaticMarkup(<StarConds conds={hudConds({ ...base, gemTotal: 0 })} />)
    expect(html).not.toContain('data-star="gem"')
  })
  it('실제 보석 0 레벨(2-4)과 데일리 풀: 레벨 정의의 보석 수 0이면 칩이 없다', () => {
    const l = lv('2-4')
    expect((l.gems ?? []).length).toBe(0)
    const c = hudConds({ phase: 'run', gemsGot: 0, gemTotal: (l.gems ?? []).length, moves: 1, ticks: 10, par: l.par ?? null })
    expect(c.some((x) => x.key === 'gem')).toBe(false)
  })
  it('조합 전수: 클리어 순간 보이는 칩의 상태 = 같은 키의 시트 별 = 판정', () => {
    const KEYS = ['clear', 'gem', 'par'] as const
    for (const par of [{ moves: 2, secs: 5.3 }, null])
      for (const total of [0, 1, 2])
        for (let got = 0; got <= total; got++)
          for (const moves of [1, 2, 3])
            for (const dt of [-1, 0, 1]) {
              const r = run({ gems: got, gemTotal: total, moves, ticks: parTicks(5.3) + dt })
              const s = judge(r, { par: par ?? undefined })
              const sheet = sheetStars(s)
              const chips = hudConds({ phase: 'cleared', gemsGot: got, gemTotal: total, moves, ticks: r.ticks, par })
              for (const c of chips) expect(c.state, JSON.stringify({ par, total, got, moves, dt, k: c.key })).toBe(sheet[KEYS.indexOf(c.key)])
              expect(chips.length).toBe(total === 0 ? 2 : 3)
            }
  })
})

describe('② Par 수·시간은 진행 줄 한 곳(#227 PR2 — HUD Par 칩 삭제, 수를 숨기는 1-1·1-2도 Par는 보인다)', () => {
  it.each(['1-1', '1-2', '1-3'])('%s: 진행 줄에 par 수·시간, 별 묶음에는 숫자 없음', (id) => {
    const l = lv(id)
    const conds = hudConds({ phase: 'setup', gemsGot: 0, gemTotal: (l.gems ?? []).length, moves: 0, ticks: 0, par: l.par ?? null })
    expect(renderToStaticMarkup(<StarConds conds={conds} />)).not.toMatch(/>[^<]*\d[^<]*</)
    const moves = id === '1-3' ? 0 : null
    const line = renderToStaticMarkup(<ProgressLine progress={{ moves, par: l.par ?? null, over: false }} />).replace(/<[^>]+>/g, '')
    expect(line).toContain(`Par ${l.par!.moves} ${l.par!.moves === 1 ? 'move' : 'moves'} in ${l.par!.secs.toFixed(1)}s`)
    expect(/^\d+ moves?/.test(line)).toBe(moves !== null)
  })
})

describe('③ 별 칩 재질·놓침·빛선', () => {
  const spill = css('./spill.css')
  it('1440 별 칩은 투명 외곽선 판이 아니다(옆 칩과 같은 사암 판)', () => {
    const desk = [...spill.matchAll(/\.sl-spill\[data-desk\] \.sl-sp-star \{([^}]*)\}/g)].map((m) => m[1]).join('\n')
    expect(desk).not.toMatch(/background:\s*transparent/)
  })
  it('놓친 칩에 취소선 없음', () => {
    expect(spill).not.toMatch(/\.sl-sp-star[^{]*\{[^}]*line-through/)
  })
  it('got 별에 광택 빛선(획) 없음 — 깎은 면으로', () => {
    const g = renderToStaticMarkup(<StarMark state="got" />)
    expect(g).not.toContain('sl-sp-star-hi')
    expect(g).toContain('sl-sp-star-facet')
  })
})

describe('④ 포커스 링 1겹', () => {
  it.each(['./spill.css', '../result/result.css'])('%s: :focus-visible 규칙이 outline을 켜지 않는다', (p) => {
    const rules = [...css(p).matchAll(/([^{}]*:focus-visible[^{}]*)\{([^}]*)\}/g)]
    expect(rules.length).toBeGreaterThan(0)
    for (const [, sel, body] of rules) {
      for (const m of body.matchAll(/outline:\s*([^;]+);/g)) expect(m[1].trim(), sel.trim()).toBe('none')
      expect(body, sel.trim()).not.toMatch(/outline-(width|style|color|offset)/)
    }
  })
  it('결과 시트 주 행동의 포커스 링 = 공통 --sl-focus(링 하나)', () => {
    expect(css('../result/result.css')).toMatch(/\.sl-rs-go:focus-visible \{[^}]*var\(--sl-focus\)/)
  })
})

describe('⑤ 보조 버튼 이름 Retry 하나', () => {
  const layout = computeLayout({ vw: 390, vh: 844, dpr: 3, chrome: spillChrome(390) })
  const props = (id: string, r: RunResult, desk: boolean): SpillResultProps => {
    const level = lv(id)
    const nx = nextLevel(LEVELS, level.id)
    return {
      layout: desk ? computeLayout({ vw: 1440, vh: 900, dpr: 2, chrome: spillChrome(1440) }) : layout,
      level, moves: r.moves, ticks: r.ticks, stars: judge(r, level), gems: { got: r.gems, total: r.gemTotal },
      board: () => null, starGapMs: 0, onStar: () => {}, onSkip: () => {}, solution: false, daily: null,
      nextHref: nx ? `/play/${nx.id}` : null, nextName: nx?.name ?? null, onPractice: () => {},
    }
  }
  it.each([[true], [false]])('3별·1별, desk=%s', (desk) => {
    const three = renderToStaticMarkup(<SpillResult {...props('1-1', run({ gems: 1, gemTotal: 1, moves: 1, ticks: 100 }), desk)} />)
    const one = renderToStaticMarkup(<SpillResult {...props('1-3', run({ gems: 0, gemTotal: 1, moves: 3, ticks: 100 }), desk)} />)
    for (const h of [three, one]) {
      expect(h).not.toContain('>Replay<')
      expect(h).toContain('<span>Retry</span>')
    }
    // 보이는 이름이 접근 이름 안에 들어 있다(label-in-name)
    expect(three).toMatch(/aria-label="Retry[^"]*"/)
  })
})

describe('⑥ 결과 중 진행 줄 숨김', () => {
  const frame = (toolsHidden: boolean): SpillFrameProps =>
    ({
      layout: computeLayout({ vw: 1440, vh: 900, dpr: 2, chrome: spillChrome(1440) }),
      title: { badge: '1-3', name: 'Two Pots', backHref: '/play', backLabel: 'Back' },
      sound: false, onSound: () => {}, goals: [], gems: { got: 0, total: 1 },
      stars: { phase: 'cleared', gemsGot: 0, gemTotal: 1, moves: 3, ticks: 100, par: { moves: 2, secs: 5.3 } },
      progress: { moves: 3, par: { moves: 2, secs: 5.3 }, over: true },
      message: null, verbs: [], selected: null, onVerb: () => {}, canUndo: false, onUndo: () => {}, onRetry: () => {}, onClearAll: () => {},
      speed: 1, speedOn: false, onSpeed: () => {}, run: { action: 'retry', watching: false }, onRun: () => {}, runHighlight: false,
      toolsHidden, board: null, overlay: null, aside: null, onPointer: () => {},
    }) as unknown as SpillFrameProps
  it('도구 숨김(결과)이면 hud-moves 없음, 아니면 있음', () => {
    expect(renderToStaticMarkup(<Frame {...frame(false)} />)).toContain('data-testid="hud-moves"')
    expect(renderToStaticMarkup(<Frame {...frame(true)} />)).not.toContain('data-testid="hud-moves"')
  })
  it('#227 PR2: Undo·Reset·속도 = 보조 원형(.sl-btn-round + data-tray), Retry = 주 pill(.sl-btn-primary)', () => {
    const html = renderToStaticMarkup(<Frame {...frame(false)} />)
    for (const name of ['Undo', 'Reset \\(hold to clear all\\)', 'Speed 1x'])
      expect(html, name).toMatch(new RegExp(`class="sl-sp-tool sl-btn-round[^"]*" data-tray[^>]*aria-label="${name}"`))
    expect(html).toMatch(/<button[^>]*class="sl-sp-run sl-btn-primary"[^>]*data-primary="1"/)
  })
})
