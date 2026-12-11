/**
 * 봉인 사전·사후 기계 판정(#395, D-1211-04) — `pnpm level:gate seal-check`의 순수 함수.
 *
 * '처음 재기 전'의 경계는 첫 M2가 아니라 종이 ①② salt 실행(`causes --variants`)이다: 그 명령이 변형의 `c1` 메타를 읽고
 * 후보 줄에 정의 지문 c1def와 `.at`을 남긴다(gate.mts causesSweep, lib.ts sweepPrint·candidateJsonl).
 *
 * 판정(변형마다):
 *   - 사전 = 봉인 댓글 created_at = updated_at(편집 0) 그리고 created_at < 그 c1def 후보 줄의 첫 `.at`
 *            그리고 created_at < 첫 대리 `startedAt`(--sessions를 줬을 때). 측정 기록이 없으면 그 조건은 참이다.
 *   - 아니면 사후. 같은 시각은 사후다('앞서야' 사전).
 *   - c1def가 없는 줄(m2 후보 줄·--fail-visual 후보 줄·summary·판정 행)은 C1 정의를 읽지 않은 실행이라 세지 않는다.
 *     다른 c1def(같은 지형 key라도)의 줄도 세지 않는다 — 다른 정의다.
 * 출력은 변형 번호(#1·#2…)·c1def·시각·판정만 — 판·변형 이름·함정·좌표·c1 내용은 싣지 않는다(#339 위생).
 * exit: 전부 사전 0 · 사후가 하나라도 1 · 입력 오류 2.
 */
import type { LevelDef } from '../../src/lib/spill/level/define'
import { sweepPrint } from './lib'

export interface SealPrint {
  /** 변형 번호 #1·#2… (파일 순서) */
  label: string
  c1def: string
}
export interface SealInput {
  prints: readonly SealPrint[]
  /** 봉인 댓글 created_at(ISO) */
  sealAt: string
  /** 봉인 댓글 updated_at(ISO) */
  updatedAt: string
  /** --jsonl 파일들의 줄(parseJsonlText) */
  lines: readonly Record<string, unknown>[]
  /** 대리 기록(record.json)들의 startedAt */
  sessions: readonly string[]
}
export interface SealRow {
  label: string
  c1def: string
  /** 그 c1def 후보 줄의 첫 `.at`(없으면 null) */
  firstAt: string | null
  /** 첫 대리 startedAt(없으면 null) — 변형 공통 */
  firstSession: string | null
  verdict: '사전' | '사후'
  why: string
}
export interface SealResult {
  sealAt: string
  updatedAt: string
  edited: boolean
  rows: SealRow[]
  /** c1def가 없어 세지 않은 후보 줄 수(m2 등) */
  skipped: number
  exit: 0 | 1 | 2
  error?: string
}

/** 변형마다 c1def — causes --variants가 jsonl에 남기는 값과 같다(sweepPrint(decoys, c1)) */
export function sealPrints(variants: readonly (LevelDef & { c1?: number | readonly unknown[] })[]): SealPrint[] {
  return variants.map((v, i) => ({ label: `#${i + 1}`, c1def: sweepPrint(v, v.c1) }))
}

/** jsonl 텍스트 → 줄 객체. 빈 줄은 건너뛰고, 깨진 줄은 줄 번호와 함께 던진다(입력 오류) */
export function parseJsonlText(text: string, name = 'jsonl'): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  text.split('\n').forEach((l, i) => {
    if (!l.trim()) return
    try {
      const o = JSON.parse(l) as unknown
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('객체가 아니다')
      out.push(o as Record<string, unknown>)
    } catch (e) {
      throw new Error(`${name} ${i + 1}번째 줄: JSON이 아니다 (${(e as Error).message})`)
    }
  })
  return out
}

/** ISO 시각 → ms. 날짜·시각이 모두 있는 꼴만 받는다(날짜만·자유 문장은 입력 오류) */
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/
export function isoMs(s: unknown): number | null {
  if (typeof s !== 'string' || !ISO.test(s)) return null
  const t = Date.parse(s)
  return Number.isFinite(t) ? t : null
}

