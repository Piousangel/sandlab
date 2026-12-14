// /learn/how-spill-puzzles-are-checked 도식(#271, D-1204-02 소급). npx tsx scripts/learn-figures/how-spill-puzzles-are-checked.mts
// 검사 이름·기준값은 src/lib/spill/verify/verify.ts에서 import한다(손으로 적은 수 없음).
// 특정 레벨의 판·수는 그리지 않는다(해답 누설 금지) — 어느 레벨에나 같은 규칙만 그린다.
import {
  CHECK_IDS, DEV_MAX_TICKS, GAP_TICKS, JITTER_TICKS, NEIGHBOR_MIN, REACT_TICKS, SALT_COUNT, SLOW_TICKS, SOLVER_LIMIT, WINDOW_MIN_TICKS, WINDOW_SAMPLES,
} from '../../src/lib/spill/verify/verify.ts'
import { parSecsFromBest } from '../../src/lib/spill/play/score.ts'
import { BLUE, EMBER, INK, INK2, LINE, save, svgDoc, text } from './lib.mts'

const SLUG = 'how-spill-puzzles-are-checked'
type Id = (typeof CHECK_IDS)[number]
const sec = (t: number) => `${+(t / 60).toFixed(2)} s`

// 1) 13개 검사를 질문 넷으로 묶은 그림. 한 칸이라도 빨강이면 빌드 실패
{
  const groups: { q: string; color: string; rows: [Id, string][] }[] = [
    { q: 'Does the designer\'s plan work?', color: BLUE, rows: [
      ['dev-clears', 'the dev solution clears'],
      ['dev-12s', `and within ${DEV_MAX_TICKS} ticks (${sec(DEV_MAX_TICKS)})`],
      ['idle-fails', 'pressing Run with no moves fails'],
      ['salts-16', `${SALT_COUNT} other salts all clear`],
    ] },
    { q: 'Is there a shorter answer?', color: EMBER, rows: [
      ['solver', `tries every plan with fewer moves than Par (budget ${SOLVER_LIMIT.toLocaleString('en-US')} runs, else sampled)`],
      ['par1-slow', 'one-move levels: at least one single-move clear is slower than Par time'],
      ['gem-bypass', 'levels with gems: some Par-move clear misses a gem, so the gem is a choice'],
    ] },
    { q: 'Can a clumsy hand do it?', color: '#2F7A32', rows: [
      ['neighbor-60', `moves nudged 1 tile: ≥${NEIGHBOR_MIN * 100}% still clear`],
      ['trigger-jitter', `each tap ±${JITTER_TICKS} ticks: all clear`],
      ['timing-window', `tap window ≥${WINDOW_MIN_TICKS} ticks (${sec(WINDOW_MIN_TICKS)})`],
      ['human-pace', `first tap ≥${REACT_TICKS} ticks after Run, then ≥${GAP_TICKS} apart; all taps +${SLOW_TICKS} ticks still clear`],
      ['gate-window', `~${WINDOW_SAMPLES} points in a declared window`],
    ] },
    { q: 'Is Par honest?', color: '#7A4FA0', rows: [
      ['par', 'Par seconds = fastest known clear × 1.15, rounded up; the level file must match'],
    ] },
  ]
  const ids = groups.flatMap((g) => g.rows.map((r) => r[0]))
  if (ids.length !== CHECK_IDS.length || CHECK_IDS.some((c) => !ids.includes(c))) throw new Error(`검사 목록이 verify.ts와 다름: ${CHECK_IDS.join(',')}`)
  const W = 640, colW = 616, rowH = 22, headH = 30
  let body = text(12, 22, `All ${CHECK_IDS.length} checks of pnpm spill:verify, grouped by the question they answer. Any failure stops the build.`, { size: 12, fill: INK2 })
  let y = 38
  for (const g of groups) {
    const h = headH + g.rows.length * rowH + 8
    body += `<rect x="12" y="${y}" width="${colW}" height="${h}" fill="#FFFFFF" stroke="${LINE}"/>`
    body += `<rect x="12" y="${y}" width="5" height="${h}" fill="${g.color}"/>`
    body += text(26, y + 20, g.q, { size: 13, weight: 700 })
    g.rows.forEach(([id, d], k) => {
      const ry = y + headH + k * rowH + 12
      body += text(26, ry, id, { size: 12, weight: 600, fill: g.color === BLUE ? '#1F55B0' : g.color === EMBER ? '#9E3F0A' : g.color })
      body += text(150, ry, d, { size: 12, fill: INK })
    })
    y += h + 8
  }
  const maxY = y
  const H = maxY + 22
  body += text(12, H - 12, `Par example: a best clear of 244 ticks gives ${parSecsFromBest(244)} s (×1.15, rounded up to 0.1 s).`, { size: 12, fill: INK2 })
  save(SLUG, 'check-groups', { svg: svgDoc(W, H, `The ${CHECK_IDS.length} checks every Spill level must pass`, body), w: W, h: H })
}

