import Link from 'next/link'
import JsonLd from '@/components/JsonLd'
import SandlabStudio from '@/components/sandlab-v30/SandlabStudio'
import { SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/daily')

const DAILY_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Sandlab 3.0 Daily Alchemy Challenges',
  url: `${SITE}/daily`,
  applicationCategory: 'GameApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description:
    'Five sculpted visual story daily physics challenges in Sandlab 3.0: The Glass Crossing, The Dry Sanctuary, The Acid Vault, The Sun Mirror, and The Magma Dam.',
}

export default function Page() {
  return (
    <>
      <JsonLd data={DAILY_JSON_LD} />
      <SandlabStudio
        initialMode="daily"
        pageTitle="Sandlab 3.0 Daily Alchemy Challenges"
        includeDailyTelemetryNotes
      />
      <footer className="v30-sr-only" aria-label="Site navigation">
        <nav aria-label="Policy and guide links">
          <Link href="/">Sandlab Terrarium</Link>
          <Link href="/guide">Field Guide</Link>
          <Link href="/recipes">Recipes</Link>
          <Link href="/puzzles">Daily Puzzles</Link>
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
