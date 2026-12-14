/**
 * pr4-gate `<main>` 해시 diff(#356 1부, D-1210-08) — 두 빌드(out/)의 sitemap 전 URL에서 서버 HTML `<main>` 텍스트 해시를 비교한다.
 *
 * 왜: `check:thin --json`은 단어 수·상위 Jaccard 20쌍만 내서, 단어 수가 같고 문장만 바뀐 PR을 놓친다(PX 실측).
 * 그 변경은 다음 날 check:live `compareRuns`가 해시로 잡고 T를 다시 시작시킨다. 그래서 머지 전에 같은 해시로 본다.
 * 해시는 check:live `mainHash`를 그대로 쓴다(thin.mjs `mainText` → sha256 앞 16자) — 여기서 0이면 다음 날 check:live도 0이다.
 *
 * 무엇이 '바뀜'인가(mainText 정의를 따른다)
 *  - 바뀜: `<main>` 안 읽히는 글자 1글자라도, 문장·문단 순서
 *  - 안 바뀜: 태그 속성(class·id·data-*·style·aria-* 등), 태그 사이 공백 양, `<main>` 밖(head·nav·footer), `<main>` 안 script·style·template
 * PASS = changed·added·removed·missing 모두 0(D-1210-08 '`<main>` 해시 diff는 0').
 *
 * 오답 검사(테스트가 빨강이어야 하는 변형): PR4_GATE_MUTANT=
 *   count → 단어 수만 비교(check:thin과 같은 눈) · bag → 단어를 정렬해 비교(순서 무시) · raw → 태그·속성째 비교 · none → 늘 같다고 판정
 *   PR4_GATE_MUTANT=count pnpm vitest run scripts/qa/pr4-gate   # FAIL이어야 정상
 */
import { createHash } from 'node:crypto'
import { mainHash } from '../../check-live.mjs'
import { countTag, jaccard, loadPages, mainText, shingles, words } from '../../checks/thin.mjs'

const MUTANT = process.env.PR4_GATE_MUTANT ?? ''
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)

/** 오답 검사용 지문 — 정상 판정(MUTANT 없음)은 check:live mainHash */
function fingerprint(html, ws) {
  if (MUTANT === 'count') return String(ws.length)
  if (MUTANT === 'bag') return sha([...ws].sort().join(' '))
  if (MUTANT === 'raw') {
    const noCode = html.replace(/<script[\s\S]*?<\/script>/gi, ' ')
    return sha(countTag(noCode, 'main') === 1 ? (noCode.match(/<main(?=[\s>])[^>]*>[\s\S]*<\/main>/i)?.[0] ?? '') : noCode)
  }
  if (MUTANT === 'none') return '-'
  return mainHash(html)
}

/** 쪽 하나의 `<main>` 사실: 해시·단어 수·단어 목록 */
export function pageFacts(html) {
  const ws = words(mainText(html))
  return { hash: fingerprint(html, ws), words: ws.length, ws }
}

const round3 = (x) => Math.round(x * 1000) / 1000

/**
 * pagesA(기준 빌드)·pagesB(PR 빌드): [{ path, html }] (html이 null이면 sitemap에는 있는데 빌드에 없음)
 * → { total, same, changed: [{ path, hashA, hashB, wordsA, wordsB, dWords, jaccard }], added, removed, missing: [{ path, side }], summary, pass }
 * jaccard = 두 쪽 `<main>` 5-단어 shingle Jaccard(1이면 단어 배열이 같다 — 1글자·순서 변경은 1 미만).
 */
export function diffMain(pagesA, pagesB) {
  const A = new Map(pagesA.map((p) => [p.path, p.html]))
  const B = new Map(pagesB.map((p) => [p.path, p.html]))
  const changed = []
  const missing = []
  let same = 0
  for (const [path, ha] of A) {
    if (!B.has(path)) continue
    const hb = B.get(path)
    if (ha == null || hb == null) {
      if (ha == null) missing.push({ path, side: 'a' })
      if (hb == null) missing.push({ path, side: 'b' })
      continue
    }
    const a = pageFacts(ha)
    const b = pageFacts(hb)
    if (a.hash === b.hash) {
      same++
      continue
    }
    changed.push({ path, hashA: a.hash, hashB: b.hash, wordsA: a.words, wordsB: b.words, dWords: b.words - a.words, jaccard: round3(jaccard(shingles(a.ws), shingles(b.ws))) })
  }
  const added = [...B.keys()].filter((k) => !A.has(k)).sort()
  const removed = [...A.keys()].filter((k) => !B.has(k)).sort()
  changed.sort((x, y) => (x.path < y.path ? -1 : 1))
  const js = changed.map((c) => c.jaccard)
  const summary = {
    changed: changed.length,
    added: added.length,
    removed: removed.length,
    missing: missing.length,
    jaccardMin: js.length ? Math.min(...js) : null,
    jaccardMax: js.length ? Math.max(...js) : null,
    maxAbsDWords: changed.reduce((m, c) => Math.max(m, Math.abs(c.dWords)), 0),
  }
  const pass = !changed.length && !added.length && !removed.length && !missing.length
  return { total: new Set([...A.keys(), ...B.keys()]).size, same, changed, added, removed, missing, summary, pass }
}

/** 빌드 폴더(out/) → [{ path, html }] — check:thin과 같은 sitemap→HTML 대응 */
export const loadBuild = (dir) => loadPages(dir)
