/**
 * 공유 카드(OG 1200×630) 생성기 — 카드 #412(D-1212-01 2주 계획 6번).
 *
 *   npx tsx scripts/og/cards.mts            # public/og.png(기본) + public/og/{play,guide,learn}/*.png + src/lib/og-cards.json
 *   npx tsx scripts/og/cards.mts --hero     # 먼저 기본 카드 장면을 실엔진에서 다시 캡처(out/ 필요: pnpm build:prod)
 *   npx tsx scripts/og/cards.mts --only play/1-3,learn/margolus-falling-sand --out /tmp/og   # 일부만, 다른 폴더로(매니페스트 안 씀)
 *
 * 무엇을 그리나(전부 Bone 벽에 못·걸이줄로 건 kiln 액자 — 결과 공유 이미지 src/ui-next/result/shareImage.ts와 같은 말):
 *  - 기본(public/og.png, 같은 주소를 덮어써 JSON-LD·옛 링크도 새 카드): 'Sandlab' 워드마크 + 한 줄 가치 제안 + 실엔진 장면
 *    (scripts/og/hero.png — hero-scene.mjs 격자를 홈 우물에 `#g=`로 열어 캡처한 1배 이미지, 카드에는 정수 2배).
 *  - 레벨 /play/<id>: 그 판 시작 보드 썸네일(public/ui-next/levels/<id>.png, 2배) + 이름 + 목표 한 줄 + Par + Play 단추.
 *  - 공략 /play/<id>/guide: 같은 보드 + 이름 + 공략 부제 + Read the guide 단추(레벨 카드와 단추 색으로 구분).
 *  - learn 글: 글의 도식 한 칸(LEARN_FIGURES, 없으면 표지 cover) + 제목 + 읽는 시간.
 * 생성 이미지(AI)는 쓰지 않는다 — 장면·보드·도식은 전부 실엔진·시뮬이 그린 것이다.
 *
 * 블라인드 판(BLIND)은 카드를 만들지 않는다 → 매니페스트에 없으니 기본 카드로 떨어진다. 단 sitemap에 오른 레벨·공략·learn 글은
 * 카드가 있어야 seo-meta.test.ts 빠짐 검사(#480)가 통과한다 — 새 판·글 PR은 이 스크립트를 돌려 카드와 매니페스트를 같이 넣는다.
 * 판·공략·글 문구가 바뀌면 이 스크립트를 다시 돌린다(카드 글자는 생성 때 굽는다). 크기 예산 ≤ 300KB(카드 #412 오답 검사)는
 * pnpm check:og가 빌드 산출물에서 본다. 도구: playwright(scripts/qa/lib/deps.mjs 캐시 설치) · sharp(next 의존성).
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LEVELS } from '@/lib/spill/levels'
import { ordered, worldName } from '@/lib/spill/client/catalog'
import { describeLevel } from '@/lib/spill/client/describe'
import { GUIDES, guideFor } from '@/lib/spill/guide/guides'
import { ARTICLES, wordCount } from '@/lib/learn/articles'
import { encodeScene } from '@/lib/sand/urlState'
import { CROP, H as GH, W as GW, heroGrid } from './hero-scene.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const argv = process.argv.slice(2)
const opt = (k: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null)

export const CARD_W = 1200
export const CARD_H = 630
const BUDGET = 300 * 1024
// 블라인드 판 id(카드를 만들지 않는다). 2-8은 D-1213-02로 12-14에 공개돼 뺐다(#480) — 공개 전 판만 넣는다
const BLIND = new Set<string>([])
const HERO = join(ROOT, 'scripts/og/hero.png')

/** learn 글별 도식 한 칸 — 썸네일 크기에서도 읽히는 시뮬 패널(작은 글자 없는 영역)만 잘라 쓴다. crop = SVG 좌표 [x, y, w, h] */
const LEARN_FIGURES: Record<string, { src: string; crop?: [number, number, number, number]; alt: string }> = {
  'margolus-falling-sand': { src: '/learn/margolus-falling-sand/block-shift.svg', crop: [248, 82, 160, 120], alt: 'a 2×2 block grid where one grain of sand drops a row' },
  'materials-as-data': { src: '/ui-next/wall/laZ7c3B20l4.webp', alt: 'a beam of fire plunging into dark teal water, a Sandlab gallery scene' },
  'history-of-falling-sand-games': { src: '/ui-next/wall/rIxeixvTdzg.webp', alt: 'a tree of branching wood lines, a Sandlab gallery scene' },
  'how-spill-puzzles-are-checked': { src: '/ui-next/levels/2-6.png', alt: 'the starting board of Spill level 2-6 Acid Test' },
  'how-water-flows-in-spill': { src: '/learn/how-water-flows-in-spill/dam-break.svg', crop: [344, 24, 320, 180], alt: 'a column of water collapsing across a dark floor half a second in' },
  'spill-reaction-rules': { src: '/learn/spill-reaction-rules/plank-burn.svg', crop: [12, 168, 240, 120], alt: 'fire climbing through a plank from a single spark' },
  'how-sand-piles-in-spill': { src: '/learn/how-sand-piles-in-spill/pile.svg', crop: [264, 24, 240, 120], alt: 'a stream of sand falling from a spout into a growing pile' },
  'ice-steam-and-lava': { src: '/learn/ice-steam-and-lava/lava-crust.svg', crop: [216, 24, 192, 144], alt: 'water falling onto an orange lava pool' },
}

