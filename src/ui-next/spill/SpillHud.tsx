'use client'

/**
 * 새 Spill 플레이 HUD(리디자인 P4, S1 = A 라이트). 프리뷰 빌드(NEXT_PUBLIC_UI=next)에서만 shell/next.ts를 거쳐 들어온다.
 *
 * 크롬은 Bone 한 면, 보드 안쪽만 어두운 유리(kiln 테두리). 보드 위에는 아무것도 얹지 않는다 — 목표·보석은 위 목표 줄,
 * 도구(동사·Undo·Retry·속도·RUN)는 아래 트레이, 메시지·Hint는 진행 줄(보드 가림 0). 해답 재생(Solution)은 헤더(데스크톱은 옆 패널 맨 위) — Hint와 다른 자리·모양·확인 1탭(#187).
 * Ember는 화면당 주 행동 하나(RUN 버튼). 누르는 것은 전부 44×44 이상, 아이콘은 <Icon>만(이모지·기호 0).
 * 세로 예산은 chrome.ts(HUD)와 같다 — 여기 높이를 바꾸면 chrome.ts도 바꾼다.
 */
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { DockRow } from '@/lib/spill/client/dock'
import type { RunAction, TrayVerb } from '@/lib/spill/client/view'
import type { Verb } from '@/lib/spill/level/define'
import { Icon, IconSprite } from '../icons/Icon'
import { GemRuby } from '../icons/GemRuby'
import type { IconName } from '../icons/icons'
import { MenuSheet } from '../shell/ShellHeader'
import { BottomSheet } from '../sheet/BottomSheet'
import type { SpillFrameProps, SpillHudKit } from '../shell/spillTypes'
import { bandOf, bandPx, hudDims, spillChrome, type Band } from './chrome'
import type { Plate } from '@/lib/spill/client/plate'
import { JarGauge, StarMark } from './HudArt'
import { hudConds, jarFill, worldRoom, type StarCond } from './hudModel'
import { DESK_LAYOUT } from './deskLayout'

const NO_GEMS = { got: 0, total: 0 }

/** HUD 아이콘 렌더 크기 하나(D-1203-09 재질 정리) — 도구·헤더·칩·별·메시지 아이콘 모두 20px. */
export const HUD_ICON = 20

/** 레벨 카드 열 폭(#227 PR3, D-1203-09 명세 정정): 카드 right ≤ 액자 left − 12, 바깥 여백 24. 1366 → 307 · 1440 → 264. 220 미만이면 카드 없음. */
export const CARD_GAP = 12
export const CARD_EDGE = 24
export const CARD_MAX = 320
export const CARD_MIN = 220

/** Reset(옛 Retry 아이콘) 길게 누르기 = 전부 지우기(지금 HUD의 FloatButtons와 같은 600ms). 실패 화면 주 버튼 'Retry'와 이름이 겹치지 않게 Reset(#216). */
export const LONG_PRESS_MS = 600

const VERB_ICON: Record<Verb, IconName> = { dig: 'dig', drop: 'pour', line: 'brush-size', trigger: 'lock' }

export function runFace(action: RunAction, watching: boolean): { icon: IconName; label: string; primary: boolean } {
  switch (action) {
    case 'run': return { icon: 'pour', label: 'Run', primary: true }
    case 'pause': return { icon: 'pause', label: 'Pause', primary: false }
    case 'resume': return { icon: 'pour', label: 'Resume', primary: true }
    case 'next': return { icon: 'next', label: 'Next', primary: true }
    case 'retry': return { icon: 'retry', label: watching ? 'Try it' : 'Retry', primary: true }
  }
}

export function SpillHeader({ badge, name, backHref, backLabel, sound, onSound, heading = true, action, children }: {
  badge: string | null
  name: string
  backHref: string
  backLabel: string
  sound: boolean
  onSound(): void
  /** 제목을 h1로 그릴지(데일리 시작 화면은 본문 제목이 h1이라 false). */
  heading?: boolean
  /** 소리 버튼 앞 행동 하나(해답 재생 Solution — 진행 줄 Hint와 다른 자리). */
  action?: ReactNode
  /** 데스크톱: 제목 옆 목표·별 조건 띠(카드 #163 — 보드 위 세로를 늘리지 않으려고 헤더 한 줄 안에). */
  children?: ReactNode
}) {
  const pathname = usePathname()
  const T = heading ? 'h1' : 'p'
  const eyebrow = worldRoom(badge)
  return (
    <header className="sl-sp-hdr">
      <a href={backHref} className="sl-sp-icon sl-btn-round" aria-label={backLabel}>
        <Icon name="back" />
      </a>
      <div className="sl-sp-titles">
        {/* 보이는 위 줄 'World 1 · Room 1'(장식, 읽기 생략) — h1 글자는 옛 prod "1-1 First Drop" 그대로(SEO, 배지는 화면에서 숨김) */}
        {eyebrow && (
          <span className="sl-sp-eyebrow" aria-hidden>
            {eyebrow}
          </span>
        )}
        <T className="sl-sp-title">
          {/* 접근 이름 '1-3 Two Pots'(배지 뒤 공백, D-1203-07). 390은 배지가 보이는 눈썹 — h1과 같은 줄(헤더 44, D-1203-09) */}
          {badge && <span className="sl-sp-badge">{badge}</span>}
          {badge && ' '}
          <span className="sl-sp-name">{name}</span>
        </T>
      </div>
      {children}
      {action}
      <button type="button" className="sl-sp-icon sl-btn-round" aria-label="Sound" aria-pressed={sound} onClick={onSound}>
        <Icon name={sound ? 'sound-on' : 'sound-off'} />
      </button>
      <MenuSheet pathname={pathname} sound={sound} onSound={onSound} />
    </header>
  )
}

