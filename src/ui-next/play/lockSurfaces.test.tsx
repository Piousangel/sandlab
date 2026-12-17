// #413(D-1212-01 B안): 맵·목록·직접 URL이 같은 잠김 판정(catalog.levelUnlocked) 하나를 쓴다.
// 맵 = 잠긴 칸은 링크 없는 버튼, 목록 = 링크 그대로 + 마운트 뒤 꼬리표, 직접 URL = 플레이 허용 + 설명 패널 맨 위 띠.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { THINK_LESSONS, ordered } from '@/lib/spill/client/catalog'
import { isPull } from '@/lib/spill/client/coach'
import type { PlayGalleryLevel } from '../shell/playTypes'
import { galleryWorlds } from './galleryModel'
import { LevelIndex, LevelIndexView } from './LevelIndex'
import { LockBand, LockBandView } from './LockBand'
import SpillPlayer from '@/components/spill/SpillPlayer'

const root = fileURLToPath(new URL('../../../', import.meta.url))
// think = 서버(page.tsx)와 같은 tier 유도(isPull) — 맵·목록·띠가 같은 refs를 받는다(D-1217-01)
const levels: PlayGalleryLevel[] = ordered(LEVELS).map((l) => ({
  id: l.id,
  world: l.world,
  name: l.name,
  line: `${l.name} line`,
  guide: l.world === 1,
  ...(isPull(l) && { think: true }),
}))
const refs = levels.map(({ id, world, name, think }) => ({ id, world, name, ...(think && { think }) }))
const w1 = levels.filter((l) => l.world === 1).map((l) => l.id)
const w2 = levels.filter((l) => l.world === 2).map((l) => l.id)
const clears = (n: number, s = 1) => Object.fromEntries(w1.slice(0, n).map((id) => [id, s]))
const [lesson1, lesson2] = THINK_LESSONS
const mids = levels.filter((l) => l.world === 2 && l.think).map((l) => l.id)
/** 기록 없음에서 잠긴 W2 판 = 맛보기 첫 판과 Think path 첫 판(늘 열림)을 뺀 나머지 */
const w2Locked = w2.slice(1).filter((id) => id !== lesson1)

