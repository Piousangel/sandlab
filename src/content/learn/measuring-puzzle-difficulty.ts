import type { Article } from '@/lib/learn/types'

export const measuringPuzzleDifficulty: Article = {
  slug: 'measuring-puzzle-difficulty',
  title: 'Measuring how hard a Spill level is: random players, knowers and Par minus one',
  description:
    'How Sandlab puts a number on puzzle difficulty: 1,000 random plans, a scripted player who knows the idea, and an exhaustive search one move short of Par.',
  summary:
    'Explains the numbers used to grade a puzzle level: the share of a thousand random plans that clear, the share of plans a player who knows the idea would try, an exhaustive search one move short of Par, decoys and solution clusters.',
  cover: { src: '/learn/measuring-puzzle-difficulty/random-clear-rate.svg', alt: 'Bar chart of the random-plan clear rate for each of the seventeen Spill levels published as of 2 December 2026', width: 680, height: 436 },
  published: '2026-12-17',
  updated: '2026-12-17',
  sections: [
    {
      heading: 'Fair is not the same as hard',
      paragraphs: [
        'Spill is the puzzle mode of Sandlab: each level is a small falling-sand scene with water, sand and a few special materials, and you get a short list of moves, such as digging through dirt, dropping a spark or ice, drawing a fuse, or tapping a gate open. Par is the number of moves the designer\'s solution uses, and a gem is an optional bonus target. A salt is the random seed each level carries, and a tick is one sixtieth of a second of simulation.',
        'Every Spill level already passes a long list of fairness checks before it ships: the designer\'s solution clears on sixteen salts, nudging a placement by one tile still works, gate taps have a comfortable time window, and no plan shorter than Par clears. A separate article covers those checks. They answer one question: will the level keep its promise to a player who understands it?',
        'They do not say whether the level asks for any understanding at all. In early December the team looked at the seventeen levels published at the time, all in Worlds 1 and 2, and found that ten had a Par of one move. Several could be cleared by tapping around until something worked. So a second tool was written to put numbers on difficulty itself, and a set of tiers was agreed with thresholds attached. This article is about what that tool measures, what it found, and where its numbers stop meaning anything.',
      ],
    },
    {
      heading: 'Where the plans come from',
      paragraphs: [
        'All the measurements share one candidate grid, the same one the fairness solver uses. For a given level it lists every move a player could make: each dig line through dirt up to the tool\'s maximum length in eight directions, each legal drop spot, each line of fuse or plank through empty tiles, and each gate tap in the first twelve seconds, at tenth-of-a-second steps. A plan is a combination of these moves.',
        'The size of that space varies wildly. 1-6 Displacement has 26 candidate moves and Par 1, so there are 26 one-move plans. 2-3 Plank Bridge also has Par 1, but its plank line can start and end in many places, giving 13,363 candidates. 2-2 Fuse has 4,326 candidates and Par 2, which makes 9,354,975 two-move combinations before verb limits are applied. Most of those are illegal, because the level allows only one spark and one fuse line, which is why its random sample below contains only 139 legal plans out of 1,000.',
      ],
      figures: [
        {
          src: '/learn/measuring-puzzle-difficulty/plan-space.svg',
          alt: 'Log-scale bar chart of Par-move plan combinations for each of the seventeen levels published as of 2 December, from 26 for 1-6 to 4,141,610 for 1-8 Cascade and 9,354,975 for 2-2 Fuse; Par-2 and higher levels in orange.',
          caption: 'Computed from the solver\'s candidate grid for each of the seventeen levels published as of 2 December 2026. Orange bars are levels with Par of two or more moves.',
          width: 640,
          height: 450,
        },
      ],
    },
    {
      heading: 'M1: nothing shorter than Par, proven',
      paragraphs: [
        'The first measure looks for a clear with fewer moves than Par: doing nothing, every single move, every pair of moves, and so on up to Par minus one. It also tries every subset of the designer\'s own solution. The budget is 6,000 simulations per level. If the full space fits in the budget the result is a proof; if not, the tool samples and marks the result as not exhaustive.',
        'In the baseline run of 2 December, the answer for all seventeen levels then published was no shortcut. On sixteen of them it was a proof. 2-2 Fuse needed every one of its 4,326 single moves tried and none cleared. The exception was 1-8 Cascade, with Par 4: every single move was tried, but the three-move plans alone number 399,740, so the tool sampled the two- and three-move plans, 6,013 shorter plans in all, and found nothing, which is evidence, not proof. For new levels the rule is stricter: the search must be exhaustive, and a new level whose Par minus one space does not fit the budget fails the check until the search is made cheaper. When the baseline was measured, that work, pruning equivalent placements and running deep searches nightly, was planned as a separate job.',
      ],
    },
    {
      heading: 'M2: a thousand random players',
      paragraphs: [
        'The second measure imagines a player with no idea what the level is about. It draws 1,000 plans of exactly Par moves from the candidate grid, using the level\'s own salt as the random seed, throws away illegal ones and counts how many of the rest clear. If there are fewer than 1,000 possible plans, it runs all of them.',
        'The chart below shows the result for the seventeen levels published as of 2 December. Their median was 7.0 percent. 1-6 Displacement clears with 24 of its 26 one-move plans, 92.3 percent: almost any cut over the sand works. 1-7 Two Taps clears 61.1 percent of random tap pairs, 1-5 Gatekeeper 46.4. At the other end, 2-2 Fuse clears 0 of 139 legal random plans and 2-3 Plank Bridge 2 of 1,000.',
      ],
      figures: [
        {
          src: '/learn/measuring-puzzle-difficulty/random-clear-rate.svg',
          alt: 'Bar chart of random-plan clear rates for the 17 levels published as of 2 December, from 92.3 percent for 1-6 Displacement down to 0 percent for 2-2 Fuse, with seven levels at or under the dashed 5 percent mid-tier line.',
          caption: 'From the committed report src/lib/spill/levels/difficulty.json (measured 2026-12-02). Orange bars are at or under the 5 percent ceiling for the mid tier. In brackets: clears out of legal random plans.',
          width: 680,
          height: 436,
        },
      ],
    },
    {
      heading: 'Why a low random rate is not enough',
      paragraphs: [
        'A low number does not mean a level is hard for a person. 2-3 Plank Bridge has a random rate of 0.2 percent mostly because there are thirteen thousand ways to draw a plank and the random player picks among them blindly. A person sees the gap and draws across it. 2-1 Wooden Door is at 1.6 percent, but it has one move and an obvious target, so a person tries a few spots under the planks and is done. Random play measures how big and how unforgiving the space is, not how much thought the level asks for.',
        'That is why the tiers combine several measures and start with Par. Intro levels have no thresholds. Mid levels need Par of at least two, a random rate of 5 percent or less and a knower rate of 15 percent or less, and at least 40 percent of mid levels must have a decoy. Hard levels tighten every number: Par of three or more, a random rate of 2 percent or less, a knower rate of 8 percent or less, and decoys in 60 percent of them. They must also include a gem and have only one to three distinct solutions. A world\'s finale needs all of that, Par of at least four, and a decoy every time.',
      ],
    },
    {
      heading: 'M3: the knower',
      paragraphs: [
        'The knower models the player the level is actually for: someone who has understood the principle but not yet the exact combination. Instead of a guessed number, the level file holds the knower\'s plans as data, at least ten of them, each a plan of Par moves that a person who knew the idea might reasonably try. The tool runs every one and reports the share that clears.',
        'Writing these plans down was itself a change. Until early December, the same number was estimated by hand in each pull request, and the four estimates on record show why it matters: 28.6 percent for 2-4 Oil Film, 20.6 for 2-5 Cold Plug, 11.1 for 2-6 Acid Test and 16.7 for 2-7 Dry Well. All four levels have Par 1, so none could be mid anyway, but only one of the four numbers would meet the 15 percent mid ceiling. Kept as data, the set is reproducible and reviewable, and the rules say the set should be written by someone other than the level\'s designer, who knows the answer too well to guess like a newcomer.',
      ],
    },
    {
      heading: 'M4 to M6: decoys, clusters and order',
      paragraphs: [
        'A decoy is a first move that looks right and is not. The designer declares it, and the tool fixes that move and then searches every way to finish the plan within Par. A decoy only counts if none of those plans clears. This is what turns a failed attempt into information: the player learns which idea was wrong.',
        'Clusters count how many genuinely different solutions the tool found. Two plans are in the same cluster if the same verbs land within two tiles of each other and gate taps within 30 ticks. 1-4 Hourglass has 20 clusters among the clears the tool found, and 1-8 Cascade has 45, so both can be solved many ways. Hard levels must have between one and three, so that solving them means finding an idea rather than any arrangement. Finally, for levels with two gate taps the tool swaps their timing; on 1-7 Two Taps the order matters and on 1-8 it does not.',
      ],
    },
    {
      heading: 'What the baseline says, and what it costs',
      paragraphs: [
        'In the 2 December baseline, only three of the seventeen levels then published reached the mid tier\'s Par and random thresholds, 1-3 Two Pots, 1-4 Hourglass and 2-2 Fuse, and none of them had declared knower plans or decoys at that point, so none could be graded mid. None reached hard. Those seventeen were labelled intro in a separate list rather than in their own files, because editing a level\'s file changes its fingerprint, and that would invalidate players\' saved records and shared replays.',
        'The 2 December run over those seventeen levels needed 22,004 simulations. Spread over eight processes on one machine, that took 13 minutes and 27 seconds. The report is written without timings and in level order, so it comes out byte for byte the same however many workers are used, and a nightly job re-measures everything and compares. If the numbers ever change without a level changing, the simulator has changed, and the version number in the report must be raised.',
        'None of this replaces watching people. A level can pass every threshold and still feel unfair, which is why new levels also get blind playtests after release. What the numbers do is stop the team from shipping a level that a thousand random players would clear, and make it possible to say, in a review, exactly how a new level is harder than the last one.',
      ],
      links: [
        { href: '/play/1-6', label: 'Play 1-6 Displacement: 92 percent of random plans clear' },
        { href: '/play/2-2', label: 'Play 2-2 Fuse: no random plan in the sample clears' },
        { href: '/play/1-8', label: 'Play 1-8 Cascade: Par 4 and 45 solution clusters' },
        { href: '/learn/how-spill-puzzles-are-checked', label: 'How every Spill puzzle is checked by a solver before it ships' },
      ],
    },
  ],
  sources: [
    { label: 'src/lib/spill/difficulty/rules.ts: tier thresholds, sample sizes and budgets', url: '' },
    { label: 'src/lib/spill/difficulty/measure.ts: measures M1 to M6', url: '' },
    { label: 'src/lib/spill/levels/difficulty.json: difficulty report; this article uses the 17 levels measured on 2026-12-02', url: '' },
    { label: 'docs/team/specs/2026-12-02-difficulty-tiers.md: tier specification and baseline', url: '' },
    { label: 'scripts/learn-figures/measuring-puzzle-difficulty.mts: the figures in this article', url: '' },
  ],
}
