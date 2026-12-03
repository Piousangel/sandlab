/**
 * 카드 #187(D-1202-13) 오답 검사 — 힌트가 실패 문 전에 보이는 세 곳과 Watch 자리.
 *  ② tier mid 이상 판, 실패 0회: ① LevelAside(/play 패널, 390 본문·1366 사이드바 둘 다) ② DailyAside(/daily 패널)
 *     ③ page.tsx 본문 `<details>`(classic 분기 — prod 셸에서는 안 그리지만 같은 조각을 쓴다)에서 화면 글자에 레벨 힌트·stuck 문장 0개.
 *     서버 HTML에는 그대로 남는다(hidden — check:thin·색인 단어 수 유지). intro 판은 지금 그대로.
 *  ① Watch(해답 재생)는 진행 줄 Hint와 다른 자리(헤더)·다른 class, 누르면 확인 시트를 거친다.
 * main에서는 ②가 세 곳 모두 빨갛고(문장이 그대로 보인다) ①도 빨갛다(진행 줄 안 같은 class 'Watch').
 * 브라우저 DOM 단언(4뷰포트, 실제 실패 런)은 scripts/qa/board-size-e2e.mjs --fails / --mid.
 */
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { CoachGateContext, type CoachGate } from '@/lib/spill/client/coachGate'
import { levelNoteFor } from '@/content/level-notes'
import { computeLayout } from '@/lib/spill/render/layout'
import { LEVELS } from '@/lib/spill/levels'
import { LevelAside } from './LevelAside'
import { DailyAside } from '../daily/DailyAside'
import { SpillHud } from '../spill/SpillHud'
import { spillChrome } from '../spill/chrome'
import type { SpillFrameProps } from '../shell/spillTypes'

// ③ page.tsx 본문: 1-3을 mid로 본다(테스트 안에서만 — 레벨 데이터·LEGACY_INTRO 파일은 그대로)
vi.mock('@/lib/spill/difficulty/rules', async (orig) => {
  const m = await orig<typeof import('@/lib/spill/difficulty/rules')>()
  return { ...m, LEGACY_INTRO: m.LEGACY_INTRO.filter((id) => id !== '1-3') }
})

const L13 = LEVELS.find((l) => l.id === '1-3')!
const NOTE = levelNoteFor('1-3')!
const HINT = L13.hint!

/** 화면에 그려지는 글자만 — `hidden` 안(서버 HTML 보존분)은 뺀다 */
const visible = (html: string) => html.replace(/<div hidden=""[^>]*>[\s\S]*?<\/div>/g, '')

const gate = (g: Partial<CoachGate>): CoachGate => ({ pull: true, fails: 0, opened: 0, openHint: () => {}, ...g })
const withGate = (g: CoachGate | null, node: ReactNode) =>
  renderToStaticMarkup(g ? <CoachGateContext.Provider value={g}>{node}</CoachGateContext.Provider> : <>{node}</>)

const aside = (
  <LevelAside
    id="1-3" name="Two Pots" world={1} worldName="Flow" summary="s" verbs={[]} materials={[]}
    hint={HINT} notes={NOTE} guide next={null} readOnly={false}
  />
)

describe('② 힌트 게이트 — LevelAside(/play 패널)', () => {
  it('mid 실패 0회: 힌트·stuck 문장 화면 0, 서버 HTML에는 그대로', () => {
    const html = withGate(gate({ fails: 0 }), aside)
    expect(visible(html)).not.toContain(HINT)
    for (const t of NOTE.stuck) expect(visible(html)).not.toContain(t)
    expect(visible(html)).not.toContain('Show a hint')
    expect(html).toContain(HINT)
    for (const t of NOTE.stuck) expect(html).toContain(t)
    expect(visible(html)).toContain('Hint unlocks after 2 more failed runs')
  })
  it('mid 실패 2회: 힌트 <details>만 열림(접힌 채 — 플레이어가 연다), stuck은 닫힘', () => {
    const html = visible(withGate(gate({ fails: 2 }), aside))
    expect(html).toContain('<summary>Show a hint</summary>')
    for (const t of NOTE.stuck) expect(html).not.toContain(t)
    expect(html).toContain('Stuck notes unlock after 2 more failed runs')
  })
  it('mid: 진행 줄에서 1단을 열었으면 패널 힌트도 열림', () => {
    expect(visible(withGate(gate({ fails: 2, opened: 1 }), aside))).toContain(HINT)
  })
  it('mid 실패 4회: stuck 열림', () => {
    const html = visible(withGate(gate({ fails: 4 }), aside))
    for (const t of NOTE.stuck) expect(html).toContain(t)
  })
  it('intro 판(pull 아님)·게이트 없음: 지금 그대로', () => {
    for (const g of [gate({ pull: false }), null]) {
      const html = visible(withGate(g, aside))
      expect(html).toContain(HINT)
      for (const t of NOTE.stuck) expect(html).toContain(t)
      expect(html).toContain('data-sl-track="hint"')
    }
  })
})

