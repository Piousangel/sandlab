import Link from 'next/link'
import JsonLd from '@/components/JsonLd'
import SandlabStudio from '@/components/sandlab-v30/SandlabStudio'
import { SITE } from '@/lib/site'
import { SITE_JSON_LD } from '@/lib/seo-meta'

const APP_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Sandlab 3.0',
  alternateName: "Sandlab — The Alchemist's Glass Terrarium",
  url: `${SITE}/`,
  applicationCategory: 'GameApplication',
  operatingSystem: 'Any (Web Browser)',
  browserRequirements: 'Requires HTML5 Canvas and JavaScript. No WebGPU or install required.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description:
    'Sandlab 3.0 is a 44-element emergent physics glass terrarium in your browser. Explore 3 living dioramas, discover 44 specimens from 6 primal vials, solve 5 daily alchemy stories, and share trophy cards.',
}

export default function Page() {
  return (
    <>
      <JsonLd data={APP_JSON_LD} />
      <JsonLd data={SITE_JSON_LD} />
      <SandlabStudio initialMode="diorama" pageTitle="Sandlab 3.0 — The Alchemist's Glass Terrarium" />
      <footer className="v30-sr-only" aria-label="Site navigation">
        <nav aria-label="Footer links">
          <Link href="/guide">Field Guide</Link>
          <Link href="/recipes">Recipes</Link>
          <Link href="/puzzles">Daily Puzzles</Link>
          <Link href="/daily">Daily Challenges</Link>
          <Link href="/materials">Materials</Link>
          <Link href="/learn">Learn</Link>
          <Link href="/changelog">Changelog</Link>
          <Link href="/about">About</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </footer>
    </>
  )
}
