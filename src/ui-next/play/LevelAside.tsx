/**
 * 새 셸 /play/[id] 설명 패널(리디자인 P8 — DailyAside(P7)와 같은 방식). classic은 null → 페이지가 지금 패널을 그대로 그린다.
 *
 * - 패널 순서 = 목표 → 방법: SpillPlayer가 패널 머리에 "How to win"(목표)·"Stars"를 먼저 그리고, 이 컴포넌트는 바로 이어서
 *   "How to play"(방법)부터 그린다. prod는 그 사이에 "About this level"(요약 — 목표 문장을 또 말한다)이 끼어 있었다 → 뒤로.
 * - 인라인 색·opacity 없음 → spill.css의 `.sl-sp-aside a[style]`·`p[style*='opacity']` !important 덮어쓰기를 지웠다.
 * - 힌트·'If you are stuck'은 mid 이상 판에서 실패 문 뒤(#187 ②, AsideGate) — 닫힌 동안 hidden(서버 HTML 단어 수 그대로). intro 판은 그대로.
 * - 판별 설계 노트(#204, D-1202-09): 솔버 수치는 노트 절에, 원리(What this level tests, D-1214-01 #441)·함정 첫 수·실패가 보이는 자리는 stuck과 같은 문(AsideGate) 안에.
 *   intro 판은 문이 열려 있어 그대로 보이고, mid 이상이면 실패 전에는 hidden(서버 HTML 단어 수 그대로).
 * - 시작 보드 이미지(thumb): 요약 아래, width·height 명시 + lazy(CLS 0).
 * - 문장·링크는 prod 패널과 같다(요약·동사·재료 링크·힌트·월드·All levels·공략·다음 레벨). 프리뷰 읽기 전용이면 한 줄 안내.
 */
import { AsideGate, HintDetails } from '@/components/spill/AsideGate'
import { PREVIEW_READ_ONLY } from '../shell/ReadOnlyNote'
import type { LevelAsideProps } from '../shell/playTypes'

/** 프리뷰(읽기 전용)에서 레벨 클리어가 어디에 남는지 — 별은 이 브라우저에 저장되지만 서버 분포(히스토그램) 제출은 403. */
export const LEVEL_READ_ONLY_NOTE = "Preview is read-only: your stars stay in this browser, but clears aren't added to the shared stats."

export function LevelAside(p: LevelAsideProps & { readOnly?: boolean }) {
  const readOnly = p.readOnly ?? PREVIEW_READ_ONLY
  return (
    <section className="sl-la">
      <h2>How to play</h2>
      <ul>
        {p.verbs.map((v) => (
          <li key={v}>{v}</li>
        ))}
        <li>Press Run to start the scene. Undo is free before you run; Retry keeps your placements.</li>
      </ul>
      {p.hint && (
        <HintDetails hint={p.hint} className="sl-la-hint" lockClass="sl-la-lock" />
      )}
      <h2>About this level</h2>
      <p>{p.summary}</p>
      {p.thumb && (
        <figure className="sl-la-board">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.thumb.src} alt={p.thumb.alt} width={160} height={240} loading="lazy" decoding="async" />
          <figcaption>Starting board of {p.id}</figcaption>
        </figure>
      )}
      {p.notes && (
        <>
          <h2>Notes on {p.id} {p.name}</h2>
          {/* 데스크톱 사이드바 맨 위에 보이는 그 판 Notes 첫 문단(D-1203-11 ③ — 화면 순서만 CSS order, DOM 그대로) */}
          <p className="sl-la-lead">{p.notes.setup}</p>
          <p>{p.notes.principle}</p>
          {p.notes.design && (
            <>
              <h3>Solver numbers</h3>
              <ul>
                {p.notes.design.numbers.map((x) => (
                  <li key={x.stat}>{x.text}</li>
                ))}
              </ul>
            </>
          )}
          <AsideGate kind="stuck" lockClass="sl-la-lock">
            {p.notes.design && (
              <>
                {/* D-1214-01: 원리(rule)도 실패 문 안 — pull 판의 실패 0회 노출 면 축소. intro 판은 문이 열려 그대로 */}
                <h3>What this level tests</h3>
                <p>{p.notes.design.rule}</p>
                <h3>The first move that fails</h3>
                <p>{p.notes.design.trap}</p>
                <p>{p.notes.design.failSite}</p>
              </>
            )}
            <h3>If you are stuck</h3>
            <ul>
              {p.notes.stuck.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </AsideGate>
        </>
      )}
      {p.materials.length > 0 && (
        <>
          <h2>Materials</h2>
          <ul>
            {p.materials.map((m) => (
              <li key={m.slug}>{m.page ? <a href={`/materials/${m.slug}`}>{m.slug}</a> : m.slug}</li>
            ))}
          </ul>
        </>
      )}
      {readOnly && (
        <p className="sl-la-note" role="note" data-sl-read-only="">
          {LEVEL_READ_ONLY_NOTE}
        </p>
      )}
      <p className="sl-la-links">
        <span>
          World {p.world}: {p.worldName}
        </span>
        {' · '}
        <a href="/play">All levels</a>
        {p.guide && (
          <>
            {' · '}
            <a href={`/play/${p.id}/guide`} data-sl-track="guide">Read the {p.id} guide</a>
          </>
        )}
        {p.next && (
          <>
            {' · '}
            <a href={`/play/${p.next.id}`}>
              Next: {p.next.id} {p.next.name}
            </a>
          </>
        )}
      </p>
    </section>
  )
}
