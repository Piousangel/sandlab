/**
 * 카드 #216 오답 검사(렌더) — 실패 판에 원인 코드(data-cause), 해골 칩 상태가 원인과 일치(임계 아래 튐은 'warn', 'hit' 아님).
 */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { SpillController } from '@/lib/spill/play/controller'
import { dockRows } from '@/lib/spill/client/dock'
import { plateView } from '@/lib/spill/client/plate'
import { computeLayout } from '@/lib/spill/render/layout'
import { trayVerbs } from '@/lib/spill/client/view'
import type { SpillFrameProps } from '../shell/spillTypes'
import { Frame, GoalStrip } from './SpillHud'
import { spillChrome } from './chrome'

const def = LEVELS.find((l) => l.id === '2-5')!
const k = def.targets.findIndex((t) => t.kind === 'bad')
function strip(progress: number): string {
  const s = new SpillController(def).getState()
  const targets = s.targets.map((t, i) => (i === k ? { ...t, progress } : t))
  return renderToStaticMarkup(<GoalStrip goals={dockRows({ ...s, targets }, def)} gems={{ got: 0, total: 0 }} named />)
}
const skull = (h: string) => h.slice(h.lastIndexOf('<li', h.indexOf('Skull pot')), h.indexOf('</li>', h.indexOf('Skull pot')))

describe('#216 해골 칩 상태', () => {
  it('임계 아래 튐: data-state="warn"·숫자, hit 아님', () => {
    const h = skull(strip(5))
    expect(h).toContain('data-state="warn"')
    expect(h).not.toContain('data-state="hit"')
    expect(h).toContain('5/16')
  })
  it('임계 도달: data-state="hit"', () => {
    expect(skull(strip(16))).toContain('data-state="hit"')
  })
  it('0: 상태 없음·safe', () => {
    const h = skull(strip(0))
    expect(h).not.toContain('data-state=')
    expect(h).toContain('safe')
  })
})

describe('#216 실패 판 data-cause', () => {
  const base = { moves: 1, fails: 1, mode: 'play' as const, goal: 'g', verbs: 'v', failText: 'x', toastText: null, hintText: null }
  it('실패 상태에서 원인 코드를 싣는다', () => {
    expect(plateView({ ...base, phase: 'failed', cause: 'bad' }).cause).toBe('bad')
  })
  it('실패가 아니면 싣지 않는다', () => {
    expect(plateView({ ...base, phase: 'setup', cause: 'bad' }).cause).toBeUndefined()
  })
})

describe('#216 Frame: 메시지 판 data-cause', () => {
  it.each([[390, 844, 2], [1366, 768, 1], [1440, 900, 1]] as const)('%s: 실패 판에 data-cause="bad"', (vw, vh, dpr) => {
    const s = new SpillController(def).getState()
    const plate = plateView({ phase: 'failed', moves: 0, fails: 1, mode: 'play', goal: 'g', verbs: 'v', failText: 'Water reached the skull pot in 1.6s, before any reached the pot', toastText: null, hintText: null, cause: 'bad' })
    const p = {
      layout: computeLayout({ vw, vh, dpr, chrome: spillChrome(vw, vh, dpr) }),
      title: { badge: '2-5', name: def.name, backHref: '/play', backLabel: 'All levels' },
      sound: false, onSound: () => {}, goals: dockRows(s, def), gems: { got: 0, total: 0 },
      stars: { phase: 'failed', gemsGot: 0, gemTotal: 0, moves: 0, ticks: 0, par: null },
      progress: null, message: null, plate, verbs: trayVerbs(def, { drops: 0, lines: 0 }), selected: null, onVerb: () => {},
      canUndo: false, onUndo: () => {}, onRetry: () => {}, onClearAll: () => {}, speed: 1, speedOn: false, onSpeed: () => {},
      run: { action: 'retry', watching: false }, onRun: () => {}, runHighlight: false, toolsHidden: false, board: null, overlay: null, aside: null,
      onPointer: () => {}, onWatch: null, onHint: null,
    } as unknown as SpillFrameProps
    const h = renderToStaticMarkup(<Frame {...p} />)
    const at = h.indexOf('class="sl-sp-plate"')
    expect(at).toBeGreaterThan(-1)
    expect(h.slice(at, h.indexOf('>', at))).toContain('data-cause="bad"')
  })
})