/** 목표 하나 = 항아리 게이지(채움 = DockRow.frac, 그림이 차오름) + 숫자 보조. 해골 항아리는 어두운 유약 + X. */
function GoalJar({ row, named, avoid = false, shadow = false }: { row: DockRow; named: boolean; avoid?: boolean; shadow?: boolean }) {
  const bad = row.kind === 'bad'
  // 해골 칩(#216): 실패 임계 대비 — hit(임계 도달 = 실패)와 warn(조금 튐, 실패 아님)을 나눈다. 원인 문장·결과와 같은 기준(dock.skullState)
  const skull = bad ? (row.skull ?? (row.frac >= 1 ? 'hit' : row.frac > 0 ? 'warn' : 'safe')) : null
  const state = row.done ? 'done' : skull === 'hit' ? 'hit' : skull === 'warn' ? 'warn' : row.dry ? 'dry' : undefined
  const [nm, mat] = row.label.split(' · ')
  const lead = avoid && bad ? 'Avoid' : undefined
  const name = (lead ? ` ${nm.toLowerCase()}` : nm) + (mat ? ` · ${mat}` : '')
  return (
    <li
      className="sl-sp-goal"
      data-state={state}
      data-gauge={row.frac}
      // 레벨 카드 게이지 막대 채움(#227 PR3) — 헤더 칩에서는 쓰지 않는다
      style={{ '--f': Math.max(0, Math.min(1, row.frac)) } as CSSProperties}
      aria-label={`${row.label}, ${row.value}${row.done ? ', done' : row.dry ? ', dry' : ''}`}
    >
      <JarGauge frac={row.frac} fill={jarFill(row.label)} bad={bad} size={HUD_ICON} />
      {named &&
        (shadow ? (
          // 서버 그림(마운트 전): 같은 글자를 속성 + ::before/::after로만 그린다 — 서버 `<main>` 글자는 base와 같다(D-1210-08: 속성은 '안 바뀜').
          // 마운트 뒤 아래 글자 노드로 바뀐다(같은 서체·같은 폭 → 이동 0). 접근 이름은 li aria-label 그대로
          <span className="sl-sp-goal-l" data-a={lead} data-n={name} />
        ) : (
          <span className="sl-sp-goal-l">
            {/* 피할 칩 앞 'Avoid'(PR4 #316 5초 판독 1회차: 'Skull pot 0/16'이 채울 칩과 같은 꼴이라 '채울 목표 16'으로 읽혔다 — 9명 중 3명 추측·1명 오답) */}
            {lead ? (
              <>
                <span className="sl-sp-goal-a">{lead}</span> {nm.toLowerCase()}
              </>
            ) : (
              nm
            )}
            {mat && <span className="sl-sp-goal-m"> · {mat}</span>}
          </span>
        ))}
      {/* 수치만(낱말 'hit' 없음, D-1203-09) — 상태는 링 색·모양이 말한다 */}
      <span className="sl-sp-goal-v">{row.num ?? row.value}</span>
    </li>
  )
}

/** 보석 칸 — 오목한 소켓, 다 모으면 보석이 소켓 위로 박힌다(형태: 오목 → 볼록). */
function GemSocket({ got, total }: { got: number; total: number }) {
  return (
    <li className="sl-sp-gem" data-state={got >= total ? 'done' : undefined} aria-label={`Gems ${got} of ${total}`} style={{ '--f': total ? got / total : 0 } as CSSProperties}>
      <span className="sl-sp-gem-s">
        {/* size 18 글자는 render/board-v2.test가 고정(렌더 동결 — 0줄) — 렌더 크기는 CSS가 HUD_ICON 20으로 맞춘다(.sl-sp-gem-s svg) */}
        <GemRuby size={18} dim={got < total} />
      </span>
      <span className="sl-sp-gem-l">Gem</span>
      <span className="sl-sp-goal-v">
        {got}/{total}
      </span>
    </li>
  )
}

/**
 * 목표 띠: 항아리들 + 보석 칸. 칩은 보드 위 냄비의 화면 x 순서(왼쪽 → 오른쪽, #215) — 이름(Left pot·Right pot)과 자리가 맞게.
 * x가 없으면(옛 호출) 해골 항아리를 앞에 — GoalDock과 같은 순서.
 */
