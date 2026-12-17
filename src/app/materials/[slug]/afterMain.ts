import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'

type Props = { children?: ReactNode }

/**
 * 페이지 틀의 `</main>` 바로 뒤에 node를 `<main>`의 형제로 끼운다(#483 권장안: `<main>` 글자 변경 0).
 *
 * 왜 이렇게: 재료 쪽 틀(새 셸 MaterialPage → ContentPage → `<div.sl-cs-page>`[광고 로더·헤더·`<main>`·푸터],
 * 테스트·classic의 ContentShell도 같은 모양)에는 `<main>` 밖 슬롯이 없고, 그 틀(src/ui-next·src/components)은
 * 이 PR에서 고치지 않는다. 그래서 틀 컴포넌트(훅 없는 서버 컴포넌트)를 함수로 펼쳐 `<main>`을 찾아 그 뒤에 넣는다.
 * `<main>` 안은 그대로라 pr4-gate `<main>` 해시·sitemap lastmod가 움직이지 않는다.
 * 틀 모양이 바뀌어 `<main>`을 못 찾으면 빌드를 멈춘다(링크 줄이 조용히 빠지거나 `<main>` 안으로 들어가지 않게).
 * 틀에 `<main>` 밖 슬롯이 생기면 이 함수를 지우고 그 슬롯을 쓴다.
 */
export function insertAfterMain(el: ReactElement, node: ReactNode, depth = 0): ReactElement {
  if (typeof el.type === 'function') {
    if (depth >= 4) throw new Error('insertAfterMain: 페이지 틀을 4겹 펼쳐도 <main>이 안 나온다')
    const out = (el.type as (p: unknown) => unknown)(el.props)
    if (!isValidElement(out)) throw new Error('insertAfterMain: 페이지 틀이 엘리먼트 하나를 돌려주지 않는다(비동기·null·배열)')
    return insertAfterMain(out, node, depth + 1)
  }
  const kids = (el.props as Props).children
  const list = Array.isArray(kids) ? kids : [kids]
  const i = list.findIndex((c) => isValidElement(c) && c.type === 'main')
  if (i < 0) throw new Error(`insertAfterMain: <${String(el.type)}>의 자식에 <main>이 없다 — 재료 쪽 틀 모양이 바뀌었다`)
  return cloneElement(el, undefined, ...list.slice(0, i + 1), node, ...list.slice(i + 1))
}
