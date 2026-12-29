import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { ALL_ELEMENTS, ECOSYSTEMS, ELEMENTS, EMBLEM_PATHS } from '@/lib/sandlab-v30/elements'
import { SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/guide')

const GUIDE_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Sandlab 3.0 Field Guide & 44-Element Alchemy Reference',
  url: `${SITE}/guide`,
  description:
    'Complete player guide to Sandlab 3.0: the 5 emergent ecosystems, 44-element reaction ledger, 5 daily contraption strategies, and workbench controls.',
}

const FAQ_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How do you unlock all 44 elements in Sandlab 3.0?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Open the Discovery Lab with the six Primal vials (Sand, Water, Fire, Stone, Soil, and Oil). Paint pairs of elements together so they touch and react—such as Sand plus Fire to form Glass—to unlock new vials in your Alchemy Codex. Every single one of the 44 elements is reachable by chaining reactions from the six starters, or you can toggle the non-mutating 44 key for open sandbox building.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does Sandlab 3.0 require WebGPU or an account?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Sandlab 3.0 runs on a standard HTML5 2D canvas with zero installs, zero sign-ups, and zero GPU driver requirements, working smoothly on desktop and mobile browsers.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does opening someone else’s Contraption Seed URL overwrite my Alchemy Codex?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Shared RLE Seed URLs open in visitor preview mode so your localStorage Codex discoveries and daily stars remain untouched until you explicitly start your own session.',
      },
    },
  ],
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Field Guide', path: '/guide' }])

