/**
 * PR4 글자 선검사(#355) — 브라우저 쪽 측정. 판정은 judge.ts(순수 함수)가 한다.
 *
 *  1. findInPage(페이지 안): 범위(scope) 안에서 정답 정규식이 맞는 가장 안쪽 요소를 찾고, 맞은 글자마다 Range rect·글자 크기·DOM 진단을 낸다.
 *     후보 요소에는 data-hudtext-c 표식을 붙인다(측정 중에만 — 스타일 규칙에 걸리지 않는 이름).
 *  2. measure(노드): 후보마다 글자 rect를 감싼 영역을 두 번 찍는다 — on(그대로)·off(그 요소 글자만 투명). judge.inkOf가 픽셀로 잉크·대비를 잰다.
 * DOM 진단(clip·hidden·뷰 밖·가림·말줄임·aria)은 이유 설명용이다. PASS/FAIL은 픽셀만 정한다.
 */
import { decodePng } from '../board-crop/png'
import { inkOf, judge, pickBest, type Box, type Probe, type Verdict, type Want } from './judge'

export const OFF_ATTR = 'data-hudtext-off'
export const CAND_ATTR = 'data-hudtext-c'
const OFF_CSS = `[${OFF_ATTR}],[${OFF_ATTR}] *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}`

export interface Found { want: Want; probes: (Probe & { id: number })[]; ariaOnly: boolean }

