import type { Article } from '@/lib/learn/types'

export const howSpillPuzzlesAreChecked: Article = {
  slug: 'how-spill-puzzles-are-checked',
  title: 'How every Spill puzzle is checked by a solver before it ships',
  description:
    'Before a Spill level goes live, a script replays it hundreds to thousands of times: 16 seeds, shifted moves, every shortcut. What it checks and finds.',
  summary:
    'Explains the thirteen checks a Spill level must pass before it ships: the designer\'s solution under sixteen seeds, moves nudged by one tile, taps shifted in time, and a search for any shorter answer. It also says plainly what the solver cannot judge, such as whether a level is interesting.',
  cover: { src: '/ui-next/levels/2-6.png', alt: 'The starting board of Spill level 2-6 Acid Test: a dark basin over a row of narrow sealed holes', width: 160, height: 240 },
  published: '2026-12-02',
  updated: '2026-12-17', // copy-audit-1217 사실 정정
  sections: [
    {
      heading: 'Why a physics puzzle needs a proof',
      paragraphs: [
        'Spill is the puzzle mode of Sandlab. Each level is a small falling-sand world, 160 cells wide and 240 tall, with water, sand, dirt and a few special materials. You get a short list of verbs: dig a line through dirt, drop a stamp of ice or acid or a spark, draw a line of fuse or plank, or tap a gate open while the water runs. You plan, press Run, and the simulation plays out. If enough of the right material settles in the target pots, you clear the level.',
        'A puzzle like this can go wrong in ways a hand-drawn puzzle cannot. The same plan may clear on one run and fail on the next if the simulation has hidden randomness. A level that took the designer five minutes to solve may have a one-move shortcut nobody saw. A gate tap may have to land on one exact frame, which is a reflex test, not a puzzle. And a Par time can be wrong if the designer\'s own solution was slow.',
        'So no Spill level ships on the designer\'s word. Every level in the repository goes through one script, pnpm spill:verify, which loads the level, replays it many times with variations and either passes all thirteen checks or fails the build. The same command runs in continuous integration on every pull request. Every level in Worlds 1 and 2 passes, and the run takes between about five seconds and twenty minutes per level, depending on how many plans the solver has to try.',
      ],
    },
    {
      heading: 'Determinism comes first',
      paragraphs: [
        'None of this works unless a replay is exact. The Spill simulation is a fixed-step simulation running at 60 ticks per second on the CPU, separate from the GPU sandbox on the home page. Randomness comes from a seeded generator, and each level stores its own salt. Given the same level, the same salt and the same list of moves, the simulation produces the same grid, down to the same hash, on any machine. Every move is recorded with the tick it happened on, so a run is just a level id plus a short list of tuples.',
        'The same property lets the game show the designer\'s solution as a replay that matches what you would get by placing those moves yourself. For the verifier it means a check is a pure function. Feed in a level and a plan, get back cleared or failed, the tick, the moves used and the gems collected. The verifier never looks at pixels.',
      ],
    },
    {
      heading: 'The thirteen checks',
      paragraphs: [
        'The thirteen checks answer four questions: does the designer\'s plan work, is there a shorter answer, can an imprecise hand still clear it, and is the Par time honest. The figure groups them that way.',
        'Below the figure are the check names and thresholds, exactly as they appear in src/lib/spill/verify/verify.ts:',
      ],
      figures: [
        {
          src: '/learn/how-spill-puzzles-are-checked/check-groups.svg',
          alt: 'The 13 verifier checks in four groups: designer plan works, no shorter answer, tolerant of clumsy hands, and an honest Par time, each with its threshold.',
          caption:
            'Check names and thresholds are imported from src/lib/spill/verify/verify.ts when the figure is drawn. A single failing check fails the build.',
          width: 640,
          height: 756,
        },
      ],
      code: `export const CHECK_IDS = [
  'dev-clears', 'dev-12s', 'par', 'idle-fails', 'salts-16', 'trigger-jitter', 'neighbor-60', 'timing-window', 'human-pace', 'gate-window', 'solver', 'par1-slow', 'gem-bypass',
] as const
export type CheckId = (typeof CHECK_IDS)[number]

export const DEV_MAX_TICKS = 720
export const SALT_COUNT = 16
export const JITTER_TICKS = 10
export const NEIGHBOR_MIN = 0.6
export const WINDOW_MIN_TICKS = 42
export const SOLVER_LIMIT = 5000`,
    },
    {
      heading: 'Does the intended solution work, and only it?',
      paragraphs: [
        'Every level carries a dev solution, the designer\'s own answer. dev-clears runs it once and dev-12s requires it to finish within 720 ticks, twelve seconds. Puzzles here are about planning, not waiting, so a level whose own answer drags is sent back. idle-fails does the opposite: it presses Run with no moves at all and demands a failure. Most levels stall out at 1.5 seconds. 1-7 Two Taps and 1-8 Cascade only fail at the 10-second mark, because water keeps moving behind their closed gates, and 2-3 Plank Bridge takes 15.6 seconds before the judge gives up. All still fail, which is the point.',
        'salts-16 replays the dev solution under sixteen other salts derived from the level\'s own. A plan that clears on one salt and fails on another means the level depends on luck. Every current level clears 16 of 16. On 1-1 First Drop the slowest of the sixteen finishes in 4.13 seconds against 4.07 for the main salt, so the variation is a few frames, not a different outcome.',
        'Then comes the solver. If Par is two moves, it tries to clear the level in one. Candidates are built from the level\'s own map: every dig line through dirt up to the verb\'s maximum length in eight directions, every line through empty tiles, every legal drop position, and every gate tap from tick 0 to 720 in steps of six. The solver takes every combination smaller than Par and runs each one. On 2-2 Fuse that is 4,326 single moves, exhaustively, and none of them clears. On 1-4 Hourglass it is 316, on 1-10 Twin Cups 130. If any combination clears, the check fails and prints the shortcut so the designer can see it.',
        'Exhaustive search has a ceiling. 1-8 Cascade has a Par of four moves, which means checking every three-move plan: 399,740 of them, plus 20,460 two-move plans. The verifier has a budget of 5,000 runs per level, so for 1-8 it samples about 2,370 plans at each size, finds no shortcut, and reports the result as sampled with a warning instead of claiming a proof. That level alone takes about eight and a half minutes. Proving deeper levels exhaustively is planned as a nightly job.',
      ],
    },
    {
      heading: 'Hands are clumsy: neighbour and timing checks',
      paragraphs: [
        'A puzzle that needs a pixel-perfect drag is unfair on a phone. neighbor-60 takes every placed move in the dev solution and shifts it one tile, four cells, in each of eight directions. At least 60 percent of the shifted plans that are still legal must clear. Most levels clear all of them: 1-1 clears 8 of 8 and 1-4 clears 16 of 16. 1-3 Two Pots clears 11 of 13. The tightest today is 2-3 Plank Bridge at 2 of 3, which is 67 percent and still passes.',
        'Gate taps get the same treatment in time. trigger-jitter moves each tap ten ticks earlier and later, one tick at a time, and every one of those 21 runs must clear. timing-window then widens the scan up to 90 ticks either way and measures the continuous window in which the tap still works. It must be at least 42 ticks, 0.7 seconds. In 1-5 Gatekeeper the tap works anywhere from tick 89 to beyond tick 190. In 1-7 Two Taps, the first gate is the tight one at 0.93 seconds.',
        'human-pace adds reaction time. The first tap must come at least 30 ticks after Run and later taps at least 20 ticks apart. The script also delays every tap by 45 ticks, about three quarters of a second, and the level must still clear. A designer can also declare the window in which a gate is meant to be tapped, and gate-window samples about 40 points across it to check that every one of them clears.',
        'The sketch below puts the space and time checks side by side. It is generic on purpose: it shows the rule applied to any move and any tap, not where a real level wants them.',
      ],
      figures: [
        {
          src: '/learn/how-spill-puzzles-are-checked/hand-tolerance.svg',
          alt: 'Sketch of the hand checks: a placed move shifted one tile in eight directions, and a gate tap with a ten-tick jitter band, a ninety-tick scan with a 42-tick window and a 45-tick delay.',
          caption:
            'Thresholds from verify.ts: 60 percent of legal one-tile shifts, every tick within ±10, a continuous window of at least 42 ticks inside a ±90 scan, and taps delayed by 45 ticks. Not drawn from any real level.',
          width: 640,
          height: 642,
        },
      ],
    },
    {
      heading: 'Par is measured, not chosen',
      paragraphs: [
        'Par has two parts, moves and seconds. The moves come from the dev solution, protected by the solver check. The seconds are computed. While running all the variations above, the verifier remembers every plan that cleared within Par moves, at a human pace and inside the declared windows. The fastest of those becomes the best known time. Par seconds is that time plus fifteen percent, rounded up to a tenth of a second. On 1-1 the best known clear is 244 ticks, so Par is 4.7 seconds. If a level file says anything else, the par check fails and prints the value it should be.',
        'Sometimes the search finds a faster answer than the designer did. In 1-7 Two Taps, tapping g1 at tick 30 and g2 at tick 52 clears in 380 ticks, while the dev solution takes 394. The script reports this as a warning. Par is already computed from the faster plan, so a player who finds it is rewarded rather than told they beat the designer by accident.',
        'For one-move levels there is an extra check, par1-slow. When Par is one move, the solver has nothing shorter to look for, so the question becomes whether Par time means anything. The verifier tries every single move and requires that at least one clear is slower than Par. On 1-1, 58 of 206 possible moves clear, and 49 of those are too slow for the time star. The level is easy to clear and harder to clear well, which is the intended shape for a first level.',
        'gem-bypass handles the gem star. If a level has gems, there must be a Par-move clear that misses at least one, so collecting the gem is a real choice. Levels without gems pass trivially.',
      ],
    },
    {
      heading: 'What the solver cannot tell us',
      paragraphs: [
        'A passing report says a level is fair, stable and has no shortcut. It does not say the level is interesting. The numbers in the 1-move levels show why: on 2-1 Wooden Door, 33 of 2,002 possible moves clear, and someone who tries spots one at a time will find one. That is search, not thought. Early in December the team counted that ten of the seventeen levels have a Par of one move, and set a new rule for levels from 2-8 on: harder tiers need a Par of at least two, no clear at Par minus one in an exhaustive search, a random-plan clear rate of five percent or less and, in many of them, an obvious first move that fails.',
        'The solver also places all setup moves at tick 0, because that is how the game applies them when you press Run. Gate taps are the only moves with timing. That keeps the search space small enough to finish in continuous integration, and it is one reason the game tracks the difference between placing moves and tapping gates carefully.',
        'Finally, no script can say whether a player understood why they failed. That part is still tested the old way, by watching people play. The verifier only makes sure that when they do understand, the level keeps its promise.',
      ],
    },
  ],
  sources: [
    { label: 'Sandlab repository: src/lib/spill/verify/verify.ts (checks and thresholds)', url: '' },
    { label: 'Sandlab repository: src/lib/spill/verify/candidates.ts (solver candidates)', url: '' },
    { label: 'Sandlab repository: src/lib/spill/play/score.ts (Par from best known time)', url: '' },
    { label: 'pnpm spill:verify report for the 17 World 1–2 levels, 2026-12-02', url: '' },
  ],
}
