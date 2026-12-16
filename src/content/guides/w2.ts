import type { LevelGuide } from '@/lib/spill/guide/types'

// 주장은 시뮬레이터로 확인한 것만 쓴다(2026-11-18, 마개 주변 99칸 전수 스캔·verifyLevel).
// 레벨 맵·par가 바뀌면 이 글도 다시 확인한다. 수치(par·목표량)는 페이지가 레벨 정의에서 직접 그린다.
const D = '2026-11-18'
const D2 = '2026-11-26' // 2-2: 불꽃 276칸 전수·도화선 행별·불꽃 위치별 실측(evaluate)
const D3 = '2026-11-27' // 2-3: 구덩이 수평 판자 293개 전수(행·길이별 시간)·기울기·짧은 판자 실측(evaluate)
const D4 = '2026-11-29' // 2-4: 불꽃 1수 314칸 전수·위치별 16 salt·갱도 깊이별·기름 없는 변형 실측(evaluate)
const D5 = '2026-11-30' // 2-5: 얼음 1수 348칸 전수·구멍 깊이별 시간·16 salt·구역별 실패·불꽃 변형 실측(evaluate)
const D6 = '2026-12-01' // 2-6: 산 1수 430칸 전수·우물 9개 입구/위·16 salt·마개 재료 바꾼 변형·얼음/불꽃 변형 실측(evaluate)
const D8 = '2026-12-03' // 2-8: 얼음 327칸 × 탭 4종 전수·16 salt 탭 정수 전수·함정 3개 '탭 없음/탭 0' 실패 시각·원인 코드(evaluate)
const D9 = '2026-12-03' // 2-9: 1수 358개 전수·무작위 354·계획 표본 15·함정 3개 '탭 없음/탭 0' 16 salt·탭 0~300 16 salt 창(evaluate)
const D7 = '2026-12-02' // 2-7: 산 1수 310칸 전수(구역별)·우물 6개 물 도착/산 소멸 시각·16 salt·꼭지 옮긴 변형·얼음/불꽃/흙 변형 실측(evaluate)
const D10 = '2026-12-21' // 2-10: par 미만 467개(빈 계획 + 1수 466) 전수·무작위 1000·통 쌍 10개 × 16 salt·함정 2개 실패 시각·냄비 도달률(evaluate)
const D11 = '2026-12-16' // 2-11: 2수 780개 전수·1수 43개 전수·함정 2개·무행동 16 salt 끝 원인·실패 시각·냄비 도달량(evaluate)

