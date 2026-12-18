// #483 재료 쪽 'Puzzles with <재료>' 줄: 레벨 정의를 뒤집은 값인가, 공개 판만인가, 빈 줄이 없는가, `<main>` 밖인가.
// 재료 쪽은 prod와 같은 새 셸(area-content)로 그린다 — 테스트 기본 별칭(classic)은 빌드가 막는 옛 화면이다.
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactElement } from 'react'
import sitemap from '@/app/sitemap'
import { SITE } from '@/lib/site'
import { LEVELS } from '@/lib/spill/levels'
import type { LevelDef } from '@/lib/spill/level/define'
import { ordered } from '@/lib/spill/client/catalog'
import { describeLevel } from '@/lib/spill/client/describe'
import { materialStaticParams } from '@/lib/guide/reactions'
import { puzzlesByMaterial, puzzlesWith, type PuzzleLink } from '@/lib/guide/material-puzzles'
import { MaterialPage } from '@/ui-next/content/Materials'
import Page from './[slug]/page'
import MaterialPuzzles from './[slug]/MaterialPuzzles'
import { lacksWebGpu } from './[slug]/NoGpuPuzzleCta'
import { insertAfterMain } from './[slug]/afterMain'
import { countTag, mainText } from '../../../scripts/checks/thin.mjs'
import { mainHash } from '../../../scripts/check-live.mjs'

vi.mock('@ui-shell', async () => await import('@/ui-next/shell/area-content'))

const SLUGS = materialStaticParams().map((p) => p.slug)
const render = async (slug: string) => renderToStaticMarkup((await Page({ params: Promise.resolve({ slug }) })) as ReactElement)
const asideOf = (html: string) => html.match(/<aside[^>]*data-sl-mpz[^>]*>[\s\S]*?<\/aside>/)?.[0] ?? null
const playIds = (html: string) => [...html.matchAll(/href="\/play\/([^"/]+)"/g)].map((m) => m[1])

/** 역색인과 레벨 정의(/play/<id>의 Materials 목록)가 어긋난 곳. 빈 배열이면 같다. */
function mismatches(index: Map<string, PuzzleLink[]>, levels: readonly LevelDef[]): string[] {
  const out: string[] = []
  for (const slug of SLUGS) {
    const want = ordered(levels).filter((l) => describeLevel(l).materials.includes(slug)).map((l) => `${l.id} ${l.name}`)
    const got = (index.get(slug) ?? []).map((p) => `${p.id} ${p.name}`)
    if (want.join('|') !== got.join('|')) out.push(`${slug}: 정의 [${want.join(', ')}] ≠ 줄 [${got.join(', ')}]`)
  }
  return out
}

describe('재료 → 퍼즐 역색인(#483)', () => {
  it('레벨 정의(describeLevel.materials)를 뒤집은 값과 같다 — 판·순서 모두', () => {
    expect(mismatches(puzzlesByMaterial(), LEVELS)).toEqual([])
  })

  it('오답 검사: 레벨에 없는 재료 링크를 넣은 변이는 잡힌다', () => {
    const idx = puzzlesByMaterial()
    const slug = SLUGS.find((s) => (idx.get(s)?.length ?? 0) < LEVELS.length)!
    const stranger = ordered(LEVELS).find((l) => !describeLevel(l).materials.includes(slug))!
    const mutant = new Map(idx)
    mutant.set(slug, [...(idx.get(slug) ?? []), { id: stranger.id, name: stranger.name }])
    expect(mismatches(mutant, LEVELS).length).toBe(1)
  })

  it('쪽마다 링크 수 = 그 재료를 쓰는 공개 판 수, 0판이면 줄 0', async () => {
    const seen: Record<string, number> = {}
    for (const slug of SLUGS) {
      const aside = asideOf(await render(slug))
      const want = puzzlesWith(slug).map((p) => p.id)
      seen[slug] = want.length
      if (want.length === 0) expect(aside, `${slug}: 쓰는 판이 없는데 줄이 있다`).toBeNull()
      else expect(playIds(aside ?? ''), slug).toEqual(want)
    }
    // 둘 다 있어야 이 검사가 빈말이 아니다(12-17: water 18·sand 7·stone 4·acid 2·oil 1, 나머지 9종 0)
    expect(Object.values(seen).some((n) => n > 0)).toBe(true)
    expect(Object.values(seen).some((n) => n === 0)).toBe(true)
  })

  it('쓰는 판이 없으면 아무것도 그리지 않는다(빈 목록·coming soon 0)', () => {
    expect(renderToStaticMarkup(<MaterialPuzzles material="seed" puzzles={[]} />)).toBe('')
  })
})

