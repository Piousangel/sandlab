'use client'

/**
 * /play 'All levels' 목록(#413). 정적 HTML은 예전 PlayGallery 목록과 같은 마크업이다(검색 본문·링크·단어 수 그대로).
 * 마운트 뒤 잠긴 판에만 꼬리표를 붙인다. 잠김 판정은 맵(galleryWorlds)·직접 URL 띠(LockBand)와 같은 catalog.levelUnlocked 하나다
 * (lockInfo = 잠겼을 때만 값). Think path 레인 규칙이 걸린 판은 W1 진척 대신 남은 레슨 판을 말한다(D-1217-01).
 * 링크는 그대로 둔다: 잠긴 판도 직접 열면 띠와 함께 플레이된다(D-1212-01 B안 — 검색·런칭 유입을 끊지 않는다).
 */
import { lockInfo, viaText } from '@/lib/spill/client/catalog'
import type { PlayGalleryLevel } from '../shell/playTypes'
import { clampStars } from './galleryModel'
import { useStars } from './useStars'

export function LevelIndex({ levels }: { levels: PlayGalleryLevel[] }) {
  return <LevelIndexView levels={levels} stars={useStars(levels.map((l) => l.id))} />
}

/** 그리기만(정적 렌더·테스트용). stars = null이면 기록을 모르는 상태(정적 HTML) — 꼬리표 없음. */
export function LevelIndexView({ levels, stars }: { levels: PlayGalleryLevel[]; stars: Record<string, number> | null }) {
  const of = (id: string) => clampStars(stars?.[id])
  return (
    <section className="sl-pg-index" aria-labelledby="sl-pg-index-h">
      <h2 id="sl-pg-index-h">All levels</h2>
      <ol>
        {levels.map((l) => {
          const lock = stars ? lockInfo(l.id, levels, of) : null
          return (
            <li key={l.id}>
              <a href={`/play/${l.id}`}>
                {l.id} {l.name}
              </a>
              <span> — {l.line}</span>
              {l.guide && (
                <>
                  {' '}
                  <a href={`/play/${l.id}/guide`} className="sl-pg-guide">
                    Guide
                  </a>
                </>
              )}
              {lock && (
                <span className="sl-pg-index-lock" data-locked="">
                  {' '}
                  {lock.via ? `Locked: ${viaText(lock.via)}.` : `Locked: ${lock.have} of ${lock.need} World ${lock.world - 1} rooms cleared.`}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