/** 예전 PlayGallery 'All levels' 마크업(#413 전) — 정적 HTML이 바이트 단위로 같아야 한다(검색 본문·링크·단어 수). */
function OldIndex({ levels: ls }: { levels: PlayGalleryLevel[] }) {
  return (
    <section className="sl-pg-index" aria-labelledby="sl-pg-index-h">
      <h2 id="sl-pg-index-h">All levels</h2>
      <ol>
        {ls.map((l) => (
          <li key={l.id}>
            <a href={`/play/${l.id}`}>
              {l.id} {l.name}
            </a>
            <span> — {l.line}</span>
            {l.guide && (
              <>
                {' '}
                <a href={`/play/${l.id}/guide`} className="sl-pg-guide">
                  Guide
                </a>
              </>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

const tagged = (html: string) => [...html.matchAll(/<li><a href="\/play\/([^"]+)">(?:(?!<\/li>).)*data-locked/g)].map((m) => m[1])
const lockedCells = (m: Record<string, number>) =>
  galleryWorlds(levels, (id) => m[id] ?? 0)
    .flatMap((w) => w.cells)
    .filter((c) => c.state === 'locked')
    .map((c) => c.id)

describe('목록(All levels) — 정적 HTML 그대로, 마운트 뒤 잠긴 판만 꼬리표', () => {
  it('정적 HTML(기록 모름)은 예전 목록과 바이트 단위로 같다', () => {
    const before = renderToStaticMarkup(<OldIndex levels={levels} />)
    expect(renderToStaticMarkup(<LevelIndex levels={levels} />)).toBe(before)
    expect(renderToStaticMarkup(<LevelIndexView levels={levels} stars={null} />)).toBe(before)
  })
  it('기록 없음: 맛보기 첫 판·Think path 첫 판(2-5)을 뺀 W2 판에만 꼬리표, 링크는 모든 판 그대로', () => {
    const html = renderToStaticMarkup(<LevelIndexView levels={levels} stars={{}} />)
    expect(tagged(html)).toEqual(w2Locked)
    expect(html).toContain('Locked: 0 of 5 World 1 rooms cleared.')
    for (const l of levels) expect(html).toContain(`href="/play/${l.id}"`)
  })
  it('W1 5판 클리어면 꼬리표 0, 4판이면 같은 W2 판, 데일리로 깬 2-4는 꼬리표 없음', () => {
    expect(tagged(renderToStaticMarkup(<LevelIndexView levels={levels} stars={clears(5)} />))).toEqual([])
    expect(tagged(renderToStaticMarkup(<LevelIndexView levels={levels} stars={clears(4, 3)} />))).toEqual(w2Locked)
    expect(tagged(renderToStaticMarkup(<LevelIndexView levels={levels} stars={{ '2-4': 1 }} />))).toEqual(w2Locked.filter((id) => id !== '2-4'))
  })
  it('Think path 판 꼬리표는 W1 진척 대신 남은 레슨 판(D-1217-01)', () => {
    const html = renderToStaticMarkup(<LevelIndexView levels={levels} stars={{}} />)
    const tag = (id: string) => html.slice(html.indexOf(`<li><a href="/play/${id}">`), html.indexOf('</li>', html.indexOf(`<li><a href="/play/${id}">`)))
    expect(tag(lesson2)).toContain(`Locked: Clear ${lesson1} first.`)
    for (const id of mids) expect(tag(id), id).toContain(`Locked: Clear ${lesson1} and ${lesson2} first.`)
    expect(tag(lesson2)).not.toContain('World 1 rooms cleared')
    expect(tag(lesson1)).not.toContain('data-locked')
  })
})

describe('직접 URL 띠(LockBand) — 플레이는 막지 않고 진척 N/5 + 깰 방 링크', () => {
  it('정적 HTML(기록 모름)에는 아무것도 없다', () => {
    expect(renderToStaticMarkup(<LockBand id="2-3" levels={refs} />)).toBe('')
    expect(renderToStaticMarkup(<LockBandView id="2-3" levels={refs} stars={null} />)).toBe('')
  })
  it('잠긴 판(2-3, W1 2판 클리어): 진척 2 / 5, 맵과 같은 문장, 안 깬 첫 W1 방 링크(44px CSS)', () => {
    const html = renderToStaticMarkup(<LockBandView id="2-3" levels={refs} stars={{ '1-1': 3, '1-2': 1 }} />)
    expect(html).toContain('data-sl-lockband')
    expect(html).toContain('World 1 rooms cleared: 2 / 5')
    expect(html).toContain('Opens after 5 cleared rooms in World 1. You have 2: 3 more from 1-3, 1-4 or 1-5. You can still play this room.')
    expect(html).toContain('href="/play/1-3"')
    expect(html).toContain('Play 1-3 Two Pots')
    expect(html).not.toMatch(/<button|role="dialog"/)
    const css = readFileSync(`${root}src/ui-next/play/play.css`, 'utf8')
    expect(css).toMatch(/\.sl-sp-lockband a \{[^}]*min-height: var\(--sl-hit\)/)
  })
  it('열린 판에는 띠가 없다: W1 판, 맛보기 2-1, W1 5판 클리어 뒤, 이미 깬 W2 판, Think path 첫 판·레슨을 마친 mid 판', () => {
    const done = { [lesson1]: 1, [lesson2]: 1 }
    for (const [id, st] of [['1-7', {}], ['2-1', {}], ['2-6', clears(5)], ['2-6', { '2-6': 2 }], [lesson1, {}], [mids[0], done]] as const)
      expect(renderToStaticMarkup(<LockBandView id={id} levels={refs} stars={st} />), id).toBe('')
  })
  it('via 띠(D-1217-01): 레인 규칙이 걸린 판은 남은 레슨 한 문장 + 그 판 링크만, W1 진척 머리 0', () => {
    const band = (id: string, st: Record<string, number>) => renderToStaticMarkup(<LockBandView id={id} levels={refs} stars={st} />)
    const second = band(lesson2, { '1-1': 3, '1-2': 1 })
    expect(second).toContain(`<p>Clear ${lesson1} first.</p>`)
    expect(second).toContain(`href="/play/${lesson1}"`)
    expect(second).not.toContain('rooms cleared')
    expect(second).not.toContain('Opens after')
    expect(band(mids[0], {})).toContain(`<p>Clear ${lesson1} and ${lesson2} first.</p>`)
    const half = band(mids[0], { [lesson1]: 2 })
    expect(half).toContain(`<p>Clear ${lesson2} first.</p>`)
    expect(half).toContain(`href="/play/${lesson2}"`)
    expect(half.match(/<a /g)?.length).toBe(1)
    // 레인 밖 판(2-3)은 지금 문구 그대로
    expect(band('2-3', { '1-1': 3, '1-2': 1 })).toContain('World 1 rooms cleared: 2 / 5')
  })
})

describe('세 화면이 같은 규칙 — 맵 잠김 칸 = 목록 꼬리표 = 직접 URL 띠', () => {
  const states: Record<string, number>[] = [
    {}, clears(1), clears(4, 3), clears(5), clears(10), { '2-4': 1 }, { ...clears(3), '2-2': 1 },
    // Think path(D-1217-01): 레슨 0/1/2판·둘째 판만(데일리)·mid 판을 먼저 깬 기록
    { [lesson1]: 1 }, { [lesson2]: 1 }, { [lesson1]: 1, [lesson2]: 3 }, { ...clears(4), [lesson1]: 2 }, { [mids[0]]: 1 },
  ]
  it.each(states.map((s, i) => [i, s] as const))('진행 상태 %i', (_, st) => {
    const map = lockedCells(st)
    const list = tagged(renderToStaticMarkup(<LevelIndexView levels={levels} stars={st} />))
    const band = levels.filter((l) => renderToStaticMarkup(<LockBandView id={l.id} levels={refs} stars={st} />) !== '').map((l) => l.id)
    expect(list).toEqual(map)
    expect(band).toEqual(map)
  })
})

describe('SpillPlayer notice 자리 — 설명 패널 맨 위, 데일리는 넘기지 않는다', () => {
  it('notice는 aside 첫 내용(목표 제목보다 앞)', () => {
    const level = LEVELS.find((l) => l.id === '2-3')!
    const html = renderToStaticMarkup(<SpillPlayer level={level} nextId={null} notice={<p data-notice="">N</p>} />)
    const aside = html.slice(html.indexOf('<aside'))
    expect(aside.indexOf('data-notice')).toBeGreaterThan(-1)
    expect(aside.indexOf('data-notice')).toBeLessThan(aside.indexOf('<h2'))
  })
  it('결과 판 다음 방(D-1217-01): /play/[id]만 띠와 같은 LOCK_REFS를 SpillPlayer에 넘기고, 결과 판·HUD Next는 같은 resultNext로 고른다', () => {
    const page = readFileSync(`${root}src/app/play/[id]/page.tsx`, 'utf8')
    expect(page).toMatch(/lockRefs=\{LOCK_REFS\}/)
    expect(page).toMatch(/LOCK_REFS = ordered\(LEVELS\)\.map\([^\n]*isPull\(l\) && \{ think: true \}/)
    const player = readFileSync(`${root}src/components/spill/SpillPlayer.tsx`, 'utf8')
    expect(player).toMatch(/resultNext\(lockRefs, level\.id/)
    expect(player).toMatch(/nextHref=\{resultGo\?\.href \?\? null\}/)
    // HUD Next도 같은 곳으로(결과 판이 뜨기 전에 눌러도 잠긴 판으로 가지 않는다)
    expect(player).toMatch(/a === 'next' && nextId\) location\.href = pickNext\(\)\?\.href/)
    expect(player).toMatch(/const resultGo = useMemo\(\(\) => \(card \? pickNext\(\) : null\)/)
    expect(readFileSync(`${root}src/components/spill/DailySpill.tsx`, 'utf8')).not.toMatch(/lockRefs/)
  })
  it('/play/[id]만 띠를 넘기고 /daily(DailySpill)는 넘기지 않는다', () => {
    expect(readFileSync(`${root}src/app/play/[id]/page.tsx`, 'utf8')).toMatch(/notice=\{<LockBand id=\{level\.id\}/)
    expect(readFileSync(`${root}src/components/spill/DailySpill.tsx`, 'utf8')).not.toMatch(/notice=|LockBand/)
  })
})
