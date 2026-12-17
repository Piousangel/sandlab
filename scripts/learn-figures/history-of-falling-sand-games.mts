// /learn/history-of-falling-sand-games 도식(#271, D-1204-02 소급). npx tsx scripts/learn-figures/history-of-falling-sand-games.mts
// 시뮬 실측이 아니라 글 본문(출처 목록이 있는 날짜·설명)을 그림으로 옮긴 것이다. 날짜를 바꾸면 글과 같이 고친다.
import { BLUE, EMBER, INK, INK2, LINE, lines, minFont, save, svgDoc, text, textWidth, wrap } from './lib.mts'

const SLUG = 'history-of-falling-sand-games'

// 1) 연표: 해(2005~2025)에 비례한 세로축. 파랑 = 출시, 주황 = 공유·갤러리 기능
{
  const events: { y: number; label: string; note: string; share?: boolean }[] = [
    { y: 2005.95, label: 'Dec 2005', note: 'World of Sand: a Java applet on DOFI-BLOG' },
    { y: 2006.12, label: 'Feb 2006', note: 'wxSand: first standalone falling-sand game' },
    { y: 2007.26, label: 'Apr 2007', note: 'Powder Game 1.0 on DAN-BALL' },
    { y: 2007.67, label: 'Sep 2007', note: 'Powder Game upload board with votes', share: true },
    { y: 2008.5, label: '2008', note: 'The Powder Toy by Stanislaw K. Skowronek' },
    { y: 2015.43, label: 'Jun 2015', note: 'Powder Game 9.2 adds HTML5' },
    { y: 2018.9, label: 'late 2018', note: 'Sandspiel: no accounts, read/insert/vote only', share: true },
    { y: 2019.73, label: 'Sep 2019', note: 'Noita early access (1.0 in Oct 2020)' },
    { y: 2021.95, label: 'Dec 2021', note: 'Sandboxels, plain HTML5 and JavaScript' },
    { y: 2022.84, label: 'Nov 2022', note: 'Sandspiel Studio on Hacker News', share: true },
    { y: 2023.37, label: 'May 2023', note: 'Show HN: a falling sand engine using WebGPU' },
    { y: 2024.45, label: 'Jun 2024', note: 'The Powder Toy on Steam' },
    { y: 2025.37, label: 'May 2025', note: 'Sandboxels on Steam' },
  ]
  // #317: 크기(640×470)는 그대로, 글자를 minFont(18)로 — 행 간격·연도축 여백을 글자 폭에서 다시 잰다
  const T0 = 40, W = 640, H = T0 + events.length * 30 + 40 // 예전 크기(글 데이터 width·height)
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const intro = wrap('Dates as given in this article\'s sources. The axis on the left is to scale; labels are spread out to stay readable.', W - 24, F)
  const key: [string, string][] = [[BLUE, 'release or platform change'], [EMBER, 'a way to share scenes with other players']]
  const keyW = key.map(([, l]) => 18 + textWidth(l, F))
  const keyRows = keyW[0] + 24 + keyW[1] > W - 24 ? 2 : 1
  const T = 8 + intro.length * lh + 8
  const rowH = (H - T - keyRows * lh - 14) / events.length
  if (rowH < F * 1.15) throw new Error(`timeline: 행 ${rowH}`)
  const ax = 12 + Math.ceil(textWidth('2025', F)) + 12 // 연도축 x
  const y0 = 2005, y1 = 2026
  const yearY = (y: number) => T + F * 0.4 + ((y - y0) / (y1 - y0)) * ((events.length - 1) * rowH)
  const lx = ax + 40
  const nx = lx + Math.ceil(Math.max(...events.map((e) => textWidth(e.label, F, 700)))) + 10
  const over = events.filter((e) => nx + textWidth(e.note, F) > W - 6)
  if (over.length) throw new Error(`timeline: 넘침 ${over.map((e) => e.note).join(' / ')}`)
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  body += `<line x1="${ax}" x2="${ax}" y1="${yearY(y0)}" y2="${yearY(y1)}" stroke="${INK2}" stroke-width="1.5"/>`
  for (let y = y0; y <= y1; y += 5) {
    body += `<line x1="${ax - 5}" x2="${ax}" y1="${yearY(y).toFixed(1)}" y2="${yearY(y).toFixed(1)}" stroke="${INK2}"/>`
    body += text(ax - 9, +(yearY(y) + F * 0.35).toFixed(1), String(y), { size: F, fill: INK2, anchor: 'end' })
  }
  events.forEach((e, i) => {
    const ry = +(T + F * 0.75 + i * rowH).toFixed(1)
    const c = e.share ? EMBER : BLUE
    const ey = +yearY(e.y).toFixed(1)
    body += `<circle cx="${ax}" cy="${ey}" r="4" fill="${c}"/>`
    body += `<path d="M${ax + 4} ${ey}L${ax + 28} ${+(ry - F * 0.35).toFixed(1)}L${lx - 6} ${+(ry - F * 0.35).toFixed(1)}" stroke="${LINE}" stroke-width="1.2" fill="none"/>`
    body += text(lx, ry, e.label, { size: F, weight: 700, fill: c === EMBER ? '#9E3F0A' : INK })
    body += text(nx, ry, e.note, { size: F, fill: INK })
  })
  key.forEach(([c, l], k) => {
    const kx = keyRows === 1 ? 12 + k * (keyW[0] + 24) : 12
    const ky = H - 8 - (keyRows === 1 ? 0 : (1 - k) * lh)
    body += `<circle cx="${kx + 6}" cy="${+(ky - F * 0.35).toFixed(1)}" r="5" fill="${c}"/>` + text(kx + 18, ky, l, { size: F, fill: INK })
  })
  save(SLUG, 'timeline', { svg: svgDoc(W, H, 'Timeline of falling-sand games, 2005 to 2025', body), w: W, h: H })
}

