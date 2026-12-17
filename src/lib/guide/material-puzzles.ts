/**
 * 재료 → 그 재료를 쓰는 공개 퍼즐(#483). /materials/<slug>의 'Puzzles with <재료>' 줄이 쓴다.
 *
 * 손으로 적지 않는다: 레벨 화면 Materials 목록(describeLevel(level).materials — /play/<id>가 이미 공개하는 값)을 뒤집는다.
 * 그래서 레벨 화면의 재료 링크와 재료 쪽의 퍼즐 링크가 늘 서로 맞는다(테스트가 대조한다).
 * 공개 판 = LEVELS(= /play/<id> 정적 쪽·sitemap 목록). 미공개 판(2-10·2-11 …)은 정의가 LEVELS 밖에 있어 자동으로 빠지고,
 * 공개 PR에서 LEVELS에 들어오는 날 레벨 화면과 함께 여기에도 생긴다.
 * 판 id·이름만 내보낸다 — 풀이·배치·지형·장치·원리는 이 모듈 밖으로 나가지 않는다.
 */
import type { LevelDef } from '@/lib/spill/level/define'
import { LEVELS } from '@/lib/spill/levels'
import { ordered } from '@/lib/spill/client/catalog'
import { describeLevel } from '@/lib/spill/client/describe'

export interface PuzzleLink {
  id: string
  name: string
}

/** 재료 slug → 그 재료가 장면에 있는 판들(/play 목록 순서). 쓰는 판이 없는 재료는 키가 없다. */
export function puzzlesByMaterial(levels: readonly LevelDef[] = LEVELS): Map<string, PuzzleLink[]> {
  const out = new Map<string, PuzzleLink[]>()
  for (const level of ordered(levels)) {
    for (const slug of describeLevel(level).materials) {
      const list = out.get(slug) ?? []
      list.push({ id: level.id, name: level.name })
      out.set(slug, list)
    }
  }
  return out
}

/** 재료 하나의 공개 판 목록 — 없으면 빈 배열(그 재료 쪽은 줄을 그리지 않는다) */
export function puzzlesWith(slug: string, levels: readonly LevelDef[] = LEVELS): PuzzleLink[] {
  return puzzlesByMaterial(levels).get(slug) ?? []
}
