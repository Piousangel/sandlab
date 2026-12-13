/**
 * 기본 공유 카드(public/og.png)의 장면 — 카드 #412. 1200×600 격자에 놓는 처음 상태(물질 id 배열)다.
 * scripts/og/cards.mts --hero 가 이 격자를 `#g=` 링크로 실엔진(홈 우물, WebGPU)에 열고 잠깐 돌린 뒤 CROP 영역만 캡처해
 * scripts/og/hero.png(1배, 280×240)로 남긴다. 카드에는 2배(정수 배율, 보간 없음)로 들어간다.
 * 구성: 왼쪽 위 선반에서 쏟아지는 모래 줄기 → 지층 언덕, 오른쪽 위 선반에서 떨어지는 용암 → 호수, 물가 풀.
 * 물질 id = src/lib/sand/materials.ts PRESETS 순서(0 empty … 18 smoke).
 */
export const W = 1200
export const H = 600
/** 캡처 영역(격자 칸). 캔버스 가장자리 비네트·모서리를 피해 가운데에 둔다. */
export const CROP = { x: 460, y: 318, w: 280, h: 240 }

const E = 0, STONE = 2, PLANT = 5, SAND = 7, SALT = 8, ASH = 9, GP = 10, SEED = 11, WATER = 12, LAVA = 15

function h2(x, y) {
  let n = (x | 0) * 374761393 + (y | 0) * 668265263
  n = (n ^ (n >> 13)) * 1274126177
  return ((n ^ (n >> 16)) >>> 0) / 4294967296
}
function vn(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  return h2(xi, yi) * (1 - u) * (1 - v) + h2(xi + 1, yi) * u * (1 - v) + h2(xi, yi + 1) * (1 - u) * v + h2(xi + 1, yi + 1) * u * v
}
function fbm(x, y) {
  let s = 0, a = 0.5, f = 1
  for (let i = 0; i < 4; i++) { s += a * vn(x * f, y * f); f *= 2; a *= 0.5 }
  return s
}