export const W2_GUIDES: LevelGuide[] = [
  {
    id: '2-1',
    title: '2-1 Wooden Door guide: where a single spark actually reaches',
    description: 'Sandlab Spill 2-1 Wooden Door explained: why fire only works close to the wood, which spots light the plank plug, and why a spark too low fizzles out.',
    published: D,
    updated: D,
    lesson: 'A spark climbs a few tiles and dies, so fire has to start right under the thing you want to burn.',
    sections: [
      {
        heading: 'A tank with a wooden floor',
        paragraphs: [
          'Wooden Door opens the second world, and it swaps the shovel for a new tool. A wide tank of water sits high in the board. Its floor is solid stone except for one short plug of pale planks in the middle. Far below, a wide pot waits for the water. You cannot dig anything here, and you get a single spark to place on an empty spot.',
          'Planks hold water back just like stone does, but unlike stone they burn. Once the plug is gone the tank drains straight down into the pot. The whole puzzle is getting the plug to catch fire.',
        ],
      },
      {
        heading: 'How far a spark really goes',
        paragraphs: [
          'A spark does not sit where you drop it. It drifts upward and fades after a fraction of a second. We tested every empty spot around the plug, ninety-nine in all. A spark placed right beneath the planks lit them. One placed further down rose a few tiles and faded before it touched anything.',
          'The reach is roughly six tiles straight up, and it narrows to the sides, like a fan opening toward the plug. Beyond seven tiles below the plug, every try failed. Spots to the left or right of the plug’s width failed too, because the flame had nothing to touch.',
          'Spots above the plug are not an option at all. That is water, and you cannot place a spark inside it.',
        ],
      },
      {
        heading: 'Slow burn, and why closer is faster',
        paragraphs: [
          'Planks do not vanish when they ignite. For about two seconds the plug looks barely different, and then the first pieces drop away and water starts to pour. If you are used to the instant results of digging, this pause feels like nothing is happening. It is the fire working.',
          'Distance changes the clock. A spark right under the middle of the plug finished in about four and a half seconds. One at the edge of the fan took a little under six. All the good spots clear the level, but only the closest ones keep the par time.',
        ],
      },
      {
        heading: 'What a failed run looks like',
        paragraphs: [
          'Place the spark too low and the flame rises, shrinks and disappears. After that nothing moves, and the run ends about a second and a half in with the pot still dry. Doing nothing at all ends the same way.',
          'If that happens, retry and move the spark up toward the planks. Aim for the middle of the plug, only a tile or two beneath it, and the wood will take the fire.',
        ],
      },
    ],
    hints: ['Fire climbs, so think about where it starts, not where it should end.', 'Place the spark in the empty space just under the middle of the wooden plug.'],
  },
  {
    id: '2-2',
    title: '2-2 Fuse guide: one spark, two plank doors, and a fuse between them',
    description: 'Sandlab Spill 2-2 Fuse solved: lay one fuse that touches both wooden doors, then light it with your single spark. Why a spark alone never works.',
    published: D2,
    updated: '2026-12-17', // copy-audit-1217 사실 정정(정체 판정 문장)
    lesson: 'A spark only climbs, but a fuse passes flame sideways, so one lit line can open two doors at once.',
    sections: [
      {
        heading: 'The short answer',
        paragraphs: [
          'Draw your fuse straight across the low passage so it runs under both wooden doors, then put the spark just beneath the middle of that fuse. The flame races along the cord in both directions, both plank plugs catch, and each tank empties into its own pot. That is the whole solution, and the rest of this page explains why nothing simpler works.',
          'Fuse is the second level of world two. Two sealed tanks of water sit side by side, split by a thick stone block. Each tank has a pale wooden plug in its floor. Under them is a narrow corridor, three rows tall, and below each plug a shaft drops down to a pot. You hold two tools this time: one spark and one fuse line.',
        ],
      },
      {
        heading: 'Why a lone spark always fails',
        paragraphs: [
          'Wooden Door taught that flame drifts upward and dies quickly. Here that rule works against you. The two plugs are eight tiles apart with solid rock between them, so whatever you light below one door never reaches the other. We dropped the spark on every one of the 276 open spots in this map without a fuse. Not one of those runs cleared.',
          'The closest you can get is lighting a single door. The pot under it fills, the other stays empty, and a moment after everything stops moving the attempt is marked as stuck. If you see one full pot and one dry pot, your fire took the wrong road, not the wrong spot.',
        ],
      },
      {
        heading: 'Laying the fuse',
        paragraphs: [
          'The fuse is a dark red cord you drag across empty space, in a straight or diagonal line. It has to pass through open air only, so it lives in the corridor. What matters is that it spans from one plug to the other. In our tests the top row, the middle row and the bottom row of the corridor all worked, with clear times between 4.35 and 4.48 seconds.',
          'A cord that only just reaches the corner of each plug still clears, a little slower at about 4.6 seconds, because the flame touches less wood. Stretching it fully under both doors is the safer choice. A cord that stops at one door is the classic mistake: it burns nicely, and still leaves half the board dry.',
          'Lay the fuse before the spark. The spark occupies a square, and a fuse cannot be drawn through a square that is already taken.',
        ],
      },
      {
        heading: 'Where to put the spark',
        paragraphs: [
          'The spark only needs to touch the cord. Centred under the fuse it gave the best time we found, 4.35 seconds, because the fire splits and reaches both doors together. Placed at one end, under a door, it took about 4.65 seconds, since the far plug waits for the flame to cross. A spark high in a shaft worked too, near 4.8 seconds.',
          'Deep in a shaft is too far. That spark faded before it met the fuse, and the run stopped after a second and a half with both pots empty. Laying the cord without any spark gives the identical result, because the fuse never lights itself.',
        ],
      },
    ],
    hints: ['Fire needs a road between the two doors.', 'Stretch the fuse under both plugs, then put the spark right against the cord.'],
  },
  {
    id: '2-3',
    title: '2-3 Plank Bridge guide: lay one plank across the pit, high and level',
    description: 'Sandlab Spill 2-3 Plank Bridge solved: span the whole pit with one level plank just under the ledge. Why slopes, gaps and deep bridges cost you.',
    published: D3,
    updated: D3,
    lesson: 'Planks are solid ground before they are fuel: a level plank that spans a gap carries water like stone would.',
    sections: [
      {
        heading: 'Quick solution',
        paragraphs: [
          'Drag your single plank flat across the full width of the pit, one row below the top of the left ledge, and let it rest one square onto the far shelf. Water rolls off the ledge, runs over your bridge, drops onto the lower right shelf and pours into the pot. That placement was the fastest we found, 3.5 seconds. Nothing burns in this level; there is no spark at all.',
          'Plank Bridge is the third stage of world two. A tall pool rests on a ledge at the upper left. Where the ledge stops, a pit eight tiles wide falls away into the dark. On the far side, a little lower than the ledge, a stone shelf holds a deep pot. Without help the pool simply empties down the hole and the run is called stuck after roughly fifteen and a half seconds.',
        ],
      },
      {
        heading: 'Close the gap completely',
        paragraphs: [
          'We tried every flat plank inside the pit, 293 placements of different lengths and heights, and 35 of them cleared. The quick ones all began at the lip of the ledge and reached the far side with no crack at either end. Leave a one square opening and a thin stream pours through it the whole time. The pot still fills in the end, but those runs took between seven and a half and twelve and a half seconds, far beyond par.',
          'Slopes are a trap. A plank drawn at forty five degrees, rising or falling, is built from stepped squares, and water slips through the corners between them. All four slanted bridges we measured lost the pool into the pit.',
        ],
      },
      {
        heading: 'Height decides the clock',
        paragraphs: [
          'A level, full width plank works anywhere from the ledge row down to about seventeen rows below it, but the time climbs steadily with depth. A low bridge turns the pit into a basin that must fill before water can spill over the far lip. One or two rows under the ledge took 3.8 seconds. Six rows under the ledge took close to six, ten rows under near eight, and the deepest working row needed over thirteen.',
          'Below that the pool runs out before the basin is full. Water just sits on your plank, nothing reaches the pot, and the run stalls.',
          'Placed exactly level with the ledge top, the bridge works but is slower than one row lower, about 4.7 seconds, because water piles at the joint before it moves on.',
        ],
      },
      {
        heading: 'Chasing the par time',
        paragraphs: [
          'Par for this stage is one move. For the full score you also need to beat the par time, and only bridges one or two rows below the ledge top do it. Stretching the plank one square past the pit onto the far shelf shaves a little more, since water lands further along and slides straight down. If your bridge clears but feels sluggish, check both ends for a crack, raise it a row, and run it again.',
        ],
      },
    ],
    hints: ['Water needs a floor where the ledge ends.', 'Lay the plank flat from wall to wall, just below the height of the ledge.'],
  },
  {
    id: '2-4',
    title: '2-4 Oil Film guide: light the oil where the flame cannot rise',
    description: 'Sandlab Spill 2-4 Oil Film solved: put the spark in the small air pocket under the lid, not on the open oil cup. Why the flame then reaches both tanks.',
    published: D4,
    updated: D4,
    lesson: 'A flame on open oil jumps upward and dies, but oil pressed flat against a roof gives the fire nowhere to go except sideways, so it races along the whole film.',
    sections: [
      {
        heading: 'Where the spark goes',
        paragraphs: [
          'Drop your only spark into the little two square gap of air under the stone lid, in the middle of the board, right below the open cup of oil. Either square of that pocket works. The fire touches the hidden layer of oil that floats on the long water channel, runs left and right under the lid, and in our runs both wooden plugs had caught about a fifth of a second after the spark landed. Both pots were full after about seven seconds in our runs.',
          'Oil Film is the fourth stage of world two. Two tanks of water sit high on the left and right, each sealed by a wooden plug. Underneath runs a channel of water with a thin brown layer of oil on top, pressed against the ceiling. Far ends of that channel are closed by small wooden doors that lead down to the pots.',
        ],
      },
      {
        heading: 'Why the open cup is a trap',
        paragraphs: [
          'The cup of oil sitting in plain view is the obvious target, and it never works. We dropped the spark on its surface at the left edge, the right edge and the middle, sixteen random seeds each, and none of those forty eight runs cleared. Fire is a gas in this game. A burning drop of oil turns into flame, the flame floats straight up, and it leaves behind nothing but a small hole in the oil before it fades out.',
          'Under the lid the same flame is stuck. It cannot climb, so it stays beside the next drop of oil long enough to catch it, and that drop catches the next one. That chain is the whole lesson of this stage. We confirmed it by swapping the oil for plain water in a test copy: the pocket spark then simply fizzles.',
        ],
      },
      {
        heading: 'The second way in: from below a door',
        paragraphs: [
          'You can also start the chain at an end. Each wooden door has a narrow shaft below it. A spark placed in the column touching the left door, anywhere from level with it to five squares lower, burned that door, lit the oil behind it, and the flame ran across to the right plug and door too. Both pots filled in a little over eight seconds. The right shaft works too, but only up to three squares down, and it is slower: about 9.1 seconds, always past the par time. One column further from either door, nothing happens.',
          'That proves the oil really carries the fire across the board. With no oil, lighting one door only ever opens one side, and one pot cannot finish the level on its own.',
        ],
      },
      {
        heading: 'What the numbers say',
        paragraphs: [
          'Of all 314 places a single spark can go, only 12 cleared, under four percent, so guessing rarely pays. Sparks in the sky above the tanks land on water, turn to steam and vanish. A spark inside a pot is far too low to matter. The air pocket is the quickest start, around 7.2 seconds, because the fire reaches both plugs at almost the same moment. If you went through a shaft and missed the par clock, try the pocket next.',
        ],
      },
    ],
    hints: ['Open oil only flickers. Look for oil under a roof.', 'Put the spark where the flame touches the oil but has no room above it to escape: the small gap under the lid.'],
  },
  {
    id: '2-5',
    title: '2-5 Cold Plug guide: jam the ice into the left drain, not the right pit',
    description: 'Sandlab Spill 2-5 Cold Plug solved: wedge the ice block into the left floor hole so the basin rises to the side outlet. Why the right pit is a decoy.',
    published: D5,
    updated: D5,
    lesson: 'Water always escapes through the lowest opening that leads somewhere, so seal that one and the pool has to climb until it finds the higher exit.',
    sections: [
      {
        heading: 'Answer first',
        paragraphs: [
          'Put your single ice block inside the left hole in the basin floor, the one with the skull pot underneath. Sink it so its top half still sits in the bottom row of the basin and its lower half fills the mouth of the hole. With that drain sealed, the falling water collects, rises about two squares, and pours through the opening in the right wall, down a long chute, into the goal pot. That placement cleared in 4.43 seconds, the quickest result we measured.',
          'Cold Plug is the fifth stage of world two and the first to hand you ice. A slab of water hangs at the top of a wide stone basin. The floor of that basin has two narrow holes, each exactly two squares across. On the right wall, a little above the floor, a short window leads to the goal. No spark, no fuse, no plank: just one cold block.',
        ],
      },
      {
        heading: 'Two holes, only one of them matters',
        paragraphs: [
          'The right hole looks like the same trap as the left one, but it is a closed pit six squares deep. It swallows a little water, is brimming roughly 1.5 seconds into a winning run, and from then on it is harmless. Plugging it feels clever and does nothing. All six spots in that pit failed.',
          'The left hole is the real leak. It drops straight into the skull pot, and because it is the lowest open path, the water takes it before the pool can ever reach the window. If you leave it open, the skull pot is hit about 1.6 seconds after you press Run and the attempt ends right there. Blocking the window or the chute on the right is even worse; you seal the exit you need and the drain still runs.',
        ],
      },
      {
        heading: 'Why it has to go inside the hole',
        paragraphs: [
          'Ice in this game is solid and it does not drop when you place it. It hangs exactly where you tapped, and nothing here is hot enough to melt it; in every run we traced the block stayed whole to the end. That means a block floating in the basin air is just an obstacle the water flows around. We checked all 248 open basin spots and none of them worked.',
          'Setting the block on top of the hole is a near miss that still fails. The ice covers the opening from above, yet liquid slips under its edges at the corners and trickles down, so the skull pot is reached after about 1.7 seconds. The block has to be wedged into the gap itself, where the stone walls press against both sides.',
        ],
      },
      {
        heading: 'Depth and the par clock',
        paragraphs: [
          'Every one of the seven positions down that drain column clears, but the clock runs slower the deeper you go, because the shaft above your plug fills with water that never helps. Half sunk was 4.43 seconds. Fully inside with its top flush to the floor took 4.57, and each step down added about a tenth or more: 4.67, 4.83, 4.93, then 5.07. The lowest spot, poking into the ceiling of the skull pot, needed 5.53 seconds and missed the 5.1 second par.',
          'Across sixteen random seeds the half sunk plug cleared every time, between 4.27 and 4.70 seconds. In total only seven of the 348 places where the block fits succeed, about two percent, so this is not a level to solve by tapping at random. As a sanity check we swapped the ice for a spark in a test copy; dropped into that same drain, the flame did nothing and the skull pot flooded.',
        ],
      },
    ],
    hints: ['Find where the water leaves first.', 'Wedge the ice into the left hole in the floor, the one above the skull pot, so the pool can climb to the side window.'],
  },
  {
    id: '2-6',
    title: '2-6 Acid Test guide: the grey plug is the only one acid can open',
    description: 'Sandlab Spill 2-6 Acid Test solved: drop the acid over the one stone plug, not the dirt hole under the tap. Acid eats rock but leaves dirt alone.',
    published: D6,
    updated: D6,
    lesson: 'Acid only dissolves what its recipe lists. In Sandlab that means stone, metal and wood, and never dirt, so read what a barrier is made of before you spend the drop.',
    sections: [
      {
        heading: 'Answer first',
        paragraphs: [
          'Nine narrow holes run along the floor of the basin, and every one is sealed a square below its mouth. Eight of those seals are brown dirt. One is grey stone: the sixth hole counting from the left, the middle hole of the tight group of three on the right. Release your acid on the lowest open row, directly over that grey seal. The acid eats the stone, the tap water pours through the hole, and the goal pot underneath fills. Our run of that move cleared in 4.13 seconds against a par of 4.8.',
          'Acid Test is level six of the second world, and it is where acid first appears in your toolbox. You get a single drop, there is nothing to dig, and the faucet starts by itself when you press Run.',
        ],
      },
      {
        heading: 'Why the hole under the tap is a trap',
        paragraphs: [
          'Your eye goes to the third hole, the one the stream lands in. It looks like the drain the level wants you to open, and for ten stages of world one dirt was the stuff you cleared out of the way. Acid flips that habit. The reaction table pairs it with stone, metal, wood and plank, and dirt is not on the list at all. We dropped the acid into that hole and counted the brown seals before and after: 128 dirt cells at the start, 128 at the end, not one grain lost. The tap water then reached the acid and turned it to steam, and the run stalled at 5.87 seconds.',
          'Every dirt hole behaves the same way. Across all eight of them, acid dropped into the mouth or onto the row just above failed each time: sixteen tries, zero clears.',
        ],
      },
      {
        heading: 'What the winning run looks like',
        paragraphs: [
          'The grey plug is a full square thick. With the acid parked on top of it, the first column of stone is gone after 0.98 seconds, almost exactly when the spreading water arrives at that hole. The first water lands in the pot at 1.90 seconds and the goal is met at 4.13. The tap itself keeps pouring for about two seconds, so there is plenty to fill the pot once the way is open.',
          'Placing the acid inside the mouth of the hole also works but costs time: 4.70 seconds, still under par. Drops from four to seven squares above the grey hole spread out on the way down and needed roughly 6.6 to 6.8 seconds, a clear but no par star.',
        ],
      },
      {
        heading: 'Numbers from the simulator',
        paragraphs: [
          'We tested all 430 empty squares where the acid can be placed. Thirty of them clear, about seven percent, and only six of those beat par; all six lie within one square of the stone hole and no more than three squares up. Doing nothing stalls at 4.88 seconds with the water pooled on the floor.',
          'Across sixteen random seeds the answer move cleared every time, between 4.07 and 6.73 seconds, and ten of the sixteen came in under par. To prove the seal material is what decides the level, we edited test copies. Turning the grey plug into dirt made the answer move fail. Turning every dirt plug into stone let the hole under the tap open too, in 5.20 seconds. Swapping the acid for ice or a spark at the right spot failed as well.',
        ],
      },
    ],
    hints: ['Look at what each plug is made of.', 'Acid ignores dirt. Drop it right above the single grey stone plug, the middle of the three holes on the right.'],
  },
  {
    id: '2-7',
    title: '2-7 Dry Well guide: open the hole the water reaches last',
    description: 'Sandlab Spill 2-7 Dry Well solved: water turns acid into steam, so skip the five holes under the faucet and melt the lone plug at the end of the tunnel.',
    published: D7,
    updated: D7,
    lesson: 'Acid and water destroy each other on contact. A drop that has to chew through rock needs dry time, so spend it where the flood arrives last, not where it lands first.',
    sections: [
      {
        heading: 'Answer first',
        paragraphs: [
          'The faucet pours into a tall basin on the right whose floor has five narrow holes. From the bottom of that basin a low tunnel, two squares high, runs off to the left, and near its far end sits a sixth hole. All six are sealed with the same grey stone, two squares deep. Put your single acid drop in the tunnel directly over that lonely sixth hole. It eats through the seal before the water gets there, the flood then drains down into the pot at the lower left, and our run finished in 7.73 seconds against a par of 8.8.',
          'Dry Well is the seventh stage of the second world and its second acid puzzle. One drop, nothing to dig.',
        ],
      },
      {
        heading: 'Why the holes under the faucet never open',
        paragraphs: [
          'After Acid Test you know acid dissolves stone, so the hole under the stream looks like the target. The catch is in the reaction table: when acid touches water, each touching pair has a one-in-five chance every tick to turn into steam, and both cells vanish. Melting two squares of rock takes longer than the faucet gives you.',
          'We timed it. Under the stream, water reached the acid 0.42 seconds after Run and no acid was left at 0.75 seconds; 22 of the 32 stone cells in that seal were still standing, and the run stalled at 6.88 seconds. The other four basin holes went the same way: water arrived between 0.43 and 0.67 seconds, the acid was gone by 1.08 at the latest, and every seal kept between 14 and 18 cells. Dropping into the mouth of each one or on the row just above gave ten attempts and ten failures. The puff of white you see is your acid turning to vapour.',
        ],
      },
      {
        heading: 'How the winning run beats the flood',
        paragraphs: [
          'The tunnel is narrow, so the spreading water needs time to crawl along it. With the drop parked over the far hole, the stone gave way at 1.23 seconds. The first water only reached that hole at 1.58 seconds, a head start of about a third of a second. First water hit the pot at 2.47 seconds; the faucet empties in roughly a second and a half, plenty to fill it.',
          'Dropping it one row lower, into the opening itself, took 8.10 seconds, still a par star. Most squares along the tunnel floor also clear because the acid trickles into the opening, but the ones nearest the basin mostly fail: the water gets there first.',
        ],
      },
      {
        heading: 'Numbers from the simulator',
        paragraphs: [
          'The drop can go on 310 empty squares. Twenty-seven of them clear, about 8.7 percent, and sixteen of those beat par. Twenty-two of the 28 tunnel squares win. In the tall basin only four of 112 do, all just above the basin hole nearest the tunnel, which the water reaches last on that side, and each needs about ten seconds. Nothing below a seal or in the drain works, and doing nothing stalls at 6.75 seconds.',
          'With sixteen random seeds the answer cleared every time, from 7.13 to 8.83 seconds, fifteen of them under par. To show that water timing decides it, we moved the faucet in a test copy so it poured into the tunnel instead. The same drop then stalled at 1.87 seconds, while the second basin hole from the left, now away from the stream, opened in 18.67 seconds. Ice or a spark in the winning spot fails, and so does acid if the seals are made of dirt.',
        ],
      },
    ],
    hints: ['Acid hates water. Where does the water get to last?', 'Ignore the five holes under the faucet. Drop the acid in the low tunnel, right over the lone hole near its far left end.'],
  },
  {
    id: '2-8',
    title: '2-8 Rain Check guide: turn the tank into a clock',
    description: 'Sandlab Spill 2-8 Rain Check solved: let the tank fill before the water reaches the acid, and seal the drain below the point where both drains join.',
    published: D8,
    updated: D8,
    lesson: 'Ice does not only stop water; it can make water wait. A full tank is a timer, and the acid needs that time on the stone before any water touches it.',
    sections: [
      {
        heading: 'Answer first',
        paragraphs: [
          'The spout pours into a tall tank. Its floor has two ways out: a wide hole in the middle and a narrow gap on the left, and the two meet in one short shaft before a corridor carries the water right to the well. The well is shut by a thick stone plug, and a small pool of acid waits behind a gate beside it. Put your ice in that shared shaft, below the point where the narrow gap joins, and tap the gate within the first three seconds. The tank then has to fill to the top before water spills over the right-hand side and falls into the well. By then the acid has eaten through the plug and the water drops straight into the pot. Our run finished in 11.37 seconds.',
          'Rain Check is the first room in the second world that keeps its hint locked until you have failed twice. It asks you to combine two lessons you already have: ice blocks water (Cold Plug) and water kills acid (Dry Well).',
        ],
      },
      {
        heading: 'Why the first ideas fail',
        paragraphs: [
          'Tapping the gate straight away looks right, because acid needs a head start. Without ice, water reaches the well 2.1 to 2.3 seconds after Run, while the acid needs 4.5 to 6.1 seconds to get through the plug. Across sixteen random seeds the acid never made it; the leftover water then backs up the corridor into the skull pot.',
          'Sealing the mouth of the well keeps the water off the acid, but the water now has no way down. It backs up the corridor and reaches the skull pot in about four seconds on every seed we tried, while part of the stone plug is still standing. Plugging only the wide hole under the tank is the most common near miss: the narrow gap on the left still drains the tank, so water arrives almost as early and the acid turns to steam. Blocking the overflow on the right does nothing for the acid at all.',
        ],
      },
      {
        heading: 'Why the full tank wins the race',
        paragraphs: [
          'With the shared shaft sealed, nothing leaves the tank until it is full. Over sixteen seeds the first water reached the well between 7.7 and 7.9 seconds after Run, and with the gate tapped at 0.7 seconds the acid had finished the plug about a second earlier in every one of them. That margin is why the timing of your tap is forgiving: any tap from the instant you press Run to about three seconds later wins on every seed we tried.',
          'The overflow on the right looks like a shortcut that will flood the acid. It is the opposite. It is the only door left once the tank is full, and the time the tank takes to fill is your clock.',
        ],
      },
      {
        heading: 'Numbers from the simulator',
        paragraphs: [
          'The ice can go on 327 empty spots. Paired with taps at 0, 0.7, 1.5 and 2.5 seconds, only six spots ever clear, all in the shaft below the join. No single move clears. Two random moves cleared 0.5 percent of the time, and a set of fifteen first-guess plans written by a tester who had not seen this page cleared once.',
          'Every trap we registered fails fast. With no tap or with an immediate tap, sealing the well, sealing the overflow or plugging only the wide hole all end in the skull pot within nine seconds. Doing nothing at all reaches the skull pot at 4.8 seconds.',
        ],
      },
    ],
    hints: ['Blocking water also delays it. What could make the water wait?', 'The tank has two drains. Find where they join, and keep the well itself open.'],
  },
  {
    id: '2-9',
    title: '2-9 Low Door guide: follow the acid, not the water',
    description: 'Sandlab Spill 2-9 Low Door solved: the acid drains into the deepest hole before it ever reaches the stone plug, so the ice belongs over that hole.',
    published: D9,
    updated: '2026-12-17', // copy-audit-1217 사실 정정(솔버 수 문장)
    lesson: 'Acid is a liquid like water and takes the same lowest door. Before you protect it from the water, check where it will run when the gate opens.',
    sections: [
      {
        heading: 'Answer first',
        paragraphs: [
          'A wide tub sits under the tap at the top of the room. Only when the tub is full does water spill over its upper left lip and fall down a long shaft onto a stone plug. On the right, a tank of acid sits behind a gate, and the corridor out of that gate has two holes in its floor: a shallow notch next to the gate and a deep, blind pit nearer the shaft. Put your ice in the deep pit, a little below its mouth, and open the gate early. The acid now runs past the sealed pit and down onto the plug, eats through it in about two to three seconds, and the water that comes later drops through the open hole to fill the pot. The fastest clean run we recorded took 11.3 seconds.',
          'Low Door is the second room in this world that holds back its first hint until your second failed attempt. It reuses things you already know: acid eats stone (Acid Test), water kills acid (Dry Well), and ice stops a liquid (Cold Plug). What is new is turning the last rule around and asking where the acid itself will flow.',
        ],
      },
      {
        heading: 'Why the first ideas fail',
        paragraphs: [
          'After the last two rooms the natural move is to guard the acid from the water: lay the ice over the plug, or across the shaft. The acid never gets there to need guarding. With the gate open and no ice in the pit, more than half of the tank drains into that pit, the plug stays whole, and the falling water piles up and spills into the small skull pot beside the shaft. Across sixteen random seeds this ended the run between 7.0 and 8.5 seconds after Run.',
          'If you already suspect the acid will drain, the closest hole is the tempting one: the notch right at the gate. It holds only a thin layer of the tank. The rest of the acid carries on to the deep pit and disappears there just the same. Opening the gate with no ice at all fails for the same reason, at every tap time we tried.',
        ],
      },
      {
        heading: 'Why the water is not the problem',
        paragraphs: [
          'The tub is your clock, and it costs you nothing. On all sixteen seeds we ran, water only touched the plug 6.3 to 6.6 seconds in. With the pit sealed and the gate opened at once, the acid broke through the plug between 1.9 and 2.8 seconds. That is why one block of ice is enough: none of it has to go to the water.',
          'The timing is forgiving as long as you do not wait. Any tap from the moment you press Run to about four seconds later cleared on all sixteen seeds. Wait longer and the acid is still working on the stone when the water lands on it.',
        ],
      },
      {
        heading: 'Numbers from the simulator',
        paragraphs: [
          'No single move clears: all 358 plans with fewer moves fail, so the gate alone and the ice alone are both dead ends. Two random moves cleared 1 time in 354. Thirty-four opening plans, written in two fresh test sessions that saw only a phone-sized capture of the start screen, produced three clears.',
          'The three traps we registered lose fast whether you never tap or tap right away. Ice over the plug, ice in the notch by the gate, and ice where the corridor meets the shaft each send water into the skull pot before nine seconds pass.',
        ],
      },
    ],
    hints: ['Acid pours like water. Where does it go first?', 'Two holes, one tank. Which hole could hold all of it?'],
  },
  {
    id: '2-10',
    title: '2-10 Sand Scale guide: weigh the bins before you light them',
    description: 'Sandlab Spill 2-10 Sand Scale solved: falling sand lifts the pool, so burn the third and fourth bins and leave the full bin on the right alone.',
    published: D10,
    updated: D10,
    lesson: 'Sand that sinks into water takes its place and pushes the surface up. Add up what each bin holds before you choose which two to burn.',
    sections: [
      {
        heading: 'The short answer',
        paragraphs: [
          'Five bins of sand hang over a still pool, each sitting on a strip of fuse, and the pool chamber has a drain on each side. The left drain is the lower one and leads down to the pot; the right drain is higher and leads to the skull pot. Put one spark just under the third bin from the left and the other just under the fourth. Both fuses catch, both loads of sand drop into the pool together, the water climbs until it pours steadily out of the left drain, and the pot fills. Across sixteen random seeds this plan cleared every time, between 9.2 and 11.0 seconds after Run.',
          'Sand Scale is the third room in this world that keeps its first hint locked until your second failed attempt. The spark works the way it did in Wooden Door: it climbs a short way and dies, so it must start right below the fuse you want to burn. The new part is what comes after the fire.',
        ],
      },
      {
        heading: 'Two tempting mistakes',
        paragraphs: [
          'The bin on the far right is packed to the top, and with a dry pot it feels like the obvious first burn. It is too much. Whenever that bin is lit, alone or paired with any other bin, the water rises out of the right drain and the skull pot ends the run about 3.4 seconds after Run, the same on all sixteen seeds. The pot gets a fifth of its water at most by then.',
          'The nearly empty bin on the left is the opposite mistake. Its sand hardly moves the surface, the run stalls within seven seconds, and the pot holds only a fifth to a quarter of what it needs. Doing nothing at all is not quite nothing: a little water already rests in the mouth of the left drain and trickles out, around a tenth of the pot, before the run stops.',
        ],
      },
      {
        heading: 'Treat the pool like a scale',
        paragraphs: [
          'Sand sinks through water and takes its room, so every grain you burn lifts the surface a little. The pool therefore reads the total amount of sand you drop, and the two drains mark the bottom and the top of the band you need. Too little and the water barely clears the low lip; too much and it reaches the high one.',
          'Only one pair lands inside that band. The third and fourth bins together hold slightly less sand than the full bin by itself, enough to keep the left drain running until the pot is full but not enough to reach the right drain. The next biggest pair without the full bin, the second and fourth, leaves the pot between two thirds and seven eighths full, and every pair that includes the full bin overflows.',
        ],
      },
      {
        heading: 'What the solver measured',
        paragraphs: [
          'All 466 one-spark plans fail, and so does doing nothing: no single bin finishes the room. Random two-move plans cleared 3 times in 1000. We also ran each of the ten possible pairs of bins on sixteen seeds: the third and fourth bins cleared on all of them and every other pair failed on all of them. With the right pair lit, nudging either spark by one tile in any legal direction still cleared in all ten shifted plans.',
          'Both traps we registered fail quickly. The full bin alone sends water into the skull pot in about three and a half seconds, and the emptiest bin alone stalls with the pot short in under seven.',
        ],
      },
    ],
    hints: ['Falling sand takes up room in the pool.', 'Add up what each bin holds. The full bin alone is already too much.'],
  },
  {
    id: '2-11',
    title: '2-11 Stone Skin guide: price both paths before you dig',
    description: 'Sandlab Spill 2-11 Stone Skin solved: water turns lava to stone where it lands, so the lava path costs a small crust and the empty pit costs a pitful.',
    published: D11,
    updated: D11,
    lesson: 'Water that lands on lava turns the surface to stone and then runs off it. An empty hollow is the opposite: it keeps every drop until it is full.',
    sections: [
      {
        heading: 'The short answer',
        paragraphs: [
          'A spout fills a small room whose floor is raised in the middle, so the water gathers at the two ends, each sealed by a thin dirt plug. Under the left plug a short drop leads through a small opening into a covered pit that is empty; under the right plug the same kind of opening sits on top of a covered pit of lava. Next to each opening a shaft runs down to a second plug just above the wide pot. Drag sideways across the right plug in the room, then straight down through the plug at the foot of the right shaft. The water lands on the lava, runs off the stone it makes, pours down the shaft and fills the pot. Across sixteen random seeds this plan cleared every time, between 4.1 and 4.8 seconds after Run.',
          'Like the other harder rooms in this world, Stone Skin keeps its first hint locked until your second failed attempt. Dig works as it did in First Drop: a stroke removes the dirt it passes through. The plugs in the room are a single row thick, so one sideways stroke opens them; the plugs above the pot are two rows thick, so drag straight down through both.',
        ],
      },
      {
        heading: 'Two tempting mistakes',
        paragraphs: [
          'Most people steer the water away from the lava and open the left side, room plug and shaft plug together. It looks safe, and some water does reach the pot, but far too little. The covered pit has to fill completely before anything moves on, and it holds most of what the spout gives. On sixteen seeds the pot ended with 94 to 108 of the 300 cells it needs, roughly a third, and the run stopped between 6.9 and 8.2 seconds after Run.',
          'The other slip is to open the right plug in the room and the left plug above the pot. The water crosses the lava exactly as it should, then drops down the right shaft onto a plug that is still whole, and the pot never sees a drop. That run ends about five seconds after Run. Leaving the room shut ends sooner still: the spout empties into the room and everything settles in about two and a half seconds.',
        ],
      },
      {
        heading: 'Why the lava is the cheap way',
        paragraphs: [
          'Water and lava do not mix. Where they touch, the lava turns to stone and the water boils off as steam. The lava pit is covered except for the opening under the room, so the first water through that opening hardens the lava right there into a small plate of stone, and the rest of the lava is sealed beneath it. After that the water runs off the plate toward the shaft as if the pit were not there. The price of the lava is the few cells of water it takes to build that plate.',
          'The empty pit charges by volume instead. Water falling through its opening spreads out under the cover and stays there, and nothing reaches the shaft until every cell of the pit is full. Both pits have the same shape, so they look like a fair choice, but one costs a small plate of water and the other costs the whole pit. That difference is the room.',
        ],
      },
      {
        heading: 'What the solver measured',
        paragraphs: [
          'All 31 plans with a single stroke fail, so no lone opening finishes the room. Of 378 two-stroke plans built from every legal cut, 12 cleared. With the intended plan, sliding either stroke by one tile in any legal direction still cleared in all seven shifted plans. We also asked two fresh test sessions to write down the plans they would try first, given nothing but the opening screen at phone size: of their 28 plans, 2 cleared.',
          'Both traps we registered fail on every one of the sixteen seeds. The left route stops with the pot short, and the right room plug paired with the left shaft plug stops with the pot dry.',
        ],
      },
    ],
    hints: ['Water and lava make stone. How much water does that take?', 'Both pits have the same shape. One keeps a small plate of water, the other keeps all it can hold.'],
  },
]
