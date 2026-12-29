import Link from 'next/link'
import ContentShell from '@/components/ContentShell'
import JsonLd, { breadcrumbs } from '@/components/JsonLd'
import { CONTACT_EMAIL, SITE } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'
import { PRIVACY_MAIN_UPDATED } from '@/lib/hub-lastmod'

export const metadata = seoMetadata('/privacy')

const UPDATED = new Date(`${PRIVACY_MAIN_UPDATED.date}T00:00:00Z`).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const PRIVACY_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Privacy Policy — Sandlab',
  url: `${SITE}/privacy`,
  dateModified: PRIVACY_MAIN_UPDATED.date,
}

const CRUMBS_LD = breadcrumbs(SITE, [{ name: 'Privacy Policy', path: '/privacy' }])

export default function Page() {
  return (
    <ContentShell ads={false}>
      <JsonLd data={PRIVACY_LD} />
      <JsonLd data={CRUMBS_LD} />

      <h1>Privacy Policy</h1>
      <p className="sl-cs-note">Last updated: {UPDATED}</p>
      <p>
        Sandlab has no user accounts, no sign-up, and no personal profile collection. The primary{' '}
        <strong>Sandlab 3.0 Glass Terrarium</strong> runs 100% client-side in your browser on a standard HTML5 2D
        canvas. This policy explains what stays strictly on your device, how stateless URL seed sharing and local
        exports work, what limited technical telemetry exists on legacy Spill puzzle routes and server rate-limit
        endpoints, and how third-party advertising disclosures apply on editorial pages. If anything here is unclear,
        email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Sandlab 3.0 Client-Side Simulation &amp; Local-Only Storage</h2>
      <p>
        Your Sandlab 3.0 Alchemy Codex discoveries (6 to 44 unlocked specimens), recent reaction history, and Daily
        Alchemy Story stars are stored solely in your own browser&apos;s <code>localStorage</code> under{' '}
        <code>sandlab_v30_state_v1</code>. This progress never leaves your device and is never sent to any database.
      </p>
      <p>
        When you share a creation in Sandlab 3.0, your canvas is compressed into a stateless run-length-encoded (RLE)
        URL hash (<code>#sandlab=...</code>) directly inside your browser—nothing is uploaded to a server. Opening
        someone else&apos;s shared <code>#sandlab=</code> link decodes the layout purely client-side in visitor preview
        mode so your saved Codex is never overwritten. Exporting a 1200×675 parchment Trophy PNG or recording a
        3-second WebM moving clip also happens 100% locally in your browser memory without uploading media to Sandlab.
        Clearing your browser site data erases all local progress immediately.
      </p>

      <h2>Legacy Spill Routes &amp; Server Rate-Limit Telemetry</h2>
      <p>
        Sandlab also hosts archived Spill puzzle routes (<code>/play</code> and legacy <code>/play/[id]</code> levels)
        and historical server endpoints. The technical disclosures below document exactly what those server routes
        process so our policy remains 100% faithful to running code:
      </p>

      <h3>Archived Gallery Scenes &amp; Removal Requests</h3>
      <p>
        Earlier versions of Sandlab supported community scene uploads where the scene data, typed title, thumbnail
        image, publish timestamp, remix parent, and an optional display name paired with a random browser-generated
        creator id were stored on our server. That id was never connected to any account, email, or device identifier.
        Sandlab 3.0&apos;s <Link href="/gallery">Gallery Showcase</Link> now uses curated stateless{' '}
        <code>#sandlab=</code> links with zero user upload form. If you would like an older archived scene removed,
        email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with its link.
      </p>

      <h3>Votes &amp; Abuse Rate Limits</h3>
      <p>
        To prevent automated flooding on legacy server endpoints, we store a shortened hash of your IP address (the
        first 12 bytes of a SHA-256 digest) alongside legacy votes, uploads, and the first clear of each Spill puzzle
        level, instead of the raw IP address itself. It is used solely to enforce those rate limits.
      </p>

      <h3>Usage Statistics</h3>
      <p>
        Lightweight aggregate event counters—such as a Spill puzzle being started or solved, a shared link being
        opened, or a support link being clicked—record the event type, the website that linked to us, your country as
        reported by our hosting provider, Cloudflare, and, where relevant, which scene or puzzle it was about. Some
        counts also carry a small number or two about the event, such as the moves and time of a clear, why a run
        failed and on which attempt, which hint was opened, or how long the first move took; a few record whether the
        page was opened inside an in-app browser or which share button was used. Browser-sent counts carry a random
        device id generated in your browser (not connected to any account, email, or IP address) to estimate weekly
        unique devices; publishing, voting and opening a shared link are counted by our server and carry no id.
        Clearing your browser data replaces the random device id with a new one.
      </p>

      <h3>Legacy Spill Puzzle Clears</h3>
      <p>
        When you clear a legacy Spill puzzle level, your browser sends the level and its version, your number of moves,
        how long the run took, and a random player id generated in your browser (not connected to any account or email).
        For the first clear of each level under that player id, our server stores the level, the player id, the
        shortened IP hash described above, and the time it arrived, so each player is counted once per level and no
        more than 40 clears an hour are recorded from one address. The moves and the time, in half-second steps, are
        added to a tally for that level that holds no id. Later clears of the same level are not stored.
      </p>

      <h3>Daily Visitor Count Endpoint</h3>
      <p>
        To measure anonymous daily site traffic without third-party analytics cookies, our lightweight counter accepts
        one empty request per day (UTC) and remembers the date locally so it does not repeat. Our server stores a keyed
        hash of your IP address (for IPv6, only the first half), made with a random key that is replaced every day, so
        a visitor is counted once. After the day ends, that day&apos;s hashes are deleted and its key is discarded,
        leaving only the daily total.
      </p>

      <h3>Summary of Browser Local Storage</h3>
      <p>
        Your browser stores local state only so gameplay works without an account: your Sandlab 3.0 Codex discoveries
        and daily story clears, your sound toggle, any legacy Spill puzzle stars or best results, and the random device
        id or player id described above if you visit legacy Spill routes. Clearing your browser site data removes all
        of it immediately.
      </p>

      <h2>Advertising, Cookies &amp; Regional Privacy Rights (GDPR / CCPA)</h2>
      <p>
        Some editorial text pages on this site—such as the <Link href="/guide">Field Guide</Link>, the{' '}
        <Link href="/recipes">Reaction Compendium</Link>, <Link href="/puzzles">Daily Puzzle Notes</Link>, the{' '}
        <Link href="/changelog">Studio Changelog</Link>, articles under <Link href="/learn">Learn</Link>, the{' '}
        <Link href="/materials">Materials Reference</Link>, and the <Link href="/about">About</Link> page—include the
        Google AdSense verification script and may display advertisements once approved. Google and its partners may
        use cookies or local signals to serve ads based on your prior visits to this and other websites. You can opt
        out of personalised advertising at <a href="https://adssettings.google.com">Google Ads Settings</a>, visit{' '}
        <a href="https://www.aboutads.info/choices/">aboutads.info</a> for industry opt-out tools, and review how
        Google uses partner-site data at{' '}
        <a href="https://policies.google.com/technologies/partner-sites">
          policies.google.com/technologies/partner-sites
        </a>
        . The live Sandlab 3.0 Glass Terrarium canvas (<a href="/">/</a>), Daily Challenge screen (
        <a href="/daily">/daily</a>), <Link href="/gallery">Gallery Showcase</Link>, and policy pages (/privacy,
        /terms, /contact) never display advertisements.
      </p>
      <p>
        Visitors in the European Economic Area, United Kingdom, and California retain rights under GDPR and CCPA/CPRA
        to request access to or deletion of any stored content associated with them. Because Sandlab operates without
        user accounts or personal profiles, gameplay progress lives exclusively in your own browser storage and can be
        cleared anytime. For any deletion or privacy inquiry, email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Hosting &amp; Infrastructure</h2>
      <p>
        Sandlab is hosted on Cloudflare. Like any web host, Cloudflare processes your IP address and standard HTTP
        request headers to deliver static assets securely and protect the service from abuse under its own privacy
        policy.
      </p>
    </ContentShell>
  )
}
