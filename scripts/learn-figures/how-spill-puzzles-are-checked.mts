// /learn/how-spill-puzzles-are-checked 도식(#271, D-1204-02 소급). npx tsx scripts/learn-figures/how-spill-puzzles-are-checked.mts
// 검사 이름·기준값은 src/lib/spill/verify/verify.ts에서 import한다(손으로 적은 수 없음).
// 특정 레벨의 판·수는 그리지 않는다(해답 누설 금지) — 어느 레벨에나 같은 규칙만 그린다.
import {
  CHECK_IDS, DEV_MAX_TICKS, GAP_TICKS, JITTER_TICKS, NEIGHBOR_MIN, REACT_TICKS, SALT_COUNT, SLOW_TICKS, SOLVER_LIMIT, WINDOW_MIN_TICKS, WINDOW_SAMPLES,
} from '../../src/lib/spill/verify/verify.ts'
import { parSecsFromBest } from '../../src/lib/spill/play/score.ts'
import { BLUE, EMBER, INK, INK2, LINE, lines, minFont, save, svgDoc, text, textWidth, wrap } from './lib.mts'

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
  // #317: 글자 18(390에서 10px)이면 설명 다섯 줄이 두 줄로 접혀 예전 높이(530)에 안 들어간다 → 높이만 키운다
  const W = 640, colW = 616
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const idW = Math.ceil(Math.max(...ids.map((id) => textWidth(id, F, 600))))
  const dx = 26 + idW + 12
  const intro = wrap(`All ${CHECK_IDS.length} checks of pnpm spill:verify, grouped by the question they answer. Any failure stops the build.`, W - 24, F)
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  let y = 8 + intro.length * lh + 8
  for (const g of groups) {
    const rows = g.rows.map(([id, d]) => ({ id, d: wrap(d, 12 + colW - 10 - dx, F) }))
    const h = 10 + lh + 6 + rows.reduce((n, r) => n + r.d.length * lh + 4, 0) + 4
    body += `<rect x="12" y="${y}" width="${colW}" height="${h}" fill="#FFFFFF" stroke="${LINE}"/>`
    body += `<rect x="12" y="${y}" width="5" height="${h}" fill="${g.color}"/>`
    body += text(26, y + 10 + F * 0.85, g.q, { size: F, weight: 700 })
    let ry = y + 10 + lh + 6 + F * 0.85
    for (const r of rows) {
      body += text(26, +ry.toFixed(1), r.id, { size: F, weight: 600, fill: g.color === BLUE ? '#1F55B0' : g.color === EMBER ? '#9E3F0A' : g.color })
      body += lines(dx, +ry.toFixed(1), r.d, lh, { size: F, fill: INK })
      ry += r.d.length * lh + 4
    }
    y += h + 8
  }
  const foot = wrap(`Par example: a best clear of 244 ticks gives ${parSecsFromBest(244)} s (×1.15, rounded up to 0.1 s).`, W - 24, F)
  body += lines(12, y + F * 0.85, foot, lh, { size: F, fill: INK2 })
  const H = Math.ceil(y + (foot.length - 1) * lh + F + 8)
  save(SLUG, 'check-groups', { svg: svgDoc(W, H, `The ${CHECK_IDS.length} checks every Spill level must pass`, body), w: W, h: H })
}

