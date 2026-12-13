#!/usr/bin/env node
/**
 * pr4-gate — PR4(#316) 기계 관문 하네스(#356, D-1210-08). 1부 `<main>` 해시 diff + 2부 성능(perf.mjs, `--perf`) + 3부 서체(fonts.mjs).
 *
 *   git worktree add ../base origin/main && (cd ../base && pnpm i && pnpm run build:prod)   # 기준 빌드
 *   pnpm run build:prod                                                                     # PR 빌드
 *   node scripts/qa/pr4-gate/gate.mjs --a ../base/out --b out [--main-only | --fonts-only | --perf-only] [--perf] [--runs 3] [--allow-preload3] [--json r.json] [--md r.md]
 *
 * 출력: ① changed·added·removed URL 목록과 changed마다 단어 수 차·5-단어 Jaccard(PASS = 넷 다 0)
 *       ② 서체: woff2 바이트 Δ(≤+40,960B)·/play 밖 새 서체 참조 쪽(0)·font preload/쪽(≤2, `--allow-preload3`는 LCP 증거를 PR 본문에 붙였을 때만)
 *       ③ 성능(`--perf`, 브라우저·lighthouse 필요, 약 3분): /play/1-3 lighthouse 390·1366 A/B 번갈아 중앙값 LCP Δ ≤ +100ms·CLS ≤ 0.05,
 *          준비 뒤 2초 layout-shift 390·900·1366 ≤ 0.05(perf-judge.mjs). 느려서 기본은 끔 — PR4 PR 본문 첨부 때는 켠다.
 *          성능 측정 실패(크롬·lighthouse 없음)는 exit 2.
 * 돌린 몫이 전부 PASS면 exit 0, 아니면 exit 1.
 * --md: PR 본문·코멘트에 붙일 표(12-14부터 크롬·장문 PR이 첨부, D-1210-08).
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { diffFonts, loadFonts, renderFontsMd } from './fonts.mjs'
import { diffMain, loadBuild } from './main-diff.mjs'
import { measurePerf } from './perf.mjs'
import { judgePerf, renderPerfMd } from './perf-judge.mjs'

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

async function main() {
  const argv = process.argv.slice(2)
  const opt = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined)
  const a = opt('--a')
  const b = opt('--b')
  if (!a || !b) {
    console.error('사용법: node scripts/qa/pr4-gate/gate.mjs --a <기준 빌드 out> --b <PR 빌드 out> [--main-only | --fonts-only | --perf-only] [--perf] [--runs 3] [--allow-preload3] [--json r.json] [--md r.md]')
    process.exit(2)
  }
  const only = ['--main-only', '--fonts-only', '--perf-only'].find((k) => argv.includes(k))
  const runMain = !only || only === '--main-only'
  const runFonts = !only || only === '--fonts-only'
  const runPerf = only === '--perf-only' || (!only && argv.includes('--perf'))
  if (!only && !runPerf) console.log('(성능 관문은 --perf 로 켠다 — 브라우저·lighthouse 필요, 약 3분)')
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
  if (runPerf) {
    const runs = Number(opt('--runs') ?? '3')
    let m
    try {
      m = await measurePerf({ a, b, runs, log: () => {} })
    } catch (e) {
      console.error('성능 측정 실패:', e.stderr || e.message)
      process.exit(2)
    }
    const p = judgePerf(m)
    out.perf = p
    mds.push(renderPerfMd(p, { runs }))
    pass &&= p.pass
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
