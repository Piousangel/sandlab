/**
 * 캡처 대리 하네스(#222) — 고정 커밋 정적 빌드.
 *
 *   npx tsx scripts/qa/blind/prepare.mts [--skip-build]
 *
 * 작업 트리가 깨끗해야 한다(빌드 = 그 커밋). `pnpm run build:prod`로 out/를 만들고
 * node_modules/.cache/sandlab-blind/<커밋>/out 으로 복사, build.json(커밋·레벨 커밋·렌더 커밋)을 쓴다. current 링크가 그 폴더를 가리킨다.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { ROOT } from '../lib/deps.mjs'

const git = (...a: string[]) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim()
const dirty = git('status', '--porcelain', '--', 'src', 'public', 'next.config.ts', 'package.json')
if (dirty) { console.error(`작업 트리에 커밋 안 된 앱 변경이 있다 — 고정 커밋 빌드가 아니다:\n${dirty}`); process.exit(1) }
const commit = git('rev-parse', '--short=12', 'HEAD')
const levelCommit = git('log', '-1', '--format=%h', '--', 'src/lib/spill/levels')
const renderCommit = git('log', '-1', '--format=%h', '--', 'src/lib/spill/render', 'src/components/spill', 'src/ui-next/spill')
if (!process.argv.includes('--skip-build')) execFileSync('pnpm', ['run', 'build:prod'], { cwd: ROOT, stdio: 'inherit' })
const base = join(ROOT, 'node_modules/.cache/sandlab-blind')
const dir = join(base, commit)
rmSync(dir, { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
cpSync(join(ROOT, 'out'), join(dir, 'out'), { recursive: true })
writeFileSync(join(dir, 'build.json'), JSON.stringify({ commit, levelCommit, renderCommit, out: join(dir, 'out'), builtAt: new Date().toISOString(), skipBuild: process.argv.includes('--skip-build') }, null, 2))
const cur = join(base, 'current')
rmSync(cur, { force: true }) // 끊긴 링크도 지운다(existsSync는 링크를 따라가 false)
symlinkSync(dir, cur)
console.log(`빌드 ${commit} (레벨 ${levelCommit}, 렌더 ${renderCommit}) → ${dir}`)
