'use client'

/**
 * /play/[id] 잠긴 판 안내 띠(#413, D-1212-01 B안). 직접 URL로 들어와도 플레이는 막지 않는다.
 * 맵과 같은 잠김 판정(catalog.levelUnlocked·lockInfo)과 같은 문장(sealText)을 보여 주고, 앞 월드에서 깰 방 하나로 가는 링크를 둔다.
 * - 정적 HTML에는 아무것도 없다(기록을 모름). 그래서 검색 본문·단어 수가 그대로다. 마운트 뒤 이 판이 잠겨 있을 때만 그린다.
 * - 자리는 설명 패널(aside) 맨 위다. 보드·메시지 줄·도구 트레이 높이를 건드리지 않는다(ui-e2e 단언). 링크 높이는 44px.
 * - 데일리는 이 띠를 넘기지 않는다(데일리 판은 누구에게나 열려 있다).
 * - Think path 레인 규칙이 걸린 판(레슨 둘째 판·W2 think 판, D-1217-01)은 'Clear 2-5 first' 한 문장과 그 판 링크만 —
 *   'World 1 rooms cleared' 머리와 W1 진척은 띄우지 않는다(그 판을 여는 길은 레슨이다).
 */
import { lockInfo, viaText, type LevelRef } from '@/lib/spill/client/catalog'
import { sealText } from './galleryModel'
import { useStars } from './useStars'

export interface LockBandLevel extends LevelRef {
  name: string
}

export function LockBand({ id, levels }: { id: string; levels: LockBandLevel[] }) {
  return <LockBandView id={id} levels={levels} stars={useStars(levels.map((l) => l.id))} />
}

/** 그리기만(정적 렌더·테스트용). stars = null이면 기록을 모르는 상태(정적 HTML) — 아무것도 그리지 않는다. */
export function LockBandView({ id, levels, stars }: { id: string; levels: LockBandLevel[]; stars: Record<string, number> | null }) {
  if (!stars) return null
  const lock = lockInfo(id, levels, (x) => stars[x] ?? 0)
  if (!lock) return null
  if (lock.via) {
    const lesson = levels.find((l) => l.id === lock.via![0])
    return (
      <div className="sl-sp-lockband" data-sl-lockband="" data-via="" role="note">
        <p>{viaText(lock.via)}.</p>
        {lesson && (
          <a href={`/play/${lesson.id}`}>
            Play {lesson.id} {lesson.name}
          </a>
        )}
      </div>
    )
  }
  const next = levels.find((l) => l.id === lock.from[0])
  return (
    <div className="sl-sp-lockband" data-sl-lockband="" role="note">
      <p className="sl-sp-lockband-h">
        World {lock.world - 1} rooms cleared: {lock.have} / {lock.need}
      </p>
      <p>{sealText({ world: lock.world, sealed: lock })} You can still play this room.</p>
      {next && (
        <a href={`/play/${next.id}`}>
          Play {next.id} {next.name}
        </a>
      )}
    </div>
  )
}
