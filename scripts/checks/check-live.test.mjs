// check:live(#230) 오답 검사 — 로컬 픽스처 서버에 일부러 나쁜 쪽(얇은 쪽·noindex·도식 0편·빈 alt·<main> 없음·광고 로더)을 넣으면
// 실패해야 하고, 좋은 사이트는 통과해야 한다. 요청은 GET만·/api 0·동시 ≤4인지 서버 쪽에서 센다.
import { createServer } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { assertSafeUrl, compareRuns, evaluate, imgsWithoutAlt, lastmodIssue, pageFacts, parseSitemap, robotsBlocksAll, runLive, USER_AGENT } from '../check-live.mjs'

const lorem = (seed, n) => Array.from({ length: n }, (_, i) => `${seed}${i}`).join(' ')
const LOADER = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1"></script>'

/** 픽스처 쪽 HTML. canonical은 기본 자기 URL */
function page(origin, p, body, o = {}) {
  const canon = o.canonical === undefined ? `${origin}${p === '/' ? '' : p}` : o.canonical
  return `<!doctype html><html><head><title>t</title>${o.noindex ? '<meta name="robots" content="noindex"/>' : ''}${canon ? `<link rel="canonical" href="${canon}"/>` : ''}${o.ad ? LOADER : ''}</head>` +
    `<body><nav><img src="/logo.png" alt="Sandlab"/></nav>${o.main === false ? `<div><h1>T</h1><p>${body}</p></div>` : `<main><h1>T</h1><p>${body}</p>${o.extra ?? ''}</main>`}</body></html>`
}
const fig = (n, svg = true) => Array.from({ length: n }, (_, i) => `<figure>${svg ? `<img src="/learn/f${i}.svg" alt="diagram ${i}"/>` : `<img src="/learn/f${i}.png" alt="photo ${i}"/>`}<figcaption>c</figcaption></figure>`).join('')

/** 좋은 사이트: 홈·play 목록·레벨 2·learn 10편(도식 2)·contact. over로 쪽을 바꾸거나 더한다 */
function site(origin, over = {}) {
  const pages = {
    '/': page(origin, '/', lorem('home', 400)),
    '/play': page(origin, '/play', lorem('list', 400), { ad: true }),
    '/play/1-1': page(origin, '/play/1-1', lorem('a', 330)),
    '/play/1-2': page(origin, '/play/1-2', lorem('b', 330)),
    '/contact': page(origin, '/contact', 'short'),
  }
  for (let i = 0; i < 10; i++) pages[`/learn/l${i}`] = page(origin, `/learn/l${i}`, lorem(`l${i}`, 900), { ad: true, extra: fig(2) })
  return { ...pages, ...over }
}

let server
afterEach(() => new Promise((r) => (server ? server.close(() => r()) : r())))

