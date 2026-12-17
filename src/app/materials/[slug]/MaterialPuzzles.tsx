import type { PuzzleLink } from '@/lib/guide/material-puzzles'
import NoGpuPuzzleCta from './NoGpuPuzzleCta'
import s from './puzzles.module.css'

/**
 * 'Puzzles with <재료>' 줄(#483) — `</main>` 뒤 형제 aside(afterMain.ts)라 `<main>` 글자는 그대로다.
 * 판 id·이름만 쓴다(풀이·배치·장치·원리 0). 쓰는 공개 판이 없으면 아무것도 그리지 않는다(빈 목록·'coming soon' 0).
 * 퍼즐 화면은 게임 화면이라 일반 <a>(next/link면 글 쪽 광고 로더가 따라간다).
 */
export default function MaterialPuzzles({ material, puzzles }: { material: string; puzzles: readonly PuzzleLink[] }) {
  if (puzzles.length === 0) return null
  return (
    <aside className={s.aside} aria-labelledby="sl-mpz-h" data-sl-mpz="">
      <h2 id="sl-mpz-h" className={s.title}>
        Puzzles with {material}
      </h2>
      <NoGpuPuzzleCta href={`/play/${puzzles[0].id}`} className={s.cta} />
      <ul className={s.list}>
        {puzzles.map((p) => (
          <li key={p.id}>
            <a href={`/play/${p.id}`} className={s.link}>
              {p.id} {p.name}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
