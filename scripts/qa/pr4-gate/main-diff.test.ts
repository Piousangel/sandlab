// pr4-gate `<main>` 해시 diff(#356, D-1210-08) — 기대값을 먼저 정한 테스트. 픽스처는 합성 HTML만 쓴다(레벨 문장 0).
// 오답 검사: PR4_GATE_MUTANT=count|bag|raw|none 으로 판정을 바꾸면 이 파일이 빨강이어야 한다(main-diff.mjs 머리말).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mainHash as liveHash } from '../../check-live.mjs'
import { mainText, words } from '../../checks/thin.mjs'
import { diffMain, loadBuild, pageFacts } from './main-diff.mjs'

const S1 = 'The quick brown fox jumps over the lazy dog near the river bank.'
const S2 = 'A small red boat drifts slowly across the calm grey lake today.'
const S3 = 'Seven tall pine trees stand in a row behind the old stone wall.'

interface Opt { mainAttr?: string; pAttr?: string; title?: string; nav?: string; inMain?: string; sep?: string }
/** 합성 쪽 하나 — `<main>` 안에 h1과 문단들 */
function html(paras: string[], o: Opt = {}) {
  const ps = paras.map((p) => `<p${o.pAttr ?? ''}>${p}</p>`).join(o.sep ?? '')
  return `<!doctype html><html><head><title>${o.title ?? 'Fixture'}</title></head><body><nav>${o.nav ?? 'Home'}</nav>` +
    `<main${o.mainAttr ?? ''}><h1>Fixture page</h1>${ps}${o.inMain ?? ''}</main><footer>f</footer></body></html>`
}
const site = (a: string) => [
  { path: '/', html: html([S1, S2, S3]) },
  { path: '/x', html: a },
  { path: '/y', html: html([S3, S2]) },
]
const base = html([S1, S2, S3])
const nWords = (h: string) => words(mainText(h)).length

describe('pr4-gate <main> 해시 diff (#356)', () => {
  it('같은 빌드를 두 번 비교하면 changed 0·PASS', () => {
    const d = diffMain(site(base), site(base))
    expect(d.changed).toEqual([])
    expect(d.added).toEqual([])
    expect(d.removed).toEqual([])
    expect(d.same).toBe(3)
    expect(d.pass).toBe(true)
  })

  it('문장 1글자만 바뀜(단어 수 같음) → changed 1·FAIL — check:thin 단어 수로는 못 잡는 경우', () => {
    const b = html([S1.replace('lazy dog', 'lazy dot'), S2, S3])
    expect(nWords(b)).toBe(nWords(base)) // thin이 보는 값은 그대로다
    const d = diffMain(site(base), site(b))
    expect(d.changed.map((c: { path: string }) => c.path)).toEqual(['/x'])
    expect(d.changed[0].dWords).toBe(0)
    expect(d.changed[0].jaccard).toBeLessThan(1)
    expect(d.pass).toBe(false)
  })

  it('문단 순서만 바뀜(같은 단어 집합) → changed 1·FAIL', () => {
    const b = html([S3, S1, S2])
    expect([...words(mainText(b))].sort()).toEqual([...words(mainText(base))].sort())
    const d = diffMain(site(base), site(b))
    expect(d.changed.map((c: { path: string }) => c.path)).toEqual(['/x'])
    expect(d.changed[0].dWords).toBe(0)
    expect(d.pass).toBe(false)
  })

  it('무관한 속성만 바뀜(class·id·data-*·style·태그 사이 공백) → changed 0·PASS', () => {
    const b = html([S1, S2, S3], { mainAttr: ' id="m" class="sl-main wide" data-ready="1"', pAttr: ' class="lede" style="color:red" data-k="2"', sep: '\n  ' })
    expect(b).not.toBe(base)
    expect(diffMain(site(base), site(b))).toMatchObject({ changed: [], pass: true })
  })

  it('`<main>` 밖(title·nav·footer)과 `<main>` 안 script만 바뀜 → changed 0', () => {
    const b = html([S1, S2, S3], { title: 'Other title', nav: 'Home · Learn', inMain: '<script>window.__x = 1</script>' })
    expect(diffMain(site(base), site(b)).changed).toEqual([])
  })

  it('문장 하나 추가 → changed 1, 단어 수 차가 양수', () => {
    const d = diffMain(site(base), site(html([S1, S2, S3, 'One more line.'])))
    expect(d.changed).toHaveLength(1)
    expect(d.changed[0].dWords).toBe(3)
    expect(d.summary.maxAbsDWords).toBe(3)
  })

  it('생긴 URL·없어진 URL은 added·removed로 따로 내고 FAIL', () => {
    const a = site(base)
    const b = [...site(base).filter((p) => p.path !== '/y'), { path: '/z', html: html([S2]) }]
    const d = diffMain(a, b)
    expect(d.changed).toEqual([])
    expect(d.added).toEqual(['/z'])
    expect(d.removed).toEqual(['/y'])
    expect(d.pass).toBe(false)
  })

  it('해시는 check:live mainHash와 같다 — 오늘 0이면 다음 날 check:live compareRuns도 0', () => {
    for (const h of [base, html([S3, S1, S2]), html([S1.replace('dog', 'dot'), S2, S3])]) expect(pageFacts(h).hash).toBe(liveHash(h))
  })

  it('빌드 폴더(sitemap.xml + HTML)를 읽고, sitemap에 있는데 HTML이 없으면 missing·FAIL', () => {
    const mk = (pages: Record<string, string>, extra: string[] = []) => {
      const dir = mkdtempSync(join(tmpdir(), 'pr4-gate-'))
      const locs = [...Object.keys(pages), ...extra].map((p) => `<url><loc>https://example.test${p === '/' ? '' : p}</loc></url>`).join('')
      writeFileSync(join(dir, 'sitemap.xml'), `<?xml version="1.0"?><urlset>${locs}</urlset>`)
      for (const [p, h] of Object.entries(pages)) {
        const f = join(dir, p === '/' ? 'index.html' : `${p.slice(1)}.html`)
        mkdirSync(join(f, '..'), { recursive: true })
        writeFileSync(f, h)
      }
      return dir
    }
    const A = mk({ '/': base, '/play/a': html([S1]) })
    const same = diffMain(loadBuild(A), loadBuild(mk({ '/': base, '/play/a': html([S1]) })))
    expect(same).toMatchObject({ same: 2, changed: [], pass: true })
    const miss = diffMain(loadBuild(A), loadBuild(mk({ '/': base }, ['/play/a'])))
    expect(miss.missing).toEqual([{ path: '/play/a', side: 'b' }])
    expect(miss.pass).toBe(false)
  })
})