// 2) 갱신 방식 셋: CPU 순차 스캔 / Noita 청크 체커 4패스 / Margolus 2×2 블록(Sandlab)
// #317: 열 폭 197에 글자 18이면 제목·설명이 각각 두세 줄이 되고, 예전 높이(344)에서는 격자 칸이 글자(번호)보다 작아진다 → 높이만 키운다
{
  const W = 640, pad = 12, colW = (W - pad * 4) / 3, gs = 6, cs = Math.floor(colW / gs)
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const intro = wrap('Three ways to decide which cells update when. Schematic, not to scale.', W - 24, F)
  const heads = [
    ['One cell at a time', 'CPU scan, bottom row first', 'Each cell sees the moves made just before it.'],
    ['Chunks in a checker', 'Noita: four passes per frame', 'Chunks with the same number run in parallel, on CPU threads.'],
    ['2×2 blocks, all at once', 'Sandlab: Margolus on the GPU', 'Every block at once; the grid shifts one cell each tick.'],
  ].map(([a, b, c]) => ({ a: wrap(a, colW, F, 700), b: wrap(b, colW, F), c: wrap(c, colW, F) }))
  const headH = Math.max(...heads.map((x) => (x.a.length + x.b.length) * lh))
  const capH = Math.max(...heads.map((x) => x.c.length * lh))
  const T0 = 8 + intro.length * lh + 8
  const T = T0 + headH + 4
  const H = T + gs * cs + 10 + capH + lh + 10
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  const grid = (ox: number, fill: (x: number, y: number) => string) => {
    let s = ''
    for (let y = 0; y < gs; y++) for (let x = 0; x < gs; x++) s += `<rect x="${ox + x * cs}" y="${T + y * cs}" width="${cs}" height="${cs}" fill="${fill(x, y)}" stroke="${LINE}"/>`
    return s
  }
  heads.forEach((hd, i) => {
    const ox = +(pad + i * (colW + pad)).toFixed(1)
    body += lines(ox, T0 + F, hd.a, lh, { size: F, weight: 700 })
    body += lines(ox, T0 + F + hd.a.length * lh, hd.b, lh, { size: F, fill: INK2 })
    body += lines(ox, T + gs * cs + 10 + F, hd.c, lh, { size: F, fill: INK })
  })
  // (a) 순차: 아래 줄부터 번호
  {
    const ox = pad
    body += grid(ox, () => '#FFFFFF')
    let n = 1
    for (let y = gs - 1; y >= 0; y--)
      for (let x = 0; x < gs; x++, n++) if (y >= gs - 2) body += text(ox + x * cs + cs / 2, +(T + y * cs + cs / 2 + F * 0.35).toFixed(1), String(n), { size: F, anchor: 'middle', fill: n <= gs ? INK : INK2 })
    body += `<path d="M${ox + 6} ${T + (gs - 1) * cs + cs - 4}H${ox + gs * cs - 10}" stroke="${EMBER}" stroke-width="2" fill="none"/>`
  }
  // (b) 체커: 2×2 청크 묶음, 패스 1~4
  {
    const ox = +(pad + colW + pad).toFixed(1)
    const tint = ['#DCE7FA', '#FCE6D6', '#E3F1DF', '#EFE4F6']
    for (let cy = 0; cy < 4; cy++)
      for (let cx = 0; cx < 4; cx++) {
        const p = (cx % 2) + 2 * (cy % 2)
        body += `<rect x="${ox + cx * 1.5 * cs}" y="${T + cy * 1.5 * cs}" width="${1.5 * cs}" height="${1.5 * cs}" fill="${tint[p]}" stroke="${INK2}" stroke-width="1.2"/>`
        body += text(ox + cx * 1.5 * cs + 0.75 * cs, +(T + cy * 1.5 * cs + 0.75 * cs + F * 0.35).toFixed(1), String(p + 1), { size: F, anchor: 'middle', weight: 700 })
      }
  }
  // (c) Margolus: 짝수 틱 블록(실선), 홀수 틱 블록(점선, 한 칸 어긋남)
  {
    const ox = +(pad + 2 * (colW + pad)).toFixed(1)
    body += grid(ox, () => '#FFFFFF')
    for (let by = 0; by < gs / 2; by++)
      for (let bx = 0; bx < gs / 2; bx++) body += `<rect x="${ox + bx * 2 * cs + 2}" y="${T + by * 2 * cs + 2}" width="${2 * cs - 4}" height="${2 * cs - 4}" fill="none" stroke="${BLUE}" stroke-width="2"/>`
    for (let by = 0; by < gs / 2 - 1; by++)
      for (let bx = 0; bx < gs / 2 - 1; bx++) body += `<rect x="${ox + (bx * 2 + 1) * cs + 5}" y="${T + (by * 2 + 1) * cs + 5}" width="${2 * cs - 10}" height="${2 * cs - 10}" fill="none" stroke="${EMBER}" stroke-width="2" stroke-dasharray="4 3"/>`
  }
  // 범례: 오른쪽 끝에 맞춘다
  const ly = H - 10
  const kw = (l: string) => 24 + textWidth(l, F)
  let kx = W - 12 - kw('even ticks') - 16 - kw('odd ticks')
  body += `<rect x="${kx.toFixed(1)}" y="${ly - F * 0.7}" width="18" height="10" fill="none" stroke="${BLUE}" stroke-width="2"/>` + text(+(kx + 24).toFixed(1), ly, 'even ticks', { size: F, fill: INK2 })
  kx += kw('even ticks') + 16
  body += `<rect x="${kx.toFixed(1)}" y="${ly - F * 0.7}" width="18" height="10" fill="none" stroke="${EMBER}" stroke-width="2" stroke-dasharray="4 3"/>` + text(+(kx + 24).toFixed(1), ly, 'odd ticks', { size: F, fill: INK2 })
  save(SLUG, 'update-orders', { svg: svgDoc(W, H, 'Three update schemes: sequential scan, checkered chunks and Margolus blocks', body), w: W, h: H })
}
