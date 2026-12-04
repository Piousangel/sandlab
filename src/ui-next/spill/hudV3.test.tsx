/**
 * 카드 #163 오답 검사 — 플레이 HUD v3(시안 A2「모래 길」).
 * ① 항아리 게이지 채움 = 실제 dock 값(DockRow.frac) — 1-1·1-3(목표 2개)·2-4를 해답으로 실제로 돌리며 여러 시점에서 잰다.
 * ② 별 조건 달성 상태가 '모양'으로 바뀐다(open 윤곽 / got 채운 면 / lost 점선 + 금) — 색만 바꾸면 실패.
 * ③ 별 조건 글자 ≥13px(CSS), 돌 버튼 지름 ≥48(누름 ≥44), 뉴모피즘 알약·opacity 비활성 0.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { SpillController } from '@/lib/spill/play/controller'
import { startAutoplay } from '@/lib/spill/play/autoplay'
import { dockRows } from '@/lib/spill/client/dock'
import { JAR_IN, StarMark } from './HudArt'
import { GoalStrip, StarConds } from './SpillHud'
import { starConds, worldRoom } from './hudModel'

const lv = (id: string) => {
  const l = LEVELS.find((x) => x.id === id)
  if (!l) throw new Error(id)
  return l
}

/** 렌더된 목표 띠에서 [data-gauge 값, 항아리 채움 rect 높이] 쌍(그린 순서) */
function gauges(html: string): { attr: number; h: number }[] {
  const out: { attr: number; h: number }[] = []
  for (const m of html.matchAll(/data-gauge="([^"]+)"[\s\S]*?class="sl-sp-jar-fill"[^>]*height="([^"]+)"/g)) out.push({ attr: Number(m[1]), h: Number(m[2]) })
  return out
}

describe('① 항아리 게이지 = dock 채움 비율(1-1·1-3·2-4, 해답 재생 중 여러 시점)', () => {
  it.each(['1-1', '1-3', '2-4'])('%s', (id) => {
    const level = lv(id)
    const c = new SpillController(level, { now: () => 0 })
    startAutoplay(c)
    let partial = 0
    let checks = 0
    for (let step = 0; step < 400 && c.phase !== 'cleared' && c.phase !== 'failed'; step++) {
      c.advance(6)
      const rows = dockRows(c.getState(), level)
      const order = [...rows].sort((a, b) => Number(b.kind === 'bad') - Number(a.kind === 'bad'))
      const g = gauges(renderToStaticMarkup(<GoalStrip goals={rows} gems={{ got: 0, total: 0 }} named />))
      expect(g.length).toBe(order.length)
      order.forEach((r, k) => {
        expect(g[k].attr).toBeCloseTo(r.frac, 9)
        // 그림이 차오른다: 채움 높이 = 항아리 안쪽 높이 × frac
        expect(g[k].h).toBeCloseTo((JAR_IN.bottom - JAR_IN.top) * r.frac, 2)
        if (r.kind === 'goal' && r.frac > 0 && r.frac < 1) partial++
      })
      checks++
    }
    expect(c.phase, `${id} 해답이 클리어해야 검사가 의미 있다`).toBe('cleared')
    expect(checks).toBeGreaterThan(5)
    // 0과 1만 보면 '항상 0'·'항상 1' 오답을 못 잡는다 — 중간 값이 실제로 그려졌는지
    expect(partial).toBeGreaterThan(0)
    // 1-3은 목표 2개 → 항아리 2개
    if (id === '1-3') expect(dockRows(c.getState(), level).filter((r) => r.kind === 'goal').length).toBe(2)
  })
})

