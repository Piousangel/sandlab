/**
 * 레벨 정의 포맷 (§7.5). 좌표·rect는 전부 타일 단위(40×60), 셀 좌표는 ×4.
 * defineLevel은 형태 검사만 하고 정의를 그대로 돌려준다 — 파싱은 parse.ts.
 */
import type { MatSlug } from '../sim/materials'
import type { Tier } from '../difficulty/rules'

/** [tx, ty, tw, th] 타일 단위 */
export type TileRect = [number, number, number, number]

export interface SpoutDef {
  mat: MatSlug
  /** 틱당 방출 셀 수(그룹 전체 합) */
  rate: number
  /** 총 방출량 */
  total: number
}

export type TargetKind = 'fill' | 'ignite' | 'reach' | 'protect' | 'bad'

export interface TargetDef {
  id: string
  kind: TargetKind
  rect: TileRect
  mat?: MatSlug
  need?: number
  holdTicks?: number
}

export interface GemDef {
  rect: TileRect
  mat: MatSlug
}

export type Verb = 'dig' | 'drop' | 'line' | 'trigger'

/**
 * 리플레이·개발자 해 액션 튜플: [tick, verb, tx, ty, tx2, ty2, arg?]
 * drop의 arg = 'spark'|'ice'|'acid', line의 arg = 'fuse'|'plank', trigger의 arg = gate 이름.
 */
export type ActionTuple = [number, Verb, number, number, number, number, string?]

export interface GateWindow {
  from: number
  to?: number
  after?: string
}

export interface LevelDef {
  id: string
  v: number
  world: number
  name: string
  salt: number
  legend: Record<string, string>
  map: string
  spouts?: Record<string, SpoutDef>
  targets: TargetDef[]
  gems?: GemDef[]
  verbs?: {
    dig?: { maxLen: number } | null
    drop?: { kind: 'spark' | 'ice' | 'acid'; charges: number } | null
    line?: { mat: 'fuse' | 'plank'; maxLen: number; charges?: number } | null
    trigger?: string[] | null
  }
  gateWindows?: Record<string, GateWindow>
  legalTiles?: 'auto'
  par?: { moves: number; secs: number }
  dev?: ActionTuple[]
  hint?: string
  /**
   * 2단 힌트(구역) — mid·hard 판에서 1단(`hint`, 원리)을 연 뒤 실패 4회부터 버튼으로 연다(카드 #199, D-1202-08).
   * 동작이나 정답 칸을 말하지 않는다. 기존 판에 적으면 lh가 바뀌므로 새 판에만 쓴다.
   */
  hintZone?: string
  /**
   * 난도 등급(D-1202-03, src/lib/spill/difficulty/rules.ts). 새 판은 필수, 기존 17판은 LEGACY_INTRO 목록으로 intro —
   * 기존 판 정의에 적으면 lh가 바뀌어 기록·리플레이가 깨진다.
   */
  tier?: Tier
  /** 첫 직관 수 함정: 각 항목은 첫 수(들). 이걸 고정하면 par 안 클리어가 0이어야 한다(`pnpm spill:difficulty` M4). */
  decoys?: ActionTuple[][]
  /** 계획 표본: 원리는 알지만 조합은 모르는 사람이 둘 par수 계획 후보 집합(M3). 재현되게 데이터로 적는다. */
  knower?: ActionTuple[][]
}

function checkRect(r: TileRect, what: string): void {
  if (r.length !== 4 || r.some((n) => !Number.isInteger(n))) throw new Error(`${what}: rect must be 4 integers (tiles)`)
  if (r[2] < 2 || r[3] < 2) throw new Error(`${what}: sensor rect must be at least 2×2 tiles (§4.2)`)
}

export function defineLevel(def: LevelDef): LevelDef {
  if (!def.id) throw new Error('level id required')
  if (!Number.isInteger(def.salt) || def.salt < 0) throw new Error(`${def.id}: salt must be a non-negative integer`)
  for (const t of def.targets) checkRect(t.rect, `${def.id} target ${t.id}`)
  for (const [i, g] of (def.gems ?? []).entries()) checkRect(g.rect, `${def.id} gem ${i}`)
  const tap = def.verbs?.trigger ?? []
  for (const [g, w] of Object.entries(def.gateWindows ?? {})) {
    if (!tap.includes(g)) throw new Error(`${def.id}: gateWindows.${g} is not a tappable gate`)
    if (w.after !== undefined && (w.after === g || !tap.includes(w.after))) throw new Error(`${def.id}: gateWindows.${g}.after must name another tappable gate`)
    if (!Number.isInteger(w.from) || w.from < 0) throw new Error(`${def.id}: gateWindows.${g}.from must be a non-negative integer`)
    if (w.to !== undefined && (!Number.isInteger(w.to) || w.to < w.from)) throw new Error(`${def.id}: gateWindows.${g}.to must be an integer ≥ from`)
  }
  for (const [what, plans] of [['decoys', def.decoys], ['knower', def.knower]] as const)
    for (const [i, plan] of (plans ?? []).entries())
      if (plan.length === 0 || (def.par && plan.length > def.par.moves)) throw new Error(`${def.id}: ${what}[${i}] must have 1..par moves`)
  return def
}
