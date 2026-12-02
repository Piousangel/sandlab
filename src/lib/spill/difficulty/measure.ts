/**
 * 난도 측정(D-1202-03 M1~M6) — 시뮬을 돌려 LevelMetrics 한 줄을 만든다. `pnpm spill:difficulty`(scripts/spill-difficulty.ts)가 부른다.
 * 결정적이다: 후보 순서·표본 seed(def.salt)·결과 순서가 고정이라 워커 수와 무관하게 같은 리포트가 나온다.
 * 시간(ms)처럼 실행마다 바뀌는 값은 리포트에 넣지 않는다.
 */
import type { ActionTuple, LevelDef } from '../level/define'
import { levelHash } from '../level/hash'
import { parseLevel } from '../level/parse'
import { devActions, type PlayAction } from '../play/attempt'
import { parTicks } from '../play/score'
import { allCandidates, shiftAction, type Candidate } from '../verify/candidates'
import type { Outcome } from '../verify/evaluate'
import { comboCount, combos, sampleCombos } from '../verify/space'
import type { BatchRunner } from '../verify/verify'
import { isLegacy, tierOf, type LevelMetrics } from './judge'
import { CLUSTER_TICKS, CLUSTER_TILES, DECOY_BUDGET, RANDOM_SAMPLES, SHORTER_BUDGET, SIM_VERSION, TRIGGER_MAX, TRIGGER_STEP } from './rules'

const fmtAction = (a: PlayAction) => (a.verb === 'trigger' ? `trigger ${a.arg}@${a.tick}` : `${a.verb} ${a.tx},${a.ty}→${a.tx2},${a.ty2}`)
export const fmtPlan = (as: readonly PlayAction[]) => (as.length ? as.map(fmtAction).join(' + ') : '(nothing)')
const keyOf = (as: readonly PlayAction[]) => as.map(fmtAction).sort().join('|')

export function tupleActions(plan: readonly ActionTuple[]): PlayAction[] {
  return plan.map(([tick, verb, tx, ty, tx2, ty2, arg]) => (arg === undefined ? { tick, verb, tx, ty, tx2, ty2 } : { tick, verb, tx, ty, tx2, ty2, arg }))
}

/** 같은 해 묶음인가: 수 개수가 같고, 정렬한 수끼리 동사·인자가 같고 타일 거리·탭 tick 차가 작다 */
export function sameCluster(a: readonly PlayAction[], b: readonly PlayAction[]): boolean {
  if (a.length !== b.length) return false
  const order = (x: PlayAction, y: PlayAction) => x.verb.localeCompare(y.verb) || (x.arg ?? '').localeCompare(y.arg ?? '') || x.tx - y.tx || x.ty - y.ty || x.tick - y.tick
  const sa = [...a].sort(order)
  const sb = [...b].sort(order)
  return sa.every((x, i) => {
    const y = sb[i]
    if (x.verb !== y.verb || x.arg !== y.arg) return false
    if (x.verb === 'trigger') return Math.abs(x.tick - y.tick) <= CLUSTER_TICKS
    const d = Math.max(Math.abs(x.tx - y.tx), Math.abs(x.ty - y.ty), Math.abs(x.tx2 - y.tx2), Math.abs(x.ty2 - y.ty2))
    return d <= CLUSTER_TILES
  })
}

export function countClusters(plans: readonly PlayAction[][]): number {
  const parent = plans.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  for (let i = 0; i < plans.length; i++)
    for (let j = i + 1; j < plans.length; j++)
      if (find(i) !== find(j) && sameCluster(plans[i], plans[j])) parent[find(i)] = find(j)
  return new Set(plans.map((_, i) => find(i))).size
}

/** k수 조합을 예산 안에서 전수, 넘으면 seed 표본 */
function plansOf(items: readonly Candidate[], k: number, budget: number, seed: number): { plans: PlayAction[][]; exhaustive: boolean; total: number } {
  const total = comboCount(items, k)
  if (total <= budget) return { plans: [...combos(items, k)].map((c) => c.map((x) => x.action)), exhaustive: true, total }
  return { plans: sampleCombos(items, k, budget, seed).map((c) => c.map((x) => x.action)), exhaustive: false, total }
}

