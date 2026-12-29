import { CONTACT_EMAIL, SITE, shareMeta } from '@/lib/site'

/**
 * 검색 결과에 보이는 제목·설명 표(카드 #409, D-1212-01). 키 = canonical 경로.
 *
 * 왜 따로 두나: 쪽의 h1·`<main>` 본문·JSON-LD는 지금 문자열(공략 제목, 글 제목, 재료 요약)을 그대로 쓴다.
 * 그 문자열을 고치면 `<main>` 해시가 바뀌어 AdSense T가 다시 시작된다(D-1204-02). 그래서 `<title>`·description·og만 여기서 바꾼다.
 * q = 겨냥한 검색어(자동완성·비슷한 사이트 제목으로 고른 것, PR #409 표). 내부 이름 'Spill'은 검색 수요가 없어 쓰지 않는다.
 * 표에 없는 쪽은 페이지가 넘긴 fallback(데이터 제목)을 쓰지만, sitemap의 쪽은 모두 행이 있어야 한다(seo-meta.test.ts 빠짐 검사, #480).
 * 새 판·공략·글을 내는 PR이 여기 행과 OG 카드(scripts/og/cards.mts → src/lib/og-cards.json)를 같이 넣는다.
 * 길이: title 30~60자, description 70~160자(seo-meta.test.ts).
 */
export type Seo = { title: string; description: string; q?: string }

const T = ' — Sandlab'

