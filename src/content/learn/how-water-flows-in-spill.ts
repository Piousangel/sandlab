import type { Article } from '@/lib/learn/types'

export const howWaterFlowsInSpill: Article = {
  slug: 'how-water-flows-in-spill',
  title: 'How water flows in Spill: pressure, momentum and a floor that is never quite level',
  description:
    'Spill water remembers which way it was flowing, is pushed sideways by water above it and settles on a gentle staircase. Measured in the simulator.',
  summary:
    'Measures how water in the puzzle simulator falls, spreads and stops: hole flow that grows with width but barely with depth, a pressure rule that collapses a water column in seconds, and the gentle staircase the surface settles into instead of a level floor.',
  cover: { src: '/learn/how-water-flows-in-spill/dam-break.svg', alt: 'Four frames of a water column collapsing across a dark floor in the Spill simulator', width: 676, height: 450 },
  published: '2026-12-03',
  updated: '2026-12-17', // copy-audit-1217 사실 정정
  sections: [
    {
      heading: 'Two simulations, two kinds of water',
      paragraphs: [
        'Sandlab runs two falling-sand simulations. The sandbox on the home page is a GPU shader on a 1200 by 600 grid. Spill, the puzzle mode, is a separate simulation on the CPU: 160 cells wide, 240 tall, 60 ticks per second, with its own material table. They share a colour palette, but not their water.',
        'The split happened because of water. In the sandbox, liquid spreads sideways slowly, by a coin-flip swap inside each 2×2 block. That looks fine when you pour a bucket into a box, but a puzzle about channels needs water that reaches the far end of a gutter in a second or two, not in half a minute. So Spill keeps the sandbox rules for falling and sinking and adds a second pass, written only for the puzzle, that moves liquid sideways on purpose. Everything in this article is about that second pass: what it does, why each rule is there, and what it costs.',
        'Each Spill tick runs in a fixed order: apply any player action, run the Margolus block pass (sinking, diagonal sliding), run the horizontal spread pass, run reactions and burning, age gases, then let spouts emit and vents remove gas. Same level, same actions and same tick always produce the same grid, which is what lets every number below be repeated exactly. A few units recur below. The simulation advances in ticks, 60 per second. The board is made of cells; four by four cells make a tile, the unit you place moves on. A salt is the random seed each level carries, and rerunning a test on several salts shows how much of a result is luck.',
      ],
    },
    {
      heading: 'Falling: one row per tick, without the gaps',
      paragraphs: [
        'In the block pass a cell can move at most one row per tick, and because blocks alternate their offset, a stream pouring out of an opening ends up half full: one cell of water, one gap, one cell of water. Early on, on a much older build, the team measured what that meant for the puzzles. A one-tile hole (four cells wide) let through about 90 cells per second, so a 400-cell pot took four and a half seconds to fill against a target of three.',
        'The fix is a rule called extra fall. During the spread pass, any water, oil or acid cell that the block pass did not move this tick, and that has empty space or a gas directly below, drops one row. Rows are scanned from the bottom up, so a continuous column moves down as a block instead of tearing apart. It does not make anything fall faster: a free-falling blob of water descends one row per tick with or without the rule, because the block pass already moves every one of its cells. What it changes is the stream at an opening, where half the cells used to wait. With the rule switched off, a one-tile hole under a tank 60 cells deep passes 116 cells per second on today\'s build. With it on, the same hole passes 203.',
      ],
      figures: [
        {
          src: '/learn/how-water-flows-in-spill/hole-flow.svg',
          alt: 'Bar chart of water flow through a tank floor hole: 203, 423, 621 and 807 cells per second for holes one to four tiles wide, 161 and 193 for shallower tanks, 116 without extra fall.',
          caption:
            'Measured with the Spill simulator: a tank 120 cells wide on a wall floor, average flow over the first 120 ticks. Flow grows with the width of the hole and barely with the depth of water above it.',
          width: 640,
          height: 210,
        },
      ],
    },
    {
      heading: 'What the hole measurements say',
      paragraphs: [
        'Two things in the chart are worth noticing. First, flow is close to proportional to the width of the opening: one, two, three and four tiles give 203, 423, 621 and 807 cells per second. Each extra tile adds about 200. Second, the depth of water above the hole hardly matters. In a real tank, flow through an opening grows with the square root of the depth, so six times the depth would give about two and a half times the flow. Here 60 cells of water push 203 cells per second through the hole and 10 cells still push 161.',
        'That is a deliberate simplification. Flow through a Spill hole is limited by how fast cells can fall through it, not by the weight above. For puzzle design it is a gift: the time it takes to fill a pot depends on the size of the opening you make, which the player controls, and much less on how full the reservoir is, which they cannot see well. In 2-6 Acid Test the goal pot needs 250 cells of water; at the rate measured here, a one-tile opening passes that in roughly a second and a quarter.',
      ],
    },
    {
      heading: 'Spreading: a sideways scan that remembers',
      paragraphs: [
        'Liquid that cannot fall tries to move sideways. Water, oil and acid may travel up to two cells per tick; lava travels one, and only on even ticks, which is why it looks thick. The scan runs row by row, and the default direction alternates with the row and the tick, so neighbouring rows push opposite ways and no side is favoured overall.',
        'The first version used only that alternating direction. The leading cell of a spreading puddle would step right on one tick and back left on the next, and the front advanced at about 27 cells per second. So a liquid cell now remembers the direction of its last successful sideways move and keeps going that way until something blocks it. Liquids have no lifetime, so the per-cell life byte is free to hold this memory: two bits store the direction, and the rest store a momentum counter.',
      ],
    },
    {
      heading: 'Pressure: why a column collapses',
      paragraphs: [
        'A cell buried inside a body of water is surrounded by more water. It cannot fall, and it cannot step sideways into another water cell. Without help, a tall column of water would only spread from its surface, and it would settle into a 45-degree heap that keeps creeping for a long time. Measurements from the original review put the front of such a heap at 16 to 22 cells per second, still sliding after twenty seconds.',
        'The answer is a short pressure rule. If the cell directly above a liquid cell holds another liquid or a powder such as sand, it counts as pressed. A pressed cell that is blocked by the same liquid looks up to eight cells along its row, past cells of that same liquid, for the first empty cell, and moves there. The effect is that a column empties its middle into the row ahead of it, which is roughly what pressure does in a real fluid.',
        'The panels below show a 20 by 82 cell column released on a flat floor. Half a second in, the front is at column 73. At two seconds it is at 130, and by about six seconds it reaches the far wall. At the one-second mark the front is at column 115. On the same run with pressure transfer switched off, it is only at column 79 after one second, and thirty seconds in, 52 cells are still moving on every tick.',
      ],
      figures: [
        {
          src: '/learn/how-water-flows-in-spill/dam-break.svg',
          alt: 'Four frames of the Spill simulator: a blue water column at the left wall collapses, spreads to column 73 at half a second, 130 at two seconds, and rests as a thin sloping layer at tick 729.',
          caption:
            'A column of 1,640 water cells released at tick 0, cropped to the bottom 90 rows of the 160-cell-wide board. The last frame is the first tick on which no cell moved: tick 729, about 12 seconds.',
          width: 676,
          height: 450,
        },
      ],
    },
    {
      heading: 'Momentum runs out, and the floor is not level',
      paragraphs: [
        'Remembering a direction created its own problem. A lone droplet on a wide floor would slide back and forth forever, and Spill needs things to stop. Its failure check, the code that ends an unsuccessful run, declares a run stalled when fewer than 64 cells have moved and nothing has progressed for 90 ticks, and declares the sources stopped when the spouts are empty and nothing moves at all. Water that never settles would make both checks unreliable.',
        'So momentum decays. A cell that drops by extra fall, or is pressed from above, has its counter set to 40. Every spread pass without pressure takes one off, and a cell at zero does not move sideways. The surface layer of a puddle has nothing on top of it, so its cells coast for at most 40 passes and then stop where they are.',
        'The result is visible if you measure the depth of the water across the floor after it settles. It is not flat. In the shipped simulation, the 1,640 cells from the column end up 18 cells deep at the left wall and 6 deep at the right, falling one cell every 12 or 13 columns. With pressure transfer off, the slope is steeper, 23 cells down to 3. Real water would be about 10.5 cells deep everywhere.',
      ],
      figures: [
        {
          src: '/learn/how-water-flows-in-spill/surface-profile.svg',
          alt: 'Line chart of water depth across the floor after 30 seconds: the shipped rules give a staircase from 18 cells deep to 6, and turning pressure transfer off gives a steeper slope from 23 to 3.',
          caption: 'Depth of water in each column 1,800 ticks after the dam-break run above. The blue staircase is what you see in the game; the orange line is the same run with the pressure scan disabled.',
          width: 640,
          height: 320,
        },
      ],
    },
    {
      heading: 'What this means when you play',
      paragraphs: [
        'Water in Spill goes down first, then sideways, and never up on its own: it only rises when something heavier sinks beneath it. A U-shaped pipe would show the last part: with one arm full and the other empty, real water would rise in the empty arm until both surfaces matched. In Spill the full arm stays higher, because no rule pushes liquid upward by itself. Every channel puzzle relies on this: the escape route the water takes is always the lowest open one, and a pool only climbs when every lower exit is blocked. That is the whole idea of 2-5 Cold Plug, where you seal the floor hole with ice so the pool rises to the window above.',
        'The hole measurements give a practical rule too. If a pot fills too slowly, widen the opening rather than looking for a deeper source. And because the surface settles on a slight staircase, the far end of a long flat gutter gets less water than the near end. In 1-1 First Drop, where the column lands on a long shelf decides how much runs toward the pot, which is why its level note suggests shifting the cut one tile inward when the gem stays dry.',
        'You can try all of this in the levels themselves: 1-1 and 1-2 are pure flow, 2-5 is about the lowest exit, and 2-6 shows a one-tile drain filling a pot. Each has a written guide under its level page if you want the measured solutions.',
      ],
      links: [
        { href: '/play/1-1', label: 'Play 1-1 First Drop: where the column lands decides the flow' },
        { href: '/play/1-2', label: 'Play 1-2 Detour: steps act as a gutter' },
        { href: '/play/2-5', label: 'Play 2-5 Cold Plug: water leaves by the lowest door' },
        { href: '/play/2-6', label: 'Play 2-6 Acid Test: a one-tile drain into the pot' },
      ],
    },
    {
      heading: 'What the model leaves out',
      paragraphs: [
        'There is no real pressure field, only an eight-cell look-ahead along one row. There is no viscosity apart from lava\'s slower step, no surface tension and no upward flow. The staircase at rest is a known cost, accepted because a puzzle needs runs that end. Each of these rules was added after a measurement showed the alternative was worse for play: a front crawling at 27 cells per second, a heap still sliding after twenty seconds, a pot that took four and a half seconds to fill.',
      ],
    },
  ],
  sources: [
    { label: 'src/lib/spill/sim/spread.ts: spread, extra fall, momentum and pressure rules (SPREAD, PRESS, FALL)', url: '' },
    { label: 'src/lib/spill/sim/step.ts and materials.ts: Margolus block pass, LIQ_MOM_MAX = 40', url: '' },
    { label: 'src/lib/spill/play/failure.ts: FAIL_WINDOW = 90 ticks, MOVE_EPS = 64 cells', url: '' },
    { label: 'scripts/learn-figures/how-water-flows-in-spill.mts: the measurements and figures in this article, 2026-12-03', url: '' },
  ],
}
