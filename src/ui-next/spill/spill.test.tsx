import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { boardStyle } from '@/lib/spill/render/canvas'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLayout } from '@/lib/spill/render/layout'
import { POT_LEVEL, GATE_LEVEL } from '@/lib/spill/play/fixtures'
import { LEVELS } from '@/lib/spill/levels'
import { findViolations } from '../../../scripts/lint-ui-rules.mjs'
import { HUD, LEAN_V2, LEAN_V2_DESK, hudDims, spillChrome } from './chrome'
import { SpillHud as Kit, runFace } from './SpillHud'
import { DailyStart as Start } from './DailyStart'
import { avoidLine, goalLine } from './goalLine'

// DailyStart의 플레이 화면 미리 받기(P12 LCP)가 테스트가 끝난 뒤 SpillPlayer를 import하지 않게 막는다
vi.mock('../daily/LazySpillPlayer', () => ({ preloadSpillPlayer: () => {}, default: () => null }))

// SpillPlayer·DailySpill이 새 HUD로 그려지는지 보려고 @ui-shell을 프리뷰 빌드(next.ts)와 같은 모양으로 바꾼다.
// next.ts 자체는 CSS·next/font를 불러 테스트 환경에서 못 읽으므로 같은 export만 직접 넣는다.
vi.mock('@ui-shell', async () => ({
  shellHtmlProps: {},
  ShellHeader: null,
  ShellFooter: null,
  SpillHud: (await import('./SpillHud')).SpillHud,
  DailyStart: (await import('./DailyStart')).DailyStart,
  SpillResult: (await import('../result/SpillResult')).SpillResult,
  DailyAside: (await import('../daily/DailyAside')).DailyAside,
}))

const { default: SpillPlayer } = await import('@/components/spill/SpillPlayer')

const VIEWS = [
  { vw: 390, vh: 844, dpr: 3 },
  { vw: 360, vh: 640, dpr: 3 },
  { vw: 360, vh: 640, dpr: 2 },
  { vw: 1440, vh: 900, dpr: 1 },
  { vw: 1440, vh: 900, dpr: 2 },
]

describe('새 HUD 세로 예산(chrome.ts)', () => {
  it('보드 + 위아래 크롬이 한 화면에 들어간다(스크롤 없이 RUN), 보드는 2:3 정수 장치 픽셀 배율', () => {
    for (const v of VIEWS) {
      const c = spillChrome(v.vw, v.vh, v.dpr)
      const l = computeLayout({ ...v, chrome: c })
      expect(l.headerH + l.cssH + l.trayH, JSON.stringify(v)).toBeLessThanOrEqual(v.vh)
      expect(l.trayH, JSON.stringify(v)).toBeGreaterThanOrEqual(c.bottom)
      expect(l.cssH / l.cssW).toBeCloseTo(1.5, 6)
      expect(Number.isInteger(l.devicePerCell)).toBe(true)
      expect(l.cssW + c.side).toBeLessThanOrEqual(l.stageW)
    }
  })
  it('390x844(3x)는 지금 HUD와 같은 보드 크기, 1440x900은 보드 가운데(좌우 Bone)', () => {
    const now = computeLayout({ vw: 390, vh: 844, dpr: 3 })
    const next = computeLayout({ vw: 390, vh: 844, dpr: 3, chrome: spillChrome(390) })
    expect(next.cssW).toBe(now.cssW)
    const d = computeLayout({ vw: 1440, vh: 900, dpr: 1, chrome: spillChrome(1440) })
    expect(d.desktop).toBe(true)
    expect(d.cssW).toBe(480)
    expect(d.canvasLeft).toBeGreaterThan(200)
  })
  it('모바일 크롬(헤더 + 목표 띠) ≤ 100px, 데스크톱은 목표·별 조건을 헤더 한 줄 안에(목표 줄 0)', () => {
    expect(HUD.header + HUD.strip).toBeLessThanOrEqual(100)
    const m = hudDims(390, 844, 3)
    expect(spillChrome(390, 844, 3).top).toBe(m.header + m.strip + m.frameV)
    const d = hudDims(1440, 900, 2)
    expect(d.strip).toBe(0)
    expect(spillChrome(1440, 900, 2).top).toBe(HUD.headerDesk + d.frameV)
  })
  it('오답 검사(#163): 사암 액자가 두꺼워져도 보드 폭은 v2(#151) 예산보다 줄지 않는다 — 기기 24종', () => {
    const V: [number, number, number][] = [
      [390, 844, 3], [390, 844, 2], [393, 852, 3], [375, 812, 3], [375, 667, 2], [414, 896, 2], [414, 896, 3], [430, 932, 3], [412, 915, 2.625],
      [360, 800, 3], [360, 740, 3], [360, 640, 3], [360, 640, 2], [768, 1024, 2], [820, 1180, 2], [1440, 900, 1], [1440, 900, 2], [1280, 800, 2],
      [1280, 720, 1], [1366, 768, 1], [1536, 864, 1.25], [1920, 1080, 1], [900, 1400, 2], [1024, 768, 2],
    ]
    for (const [vw, vh, dpr] of V) {
      const before = computeLayout({ vw, vh, dpr, chrome: vw >= 900 ? LEAN_V2_DESK : LEAN_V2 })
      const after = computeLayout({ vw, vh, dpr, chrome: spillChrome(vw, vh, dpr) })
      expect(after.cssW, `${vw}x${vh}@${dpr}`).toBeGreaterThanOrEqual(before.cssW)
    }
  })
  it('390x844(3x)·1440x900은 두꺼운 사암 액자(위아래 ≥20) — 보드를 줄이지 않고 들어간다', () => {
    expect(hudDims(390, 844, 3).frameV).toBeGreaterThanOrEqual(20)
    expect(hudDims(1440, 900, 1).frameV).toBeGreaterThanOrEqual(20)
    expect(hudDims(1440, 900, 1).frameH).toBeGreaterThanOrEqual(20)
  })
})

