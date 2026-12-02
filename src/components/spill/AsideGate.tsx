'use client'

/**
 * 설명 패널의 힌트·stuck 문(카드 #187 ②, D-1202-13). 문 규칙은 lib/spill/client/coachGate.ts.
 * 서버 컴포넌트(LevelAside·page.tsx 본문)와 DailyAside가 같은 조각을 쓴다 — 세 곳 모두 mid 이상 판은 실패 전 화면 글자 0.
 *
 * 닫힌 동안: 잠금 안내 한 줄 + 원문은 `hidden` 안(서버 HTML 단어 수 그대로, 화면·접근성 트리에는 없음).
 * 힌트 `<details>`를 열면 진행 줄 Hint 1단과 같은 길(openHint)로 알린다 — hint_open 이벤트, Watch 문 계산이 한 상태를 쓴다.
 */
import { useContext, type CSSProperties, type ReactNode } from 'react'
import { CoachGateContext, asideOpen, lockedNote, type GateKind } from '@/lib/spill/client/coachGate'

function Locked({ kind, fails, className, children }: { kind: GateKind; fails: number; className?: string; children: ReactNode }) {
  return (
    <>
      <p className={className} data-sl-gate={kind}>
        {lockedNote(kind, fails)}
      </p>
      <div hidden data-sl-gated={kind}>
        {children}
      </div>
    </>
  )
}

/** 'If you are stuck' 같은 판별 문장 묶음 */
export function AsideGate({ kind, lockClass, children }: { kind: GateKind; lockClass?: string; children: ReactNode }) {
  const g = useContext(CoachGateContext)
  if (asideOpen(kind, g)) return <>{children}</>
  return (
    <Locked kind={kind} fails={g?.fails ?? 0} className={lockClass}>
      {children}
    </Locked>
  )
}

/** 레벨 힌트 `<details>` — 모양은 부르는 쪽 class·style 그대로 */
export function HintDetails({
  hint,
  className,
  lockClass,
  style,
  summaryStyle,
  track = true,
}: {
  hint: string
  className?: string
  lockClass?: string
  style?: CSSProperties
  summaryStyle?: CSSProperties
  track?: boolean
}) {
  const g = useContext(CoachGateContext)
  const body = (
    <details
      className={className}
      style={style}
      // intro: 지금처럼 전역 toggle 수집(stuckEventFor)이 hint_open을 보낸다. pull 판은 openHint가 보낸다(이중 집계 0)
      data-sl-track={track && !g?.pull ? 'hint' : undefined}
      onToggle={(e) => {
        if (g?.pull && (e.currentTarget as HTMLDetailsElement).open && g.opened < 1) g.openHint(1)
      }}
    >
      <summary style={summaryStyle}>Show a hint</summary>
      <p>{hint}</p>
    </details>
  )
  if (asideOpen('hint', g)) return body
  return (
    <Locked kind="hint" fails={g?.fails ?? 0} className={lockClass}>
      {body}
    </Locked>
  )
}