export const SEO: Readonly<Record<string, Seo>> = {
  // 홈·허브
  '/': {
    q: 'falling sand game online · sand simulator online',
    title: 'Sandlab 3.0 — Free Falling Sand Terrarium | Sandlab.app',
    description: 'Play Sandlab 3.0 in your browser: discover 44 emergent physics elements, explore 3 living dioramas, solve 5 daily stories, and share trophy cards.',
  },
  '/guide': {
    q: 'sandlab 3.0 guide · 44 elements recipes',
    title: 'Sandlab 3.0 Field Guide: All 44 Elements & Recipes' + T,
    description: 'Complete player guide to Sandlab 3.0: 5 emergent ecosystems, 44-element reaction ledger, 5 daily alchemy story strategies, and workbench controls.',
  },
  '/recipes': {
    q: 'sandlab 3.0 recipes · 44 element reactions',
    title: 'Sandlab 3.0 Recipes: 44-Element Reaction Matrix' + T,
    description: 'Complete 44-element alchemy reaction compendium for Sandlab 3.0: weather cycles, living ecology, BFS circuits, optical prisms, and transmutation.',
  },
  '/puzzles': {
    q: 'sandlab daily puzzles · daily alchemy hints',
    title: 'Daily Story Puzzles: Engineering Notes & Hints' + T,
    description: 'Designer commentary, physical failure modes, and progressive spoiler-free hints for all five Sandlab 3.0 Daily Alchemy Story physics challenges.',
  },
  '/changelog': {
    q: 'sandlab changelog · sandlab 3.0 release notes',
    title: 'Sandlab Studio Changelog & Engineering Log' + T,
    description: 'Dated release history and stewardship notes for Sandlab from July 2026 through Sandlab 3.0: physics solvers, accessibility, and editorial guides.',
  },
  '/gallery': {
    q: 'sand art online · falling sand creations',
    title: 'Falling sand art: scenes to watch and remix' + T,
    description: 'Falling-sand art made in Sandlab, from lava cascades to glowing vines. Open any scene to watch it run, then pour over it to make your own version.',
  },
  '/daily': {
    q: 'daily puzzle game online · daily physics puzzle',
    title: 'Daily Alchemy Stories: 5 Physics Challenges' + T,
    description: 'Solve 5 sculpted visual story physics challenges in Sandlab 3.0: protect glass bridges, conjure rain clouds, shield circuits, and refract lasers.',
  },
  '/play': {
    q: 'physics puzzle games online · water puzzle game online',
    title: 'Physics puzzle games online: sand and water levels' + T,
    description: 'Free physics puzzles in your browser. Dig channels, open gates and light fuses so sand and water fill the pots. Three stars a level, works on phones.',
  },

  // learn
  '/learn': {
    q: 'how falling sand games work · how to make a falling sand game',
    title: 'How falling sand games work: simulation articles' + T,
    description: 'How to make a falling sand game, explained from a working one: the GPU block rule, water flow, sand piles, reactions and material tables, with tests.',
  },
  '/learn/margolus-falling-sand': {
    q: 'falling sand gpu · margolus neighborhood · compute shader falling sand',
    title: 'Falling sand on the GPU with a Margolus block rule' + T,
    description: 'Why falling sand is hard to run in parallel, how a Margolus 2×2 block cellular automaton avoids GPU races, and tests proving no grain is created or lost.',
  },
  '/learn/materials-as-data': {
    q: 'falling sand game elements · making a falling sand simulator',
    title: 'Falling sand elements as data: 18 materials, one table',
    description: 'How a falling sand game runs 18 elements with no per-element physics code: one shader reads one material table. How each row becomes behaviour, with tests.',
  },
  '/learn/history-of-falling-sand-games': {
    q: 'falling sand game original · history',
    title: 'History of falling sand games, from 2005 to today' + T,
    description: 'Where the falling sand game came from: a 2005 Java applet on a Japanese blog, the powder and sandbox games that followed, and what Sandlab took from them.',
  },
  '/learn/how-spill-puzzles-are-checked': {
    q: 'puzzle solver · how puzzle levels are tested',
    title: 'How a solver checks every physics puzzle before release',
    description: 'Before a Sandlab puzzle goes live, a script replays it hundreds to thousands of times: 16 seeds, shifted moves, every shortcut. What it checks and finds.',
  },
  '/learn/how-water-flows-in-spill': {
    q: '2d water simulation cellular automata · water simulation cellular automata',
    title: 'Water simulation with cellular automata: pressure and flow',
    description: 'How water flows in a cellular automaton: it remembers which way it was going, gets pushed sideways by the water above and settles on a gentle staircase.',
  },
  '/learn/spill-reaction-rules': {
    q: 'falling sand reactions · element reactions game',
    title: 'Falling sand reactions: 15 rules for burn, melt, dissolve',
    description: "The chemistry of Sandlab's puzzles is 15 contact rules and a burn timer. What each rule does, why those numbers were chosen, and measured burn times.",
  },
  '/learn/how-sand-piles-in-spill': {
    q: 'sand angle of repose · sandpile cellular automata',
    title: 'Why simulated sand piles at 45 degrees (angle of repose)',
    description: 'Two rules inside a 2×2 block give simulated sand a 45-degree angle of repose, trays that drain partway, and water rising by an exact amount. Measured.',
  },
  '/learn/ice-steam-and-lava': {
    q: 'what happens when lava touches water · lava and water make stone',
    title: 'Lava meets water: phase changes in a falling sand game',
    description: 'What happens when lava meets water without temperature: ice, steam and stone emerge from contact rules and timers. Measured crusts and melts.',
  },
  '/learn/acid-versus-stone': {
    q: 'acid dissolve stone simulation · cellular automaton randomness',
    title: 'Acid versus stone: how much rock one drop of acid eats',
    description: 'Each acid cell eats about four stone cells before dissolving. Why that average decides whether one drop bores through a slab, measured over 32 seeds.',
  },
  '/learn/measuring-puzzle-difficulty': {
    q: 'how to measure puzzle difficulty · puzzle difficulty rating',
    title: 'How to measure puzzle difficulty: random plans to Par−1',
    description: 'How Sandlab puts a number on puzzle difficulty: 1,000 random plans, a scripted player who knows the idea, and an exhaustive search one move short of Par.',
  },

  // 재료 — 원소마다 실제로 치는 질문(자동완성 'does acid dissolve stone'·'oil floats on water'·'lava and water make stone' 등)
  '/materials': {
    q: 'falling sand elements list · sandbox elements',
    title: 'Falling sand elements list: every material and reaction',
    description: 'Every element in Sandlab and how it reacts: how sand, water, lava, acid, fire and the rest move, and exactly what happens when any two of them touch.',
  },
  '/materials/stone': {
    q: 'does acid dissolve stone',
    title: 'Stone in falling sand: the solid only acid dissolves',
    description: 'Stone never moves and shrugs off fire and lava; only acid eats it, 15% per contact. Plus how water turns a lava river into stone, with experiments to try.',
  },
  '/materials/metal': {
    q: 'metal element sandbox · acid metal',
    title: 'Metal element: heat-proof, but acid cuts it' + T,
    description: 'Metal is a pale, heat-proof block in Sandlab. Fire and lava leave it intact, while acid cuts it faster than stone. Weight, reactions and experiments.',
  },
  '/materials/wood': {
    q: 'how wood burns · falling sand wood',
    title: 'How wood burns in a falling sand game' + T,
    description: 'Wood is a solid, flammable building block in Sandlab: fire and lava turn it into flame and acid eats it quickly. Burn speeds, reactions and things to try.',
  },
  '/materials/plant': {
    q: 'plant element sandbox',
    title: 'Plant element: grows into water, burns faster than wood',
    description: 'Plant is static green growth that slowly turns touching water into more plant and burns faster than wood. How it spreads, how it burns, and experiments.',
  },
  '/materials/ice': {
    q: 'ice melts lava · ice element',
    title: 'Ice in a sand simulator: freezes water, melts near lava',
    description: 'Ice is a faintly glowing solid that freezes neighbouring water and melts on contact with fire or lava, turning lava into stone. Odds and experiments.',
  },
  '/materials/sand': {
    q: 'sand physics · falling sand',
    title: 'Sand physics: how grains fall, pile and sink' + T,
    description: 'Sand is the reference powder of a falling sand game: it falls, piles into cones and settles under every lighter liquid. Its weight, rules and experiments.',
  },
  '/materials/salt': {
    q: 'salt dissolves in water',
    title: 'Salt dissolves in water: a falling sand experiment' + T,
    description: 'Salt behaves like sand until water touches it, then it slowly disappears. How one puddle can dissolve any amount of salt, and three experiments to try.',
  },
  '/materials/gunpowder': {
    q: 'gunpowder sandbox · gunpowder trail',
    title: 'Gunpowder in a sandbox: trails, fuses and flashes' + T,
    description: 'Gunpowder is a dark powder that flashes into fire at the touch of flame or lava and carries a burn along any trail. Reactions and experiments to try.',
  },
  '/materials/seed': {
    q: 'seed grows with water sandbox',
    title: 'Seed element: add water and watch it sprout' + T,
    description: 'Seed is a light green powder that sprouts into plant wherever water reaches it. How seeds fall and grow in Sandlab, what they react with, and what to try.',
  },
  '/materials/water': {
    q: 'falling sand water · water physics game',
    title: 'Water in a falling sand game: flow, steam, fire, lava',
    description: 'Water is the central liquid of Sandlab: it levels out, puts out fire, cools lava to stone and feeds slow reactions. Every rule, plus experiments to try.',
  },
  '/materials/oil': {
    q: 'oil floats on water',
    title: 'Oil floats on water and burns fast: falling sand oil',
    description: 'Oil is the lightest liquid in Sandlab: it floats on water and acid and catches fire readily. Why it sits on top, how fast it burns, and experiments to try.',
  },
  '/materials/acid': {
    q: 'what does acid dissolve',
    title: 'What acid dissolves in falling sand, and what stops it',
    description: 'Acid eats wood, metal and stone without being used up, and destroys itself only against water. Its odds per contact, what it cannot touch, and experiments.',
  },
  '/materials/lava': {
    q: 'lava and water make stone',
    title: 'Lava and water make stone: how lava works' + T,
    description: 'Lava is a heavy, glowing liquid that ignites wood, plant and oil without cooling, and turns to stone when water or ice reaches it. Odds and experiments.',
  },
  '/materials/fire': {
    q: 'how fire spreads · fire simulation',
    title: 'Fire in a sand simulator: rising, spreading, burning out',
    description: 'Fire is a short-lived, glowing gas that rises, spreads into fuel and burns out on its own. What catches, how fast, and experiments to try in Sandlab.',
  },

  // 정책·소개 — 브랜드 검색(동명 'SandLab' 게임과 구분: 'Sandlab.app')
  '/about': {
    q: 'sandlab.app · sandlab falling sand',
    title: 'About Sandlab.app: 44-Element Glass Terrarium Studio',
    description: 'Meet the independent developer behind Sandlab 3.0, a free 44-element emergent physics glass terrarium, daily story puzzles, and original field guides.',
  },
  '/privacy': {
    q: 'sandlab privacy',
    title: 'Privacy Policy: What Sandlab.app Stores and Why',
    description: 'How Sandlab.app protects privacy: local-only Codex saves, no accounts, hashed rate limits, visitor counts, and AdSense cookie choices.',
  },
  '/terms': {
    q: 'sandlab terms',
    title: 'Terms of Use for Sandlab.app and Community Gallery',
    description: 'Clear terms for using Sandlab 3.0, sharing RLE contraption seeds and trophy cards, publishing to the gallery, and requesting content removal.',
  },
  '/contact': {
    q: 'contact sandlab',
    title: 'Contact Sandlab.app: Support, Bugs & Feedback',
    description: 'Reach Piousangel at hello@sandlab.app for Sandlab 3.0 bug reports, contraption feedback, scene removal requests, and general studio support.',
  },
}