export function GoalStrip({ goals, gems, named, nameBad = false, avoid = false, label = 'Goals', live = true }: {
  goals: DockRow[]
  gems: { got: number; total: number }
  named: boolean
  nameBad?: boolean
  /** 이름을 단 피할 칩 앞에 'Avoid'(칩 줄 — 390 목표 띠·칩 모드 헤더). 레벨 카드는 칸 머리글 'Avoid'가 대신한다 */
  avoid?: boolean
  label?: string
  /** false = 서버 그림(마운트 전) — nameBad로 새로 단 이름은 글자 노드 대신 속성으로만(서버 `<main>` 글자 diff 0, #316 ①) */
  live?: boolean
}) {
  const rows = goals.every((g) => g.x !== undefined)
    ? goals.map((g, k) => ({ g, k })).sort((a, b) => a.g.x! - b.g.x! || a.k - b.k).map((o) => o.g)
    : [...goals].sort((a, b) => Number(b.kind === 'bad') - Number(a.kind === 'bad'))
  return (
    // 가로 스크롤 목록은 키보드로도 스크롤되게 포커스를 받는다(axe scrollable-region-focusable)
    <ul className="sl-sp-goals" aria-label={label} tabIndex={0} data-n={rows.length}>
      {rows.map((r, k) => (
        // nameBad(데스크톱 헤더 칩 모드): 피할 칩(해골)은 이름을 둔다 — '무엇을 피하나'는 글자로 읽혀야 한다(#288 리뷰, hud-text 피할 것).
        // 390 목표 띠는 칩 2개 이하일 때만(PR4 #316 — 3개 이상은 이름을 넣으면 1-8 마지막 칩이 가로 스크롤 밖으로 밀린다, hud-text 390 1-8 수량). 데스크톱은 헤더가 날개까지라 든다(spill.css)
        <GoalJar key={k} row={r} named={named || (nameBad && r.kind === 'bad')} avoid={avoid} shadow={!live && !named && nameBad && r.kind === 'bad'} />
      ))}
      {gems.total > 0 && <GemSocket got={gems.got} total={gems.total} />}
    </ul>
  )
}

/**
 * 별 배지 하나(PR4 #316, D-1209-12 — 준비·Run 상태의 별만): 별 모양(open 윤곽·got 채움·lost 금)을 사암 동전 위에 — open은 오목한 홈, got은 금빛 동전.
 * 별 svg는 HUD_ICON 20 그대로(단언 12i), 동전은 그 둘레 칸(spill.css .sl-sp-star-b). 결과 판 별(fx 연출)은 이 배지를 쓰지 않는다.
 */
function StarBadge({ state }: { state: StarCond['state'] }) {
  return (
    <span className="sl-sp-star-b">
      <StarMark state={state} size={HUD_ICON} />
    </span>
  )
}

/**
 * 별 묶음 하나(#227 PR2, D-1203-07) — 글자 없이 별 3개(보석 없는 방은 2개), 상태는 별 모양(open 윤곽·got 채움·lost 금)으로.
 * 조건 이름·Par 기준값은 접근 이름(aria-label)에만 — Par 숫자는 진행 줄 한 곳(단언 5). 그림자 0.
 */
export function StarConds({ conds, hidden }: { conds: StarCond[]; hidden?: boolean }) {
  return (
    <ul className="sl-sp-stars" aria-label="Stars" style={hidden ? { visibility: 'hidden' } : undefined}>
      {conds.map((c) => (
        <li key={c.key} className="sl-sp-star" data-star={c.key} data-state={c.state} aria-label={c.aria}>
          <StarBadge state={c.state} />
        </li>
      ))}
    </ul>
  )
}

/**
 * 레벨 카드의 별 조건 3줄(#227 PR3) — 별 모양(open·got·lost) + 조건 글자. Par 숫자는 카드가 있는 폭에서 여기 한 곳(진행 줄은 수만, 단언 5).
 */
export function StarRows({ conds }: { conds: StarCond[] }) {
  return (
    <ul className="sl-sp-stars sl-sp-starrows" aria-label="Stars">
      {conds.map((c) => (
        <li key={c.key} className="sl-sp-star" data-star={c.key} data-state={c.state} aria-label={c.aria}>
          <StarBadge state={c.state} />
          <span className="sl-sp-star-t">
            {c.text}
          </span>
        </li>
      ))}
    </ul>
  )
}

function RetryButton({ onRetry, onClearAll }: { onRetry(): void; onClearAll(): void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const long = useRef(false)
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  return (
    <button
      type="button"
      className="sl-sp-tool sl-btn-round"
      data-tray
      aria-label="Reset (hold to clear all)"
      onPointerDown={() => {
        long.current = false
        cancel()
        timer.current = setTimeout(() => {
          long.current = true
          onClearAll()
        }, LONG_PRESS_MS)
      }}
      onPointerUp={() => {
        cancel()
        if (!long.current) onRetry()
      }}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onRetry()
        }
      }}
    >
      <Icon name="retry" />
    </button>
  )
}

/**
 * 해답 재생 문(카드 #187 ①): Hint(진행 줄·돌 버튼)와 다른 자리(헤더)·다른 모양(점선 테 빈 버튼 + 아이콘)·확인 1탭(공통 하단 시트).
 * 손버릇으로 누르던 자리에 해답이 없게 — 진행 줄에는 Hint만 남는다. 데스크톱도 44×44(헤더 52 안이라 세로 예산 0).
 */
