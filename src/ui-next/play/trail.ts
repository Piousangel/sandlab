/**
 * 모래 길 경로(v3 #161) — 칸 실측 좌표(ResizeObserver)로 그린다. 순수 계산이라 열 수(2·3·5)·레벨 수와 무관하다.
 * - 모든 행은 왼→오(읽기 순서 = 번호 순서). 같은 행 칸 사이는 살짝 처진 곡선.
 * - 행이 바뀌면 오른쪽 끝 칸 아래로 내려가 행 사이 틈을 따라 왼쪽으로 돌아온 뒤 다음 행 첫 칸으로 내려간다(둥근 모서리).
 *   x는 늘 칸 중심 사이라 길이 컨테이너 밖으로 나가지 않는다(R2 r2 #5).
 */
import type { CellState } from './galleryModel'

export interface TrailBox {
  /** 길이 지나는 점: x = 액자 가운데, y = 명판 바로 위(액자 아래쪽, #170 — 칸 사이로 드러나는 길을 길게) */
  cx: number
  cy: number
  /** 액자 폭 — 행이 바뀔 때 별 왕관을 비켜 칸 옆으로 내려가는 데 쓴다 */
  w?: number
  /** 칸 전체(별 문장·명판 포함) 위·아래 */
  top: number
  bottom: number
  state: CellState
  /**
   * 격자 행 번호(레이아웃 기준, 엇갈림 translate 제외). 있으면 이것으로 행을 묶는다 — 열마다 높이를 엇갈리게 한 지도(#162)는
   * 같은 행이라도 중심 y가 SAME_ROW 넘게 다르다. 없으면 중심 y 차로 묶는다.
   */
  row?: number
}

/** worn = 밟힌 길(실선, 깬 방·지금 방으로 가는 길) · plain = 아직 안 간 길(가는 실선) · dotted = 잠긴 방으로 가는 길 */
export type TrailKind = 'worn' | 'plain' | 'dotted'

export interface TrailSeg {
  d: string
  kind: TrailKind
}

const r1 = (n: number) => Math.round(n * 10) / 10

export function trailKind(to: CellState): TrailKind {
  return to === 'clear' || to === 'next' ? 'worn' : to === 'open' ? 'plain' : 'dotted'
}

/** 같은 행 판정: 중심 y 차가 이보다 작으면 같은 행 */
const SAME_ROW = 24

export function trailSegments(boxes: readonly TrailBox[]): TrailSeg[] {
  const out: TrailSeg[] = []
  // 행 묶기(위→아래) — 행의 위·아래 끝은 행 사이 틈 계산에 쓴다
  const row: number[] = []
  let r = 0
  boxes.forEach((b, i) => {
    if (b.row !== undefined) r = b.row
    else if (i > 0 && Math.abs(b.cy - boxes[i - 1].cy) >= SAME_ROW) r++
    row.push(r)
  })
  const rowTop = (k: number) => Math.min(...boxes.filter((_, i) => row[i] === k).map((b) => b.top))
  const rowBottom = (k: number) => Math.max(...boxes.filter((_, i) => row[i] === k).map((b) => b.bottom))
  for (let i = 1; i < boxes.length; i++) {
    const a = boxes[i - 1]
    const b = boxes[i]
    let d: string
    if (row[i] === row[i - 1]) {
      const dx = (b.cx - a.cx) / 2
      const sag = Math.min(10, Math.abs(dx) / 6)
      d = `M${r1(a.cx)} ${r1(a.cy)}C${r1(a.cx + dx)} ${r1(a.cy + sag)} ${r1(b.cx - dx)} ${r1(b.cy + sag)} ${r1(b.cx)} ${r1(b.cy)}`
    } else {
      const yg = (rowBottom(row[i - 1]) + rowTop(row[i])) / 2
      const dir = b.cx < a.cx ? -1 : 1
      // 다음 행 첫 칸에는 액자 폭 30%만큼 바깥쪽에서 내려가 액자 뒤로 들어간다 → 위 가운데 별 왕관과 안 겹친다
      const bx = b.cx - dir * 0.3 * (b.w ?? 0)
      const R = Math.max(0, Math.min(28, Math.abs(a.cx - bx) / 2, yg - a.cy, b.cy - yg))
      d =
        `M${r1(a.cx)} ${r1(a.cy)}L${r1(a.cx)} ${r1(yg - R)}Q${r1(a.cx)} ${r1(yg)} ${r1(a.cx + dir * R)} ${r1(yg)}` +
        `L${r1(bx - dir * R)} ${r1(yg)}Q${r1(bx)} ${r1(yg)} ${r1(bx)} ${r1(yg + R)}L${r1(bx)} ${r1(b.cy)}L${r1(b.cx)} ${r1(b.cy)}`
    }
    out.push({ d, kind: trailKind(b.state) })
  }
  return out
}
