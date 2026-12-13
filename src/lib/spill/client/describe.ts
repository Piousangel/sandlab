import type { LevelDef, TargetDef } from '../level/define'
import { parseLevel } from '../level/parse'
import { MATS, M } from '../sim/materials'
import { formatMoves } from '../play/score'

export interface LevelDescription {
  summary: string
  goals: string[]
  warnings: string[]
  verbs: string[]
  materials: string[]
  par: string | null
}

const STATIC_HIDDEN = new Set<number>([M.empty, M.wall, M.spout, M.vent])

export function goalText(t: TargetDef): string {
  const mat = t.mat ?? ''
  switch (t.kind) {
    case 'fill': return `Fill the pot with ${t.need ?? 1} cells of ${mat}`
    case 'ignite': return 'Light the torch'
    case 'reach': return `Ring the bell with ${mat && mat !== 'empty' ? mat : 'steam'}`
    case 'protect': return `Keep the crate intact for ${((t.holdTicks ?? 0) / 60).toFixed(1)}s`
    case 'bad': return `Keep ${mat} out of the skull pot`
  }
}

export function verbText(def: LevelDef): string[] {
  const v = def.verbs ?? {}
  const out: string[] = []
  if (v.dig) out.push(`Dig: drag a straight line through dirt, up to ${v.dig.maxLen} tiles long`)
  if (v.drop) out.push(`${cap(v.drop.kind)}: tap to place ${v.drop.kind} on an empty spot (${v.drop.charges} ${v.drop.charges === 1 ? 'charge' : 'charges'})`)
  if (v.line) out.push(`${cap(v.line.mat)}: drag to lay ${v.line.mat} across empty space, up to ${v.line.maxLen} tiles`)
  if (v.trigger && v.trigger.length) out.push(`Gate: tap a gate while the level runs (or is paused) to open it`)
  return out
}

/**
 * 메시지 판 L1(첫 수 전 목표 한 문장, 카드 #215·D-1203-03). 수치는 목표 칩이 보이므로 빼고 '무엇을'만 — 판마다 손으로 쓰지 않는다
 * (같은 출처 → 정답 누설 위험 0). 같은 목표가 여럿이면 묶고(both·all N), 해골 냄비가 있으면 ', not the skull pot'.
 * 가장 좁은 판(375×667 액자 256px, 15px 굵게)에서 한 줄 — e2e(message-line)가 잘림 0을 본다.
 */
