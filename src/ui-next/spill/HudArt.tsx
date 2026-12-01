/**
 * 플레이 HUD v3 일러스트(카드 #163) — 항아리 게이지·찍어 만든 모래 별. 이모지·글리프 없이 SVG만.
 * 별은 상태마다 '모양'이 다르다(색만 바꾸지 않는다): open = 윤곽만, got = 채운 면 + 아랫면 그늘 + 깎은 윗면(밝은 면, 광택 획 없음 — 카드 #168),
 * lost = 돌에 새긴 음각 윤곽(밝은 아랫선 + 어두운 선) + 곧은 빗금 하나(카드 #168 — 점선·금 낙서는 '로딩 아이콘'처럼 보였다).
 */
import { useId } from 'react'
import type { StarState } from './hudModel'

/** 항아리 안쪽(채움이 차오르는 칸) — viewBox 0 0 28 34 기준. 테스트가 같은 값으로 채움 높이를 잰다. */
export const JAR_IN = { top: 8, bottom: 32 } as const

const JAR_BODY = 'M8 6h12v1.6c4.2 1.8 6.6 5.6 6.6 10.6v7.4c0 3.9-3 6.9-6.9 6.9H8.3c-3.9 0-6.9-3-6.9-6.9v-7.4c0-5 2.4-8.8 6.6-10.6z'

/** 채움 비율(0~1)만큼 물이 차오르는 항아리. 높이 = (bottom-top) × frac — 숫자는 옆 글자가 보조한다. */
export function JarGauge({ frac, fill, bad, size = 30 }: { frac: number; fill: string; bad?: boolean; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const f = Math.max(0, Math.min(1, Number.isFinite(frac) ? frac : 0))
  const h = (JAR_IN.bottom - JAR_IN.top) * f
  const y = JAR_IN.bottom - h
  return (
    <svg className="sl-sp-jar" width={size * (28 / 34)} height={size} viewBox="0 0 28 34" aria-hidden data-bad={bad ? '1' : undefined}>
      <defs>
        <clipPath id={`j${id}`}>
          <path d={JAR_BODY} />
        </clipPath>
      </defs>
      <path d={JAR_BODY} className="sl-sp-jar-body" />
      <g clipPath={`url(#j${id})`}>
        <rect className="sl-sp-jar-fill" x="0" y={y.toFixed(3)} width="28" height={h.toFixed(3)} fill={bad ? '#C2412D' : fill} />
        {h > 0.5 && <rect x="0" y={y.toFixed(3)} width="28" height="1.2" fill="#fff" opacity="0.35" />}
        <path d="M5 14c0-2.4 1.2-4.4 3-5.4" className="sl-sp-jar-shine" />
      </g>
      <path d={JAR_BODY} className="sl-sp-jar-line" />
      <rect x="6.5" y="2" width="15" height="4.6" rx="1.6" className="sl-sp-jar-lip" />
      {bad && <path d="M10.5 17.5l7 7M17.5 17.5l-7 7" className="sl-sp-jar-x" />}
    </svg>
  )
}

const STAR = 'M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.6l-5.1 2.8 1.1-5.8-4.3-4 5.8-.7z'

export function StarMark({ state, size = 20 }: { state: StarState; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg className="sl-sp-starmark" width={size} height={size} viewBox="0 0 20 20" aria-hidden data-shape={state}>
      {state === 'got' && (
        <>
          <clipPath id={`s${id}`}>
            <path d={STAR} />
          </clipPath>
          <path d={STAR} className="sl-sp-star-face" />
          {/* 아랫면 그늘(찍어 만든 모래 별의 1단 어두운 면) — 별 안으로만 */}
          <rect x="0" y="10.4" width="20" height="10" className="sl-sp-star-shade" clipPath={`url(#s${id})`} />
          {/* 깎은 윗면: 별 왼쪽 위 두 면을 한 단 밝게(찍어 만든 모래 별의 각) — 빛선 획 대신 면 */}
          <path d="M10 1.6L10 9.6L1.7 7.6L7.5 6.9z" className="sl-sp-star-facet" />
          <path d={STAR} className="sl-sp-star-edge" />
        </>
      )}
      {state === 'open' && <path d={STAR} className="sl-sp-star-open" />}
      {state === 'lost' && (
        <>
          <path d={STAR} className="sl-sp-star-lost-lo" transform="translate(0 0.9)" />
          <path d={STAR} className="sl-sp-star-lost" />
          <path d="M4.2 15.6L15.8 4.4" className="sl-sp-star-crack" />
        </>
      )}
    </svg>
  )
}

/** par 대비 표식(결과 시트 기록 칸, 카드 #164) — 이내 = 체크, 넘음·놓침 = 짧은 가로 획 둘(X). 글리프 없이 SVG. */
export function TallyMark({ ok, size = 12 }: { ok: boolean; size?: number }) {
  return (
    <svg className="sl-sp-tally" width={size} height={size} viewBox="0 0 12 12" aria-hidden data-ok={ok ? '1' : undefined}>
      {ok ? <path d="M2.2 6.4l2.5 2.4 5-5.6" /> : <path d="M3 3l6 6M9 3l-6 6" />}
    </svg>
  )
}
