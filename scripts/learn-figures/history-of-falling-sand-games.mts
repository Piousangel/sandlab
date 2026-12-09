// /learn/history-of-falling-sand-games 도식(#271, D-1204-02 소급). npx tsx scripts/learn-figures/history-of-falling-sand-games.mts
// 시뮬 실측이 아니라 글 본문(출처 목록이 있는 날짜·설명)을 그림으로 옮긴 것이다. 날짜를 바꾸면 글과 같이 고친다.
import { BLUE, EMBER, INK, INK2, LINE, save, svgDoc, text } from './lib.mts'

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
  const W = 640, T = 40, rowH = 30
  const H = T + events.length * rowH + 40
  const ax = 92 // 연도축 x
  const y0 = 2005, y1 = 2026
  const yearY = (y: number) => T + ((y - y0) / (y1 - y0)) * (events.length * rowH - 10)
  let body = text(12, 22, 'Dates as given in this article\'s sources. The axis on the left is to scale; labels are spread out to stay readable.', { size: 12, fill: INK2 })
  body += `<line x1="${ax}" x2="${ax}" y1="${yearY(y0)}" y2="${yearY(y1)}" stroke="${INK2}" stroke-width="1.5"/>`
  for (let y = y0; y <= y1; y += 5) {
    body += `<line x1="${ax - 5}" x2="${ax}" y1="${yearY(y)}" y2="${yearY(y)}" stroke="${INK2}"/>`
    body += text(ax - 9, yearY(y) + 4, String(y), { size: 11, fill: INK2, anchor: 'end' })
  }
  events.forEach((e, i) => {
    const ry = T + 8 + i * rowH
    const c = e.share ? EMBER : BLUE
    body += `<circle cx="${ax}" cy="${yearY(e.y)}" r="4" fill="${c}"/>`
    body += `<path d="M${ax + 4} ${yearY(e.y)}L${ax + 34} ${ry - 4}L${ax + 44} ${ry - 4}" stroke="${LINE}" stroke-width="1.2" fill="none"/>`
    body += text(ax + 50, ry, e.label, { size: 12, weight: 700, fill: c === EMBER ? '#9E3F0A' : INK })
    body += text(ax + 124, ry, e.note, { size: 12, fill: INK })
  })
  const ly = H - 18
  body += `<circle cx="18" cy="${ly - 4}" r="4" fill="${BLUE}"/>` + text(28, ly, 'release or platform change', { size: 12, fill: INK })
  body += `<circle cx="218" cy="${ly - 4}" r="4" fill="${EMBER}"/>` + text(228, ly, 'a way to share scenes with other players', { size: 12, fill: INK })
  save(SLUG, 'timeline', { svg: svgDoc(W, H, 'Timeline of falling-sand games, 2005 to 2025', body), w: W, h: H })
}

