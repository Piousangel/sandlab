import type { Article } from '@/lib/learn/types'

export const iceSteamAndLava: Article = {
  slug: 'ice-steam-and-lava',
  title: 'Ice, steam and lava in Spill: phase changes without a thermometer',
  description:
    'Spill has no temperature. Ice, steam and stone come from contact rules and timers. Measured: a one-cell crust sealing lava, and what one spark melts.',
  summary:
    'Follows ice, steam and lava through a simulator that has no temperature: a one-cell stone crust that seals a whole lava pool under water, steam that vanishes on one exact tick, and how little ice a single spark can melt.',
  cover: { src: '/learn/ice-steam-and-lava/lava-crust.svg', alt: 'Three frames of water falling onto an orange lava pool and resting on a thin stone crust', width: 624, height: 210 },
  published: '2026-12-10',
  updated: '2026-12-10',
  sections: [
    {
      heading: 'No heat, only contact',
      paragraphs: [
        'Real ice melts because heat flows into it. Spill, the puzzle mode of Sandlab, has no heat to flow. There is no temperature field, no number on a cell that says how warm it is, and nothing that spreads warmth from one place to another. Every change of state in the game is either a contact rule between two touching cells or a countdown on a single cell. This article looks at the three materials where that matters most, ice, steam and lava, and measures what the rules do when they meet. A few units recur below. The simulation advances in ticks, 60 per second. The board is made of cells; four by four cells make a tile, the unit you place moves on. A salt is the random seed each level carries, and rerunning a test on several salts shows how much of a result is luck.',
        'The relevant rules are short. Fire touching ice turns the ice into water ten percent of the time it checks that contact; lava touching ice does the same at the same rate. Water touching lava is the only certain reaction in the game: on the first check, the water becomes steam and the lava becomes stone. Water touching fire becomes steam half the time and puts the fire out. Steam is a gas with a 90-tick life. Ice is a static solid, like stone, that stays exactly where it is placed.',
      ],
    },
    {
      heading: 'Lava under water: a crust one cell thick',
      paragraphs: [
        'The first test pours water onto lava. A wall basin holds a pool of lava 80 cells wide and 30 deep, 2,400 cells in all. A spout above it releases 1,200 water cells, four per tick. The first drops reach the lava at tick 127, and every cell of water that touches lava is converted at once, with a cell of steam rising from the spot and a cell of stone left in the lava\'s place.',
        'Then the reaction stops. Because the stone appears exactly where water met lava, the surface of the pool turns to stone almost as soon as water covers it, and stone reacts with neither water nor lava. When everything has settled, the crust is exactly one cell thick across all 80 columns: 80 stone cells. Only 80 water cells were lost, all as steam, and steam peaked at 80 cells before it faded. The other 1,120 water cells sit in a layer on top of the crust, and the 2,320 cells of lava underneath stay liquid lava indefinitely.',
      ],
      figures: [
        {
          src: '/learn/ice-steam-and-lava/lava-crust.svg',
          alt: 'Three frames of water falling onto an orange lava pool: first contact at tick 127, a thin grey crust forming at tick 187, and a blue water layer resting on the lava at 15 seconds.',
          caption: 'The crust is a single row of grey stone between the blue water and the orange lava, three pixels high at this scale, in a crop of the middle of the basin. The crust stops growing at about 3.5 seconds; the spout keeps pouring until about 5.',
          width: 624,
          height: 210,
        },
        {
          src: '/learn/ice-steam-and-lava/lava-counts.svg',
          alt: 'Line chart over 15 seconds: water rises steadily to 1,120 cells, steam briefly peaks at 80 cells around three seconds, and stone climbs to 80 cells and stays flat.',
          caption: 'Cell counts sampled every 10 ticks during the same run. Stone stops growing as soon as the pool surface is covered.',
          width: 640,
          height: 320,
        },
      ],
    },
    {
      heading: 'Why one cell is enough',
      paragraphs: [
        'In the real world, a thin crust over lava would crack, the water above would boil off and the lava would eventually cool from the top. None of that can happen here, because each of those processes needs heat to pass through the crust. A Spill reaction only ever looks at two cells that touch, and once a row of stone separates the water from the lava, there is no pair left that matches a rule.',
        'The same short-circuit happens wherever water meets lava, whatever the amount. Pour a little or a lot; the price is one steam cell and one stone cell per cell of exposed lava surface. For level design that makes lava predictable: water does not destroy it, it caps it. If a puzzle needs lava gone, water is the wrong tool. If it needs lava made safe to pour over, a thin layer of water will do it.',
      ],
    },
    {
      heading: 'Steam lives exactly 90 ticks',
      paragraphs: [
        'Steam, smoke and fire are gases with a lifetime. Fire lasts 24 ticks, smoke 60, steam 90. Every tick the counter on each gas cell goes down by one, and at the end the cell becomes empty. Nothing else removes steam except a vent, a special wall cell that deletes any gas touching it.',
        'Because the lifetime is fixed, a cloud created all at once also disappears all at once. A block of 800 steam cells placed in open air rose about one row per tick, from an average of row 170 to row 96, counted from the top of the board, over 80 ticks, and then every cell vanished on tick 90. Steam produced by reactions gets the same 90 ticks from the moment it appears, which is why the steam over the lava pool faded about a second and a half after the last contact.',
        'When steam reaches a ceiling, it would sit there until it expired. Spill adds a small rule for that case: gas that cannot rise and is pushed from below by more of the same gas moves sideways along the row, up to eight cells, into the first empty cell. A layer under a ceiling drifts sideways and can find a vent before it times out.',
      ],
    },
    {
      heading: 'Ice is a plug until something hot touches it',
      paragraphs: [
        'Ice in Spill does not fall, float or melt in water. When you drop it, it hangs where you placed it, and only fire or lava can change it. That is the whole idea of 2-5 Cold Plug: the single ice stamp, two tiles by two, is a stopper you jam into the drain so the pool has to rise to the higher exit. Nothing in that level is hot, so the plug lasts forever.',
        'How much does one spark melt? A spark is a 4 by 4 patch of fire, and each fire cell lives 24 ticks while it rises. Placed directly under a slab of ice 80 cells wide and 8 thick, one spark melted an average of 15.4 cells across 32 salts, never more than 22. One tile lower it melted 13.7, two tiles lower 10.7, four tiles lower 5.9. The slab has 640 cells. One spark makes a dent, not a hole; it would take several to melt through 8 cells of ice.',
      ],
      figures: [
        {
          src: '/learn/ice-steam-and-lava/ice-melt.svg',
          alt: 'Bar chart of ice cells melted: one spark melts 15.4 cells when touching the slab, 13.7, 10.7 and 5.9 from one, two and four tiles below, and a strip of lava melts 74 cells before stone seals it.',
          caption: 'Ice slab of 640 cells. Spark rows are averages of 32 salts after 200 ticks, with the range in brackets. The lava row is one run on salt 3, unchanged from 1 to 10 seconds.',
          width: 640,
          height: 162,
        },
      ],
    },
    {
      heading: 'Lava against ice seals itself',
      paragraphs: [
        'Lava melts ice at the same ten percent as fire, and it does not burn out. So a strip of lava 80 cells wide and 4 deep pressed against the underside of the same ice slab should melt it all, given time. It does not. The ice that melts turns into water right next to the lava, and that water meets lava, which is the certain reaction. Each melted cell becomes a cell of stone between the lava and the ice.',
        'In the measured run, the lava melted 74 of the 640 ice cells within the first second, and 74 stone cells appeared. From then until the end of the ten-second run, nothing changed: 566 cells of ice sat on a layer of stone over 246 cells of lava. The materials that should destroy each other end up separated by the product of their own reaction.',
      ],
    },
    {
      heading: 'Designing with phase changes',
      paragraphs: [
        'Three habits follow from these numbers. Treat water on lava as a lid, not an extinguisher. Treat ice as permanent unless the level hands the player a heat source, and if it does, expect a spark to take a bite of 6 to 15 cells depending on how close it starts, not to open a hole. And treat steam as a timer: whatever a reaction produces will have left the board a second and a half after the reaction stops, unless something keeps making more.',
        'You can see ice used as a plug in World 2, and the materials guide describes the sandbox versions of lava and ice, which follow a separate rule table.',
      ],
      links: [
        { href: '/play/2-5', label: 'Play 2-5 Cold Plug: ice as a drain stopper' },
        { href: '/play/2-1', label: 'Play 2-1 Wooden Door: what a single spark can reach' },
        { href: '/materials/lava', label: 'Lava in the sandbox materials guide' },
        { href: '/materials/ice', label: 'Ice in the sandbox materials guide' },
      ],
    },
  ],
  sources: [
    { label: 'src/lib/spill/sim/react.ts: water and lava, fire and ice, lava and ice rules', url: '' },
    { label: 'src/lib/spill/sim/materials.ts: gas lifetimes (fire 24, smoke 60, steam 90), ice as a static solid', url: '' },
    { label: 'src/lib/spill/sim/spread.ts and sim.ts: gas pressure under ceilings, vents', url: '' },
    { label: 'scripts/learn-figures/ice-steam-and-lava.mts: the measurements and figures in this article, 2026-12-03', url: '' },
  ],
}