/**
 * Legacy /play/<id> and /play/<id>/guide SEO entries (routes remain live HTTP 200 with noindex, follow; pruned from sitemap.xml).
 */
export const LEGACY_PLAY_SEO: Readonly<Record<string, Seo>> = {
  // 레벨 — 쪽마다 장치·목표가 다른 문장(같은 틀 반복 금지)
  '/play/1-1': {
    q: 'dig water puzzle · water puzzle game',
    title: 'First Drop (1-1): a one-dig water puzzle' + T,
    description: 'The first Sandlab puzzle: a tank of water above dirt and an empty pot. Drag one straight dig, press Run and let gravity pour 300 cells into the pot.',
  },
  '/play/1-2': {
    q: 'water flow puzzle',
    title: 'Detour (1-2): send water down a staircase of ledges',
    description: 'In level 1-2 the pot sits far from the tank. Dig in the right place and the water walks down a run of ledges instead of dropping to the floor. Can you hit par?',
  },
  '/play/1-3': {
    q: 'water puzzle game online',
    title: 'Two Pots (1-3): split one water tank into two streams',
    description: 'Fill two pots from a single tank of water. Level 1-3 is about splitting the flow: two digs, two streams and a gem on the way. A free puzzle, no download.',
  },
  '/play/1-4': {
    q: 'sand puzzle game online',
    title: 'Hourglass (1-4): a sand puzzle where one hole jams' + T,
    description: 'Falling sand piles into a cone and clogs a single opening. In level 1-4 you dig through dirt to pour 180 cells of sand into the pot before the heap jams.',
  },
  '/play/1-5': {
    q: 'physics puzzle gate timing',
    title: 'Gatekeeper (1-5): time the gate, keep water off the skull',
    description: 'Water has to reach the pot but never the skull pot. In level 1-5 you dig, let falling sand wall off the danger, then tap the gate at the right moment.',
  },
  '/play/1-6': {
    q: 'sand and water physics game',
    title: 'Displacement (1-6): sink sand to push water up' + T,
    description: 'Heavy sand sinks through water and lifts it over a wall. Level 1-6 is a one-move displacement puzzle: cut the dirt in the right spot and watch the water rise.',
  },
  '/play/1-7': {
    q: 'sand and water puzzle',
    title: 'Two Taps (1-7): open the sand and water gates in order',
    description: 'Two gates, one spout of sand and one of water. In level 1-7 the order of your taps and the wait between them decide if the pot fills or the skull pot floods.',
  },
  '/play/1-8': {
    q: 'physics puzzle game online',
    title: 'Cascade (1-8): fill three stepped pots, physics puzzle',
    description: 'Everything from world 1 at once: three pots on a staircase, a skull pit to plug with sand, two gates and three gems. Dig, tap and race the clock for par.',
  },
  '/play/1-9': {
    q: 'water displacement puzzle',
    title: 'Overflow (1-9): sand sinks, water rises, mind the cut',
    description: 'Sand sinks and water rises, but in level 1-9 the tank is wide and the obvious cut never clears. Work out where the sand must land to lift water into the pot.',
  },
  '/play/1-10': {
    q: 'sand and water physics puzzle',
    title: 'Twin Cups (1-10): two cups, two cuts, one tray of sand',
    description: 'The world 1 finale: a long tray of sand over two sealed cups of water, and two pots that each need 100 cells. One cut fills only half. Where does the other go?',
  },
  '/play/2-1': {
    q: 'fire puzzle game · burn wood puzzle',
    title: 'Wooden Door (2-1): burn a plank door with one spark',
    description: 'World 2 starts with fire. A wooden plank holds back the water and you have a single spark. Fire rises, so where you place it decides whether the door burns.',
  },
  '/play/2-2': {
    q: 'fuse puzzle game',
    title: 'Fuse (2-2): one spark, two wooden doors, a fuse to lay',
    description: 'Two plank doors, two pots and only one spark. In level 2-2 you lay a fuse up to 12 tiles long so a single flame can reach both doors and free the water.',
  },
  '/play/2-3': {
    q: 'bridge building physics puzzle',
    title: 'Plank Bridge (2-3): build water a bridge over the pit',
    description: 'Water cannot jump a gap. In level 2-3 you drag one plank across the pit to give it a floor, and the height and slope of that bridge decide your time.',
  },
  '/play/2-4': {
    q: 'oil and water fire puzzle',
    title: 'Oil Film (2-4): light floating oil to open two tanks',
    description: 'A film of oil floats on the water and fire always flees upward. Level 2-4 asks where one spark can light the oil so the flame reaches both tanks.',
  },
  '/play/2-5': {
    q: 'ice puzzle game',
    title: 'Cold Plug (2-5): plug a drain with ice to raise water',
    description: 'Water leaves by the lowest hole first. In level 2-5 you place one block of ice to seal a drain so the basin rises to the outlet and skips the skull pot.',
  },
  '/play/2-6': {
    q: 'acid dissolve stone puzzle',
    title: 'Acid Test (2-6): dissolve the stone plug, not the dirt',
    description: 'Acid eats rock but only soaks dirt. Level 2-6 gives you one drop of acid, a stone plug and some dirt in the way. Pick the spot acid can actually open.',
  },
  '/play/2-7': {
    q: 'acid and water puzzle',
    title: 'Dry Well (2-7): melt stone before water cancels acid',
    description: 'Acid and water cancel each other out in a puff of steam. In level 2-7 you must strike the stone where the water arrives last, or your one drop is wasted.',
  },
  // 2-8·2-9(#480): 판에 이미 보이는 이름·목표·Par만 쓴다 — 장치·지형·풀이는 넣지 않는다
  '/play/2-8': {
    q: 'logic water puzzle game',
    title: 'Rain Check (2-8): a two-move water puzzle' + T,
    description: 'Level 2-8 Rain Check asks for 250 cells of water in the pot and not one drop in the skull pot. Par is two moves in 12.9 seconds. Free to play, no download.',
  },
  '/play/2-9': {
    q: 'water puzzle game two moves',
    title: 'Low Door (2-9): fill the pot, keep the skull pot dry',
    description: 'In level 2-9 Low Door the pot needs 250 cells of water while the skull pot must stay dry. Plan two moves, press Run and try to match par: 12.7 seconds.',
  },
  // 2-10(#439): 2-8·2-9와 같은 틀 — 판에 이미 보이는 이름·목표·Par만
  '/play/2-10': {
    q: 'sand and water puzzle game',
    title: 'Sand Scale (2-10): a two-spark water puzzle' + T,
    description: 'Level 2-10 Sand Scale asks for 440 cells of water in the pot and none in the skull pot. You get two sparks; par is two moves in 10.8 seconds. Free to play.',
  },
  // 2-11(#440): 2-8·2-9·2-10과 같은 틀 — 판에 이미 보이는 이름·목표·Par만
  '/play/2-11': {
    q: 'two-move water puzzle game',
    title: 'Stone Skin (2-11): a two-move water puzzle' + T,
    description: 'Level 2-11 Stone Skin asks for 300 cells of water in the pot. Plan two digs, press Run and try to match par in 4.6 seconds. Free to play, no download.',
  },

  // 공략 — '<이름> <id> walkthrough/solution'(자동완성 'sand puzzle game walkthrough'·'level N walkthrough' 꼴)
  '/play/1-1/guide': {
    q: 'First Drop 1-1 walkthrough',
    title: 'First Drop 1-1 walkthrough: one dig, three stars' + T,
    description: 'How to clear 1-1 First Drop with three stars: why a single dig is enough, where to cut so water reaches the pot fast, and how the gem pocket gets wet.',
  },
  '/play/1-2/guide': {
    q: 'Detour 1-2 walkthrough',
    title: 'Detour 1-2 walkthrough: let water ride the ledges' + T,
    description: 'Level 1-2 Detour, step by step: how water rides a staircase of ledges to a distant pot, and the one-tile choice that decides whether you get the gem star.',
  },
  '/play/1-3/guide': {
    q: 'Two Pots 1-3 solution',
    title: 'Two Pots 1-3 solution: two streams from one tank' + T,
    description: 'How to beat 1-3 Two Pots: feeding two pots from one water tank, why the middle plug is a trap for par, and how to collect the gem. Hints open one at a time.',
  },
  '/play/1-4/guide': {
    q: 'Hourglass 1-4 walkthrough',
    title: 'Hourglass 1-4 walkthrough: why one hole jams the sand',
    description: 'Falling sand piles into cones that block a single hole. This 1-4 Hourglass walkthrough shows how many openings you need and exactly where to put them.',
  },
  '/play/1-5/guide': {
    q: 'Gatekeeper 1-5 walkthrough',
    title: 'Gatekeeper 1-5 walkthrough: seal the skull pit with sand',
    description: 'Beat 1-5 Gatekeeper: why the skull pit fails the level, how falling sand plugs it for you, and the moment to open the gate so the water goes to the pot.',
  },
  '/play/1-6/guide': {
    q: 'Displacement 1-6 solution',
    title: 'Displacement 1-6 solution: sand pushes water uphill',
    description: 'Level 1-6 Displacement explained: heavy sand sinks through water and forces it over a wall into the pot. Where to cut, and why a wider cut beats the clock.',
  },
  '/play/1-7/guide': {
    q: 'Two Taps 1-7 walkthrough',
    title: 'Two Taps 1-7 walkthrough: which gate first, how long to wait',
    description: 'How to clear 1-7 Two Taps: two gates, a sand spout and a water spout. Why the order of your taps matters and how long to wait between them.',
  },
  '/play/1-8/guide': {
    q: 'Cascade 1-8 walkthrough',
    title: 'Cascade 1-8 walkthrough: three pots, three gems, par',
    description: 'Cascade 1-8, solved: open the route to three stepped pots, plug the skull pit in time, and why the gem star and the par star need separate runs.',
  },
  '/play/1-9/guide': {
    q: 'Overflow 1-9 solution',
    title: 'Overflow 1-9 solution: cut over the cup, not the pot',
    description: 'Overflow 1-9 uses the sand-and-water swap from 1-6 in a wide container, with a tempting cut that never clears. Where the cut really belongs, and why.',
  },
  '/play/1-10/guide': {
    q: 'Twin Cups 1-10 walkthrough',
    title: 'Twin Cups 1-10 walkthrough: where the second cut goes',
    description: 'Solving 1-10 Twin Cups: one long tray of sand, two cups of water, a cut for each. Why one cut fills only half the level and how cut width changes the clock.',
  },
  '/play/2-1/guide': {
    q: 'Wooden Door 2-1 walkthrough',
    title: 'Wooden Door 2-1 walkthrough: where one spark reaches',
    description: 'How to burn the plank door in 2-1 Wooden Door: fire only works close to the wood, so which spots light it, and why a spark placed too low fizzles out.',
  },
  '/play/2-2/guide': {
    q: 'Fuse 2-2 solution',
    title: 'Fuse 2-2 solution: one spark for two wooden doors' + T,
    description: 'Level 2-2 Fuse solved: lay one fuse that touches both plank doors, then light it with your single spark. Why a spark on its own never opens both pots.',
  },
  '/play/2-3/guide': {
    q: 'Plank Bridge 2-3 solution',
    title: 'Plank Bridge 2-3 solution: one plank, high and level',
    description: 'Plank Bridge 2-3, quick solution first: span the whole pit with one flat plank just under the ledge. Then why slopes, gaps and deep bridges cost you time.',
  },
  '/play/2-4/guide': {
    q: 'Oil Film 2-4 walkthrough',
    title: 'Oil Film 2-4 walkthrough: light the oil under the lid',
    description: 'How to solve 2-4 Oil Film: put the spark in the small air pocket under the lid, not on the open oil cup, so the flame reaches both tanks. Fire rises; use it.',
  },
  '/play/2-5/guide': {
    q: 'Cold Plug 2-5 solution',
    title: 'Cold Plug 2-5 solution: ice in the left drain' + T,
    description: 'Level 2-5 Cold Plug solved: wedge the ice block into the left floor hole so the basin rises to the side outlet. Why the pit on the right is a decoy.',
  },
  '/play/2-6/guide': {
    q: 'Acid Test 2-6 walkthrough',
    title: 'Acid Test 2-6 walkthrough: which plug can acid open?',
    description: 'Solving 2-6 Acid Test: drop the acid over the single stone plug, not the dirt hole under the tap. Acid eats rock but leaves dirt alone, and that is the puzzle.',
  },
  '/play/2-7/guide': {
    q: 'Dry Well 2-7 solution',
    title: 'Dry Well 2-7 solution: open the hole water reaches last',
    description: 'Dry Well 2-7 walkthrough: water turns acid into steam, so skip the five holes under the faucet and melt the lone plug at the far end of the tunnel.',
  },
  // 2-8·2-9 공략(#480): 검색 결과에 답이 보이지 않게 쪽의 짜임(힌트 → 답)만 쓴다
  '/play/2-8/guide': {
    q: 'Rain Check 2-8 walkthrough',
    title: 'Rain Check 2-8 walkthrough: hints, then the answer' + T,
    description: 'Stuck on 2-8 Rain Check? This walkthrough starts with hints that open one at a time, so you can stop before the answer. Then the two-move solution for par.',
  },
  '/play/2-9/guide': {
    q: 'Low Door 2-9 solution',
    title: 'Low Door 2-9 solution: hints first, full answer after',
    description: 'How to clear 2-9 Low Door: open one hint at a time if a nudge is enough, or read on for the full answer and the way to reach par in 12.7 seconds.',
  },
  '/play/2-10/guide': {
    q: 'Sand Scale 2-10 walkthrough',
    title: 'Sand Scale 2-10 walkthrough: hints, then the answer',
    description: 'Stuck on 2-10 Sand Scale? Open the hints one at a time and stop when a nudge is enough, or read on for the two-spark answer and the way to reach par.',
  },
  '/play/2-11/guide': {
    q: 'Stone Skin 2-11 walkthrough',
    title: 'Stone Skin 2-11 walkthrough: hints, then the answer',
    description: 'Stuck on 2-11 Stone Skin? Open the hints one at a time and stop when a nudge is enough, or read on for the two-move answer and the way to reach par.',
  },

}