describe('새 HUD 렌더(SSR)', () => {
  const html = renderToStaticMarkup(<SpillPlayer level={POT_LEVEL} nextId="t-gate"><p>static description text</p></SpillPlayer>)

  it('보드 칸 안에는 캔버스뿐(엔진·오버레이 2장, v2는 지형 층·액체 층 2장 더 — 카드 #184) — 버튼·메시지·보석 0(보드 가림 0)', () => {
    const m = html.match(/data-spill-board="true"[^>]*>([\s\S]*?)<\/div><\/div><\/div>/)
    expect(m).not.toBeNull()
    const inner = m![1]
    expect(inner.match(/<canvas/g)?.length).toBe(boardStyle() === 'v2' ? 4 : 2)
    if (boardStyle() === 'v2') {
      expect(inner).toMatch(/<canvas aria-hidden="true" data-spill-terrain=""/)
      expect(inner).toMatch(/<canvas aria-hidden="true" data-spill-liquid=""/)
    }
    expect(inner).not.toContain('<button')
    expect(inner).not.toContain('role="status"')
  })
  it('도구는 트레이에: Undo·Reset(길게=전부 지우기, #216)·속도·RUN, 목표 줄에 목표·보석', () => {
    expect(html).toContain('aria-label="Undo"')
    expect(html).toContain('aria-label="Reset (hold to clear all)"')
    expect(html).toContain('aria-label="Speed 1x"')
    expect(html).toMatch(/data-spill-run="true"[^>]*data-primary="1"/)
    expect(html).toContain('aria-label="Goals"')
    expect(html).toContain('aria-label="Gems 0 of 1"')
    expect(html).toContain('static description text')
    expect(html).toContain('Fill the pot with 400 cells of water')
    expect(html).toContain('<h1')
    expect(html).toContain('touch-action:none')
  })
  it('h1 글자 = "<id> <이름>"(배지 뒤 공백 — 접근 이름 \'1-3 Two Pots\', #227 PR2·D-1203-07)', () => {
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1].replace(/<[^>]+>/g, '')
    expect(h1).toBe(`${POT_LEVEL.id} ${POT_LEVEL.name}`)
  })
  it('이모지·유니코드 기호 0(아이콘은 <Icon>), 지금 HUD의 원형 버튼·글리프 없음', () => {
    expect(findViolations(html, 'out.html')).toEqual([])
    expect(html).not.toContain('\u25b6') // lint-ui-allow: 지금 HUD 글리프가 없는지 검사
    expect(html).not.toContain('\u27f2') // lint-ui-allow: 지금 HUD 글리프가 없는지 검사
  })
  it('Ember 주 행동은 하나(RUN)', () => {
    expect(html.match(/data-primary="1"/g)?.length).toBe(1)
  })
  it('Gate 레벨: Gate 동사 칩', () => {
    expect(renderToStaticMarkup(<SpillPlayer level={GATE_LEVEL} nextId={null} />)).toContain('Gate')
  })
  it('runFace: 모든 행동에 아이콘 + 글자, 기호 없음', () => {
    for (const a of ['run', 'pause', 'resume', 'retry', 'next'] as const) {
      const f = runFace(a, false)
      expect(f.label).toMatch(/^[A-Za-z ]+$/)
    }
    expect(runFace('pause', false).primary).toBe(false)
    expect(runFace('retry', true).label).toBe('Try it')
  })
  it('Kit 모양: chrome·Frame', () => {
    expect(typeof Kit.chrome).toBe('function')
    expect(typeof Kit.Frame).toBe('function')
  })
})

