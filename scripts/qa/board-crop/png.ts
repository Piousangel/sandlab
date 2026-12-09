/**
 * 보드 crop 비교용 PNG 읽기·쓰기·픽셀 비교(카드 #325, D-1209-15). 외부 의존 0 — node:zlib·node:crypto만 쓴다.
 * 리눅스 CI의 vitest(unit)에서 브라우저 없이 돈다. 캡처는 ../board-crop.mts가 한다.
 *
 * 읽기 범위: 8비트 그레이·그레이+알파·RGB·RGBA, 비인터레이스(Playwright 스크린샷이 내는 꼴). 그 밖이면 던진다.
 */
import { createHash } from 'node:crypto'
import { deflateSync, inflateSync } from 'node:zlib'

export type Rgba = { width: number; height: number; data: Uint8Array } // data = width*height*4

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 }

export function sha256(buf: Uint8Array): string {
  return createHash('sha256').update(buf).digest('hex')
}

function paeth(a: number, b: number, c: number) {
  const p = a + b - c
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

export function decodePng(buf: Uint8Array): Rgba {
  const b = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength)
  if (b.length < 8 || !b.subarray(0, 8).equals(SIG)) throw new Error('PNG 서명이 아니다')
  let off = 8
  let width = 0, height = 0, depth = 0, color = -1, interlace = 0
  const idat: Buffer[] = []
  while (off + 8 <= b.length) {
    const len = b.readUInt32BE(off)
    const type = b.toString('latin1', off + 4, off + 8)
    const body = b.subarray(off + 8, off + 8 + len)
    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      depth = body[8]
      color = body[9]
      interlace = body[12]
    } else if (type === 'IDAT') idat.push(body)
    else if (type === 'IEND') break
    off += 12 + len
  }
  const ch = CHANNELS[color]
  if (depth !== 8 || !ch || interlace !== 0) throw new Error(`지원하지 않는 PNG(depth ${depth}, color ${color}, interlace ${interlace})`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * ch
  if (raw.length < height * (stride + 1)) throw new Error('PNG 데이터가 짧다')
  const cur = new Uint8Array(stride)
  const prev = new Uint8Array(stride)
  const out = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const ft = raw[y * (stride + 1)]
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0
      const up = prev[i]
      const c = i >= ch ? prev[i - ch] : 0
      const x = row[i]
      cur[i] = ft === 0 ? x : ft === 1 ? x + a : ft === 2 ? x + up : ft === 3 ? x + ((a + up) >> 1) : ft === 4 ? x + paeth(a, up, c) : -1
      if (ft > 4) throw new Error(`알 수 없는 필터 ${ft}`)
    }
    for (let px = 0; px < width; px++) {
      const o = (y * width + px) * 4, s = px * ch
      if (ch === 1 || ch === 2) {
        out[o] = out[o + 1] = out[o + 2] = cur[s]
        out[o + 3] = ch === 2 ? cur[s + 1] : 255
      } else {
        out[o] = cur[s]
        out[o + 1] = cur[s + 1]
        out[o + 2] = cur[s + 2]
        out[o + 3] = ch === 4 ? cur[s + 3] : 255
      }
    }
    prev.set(cur)
  }
  return { width, height, data: out }
}

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf: Buffer) {
  let c = 0xffffffff
  for (const x of buf) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, body: Buffer) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(body.length)
  const tb = Buffer.concat([Buffer.from(type, 'latin1'), body])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(tb))
  return Buffer.concat([len, tb, crc])
}

/** RGBA → PNG(필터 0). 테스트·차이 마스크용. */
export function encodePng(img: Rgba): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(img.width, 0)
  ihdr.writeUInt32BE(img.height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const stride = img.width * 4
  const raw = Buffer.alloc(img.height * (stride + 1))
  for (let y = 0; y < img.height; y++) raw.set(img.data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  return Buffer.concat([SIG, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

export type Diff = {
  /** 두 PNG의 크기가 같고 다른 픽셀이 0이면 true */
  same: boolean
  sizeA: [number, number]
  sizeB: [number, number]
  /** RGBA 중 한 채널이라도 다른 픽셀 수. 크기가 다르면 null(비교 불가 = 다름) */
  diffPixels: number | null
  /** 다른 픽셀을 모두 담는 상자(PNG 픽셀). 없으면 null */
  bbox: { x0: number; y0: number; x1: number; y1: number } | null
}

/** 같은 판·폭의 보드 crop 두 장을 픽셀 단위로 비교한다(허용 오차 0). */
export function diffPng(a: Uint8Array, b: Uint8Array): Diff {
  const A = decodePng(a), B = decodePng(b)
  const sizeA: [number, number] = [A.width, A.height], sizeB: [number, number] = [B.width, B.height]
  if (A.width !== B.width || A.height !== B.height) return { same: false, sizeA, sizeB, diffPixels: null, bbox: null }
  let n = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
  for (let i = 0, p = 0; i < A.data.length; i += 4, p++) {
    if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2] || A.data[i + 3] !== B.data[i + 3]) {
      n++
      const x = p % A.width, y = (p / A.width) | 0
      if (x < x0) x0 = x
      if (y < y0) y0 = y
      if (x > x1) x1 = x
      if (y > y1) y1 = y
    }
  }
  return { same: n === 0, sizeA, sizeB, diffPixels: n, bbox: n ? { x0, y0, x1, y1 } : null }
}

/** 디바이스 픽셀 사각형으로 자른다. 경계가 정수가 아니면 던진다(반올림하면 기준·후보 사이에 1px 밀림이 숨는다). */
export function cropRgba(img: Rgba, r: { x: number; y: number; width: number; height: number }): Rgba {
  if (![r.x, r.y, r.width, r.height].every(Number.isInteger)) throw new Error(`crop 경계가 정수 디바이스 픽셀이 아니다: ${JSON.stringify(r)}`)
  if (r.x < 0 || r.y < 0 || r.width <= 0 || r.height <= 0 || r.x + r.width > img.width || r.y + r.height > img.height)
    throw new Error(`crop이 이미지(${img.width}×${img.height}) 밖이다: ${JSON.stringify(r)}`)
  const data = new Uint8Array(r.width * r.height * 4)
  for (let y = 0; y < r.height; y++) {
    const s = ((r.y + y) * img.width + r.x) * 4
    data.set(img.data.subarray(s, s + r.width * 4), y * r.width * 4)
  }
  return { width: r.width, height: r.height, data }
}
