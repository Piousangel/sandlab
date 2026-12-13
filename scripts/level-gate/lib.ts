/**
 * 레벨 관문(#257, D-1203-12) — 판정·표 만들기 순수 함수. 시뮬·빌드·브라우저를 돌리지 않으므로 vitest unit에서 돈다.
 * 실행은 gate.mts. 기준 수치는 새로 만들지 않는다: 솔버 = src/lib/spill/difficulty/rules.ts(judge.ts 그대로),
 * 콘텐츠 = scripts/checks/thin.mjs(LIMITS·단어·shingle·Jaccard 그대로), 대리 = D-1203-12 (b)·D-1203-10 분모.
 */
import { createHash } from 'node:crypto'
import { judgeLevel, judgeShares, type LevelMetrics } from '../../src/lib/spill/difficulty/judge'
import { LEGACY_INTRO, TIERS, type Tier } from '../../src/lib/spill/difficulty/rules'
import type { LevelDef } from '../../src/lib/spill/level/define'
import { fnv1a32, normalizeJson } from '../../src/lib/spill/level/hash'
import type { LevelNote } from '../../src/content/level-notes'
import type { CheckRow } from '../qa/blind/record'
import { LIMITS, isLevelPage, jaccard, mainText, shingles, words } from '../checks/thin.mjs'
import { PRINT_LEN, SWEEP_SALTS, c1Pass, causePass, modeNeed } from './tally.mjs'

/** WARN = 경고만(판정·exit 불변, D-1203-14 첫 프레임 시각) */
export type Verdict = 'PASS' | 'FAIL' | 'INFO' | 'PENDING' | 'N/A' | 'WARN'
export interface GateRow {
  layer: string
  item: string
  need: string
  got: string
  verdict: Verdict
}

/** D-1203-12 (a): '머리 쓰는 판'은 mid 이상. 선언 등급이 더 높으면 그 등급으로 본다. */
export function gateTier(declared: Tier, as?: Tier): Tier {
  if (as) return as
  return TIERS.indexOf(declared) >= TIERS.indexOf('mid') ? declared : 'mid'
}

const pct = (n: number, d: number) => (d ? `${((n / d) * 100).toFixed(1)}%` : '—')

/**
 * (a) 솔버 — `pnpm spill:difficulty <id> --as <tier>`와 같은 판정(legacy 면제 없이 새 판 기준) + 판 묶음 decoy 비율 + knower 실측.
 * others: 같은 리포트의 다른 판(판 묶음 decoy 비율 계산용).
 */
export function solverRows(m: LevelMetrics, tier: Tier, others: readonly LevelMetrics[], fresh: boolean): GateRow[] {
  const judged = { ...m, tier, legacy: false }
  const v = judgeLevel(judged)
  const rows: GateRow[] = []
  const L = `(a) 솔버 ${tier}`
  rows.push({ layer: L, item: 'difficulty.json 최신', need: 'lh·SIM_VERSION 일치(level-notes 수치 대조의 근거)', got: fresh ? `lh ${m.lh}` : `낡음/없음 — 이번 값은 새로 잰 것(pnpm spill:difficulty ${m.id} 후 커밋)`, verdict: fresh ? 'PASS' : 'FAIL' })
  for (const c of v.checks) rows.push({ layer: L, item: c.id, need: needOf(c.id, tier), got: c.detail, verdict: c.pass ? 'PASS' : 'FAIL' })
  // D-1203-12: 새 판은 knower 실측(null 금지) — judgeLevel이 mid 이상이면 이미 'not declared'로 FAIL을 낸다. intro로 볼 때도 막는다.
  if (!v.checks.some((c) => c.id === 'knower'))
    rows.push({ layer: L, item: 'knower', need: `실측(null 금지, D-1203-12)`, got: m.knower ? `${m.knower.clears}/${m.knower.n}` : 'null', verdict: m.knower && m.knower.n > 0 ? 'PASS' : 'FAIL' })
  const pool = [...others.filter((o) => o.id !== m.id && !o.legacy), judged]
  const share = judgeShares(pool).find((s) => s.tier === tier)
  if (share) rows.push({ layer: L, item: 'decoy 비율(판 묶음)', need: `이 판 포함 ${tier} 판 중 decoy 있는 판`, got: share.detail, verdict: share.pass ? 'PASS' : 'FAIL' })
  if (!m.decoys.length) rows.push({ layer: L, item: 'decoy 등록', need: '등록 decoy 첫 직관 수 실패(D-1203-12)', got: '등록 decoy 0개', verdict: tier === 'intro' ? 'INFO' : 'FAIL' })
  rows.push({ layer: L, item: 'M2 ≤2% (기록 지표)', need: '설계 목표, 관문 아님', got: `${m.random.clears}/${m.random.n} = ${pct(m.random.clears, m.random.n)}`, verdict: 'INFO' })
  return rows
}

