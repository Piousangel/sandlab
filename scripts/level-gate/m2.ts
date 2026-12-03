/**
 * M2(무작위 par수 계획) 단독 측정 — measure.ts의 M2 구간과 같은 후보·표본(seed = salt)·합법 필터.
 * 밤사이 일괄 필터(#257 ②)는 후보 salt·지형 변형마다 이것만 돈다(M1·M3·M4 없이 약 1,000시뮬).
 * measure.ts의 plansOf는 내보내지 않아(src 0줄 원칙) 같은 식을 여기 둔다 — gate.mts가 리포트의 random과 대조해 어긋나면 실패한다.
 */
import type { LevelDef } from '../../src/lib/spill/level/define'
import { parseLevel } from '../../src/lib/spill/level/parse'
import { devActions, type PlayAction } from '../../src/lib/spill/play/attempt'
import { RANDOM_SAMPLES, TRIGGER_MAX, TRIGGER_STEP } from '../../src/lib/spill/difficulty/rules'
import { allCandidates } from '../../src/lib/spill/verify/candidates'
import { comboCount, combos, sampleCombos } from '../../src/lib/spill/verify/space'
import type { BatchRunner } from '../../src/lib/spill/verify/verify'

export function m2Plans(def: LevelDef, salt = def.salt): { par: number; dev: PlayAction[]; plans: PlayAction[][]; exhaustive: boolean } {
  const level = parseLevel(def)
  const dev = devActions(level)
  const par = def.par?.moves ?? dev.length
  const items = allCandidates(level, TRIGGER_STEP, TRIGGER_MAX)
  const total = comboCount(items, par)
  if (total <= RANDOM_SAMPLES) return { par, dev, plans: [...combos(items, par)].map((c) => c.map((x) => x.action)), exhaustive: true }
  return { par, dev, plans: sampleCombos(items, par, RANDOM_SAMPLES, salt).map((c) => c.map((x) => x.action)), exhaustive: false }
}

/** salt 하나로 dev 클리어 + M2. def.salt를 그 salt로 바꾼 정의로 돈다(시뮬 salt = 표본 seed, measure.ts와 같다). */
export async function measureM2(base: LevelDef, salt: number, run: BatchRunner) {
  const def = { ...base, salt }
  const { par, dev, plans, exhaustive } = m2Plans(def, salt)
  const out = await run(def, [{ actions: dev }, ...plans.map((actions) => ({ actions }))])
  const legal = out.slice(1).filter((o) => o.legal)
  return { par, devClears: out[0].legal && out[0].cleared, n: legal.length, clears: legal.filter((o) => o.cleared).length, exhaustive, sims: out.length }
}
