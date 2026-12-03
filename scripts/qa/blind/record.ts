/**
 * 캡처 대리 하네스(#222) — 기록 JSON 모양과 D-1203-02 기록 양식(MD) 출력.
 * 자동으로 채울 수 있는 칸(픽셀→타일·틱, 결과·끝 틱, 원인 코드, retry_edit, 힌트, Watch, 하네스 불일치)은 채우고,
 * 사람 판정 칸(목표 오독 Y/N, 'A로 냄비' Y/N, 판독 5초 정오, 첫 수 클러스터, 원인 일치, 함정/판독/조작 분류, 시간 개념)은 `☐`로 남긴다.
 */
import type { LevelDef, Verb } from '../../../src/lib/spill/level/define'
import type { PlayAction } from '../../../src/lib/spill/play/attempt'
import { compareAttempt, replaySession, type InputEvent, type Integrity, type RerunAttempt, type ScreenEnd } from './rerun'

export const HARNESS_VERSION = 'blind-h1'
export const BRIEF_VERSION = 'brief-v1'

export interface InputRow {
  kind: 'place' | 'drag' | 'tap'
  /** 대리가 준 PNG 픽셀 */
  px: number[]
  verb: Verb | null
  /** 하네스 변환 결과 [tx,ty,tx2,ty2] — 대리에게 출력하지 않는다 */
  tile: number[] | null
  accepted: boolean
  tick: number
  expectedTick?: number
  frameTick?: number
}

export interface ScreenAttempt {
  n: number
  inputs: InputRow[]
  frames: { file: string; tick: number; speed: number }[]
  hints: number
  watch: boolean
  screen: ScreenEnd | null
  resultShot?: string
  runAt?: number
  /** 끝나기 전에 Retry로 끊은 시도 — 재검증 대상이 아니다 */
  abandoned: boolean
  /** 이 시도 시작 때 남아 있던 설치 수(retry_edit 판정용) */
  setupBefore: PlayAction[]
}

export interface BlindRecord {
  harness: string
  brief: string
  session: string
  startedAt: string
  meta: { commit: string; levelCommit: string; renderCommit: string; viewport: string; readView: string; apiBlocked: number; probe: string | null }
  /** rect: 열 때 보드(입력 캔버스) CSS 박스 — 운영자·자가 점검용, 대리에게 출력하지 않는다 */
  levels: Record<string, { lh: string | null; salt: number | null; rect: { left: number; top: number; width: number; height: number } | null; events: InputEvent[]; attempts: ScreenAttempt[]; readShot: string; verb: Verb | null }>
  notes: { level: string; attempt: number; kind: string; text: string; at: string }[]
}

export interface CheckRow {
  level: string
  n: number
  screen: ScreenEnd | null
  rerun: RerunAttempt | null
  integrity: Integrity | null
  status: 'OK' | 'MISMATCH' | 'ABANDONED' | 'NO-END' | 'WATCHED'
}

/** 기록의 판마다 이벤트를 다시 두고 화면 시도와 n으로 맞춘다. */
export function checkRecord(rec: BlindRecord, levels: readonly LevelDef[]): CheckRow[] {
  const rows: CheckRow[] = []
  for (const [id, l] of Object.entries(rec.levels)) {
    const def = levels.find((d) => d.id === id.split('#')[0])
    if (!def) { rows.push({ level: id, n: 0, screen: null, rerun: null, integrity: { ok: false, diffs: ['level: 이 커밋에 판이 없다'], cause: null, causeSrc: null, uiCauseMismatch: null }, status: 'MISMATCH' }); continue }
    const re = replaySession(def, l.events)
    // 'run' 이벤트 순서 = 시도 순서(끊은 시도 포함)
    const runs = l.attempts.filter((a) => a.runAt !== undefined)
    runs.forEach((a, i) => {
      const r = re[i] ?? null
      if (a.watch || r?.watched) return void rows.push({ level: id, n: a.n, screen: a.screen, rerun: r, integrity: null, status: 'WATCHED' })
      if (a.abandoned) return void rows.push({ level: id, n: a.n, screen: null, rerun: r, integrity: null, status: 'ABANDONED' })
      if (!a.screen || !r) return void rows.push({ level: id, n: a.n, screen: a.screen, rerun: r, integrity: { ok: false, diffs: ['end: 화면 또는 재실행 끝이 없다'], cause: null, causeSrc: null, uiCauseMismatch: null }, status: 'NO-END' })
      const integrity = compareAttempt(a.screen, r)
      rows.push({ level: id, n: a.n, screen: a.screen, rerun: r, integrity, status: integrity.ok ? 'OK' : 'MISMATCH' })
    })
  }
  return rows
}

