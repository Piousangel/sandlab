/**
 * 대리 판독 혼동 사후 코딩(#309, D-1209-08·10) — 두 코더 값 합치기·일치율·'오독 실패 ≥2/3 → PENDING' 계산.
 * 기준은 봉인본 `docs/qa/misread-coding-v1.md`가 정한다. 이 파일은 그 4·5절 계산만 옮긴다.
 * 하네스(`scripts/qa/blind`)·지시문 brief-v1·관문(`scripts/level-gate/lib.ts`)은 건드리지 않는다.
 */

export const CRITERIA_FILE = 'docs/qa/misread-coding-v1.md'
export const CRITERIA_VERSION = 'v1'

export const CODES = ['오독', '맞음', '판단 불가'] as const
export type Code = (typeof CODES)[number]

export interface CodedSession {
  /** 대리 세션 이름(코더에게는 C1… 로 가렸던 것을 운영자가 되돌린 이름) */
  name: string
  /** 첫 시도 실패 대리인가 — 관문 '원인 일치' 분모와 같다(lib.ts inCauseDenominator, D-1203-10) */
  inDenominator: boolean
  coderA: Code
  coderB: Code
}

export type RuleHit = 'PENDING' | '해당 없음' | 'N/A'
export type ProxyVerdict = 'PASS' | 'FAIL' | 'PENDING'

export interface MisreadResult {
  /** 분모 = 첫 시도 실패 대리 수 */
  d: number
  /** 분모 안 '오독' */
  misread: number
  /** 분모 안 '판단 불가'(코더 불일치 포함) — 오독 쪽으로 센다(기준표 5절) */
  unsure: number
  /** 코더 일치 n/m(m = 코딩한 세션 전체) */
  agree: number
  m: number
  hit: RuleHit
  /** 세션별 합친 값과 판독/풀이 표기(D-1209-10) */
  merged: { name: string; inDenominator: boolean; code: Code; split: '판독(화면)' | '풀이(퍼즐)' | '판단 불가' }[]
}

const isCode = (v: unknown): v is Code => typeof v === 'string' && (CODES as readonly string[]).includes(v)

/** 기준표 4절: 같으면 그 값, 다르면 판단 불가(다시 정하지 않는다). */
export function mergeCodes(a: Code, b: Code): Code {
  return a === b ? a : '판단 불가'
}

/** 기준표 5절: PENDING ⇔ d ≥ 1 이고 3·(a+u) ≥ 2·d. d = 0이면 N/A. */
export function ruleHit(d: number, misread: number, unsure: number): RuleHit {
  if (d === 0) return 'N/A'
  return 3 * (misread + unsure) >= 2 * d ? 'PENDING' : '해당 없음'
}

export function misreadRule(sessions: readonly CodedSession[]): MisreadResult {
  const names = new Set<string>()
  for (const s of sessions) {
    if (!isCode(s.coderA) || !isCode(s.coderB)) throw new Error(`${s.name}: 코딩 값은 ${CODES.join('·')} 셋 중 하나다(받은 값: ${String(s.coderA)}, ${String(s.coderB)})`)
    if (typeof s.inDenominator !== 'boolean') throw new Error(`${s.name}: inDenominator(첫 시도 실패 여부)가 없다`)
    if (names.has(s.name)) throw new Error(`${s.name}: 세션 이름이 겹친다`)
    names.add(s.name)
  }
  const merged = sessions.map((s) => {
    const code = mergeCodes(s.coderA, s.coderB)
    const split = code === '오독' ? '판독(화면)' as const : code === '맞음' ? '풀이(퍼즐)' as const : '판단 불가' as const
    return { name: s.name, inDenominator: s.inDenominator, code, split }
  })
  const den = merged.filter((s) => s.inDenominator)
  const misread = den.filter((s) => s.code === '오독').length
  const unsure = den.filter((s) => s.code === '판단 불가').length
  return {
    d: den.length,
    misread,
    unsure,
    agree: sessions.filter((s) => s.coderA === s.coderB).length,
    m: sessions.length,
    hit: ruleHit(den.length, misread, unsure),
    merged,
  }
}

/** 대리 행 판정에 규칙을 얹는다. PASS만 PENDING으로 바뀐다. 소급(baseline: 2-8·2-9)은 판정 변경 0. */
export function applyRule(verdict: ProxyVerdict, hit: RuleHit, baseline: boolean): ProxyVerdict {
  if (baseline) return verdict
  return hit === 'PENDING' && verdict === 'PASS' ? 'PENDING' : verdict
}

/** 대리 기록에 붙이는 INFO 줄 — 숫자만, 판 내용은 넣지 않는다. */
export function infoLine(r: MisreadResult, criteriaSha256: string): string {
  return `INFO 판독 혼동(#309 ${CRITERIA_VERSION}): 오독 ${r.misread}/${r.d} · 판단 불가 ${r.unsure}/${r.d} · 규칙 ${r.hit} · 코더 일치 ${r.agree}/${r.m} · 기준표 sha256 ${criteriaSha256.slice(0, 12)}`
}