describe('② 힌트 게이트 — DailyAside(/daily 패널)', () => {
  const daily = <DailyAside n={1} level={L13} mine={null} />
  it('mid 실패 0회: 힌트 화면 0, HTML에는 그대로 / 2회: 열림 / intro: 그대로', () => {
    const h0 = withGate(gate({ fails: 0 }), daily)
    expect(visible(h0)).not.toContain(HINT)
    expect(h0).toContain(HINT)
    expect(visible(withGate(gate({ fails: 2 }), daily))).toContain('Show a hint')
    expect(visible(withGate(gate({ pull: false }), daily))).toContain(HINT)
  })
})

describe('② 힌트 게이트 — page.tsx 본문(SpillPlayer가 실제로 게이트를 내려 준다)', () => {
  it('1-3이 mid면 첫 그림(실패 0회)에 힌트 화면 0, HTML에는 그대로', async () => {
    const tier = L13.tier
    ;(L13 as { tier?: string }).tier = 'mid'
    try {
      const { default: Page } = await import('@/app/play/[id]/page')
      const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: '1-3' }) }))
      expect(html).toContain(HINT)
      expect(visible(html)).not.toContain(HINT)
      expect(visible(html)).toContain('Hint unlocks after')
    } finally {
      ;(L13 as { tier?: string }).tier = tier
    }
  })
  it('intro(1-3 그대로)면 지금처럼 보인다', async () => {
    const { default: Page } = await import('@/app/play/[id]/page')
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: '1-1' }) }))
    const h = LEVELS.find((l) => l.id === '1-1')!.hint
    if (h) expect(visible(html)).toContain(h)
  })
})

describe('① Watch(해답 재생) — Hint와 다른 자리·모양·확인 1탭', () => {
  const frame = (onWatch: (() => void) | null, desk: boolean): SpillFrameProps =>
    ({
      layout: desk ? computeLayout({ vw: 1366, vh: 768, dpr: 1, chrome: spillChrome(1366, 768, 1) }) : computeLayout({ vw: 390, vh: 844, dpr: 2, chrome: spillChrome(390, 844, 2) }),
      title: { badge: '1-3', name: 'Two Pots', backHref: '/play', backLabel: 'All levels' },
      sound: false, onSound: () => {}, goals: [], gems: { got: 0, total: 1 },
      stars: { phase: 'setup', gemsGot: 0, gemTotal: 1, moves: 1, ticks: 0, par: null },
      progress: null, message: { text: HINT, tone: 'info' }, verbs: [], selected: null, onVerb: () => {},
      canUndo: false, onUndo: () => {}, onRetry: () => {}, onClearAll: () => {}, speed: 1, speedOn: false, onSpeed: () => {},
      run: { action: 'run', watching: false }, onRun: () => {}, runHighlight: false, toolsHidden: false, board: null, overlay: null, aside: null,
      onPointer: () => {}, onWatch, onHint: { stage: 2, onOpen: () => {} },
    }) as unknown as SpillFrameProps
  it.each([[false], [true]])('desk=%s: Solution은 헤더(데스크톱은 옆 패널) 안, 진행 줄 밖, Hint와 다른 class, 바로 재생 대신 시트를 연다', (desk) => {
    const html = renderToStaticMarkup(<SpillHud.Frame {...frame(() => {}, desk)} />)
    // 모바일은 헤더, 데스크톱은 오른쪽 짝 카드(별 조건 아래, #227 PR3 — 카드가 들어가지 않는 폭은 옆 패널 맨 위)
    const at = (open: string, close: string) => html.slice(html.indexOf(open), html.indexOf(close, html.indexOf(open)))
    const hdr = desk ? (html.includes('data-side="r"') ? at('<section class="sl-sp-card" data-side="r"', '</section>') : at('<aside', '</aside>')) : at('<header', '</header>')
    // Hint 자리 = 메시지 판 옆(모바일은 진행 줄, 레벨 카드가 있는 데스크톱은 왼쪽 카드 판 아래 — #227 PR3)
    const line = desk && html.includes('class="sl-sp-card"') ? at('<section class="sl-sp-card"', '</section>') : html.slice(html.indexOf('class="sl-sp-plate"'), html.indexOf('class="sl-sp-tools"'))
    expect(hdr).toMatch(/<button[^>]*class="sl-sp-solve"[^>]*aria-haspopup="dialog"/)
    expect(line).not.toMatch(/Watch|Solution/)
    expect(line).toContain('Hint 2')
    expect(line).not.toContain('sl-sp-solve')
    expect(hdr).not.toContain('sl-sp-stone sl-sp-solve')
    // 같은 이름 버튼 0(보이는 글자·접근 이름)
    const names = [...html.matchAll(/<button[^>]*?(?:aria-label="([^"]*)")?[^>]*>([\s\S]*?)<\/button>/g)].map((m) => (m[1] || m[2].replace(/<[^>]+>/g, '')).trim()).filter(Boolean)
    expect(names.length).toBe(new Set(names).size)
  })
  it('문이 닫혀 있으면 헤더에 Solution 없음', () => {
    expect(renderToStaticMarkup(<SpillHud.Frame {...frame(null, true)} />)).not.toContain('sl-sp-solve')
  })
})