export function goalBrief(def: LevelDef): string {
  const goals = def.targets.filter((t) => t.kind !== 'bad')
  const bad = goals.length !== def.targets.length
  const groups = new Map<string, TargetDef[]>()
  for (const t of goals) {
    const k = `${t.kind}:${t.mat ?? ''}`
    groups.set(k, [...(groups.get(k) ?? []), t])
  }
  const many = (n: number, one: string, plural: string) => (n === 1 ? `the ${one}` : n === 2 ? `both ${plural}` : `all ${n} ${plural}`)
  const parts = [...groups.values()].map((g) => {
    const t = g[0]
    const mat = t.mat && t.mat !== 'empty' ? t.mat : null
    switch (t.kind) {
      case 'fill': return `Fill ${many(g.length, 'pot', 'pots')}${bad ? '' : ` with ${mat ?? 'water'}`}`
      case 'ignite': return `Light ${many(g.length, 'torch', 'torches')}`
      case 'reach': return `Ring ${many(g.length, 'bell', 'bells')}${bad ? '' : ` with ${mat ?? 'steam'}`}`
      case 'protect': return `Keep ${many(g.length, 'crate', 'crates')} intact`
      default: return ''
    }
  })
  const head = parts.length ? parts.map((p, i) => (i === 0 ? p : p.charAt(0).toLowerCase() + p.slice(1))).join(' and ') : 'Keep the skull pot empty'
  return bad && parts.length ? `${head}, not the skull pot` : head
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * 메시지 판 L2(첫 수 전 동사 사용법 한 줄, #215). 이름은 도구 버튼 라벨(view.ts trayVerbs)과 같다 — Dig·Spark·Fuse·Plank·Gate.
 * 동사가 하나면 언제 Run을 누르나까지 한 문장, 둘 이상이면 'Dig: drag dirt · Gate: tap as it runs'처럼 짧게(375×667 판 한 줄).
 * 자세한 설명은 verbText(본문·SEO) 그대로.
 */
export function verbBrief(def: LevelDef): string {
  const v = def.verbs ?? {}
  const gate = !!(v.trigger && v.trigger.length)
  const one: string[] = []
  const many: string[] = []
  if (v.dig) {
    one.push('Dig: drag through dirt, then Run')
    many.push('Dig: drag dirt')
  }
  if (v.drop) {
    one.push(`${cap(v.drop.kind)}: tap a spot, then Run`)
    many.push(`${cap(v.drop.kind)}: tap a spot`)
  }
  if (v.line) {
    one.push(`${cap(v.line.mat)}: drag a line, then Run`)
    many.push(`${cap(v.line.mat)}: drag a line`)
  }
  if (gate) {
    one.push('Gate: press Run, then tap it')
    many.push('Gate: tap as it runs')
  }
  return one.length === 1 ? one[0] : many.join(' · ')
}

function materialsOf(def: LevelDef): string[] {
  try {
    const p = parseLevel(def)
    const seen = new Set<number>()
    for (let i = 0; i < p.mat.length; i++) seen.add(p.mat[i])
    for (const s of p.spouts) seen.add(s.mat)
    return [...seen].filter((m) => !STATIC_HIDDEN.has(m)).sort((a, b) => a - b).map((m) => MATS[m].slug)
  } catch {
    return []
  }
}

/** 같은 목표가 여러 번(항아리 여러 개)이면 한 문장으로 — 요약에서 같은 문장이 두 번 나오지 않게(#204 리뷰) */
function goalsOnce(goals: string[]): string[] {
  const n = new Map<string, number>()
  for (const g of goals) n.set(g, (n.get(g) ?? 0) + 1)
  return [...n].map(([g, k]) => (k === 1 ? g : g.startsWith('Fill the pot ') ? g.replace('Fill the pot ', `Fill each of the ${k} pots `) : `${g} (${k} times)`))
}

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

export function describeLevel(def: LevelDef): LevelDescription {
  const goals = def.targets.filter((t) => t.kind !== 'bad').map(goalText)
  const warnings = def.targets.filter((t) => t.kind === 'bad').map(goalText)
  const verbs = verbText(def)
  const materials = materialsOf(def)
  const par = def.par ? `Par: ${formatMoves(def.par.moves)} in ${def.par.secs.toFixed(1)}s` : null
  const gems = def.gems?.length ?? 0
  const lines = [
    `${def.id} ${def.name} is a falling-sand physics puzzle in Sandlab Spill, world ${def.world}.`,
    // 목표·피할 것은 How to win 줄과 같은 문장을 되풀이하지 않게 이어 쓴다(#227 PR3 단언 6, D-1203-07 'About의 중복 문장은 고유 문장으로')
    goals.length ? `Your goal: ${lowerFirst(goalsOnce(goals).join(', then '))}.` : '',
    warnings.length ? `Watch out: ${lowerFirst(warnings.join(', and '))}.` : '',
    materials.length ? `The scene is built from ${materials.join(', ')}.` : '',
    `Plan your moves while the scene is frozen, then press Run and watch the materials do the work. Every action counts as one move, Undo is free before you run, and Retry keeps your placements.`,
    gems ? `Collect ${gems === 1 ? 'the gem' : `all ${gems} gems`} for the second star.` : '',
    par ? `${par} earns the third star.` : '',
  ]
  return { summary: lines.filter(Boolean).join(' '), goals, warnings, verbs, materials, par }
}
