/**
 * 플레이 HUD v3(카드 #163, 시안 A2「모래 길」)의 순수 모델 — 별 조건 칩 상태·제목 위 'World · Room' 줄·항아리 물색.
 * 테스트가 직접 부른다(렌더 없이 상태 전이 확인).
 */
import { overPar } from '@/lib/spill/play/score'
import { worldName } from '@/lib/spill/client/catalog'
import type { Phase } from '@/lib/spill/play/controller'

/** open = 아직 가능(빈 별), got = 얻음(채운 별), lost = 이번 판에서는 못 얻음(금 간 별). 색이 아니라 별 모양이 바뀐다. */
export type StarState = 'open' | 'got' | 'lost'

export interface StarCond {
  key: 'clear' | 'gem' | 'par'
  /** 칩 글자(≥13px). */
  label: string
  /** 칩에 붙이는 기준값(Par 1/4.7s — 390·1440 같은 꼴). 없으면 null. */
  detail: string | null
  state: StarState
  /** 접근 이름(상태 포함). */
  aria: string
  /** 레벨 카드 줄 글자(#227 PR3) — 'Clear the room' · 'Collect the gem' · 'Par 2 moves in 5.3s'. */
  text: string
}

export interface StarInput {
  phase: Phase
  gemsGot: number
  gemTotal: number
  moves: number
  ticks: number
  par: { moves: number; secs: number } | null
}

const STATE_WORD: Record<StarState, string> = { open: 'not yet', got: 'earned', lost: 'missed this run' }

/**
 * 결과 별(score.ts stars)과 같은 규칙을 플레이 중에 미리 보인다:
 * - Clear: 클리어하면 got.
 * - Gem: 보석을 다 모으면 got(보석 없는 레벨은 클리어 때 got — 결과 별과 같다). 다 못 모으고 클리어하면 lost(결과 시트 별과 같은 모양, 카드 #164).
 * - Par: 수·시간 중 하나라도 넘으면 lost, 넘지 않고 클리어하면 got. par 없는 레벨은 lost(얻을 수 없음).
 */
export function starConds(i: StarInput): StarCond[] {
  const cleared = i.phase === 'cleared'
  const clear: StarState = cleared ? 'got' : 'open'
  const gemsAll = i.gemTotal === 0 ? cleared : i.gemsGot >= i.gemTotal
  const gem: StarState = gemsAll ? 'got' : cleared ? 'lost' : 'open'
  let par: StarState = 'lost'
  let detail: string | null = null
  if (i.par) {
    // 결과 별(score.ts)과 같은 기준: moves ≤ par.moves && ticks ≤ parTicks(secs)
    const o = overPar(i.moves, i.ticks, i.par)
    const over = o.moves || o.time
    par = over ? 'lost' : cleared ? 'got' : 'open'
    // 390·1440·진행 줄과 같은 꼴 '1/4.7s'(카드 #168)
    detail = `${i.par.moves}/${i.par.secs.toFixed(1)}s`
  }
  const gemWord = i.gemTotal > 1 ? `Collect all ${i.gemTotal} gems` : i.gemTotal === 1 ? 'Collect the gem' : 'No gems here'
  const parWord = i.par ? `Par: ${i.par.moves} ${i.par.moves === 1 ? 'move' : 'moves'} in ${i.par.secs.toFixed(1)}s` : 'No par for this level'
  return [
    { key: 'clear', label: 'Clear', detail: null, state: clear, aria: `Star: clear the level, ${STATE_WORD[clear]}`, text: 'Clear the room' },
    { key: 'gem', label: 'Gem', detail: null, state: gem, aria: `Star: ${gemWord}, ${STATE_WORD[gem]}`, text: gemWord },
    { key: 'par', label: 'Par', detail, state: par, aria: `Star: ${parWord}, ${STATE_WORD[par]}`, text: parWord.replace('Par: ', 'Par ') },
  ]
}

/**
 * HUD에 실제로 그리는 칩(카드 #168): 보석 없는 레벨(데일리·2-4 등)은 Gem 칩을 뺀다 — 모을 것이 없는데 '아직'으로 뜨지 않게.
 * 상태 규칙은 starConds 그대로(결과 시트는 보석 없는 방의 Gem 별을 'None · free star'로 따로 설명한다).
 */
export function hudConds(i: StarInput): StarCond[] {
  const all = starConds(i)
  return i.gemTotal > 0 ? all : all.filter((c) => c.key !== 'gem')
}

/** 레벨 배지 '1-3' → 'World 1 · Flow · Room 3'(세계 이름 — /play 목록과 같은 이름, #227 PR2). 데일리(No.N) 등 다른 배지는 그대로. */
export function worldRoom(badge: string | null): string | null {
  if (!badge) return null
  const m = /^(\d+)-(\d+)$/.exec(badge)
  return m ? `World ${m[1]} · ${worldName(Number(m[1]))} · Room ${m[2]}` : badge
}

/** 항아리 안 재료색(HUD 그림 전용 — 보드 셀 렌더 팔레트와 무관, D-1130-01 불변). */
const MAT_FILL: Record<string, string> = {
  water: '#3C8DE8',
  sand: '#D9A54A',
  oil: '#6B5432',
  lava: '#D9541E',
  acid: '#6FBF3A',
  steam: '#B9C7D3',
}
export function jarFill(label: string): string {
  const mat = label.split(' · ')[1]?.trim() ?? ''
  return MAT_FILL[mat] ?? '#3C8DE8'
}