function needOf(id: string, tier: Tier): string {
  return `rules.ts ${tier} · ${id}`
}

/** PR 본문용 수치 한 줄(par·M1·M2·M3·decoy·함정별 원인 코드·이웃·ablation·클러스터) */
export function numbersTable(m: LevelMetrics, causes: readonly CauseRun[] = []): string {
  const out = ['| par | M1 par−1 | M2 무작위 | M3 knower | decoy(등록·par 안 클리어) | 함정별 원인 코드(탭 없음/탭 0) | 이웃 1칸 | ablation | 클러스터 | 순서 | 3★ | sims |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
  const decoys = m.decoys.length ? m.decoys.map((d) => `${d.plan}: ${d.parClears}/${d.tried}${d.exhaustive ? '' : '(표본)'}`).join('<br>') : '—'
  out.push(`| ${m.par} | ${m.shorter.clears}/${m.shorter.tried}${m.shorter.exhaustive ? ' 전수' : ' 표본'} | ${m.random.clears}/${m.random.n} = ${pct(m.random.clears, m.random.n)}${m.random.exhaustive ? ' 전수' : ''} | ${m.knower ? `${m.knower.clears}/${m.knower.n} = ${pct(m.knower.clears, m.knower.n)}` : 'null'} | ${decoys} | ${decoyCauseCell(causes)} | ${m.neighbor.clears}/${m.neighbor.n} | ${m.ablation.clears}/${m.ablation.n} | ${m.clusters} | ${m.order} | ${m.threeStar ? 'Y' : 'N'} | ${m.sims} |`)
  return out.join('\n')
}

// ───────────── 등록 함정 원인 코드(#263, D-1203-14) ─────────────
/** 등록 함정 한 런(causes.ts decoyCauseRuns) */
export interface CauseRun {
  /** T1·T2…(등록 순서) 또는 참고 런 이름(무행동·탭만) */
  label: string
  plan: string
  /** 'none' = 탭 없음, '0' = 탭 가능한 문 전부 틱 0 */
  tap: 'none' | '0'
  /** 종류 수에 넣는가(등록 함정 런만) */
  counted: boolean
  cleared: boolean
  /** cause.ts FailCause(새 코드가 붙어도 스크립트를 고치지 않게 문자열로 받는다) */
  cause: string | null
  text: string | null
  /** 설치가 거절된 수(정의 오류) */
  illegal: number
}

/** 원인 코드 ≥2종 FAIL 적용 시작 판(D-1203-14 엔지니어링 조건: 2-9부터, 기존 판 소급 없음) */
export const CAUSE_GATE_FROM = '2-9'
export const CAUSE_KINDS_MIN = 2

const worldNo = (id: string): [number, number] | null => {
  const m = /^(\d+)-(\d+)$/.exec(id)
  return m ? [Number(m[1]), Number(m[2])] : null
}
/** id가 2-9 이후인가. 'w-n' 꼴이 아니면(새 판·픽스처) 적용한다 */
export function causeGateApplies(id: string): boolean {
  const a = worldNo(id)
  const b = worldNo(CAUSE_GATE_FROM)!
  return !a || a[0] > b[0] || (a[0] === b[0] && a[1] >= b[1])
}

const runOut = (r: CauseRun) => (r.cleared ? '클리어' : (r.cause ?? '끝나지 않음'))
/** 수치 표 칸: T1 bad / bad-pool<br>T2 … */
export function decoyCauseCell(runs: readonly CauseRun[]): string {
  const byLabel = new Map<string, CauseRun[]>()
  for (const r of runs) if (r.counted) byLabel.set(r.label, [...(byLabel.get(r.label) ?? []), r])
  return byLabel.size ? [...byLabel].map(([l, rs]) => `${l} ${rs.map(runOut).join(' / ')}`).join('<br>') : '—'
}

/**
 * '등록 함정 원인 코드 종류 ≥2'(D-1203-14) — 등록 함정 × (탭 없음/탭 0) 실패 런의 원인 코드 종류.
 * 원인이 한 종류면 원인 일치(대리 발화 ↔ data-cause)가 거짓 양성으로 통과한다. 2-9부터 FAIL, 그 전 판은 INFO.
 */
export function causeRows(id: string, runs: readonly CauseRun[]): GateRow[] {
  const applies = causeGateApplies(id)
  const counted = runs.filter((r) => r.counted)
  const kinds = [...new Set(counted.filter((r) => !r.cleared && r.cause).map((r) => r.cause!))]
  const ok = kinds.length >= CAUSE_KINDS_MIN
  const per = counted.map((r) => `${r.label}${r.tap === '0' ? '+탭0' : ''} ${runOut(r)}`).join(', ')
  const ref = runs.filter((r) => !r.counted).map((r) => `${r.label} ${runOut(r)}`).join(', ')
  const illegal = counted.reduce((a, r) => a + r.illegal, 0)
  const rows: GateRow[] = [{
    layer: '(a) 함정 원인',
    item: '등록 함정 원인 코드 종류',
    need: `≥${CAUSE_KINDS_MIN}종 — 등록 함정 × (탭 없음/탭 0), cause.ts failCause (D-1203-14, ${CAUSE_GATE_FROM}부터 FAIL)`,
    got: `${kinds.length}종${kinds.length ? ` (${kinds.join('·')})` : ''}${counted.length ? ` — ${per}` : ' — 등록 함정 0개'}${ref ? ` · 참고 ${ref}` : ''}${applies ? '' : ` · ${CAUSE_GATE_FROM} 전 판: 기록만`}`,
    verdict: applies ? (ok ? 'PASS' : 'FAIL') : 'INFO',
  }]
  if (illegal) rows.push({ layer: '(a) 함정 원인', item: '함정 수 설치', need: '등록 함정의 첫 수가 놓인다', got: `거절 ${illegal}수`, verdict: applies ? 'FAIL' : 'INFO' })
  return rows
}

// ───────── 종이 탈락 ①② salt 스윕(#350, D-1210-06) — 새 후보 전용, 기존 causeRows 판정은 그대로 ─────────

/** salt 하나의 런(causes.ts sweepCauseRuns). c1 = 첫 직관 수 런(메타 없으면 null), c1Label = 그 런의 이름(T2·C1) */
export interface SaltCauseRuns {
  salt: number
  runs: CauseRun[]
  c1: CauseRun[] | null
  c1Label: string | null
}
/** jsonl 후보 줄 cause — salts: 잰 salt 수, pass: ≥2종인 salt 수, mode: 함정(런)마다 최빈 원인이 나온 salt 수의 최솟값 */
export interface CauseSweep { salts: number; pass: number; mode: number }
/** jsonl 후보 줄 c1 — fail: C1 런이 모두 실패한 salt 수, distinct: 그중 C1 원인이 다른 함정 원인과 겹치지 않은 salt 수 */
export interface C1Sweep { salts: number; fail: number; distinct: number }

const failCauses = (rs: readonly CauseRun[]) => new Set(rs.filter((r) => !r.cleared && r.cause).map((r) => r.cause!))
const runKey = (r: CauseRun) => `${r.label}${r.tap === '0' ? '+탭0' : ''}`

/** salt 하나에서 ①의 '≥2종' — causeRows와 같은 셈(등록 함정 × 탭, 실패 런의 원인 종류) + 설치 거절 0 */
export const saltKindsPass = (runs: readonly CauseRun[]) => {
  const counted = runs.filter((r) => r.counted)
  return failCauses(counted).size >= CAUSE_KINDS_MIN && counted.every((r) => r.illegal === 0)
}

/** 함정(런)마다 최빈 원인과 그 salt 수. 클리어·끝나지 않음은 어느 원인에도 세지 않는다 */
export function trapModes(per: readonly SaltCauseRuns[]): { key: string; cause: string | null; n: number }[] {
  const by = new Map<string, Map<string, number>>()
  for (const p of per)
    for (const r of p.runs.filter((x) => x.counted)) {
      const m = by.get(runKey(r)) ?? new Map<string, number>()
      if (!r.cleared && r.cause) m.set(r.cause, (m.get(r.cause) ?? 0) + 1)
      by.set(runKey(r), m)
    }
  return [...by].map(([key, m]) => {
    const top = [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    return { key, cause: top?.[0] ?? null, n: top?.[1] ?? 0 }
  })
}

export function causeSweep(per: readonly SaltCauseRuns[]): CauseSweep {
  const modes = trapModes(per)
  return { salts: per.length, pass: per.filter((p) => saltKindsPass(p.runs)).length, mode: modes.length ? Math.min(...modes.map((m) => m.n)) : 0 }
}

/** ②: salt마다 C1 런(탭 없음·탭 0)이 모두 실패(설치 거절 0)하고, 그 원인이 C1 아닌 등록 함정 런의 원인과 하나도 겹치지 않는가 */
export function c1Sweep(per: readonly SaltCauseRuns[]): C1Sweep | null {
  if (!per.length || per.some((p) => p.c1 === null)) return null
  let fail = 0
  let distinct = 0
  for (const p of per) {
    const c1 = p.c1!
    const failed = c1.length > 0 && c1.every((r) => !r.cleared && r.illegal === 0)
    if (!failed) continue
    fail++
    const mine = failCauses(c1)
    const others = failCauses(p.runs.filter((r) => r.counted && r.label !== p.c1Label))
    if (mine.size && [...mine].every((c) => !others.has(c))) distinct++
  }
  return { salts: per.length, fail, distinct }
}

/** 스윕 표 행(변형 하나) — ① 항상, ②는 C1 메타가 있을 때 판정·없으면 N/A. 판 이름·계획은 싣지 않는다(#339 위생) */
export function sweepRows(label: string, per: readonly SaltCauseRuns[]): GateRow[] {
  const cs = causeSweep(per)
  const need = modeNeed(cs.salts)
  const modes = trapModes(per).map((m) => `${m.key} ${m.cause ?? '원인 없음'} ${m.n}`).join(' · ')
  const short = cs.salts < SWEEP_SALTS ? ` · salt ${SWEEP_SALTS}개 미만` : ''
  const rows: GateRow[] = [{
    layer: '종이 ① 함정 원인',
    item: label,
    need: `≥${CAUSE_KINDS_MIN}종이 salt ${SWEEP_SALTS}/${SWEEP_SALTS} · 함정마다 최빈 원인 ≥${modeNeed(SWEEP_SALTS)}/${SWEEP_SALTS} (D-1210-06 ①)`,
    got: `≥${CAUSE_KINDS_MIN}종 PASS ${cs.pass}/${cs.salts} · 함정별 최빈 ${cs.mode}/${cs.salts} (기준 ${need})${modes ? ` — ${modes}` : ' — 등록 함정 0개'}${short}`,
    verdict: causePass(cs) ? 'PASS' : 'FAIL',
  }]
  const c1 = c1Sweep(per)
  rows.push(c1
    ? { layer: '종이 ② 첫 직관 수', item: label, need: `C1 decoy가 salt ${SWEEP_SALTS}/${SWEEP_SALTS} 실패 · 원인이 다른 함정과 다름 (D-1210-06 ②)`, got: `C1 실패 ${c1.fail}/${c1.salts} · 원인 상이 ${c1.distinct === c1.salts ? 'Y' : 'N'} (${c1.distinct}/${c1.salts})${c1.salts < SWEEP_SALTS ? ` · salt ${SWEEP_SALTS}개 미만` : ''}`, verdict: c1Pass(c1) ? 'PASS' : 'FAIL' }
    : { layer: '종이 ② 첫 직관 수', item: label, need: '변형 메타 c1(등록 함정 번호 또는 계획)', got: 'C1 메타 없음', verdict: 'N/A' })
  return rows
}

/** level-notes.test.ts '수치 문장 속 숫자' 대조와 같은 규칙 */
const nums = (s: string) => new Set((s.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((x) => x.replace(/,/g, '')))
function expectedNums(stat: string, m: LevelMetrics): number[] {
  switch (stat) {
    case 'random': return [m.random.n, m.random.clears]
    case 'neighbor': return [m.neighbor.n, m.neighbor.clears]
    case 'shorter': return [m.shorter.tried, m.shorter.clears]
    case 'ablation': return [m.ablation.n, m.ablation.clears]
    case 'clusters': return [m.clusters]
    default: return []
  }
}
const wc = (s: string) => s.split(/\s+/).filter(Boolean).length

/**
 * 콘텐츠 — 판 고유 Notes(D-1203-12 2-9부터: 함정 첫 수·솔버 수치·첫 실패 설명). 빌드 없이 LEVEL_NOTES를 본다.
 * designRequired: level-notes.test.ts DESIGN_REQUIRED(여기 있어야 vitest가 매 PR 지킨다).
 */
export function notesRows(id: string, notes: Record<string, LevelNote>, m: LevelMetrics | null, designRequired: readonly string[]): GateRow[] {
  const L = '콘텐츠 Notes'
  const n = notes[id]
  if (!n) return [{ layer: L, item: '노트', need: 'LEVEL_NOTES에 항목', got: '없음', verdict: 'FAIL' }]
  const rows: GateRow[] = []
  const d = n.design
  rows.push({ layer: L, item: '설계 노트(design)', need: '함정 첫 수·첫 실패 자리·원리 각 ≥15단어, 수치 3종', got: d ? `trap ${wc(d.trap)} · failSite ${wc(d.failSite)} · rule ${wc(d.rule)}단어 · 수치 ${new Set(d.numbers.map((x) => x.stat)).size}종` : '없음', verdict: d && [d.trap, d.failSite, d.rule].every((t) => wc(t) >= 15) && new Set(d.numbers.map((x) => x.stat)).size === 3 && d.numbers.length === 3 ? 'PASS' : 'FAIL' })
  if (d && m) {
    const miss: string[] = []
    for (const { stat, text } of d.numbers) for (const v of expectedNums(stat, m)) if (!nums(text).has(String(v))) miss.push(`${stat} ${v}`)
    rows.push({ layer: L, item: 'Notes 수치 = difficulty', need: '문장 속 숫자가 리포트와 같다', got: miss.length ? `없음: ${miss.join(', ')}` : '일치', verdict: miss.length ? 'FAIL' : 'PASS' })
  }
  // 고유: 이 판의 문장이 다른 판 노트와 같으면 틀 문장
  const mine = [n.setup, n.principle, ...n.stuck, ...(d ? [d.trap, d.failSite, d.rule, ...d.numbers.map((x) => x.text)] : [])]
  const dup: string[] = []
  for (const [other, o] of Object.entries(notes)) {
    if (other === id) continue
    const theirs = new Set([o.setup, o.principle, ...o.stuck, ...(o.design ? [o.design.trap, o.design.failSite, o.design.rule, ...o.design.numbers.map((x) => x.text)] : [])])
    for (const t of mine) if (theirs.has(t)) dup.push(`${other}: "${t.slice(0, 40)}…"`)
  }
  rows.push({ layer: L, item: '고유 문장', need: '다른 판 노트와 같은 문장 0', got: dup.length ? dup.join('; ') : '0', verdict: dup.length ? 'FAIL' : 'PASS' })
  rows.push({ layer: L, item: 'DESIGN_REQUIRED 등록', need: 'level-notes.test.ts가 매 PR 지킨다', got: designRequired.includes(id) ? '있음' : '없음', verdict: designRequired.includes(id) ? 'PASS' : 'FAIL' })
  return rows
}

/**
 * 콘텐츠 — 빌드 HTML(`<main>` 단어 수·이웃 판 Jaccard). 셈은 check:thin과 같은 함수.
 * pages: 레벨 화면(/play/<id>)들의 HTML. minWords: D-1203-12 ≥320.
 */
export function pageRows(id: string, pages: readonly { path: string; html: string | null }[], buildNote: string, minWords = LIMITS.w1Min): GateRow[] {
  const L = '콘텐츠 빌드'
  const me = pages.find((p) => p.path === `/play/${id}`)
  if (!me?.html) return [{ layer: L, item: '<main> 단어', need: `≥${minWords}`, got: `빌드에 /play/${id} 없음 (${buildNote})`, verdict: 'FAIL' }]
  const ws = words(mainText(me.html))
  const sh = shingles(ws, LIMITS.shingle)
  const js = pages
    .filter((p) => p.path !== me.path && isLevelPage(p.path) && p.html)
    .map((p) => ({ path: p.path, j: jaccard(sh, shingles(words(mainText(p.html!)), LIMITS.shingle)) }))
    .sort((a, b) => b.j - a.j)
  const top = js[0]
  return [
    { layer: L, item: '<main> 단어', need: `≥${minWords} (D-1203-12)`, got: `${ws.length} (${buildNote})`, verdict: ws.length >= minWords ? 'PASS' : 'FAIL' },
    { layer: L, item: '이웃 Jaccard 최대', need: `≤${LIMITS.jaccardFail} (5-단어 shingle, check:thin)`, got: top ? `${top.j.toFixed(3)} ↔ ${top.path}; 다음 ${js.slice(1, 3).map((x) => `${x.j.toFixed(3)} ${x.path}`).join(', ')}` : '비교할 판 없음', verdict: !top || top.j <= LIMITS.jaccardFail ? 'PASS' : 'FAIL' },
  ]
}

/** 대리 한 세션 — check.mts의 CheckRow에서 목표 판 시도만, 기록 순서대로 */
export interface BlindSession {
  name: string
  rows: CheckRow[]
  /** 첫 실패 원인 일치(사람 판정, causes.json). null = 아직 */
  causeMatch: boolean | null
}

export const RUN_CAP = 8
export const targetRuns = (rows: readonly CheckRow[], id: string) => rows.filter((r) => r.level === id || r.level.startsWith(`${id}#`))
const okClear = (r: CheckRow) => r.status === 'OK' && !!r.screen?.cleared

/** 세션별 요약 — 첫 시도 클리어·8회 안 클리어·첫 실패 원인 코드 */
export function sessionSummary(s: BlindSession, id: string) {
  const runs = targetRuns(s.rows, id)
  const first = runs[0]
  const firstClear = !!first && okClear(first)
  const clearAt = runs.slice(0, RUN_CAP).findIndex(okClear)
  return {
    name: s.name,
    runs: runs.length,
    firstClear,
    clearedIn8: clearAt >= 0,
    clearAt: clearAt >= 0 ? clearAt + 1 : null,
    firstFailCause: first && !firstClear ? (first.integrity?.cause ?? first.rerun?.cause ?? null) : null,
    inCauseDenominator: !!first && !firstClear && first.status !== 'WATCHED' && first.status !== 'ABANDONED',
    bad: runs.filter((r) => r.status === 'MISMATCH' || r.status === 'NO-END').length,
    watched: runs.filter((r) => r.status === 'WATCHED').length,
    causeMatch: s.causeMatch,
  }
}

/** (b) 캡처 대리 3명 — D-1203-12: 첫 시도 클리어 ≤1/3 · 8회 안 클리어 ≥2/3 · 원인 일치 ≥2/3(분모: 첫 시도 실패 대리, D-1203-10) */
export function blindRows(sessions: readonly BlindSession[], id: string, want = 3): GateRow[] {
  const L = '(b) 대리'
  const s = sessions.map((x) => sessionSummary(x, id))
  const n = s.length
  const rows: GateRow[] = []
  const played = s.filter((x) => x.runs > 0)
  rows.push({ layer: L, item: '대리 수', need: `${want}명, 모두 이 판 실행`, got: `${played.length}/${n}명 실행${n !== want ? ` (세션 ${n}개)` : ''}`, verdict: n === want && played.length === n ? 'PASS' : 'FAIL' })
  const bad = s.reduce((a, x) => a + x.bad, 0)
  rows.push({ layer: L, item: '무결성(check.mts)', need: '불일치 0(있으면 그 시도 재실행)', got: `불일치 ${bad}`, verdict: bad ? 'FAIL' : 'PASS' })
  const fc = s.filter((x) => x.firstClear).length
  rows.push({ layer: L, item: '첫 시도 클리어', need: '≤1/3', got: `${fc}/${n} (${s.filter((x) => x.firstClear).map((x) => x.name).join(', ') || '없음'})`, verdict: n && fc * 3 <= n ? 'PASS' : 'FAIL' })
  const c8 = s.filter((x) => x.clearedIn8).length
  rows.push({ layer: L, item: `${RUN_CAP}회 안 클리어`, need: '≥2/3', got: `${c8}/${n} (${s.map((x) => `${x.name} ${x.clearAt ?? '✗'}`).join(', ')})`, verdict: n && c8 * 3 >= 2 * n ? 'PASS' : 'FAIL' })
  const den = s.filter((x) => x.inCauseDenominator)
  const judged = den.filter((x) => x.causeMatch !== null)
  const yes = den.filter((x) => x.causeMatch === true).length
  const detail = den.map((x) => `${x.name} ${x.firstFailCause ?? '?'}:${x.causeMatch === null ? '☐' : x.causeMatch ? 'Y' : 'N'}`).join(', ')
  let verdict: Verdict
  if (den.length < 2) verdict = 'N/A' // D-1203-10: 실패 대리 1명뿐이면 보조 기록, 판정에 쓰지 않는다
  else if (judged.length < den.length) verdict = 'PENDING'
  else verdict = yes * 3 >= 2 * den.length ? 'PASS' : 'FAIL'
  rows.push({ layer: L, item: '원인 일치(첫 실패)', need: '≥2/3, 분모 = 첫 시도 실패 대리(D-1203-10)', got: `${yes}/${den.length}${den.length ? ` — ${detail}` : ''}${verdict === 'N/A' ? ' — 실패 대리 <2명: 보조 기록' : ''}${verdict === 'PENDING' ? ' — causes.json의 match를 채운다' : ''}`, verdict })
  const w = s.reduce((a, x) => a + x.watched, 0)
  if (w) rows.push({ layer: L, item: '해답 보기', need: '목표 판에서 누르지 않는다(brief)', got: `${w}회(재검증 제외)`, verdict: 'INFO' })
  return rows
}

export function overall(rows: readonly GateRow[]): 'PASS' | 'FAIL' | 'PENDING' {
  if (rows.some((r) => r.verdict === 'FAIL')) return 'FAIL'
  if (rows.some((r) => r.verdict === 'PENDING')) return 'PENDING'
  return 'PASS'
}

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
export function renderRows(rows: readonly GateRow[]): string {
  const out = ['| 층 | 항목 | 기준 | 값 | 판정 |', '|---|---|---|---|---|']
  for (const r of rows) out.push(`| ${cell(r.layer)} | ${cell(r.item)} | ${cell(r.need)} | ${cell(r.got)} | ${r.verdict === 'FAIL' ? '**FAIL**' : r.verdict === 'WARN' ? '**경고**' : r.verdict} |`)
  return out.join('\n')
}

/** M2 일괄 한 줄 */
export interface M2Row {
  variant: string
  salt: number
  par: number
  devClears: boolean
  n: number
  clears: number
  exhaustive: boolean
  secs: number
}
export const M2_MAX = 0.05
export const M2_GOAL = 0.02
export const m2Pass = (r: M2Row) => r.devClears && r.n > 0 && r.clears / r.n <= M2_MAX + 1e-12

export function renderM2(rows: readonly M2Row[]): string {
  const sorted = [...rows].sort((a, b) => Number(m2Pass(b)) - Number(m2Pass(a)) || a.clears / (a.n || 1) - b.clears / (b.n || 1))
  const out = ['| 변형 | salt | par | dev 클리어 | M2 | 비율 | ≤5% 관문 | ≤2% 목표 | 초 |', '|---|---|---|---|---|---|---|---|---|']
  for (const r of sorted)
    out.push(`| ${cell(r.variant)} | ${r.salt} | ${r.par} | ${r.devClears ? 'Y' : '**N**'} | ${r.clears}/${r.n}${r.exhaustive ? ' 전수' : ''} | ${pct(r.clears, r.n)} | ${m2Pass(r) ? 'PASS' : '**FAIL**'} | ${r.n && r.clears / r.n <= M2_GOAL + 1e-12 ? 'Y' : 'N'} | ${r.secs.toFixed(1)} |`)
  return out.join('\n')
}

/** '0-15,20,0x2a07' → [0..15, 20, 10759] (레벨 정의의 salt가 16진수라 그대로 받는다) */
export function parseSalts(s: string): number[] {
  const out: number[] = []
  for (const part of s.split(',').map((x) => x.trim()).filter(Boolean)) {
    const m = /^(0x[0-9a-f]+|\d+)(?:-(0x[0-9a-f]+|\d+))?$/i.exec(part)
    if (!m) throw new Error(`salt 목록 형식: 0-15,20,0x2a07 (받은 값 ${part})`)
    const a = Number(m[1])
    const b = m[2] === undefined ? a : Number(m[2])
    if (b < a) throw new Error(`salt 범위 거꾸로: ${part}`)
    for (let i = a; i <= b; i++) out.push(i)
  }
  return [...new Set(out)]
}

/** brief.md 템플릿 채우기(recal-2-5.sh와 같은 치환, 머리 주석 삭제) — 남은 {…}가 있으면 에러 */
export function fillBrief(tpl: string, v: { SESS: string; PLAY: string; PORT: string | number; BOARDS: string; TARGET: string }): string {
  let b = tpl.replace(/^<!--[\s\S]*?-->\n/, '')
  for (const [k, x] of Object.entries(v)) b = b.split(`{${k}}`).join(String(x))
  const left = b.match(/\{(SESS|PLAY|PORT|BOARDS|TARGET)\}/)
  if (left) throw new Error(`brief 치환 누락: ${left[0]}`)
  return b
}

// ───────────── 정답 이웃 칸 대각 누수(#281, D-1204-03 O3 ③) — 기록 지표 ─────────────
/** leak.ts leakSummary 꼴(시뮬 없이 표·JSONL을 만들려고 구조만 받는다) */
export interface LeakNumbers {
  n: number
  fails: number
  leakFails: number
  leakFailRate: number
  leakRuns: number
  leakCells: number
  firstLeakTick: number | null
  devLeakCells: number
  devFirstLeakTick: number | null
}

/** 관문이 아니다 — 항상 INFO(판정·exit 불변) */
export function leakRows(s: LeakNumbers): GateRow[] {
  return [{
    layer: '(a) 기록 지표',
    item: '정답 이웃 칸 대각 누수 실패율',
    need: '기록만, 관문 아님(D-1204-03 O3 ③) — 놓는 수 1타일 이웃 중 대각 틈 누수가 있었던 실패',
    got: `${s.leakFails}/${s.n} = ${pct(s.leakFails, s.n)} (이웃 실패 ${s.fails}, 누수 런 ${s.leakRuns}, 누수 셀 ${s.leakCells}, 첫 누수 틱 ${s.firstLeakTick ?? '—'}; 정답 자체 누수 셀 ${s.devLeakCells}${s.devFirstLeakTick === null ? '' : ` 틱 ${s.devFirstLeakTick}`})`,
    verdict: 'INFO',
  }]
}

/** `--out x.jsonl` 값이면 결과 보관 파일, 아니면(기존 꼴) 빌드 폴더 */
export function splitOut(out: string | undefined): { jsonl?: string; buildDir?: string } {
  if (out === undefined) return {}
  return /\.jsonl$/i.test(out) ? { jsonl: out } : { buildDir: out }
}

export interface JsonlMeta {
  id: string
  /** 'gate' | 'causes' */
  cmd: string
  commit: string
  at: string
}

/**
 * 결과 보관 JSONL(#281) — 판정 행마다 한 줄(표와 같은 layer·item·need·got·verdict) + 끝에 summary 한 줄(전체 판정·솔버 수치·누수 수치).
 * 각 줄이 id·commit·at을 들고 있어 여러 번 이어 붙여도(append) 섞이지 않는다.
 */
export function toJsonl(meta: JsonlMeta, rows: readonly GateRow[], summary: Record<string, unknown>): string {
  const lines = rows.map((r, i) => JSON.stringify({ kind: 'row', ...meta, n: i, layer: r.layer, item: r.item, need: r.need, got: r.got, verdict: r.verdict }))
  lines.push(JSON.stringify({ kind: 'summary', ...meta, rows: rows.length, ...summary }))
  return lines.join('\n') + '\n'
}

// ───────── 새 후보 기록(#339, D-1210-02 · #208 숫자 줄) — tally.mjs가 kind=candidate 줄만 센다 ─────────

/**
 * 후보 지형 key — 판 구성 필드(legend·map·spouts·targets·gems·verbs·gateWindows·legalTiles)만의 FNV-1a32.
 * salt·id·이름·힌트·dev 해답·par·tier·v·world는 뺀다: 같은 지형을 salt만 바꿔 재거나, 등록하며 tier·par·dev를 적어도 같은 후보다.
 */
export function candidateKey(def: LevelDef): string {
  const { legend, map, spouts, targets, gems, verbs, gateWindows, legalTiles } = def
  return fnv1a32(normalizeJson({ legend, map: map.trim(), spouts, targets, gems, verbs, gateWindows, legalTiles }))
}

/** 라이브 17판(LEGACY_INTRO)은 새 후보가 아니다 — --fail-visual로 돌려도 후보 줄을 남기지 않는다(숫자 줄 오염 방지) */
export const isNewCandidateId = (id: string) => !(LEGACY_INTRO as readonly string[]).includes(id)

export interface CandidateGrid {
  cells: number
  total: number
  /** visual.ts gridCheck — 빈 칸 덩어리 ≤25%(경계 통과) */
  pass: boolean
}
export interface Candidate {
  key: string
  grid: CandidateGrid
  /** m2 명령에서만: 잰 salt 수와 통과 salt 수(dev 클리어 그리고 ≤5%) */
  m2?: { salts: number; pass: number }
  /** causes 스윕에서만(#350): 종이 ① */
  cause?: CauseSweep
  /** causes 스윕 + C1 메타가 있을 때만(#350): 종이 ② */
  c1?: C1Sweep
  /** causes 스윕에서만(#368): 종이 ①② 정의 지문(sweepPrint) — tally가 같은 key의 다른 정의를 OR로 합치지 않게 한다 */
  c1def?: string
}

/**
 * 종이 ①② 정의 지문(#368, D-1210-10) — 스윕이 쓰는 정의(등록 함정 decoys + C1 메타)의 sha256 앞 12자. salt·지형은 뺀다(지형은 key가 맡는다).
 * C1 메타가 없으면(② N/A) c1 = null로 잰다. 지문만 남기고 함정·계획은 기록에 싣지 않는다(#339 위생).
 */
export function sweepPrint(def: LevelDef, c1?: number | readonly unknown[]): string {
  return createHash('sha256').update(normalizeJson({ decoys: def.decoys ?? [], c1: c1 ?? null })).digest('hex').slice(0, PRINT_LEN)
}

/** 후보 한 줄(JSONL). round는 `--round` 꼬리표가 있을 때만 싣는다. */
export function candidateJsonl(meta: JsonlMeta, c: Candidate, round?: string): string {
  return JSON.stringify({ kind: 'candidate', ...meta, key: c.key, grid: c.grid, ...(c.m2 ? { m2: c.m2 } : {}), ...(c.cause ? { cause: c.cause } : {}), ...(c.c1 ? { c1: c.c1 } : {}), ...(c.c1def ? { c1def: c.c1def } : {}), ...(round ? { round } : {}) }) + '\n'
}

/**
 * m2 일괄 결과 → 변형마다 후보 하나(info 순서 그대로). info에 없는 label(현재 지형)은 후보가 아니다.
 * M2를 재지 않은 변형(--fail-visual로 격자 탈락해 건너뜀)도 후보로 남긴다(m2 salts 0).
 */
export function m2Candidates(rows: readonly M2Row[], info: Record<string, { key: string; grid: CandidateGrid }>): Candidate[] {
  return Object.entries(info).map(([label, i]) => {
    const mine = rows.filter((r) => r.variant === label)
    return { key: i.key, grid: i.grid, m2: { salts: mine.length, pass: mine.filter(m2Pass).length } }
  })
}

/** 정식 관문(gate)이 잰 현재 salt 하나의 M2 → 후보 m2(등록 판은 dev 클리어가 spill:verify로 이미 보장된다) */
export const gateM2 = (random: { n: number; clears: number }) => ({ salts: 1, pass: random.n > 0 && random.clears / random.n <= M2_MAX + 1e-12 ? 1 : 0 })

/** gate·causes 한 판 → 후보 줄 목록. --fail-visual(새 후보 모드)이고 라이브 17판이 아닐 때만 하나, 아니면 0 */
export function selfCandidates(def: LevelDef, failVisual: boolean, grid: CandidateGrid, random?: { n: number; clears: number }): Candidate[] {
  if (!failVisual || !isNewCandidateId(def.id)) return []
  return [{ key: candidateKey(def), grid, ...(random ? { m2: gateM2(random) } : {}) }]
}
