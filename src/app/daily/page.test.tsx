import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Page from './page'

// #286 1부(AdSense 조건 ⑪): /daily 서버 HTML에 사이트 정책 링크가 있어야 한다.
// 꼬리말은 <main> 밖 — 본문(<main> 텍스트)은 그대로 둔다.
const html = renderToStaticMarkup(<Page />)
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + '</main>'.length)
const outside = html.replace(main, '')

describe('/daily 꼬리말 정책 링크(#286)', () => {
  it.each(['/about', '/privacy', '/contact'])('<main> 밖에 %s 링크가 있다', (href) => {
    expect(outside).toContain(`href="${href}"`)
  })
  it('꼬리말은 <main> 안에 들어가지 않는다(본문 불변)', () => {
    expect(main).not.toContain('<footer')
    expect(main).not.toContain('href="/privacy"')
  })
})