/** 페이지 안에서 돈다(page.evaluate). 바깥 변수를 쓰지 않는다 */
export function findInPage(arg: { scope: string; wants: { label: string; re: string; flags: string }[]; attr: string }) {
  const root = document.querySelector(arg.scope)
  const vw = innerWidth
  const vh = innerHeight
  let next = 0
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'])
  const all = root ? [root, ...root.querySelectorAll('*')].filter((e) => !SKIP.has(e.tagName) && !e.closest('script,style,noscript,template')) : []
  const name = (e: Element) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`
  const r1 = (v: number) => Math.round(v * 10) / 10
  return arg.wants.map((w) => {
    const re = new RegExp(w.re, w.flags)
    const hit = all.filter((e) => re.test(e.textContent ?? ''))
    const minimal = hit.filter((e) => ![...e.children].some((c) => re.test(c.textContent ?? '')))
    const probes: { id: number; text: string; el: string; words: { text: string; fontPx: number; chars: { ch: string; box: { x: number; y: number; w: number; h: number } | null }[] }[]; hints: string[] }[] = []
    for (const el of minimal) {
      // 글자 노드와 textContent 오프셋을 맞춘다
      const nodes: { n: Text; start: number }[] = []
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let pos = 0
      for (let n = tw.nextNode() as Text | null; n; n = tw.nextNode() as Text | null) {
        nodes.push({ n, start: pos })
        pos += n.data.length
      }
      const at = (i: number) => {
        const k = nodes.findIndex((x, j) => i >= x.start && (j === nodes.length - 1 || i < nodes[j + 1].start))
        return k < 0 ? null : { n: nodes[k].n, off: i - nodes[k].start }
      }
      // 요소 하나에 표식 하나(같은 요소 안 여러 매치는 같은 id — off 장은 요소 단위로 찍는다)
      const id = next++
      el.setAttribute(arg.attr, String(id))
      const g = new RegExp(w.re, w.flags.includes('g') ? w.flags : w.flags + 'g')
      const text = el.textContent ?? ''
      for (let m = g.exec(text); m; m = g.exec(text)) {
        if (!m[0].length) {
          g.lastIndex++
          continue
        }
        const words: (typeof probes)[number]['words'] = []
        let cur: (typeof words)[number] | null = null
        const hints = new Set<string>()
        for (let i = m.index; i < m.index + m[0].length; i++) {
          const ch = text[i]
          if (/\s/.test(ch)) {
            cur = null
            continue
          }
          const loc = at(i)
          let box: { x: number; y: number; w: number; h: number } | null = null
          let px = 0
          if (loc) {
            const r = document.createRange()
            r.setStart(loc.n, loc.off)
            r.setEnd(loc.n, loc.off + 1)
            const rect = [...r.getClientRects()].find((q) => q.width > 0 || q.height > 0)
            if (rect) box = { x: r1(rect.left), y: r1(rect.top), w: r1(rect.width), h: r1(rect.height) }
            const pe = loc.n.parentElement
            if (pe) {
              const cs = getComputedStyle(pe)
              // CSS transform 배율(scale)까지 — 조상 행렬의 넓이 배율 제곱근을 곱한다(rect/offset 비는 반올림 때문에 쓰지 않는다)
              let scale = 1
              for (let a: Element | null = pe; a; a = a.parentElement) {
                const t = getComputedStyle(a).transform
                if (t && t !== 'none') {
                  const mx = new DOMMatrixReadOnly(t)
                  scale *= Math.sqrt(Math.abs(mx.a * mx.d - mx.b * mx.c))
                }
              }
              px = parseFloat(cs.fontSize) * scale
              if (!pe.checkVisibility({ opacityProperty: true, visibilityProperty: true })) hints.add('hidden')
              for (let a: Element | null = pe; a; a = a.parentElement) {
                const s = getComputedStyle(a)
                if ((s.clip && s.clip !== 'auto') || (s.clipPath && s.clipPath !== 'none')) hints.add('clip')
                if (s.textOverflow === 'ellipsis' && (a as HTMLElement).scrollWidth > (a as HTMLElement).clientWidth + 0.5) hints.add('말줄임')
              }
              if (box) {
                const cx = box.x + box.w / 2
                const cy = box.y + box.h / 2
                if (cx < 0 || cy < 0 || cx > vw || cy > vh) hints.add('뷰 밖')
                else {
                  const top = document.elementFromPoint(cx, cy)
                  if (top && !pe.contains(top) && !top.contains(pe)) hints.add('가림')
                }
              }
            }
          }
          if (!cur) {
            cur = { text: '', fontPx: Infinity, chars: [] }
            words.push(cur)
          }
          cur.text += ch
          cur.chars.push({ ch, box })
          cur.fontPx = Math.min(cur.fontPx, px)
        }
        for (const wd of words) wd.fontPx = Number.isFinite(wd.fontPx) ? Math.round(wd.fontPx * 100) / 100 : 0
        probes.push({ id, text: m[0], el: name(el), words, hints: [...hints] })
      }
    }
    const ariaOnly = !probes.length && all.some((e) => re.test(e.getAttribute('aria-label') ?? ''))
    return { probes, ariaOnly }
  })
}

/** 정답 목록을 재고 판정한다. 범위 밖·뷰 밖 글자는 off 장을 찍지 않는다(잉크 0) */
export async function measure(page: any, scope: string, wants: Want[]): Promise<{ want: Want; verdict: Verdict; candidates: number }[]> {
  await page.evaluate((css: string) => {
    if (document.getElementById('hudtext-off-css')) return
    const s = document.createElement('style')
    s.id = 'hudtext-off-css'
    s.textContent = css
    document.head.appendChild(s)
  }, OFF_CSS)
  const found: { probes: (Probe & { id: number })[]; ariaOnly: boolean }[] = await page.evaluate(findInPage, { scope, wants, attr: CAND_ATTR })
  const vp = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }))
  const out: { want: Want; verdict: Verdict; candidates: number }[] = []
  for (let k = 0; k < wants.length; k++) {
    const vs: Verdict[] = []
    for (const p of found[k].probes) {
      const boxes = p.words.flatMap((w) => w.chars.map((c) => c.box)).filter((b): b is Box => !!b)
      const x0 = Math.max(0, Math.floor(Math.min(...boxes.map((b) => b.x)) - 1))
      const y0 = Math.max(0, Math.floor(Math.min(...boxes.map((b) => b.y)) - 1))
      const x1 = Math.min(vp.w, Math.ceil(Math.max(...boxes.map((b) => b.x + b.w)) + 1))
      const y1 = Math.min(vp.h, Math.ceil(Math.max(...boxes.map((b) => b.y + b.h)) + 1))
      let shots = null
      if (boxes.length && x1 > x0 && y1 > y0) {
        const clip = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
        const sel = `[${CAND_ATTR}="${p.id}"]`
        const on = decodePng(await page.screenshot({ clip, animations: 'disabled', caret: 'hide' }))
        await page.evaluate(([s, a]: [string, string]) => document.querySelector(s)?.setAttribute(a, ''), [sel, OFF_ATTR])
        const off = decodePng(await page.screenshot({ clip, animations: 'disabled', caret: 'hide' }))
        await page.evaluate(([s, a]: [string, string]) => document.querySelector(s)?.removeAttribute(a), [sel, OFF_ATTR])
        shots = { on, off, origin: { x: x0, y: y0 }, dpr: on.width / clip.width }
      }
      vs.push(judge(p, inkOf(p, shots)))
    }
    out.push({ want: wants[k], verdict: pickBest(vs, found[k].ariaOnly), candidates: found[k].probes.length })
  }
  await page.evaluate((a: string) => document.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a)), CAND_ATTR)
  return out
}

/** 오답 검사 변형(--mutate): 후보 요소에 표식을 붙이고 숨긴다. 모든 칸이 빨강이어야 정상 */
export const MUTATIONS: Record<string, string> = {
  clip: 'position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important',
  visibility: 'visibility:hidden!important',
  opacity: 'opacity:0!important',
  offscreen: 'position:fixed!important;left:-10000px!important;top:0!important',
  small: 'font-size:11px!important',
  aria: '',
}
export const MUT_ATTR = 'data-hudtext-mut'

/** 정답이 맞은 요소에 변형을 건다. aria는 글자를 지우고 aria-label로만 남긴다(#314 뒤 900 1-8 '수량이 aria로만'과 같은 꼴) */
export async function mutate(page: any, scope: string, wants: Want[], kind: string) {
  if (!(kind in MUTATIONS)) throw new Error(`--mutate ${kind}: ${Object.keys(MUTATIONS).join('|')} 중 하나`)
  await page.evaluate(findInPage, { scope, wants, attr: MUT_ATTR })
  await page.evaluate(
    ([a, kind, css]: [string, string, string]) => {
      const els = [...document.querySelectorAll(`[${a}]`)]
      if (kind === 'aria')
        for (const e of els) {
          e.setAttribute('aria-label', e.textContent ?? '')
          const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
          const ns: Text[] = []
          for (let n = tw.nextNode(); n; n = tw.nextNode()) ns.push(n as Text)
          for (const n of ns) n.data = ''
        }
      else {
        const s = document.createElement('style')
        // 글자 크기는 자식(<b> 등)까지 — 나머지는 요소에 걸면 자식도 따라 숨는다
        s.textContent = kind === 'small' ? `[${a}],[${a}] *{${css}}` : `[${a}]{${css}}`
        document.head.appendChild(s)
      }
    },
    [MUT_ATTR, kind, MUTATIONS[kind]],
  )
}
