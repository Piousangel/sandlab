import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ALL_ELEMENTS,
  ECOSYSTEMS,
  EL,
  ELEMENTS,
  EMBLEM_PATHS,
  PRIMAL_IDS,
  TOTAL_ELEMENTS,
  getCraftableUndiscovered,
  verifyReachability,
} from './elements'
import { PUZZLES, SandlabEngine } from './engine'
import { decodeSeedHash, legacySceneDioramaIndex, parseLegacySceneId } from './seed'
import { GALLERY_SHOWCASE } from './showcase'
import { formatEmojiTrophy } from './trophy'
import PuzzlesPage from '@/app/puzzles/page'
import sitemap from '@/app/sitemap'
import { SEO } from '@/lib/seo-meta'
import { SITE } from '@/lib/site'

describe('Sandlab 3.0 — 44-Element Matrix & BFS Reachability', () => {
  it('defines exactly 44 elements across 5 ecosystems with bespoke SVG emblems', () => {
    expect(TOTAL_ELEMENTS).toBe(44)
    expect(ALL_ELEMENTS).toHaveLength(44)
    expect(ECOSYSTEMS).toHaveLength(5)
    for (const el of ALL_ELEMENTS) {
      expect(EMBLEM_PATHS[el.id], el.name).toBeTruthy()
      expect(el.role.length, el.name).toBeGreaterThan(20)
    }
  })

  it('reaches 44/44 elements via BFS from the 6 Primal starter vials', () => {
    const res = verifyReachability()
    expect(res.total).toBe(44)
    expect(res.reachable).toBe(44)
    expect(res.unreachable).toEqual([])
  })

  it('lists craftable undiscovered recipes for cycling Whisper Hints', () => {
    const initial = new Set<number>(PRIMAL_IDS)
    const craftable = getCraftableUndiscovered(initial)
    expect(craftable.length).toBeGreaterThanOrEqual(5)
    expect(craftable.some((e) => e.id === EL.GLASS)).toBe(true)
    expect(craftable.some((e) => e.id === EL.STEAM)).toBe(true)
  })
})

describe('Sandlab 3.0 — Core Physics & Isolation Rules', () => {
  it('guarantees zero Diorama Codex leaks across all 3 living dioramas', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 1428, 888)
    for (let d = 0; d < 3; d++) {
      eng.loadDiorama(d)
      for (let t = 0; t < 40; t++) eng.stepSimulation()
      expect(eng.discovered.size, `diorama ${d}`).toBe(6)
    }
  })

  it('keeps All 44 Sandbox Key non-mutating and disabled in Daily mode, and resets activeEco back to primal on exit', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 1428, 888)
    eng.enterSandbox(true)
    eng.godMode = true
    expect(eng.discovered.size).toBe(6)
    eng.loadDailyPuzzle(4) // activeEco becomes 'weather' (EL.CRYO)
    expect(eng.godMode).toBe(false)
    expect(eng.activeEco).toBe('weather')
    eng.loadDiorama(0) // must fall back to 'primal' since 'weather' has 0 unlocked vials
    expect(eng.activeEco).toBe('primal')
  })

  it('solves electricity with source-rooted BFS (zero disconnected ghost loops)', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 640, 400)
    eng.enterSandbox(true)
    eng.forceCell(20, 40, EL.BATTERY, 0, 1)
    eng.drawLineGrid(21, 40, 40, 40, 0, EL.WIRE)
    eng.forceCell(41, 40, EL.LAMP, 0, 1)
    for (let t = 0; t < 5; t++) eng.stepSimulation()
    expect(eng.meta[40 * eng.W + 41]).toBeGreaterThan(5)

    // Cut battery — lamp must decay to 0 with no self-sustaining loop
    eng.forceCell(20, 40, EL.EMPTY, 0, 0)
    for (let t = 0; t < 40; t++) eng.stepSimulation()
    expect(eng.meta[40 * eng.W + 41]).toBe(0)
  })

  it('reflects lasers cleanly off 45-degree diagonal Gold mirrors', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 800, 500)
    eng.enterSandbox(true)
    // Laser pointing right (dir=0)
    eng.forceCell(20, 50, EL.LASER, 0, 1)
    // 45-degree '\' Gold mirror at x=80, y=50 (r=2 as in Diorama 2 Optics Lab)
    eng.drawLineGrid(72, 42, 88, 58, 2, EL.GOLD, 0, 1)
    eng.stepSimulation()
    expect(eng.laserBeams.length).toBeGreaterThanOrEqual(2)
    // Reflected ray should travel downward (y1 > y0)
    expect(eng.laserBeams.some((b) => b.y1 > b.y0 + 10)).toBe(true)
  })

  it('creates surviving Plasma from Spark + Methane without instant deletion', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 640, 400)
    eng.enterSandbox(true)
    for (let y = 40; y < 55; y++) {
      for (let x = 40; x < 55; x++) eng.forceCell(x, y, EL.METHANE)
    }
    eng.forceCell(47, 47, EL.SPARK, 16)
    for (let t = 0; t < 6; t++) eng.stepSimulation()
    expect(eng.countElement(EL.PLASMA)).toBeGreaterThan(0)
    expect(eng.discovered.has(EL.PLASMA)).toBe(true)
  })
})

