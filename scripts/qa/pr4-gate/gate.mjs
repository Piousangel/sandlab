#!/usr/bin/env node
/**
 * pr4-gate — PR4(#316) 기계 관문 하네스(#356, D-1210-08). 지금은 1부 `<main>` 해시 diff만 있다(성능·서체 몫은 #356 2·3부).
 *
 *   git worktree add ../base origin/main && (cd ../base && pnpm i && pnpm run build:prod)   # 기준 빌드
 *   pnpm run build:prod                                                                     # PR 빌드
 *   node scripts/qa/pr4-gate/gate.mjs --a ../base/out --b out [--main-only] [--json r.json] [--md r.md]
 *
 * 출력: changed·added·removed URL 목록과 changed마다 단어 수 차·5-단어 Jaccard. PASS = 넷 다 0(exit 0), 아니면 exit 1.
 * --md: PR 본문·코멘트에 붙일 표(12-14부터 크롬·장문 PR이 첨부, D-1210-08).
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { diffMain, loadBuild } from './main-diff.mjs'

export function renderMd(d, { a, b }) {
  const head = `**pr4-gate \`<main>\` 해시 diff** — ${d.pass ? 'PASS' : 'FAIL'} · A \`${a}\` → B \`${b}\` · ${d.total}URL · same ${d.same} · changed ${d.changed.length} · added ${d.added.length} · removed ${d.removed.length}${d.missing.length ? ` · missing ${d.missing.length}` : ''}`
  const lines = [head]
  if (d.changed.length) {
    lines.push('', '| URL | 단어 A→B (Δ) | Jaccard |', '|---|---|---|')
    for (const c of d.changed) lines.push(`| \`${c.path}\` | ${c.wordsA}→${c.wordsB} (${c.dWords >= 0 ? '+' : ''}${c.dWords}) | ${c.jaccard.toFixed(3)} |`)
  }
  if (d.added.length) lines.push('', `added: ${d.added.map((p) => `\`${p}\``).join(' ')}`)
  if (d.removed.length) lines.push('', `removed: ${d.removed.map((p) => `\`${p}\``).join(' ')}`)
  if (d.missing.length) lines.push('', `missing(sitemap에 있는데 HTML 없음): ${d.missing.map((m) => `\`${m.path}\`(${m.side})`).join(' ')}`)
  return lines.join('\n')
}

function main() {
  const argv = process.argv.slice(2)
  const opt = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined)
  const a = opt('--a')
  const b = opt('--b')
  if (!a || !b) {
    console.error('사용법: node scripts/qa/pr4-gate/gate.mjs --a <기준 빌드 out> --b <PR 빌드 out> [--main-only] [--json r.json] [--md r.md]')
    process.exit(2)
  }
  if (!argv.includes('--main-only')) console.log('(성능·서체 관문은 아직 없다 — #356 2·3부. 지금은 <main> 해시 diff만 돈다)')
  const d = diffMain(loadBuild(path.resolve(a)), loadBuild(path.resolve(b)))
  const md = renderMd(d, { a, b })
  console.log(md)
  const json = opt('--json')
  if (json) writeFileSync(json, JSON.stringify({ at: new Date().toISOString(), a, b, ...d }, null, 1))
  const mdOut = opt('--md')
  if (mdOut) writeFileSync(mdOut, md + '\n')
  process.exit(d.pass ? 0 : 1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
