'use client'

import { useEffect, useState } from 'react'
import { loadRecord } from '@/lib/spill/play/progress'
import { starCount } from '@/lib/spill/play/score'

/**
 * 이 브라우저의 판별 별 수(기록 있는 판만). 정적 HTML·첫 렌더는 null(기록을 모른다) → 마운트 뒤 읽는다.
 * 목록(LevelIndex)·직접 URL 띠(LockBand)가 쓴다. 저장 키(spill.v1.lvl.*)는 읽기만.
 * 판을 깨고 뒤로가기로 돌아오면 bfcache 페이지가 그대로 보인다 — 그때 다시 읽는다(PlayWorlds와 같음).
 */
export function useStars(ids: readonly string[]): Record<string, number> | null {
  const [stars, setStars] = useState<Record<string, number> | null>(null)
  const key = ids.join(',')
  useEffect(() => {
    const read = () => {
      const out: Record<string, number> = {}
      for (const id of key ? key.split(',') : []) {
        const r = loadRecord(id)
        if (r) out[id] = starCount(r.stars)
      }
      setStars(out)
    }
    read()
    const onShow = (e: PageTransitionEvent) => e.persisted && read()
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [key])
  return stars
}