export function WatchSolution({ onWatch }: { onWatch(): void }) {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={btn} type="button" className="sl-sp-solve" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <Icon name="record" size={HUD_ICON} />
        <span>Solution</span>
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} labelledBy="sl-sp-solve-h" historyMark="__slSolve" className="sl-sp-solve-sheet" returnFocus={btn}>
        {(api) => (
          <div className="sl-sp-solve-in">
            <h2 id="sl-sp-solve-h">Watch the solution?</h2>
            <p>It replays one full answer from the start. You can try the level again right after.</p>
            <div className="sl-sp-solve-acts">
              <button type="button" className="sl-sp-solve-go" onClick={() => api.close(onWatch)}>
                Play the solution
              </button>
              <button type="button" className="sl-sp-solve-no" onClick={() => api.close()}>
                Keep trying
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </>
  )
}

/**
 * 메시지 판(카드 #215, D-1203-03) — 보드 액자 아래·진행 줄 바로 위의 종이 판. 줄 수는 빈 띠 높이로(bandOf, 최대 2줄),
 * 높이는 상태가 바뀌어도 그대로이고 비면 visibility:hidden(자리 유지 — layout-shift 0).
 * L1(목표·실패)은 15px 굵게, L2(동사·힌트·토스트)는 14px. 글자는 정적 — 화면 읽기 알림은 .sl-sp-msg 한 곳(role=status)이 한다.
 * inline(1440, 띠 < 22)은 L1만 진행 줄 안에 두고 L2는 사이드바 맨 위(SideLine).
 * Retry 뒤 '3 moves kept'(#299)는 L2 우선순위 안에 있고, L2가 없는 1줄 띠에서만 L1 뒤 꼬리로 붙는다(D-1211-02).
 */
function MessagePlate({ plate, band, width, hint, card }: { plate: Plate | null | undefined; band: Band; width?: number; hint?: ReactNode; card?: boolean }) {
  const l1 = plate?.l1 ?? null
  // 레벨 카드 안(#227 PR3, 1440 inline 띠): 진행 줄 24px 안에 끼우지 않고 카드 머리에 L1 lead + L2 두 줄 — 크롬 예산 밖(보드 옆 빈칸)
  const two = band.lines === 2 || !!card
  const l2 = two ? (plate?.l2 ?? null) : null
  // 1줄 띠(360×640 등)는 L2를 그리지 않는다 → Retry 뒤 유지 n개를 L1 뒤에. 꼬리는 줄이지 않고 앞 문장만 말줄임(spill.css [data-kept])
  const tail = band.lines === 1 && !card && l1 ? (plate?.kept ?? null) : null
  return (
    <div
      className="sl-sp-plate"
      data-lines={card ? 'card' : band.lines}
      data-state={plate?.state}
      // 실패 원인 코드(#216, D-1203-03) — #222 캡처 대리 하네스가 화면 글자보다 먼저 읽는다. 실패 화면에서만
      data-cause={plate?.cause ?? undefined}
      data-empty={!l1 && !l2 && !hint ? '1' : undefined}
      data-hint={hint ? '1' : undefined}
      style={band.lines === 'inline' || card ? undefined : { height: band.h, width }}
    >
      <div className="sl-sp-plate-t">
        <p className="sl-sp-l1" data-tone={l1?.tone} data-off={l1 ? undefined : '1'} data-kept={tail ? '1' : undefined}>
          {l1?.tone === 'fail' && <Icon name="info" size={HUD_ICON} className="sl-sp-msg-i" />}
          {l1 && <span key={l1.text}>{l1.text}</span>}
          {tail && (
            <span key={tail} className="sl-sp-kept">
              {` · ${tail}`}
            </span>
          )}
        </p>
        {two && (
          <p className="sl-sp-l2" data-off={l2 ? undefined : '1'}>
            {l2 && <span key={l2}>{l2}</span>}
          </p>
        )}
      </div>
      {hint}
    </div>
  )
}

/** 진행 줄·판·사이드바 어디에 두든 같은 Hint 돌 버튼(44×44, #216 데스크톱 26px 폐기) */
function HintButton({ onHint }: { onHint: { stage: number; onOpen(): void } }) {
  return (
    <button type="button" className="sl-sp-hintbtn" aria-label={`Show hint ${onHint.stage} of 2`} onClick={onHint.onOpen}>
      {onHint.stage === 1 ? 'Hint' : 'Hint 2'}
    </button>
  )
}

function VerbButton({ v, selected, compact, onVerb }: { v: TrayVerb; selected: boolean; compact: boolean; onVerb(v: Verb): void }) {
  const mode = v.verb !== 'trigger'
  return (
    <button
      type="button"
      className="sl-sp-verb"
      data-on={mode && selected ? '1' : undefined}
      data-out={v.left === 0 ? '1' : undefined}
      aria-pressed={mode ? selected : undefined}
      aria-label={`${v.label}${v.left !== null ? `, ${v.left} left` : ''}`}
      onClick={() => onVerb(v.verb)}
    >
      <Icon name={VERB_ICON[v.verb]} size={HUD_ICON} />
      {/* 좁은 화면에서도 라벨은 숨기지 않는다(#215·#192 ③) — compact는 아이콘 아래 12px 굵게, 버튼 52px 안 */}
      <span className="sl-sp-verb-l">{v.label}</span>
      {v.left !== null && <span className="sl-sp-verb-n">{v.left}</span>}
    </button>
  )
}

