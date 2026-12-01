/**
 * /play 레벨 선택 v3(#161, 시안 A2「모래 길」) 일러스트 SVG — 별·걸쇠·깃발·모래 둔덕.
 * 아이콘 스프라이트(<Icon>)는 한 색(currentColor)이라 재질을 못 낸다 → 여기만 다색 일러스트. 그라데이션 id가 없어(단색 면만)
 * 칸 15개에 같은 SVG를 찍어도 id 충돌이 없다. 모두 장식(aria-hidden) — 상태는 칸의 aria-label이 말한다.
 */

const STAR = 'M12 1.6l3.05 6.5 7.05.86-5.2 4.86 1.36 6.98L12 17.3l-6.26 3.5 1.36-6.98L1.9 8.96l7.05-.86z'

/**
 * 찍어 만든 모래/점토 별(R1 r2 #1): 광택 그라데이션·하이라이트 점 없음. 앰버 단색 + 윗면 밝은 1px 선 + 아랫면 어두운 면 1단 + 모래 알갱이.
 * 빈 별 = 판에 눌린 음각 홈(속이 빈 윤곽 + 안쪽 그림자 + 아래 반사선) — 채운 별과 '형태'로 갈린다.
 */
export function SandStar({ full, size }: { full: boolean; size: number }) {
  if (!full)
    return (
      <svg className="sl-pg-star is-empty" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <path d={STAR} transform="translate(0 .9)" fill="none" stroke="rgba(255,255,255,.85)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={STAR} fill="rgba(124,82,23,.12)" stroke="#8F6C3E" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M5.2 9.3l4.6-.6 2-4.3" fill="none" stroke="rgba(92,60,20,.45)" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    )
  return (
    <svg className="sl-pg-star is-full" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d={STAR} transform="translate(0 1.2)" fill="#6B3F0E" opacity=".6" />
      <path d={STAR} fill="#DC9C37" stroke="#7A4A12" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M12 12L18.26 20.8 16.9 13.82 22.1 8.96z" fill="#9A5B14" opacity=".32" />
      <path d="M12 12L5.74 20.8 12 17.3z" fill="#9A5B14" opacity=".2" />
      <path d="M2.9 9.1l6.4-.8L12 2.7l2.7 5.6" fill="none" stroke="#F7D592" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#7A4A12" opacity=".35">
        <circle cx="10" cy="11" r=".55" />
        <circle cx="14.2" cy="13.6" r=".5" />
        <circle cx="12.4" cy="9.2" r=".45" />
        <circle cx="9.3" cy="15" r=".45" />
      </g>
    </svg>
  )
}

/** 놋쇠 걸쇠판 — 액자에 리벳으로 박힌 판 + 열쇠 구멍(고리 없음 = 이모지 자물쇠와 다른 형태). 단색 면 3단(윗띠 밝음·몸·아랫면 어두움). */
export function BrassLatch({ size }: { size: number }) {
  const body = 'M6 4h28a3 3 0 0 1 3 3v24c0 5-8 12-17 13C11 43 3 36 3 31V7a3 3 0 0 1 3-3z'
  return (
    <svg className="sl-pg-latch" width={size} height={Math.round(size * 1.15)} viewBox="0 0 40 46" aria-hidden>
      <path d={body} transform="translate(0 1.8)" fill="#3E2608" opacity=".55" />
      <path d={body} fill="#C08B39" stroke="#5A3A0E" strokeWidth="1" />
      <path d="M4 7a3 3 0 0 1 3-2h26a3 3 0 0 1 3 2v6H4z" fill="#E6C377" opacity=".7" />
      <path d="M36 26v5c0 5-8 12-16 13-8-1-16-8-16-13v-5c4 6 10 9 16 9s12-3 16-9z" fill="#7C5217" opacity=".45" />
      <path d="M7.5 8.5h25v21.8c0 3.6-6 9-12.5 9.8-6.5-.8-12.5-6.2-12.5-9.8z" fill="none" stroke="#FFF0C2" strokeWidth=".9" opacity=".45" />
      {[
        [8, 9],
        [32, 9],
        [8, 30],
        [32, 30],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="1.7" fill="#6E4512" />
          <circle cx={x - 0.4} cy={y - 0.5} r=".6" fill="#FFF0C2" opacity=".7" />
        </g>
      ))}
      <path d="M20 14a4 4 0 0 1 2.3 7.3l1.3 7.2h-7.2l1.3-7.2A4 4 0 0 1 20 14z" fill="#24160A" />
      <path d="M16.6 29.2h6.8" stroke="#FFF0C2" strokeWidth=".8" opacity=".5" />
    </svg>
  )
}

