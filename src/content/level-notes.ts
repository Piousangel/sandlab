/**
 * 레벨 화면(/play/<id>) 고유 노트 — 레벨마다 '목표 맥락·핵심 원리·막히는 지점'을 손으로 쓴다(틀 문장 금지, #112 2단계).
 * 주장은 공략(src/content/guides)과 같은 시뮬레이터 실측(2026-11-11)에서 온 것만 쓴다. 레벨 맵·par가 바뀌면 같이 확인한다.
 * 수치(par·목표량)는 적지 않는다 — 화면이 레벨 정의에서 직접 그린다. 새 레벨은 여기에 한 항목을 더한다 — 빠지면 테스트가 막는다
 * (level-notes.test.ts 'LEVEL_NOTES 전수', D-1202-09: 노트 없는 판 = sitemap의 얇은 틀 페이지).
 * design(판별 설계 노트, D-1202-09·#204): 함정 첫 수·실패가 보이는 자리·원리·솔버 수치 3개. 정답 위치는 적지 않는다(공략 글의 몫).
 * 솔버 수치는 src/lib/spill/levels/difficulty.json 그대로 — 테스트가 문장 속 숫자를 리포트와 대조한다.
 */
/** difficulty.json에서 인용하는 수치 종류 */
export type SolverStat = 'random' | 'neighbor' | 'shorter' | 'clusters' | 'ablation'

/** 판별 설계 노트 — 이 판이 무엇을 가르려고 만들어졌는지. 서버 HTML(레벨 화면 `<main>`)에 실린다. */
export interface DesignNote {
  /** 함정 첫 수: 처음 보면 맞아 보이는 수와 그렇게 보이는 이유 */
  trap: string
  /** 실패가 보이는 자리: 틀렸을 때 화면 어디에서 무엇이 보이는지 */
  failSite: string
  /** 판을 가르는 원리(정답 위치가 아니라 생각의 방향) */
  rule: string
  /** 솔버 수치 3개 — 문장 안 숫자는 difficulty.json과 같아야 한다 */
  numbers: { stat: SolverStat; text: string }[]
}

export interface LevelNote {
  /** 이 레벨에서 무엇을 이루려는지, 플레이어 눈에 보이는 장면으로 */
  setup: string
  /** 핵심 원리 한두 문장 */
  principle: string
  /** 막히는 지점 1~2개: 증상 → 원인 → 고치는 방향 */
  stuck: string[]
  /** 판별 설계 노트(W2 2-2부터) */
  design?: DesignNote
}

