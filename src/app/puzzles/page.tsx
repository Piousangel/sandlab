import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { EL, ELEMENTS, EMBLEM_PATHS } from '@/lib/sandlab-v30/elements'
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
  readonly id: string
  readonly roman: string
  readonly title: string
  readonly kit: readonly number[]
  readonly objective: string
  readonly designLesson: string
  readonly failureMode: string
  readonly hints: readonly [string, string, string]
}

const DAILY_STORIES: readonly PuzzleCommentary[] = [
  {
    id: 'story-1-glass-crossing',
    roman: 'I',
    title: 'The Glass Crossing',
    kit: [EL.WIRE, EL.WATER, EL.OBSIDIAN, EL.GLASS],
    objective: 'Deliver continuous electrical current across the magma chasm to charge the right-hand Lamp temple to 100% while keeping at least 95% of the delicate Glass bridge intact.',
    designLesson:
      'The Glass Crossing introduces thermal stress and sustained power delivery in Sandlab 3.0. Players often assume a thin copper Wire laid straight over the glass span will win immediately, only to watch the bridge fracture halfway through charging. Because the temple beacon requires at least 180 consecutive powered ticks to reach full charge, your engineering must stabilize the thermal environment beneath the bridge before—or right as—you energize the circuit.',
    failureMode:
      'Radiant thermal convection and leaping embers rise continuously from the open magma pool below the glass span. Unshielded Glass accumulates heat damage every few ticks; once bridge integrity drops below 95%, the experiment collapses immediately—even if the lamp is nearly charged.',
    hints: [
      'Watch the left gauge carefully: the bridge cracks because hot convection currents rise vertically out of the exposed magma pit directly beneath the Glass.',
      'You have both Water and Obsidian in your kit. Quenching the magma surface with Water hardens the top crust into blast-proof Obsidian and blocks rising flames, or you can cap the basin directly with a solid Obsidian thermal baffle.',
      'First neutralize or cap the entire magma surface under the span so no embers strike the glass, then draw an unbroken Wire line connecting the left Battery bastion across the bridge to the right Lamp temple.',
    ],
  },
  {
    id: 'story-2-dry-sanctuary',
    roman: 'II',
    title: 'The Dry Sanctuary',
    kit: [EL.FIRE, EL.WATER, EL.SEED, EL.SOIL],
    objective: 'Grow at least 12 blooming Flowers across the elevated stone aqueduct terrace using the atmospheric weather cycle.',
    designLesson:
      'The Dry Sanctuary demonstrates closed-loop atmospheric emergence without allowing a cheap Steam-brush shortcut. Notice that Steam is deliberately omitted from your workbench kit. Below the terraced aqueduct sits a conductive Metal kettle resting above a volcanic firebox: the puzzle asks you to harness indirect heat conduction, rising vapor, cloud formation, and rainfall to hydrate the high stone garden.',
    failureMode:
      'Trying to paint Water directly onto the high vines or dropping Seeds without moisture fails to sustain enough blossoms because the upper terrace dries out quickly and lacks the Rain trigger that converts Vines into colorful Flowers at scale.',
    hints: [
      'Inspect the lower chamber beneath the stone aqueduct: a Metal boiler sits above a magma hearth. Metal conducts heat upward into any liquid resting on top of it.',
      'Keep the Metal kettle generously supplied with Water and stoke the underside with Fire if vapor slows down. Rising Steam floats up above the terrace, condenses into Clouds, and falls back down as Rain directly over the vines.',
      'Feed a steady flow of Water into the heated Metal kettle so multiple Clouds drift over the upper aqueduct, and plant a few extra Seeds along damp Soil pockets on the terrace so the falling Rain blooms well past 12 Flowers.',
    ],
  },
  {
    id: 'story-3-acid-vault',
    roman: 'III',
    title: 'The Acid Vault',
    kit: [EL.WIRE, EL.GLASS, EL.OBSIDIAN, EL.SALT, EL.GOLD],
    objective: 'Energize all three vaulted Lamp chambers simultaneously and hold steady power across the corrosive acid cascade.',
    designLesson:
      'The Acid Vault pairs Sandlab 3.0’s source-rooted BFS electrical solver with selective material chemistry. An overhead obsidian gargoyle continuously drips bright green Acid straight across the central corridor separating your Battery generator from the three Lamps. Every material in your kit represents a distinct engineering strategy: structural deflection, chemical neutralization, or noble metallurgy.',
    failureMode:
      'Bare copper Wire and base Metal dissolve rapidly on contact with dripping Acid. The instant even a single pixel of Wire corrodes through, the source-rooted BFS solver cuts power cleanly to every downstream Lamp—forcing you to protect the corridor rather than spamming replacement wire.',
    hints: [
      'Three elements in your kit resist Acid completely: Glass, Obsidian, and Gold. Bare copper Wire does not.',
      'Build a sloped roof canopy of Glass or Obsidian above your circuit to funnel dripping Acid harmlessly into the floor drain, or sprinkle Salt into pooled Acid to neutralize it into harmless Water.',
      'For the cleanest, fastest 3-star build, roof the acid spout with an angled Obsidian or Glass deflector—or bridge the wet hazard zone itself with corrosion-proof Gold—then link Wire cleanly from the Battery to all three Lamps.',
    ],
  },
  {
    id: 'story-4-sun-mirror',
    roman: 'IV',
    title: 'The Sun Mirror',
    kit: [EL.PRISM, EL.GOLD, EL.GLASS, EL.STONE],
    objective: 'Guide the horizontal coherent Laser beam over the central stone monolith and down through the sealed Glass skylight to detonate the vaulted Gunpowder chamber.',
    designLesson:
      'The Sun Mirror highlights Sandlab 3.0’s optical raytracer and anti-cheat architecture. The target Gunpowder chamber is enclosed inside a protected vault zone that explicitly rejects direct brush strokes—preventing players from smuggling ignition inside the room. You must treat light as a physical tool, combining Prism splitting or crisp 45-degree Gold reflectors.',
    failureMode:
      'Drawing horizontal or vertical walls of Gold simply reflects the beam straight back into the emitter, while placing opaque Stone or Gold directly over the skylight blocks the beam from entering the glass roof. To win, the ray must bounce or refract at least once and pass cleanly through transparent Glass.',
    hints: [
      'Remember that Glass is completely transparent to Laser rays, whereas Gold reflects beams cleanly at 90 degrees when drawn as a 45-degree diagonal mirror ("/" or "\\").',
      'Watch the path of the horizontal pink Laser emerging from the left emitter: place a 45-degree "/" Gold mirror or Prism in front of the monolith to steer light upward over the stone barrier, then catch it above the skylight.',
      'Use two clean 45-degree Gold mirrors—one sloped "/" to deflect the beam straight up over the monolith, and a second sloped "\\" directly above the Glass skylight to aim the ray straight down onto the Gunpowder fuse.',
    ],
  },
  {
    id: 'story-5-magma-dam',
    roman: 'V',
    title: 'The Magma Dam',
    kit: [EL.CRYO, EL.WATER, EL.OBSIDIAN, EL.STONE],
    objective: 'Contain the erupting volcanic chute before molten Lava reaches the sanctuary meadow and preserve at least 10 living Flowers for four consecutive seconds.',
    designLesson:
      'The Magma Dam is a real-time thermal containment test. Unlike puzzle stages that wait patiently for your first move, Lava begins flowing down the angled volcanic aqueduct immediately at tick zero. Waiting passively guarantees deterministic meadow destruction, rewarding decisive first-second stabilization using supercooled Cryo coolant or rapid Obsidian dam construction.',
    failureMode:
      'Building a thin single-pixel Stone wall too close to the meadow lets radiant heat ignite nearby foliage or allows Lava to melt through stone seams. Leaving any gap along the chute floor lets heavy molten magma undercut your dam and sweep through the flowers.',
    hints: [
      'Act immediately on the upper chute before molten Lava builds speed down the ramp—do not wait until it reaches the edge of the flower meadow.',
      'Cryo coolant and Water quench Lava directly into blast-proof, heat-blocking Obsidian on contact, turning the magma’s own mass into a permanent plug inside the spillway.',
      'Drop a thick Obsidian dam across the narrow neck of the volcanic chute and douse the oncoming magma head with Cryo or Water to freeze the flow solid; once the chute is sealed, hold steady for four seconds to lock in 3 stars.',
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
        <a href="/daily">Play Today&apos;s 5 Daily Stories</a>
        <a href="/">Open Live Terrarium</a>
        <Link href="/recipes">44-Element Recipes</Link>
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
        Each breakdown below explains the engineering lesson behind the contraption, the exact physical failure mode to
        watch for, and three progressive spoiler-free hints folded inside expandable drawers so you can take just the
        nudge you need before jumping back into the glass terrarium.
      </p>

      {DAILY_STORIES.map((story) => (
        <section key={story.id} id={story.id}>
          <h2>
            Story {story.roman}: {story.title}
          </h2>
          <div className="v30-kit-row" aria-label={`Allowed workbench kit for ${story.title}`}>
            {story.kit.map((elId) => {
              const el = ELEMENTS[elId]
              if (!el) return null
              return (
                <span key={elId} className="v30-kit-pill">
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
      ))}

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
