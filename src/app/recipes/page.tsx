import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { ALL_ELEMENTS, ECOSYSTEMS, EL, ELEMENTS, EMBLEM_PATHS } from '@/lib/sandlab-v30/elements'
import { SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/recipes')

const RECIPES_LD = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'Sandlab 3.0 44-Element Alchemy Reaction & Emergence Compendium',
  url: `${SITE}/recipes`,
  datePublished: '2026-12-29',
  dateModified: '2026-12-29',
  author: { '@type': 'Person', name: 'Piousangel' },
  publisher: { '@type': 'Organization', name: 'Sandlab', url: SITE },
  description:
    'Complete physical reaction compendium for all 44 elements in Sandlab 3.0 across weather, botanical sanctuaries, electrical circuits, optical prisms, and alchemy.',
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Recipes', path: '/recipes' }])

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

interface MechanismNote {
  readonly a: number
  readonly b: number
  readonly result: number
  readonly mechanism: string
}

const ECOSYSTEM_MECHANISMS: ReadonlyArray<{
  readonly id: string
  readonly title: string
  readonly intro: string
  readonly chains: readonly MechanismNote[]
}> = [
  {
    id: 'weather-cycle',
    title: '1. Sky & Cryogenic Weather Cycle',
    intro:
      'Atmospheric circulation in Sandlab 3.0 begins whenever thermal energy meets standing water. Instead of faking scripted weather timers, rising buoyancy carries Steam into the upper observatory sky where condensation seeds drifting Clouds. Because every phase change conserves cell space and obeys density ordering, a single heated pool above a magma vent naturally creates a closed hydrological loop of evaporation, cloud accumulation, rainfall, and basin refill.',
    chains: [
      {
        a: EL.WATER,
        b: EL.FIRE,
        result: EL.STEAM,
        mechanism:
          'Direct flame contact flashes Water into buoyant Steam while extinguishing the local flame cell. Steam drifts upward with gentle horizontal turbulence until it cools or encounters Smoke.',
      },
      {
        a: EL.STEAM,
        b: EL.SMOKE,
        result: EL.CLOUD,
        mechanism:
          'Soot particles from Smoke act as condensation nuclei. When buoyant Steam collides with Smoke—or pools near the upper ceiling—it condenses into a drifting Cloud bank carrying internal moisture metadata.',
      },
      {
        a: EL.CLOUD,
        b: EL.WATER,
        result: EL.RAIN,
        mechanism:
          'Saturated Cloud cells shed falling Rain droplets whenever moisture crosses threshold or fresh vapor joins the bank. Rain hydrates Seeds and Vines faster than pooled water and triggers Flower blooms.',
      },
      {
        a: EL.STEAM,
        b: EL.STONE,
        result: EL.SALT,
        mechanism:
          'Hot vapor leaching mineral rock precipitates granular Salt crystals. Salt falls like Sand, neutralizes corrosive Acid into harmless Water, and chills warm Cloud banks into winter snowfall.',
      },
      {
        a: EL.CLOUD,
        b: EL.SALT,
        result: EL.SNOW,
        mechanism:
          'Salting a drifting Cloud lowers its freezing point in the cellular solver, precipitating slow-fluttering Snow flakes that settle into crisp white drifts across terrain ledges.',
      },
      {
        a: EL.SNOW,
        b: EL.WATER,
        result: EL.ICE,
        mechanism:
          'Accumulated Snow touching liquid Water freezes the boundary into solid translucent Ice. Ice conducts chill slowly into adjacent water cells until flame, lava, or a laser beam melts the lattice.',
      },
      {
        a: EL.ICE,
        b: EL.SALT,
        result: EL.CRYO,
        mechanism:
          'Combining Ice with mineral Salt produces a eutectic supercooled liquid: Cryo. Cryo flows like a heavy fluid, flash-freezes Water on contact, snuffs open Fire, and quenches molten Lava into Obsidian.',
      },
    ],
  },
  {
    id: 'botanical-terrarium',
    title: '2. Living Botanical Terrarium & Autonomous Ecology',
    intro:
      'Life inside the glass terrarium grows from local moisture diffusion rather than preset animations. Soil absorbs moisture from touching Water or Rain to germinate dormant Seeds, which climb upward as cellular Vines. As habitats mature into Wood, Moss, and five-palette Flowers, autonomous mobile agents—Fireflies and burrowing Ants—emerge to pollinate canopies, excavate sandy soil galleries, and cast soft chartreuse bounce light onto nearby rock.',
    chains: [
      {
        a: EL.SOIL,
        b: EL.WATER,
        result: EL.SEED,
        mechanism:
          'Wet Soil spontaneously awakens dormant Seeds along damp topsoil surfaces. Seeds drop under gravity and anchor themselves once they land on fertile Soil or velvety Moss.',
      },
      {
        a: EL.SEED,
        b: EL.WATER,
        result: EL.VINE,
        mechanism:
          'Hydrated Seeds sprout upward-climbing Vines that branch organically through empty air cells while drawing nourishment from adjacent moisture.',
      },
      {
        a: EL.VINE,
        b: EL.SOIL,
        result: EL.WOOD,
        mechanism:
          'Dense Vine stems anchored into Soil lignify into textured structural Wood. Wood supports hanging canopies and fungal Spores, though it catches Fire easily and burns down into mineral Ash.',
      },
      {
        a: EL.VINE,
        b: EL.STONE,
        result: EL.MOSS,
        mechanism:
          'Vines creeping across damp Stone weave a protective cushion of Moss. Moss retains moisture on sheer rock walls and serves as a breeding ground for luminous Spores and Fireflies.',
      },
      {
        a: EL.VINE,
        b: EL.RAIN,
        result: EL.FLOWER,
        mechanism:
          'Falling Rain droplets—or drifting golden Pollen—coax healthy Vines into blooming five-palette Flowers. Blossoms periodically release fresh Pollen to propagate meadows across distant terraces.',
      },
      {
        a: EL.FLOWER,
        b: EL.STEAM,
        result: EL.POLLEN,
        mechanism:
          'Warm rising Steam brushing blooming Flowers shakes loose golden airborne Pollen grains. Drifting drafts carry Pollen across stone gaps so distant Vines burst into fresh Flowers even without rain.',
      },
      {
        a: EL.FLOWER,
        b: EL.MOSS,
        result: EL.FIREFLY,
        mechanism:
          'A thriving Flower canopy bordering Moss spawns bioluminescent Fireflies. Each Firefly steers organically toward nearby Flowers while illuminating surrounding terrain through the bounce-light grid.',
      },
      {
        a: EL.WOOD,
        b: EL.SOIL,
        result: EL.ANT,
        mechanism:
          'Decaying timber buried in Soil attracts autonomous Ants. Ants crawl along solid surfaces and excavate winding tunnels through Soil and Sand while respecting dense Stone walls.',
      },
      {
        a: EL.MOSS,
        b: EL.ASH,
        result: EL.SPORE,
        mechanism:
          'Dusting damp Moss with mineral Ash cultivates luminous teal fungal Spores. Spores drift upward in gentle clouds above damp Wood and Moss and condense into emerald Slime when hydrated.',
      },
      {
        a: EL.SPORE,
        b: EL.WATER,
        result: EL.SLIME,
        mechanism:
          'Dampening luminous fungal Spores condenses viscous emerald Slime. Slime is a shock-absorbing non-Newtonian gel: falling Nitroglycerin landing on Slime survives impact without detonating, while Slime resting on Soil slowly ferments volatile Methane.',
      },
    ],
  },
  {
    id: 'circuits-optics',
    title: '3. Source-Rooted Electrical Circuits & Optical Refraction',
    intro:
      'Many falling-sand sandboxes suffer from ghost power loops where two wire cells pass charge back and forth forever even after the generator is destroyed. Sandlab 3.0 eliminates that bug completely by running a clean source-rooted breadth-first traversal every tick starting strictly from active Batteries and transient Sparks. Break a wire with Acid or an explosion and every downstream Lamp decays cleanly to zero. Meanwhile, the optical raytracer steps coherent Laser beams through transparent Glass, splits them into cyan, gold, and magenta rays inside Prisms, and calculates crisp 45-degree specular reflections off angled Metal and Gold surfaces.',
    chains: [
      {
        a: EL.LAVA,
        b: EL.ASH,
        result: EL.METAL,
        mechanism:
          'Smelting volcanic Lava with mineral Ash reduces dense metallic alloy. Metal conducts both electrical charge and thermal heat—allowing a Metal kettle placed above Lava to boil Water into Steam without direct magma contact.',
      },
      {
        a: EL.METAL,
        b: EL.VINE,
        result: EL.WIRE,
        mechanism:
          'Drawing fibrous organic strands with Metal yields insulated copper Wire filaments. Wire carries source-rooted BFS electrical current instantaneously and emits tiny crackle arcs while energized, yet corrodes rapidly under dripping Acid.',
      },
      {
        a: EL.STONE,
        b: EL.METAL,
        result: EL.SPARK,
        mechanism:
          'Striking flint-like Stone against Metal throws high-energy cyan Sparks. Sparks act as momentary BFS power roots, ignite braided Fuses and Gunpowder, and ionize Methane gas into violet Plasma.',
      },
      {
        a: EL.WIRE,
        b: EL.SPARK,
        result: EL.BATTERY,
        mechanism:
          'Charging coiled Wire with Sparks forms a persistent Battery cell. Every tick, the electrical solver seeds its breadth-first frontier from all Batteries, energizing connected Wire, Metal, Gold, Water, and Lamps.',
      },
      {
        a: EL.GLASS,
        b: EL.WIRE,
        result: EL.LAMP,
        mechanism:
          'Enclosing a conductive filament inside vitrified Glass crafts an amber Lamp beacon. Lamps glow warmly when energized by a live electrical path or struck directly by a Laser beam.',
      },
      {
        a: EL.GLASS,
        b: EL.RAIN,
        result: EL.PRISM,
        mechanism:
          'Polishing clear Glass with Rain creates an optical Prism crystal. Any monochromatic Laser ray entering a Prism refracts cleanly into three diverging chromatic beams: cyan, gold, and magenta.',
      },
      {
        a: EL.LAMP,
        b: EL.PRISM,
        result: EL.LASER,
        mechanism:
          'Focusing Lamp radiance through a Prism produces a rotatable Laser emitter (press R to cycle Right, Down, Left, Up). Laser beams pass unimpeded through Glass, bounce off Metal and Gold mirrors, melt Ice, and ignite Fuses and Gunpowder on contact.',
      },
    ],
  },
  {
    id: 'thermal-chemical',
    title: '4. Thermal, Chemical & Pyrotechnic Alchemy',
    intro:
      'High-energy alchemy governs structural resilience, corrosion resistance, and controlled demolition. Every solid barrier in Sandlab 3.0 carries distinct trade-offs: Glass is immune to Acid and transparent to Lasers yet cracks under sustained magma convection or blast shockwaves; Stone shrugs off flame yet yields slowly to Acid and melts into Lava; Obsidian survives explosions and Acid alike yet blocks light and still yields to white-hot Thermite.',
    chains: [
      {
        a: EL.SAND,
        b: EL.FIRE,
        result: EL.GLASS,
        mechanism:
          'Superheating silica Sand fuses solid transparent Glass. Glass is your primary acid-proof skylight and optical window—impervious to chemical corrosion while letting Laser beams pass straight through.',
      },
      {
        a: EL.STONE,
        b: EL.FIRE,
        result: EL.LAVA,
        mechanism:
          'Sustained high-temperature flame melts dense Stone into incandescent molten Lava. Lava flows heavily across terrain, ignites organics, heats conductive Metal kettles, and solidifies into Obsidian on contact with Water or Cryo.',
      },
      {
        a: EL.LAVA,
        b: EL.WATER,
        result: EL.OBSIDIAN,
        mechanism:
          'Rapidly quenching molten Lava with Water (or Cryo coolant) locks the magma into blast-proof dark Obsidian while flashing the quenching Water into buoyant Steam. Obsidian blocks thermal convection and withstands Gunpowder blasts.',
      },
      {
        a: EL.VINE,
        b: EL.FIRE,
        result: EL.ASH,
        mechanism:
          'Burning Vines or Wood reduces organic matter into fine mineral Ash powder. Ash sinks lightly like dust and serves as a key reagent for smelting Metal (with Lava) and compounding Gunpowder (with Oil).',
      },
      {
        a: EL.OIL,
        b: EL.FIRE,
        result: EL.SMOKE,
        mechanism:
          'Igniting hydrocarbon Oil sends thick dark Smoke billowing upward through the terrarium. Rising Smoke acts as condensation nuclei for Steam (forming Clouds) and dissolves into Water to synthesize corrosive Acid.',
      },
      {
        a: EL.SMOKE,
        b: EL.WATER,
        result: EL.ACID,
        mechanism:
          'Condensing dense hydrocarbon Smoke into Water synthesizes bright green Acid. Acid aggressively corrodes bare Wire and Metal, dissolves Stone and Wood, and cancels out when neutralized with granular Salt or deflected by Glass, Obsidian, or Gold.',
      },
      {
        a: EL.ASH,
        b: EL.OIL,
        result: EL.GUNPOWDER,
        mechanism:
          'Mixing carbon-rich Ash with Oil produces granular Gunpowder. Touching Gunpowder with Fire, Sparks, burning Fuse, or a focused Laser triggers an expanding shockwave that shatters Glass and launches incandescent embers.',
      },
      {
        a: EL.VINE,
        b: EL.GUNPOWDER,
        result: EL.FUSE,
        mechanism:
          'Impregnating braided Vine fibers with Gunpowder crafts a slow-burning Fuse. Fuses let engineers time delayed demolitions cleanly around stone corners without detonating volatile charges prematurely.',
      },
      {
        a: EL.METAL,
        b: EL.GUNPOWDER,
        result: EL.THERMITE,
        mechanism:
          'Blending powdered Metal oxide with explosive fuel creates Thermite. Once ignited, Thermite burns white-hot and bores relentlessly downward through Metal, Stone, Glass, and even blast-proof Obsidian.',
      },
      {
        a: EL.ACID,
        b: EL.OIL,
        result: EL.NITRO,
        mechanism:
          'Nitrating Oil with Acid yields golden liquid Nitroglycerin. Nitro is impact-sensitive—dropping it from height detonates on landing unless you line the landing basin with viscous Slime.',
      },
    ],
  },
  {
    id: 'exotic-transmutation',
    title: '5. Exotic Ionization & Apex Transmutation',
    intro:
      'At the top of the 44-element Discovery Tree sits ionized Plasma and celestial transmutation. Reachability is mathematically verified in our automated test suite: every single one of these apex reactions is reachable purely by chaining transformations starting from the six Primal vials—Sand, Water, Fire, Stone, Soil, and Oil.',
    chains: [
      {
        a: EL.VINE,
        b: EL.ACID,
        result: EL.METHANE,
        mechanism:
          'Chemically digesting organic Vines with Acid releases buoyant teal Methane gas. Open flames detonate Methane explosively, whereas electrical Sparks ionize it cleanly without blowing up the chamber.',
      },
      {
        a: EL.SPARK,
        b: EL.METHANE,
        result: EL.PLASMA,
        mechanism:
          'Passing a high-voltage Spark through Methane ionizes the gas into swirling violet Plasma. Plasma sustains itself inside Methane clouds, melts Stone directly into Lava, and drives alchemical transmutation.',
      },
      {
        a: EL.METAL,
        b: EL.PLASMA,
        result: EL.GOLD,
        mechanism:
          'Exposing base Metal to ionized Plasma transmutes it into noble Gold. Gold combines the best engineering traits in the sandbox: it conducts BFS electricity, acts as a crisp 45-degree optical Laser mirror, and is 100% immune to corrosive Acid.',
      },
      {
        a: EL.GOLD,
        b: EL.PLASMA,
        result: EL.STARFIRE,
        mechanism:
          'Supercharging noble Gold with Plasma releases the 44th and final specimen: Starfire. Starfire rises in luminous magenta-gold arcs, casts intense celestial bloom across the glass, and causes touching Vines to burst instantaneously into Flowers.',
      },
    ],
  },
] as const

export default function RecipesPage() {
  return (
    <ContentShell>
      <JsonLd data={RECIPES_LD} />
      <JsonLd data={CRUMBS_LD} />

      <div className="v30-quick-links">
        <a href="/">Open Live Terrarium</a>
        <a href="/daily">Play 5 Daily Stories</a>
        <Link href="/guide">Field Guide</Link>
        <Link href="/puzzles">Daily Puzzle Hints</Link>
      </div>

      <h1>44-Element Alchemy Reaction &amp; Emergence Compendium</h1>
      <p>
        Every material interaction in <strong>Sandlab 3.0</strong> emerges from local rules evaluated pixel by pixel on
        the square terrarium grid. Unlike crafting menus that merely swap icons in an inventory slot, unlocking a new
        vial in the Discovery Lab requires physically bringing two substances together inside the glass—heating sand
        under flame until it vitrifies, condensing steam on rising smoke into drifting rain clouds, or threading a spark
        through methane gas to sustain violet plasma.
      </p>
      <p>
        This compendium documents the real physical mechanisms behind all five Sandlab 3.0 ecosystems, followed by the
        complete verified 44-element discovery recipe matrix. Every recipe below is checked by automated breadth-first
        reachability tests proving that all 44 specimens are reachable starting strictly from the six Primal starter
        vials: <strong>Sand</strong>, <strong>Water</strong>, <strong>Fire</strong>, <strong>Stone</strong>,{' '}
        <strong>Soil</strong>, and <strong>Oil</strong>.
      </p>

      {ECOSYSTEM_MECHANISMS.map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          <p>{section.intro}</p>
          <div className="v30-table-wrap">
            <table className="v30-ledger-table">
              <thead>
                <tr>
                  <th>Reaction Formula</th>
                  <th>Physical Mechanism in Sandlab 3.0</th>
                </tr>
              </thead>
              <tbody>
                {section.chains.map((item) => {
                  const ea = ELEMENTS[item.a]
                  const eb = ELEMENTS[item.b]
                  const er = ELEMENTS[item.result]
                  if (!ea || !eb || !er) return null
                  return (
                    <tr key={`${item.a}-${item.b}-${item.result}`}>
                      <td>
                        <span className="v30-eq-inline">
                          <span className="v30-eq-row">
                            <span className="v30-eq-term">
                              <EmblemChip id={ea.id} />
                              <strong>{ea.name}</strong>
                            </span>
                            <span className="v30-eq-op">+</span>
                            <span className="v30-eq-term">
                              <EmblemChip id={eb.id} />
                              <strong>{eb.name}</strong>
                            </span>
                          </span>
                          <span className="v30-eq-row">
                            <span className="v30-eq-op">=</span>
                            <span className="v30-eq-term">
                              <EmblemChip id={er.id} />
                              <strong>{er.name}</strong>
                            </span>
                          </span>
                        </span>
                      </td>
                      <td>{item.mechanism}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <h2>Complete 44-Specimen Discovery Matrix</h2>
      <p>
        Use the quick-reference table below to verify the exact chapter and synthesis pair for every specimen in the
        Alchemist&apos;s Codex. When playing in the live Discovery Lab, opening the Codex and clicking{' '}
        <strong>Whisper Hint</strong> automatically cycles through every undiscovered specimen whose two ingredients you
        already hold.
      </p>

      {ECOSYSTEMS.map((eco) => {
        const list = ALL_ELEMENTS.filter((e) => e.eco === eco.id)
        return (
          <section key={eco.id} id={`matrix-${eco.id}`}>
            <h3>
              {eco.label} Chapter ({list.length} Elements)
            </h3>
            <div className="v30-table-wrap">
              <table className="v30-ledger-table">
                <thead>
                  <tr>
                    <th>Element</th>
                    <th>Discovery Pair</th>
                    <th>Emergent Role</th>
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
                            <EmblemChip id={el.id} />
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

      <h2>Put These Reactions to Work</h2>
      <ul>
        <li>
          <a href="/">Open the Sandlab 3.0 Discovery Lab</a> — chain reactions live from the 6 Primal vials to unlock
          all 44 specimens.
        </li>
        <li>
          <Link href="/puzzles">Daily Alchemy Story Puzzles &amp; Spoiler-Free Hints</Link> — see how these exact
          thermal, optical, and chemical rules govern all 5 Daily Challenges.
        </li>
        <li>
          <Link href="/guide">Sandlab 3.0 Field Guide</Link> — complete workbench controls, keyboard shortcuts, and
          trophy sharing documentation.
        </li>
        <li>
          <Link href="/changelog">Studio Changelog</Link> · <Link href="/learn">Physics Simulation Articles</Link> ·{' '}
          <Link href="/materials">Materials Reference</Link>
        </li>
      </ul>
    </ContentShell>
  )
}
