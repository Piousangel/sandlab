/** /learn 기사 레지스트리. 새 글 = src/content/learn/*.ts 하나 + 여기 한 줄. 순서 = 허브 노출 순서. */
import type { Article } from './types'
import { margolus } from '@/content/learn/margolus'
import { materialsAsData } from '@/content/learn/materials-as-data'
import { history } from '@/content/learn/history'
import { howSpillPuzzlesAreChecked } from '@/content/learn/how-spill-puzzles-are-checked'
// 장문 2차분(D-1203-06) 자리 — 편별 PR이 서로 충돌하지 않게 자기 번호 줄 하나만 import로 바꾼다(줄 사이 빈 줄은 지우지 않는다).
import { howWaterFlowsInSpill } from '@/content/learn/how-water-flows-in-spill'

import { spillReactionRules } from '@/content/learn/spill-reaction-rules'

import { howSandPilesInSpill } from '@/content/learn/how-sand-piles-in-spill'

import { iceSteamAndLava } from '@/content/learn/ice-steam-and-lava'

import { acidVersusStone } from '@/content/learn/acid-versus-stone'

import { measuringPuzzleDifficulty } from '@/content/learn/measuring-puzzle-difficulty'

export const ARTICLES: Article[] = [
  margolus,
  materialsAsData,
  history,
  howSpillPuzzlesAreChecked,
  // 아래도 같은 규칙: 자기 번호 줄만 바꾼다.
  howWaterFlowsInSpill,

  spillReactionRules,

  howSandPilesInSpill,

  iceSteamAndLava,

  acidVersusStone,

  measuringPuzzleDifficulty,
]

export function articleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug)
}

export function wordCount(a: Article): number {
  return a.sections
    .flatMap((s) => [s.heading, ...s.paragraphs])
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
}
