/**
 * 카드 #288 오답 검사(구조) — 데스크톱 헤더 칩 모드(900~1300폭, 레벨 카드가 안 들어가는 폭).
 * 화면 겹침 자체는 scripts/qa/play-header-sweep.mts(900~1400 x vh 4 x 판 4, main 140/416 실패)가 잰다. 여기서는 그 해법의 구조가 되돌아가지 않게:
 * ① 칩 모드 헤더에는 별 묶음이 없고 진행 줄에 있다(별 86px이 소리·메뉴 버튼을 덮어 클릭을 가로챘다).
 * ② 칩 모드 헤더 칩은 이름이 없다(목표 1개면 이름 — 390과 같은 규칙). 카드 모드(1440)·390은 그대로.
 *    단, 피할 칩(해골)은 이름을 둔다 — 'Skull pot'이 접근 이름에만 있으면 화면에서 피할 것을 잃는다(D-1211-02 hud-text 900 1-5·2-5).
 * ③ 칩 숫자는 어느 폭에서도 숨기지 않는다 — 대신 칩 모드 + fill 헤더가 오른쪽 날개(320)까지 편다(hud-text 900 1-8 수량 150·80·250).
 * ⑤ inline 판(vh 약 900~925)에서는 별 묶음이 진행 줄이 아니라 날개 열 맨 위 — 진행 줄 안 L1 원인 문장 폭을 지킨다(2차 리뷰).
 * ④ M1: 칩 모드 + fill의 Solution(·Hint·inline L2)은 첫 화면 안 날개 열(.sl-sp-wing)에 — aside(첫 화면 아래)에는 없다. 카드 모드는 오른쪽 카드 그대로.
 *    첫 화면 안인지(rect)는 play-header-sweep M1이 잰다.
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

const goal = (label: string, x: number, kind = 'good') => ({ label, value: '0/300', num: '0/300', frac: 0, done: false, kind, x })
const frame = (vw: number, vh: number, n = 2, extra: Partial<SpillFrameProps> = {}): SpillFrameProps =>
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
    ...extra,
  }) as unknown as SpillFrameProps

const part = (html: string, open: string, close: string) => {
  const i = html.indexOf(open)
  return i < 0 ? '' : html.slice(i, html.indexOf(close, i))
}
const header = (html: string) => part(html, '<header', '</header>')
const line = (html: string) => part(html, 'class="sl-sp-line"', 'class="sl-sp-tools"')
const aside = (html: string) => part(html, '<aside', '</aside>')
const wing = (html: string) => part(html, 'class="sl-sp-wing"', 'class="sl-sp-glass"')

describe('#288 데스크톱 헤더 칩 모드', () => {
  it.each([[900, 768], [1024, 768], [1180, 768], [1190, 800]])('①② %ix%i: 헤더에 별 0·칩 이름 0, 진행 줄에 별', (vw, vh) => {
    const html = renderToStaticMarkup(<Frame {...frame(vw, vh)} />)
    expect(html, '칩 모드여야 한다(레벨 카드 없음)').not.toContain('data-card="1"')
    expect(header(html)).toContain('class="sl-sp-goals"')
    expect(header(html)).not.toContain('aria-label="Stars"')
    expect(header(html)).not.toContain('sl-sp-goal-l')
    expect(line(html)).toContain('aria-label="Stars"')
  })
  it.each([[900, 900], [1024, 900], [1024, 910], [1190, 900], [1280, 900]])('⑤ %ix%i inline 판: 별은 진행 줄이 아니라 날개 열 맨 위(L1 원인 문장 폭 지킴, 2차 리뷰)', (vw, vh) => {
    const html = renderToStaticMarkup(<Frame {...frame(vw, vh)} />)
    expect(html, 'inline 판이어야 한다(진행 줄 안 메시지 판)').toMatch(/class="sl-sp-line"[\s\S]*class="sl-sp-plate"[\s\S]*class="sl-sp-tools"/)
    expect(line(html)).not.toContain('aria-label="Stars"')
    expect(header(html)).not.toContain('aria-label="Stars"')
    expect(part(html, 'class="sl-sp-wing"', 'class="sl-sp-glass"')).toContain('aria-label="Stars"')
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
  it.each([[900, 768], [1024, 768], [1180, 768]])('② %ix%i: 피할 칩(해골)만 이름 — "Avoid skull pot"이 화면 글자(#316), 항아리 칩은 이름 0', (vw, vh) => {
    const goals = [goal('Left pot · Water', 0), goal('Skull pot · Water', 1, 'bad'), goal('Right pot · Water', 2)]
    const h = header(renderToStaticMarkup(<Frame {...frame(vw, vh, 3, { goals } as Partial<SpillFrameProps>)} />))
    expect(h.match(/class="sl-sp-goal-l"/g)).toHaveLength(1)
    // PR4 #316(5초 판독 1회차): 피할 칩 이름 앞 'Avoid' — 이름 글자는 그대로 화면 글자 노드
    expect(h).toMatch(/class="sl-sp-goal-l"><span class="sl-sp-goal-a">Avoid<\/span> (?:<!-- -->)?skull pot</)
    expect(h.match(/class="sl-sp-goal-v"/g), '항아리 3 + 보석 칸 1 숫자').toHaveLength(goals.length + 1)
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
  it.each([[1440, 900], [1366, 1024], [1920, 1080]])('#305 L3 %ix%i 카드 모드: 접근 이름 "Stars"는 한 번만(오른쪽 카드 section과 별 목록 ul 중복 제거)', (vw, vh) => {
    const html = renderToStaticMarkup(<Frame {...frame(vw, vh)} />)
    expect(html).toContain('data-card="1"')
    expect(html.match(/aria-label="Stars"/g), '접근 이름 Stars 개수').toHaveLength(1)
    // 남기는 쪽은 별 목록(ul) — 대리 하네스·record가 읽는 li 이름(Clear·보석·Par)은 그대로
    expect(html).toMatch(/<ul class="sl-sp-stars sl-sp-starrows" aria-label="Stars">/)
    expect(html).not.toMatch(/<section[^>]*data-side="r"[^>]*aria-label="Stars"/)
  })
  it('③ 칩 숫자를 숨기는 규칙 0 · 칩 모드 + fill 헤더는 오른쪽 날개(320)까지', () => {
    const css = readFileSync(new URL('./spill.css', import.meta.url), 'utf8')
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    const hides = rules.filter((m) => /\.sl-sp-goal-v/.test(m[1]) && /display:\s*none/.test(m[2]))
    expect(hides.map((m) => m[1].trim())).toEqual([])
    const wide = rules.find((m) => m[1].trim() === ".sl-spill[data-fill][data-desk]:not([data-card]) .sl-sp-hdr")
    expect(wide?.[2]).toMatch(/margin-right:\s*-320px/)
  })
  it.each([[900, 768], [1024, 768], [1180, 768]])('④ M1 %ix%i: Solution은 날개 열, aside에는 없다', (vw, vh) => {
    const html = renderToStaticMarkup(<Frame {...frame(vw, vh, 2, { onWatch: () => {} } as Partial<SpillFrameProps>)} />)
    expect(html).toContain('data-fill="1"')
    expect(wing(html)).toContain('class="sl-sp-solve"')
    expect(aside(html)).not.toContain('sl-sp-solve')
  })
  it('④ 카드 모드(1440x900)의 Solution은 오른쪽 카드 그대로 · 날개 열 0', () => {
    const html = renderToStaticMarkup(<Frame {...frame(1440, 900, 2, { onWatch: () => {} } as Partial<SpillFrameProps>)} />)
    expect(html).not.toContain('sl-sp-wing')
    expect(part(html, 'data-side="r"', '</section>')).toContain('class="sl-sp-solve"')
  })
})
