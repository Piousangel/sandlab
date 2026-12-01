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
 * 꽂힌 천 깃발(#170 — 플랫 클립아트 지적): 바람에 휜 제비꼬리 천(접힘 3면 + 박음질 선 + 해진 끝), 끈으로 묶은 나무 막대(결 2줄),
 * 바닥에 박힌 자리의 모래 둔덕과 그림자. 단색 면을 겹쳐 명암을 낸다(그라데이션 id 없음 — 칸마다 찍어도 충돌 없음).
 */
export function Pennant() {
  return (
    <svg className="sl-pg-flag" width="44" height="64" viewBox="0 0 44 64" aria-hidden>
      <ellipse cx="10" cy="61" rx="10" ry="2.6" fill="#3E2608" opacity=".22" />
      <path d="M1.5 61c2-3.2 5-4.6 8.5-4.6s6.6 1.4 8.6 4.6z" fill="#C99A58" />
      <path d="M4 59.4c1.8-1.6 3.8-2.3 6-2.3" stroke="#F2D9A6" strokeWidth=".9" fill="none" strokeLinecap="round" />
      <path d="M8.4 3.6h3.2l-.3 55.8h-2.6z" fill="#6A4019" />
      <path d="M9 4v55" stroke="#B88A55" strokeWidth=".9" />
      <path d="M10.6 9v46" stroke="#4E2E10" strokeWidth=".5" opacity=".6" />
      {/* 천: 몸 · 접혀 그늘진 아래 면 · 바람에 밝은 윗면 */}
      <path d="M11.2 6.4c6.2-1.8 11.4 1.4 17 .4 4.2-.7 7.8-1.6 13.4-.6l-5.4 8.1 6.4 8.4c-6-.9-9.6.4-13.8 1.2-5.8 1-11-2.4-17.6-.6z" fill="#B84C17" />
      <path d="M11.2 16.2c6.4-1.6 11.4 1.8 17.2.8 4-.7 6.8-1.6 13.8-1.1l.8 6.1c-6-.9-9.6.4-13.8 1.2-5.8 1-11-2.4-17.6-.6z" fill="#7E300B" opacity=".55" />
      <path d="M19.5 5.6c2.6 3.4 2.4 11.2.4 18.2" stroke="#8E3A0E" strokeWidth="1.6" fill="none" opacity=".45" strokeLinecap="round" />
      <path d="M12.2 8.6c5.6-1.3 10.2 1.2 15.6.5 3.4-.4 6.4-1.3 10.6-.9" stroke="#EE9A5C" strokeWidth="1.1" fill="none" opacity=".85" strokeLinecap="round" />
      <path d="M12.4 21.6c5.6-1.2 10 1.8 15.4.9 3.2-.5 6-1.4 10-1.1" stroke="#F4C79A" strokeWidth=".6" strokeDasharray="1.4 1.6" fill="none" opacity=".7" />
      <path d="M36.2 14.3l1.6-.9M37.3 16l1.7.2" stroke="#7E300B" strokeWidth=".8" strokeLinecap="round" />
      {/* 끈 매듭 두 곳 */}
      <path d="M8 7.2h4.6M8 22.4h4.6" stroke="#E2C48C" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8 7.2h4.6M8 22.4h4.6" stroke="#7A5A2E" strokeWidth=".5" strokeDasharray="1 1" />
      <circle cx="10" cy="3.4" r="2.4" fill="#D9B26C" stroke="#5A3A14" strokeWidth=".8" />
      <circle cx="9.3" cy="2.7" r=".8" fill="#FFF0C8" opacity=".8" />
    </svg>
  )
}

/**
 * 깬 방 밀랍 인장(#170 — 작고 탁해 얼룩처럼 보이던 지적): 불규칙한 가장자리의 녹은 밀랍 + 눌린 원판 테 + 양각 별.
 * 액자 왼쪽 아래, 명판 옆에 비스듬히(-12°) 찍힌다. 3별 방만 금박 별, 1~2별 방은 밀랍 별.
 */
export function ClearStamp() {
  return (
    <svg className="sl-pg-stamp" width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <path d="M14 2.6c2 .2 2.6 1.6 4.4 1.7 1.9.1 3.4 1 3.9 2.7.5 1.6 2.3 2.3 2.4 4.3.1 1.7-.9 2.5-.6 4.2.3 1.9-.6 3.4-2.1 4.2-1.5.8-1.6 2.7-3.5 3.3-1.6.5-2.7-.2-4.4.4-1.9.6-3.5.2-4.6-1.2-1-1.3-2.9-1.2-3.8-2.9-.8-1.5-.2-2.7-.9-4.3-.8-1.8-.4-3.3.8-4.5 1.1-1.1.8-3 2.4-4.2 1.4-1 2.6-.6 4-1.5.6-.4 1.3-2.3 2-2.2z" transform="translate(0 1.4)" fill="#3E1606" opacity=".35" />
      <path d="M14 2.6c2 .2 2.6 1.6 4.4 1.7 1.9.1 3.4 1 3.9 2.7.5 1.6 2.3 2.3 2.4 4.3.1 1.7-.9 2.5-.6 4.2.3 1.9-.6 3.4-2.1 4.2-1.5.8-1.6 2.7-3.5 3.3-1.6.5-2.7-.2-4.4.4-1.9.6-3.5.2-4.6-1.2-1-1.3-2.9-1.2-3.8-2.9-.8-1.5-.2-2.7-.9-4.3-.8-1.8-.4-3.3.8-4.5 1.1-1.1.8-3 2.4-4.2 1.4-1 2.6-.6 4-1.5.6-.4 1.3-2.3 2-2.2z" fill="#9A3A18" />
      <circle cx="14" cy="13.6" r="7.6" fill="#7E2C10" />
      <circle cx="14" cy="13.6" r="7.6" fill="none" stroke="#C2603A" strokeWidth=".9" strokeDasharray="0 0" opacity=".9" transform="translate(0 .6)" />
      <circle cx="14" cy="13.6" r="6.2" fill="#A8441E" />
      <path className="sl-pg-stamp-star" d="M14 9l1.35 2.85 3.1.38-2.28 2.13.6 3.07L14 15.9l-2.77 1.53.6-3.07-2.28-2.13 3.1-.38z" fill="#5E1E08" />
      <path className="sl-pg-stamp-hi" d="M12.9 9.6l.9-.6.9 1.9" stroke="#F0A57C" strokeWidth=".8" fill="none" strokeLinecap="round" />
      <path d="M7.2 8.4c1.4-2 3.6-3.2 6.2-3.3" stroke="#E8946A" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity=".75" />
      <circle cx="20.6" cy="20.4" r=".9" fill="#E8946A" opacity=".6" />
    </svg>
  )
}

/**
 * 잠긴 월드 간판의 깨진 모서리(#175 — 걸쇠 간판이 열린 간판과 같은 실루엣이던 지적): 오른쪽 위가 떨어져 나간 판의
 * 깨진 단면(밝은 날 + 그늘 단면) + 거기서 번진 금 두 줄. 판 모양 자체는 CSS clip-path가 자른다. 자물쇠는 잠긴 방에만 —
 * 간판 전체를 잠그면 바로 아래 맛보기 방(Try it)과 반대 말을 한다(1회차 혹평).
 */
export function SealCrack() {
  return (
    <svg className="sl-pg-crack" width="120" height="96" viewBox="0 0 120 96" aria-hidden>
      <path d="M52 0l6 5-3 4 8 6 5-2 9 10 6-1 6 8 4 2 7 9 5 1L120 50V60l-8-3-8-9-5-1-7-9-6 1-9-10-5 2-8-6 3-4-8-7z" fill="#a89676" opacity=".55" />
      <path d="M52 0l6 5-3 4 8 6 5-2 9 10 6-1 6 8 4 2 7 9 5 1L120 50" fill="none" stroke="#fff8e6" strokeWidth="1.4" opacity=".8" />
      <path d="M78 22l-6 12 3 7-8 14 2 8M96 40l-9 9 1 9-6 8" fill="none" stroke="#6e5a3e" strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
      <path d="M79 23l-6 12 3 7-8 14" fill="none" stroke="#fff8e6" strokeWidth=".7" opacity=".6" transform="translate(1.2 .6)" />
    </svg>
  )
}

/**
 * '곧 공개' = 길 끝의 파는 중 표지(#175 — Soon 빈 칸 두 장이 로딩 칸처럼 보이던 지적): 파헤친 모래 둔덕 + 꽂힌 삽 + 말뚝과 줄.
 */
export function DigSite() {
  return (
    <svg className="sl-pg-dig-art" width="72" height="64" viewBox="0 0 72 64" aria-hidden>
      <ellipse cx="36" cy="58" rx="32" ry="4" fill="#3E2608" opacity=".14" />
      {/* 말뚝과 줄 */}
      <path d="M8 58V30M64 58V26" stroke="#7A4E22" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8 31c18 8 38 6 56-4" stroke="#C49A5E" strokeWidth="1.3" fill="none" />
      <path d="M8 31c18 8 38 6 56-4" stroke="#7A5A2E" strokeWidth=".5" strokeDasharray="1.2 1.2" fill="none" />
      <path d="M30 34.6l3 5 3-4.6M46 34.4l2.6 4.6 3-4.8" fill="#C9581A" opacity=".9" />
      {/* 파헤친 둔덕 */}
      <path d="M10 58c4-12 12-19 24-19 13 0 22 8 28 19z" fill="#D8B272" />
      <path d="M10 58c4-12 12-19 24-19 4 0 7 .8 10 2.4-9 1-16 7-19 16.6z" fill="#EBCB8E" />
      <path d="M40 46c6 1 10 5 13 11" stroke="#A97B3E" strokeWidth="1.4" fill="none" opacity=".6" strokeLinecap="round" />
      <g fill="#8C6232" opacity=".5">
        <circle cx="24" cy="51" r=".9" />
        <circle cx="33" cy="47" r=".8" />
        <circle cx="44" cy="53" r=".9" />
        <circle cx="52" cy="55" r=".7" />
      </g>
      {/* 꽂힌 삽 */}
      <path d="M38.6 10.4l2.8.8-6 24.4-2.8-.8z" fill="#7A4E22" />
      <path d="M36.2 8.2h7.2" stroke="#5A3A14" strokeWidth="2.4" strokeLinecap="round" transform="rotate(14 40 9)" />
      <path d="M31.4 33.4l7.2 1.9-1.6 7.6c-.4 1.7-2.2 2.6-3.8 2.1l-1.2-.3c-1.6-.5-2.5-2.2-2-3.8z" fill="#8F9090" stroke="#4A4A48" strokeWidth=".8" />
      <path d="M32.6 35.4l1.2 5.6" stroke="#E4E4E0" strokeWidth=".8" opacity=".8" strokeLinecap="round" />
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
