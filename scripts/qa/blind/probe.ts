/**
 * 캡처 대리 하네스(#222) — 페이지의 실제 컨트롤러 상태를 읽는 브라우저 안 함수(page.evaluate로 보낸다).
 *
 * 우선순위: DOM `data-tick`·`data-cause`(#216 이후)가 있으면 그것을 쓴다. 없으면 보드 캔버스의 React fiber를 거슬러
 * SpillPlayer의 `useState(() => new SpillController(level))` 값을 찾아 `getState()`를 읽는다(읽기만, 앱 코드 변경 0).
 * 화면 글자를 정규식으로 해석하지 않는다. 메시지 줄(`.sl-sp-msg-t`) 글자는 원문 기록용으로만 가져온다.
 */
import type { PlayAction } from '../../../src/lib/spill/play/attempt'

export interface Probe {
  src: 'data-tick' | 'fiber' | 'none'
  phase: string | null
  tick: number
  speed: number
  speedCap: number
  boost: boolean
  watching: boolean
  failReason: string | null
  resultTicks: number | null
  salt: number | null
  lh: string | null
  actions: PlayAction[]
  setupCount: number
  cause: string | null
  causeSrc: 'data-cause' | 'page-state' | null
  /** 메시지 줄 원문과 톤(fail·info) */
  msg: string | null
  msgTone: string | null
  /** 눌린 도구 버튼의 접근 이름(예: 'Ice, 1 left') */
  selected: string | null
  /** 오버레이(입력) 캔버스 박스, CSS px */
  rect: { left: number; top: number; width: number; height: number } | null
}

/** page.evaluate(probePage)로 보낸다 — 이 함수 몸체만 브라우저에서 돈다(바깥 변수 참조 금지). */
export function probePage(): Probe {
  type Ctl = { getState(): Record<string, unknown>; sim: { salt: number }; lh: string }
  const board = document.querySelector('[data-spill-board]')
  const canvases = board ? board.querySelectorAll('canvas') : document.querySelectorAll('canvas')
  const overlay = canvases.length ? (canvases[canvases.length - 1] as HTMLElement) : null
  const r = overlay?.getBoundingClientRect()
  // 메시지 판 L1(#235·#250 이후 `.sl-sp-plate .sl-sp-l1`, data-tone 'fail'). 옛 메시지 줄(`.sl-sp-msg-t`)은 대비용으로 남긴다
  const l1El = document.querySelector('.sl-sp-plate .sl-sp-l1')
  const msgEl = l1El ?? document.querySelector('.sl-sp-msg-t')
  const tone = (l1El ? l1El.getAttribute('data-tone') : document.querySelector('.sl-sp-msg')?.getAttribute('data-tone')) ?? null
  let ctl: Ctl | null = null
  let causes: { cause: string; text: string }[] = []
  const el = (overlay ?? document.querySelector('canvas')) as unknown as Record<string, unknown> | null
  const key = el ? Object.keys(el).find((k) => k.startsWith('__reactFiber$')) : undefined
  const hooks = (fiber: Record<string, unknown> | null | undefined): unknown[] => {
    const out: unknown[] = []
    let h = fiber?.memoizedState as Record<string, unknown> | null
    while (h && typeof h === 'object' && 'next' in h) { out.push(h.memoizedState); h = h.next as Record<string, unknown> | null }
    return out
  }
  let f = key ? (el![key] as Record<string, unknown> | null) : null
  while (f && !ctl) {
    for (const v of hooks(f)) {
      const o = v as Record<string, unknown> | null
      if (o && typeof o === 'object' && typeof (o as { getState?: unknown }).getState === 'function' && 'sim' in o) ctl = o as unknown as Ctl
    }
    // 원인 상태: DOM에 붙은 fiber는 낡은 쪽(alternate)일 수 있어 둘 다 본다 — 아래에서 화면 문장과 같은 것만 고른다
    if (ctl) for (const fb of [f, f.alternate as Record<string, unknown> | null]) for (const v of hooks(fb)) {
      const o = v as Record<string, unknown> | null
      if (o && typeof o === 'object' && 'cause' in o && 'text' in o && 'dry' in o) causes.push(o as unknown as { cause: string; text: string })
    }
    f = f.return as Record<string, unknown> | null
  }
  const msgText = msgEl ? (msgEl.textContent ?? '').trim() : ''
  causes = causes.filter((c) => c.text === msgText)
  const causeState = causes[0] ?? null
  const dataTick = document.querySelector('[data-tick]')?.getAttribute('data-tick')
  const dataCause = document.querySelector('[data-cause]')?.getAttribute('data-cause') ?? null
  const s = ctl ? ctl.getState() : null
  const res = s?.result as { ticks: number } | null | undefined
  const setup = (s?.setup as PlayAction[] | undefined) ?? []
  const run = (s?.run as PlayAction[] | undefined) ?? []
  const phase = (s?.phase as string | undefined) ?? null
  return {
    src: dataTick != null ? 'data-tick' : ctl ? 'fiber' : 'none',
    phase,
    tick: dataTick != null ? Number(dataTick) : ((s?.tick as number | undefined) ?? -1),
    speed: (s?.speed as number | undefined) ?? 1,
    speedCap: (s?.speedCap as number | undefined) ?? 1,
    boost: !!s?.boost,
    watching: !!s?.watching,
    failReason: (s?.failReason as string | null | undefined) ?? null,
    resultTicks: res ? res.ticks : null,
    salt: ctl ? ctl.sim.salt : null,
    lh: ctl ? ctl.lh : null,
    actions: [...setup, ...run].map((a) => ({ ...a })),
    setupCount: setup.length,
    cause: dataCause ?? (phase === 'failed' && causeState ? causeState.cause : null),
    causeSrc: dataCause ? 'data-cause' : phase === 'failed' && causeState ? 'page-state' : null,
    msg: msgText || null,
    msgTone: tone,
    selected: document.querySelector('button.sl-sp-verb[aria-pressed="true"]')?.getAttribute('aria-label') ?? null,
    rect: r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null,
  }
}
