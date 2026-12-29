import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { ELEMENTS, EMBLEM_PATHS } from '@/lib/sandlab-v30/elements'
import { PUZZLES } from '@/lib/sandlab-v30/engine'
import { SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/puzzles')

const PUZZLES_LD = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'Sandlab 3.0 Daily Story Puzzles — Engineering Commentary & Spoiler-Free Hints',
  url: `${SITE}/puzzles`,
  datePublished: '2026-12-29',
  dateModified: '2026-12-29',
  author: { '@type': 'Person', name: 'Piousangel' },
  publisher: { '@type': 'Organization', name: 'Sandlab', url: SITE },
  description:
    'Designer engineering commentary, physical failure modes, and progressive spoiler-free hints for all five Sandlab 3.0 Daily Alchemy Story challenges.',
}

const PUZZLES_FAQ_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Why is the All 44 skeleton key disabled during Daily Alchemy Stories?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Each Daily Story restricts your walnut workbench to a carefully tuned kit of vials so the physical puzzle teaches a real emergent mechanism—such as boiling water through a conductive metal kettle instead of painting steam directly, or reflecting a laser through a sealed skylight.',
      },
    },
    {
      '@type': 'Question',
      name: 'How are Alchemist Stars calculated when clearing a Daily Story?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Clearing a story within 25 seconds awards 3 Alchemist Stars, under 55 seconds awards 2 Stars, and any clean completion awards 1 Star. Stars are saved locally in your browser and can be rendered onto a 1200x675 parchment Trophy PNG.',
      },
    },
  ],
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Daily Puzzles', path: '/puzzles' }])

function EmblemChip({ id }: { id: number }) {
  return (
    <span className="v30-emblem-chip" aria-hidden="true">
      <svg
        width={18}
        height={18}
        viewBox="0 0 24 24"
        fill="none"
        dangerouslySetInnerHTML={{ __html: EMBLEM_PATHS[id] ?? '' }}
      />
    </span>
  )
}

interface PuzzleCommentary {
  readonly slug: string
  readonly shortTitle: string
  readonly objective: string
  readonly designLesson: string
  readonly failureMode: string
  readonly hints: readonly [string, string, string]
}