describe('데일리 시작 화면(S4·S5)', () => {
  const level = LEVELS.find((l) => l.gems?.length && l.par) ?? LEVELS[1]
  const html = renderToStaticMarkup(<Start dayNumber={42} level={level} solved={false} onStart={() => {}} />)
  it('실루엣 미리보기 + 이름판 + Solve today + 공식 기록 한 줄', () => {
    expect(html).toContain('Solve today')
    expect(html).toContain('Your first clear is today&#x27;s official record.')
    expect(html).toContain('<figcaption')
    expect(html).toContain('sl-ds-canvas')
    expect(html).toContain('No.42 · Thu 19 Nov')
  })
  it('스포일러 없음: par·별·보석 개수가 안 보인다(보이는 글자·접근 이름 기준)', () => {
    const text = html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ') + [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' ')
    expect(level.gems?.length).toBeGreaterThan(0)
    expect(text).not.toMatch(/\bpar\b/i)
    expect(text).not.toMatch(/\bgems?\b/i)
    expect(text).not.toMatch(/\bstars?\b/i)
    expect(findViolations(html, 'out.html')).toEqual([])
  })
  it('#311 미리보기 = /play 썸네일과 같은 자산(플레이 렌더 v2로 구운 PNG) — 옛 단일 캔버스 렌더 0', () => {
    expect(html).toContain(`src="/ui-next/levels/${level.id}.png"`)
    expect(html).not.toContain('<canvas')
  })
  it('#311 미리보기를 회색 실루엣으로 바꾸지 않는다 — 보드 색(배경·돌·물)이 플레이와 같다', () => {
    const css = readFileSync(resolve(__dirname, 'spill.css'), 'utf8')
    const home = readFileSync(resolve(__dirname, '../home/home.css'), 'utf8')
    for (const [src, sel] of [[css, '.sl-ds-canvas'], [home, '.sl-today-canvas']] as const) {
      const rules = [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(',').some((s) => s.trim() === sel))
      expect(rules.length).toBeGreaterThan(0)
      for (const r of rules) expect(r[2]).not.toMatch(/saturate|grayscale|brightness/)
    }
    expect(css).not.toMatch(/@keyframes sl-ds-develop\s*\{[^}]*\}[^}]*saturate\(0\.25\)/)
  })
  it('이미 풀었으면 Practice(연습) 문구', () => {
    const s = renderToStaticMarkup(<Start dayNumber={42} level={level} solved onStart={() => {}} />)
    expect(s).toContain('Practice')
    expect(s).toContain('Replays are practice')
  })
})

describe('avoidLine', () => {
  it('피해야 할 목표를 플레이 화면과 같은 문장으로, 없으면 빈 문자열', () => {
    expect(avoidLine([])).toBe('')
    expect(avoidLine(['Keep water out of the skull pot'])).toBe('Keep water out of the skull pot.')
    expect(avoidLine(['Keep sand out of the skull pot', 'Keep sand out of the skull pot', 'Keep water out of the skull pot'])).toBe(
      'Keep sand out of the skull pot. Keep water out of the skull pot.',
    )
  })
  it('이중 부정 문구(Avoid + keep)가 나오지 않는다', () => {
    expect(avoidLine(['Keep water out of the skull pot'])).not.toMatch(/avoid/i)
  })
})

describe('goalLine', () => {
  it('같은 목표 문장은 한 번으로 묶는다', () => {
    expect(goalLine(['Fill the pot with 300 cells of water', 'Fill the pot with 300 cells of water'])).toBe('Fill each of the 2 pots with 300 cells of water.')
    expect(goalLine(['Light the torch'])).toBe('Light the torch.')
    expect(goalLine(['Light the torch', 'Light the torch'])).toBe('Light the torch (2 times).')
  })
})