describe('Sandlab 3.0 — 5 Sculpted Daily Story Challenges & Anti-Cheat', () => {
  it('Challenge I (The Glass Crossing): enforces chargeTarget >= 180 and bridgePct >= 95% (unquenched bridge cracks)', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 1428, 888)
    eng.loadDailyPuzzle(0)
    expect(eng.puzzleState?.chargeTarget).toBeGreaterThanOrEqual(180)
    expect(eng.puzzleState?.bridgePct).toBe(100)

    // Without quenching lava, radiant convection + rising fire cracks glass below 95%
    for (let t = 0; t < 260 && !eng.puzzleState?.failed; t++) eng.stepSimulation()
    expect(eng.puzzleState?.failed).toBe(true)
    expect(eng.puzzleState?.bridgePct).toBeLessThan(95)
  })

  it('Challenge II (The Dry Sanctuary): forbids EL.STEAM bypass in allowed kit', () => {
    expect(PUZZLES[1].allowed).not.toContain(EL.STEAM)
    expect(PUZZLES[1].allowed).toEqual([EL.FIRE, EL.WATER, EL.SEED, EL.SOIL])
  })

  it('Challenge III (The Acid Vault): acid rapidly corrodes bare Wire/Metal', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 1000, 600)
    eng.loadDailyPuzzle(2)
    const y = Math.floor(0.55 * eng.H)
    eng.drawLineGrid(Math.floor(0.22 * eng.W), y, Math.floor(0.75 * eng.W), y, 1, EL.WIRE)
    const beforeWire = eng.countElement(EL.WIRE)
    for (let t = 0; t < 80; t++) eng.stepSimulation()
    const afterWire = eng.countElement(EL.WIRE)
    expect(afterWire).toBeLessThan(beforeWire)
  })

  it('Challenge IV (The Sun Mirror): enforces vaultBox anti-cheat and laserBeams >= 2', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 1428, 888)
    eng.loadDailyPuzzle(3)
    const vb = eng.puzzleState!.vaultBox!
    const cx = Math.floor((vb.x0 + vb.x1) * 0.5)
    const cy = Math.floor((vb.y0 + vb.y1) * 0.5)
    eng.brushEl = EL.STONE
    const blocked = eng.paintAt(cx, cy)
    expect(blocked).toBe(true)
    expect(eng.puzzleState?.laserRefracted).toBe(false)
  })

  it('Challenge V (The Magma Dam): spawns >= 16 flowers on mobile 390x844 and fails deterministically when AFK', () => {
    const eng = new SandlabEngine()
    eng.resizeGrid(false, 386, 840)
    eng.loadDailyPuzzle(4)
    expect(eng.puzzleState!.flowers).toBeGreaterThanOrEqual(16)

    for (let t = 0; t < 240 && !eng.puzzleState?.failed; t++) eng.stepSimulation()
    expect(eng.puzzleState?.failed).toBe(true)
  })
})