describe('② 별 조건 상태 to 별 모양', () => {
  const base = { phase: 'setup' as const, gemsGot: 0, gemTotal: 1, moves: 0, ticks: 0, par: { moves: 1, secs: 4.7 } }
  it('계획 중: 셋 다 open, 보석 먹으면 Gem만 got, 클리어하면 Clear got', () => {
    expect(starConds(base).map((c) => c.state)).toEqual(['open', 'open', 'open'])
    expect(starConds({ ...base, phase: 'run', moves: 1, gemsGot: 1 }).map((c) => c.state)).toEqual(['open', 'got', 'open'])
    expect(starConds({ ...base, phase: 'cleared', moves: 1, ticks: 200, gemsGot: 1 }).map((c) => c.state)).toEqual(['got', 'got', 'got'])
  })
  it('par를 넘으면(수 또는 시간) Par는 lost — 결과 별(score.ts)과 같은 기준', () => {
    expect(starConds({ ...base, phase: 'run', moves: 2 })[2].state).toBe('lost')
    expect(starConds({ ...base, phase: 'run', moves: 1, ticks: Math.round(4.7 * 60) + 1 })[2].state).toBe('lost')
    expect(starConds({ ...base, phase: 'cleared', moves: 1, ticks: Math.round(4.7 * 60) })[2].state).toBe('got')
    expect(starConds({ ...base, par: null })[2].state).toBe('lost')
  })
  it('보석 없는 레벨: Gem은 클리어 때 got(결과 별과 같음)', () => {
    expect(starConds({ ...base, gemTotal: 0 })[1].state).toBe('open')
    expect(starConds({ ...base, gemTotal: 0, phase: 'cleared' })[1].state).toBe('got')
  })
  it('실제 해답 재생: 1-1 클리어 순간 Clear·Gem·Par가 got으로 바뀐다(모양 포함)', () => {
    const level = lv('1-1')
    const c = new SpillController(level, { now: () => 0 })
    startAutoplay(c)
    for (let k = 0; k < 3000 && c.phase !== 'cleared'; k++) c.advance(1)
    const s = c.getState()
    const conds = starConds({ phase: s.phase, gemsGot: s.gems.filter(Boolean).length, gemTotal: s.gems.length, moves: s.moves, ticks: s.tick, par: s.par ?? null })
    expect(conds[0].state).toBe('got')
    const html = renderToStaticMarkup(<StarConds conds={conds} />)
    expect(html).toMatch(/data-star="clear" data-state="got"[\s\S]*?sl-sp-star-face/)
  })
  it('모양이 다르다: open = 윤곽 1개, got = 채운 면 + 그늘 + 깎은 윗면(#168), lost = 음각 윤곽 + 빗금(#168, 색만 바꾸기 금지)', () => {
    const o = renderToStaticMarkup(<StarMark state="open" />)
    const g = renderToStaticMarkup(<StarMark state="got" />)
    const l = renderToStaticMarkup(<StarMark state="lost" />)
    expect(o).toContain('sl-sp-star-open')
    expect(o).not.toContain('sl-sp-star-face')
    expect(g).toContain('sl-sp-star-face')
    expect(g).toContain('sl-sp-star-shade')
    expect(g).toContain('sl-sp-star-facet')
    expect(l).toContain('sl-sp-star-crack')
    // 세 모양의 SVG 요소 수가 서로 다르다(같은 도형에 색만 다른 오답을 떨어뜨림)
    const n = (h: string) => (h.match(/<(path|rect)\b/g) ?? []).length
    expect(new Set([n(o), n(g), n(l)]).size).toBe(3)
    const css = readFileSync('src/ui-next/spill/spill.css', 'utf8')
    // lost는 open과 같은 윤곽에 색만 바꾼 것이 아니다: 음각 아랫선 + 빗금이 따로 있다
    expect(l).toContain('sl-sp-star-lost-lo')
    expect(css).toMatch(/\.sl-sp-star-lost-lo \{[^}]*stroke:/)
  })
  it('별 묶음: 상태 이름은 접근 이름으로만(글자 없음, #227 PR2 — Par 숫자는 진행 줄 한 곳)', () => {
    const html = renderToStaticMarkup(<StarConds conds={starConds({ ...base, phase: 'run', moves: 3 })} />)
    expect(html).toContain('Par: 1 move in 4.7s, missed this run')
    // 보이는 글자 0: 태그를 지우면 빈 문자열
    expect(html.replace(/<[^>]+>/g, '').trim()).toBe('')
  })
})