/**
 * 꽂힌 천 깃발(#170) — 결 있는 나무 장대 + 밧줄 매듭 + 주름 3단(밝음·중간·그늘) 천 + 장대 쪽 박음질 + 바닥 모래 둔덕.
 * 액자 오른쪽 위 테두리에 꽂힌다(썸네일·별 왕관을 가리지 않음). '지금 방' 칸에만 하나.
 */
export function Pennant() {
  return (
    <svg className="sl-pg-flag" width="46" height="66" viewBox="0 0 46 66" aria-hidden>
      <path d="M1 63c3-4 13-4 16 0z" fill="#C99D5C" />
      <g fill="#8C6232" opacity=".45">
        <circle cx="5" cy="62" r=".6" />
        <circle cx="12" cy="61.6" r=".6" />
      </g>
      <rect x="7.6" y="5" width="3" height="58" rx="1.4" fill="#6E4318" />
      <path d="M8.4 7v54M9.6 12v40" stroke="#B8894E" strokeWidth=".6" opacity=".8" />
      <path d="M10.6 8.5C17 6 22 10.5 28 9s9-3 15-.5c-2.6 3.4-2.8 6-.4 9.6-6-2.2-9 .4-15 1.6s-11-2.6-17-.2z" fill="#C4531A" />
      <path d="M28 9c5-1.4 9-3 15-.5-2.6 3.4-2.8 6-.4 9.6-6-2.2-9 .4-15 1.6z" fill="#A8410F" />
      <path d="M10.6 14.5c6-2 11 1.6 17 .4v4.6c-6 1.2-11-2.6-17-.2z" fill="#8E3409" opacity=".55" />
      <path d="M12.4 10.2v8.4" stroke="#F3B489" strokeWidth=".7" strokeDasharray="1.2 1.2" opacity=".85" />
      <path d="M14 9.4c4-1.2 8 .8 12 .2" stroke="#F0A46A" strokeWidth=".9" fill="none" opacity=".75" />
      <path d="M7 9.2h4.6M7 11.2h4.6" stroke="#E2C48E" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="9.1" cy="4.4" r="2.4" fill="#D9B06A" stroke="#6E4318" strokeWidth=".8" />
    </svg>
  )
}

/**
 * 깬 방 밀랍 인장(#170) — 흘러 굳은 가장자리(물결 윤곽) + 눌린 원판 + 음각 별 + 윗면 빛 한 줄.
 * 깬 방(clear)에만 붙는다(열린 방과 형태로 갈리는 두 번째 표지). 이름은 예전 그대로(ClearStamp).
 */
export function ClearStamp() {
  return (
    <svg className="sl-pg-stamp" width="24" height="24" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 1.6c1.6 0 2.2 1.2 3.6 1.4s2.8-.4 3.8.8.4 2.4 1 3.6 1.8 1.8 1.8 3.4-1.2 2.2-1.4 3.6.4 2.8-.8 3.8-2.4.4-3.6 1-1.8 1.8-3.4 1.8-2.2-1.2-3.6-1.4-2.8.4-3.8-.8-.4-2.4-1-3.6S1.8 13.4 1.8 11.8 3 9.6 3.2 8.2 2.8 5.4 4 4.4s2.4-.4 3.6-1S10.4 1.6 12 1.6z" transform="translate(0 1)" fill="#4A1206" opacity=".5" />
      <path d="M12 1.6c1.6 0 2.2 1.2 3.6 1.4s2.8-.4 3.8.8.4 2.4 1 3.6 1.8 1.8 1.8 3.4-1.2 2.2-1.4 3.6.4 2.8-.8 3.8-2.4.4-3.6 1-1.8 1.8-3.4 1.8-2.2-1.2-3.6-1.4-2.8.4-3.8-.8-.4-2.4-1-3.6S1.8 13.4 1.8 11.8 3 9.6 3.2 8.2 2.8 5.4 4 4.4s2.4-.4 3.6-1S10.4 1.6 12 1.6z" fill="#9A2E14" />
      <circle cx="12" cy="12" r="6.6" fill="#7E2410" />
      <circle cx="12" cy="12" r="6.6" fill="none" stroke="#C2553A" strokeWidth=".7" opacity=".8" />
      <path d="M12 7.2l1.4 3 3.2.4-2.4 2.2.6 3.2L12 14.4l-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z" fill="#5C180A" />
      <path d="M4.4 8.2c1.2-2.6 3.6-4.4 6.4-4.8" fill="none" stroke="#E59A7C" strokeWidth="1" strokeLinecap="round" opacity=".8" />
    </svg>
  )
}