export const LEVEL_NOTES: Record<string, LevelNote> = {
  '1-1': {
    setup: 'A tank of water sits on a thin dirt floor far above a stone shelf, and the pot waits at the right end of that shelf. The only tool is a short Dig stroke.',
    principle: 'Nothing flows until you open a way down. Where the column lands on the shelf decides how much water runs toward the pot and how much runs away from it.',
    stuck: [
      'The level clears but the gem stays dry: your cut was too far to the right, so nothing flowed back toward the left end. Shift it one tile inward and run again.',
      'Your cut seems to do nothing: the stroke has to pass through the dirt floor itself, not through the water above it. Start it inside the dirt and drag straight down.',
    ],
  },
  '1-2': {
    setup: 'Water starts in the top-left corner. The pot is at the bottom of a deep shaft on the far right, and a staircase of stone ledges lies between them.',
    principle: 'Liquid always prefers to go downhill, so the steps act as a gutter that carries water sideways without any digging through stone.',
    stuck: [
      'You cut the far right column and the gem never fills: that is the fastest cut, and also the one that leaves the notch dry. Move the cut a single tile left.',
      'The run feels slow: water that lands on the left has to cross the whole tank on the steps. Open the dirt nearer the right end.',
    ],
  },
  '1-3': {
    setup: 'A wide basin sits above three dirt plugs, with one pot in each bottom corner and a closed gem cup under the middle plug.',
    principle: 'One opening makes one stream. A stone block keeps the two pots apart, so water that lands in one corner stays in that corner.',
    stuck: [
      'One pot is full and the other is bone dry: you opened only one outer plug. Look at the dry corner and open the plug above it.',
      'You opened all three plugs and the gem star appeared but par did not: the third dig costs a move. Take par and the gem on two separate runs; the stars add up.',
    ],
  },
  '1-4': {
    setup: 'A wide tray of sand rests on a dirt floor near the top, and a long pot spans the bottom of the board. The gem sits in the pot’s lower-left corner.',
    principle: 'Sand never spreads flat. It only moves down or diagonally down, so a pile forms a cone that can choke its own stream.',
    stuck: [
      'The sand stops pouring while the pot is half full: a single hole only drains a narrow wedge of the tray. Add a second cut with a wide gap between the two.',
      'You cleared without the gem: no hole was near the left wall of the tray, so no sand reached the far corner of the pot.',
    ],
  },
  '1-5': {
    setup: 'A tank sits on a yellow gate marked with a bolt. Beyond it a red-outlined skull pit lies in the path, a sand spout hangs over the pit, and a dirt column hides the way to the pot.',
    principle: 'This is the first level about timing. Let the spout turn the pit into flat floor, then release the water.',
    stuck: [
      'The run ends the instant the gate opens: water reached the skull pit before the sand did. Wait until the gate blinks, which means the pit is safe.',
      'The pit is sealed but the pot stays dry: the dirt column still blocks the water. One tile cut at its base is enough.',
    ],
  },
  '1-6': {
    setup: 'The water you need is locked in a sealed stone cup, with the pot past its right wall. A container of sand rests on a dirt strip above the cup.',
    principle: 'Heavy grains sink through water and push it out of their way. Enough sand on the cup floor lifts the water over the lower wall.',
    stuck: [
      'Nothing happens after a cut at the very edge of the strip: those columns never dropped sand into the cup. Keep your whole stroke over the cup.',
      'It clears but slowly: a one-tile slit lets sand out as a trickle. A stroke across most of the strip fills the cup much faster.',
    ],
  },
  '1-7': {
    setup: 'There is no digging here, only two gates: one releases a long stream of water toward the pot, the other drops sand onto a skull pit in the water’s path.',
    principle: 'When two things race, you choose who arrives first. The sand has to bury the pit before the water arrives.',
    stuck: [
      'The run ends immediately after you open the water gate: the water went first. Reset and open the sand gate first.',
      'Everything settles with the pot short: you waited too long after the sand. Open the water gate soon after it starts to blink; pausing still lets you tap Trigger.',
    ],
  },
  '1-8': {
    setup: 'A gated tank high on the left feeds a staircase of five steps with three pots, a skull pit on one step with its own sand gate, and three gems under dirt lids.',
    principle: 'The whole first world in one board: open the route, protect the pit, and make the sand arrive first even though both gates open together.',
    stuck: [
      'Only the upper pots fill: one of the two dirt plugs is still closed. Both have to go before the water reaches the last pot.',
      'You dug out every gem and ended well over par: each lid costs a dig. Do one tidy run for par and one greedy run for gems.',
    ],
  },
  '1-9': {
    setup: 'A sealed water cup sits low, with a shorter wall on its right. A tray of sand lies on a dirt strip that stretches over both the cup and the pot.',
    principle: 'Sand lands where it falls. The strip looks the same everywhere, but only the half above the cup pushes the water up and over the lip.',
    stuck: [
      'The scene goes quiet with the pot empty: your cut started over the pot side, so the grains fell in the wrong place. Move the whole stroke over the cup.',
      'It clears, but late: a thin slit only lets a thread of sand through. Make the stroke as wide as the tool allows, and do not run it past the dividing wall.',
    ],
  },
  '1-10': {
    setup: 'One long tray of sand rests above two small sealed cups at opposite ends, each spilling toward its own pot. The middle of the tray sits over a plain wall.',
    principle: 'Each supply of sand can only raise the water under it, so a cup that matters needs a cut above it.',
    stuck: [
      'One pot fills and the level stalls: you cut over just one cup. Retry and put the missing cut over the other.',
      'Nothing fills at all: both strokes landed over the wall in the middle, where no water sits under the sand.',
    ],
  },
  '2-1': {
    setup: 'A wide tank of water rests on a stone floor with one short plug of pale planks in the middle, and a wide pot waits far below. You cannot dig; you get a single spark.',
    principle: 'Fire only reaches a few tiles. It has to start close beneath the planks, because it drifts upward and fades quickly.',
    stuck: [
      'The flame rises and vanishes and the run ends early: the spark started too far below the plug. Place it a tile or two under the middle of the planks.',
      'Nothing seems to happen for a couple of seconds after the spark lands: the planks burn slowly before they give way. That pause is the fire working, not a stall.',
    ],
  },
  '2-2': {
    setup: 'Two sealed tanks of water sit side by side, split by a thick block of stone, and each has a pale wooden plug in its floor. A low corridor runs under both plugs, and a shaft below each one drops to its own pot. You hold one spark and one fuse line.',
    principle: 'Flame climbs and fades, so it cannot cross rock by itself. A fuse is fuel you lay wherever you like, and it carries fire sideways for as long as the cord lasts.',
    stuck: [
      'One pot is full and the other is dry: the fire only reached one door. Whatever carries the flame has to touch both plugs, not just the nearer one.',
      'Nothing burns at all: the spark never met the cord. A spark that starts deep in a shaft fades before it gets anywhere, so keep it touching the fuse.',
    ],
    design: {
      trap: 'The tempting first move is to play it like Wooden Door: spend the spark under one plug and worry about the fuse later. It feels like progress, because that door really does burn.',
      failSite: 'You see the failure in the pots, not the tanks. One pot fills, its neighbour stays empty, and a moment after everything stops moving the run is marked stuck. If you only watch the flame, you will think the move worked.',
      rule: 'This level is built so that no single placement can finish it. The two doors are eight tiles apart with rock in between, farther than any flame travels, so the win comes from giving the fire a road first and lighting that road second.',
      numbers: [
        { stat: 'shorter', text: 'Par is two moves. The solver tried doing nothing and every one-move plan, 4,327 runs in all, and 0 cleared: a lone spark or a lone fuse is never enough.' },
        { stat: 'random', text: 'We also threw 139 random two-move plans at it. 0 of them cleared.' },
        { stat: 'neighbor', text: 'Nudging the intended fuse and spark one tile in any direction cleared in 7 of 7 tests, so a rough placement is fine once the plan is right.' },
      ],
    },
  },
  '2-3': {
    setup: 'A tall pool rests on a ledge at the upper left. Where the ledge stops, a pit eight tiles wide falls into the dark, and on the far side, a little lower, a stone shelf holds the pot. You get one plank to lay across empty space and nothing to burn.',
    principle: 'Planks are ground before they are fuel. A flat plank holds water as well as stone does, so the only question is where the new floor goes.',
    stuck: [
      'A thin stream keeps leaking into the pit and the clock runs long: one end of your plank leaves a crack. Close the gap at both ends.',
      'Water pools on the plank and never moves on: the bridge sits too deep, so the pit has to fill like a basin first. Raise it.',
    ],
    design: {
      trap: 'After two levels of burning wood, the eye reads a plank as something to set alight, and the next instinct is to draw it as a ramp sloping down toward the pot, because a slope looks like the natural way to steer a liquid.',
      failSite: 'A slanted plank is built from stepped squares, and the failure is visible right at those corners. Water slips through the gaps between the steps and you watch the pool drain into the pit underneath the bridge instead of crossing it. Every slanted bridge we measured lost the pool.',
      rule: 'Water only needs a floor without holes. The level asks whether you will treat a plank as building material and keep it flat, and it rewards height: the lower the bridge, the more water is spent filling the pit before any of it crosses.',
      numbers: [
        { stat: 'random', text: 'A plank drawn at a random spot, angle and length almost never works: 2 of 1000 random tries cleared.' },
        { stat: 'neighbor', text: 'Moved one tile from the intended spot, the plank still did the job in 2 of the 3 shifts the board allows.' },
        { stat: 'clusters', text: 'The solver sorts the winning placements into 2 separate groups, so there is more than one good bridge, not a single pixel-perfect line.' },
      ],
    },
  },
  '2-4': {
    setup: 'Two tanks of water sit high on the left and right, each sealed by a wooden plug. Beneath them a channel of water runs under a stone lid with a thin brown film of oil pressed against its ceiling, and small wooden doors at its ends lead down to the pots. In the middle an open cup of oil sits in plain view. You get one spark.',
    principle: 'Burning oil becomes flame, and flame floats up. Oil trapped under a roof gives the fire nowhere to go but sideways, so it runs along the film from drop to drop.',
    stuck: [
      'The oil flares and the board goes quiet: the spark lit oil that had open air above it. Look for oil the flame cannot escape from.',
      'It clears, but slowly: the fire started at one end and had to crawl the whole channel before the far plug caught. A start that reaches both plugs at about the same time is quicker.',
    ],
    design: {
      trap: 'The open cup of oil is the obvious target. It is the only oil you can clearly see, it sits dead centre, and fire plus oil sounds like the entire puzzle.',
      failSite: 'The miss happens on the surface of that cup: a bright flare, a small hole left in the oil, then stillness. The plugs above never change and both pots stay dry. We dropped 48 sparks on the cup at three spots across sixteen seeds, and every one of them failed.',
      rule: 'Fire in this game is a gas. What decides the level is not whether oil burns but whether the flame stays beside the next drop long enough to catch it, and that only happens where something stops it rising.',
      numbers: [
        { stat: 'random', text: 'Only 12 of the 314 squares where a spark fits lead to a clear, and none of them is on the open cup.' },
        { stat: 'clusters', text: 'Those 12 fall into 3 separate groups, so there is more than one way in, and each one reaches oil with a roof over it.' },
        { stat: 'neighbor', text: 'Once you find a working spot, small slips are forgiven: the one legal one-tile shift of the intended spark cleared too (1 of 1).' },
      ],
    },
  },
  '2-5': {
    setup: 'A slab of water hangs at the top of a wide stone basin. The basin floor has two narrow holes, each two tiles across, and a short window in the right wall leads down a chute to the goal pot. A skull pot sits below the floor in plain view. You get a single block of ice.',
    principle: 'Water leaves through the lowest opening that leads anywhere. Seal that one and the pool has to climb until it finds the higher exit.',
    stuck: [
      'The run ends within two seconds: water reached the skull pot. Your block did not close the opening that drains into it.',
      'The ice sits on top of a hole and water still trickles past: liquid slips under its edges at the corners. The block has to fit inside the gap, between the stone walls.',
    ],
    design: {
      trap: 'Two holes of the same size sit side by side, so it is natural to treat them as one problem and seal whichever looks closer to where the water should go. The board is drawn so that this guess feels safe.',
      failSite: 'Watch the skull pot, not the ice. When the wrong opening is sealed, water reaches the skull roughly 1.6 seconds after Run and the attempt ends on the spot, long before the pool could rise to the window.',
      rule: 'Ice here neither falls nor melts; it hangs exactly where you tap. So it can only work as a plug, and a plug only matters on the opening the water would take first.',
      numbers: [
        { stat: 'random', text: 'The block fits on 348 squares. Placed on each in turn, it cleared from just 7, about two percent.' },
        { stat: 'clusters', text: 'Those 7 sit together in 1 tight group.' },
        { stat: 'neighbor', text: 'In the solver’s one-tile nudge test, both legal shifts of the intended block still cleared (2 of 2).' },
      ],
    },
  },
  '2-6': {
    setup: 'Nine narrow holes run along the floor of a basin, each sealed a tile below its mouth. A tap starts pouring into the basin when you press Run, and the pot waits underneath. Most seals are brown dirt; one is grey stone. You have a single drop of acid and nothing to dig.',
    principle: 'Acid dissolves stone, metal, wood and planks. Dirt is not on its list at all, so the habit from world one, that dirt is the thing you clear away, points the wrong way here.',
    stuck: [
      'The acid sits in a hole and the seal never changes: that seal is dirt. Compare the colours of the plugs before you spend the drop.',
      'It clears but misses par: the drop started high and spread out on the way down. Release it close to the seal it has to eat.',
    ],
    design: {
      trap: 'Your eye goes to the hole under the tap. The stream lands there, and it looks like the drain the level wants you to open.',
      failSite: 'The miss is quiet. The acid rests on the brown seal and nothing happens to it: in our test run the brown seals held 128 dirt cells in total at the start and 128 at the end. Then the tap water reaches the acid, a puff of steam rises, and the run stalls with water pooled across the floor.',
      rule: 'Every plug has the same shape and only the material differs. The level checks whether you read what a barrier is made of before choosing where to spend the drop, rather than following the water.',
      numbers: [
        { stat: 'random', text: 'There are 430 squares where the acid can go; 30 of them clear, about seven percent.' },
        { stat: 'clusters', text: 'The solver finds those clears in 1 group, all gathered around a single seal.' },
        { stat: 'neighbor', text: 'Close is good enough: the intended drop moved one tile in any of the 6 legal directions still cleared all 6 times.' },
      ],
    },
  },
  '2-7': {
    setup: 'A tap pours into a tall basin on the right whose floor has five narrow holes. From the bottom of that basin a low tunnel, two tiles high, runs off to the left past one more hole. All six holes are sealed with the same grey stone, and the pot waits at the lower left. One drop of acid, nothing to dig.',
    principle: 'Acid and water destroy each other on contact, and eating through two tiles of rock takes time. A drop needs to stay dry long enough to finish the job.',
    stuck: [
      'A white puff and then nothing: the acid met water before the stone gave way. Look for a seal the flood reaches late.',
      'It clears after about ten seconds and misses par: you found a slow spot. A seal farther from the stream gives the acid a bigger head start.',
    ],
    design: {
      trap: 'After Acid Test you know acid eats grey stone, and every seal here is grey stone, so the hole right under the stream looks like the natural one to open.',
      failSite: 'The failure is a puff of white above the seal. Under the stream, water reached the acid 0.42 seconds after Run and no acid was left by 0.75 seconds, with 22 of the 32 stone cells in that seal still standing. The other basin holes went the same way.',
      rule: 'Acid Test asked what a seal is made of; Dry Well makes every seal identical and asks when the water arrives. Timing decides it, and timing is invisible on the frozen board, so you have to predict it from the shape of the basin.',
      numbers: [
        { stat: 'random', text: '27 of the 310 squares where the drop fits lead to a clear, about 8.7 percent, and most of them are in the tunnel rather than the tall basin.' },
        { stat: 'clusters', text: 'The solver splits those clears into 2 separate groups.' },
        { stat: 'neighbor', text: 'A one-tile slip from the intended drop still cleared in 6 of 6 tries.' },
      ],
    },
  },
  '2-8': {
    setup: 'A tall tank fills under the spout, and water draining from its floor runs along a corridor to a well on the right. The well is shut by a thick stone plug with a gated pool of acid beside it. A skull pot waits at the end of the corridor for any water that backs up.',
    principle: 'This room combines two earlier lessons: ice blocks water, and acid only eats stone while no water touches it. The acid needs several seconds on the plug, and water from the tank reaches the well in about two. Watching the water during the first seconds of a run shows how it gets there. In our solver runs, random two-move plans cleared 0.5% of the time, a set of first-guess plans written by a tester who had not seen the solution cleared 1 in 15, and no single move ever clears.',
    stuck: [
      'You tapped the gate at once and the acid turned to steam halfway through the plug: water from the tank arrived first. Watch the corridor in the first two seconds of the run to see where it comes from.',
      'You sealed the well mouth to protect the acid: the water has nowhere to go, backs up the corridor and reaches the skull pot in about four seconds, before the acid is through the plug. Keep the well open and slow the water higher up.',
      'You plugged the big hole under the tank and the acid still washed away: the tank has a second, narrow drain on the left. Follow both drains down to where they join.',
    ],
    design: {
      trap: 'The big hole under the tank is the obvious drain, and a single block of ice looks made for it, so most first plans plug that hole. Sealing the well mouth to keep the acid dry feels just as safe. Both treat the ice as a cork, but here it works as a timer: one block can hold back the whole tank only at a point that every drain passes through, so the acid gets its seconds on dry stone while the water waits upstairs.',
      failSite: 'Watch the skull pot at the end of the corridor. A wrong seal either lets water reach the acid before the plug gives way or backs the water up the corridor, and the run ends as soon as water pools in the skull pot, less than nine seconds after Run.',
      rule: 'Rain Check puts the questions from Cold Plug and Dry Well into one room: which way the water goes, and when it gets there. It checks whether you can follow the water from the tank to the acid and judge its timing before you spend your one block of ice.',
      numbers: [
        { stat: 'random', text: 'Random two-move plans almost never work here: 1 of the 195 the solver tried cleared.' },
        { stat: 'shorter', text: 'Par is two moves. The solver tried doing nothing and every one-move plan, 450 runs in all, and 0 cleared, so neither the ice nor the gate does the job alone.' },
        { stat: 'neighbor', text: 'Once the ice sits in the right spot, small slips are forgiven: 2 of the 2 legal one-tile shifts of the intended block still cleared.' },
      ],
    },
  },
  '2-9': {
    setup: 'A broad tub under the spout fills first and only then spills over its upper left lip into a long shaft. The shaft ends on a stone plug above the drain to the pot. To the right, a tank of acid waits behind a gate, and the short corridor out of that gate has two holes in its floor: a shallow notch by the gate and a deep blind pit further along.',
    principle: 'Acid is a liquid with the same weight as water, so it obeys the same rules: released, it runs along the floor in front of it and in the end collects in the lowest place it can reach.',
    stuck: [
      'You covered the plug to keep water off the acid, and the water simply backed up into the skull pot: the acid never got there to begin with. Watch where the acid goes in the first second after the gate opens.',
      'You sealed the little notch by the gate and the acid still vanished: the notch was never the problem. Compare how much each hole could hold with how much acid is in the tank.',
      'You opened the gate and the plug stayed whole while the corridor looked empty: the acid is sitting at the bottom of the pit. Ice only needs to close the top of that pit.',
    ],
    design: {
      trap: 'Players fresh from the last two rooms reach for the water: the ice goes over the plug or across the shaft to keep the acid dry. The water needs no help, though: the tub has to fill before any of it falls, so it is late on its own, and the one block of ice is better spent on the acid. Players who already suspect the acid will drain tend to block the closest hole, the shallow notch right at the gate. That notch is the first place the acid fills, but it holds only a sliver of the tank, so sealing it changes nothing. Opened with no ice at all, the gate sends more than half of the tank to the bottom of the deep pit, and the plug stays whole.',
      failSite: 'Watch the small skull pot just left of the bottom of the shaft. With the plug still whole, falling water fills the space above the stone and reaches the skull pot in under nine seconds, while the acid sits untouched in the deep pit.',
      rule: 'The room asks you to follow the acid instead of guarding it. None of its parts is new on its own; what it tests is whether you predict the path of the liquid you release as carefully as the path of the water.',
      numbers: [
        { stat: 'random', text: 'Guessing does not get you through: of 354 random two-move plans the solver tried, 1 cleared.' },
        { stat: 'shorter', text: 'Par is two moves. All 358 plans with fewer moves were tried and 0 cleared, so the gate alone and the ice alone both fail.' },
        { stat: 'neighbor', text: 'Your hand does not need to be exact: with the ice one tile off in any legal direction, 2 of the 2 placements still cleared.' },
      ],
    },
  },
  '2-10': {
    setup: 'Five bins of sand sit side by side near the top of the room, each one resting on a strip of fuse. Under them a wide chamber holds a still pool of water, and a narrow drain leaves that chamber on each side: the left drain falls to the pot, the right drain to the skull pot. You have two sparks.',
    principle: 'Lighting a fuse is the easy part here. The fire only opens the way for something else, and the pots answer to what happens after that, one step further down the chain. Picture the whole sequence before you spend either spark.',
    stuck: [
      'The skull pot filled about three and a half seconds after Run: too much sand reached the pool at once, and the water climbed out through the right drain. The fullest bin is enough to do that on its own.',
      'The run stopped with the pot only partly full: the pool rose a little and then settled, so not enough water left through the left drain. More sand has to go in, though less than the fullest bin holds.',
      'Doing nothing still sends a little water to the pot, around a tenth of what it needs, and then the run stalls. The pool has to rise before the pot can fill.',
    ],
    design: {
      trap: 'The bin on the far right is filled to the top, and a dry pot invites the strongest move first. All of that sand lands in the pool at once, the water climbs out through the right drain, and the skull pot fills about three and a half seconds after Run. The emptiest bin errs the other way: the pool barely moves and the pot ends short. Both treat a spark as an on switch, when each bin is really a measured amount.',
      failSite: 'Watch both drains in the seconds after the sand drops. Water spilling from the right drain lands in the skull pot and ends the run at once; if the pool settles and the left drain goes quiet, the run stops with the pot short.',
      rule: 'Sand Scale asks for a prediction one step past the fire: not what burns, but what the burning sets in motion below and how far it goes. It checks whether you can judge the size of a change before you make it.',
      numbers: [
        { stat: 'random', text: 'Guessing seldom works here: of 1000 random two-move plans the solver tried, 3 cleared.' },
        { stat: 'shorter', text: 'Par is two sparks. The solver tried all 467 shorter plans (doing nothing plus 466 single sparks) and 0 cleared, so a single burn never finishes the room.' },
        { stat: 'neighbor', text: 'Aim does not need to be exact: shifting either spark of the intended plan one tile in any legal direction still cleared 10 of the 10 times.' },
      ],
    },
  },
  '2-11': {
    setup: 'Water pours into a small room whose floor rises in the middle, so it runs off to a thin dirt plug at each end. Under the left plug a short drop leads through a small opening into a covered pit that is empty; under the right plug the same kind of opening sits over a covered pit of lava. Beside each opening a shaft leads down to one wide pot, and each shaft is shut by a second plug. The spout runs dry quickly, so the room has only so much water to give.',
    principle: 'Every path keeps a share of the water before it passes the rest along. Some hollows swallow water until they are full; other things change once water touches them, and the flow behaves differently after that. Weigh what each path will keep before you open one.',
    stuck: [
      'The run stopped with the pot only about a third full: the water went down the left side, and the covered pit kept most of it. That pit has to fill to the top before any water moves on toward the pot.',
      'The pot stayed dry even though the water got out of the room: the shaft on that side was still shut. A path needs both of its plugs opened, the one in the room and the one above the pot on the same side.',
      'Nothing reached the pot because nothing left the room. One stroke has to open a way out of the room, and the other has to let the water into the pot.',
    ],
    design: {
      trap: 'The lava looks like the thing to avoid, so the first plan usually opens the left plug and sends the water down into the empty pit. That pit looks harmless, but it is a bucket: everything that falls through its opening stays there until the whole pit is full, and with the water this room has it keeps most of the flow, so the pot ends about a third full. The lava pit costs far less, because the first water to land in its opening hardens the lava there into stone and the rest runs off that small crust.',
      failSite: 'Watch the covered pit on the left once the water starts to fall. It swallows the stream while the pot gets nothing, and by the time it is full and water spills toward the shaft, the spout is nearly spent. If the water reaches a shaft and simply stands there, the plug above the pot on that side is still whole.',
      rule: 'Stone Skin asks you to price each path before you choose one: not how dangerous it looks, but how much of the water it will keep for itself. It checks whether you can follow a reaction through to what it does to the flow.',
      numbers: [
        { stat: 'random', text: 'Guessing rarely works: of 378 random two-stroke plans the solver tried, 12 cleared.' },
        { stat: 'shorter', text: 'Par is two strokes. The solver tried all 31 plans with fewer strokes and 0 cleared, so a single opening never finishes the room.' },
        { stat: 'neighbor', text: 'The cuts need not be exact: moving either stroke of the intended plan one tile in any legal direction still cleared 7 of the 7 times.' },
      ],
    },
  },
}

export function levelNoteFor(id: string): LevelNote | null {
  return LEVEL_NOTES[id] ?? null
}
