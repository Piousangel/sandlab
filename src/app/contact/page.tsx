import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { CONTACT_EMAIL, SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'

export const metadata = seoMetadata('/contact')

const CONTACT_LD = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'Contact Sandlab Support',
  url: `${SITE}/contact`,
  description:
    'Contact Piousangel for Sandlab 3.0 bug reports, contraption feedback, scene removal requests, and general inquiries.',
  mainEntity: {
    '@type': 'Organization',
    name: 'Sandlab',
    url: SITE,
    email: CONTACT_EMAIL,
  },
}

const CONTACT_FAQ_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What should I include in a Sandlab 3.0 bug report?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Include the page URL, which mode you were using (Diorama, Discovery Lab, or Daily Challenge I–V), your browser and device model, and—if possible—a copied Contraption Seed URL so the exact canvas state can be reproduced.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I request removal of a published gallery scene?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Email hello@sandlab.app with the full scene URL and a short note explaining why you would like it removed. Valid requests are handled promptly.',
      },
    },
  ],
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Contact', path: '/contact' }])

const h2 = { fontSize: 20, marginTop: 28 } as const
const a = { color: '#eef1f6' } as const

export default function Page() {
  return (
    <ContentShell ads={false}>
      <JsonLd data={CONTACT_LD} />
      <JsonLd data={CONTACT_FAQ_LD} />
      <JsonLd data={CRUMBS_LD} />

      <h1 style={{ fontSize: 30, lineHeight: 1.2, margin: '0 0 12px' }}>Contact &amp; Support</h1>
      <p>
        Sandlab is designed and maintained independently by one developer, Piousangel. Whether you spotted a physics
        edge case in the Glass Terrarium, want to suggest a new alchemical interaction, need help with a Daily Story
        Challenge, or want a published gallery scene removed, the fastest way to reach the studio is by email at{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a>. Messages are read personally, and most
        inquiries receive a reply within two business days.
      </p>

      <h2 style={h2}>Reporting a Bug or Physics Issue</h2>
      <p>
        Sandlab 3.0 runs across desktop and mobile browsers without requiring WebGPU, so detailed environment notes help
        pinpoint issues quickly. When reporting a bug, please include:
      </p>
      <ul>
        <li>
          <strong>Where it happened:</strong> The exact route (such as <code>/</code>, <code>/daily</code>, or{' '}
          <code>/guide</code>) and active mode (Diorama, Discovery Lab, or Daily Story I–V).
        </li>
        <li>
          <strong>How to reproduce it:</strong> Which specimen vials were interacting and what you expected versus
          what occurred on canvas.
        </li>
        <li>
          <strong>Your Contraption Seed URL (optional):</strong> Click the Trophy button and copy the Seed URL so we can
          open your exact grid layout immediately.
        </li>
        <li>
          <strong>Browser &amp; device:</strong> For example, Safari on iOS 18, Chrome on macOS, or Firefox on Android.
        </li>
      </ul>

      <h2 style={h2}>Contraption Ideas, Puzzle Feedback &amp; Documentation Corrections</h2>
      <p>
        Enjoyed a particular chain reaction, discovered a clever solution to one of the five Daily Alchemy Stories, or
        spotted an unclear note in our technical essays? Send your Contraption Seed URL or 1200×675 Trophy PNG to{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a>. Before writing, you can check all 44
        verified interactions in the <Link href="/recipes" style={a}>Alchemy Reaction Compendium</Link>, review
        spoiler-free hints on the <Link href="/puzzles" style={a}>Daily Story Puzzles</Link> page, browse controls in
        the <Link href="/guide" style={a}>Sandlab 3.0 Field Guide</Link>, or inspect recent studio updates in our{' '}
        <Link href="/changelog" style={a}>Changelog</Link>.
      </p>

      <h2 style={h2}>Accessibility &amp; Mobile Ergonomics Feedback</h2>
      <p>
        Sandlab aims to keep every interactive control usable across desktop pointers, keyboard navigation, and mobile
        touchscreens with at least 44×44px tap targets and clear contrast across both the brass terrarium workbench and
        warm parchment reading pages. If a drawer icon, contrast pairing, keyboard shortcut, or screen-reader label
        behaves awkwardly on your device, please email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a> with your viewport width and browser version
        so we can reproduce and fix it in the next release.
      </p>

      <h2 style={h2}>Removing a Published Scene or Privacy Requests</h2>
      <p>
        Scenes published to the <a href="/gallery" style={a}>gallery</a> are publicly visible. If you would like a scene
        you created taken down, or if you believe a published title or drawing violates our{' '}
        <Link href="/terms" style={a}>Terms of Use</Link>, email the full link and a brief explanation to{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} style={a}>{CONTACT_EMAIL}</a>. For privacy or data questions, review our{' '}
        <Link href="/privacy" style={a}>Privacy Policy</Link> first—your Sandlab 3.0 Codex discoveries live strictly in
        your own browser storage and can be cleared anytime from your browser settings.
      </p>

      <h2 style={h2}>Quick Support FAQ</h2>
      <ul>
        <li>
          <strong>Why does 3s WebM clip recording say to use Trophy PNG on Safari/iOS?</strong> Safari and iOS have
          limited native VP9 WebM MediaRecorder playback support, so Sandlab provides instant 1200×675 Parchment Trophy
          PNGs and restorable RLE Seed URLs that work everywhere.
        </li>
        <li>
          <strong>Did opening a shared link erase my unlocked elements?</strong> No. Shared links open in visitor
          preview mode and never write over your saved localStorage Codex.
        </li>
        <li>
          <strong>Why is the All 44 skeleton key locked in Daily mode?</strong> Daily Stories test specific physical
          engineering setups with curated vial kits so every 3-star trophy reflects the real contraption challenge.
        </li>
      </ul>

      <h2 style={h2}>Elsewhere</h2>
      <p>
        Follow open development and other independent browser experiments on{' '}
        <a href="https://github.com/Piousangel" style={a} rel="noopener">GitHub</a>, or support Sandlab&apos;s hosting
        and ongoing updates on <a href="https://ko-fi.com/piousangel" style={a} rel="noopener">Ko-fi</a>. Ready to jump
        back in? <a href="/" style={a}>Open the Sandlab 3.0 Glass Terrarium</a>.
      </p>
    </ContentShell>
  )
}