/** 픽스처 서버 — pages(origin)이 쪽 맵을 만든다. 요청 기록·동시 요청 최댓값을 돌려준다 */
async function serve(build, { robots = 'User-agent: *\nAllow: /\n', sitemapExtra = '', lastmod = '2026-12-01', redirect = {} } = {}) {
  const seen = { reqs: [], inflight: 0, maxInflight: 0 }
  server = createServer(async (req, res) => {
    seen.reqs.push({ method: req.method, url: req.url, ua: req.headers['user-agent'] })
    seen.inflight++
    seen.maxInflight = Math.max(seen.maxInflight, seen.inflight)
    await new Promise((r) => setTimeout(r, 5))
    seen.inflight--
    const pages = build(origin)
    const u = new URL(req.url, origin).pathname
    if (u === '/sitemap.xml') {
      const urls = Object.keys(pages).map((p) => `<url><loc>${origin}${p === '/' ? '' : p}</loc>${lastmod && p.startsWith('/learn/') ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('')
      return res.writeHead(200, { 'content-type': 'application/xml' }).end(`<?xml version="1.0"?><urlset>${urls}${sitemapExtra}</urlset>`)
    }
    if (u === '/robots.txt') return res.writeHead(200).end(robots)
    if (redirect[u]) return res.writeHead(307, { location: redirect[u] }).end()
    if (u.endsWith('.svg')) return res.writeHead(200, { 'content-type': 'image/svg+xml' }).end('<svg/>')
    if (pages[u]) return res.writeHead(200, { 'content-type': 'text/html' }).end(pages[u])
    res.writeHead(404).end('nf')
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const origin = `http://127.0.0.1:${server.address().port}`
  return { origin, seen }
}

const run = (origin, o = {}) => runLive({ base: origin, delay: 0, concurrency: 8, ...o })

describe('check:live 오답 검사(픽스처 서버)', () => {
  it('좋은 사이트는 PASS — 요청은 전부 GET·일반 봇 UA·/api 0·동시 ≤4', async () => {
    const { origin, seen } = await serve((o) => site(o))
    const { res, log } = await run(origin, { strict: true })
    expect(res.gate).toEqual([])
    expect(seen.reqs.every((r) => r.method === 'GET' && r.ua === USER_AGENT)).toBe(true)
    expect(seen.reqs.some((r) => r.url.startsWith('/api'))).toBe(false)
    expect(seen.maxInflight).toBeLessThanOrEqual(4) // concurrency 8을 줘도 4로 묶인다
    expect(log.length).toBe(seen.reqs.length)
    expect(USER_AGENT).toMatch(/bot/) // 방문자 집계(isBotUA)에서 빠지는 이름
  })

  it('얇은 쪽 4개(contact·terms 제외)면 FAIL', async () => {
    const thin = Object.fromEntries([1, 2, 3, 4].map((i) => [`/t${i}`, null]))
    const { origin } = await serve((o) => site(o, Object.fromEntries(Object.keys(thin).map((p) => [p, page(o, p, lorem(p, 120))]))))
    const { res } = await run(origin)
    expect(res.gate.join('\n')).toMatch(/300단어 미만 4쪽 > 3/)
  })

  it('noindex(메타)·canonical 다른 URL·canonical 없음이면 FAIL', async () => {
    const { origin } = await serve((o) => site(o, {
      '/about': page(o, '/about', lorem('ab', 400), { noindex: true }),
      '/x': page(o, '/x', lorem('x', 400), { canonical: `${o}/elsewhere` }),
      '/y': page(o, '/y', lorem('y', 400), { canonical: '' }),
    }))
    const g = (await run(origin)).res.gate.join('\n')
    expect(g).toMatch(/\/about: noindex\(meta\)/)
    expect(g).toMatch(/\/x: canonical .*elsewhere ≠ 자기 URL/)
    expect(g).toMatch(/\/y: canonical 0개/)
  })

  it('도식 0편 learn은 보고에 남고, --strict면 FAIL. 도식이 PNG면 SVG 도식으로 세지 않는다', async () => {
    const { origin } = await serve((o) => site(o, {
      '/learn/l0': page(o, '/learn/l0', lorem('l0', 900), { ad: true }),
      '/learn/l1': page(o, '/learn/l1', lorem('l1', 900), { ad: true, extra: fig(2, false) }),
    }))
    const loose = (await run(origin)).res
    expect(loose.gate).toEqual([])
    expect(loose.report.join('\n')).toMatch(/\/learn\/l0: SVG 도식 0개 < 2/)
    const strict = (await run(origin, { strict: true })).res.gate.join('\n')
    expect(strict).toMatch(/\/learn\/l0: SVG 도식 0개 < 2/)
    expect(strict).toMatch(/\/learn\/l1: SVG 도식 0개 < 2/)
  })

  it('learn 10편 미만은 --strict FAIL', async () => {
    const { origin } = await serve((o) => Object.fromEntries(Object.entries(site(o)).filter(([p]) => !/\/learn\/l[5-9]/.test(p))))
    expect((await run(origin, { strict: true })).res.gate.join('\n')).toMatch(/\/learn 장문 5편 < 10/)
  })

  it('12-03 라이브 재현(<main> 없는 쪽 18·300단어 미만 8·/gallery 빈 alt 12)이면 FAIL — 세 숫자가 그대로 나온다', async () => {
    const { origin } = await serve((o) => {
      const over = {}
      for (let i = 0; i < 18; i++) over[`/nomain${i}`] = page(o, `/nomain${i}`, lorem(`n${i}`, 400), { main: false })
      for (let i = 0; i < 7; i++) over[`/thin${i}`] = page(o, `/thin${i}`, lorem(`t${i}`, 200))
      over['/gallery'] = page(o, '/gallery', lorem('g', 132), { extra: Array.from({ length: 12 }, (_, i) => `<img src="/w/${i}.webp" alt=""/>`).join('') })
      return site(o, over)
    })
    const { res } = await run(origin)
    const g = res.gate.join('\n')
    expect(res.gate.filter((x) => /<main> 0개/.test(x))).toHaveLength(18)
    expect(g).toMatch(/300단어 미만 8쪽 > 3/)
    expect(g).toMatch(/\/gallery: 빈 alt 12개/)
  })

  it('광고: 캔버스 화면(/play/<id>)의 로더·광고 단위·ADS_ENABLED=true 소스면 FAIL', async () => {
    const { origin } = await serve((o) => site(o, { '/play/1-1': page(o, '/play/1-1', lorem('a', 330), { ad: true }), '/about': page(o, '/about', lorem('ab', 400), { extra: '<ins class="adsbygoogle" data-ad-slot="1"></ins>' }) }))
    const g = (await run(origin, { adsConfig: 'export const ADS_ENABLED = true' })).res.gate.join('\n')
    expect(g).toMatch(/\/play\/1-1: 허용 목록 밖인데 광고 로더/)
    expect(g).toMatch(/\/about: 광고 단위/)
    expect(g).toMatch(/ADS_ENABLED = false`가 없다/)
    expect((await run(origin, { adsConfig: 'export const ADS_ENABLED = false\n' })).res.gate.join('\n')).not.toMatch(/ADS_ENABLED = false`가 없다/)
  })

  it('리다이렉트·404·robots 전체 차단이면 FAIL', async () => {
    const { origin } = await serve((o) => site(o, { '/gone': 'x' }), { robots: 'User-agent: *\nDisallow: /\n', redirect: { '/gone': '/' } })
    const g = (await run(origin)).res.gate.join('\n')
    expect(g).toMatch(/\/gone: 응답 307 → \//)
    expect(g).toMatch(/robots.txt가 전체 차단/)
  })

  it('sitemap에 /api URL이 섞여 있으면 요청하지 않고 멈춘다', async () => {
    const { origin, seen } = await serve((o) => site(o), { sitemapExtra: '<url><loc>http://127.0.0.1/api/scenes</loc></url>' })
    await expect(run(origin)).rejects.toThrow(/\/api\/\*\*·\/s\/\* 요청 금지/)
    expect(seen.reqs.some((r) => r.url.startsWith('/api'))).toBe(false)
  })
})

describe('check:live 순수 함수', () => {
  it('assertSafeUrl: 다른 origin·/api·/s 금지, /spill·/learn은 허용', () => {
    const b = 'https://sandlab.app'
    expect(() => assertSafeUrl('https://sandlab.app/api/track', b)).toThrow()
    expect(() => assertSafeUrl('https://sandlab.app/s/abc', b)).toThrow()
    expect(() => assertSafeUrl('https://evil.example/x', b)).toThrow()
    expect(assertSafeUrl('https://sandlab.app/spill/x', b)).toBe('https://sandlab.app/spill/x')
    expect(assertSafeUrl('https://sandlab.app/learn/a', b)).toBe('https://sandlab.app/learn/a')
  })
  it('빈 alt: 자기 role=presentation·aria-hidden, 조상 aria-hidden 아래는 장식. 그 밖의 alt=""·alt 없음은 실패', () => {
    const bad = imgsWithoutAlt('<main><img src="a" alt=""/><img src="b"><img src="c" alt="ok"><img src="d" alt="" role="presentation"><span aria-hidden="true"><svg><path d="x"/></svg><img src="e" alt=""></span><img src="f" alt=" "></main>')
    expect(bad.map((a) => a.src)).toEqual(['a', 'b', 'f'])
  })
  it('noindex는 X-Robots-Tag 헤더도 잡는다, content가 앞인 메타도', () => {
    expect(pageFacts('<html></html>', { 'x-robots-tag': 'noindex, nofollow' }).noindex).toBe(true)
    expect(pageFacts('<meta content="noindex" name="googlebot">').noindex).toBe(true)
    expect(pageFacts('<meta name="description" content="noindex here">').noindex).toBe(false)
  })
  it('SVG 도식: <figure> 안 인라인 <svg> 또는 .svg 이미지만, <main> 밖 figure는 세지 않는다', () => {
    const f = pageFacts('<figure><svg/></figure><main><figure><svg viewBox="0 0 1 1"></svg></figure><figure><img src="/a.svg?v=1" alt="a"></figure><figure><img src="/b.png" alt="b"></figure></main>').figures
    expect(f.map((x) => x.svg)).toEqual([true, true, false])
  })
  it('sitemap·robots·lastmod', () => {
    expect(parseSitemap('<url><loc>https://a/x</loc><lastmod>2026-12-01</lastmod></url><url><loc> https://a/y </loc></url>')).toEqual([{ loc: 'https://a/x', lastmod: '2026-12-01' }, { loc: 'https://a/y', lastmod: null }])
    expect(robotsBlocksAll('User-agent: Bad\nDisallow: /\nUser-agent: *\nAllow: /')).toBe(false)
    expect(robotsBlocksAll('User-agent: *\nDisallow: /  # all')).toBe(true)
    const now = new Date('2026-12-04T00:00:00Z')
    expect([lastmodIssue(null, now), lastmodIssue('12/01/2026', now), lastmodIssue('2027-01-01', now), lastmodIssue('2026-12-03', now)]).toEqual(['missing', 'invalid', 'future', null])
  })
  it('이전 run 비교: <main> 바뀐 URL ≥5 또는 URL 증감이면 T 후보', () => {
    const rows = (h) => ['/a', '/b', '/c', '/d', '/e', '/f'].map((p) => ({ path: p, mainHash: h(p) }))
    const prev = { at: 'p', rows: rows(() => 'x') }
    expect(compareRuns(prev, { rows: rows((p) => (p === '/a' ? 'y' : 'x')) })).toMatchObject({ changed: ['/a'], tCandidate: false })
    expect(compareRuns(prev, { rows: rows((p) => (p === '/f' ? 'x' : 'y')) }).tCandidate).toBe(true)
    expect(compareRuns(prev, { rows: [...rows(() => 'x'), { path: '/g', mainHash: 'z' }] })).toMatchObject({ added: ['/g'], tCandidate: true })
  })
  it('evaluate는 check:thin과 같은 계산(thin.mjs analyze)을 쓴다 — Jaccard >0.35 FAIL', () => {
    const shared = lorem('s', 300)
    const pg = (p, body) => ({ url: `https://sandlab.app${p}`, loc: `https://sandlab.app${p}`, status: 200, headers: {}, html: `<link rel="canonical" href="https://sandlab.app${p}"><main><h1>x</h1>${body}</main>` })
    const r = evaluate({ sitemap: { status: 200, entries: [{ loc: 'https://sandlab.app', lastmod: null }] }, robots: { status: 200, text: '' }, pages: [pg('', lorem('h', 400)), pg('/play/2-1', `${shared} ${lorem('a', 20)}`), pg('/play/2-2', `${shared} ${lorem('b', 20)}`)] })
    expect(r.gate.join()).toMatch(/\/play\/2-1 ↔ \/play\/2-2: Jaccard/)
  })
})
