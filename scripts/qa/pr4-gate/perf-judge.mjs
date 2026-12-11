/**
 * pr4-gate 성능 판정 순수 함수(#356 2부, D-1210-08) — 브라우저 없이 vitest로 잰다(perf-judge.test.ts). 측정은 perf.mjs.
 *
 * 관문(#316 본문 '기계 관문'):
 *  - lighthouse /play/1-3 390(mobile)·1366(desktop) 각 runs회 **중앙값**: LCP(B) − LCP(A) ≤ +100ms (main 대비 +0.1s)
 *  - 같은 회차 CLS(B) 중앙값 ≤ 0.05 (대체 글꼴 size-adjust)
 *  - 준비 뒤 2초 layout-shift 합(390·900·1366) 중앙값(B) ≤ 0.05 — lighthouse CLS가 못 보는 '준비 뒤' 구간(서체 교체·HUD 늦은 칸)
 * A = 기준(main), B = 후보(PR). 절대 LCP가 아니라 같은 회차의 **차이**로 본다 — 컨테이너·노트북마다 절대값이 2배씩 다르다.
 *
 * 오답 검사(테스트가 빨강이어야 하는 변형): PR4_PERF_MUTANT=
 *   mean → 중앙값 대신 평균(튀는 회차 하나에 흔들림) · abs → Δ 대신 B 절대 LCP ≤ 2.5s · clsA → CLS를 B가 아니라 A에서 읽음
 *   PR4_PERF_MUTANT=abs pnpm vitest run scripts/qa/pr4-gate/perf-judge.test.ts   # FAIL이어야 정상
 */
const MUTANT = process.env.PR4_PERF_MUTANT ?? ''
export const PERF_LIMITS = { dLcp: 100, cls: 0.05, shift: 0.05 }
export const LH_VIEWS = ['390', '1366']
export const SHIFT_VIEWS = ['390', '900', '1366']

export function median(xs) {
  if (!xs.length) return NaN
  if (MUTANT === 'mean') return xs.reduce((s, x) => s + x, 0) / xs.length
  const s = [...xs].sort((p, q) => p - q)
  return s[Math.floor(s.length / 2)]
}
const r3 = (x) => Math.round(x * 1000) / 1000

function sameOddRuns(view, a, b) {
  if (a.length !== b.length || a.length < 1 || a.length % 2 === 0)
    throw new Error(`${view}: 두 쪽 회차 수가 같은 홀수여야 한다(A ${a.length} · B ${b.length}) — 짝수면 중앙값이 한쪽으로 치우친다`)
}

/** m = { lighthouse: [{ view, a: [{ lcp, cls }], b: [...] }], shift: [{ view, a: [합], b: [합] }] } → { lighthouse, shift, checks, pass } */
export function judgePerf(m, limits = PERF_LIMITS) {
  const checks = []
  const lighthouse = (m.lighthouse ?? []).map(({ view, a, b }) => {
    sameOddRuns(`lighthouse ${view}`, a, b)
    const lcpA = median(a.map((x) => x.lcp))
    const lcpB = median(b.map((x) => x.lcp))
    const clsA = r3(median(a.map((x) => x.cls)))
    const clsB = r3(median(b.map((x) => x.cls)))
    const dLcp = Math.round(lcpB - lcpA)
    const lcpOk = MUTANT === 'abs' ? lcpB <= 2500 : dLcp <= limits.dLcp
    const clsJudged = MUTANT === 'clsA' ? clsA : clsB
    checks.push({ k: 'dLcp', view, ok: lcpOk, text: `LCP Δ ${dLcp >= 0 ? '+' : ''}${dLcp}ms ≤ +${limits.dLcp}` })
    checks.push({ k: 'cls', view, ok: clsJudged <= limits.cls, text: `CLS ${clsB} ≤ ${limits.cls}` })
    return { view, lcpA: Math.round(lcpA), lcpB: Math.round(lcpB), dLcp, clsA, clsB, runsA: a, runsB: b }
  })
  const shift = (m.shift ?? []).map(({ view, a, b }) => {
    sameOddRuns(`shift ${view}`, a, b)
    const sA = r3(median(a))
    const sB = r3(median(b))
    checks.push({ k: 'shift', view, ok: sB <= limits.shift, text: `준비 뒤 2초 shift ${sB} ≤ ${limits.shift}` })
    return { view, a: sA, b: sB, d: r3(sB - sA), runsA: a, runsB: b }
  })
  if (!checks.length) throw new Error('잰 값이 없다 — 성능 판정은 lighthouse·shift 중 하나 이상이 있어야 한다')
  return { limits, lighthouse, shift, checks, pass: checks.every((c) => c.ok) }
}

export function renderPerfMd(d, { path = '/play/1-3', runs = 3, note = '' } = {}) {
  const lines = [`**pr4-gate 성능** — ${d.pass ? 'PASS' : 'FAIL'} · \`${path}\` · 회차 ${runs} 중앙값 · A/B 번갈아${note ? ` · ${note}` : ''}`]
  if (d.lighthouse.length) {
    lines.push('', '| lighthouse | LCP A→B (Δ) | CLS A→B | 판정 |', '|---|---|---|---|')
    for (const r of d.lighthouse) {
      const ok = d.checks.filter((c) => c.view === r.view && (c.k === 'dLcp' || c.k === 'cls')).every((c) => c.ok)
      lines.push(`| ${r.view} | ${r.lcpA}→${r.lcpB}ms (${r.dLcp >= 0 ? '+' : ''}${r.dLcp}) | ${r.clsA}→${r.clsB} | ${ok ? 'PASS' : 'FAIL'} |`)
    }
  }
  if (d.shift.length) {
    lines.push('', '| 준비 뒤 2초 layout-shift | A | B (Δ) | 판정 |', '|---|---|---|---|')
    for (const r of d.shift) lines.push(`| ${r.view} | ${r.a} | ${r.b} (${r.d >= 0 ? '+' : ''}${r.d}) | ${r.b <= d.limits.shift ? 'PASS' : 'FAIL'} |`)
  }
  const bad = d.checks.filter((c) => !c.ok)
  if (bad.length) lines.push('', `어긴 것: ${bad.map((c) => `${c.view} ${c.text}`).join(' · ')}`)
  return lines.join('\n')
}
