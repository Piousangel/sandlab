import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cropRgba, decodePng, diffPng, encodePng, sha256, type Rgba } from './png'

// 저장소에 이미 있는 Playwright 스크린샷(780×1688, 8비트 RGB, 필터 섞임) — 실제 캡처와 같은 꼴의 PNG로 디코더를 검사한다
const REAL = readFileSync(fileURLToPath(new URL('../../../docs/design/bottom-sheet/menu-390.png', import.meta.url)))

const flip = (img: Rgba, x: number, y: number): Rgba => {
  const data = img.data.slice()
  const o = (y * img.width + x) * 4
  data[o] = data[o] ^ 1 // 빨강 채널 최하위 비트 하나만
  return { ...img, data }
}

describe('보드 crop 픽셀 비교', () => {
  it('같은 PNG면 diff 0', () => {
    const d = diffPng(REAL, REAL)
    expect(d).toMatchObject({ same: true, diffPixels: 0, bbox: null })
  })

  it('디코드 → 다시 인코드해도 픽셀은 같다(바이트·sha256은 달라도 diff 0)', () => {
    const img = decodePng(REAL)
    expect([img.width, img.height]).toEqual([780, 1688])
    const re = encodePng(img)
    expect(sha256(re)).not.toBe(sha256(REAL))
    expect(diffPng(REAL, re)).toMatchObject({ same: true, diffPixels: 0 })
  })

  it('오답 검사: 한 픽셀(한 채널 1단계)만 달라도 diff 1, 위치를 짚는다', () => {
    const img = decodePng(REAL)
    const d = diffPng(REAL, encodePng(flip(img, 391, 777)))
    expect(d).toMatchObject({ same: false, diffPixels: 1, bbox: { x0: 391, y0: 777, x1: 391, y1: 777 } })
  })

  it('알파만 달라도 다르다', () => {
    const img: Rgba = { width: 2, height: 1, data: new Uint8Array([10, 20, 30, 255, 10, 20, 30, 255]) }
    const b = { ...img, data: img.data.slice() }
    b.data[7] = 254
    expect(diffPng(encodePng(img), encodePng(b)).diffPixels).toBe(1)
  })

  it('크기가 다르면 비교 불가 = 다름', () => {
    const a: Rgba = { width: 1, height: 1, data: new Uint8Array(4) }
    const b: Rgba = { width: 1, height: 2, data: new Uint8Array(8) }
    expect(diffPng(encodePng(a), encodePng(b))).toMatchObject({ same: false, diffPixels: null })
  })

  it('PNG가 아니면 던진다', () => {
    expect(() => decodePng(Buffer.from('not a png'))).toThrow()
  })

  it('crop: 디바이스 픽셀 정수 경계로 자르고, 소수 경계·이미지 밖이면 던진다', () => {
    const img = decodePng(REAL)
    const c = cropRgba(img, { x: 135, y: 240, width: 480, height: 720 })
    expect([c.width, c.height]).toEqual([480, 720])
    expect([...c.data.subarray(0, 4)]).toEqual([...img.data.subarray((240 * 780 + 135) * 4, (240 * 780 + 135) * 4 + 4)])
    expect(() => cropRgba(img, { x: 67.5, y: 0, width: 10, height: 10 })).toThrow()
    expect(() => cropRgba(img, { x: 700, y: 0, width: 100, height: 10 })).toThrow()
  })
})
