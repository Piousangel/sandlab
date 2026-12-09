import type { LevelDef, TargetDef } from '../level/define'
import type { PlayState } from '../play/controller'

export const DOCK_ROW_H = 21
export const DOCK_PAD = 20
export const DOCK_COMPACT_MIN = 30
/** 목표 칩 한 줄 실제 높이(GoalDock: 링 28 + padding 4 + border 4). 이 값 + 여유 8이면 full. */
export const DOCK_CHIP_H = 36
export const DOCK_FULL_MIN = DOCK_CHIP_H + 8

export type DockMode = 'full' | 'compact' | null

export interface DockRow {
  kind: 'goal' | 'bad'
  label: string
  value: string
  frac: number
  done: boolean
  /** 실패 원인 '물 미도달'의 마른 목표(#199) — 목표 칩만 강조, 보드 위 표시 없음 */
  dry?: boolean
  /** 화면 x(타일) — 칩을 보드의 왼쪽→오른쪽 순서로(#215). 없으면 지금 순서. */
  x?: number
  /**
   * 해골 냄비만(#216): 실패 임계(need) 대비 진행. hit = 임계에 닿음(= 실패 사유 bad), warn = 튄 물이 조금 닿았지만 임계 미만(실패 아님).
   * 예전에는 progress > 0이면 'hit'이라 2-8 정답 클리어 중에도 해골이 맞은 것처럼 보였다.
   */
  skull?: SkullState
  /**
   * 칩에 보이는 수치(#227 PR2, D-1203-09) — 해골 칩도 낱말('safe'·'hit') 대신 '32/32'처럼 수치로. value(접근 이름·하네스 계약)는 그대로.
   * 없으면 value를 보인다(옛 호출).
   */
  num?: string
}

export type SkullState = 'safe' | 'warn' | 'hit'

/** 해골 칩 상태 — 임계(need)에 닿았거나 판정이 latched면 hit, 조금이라도 닿았으면 warn */
export function skullState(progress: number, need: number, latched = false): SkullState {
  if (latched || progress >= need) return 'hit'
  return progress > 0 ? 'warn' : 'safe'
}

export function dockMode(space: number, rows: number): DockMode {
  void rows // 칩은 한 줄(가로 스크롤)이라 목표 수와 무관하게 높이는 일정
  if (space >= DOCK_FULL_MIN) return 'full'
  return space >= DOCK_COMPACT_MIN ? 'compact' : null
}

export function dockSummary(rows: DockRow[]): string {
  const goals = rows.filter((r) => r.kind === 'goal')
  const done = goals.filter((r) => r.done).length
  const pots = goals.every((r) => /\bpot\b/i.test(r.label.split(' · ')[0]))
  const noun = pots ? (goals.length === 1 ? 'pot' : 'pots') : goals.length === 1 ? 'goal' : 'goals'
  return `${done}/${goals.length} ${noun}`
}

const NOUN: Record<TargetDef['kind'], string> = { fill: 'pot', ignite: 'torch', reach: 'bell', protect: 'crate', bad: 'skull pot' }
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * 목표 이름 = 화면 위치 명사(카드 #215·D-1203-03): 보드에 번호가 없으니 'Pot 2' 대신 'Right pot'.
 * 목표 둘이면 가로로 겹치지 않을 때 Left/Right, 세로로 쌓였으면(가로 범위가 겹침) Upper/Lower, 셋이면 Left/Middle/Right(x 순서).
 * 넷 이상은 x 순서 번호. 목표 하나는 'Pot'. 해골 냄비는 'Skull pot'. def.targets 인덱스 순서로 돌려준다.
 */
export function goalNames(def: LevelDef): string[] {
  const out = def.targets.map((t) => capital(NOUN[t.kind]))
  const goals = def.targets.map((t, k) => ({ t, k, cx: t.rect[0] + t.rect[2] / 2, cy: t.rect[1] + t.rect[3] / 2 })).filter((g) => g.t.kind !== 'bad')
  if (goals.length < 2) return out
  const byX = [...goals].sort((a, b) => a.cx - b.cx || a.k - b.k)
  let pos: string[]
  let order = byX
  if (goals.length === 2) {
    const [a, b] = byX
    const stacked = a.t.rect[0] + a.t.rect[2] > b.t.rect[0] && b.t.rect[0] + b.t.rect[2] > a.t.rect[0]
    if (stacked) order = [...goals].sort((p, q) => p.cy - q.cy || p.k - q.k)
    pos = stacked ? ['Upper', 'Lower'] : ['Left', 'Right']
  } else if (goals.length === 3) pos = ['Left', 'Middle', 'Right']
  else pos = byX.map((_, i) => String(i + 1))
  order.forEach((g, i) => {
    out[g.k] = /^\d/.test(pos[i]) ? `${capital(NOUN[g.t.kind])} ${pos[i]}` : `${pos[i]} ${NOUN[g.t.kind]}`
  })
  return out
}

/** 목표 칩의 화면 x(타일, 사각형 가운데) — 칩을 보드의 왼쪽→오른쪽 순서로 놓는다(#215). */
export function goalX(t: TargetDef): number {
  return t.rect[0] + t.rect[2] / 2
}

export function dockRows(s: PlayState, def: LevelDef): DockRow[] {
  const names = goalNames(def)
  return def.targets.map((t, k) => {
    const v = s.targets[k]
    const need = Math.max(1, v?.need ?? t.need ?? 1)
    const progress = Math.max(0, v?.progress ?? 0)
    const frac = Math.min(1, progress / need)
    const x = goalX(t)
    if (t.kind === 'bad') {
      const skull = skullState(progress, need, v?.latched)
      return { kind: 'bad', label: names[k], value: skull === 'warn' ? `${progress}/${need}` : skull, num: `${Math.min(progress, need)}/${need}`, frac, done: false, x, skull }
    }
    const value = t.kind === 'protect' ? `${(Math.min(progress, need) / 60).toFixed(1)}/${(need / 60).toFixed(1)}s` : `${Math.min(progress, need)}/${need}`
    const label = t.kind === 'fill' ? `${names[k]} · ${t.mat ?? ''}` : names[k]
    return { kind: 'goal', label, value, frac: v?.latched ? 1 : frac, done: !!v?.latched, x }
  })
}
