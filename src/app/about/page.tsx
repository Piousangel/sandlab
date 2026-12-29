import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { CONTACT_EMAIL, SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/about')

const ABOUT_LD = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'About Sandlab',
  url: `${SITE}/about`,
  description:
    'The independent studio behind Sandlab 3.0: an emergent 44-element glass terrarium physics simulation, daily contraption stories, and field guides.',
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'About', path: '/about' }])

const h2 = { fontSize: 20, marginTop: 28 } as const
const a = { color: '#eef1f6' } as const

export default function Page() {
  return (
    <ContentShell>
      <JsonLd data={ABOUT_LD} />
      <JsonLd data={CRUMBS_LD} />

      <h1 style={{ fontSize: 30, lineHeight: 1.2, margin: '0 0 12px' }}>About Sandlab</h1>
      <p>
        Sandlab is an independent browser-based falling-sand and emergent physics studio. In{' '}
        <strong>Sandlab 3.0: The Alchemist&apos;s Glass Terrarium</strong>, every pixel on the canvas obeys local
        cellular automata rules across 44 interactive specimens—spanning granular powders, pressure-seeking fluids,
        weather cycles, living botanical sanctuaries, electrical circuits, refracting lasers, and high-energy alchemy.
        There is nothing to install, no account to create, and no heavy graphics plugin required. You can open the{' '}
        <a href="/" style={a}>live Glass Terrarium</a>, challenge yourself on the five{' '}
        <a href="/daily" style={a}>Daily Alchemy Stories</a>, export a 1200×675 parchment trophy card, or share any
        contraption directly as a restorable URL seed.
      </p>

      <h2 style={h2}>Independent Studio Craftsmanship</h2>
      <p>
        Sandlab is designed, engineered, and maintained independently by Piousangel. Every layer of the project—from
        the physics solver, organic value-noise material shading, procedural WebAudio foley synthesizer, and bespoke SVG
        specimen emblems to the editorial field guides and Cloudflare hosting—is built with a focus on tactile clarity
        and zero-clutter playability. Sandlab launched in July 2026 and continues to evolve through player feedback and
        careful simulation craftsmanship. You can follow ongoing code work on{' '}
        <a href="https://github.com/Piousangel" style={a} rel="noopener">GitHub</a> or support independent development
        on <a href="https://ko-fi.com/piousangel" style={a} rel="noopener">Ko-fi</a>.
      </p>

      <h2 style={h2}>How the Emergent Physics Engine Works</h2>
      <p>
        Sandlab 3.0 runs a square-pixel cellular automata simulation directly on a standard HTML5 2D canvas, paired with
        a coarse real-time bounce-light grid, restrained additive emissive bloom, and micro-particles for sparks,
        embers, mist wisps, and shattered glass shards. Electrical current is solved using a source-rooted breadth-first
        traversal starting strictly from Batteries and Sparks so circuits remain physically accurate with zero ghost
        feedback loops, while optical rays trace cleanly through Glass, split chromatically inside Prisms, and reflect
        off horizontal, vertical, and 45-degree Gold mirrors.
      </p>
      <p>
        To learn every reaction recipe and daily contraption technique, read the{' '}
        <Link href="/guide" style={a}>Sandlab 3.0 Field Guide</Link>. For technical deep dives into cellular automata
        theory—including Margolus 2×2 block neighborhoods, angle of repose, fluid displacement, and deterministic puzzle
        verification—browse the <Link href="/learn" style={a}>Learn</Link> archive and the{' '}
        <Link href="/materials" style={a}>Materials Reference</Link>.
      </p>

      <h2 style={h2}>Editorial Standards, Original Guides &amp; Stewardship</h2>
      <p>
        Every article, reaction table, and field guide on Sandlab is verified directly against our running simulation
        source code and automated test suite. Element recipes, breadth-first reachability proofs (all 44 elements
        reachable from the six Primal vials), and behavioral notes are tested continuously so documentation never
        drifts from what happens inside the glass terrarium.
      </p>
      <p>
        Alongside the live workbench, Sandlab publishes an actively maintained reference library: the{' '}
        <Link href="/guide" style={a}>Sandlab 3.0 Field Guide</Link>, the{' '}
        <Link href="/recipes" style={a}>44-Element Alchemy Reaction Compendium</Link>,{' '}
        <Link href="/puzzles" style={a}>5 Daily Story Puzzles Engineering Notes &amp; Hints</Link>, our{' '}
        <Link href="/materials" style={a}>Materials Reference</Link>, ten illustrated technical essays under{' '}
        <Link href="/learn" style={a}>Learn</Link>, and a transparent dated{' '}
        <Link href="/changelog" style={a}>Studio Changelog</Link> documenting every major simulation, accessibility,
        and editorial update since July 2026.
      </p>

      <h2 style={h2}>Privacy-First Architecture &amp; Zero-Account Play</h2>
      <p>
        Sandlab is engineered so players can experiment immediately without signing up, installing a binary, or
        uploading personal data. Your Alchemy Codex discoveries and Daily Story stars live locally in your browser,
        shared RLE Contraption Seed URLs decode entirely client-side in visitor preview mode so they never overwrite
        your own saved progress, and interactive gameplay screens remain completely free of advertising clutter.
      </p>

      <h2 style={h2}>Browser Compatibility &amp; Accessibility</h2>
      <p>
        Sandlab 3.0 requires zero WebGPU drivers or external CDN assets. All fonts, specimen SVG emblems, and physics
        bundles are self-hosted directly alongside the static application so pages load reliably across regions and
        restricted networks. The primary Glass Terrarium, Discovery Lab, all five Daily Alchemy Stories, and every
        guide page run smoothly in modern desktop and mobile browsers including Chrome, Firefox, Edge, and Safari.
        Touch targets on mobile viewports are sized to at least 44 by 44 pixels, color contrast across editorial pages
        is verified automatically against WCAG 2.x ratios, and WebM moving clip recording degrades gracefully on
        Safari/iOS with instant 1200×675 Trophy PNG and restorable RLE Seed URLs.
      </p>

      <h2 style={h2} id="contact">Contact &amp; Policies</h2>
      <p>
        Have a question, bug report, contraption idea, or takedown request? Reach out directly at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a> or visit the{' '}
        <Link href="/contact" style={a}>Contact page</Link>. You can also review our{' '}
        <Link href="/changelog" style={a}>Changelog</Link>, <Link href="/privacy" style={a}>Privacy Policy</Link>, and{' '}
        <Link href="/terms" style={a}>Terms of Use</Link>.
      </p>
    </ContentShell>
  )
}
