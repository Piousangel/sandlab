'use client'
import { useEffect, useState } from 'react'

type GpuNavigator = { gpu?: { requestAdapter(): Promise<unknown> } }

/**
 * 이 기기가 홈 샌드박스(WebGPU)를 못 여는가 — 엔진 init(src/lib/sand/engine.ts)과 같은 두 단계:
 * navigator.gpu가 없거나 어댑터가 없으면 못 연다. 성능 힌트는 주지 않는다(듀얼 GPU 기기에서 큰 GPU를 깨우지 않게).
 */
export async function lacksWebGpu(nav: GpuNavigator | undefined = typeof navigator === 'undefined' ? undefined : (navigator as GpuNavigator)): Promise<boolean> {
  if (!nav?.gpu) return true
  try {
    return !(await nav.gpu.requestAdapter())
  } catch {
    return true
  }
}

/**
 * 무GPU 기기(착지의 약 30%)의 주 행동: 그 재료를 쓰는 첫 퍼즐(2D 캔버스라 그 기기에서도 돈다, #483).
 * 판정은 마운트 뒤에만 한다 — 서버 HTML·첫 그림에는 없다(`<main>` 밖 aside 안이기도 하다).
 * 퍼즐 화면은 광고 없는 게임 화면이라 일반 <a>(next/link면 글 쪽 광고 로더가 따라간다).
 */
export default function NoGpuPuzzleCta({ href, className }: { href: string; className: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let live = true
    lacksWebGpu().then((no) => {
      if (live && no) setShow(true)
    })
    return () => {
      live = false
    }
  }, [])
  if (!show) return null
  return (
    <a href={href} className={className}>
      Try it in a puzzle
    </a>
  )
}
