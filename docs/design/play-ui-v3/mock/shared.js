/*
 * /play UI v3 목업 공용 — 카드 #159(stage:prepro). 제품 코드 아님(src 미사용, 빌드 그래프 밖).
 * 일러스트급 아이콘(SVG 그라데이션·면·하이라이트)과 목업 데이터. 레벨 id·이름은 라이브와 같다(데이터 불변).
 * 화면 선택: ?screen=select|hud|result  (캡처 스크립트가 390·1440에서 각각 연다)
 */
window.V3 = (() => {
  const W1 = ['First Drop', 'Detour', 'Two Pots', 'Hourglass', 'Gatekeeper', 'Displacement', 'Two Taps', 'Cascade', 'Overflow', 'Twin Cups']
  const W2 = ['Wooden Door', 'Fuse', 'Plank Bridge', 'Oil Film', 'Cold Plug']
  // 진단 캡처와 같은 진행(17/30): 1-8이 '다음 방'
  const STARS = { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 2, '1-5': 3, '1-6': 1, '1-7': 2 }
  const worlds = [
    { n: 1, name: 'Flow', blurb: 'Water finds the lowest way down.', levels: W1.map((name, i) => ({ id: `1-${i + 1}`, name, open: true })) },
    { n: 2, name: 'Spark', blurb: 'Heat changes what holds and what gives.', levels: W2.map((name, i) => ({ id: `2-${i + 1}`, name, open: i === 0 })), lock: 'Earn 20 stars in World 1', soon: 2 },
  ]
  for (const w of worlds) {
    for (const l of w.levels) l.stars = STARS[l.id] ?? 0
    w.got = w.levels.reduce((n, l) => n + l.stars, 0)
    w.total = w.levels.length * 3
  }
  const next = '1-8'
  const thumb = (id) => `../../../../public/ui-next/levels/${id}.png`
  let uid = 0
  const u = (p) => `${p}${++uid}`

  /** 별 — 모래 유리를 녹여 만든 호박색 별. 면 4개 + 위 하이라이트 + 아래 그림자. 빈 별 = 판에 눌린 홈(socket). */
  function star(full, size = 24, opts = {}) {
    const g = u('sg'), h = u('sh')
    const P = 'M12 1.6l3.05 6.5 7.05.86-5.2 4.86 1.36 6.98L12 17.3l-6.26 3.5 1.36-6.98L1.9 8.96l7.05-.86z'
    if (!full && opts.engraved)
      // 라운드 2: 빈 별 = 판에 눌린 '홈'(음각) — 윤곽선 + 안쪽 그림자 + 아래 반사. 채운 별과 형태(속이 빔)로 구분된다.
      return `<svg class="v3-star is-empty" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
        <path d="${P}" transform="translate(0 .9)" fill="none" stroke="${opts.dark ? 'rgba(243,213,140,.35)' : 'rgba(255,255,255,.9)'}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="${P}" fill="${opts.dark ? 'rgba(0,0,0,.35)' : 'rgba(124,82,23,.10)'}" stroke="${opts.dark ? 'rgba(243,213,140,.55)' : '#9C7A4C'}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M5 9.4l5-.6 2-4.4" fill="none" stroke="${opts.dark ? 'rgba(0,0,0,.6)' : 'rgba(92,60,20,.45)'}" stroke-width="1.1" stroke-linecap="round"/>
      </svg>`
    if (!full)
      return `<svg class="v3-star is-empty" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
        <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${opts.dark ? '#0d0b09' : '#b9a688'}"/><stop offset="1" stop-color="${opts.dark ? '#2a241e' : '#e4d7c0'}"/></linearGradient></defs>
        <path d="${P}" fill="url(#${g})" stroke="${opts.dark ? 'rgba(239,230,214,.16)' : 'rgba(42,33,24,.28)'}" stroke-width=".9" stroke-linejoin="round"/>
        <path d="M12 3.4l2.5 5.3" stroke="${opts.dark ? 'rgba(0,0,0,.5)' : 'rgba(42,33,24,.22)'}" stroke-width=".8" fill="none"/>
      </svg>`
    return `<svg class="v3-star is-full" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="${g}" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#FFE7A3"/><stop offset=".45" stop-color="#F2B441"/><stop offset="1" stop-color="#C7701A"/></linearGradient>
        <linearGradient id="${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <path d="${P}" transform="translate(0 1.1)" fill="#6B3A0C" opacity=".55"/>
      <path d="${P}" fill="url(#${g})" stroke="#8A4A10" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M12 1.6L12 12 22.1 8.96 15.05 8.1z" fill="#FFF3CC" opacity=".38"/>
      <path d="M12 12L18.26 20.8 16.9 13.82 22.1 8.96z" fill="#8A4A10" opacity=".22"/>
      <path d="M12 12L5.74 20.8 12 17.3z" fill="#8A4A10" opacity=".14"/>
      <path d="M9.2 7.6l2.8-5.2 1.3 2.8" stroke="url(#${h})" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="9.3" cy="9.6" r="1.1" fill="#fff" opacity=".7"/>
    </svg>`
  }

  /** 자물쇠 — 황동 몸통(그라데이션·리벳·열쇠 구멍) + 강철 고리. */
  function lock(size = 40) {
    const b = u('lb'), s = u('ls')
    return `<svg class="v3-lock" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="${b}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3D58C"/><stop offset=".5" stop-color="#C9963F"/><stop offset="1" stop-color="#7C5217"/></linearGradient>
        <linearGradient id="${s}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6E6A64"/><stop offset=".4" stop-color="#E7E2D8"/><stop offset="1" stop-color="#5A564F"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="36.5" rx="12" ry="2.2" fill="#000" opacity=".28"/>
      <path d="M12.5 18v-5.2a7.5 7.5 0 0 1 15 0V18" fill="none" stroke="#2B2620" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M12.5 18v-5.2a7.5 7.5 0 0 1 15 0V18" fill="none" stroke="url(#${s})" stroke-width="3.4" stroke-linecap="round"/>
      <rect x="7.5" y="16.5" width="25" height="18.5" rx="4.5" fill="#5A3A0E"/>
      <rect x="7.5" y="16" width="25" height="18" rx="4.5" fill="url(#${b})"/>
      <rect x="8.6" y="17" width="22.8" height="3" rx="1.5" fill="#FFF1C4" opacity=".55"/>
      <circle cx="10.8" cy="31" r=".9" fill="#7C5217"/><circle cx="29.2" cy="31" r=".9" fill="#7C5217"/>
      <path d="M20 22.2a2.3 2.3 0 0 1 1.3 4.2l.7 3.6h-4l.7-3.6a2.3 2.3 0 0 1 1.3-4.2z" fill="#2B1C08"/>
    </svg>`
  }


  /** 라운드 2 잠금: 놋쇠 걸쇠판 — 사암 액자에 리벳으로 박힌 판 + 열쇠 구멍. 고리(shackle) 없음 = 이모지 자물쇠와 다른 형태. */
  function latch(size = 44) {
    const b = u('tb'), e = u('te')
    return `<svg class="v3-latch" width="${size}" height="${size * 1.15}" viewBox="0 0 40 46" aria-hidden="true">
      <defs>
        <linearGradient id="${b}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DE9C"/><stop offset=".45" stop-color="#C9963F"/><stop offset="1" stop-color="#6E4512"/></linearGradient>
        <radialGradient id="${e}" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#140C04"/><stop offset="1" stop-color="#3A2408"/></radialGradient>
      </defs>
      <path d="M6 4h28a3 3 0 0 1 3 3v24c0 5-8 12-17 13C11 43 3 36 3 31V7a3 3 0 0 1 3-3z" transform="translate(0 1.6)" fill="#3E2608" opacity=".55"/>
      <path d="M6 4h28a3 3 0 0 1 3 3v24c0 5-8 12-17 13C11 43 3 36 3 31V7a3 3 0 0 1 3-3z" fill="url(#${b})" stroke="#5A3A0E" stroke-width="1"/>
      <path d="M7.5 7.5h25v22.8c0 3.6-6 9-12.5 9.8-6.5-.8-12.5-6.2-12.5-9.8z" fill="none" stroke="#FFF0C2" stroke-width="1" opacity=".55"/>
      <path d="M7.5 8.5h25v21.8c0 3.6-6 9-12.5 9.8" fill="none" stroke="#6E4512" stroke-width=".8" opacity=".6"/>
      ${[[8, 9], [32, 9], [8, 30], [32, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#7C5217"/><circle cx="${x - .4}" cy="${y - .5}" r=".7" fill="#FFF0C2" opacity=".8"/>`).join('')}
      <path d="M20 14a4 4 0 0 1 2.3 7.3l1.3 7.2h-7.2l1.3-7.2A4 4 0 0 1 20 14z" fill="url(#${e})"/>
      <path d="M17 29h6" stroke="#FFF0C2" stroke-width=".8" opacity=".5"/>
    </svg>`
  }

  /** 보석 — 청록 결정, 면 3단. */
  function gem(size = 22, got = true) {
    const g = u('gg')
    return `<svg class="v3-gem" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" ${got ? '' : 'opacity=".45"'}>
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8FFF4"/><stop offset=".5" stop-color="#3CC7C0"/><stop offset="1" stop-color="#127A7E"/></linearGradient></defs>
      <path d="M5 3.5h14l3.5 5L12 21.5 1.5 8.5z" fill="url(#${g})" stroke="#0B4F53" stroke-width="1" stroke-linejoin="round"/>
      <path d="M1.5 8.5h21M8 3.5l-1.6 5L12 21.5l5.6-13-1.6-5" fill="none" stroke="#0B4F53" stroke-width=".7" opacity=".7"/>
      <path d="M6.4 8.5h11.2L12 21.5z" fill="#fff" opacity=".14"/>
      <path d="M5.6 4.6l2-.1-1 3z" fill="#fff" opacity=".8"/>
    </svg>`
  }

  /** 항아리 게이지 — 채움 비율 f(0~1)만큼 물이 찬 도자기 항아리. */
  function pot(f = 0, size = 40) {
    const b = u('pb'), w = u('pw'), c = u('pc')
    const top = 34 - 22 * f
    return `<svg class="v3-pot" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="${b}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8E4E2A"/><stop offset=".35" stop-color="#D8875A"/><stop offset="1" stop-color="#6D3618"/></linearGradient>
        <linearGradient id="${w}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED8FF"/><stop offset="1" stop-color="#2E6FD9"/></linearGradient>
        <clipPath id="${c}"><path d="M11 10h18l3 7-1 13a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5L8 17z"/></clipPath>
      </defs>
      <ellipse cx="20" cy="37.5" rx="11" ry="1.8" fill="#000" opacity=".22"/>
      <path d="M11 10h18l3 7-1 13a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5L8 17z" fill="url(#${b})" stroke="#4A230E" stroke-width="1.1"/>
      <g clip-path="url(#${c})"><rect x="6" y="${top}" width="28" height="40" fill="url(#${w})"/><rect x="6" y="${top}" width="28" height="1.4" fill="#E6F6FF" opacity=".9"/></g>
      <rect x="9.5" y="6.5" width="21" height="4.5" rx="1.6" fill="#B8683E" stroke="#4A230E" stroke-width="1.1"/>
      <path d="M12.5 13v15" stroke="#FFE2C8" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
    </svg>`
  }

  /** 모래시계(곧 공개) — 유리 + 흐르는 모래. */
  function hourglass(size = 28) {
    const s = u('hs')
    return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">
      <defs><linearGradient id="${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D79A"/><stop offset="1" stop-color="#C99A4A"/></linearGradient></defs>
      <rect x="5" y="2" width="18" height="3" rx="1.2" fill="#7A5520"/><rect x="5" y="23" width="18" height="3" rx="1.2" fill="#7A5520"/>
      <path d="M7.5 5h13c0 5-5 6.5-5 9s5 4 5 9h-13c0-5 5-6.5 5-9s-5-4-5-9z" fill="rgba(255,255,255,.35)" stroke="#5E5040" stroke-width="1"/>
      <path d="M10 8.5h8c-.6 2-3 3-4 4.8-1-1.8-3.4-2.8-4-4.8zM9 22.5c.5-2.5 3-3.2 5-3.6 2 .4 4.5 1.1 5 3.6z" fill="url(#${s})"/>
      <path d="M14 13.4v5.4" stroke="#C99A4A" stroke-width=".9" stroke-dasharray="1 1"/>
    </svg>`
  }

  /** 단순 선 아이콘(도구·이동) — 라이브 아이콘 세트와 같은 무게, 목업용 최소 셋. */
  const line = {
    back: '<path d="M15 5l-7 7 7 7" />',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12h-2" transform="translate(0 -6)"/>',
    retry: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>',
    menu: '<path d="M4 7h16M4 12h12M4 17h16"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    hand: '<path d="M7 12V6a1.5 1.5 0 0 1 3 0v5M10 11V4.5a1.5 1.5 0 0 1 3 0V11M13 11V5.5a1.5 1.5 0 0 1 3 0V12M16 12V8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.5 14a1.6 1.6 0 0 1 2.6-1.8L7 13.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  }
  function icon(name, size = 22, cls = '') {
    return `<svg class="v3-i ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${line[name]}</svg>`
  }
  /** 삽(Dig) — 도구 트레이용 2색 일러스트. */
  function shovel(size = 30) {
    const m = u('sm')
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
      <defs><linearGradient id="${m}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EDEFF2"/><stop offset="1" stop-color="#7D858F"/></linearGradient></defs>
      <path d="M21.5 4.5l6 6-2 2-6-6z" fill="#8A5A2B" stroke="#3E2610" stroke-width="1"/>
      <path d="M20.5 8.5l-8 8" stroke="#A8743E" stroke-width="3" stroke-linecap="round"/>
      <path d="M13.5 13.5l5 5-6.2 6.2a5 5 0 0 1-7 0 5 5 0 0 1 0-7z" fill="url(#${m})" stroke="#3B4048" stroke-width="1.1"/>
      <path d="M8 19l3-3" stroke="#fff" stroke-width="1.2" opacity=".7" stroke-linecap="round"/>
    </svg>`
  }
  /** 붓기(Run) — 물방울이 떨어지는 주전자 입. */
  function pour(size = 26) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 26 26" aria-hidden="true">
      <path d="M3 6h12l3 3h4a1 1 0 0 1 0 2h-5l-3-2H3z" fill="#fff"/>
      <path d="M20.5 13.5c1.6 2.3 2.4 3.6 2.4 4.7a2.4 2.4 0 0 1-4.8 0c0-1.1.8-2.4 2.4-4.7z" fill="#fff"/>
      <path d="M19.8 17.6a1 1 0 0 0 1 1" stroke="#C4520F" stroke-width=".9" fill="none" stroke-linecap="round"/>
    </svg>`
  }
  return { worlds, next, thumb, star, lock, latch, gem, pot, hourglass, icon, shovel, pour, screen: new URLSearchParams(location.search).get('screen') || 'select' }
})()
