/**
 * 루비 보석 표식(카드 #184) — HUD 보석 칸·결과 시트가 보드 위 보석(overlay.ts drawGemV1)과 **같은 루비**로 보이게.
 * 크롬의 보석 아이콘이 청록이라 보드의 루비와 다른 물건으로 읽혔다(#194 혹평). 색은 보드와 같은 상수(render/board.ts GEM 계열).
 * dim = 아직 못 모은 칸: 같은 모양을 옅게(빈 소켓에 박힐 자리).
 */
import { GEM_COLOR, GEM_FACETS } from '@/lib/spill/render/board'

export function GemRuby({ size = 18, dim = false, className }: { size?: number; dim?: boolean; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false" data-gem-ruby="" style={dim ? { opacity: 0.38 } : undefined}>
      {/* 아래(파빌리온) 왼쪽 밝게·오른쪽 어둡게, 윗면(크라운), 테이블 — 보드 drawGemV1과 같은 면 나눔 */}
      <path d="M2.5 7.5 10 7.5 10 18Z" fill={GEM_COLOR} />
      <path d="M10 7.5 17.5 7.5 10 18Z" fill={GEM_FACETS.shade} />
      <path d="M6 3h8l3.5 4.5h-15Z" fill={GEM_FACETS.crown} />
      <path d="M8 3h4l1 4.5H7Z" fill={GEM_FACETS.table} />
      <path d="M6 3h8l3.5 4.5L10 18 2.5 7.5Z" fill="none" stroke={GEM_FACETS.ink} strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="7" cy="5" r="0.9" fill="#FFFFFF" />
    </svg>
  )
}
