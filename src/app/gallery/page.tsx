import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { ELEMENTS, EMBLEM_PATHS } from '@/lib/sandlab-v30/elements'
import { GALLERY_SHOWCASE } from '@/lib/sandlab-v30/showcase'
import { SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/gallery')

const GALLERY_LD = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'Sandlab 3.0 Living Dioramas & Contraptions Showcase',
  url: `${SITE}/gallery`,
  description:
    'Curated living dioramas and restorable RLE contraption seeds for Sandlab 3.0. Open any exhibit directly in the browser glass terrarium.',
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Gallery', path: '/gallery' }])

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

export default function GalleryPage() {
  return (
    <ContentShell ads={false}>
      <JsonLd data={GALLERY_LD} />
      <JsonLd data={CRUMBS_LD} />

      <div className="v30-quick-links">
        <a href="/">Terrarium</a>
        <a href="/daily">Daily Stories</a>
        <Link href="/guide">Field Guide</Link>
        <Link href="/recipes">44 Recipes</Link>
        <Link href="/puzzles">Puzzle Hints</Link>
      </div>

      <h1>Sandlab 3.0 Living Dioramas &amp; Contraptions Showcase</h1>
      <p>
        Every exhibit below opens directly inside the live <strong>Sandlab 3.0 Glass Terrarium</strong> using a
        self-contained <code>#sandlab=</code> contraption seed URL. Because Sandlab 3.0 decodes shared seeds purely in
        visitor preview mode inside your browser, you can inspect any diorama, remix any optical or chemical
        contraption, and pour your own vials across the glass without ever overwriting your saved local Alchemy Codex
        discoveries.
      </p>
      <p>
        Use the three <strong>Living Dioramas</strong> to watch self-sustaining weather, laser optics, and firefly
        sanctuaries unfold, or launch the three custom <strong>RLE Contraption Seeds</strong> built to showcase
        multi-element emergence across all 44 specimens. To build and share your own creations, open the{' '}
        <strong>Trophy &amp; Studio Share</strong> modal inside the live terrarium and copy your Seed URL or download a
        1200×675 parchment Trophy PNG.
      </p>

      <div className="v30-gallery-grid">
        {GALLERY_SHOWCASE.map((exhibit) => (
          <article key={exhibit.id} className="v30-gallery-card" data-showcase-id={exhibit.id}>
            <p className="v30-gallery-kicker">{exhibit.category}</p>
            <h2>{exhibit.title}</h2>
            <p>{exhibit.summary}</p>
            <p className="sl-cs-note">{exhibit.mechanics}</p>
            <div className="v30-kit-row" aria-label={`Featured elements in ${exhibit.title}`}>
              {exhibit.elements.map((elId) => {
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
            <p className="v30-gallery-cta-wrap">
              <a href={`/${exhibit.hash}`} className="sl-cs-cta" data-showcase-link={exhibit.id}>
                Open in Live Terrarium
              </a>
            </p>
          </article>
        ))}
      </div>

      <h2>How RLE Contraption Seed Sharing Works</h2>
      <p>
        Instead of storing user uploads on a remote database or requiring an account, Sandlab 3.0 compresses your
        active sandbox grid into a compact run-length-encoded (RLE) snapshot stored right inside the URL hash (
        <code>#sandlab=...</code>). Opening a link decodes the exact material layout directly on your HTML5 2D canvas,
        preserves your personal Codex progress in <code>localStorage</code>, and lets you experiment freely with the
        workbench brush, eraser, and undo stack.
      </p>
      <p>
        Want to understand every physical rule powering these exhibits? Read the{' '}
        <Link href="/recipes">44-Element Alchemy Reaction Compendium</Link>, study the five handcrafted engineering
        challenges on <Link href="/puzzles">Daily Story Puzzles</Link>, or browse the full{' '}
        <Link href="/guide">Sandlab 3.0 Field Guide</Link>.
      </p>
    </ContentShell>
  )
}