export function heroGrid() {
  const g = new Uint8Array(W * H)
  const set = (x, y, m) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) g[y * W + x] = m }
  const get = (x, y) => g[Math.round(y) * W + Math.round(x)]
  const X = (r) => CROP.x + r, Y = (r) => CROP.y + r
  const floorY = (x) => Y(224) + Math.round(2 * Math.sin(x / 17) + 1.5 * Math.sin(x / 6))

  // 바닥 돌(크롭 밖까지 이어서 가장자리가 잘려 보이지 않게)
  for (let x = X(-60); x < X(CROP.w + 60); x++) for (let y = floorY(x); y < H; y++) set(x, y, STONE)

  // 지층 언덕(45°보다 조금 완만 — 처음부터 무너지지 않게)
  const BANDS = [SAND, SAND, SALT, SAND, SEED, SAND, GP, SAND, SAND, SALT, SAND, ASH]
  const d0 = X(-34), d1 = X(160), apex = X(63)
  const hAt = (x) => Math.min(x - d0, d1 - x) * 0.95
  for (let x = d0; x <= d1; x++) {
    const top = floorY(x) - hAt(x) + 2 * fbm(x / 5, 1)
    for (let y = Math.round(top); y < floorY(x); y++) {
      const band = Math.floor((y + 2.5 * Math.sin(x / 13) + 1.5 * fbm(x / 4, y / 4)) / 6)
      set(x, y, BANDS[((band % BANDS.length) + BANDS.length) % BANDS.length])
    }
  }
  const apexY = floorY(apex) - hAt(apex)

  // 왼쪽 위 돌 선반 + 모래 더미(오른쪽 입술로 흘러내린다) — 오른쪽 용암 선반과 짝
  const S1 = apex - 4
  for (let x = X(-60); x <= S1; x++) {
    const bot = Y(50) + 3 * fbm(x / 6, 12) + Math.max(0, x - (S1 - 26)) * 0.3
    for (let y = Y(40); y < bot; y++) set(x, y, STONE)
    const top = Y(40) - Math.min(16, (S1 - x) * 0.8) + 1.5 * fbm(x / 5, 4)
    for (let y = Math.round(top); y < Y(40); y++) set(x, y, h2(x, y) < 0.1 ? SALT : SAND)
  }
  // 모래 줄기: 선반 입술에서 언덕 꼭대기로, 아래로 갈수록 성기고 넓다 + 꼭대기에서 튀는 알갱이
  const s0 = Y(40)
  for (let y = s0; y < apexY; y++) {
    const t = (y - s0) / (apexY - s0)
    const cx = apex + 1 - 2 * (1 - t) ** 3
    const half = 1.6 + t * 3
    for (let x = cx - half - 4; x <= cx + half + 4; x++) {
      const d = Math.abs(x - cx)
      if (d <= half && h2(x, y) < 0.7 - t * 0.3) set(x, y, h2(x * 7, y) < 0.12 ? SALT : SAND)
      else if (d <= half + 4 && h2(x * 3, y * 5) < 0.03 + t * 0.07) set(x, y, SAND)
    }
  }
  for (let k = 0; k < 70; k++) {
    const a = h2(k, 9) * Math.PI, r = 3 + 16 * h2(k, 4)
    set(apex + Math.cos(a) * r * 1.5, apexY - 1 - Math.sin(a) * r * 0.5, SAND)
  }

  // 오른쪽 위 돌 선반 + 용암 웅덩이(왼쪽 입술로 넘친다) + 용암 폭포
  const L0 = X(184)
  for (let x = L0; x < X(CROP.w + 60); x++) {
    const bot = Y(58) + 3 * fbm(x / 6, 2) + Math.max(0, L0 + 28 - x) * 0.35
    for (let y = Y(46); y < bot; y++) set(x, y, STONE)
  }
  for (let x = L0 + 8; x < X(CROP.w + 60); x++) {
    const top = Y(31) + 2 * fbm(x / 8, 5)
    for (let y = Math.round(top); y < Y(46); y++) set(x, y, LAVA)
  }
  for (let x = L0 + 2; x < L0 + 8; x++) for (let y = Y(40); y < Y(46); y++) set(x, y, LAVA)
  for (let x = X(CROP.w + 8); x < X(CROP.w + 60); x++) for (let y = Y(16); y < Y(46); y++) set(x, y, STONE)
  const fx = L0 + 3, lakeTop = Y(190)
  for (let y = Y(46); y < lakeTop; y++) {
    const t = (y - Y(46)) / (lakeTop - Y(46))
    const cx = fx - 1 + Math.sin(t * 7) * 1.2
    const half = 2.2 + t * 1.8
    for (let x = cx - half - 3; x <= cx + half + 3; x++) {
      const d = Math.abs(x - cx)
      if (d <= half && h2(x * 5, y) < 0.92 - t * 0.3) set(x, y, LAVA)
      else if (d <= half + 3 && h2(x * 11, y * 3) < 0.03 + t * 0.05) set(x, y, LAVA)
    }
  }

  // 호수(오른쪽 끝까지) + 용암이 닿은 자리의 굳은 돌 조각
  for (let x = X(140); x <= X(CROP.w + 40); x++) for (let y = lakeTop; y < floorY(x); y++) if (get(x, y) === E) set(x, y, WATER)
  for (let k = 0; k < 60; k++) set(fx + (h2(k, 3) - 0.5) * 22, lakeTop + 6 * h2(k, 5), h2(k, 8) < 0.5 ? STONE : LAVA)

  // 물가 풀
  for (let x = X(112); x <= X(142); x++) {
    let y0 = H
    for (let y = Y(120); y < H; y++) if (get(x, y) !== E) { y0 = y; break }
    if (h2(x, 77) < 0.6) {
      const hh = 3 + 9 * fbm(x / 3, 8)
      for (let k = 1; k < hh; k++) set(x + Math.round(Math.sin(k / 2 + x)), y0 - k, PLANT)
    }
  }
  return g
}
