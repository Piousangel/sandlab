/**
 * 카드 #215 오답 검사(렌더) — 메시지 판·동사 라벨·목표 칩 순서. 기하(판 rect·대비·layout-shift)는 scripts/qa/message-line-e2e.mts.
 */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLayout } from '@/lib/spill/render/layout'
import { LEVELS } from '@/lib/spill/levels'
import { SpillController } from '@/lib/spill/play/controller'
import { dockRows } from '@/lib/spill/client/dock'
import { goalBrief, verbBrief } from '@/lib/spill/client/describe'
import { plateView } from '@/lib/spill/client/plate'
import { trayVerbs } from '@/lib/spill/client/view'
import type { SpillFrameProps } from '../shell/spillTypes'
import { Frame, GoalStrip } from './SpillHud'
import { spillChrome } from './chrome'

const lv = (id: string) => LEVELS.find((l) => l.id === id)!
const VIEW = {
  390: { vw: 390, vh: 844, dpr: 2 },
  375: { vw: 375, vh: 667, dpr: 2 },
  360: { vw: 360, vh: 640, dpr: 2 },
  1366: { vw: 1366, vh: 768, dpr: 1 },
  1440: { vw: 1440, vh: 900, dpr: 1 },
  // 카드 없는 데스크톱 inline 띠(칩 모드, 띠 < 22) — L1은 진행 줄 안, L2는 날개 열(fill)·사이드바(side·below)
  1024: { vw: 1024, vh: 900, dpr: 1 },
} as const

function frame(id: string, v: keyof typeof VIEW, over: Partial<SpillFrameProps> = {}): string {
  const def = lv(id)
  const { vw, vh, dpr } = VIEW[v]
  const s = new SpillController(def).getState()
  const plate = plateView({ phase: 'setup', moves: 0, fails: 0, mode: 'play', goal: goalBrief(def), verbs: verbBrief(def), fail: null, toastText: null, hintText: null })
  const p = {
    layout: computeLayout({ vw, vh, dpr, chrome: spillChrome(vw, vh, dpr) }),
    title: { badge: id, name: def.name, backHref: '/play', backLabel: 'All levels' },
    sound: false, onSound: () => {}, goals: dockRows(s, def), gems: { got: 0, total: 0 },
    stars: { phase: 'setup', gemsGot: 0, gemTotal: 0, moves: 0, ticks: 0, par: null },
    progress: null, message: null, plate, verbs: trayVerbs(def, { drops: 0, lines: 0 }), selected: null, onVerb: () => {},
    canUndo: false, onUndo: () => {}, onRetry: () => {}, onClearAll: () => {}, speed: 1, speedOn: false, onSpeed: () => {},
    run: { action: 'run', watching: false }, onRun: () => {}, runHighlight: false, toolsHidden: false, board: null, overlay: null, aside: null,
    onPointer: () => {}, onWatch: null, onHint: null, ...over,
  } as unknown as SpillFrameProps
  return renderToStaticMarkup(<Frame {...p} />)
}

