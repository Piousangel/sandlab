import type { Article } from '@/lib/learn/types'

export const howSandPilesInSpill: Article = {
  slug: 'how-sand-piles-in-spill',
  title: 'Why sand piles at 45 degrees in Spill, and what that does to a puzzle',
  description:
    'Spill sand follows two rules inside a 2×2 block, and they produce a 45-degree pile, trays that drain only partway and water that rises by an exact amount.',
  summary:
    'Shows how two block rules give sand an exact 45-degree pile, why a single hole drains only part of a sand slab, why two separate holes beat one wide hole, and how sinking sand lifts water by exactly its own volume.',
  cover: { src: '/learn/how-sand-piles-in-spill/pile.svg', alt: 'Three frames of sand falling from a spout and settling into a triangular pile', width: 768, height: 186 },
  published: '2026-12-03',
  updated: '2026-12-03',
  sections: [
    {
      heading: 'Two rules, no friction',
      paragraphs: [
        'Sand in Spill, Sandlab\'s puzzle mode, has no friction coefficient, no grain size and no angle setting. Its row in the material table says only that it is a powder with density 5. Everything sand does in the game comes from two rules applied inside 2×2 blocks of cells, the Margolus neighbourhood that the simulation shares with the home-page sandbox. The sandbox version of that scheme, and why it never loses a grain, is covered in a separate article, linked at the end. This one looks at what the two rules produce at the scale of a level, with measurements taken from the puzzle simulator itself. A few units recur below. The simulation advances in ticks, 60 per second. The board is made of cells; four by four cells make a tile, the unit you place moves on. A salt is the random seed each level carries, and rerunning a test on several salts shows how much of a result is luck.',
        'The first rule is sinking. A cell that can move swaps with the cell below it when it is heavier and the cell below can also move. Weight is density times two, with empty space counted as 3 so that gases rise through it. Sand weighs 10, water 6, oil 4. So sand falls through empty space, water and oil alike, and the liquid ends up on top.',
        'The second rule is sliding. When a cell cannot sink straight down, it may swap with the cell diagonally below it, if it is heavier than that cell. Each block decides which of its two diagonals to try first with a coin flip, a repeatable pseudo-random one, so neither side is favoured. Liquids get a third rule, a sideways move, and Spill adds a whole extra pass for them. Sand gets neither. It can only go down or diagonally down.',
      ],
    },
    {
      heading: 'The pile is exactly 45 degrees',
      paragraphs: [
        'If a grain can only move down or down-and-sideways by one cell, then a pile is stable as soon as every grain on its surface has a grain under it and a grain under each lower diagonal. That is a slope of one cell across for one cell down, 45 degrees. Nothing in the code names that angle; it falls out of the block size.',
        'The measurement agrees. A spout above the middle of an empty board drops 1,600 sand cells, two per tick. When the last grain stops moving, at tick 1,719, the pile is 39 cells high and 80 cells wide at the base, within one cell of a perfect 45-degree triangle: one 40 high and 80 wide has an area of exactly 1,600 cells. Pouring at one, two or four cells per tick gives the same final pile, column for column.',
        'The first frame also shows the falling stream as a dotted line. The block rules on their own let a stream through at about half density. Water, oil and acid were given an extra fall step that fills those gaps; sand was not, so a sand stream stays dotted.',
      ],
      figures: [
        {
          src: '/learn/how-sand-piles-in-spill/pile.svg',
          alt: 'Three frames from the Spill simulator: a dotted stream of yellow sand falling from a spout, a small pile growing under it, and the final pile, a symmetric triangle 39 cells high and 80 wide.',
          caption: 'Spout of 1,600 sand cells, two per tick, cropped to the bottom quarter of the board. The last frame is the first tick on which no cell moved.',
          width: 768,
          height: 186,
        },
      ],
    },
    {
      heading: 'Why a tray only drains partway',
      paragraphs: [
        'The 45-degree rule decides how much sand gets through a hole. The test scene is a slab of 4,800 sand cells, 120 wide and 40 deep, with no side walls, resting on a floor that spans the board, with one hole cut in the middle. It is not a tray, so sand also slumps outward toward the edges of the board. The sand directly above the hole falls through at once. After that, the only sand that can reach the hole is sand that can slide toward it down a 45-degree slope.',
        'With a one-tile hole, 37 percent of the sand drains and the rest settles as two triangular piles, one on each side of the hole, and nothing moves after tick 1,817. A two-tile hole drains 41 percent and a four-tile hole 47. Doubling the hole twice gains only ten percentage points, because the hole only widens the narrow bottom of the slopes.',
      ],
      figures: [
        {
          src: '/learn/how-sand-piles-in-spill/tray-wedges.svg',
          alt: 'Two frames: a wide rectangular block of sand resting on a grey floor with a small hole in the middle, then the same floor after draining, with two triangular sand piles left on either side of the hole.',
          caption: 'One-tile hole. Left: tick 0. Right: tick 1,817, the first tick with no movement, with 37 percent of the sand below the floor.',
          width: 676,
          height: 206,
        },
      ],
    },
    {
      heading: 'The slope sets the pace, not the hole',
      paragraphs: [
        'Timing the drain shows something less obvious. In the first second, a wider hole helps a lot: 2, 5 and 9 percent of the tray has gone through the one-, two- and four-tile holes. After that, all three lines in the chart below climb at nearly the same rate, between 1.2 and 1.3 percent of the tray per second, roughly 60 cells per second, and all three stop moving within a second of the 30-second mark.',
        'The likely reading is that once the column above the hole has gone, the flow is limited by grains sliding down the slopes, one diagonal step at a time, and the slopes are the same whatever the size of the hole. A wider hole buys a bigger opening burst and a slightly larger share in the end, not a faster steady flow.',
      ],
      figures: [
        {
          src: '/learn/how-sand-piles-in-spill/tray-drain.svg',
          alt: 'Line chart of sand drained over 30 seconds through one-, two- and four-tile holes: quick early gains, then three parallel lines rising slowly to 37, 41 and 47 percent.',
          caption: 'Share of the 4,800-cell tray below the floor, sampled every half second until nothing moves.',
          width: 640,
          height: 320,
        },
      ],
    },
    {
      heading: 'Sand that sinks lifts water by an exact amount',
      paragraphs: [
        'Because sand outweighs water, a grain landing in water swaps places with it, cell for cell. Nothing is compressed and nothing dissolves, so the water level has to rise by exactly the volume of sand that went under it. In a cup 40 cells wide holding 800 water cells, pouring in 800 sand cells raised the surface by exactly 20 rows, and the cup still held all 800 water cells afterwards.',
        'This is the whole mechanism of four levels in World 1. In 1-6 Displacement the water you need is sealed in a stone cup with a lower wall on one side, and sand cut loose from above lifts it over that wall. 1-9 Overflow and 1-10 Twin Cups add the condition that sand only lifts the water it lands in, so the cut has to be over the right cup. Because the rise is exact, a designer can work out how much sand a cup needs before building the level.',
      ],
    },
    {
      heading: 'What this means when you play',
      paragraphs: [
        'Three practical rules follow from the measurements. One hole under a wide bed of sand will never empty it; the 45-degree piles on either side stay where they are. In 1-4 Hourglass the hint says to open more than one hole for that reason, and the gem, an optional bonus target in the far corner of the goal pot, only gets sand if a hole is near that end of the tray.',
        'Wider holes help at the start and not much after. If you are racing a clock, two holes far apart beat one wide hole, because each new hole starts its own pair of slopes. On the same tray, one two-tile hole had drained 17 percent after ten seconds and 41 percent after thirty; two one-tile holes 60 cells apart had drained 28 and 61 percent at the same moments. And when sand is meant to raise water, what counts is where it lands, not how fast it arrives: every cell that ends up in the cup is worth exactly one cell of water lifted, and every cell that lands outside is worth nothing.',
      ],
      links: [
        { href: '/play/1-4', label: 'Play 1-4 Hourglass: sand piles up, so open more than one hole' },
        { href: '/play/1-6', label: 'Play 1-6 Displacement: sand sinks, water rises' },
        { href: '/play/1-10', label: 'Play 1-10 Twin Cups: two cups, two cuts' },
        { href: '/learn/margolus-falling-sand', label: 'How the Margolus blocks move grains without losing one' },
      ],
    },
    {
      heading: 'What the model leaves out',
      paragraphs: [
        'Real dry sand piles at roughly 30 to 35 degrees and avalanches in bursts. Spill sand piles at exactly 45 and creeps one diagonal step at a time. There is no friction, no packing and no difference between wet and dry sand. For a puzzle, the angle is the same every time, a player can learn it in one attempt, and a level built on it does not depend on luck.',
      ],
    },
  ],
  sources: [
    { label: 'src/lib/spill/sim/step.ts: sinking and diagonal sliding in the 2×2 block pass', url: '' },
    { label: 'src/lib/spill/sim/materials.ts: sand density 5, weight = density × 2, empty = 3', url: '' },
    { label: 'src/lib/spill/sim/spread.ts: extra fall applies to water, oil and acid only', url: '' },
    { label: 'scripts/learn-figures/how-sand-piles-in-spill.mts: the measurements and figures in this article, 2026-12-03', url: '' },
  ],
}
