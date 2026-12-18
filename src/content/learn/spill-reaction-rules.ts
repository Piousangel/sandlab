import type { Article } from '@/lib/learn/types'

export const spillReactionRules: Article = {
  slug: 'spill-reaction-rules',
  title: 'Fifteen rules: how Spill decides what burns, melts and dissolves',
  description:
    'The whole chemistry of Sandlab\'s puzzle mode is 15 rules and a burn timer. What each one does, why the numbers are what they are, and measured burn times.',
  summary:
    'Reads the fifteen reaction rules of the puzzle simulator one by one, explains why each chance has the value it does, and times how long one spark takes to open a plank or wood plug and how fast a fuse burns.',
  cover: { src: '/learn/spill-reaction-rules/reaction-table.svg', alt: 'Grid of the fifteen Spill reactions with the chance of each one', width: 782, height: 715 },
  published: '2026-12-03',
  updated: '2026-12-17', // copy-audit-1217 사실 정정
  sections: [
    {
      heading: 'A separate, smaller chemistry',
      paragraphs: [
        'Spill, the puzzle mode of Sandlab, has its own material table with 21 entries, from empty and wall to spout, vent and crate. It does not reuse the sandbox\'s reaction data. The sandbox gives every material four reaction slots on the GPU; Spill keeps a single list of 15 rules on the CPU, plus a separate timer for things that burn. The list is short on purpose. A puzzle player has to be able to predict what will happen before pressing Run, and every rule is one more thing to predict.',
        'This article walks through that list as it is written in the game\'s source, explains how a rule fires, and then measures the part players ask about most: how long fire takes to get through wood and plank, and how fast a fuse burns. A few units recur below. The simulation advances in ticks, 60 per second. The board is made of cells; four by four cells make a tile, the unit you place moves on. A salt is the random seed each level carries, and rerunning a test on several salts shows how much of a result is luck.',
      ],
    },
    {
      heading: 'The table',
      paragraphs: [
        'Each rule names two materials, a chance and what each of the two becomes. Four materials start reactions: water, fire, lava and acid. Ten materials can be on the receiving end. Everything else, including dirt, wall, sand, gate and the steam and smoke that reactions produce, appears in no rule at all and is chemically inert.',
        'Read the chart row by row. Water meeting lava is the only certain reaction: both cells change on the first check, water to steam and lava to stone. Water meeting fire puts the fire out half the time and leaves steam behind. Fire lights oil half the time, turning it straight into fire, and melts ice into water one time in ten. Lava melts ice at the same ten percent and sets wood and plank burning at thirty. Acid bites metal, stone, wood and plank at five percent, turning the solid into smoke, and boils water at twenty percent, turning both cells into steam.',
      ],
      figures: [
        {
          src: '/learn/spill-reaction-rules/reaction-table.svg',
          alt: 'Grid of the 15 Spill reactions: water, fire, lava and acid as rows against lava, fire, wood, plank, fuse, oil, ice, metal, stone and water, each filled cell showing a chance and result.',
          caption:
            'Drawn directly from the RULES array. Fire and lava do not turn wood, plank or fuse into anything at once; they start a burn timer, explained below.',
          width: 782,
          height: 715,
        },
      ],
    },
    {
      heading: 'How a rule fires',
      paragraphs: [
        'Once per tick, after movement, the reaction pass scans the grid from the top-left corner. For each cell it looks at two neighbours only, the one to the right and the one below, so every touching pair is considered once per tick and diagonals never react. A small lookup table, built when the module loads, maps each ordered pair of materials to a rule, and also registers the reverse order. That is why water above lava and lava above water behave the same.',
        'If a rule matches, the simulation computes a hash of the cell position, the direction, the tick and the level\'s salt, and compares part of it with the rule\'s chance, stored as an integer out of 65,536. Five percent is 3,276. Nothing in this path uses floating-point numbers, which is what makes the same level replay identically in a browser and in the test runner.',
        'One more detail keeps the result readable. When a pair reacts, both cells are marked for the rest of the tick and cannot react again. Without that mark, a cell converted early in the scan could react again with its next neighbour later in the same scan, and a chain of reactions would sweep across the board in a single frame in whichever direction the scan happens to run.',
      ],
    },
    {
      heading: 'Burning is a timer, not a swap',
      paragraphs: [
        'Wood, plank and fuse do not catch fire in one step. When fire touches them (8 percent per check for wood, 15 for plank, 90 for fuse) or lava touches wood or plank (30 percent), the solid keeps its material and starts a countdown stored on the cell: 120 ticks for wood, 100 for plank, 8 for fuse. While the timer runs, the cell is burning but still solid, so it still holds back water.',
        'A separate burn pass handles burning cells every tick. Each one counts down, and when it reaches the end it becomes a fire cell, which is a gas with a 24-tick life. On the way it spreads. Upward, it can light the cell above with that material\'s normal chance, or put a flame into empty space above it 20 percent of the time. Sideways into wood or plank, the chance is a quarter of the upward one; fuse passes to fuse at its full chance, and oil and ice catch at their full chance too. Downward, nothing spreads, except fuse into fuse.',
        'Both choices came out of testing. The source comments record that with a sideways chance of one half, a spark placed on top of planks burned the whole upper row and then dug downward, and on 3 of 16 salts it consumed 12 to 15 percent of the structure. A quarter keeps fire climbing, which is what people expect it to do. The fuse exception has its own history. Fuse used to rely on the flame drifting to the next cell, and because fire is a gas that floats away, the fuse went out halfway on 43 percent of salts when an early version was reviewed. Now a burning fuse lights the next fuse cell directly, in all four directions, at 90 percent.',
      ],
    },
    {
      heading: 'Measured: how long a plug takes to burn',
      paragraphs: [
        'To see what the timer means in play, the team built a test scene: a plug 40 cells wide and 4 thick in a wall, with one spark below it, the same 4 by 4 patch of fire the spark tool places in the game. The measurement is the tick when the first full column of the plug is gone, which is when water above could start to fall through. Each case ran on 16 salts.',
        'With the spark directly under it, a plank plug opens after a median of 113 ticks, 1.88 seconds. Wood takes 140 ticks, 2.33 seconds. Those numbers sit just above the burn timers, 100 and 120. Upward spread is fast enough that the four rows catch within a few ticks of each other, so what the player waits for is the timer itself.',
        'Distance matters more for wood than for plank. Two tiles below, plank opens in 2.03 seconds and wood in 2.50. Five tiles below, the spark\'s flames reach plank on 15 of 16 salts and wood on only 13, and the median wait grows to 2.25 and 2.87 seconds. A spark is a stamp of 16 fire cells, each of which lives 24 ticks while it rises, so the further it has to travel, the fewer cells arrive.',
      ],
      figures: [
        {
          src: '/learn/spill-reaction-rules/burn-through.svg',
          alt: 'Bar chart of median time for one spark to open a plug: plank 1.88, 2.03 and 2.25 seconds and wood 2.33, 2.50 and 2.87 seconds as the spark moves from touching to 5 tiles below.',
          caption: 'Each bar is the median of 16 salts; the count in brackets is how many of the 16 runs opened the plug within 20 seconds.',
          width: 640,
          height: 186,
        },
        {
          src: '/learn/spill-reaction-rules/plank-burn.svg',
          alt: 'Four frames of a spark one tile below a brown plank plug: flames rise through and above the plug, and at tick 112 the first gap opens near the middle of the plug.',
          caption: 'Salt 3, spark one tile below. A burning plank cell is drawn in plank colour in this raw view; it only changes when its 100-tick timer runs out and it becomes fire.',
          width: 516,
          height: 330,
        },
      ],
    },
    {
      heading: 'Measured: fuse speed',
      paragraphs: [
        'A fuse line 120 cells long, lit at one end, burns out completely in a median of 137 ticks when it runs sideways, 136 when the flame has to climb and 138 when it has to go down, with every one of 48 runs between 133 and 143. That is about 0.9 cells per tick, roughly 13 tiles per second, and direction makes no difference. That is the property a fuse needs in a puzzle: you can route it anywhere and estimate the delay by its length alone.',
      ],
    },
    {
      heading: 'Reading levels through the table',
      paragraphs: [
        'Several World 2 levels are a single row of this table made into a scene. 2-1 Wooden Door is fire against plank: the level note warns that nothing seems to happen for a couple of seconds after the spark lands, and the measurement above is that pause. 2-2 Fuse gives you one spark and two plank doors, and the 90 percent fuse rule is the road that carries the fire from the first door to the second. 2-6 Acid Test is built on a blank cell of the chart: acid has a rule for stone and none for dirt, so of nine plugged wells only the stone one can be opened.',
        'The inert materials matter just as much. Dirt is there to be dug and never reacts. Steam and smoke are products that react with nothing, so a reaction cannot set off a second reaction through its own exhaust. When a new level is designed, the question is usually which single rule it should teach, and whether every other rule it touches is one the player has already met.',
      ],
      links: [
        { href: '/play/2-1', label: 'Play 2-1 Wooden Door: one spark under a plank plug' },
        { href: '/play/2-2', label: 'Play 2-2 Fuse: carry fire along a line' },
        { href: '/play/2-6', label: 'Play 2-6 Acid Test: stone reacts, dirt does not' },
        { href: '/materials', label: 'Materials guide for the sandbox versions of these materials' },
      ],
    },
    {
      heading: 'What fifteen rules cannot do',
      paragraphs: [
        'There is no temperature. Lava next to ice does not warm the ice gradually; each contact check is an independent ten percent roll. There are no reactions among three cells and none along diagonals. Oil is the only liquid that burns, and lava never cools on its own; only water turns it to stone. These limits are deliberate. Every rule above is something a player can learn from one attempt, and a table you can hold in your head is worth more to a puzzle than a richer one you cannot.',
      ],
    },
  ],
  sources: [
    { label: 'src/lib/spill/sim/react.ts: RULES, reaction pass, burn pass, spread chances', url: '' },
    { label: 'src/lib/spill/sim/materials.ts: puzzle material table, burn and lifetime values', url: '' },
    { label: 'src/lib/spill/sim/actions.ts: the spark, ice and acid stamps', url: '' },
    { label: 'scripts/learn-figures/spill-reaction-rules.mts: the measurements and figures in this article, 2026-12-03', url: '' },
  ],
}