// 2) 갱신 방식 셋: CPU 순차 스캔 / Noita 청크 체커 4패스 / Margolus 2×2 블록(Sandlab)
{
  const W = 640, pad = 12, colW = (W - pad * 4) / 3, T = 64, gs = 6, cs = Math.floor(colW / gs)
  const H = T + gs * cs + 88
  let body = text(12, 22, 'Three ways to decide which cells update when. Schematic, not to scale.', { size: 12, fill: INK2 })
  const heads = [
    ['One cell at a time', 'CPU scan, bottom row first'],
    ['Chunks in a checker', 'Noita: four passes per frame'],
    ['2×2 blocks, all at once', 'Sandlab: Margolus on the GPU'],
  ]
  const grid = (ox: number, fill: (x: number, y: number) => string) => {
    let s = ''
    for (let y = 0; y < gs; y++) for (let x = 0; x < gs; x++) s += `<rect x="${ox + x * cs}" y="${T + y * cs}" width="${cs}" height="${cs}" fill="${fill(x, y)}" stroke="${LINE}"/>`
    return s
  }
  heads.forEach(([a, b], i) => {
    const ox = pad + i * (colW + pad)
    body += text(ox, 42, a, { size: 13, weight: 700 })
    body += text(ox, 58, b, { size: 12, fill: INK2 })
  })
  // (a) 순차: 아래 줄부터 번호
  {
    const ox = pad
    body += grid(ox, () => '#FFFFFF')
    let n = 1
    for (let y = gs - 1; y >= 0; y--)
      for (let x = 0; x < gs; x++, n++) if (y >= gs - 2) body += text(ox + x * cs + cs / 2, T + y * cs + cs / 2 + 4, String(n), { size: 11, anchor: 'middle', fill: n <= gs ? INK : INK2 })
    body += `<path d="M${ox + 6} ${T + (gs - 1) * cs + cs / 2 + 10}H${ox + gs * cs - 10}" stroke="${EMBER}" stroke-width="2" fill="none"/>`
    body += text(ox, T + gs * cs + 20, 'Each cell sees the moves', { size: 12, fill: INK })
    body += text(ox, T + gs * cs + 36, 'made just before it.', { size: 12, fill: INK })
  }
  // (b) 체커: 2×2 청크 묶음, 패스 1~4
  {
    const ox = pad + colW + pad
    const tint = ['#DCE7FA', '#FCE6D6', '#E3F1DF', '#EFE4F6']
    for (let cy = 0; cy < 4; cy++)
      for (let cx = 0; cx < 4; cx++) {
        const p = (cx % 2) + 2 * (cy % 2)
        body += `<rect x="${ox + cx * 1.5 * cs}" y="${T + cy * 1.5 * cs}" width="${1.5 * cs}" height="${1.5 * cs}" fill="${tint[p]}" stroke="${INK2}" stroke-width="1.2"/>`
        body += text(ox + cx * 1.5 * cs + 0.75 * cs, T + cy * 1.5 * cs + 0.75 * cs + 4, String(p + 1), { size: 12, anchor: 'middle', weight: 700 })
      }
    body += text(ox, T + gs * cs + 20, 'Chunks with the same number', { size: 12, fill: INK })
    body += text(ox, T + gs * cs + 36, 'run in parallel, on CPU threads.', { size: 12, fill: INK })
  }
  // (c) Margolus: 짝수 틱 블록(실선), 홀수 틱 블록(점선, 한 칸 어긋남)
  {
    const ox = pad + 2 * (colW + pad)
    body += grid(ox, () => '#FFFFFF')
    for (let by = 0; by < gs / 2; by++)
      for (let bx = 0; bx < gs / 2; bx++) body += `<rect x="${ox + bx * 2 * cs + 2}" y="${T + by * 2 * cs + 2}" width="${2 * cs - 4}" height="${2 * cs - 4}" fill="none" stroke="${BLUE}" stroke-width="2"/>`
    for (let by = 0; by < gs / 2 - 1; by++)
      for (let bx = 0; bx < gs / 2 - 1; bx++) body += `<rect x="${ox + (bx * 2 + 1) * cs + 5}" y="${T + (by * 2 + 1) * cs + 5}" width="${2 * cs - 10}" height="${2 * cs - 10}" fill="none" stroke="${EMBER}" stroke-width="2" stroke-dasharray="4 3"/>`
    body += text(ox, T + gs * cs + 20, 'Every block at once; the grid', { size: 12, fill: INK })
    body += text(ox, T + gs * cs + 36, 'shifts one cell each tick.', { size: 12, fill: INK })
  }
  const ly = H - 14
  body += `<rect x="${pad + 2 * (colW + pad)}" y="${ly - 10}" width="18" height="10" fill="none" stroke="${BLUE}" stroke-width="2"/>` + text(pad + 2 * (colW + pad) + 24, ly, 'even ticks', { size: 11, fill: INK2 })
  body += `<rect x="${pad + 2 * (colW + pad) + 92}" y="${ly - 10}" width="18" height="10" fill="none" stroke="${EMBER}" stroke-width="2" stroke-dasharray="4 3"/>` + text(pad + 2 * (colW + pad) + 116, ly, 'odd ticks', { size: 11, fill: INK2 })
  save(SLUG, 'update-orders', { svg: svgDoc(W, H, 'Three update schemes: sequential scan, checkered chunks and Margolus blocks', body), w: W, h: H })
}