describe('공개 판만(#483)', () => {
  const sitemapPlay = new Set(sitemap().map((e) => e.url.slice(SITE.length)).filter((p) => /^\/play\/[^/]+$/.test(p)))
  const linked = (idx: Map<string, PuzzleLink[]>) => new Set([...idx.values()].flat().map((p) => p.id))

  it('링크한 판은 모두 sitemap의 /play/<id>이고, 미공개 2-10·2-11은 없다', () => {
    const ids = linked(puzzlesByMaterial())
    expect([...ids].filter((id) => !sitemapPlay.has(`/play/${id}`))).toEqual([])
    expect(ids.has('2-10')).toBe(false)
    expect(ids.has('2-11')).toBe(false)
  })

  it('변이: 2-10을 공개 목록(LEVELS)에 넣을 때만 줄에 나타난다', () => {
    const fake: LevelDef = { ...LEVELS[0], id: '2-10', name: 'Mutant', world: 2 }
    expect(linked(puzzlesByMaterial([...LEVELS, fake])).has('2-10')).toBe(true)
    expect(linked(puzzlesByMaterial(LEVELS)).has('2-10')).toBe(false)
  })

  it('판 id·이름만 쓴다 — 줄 글자 = 제목 + "id 이름" 칩들', async () => {
    const aside = asideOf(await render('water'))!
    const text = aside.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    const want = ['Puzzles with water', ...puzzlesWith('water').map((p) => `${p.id} ${p.name}`)].join(' ')
    expect(text).toBe(want)
  })
})

describe('aside는 `<main>` 밖(#483 권장안: `<main>` 변경 0)', () => {
  const props = {
    material: { slug: 'water', name: 'Water', color: '#3a7bd5' },
    summary: 's',
    facts: [],
    body: ['b1', 'b2'],
    experiments: [],
    undergoesTitle: 'u',
    causesTitle: 'c',
    undergoes: [],
    causes: [],
    noReactions: 'n',
    oddsNote: 'o',
    tip: 't',
    cta: 'Try water in the sandbox',
    prev: null,
    next: null,
    children: null,
  }
  const aside = <MaterialPuzzles material="water" puzzles={puzzlesWith('water')} />

  it('재료 쪽 HTML: `</main>` 바로 뒤 형제, 그 뒤가 푸터, `<main>`은 1개', async () => {
    for (const slug of SLUGS.filter((s) => puzzlesWith(s).length > 0)) {
      const html = await render(slug)
      expect(countTag(html, 'main'), slug).toBe(1)
      expect(html, slug).toMatch(/<\/main><aside[^>]*data-sl-mpz[^>]*>[\s\S]*?<\/aside><footer/)
      expect(mainText(html), slug).not.toContain('Puzzles with')
    }
  })

  it('끼워도 `<main>` 해시(check:live·pr4-gate와 같은 값)가 같다 — 안에 넣는 변이는 해시가 바뀐다', () => {
    const base = renderToStaticMarkup(<MaterialPage {...props} />)
    const after = renderToStaticMarkup(insertAfterMain(<MaterialPage {...props} />, aside))
    const inside = renderToStaticMarkup(<MaterialPage {...props}>{aside}</MaterialPage>)
    expect(after).not.toBe(base)
    expect(mainHash(after)).toBe(mainHash(base))
    expect(mainHash(inside)).not.toBe(mainHash(base))
  })

  it('틀에서 `<main>`을 못 찾으면 멈춘다(조용히 빠지거나 본문 안으로 들어가지 않게)', () => {
    expect(() => insertAfterMain(<div><section /></div>, aside)).toThrow(/<main>/)
  })

  it('무GPU 주 행동은 서버 HTML에 없다(마운트 뒤에만)', async () => {
    expect(await render('water')).not.toContain('Try it in a puzzle')
  })
})

describe('무GPU 판정(#483)', () => {
  it('navigator.gpu 없음·어댑터 없음·오류 = 무GPU, 어댑터 있음 = GPU', async () => {
    expect(await lacksWebGpu({})).toBe(true)
    expect(await lacksWebGpu({ gpu: { requestAdapter: async () => null } })).toBe(true)
    expect(await lacksWebGpu({ gpu: { requestAdapter: async () => Promise.reject(new Error('x')) } })).toBe(true)
    expect(await lacksWebGpu({ gpu: { requestAdapter: async () => ({}) } })).toBe(false)
  })
})
