#!/usr/bin/env node
/**
 * Build & verify the standalone Sandlab Blitz portal bundle
 * for CrazyGames Basic Launch, Poki, and itch.io.
 *
 * Output:
 *   dist-blitz-portal/index.html
 *   dist-blitz-portal/assets/blitz.js
 *   dist-blitz-portal/assets/blitz.css
 *
 * Usage:
 *   node scripts/build-blitz-portal.mjs [--zip <path>]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const OUT_DIR = join(ROOT, 'dist-blitz-portal')
const ASSETS_DIR = join(OUT_DIR, 'assets')
const MAX_BUNDLE_BYTES = 8 * 1024 * 1024 // 8 MB Poki/CrazyGames target ceiling

const require = createRequire(import.meta.url)

function loadEsbuild() {
  try {
    return require('esbuild')
  } catch {
    // Resolve from pnpm virtual store (vitest/vite dependency)
    const pnpmDir = join(ROOT, 'node_modules/.pnpm')
    const match = readdirSync(pnpmDir).find((d) => d.startsWith('esbuild@'))
    if (!match) throw new Error('esbuild not found in node_modules')
    return require(join(pnpmDir, match, 'node_modules/esbuild'))
  }
}

const esbuild = loadEsbuild()

rmSync(OUT_DIR, { recursive: true, force: true })
mkdirSync(ASSETS_DIR, { recursive: true })

await esbuild.build({
  entryPoints: [join(ROOT, 'src/blitz-portal/main.tsx')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['es2020', 'chrome96', 'safari15', 'firefox102'],
  outfile: join(ASSETS_DIR, 'blitz.js'),
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  legalComments: 'none',
})

const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <link rel="icon" href="data:," />
    <title>Sandlab Blitz — 15s Chain Reaction</title>
    <link rel="stylesheet" href="./assets/blitz.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./assets/blitz.js"></script>
  </body>
</html>
`
writeFileSync(join(OUT_DIR, 'index.html'), indexHtml, 'utf8')

// ── Verification: size & zero external links/ads/fonts/APIs ──
const FORBIDDEN_PATTERNS = [
  /googlesyndication/i,
  /googletagmanager/i,
  /google-analytics/i,
  /fonts\.googleapis/i,
  /fonts\.gstatic/i,
  /doubleclick\.net/i,
  /sandlab\.app/i,
  /ko-fi\.com/i,
]
const ALLOWED_JS_URLS = new Set([
  'https://react.dev/errors/',
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1998/Math/MathML',
  'http://www.w3.org/1999/xlink',
  'http://www.w3.org/XML/1998/namespace',
])

function walkFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walkFiles(full) : [full]
  })
}

const builtFiles = walkFiles(OUT_DIR)
let totalBytes = 0
const violations = []

for (const file of builtFiles) {
  const st = statSync(file)
  totalBytes += st.size
  const text = readFileSync(file, 'utf8')
  for (const re of FORBIDDEN_PATTERNS) {
    const m = text.match(re)
    if (m) {
      violations.push(`${file}: forbidden external reference "${m[0]}"`)
    }
  }
  const urls = text.match(/https?:\/\/[^"'\s`<>)]+/gi) ?? []
  for (const u of urls) {
    if (!file.endsWith('.js') || !ALLOWED_JS_URLS.has(u)) {
      violations.push(`${file}: unexpected external URL "${u}"`)
    }
  }
}

if (totalBytes > MAX_BUNDLE_BYTES) {
  violations.push(`Total bundle size ${totalBytes} bytes exceeds 8 MB limit`)
}

if (violations.length > 0) {
  console.error('[build:blitz-portal] FAILED verification:')
  for (const v of violations) console.error('  -', v)
  process.exit(1)
}

console.log(
  `[build:blitz-portal] OK — ${builtFiles.length} files, ${(totalBytes / 1024).toFixed(1)} KB (${totalBytes} bytes), 0 external references`,
)

// Optional zip packaging
const zipArgIdx = process.argv.indexOf('--zip')
const zipOut = zipArgIdx >= 0 ? process.argv[zipArgIdx + 1] : process.env.BLITZ_ZIP_OUT
if (zipOut) {
  const absZip = resolve(zipOut)
  mkdirSync(dirname(absZip), { recursive: true })
  if (existsSync(absZip)) rmSync(absZip)
  execFileSync('zip', ['-r', '-9', absZip, '.'], { cwd: OUT_DIR, stdio: 'pipe' })
  const zipSize = statSync(absZip).size
  console.log(`[build:blitz-portal] ZIP ready — ${absZip} (${(zipSize / 1024).toFixed(1)} KB, ${zipSize} bytes)`)
}