const STORY_COMMENTARY: readonly PuzzleCommentary[] = [
  {
    slug: 'story-1-glass-crossing',
    shortTitle: 'The Glass Crossing',
    objective:
      'Deliver continuous electrical current across the magma chasm to charge the right-hand Lamp temple to 100% while keeping at least 95% of the pre-built Glass bridge intact.',
    designLesson:
      'The Glass Crossing introduces thermal stress and sustained power delivery in Sandlab 3.0. Notice that the fragile Glass bridge is already constructed across the chasm—Glass is intentionally NOT in your workbench kit (which gives you Wire, Metal, Water, Obsidian, Stone, and Powder), so you cannot simply patch over broken glass. Because the temple beacon requires at least 180 consecutive powered ticks to reach full charge, your engineering must stabilize the volcanic heat rising beneath the span before—or right as—you energize the circuit with Wire or conductive Metal.',
    failureMode:
      'Radiant thermal convection and leaping embers rise continuously from the open magma pool directly beneath the pre-built Glass bridge. Unshielded Glass accumulates heat damage every few ticks; once bridge integrity drops below 95%, the experiment collapses immediately—even if the lamp is nearly charged.',
    hints: [
      'Watch the left gauge carefully: the pre-built Glass bridge cracks because hot convection currents and embers rise vertically out of the exposed magma pit directly beneath it.',
      'Your kit includes Water, Obsidian, and Stone. Quenching the magma surface with Water hardens the top crust into blast-proof Obsidian and blocks rising flames, or you can cap the basin directly with a solid Obsidian or Stone thermal baffle.',
      'First quench or cap the magma surface under the span so no embers strike the existing Glass bridge, then route an unbroken Wire or Metal line from the left Battery bastion across the bridge to the right Lamp temple.',
    ],
  },
  {
    slug: 'story-2-dry-sanctuary',
    shortTitle: 'The Dry Sanctuary',
    objective:
      'Grow at least 12 blooming Flowers across the elevated stone aqueduct terrace using the atmospheric weather cycle.',
    designLesson:
      'The Dry Sanctuary demonstrates closed-loop atmospheric emergence without allowing a cheap Steam-brush shortcut. Your four-vial kit (Fire, Water, Seed, and Soil) deliberately omits Steam. Below the terraced aqueduct sits a conductive Metal kettle resting above a volcanic firebox: the puzzle asks you to harness indirect heat conduction, rising vapor, cloud formation, and rainfall to hydrate the high stone garden.',
    failureMode:
      'Trying to splash Water directly onto the high vines or dropping Seeds without sustained moisture fails to bloom enough blossoms because the upper terrace lacks the continuous Rain shower that converts Vines into colorful Flowers at scale.',
    hints: [
      'Inspect the lower chamber beneath the stone aqueduct: a Metal boiler sits above a magma hearth. Metal conducts heat upward into any liquid resting on top of it.',
      'Keep the Metal kettle generously supplied with Water and stoke the underside with Fire if vapor slows down. Rising Steam floats up above the terrace, condenses into Clouds, and falls back down as Rain directly over the vines.',
      'Feed a steady flow of Water into the heated Metal kettle so multiple Clouds drift over the upper aqueduct, and plant a few extra Seeds along damp Soil pockets on the terrace so the falling Rain blooms well past 12 Flowers.',
    ],
  },
  {
    slug: 'story-3-acid-vault',
    shortTitle: 'The Acid Vault',
    objective:
      'Energize all three vaulted Lamp chambers simultaneously and hold steady power across the corrosive acid cascade.',
    designLesson:
      'The Acid Vault pairs Sandlab 3.0’s source-rooted BFS electrical solver with selective material chemistry. An overhead obsidian gargoyle continuously drips bright green Acid straight across the central corridor separating your Battery generator from the three Lamps. Your six-vial kit (Wire, Metal, Gold, Glass, Obsidian, and Salt) lets you compare vulnerable base conductors against corrosion-proof engineering strategies: structural deflection, chemical neutralization, or noble metallurgy.',
    failureMode:
      'Both bare copper Wire and base Metal dissolve rapidly on contact with dripping Acid. The instant even a single pixel of Wire or Metal corrodes through, the source-rooted BFS solver cuts power cleanly to every downstream Lamp—forcing you to protect the corridor or bridge the hazard with Gold rather than spamming replacement wire.',
    hints: [
      'Three solids in your kit resist Acid completely: Glass, Obsidian, and Gold. Bare Wire and base Metal do not.',
      'Build a sloped roof canopy of Glass or Obsidian above your circuit to funnel dripping Acid harmlessly into the floor drain, or sprinkle Salt into pooled Acid to neutralize it into harmless Water.',
      'For the cleanest, fastest 3-star build, roof the acid spout with an angled Obsidian or Glass deflector—or bridge the wet hazard zone itself with corrosion-proof Gold—then link Wire cleanly from the Battery to all three Lamps.',
    ],
  },
  {
    slug: 'story-4-sun-mirror',
    shortTitle: 'The Sun Mirror',
    objective:
      'Guide the horizontal coherent Laser beam over the central stone monolith and down through the sealed Glass skylight to detonate the vaulted Gunpowder chamber.',
    designLesson:
      'The Sun Mirror highlights Sandlab 3.0’s optical raytracer and anti-cheat architecture. The target Gunpowder chamber is enclosed inside a protected vault zone that explicitly rejects direct brush strokes—preventing players from smuggling ignition inside the room. Your five-vial kit (Prism, Gold, Metal, Glass, and Stone) asks you to treat light as a physical tool, combining Prism splitting with crisp 45-degree Gold or Metal reflectors.',
    failureMode:
      'Drawing flat horizontal or vertical walls of Gold or Metal simply reflects the beam straight back into the emitter, while placing opaque Stone directly over the skylight blocks the beam from entering the glass roof. To win, the ray must bounce or refract at least once and pass cleanly through transparent Glass.',
    hints: [
      'Remember that Glass is completely transparent to Laser rays, whereas both Gold and Metal reflect beams cleanly at 90 degrees when drawn as a 45-degree diagonal mirror ("/" or "\\").',
      'Watch the path of the horizontal pink Laser emerging from the left emitter: place a 45-degree "/" Gold or Metal mirror—or a Prism—in front of the monolith to steer light upward over the stone barrier, then catch it above the skylight.',
      'Use two clean 45-degree Gold or Metal mirrors—one sloped "/" to deflect the beam straight up over the monolith, and a second sloped "\\" directly above the Glass skylight to aim the ray straight down onto the Gunpowder fuse.',
    ],
  },
  {
    slug: 'story-5-magma-dam',
    shortTitle: 'The Magma Dam',
    objective:
      'Contain the erupting volcanic chute before molten Lava reaches the sanctuary meadow and preserve at least 10 living Flowers for four consecutive seconds.',
    designLesson:
      'The Magma Dam is a real-time thermal containment test. Unlike puzzle stages that wait patiently for your first move, Lava begins flowing down the angled volcanic aqueduct immediately at tick zero. Your six-vial kit (Cryo, Water, Ice, Stone, Obsidian, and Sand) rewards decisive first-second stabilization using supercooled Cryo coolant, Ice blocks, Water quenching, or rapid Obsidian and Stone dam construction.',
    failureMode:
      'Building a thin single-pixel Stone wall or loose Sand mound too close to the meadow lets radiant heat ignite nearby foliage or allows Lava to vitrify Sand and melt through thin seams. Leaving any gap along the chute floor lets heavy molten magma undercut your dam and sweep through the flowers.',
    hints: [
      'Act immediately on the upper chute before molten Lava builds speed down the ramp—do not wait until it reaches the edge of the flower meadow.',
      'Cryo coolant, Water, and Ice all quench Lava directly into blast-proof, heat-blocking Obsidian on contact, turning the magma’s own mass into a permanent plug inside the spillway.',
      'Drop a thick Obsidian dam across the narrow neck of the volcanic chute and douse the oncoming magma head with Cryo, Water, or Ice to freeze the flow solid; once the chute is sealed, hold steady for four seconds to lock in 3 stars.',
    ],
  },
] as const

