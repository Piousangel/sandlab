/**
 * 등록 함정 원인 코드(#263, D-1203-14) — 등록 decoy마다 (탭 없음 / 탭 0) 런을 컨트롤러로 돌리고, 'fail' 이벤트 안에서
 * `observeFail`(src/lib/spill/client/cause.ts, 시뮬 밖 관찰자)로 원인 코드를 잰다. SpillPlayer·play/cause.test.ts planRun과 같은 자리다.
 * 시뮬·판정·cause.ts는 읽기만 한다. 판정(≥2종)은 lib.ts causeRows.
 */
import type { ActionTuple, LevelDef } from '../../src/lib/spill/level/define'
import { SpillController } from '../../src/lib/spill/play/controller'
import { fmtPlan, tupleActions } from '../../src/lib/spill/difficulty/measure'
import { observeFail } from '../../src/lib/spill/client/cause'
import type { CauseRun } from './lib'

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

/**
 * 등록 함정 × (탭 없음 / 탭 0) — 탭 판이 아니면 탭 없음만. 탭 0 = 탭 가능한 문 전부를 틱 0에 연다.
 * 참고 런(무행동·탭만)은 counted=false로 표에만 싣는다(D-1203-14 맥락: '무행동·탭만·등록 함정 3개가 전부 bad').
 */
export function decoyCauseRuns(def: LevelDef): CauseRun[] {
  const gates = def.verbs?.trigger ?? []
  const tap0: ActionTuple[] = gates.map((g) => [0, 'trigger', 0, 0, 0, 0, g])
  const out: CauseRun[] = []
  const add = (label: string, plan: readonly ActionTuple[], tap: CauseRun['tap'], counted: boolean) => {
    const r = runPlan(def, plan)
    out.push({ label, plan: fmtPlan(tupleActions(plan)), tap, counted, ...r })
  }
  for (const [i, d] of (def.decoys ?? []).entries()) {
    add(`T${i + 1}`, d, 'none', true)
    if (tap0.length) add(`T${i + 1}`, [...d, ...tap0], '0', true)
  }
  add('무행동', [], 'none', false)
  if (tap0.length) add('탭만', tap0, '0', false)
  return out
}
