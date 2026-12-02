/**
 * 난도 등급 판정(D-1202-03) — 측정값(LevelMetrics, measure.ts가 만든 리포트 한 줄)만 보고 등급 기준을 통과하는지 가린다.
 * 시뮬을 돌리지 않으므로 vitest unit에서 매 PR 돈다(difficulty.test.ts). 기준 수치는 rules.ts 한 곳.
 */
import type { LevelDef } from '../level/define'
import { KNOWER_MIN, LEGACY_INTRO, NEW_LEVEL_RULES, TIER_RULES, TIERS, type Tier } from './rules'

export interface Count {
  n: number
  clears: number
}

export interface LevelMetrics {
  id: string
  /** levelHash(def) — 정의가 바뀌면 리포트가 낡는다 */
  lh: string
  sim: number
  tier: Tier
  /** LEGACY_INTRO(기존 17판) — 새 판 공통 기준 면제, 기준선만 */
  legacy: boolean
  par: number
  gemTotal: number
  /** M1: par보다 적은 수(1..par−1, 0수=가만히 포함)로 클리어한 수 */
  shorter: { tried: number; clears: number; exhaustive: boolean; example: string | null }
  /** M2: 무작위 par수 계획(seed = def.salt) */
  random: Count & { exhaustive: boolean }
  /** M3: 계획 표본(def.knower). 선언이 없으면 null */
  knower: Count | null
  /** M4: decoy 고정 후 par 안 클리어 */
  decoys: { plan: string; tried: number; parClears: number; exhaustive: boolean }[]
  /** M5: 찾은 클리어 해의 클러스터 수(dev·무작위·계획 표본·이웃 해) */
  clusters: number
  /** M6: dev 해의 탭 순서를 바꾸면 실패하는가 */
  order: 'dependent' | 'independent' | 'n/a'
  /** dev 놓기 1칸 이웃(합법 이동만) */
  neighbor: Count
  /** dev에서 수 하나를 뺀 계획들 */
  ablation: Count
  /** 한 판 안에서 3별(클리어·Gem·Par) 해가 있는가 */
  threeStar: boolean
  sims: number
}

export interface Report {
  /** 리포트 형식 설명(사람용) */
  about: string
  sim: number
  levels: Record<string, LevelMetrics>
}

export type JudgeId = 'par' | 'shorter' | 'random' | 'knower' | 'decoys' | 'gem' | 'clusters' | 'neighbor' | 'ablation' | 'threeStar'

export interface Judged {
  id: JudgeId
  pass: boolean
  detail: string
}

export interface Verdict {
  id: string
  tier: Tier
  pass: boolean
  checks: Judged[]
}

const pct = (c: Count) => (c.n ? ((c.clears / c.n) * 100).toFixed(1) + '%' : '—')
const rate = (c: Count) => (c.n ? c.clears / c.n : 0)

export function isLegacy(id: string): boolean {
  return (LEGACY_INTRO as readonly string[]).includes(id)
}

/** 선언 등급. legacy는 intro, 새 판은 정의의 tier 필수. */
export function tierOf(def: Pick<LevelDef, 'id' | 'tier'>): Tier {
  if (isLegacy(def.id)) {
    if (def.tier !== undefined) throw new Error(`${def.id}: legacy 판은 tier를 정의에 적지 않는다(LEGACY_INTRO에서 빼고 새 id로)`)
    return 'intro'
  }
  if (!def.tier || !TIERS.includes(def.tier)) throw new Error(`${def.id}: 새 판은 tier(${TIERS.join('|')})를 선언해야 한다 (D-1202-03)`)
  return def.tier
}

