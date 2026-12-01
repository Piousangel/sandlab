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

/** 꽂힌 천 깃발 — 나무 막대 + 접힌 천(명암 2면) + 바닥 모래 둔덕. '지금 방' 칸에만 하나. */
export function Pennant() {
  return (
    <svg className="sl-pg-flag" width="44" height="64" viewBox="0 0 44 64" aria-hidden>
      <ellipse cx="9" cy="60" rx="9" ry="3" fill="#B98C4E" opacity=".7" />
      <rect x="7.5" y="4" width="3" height="56" rx="1.5" fill="#7A4E22" />
      <rect x="8" y="4" width="1" height="56" fill="#C79A62" />
      <path d="M10.5 6C22 4 30 10 41 8l-6 9 6 9c-11 2-19-4-30.5-2z" fill="#C9581A" />
      <path d="M10.5 15C22 13 30 19 38 17l3 9c-11 2-19-4-30.5-2z" fill="#8E3A08" opacity=".5" />
      <path d="M12 8c8-1 14 2 21 2" stroke="#F4A86E" strokeWidth="1.1" fill="none" opacity=".8" />
      <circle cx="9" cy="4" r="2.6" fill="#E9C27A" stroke="#7A4E22" />
    </svg>
  )
}

/** 깬 방 명판의 눌린 점토 도장 — 원판에 별을 음각. 깬 방(clear)에만 붙는다(열린 방과 형태로 갈리는 두 번째 표지). */
export function ClearStamp() {
  return (
    <svg className="sl-pg-stamp" width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <circle cx="8" cy="8.6" r="7" fill="#6B3F0E" opacity=".45" />
      <circle cx="8" cy="8" r="7" fill="#B4762A" stroke="#6E4512" strokeWidth=".8" />
      <path d="M8 3.4l1.3 2.8 3 .36-2.2 2.06.58 2.98L8 10.1l-2.68 1.5.58-2.98L3.7 6.56l3-.36z" fill="#7A4A12" />
      <path d="M2.6 6.2a6 6 0 0 1 5.4-4" fill="none" stroke="#F2CF8A" strokeWidth=".8" strokeLinecap="round" />
    </svg>
  )
}