/** 기록들의 startedAt 중 가장 이른 것(없으면 null). 시각이 아닌 값은 sealCheck가 입력 오류로 낸다 */
export function firstSessionAt(starts: readonly string[]): string | null {
  let best: string | null = null
  for (const s of starts) if (isoMs(s) !== null && (best === null || isoMs(s)! < isoMs(best)!)) best = s
  return best
}

export function sealCheck(inp: SealInput): SealResult {
  const fail = (error: string): SealResult => ({ sealAt: inp.sealAt, updatedAt: inp.updatedAt, edited: false, rows: [], skipped: 0, exit: 2, error })
  const seal = isoMs(inp.sealAt)
  const upd = isoMs(inp.updatedAt)
  if (seal === null) return fail(`--seal-at: ISO 시각이 아니다 (${JSON.stringify(inp.sealAt)})`)
  if (upd === null) return fail(`--updated-at: ISO 시각이 아니다 (${JSON.stringify(inp.updatedAt)})`)
  if (!inp.prints.length) return fail('변형이 0개다')
  const badSess = inp.sessions.find((s) => isoMs(s) === null)
  if (badSess !== undefined) return fail(`대리 기록 startedAt이 시각이 아니다 (${JSON.stringify(badSess)})`)

  const first = new Map<string, number>()
  let skipped = 0
  for (const l of inp.lines) {
    if (l.kind !== 'candidate') continue
    if (typeof l.c1def !== 'string') { skipped++; continue }
    const t = isoMs(l.at)
    if (t === null) return fail(`후보 줄 .at이 ISO 시각이 아니다 (${JSON.stringify(l.at)})`)
    const prev = first.get(l.c1def)
    if (prev === undefined || t < prev) first.set(l.c1def, t)
  }
  const edited = seal !== upd
  const sessAt = firstSessionAt(inp.sessions)
  const rows = inp.prints.map((p): SealRow => {
    const f = first.get(p.c1def)
    const firstAt = f === undefined ? null : new Date(f).toISOString()
    const why: string[] = []
    if (edited) why.push('댓글 편집됨')
    if (f !== undefined && !(seal < f)) why.push('첫 측정이 봉인 이전·같은 시각')
    if (sessAt !== null && !(seal < isoMs(sessAt)!)) why.push('첫 대리가 봉인 이전·같은 시각')
    return { label: p.label, c1def: p.c1def, firstAt, firstSession: sessAt, verdict: why.length ? '사후' : '사전', why: why.join(', ') || '—' }
  })
  return { sealAt: inp.sealAt, updatedAt: inp.updatedAt, edited, rows, skipped, exit: rows.some((r) => r.verdict === '사후') ? 1 : 0 }
}

/** 마크다운 표 — 번호·c1def·시각·판정만 */
export function renderSeal(r: SealResult): string {
  if (r.exit === 2) return `## 봉인 판정: **입력 오류** — ${r.error}`
  const all = r.rows.every((x) => x.verdict === '사전') ? '사전' : '사후'
  return [
    `## 봉인 판정: **${all}** (봉인 created_at ${r.sealAt} · updated_at ${r.updatedAt}${r.edited ? ' — 편집됨' : ''})`,
    '',
    '| 변형 | c1def | 첫 측정 .at | 첫 대리 startedAt | 판정 | 사유 |',
    '|---|---|---|---|---|---|',
    ...r.rows.map((x) => `| ${x.label} | \`${x.c1def}\` | ${x.firstAt ?? '—'} | ${x.firstSession ?? '—'} | ${x.verdict} | ${x.why} |`),
    '',
    `<sub>c1def 없는 후보 줄(m2·--fail-visual) ${r.skipped}개는 C1 정의를 읽지 않은 실행이라 세지 않았다.</sub>`,
  ].join('\n')
}