describe('메시지 판(#215)', () => {
  it.each([[390, '2'], [375, '2'], [360, '1'], [1366, 'card'], [1440, 'card']] as const)('%s: data-lines = %s', (v, lines) => {
    expect(frame('1-1', v)).toContain(`data-lines="${lines}"`)
  })
  it('첫 수 전 390: L1 목표·L2 동사가 판 안에, 판은 진행 줄 앞(위)', () => {
    const h = frame('2-2', 390)
    const plate = h.slice(h.indexOf('class="sl-sp-plate"'), h.indexOf('class="sl-sp-line"'))
    expect(plate).toContain('Fill both pots with water')
    expect(plate).toContain('Spark: tap a spot · Fuse: drag a line')
    expect(h.indexOf('sl-sp-plate')).toBeLessThan(h.indexOf('sl-sp-line'))
  })
  // #227 PR3: 1440(띠 4px)은 진행 줄 24px 안에 끼우지 않고 레벨 카드 머리에 L1·L2 두 줄(사이드바 맨 위 L2 상자 없음)
  it('1440 inline 띠: L1·L2 둘 다 레벨 카드 머리, 진행 줄·사이드바에는 없음', () => {
    const h = frame('1-5', 1440)
    const card = h.slice(h.indexOf('<section class="sl-sp-card"'), h.indexOf('</section>', h.indexOf('<section class="sl-sp-card"')))
    expect(card).toContain('data-lines="card"')
    expect(card).toContain('Fill the pot, not the skull pot')
    expect(card).toContain('Dig: drag dirt · Gate: tap as it runs')
    const line = h.slice(h.indexOf('class="sl-sp-line"'), h.indexOf('class="sl-sp-tools"'))
    expect(line).not.toContain('Fill the pot, not the skull pot')
    expect(h.slice(h.indexOf('<aside'))).not.toContain('sl-sp-l2')
  })
  it('목표 문장은 aria-live 밖 — 알림 영역(role=status)은 하나', () => {
    const h = frame('1-1', 390)
    expect(h.match(/role="status"/g)?.length).toBe(1)
    const live = h.slice(h.indexOf('role="status"'), h.indexOf('</span>', h.indexOf('role="status"')))
    expect(live).not.toContain('Fill the pot')
  })
  it('빈 판(실행 중)도 같은 높이로 자리를 지킨다', () => {
    const run = plateView({ phase: 'run', moves: 1, fails: 0, mode: 'play', goal: 'g', verbs: 'v', fail: null, toastText: null, hintText: null })
    const h = frame('1-1', 390, { plate: run })
    expect(h).toMatch(/class="sl-sp-plate"[^>]*data-empty="1"[^>]*style="height:48px/)
  })
})

describe('실패 판(#216, D-1203-03)', () => {
  const fail = { cause: 'dry-split' as const, text: 'The left pot took it all', watch: 'Watch where the stream splits' }
  const failed = plateView({ phase: 'failed', moves: 1, fails: 1, mode: 'play', goal: 'g', verbs: 'v', fail, toastText: null, hintText: null })
  it('실패: 판에 data-cause·L1 사실·L2 관찰 지시', () => {
    for (const v of [390, 375, 1366, 1440] as const) {
      const h = frame('1-3', v, { plate: failed })
      expect(h).toMatch(/class="sl-sp-plate"[^>]*data-cause="dry-split"/)
      expect(h).toContain('The left pot took it all')
      expect(h).toContain('Watch where the stream splits')
    }
  })
  it('Retry 뒤: L1 "Last run:"(흐린 톤), data-cause 없음, 알림 영역 밖', () => {
    const retry = plateView({ phase: 'setup', moves: 1, fails: 1, mode: 'play', goal: 'g', verbs: 'v', fail, toastText: null, hintText: null })
    const h = frame('1-3', 390, { plate: retry, message: null })
    expect(h).toMatch(/data-tone="last"[^>]*>.*Last run: left pot took it all/)
    expect(h).not.toContain('data-cause')
    const live = h.slice(h.indexOf('role="status"'), h.indexOf('</span>', h.indexOf('role="status"')))
    expect(live).not.toContain('Last run')
  })
  it('실패 화면 Hint: 레벨 카드가 있는 데스크톱(1366·1440)은 카드 판 아래, 모바일은 진행 줄', () => {
    const onHint = { stage: 1, onOpen: () => {} }
    const h1366 = frame('1-3', 1366, { plate: failed, onHint })
    const card1366 = h1366.slice(h1366.indexOf('<section class="sl-sp-card"'), h1366.indexOf('</section>', h1366.indexOf('<section class="sl-sp-card"')))
    expect(card1366).toMatch(/data-lines="card"[\s\S]*class="sl-sp-hint-row"><button[^>]*class="sl-sp-hintbtn"[^>]*>Hint</)
    const h1440 = frame('1-3', 1440, { plate: failed, onHint })
    const card1440 = h1440.slice(h1440.indexOf('<section class="sl-sp-card"'), h1440.indexOf('</section>', h1440.indexOf('<section class="sl-sp-card"')))
    expect(card1440).toMatch(/data-lines="card"[\s\S]*class="sl-sp-hint-row"><button[^>]*class="sl-sp-hintbtn"[^>]*>Hint</)
    const h390 = frame('1-3', 390, { plate: failed, onHint })
    const line = h390.slice(h390.indexOf('class="sl-sp-line"'), h390.indexOf('class="sl-sp-tools"'))
    expect(line).toMatch(/>Hint</)
  })
  it('도구 줄 아이콘 버튼은 Reset — 실패 화면 주 버튼 Retry와 첫 단어가 겹치지 않는다(main: Retry 2개)', () => {
    const h = frame('1-3', 390, { plate: failed, run: { action: 'retry', watching: false } })
    expect(h).toContain('aria-label="Reset (hold to clear all)"')
    expect(h).not.toContain('Retry (hold')
  })
})

// #299(D-1204-03 O4) · #458(D-1216-02 안 B): Retry 뒤 '놓은 수 n개 유지' — 기본 자리 L2(토스트 > 유지 > 힌트 > 동사), 1줄 띠만 L1 뒤 꼬리
describe('Retry 뒤 유지 n개(#299) — 2줄·1줄·inline·card', () => {
  const fail = { cause: 'dry-split' as const, text: 'The left pot took it all', watch: 'Watch where the stream splits' }
  const at = (over: Partial<Parameters<typeof plateView>[0]> = {}) =>
    plateView({ phase: 'setup', moves: 1, fails: 1, mode: 'play', goal: 'g', verbs: 'Dig: drag through dirt, then Run', fail, toastText: null, hintText: null, kept: 1, ...over })
  const text = (h: string) => h.replace(/<[^>]+>/g, '')
  const between = (h: string, from: string, to: string) => {
    const i = h.indexOf(from)
    return i < 0 ? '' : h.slice(i, h.indexOf(to, i + from.length))
  }
  const l1Of = (h: string) => h.match(/<p class="sl-sp-l1"[^>]*>[\s\S]*?<\/p>/)?.[0] ?? ''
  const LAST = 'Last run: left pot took it all'

  it('2줄(390·375): L1 = Last run 그대로, L2 = "1 move kept" — 꼬리 0', () => {
    for (const v of [390, 375] as const) {
      const h = frame('1-3', v, { plate: at() })
      const plate = between(h, 'class="sl-sp-plate"', 'class="sl-sp-line"')
      expect(plate).toContain('data-lines="2"')
      expect(text(l1Of(plate))).toBe(LAST)
      expect(plate).toMatch(/class="sl-sp-l2"><span>1 move kept<\/span>/)
      expect(h).not.toContain('sl-sp-kept')
      expect(h).not.toContain('data-kept')
    }
  })
  it('1줄(360x640): L2가 없어 L1 뒤에 " · 1 move kept" 꼬리(data-kept), 앞은 Last run으로 시작', () => {
    const h = frame('1-3', 360, { plate: at() })
    const plate = between(h, 'class="sl-sp-plate"', 'class="sl-sp-line"')
    expect(plate).toContain('data-lines="1"')
    expect(plate).not.toContain('sl-sp-l2')
    const l1 = l1Of(plate)
    expect(l1).toMatch(/data-kept="1"/)
    expect(text(l1)).toBe(`${LAST} · 1 move kept`)
    expect(l1).toMatch(/<span>Last run: left pot took it all<\/span><span class="sl-sp-kept"> · 1 move kept<\/span>/)
  })
  it('1줄: 힌트·토스트가 있어도 꼬리는 남는다(L2가 없으니 우선순위 밖), 수가 3이면 "3 moves kept"', () => {
    const h = frame('1-3', 360, { plate: at({ moves: 3, kept: 3, hintText: 'One stream per pot.', toastText: 'Dig only through dirt' }) })
    expect(text(l1Of(h))).toBe(`${LAST} · 3 moves kept`)
  })
  it('inline(1024x900 칩 모드): L1은 진행 줄 안 Last run만(꼬리 0), L2(날개·사이드바) = "1 move kept"', () => {
    const h = frame('1-3', 1024, { plate: at() })
    const line = between(h, 'class="sl-sp-line"', 'class="sl-sp-tools"')
    expect(line).toContain('data-lines="inline"')
    expect(text(l1Of(line))).toBe(LAST)
    expect(h).not.toContain('sl-sp-kept')
    expect(h).toMatch(/class="sl-sp-l2" data-side="1"><span>1 move kept<\/span>/)
  })
  it('card(1366·1440): 레벨 카드 머리 L1 = Last run, L2 = "1 move kept", 꼬리 0', () => {
    for (const v of [1366, 1440] as const) {
      const h = frame('1-3', v, { plate: at() })
      const card = between(h, '<section class="sl-sp-card"', '</section>')
      expect(card).toContain('data-lines="card"')
      expect(text(l1Of(card))).toBe(LAST)
      expect(card).toMatch(/class="sl-sp-l2"><span>1 move kept<\/span>/)
      expect(h).not.toContain('sl-sp-kept')
    }
  })
  it('오답 검사: 유지 0(손댄 뒤·수 없음)이면 5폭 어디에도 "kept" 0 · 손댄 뒤 힌트가 있으면 2줄·card L2는 힌트', () => {
    for (const v of [390, 360, 1024, 1366, 1440] as const) {
      expect(text(frame('1-3', v, { plate: at({ kept: 0 }) }))).not.toContain('kept')
      expect(text(frame('1-3', v, { plate: at({ moves: 0, kept: 0 }) }))).not.toContain('kept')
    }
    for (const v of [390, 1366] as const) {
      const h = frame('1-3', v, { plate: at({ kept: 0, hintText: 'One stream per pot.' }) })
      expect(h).toContain('One stream per pot.')
      expect(text(h)).not.toContain('kept')
    }
  })
  // #458(D-1216-02 안 B): intro 판은 Retry 뒤 자동 힌트가 늘 있다 — 첫 손대기 전엔 L2 = 유지 n개(힌트는 안 보임), 손댄 뒤(kept 0) L2 = 힌트
  it('Retry 직후 힌트가 있어도 2줄·inline·card L2 = "1 move kept", 첫 손대기 뒤 L2 = 힌트(#458)', () => {
    const HINT = 'One stream per pot.'
    const l2Of = (h: string) => text(h.match(/<p class="sl-sp-l2"[^>]*>[\s\S]*?<\/p>/)?.[0] ?? '')
    for (const v of [390, 375, 1024, 1366, 1440] as const) {
      const before = frame('1-3', v, { plate: at({ hintText: HINT }) })
      expect(l2Of(before), `${v} Retry 직후`).toBe('1 move kept')
      expect(text(before), `${v} Retry 직후`).not.toContain(HINT)
      const after = frame('1-3', v, { plate: at({ moves: 0, kept: 0, hintText: HINT }) })
      expect(l2Of(after), `${v} 첫 손대기 뒤`).toBe(HINT)
      expect(text(after), `${v} 첫 손대기 뒤`).not.toContain('kept')
    }
    // 토스트는 여전히 유지보다 먼저
    expect(l2Of(frame('1-3', 390, { plate: at({ hintText: HINT, toastText: 'Dig only through dirt' }) }))).toBe('Dig only through dirt')
    // 360 1줄 띠는 그대로: L2 없음, 꼬리 " · 1 move kept", 힌트 글자 0
    const one = frame('1-3', 360, { plate: at({ hintText: HINT }) })
    expect(text(l1Of(one))).toBe(`${LAST} · 1 move kept`)
    expect(one).not.toContain('sl-sp-l2')
  })
})

describe('동사 라벨(#215·#192 ③) — 좁은 화면에서도 글자', () => {
  it.each([['2-2', ['Spark', 'Fuse']], ['1-5', ['Dig', 'Gate']]] as const)('390 %s: 라벨이 버튼 글자에', (id, names) => {
    const h = frame(id, 390)
    expect(h).toContain('data-compact="1"')
    for (const n of names) expect(h).toMatch(new RegExp(`class="sl-sp-verb-l">${n}<`))
  })
})

describe('목표 칩 = 화면 x 순서 + 위치 명사', () => {
  it('1-3: Left pot, Right pot 순서', () => {
    const s = new SpillController(lv('1-3')).getState()
    const rows = dockRows(s, lv('1-3')).reverse() // 들어오는 순서와 무관하게 x로 정렬
    const h = renderToStaticMarkup(<GoalStrip goals={rows} gems={{ got: 0, total: 0 }} named />)
    expect(h.indexOf('Left pot')).toBeGreaterThan(-1)
    expect(h.indexOf('Left pot')).toBeLessThan(h.indexOf('Right pot'))
  })
})