const esc = (s: string | null | undefined) => (s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const key = (a: PlayAction) => `${a.verb}:${a.tx},${a.ty}-${a.tx2},${a.ty2}:${a.arg ?? ''}`

function inputCell(i: InputRow): string {
  if (i.kind === 'tap') return `tap px(${i.px.join(',')}) → 틱 ${i.tick}${i.expectedTick !== undefined && i.expectedTick !== i.tick ? ` (기대 ${i.expectedTick})` : ''}${i.accepted ? '' : ' 무시됨'}`
  const t = i.tile ? `(${i.tile[0]},${i.tile[1]})${i.tile[2] !== i.tile[0] || i.tile[3] !== i.tile[1] ? `→(${i.tile[2]},${i.tile[3]})` : ''}` : '—'
  return `${i.verb ?? '?'} px(${i.px.join(',')}) → ${t}${i.accepted ? '' : ' 거절'}`
}

/** D-1203-02 기록 양식 칸 그대로 MD를 만든다. */
export function renderReport(rec: BlindRecord, rows: CheckRow[]): string {
  const m = rec.meta
  const note = (level: string, kind: string, attempt?: number) => rec.notes.filter((n) => n.level === level && n.kind === kind && (attempt === undefined || n.attempt === attempt)).map((n) => n.text).join(' / ') || '—'
  const out: string[] = []
  out.push(`# 캡처 대리 기록 — ${rec.session}`, '')
  out.push('## 메타', '')
  out.push('| 칸 | 값 |', '|---|---|')
  out.push(`| 대리 세션 id | ${rec.session} (설계자 아님: ☐) |`)
  out.push(`| 하네스·지시문 버전 | ${rec.harness} · ${rec.brief} |`)
  out.push(`| main UI 커밋(빌드) | ${m.commit} |`, `| 레벨 커밋 | ${m.levelCommit} |`, `| 렌더 커밋 | ${m.renderCommit} |`)
  out.push(`| lh(판별) | ${Object.entries(rec.levels).map(([id, l]) => `${id} ${l.lh ?? '?'}`).join(', ')} |`)
  out.push(`| salt(판별) | ${Object.entries(rec.levels).map(([id, l]) => `${id} ${l.salt ?? '?'}`).join(', ')} |`)
  out.push(`| 뷰포트·DPR | ${m.viewport} 본판 · 판독 점검 ${m.readView} 1장 |`, `| /api 차단 건수 | ${m.apiBlocked} |`, `| 틱 읽기 경로 | ${m.probe ?? '—'} |`, '')
  for (const [id, l] of Object.entries(rec.levels)) {
    const mine = rows.filter((r) => r.level === id)
    out.push(`## ${id}`, '')
    out.push('### 첫 수 전', '')
    out.push(`- 목표 오독: ☐ Y / ☐ N — 첫 응답 원문: ${esc(note(id, 'goal'))}`)
    out.push(`- 예측 원문: ${esc(note(id, 'predict'))} — 'A로 냄비' ☐ Y / ☐ N`)
    out.push(`- 첫 수와 이유: ${esc(note(id, 'plan'))}`)
    out.push(`- 판독 5초(돌·벽·얼음·산·게이트·해골·꼭지·냄비 정오): ☐ — 대리 원문: ${esc(note(id, 'read'))}`)
    out.push(`- 판독 점검 1440 1장: ${l.readShot}`, '')
    out.push('### 시도별', '')
    out.push('| # | 픽셀 입력 → 타일·틱 | 첫 수 클러스터 | 결과 | 끝 틱 | 1배속 벽시계 | 화면 원인 한 줄(원문) | 원인 코드 | 대리가 말한 원인(원문) | 원인 일치 | retry_edit | 힌트 단계 | Watch | 실패 분류 | 무결성 |')
    out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    let prev: string | null = null
    for (const a of l.attempts) {
      const r = mine.find((x) => x.n === a.n)
      const s = a.screen
      // retry_edit: 직전 시도와 설치 수 또는 탭한 문 목록이 달라졌나(탭 틱의 몇 틱 차이는 편집으로 보지 않는다)
      const acts = r?.rerun?.actions ?? s?.actions ?? []
      const sig = acts.filter((x) => x.verb !== 'trigger').map(key).join(' ') + ' #' + acts.filter((x) => x.verb === 'trigger').map((x) => x.arg).join(',')
      const edit = prev === null ? '—' : sig !== prev ? 'Y' : 'N'
      prev = sig
      const result = r?.status === 'ABANDONED' ? '중단' : s ? (s.cleared ? '클리어' : `실패(${s.reason})`) : '—'
      const mismatch = r?.status === 'MISMATCH' || r?.status === 'NO-END'
      out.push(`| ${a.n} | ${esc([...(a.setupBefore.length ? [`유지: ${a.setupBefore.map(key).join(' ')}`] : []), ...a.inputs.map(inputCell)].join('; ') || '—')} | ☐ | ${result} | ${s?.endTick ?? '—'} | ${s ? (s.endTick / 60).toFixed(1) + 's' : '—'} | ${esc(s?.causeText) || '—'} | ${r?.integrity?.cause ?? '—'}${r?.integrity?.causeSrc ? ` (${r.integrity.causeSrc})` : ''}${r?.integrity?.uiCauseMismatch ? ` ⚠ UI 원인 불일치: ${esc(r.integrity.uiCauseMismatch)}` : ''} | ${esc(note(id, 'cause', a.n))} | ☐ | ${edit} | ${a.hints} | ${a.watch ? 'Y' : 'N'} | ${mismatch ? '하네스 불일치' : s?.cleared ? '—' : '☐ 함정 / 판독 오류 / 조작 오류'} | ${r?.status ?? '—'}${mismatch ? ': ' + esc(r!.integrity!.diffs.join('; ')) : ''} |`)
    }
    out.push('')
    out.push('### 끝', '')
    out.push(`- 누적 시도: ${l.attempts.filter((a) => a.runAt !== undefined).length} · 클리어: ${l.attempts.some((a) => a.screen?.cleared) ? 'Y' : 'N'}`)
    out.push(`- '왜 됐나' 원문: ${esc(note(id, 'why'))} — 시간 개념 ☐ Y / ☐ N`)
    out.push(`- 바꾼 점(원문): ${esc(note(id, 'change'))}`, '')
  }
  const bad = rows.filter((r) => r.status === 'MISMATCH' || r.status === 'NO-END')
  out.push('## 무결성 요약', '')
  out.push(`- 시도 ${rows.length}개 중 OK ${rows.filter((r) => r.status === 'OK').length}, 불일치 ${bad.length}, 중단 ${rows.filter((r) => r.status === 'ABANDONED').length}, 해답 보기 ${rows.filter((r) => r.status === 'WATCHED').length}(재검증 제외)`)
  out.push(`- 불일치 시도는 하네스 버그로 기록하고 재실행한다(D-1203-02).`)
  const ui = rows.filter((r) => r.integrity?.uiCauseMismatch)
  if (ui.length) out.push(`- UI 원인 불일치 ${ui.length}건(화면 원인 문장 ≠ failCause, #216 쪽): ${ui.map((r) => `${r.level}#${r.n} ${r.integrity!.uiCauseMismatch}`).join('; ')}`)
  out.push(`- '머리 썼다(1~10)'와 10분 기준은 오너 세션에서만 채운다.`)
  return out.join('\n') + '\n'
}
