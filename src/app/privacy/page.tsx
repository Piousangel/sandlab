import ContentShell from '@/components/ContentShell'
import { CONTACT_EMAIL } from '@/lib/site'
import { seoMetadata } from '@/lib/seo-meta'
import { PRIVACY_MAIN_UPDATED } from '@/lib/hub-lastmod'

// 검색 제목·설명·canonical·공유 미리보기 = src/lib/seo-meta.ts 표(#409)
export const metadata = seoMetadata('/privacy')

const h2 = { fontSize: 20, marginTop: 28 } as const

// 화면의 'Last updated' = sitemap lastmod와 같은 값(#477, src/lib/hub-lastmod.ts PRIVACY_MAIN_UPDATED)
const UPDATED = new Date(`${PRIVACY_MAIN_UPDATED.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// 이 쪽의 전송·저장 문장은 src/app/privacy/page.test.tsx가 실제 전송 본문·저장 SQL과 대조한다(#477). 코드가 필드를 더하면 그 테스트가 빨강이다.

export default function Page() {
  return (
    <ContentShell ads={false}>
      <h1 style={{ fontSize: 30, lineHeight: 1.2, margin: '0 0 12px' }}>Privacy</h1>
      <p style={{ opacity: 0.7, fontSize: 14 }}>Last updated: {UPDATED}</p>
      <p>
        Sandlab has no accounts and no sign-up. This page lists everything the site stores and why. If
        something here is unclear, email <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: '#eef1f6' }}>{CONTACT_EMAIL}</a>.
      </p>
      <h2 style={h2}>Scenes you publish</h2>
      <p>
        When you press Publish, the scene data, the title you typed, a thumbnail image, the time you
        published and, for a remix, which scene it was remixed from are stored on our server so the gallery
        can show them. If you chose a display name, the name and a random creator id are stored with the
        scene too. That id is public: it links all scenes published under your name and powers your creator
        profile and the Top Creators list. It is generated in your browser and is not connected to any
        account, email or device identifier. Published scenes are public. To have a scene removed, email us
        with its link.
      </p>
      <h2 style={h2}>Votes and rate limits</h2>
      <p>
        To stop one person from voting many times or flooding the gallery, we store a shortened hash of
        your IP address (the first 12 bytes of a SHA-256 digest) alongside votes, uploads and the first clear
        of each puzzle level, instead of the address itself. It is used only to enforce those limits.
      </p>
      <h2 style={h2}>Usage statistics</h2>
      <p>
        We count a few events, such as your first pour on the home page in a visit, a puzzle being started
        or solved, a shared link being opened, a scene being published, a vote being cast or the support link
        being clicked. Each count records the event type, the website that linked to us, your country as
        reported by our hosting provider, Cloudflare, and, where relevant, which scene or puzzle it was
        about. Some counts also carry a small number or two about the event, such as the moves and time of a
        clear, why a run failed and on which attempt, which hint was opened or how long the first move took;
        a few record whether the page was opened inside the KakaoTalk or Instagram app, or which share button
        was used. Every count your browser sends also carries a random device id; publishing, voting and
        opening a shared link are counted by our server and carry no id. That id is generated in your
        browser and is not connected to any account, email or IP address. It is used only to measure usage,
        such as how many different devices played each week. Clearing your browser data replaces it with a
        new one.
      </p>
      <h2 style={h2}>Puzzle clears</h2>
      <p>
        When you clear a Spill puzzle level, including the daily, your browser sends the level and its
        version, your number of moves, how long the run took and a random player id. The player id is
        generated in your browser and is not connected to any account or email. For the first clear of each
        level under that player id, our server stores the level, the player id, the shortened IP hash
        described above and the time it arrived, so each player is counted once per level and no more than
        40 clears an hour are recorded from one address. The moves and the time, in half-second steps, are
        added to a tally for that level that holds no id. Later clears of the same level are not stored.
      </p>
      <h2 style={h2}>Visitor count</h2>
      <p>
        The home page shows how many people visited that day. To count them, your browser sends one empty
        request per day (UTC) and remembers the date so it does not send another. Our server stores a keyed
        hash of your IP address (for IPv6, only the first half), made with a random key that is replaced every
        day, so a visitor is counted once. After the day ends, that day&apos;s hashes are deleted and its key
        is discarded, leaving only the total.
      </p>
      <h2 style={h2}>Stored in your browser</h2>
      <p>
        Your browser keeps a few things locally so the site remembers you without an account: your display
        name and a random creator id if you set a name, the list of scenes you published, which scenes you
        have voted for, your puzzle stars, best results and clear counts, your daily records and strata, the
        random device id and player id described above, the sound setting, the date of the last visitor
        count, and a few flags so an intro is not shown twice or a count sent twice. The device id is sent with the usage counts and the player id
        with puzzle clears; your display name and creator id are sent when you publish, and a vote sends only
        the scene. The rest stays in your browser. Clearing your browser data removes all of it.
      </p>
      <h2 style={h2}>Advertising</h2>
      <p>
        Some text pages on this site, such as the articles under Learn, the materials guide, the level
        guides and the challenge list, may show ads served by Google AdSense.
        Google and its partners use cookies to serve ads based on your visits to this and other websites.
        You can turn off personalised advertising in{' '}
        <a href="https://adssettings.google.com" style={{ color: '#eef1f6' }}>Google Ads Settings</a>, and
        read how Google uses data at{' '}
        <a href="https://policies.google.com/technologies/partner-sites" style={{ color: '#eef1f6' }}>
          policies.google.com/technologies/partner-sites
        </a>
        . The sandbox canvas, the puzzle screens, the gallery and this page never show ads.
      </p>
      <h2 style={h2}>Hosting</h2>
      <p>
        Sandlab is hosted on Cloudflare. Like any web host, Cloudflare processes your IP address to deliver
        pages and protect the site from abuse, under its own privacy policy.
      </p>
    </ContentShell>
  )
}