export default function GuidePage() {
  return (
    <ContentShell>
      <JsonLd data={GUIDE_LD} />
      <JsonLd data={FAQ_LD} />
      <JsonLd data={CRUMBS_LD} />

      <div className="v30-quick-links">
        <a href="/">Open the live Terrarium</a>
        <a href="/daily">Play Today&apos;s 5 Daily Stories</a>
        <Link href="/recipes">44-Element Recipes</Link>
        <Link href="/puzzles">Daily Puzzle Hints</Link>
        <Link href="/changelog">Changelog</Link>
      </div>

      <h1>Sandlab 3.0 Field Guide &amp; 44-Element Alchemy Ledger</h1>
      <p>
        Welcome to the complete player reference for <strong>Sandlab 3.0: The Alchemist&apos;s Glass Terrarium</strong>.
        Inside the brass frame sits a living cellular-automata simulation where every square pixel follows local
        physical rules—gravity, fluid pressure, heat convection, evaporation, botanical growth, electrical conduction,
        laser refraction, and chemical corrosion. Nothing is pre-scripted: a volcano boils lake water into rising steam,
        steam condenses into rain clouds, rain awakens dormant vines into blossoms, and blossoms draw bioluminescent
        fireflies through the glass.
      </p>
      <p>
        Whether you are starting from the six Primal vials in the Discovery Lab, experimenting with the three living
        dioramas, or engineering reliable solutions for the five daily contraption stories, this guide documents how
        every ecosystem interacts, lists all 44 specimens with their recipes, and explains the studio tools and
        shortcuts. For deeper dives into the underlying algorithms and legacy simulation notes, explore our{' '}
        <Link href="/learn">Physics Simulation Articles</Link> and the{' '}
        <Link href="/materials">Materials Reference</Link>.
      </p>

      <h2>How the Five Emergent Ecosystems Work</h2>
      <p>
        Sandlab 3.0 organizes its 44 physical specimens into five interconnected chapters. In the Discovery Lab, chapter
        tabs appear dynamically on the walnut shelf only once you have discovered at least one specimen in that chapter,
        keeping the workbench uncluttered while you explore.
      </p>

      <h3>1. Primal Minerals &amp; Fluids (Starter Vials)</h3>
      <p>
        Every Discovery Lab run begins with six foundational vials: <strong>Sand</strong>, <strong>Water</strong>,{' '}
        <strong>Fire</strong>, <strong>Stone</strong>, <strong>Soil</strong>, and <strong>Oil</strong>. Together they
        cover the core physical archetypes: granular powders that pile into sloped dunes and sink through liquids,
        incompressible fluids that level out and displace lighter oils, rising thermal flames, dense masonry walls, and
        fertile earth. Every single one of the remaining 38 specimens in the Codex is reachable solely by combining
        reactions starting from these six vials.
      </p>

      <h3>2. Sky &amp; Cryogenic Weather Cycle</h3>
      <p>
        Boiling Water with Fire or Lava releases buoyant <strong>Steam</strong>. When steam drifts into the upper
        observatory sky—or meets rising Smoke—it condenses into moisture-bearing <strong>Clouds</strong> that float
        across the terrarium and shower <strong>Rain</strong> onto the terrain below. Introducing mineral{' '}
        <strong>Salt</strong> chills clouds into drifting <strong>Snow</strong>, which freezes standing pools into solid{' '}
        <strong>Ice</strong> and unlocks supercooled <strong>Cryo</strong> coolant capable of instantly hardening molten
        magma into blast-proof Obsidian.
      </p>

      <h3>3. Living Botanical Sanctuary</h3>
      <p>
        Dampening Soil with Water or Rain germinates <strong>Seeds</strong>, which take root and grow upward into
        climbing <strong>Vines</strong>. Pressing vines into earth builds textured <strong>Wood</strong>, carpeting
        stone produces velvety <strong>Moss</strong>, and watering vines with Rain or airborne <strong>Pollen</strong>{' '}
        blooms five-palette <strong>Flowers</strong>. Thriving habitats naturally spawn autonomous creatures: glowing{' '}
        <strong>Fireflies</strong> that steer toward blooming flowers while casting chartreuse bounce light, burrowing{' '}
        <strong>Ants</strong> that excavate branching tunnels through soil and sand, luminous fungal{' '}
        <strong>Spores</strong>, and viscous emerald <strong>Slime</strong> that cushions shock-sensitive Nitroglycerin
        from impact detonation.
      </p>

      <h3>4. Volt Electrical &amp; Optical Circuits</h3>
      <p>
        Smelting molten Lava with Ash yields conductive <strong>Metal</strong>, which opens the door to{' '}
        <strong>Wire</strong>, crackling <strong>Sparks</strong>, continuous <strong>Batteries</strong>, and glowing{' '}
        <strong>Lamps</strong>. Electrical conduction uses a source-rooted breadth-first solver starting exclusively
        from active Batteries and Sparks—meaning circuits energize instantaneously across connected Wire, Metal, Gold,
        and Water, yet immediately lose power with zero ghost feedback loops if an acid stream or explosion breaks the
        line. Combining Glass with Rain crafts an optical <strong>Prism</strong> that splits rotatable{' '}
        <strong>Laser</strong> beams into three chromatic rays (cyan, gold, and magenta), while diagonal Metal and{' '}
        <strong>Gold</strong> surfaces act as clean 45-degree mirrors.
      </p>

      <h3>5. High-Energy Alchemy &amp; Pyrotechnics</h3>
      <p>
        The Alchemy chapter spans vitrified barriers, volcanic rock, corrosive chemistry, and precision explosives.
        Superheating Sand fuses transparent <strong>Glass</strong>—immune to Acid and transparent to Laser beams, yet
        vulnerable to sustained convection heat or shockwaves. Quenching Lava with Water forges blast-proof{' '}
        <strong>Obsidian</strong>. Condensing Smoke with Water creates bright green <strong>Acid</strong> that rapidly
        eats through bare Wire, Metal, and Stone unless neutralized with Salt or deflected by Glass, Obsidian, or noble{' '}
        <strong>Gold</strong>. Slow-burning <strong>Fuses</strong> route ignition cleanly to <strong>Gunpowder</strong>,{' '}
        <strong>Nitro</strong>, and white-hot <strong>Thermite</strong> capable of boring straight through rock and
        metal. Finally, ionizing volatile <strong>Methane</strong> with a Spark sustains violet <strong>Plasma</strong>,
        which transmutes Metal into Gold and Gold into celestial <strong>Starfire</strong>.
      </p>

      <h2>The 44-Element Specimen Ledger</h2>
      <p>
        Each entry below pairs its bespoke terrarium emblem with its chapter, discovery recipe, and live simulation
        behavior. In the live studio, clicking any discovered card inside the Alchemist&apos;s Codex immediately equips
        its vial on your workbench, and pressing <strong>Whisper Hint</strong> cycles cleanly through every recipe you
        currently have the ingredients to synthesize.
      </p>

      {ECOSYSTEMS.map((eco) => {
        const list = ALL_ELEMENTS.filter((e) => e.eco === eco.id)
        return (
          <section key={eco.id} id={`chapter-${eco.id}`}>
            <h3>
              {eco.label} Chapter ({list.length} Specimens)
            </h3>
            <p>{eco.description}</p>
            <div className="v30-table-wrap">
              <table className="v30-ledger-table">
                <thead>
                  <tr>
                    <th>Specimen</th>
                    <th>Recipe</th>
                    <th>Physical Behavior</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((el) => {
                    const recipeLabel = el.recipe
                      ? `${ELEMENTS[el.recipe[0]]?.name ?? ''} + ${ELEMENTS[el.recipe[1]]?.name ?? ''}`
                      : 'Primal Starter'
                    return (
                      <tr key={el.id}>
                        <td>
                          <span className="v30-specimen-cell">
                            <span className="v30-emblem-chip" aria-hidden="true">
                              <svg
                                width={18}
                                height={18}
                                viewBox="0 0 24 24"
                                fill="none"
                                dangerouslySetInnerHTML={{ __html: EMBLEM_PATHS[el.id] ?? '' }}
                              />
                            </span>
                            <span>{el.name}</span>
                          </span>
                        </td>
                        <td className="v30-recipe-cell">{recipeLabel}</td>
                        <td>{el.role}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )
      })}

      <h2>Strategies for the Five Daily Story Challenges</h2>
      <p>
        Switch to <strong>Daily</strong> mode—or visit <a href="/daily">/daily</a> directly—to tackle five handcrafted
        physics contraptions. Each story restricts your walnut shelf to a curated set of vials, highlights live goals
        with subtle diegetic halos on the canvas, and enforces strict physics integrity (the All 44 skeleton key is
        locked during daily runs):
      </p>
      <ul>
        <li>
          <strong>I · The Glass Crossing:</strong> A delicate glass bridge spans an active magma basin between a
          left-hand battery bastion and a right-hand lamp temple. Rising thermal convection cracks unprotected glass
          below the 95% survival threshold before the beacon can finish charging—so quench the lava with Water or build
          an Obsidian heat shield before routing Wire across the span.
        </li>
        <li>
          <strong>II · The Dry Sanctuary:</strong> Twelve vines wait atop a high stone aqueduct garden with no Steam
          vial in your kit. Use the conductive metal kettle heated by magma below—pour extra Water or stoke the basin so
          rising Steam forms drifting Clouds that rain across the terrace until at least 12 Flowers bloom.
        </li>
        <li>
          <strong>III · The Acid Vault:</strong> An overhead obsidian gargoyle pours continuous Acid between your
          generator and three vaulted lamps. Bare copper Wire and Metal dissolve rapidly under acid drops, severing the
          BFS circuit. Build an angled Glass or Obsidian canopy to deflect the stream, neutralize spillover with Salt,
          or bridge the hazard zone with corrosion-proof Gold.
        </li>
        <li>
          <strong>IV · The Sun Mirror:</strong> A horizontal laser emitter is blocked by a stepped stone monolith, while
          the target gunpowder chamber is sealed beneath a skylight vault that rejects direct brush strokes. Position a
          Prism or 45-degree Gold mirrors above the monolith to split and reflect the beam cleanly down through the
          glass roof onto the fuse.
        </li>
        <li>
          <strong>V · The Magma Dam:</strong> A volcanic aqueduct spills molten lava straight toward a lush meadow of
          eighteen flowers. Acting immediately is essential—seal the chute with Cryo coolant, Water, or an Obsidian dam
          wall and keep at least ten flowers thriving for four full seconds.
        </li>
      </ul>

      <h2>Workbench Controls, Hotkeys &amp; Studio Sharing</h2>
      <p>
        On desktop, paint directly onto the glass with left-click or drag, pick fine (S), medium (M), or broad (L)
        brushes, and use crisp single-key shortcuts: <strong>Space</strong> pauses or resumes simulation ticks,{' '}
        <strong>E</strong> toggles the Eraser, <strong>Z</strong> undoes up to twelve recent strokes,{' '}
        <strong>R</strong> rotates a selected Laser emitter through all four cardinal directions, and{' '}
        <strong>Escape</strong> closes any open modal. On touch devices, every HUD medallion, diorama switcher, daily
        Roman numeral selector, and specimen vial is sized to at least 44 by 44 pixels for comfortable thumb play.
      </p>
      <p>
        Open the <strong>Trophy &amp; Studio Share</strong> sheet anytime to render a crisp 1200×675 parchment and
        wax-seal Trophy PNG, copy a Wordle-style emoji summary, record a 3-second WebM moving clip (supported natively
        in Chrome, Firefox, and Edge), or copy a compact RLE Contraption Seed URL. Opening a friend&apos;s seed link
        restores their exact canvas layout while safely protecting your own saved Codex progress.
      </p>

      <h2>Continue Exploring Sandlab</h2>
      <ul>
        <li>
          <a href="/">Return to the Sandlab 3.0 Glass Terrarium</a> — play all 3 living dioramas and the 44-element Lab.
        </li>
        <li>
          <a href="/daily">Open the 5 Daily Alchemy Stories</a> — test your contraption engineering and earn 3 stars.
        </li>
        <li>
          <Link href="/recipes">44-Element Alchemy Reaction Compendium</Link> — detailed physical mechanisms and
          multi-step emergence chains.
        </li>
        <li>
          <Link href="/puzzles">5 Daily Story Puzzles Commentary &amp; Hints</Link> — engineering notes and progressive
          spoiler-free hints.
        </li>
        <li>
          <Link href="/materials">Materials Reference</Link> — detailed density and contact-reaction tables.
        </li>
        <li>
          <Link href="/learn">Physics Simulation Articles</Link> — essays on cellular automata, angle of repose, and
          fluid dynamics.
        </li>
        <li>
          <Link href="/changelog">Studio Changelog</Link> · <Link href="/about">About Sandlab</Link> ·{' '}
          <Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms of Use</Link> ·{' '}
          <Link href="/contact">Contact &amp; Support</Link>
        </li>
      </ul>
    </ContentShell>
  )
}
