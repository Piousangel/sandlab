#!/usr/bin/env node
/**
 * `<main>` 마지막 변경일(#371, D-1210-11 조건 ⑥) — sitemap lastmod를 '실제 `<main>` 변경일'로만 쓰기 위한 증거 도구.
 * 해시는 #359 `<main>` 해시 diff(main-diff.mjs `pageFacts` = check:live `mainHash`)를 그대로 쓴다. 새 해시를 만들지 않는다.
 *
 * 방법: main 커밋 여러 개를 각각 build:prod 하고(스냅숏), 시간순 스냅숏 열에서 URL마다 해시가 마지막으로 바뀐 스냅숏의 KST 날짜를 고른다.
 *  - 바뀜 = 직전 스냅숏과 `<main>` 해시가 다름(없음 → 있음 포함). 되돌림도 변경이다.
 *  - 증명 못 함 = 창(첫 스냅숏) 이후 한 번도 안 바뀜, 지금 빌드에 없음, 스냅숏 1개 → 날짜 null. **빌드일·오늘·창 시작일로 채우지 않는다**(신선도 조작).
 *  - 스냅숏 date는 그 커밋이 main에 들어간 KST 날짜(배포 = main 머지). 날마다 마지막 커밋을 찍으면 '그날 바뀜'까지, 그날 커밋을 다 찍으면 커밋까지 좁혀진다.
 *
 *   node scripts/qa/pr4-gate/last-change.mjs snap --out out --sha <sha> --date <YYYY-MM-DD> --json s.json   # 빌드 하나 → 스냅숏
 *   node scripts/qa/pr4-gate/last-change.mjs dates s1.json s2.json … [--paths /,/play]                  # 스냅숏 열 → URL별 날짜 표
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadBuild, pageFacts } from './main-diff.mjs'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** 빌드 폴더 → { path: `<main>` 해시 | null(sitemap에 있는데 HTML 없음) } */
export function snapshot(outDir) {
  return Object.fromEntries(loadBuild(outDir).map((p) => [p.path, p.html == null ? null : pageFacts(p.html).hash]))
}

function checkSeries(series) {
  if (!series?.length) throw new Error('스냅숏이 없다')
  series.forEach((s, i) => {
    if (!DATE_RE.test(s.date)) throw new Error(`스냅숏 ${s.sha} 날짜가 YYYY-MM-DD(KST)가 아니다: ${s.date}`)
    if (i && s.date < series[i - 1].date) throw new Error(`스냅숏이 시간순이 아니다: ${series[i - 1].date} → ${s.date}`)
  })
}

/**
 * series = [{ sha, date(KST YYYY-MM-DD), hashes: { path: hash|null } }] 시간순(마지막 = 지금)
 * → { path, date, sha, prevSha, reason } — date가 null이면 reason에 왜 비웠는지
 */
export function lastChange(series, p) {
  checkSeries(series)
  const h = (s) => s.hashes[p] ?? null
  const none = (reason) => ({ path: p, date: null, sha: null, prevSha: null, reason })
  if (h(series.at(-1)) == null) return none('지금 빌드에 없다')
  for (let j = series.length - 1; j >= 1; j--) {
    if (h(series[j]) !== h(series[j - 1])) return { path: p, date: series[j].date, sha: series[j].sha, prevSha: series[j - 1].sha, reason: null }
  }
  return none(`${series[0].date}(${series[0].sha}) 이후 \`<main>\` 변경 없음 — 그 전 날짜는 이 창으로 증명 못 함`)
}

export const lastChanges = (series, paths) => paths.map((p) => lastChange(series, p))

function main() {
  const [cmd, ...argv] = process.argv.slice(2)
  const opt = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined)
  if (cmd === 'snap') {
    const out = opt('--out') ?? 'out'
    const s = { sha: opt('--sha') ?? '', date: opt('--date') ?? '', hashes: snapshot(path.resolve(out)) }
    if (!DATE_RE.test(s.date)) throw new Error('--date YYYY-MM-DD(KST, main에 들어간 날)가 필요하다')
    const json = JSON.stringify(s, null, 1)
    if (opt('--json')) writeFileSync(opt('--json'), json)
    else process.stdout.write(json + '\n')
    return
  }
  if (cmd === 'dates') {
    const files = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--paths')
    const series = files.map((f) => JSON.parse(readFileSync(f, 'utf8')))
    const paths = opt('--paths')?.split(',') ?? Object.keys(series.at(-1).hashes)
    console.log(`창 ${series[0].date}(${series[0].sha}) ~ ${series.at(-1).date}(${series.at(-1).sha}) · 스냅숏 ${series.length}개`)
    console.log('| URL | 마지막 `<main>` 변경일(KST) | 커밋(직전 → 변경) | 비운 이유 |\n|---|---|---|---|')
    for (const r of lastChanges(series, paths)) console.log(`| \`${r.path}\` | ${r.date ?? '(비움)'} | ${r.sha ? `${r.prevSha} → ${r.sha}` : '-'} | ${r.reason ?? '-'} |`)
    return
  }
  console.error('사용법: last-change.mjs snap --out out --sha <sha> --date <YYYY-MM-DD> [--json s.json] | dates s1.json s2.json … [--paths /,/play]')
  process.exit(2)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
