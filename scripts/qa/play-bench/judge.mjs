/** play-bench 판정 순수 함수(카드 #338, D-1210-01) — 브라우저 없이 vitest로 잰다(judge.test.ts). */
export const LIMITS = { dP95: 1, p95: 17.5, dOcc: 3, long: 0 }
/** 기준(A) 점유율이 이 값 이상이면 기계가 포화 — 차이를 잴 수 없으니 판정 무효(리눅스 swiftshader·CPU 4배에서 90~99%가 나왔다) */
export const SATURATED_OCC = 85
export const JUDGED = new Set(['run', 'clear'])
const med = (xs) => {
  const s = [...xs].sort((p, q) => p - q)
  return s.length ? s[Math.floor(s.length / 2)] : NaN
}
const spread = (xs) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 0)
export const r1 = (x) => Math.round(x * 10) / 10

/** 한 장면의 원값 → 요약 */
export function frameStats(times) {
  const d = times.slice(1).map((t, k) => t - times[k]).sort((p, q) => p - q)
  if (!d.length) return { frames: 0, fps: 0, p95: NaN, long: 0 }
  return {
    frames: d.length,
    fps: r1((d.length / (times.at(-1) - times[0])) * 1000),
    p95: r1(d[Math.min(d.length - 1, Math.floor(d.length * 0.95))]),
    long: d.filter((x) => x > 50).length,
  }
}

/** 회차별 장면 값 [{p95, occ, long}] 두 쪽 → 판정. 순수 함수(테스트 대상) */
export function judge(a, b, limits = LIMITS) {
  const A = { p95: med(a.map((x) => x.p95)), occ: med(a.map((x) => x.occ)), long: a.reduce((s, x) => s + x.long, 0) }
  const B = { p95: med(b.map((x) => x.p95)), occ: med(b.map((x) => x.occ)), long: b.reduce((s, x) => s + x.long, 0) }
  const dP95 = r1(B.p95 - A.p95)
  const dOcc = r1(B.occ - A.occ)
  const checks = [
    { k: 'dP95', ok: dP95 <= limits.dP95, text: `p95 차 ${dP95 >= 0 ? '+' : ''}${dP95}ms ≤ +${limits.dP95}` },
    { k: 'p95', ok: B.p95 <= limits.p95, text: `p95 ${B.p95}ms ≤ ${limits.p95}` },
    { k: 'dOcc', ok: dOcc <= limits.dOcc, text: `점유율 차 ${dOcc >= 0 ? '+' : ''}${dOcc}%p ≤ +${limits.dOcc}` },
    { k: 'long', ok: B.long <= limits.long, text: `50ms+ ${B.long} = ${limits.long}` },
  ]
  return {
    A: { ...A, p95Spread: r1(spread(a.map((x) => x.p95))), occSpread: r1(spread(a.map((x) => x.occ))) },
    B: { ...B, p95Spread: r1(spread(b.map((x) => x.p95))), occSpread: r1(spread(b.map((x) => x.occ))) },
    dP95,
    dOcc,
    checks,
    saturated: A.occ >= SATURATED_OCC,
    pass: checks.every((c) => c.ok),
  }
}

/**
 * 전체 결과 → 라벨·JSON pass·exit. 판정 장면을 하나도 안 쟀으면 '참고만'(pass null, exit 3) — PASS로 새지 않는다.
 * 포화면 '무효'(pass null, exit 2), 아니면 PASS 0 / FAIL 1.
 * @param {{ judged: number, saturated: boolean, pass: boolean }} r
 */
export function benchOutcome({ judged, saturated, pass }) {
  if (!judged) return { label: '참고만', pass: null, exit: 3 }
  if (saturated) return { label: '무효', pass: null, exit: 2 }
  return pass ? { label: 'PASS', pass: true, exit: 0 } : { label: 'FAIL', pass: false, exit: 1 }
}