/**
 * 진행 줄(#227 PR2) — '0 moves · Par 2 moves in 5.3s'. 낱말과 숫자 모두 Bricolage(mono 0 — 장부·디버그처럼 보였다, D-1203-09),
 * 숫자만 굵게·고정폭 숫자(tabular-nums). Par 숫자는 화면에서 여기 한 곳(단언 5). 수를 숨기는 판(1-1·1-2)은 moves null → Par만.
 */
export function ProgressLine({ progress }: { progress: NonNullable<SpillFrameProps['progress']> }) {
  const { moves, par, over } = progress
  return (
    <span className="sl-sp-prog" data-testid="hud-moves" data-over={over ? '1' : undefined}>
      {moves !== null && (
        <span className="sl-sp-prog-m">
          <b>{moves}</b> {moves === 1 ? 'move' : 'moves'}
        </span>
      )}
      {par && (
        <span className="sl-sp-prog-p">
          Par <b>{par.moves}</b> {par.moves === 1 ? 'move' : 'moves'} in <b>{`${par.secs.toFixed(1)}s`}</b>
        </span>
      )}
    </span>
  )
}

export function Frame(p: SpillFrameProps) {
  const l = p.layout
  const desk = l.desktop
  // 같은 입력(vw·vh·dpr·safeBottom)으로 chrome.ts가 고른 단을 다시 고른다 — 그린 높이 = 예산
  const d = hudDims(l.vw, l.vh, l.cssPerCell > 0 ? l.devicePerCell / l.cssPerCell : 1, l.safeBottom)
  const face = runFace(p.run.action, p.run.watching)
  const conds = hudConds(p.stars)
  const frameW = l.cssW + d.frameH * 2
  const frameH = l.cssH + d.frameV * 2
  // 동사 2개 이상이 좁은 줄(390 화면 · 1366 액자 360)에 들 때는 세로 패드(아이콘 위 · 라벨 아래)로 — 라벨은 숨기지 않는다(#215)
  const compactVerbs = p.verbs.length > 1 && (desk ? frameW < 420 : l.stageW < 420)
  // 메시지 판 단계(#215): 액자 아래 빈 띠 높이로 2줄·1줄·inline(최대 2줄). 띠 안이라 보드·크롬 예산은 그대로
  const band = bandOf(bandPx(l.trayH, d, l.safeBottom))
  const inline = band.lines === 'inline'
  // Hint 자리(#216, D-1203-03 '관찰 + 오른쪽 Hint'): 데스크톱 2줄 판은 판 오른쪽, 그 밖의 데스크톱(inline·1줄)은 사이드바 맨 위,
  // 모바일은 진행 줄(지금 자리 — 판 폭 256에서 버튼이 문장을 자르지 않게). 어디든 44×44(데스크톱 진행 줄 24px 안에는 두지 않는다)
  const hint = p.onHint ? <HintButton onHint={p.onHint} /> : null
  // 레벨 카드 열(#227 PR3, D-1203-07·09): 보드 액자 왼쪽 빈칸(바깥 여백 24 + 액자와 12) — 1366 307 · 1440 264. 새 단(tier) 없음, .sl-sp-stage 안 절대 배치.
  // 들어가지 않는 데스크톱(900~1279 일부)은 PR2처럼 헤더 한 줄 칩.
  const frameLeft = (l.stageW - frameW) / 2
  const cardW = desk ? Math.min(CARD_MAX, Math.floor(frameLeft - CARD_GAP - CARD_EDGE)) : 0
  const card = cardW >= CARD_MIN
  // 카드가 들어가지 않는 데스크톱(900~1279 일부, 창 높이에 따라 ~1352) = 헤더 칩 모드
  const chips = desk && !card
  // 카드가 있는 폭(1366·1440)은 메시지 판·Hint를 레벨 카드 머리로(D-1203-11 수정 1회 — 보드 아래 판·꼬리표가 겹겹이 쌓여 산만했다). 보드 아래 띠는 비워 둔다
  const hintAt: 'plate' | 'side' | 'line' | 'card' | null = !hint ? null : desk ? (card ? 'card' : band.lines === 2 ? 'plate' : 'side') : 'line'
  const phase = p.stars.phase
  const fills = p.goals.filter((g) => g.kind !== 'bad')
  const bads = p.goals.filter((g) => g.kind === 'bad')
  const scene = phase === 'cleared' ? 'clear' : phase === 'failed' ? 'fail' : undefined
  // P11 CLS: 서버 그림은 390×844 배치(SpillPlayer SSR_LAYOUT) — 넓은 화면은 측정 뒤 배치가 통째로 바뀌어 이동(1440 CLS 0.134)이 났다.
  // 마운트 표시(data-ready)가 붙기 전에는 900px 이상에서 숨긴다(spill.css) — 나타나는 것은 레이아웃 이동이 아니다. 모바일(390)은 그대로 보인다.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  // #227 PR3b(D-1203-13): 데스크톱 노트 자리 — 'side'(㉮ PR3) · 'below'(㉯ 첫 화면 아래) · 'fill'(㉰ ㉯ + 무대 채움). CSS 배치만, DOM 순서·문장 그대로
  const below = desk && DESK_LAYOUT !== 'side'
  const fill = desk && DESK_LAYOUT === 'fill'
  // M1(#288): 칩 모드 + 무대 채움 — 사이드바 자리(aside)가 첫 화면 아래(100dvh 뒤)라 Solution·Hint·inline L2가 첫 화면 밖이었다(1-3 실패 3번 뒤 y 817).
  // 오른쪽 날개(.sl-sp-main 오른쪽 320, 비어 있던 무대 옆 풍경) 맨 위로 옮긴다. 헤더도 날개 위까지(spill.css) — 칩 숫자·피할 이름이 들어갈 폭
  const wing = chips && fill
  // 칩 모드 별 묶음 자리(#288 2차 리뷰): 보통은 진행 줄 오른쪽. inline 판(띠 < 22, vh 약 900~925)은 L1 원인 문장이 진행 줄에 같이 있어
  // 별(72px)이 들어오면 판 폭이 273 → 201로 줄어 'Last run: both pots got no…'가 잘렸다 → 날개 열 맨 위(fill) 또는 헤더 칩 줄(side·below)로
  const starsAt: 'line' | 'wing' | 'hdr' | null = !chips ? null : !inline ? 'line' : wing ? 'wing' : 'hdr'
  useBelowFold(below, phase)
  return (
    <div
      className="sl-spill"
      data-desk={desk ? '1' : undefined}
      data-ready={ready ? '1' : undefined}
      data-tier={d.tier}
      data-card={card ? '1' : undefined}
      data-notes={DESK_LAYOUT === 'side' ? 'side' : 'below'}
      data-fill={fill ? '1' : undefined}
      style={card ? ({ '--sl-card-w': `${cardW}px` } as CSSProperties) : undefined}
    >
      {/* JS가 없으면 측정도 없다 — 숨김(spill.css data-ready)을 푼다 */}
      <noscript>
        <style>{'.sl-spill{visibility:visible!important}'}</style>
      </noscript>
      <IconSprite />
      <div className="sl-sp-main" onPointerDownCapture={p.onPointer} onPointerUpCapture={p.onPointer}>
        <span className="sl-sp-dunes" aria-hidden />
        {/* 데스크톱 무대 면(D-1203-11): 보드 열·카드 열 뒤 따뜻한 중간 명도 면 — 형제 요소(보드 조상 아님), 새 높이 0 */}
        <span className="sl-sp-stageplane" aria-hidden />
        <SpillHeader
          badge={p.title.badge}
          name={p.title.name}
          backHref={p.title.backHref}
          backLabel={p.title.backLabel}
          sound={p.sound}
          onSound={p.onSound}
          // 모바일은 헤더, 데스크톱은 옆 패널 맨 위(헤더 줄은 목표·별 칩으로 가득 — 1366에서 겹쳤다, 리뷰)
          action={p.onWatch && !desk ? <WatchSolution onWatch={p.onWatch} /> : null}
        >
          {chips && (
            // 헤더 칩(#288, D-1209-04): 이름 없는 칩(390과 같은 규칙 — 목표 1개면 이름, 피할 칩은 늘 이름) — 별 묶음은 진행 줄 오른쪽으로(아래).
            // 900~1300폭에서 이름 칩 + 별이 제목·소리·메뉴를 덮었다(900 1-3 제목 108px, 별이 메뉴 44px — 클릭 가로챔)
            <div className="sl-sp-strip">
              <GoalStrip goals={p.goals} gems={p.gems} named={p.goals.length === 1} nameBad avoid />
              {starsAt === 'hdr' && <StarConds conds={conds} hidden={p.toolsHidden} />}
            </div>
          )}
        </SpillHeader>
        {!desk && (
          <div className="sl-sp-strip" style={{ height: d.strip }}>
            {/* 피할 칩 이름(PR4 #316 — hud-text 390 Retry 뒤·Run 틱 '피할 것'): 칩이 2개 이하(1-5·2-5 등)일 때만 'Avoid skull pot' 글자를 둔다.
                3개 이상(1-8)은 이름을 넣으면 마지막 수량 칩이 가로 스크롤 밖으로 밀린다 — 그 판은 준비 판 L1 문장이 피할 것을 말한다.
                live: 서버 그림은 이 띠(390 배치)라 마운트 전엔 속성으로만 그린다(서버 `<main>` 글자 diff 0). 데스크톱 헤더 칩은 서버 그림에 없어 그대로 */}
            <GoalStrip goals={p.goals} gems={p.gems} named={p.goals.length === 1} nameBad={p.goals.length + (p.gems.total > 0 ? 1 : 0) <= 2} avoid live={ready} />
            {/* 결과 판이 뜨면 별 묶음은 자리만 남기고 숨긴다(D-1203-07 — 별은 결과 판이 말한다) */}
            <StarConds conds={conds} hidden={p.toolsHidden} />
          </div>
        )}
        <div className="sl-sp-stage" style={{ height: frameH }} data-scene={scene}>
          {wing && (inline || hintAt === 'side' || p.onWatch || starsAt === 'wing') && (
            // 날개 열: 보드 액자 위 끝과 같은 높이에서 시작(스테이지 오른쪽 밖 = .sl-sp-main 오른쪽 padding 320). 절대 배치 — 버튼이 생겨도 레이아웃 이동 0
            <div className="sl-sp-wing" style={{ top: d.frameV }}>
              {starsAt === 'wing' && <StarConds conds={conds} hidden={p.toolsHidden} />}
              {inline && (
                <p className="sl-sp-l2" data-side="1" data-off={p.plate?.l2 ? undefined : '1'}>
                  {p.plate?.l2 && <span key={p.plate.l2}>{p.plate.l2}</span>}
                </p>
              )}
              {hintAt === 'side' && <div className="sl-sp-hint-row">{hint}</div>}
              {p.onWatch && (
                <div className="sl-sp-solve-row">
                  <WatchSolution onWatch={p.onWatch} />
                </div>
              )}
            </div>
          )}
          {card && (
            // 레벨 카드: 지금 일어난 일(메시지 판) → 목표 게이지 → 별 3개 조건(Par 숫자는 여기 한 곳 — 진행 줄은 수만). 결과 판이 뜨면 자리만 남기고 숨긴다
            <section className="sl-sp-card" aria-label="Level" style={{ width: cardW, top: d.frameV, visibility: p.toolsHidden ? 'hidden' : undefined }}>
              <MessagePlate plate={p.plate} band={band} card />
              {/* Hint(44)는 판 밖 바로 아래 — 판 높이 고정(106) 안에 두면 두 줄 원인 문장과 겹친다 */}
              {hintAt === 'card' && <div className="sl-sp-hint-row">{hint}</div>}
              <div className="sl-sp-card-sec">
                <p className="sl-sp-cap">Goal</p>
                <GoalStrip goals={fills} gems={p.gems} named />
              </div>
              {/* 피할 것은 Goal 밑이 아니라 따로 'Avoid' 칸(PR4 #316 5초 판독 1회차 — Goal 밑 'Skull pot 0/16'이 채울 목표로 읽혔다) */}
              {bads.length > 0 && (
                <div className="sl-sp-card-sec" data-avoid="1">
                  <p className="sl-sp-cap">Avoid</p>
                  <GoalStrip goals={bads} gems={NO_GEMS} named label="Avoid" />
                </div>
              )}
            </section>
          )}
          {card && (
            // 오른쪽 짝 카드(iteration 2 — reviewer 3/3 '오른쪽 절반이 비었다'): 액자 오른쪽 + 12, 왼쪽 카드와 대칭. 별 조건 · 해답 · 노트 안내.
            // 접근 이름 'Stars'는 안쪽 별 목록(ul) 한 곳만 — section에도 두면 화면 읽기가 'Stars'를 두 번 읽는다(#305 L3)
            <section
              className="sl-sp-card"
              data-side="r"
              style={{ width: cardW, top: d.frameV, left: `calc(50% + ${frameW / 2 + CARD_GAP}px)`, visibility: p.toolsHidden ? 'hidden' : undefined }}
            >
              <div className="sl-sp-card-sec">
                <p className="sl-sp-cap">Stars</p>
                <StarRows conds={conds} />
              </div>
              {p.onWatch && (
                <div className="sl-sp-solve-row">
                  <WatchSolution onWatch={p.onWatch} />
                </div>
              )}
            </section>
          )}
          {/* 사암 액자(2단 베벨) — 두께는 chrome.ts 단(A 20·8 / B 12·6 / C 3 / 데스크톱 20). 보드 셀 렌더는 그대로(D-1130-01) */}
          <div className="sl-sp-glass" style={{ width: frameW, height: frameH, padding: `${d.frameV}px ${d.frameH}px` }} data-thick={d.frameV >= 12 ? '1' : undefined}>
            <div className="sl-sp-board" data-spill-board style={{ width: l.cssW, height: l.cssH }}>
              {p.board}
            </div>
          </div>
        </div>
        <div className="sl-sp-tray" style={{ height: Math.max(0, l.trayH - d.frameV) + l.safeBottom, paddingBottom: d.padBottom + l.safeBottom }}>
          {!inline && !card && <MessagePlate plate={p.plate} band={band} width={frameW} hint={hintAt === 'plate' ? hint : null} />}
          <div className="sl-sp-line" style={{ height: d.line, width: desk ? frameW : undefined }}>
            <div className="sl-sp-lt">
              {/* 결과가 뜨면(도구 숨김) 진행 줄은 그리지 않는다 — 시트 기록 칸과 같은 정보가 두 번(카드 #173) */}
              {p.progress && !p.toolsHidden && <ProgressLine progress={card ? { ...p.progress, par: null } : p.progress} />}
              {inline && !card && <MessagePlate plate={p.plate} band={band} />}
              {/* 화면 읽기 알림 한 곳(토스트·실패·힌트) — 보이는 글자는 메시지 판. 목표 문장은 정적이라 로드 때 읽어 대지 않는다 */}
              <span className="sl-sp-msg" role="status" aria-live="polite" data-tone={p.message?.tone}>
                {p.message?.text}
              </span>
            </div>
            {/* 헤더 칩 모드의 별 묶음(#288) — 진행 줄 'Par …' 바로 오른쪽(24 줄 안, 아이콘만). inline 판이면 날개·헤더(위 starsAt). 결과 판이 뜨면 자리만 남긴다 */}
            {starsAt === 'line' && <StarConds conds={conds} hidden={p.toolsHidden} />}
            {hintAt === 'line' && hint}
          </div>
          {/* 받침(plinth) 위 도구 트레이 — 1440에서 폭 = 보드 액자 폭 */}
          <div
            className="sl-sp-tools"
            style={{ height: d.tools, width: desk ? frameW : undefined, visibility: p.toolsHidden ? 'hidden' : undefined }}
            data-compact={compactVerbs ? '1' : undefined}
          >
            <div className="sl-sp-verbs">
              {p.verbs.map((v) => (
                <VerbButton key={v.verb} v={v} selected={p.selected === v.verb} compact={compactVerbs} onVerb={p.onVerb} />
              ))}
            </div>
            <button type="button" className="sl-sp-tool sl-btn-round" data-tray aria-label="Undo" disabled={!p.canUndo} onClick={p.onUndo}>
              <Icon name="undo" />
            </button>
            <RetryButton onRetry={p.onRetry} onClearAll={p.onClearAll} />
            <button type="button" className="sl-sp-tool sl-btn-round sl-sp-speed" data-tray aria-label={`Speed ${p.speed}x`} disabled={!p.speedOn} onClick={p.onSpeed}>
              {p.speed}x
            </button>
            <button
              type="button"
              data-spill-run
              className={face.primary ? 'sl-sp-run sl-btn-primary' : 'sl-sp-run'}
              data-primary={face.primary ? '1' : undefined}
              data-glow={p.runHighlight ? '1' : undefined}
              onClick={() => p.onRun(p.run.action)}
            >
              <Icon name={face.icon} />
              <span>{face.label}</span>
            </button>
          </div>
        </div>
        {p.overlay}
      </div>
      {/* 노트가 첫 화면 아래일 때 첫 화면의 길잡이 — 토글이 아니라 기존 #field-notes로 가는 앵커(D-1203-13 SEO 조건) */}
      {below && (
        <a className="sl-sp-notes-a" href="#field-notes">
          Field notes <Icon name="next" />
        </a>
      )}
      <aside className="sl-sp-aside">
        {/* inline 판(1440)의 L2 — 사이드바 맨 위, 같은 종이 판(칩 모드 + fill은 날개 열) */}
        {inline && !card && !wing && (
          <p className="sl-sp-l2" data-side="1" data-off={p.plate?.l2 ? undefined : '1'}>
            {p.plate?.l2 && <span key={p.plate.l2}>{p.plate.l2}</span>}
          </p>
        )}
        {hintAt === 'side' && !wing && <div className="sl-sp-hint-row">{hint}</div>}
        {desk && !card && !wing && p.onWatch && (
          <div className="sl-sp-solve-row">
            <WatchSolution onWatch={p.onWatch} />
          </div>
        )}
        {desk && (
          <p className="sl-sp-notes-h" id="field-notes" tabIndex={below ? -1 : undefined}>
            Field notes
          </p>
        )}
        {p.aside}
      </aside>
    </div>
  )
}