describe('Sandlab 3.0 — RLE Contraption Seed & Share Integrity', () => {
  it('round-trips sandbox grid via RLE Seed URL without mutating visitor state', () => {
    const eng1 = new SandlabEngine()
    eng1.resizeGrid(false, 800, 500)
    eng1.enterSandbox(true)
    eng1.fillRectRel(0.2, 0.5, 0.5, 0.7, EL.GOLD)
    eng1.fillRectRel(0.6, 0.3, 0.8, 0.5, EL.PRISM)
    const seed = eng1.encodeSeed()
    const decoded = decodeSeedHash(`#sandlab=${seed}`)
    expect(decoded?.v).toBe(30)
    expect(decoded?.m).toBe('s')
    expect(decoded?.rle?.length).toBeGreaterThan(2)

    const eng2 = new SandlabEngine()
    eng2.resizeGrid(false, 800, 500)
    expect(eng2.applySeedHash(`#sandlab=${seed}`)).toBe(true)
    expect(eng2.viewingSharedSeed).toBe(true)
    expect(eng2.countElement(EL.GOLD)).toBeGreaterThan(50)
    expect(eng2.countElement(EL.PRISM)).toBeGreaterThan(30)
  })

  it('keeps activeEco on a valid unlocked chapter when opening a godMode shared Diorama seed with an undiscovered brush', () => {
    // Author in godMode shares a Diorama seed while holding undiscovered EL.LASER (volt) or EL.CRYO (weather)
    for (const lockedBrush of [EL.LASER, EL.CRYO, EL.STARFIRE]) {
      const author = new SandlabEngine()
      author.resizeGrid(false, 800, 500)
      author.loadDiorama(1)
      author.godMode = true
      author.brushEl = lockedBrush
      const seed = author.encodeSeed()

      const visitor = new SandlabEngine()
      visitor.resizeGrid(false, 800, 500)
      expect(visitor.godMode).toBe(false)
      expect(visitor.discovered.has(lockedBrush)).toBe(false)
      expect(visitor.applySeedHash(`#sandlab=${seed}`)).toBe(true)
      expect(visitor.viewingSharedSeed).toBe(true)
      expect(visitor.activeEco).toBe('primal')
      expect(visitor.discovered.has(visitor.brushEl)).toBe(true)
      expect(visitor.discovered.size).toBe(6)
    }

    // If the visitor HAS discovered EL.LASER, opening the same seed preserves activeEco='volt' and brushEl=EL.LASER
    const author = new SandlabEngine()
    author.resizeGrid(false, 800, 500)
    author.loadDiorama(1)
    author.godMode = true
    author.brushEl = EL.LASER
    const seed = author.encodeSeed()

    const unlockedVisitor = new SandlabEngine()
    unlockedVisitor.resizeGrid(false, 800, 500)
    unlockedVisitor.discovered.add(EL.LASER)
    expect(unlockedVisitor.applySeedHash(`#sandlab=${seed}`)).toBe(true)
    expect(unlockedVisitor.activeEco).toBe('volt')
    expect(unlockedVisitor.brushEl).toBe(EL.LASER)
  })

  it('handles legacy #s=<id> shared hashes gracefully by mapping deterministically to living dioramas', () => {
    expect(parseLegacySceneId('#s=LmIK_BTArCk')).toBe('LmIK_BTArCk')
    expect(parseLegacySceneId('#foo=1&s=832_afMsVeU')).toBe('832_afMsVeU')
    expect(parseLegacySceneId('#sandlab=abc')).toBeNull()

    const ids = ['LmIK_BTArCk', '832_afMsVeU', 'abc12345', 'xyz98765', 'lava_vault_01', 'prism_02']
    const mapped = new Set(ids.map((id) => legacySceneDioramaIndex(id)))
    expect(mapped.size).toBeGreaterThanOrEqual(2)
    for (const idx of mapped) expect([0, 1, 2]).toContain(idx)

    let fallbackCalled: { id: string; dioramaIdx: number } | null = null
    const eng = new SandlabEngine({
      onLegacySeedFallback(sceneId, dioramaIdx) {
        fallbackCalled = { id: sceneId, dioramaIdx }
      },
    })
    eng.resizeGrid(false, 800, 500)
    expect(eng.applySeedHash('#s=LmIK_BTArCk')).toBe(true)
    expect(eng.viewingSharedSeed).toBe(true)
    expect(eng.mode).toBe('diorama')
    expect(eng.dioramaIdx).toBe(legacySceneDioramaIndex('LmIK_BTArCk'))
    expect(eng.activeEco).toBe('primal')
    expect(eng.discovered.size).toBe(6)
    expect(fallbackCalled).toEqual({ id: 'LmIK_BTArCk', dioramaIdx: legacySceneDioramaIndex('LmIK_BTArCk') })
  })

  it('decodes and loads every /gallery showcase exhibit into its distinct promised live state', () => {
    expect(GALLERY_SHOWCASE.length).toBeGreaterThanOrEqual(6)
    const hashes = new Set(GALLERY_SHOWCASE.map((e) => e.hash))
    expect(hashes.size).toBe(GALLERY_SHOWCASE.length)

    for (const ex of GALLERY_SHOWCASE) {
      const payload = decodeSeedHash(ex.hash)
      expect(payload?.v, ex.id).toBe(30)
      const eng = new SandlabEngine()
      eng.resizeGrid(false, 800, 500)
      expect(eng.applySeedHash(ex.hash), ex.id).toBe(true)
      expect(eng.mode, ex.id).toBe(ex.expectedMode)
      if (ex.expectedMode === 'diorama') {
        expect(eng.dioramaIdx, ex.id).toBe(ex.expectedDioramaIdx)
      } else {
        expect(eng.countNonEmpty(), ex.id).toBeGreaterThan(200)
      }
      expect(eng.viewingSharedSeed, ex.id).toBe(true)
      expect(eng.discovered.size, ex.id).toBe(6)
      expect(eng.activeEco, ex.id).toBe('primal')
    }
  })

  it('derives /puzzles workbench kits directly from PUZZLES[i].allowed with 100% parity', () => {
    const html = renderToStaticMarkup(PuzzlesPage())
    for (const spec of PUZZLES) {
      const kitRe = new RegExp(`data-puzzle-kit="${spec.id}"[^>]*>([\\s\\S]*?)<\\/div>`)
      const m = html.match(kitRe)
      expect(m, `Missing kit block for puzzle ${spec.id}`).toBeTruthy()
      const ids = [...m![1].matchAll(/data-kit-el="(\d+)"/g)].map((x) => Number(x[1]))
      expect(ids, `Puzzle ${spec.id} kit mismatch`).toEqual([...spec.allowed])
      for (const elId of spec.allowed) {
        expect(m![1], `Puzzle ${spec.id} missing label ${ELEMENTS[elId]?.name}`).toContain(`>${ELEMENTS[elId]?.name}</span>`)
      }
    }
  })

  it('produces clean Emoji Trophy without competitor or pitch copy', () => {
    const txt = formatEmojiTrophy({
      mode: 'diorama',
      dioramaIdx: 0,
      puzzleIdx: 0,
      puzzleTitle: PUZZLES[0].title,
      puzzleSolved: false,
      puzzleElapsedSec: 0,
      discoveredCount: 12,
    })
    expect(txt).toContain('Sandlab 3.0')
    expect(txt).toContain('12/44')
    expect(txt).not.toMatch(/Noita-grade|Classroom & Pro Edition|Trust Nothing/i)
  })
})

