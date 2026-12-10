// `<main>` 마지막 변경일(#371, D-1210-11) — 커밋별 빌드의 `<main>` 해시 열에서 URL마다 '실제로 마지막으로 바뀐 날'을 고른다.
// 증명 못 하면(창 안에서 한 번도 안 바뀜·지금 빌드에 없음) 날짜를 비운다. 빌드일·오늘로 채우면 안 된다(신선도 조작).
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { lastChange, lastChanges, snapshot } from './last-change.mjs'

const snap = (sha: string, date: string, hashes: Record<string, string | null>) => ({ sha, date, hashes })

describe('lastChange — 변경일 계산', () => {
  it('마지막으로 해시가 바뀐 스냅숏의 KST 날짜와 커밋', () => {
    const series = [
      snap('a1', '2026-12-01', { '/play': 'h1' }),
      snap('b2', '2026-12-03', { '/play': 'h2' }),
      snap('c3', '2026-12-05', { '/play': 'h2' }),
      snap('d4', '2026-12-09', { '/play': 'h3' }),
      snap('e5', '2026-12-10', { '/play': 'h3' }),
    ]
    expect(lastChange(series, '/play')).toEqual({ path: '/play', date: '2026-12-09', sha: 'd4', prevSha: 'c3', reason: null })
  })

  it('바뀌었다가 되돌아가도 되돌린 날이 마지막 변경일', () => {
    const series = [snap('a', '2026-12-01', { '/': 'x' }), snap('b', '2026-12-02', { '/': 'y' }), snap('c', '2026-12-04', { '/': 'x' }), snap('d', '2026-12-10', { '/': 'x' })]
    expect(lastChange(series, '/').date).toBe('2026-12-04')
  })

  it('URL이 창 안에서 처음 생긴 날도 변경일(없음 → 있음)', () => {
    const series = [snap('a', '2026-12-01', {}), snap('b', '2026-12-06', { '/learn': 'l' }), snap('c', '2026-12-10', { '/learn': 'l' })]
    expect(lastChange(series, '/learn')).toMatchObject({ date: '2026-12-06', sha: 'b' })
  })

  it('속성·공백만 바뀐 날은 해시가 같으니 변경일이 아니다(해시는 snapshot이 check:live mainHash로 낸다)', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'lc-'))
    const build = (name: string, main: string) => {
      const out = path.join(dir, name)
      mkdirSync(out, { recursive: true })
      writeFileSync(path.join(out, 'sitemap.xml'), '<urlset><url><loc>https://sandlab.app</loc></url><url><loc>https://sandlab.app/daily</loc></url></urlset>')
      writeFileSync(path.join(out, 'index.html'), `<html><body><main>${main}</main></body></html>`)
      return out
    }
    const a = snapshot(build('a', '<h1>Sand</h1><p>one two</p>'))
    const b = snapshot(build('b', '<h1 class="big">Sand</h1>\n  <p data-x="1">one   two</p>'))
    const c = snapshot(build('c', '<h1>Sand</h1><p>one three</p>'))
    expect(a['/']).toBe(b['/'])
    expect(c['/']).not.toBe(a['/'])
    expect(a['/daily']).toBeNull() // sitemap에는 있는데 HTML이 없다
  })
})

describe('lastChange — 증명 못 하면 비운다', () => {
  it('창 안에서 한 번도 안 바뀌면 날짜 없음(빌드일·창 시작일·오늘로 채우지 않는다)', () => {
    const series = [snap('a', '2026-11-20', { '/gallery': 'g' }), snap('b', '2026-12-03', { '/gallery': 'g' }), snap('c', '2026-12-10', { '/gallery': 'g' })]
    const r = lastChange(series, '/gallery')
    expect(r.date).toBeNull()
    expect(r.sha).toBeNull()
    expect(r.reason).toMatch(/2026-11-20/)
    for (const s of series) expect(r.date).not.toBe(s.date)
  })

  it('지금 빌드에 없는 URL은 날짜 없음', () => {
    const series = [snap('a', '2026-12-01', { '/x': 'h' }), snap('b', '2026-12-10', { '/x': null })]
    expect(lastChange(series, '/x')).toMatchObject({ date: null, reason: expect.stringMatching(/없다/) })
  })

  it('스냅숏이 하나뿐이면 비교할 것이 없어 날짜 없음', () => {
    expect(lastChange([snap('a', '2026-12-10', { '/': 'h' })], '/').date).toBeNull()
  })

  it('시계를 바꿔도 결과가 같다(오늘 날짜를 쓰지 않는다)', () => {
    const series = [snap('a', '2026-11-20', { '/': 'g' }), snap('b', '2026-12-10', { '/': 'g' })]
    const real = Date.now
    try {
      Date.now = () => Date.parse('2030-01-01T00:00:00Z')
      expect(lastChange(series, '/').date).toBeNull()
    } finally {
      Date.now = real
    }
  })
})

describe('lastChange — 입력 검사', () => {
  it('날짜가 YYYY-MM-DD가 아니거나 거꾸로면 throw', () => {
    expect(() => lastChange([snap('a', '12-01', {}), snap('b', '2026-12-10', {})], '/')).toThrow()
    expect(() => lastChange([snap('a', '2026-12-10', {}), snap('b', '2026-12-01', {})], '/')).toThrow()
    expect(() => lastChange([], '/')).toThrow()
  })
})

describe('lastChanges', () => {
  it('여러 URL을 한 번에', () => {
    const series = [snap('a', '2026-12-01', { '/': '1', '/play': 'p' }), snap('b', '2026-12-09', { '/': '1', '/play': 'q' })]
    expect(lastChanges(series, ['/', '/play']).map((r: { date: string | null }) => r.date)).toEqual([null, '2026-12-09'])
  })
})