export function judgeLevel(m: LevelMetrics): Verdict {
  const r = TIER_RULES[m.tier]
  const fresh = !m.legacy
  const checks: Judged[] = []
  const add = (id: JudgeId, pass: boolean, detail: string) => checks.push({ id, pass, detail })

  add('par', m.par >= r.parMin, `par ${m.par} (need ≥${r.parMin})`)
  {
    const need = fresh && NEW_LEVEL_RULES.shorterExhaustive
    const ok = m.shorter.clears === 0 && (!need || m.shorter.exhaustive)
    if (fresh || m.shorter.clears > 0)
      add('shorter', !fresh || ok,
        m.shorter.clears > 0 ? `${m.shorter.clears} clear(s) with fewer than ${m.par} moves, e.g. ${m.shorter.example}` : `0 clears under par in ${m.shorter.tried} plans (${m.shorter.exhaustive ? 'exhaustive' : 'sampled — need exhaustive'})`)
  }
  if (r.randomMax !== null) add('random', rate(m.random) <= r.randomMax + 1e-12, `random ${m.random.clears}/${m.random.n} = ${pct(m.random)} (need ≤${r.randomMax * 100}%)`)
  if (r.knowerMax !== null) {
    if (!m.knower || m.knower.n < KNOWER_MIN) add('knower', false, `knower sample ${m.knower ? `has ${m.knower.n} plans` : 'not declared'} (need ≥${KNOWER_MIN} plans in def.knower)`)
    else add('knower', rate(m.knower) <= r.knowerMax + 1e-12, `knower ${m.knower.clears}/${m.knower.n} = ${pct(m.knower)} (need ≤${r.knowerMax * 100}%)`)
  }
  if (m.decoys.length) {
    const bad = m.decoys.filter((d) => d.parClears > 0 || (fresh && !d.exhaustive))
    add('decoys', bad.length === 0, bad.length ? `decoy still clears within par or was sampled: ${bad.map((d) => `${d.plan} (${d.parClears} clears${d.exhaustive ? '' : ', sampled'})`).join('; ')}` : `${m.decoys.length} decoy(s), 0 par clears each`)
  }
  if (r.gemRequired) add('gem', m.gemTotal > 0, `gems ${m.gemTotal} (gem required)`)
  if (r.clusters) add('clusters', m.clusters >= r.clusters[0] && m.clusters <= r.clusters[1], `${m.clusters} solution cluster(s) (need ${r.clusters[0]}~${r.clusters[1]})`)
  if (fresh) {
    if (m.neighbor.n === 0) add('neighbor', true, 'no placed moves in the dev solution (taps only)')
    else add('neighbor', rate(m.neighbor) >= NEW_LEVEL_RULES.neighborMin - 1e-12, `dev 1-tile neighbors ${m.neighbor.clears}/${m.neighbor.n} = ${pct(m.neighbor)} (need ≥${NEW_LEVEL_RULES.neighborMin * 100}%)`)
    add('ablation', m.ablation.clears === 0, `dev minus one move: ${m.ablation.clears}/${m.ablation.n} clear (need 0)`)
    add('threeStar', m.threeStar, m.threeStar ? 'a single run earns Clear·Gem·Par' : 'no known run earns all three stars')
  }
  return { id: m.id, tier: m.tier, pass: checks.every((c) => c.pass), checks }
}

export interface ShareVerdict {
  tier: Tier
  pass: boolean
  detail: string
}

/** 등급별 '함정 있는 판' 비율 — 판 묶음 기준(D-1202-03: intro 0%, mid 40%, hard 60%+, 피날레 100%). legacy는 뺀다. */
export function judgeShares(all: readonly LevelMetrics[]): ShareVerdict[] {
  const out: ShareVerdict[] = []
  for (const tier of TIERS) {
    const need = TIER_RULES[tier].decoyShare
    const ms = all.filter((m) => m.tier === tier && !m.legacy)
    if (ms.length === 0 || need === 0) continue
    const have = ms.filter((m) => m.decoys.length > 0 && m.decoys.every((d) => d.parClears === 0)).length
    const share = have / ms.length
    out.push({ tier, pass: share >= need - 1e-12, detail: `${tier}: ${have}/${ms.length} levels have a working decoy = ${(share * 100).toFixed(0)}% (need ≥${need * 100}%)` })
  }
  return out
}

export function formatVerdict(v: Verdict, m: LevelMetrics): string {
  const lines = [`${v.pass ? 'PASS' : 'FAIL'}  ${m.id}  tier ${v.tier}${m.legacy ? ' (legacy)' : ''}  par ${m.par}  (${m.sims} sims)`]
  for (const c of v.checks) lines.push(`  ${c.pass ? 'ok  ' : 'FAIL'}  ${c.id.padEnd(10)} ${c.detail}`)
  lines.push(`  info  random ${pct(m.random)}${m.random.exhaustive ? ' (exhaustive)' : ''} · knower ${m.knower ? pct(m.knower) : '—'} · clusters ${m.clusters} · order ${m.order} · neighbor ${pct(m.neighbor)} · 3★ ${m.threeStar ? 'yes' : 'no'}`)
  return lines.join('\n')
}