// 2) 손 오차 검사 둘: 공간(1타일 밀기 8방향) · 시간(탭 한 번 주변 틱 축)
// #317: 글자 18이면 좌우 두 칸(250·356)에 설명이 안 들어간다 → 위(공간)·아래(시간)로 쌓고 높이만 키운다
{
  const W = 640
  const F = minFont(W)
  const lh = Math.round(F * 1.2)
  const intro = wrap('How the verifier imitates an imprecise player. Generic sketch: no real level or solution is shown.', W - 24, F)
  let body = lines(12, 8 + F, intro, lh, { size: F, fill: INK2 })
  let y = 8 + intro.length * lh + 10
  // 위: 3×3 타일과 설명
  body += text(12, y + F, 'neighbor-60: shift each placed move', { size: F, weight: 700 })
  const s = 54, gx = 12, gy = y + lh + 10
  const arrows: Record<string, string> = { '-1,-1': '↖', '0,-1': '↑', '1,-1': '↗', '-1,0': '←', '1,0': '→', '-1,1': '↙', '0,1': '↓', '1,1': '↘' }
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const x = gx + (dx + 1) * s, yy = gy + (dy + 1) * s
      const c = dx === 0 && dy === 0
      body += `<rect x="${x}" y="${yy}" width="${s - 4}" height="${s - 4}" fill="${c ? '#FCE6D6' : '#FFFFFF'}" stroke="${c ? EMBER : LINE}" stroke-width="${c ? 2 : 1}"/>`
      if (!c) body += text(x + (s - 4) / 2, +(yy + (s - 4) / 2 + F * 0.35).toFixed(1), arrows[`${dx},${dy}`], { size: F + 4, anchor: 'middle', fill: INK2 })
    }
  body += text(gx + s + (s - 4) / 2, +(gy + s + (s - 4) / 2 + F * 0.35).toFixed(1), 'move', { size: F, anchor: 'middle', weight: 700 })
  const tx = gx + 3 * s + 16
  const note = ['8 neighbours, 1 tile = 4 cells each way.', 'Shifts that are illegal are skipped;', `≥${NEIGHBOR_MIN * 100}% of the legal ones must clear.`].flatMap((l) => wrap(l, W - 12 - tx, F))
  body += lines(tx, +(gy + (3 * s - 4) / 2 - ((note.length - 1) * lh) / 2 + F * 0.35).toFixed(1), note, lh, { size: F, fill: INK })
  y = gy + 3 * s + 18
  // 아래: 탭 시간축. 축 = 틱, 0 = Run
  const ax0 = 24, ax1 = W - 24, tap = 120
  const tMin = 0, tMax = 240
  const X = (t: number) => +(ax0 + ((t - tMin) / (tMax - tMin)) * (ax1 - ax0)).toFixed(1)
  body += text(12, y + F, 'Gate taps: the same tap, moved in time', { size: F, weight: 700 })
  const top = y + lh + 6
  body += text(X(tap) + 4, top + F, 'dev tap', { size: F, fill: INK })
  y = top + lh + 8
  const lane = (label: string, a: number, b: number, color: string, note: string, dashed = false, extra = '') => {
    body += text(ax0, y + F, label, { size: F, weight: 600 })
    const by = y + lh + 4
    body += `<rect x="${X(a)}" y="${by}" width="${+(X(b) - X(a)).toFixed(1)}" height="12" fill="${color}" opacity="${dashed ? 0.35 : 0.9}"/>` + extra.replace('BY', String(by))
    const nl = wrap(note, ax1 - ax0, F)
    body += lines(ax0, by + 12 + 6 + F, nl, lh, { size: F, fill: INK2 })
    y = by + 12 + 6 + nl.length * lh + 10
  }
  lane('trigger-jitter', tap - JITTER_TICKS, tap + JITTER_TICKS, EMBER, `every tick from −${JITTER_TICKS} to +${JITTER_TICKS} must clear (21 runs)`)
  lane('timing-window', tap - 90, tap + 90, BLUE, `scan ±90; the unbroken clearing run must be ≥${WINDOW_MIN_TICKS} ticks`, true, `<rect x="${X(tap - 18)}" y="BY" width="${+(X(tap + 24) - X(tap - 18)).toFixed(1)}" height="12" fill="${BLUE}"/>`)
  lane('human-pace', tap, tap + SLOW_TICKS, '#2F7A32', `every tap +${SLOW_TICKS} ticks must still clear`)
  // 탭 표시와 축
  const axY = y
  body += `<line x1="${X(tap)}" x2="${X(tap)}" y1="${top + lh + 2}" y2="${axY}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 3"/>`
  body += `<line x1="${ax0}" x2="${ax1}" y1="${axY}" y2="${axY}" stroke="${INK2}"/>`
  for (const t of [0, 60, 120, 180, 240]) {
    body += `<line x1="${X(t)}" x2="${X(t)}" y1="${axY}" y2="${axY + 5}" stroke="${INK2}"/>`
    body += text(X(t), axY + 5 + F, t === 0 ? 'Run' : `${t - tap >= 0 ? '+' : '−'}${Math.abs(t - tap)}`, { size: F, fill: INK2, anchor: t === 0 ? 'start' : t === tMax ? 'end' : 'middle' })
  }
  const axl = wrap('ticks relative to the dev tap (60 ticks = 1 second)', W - 24, F)
  body += lines(W / 2, axY + 5 + F + lh, axl, lh, { size: F, fill: INK2, anchor: 'middle' })
  y = axY + 5 + F + lh * axl.length + 14 // 축 설명 마지막 줄 기준선 + 14 = 범례 칸 위
  const kl = `example window that passes (${WINDOW_MIN_TICKS} ticks)`
  body += `<rect x="${ax0}" y="${y}" width="14" height="10" fill="${BLUE}" opacity="0.35"/>` + text(ax0 + 20, y + 9, 'scanned', { size: F, fill: INK2 })
  const k2 = ax0 + 20 + Math.ceil(textWidth('scanned', F)) + 18
  body += `<rect x="${k2}" y="${y}" width="14" height="10" fill="${BLUE}"/>` + text(k2 + 20, y + 9, kl, { size: F, fill: INK2 })
  const H = Math.ceil(y + 9 + F * 0.3 + 8)
  save(SLUG, 'hand-tolerance', { svg: svgDoc(W, H, 'neighbor-60, trigger-jitter, timing-window and human-pace: how the verifier imitates a clumsy hand', body), w: W, h: H })
}
