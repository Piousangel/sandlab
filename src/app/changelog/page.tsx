import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/changelog')

const CHANGELOG_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Sandlab Studio Changelog & Engineering Stewardship Log',
  url: `${SITE}/changelog`,
  dateModified: '2026-12-29',
  description:
    'Dated release history and ongoing engineering stewardship log for Sandlab, from the July 2026 launch through Sandlab 3.0 and editorial library curation.',
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Changelog', path: '/changelog' }])

export default function ChangelogPage() {
  return (
    <ContentShell>
      <JsonLd data={CHANGELOG_LD} />
      <JsonLd data={CRUMBS_LD} />

      <div className="v30-quick-links">
        <a href="/">Open Live Terrarium</a>
        <a href="/daily">Play 5 Daily Stories</a>
        <Link href="/guide">Field Guide</Link>
        <Link href="/recipes">Recipes</Link>
        <Link href="/puzzles">Daily Puzzles</Link>
      </div>

      <h1>Sandlab Studio Changelog &amp; Engineering Stewardship Log</h1>
      <p>
        Sandlab is built and maintained independently by Piousangel with a focus on tactile cellular-automata physics,
        zero-install accessibility, and transparent technical documentation. This changelog records major simulation
        milestones, accessibility audits, editorial library expansions, and structural site maintenance from the initial
        July 2026 release through <strong>Sandlab 3.0</strong>.
      </p>

      <section id="v3-0-1">
        <h2>Sandlab 3.0.1 — Editorial Compendium, Zero-JS Companion &amp; Studio Polish</h2>
        <p className="v30-release-meta">Released 29 December 2026 · Editorial &amp; UX Stewardship</p>
        <p>
          Following the Sandlab 3.0 production port, this release expands the permanent reference library and resolves
          visual and state edge cases identified during independent review:
        </p>
        <ul>
          <li>
            <strong>Three New Reference Guides:</strong> Published the{' '}
            <Link href="/recipes">44-Element Alchemy Reaction &amp; Emergence Compendium</Link>, the{' '}
            <Link href="/puzzles">5 Daily Alchemy Story Puzzles Engineering Commentary &amp; Spoiler-Free Hints</Link>,
            and this dated <Link href="/changelog">Studio Changelog</Link> so players and readers can explore every
            physical mechanism without needing to dig through source code.
          </li>
          <li>
            <strong>Below-the-Fold Studio Companion:</strong> Added a warm-parchment Field Notes &amp; Directory section
            directly beneath the full-bleed 100dvh terrarium on <a href="/">/</a> and <a href="/daily">/daily</a>,
            preserving 100% of the unobstructed above-the-fold canvas while giving every visitor one-click access to the
            editorial library.
          </li>
          <li>
            <strong>High-Contrast Specimen Emblem Chips:</strong> Migrated all ledger and recipe emblem containers to
            dedicated dark walnut CSS classes with antique brass borders so inline style stripping never degrades icon
            contrast on warm parchment pages.
          </li>
          <li>
            <strong>Workbench &amp; Shared-Seed Hardening:</strong> Fixed an edge case where opening a shared Diorama
            Seed URL saved with an undiscovered All-44 brush could leave the visitor&apos;s dock pointing at a locked
            chapter; unified editorial wordmark baseline alignment across all content pages; and gave mobile left
            (Chapters Grid) and right (Tools Sliders) drawer buttons unmistakable distinct icons at 44×44px minimum
            touch size.
          </li>
        </ul>
      </section>

      <section id="v3-0-0">
        <h2>Sandlab 3.0 — The Alchemist&apos;s Glass Terrarium</h2>
        <p className="v30-release-meta">Released 28 December 2026 · Major Engine &amp; Studio Architecture</p>
        <p>
          A ground-up evolution of the primary sandbox experience, moving from a WebGPU-gated canvas to a universally
          accessible HTML5 2D cellular-automata engine framed in antique brass and warm walnut:
        </p>
        <ul>
          <li>
            <strong>44-Element Emergent Matrix &amp; Reachability Proof:</strong> Expanded the simulation to 44 distinct
            specimens across five chapters (Primal, Sky, Life, Volt, and Alchemy), backed by bespoke SVG specimen
            emblems and automated breadth-first reachability tests proving all 44 vials are craftable from the six
            Primal starters.
          </li>
          <li>
            <strong>Source-Rooted BFS Electrical Solver &amp; Coherent Optics:</strong> Replaced naive charge-diffusion
            wiring with a strict source-rooted breadth-first solver anchored at active Batteries and Sparks (eliminating
            self-sustaining ghost loops), alongside a multi-bounce Laser raytracer supporting Glass transmission,
            three-ray chromatic Prism refraction, and 45-degree Metal and Gold reflection.
          </li>
          <li>
            <strong>Three Living Dioramas &amp; Five Anti-Cheat Daily Stories:</strong> Added the Volcano Weather
            Terrarium, Optics &amp; Fuse Lab, and Firefly Glass Sanctuary with strict zero-Codex-leak isolation, plus
            five handcrafted Daily Alchemy Stories with vault-box anti-cheat enforcement and sustained survival gauges.
          </li>
          <li>
            <strong>Organic Value-Noise Shaders &amp; Studio Sharing:</strong> Added per-cell organic material shading,
            a coarse bounce-light grid, procedural WebAudio foley synthesis, 1200×675 Parchment Trophy PNG export,
            3-second WebM clip capture, and visitor-safe RLE Contraption Seed URLs.
          </li>
          <li>
            <strong>Sitemap &amp; Thin-Route Curation:</strong> Pruned thin legacy individual level and share pages from{' '}
            <code>sitemap.xml</code> while keeping all historical URLs live at HTTP 200 with <code>noindex, follow</code>{' '}
            so zero external links ever break.
          </li>
        </ul>
      </section>

      <section id="v2-x">
        <h2>Sandlab 2.x — Warm Parchment Redesign, Accessibility &amp; Simulation Articles</h2>
        <p className="v30-release-meta">October – December 2026 · Editorial Library, Contrast &amp; Mobile QA</p>
        <ul>
          <li>
            <strong>Glass &amp; Grain Editorial System:</strong> Introduced the warm parchment (<code>#F4ECDD</code>)
            reading shell, self-hosted Latin subset webfonts (zero external font CDNs), and automated WCAG 2.x contrast
            verification across 52 foreground/background token pairs.
          </li>
          <li>
            <strong>Long-Form Technical Articles:</strong> Authored ten illustrated essays under{' '}
            <Link href="/learn">/learn</Link> covering Margolus 2×2 block cellular automata, data-driven material tables,
            45-degree angle of repose, fluid pressure flow, phase changes, acid dissolution randomness, and automated
            puzzle solver difficulty measurement—each paired with custom SVG diagrams generated from real simulation
            runs.
          </li>
          <li>
            <strong>Mobile Touch &amp; Policy Hygiene:</strong> Standardized interactive controls to a strict 44×44px
            minimum hit target, verified privacy disclosures directly against client/worker source code via automated
            tests, and restricted ad-review loaders strictly to long-form editorial pages with zero empty placeholder ad
            slots.
          </li>
        </ul>
      </section>

      <section id="v1-0">
        <h2>Sandlab 1.0 — Initial Browser Falling-Sand Sandbox &amp; Materials Reference</h2>
        <p className="v30-release-meta">July – September 2026 · Founding Release</p>
        <ul>
          <li>
            <strong>Core Cellular Automata &amp; Community Gallery:</strong> Launched sandlab.app as a free,
            no-sign-up falling-sand physics toy running on Cloudflare with shareable gallery creations and an initial
            18-material contact reaction matrix.
          </li>
          <li>
            <strong>Materials Reference Hub:</strong> Published dedicated density and reaction guides for core elements
            under <Link href="/materials">/materials</Link>, establishing the studio habit of testing every written
            claim directly against the live simulation engine.
          </li>
        </ul>
      </section>

      <h2>Follow Ongoing Stewardship</h2>
      <p>
        Have a physics bug report, accessibility suggestion, or idea for the next Daily Alchemy Story? Send a note
        through our <Link href="/contact">Contact &amp; Support</Link> page, explore the full{' '}
        <Link href="/guide">Field Guide</Link>, or read more about independent studio development on the{' '}
        <Link href="/about">About Sandlab</Link> page.
      </p>
    </ContentShell>
  )
}