// ── 색·서체(tokens.css·fonts.css 값 그대로 — 이미지 안이라 CSS 변수를 못 읽는다) ──
const C = { bone: '#F4ECDD', bone2: '#EADFCB', line: '#D9CBB2', kiln: '#14110E', ink: '#2A2118', ink2: '#5E5040', ember: '#C4520F', emberEdge: '#8E3A08', emberText: '#A9470A', onKiln: '#EFE6D6' }
const font = (f: string) => `data:font/woff2;base64,${readFileSync(join(ROOT, 'src/ui-next/fonts', f)).toString('base64')}`
const FONT_CSS = [
  ['SL Bricolage', 400, 'bricolage-grotesque-400'],
  ['SL Bricolage', 700, 'bricolage-grotesque-700'],
  ['SL JetBrains Mono', 500, 'jetbrains-mono-500'],
]
  .flatMap(([fam, w, base]) => ['core', 'ext'].map((part) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(${font(`${base}-${part}.woff2`)}) format('woff2')}`))
  .join('\n')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const MIME: Record<string, string> = { png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' }
function dataUrl(publicPath: string, crop?: [number, number, number, number]): string {
  const file = publicPath.startsWith(ROOT) ? publicPath : join(ROOT, 'public', publicPath)
  const ext = file.split('.').pop() as string
  let buf = readFileSync(file)
  // SVG 한 칸 자르기: viewBox를 그 칸으로 바꾸고 width/height를 지운다(상자에 맞춰 늘어난다)
  if (crop && ext === 'svg') buf = Buffer.from(buf.toString('utf8').replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(viewBox|width|height)="[^"]*"/g, '').replace('<svg', `<svg viewBox="${crop.join(' ')}" preserveAspectRatio="xMidYMid slice"`)))
  return `data:${MIME[ext]};base64,${buf.toString('base64')}`
}

const BASE_CSS = `
${FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${CARD_W}px;height:${CARD_H}px;overflow:hidden;background:${C.bone}}
body{position:relative;font-family:'SL Bricolage',ui-sans-serif,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased}
.mono{font-family:'SL JetBrains Mono',ui-monospace,Menlo,monospace;font-weight:500;text-transform:uppercase;letter-spacing:.08em}
.wm{display:inline-flex;align-self:flex-start;align-items:flex-end;font-weight:700;line-height:1;letter-spacing:-.02em;white-space:nowrap}
.wm i{display:block;flex:none;width:.24em;height:.24em;margin-left:.14em;margin-bottom:.1em;border-radius:50%;background:${C.ember}}
.frame{position:absolute;background:${C.kiln};box-shadow:6px 12px 0 rgba(42,33,24,.16)}
.frame .art{display:block;width:100%;height:100%;object-fit:cover;border-radius:4px}
.px{image-rendering:pixelated}
svg.hang{position:absolute;left:0;top:0;overflow:visible}
.col{position:absolute;display:flex;flex-direction:column}
.cta{display:inline-flex;align-items:center;gap:14px;height:64px;padding:0 30px 0 26px;border-radius:999px;font-weight:700;font-size:28px;letter-spacing:-.01em;white-space:nowrap}
.cta.play{background:${C.ember};color:#fff;box-shadow:0 3px 0 ${C.emberEdge}}
.cta.read{background:${C.kiln};color:${C.onKiln};box-shadow:0 3px 0 #000}
`

type Box = { x: number; y: number; w: number; h: number }
/** 못·걸이줄·액자(그림자 한 겹, 블러 없음). 액자 = 그림 + 매트(mat). 결과 공유 이미지 shareLayout과 같은 비율 */
function hungFrame(art: Box, mat: number, img: string, opts: { px?: boolean; r?: number } = {}): string {
  const f = { x: art.x - mat, y: art.y - mat, w: art.w + mat * 2, h: art.h + mat * 2 }
  const nail = { x: f.x + f.w / 2, y: f.y - 38 }
  const w0 = { x: f.x + Math.round(f.w * 0.12), y: f.y }, w1 = { x: f.x + f.w - Math.round(f.w * 0.12), y: f.y }
  return `
<svg class="hang" width="${CARD_W}" height="${CARD_H}"><polyline points="${w0.x},${w0.y} ${nail.x},${nail.y} ${w1.x},${w1.y}" fill="none" stroke="${C.ink2}" stroke-width="2" stroke-linejoin="round"/></svg>
<div class="frame" style="left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px;padding:${mat}px;border-radius:${opts.r ?? 18}px"><img class="art${opts.px ? ' px' : ''}" src="${img}" alt=""></div>
<svg class="hang" width="${CARD_W}" height="${CARD_H}"><circle cx="${nail.x}" cy="${nail.y}" r="7" fill="${C.ink}"/><circle cx="${nail.x - 2.1}" cy="${nail.y - 2.1}" r="2.2" fill="#8C7B66"/></svg>`
}

/** data-fit="줄 수": 서체가 뜬 뒤 그 줄 수·폭 안에 들 때까지 글자를 2px씩 줄인다(data-min까지). 끝나면 window.__fitted */
const FIT_JS = `document.fonts.ready.then(()=>{for(const el of document.querySelectorAll('[data-fit]')){const lines=+el.dataset.fit,min=+(el.dataset.min||24);let s=parseFloat(getComputedStyle(el).fontSize);const over=()=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().height>lines*parseFloat(getComputedStyle(el).lineHeight)+1;while(s>min&&over()){s-=2;el.style.fontSize=s+'px'}}window.__fitted=true})`
const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>${body}<script>${FIT_JS}</script></body></html>`

// ── 카드 4종 ──
function defaultCard(): string {
  // 장면 280×240 칸 × 2 = 560×480, 매트 16 → 액자 592×512(레벨 액자와 같은 높이), 못까지 560 → 위아래 35
  const art = { x: 1200 - 48 - 16 - 560, y: 35 + 48 + 16, w: 560, h: 480 }
  return page(`
${hungFrame(art, 16, dataUrl(HERO), { px: true })}
<div class="col" style="left:72px;top:83px;width:440px;height:512px">
  <div class="wm" style="font-size:104px">Sandlab<i></i></div>
  <p style="margin-top:34px;font-size:44px;line-height:1.14;letter-spacing:-.015em">Paint falling sand<br>in your browser.<br>Share it as a link.</p>
  <p class="mono" style="margin-top:auto;font-size:18px;color:${C.ink2}">Free · No install · No sign-up</p>
  <p class="mono" style="margin-top:14px;font-size:22px;color:${C.emberText};letter-spacing:.04em;text-transform:none">sandlab.app</p>
</div>`)
}

/** 레벨·공략 공통 — 왼쪽 보드 액자(160×240 × 2), 오른쪽 글. shareLayout('wide', 2)와 같은 자리 */
function boardCard(id: string, right: string): string {
  const art = { x: 128, y: 35 + 48 + 16, w: 320, h: 480 }
  return page(`
${hungFrame(art, 16, dataUrl(`/ui-next/levels/${id}.png`), { px: true })}
<div class="col" style="left:560px;top:83px;width:572px;height:512px">${right}</div>`)
}

function goalLine(d: ReturnType<typeof describeLevel>): string {
  const by = new Map<string, number>()
  const other: string[] = []
  for (const g of d.goals) {
    const m = g.match(/^Fill the pot with \d+ cells of (\w+)$/)
    if (m) by.set(m[1], (by.get(m[1]) ?? 0) + 1)
    else other.push(g)
  }
  const n = (k: number) => (k === 1 ? 'the pot' : k === 2 ? 'both pots' : `all ${['', '', 'two', 'three', 'four', 'five'][k] ?? k} pots`)
  const parts = [...[...by].map(([mat, k]) => `Fill ${n(k)} with ${mat}.`), ...other.map((g) => `${g}.`), ...d.warnings.map((w) => `${w}.`)]
  return parts.join(' ')
}

function parLine(par: string | null | undefined): string {
  const m = par?.match(/^Par: (\d+) moves? in ([\d.]+)s$/)
  if (!m) return par ? esc(par) : ''
  return `Par&nbsp;&nbsp;${m[1]} move${m[1] === '1' ? '' : 's'} · ${m[2]}s`
}

function levelCard(l: (typeof LEVELS)[number]): { html: string; alt: string } {
  const d = describeLevel(l)
  const goal = goalLine(d)
  const html = boardCard(l.id, `
  <div style="display:flex;align-items:center;gap:18px"><span class="wm" style="font-size:34px">Sandlab<i></i></span><span class="mono" style="font-size:22px;color:${C.ink2}">Spill · Level ${esc(l.id)}</span></div>
  <h1 data-fit="1" data-min="56" style="margin-top:44px;font-size:104px;line-height:1.05;letter-spacing:-.03em;font-weight:700;white-space:nowrap">${esc(l.name)}</h1>
  <p data-fit="2" data-min="26" style="margin-top:22px;font-size:36px;line-height:1.2;letter-spacing:-.01em">${esc(goal)}</p>
  <p class="mono" style="margin-top:20px;font-size:22px;color:${C.ink2}">${parLine(d.par)}</p>
  <div style="margin-top:auto"><span class="cta play"><svg width="22" height="24" viewBox="0 0 22 24"><path d="M3 2.5v19L20 12z" fill="#fff"/></svg>Play free in your browser</span></div>`)
  return { html, alt: `Spill level ${l.id} ${l.name}: the starting board in a frame, with the goal "${goal}"` }
}

function guideCard(id: string): { html: string; alt: string } | null {
  const g = guideFor(id)
  const l = LEVELS.find((x) => x.id === id)
  if (!g || !l) return null
  const sub = g.title.includes(': ') ? g.title.slice(g.title.indexOf(': ') + 2) : g.lesson
  const subtitle = sub.charAt(0).toUpperCase() + sub.slice(1)
  const html = boardCard(id, `
  <div style="display:flex;align-items:center;gap:18px"><span class="wm" style="font-size:34px">Sandlab<i></i></span><span class="mono" style="font-size:22px;color:${C.ink2}">Guide · Level ${esc(id)}</span></div>
  <h1 data-fit="1" data-min="56" style="margin-top:44px;font-size:104px;line-height:1.05;letter-spacing:-.03em;font-weight:700;white-space:nowrap">${esc(l.name)}</h1>
  <p data-fit="2" data-min="26" style="margin-top:22px;font-size:38px;line-height:1.2;letter-spacing:-.01em">${esc(subtitle)}</p>
  <p class="mono" style="margin-top:20px;font-size:22px;color:${C.ink2}">World ${l.world}: ${esc(worldName(l.world))} · ${g.hints.length} hints</p>
  <div style="margin-top:auto"><span class="cta read">Read the guide<svg width="26" height="20" viewBox="0 0 26 20"><path d="M2 10h20M14 2l8 8-8 8" fill="none" stroke="${C.onKiln}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>`)
  return { html, alt: `${id} ${l.name} guide: the starting board in a frame, with "${subtitle}"` }
}

async function learnCard(a: (typeof ARTICLES)[number]): Promise<{ html: string; alt: string }> {
  const fig = LEARN_FIGURES[a.slug] ?? { src: a.cover?.src ?? '/og.png', alt: a.cover?.alt ?? 'a figure from the article' }
  const pixel = fig.src.endsWith('.png') // 레벨 보드 PNG만 정수 배율로 키운다(갤러리 webp는 줄여 쓰므로 보간)
  // 그림 비율: 자른 SVG 칸이면 칸 비율, 아니면 원본 크기
  let ratio: number
  if (fig.crop) ratio = fig.crop[2] / fig.crop[3]
  else {
    const m = await sharp(join(ROOT, 'public', fig.src)).metadata()
    ratio = (m.width ?? 2) / (m.height ?? 1)
  }
  // 그림 상자: 오른쪽, 폭 ≤ 480 · 높이 ≤ 480, 세로 가운데(못까지)
  let w = 480, h = Math.round(480 / ratio)
  if (h > 480) { h = 480; w = Math.round(480 * ratio) }
  if (pixel && ratio < 1) { w = 320; h = 480 } // 레벨 보드(160×240)는 정수 2배
  const mat = 16
  const blockH = 48 + h + mat * 2
  const top = Math.round((CARD_H - blockH) / 2)
  const art = { x: 1200 - 64 - 512 + mat + Math.round((480 - w) / 2), y: top + 48 + mat, w, h }
  const mins = Math.max(1, Math.round(wordCount(a) / 220))
  const title = a.title
  const html = page(`
${hungFrame(art, mat, dataUrl(fig.src, fig.crop), { px: pixel })}
<div class="col" style="left:72px;top:83px;width:${1200 - 64 - 480 - 64 - 72}px;height:464px">
  <div style="display:flex;align-items:center;gap:18px"><span class="wm" style="font-size:34px">Sandlab<i></i></span><span class="mono" style="font-size:22px;color:${C.ink2}">Learn · ${mins} min read</span></div>
  <h1 data-fit="4" data-min="38" style="margin-top:40px;font-size:60px;line-height:1.08;letter-spacing:-.025em;font-weight:700">${esc(title)}</h1>
  <p class="mono" style="margin-top:auto;font-size:22px;color:${C.emberText};letter-spacing:.04em;text-transform:none">sandlab.app/learn</p>
</div>`)
  return { html, alt: `${title}: ${fig.alt}` }
}

// ── 실엔진 장면 캡처(--hero) ──
async function captureHero() {
  const { launch } = await import('../qa/lib/deps.mjs')
  const { serve } = await import('../qa/lib/server.mjs')
  const grid = heroGrid() as Uint8Array
  const cells = new Uint32Array(GW * GH)
  for (let i = 0; i < cells.length; i++) cells[i] = grid[i]
  const hash = '#g=' + (await encodeScene(cells, GW, GH))
  const srv = await serve(join(ROOT, 'out'), 0, { api: 'off' }) // /api는 404 — prod에 아무 요청도 하지 않는다
  const browser = await launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 })
    await ctx.route('**/api/**', (r: { fulfill: (o: object) => unknown }) => r.fulfill({ status: 404, body: '{}' }))
    const p = await ctx.newPage()
    await p.addInitScript(() => localStorage.setItem('sl.pourdemo.v1', '1')) // 첫 방문 붓기 데모 끔
    await p.goto(srv.base + '/' + hash)
    await p.waitForSelector('.sl-well[data-ready]', { timeout: 60_000 })
    // 캔버스 백버퍼(1200×600)를 CSS 1200px로 → 스크린샷 1칸 = 1픽셀
    await p.addStyleTag({ content: '.sl-well > :not(canvas){visibility:hidden !important} .sl-well{width:1200px!important;max-width:none!important;margin:0!important} .sl-well-canvas{width:1200px!important;height:600px!important;max-width:none!important}' })
    await p.waitForTimeout(Number(opt('--ms') ?? 900)) // 용암 폭포가 불티로 흩어지고 호수에 빛나는 더미가 생기는 때
    const shot = await p.locator('canvas.sl-well-canvas').screenshot()
    await sharp(shot).extract({ left: CROP.x, top: CROP.y, width: CROP.w, height: CROP.h }).png({ compressionLevel: 9 }).toFile(HERO)
    console.log(`hero ${CROP.w}×${CROP.h} → ${HERO}`)
  } finally {
    await browser.close()
    srv.close()
  }
}