/**
 * 월드 간판 아래 지층 띠(#162, 시안 A2 strata) — 사암 4층 + 월드 재료가 스민 층 하나(모티프).
 * W1 Flow = 층 사이로 스민 물줄기 + 물방울, W2 Spark = 그을린 층에 박힌 불씨. 그 밖의 월드는 지층만.
 * viewBox 1000 폭을 slice로 잘라 쓴다(390은 가운데만, 1440은 거의 전부) — 늘이지 않아 점이 찌그러지지 않는다.
 */
export function Strata({ world }: { world: number }) {
  return (
    <svg className="sl-pg-strata" viewBox="0 0 1000 72" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path d="M0 26C120 12 220 34 360 22S620 6 760 20S920 30 1000 18V72H0z" fill="#EBCB8E" />
      {world === 1 && (
        <g>
          <path d="M0 33C140 24 250 42 390 31S640 18 780 29S930 38 1000 27" fill="none" stroke="#7FA7B0" strokeWidth="3.5" opacity=".75" />
          <path d="M0 33C140 24 250 42 390 31S640 18 780 29S930 38 1000 27" fill="none" stroke="#D8ECEE" strokeWidth="1" opacity=".8" transform="translate(0 -1)" />
          <g fill="#7FA7B0" opacity=".7">
            <path d="M312 42c0-2 2-4 2-5 0 1 2 3 2 5a2 2 0 0 1-4 0z" />
            <path d="M548 36c0-2 2-4 2-5 0 1 2 3 2 5a2 2 0 0 1-4 0z" />
            <path d="M701 45c0-2 2-4 2-5 0 1 2 3 2 5a2 2 0 0 1-4 0z" />
          </g>
        </g>
      )}
      <path d="M0 40C140 30 260 50 400 38S650 26 800 38S940 46 1000 36V72H0z" fill="#DCB06B" />
      {world === 2 && (
        <g>
          <path d="M0 46C150 38 270 56 420 45S660 34 810 45S940 52 1000 43V54H0z" fill="#7B4A26" opacity=".55" />
          <g fill="#E8762C">
            <circle cx="298" cy="48" r="2.2" />
            <circle cx="452" cy="46" r="1.6" />
            <circle cx="566" cy="44" r="2.4" />
            <circle cx="690" cy="47" r="1.5" />
          </g>
          <g fill="#FFD08A" opacity=".85">
            <circle cx="298.6" cy="47.4" r=".8" />
            <circle cx="566.6" cy="43.4" r=".9" />
          </g>
        </g>
      )}
      <path d="M0 52C160 44 290 62 440 52S690 44 840 53S960 58 1000 50V72H0z" fill="#C38F4B" />
      <path d="M0 62C170 57 320 70 470 62S720 56 870 63S970 65 1000 60V72H0z" fill="#9C6A31" />
      <g fill="#6E4512" opacity=".35">
        <circle cx="180" cy="58" r="1.2" />
        <circle cx="420" cy="66" r="1" />
        <circle cx="610" cy="57" r="1.3" />
        <circle cx="830" cy="66" r="1" />
      </g>
    </svg>
  )
}
