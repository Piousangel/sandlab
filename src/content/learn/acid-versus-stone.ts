import type { Article } from '@/lib/learn/types'

export const acidVersusStone: Article = {
  slug: 'acid-versus-stone',
  title: 'Acid versus stone: a race decided by two dice',
  description:
    'In Spill, each acid cell eats about four stone cells before it is used up. Why that average decides whether one drop bores through, measured on 32 salts.',
  summary:
    'Works out why one acid drop eats about four stone cells per acid cell, checks the prediction on 32 random seeds, and measures how slab thickness and a narrow well decide whether a single drop bores all the way through.',
  cover: { src: '/learn/acid-versus-stone/through-by-thickness.svg', alt: 'Line chart of how often one acid drop bores through stone slabs of different thickness', width: 640, height: 300 },
  published: '2026-12-14',
  updated: '2026-12-17', // copy-audit-1217 사실 정정
  sections: [
    {
      heading: 'Two numbers in one rule',
      paragraphs: [
        'Acid arrives in World 2 of Spill, Sandlab\'s puzzle mode, as a single drop: a 4 by 4 stamp of 16 acid cells that you place before pressing Run. Whether that drop opens the way or fizzles out comes down to one rule in the reaction table, and that rule carries two numbers. A few units recur below. The simulation advances in ticks, 60 per second. The board is made of cells; four by four cells make a tile, the unit you place moves on. A salt is the random seed each level carries, and rerunning a test on several salts shows how much of a result is luck.',
        'The first is the bite. When an acid cell touches stone, metal, wood or plank, each contact check has a 5 percent chance of turning the solid cell into smoke. The second is the cost. Every time a bite succeeds, the acid cell itself is used up with a 25 percent chance and becomes empty. Against stone, acid is only used up when a bite succeeds, so it can sit against stone for as long as it takes. Dirt and wall appear in no acid rule, which is why acid poured on dirt simply lies there.',
        'Those two dice settle how much an acid drop can do. The bite chance only decides how fast. The cost decides how much, because every acid cell keeps biting until a successful bite also costs it the cell. With a 25 percent chance per bite, the average number of bites before that happens is four. So, on average, each acid cell removes four solid cells, and a 16-cell drop removes 64.',
      ],
    },
    {
      heading: 'Checking the average',
      paragraphs: [
        'To test the arithmetic, the drop was placed above a stone slab 40 cells thick, far too thick to bore through, on an open floor that spans the board. On each of 32 salts the run continued until no acid was left. The average was 64.5 stone cells eaten per drop, with a range from 41 to 117. The prediction was 64.',
        'The spread is wide, and it should be. Each acid cell\'s count is a geometric random number, often one or two, sometimes ten or more, and sixteen of them added together still vary by a factor of almost three between the luckiest and unluckiest salt. A level that needs one drop to remove 60 cells of stone would fail on a large share of salts. A designer has to plan for the low end, not the average.',
      ],
    },
    {
      heading: 'Where the acid goes matters more than how much',
      paragraphs: [
        'Acid is a liquid. Dropped on a flat floor, it spreads into a thin film, and the film bites everywhere at once: lots of shallow pits, no deep hole. Dropped into a narrow well one tile wide, the same 16 cells are held in a column, and all of their bites go into the same few cells of floor.',
        'The chart below compares the two for slabs of different thickness, 32 salts per point. On an open floor, one drop always gets through 4 cells of stone, gets through 6 cells on 17 salts out of 32, 8 cells on 5, and never gets through 10 or more. In a well, the drop gets through 8 cells on 22 salts out of 32, 10 cells on 11, 12 cells on 6, and stops short of 16 every time.',
      ],
      figures: [
        {
          src: '/learn/acid-versus-stone/through-by-thickness.svg',
          alt: 'Line chart of how often one acid drop bores through stone slabs from 2 to 16 cells thick: in a one-tile well the chance stays high to 8 cells, on an open floor it collapses after 4 cells.',
          caption: 'Share of 32 salts in which a column of the slab was opened all the way through. Points at 2, 4, 6, 8, 10, 12 and 16 cells.',
          width: 640,
          height: 300,
        },
        {
          src: '/learn/acid-versus-stone/well-vs-floor.svg',
          alt: 'Two frames of an 8-cell grey stone slab after an acid drop has been used up: in a one-tile well between dark wall blocks, 45 stone cells eaten and a narrow shaft through the slab by tick 115; on the open floor, 44 cells eaten as shallow pits and no hole.',
          caption: 'Same thickness and same salt, after the acid is gone. The salt is the first of the 32 in which the well opened a hole and the open floor did not, which is the common outcome at 8 cells.',
          width: 676,
          height: 290,
        },
      ],
    },
    {
      heading: 'Why the well eats a little less',
      paragraphs: [
        'There is a small surprise in the thick-slab test. In the well, a drop ate 54.1 stone cells on average rather than 64. The difference is acid that never reaches stone. In every well run, between one and four acid cells ended up stranded on the flat top of the well\'s walls, where there is nothing to bite, and stayed there. The most likely cause is crowding: acid is pushed about by the smoke its bites release and by the rule that lets liquid squeezed from above jump sideways along its row, and in a narrow shaft a few cells get pushed up and out.',
        'Even so, the well is the better place for the drop. It eats a little less in total but bores far deeper, because depth is what opens a path for water. Time follows the same pattern. In the well, a 4-cell slab opened after a median of 65 ticks, about a second; an 8-cell slab after 110 ticks; a 12-cell slab, on the six salts that managed it, after 165.',
      ],
    },
    {
      heading: 'Water is the other opponent',
      paragraphs: [
        'Acid has one more rule: touching water, it turns into steam together with the water, 20 percent of the time per check. Dropped into a pool, a full 16-cell drop was gone in a median of 27 ticks, under half a second, and it took exactly 16 water cells with it, one for each acid cell. It ate nothing.',
        'That is the race in 2-6 Acid Test. A tap starts pouring when you press Run, the water spreads along the basin floor, and the acid has to open the one stone plug before the water reaches it. The plug is a full tile thick, 4 cells, inside a one-tile well, which by the measurements above is close to a sure thing: 31 of 32 salts opened 4 cells of stone in a well, in about a second. The level guide records the first column of the plug opening after 0.98 seconds, just as the water arrives. Place the same drop on any of the eight dirt plugs and it lies on dirt it cannot eat until the water reaches it and the acid turns to steam.',
      ],
    },
    {
      heading: 'What this means when you play',
      paragraphs: [
        'Put acid where it cannot spread. A drop aimed into a narrow hole, or onto stone with walls on either side, goes down instead of out, and depth is what lets water through. Count on a drop removing a few dozen cells, not more; the average is 64 but the bad salts are much lower. Keep acid away from water until its work is done, because water is the one thing that destroys acid without being bitten. And read what a barrier is made of before you spend the drop: grey stone, wood, plank and metal can be eaten, brown dirt cannot.',
      ],
      links: [
        { href: '/play/2-6', label: 'Play 2-6 Acid Test: one drop, nine plugs, only one is stone' },
        { href: '/play/2-6/guide', label: 'Read the 2-6 Acid Test guide with measured runs' },
        { href: '/learn/spill-reaction-rules', label: 'All fifteen Spill reaction rules' },
      ],
    },
    {
      heading: 'Why acid was designed this way',
      paragraphs: [
        'The 25 percent cost could have been zero. Acid that is never used up would eat until nothing touched it, and one drop would dissolve an entire level. A cost of 100 percent would make each acid cell trade one-for-one with stone, and a 16-cell drop could never get through a slab more than a cell or two thick. A quarter gives a single drop a useful but limited reach, about four times its own size, and leaves a margin of luck that the automated pre-release check has to cover: every acid level is replayed on 16 salts before it ships, and the drop must succeed on all of them.',
      ],
    },
  ],
  sources: [
    { label: 'src/lib/spill/sim/react.ts: acid rules (5 percent bite, 25 percent consumption, 20 percent with water)', url: '' },
    { label: 'src/lib/spill/sim/actions.ts: the acid drop stamp, 4 by 4 cells', url: '' },
    { label: 'src/lib/spill/levels/w2/acid-test.ts: the 2-6 Acid Test level', url: '' },
    { label: 'scripts/learn-figures/acid-versus-stone.mts: the measurements and figures in this article, 2026-12-03', url: '' },
  ],
}
