import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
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

describe('/daily 하이드레이션 높이 예약(#496)', () => {
  it('서버 HTML 로딩 분기는 sl-dr-load 클래스를 쓰고 아래 규칙 절(section.sl-dr)에는 붙지 않는다', () => {
    expect(main).toContain('<div class="sl-dr sl-dr-load">')
    expect(main).toContain('<section class="sl-dr"')
    expect(main).not.toContain('<section class="sl-dr sl-dr-load"')
  })
  it('daily.css가 모바일·데스크톱(>=900px) 폭별 min-height를 예약한다', () => {
    const css = readFileSync(resolve(__dirname, '../../ui-next/daily/daily.css'), 'utf8')
    expect(css).toMatch(/\.sl-dr-load\s*\{[^}]*min-height:\s*max\(100dvh,/)
    expect(css).toMatch(/@media\s*\(min-width:\s*900px\)\s*\{[\s\S]*?\.sl-dr-load\s*\{[^}]*min-height:\s*max\(100dvh,/)
  })
})