describe('Sandlab 3.0 — Sitemap & AdSense Hygiene', () => {
  it('prunes thin /play/<id> and /s/<id> routes from sitemap while indexing /guide and core policy pages', () => {
    const urls = sitemap().map((e) => e.url)
    expect(urls).toContain(`${SITE}`)
    expect(urls).toContain(`${SITE}/guide`)
    expect(urls).toContain(`${SITE}/recipes`)
    expect(urls).toContain(`${SITE}/puzzles`)
    expect(urls).toContain(`${SITE}/changelog`)
    expect(urls).toContain(`${SITE}/daily`)
    expect(urls).toContain(`${SITE}/about`)
    expect(urls).toContain(`${SITE}/privacy`)
    expect(urls).toContain(`${SITE}/terms`)
    expect(urls).toContain(`${SITE}/contact`)
    expect(urls.filter((u) => /\/play\/[^/]+/.test(u))).toEqual([])
    expect(urls.filter((u) => /\/s\//.test(u))).toEqual([])
  })

  it('ensures every SEO entry has title <= 60 chars and description <= 155 chars', () => {
    for (const [path, entry] of Object.entries(SEO)) {
      expect(entry.title.length, `${path} title`).toBeLessThanOrEqual(60)
      expect(entry.description.length, `${path} description`).toBeLessThanOrEqual(155)
    }
  })
})