export default function PuzzlesPage() {
  return (
    <ContentShell>
      <JsonLd data={PUZZLES_LD} />
      <JsonLd data={PUZZLES_FAQ_LD} />
      <JsonLd data={CRUMBS_LD} />

      <div className="v30-quick-links">
        <a href="/daily">Play 5 Daily Stories</a>
        <a href="/">Terrarium</a>
        <Link href="/recipes">44 Recipes</Link>
        <Link href="/guide">Field Guide</Link>
      </div>

      <h1>5 Daily Alchemy Story Puzzles: Engineering Notes &amp; Hints</h1>
      <p>
        Sandlab 3.0 includes five handcrafted <strong>Daily Alchemy Stories</strong> playable directly at{' '}
        <a href="/daily">/daily</a>. Rather than abstract logic puzzles with artificial one-pixel tricks, every story
        isolates a genuine emergent behavior of the cellular-automata physics engine—thermal convection, indirect metal
        kettle boiling, corrosive acid chemistry, coherent laser reflection, and real-time magma containment.
      </p>
      <p>
        Every workbench kit shown below is generated directly from the live simulation specification (
        <code>PUZZLES[i].allowed</code>), guaranteeing 100% parity with what sits on your walnut shelf. Each breakdown
        explains the engineering lesson behind the contraption, the exact physical failure mode to watch for, and three
        progressive spoiler-free hints folded inside expandable drawers so you can take just the nudge you need.
      </p>

      {PUZZLES.map((spec, idx) => {
        const story = STORY_COMMENTARY[idx]
        if (!story) return null
        return (
          <section key={story.slug} id={story.slug} data-puzzle-id={spec.id}>
            <h2>
              Story {spec.roman}: {story.shortTitle}
            </h2>
            <div className="v30-kit-row" data-puzzle-kit={spec.id} aria-label={`Allowed workbench kit for ${story.shortTitle}`}>
              {spec.allowed.map((elId) => {
                const el = ELEMENTS[elId]
                if (!el) return null
                return (
                  <span key={elId} className="v30-kit-pill" data-kit-el={elId}>
                    <EmblemChip id={elId} />
                    <span>{el.name}</span>
                  </span>
                )
              })}
            </div>
            <p>
              <strong>Objective:</strong> {story.objective}
            </p>
            <p>
              <strong>Design Commentary:</strong> {story.designLesson}
            </p>
            <p>
              <strong>Physical Failure Mode:</strong> {story.failureMode}
            </p>

            <details className="sl-cs-hint">
              <summary>Hint 1 — Observe the Physics</summary>
              <p>{story.hints[0]}</p>
            </details>
            <details className="sl-cs-hint">
              <summary>Hint 2 — Engineering Approach</summary>
              <p>{story.hints[1]}</p>
            </details>
            <details className="sl-cs-hint">
              <summary>Hint 3 — Full Contraption Plan</summary>
              <p>{story.hints[2]}</p>
            </details>
          </section>
        )
      })}

      <h2>Anti-Cheat Verification &amp; Star Timing</h2>
      <p>
        Every Daily Story runs with strict simulation integrity verified by automated tests: the non-mutating All 44
        sandbox key is locked while a Daily run is active, sealed puzzle vaults reject direct brush strokes, and live
        victory gauges verify sustained physical stability (such as holding 180 consecutive ticks of lamp power or four
        full seconds of meadow survival). Clearing a story under 25 seconds earns three Alchemist Stars, under 55
        seconds earns two Stars, and every completed run can be captured immediately as a 1200×675 Parchment Trophy PNG
        or shared via a visitor-safe RLE Contraption Seed URL.
      </p>

      <p className="sl-cs-cta-row">
        <a href="/daily" className="sl-cs-cta">
          Launch Daily Alchemy Stories
        </a>
      </p>

      <h2>More Sandlab 3.0 Guides</h2>
      <ul>
        <li>
          <Link href="/recipes">44-Element Alchemy Reaction &amp; Emergence Compendium</Link> — inspect every chemical,
          optical, and thermal reaction formula.
        </li>
        <li>
          <Link href="/guide">Sandlab 3.0 Field Guide</Link> — complete workbench controls, hotkeys, and 44-specimen
          ledger.
        </li>
        <li>
          <Link href="/gallery">Living Dioramas &amp; Contraptions Showcase</Link> — open curated scenes directly on
          the glass terrarium.
        </li>
        <li>
          <Link href="/changelog">Studio Changelog &amp; Stewardship Log</Link> — how these five Daily Stories and
          anti-cheat checks evolved.
        </li>
        <li>
          <Link href="/learn">Physics Simulation Articles</Link> · <Link href="/materials">Materials Reference</Link> ·{' '}
          <Link href="/about">About Sandlab</Link>
        </li>
      </ul>
    </ContentShell>
  )
}