// ── 렌더 ──
async function main() {
  if (argv.includes('--hero')) await captureHero()
  const only = opt('--only')?.split(',') ?? null
  const outRoot = opt('--out') ? resolve(opt('--out') as string) : join(ROOT, 'public')
  const writeManifest = !only && !opt('--out')

  type Job = { key: string; file: string; path: string | null; make: () => Promise<{ html: string; alt: string }> }
  const jobs: Job[] = [{ key: 'default', file: 'og.png', path: null, make: async () => ({ html: defaultCard(), alt: '' }) }]
  for (const l of ordered(LEVELS)) {
    if (BLIND.has(l.id)) continue
    jobs.push({ key: `play/${l.id}`, file: `og/play/${l.id}.png`, path: `/play/${l.id}`, make: async () => levelCard(l) })
  }
  for (const g of GUIDES) {
    if (BLIND.has(g.id) || !LEVELS.some((l) => l.id === g.id)) continue
    jobs.push({ key: `guide/${g.id}`, file: `og/guide/${g.id}.png`, path: `/play/${g.id}/guide`, make: async () => guideCard(g.id) as { html: string; alt: string } })
  }
  for (const a of ARTICLES) jobs.push({ key: `learn/${a.slug}`, file: `og/learn/${a.slug}.png`, path: `/learn/${a.slug}`, make: () => learnCard(a) })

  const todo = only ? jobs.filter((j) => only.includes(j.key)) : jobs
  if (writeManifest) rmSync(join(outRoot, 'og'), { recursive: true, force: true }) // 사라진 판·글의 낡은 카드가 남지 않게
  const { launch } = await import('../qa/lib/deps.mjs')
  const browser = await launch()
  const manifest: Record<string, { url: string; alt: string }> = {}
  try {
    const p = await browser.newPage({ viewport: { width: CARD_W, height: CARD_H }, deviceScaleFactor: 1 })
    for (const j of todo) {
      const { html, alt } = await j.make()
      await p.setContent(html, { waitUntil: 'load' })
      await p.waitForFunction(() => (window as unknown as { __fitted?: boolean }).__fitted === true)
      const shot = await p.screenshot({ type: 'png', clip: { x: 0, y: 0, width: CARD_W, height: CARD_H } })
      // 팔레트 PNG(256색, 디더) — 평면 Bone·정수 배율 픽셀이라 원본과 눈으로 구별이 안 되고 크기는 1/3쯤
      const buf: Buffer = await sharp(shot).png({ palette: true, colours: 256, dither: 0.6, effort: 10, compressionLevel: 9 }).toBuffer()
      if (buf.length > BUDGET) throw new Error(`${j.key}: ${buf.length}B > ${BUDGET}B`)
      const dest = join(outRoot, j.file)
      mkdirSync(dirname(dest), { recursive: true })
      writeFileSync(dest, buf)
      if (j.path) manifest[j.path] = { url: `/${j.file}`, alt }
      console.log(`${j.key.padEnd(40)} ${(buf.length / 1024).toFixed(0).padStart(4)}KB`)
    }
  } finally {
    await browser.close()
  }
  if (writeManifest) {
    writeFileSync(join(ROOT, 'src/lib/og-cards.json'), JSON.stringify(manifest, null, 1) + '\n')
    console.log(`manifest ${Object.keys(manifest).length}쪽 → src/lib/og-cards.json`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