export async function measureLevel(def: LevelDef, run: BatchRunner): Promise<LevelMetrics> {
  const tier = tierOf(def)
  const level = parseLevel(def)
  const dev = devActions(level)
  const par = def.par?.moves ?? dev.length
  const parT = def.par ? parTicks(def.par.secs) : Infinity
  const items = allCandidates(level, TRIGGER_STEP, TRIGGER_MAX)
  let sims = 0
  const eval_ = async (plans: PlayAction[][]): Promise<Outcome[]> => {
    sims += plans.length
    return plans.length ? run(def, plans.map((actions) => ({ actions }))) : []
  }
  const clears = new Map<string, { plan: PlayAction[]; o: Outcome }>()
  const note = (plans: PlayAction[][], os: Outcome[]) => plans.forEach((p, i) => { if (os[i].legal && os[i].cleared && !clears.has(keyOf(p))) clears.set(keyOf(p), { plan: p, o: os[i] }) })

  // dev·ablation·이웃·탭 순서
  const ablations = dev.map((_, i) => dev.filter((__, k) => k !== i))
  const placed = dev.map((a, i) => ({ a, i })).filter((x) => x.a.verb !== 'trigger')
  const shifts: PlayAction[][] = []
  for (const { i } of placed)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) if (dx || dy) shifts.push(dev.map((b, k) => (k === i ? shiftAction(b, dx, dy) : b)))
  const taps = dev.map((a, i) => ({ a, i })).filter((x) => x.a.verb === 'trigger')
  const swapped = taps.length >= 2 ? dev.map((b, k) => (k === taps[0].i ? { ...b, tick: taps[1].a.tick } : k === taps[1].i ? { ...b, tick: taps[0].a.tick } : b)) : null
  const head = [dev, ...ablations, ...shifts, ...(swapped ? [swapped] : [])]
  const headO = await eval_(head)
  note(head, headO)
  const devO = headO[0]
  if (!devO.legal || !devO.cleared) throw new Error(`${def.id}: dev solution does not clear — run spill:verify first`)
  const ablO = headO.slice(1, 1 + ablations.length)
  const shiftO = headO.slice(1 + ablations.length, 1 + ablations.length + shifts.length).filter((o) => o.legal)
  const order = swapped ? (headO[head.length - 1].cleared ? 'independent' : 'dependent') : 'n/a'

  // M1: par보다 적은 수 — 0수(가만히) + k=1..par−1(예산 나눔, verify 솔버와 같은 방식) + dev 부분집합
  const shorterPlans: PlayAction[][] = [[]]
  const seen = new Set<string>([keyOf([])])
  const push = (list: PlayAction[][], p: PlayAction[]) => { const k = keyOf(p); if (!seen.has(k)) { seen.add(k); list.push(p) } }
  for (let k = 1; k < par && k < dev.length; k++)
    for (const sub of combos(dev.map((a, i) => ({ key: String(i), group: String(i), a })), k)) push(shorterPlans, sub.map((x) => x.a))
  let budget = SHORTER_BUDGET
  let exhaustive = true
  for (let k = 1; k < par; k++) {
    const share = Math.floor(budget / (par - k))
    const r = plansOf(items, k, share, def.salt + k)
    if (!r.exhaustive) exhaustive = false
    for (const p of r.plans) push(shorterPlans, p)
    budget -= Math.min(share, r.total)
  }
  const shortO = await eval_(shorterPlans)
  note(shorterPlans, shortO)
  const shortHits = shorterPlans.filter((_, i) => shortO[i].legal && shortO[i].cleared)

  // M2: 무작위 par수 계획
  const rnd = plansOf(items, par, RANDOM_SAMPLES, def.salt)
  const rndO = await eval_(rnd.plans)
  note(rnd.plans, rndO)
  const rndLegal = rndO.filter((o) => o.legal)

  // M3: 계획 표본
  let knower: LevelMetrics['knower'] = null
  if (def.knower?.length) {
    const kp = def.knower.map(tupleActions)
    const ko = await eval_(kp)
    note(kp, ko)
    knower = { n: ko.length, clears: ko.filter((o) => o.legal && o.cleared).length }
  }

  // M4: decoy 고정 → 나머지 수 전수(예산 넘으면 표본)
  const decoys: LevelMetrics['decoys'] = []
  for (const [di, d] of (def.decoys ?? []).entries()) {
    const fixed = tupleActions(d)
    const rest = par - fixed.length
    let plans: PlayAction[][] = [fixed]
    let ex = true
    if (rest > 0) {
      const r = plansOf(items, rest, DECOY_BUDGET, def.salt + 100 + di)
      ex = r.exhaustive
      plans = r.plans.map((p) => [...fixed, ...p])
    }
    const o = await eval_(plans)
    note(plans, o)
    decoys.push({ plan: fmtPlan(fixed), tried: plans.length, parClears: o.filter((x) => x.legal && x.cleared && x.moves <= par).length, exhaustive: ex })
  }

  const known = [...clears.values()]
  const threeStar = known.some(({ o }) => o.moves <= par && o.ticks <= parT && (o.gemTotal === 0 || o.gems === o.gemTotal))
  return {
    id: def.id,
    lh: levelHash(def),
    sim: SIM_VERSION,
    tier,
    legacy: isLegacy(def.id),
    par,
    gemTotal: devO.gemTotal,
    shorter: { tried: shorterPlans.length, clears: shortHits.length, exhaustive, example: shortHits.length ? fmtPlan(shortHits[0]) : null },
    random: { n: rndLegal.length, clears: rndLegal.filter((o) => o.cleared).length, exhaustive: rnd.exhaustive },
    knower,
    decoys,
    clusters: countClusters(known.filter((k) => k.o.moves <= par).map((k) => k.plan)),
    order,
    neighbor: { n: shiftO.length, clears: shiftO.filter((o) => o.cleared).length },
    ablation: { n: ablO.length, clears: ablO.filter((o) => o.legal && o.cleared).length },
    threeStar,
    sims,
  }
}
