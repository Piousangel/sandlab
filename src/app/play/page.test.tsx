import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LEVELS } from '@/lib/spill/levels'
import { isPull } from '@/lib/spill/client/coach'
import { THINK_PATH } from '@/lib/spill/client/catalog'

// 테스트의 @ui-shell은 classic(PlayGallery null)이라 prod 빌드(새 셸)와 같은 PlayGallery를 넣는다 — area-play.ts는 CSS를 불러 직접 못 읽는다(spill.test와 같은 방법)
vi.mock('@ui-shell', async () => ({ PlayGallery: (await import('@/ui-next/play/PlayGallery')).PlayGallery }))
const { default: Page } = await import('./page')

// #212(D-1217-01): /play 서버 HTML(기록 모름 = W2 잠김 상태). think는 이 페이지가 tier에서 계산해 boolean 하나로만 넘긴다.
const html = renderToStaticMarkup(<Page />)
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + '</main>'.length)
const thinkIds = LEVELS.filter((l) => isPull(l)).map((l) => l.id)

describe('/play 서버 HTML — Think path·Think 배지(#212)', () => {
  it('Think 배지 = tier mid 이상 판마다 하나(판 id 하드코딩 0), 그 판 칸에만', () => {
    expect(thinkIds.length).toBeGreaterThanOrEqual(1)
    expect(main.match(/class="sl-pg-tier">Think</g)?.length).toBe(thinkIds.length)
    for (const id of thinkIds) {
      const i = main.indexOf(`data-id="${id}"`)
      expect(main.slice(i, main.indexOf('</li>', i)), id).toContain('class="sl-pg-tier">Think<')
    }
  })
  it('W2 잠김(정적 HTML): Think path 한 줄 = 상수 3칸, 칸마다 data-id 하나', () => {
    const p = main.slice(main.indexOf('class="sl-pg-path"'), main.indexOf('</ol>', main.indexOf('class="sl-pg-path"')))
    expect([...p.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1])).toEqual([...THINK_PATH])
    const ids = [...main.matchAll(/<li class="sl-pg-cell[^"]*" data-id="([^"]+)"/g)].map((m) => m[1])
    expect(ids).toHaveLength(LEVELS.length)
    expect(new Set(ids).size).toBe(LEVELS.length)
  })
  it('New는 정적 HTML에 0(마지막 판이 잠긴 월드의 작은 칸)', () => {
    expect(main).not.toContain('sl-pg-new')
  })
})
