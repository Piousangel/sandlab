import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Page from './page'

const html = renderToStaticMarkup(<Page />)
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + '</main>'.length)
const outside = html.replace(main, '')

describe('/daily Sandlab 3.0 정책 링크 및 5개 데일리 스토리', () => {
  it.each(['/guide', '/about', '/privacy', '/terms', '/contact'])('<main> 밖에 %s 링크가 있다', (href) => {
    expect(outside).toContain(`href="${href}"`)
  })
  it('<main> 안에 Sandlab 3.0 캔버스와 5개 로마 숫자 데일리 챌린지가 렌더된다', () => {
    expect(main).toContain('id="sandCanvas"')
    expect(main).toContain('id="dailyStrip"')
    expect(main).toContain('I · The Glass Crossing')
    for (const r of ['I', 'II', 'III', 'IV', 'V']) {
      expect(main).toContain(`>${r}</button>`)
    }
  })
  it('<footer>는 <main> 밖에 있다', () => {
    expect(main).not.toContain('<footer')
    expect(outside).toContain('<footer')
  })
})