describe('③ 크기·재질 규칙(CSS 정적 검사 — 실측은 PR의 390 e2e)', () => {
  const css = readFileSync('src/ui-next/spill/spill.css', 'utf8')
  const rule = (sel: string) => {
    const m = css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`))
    if (!m) throw new Error(`no rule ${sel}`)
    return m[1]
  }
  it('HUD 글자는 /play 4단 토큰만(#227 PR2 — 13·15·19px 같은 중간 값 0)', () => {
    for (const sel of ['.sl-sp-goal-v', '.sl-sp-prog', '.sl-sp-l1', '.sl-sp-l2', '.sl-sp-verb', '.sl-sp-eyebrow', '.sl-sp-title'])
      expect([...css.matchAll(new RegExp(`\\n${sel.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`, 'g'))].map((m) => m[1]).join(''), sel).toMatch(/font-size:\s*var\(--sl-play-fs-(cap|body|lead|title)\)/)
  })
  it('Undo·Reset·속도 비활성은 opacity 없이 오목 소켓(실선 1px + 면 없음, 점선 0 — #227 PR3)', () => {
    const controls = readFileSync('src/ui-next/spill/controls.css', 'utf8')
    expect(controls).toMatch(/\.sl-btn-round:disabled \{[^}]*border: 1px solid/)
    expect(controls).toMatch(/\.sl-btn-round:disabled \{[^}]*background: var\(--sl-bone-2\)/)
    expect(controls).not.toMatch(/dashed/)
    expect(rule('.sl-sp-tool:disabled')).not.toMatch(/opacity/)
  })
  it('누름 면 그림자는 한 겹(--sl-lift·--sl-lift-ember) — 다층 돌 그림자(--sp-stone-lift) 0', () => {
    for (const sel of ['.sl-sp-verb', '.sl-sp-run', '.sl-sp-hintbtn', '.sl-sp-icon,\n.sl-sp-hdr .sl-icon-btn']) expect(rule(sel), sel).not.toMatch(/--sp-stone-lift/)
  })
  it('World · Room 위 줄', () => {
    expect(worldRoom('1-3')).toBe('World 1 · Flow · Room 3')
    expect(worldRoom('No.42')).toBe('No.42')
    expect(worldRoom(null)).toBeNull()
  })
  it('보석 칸(fixture 1개)', () => {
    const html = renderToStaticMarkup(<GoalStrip goals={[]} gems={{ got: 1, total: 1 }} named />)
    expect(html).toContain('aria-label="Gems 1 of 1"')
    expect(html).toContain('data-state="done"')
  })
})

describe('#199 마른 냄비 강조 — 보드 밖 목표 칩에서만', () => {
  it('dry 행은 data-state="dry"·접근 이름 dry, 다 찬 냄비·해골 맞음이 우선', () => {
    const row = { kind: 'goal' as const, label: 'Pot 2 · water', value: '4/300', frac: 0.01, done: false }
    const html = renderToStaticMarkup(<GoalStrip goals={[{ ...row, label: 'Pot 1 · water', value: '300/300', frac: 1, done: true, dry: false }, { ...row, dry: true }]} gems={{ got: 0, total: 0 }} named={false} />)
    expect(html).toMatch(/data-state="dry"[^>]*aria-label="Pot 2 · water, 4\/300, dry"|aria-label="Pot 2 · water, 4\/300, dry"[^>]*data-state="dry"/)
    expect(html.match(/data-state="dry"/g)).toHaveLength(1)
    const done = renderToStaticMarkup(<GoalStrip goals={[{ ...row, done: true, dry: true }]} gems={{ got: 0, total: 0 }} named />)
    expect(done).not.toContain('data-state="dry"')
  })
})