// 2) 손 오차 검사 둘: 공간(1타일 밀기 8방향) · 시간(탭 한 번 주변 틱 축)
{
  const W = 640, H = 318
  let body = text(12, 22, 'How the verifier imitates an imprecise player. Generic sketch: no real level or solution is shown.', { size: 12, fill: INK2 })
  // 왼쪽: 3×3 타일
  const s = 46, gx = 30, gy = 70
  body += text(12, 52, 'neighbor-60: shift each placed move', { size: 13, weight: 700 })
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const x = gx + (dx + 1) * s, y = gy + (dy + 1) * s
      const c = dx === 0 && dy === 0
      body += `<rect x="${x}" y="${y}" width="${s - 4}" height="${s - 4}" fill="${c ? '#FCE6D6' : '#FFFFFF'}" stroke="${c ? EMBER : LINE}" stroke-width="${c ? 2 : 1}"/>`
      const arrows: Record<string, string> = { '-1,-1': '↖', '0,-1': '↑', '1,-1': '↗', '-1,0': '←', '1,0': '→', '-1,1': '↙', '0,1': '↓', '1,1': '↘' }
      if (!c) body += text(x + (s - 4) / 2, y + (s - 4) / 2 + 6, arrows[`${dx},${dy}`], { size: 18, anchor: 'middle', fill: INK2 })
    }
  body += text(gx + s + (s - 4) / 2, gy + s + (s - 4) / 2 + 4, 'move', { size: 11, anchor: 'middle', weight: 700 })
  const ty = gy + 3 * s + 18
  body += text(12, ty, '8 neighbours, 1 tile = 4 cells each way.', { size: 12, fill: INK })
  body += text(12, ty + 18, 'Shifts that are illegal are skipped;', { size: 12, fill: INK })
  body += text(12, ty + 36, `≥${NEIGHBOR_MIN * 100}% of the legal ones must clear.`, { size: 12, fill: INK })
  // 오른쪽: 탭 시간축. 축 = 틱, 0 = Run
  const ax0 = 268, ax1 = 624, tap = 120
  const tMin = 0, tMax = 240
  const X = (t: number) => ax0 + ((t - tMin) / (tMax - tMin)) * (ax1 - ax0)
  body += text(ax0, 52, 'Gate taps: the same tap, moved in time', { size: 13, weight: 700 })
  const lane = (y: number, label: string, a: number, b: number, color: string, note: string, dashed = false) => {
    body += text(ax0, y - 8, label, { size: 12, weight: 600 })
    body += `<rect x="${X(a)}" y="${y}" width="${X(b) - X(a)}" height="12" fill="${color}" opacity="${dashed ? 0.35 : 0.9}"/>`
    body += text(ax0, y + 28, note, { size: 12, fill: INK2 })
  }
  lane(84, 'trigger-jitter', tap - JITTER_TICKS, tap + JITTER_TICKS, EMBER, `every tick from −${JITTER_TICKS} to +${JITTER_TICKS} must clear (21 runs)`)
  lane(140, 'timing-window', tap - 90, tap + 90, BLUE, `scan ±90; the unbroken clearing run must be ≥${WINDOW_MIN_TICKS} ticks`, true)
  body += `<rect x="${X(tap - 18)}" y="140" width="${X(tap + 24) - X(tap - 18)}" height="12" fill="${BLUE}"/>`
  lane(196, 'human-pace', tap, tap + SLOW_TICKS, '#2F7A32', `every tap +${SLOW_TICKS} ticks must still clear`)
  // 탭 표시와 축
  const axY = 252
  body += `<line x1="${X(tap)}" x2="${X(tap)}" y1="70" y2="${axY}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 3"/>`
  body += text(X(tap) + 4, 70, 'dev tap', { size: 11, fill: INK })
  body += `<line x1="${ax0}" x2="${ax1}" y1="${axY}" y2="${axY}" stroke="${INK2}"/>`
  for (const t of [0, 60, 120, 180, 240]) {
    body += `<line x1="${X(t)}" x2="${X(t)}" y1="${axY}" y2="${axY + 5}" stroke="${INK2}"/>`
    body += text(X(t), axY + 18, t === 0 ? 'Run' : `${t - tap >= 0 ? '+' : '−'}${Math.abs(t - tap)}`, { size: 11, fill: INK2, anchor: 'middle' })
  }
  body += text((ax0 + ax1) / 2, axY + 36, 'ticks relative to the dev tap (60 ticks = 1 second)', { size: 12, fill: INK2, anchor: 'middle' })
  body += `<rect x="${ax0}" y="${H - 22}" width="14" height="10" fill="${BLUE}" opacity="0.35"/>` + text(ax0 + 20, H - 13, 'scanned', { size: 11, fill: INK2 })
  body += `<rect x="${ax0 + 84}" y="${H - 22}" width="14" height="10" fill="${BLUE}"/>` + text(ax0 + 104, H - 13, `example window that passes (${WINDOW_MIN_TICKS} ticks)`, { size: 11, fill: INK2 })
  save(SLUG, 'hand-tolerance', { svg: svgDoc(W, H, 'neighbor-60, trigger-jitter, timing-window and human-pace: how the verifier imitates a clumsy hand', body), w: W, h: H })
}

