#!/usr/bin/env node
/**
 * pr4-gate — PR4(#316) 기계 관문 하네스(#356, D-1210-08). 1부 `<main>` 해시 diff + 3부 서체(fonts.mjs). 성능(lighthouse A/B) 몫은 #356 2부.
 *
 *   git worktree add ../base origin/main && (cd ../base && pnpm i && pnpm run build:prod)   # 기준 빌드
 *   pnpm run build:prod                                                                     # PR 빌드
 *   node scripts/qa/pr4-gate/gate.mjs --a ../base/out --b out [--main-only | --fonts-only] [--allow-preload3] [--json r.json] [--md r.md]
 *
 * 출력: ① changed·added·removed URL 목록과 changed마다 단어 수 차·5-단어 Jaccard(PASS = 넷 다 0)
 *       ② 서체: woff2 바이트 Δ(≤+40,960B)·/play 밖 새 서체 참조 쪽(0)·font preload/쪽(≤2, `--allow-preload3`는 LCP 증거를 PR 본문에 붙였을 때만)
 * 돌린 몫이 전부 PASS면 exit 0, 아니면 exit 1.
 * --md: PR 본문·코멘트에 붙일 표(12-14부터 크롬·장문 PR이 첨부, D-1210-08).
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { diffFonts, loadFonts, renderFontsMd } from './fonts.mjs'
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
    console.error('사용법: node scripts/qa/pr4-gate/gate.mjs --a <기준 빌드 out> --b <PR 빌드 out> [--main-only | --fonts-only] [--allow-preload3] [--json r.json] [--md r.md]')
    process.exit(2)
  }
  const runMain = !argv.includes('--fonts-only')
  const runFonts = !argv.includes('--main-only')
  if (runMain && runFonts) console.log('(성능 관문은 아직 없다 — #356 2부. 지금은 <main> 해시 diff·서체가 돈다)')
  const out = { at: new Date().toISOString(), a, b }
  const mds = []
  let pass = true
  if (runMain) {
    const d = diffMain(loadBuild(path.resolve(a)), loadBuild(path.resolve(b)))
    Object.assign(out, d)
    mds.push(renderMd(d, { a, b }))
    pass &&= d.pass
  }
  if (runFonts) {
    const f = diffFonts(loadFonts(path.resolve(a)), loadFonts(path.resolve(b)), { allowPreload3: argv.includes('--allow-preload3') })
    out.fonts = f
    mds.push(renderFontsMd(f))
    pass &&= f.pass
  }
  out.pass = pass
  const md = mds.join('\n\n')
  console.log(md)
  const json = opt('--json')
  if (json) writeFileSync(json, JSON.stringify(out, null, 1))
  const mdOut = opt('--md')
  if (mdOut) writeFileSync(mdOut, md + '\n')
  process.exit(pass ? 0 : 1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
