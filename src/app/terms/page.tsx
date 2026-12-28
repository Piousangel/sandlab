import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { CONTACT_EMAIL, SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/terms')

const TERMS_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Terms of Use — Sandlab',
  url: `${SITE}/terms`,
  dateModified: '2026-12-29',
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Terms of Use', path: '/terms' }])

const h2 = { fontSize: 20, marginTop: 28 } as const
const a = { color: '#eef1f6' } as const

export default function Page() {
  return (
    <ContentShell ads={false}>
      <JsonLd data={TERMS_LD} />
      <JsonLd data={CRUMBS_LD} />

      <h1 style={{ fontSize: 30, lineHeight: 1.2, margin: '0 0 12px' }}>Terms of Use</h1>
      <p style={{ opacity: 0.7, fontSize: 14 }}>Last updated: 29 December 2026</p>
      <p>
        Sandlab is a free falling-sand physics studio, collection of daily alchemy challenges, and library of technical
        guides operated independently by Piousangel at <strong>sandlab.app</strong>. By accessing or using Sandlab, you
        agree to the plain-language terms below.
      </p>

      <h2 style={h2}>Using Sandlab 3.0 &amp; Sharing Creations</h2>
      <p>
        Sandlab requires no user account, subscription, or download. You are welcome to play freely, experiment in the
        44-element Glass Terrarium, share RLE Contraption Seed links, download 1200×675 parchment Trophy PNGs, and
        record or publish 3-second moving clips of your creations for personal, educational, or social sharing. Please
        do not attempt to disrupt the service, scrape endpoints abusively, circumvent rate limits, or automate spam
        votes or uploads.
      </p>

      <h2 style={h2}>Scenes Published to the Gallery</h2>
      <p>
        When you publish a scene to the <a href="/gallery" style={a}>gallery</a>, it becomes publicly viewable so other
        visitors can watch it, vote on it, and remix it into their own creations. You retain your rights in the scenes
        you create, while granting Sandlab a non-exclusive license to host, display, and allow remixing of your
        published scenes on the site. Do not publish titles or artwork that are illegal, hateful, sexually explicit,
        harassing, or infringe someone else&apos;s intellectual property. Content violating these rules may be removed
        without notice, and anyone may request removal by emailing{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a> with the scene link. Sandlab intentionally
        has no public comment threads.
      </p>

      <h2 style={h2}>Field Guide, Articles &amp; Source Materials</h2>
      <p>
        The <Link href="/guide" style={a}>Sandlab 3.0 Field Guide</Link>,{' '}
        <Link href="/materials" style={a}>Materials Reference</Link>, and{' '}
        <Link href="/learn" style={a}>Learn</Link> articles are original editorial works created for Sandlab. You are
        welcome to link to them and quote brief excerpts with clear attribution back to sandlab.app, but please do not
        republish full guides or automated scrapes elsewhere.
      </p>

      <h2 style={h2}>Advertising &amp; Third-Party Links</h2>
      <p>
        Certain editorial text pages may display advertisements provided by Google AdSense. The interactive Glass
        Terrarium canvas, Daily Challenge screens, gallery, and legal/support pages never show ads. External links
        (such as GitHub or Ko-fi) lead to third-party services governed by their own terms and privacy policies. See our{' '}
        <Link href="/privacy" style={a}>Privacy Policy</Link> for full details on cookies and data handling.
      </p>

      <h2 style={h2}>Service Availability &amp; Disclaimer of Warranty</h2>
      <p>
        Sandlab is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, express
        or implied. Features, element behaviors, daily challenges, and archived gallery entries may be updated or
        retired over time, and local browser progress depends on your device storage. To the fullest extent permitted by
        law, the operator is not liable for indirect or incidental damages arising from use of the site.
      </p>

      <h2 style={h2}>Questions &amp; Notices</h2>
      <p>
        Questions about these terms, copyright notices, or content removal requests can be sent to{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a> or via our{' '}
        <Link href="/contact" style={a}>Contact page</Link>.
      </p>
    </ContentShell>
  )
}
