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
} as const

function frame(id: string, v: keyof typeof VIEW, over: Partial<SpillFrameProps> = {}): string {
  const def = lv(id)
  const { vw, vh, dpr } = VIEW[v]
  const s = new SpillController(def).getState()
  const plate = plateView({ phase: 'setup', moves: 0, fails: 0, mode: 'play', goal: goalBrief(def), verbs: verbBrief(def), failText: null, toastText: null, hintText: null })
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
  it.each([[390, '2'], [375, '2'], [360, '1'], [1366, '2'], [1440, 'inline']] as const)('%s: data-lines = %s', (v, lines) => {
    expect(frame('1-1', v)).toContain(`data-lines="${lines}"`)
  })
  it('첫 수 전 390: L1 목표·L2 동사가 판 안에, 판은 진행 줄 앞(위)', () => {
    const h = frame('2-2', 390)
    const plate = h.slice(h.indexOf('class="sl-sp-plate"'), h.indexOf('class="sl-sp-line"'))
    expect(plate).toContain('Fill both pots with water')
    expect(plate).toContain('Spark: tap a spot · Fuse: drag a line')
    expect(h.indexOf('sl-sp-plate')).toBeLessThan(h.indexOf('sl-sp-line'))
  })
  it('1440 inline: L1은 진행 줄 안, L2는 사이드바 맨 위', () => {
    const h = frame('1-5', 1440)
    const line = h.slice(h.indexOf('class="sl-sp-line"'), h.indexOf('class="sl-sp-tools"'))
    expect(line).toContain('Fill the pot, not the skull pot')
    const aside = h.slice(h.indexOf('<aside'))
    expect(aside.indexOf('Dig: drag dirt · Gate: tap as it runs')).toBeGreaterThan(-1)
  })
  it('목표 문장은 aria-live 밖 — 알림 영역(role=status)은 하나', () => {
    const h = frame('1-1', 390)
    expect(h.match(/role="status"/g)?.length).toBe(1)
    const live = h.slice(h.indexOf('role="status"'), h.indexOf('</span>', h.indexOf('role="status"')))
    expect(live).not.toContain('Fill the pot')
  })
  it('빈 판(실행 중)도 같은 높이로 자리를 지킨다', () => {
    const run = plateView({ phase: 'run', moves: 1, fails: 0, mode: 'play', goal: 'g', verbs: 'v', failText: null, toastText: null, hintText: null })
    const h = frame('1-1', 390, { plate: run })
    expect(h).toMatch(/class="sl-sp-plate"[^>]*data-empty="1"[^>]*style="height:48px/)
  })
})

describe('실패 원인 코드(#216 최소분)', () => {
  it('실패 화면이면 판에 data-cause, 그 밖의 상태는 없음(4뷰포트)', () => {
    const failed = plateView({ phase: 'failed', moves: 1, fails: 1, mode: 'play', goal: 'g', verbs: 'v', failText: 'The left pot took it all', failCause: 'dry-split', toastText: null, hintText: null })
    const retry = plateView({ phase: 'setup', moves: 1, fails: 1, mode: 'play', goal: 'g', verbs: 'v', failText: null, failCause: 'dry-split', toastText: null, hintText: null })
    for (const v of [390, 375, 1366, 1440] as const) {
      expect(frame('1-3', v, { plate: failed })).toMatch(/class="sl-sp-plate"[^>]*data-cause="dry-split"/)
      expect(frame('1-3', v, { plate: retry })).not.toContain('data-cause')
    }
  })
  it('해골 칩: 임계 미만은 warn(main: progress > 0이면 hit), 임계 이상만 hit', () => {
    const def = lv('1-5')
    const s = new SpillController(def).getState()
    const k = def.targets.findIndex((t) => t.kind === 'bad')
    const at = (p: number) => renderToStaticMarkup(<GoalStrip goals={dockRows({ ...s, targets: s.targets.map((t, i) => (i === k ? { ...t, progress: p } : t)) }, def)} gems={{ got: 0, total: 0 }} named />)
    expect(at(5)).toMatch(/data-state="warn"[^>]*aria-label="Skull pot, 5\/16"/)
    expect(at(5)).not.toContain('data-state="hit"')
    expect(at(16)).toMatch(/data-state="hit"[^>]*aria-label="Skull pot, hit"/)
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
