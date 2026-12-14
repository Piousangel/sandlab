/**
 * 카드 #288 오답 검사(구조) — 데스크톱 헤더 칩 모드(900~1300폭, 레벨 카드가 안 들어가는 폭).
 * 화면 겹침 자체는 scripts/qa/play-header-sweep.mts(900~1400 x vh 4 x 판 4, main 140/416 실패)가 잰다. 여기서는 그 해법의 구조가 되돌아가지 않게:
 * ① 칩 모드 헤더에는 별 묶음이 없고 진행 줄에 있다(별 86px이 소리·메뉴 버튼을 덮어 클릭을 가로챘다).
 * ② 칩 모드 헤더 칩은 이름이 없다(목표 1개면 이름 — 390과 같은 규칙, 피할 칩은 늘 이름). 카드 모드(1440)·390은 그대로.
 * ③ 목표 4개 이상 판의 항아리 칩 숫자는 1139폭 이하 헤더에서만 숨긴다(보석 숫자·레벨 카드는 그대로). 임시 — 결정 요청 중.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLayout } from '@/lib/spill/render/layout'
import { spillChrome } from './chrome'
import { Frame } from './SpillHud'
import type { SpillFrameProps } from '../shell/spillTypes'

vi.mock('@/lib/sand/gallery', () => ({ trackEvent: () => {} }))
vi.mock('next/navigation', () => ({ usePathname: () => '/play/1-3' }))

const goal = (label: string, x: number) => ({ label, value: '0/300', num: '0/300', frac: 0, done: false, kind: 'good', x })
const frame = (vw: number, vh: number, n = 2): SpillFrameProps =>
  ({
    layout: computeLayout({ vw, vh, dpr: vw < 900 ? 3 : 1, chrome: spillChrome(vw) }),
    title: { badge: '1-3', name: 'Two Pots', backHref: '/play', backLabel: 'Back' },
    sound: false, onSound: () => {},
    goals: Array.from({ length: n }, (_, k) => goal(k ? `Right pot · Water` : 'Left pot · Water', k)),
    gems: { got: 0, total: 1 },
    stars: { phase: 'setup', gemsGot: 0, gemTotal: 1, moves: 0, ticks: 0, par: { moves: 2, secs: 5.3 } },
    progress: { moves: 0, par: { moves: 2, secs: 5.3 }, over: false },
    message: null, verbs: [], selected: null, onVerb: () => {}, canUndo: false, onUndo: () => {}, onRetry: () => {}, onClearAll: () => {},
    speed: 1, speedOn: false, onSpeed: () => {}, run: { action: 'run', watching: false }, onRun: () => {}, runHighlight: false,
    toolsHidden: false, board: null, overlay: null, aside: null, onPointer: () => {},
  }) as unknown as SpillFrameProps

const part = (html: string, open: string, close: string) => {
  const i = html.indexOf(open)
  return i < 0 ? '' : html.slice(i, html.indexOf(close, i))
}
const header = (html: string) => part(html, '<header', '</header>')
const line = (html: string) => part(html, 'class="sl-sp-line"', 'class="sl-sp-tools"')

describe('#288 데스크톱 헤더 칩 모드', () => {
  it.each([[900, 768], [1024, 768], [1180, 768], [1280, 900]])('①② %ix%i: 헤더에 별 0·칩 이름 0, 진행 줄에 별', (vw, vh) => {
    const html = renderToStaticMarkup(<Frame {...frame(vw, vh)} />)
    expect(html, '칩 모드여야 한다(레벨 카드 없음)').not.toContain('data-card="1"')
    expect(header(html)).toContain('class="sl-sp-goals"')
    expect(header(html)).not.toContain('aria-label="Stars"')
    expect(header(html)).not.toContain('sl-sp-goal-l')
    expect(line(html)).toContain('aria-label="Stars"')
  })
  it('② 피할 칩(해골)은 칩 모드 헤더에서도 이름을 둔다(hud-text 피할 것) — 390 목표 띠는 그대로', () => {
    const withSkull = (vw: number, vh: number) => {
      const f = frame(vw, vh)
      return { ...f, goals: [...f.goals, { ...goal('Skull pot', 2), kind: 'bad', value: '0/50', num: '0/50' }] } as unknown as SpillFrameProps
    }
    const desk = header(renderToStaticMarkup(<Frame {...withSkull(900, 768)} />))
    expect(desk.match(/class="sl-sp-goal-l"/g)?.length).toBe(1)
    expect(desk).toContain('Skull pot')
    const phone = renderToStaticMarkup(<Frame {...withSkull(390, 844)} />)
    expect(part(phone, '</header>', 'class="sl-sp-stage"')).not.toContain('class="sl-sp-goal-l"')
  })
  it('② 목표 1개면 칩 이름을 둔다', () => {
    expect(header(renderToStaticMarkup(<Frame {...frame(900, 768, 1)} />))).toContain('sl-sp-goal-l')
  })
  it('카드 모드(1440x900)·390은 그대로 — 헤더·진행 줄에 별 0(카드·목표 띠에 있다)', () => {
    const desk = renderToStaticMarkup(<Frame {...frame(1440, 900)} />)
    expect(desk).toContain('data-card="1"')
    expect(header(desk)).not.toContain('aria-label="Stars"')
    expect(line(desk)).not.toContain('aria-label="Stars"')
    const phone = renderToStaticMarkup(<Frame {...frame(390, 844)} />)
    expect(line(phone)).not.toContain('aria-label="Stars"')
    expect(part(phone, '</header>', 'class="sl-sp-stage"')).toContain('aria-label="Stars"')
  })
  it('③ 숫자 숨김은 헤더 안 · 목표 4+ · 900~1139폭 · 항아리 칩만', () => {
    const css = readFileSync(new URL('./spill.css', import.meta.url), 'utf8')
    const m = css.match(/@media \(min-width: 900px\) and \(max-width: 1139px\) \{\s*([^{]+)\{\s*display: none;/)
    expect(m?.[1]).toMatch(/\.sl-sp-hdr .*\[data-n='4'\].*\.sl-sp-goal > \.sl-sp-goal-v/)
  })
})