/** og:title·twitter:title = `<title>`에서 사이트 꼬리 ' — Sandlab'만 뺀 것(check:og TITLE_TAILS 규칙과 같다) */
export const ogTitleOf = (title: string) => (title.endsWith(T) ? title.slice(0, -T.length) : title)

type Extra = Omit<Parameters<typeof shareMeta>[0], 'title' | 'description' | 'path'>

/**
 * 쪽 메타 한 벌: title·description·canonical·openGraph·twitter.
 * 표에 없으면 fallback — 레벨·공략·글·재료처럼 데이터에서 쪽이 늘어나는 곳만 넘긴다. 고정 쪽은 표에 꼭 있어야 한다(없으면 빌드 실패).
 */
export function seoMetadata(path: string, fallback?: Seo, extra: Extra = {}) {
  const s = SEO[path] ?? LEGACY_PLAY_SEO[path] ?? fallback
  if (!s) throw new Error(`seo-meta: ${path}의 제목·설명이 표에 없다`)
  const { title, description } = s
  return {
    title,
    description,
    alternates: { canonical: path },
    ...shareMeta({ title: ogTitleOf(title), description, path, ...extra }),
  }
}

/**
 * 홈 구조화 데이터: 사이트 이름(WebSite)·조직(Organization). 동명 게임 'SandLab'과 검색에서 구분되게
 * 'Sandlab.app'을 다른 이름으로 싣고, sameAs는 사이트에 이미 링크된 공개 계정만(D-1212-01, #409).
 */
export const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      name: 'Sandlab',
      alternateName: 'Sandlab.app',
      url: `${SITE}/`,
      publisher: { '@id': `${SITE}/#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Sandlab',
      alternateName: 'Sandlab.app',
      url: `${SITE}/`,
      logo: `${SITE}/icon.png`,
      email: CONTACT_EMAIL,
      sameAs: ['https://github.com/Piousangel/sandlab', 'https://ko-fi.com/piousangel'],
    },
  ],
} as const