/** 페이지 스크롤로 넘기는 키(Space·방향키) — 노트가 첫 화면 아래일 때 게임 화면에서 누르면 페이지가 내려가 보드가 밀린다 */
const SCROLL_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

/**
 * 노트가 첫 화면 아래(㉯·㉰)일 때의 스크롤 안전장치(D-1203-13 '스크롤 전환 위험'):
 *  - 첫 화면(scrollY 0)에서 게임 쪽 Space·방향키는 페이지를 굴리지 않는다(preventDefault). 노트 안·입력칸·대화상자·이미 내려가 읽는 중이면 그대로.
 *    버튼·링크 위 Space는 누르기라 건드리지 않는다.
 *  - Retry(실패·클리어 → 준비)로 판이 다시 시작되면 맨 위로 — 보드·도구가 첫 화면에 온전히 보이게. 첫 마운트는 건드리지 않는다(뒤로가기 복원).
 *  - 뒤로가기 복원은 브라우저 기본에 맡긴다(e2e [17]: 노트 자리 → 공략 링크 → 뒤로가기 scrollY 복원).
 */
function useBelowFold(on: boolean, phase: string) {
  useEffect(() => {
    if (!on) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !SCROLL_KEYS.has(e.key)) return
      if (window.scrollY > 0) return
      const t = e.target instanceof Element ? e.target : null
      if (t?.closest('.sl-sp-aside, input, textarea, select, [contenteditable], [role=dialog]')) return
      if (e.key === ' ' && t?.closest('button, a, summary, [role=button]')) return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [on])
  const prev = useRef(phase)
  useEffect(() => {
    const was = prev.current
    prev.current = phase
    if (on && phase === 'setup' && was !== 'setup' && window.scrollY > 0) window.scrollTo({ top: 0 })
  }, [on, phase])
}

export const SpillHud: SpillHudKit = { chrome: spillChrome, Frame }
