/** 레벨 시작 보드 정적 썸네일 주소(public/ui-next/levels/<id>.png, scripts/gen-level-thumbs.mts가 보드 렌더로 굽는다). /play 전시실·데일리 시작·홈 오늘 카드가 같은 자산을 쓴다(#311). */
export function thumbSrc(id: string): string {
  return `/ui-next/levels/${id}.png`
}
