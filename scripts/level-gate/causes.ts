/**
 * 등록 함정 원인 코드(#263, D-1203-14) — 등록 decoy마다 (탭 없음 / 탭 0) 런을 컨트롤러로 돌리고, 'fail' 이벤트 안에서
 * `observeFail`(src/lib/spill/client/cause.ts, 시뮬 밖 관찰자)로 원인 코드를 잰다. SpillPlayer·play/cause.test.ts planRun과 같은 자리다.
 * 시뮬·판정·cause.ts는 읽기만 한다. 판정(≥2종)은 lib.ts causeRows.
 */
import type { ActionTuple, LevelDef } from '../../src/lib/spill/level/define'
import { SpillController } from '../../src/lib/spill/play/controller'
import { fmtPlan, tupleActions } from '../../src/lib/spill/difficulty/measure'
import { observeFail } from '../../src/lib/spill/client/cause'
import type { CauseRun, SaltCauseRuns } from './lib'

/** 끝날 때까지 돌리는 상한(틱) — 시뮬 HARD_CAP이 먼저 끝낸다. 안전장치 */
const MAX_TICKS = 100_000

/** 계획(설치 + 실행 중 탭)을 돌려 끝 상태와 실패 원인 코드를 낸다 */
export function runPlan(def: LevelDef, plan: readonly ActionTuple[]): { cleared: boolean; cause: CauseRun['cause']; text: string | null; illegal: number } {
  const c = new SpillController(def, { now: () => 0 })
  let inEvent: ReturnType<typeof observeFail> | null = null
  c.onEvent((e) => {
    if (e.type === 'fail') inEvent = observeFail(c, def)
  })
  let illegal = 0
  const later = []
  for (const a of tupleActions(plan)) {
    if (a.tick === 0 && a.verb !== 'trigger') { if (!c.act(a).ok) illegal++ }
    else later.push(a)
  }
  c.schedule(later)
  c.run()
  c.advance(MAX_TICKS)
  const s = c.getState()
  const fail = s.phase === 'failed' ? (inEvent ?? observeFail(c, def)) : null
  return { cleared: s.phase === 'cleared', cause: fail?.cause ?? null, text: fail?.text ?? null, illegal }
}

/** 계획 하나 × (탭 없음 / 탭 0) 런 — 탭 판이 아니면 탭 없음만 */
export function planRuns(def: LevelDef, label: string, plan: readonly ActionTuple[], counted: boolean): CauseRun[] {
  const tap0 = tapZero(def)
  const one = (p: readonly ActionTuple[], tap: CauseRun['tap']): CauseRun => ({ label, plan: fmtPlan(tupleActions(p)), tap, counted, ...runPlan(def, p) })
  return tap0.length ? [one(plan, 'none'), one([...plan, ...tap0], '0')] : [one(plan, 'none')]
}
/** 탭 0 = 탭 가능한 문 전부를 틱 0에 연다 */
const tapZero = (def: LevelDef): ActionTuple[] => (def.verbs?.trigger ?? []).map((g) => [0, 'trigger', 0, 0, 0, 0, g])

/**
 * 등록 함정 × (탭 없음 / 탭 0) — 탭 판이 아니면 탭 없음만. 탭 0 = 탭 가능한 문 전부를 틱 0에 연다.
 * 참고 런(무행동·탭만)은 counted=false로 표에만 싣는다(D-1203-14 맥락: '무행동·탭만·등록 함정 3개가 전부 bad').
 * refs=false면 참고 런을 돌리지 않는다(salt 스윕은 종류 수만 본다).
 */
export function decoyCauseRuns(def: LevelDef, { refs = true }: { refs?: boolean } = {}): CauseRun[] {
  const tap0 = tapZero(def)
  const out: CauseRun[] = []
  for (const [i, d] of (def.decoys ?? []).entries()) out.push(...planRuns(def, `T${i + 1}`, d, true))
  const ref = (label: string, plan: readonly ActionTuple[], tap: CauseRun['tap']) => out.push({ label, plan: fmtPlan(tupleActions(plan)), tap, counted: false, ...runPlan(def, plan) })
  if (refs) {
    ref('무행동', [], 'none')
    if (tap0.length) ref('탭만', tap0, '0')
  }
  return out
}

/** 첫 직관 수(C1) 메타 — 저장소 밖 변형 파일의 `c1`: 등록 함정 번호(0부터, decoys 인덱스) 또는 계획(ActionTuple[]) */
export type C1Meta = number | readonly ActionTuple[]

/** 정의 하나(salt가 박힌)의 등록 함정 런(참고 런 없이)과 C1 런 */
export function saltCauseRuns(def: LevelDef, c1?: C1Meta): Omit<SaltCauseRuns, 'salt'> {
  const runs = decoyCauseRuns(def, { refs: false })
  if (c1 === undefined) return { runs, c1: null, c1Label: null }
  if (typeof c1 === 'number') return { runs, c1: runs.filter((r) => r.label === `T${c1 + 1}`), c1Label: `T${c1 + 1}` }
  return { runs, c1: planRuns(def, 'C1', c1, false), c1Label: 'C1' }
}

/**
 * salt 스윕(#350, D-1210-06 종이 ①②) — salt마다 def.salt만 바꾼 정의로 등록 함정 런(참고 런 없이)과 C1 런을 돈다(measureM2와 같은 방식).
 * C1이 등록 함정 번호면 그 함정 런을 C1 런으로 쓴다(①의 종류 수에도 든다). 계획이면 'C1' 런을 따로 돌린다(①에는 들지 않는다).
 * one은 테스트용 주입점(기본 saltCauseRuns).
 */
export function sweepCauseRuns(base: LevelDef, salts: readonly number[], c1?: C1Meta, one = saltCauseRuns): SaltCauseRuns[] {
  if (typeof c1 === 'number' && !(base.decoys ?? [])[c1]) throw new Error(`c1: 등록 함정 ${c1}번(0부터)이 없다 (등록 함정 ${(base.decoys ?? []).length}개)`)
  return salts.map((salt) => ({ salt, ...one({ ...base, salt }, c1) }))
}
