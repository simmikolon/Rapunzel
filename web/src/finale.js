import { W, H, SAFE, GRAVITY, PLAYER_H, PARALLAX_TOWER, JUMP_VY } from './config.js';
import { TILE_H, TOWER_W } from './art/tiles.js';
import { World } from './world.js';
import { audio } from './audio.js';
import { clamp, lerp, approach, easeOutBack, easeOutCubic, easeInOutCubic, mixHex, TAU, RNG } from './util.js';
import { STAGES, towerHeight } from './stages.js';
import { toLayer, toWorld, rosesToTheTop, speech } from './story.js';
import { drawRibbon, drawPlankTag, paint, TAIL } from './sign.js';
import { drawWord, wordWidth } from './art/logo.js';
import { BALCONY, RAPUNZEL_H } from './art/finale.js';
import { FIGURES } from './player.js';
import { PAL as C } from './palette.js';
import { drawBubbled, SPELLS } from './spells.js';
import { HOLLOW_LOOK } from './art/hollow.js';

// A tower's finale (docs/plans/towers.md), told in the game's own world as
// the opening story is (story.js), and ending where that one ends.
// He has climbed the tower and lands on Rapunzel's balcony under the roof;
// she runs out to him. Then the witch comes: she gets him off the balcony
// with one of her tricks and makes the tower grow, up out of the ground,
// and the picture goes up with its top to the height it has now. On the
// lawn he arrives as her trick left him, a board says which tower is next,
// the braid comes down again and he answers.
// It is not the same scene twice running: the witch's trick, which side
// he and Rapunzel stand on and what is said change from tower to tower
// (TRICKS, LINES).
// In a round (`live`) the top is the round's own world, taken over where he
// landed: he waits there, and the scene's own figure hops over the rail in
// his place. When the picture is shut the world is told that the tower has
// grown (World.nextTower), so the lawn it opens on is the next tower's, and
// its countdown follows. Shown by itself (?scene=finale), the top is a
// world of its own that nobody plays in (`show`: the tower outside with a
// roof on it, as in the story) and the lawn is the title's.
// In the endless tower her balcony is a top on the way (flow.js `top`), and the scene a shorter one (`again`,
// AGAIN): the same people and the same tricks, in the round's own world, which stays as it is. The picture does
// not go up and does not close: the tower's top goes up out of it, and he comes back onto the floor under where
// the balcony was, as her trick left him, and is the round's own again there (World.passTop). The witch is
// angrier each time he reaches her in a climb, and what is said is another line each time (AGAIN_LINES).
export const FINALE = {
  wall: 2826,            // shown by itself: the tower's wall up there (towerwall.js TowerPlan, by this seed: the story's)
  floorAt: 0.72,         // where the balcony's floor is in the picture, as a share of its height from the top
  fadeIn: 0.45,          // the picture comes up out of black
  // --- reached
  from: 520, over: 110,  // he comes up from this far under the floor (px; in a round: from the floor, where he landed) and clears it by this much: over the rail
  hop: 560,              // his hops for joy (px/s)
  out: [0.5, 1.0],       // Rapunzel comes out of her door, from .. to (s)
  hero: [1.45, 3.6],     // what she says to him
  ribbon: [2.0, 4.3],    // the ribbon that says which tower he has climbed
  lanterns: 1.1,         // the sky's lanterns begin to rise
  // --- the witch
  witch: 4.6,            // her cackle; the light turns
  path: [[4.7, 640, 860], [5.6, -310, 650], [6.5, 150, 352]],      // her way round the roof and down before the wall, over Rapunzel: [s, px from the tower's middle, px above the balcony's floor]
  halt: [6.6, 7.8],      // what she says to them
  zap: 8.0,              // her trick begins (TRICKS) ...
  spell: [8.0, 8.9],     // ... with its word
  growSay: [9.4, 10.6],  // what she says to the tower
  // --- the tower grows
  grow: 9.9,             // it begins to rise,
  growT: 2.8,            // has grown to its new height in so long, the picture going up with its top,
  lag: [40, 300],        // which the picture follows this quickly (per second) and no further behind than this (px),
  hold: 1.1,             // and there the picture rests so long before it closes
  black: 0.35,           // it closes in so long, and opens on the lawn as quickly
  // --- the lawn again (seconds after it has opened)
  board: [0.7, 5.0],     // the board that says which tower is next
  braid: [2.4, 3.5],     // the braid comes down again
  answer: 3.8,           // what he says
  settle: 5.3,           // then the next tower's countdown (shown by itself: the title)
  skipFade: 0.25,
  veil: ['#2a0f4a', 0.26],      // the witch's light: a colour laid over the picture, and how strongly
  magic: ['#c9a0ff', '#ff9ad8', '#ffffff'],
  soot: '#3d3842',       // what her lightning leaves of his colours
};
// The witch's tricks, how she gets him off the balcony: one after the other from tower to tower (`ORDER`). `word`
// is what she says to it, `land` when he is the round's own again on the lawn (s after its picture has opened).
//   bubble  a soap bubble closes round him and carries him off; it sets him down and bursts
//   shove   she dives at him on her broom and sweeps him off; he comes down head over heels and sees stars
//   frog    she turns him into a frog, crown and all; on the lawn the frog hops twice and is himself again
//   bolt    a storm cloud, her lightning: he stands there black with soot, and goes up like a cork
//   poof    gone in a puff of smoke, and out of another on the lawn
export const TRICKS = {
  bubble: { word: 'Bubble!', land: 1.9 },
  shove: { word: 'Shoo!', land: 1.9 },
  frog: { word: 'Ribbit!', land: 1.75 },
  bolt: { word: 'Zap!', land: 1.9 },
  poof: { word: 'Begone!', land: 0.85 },
};
const ORDER = ['bubble', 'shove', 'frog', 'bolt', 'poof'];
// What is said, each line the next one of its row from tower to tower (the rows are of different lengths, so the
// same scene does not come round for a long while). The first of each is the first tower's.
export const LINES = {
  hero: ['My hero!', 'You came back!', 'Up here again!', 'You made it!'],      // Rapunzel, when he has landed
  halt: ['Not so fast!', 'You again?!', "Oh no you don't!"],                   // the witch, when she has come
  grow: ['Grow, tower, grow!', 'Higher, tower!', 'Up, up, up!', 'Taller! Taller!'],      // the witch, to the tower
  call: ['Rescue me!', 'Not again!', 'Hurry!', 'Even higher?!'],               // Rapunzel, on her way up
  answer: ['On my way!', 'Here I come!', 'Up I go!', 'Wait for me!'],          // he, on the lawn
};
// A top on the way (the endless tower): what is other than in FINALE. The same order, quicker. `up`: how far the
// tower's top goes up, in heights of the picture (it is out of sight long before it stands); `back`: by the
// witch's trick, how long after the tower stands he is the round's own again (s); `lead`: how long before it
// stands his way back begins (the frog's begins with its leap off the rail).
export const AGAIN = {
  out: [0.4, 0.9], hero: [1.2, 3.0], ribbon: [1.5, 3.3], lanterns: 0.9,
  witch: 3.4, path: [[3.5, 640, 860], [4.05, -310, 650], [4.6, 150, 352]],
  halt: [4.7, 6.0], zap: 6.2, spell: [6.2, 7.0], growSay: [7.6, 8.7],
  grow: 8.1, growT: 2.2, hold: 0, up: 3,
  pop: [0.55, 1.85],     // the tower's next rows pop up in the picture, from the floor upwards: from .. to (s after it begins to grow; world.js growTop, POP)
  back: { bubble: 0.1, shove: 0.5, frog: 0.15, bolt: 0.3, poof: 0.25 },
  lead: { bubble: 1.1, shove: 0.9, frog: 0, bolt: 1.2, poof: 0.02 },
  // how angry she is, by how often he has reached Rapunzel in this climb (the first time, the second, ... the
  // fifth and every further one): how red she is and how strong the red light about her, how she shakes while she
  // speaks (px), puffs of steam a second, and how many marks of anger stand over her hat (`mark`: one of them, in
  // art pixels)
  anger: { tint: [0, 0.12, 0.24, 0.36, 0.48], red: '#ff5a48', glow: [0, 0.14, 0.24, 0.34, 0.46], shake: [0, 0, 4, 4, 8], steam: [0, 4, 9, 16, 26], marks: [0, 1, 1, 2, 3],
    mark: [[1, 0], [3, 0], [0, 1], [1, 1], [3, 1], [4, 1], [0, 3], [1, 3], [3, 3], [4, 3], [1, 4], [3, 4]], ink: '#ff3b30' },
};
// What is said there. The witch's rows are by her anger (the first row the first time he reaches Rapunzel in a
// climb, the last the fifth time and after); of a row, and of the others' lines, it is the next one each time the
// scene is shown on a device, so that it is not the same scene twice.
export const AGAIN_LINES = {
  hero: [['My hero!', 'You came!', 'You found me!'], ['You came back!', 'Up here again!', 'You made it!'], ['I knew you would!', 'You never give up!', 'Still climbing!', 'My brave prince!']],
  halt: [
    ['Not so fast!', "Oh no you don't!", 'Who let you up here?!'],
    ['You again?!', 'Not you again!', 'Still climbing?!'],
    ['How many times?!', 'I said NO!', 'Enough of this!'],
    ['ARGH! YOU AGAIN!', 'WHY will you not fall?!', 'That does it!'],
    ['NOT! AGAIN!!', 'GRRRAAAH!', 'My poor nerves!', 'I CAN NOT EVEN!'],
  ],
  grow: [
    ['Grow, tower, grow!', 'Higher, tower!'],
    ['Up, up, up!', 'Taller! Taller!'],
    ['Higher! Much higher!', 'Grow, I said!'],
    ['Twice as high!', 'Into the clouds!'],
    ['TO THE MOON!', 'Up till he gives up!', 'HIGHER THAN HIGH!'],
  ],
  call: ['Rescue me!', 'Not again!', 'Hurry!', 'Even higher?!', 'See you up there!', "I'll wait for you!"],
  answer: ['On my way!', 'Here I come!', 'Up I go!', 'Wait for me!', 'Higher it is!', "I'll be back!"],
};
// The witch's spell at a top on the way (spells.js), `son`: what its two scenes have that AGAIN's does not.
// The cast (`spell`): her bubble does not bring the prince down again. It goes up with the tower's top and out of
// the picture, he calling from in there; and when the tower stands Lord Springalot comes up from under the picture
// on his rocket and comes down on the floor under where the balcony was: he is the round's own from there.
// The rescue (`rescue`): the balcony at the chase's end, the bubble by its roof. The son lands on the balcony as
// the prince does, looks up, his rocket takes him up to the bubble and it bursts; the prince drops onto the
// balcony beside him and they hop for joy. All that follows is as ever, `wait` later: Rapunzel's word, the ribbon,
// the witch; then the son says goodbye and is off on his rocket before her trick, which is the prince's again.
export const SON = {
  cry: [-1.0, 0.75],        // the prince calls from the bubble: from .. to (s after the tower begins to grow: before it, between the witch's two lines)
  come: -0.3, fly: 1.2,     // the son comes into the picture (s after the tower stands), and is down on the floor so long after
  over: 280,                // ... having flown so far over that floor (px)
  wait: 1.7,                // the rescue: what follows it is so much later than in AGAIN
  look: 0.3, up: 0.4,       // after his landing he looks up so long, and is up at the bubble in so long
  drop: 0.45,               // the prince is down on the balcony so long after the bubble has burst
  bye: [1.9, 2.8], off: 2.4,      // the son says goodbye: from .. to (s after the witch has come), and when his rocket takes him off
  spots: { son: -24, dad: -118, rap: 96 },      // where the three of them stand on the balcony (px from its middle; she is at BALCONY.stand else)
};
export const SON_LINES = {
  word: ['Up you go!', 'Float away!', 'Bubble, and UP!'],                            // the witch, to her trick
  cry: ['Son! Help!', 'A little help?!', 'Son! The rocket!'],                           // the prince, from the bubble on its way up
  got: ['Got you, Dad!', 'Pop!', 'There you are!'],                                  // the son, as the bubble bursts
  hero: ['My heroes!', 'Both of you!', 'What a team!'],                              // Rapunzel, when they have landed
  halt: ['TWO of you now?!', 'Now there are TWO?!', 'The whole family?!'],           // the witch, when she has come
  bye: ['Bye, Dad!', 'Home for dinner!', 'Call me again!'],                          // the son, before he is off
};
// The witch's spell `frog`: what its two scenes have.
// The cast (`spell`): her frog trick as ever, the frog's leap off the rail and down onto the floor under where the
// balcony was; but when the tower stands there is no puff: her magic fizzles about him and he is a frog still,
// Rapunzel having called down what will help. He is the round's own from there, as a frog.
// The rescue (`rescue`): it is the frog who comes up, and he lands on the rail. He sits there, Rapunzel sees
// him, he leaps into her arms and she kisses him on his crown: a heart, a flash, a puff, and the prince comes
// down beside her and hops for joy. All that follows is as ever, `wait` later; the witch's trick there is never
// the frog.
export const FROG = {
  back: 1.1,                // the cast: he is the round's own so long after the tower stands (s)
  still: [0.15, 1.1],       // ... and says so, from .. to (s after it stands)
  wait: 2.1,                // the rescue: what follows it is so much later than in AGAIN
  sit: 0.95,                // after his landing he sits so long, and she sees him
  oh: [0.1, 1.15],          // ... and says so, from .. to (s after his landing)
  up: 0.32,                 // his leap into her arms takes so long
  kiss: 0.8,                // the kiss lasts so long
  drop: 0.3,                // the prince is down on the balcony so long after it
  at: [-4, 26],             // where she holds him: px from where she stands (toward where he sat), and his feet so high over the floor: his crown at her lips
  h: 104,                   // so high is he, for what he says (px)
};
export const FROG_LINES = {
  word: ['And STAY a frog!', 'A frog for good!', 'Ribbit forever!'],                  // the witch, to her trick
  call: ['A kiss will fix it!', "Come up! I'll kiss you!", 'A kiss breaks the spell!'],      // Rapunzel, on her way up
  still: ['Ribbit?!', 'Still a frog?!', 'Rib... bit?'],                               // he, when the tower stands and nothing wears off
  oh: ['Oh, my poor prince!', 'A frog?! Come here!', 'My prince? Is that you?'],      // Rapunzel, when she sees him
  hero: ['My prince again!', 'Much better!', 'There you are!'],                       // ... and after the kiss
  halt: ['WHO kissed him?!', 'Kissing is CHEATING!', 'A KISS?! Not fair!'],           // the witch, when she has come
};
// The witch's spell `fairy`: what its two scenes have.
// The cast (`spell`): her word is "Sleep!". Her stars rain on him, his eyes fall shut, a nightcap is on his head; and
// asleep he hops on, over the rail and off the balcony, down onto the floor under it, where he bounces on in his
// sleep. When the tower stands Lady Sparkalot comes flying with her cushion and is under him as he comes down:
// he is the round's own from there, asleep, and she is who is played (spells.js Catch).
// The rescue (`rescue`): he comes up asleep and lands on the balcony, snoring. Rapunzel sees it, takes the end of
// her braid and tickles his nose with it: a sneeze, the nightcap is gone in a puff, and he is awake and hops for
// joy. The fairy has come up beside the balcony with her cushion; she says goodbye and is off when the witch comes.
// All that follows is as ever, `wait` later.
export const SLEEP = {
  nod: 0.45,              // the cast: he is asleep so long after her word (s)
  off: 1.0,               // ... and hops off the balcony so long after it
  hop: 700,               // ... so fast upward (px/s: over the rail)
  back: 1.3,              // he is the round's own so long after the tower stands (s): at the top of a small hop off her cushion,
  toss: 900,              // ... which threw him up so fast (px/s)
  come: [-0.5, 0.55],     // the fairy comes into the picture and is under him: from .. to (s after the tower stands)
  got: [0.45, 1.3],       // ... and says so
  wait: 2.4,              // the rescue: what follows it is so much later than in AGAIN
  snore: 1.0,             // after his landing he sleeps on so long, and Rapunzel sees it
  oh: [0.15, 1.15],       // ... and says so, from .. to (s after his landing)
  tickle: 0.9,            // she tickles his nose so long
  choo: 0.3,              // ... and he draws breath so long before the sneeze
  sneeze: [0.0, 0.9],     // "A-CHOO!": from .. to (s after the sneeze)
  spot: [-290, -150],     // where the fairy waits beside the balcony: px from its middle (on his side), her feet so far over its floor
  glide: 0.7,             // ... having come there from where the round had her in so long
  bye: [0.9, 2.0], go: 1.7,      // she says goodbye: from .. to (s after the witch has come), and when she is off
};
export const SLEEP_LINES = {
  word: ['Sleep!', 'Nighty night!', 'Sweet dreams!'],                                  // the witch, to her trick
  call: ['Somebody catch him!', "Wake up! I'm up here!", 'Wake up! WAKE UP!'],         // Rapunzel, on her way up
  got: ["I've got you!", 'Gotcha, sleepyhead!', 'Lady Sparkalot is here!'],            // the fairy, under him with her cushion
  oh: ['Is he ASLEEP?!', 'Fast asleep? Now?!', 'Hello? Anybody home?'],                // Rapunzel, when she sees him
  hero: ['Good morning!', 'Awake at last!', 'There you are!'],                         // ... and when he is awake
  halt: ['WHO woke him up?!', 'He was SLEEPING!', 'Tickling is CHEATING!'],            // the witch, when she has come
  bye: ['Off I go!', 'Good luck, sleepyhead!', 'Call me any time!'],         // the fairy, before she is off
};
// The witch's spell `squirrel`: what its two scenes have.
// The cast (`spell`): her word makes an acorn of him, his crown on its cap; it pops up onto the rail. A squirrel
// comes leaping out of the trees, lands beside it ("Mine!"), has it in its paws and is off the rail with it, down
// onto the floor under where the balcony was, where it sits and looks about, its find held fast. When the tower
// stands it runs for its tree at the picture's side, and the picture goes dark: the round goes on inside that tree
// (hollow.js), and it is the squirrel who is played.
// The rescue (`rescue`): the picture comes out of the light at the tree's top. The squirrel comes over the rail
// with the acorn and sits there; Rapunzel sees the crown, holds out a walnut and offers a trade; "Deal!": the
// acorn flies to her side of the rail, the nut into the squirrel's paws, and in a puff the prince comes down
// behind the rail and hops for joy. The squirrel, glad of its nut, says goodbye and is off the rail when the witch
// has come. All that follows is as ever, `wait` later.
export const ACORN = {
  more: 0.6,                // the cast: the witch speaks to the tower so much later than in AGAIN (the squirrel's moment; s)
  turn: 0.3,                // he is an acorn so long after her word
  up: 0.7,                  // ... and on the rail
  come: [0.85, 1.35],       // the squirrel leaps in from the trees and is on the rail: from .. to
  mine: [1.4, 2.4],         // ... and says so
  grab: 1.75,               // it has him
  off: 2.3,                 // ... and is off the rail with him
  perch: -70,               // where it sits on the rail: px from where he is (outward)
  held: [58, 4],            // where it holds him: px before its feet, and over them
  back: 0.95,               // it is the round's own so long after the tower stands: it has run for its tree,
  run: 0.75,                // ... for so long,
  dusk: 0.4,                // and the picture has gone dark over so long (the tree's inside is what follows)
  wait: 2.9,                // the rescue: what follows it is so much later than in AGAIN
  dawn: 0.45,               // the picture comes out of the tree's light in so long
  seat: -140,               // where the squirrel sits on the rail: px from the balcony's middle
  oh: [0.15, 1.25],         // Rapunzel sees the crown: from .. to (s after its landing)
  swap: [1.3, 2.3],         // ... holds out a nut and offers the trade
  deal: [2.35, 3.15],       // the squirrel's answer
  trade: 2.55, fly: 0.35,   // the acorn and the nut fly: when, and for so long
  drop: 0.25,               // the prince is down on the balcony so long after the puff
  bye: [0.3, 1.3], go: 1.0, // the squirrel says goodbye: from .. to (s after the witch has come), and when it is off
  h: 96,                    // so high is the squirrel, for what it says (px)
};
export const ACORN_LINES = {
  word: ['Be an ACORN!', 'Acorn! Now!', 'A NUT you are!'],                               // the witch, to her trick
  mine: ['Mine!', 'An acorn! Mine!', 'Ooh! Mine!'],                                      // the squirrel, on the rail beside him
  call: ["I'll trade you a nut!", 'A nut for my prince!', 'Squirrel! Up here!'],         // Rapunzel, on her way up
  oh: ['An acorn with a crown?!', 'That crown! My prince?!', 'Is that... my prince?'],   // Rapunzel, when she sees what it carries
  swap: ['Swap you for a nut?', 'A big nut for him?', 'Trade you! A walnut!'],           // ... and holds out a nut
  deal: ['Deal!', 'A NUT! Deal!', 'Ooh! Deal!'],                                         // the squirrel
  hero: ['My prince again!', 'A fair trade!', 'Worth every nut!'],                       // Rapunzel, when he is himself
  halt: ['Beaten by a SQUIRREL?!', 'A NUT?! For MY acorn?!', 'I HATE squirrels!'],       // the witch, when she has come
  bye: ['Bye, acorn!', 'Thanks for the nut!', 'Nice doing business!'],                   // the squirrel, before it is off
};
// (which of a spell's lines belong to the scene where it is cast, and which to the one where it ends)
const CAST_LINES = { son: { word: SON_LINES.word, cry: SON_LINES.cry }, frog: { word: FROG_LINES.word, call: FROG_LINES.call, still: FROG_LINES.still }, fairy: { word: SLEEP_LINES.word, call: SLEEP_LINES.call, got: SLEEP_LINES.got },
  squirrel: { word: ACORN_LINES.word, mine: ACORN_LINES.mine, call: ACORN_LINES.call } };
const RESCUE_LINES = { son: { got: SON_LINES.got, hero: SON_LINES.hero, halt: SON_LINES.halt, bye: SON_LINES.bye }, frog: { oh: FROG_LINES.oh, hero: FROG_LINES.hero, halt: FROG_LINES.halt }, fairy: { oh: SLEEP_LINES.oh, hero: SLEEP_LINES.hero, halt: SLEEP_LINES.halt, bye: SLEEP_LINES.bye },
  squirrel: { oh: ACORN_LINES.oh, swap: ACORN_LINES.swap, deal: ACORN_LINES.deal, hero: ACORN_LINES.hero, halt: ACORN_LINES.halt, bye: ACORN_LINES.bye } };
// (a spell's own numbers, by its kind; when after the tower stands he is the round's own again where one is cast; and
// the tricks whose way back down begins with a leap off the balcony, so long after her word)
const OWN = { son: SON, frog: FROG, fairy: SLEEP, squirrel: ACORN };
const LEAP = { frog: 1.4, sleep: SLEEP.off, acorn: ACORN.off };
const STARS = ['#eaf5ff', '#a9cdf0', '#ffffff', '#ffe9a0'];
const KISS = ['#ffffff', '#ffd0dc', '#ff93a8', '#ffe08a'];
const NUTTY = ['#ffd98a', '#e0a850', '#ffffff', '#b07a30'];
const STEAM = ['#ffffff', '#ffd9d2', '#ffb0a4'];
const QUIET = new Proxy({}, { get: () => () => {} });      // the top's world makes no sound
const NOBODY = new Set();
const FLIP = { flip: true };
const GREEN = ['#8fe37a', '#d8f2b0', '#ffffff'], GOLD = ['#ffe9a0', '#ffffff', '#ffd43a'], SMOKE = ['#6a6470', '#8d8794', '#4a4550'], PUFF = ['#ffffff', '#e6d2ff', '#c9a0ff'];
// How fast easeInOutCubic climbs at k (its slope).
const slope = (k) => (k <= 0 || k >= 1 ? 0 : k < 0.5 ? 12 * k * k : 12 * (1 - k) * (1 - k));
// A way through points [s, x, u]: where it is at time s, and whether it is going left.
function along(Q, s) {
  let i = 0;
  while (i < Q.length - 2 && s > Q[i + 1][0]) i++;
  const k = clamp((s - Q[i][0]) / (Q[i + 1][0] - Q[i][0]), 0, 1), e = k * k * (3 - 2 * k);
  return { x: lerp(Q[i][1], Q[i + 1][1], e), u: lerp(Q[i][2], Q[i + 1][2], e), left: Q[i + 1][1] < Q[i][1], i, k };
}

export class Finale {
  // `tower`: the number of the tower he has climbed (1 the first); `live`: in a round, he has just landed on its
  // balcony in the game's world; `at`: shown by itself, how high the balcony is (m; the tower's own height by
  // default); `trick`: one of TRICKS, whatever the tower's would be; `stars`: what this climb was worth (1 to 3,
  // main.js climbed: they are shown under the ribbon); `hint`: "tap to skip" is offered (from the second one on).
  // `again`: in a round of the endless tower, the how-manieth time he reaches her in this climb (1 the first): a
  // top on the way, the shorter scene (AGAIN); `gift`: what she gave him (World.giveTop), `next`: how high the
  // witch makes the tower (m: where her balcony is due next).
  // `spell`: the witch's spell is cast at this top (spells.js; 'son', 'frog', 'fairy', 'squirrel'): her trick does
  // not wear off, and somebody else climbs from here. `rescue`: this top ends one ('son': the bubble with the prince
  // in it hangs by its roof; 'frog': it is a frog who lands on it, and she kisses him; 'fairy': he lands on it
  // asleep, and she tickles him awake; 'squirrel': a squirrel comes over its rail with the acorn he is, and she
  // trades a nut for him).
  constructor(game, { tower = 1, at = 0, hint = true, live = false, trick = '', stars = 0, again = 0, gift = null, next = 0, spell = null, rescue = null } = {}) {
    this.game = game;
    this.real = game.world;
    this.live = live && !!this.real.bg.top;
    this.again = this.live && again > 0 ? again | 0 : 0;
    this.spell = this.again && CAST_LINES[spell] ? spell : null;
    this.rescue = this.again && !this.spell && RESCUE_LINES[rescue] && this.real.spell ? rescue : null;
    this.gift = gift;
    this.tower = Math.max(1, tower | 0);
    this.stars = this.again ? 0 : clamp(stars | 0, 0, 3);
    const route = this.real.route || STAGES, F = this.F = this.again ? { ...FINALE, ...AGAIN } : FINALE;
    if (this.rescue) {      // (the rescue comes first: the scene's later moments are that much later)
      const d = OWN[this.rescue].wait, later = (a) => a.map((v) => v + d);
      Object.assign(F, { hero: later(F.hero), ribbon: later(F.ribbon), witch: F.witch + d, path: F.path.map(([q, x, u]) => [q + d, x, u]), halt: later(F.halt), zap: F.zap + d, spell: later(F.spell), growSay: later(F.growSay), grow: F.grow + d });
    }
    if (this.spell === 'squirrel') { const d = ACORN.more; Object.assign(F, { growSay: F.growSay.map((v) => v + d), grow: F.grow + d }); }      // (the squirrel has its moment on the rail before the tower grows)
    // (which of the scenes this is: a tower's by its tower; a top on the way by how often he had reached her before,
    // on this device as the stats count it (this landing is counted already: stats.js), and where they count
    // nothing, a visit with a helper, by how many have been shown on the visit besides. One more each time: counted
    // both ways it went up by two in a plain round, so every other line was left out and the picture never turned)
    const S = game.stats, kept = S ? S.v.tops : 0;
    const shown = !this.again ? 0 : S && S.on ? Math.max(0, kept - 1) : kept + (game.agains = (game.agains || 0) + 1) - 1, n = this.again ? shown : this.tower - 1;
    this.anger = this.again ? Math.min(this.again, AGAIN.anger.tint.length) - 1 : 0;
    this.at = this.again ? Math.round((gift ? gift.y : this.real.player.maxY) / 100) : at > 0 ? at : towerHeight(route, n);
    this.next = this.again ? Math.max(this.at + 1, next | 0) : towerHeight(route, n + 1);      // how high the witch makes it
    this.growPx = this.again ? AGAIN.up * H / PARALLAX_TOWER : Math.max(60, this.next - this.at) * 100;      // how far its top goes up, and (a tower's) the picture with it
    // what this tower's scene is like
    this.trick = TRICKS[trick] ? trick : ORDER[n % ORDER.length];
    if (this.spell) this.trick = SPELLS[this.spell].trick;      // (the spell is that trick, not worn off)
    else if (this.rescue && this.trick === SPELLS[this.rescue].trick) this.trick = ORDER[(n + 1) % ORDER.length];      // (and not the same trick again right after it)
    this.m = n % 2 ? -1 : 1;                                    // which way round the picture is: he on the left and she on the right, or the other way
    const bub = this.rescue === 'son' ? this.real.spell : null, door = bub && this.real.level.top && this.real.level.top.end ? this.real.level.top.end.door : null;
    const roof = door ? bub.stations[bub.stations.length - 1] : null;      // (where it hangs by her roof: world.js spellRoof)
    if (door) this.m = roof.x < door.x ? 1 : -1;                // (the rescue: he stands on the side the bubble hangs at)
    // (the spell's own lines, SON_LINES: the witch's word and the prince's cry where it is cast; at the rescue what
    // Rapunzel and the witch say to the two of them, and what the son says)
    const mine = this.spell ? CAST_LINES[this.spell] : this.rescue ? RESCUE_LINES[this.rescue] : null, own = (row) => mine && mine[row];
    this.line = this.again
      ? (row) => { const L = own(row) || AGAIN_LINES[row], set = Array.isArray(L[0]) ? L[Math.min(row === 'hero' ? this.again - 1 : this.anger, L.length - 1)] : L; return set[n % set.length]; }
      : (row) => LINES[row][n % LINES[row].length];
    this.word = this.spell ? this.line('word') : TRICKS[this.trick].word;      // what the witch says to her trick
    this.cut = F.grow + F.growT + F.hold;                       // when the picture closes (a top on the way: when the tower stands)
    this.t = 0;
    this.done = false;
    this.skipT = null;
    this.hint = hint && !!game.seenFinale;                      // "tap to skip" is offered to whoever has seen one before
    game.seenFinale = true;
    this.said = {};
    this.rng = new RNG(77 + n);
    this.fig = FIGURES[game.who] || FIGURES.prince;
    // his way onto the balcony: thrown up from `from` px under its floor, over its rail, down behind it. (Where things
    // are on the stage is written for the first tower's picture, px from the tower's middle; `m` mirrors it.)
    this.from = this.live ? 0 : F.from;
    this.x0 = this.live ? this.m * clamp(this.real.player.x, -BALCONY.w / 2 + 40, BALCONY.w / 2 - 40) : -BALCONY.stand + 40;
    this.v0 = Math.sqrt(2 * GRAVITY * (this.from + F.over));
    this.landT = this.v0 / GRAVITY + Math.sqrt(2 * F.over / GRAVITY);
    this.hopT = 2 * F.hop / GRAVITY + 0.1;                      // a hop for joy and the moment on the floor between two
    // he, as the scene's own figure: where (u: his feet above the balcony's floor), how he holds himself, whether he is
    // behind the rail, how far he is turned, what colour is left of him, what he is ('prince', 'frog', 'acorn' or 'none')
    // (`leap`, `gulp`, `kiss`, `turn`: the frog's, in the air, its throat out, its eyes shut, looking the other way;
    // `wide`: the acorn's, its eyes wide)
    this.prince = { x: this.x0, u: -this.from, pose: 'jumpUp', behind: false, sq: 0, rot: 0, tint: null, form: this.rescue === 'frog' ? 'frog' : 'prince', leap: false, bubble: 0 };
    // (the witch's spell: his son, the scene's own figure too, `fig` whose sprites; `burn`: his rocket is lit. Where
    // it is cast he comes at the end; at the rescue it is he who comes over the rail, and the prince is in the
    // bubble by the roof, where the round had it, `knock`: knocking on its wall)
    this.son = { fig: FIGURES.lord, x: this.x0, u: -this.from, pose: 'jumpUp', behind: false, sq: 0, rot: 0, tint: null, form: this.rescue === 'son' ? 'prince' : 'none', leap: false, bubble: 0, burn: false };
    if (this.rescue === 'frog') this.fig = FIGURES.prince;      // (who he is again after the kiss)
    // (the witch's spell `fairy`: Lady Sparkalot with her cushion, the scene's own figure too: where her feet are, which
    // way she looks, how far her cushion is pressed in. At the rescue she comes from where the round had her.)
    this.fay = { on: false, x: 0, u: 0, face: 1, dent: 0 };
    if (this.rescue === 'fairy') {
      this.fig = FIGURES.prince;
      this.prince.fig = FIGURES.sleeper; this.prince.asleep = true;
      const sp = this.real.spell, tp = this.real.level.top, at = tp && tp.end ? tp.end.door : null, c = sp.cushion;
      this.fay0 = at && c ? { x: this.m * (c.x - at.x), u: c.y - SPELLS.fairy.catch.under - at.y } : { x: SLEEP.spot[0], u: SLEEP.spot[1] };
      this.fay.on = true; this.fay.x = this.fay0.x; this.fay.u = this.fay0.u;
      sp.hidden = true;       // (the scene shows her from here on)
    }
    // (the witch's spell `squirrel`: the squirrel, the scene's own figure too: where its feet are, what it does ('sit',
    // 'leap'), what it holds ('prince', the acorn he is; 'nut'; or nothing), which way it looks (1: toward Rapunzel),
    // how far its nose is up in a leap, how it is pressed down. At the rescue it comes over the rail with him.
    // `offer`: how far Rapunzel holds her nut out; `toss`: how far the acorn and the nut have flown.)
    this.sq = { on: false, x: this.x0, u: -this.from, pose: 'leap', hold: null, face: 1, tilt: 0, sq: 0 };
    this.offer = 0; this.toss = null;
    if (this.rescue === 'squirrel') { this.fig = FIGURES.prince; this.prince.form = 'none'; this.sq.on = true; this.sq.hold = 'prince'; }
    if (this.rescue === 'son') {
      this.fig = FIGURES.prince;
      const P = this.prince, half = this.fig.h * 0.5;
      this.hung = door ? { x: this.m * (roof.x - door.x), u: roof.y - door.y - half } : { x: -250, u: 390 - half };
      P.x = this.hung.x; P.u = this.hung.u; P.bubble = 1; P.knock = true; P.pose = 'falling';
      bub.hidden = true;      // (the scene shows it from here on)
    }
    this.rap = { x: 0, dy: 0, pose: 'stand' };                  // (she stands in her door and waits)
    this.witch = { x: 0, u: 0, left: true, seen: false };
    this.hearts = [];                                           // rising between them: { x, u, t, life, s }
    // (two of the big ones he stands on in the sky, out at the sides, and a dozen small ones)
    this.lanterns = Array.from({ length: 15 }, (_, i) => ({ big: i < 2, look: i % 2, x: i < 2 ? [-322, 326][i] : this.rng.range(-W / 2 + 30, W / 2 - 30), y: H + 60 + (i < 2 ? 100 + i * 420 : this.rng.range(0, 560)), vy: i < 2 ? 112 - i * 16 : this.rng.range(90, 170), ph: this.rng.range(0, TAU), s: this.rng.range(0.7, 1.2) }));
    this.sparks = [];                                           // magic, smoke and dust at the top: { x, y, vx, vy, t, life, c, s }
    this.cloud = 0;                                             // her storm cloud over him: how far it is there (the bolt)
    this.bolt = null;                                           // her lightning: { k, zig }
    this.gust = 0;                                              // the wind of her dive (the shove)
    this.twinkle = 0;                                           // where he went out of the picture (the bolt)
    this.flash = null;                                          // [colour, strength] over the picture
    this.rise = 0;                                              // how far the tower has grown (px of its layer)
    this.speed = 0;                                             // and how fast its top is going up (px/s)
    this.metres = this.at;                                      // how high it is now
    this.cam0 = 0; this.fy0 = 0; this.camWas = null;
    this.jolt = 0;                                              // a knock that shakes the picture, fading
    this.lawn = false;                                          // the picture is the lawn's
    this.lawnT = 0;
    this.popped = false;                                        // he is the round's own again
    this.fig2 = null;                                           // he on the lawn until then, as her trick left him
    this.land = null;                                           // (a top on the way) where he comes down on the floor under the balcony (landing)
    this.floorY = null;                                         // ... and that floor's height in the world
    this.grown = false;                                         // ... and the tower's next rows are built (world.js growTop)
    this.steamT = 0;
    this.frogSat = false;
    this.kissing = false;                                       // (the frog's rescue) she kisses him
    if (this.again) this.lanterns = this.lanterns.filter((l) => !l.big);      // (the big ones are to stand on up there: none that is only painted)
    this.build();
  }

  // The tower's top. In a round it is there: the round's world, with him on her balcony. He waits out of sight
  // (the scene's own figure takes his place), nobody else is about, and what hangs on the tower is taken down:
  // it would not go up with it. The weather stays what it is (the picture goes up through other heights). Shown by
  // itself: the wall up to its roof, roses below it, branches where there are trees.
  build() {
    const game = this.game, real = this.real;
    this.camTo = null;
    if (this.live) {
      const T = real.bg.top, pl = real.player;
      this.show = real;
      this.topLy = T.ly; this.floorLy = T.sill;
      T.on = (g, x, fy) => this.drawOn(g, x, fy);
      if (this.again) {
        // a top on the way: the round's world stays as it is (the floor under the balcony is where he will be
        // again), and the picture comes to rest where a stage's end has it
        pl.y = -1e6; pl.prevY = -1e6;
        this.camTo = real.cam.cap != null ? real.cam.cap : real.cam.y;
        const tp = real.level.top;
        if (tp && tp.end) this.floorY = tp.end.floorY;
        return;
      }
      real.platforms = real.platforms.filter((p) => p.layer === 1);
      real.enemies.length = 0; real.fields.length = 0;
      pl.y = -1e6; pl.prevY = -1e6;
      this.weather0 = real.forceWeather; real.forceWeather = real.weatherKind();
      this.camTo = toWorld(this.floorLy - H * (1 - FINALE.floorAt));      // the scene's own look at it: the camera comes to rest there
      return;
    }
    if (real.started || real.over) game.resetWorld();          // the lawn the scene ends on
    const show = this.show = new World({ art: game.art, input: game.input, round: { place: 'outside' } });
    show.audio = QUIET;
    show.forceWeather = 'clear';
    show.season = real.forceSeason;      // (a season said for a visit is the scene's too: at Christmas her tower is decorated)
    show.plain = true;      // (a tower's top at its height, as the towers have it: not the endless tower's journey)
    show.reset(4711, 'outside');
    show.bg.rollWall(FINALE.wall);
    show.bg.setWood(null);
    const topTile = Math.round((toLayer(this.at * 100) + STAGES.topBelow) / TILE_H);
    this.topLy = topTile * TILE_H;
    this.floorLy = this.topLy - STAGES.topBelow;
    const floorY = toWorld(this.floorLy);
    show.level.generateUpTo(floorY - 600);
    show.platforms = show.platforms.filter((p) => p.kind === 'ground' || ((p.kind === 'branchL' || p.kind === 'branchR') && p.y < floorY - 700));
    show.enemies.length = 0; show.pickups.length = 0; show.fields.length = 0;
    show.player.y = -1e6; show.player.prevY = -1e6;            // nobody is in it: he is the scene's own figure up here
    show.bg.top = { ly: this.topLy, sill: this.floorLy, balcony: true, on: (g, x, fy) => this.drawOn(g, x, fy) };
    rosesToTheTop(show.bg, topTile);
    show.cam.jumpTo(toWorld(this.floorLy - H * (1 - FINALE.floorAt)));
  }

  get total() { return this.cut + FINALE.black + FINALE.settle; }
  // A tap skips to the lawn, where he is about to be himself again (not while the picture is closing anyway).
  skip() { if (this.skipT == null && this.t < this.cut - 0.1) this.skipT = 0; }

  say(name, at, f) { if (!this.said[name] && this.t >= at) { this.said[name] = true; if (this.skipT == null) f(); } }

  update(dt) {
    if (this.done) return;
    if (this.again) return this.updateAgain(dt);
    const F = FINALE;
    if (this.skipT != null) {
      const before = this.skipT;
      this.skipT += dt;
      if (before < F.skipFade && this.skipT >= F.skipFade) { this.t = this.cut + F.black + TRICKS[this.trick].land - 0.05; this.toLawn(); }
      if (this.skipT >= 2 * F.skipFade) this.skipT = null;
    }
    this.t += dt;
    const t = this.t;
    if (!this.lawn && t >= this.cut + F.black) this.toLawn();
    if (this.lawn) this.updateLawn(dt); else this.updateTop(dt);
    if (t >= this.total) { this.real.braidCut = { ly: -Infinity, pieces: [] }; this.done = true; }
  }

  // A top on the way: the top's scene to its end, and then he is the round's own again (a tap: the picture closes,
  // and opens on the scene's last moment).
  updateAgain(dt) {
    const F = this.F, end = this.cut + (this.spell === 'son' ? SON.come + SON.fly : this.spell ? OWN[this.spell].back : F.back[this.trick]);
    if (this.skipT != null) {
      const before = this.skipT;
      this.skipT += dt;
      if (before < F.skipFade && this.skipT >= F.skipFade) { this.t = Math.max(this.t, end - F.skipFade); this.real.endPops(); }      // (and the tower's next rows are there when the picture opens)
      if (this.skipT >= 2 * F.skipFade) this.skipT = null;
    }
    this.t += dt;
    this.updateTop(dt);
    if (this.t >= end && !(this.skipT != null && this.skipT < F.skipFade)) this.rejoin();
  }
  // He is the round's own again, where the scene's figure is; the tower has grown and goes on (World.passTop).
  rejoin() {
    const real = this.real, P = this.spell === 'son' ? this.son : this.prince, L = this.landing();      // (the witch's spell is cast: it is his son who is there, or he as a frog)
    real.cam.ox = 0; real.cam.oy = 0; real.cam.rise = 0;
    real.passTop({ x: this.m * P.x, y: Math.max(0, P.u - L.u) });
    real.player.facing = this.m;
    if (this.spell === 'son') audio.voice('lord', real.said ? real.said.text : '');      // (what he says as he sets out is the world's: world.js beginSpell)
    else if (this.spell === 'fairy') audio.snore();
    else if (this.spell === 'squirrel') audio.chatter();
    else if (this.spell) audio.ribbit();
    else { if (real.say) real.say(this.line('answer'), 1.5); audio.voice(this.game.who, this.line('answer')); }
    this.done = true;
  }
  // (a top on the way) Where he comes down: on the floor under the balcony, the thing of it nearest to where her
  // tricks take him. In the scene's own measures: x from the tower's middle (the scene's way round), u above the
  // balcony's floor as it was (so below it: negative); `y`: that thing's height in the world, `top`: how far
  // under the picture's upper edge it is.
  landing() {
    const real = this.real, tp = real.level.top, wx = this.m * -150;
    if (this.floorY == null && tp && tp.end) this.floorY = tp.end.floorY;      // (kept: the plan is the next top's once the tower has grown, world.js growTop)
    let on = null, best = Infinity;
    for (const p of real.platforms) {
      if (!p.under || !p.landable || (this.floorY != null && Math.abs(p.y - this.floorY) > 80)) continue;
      const d = Math.abs(clamp(wx, p.left + 40, p.right - 40) - wx);
      if (d < best) { best = d; on = p; }
    }
    const y = on ? on.y : this.floorY != null ? this.floorY : real.cam.y + 110, x = on ? clamp(wx, on.left + 40, on.right - 40) : wx;
    const sy = H - (y - this.cam0);      // (that floor in the picture)
    return (this.land = { x: this.m * x, u: this.fy0 - sy, y, top: sy });
  }

  // --- the top ----------------------------------------------------------------
  updateTop(dt) {
    const F = this.F, t = this.t, P = this.prince, R = this.rap, Wt = this.witch, show = this.show, cam = show.cam;
    const tau = t - F.zap, arrive = F.grow + F.growT;
    // the witch: in round the roof, a halt before the wall, with the tower on its way up, and off when it stands
    Wt.seen = t >= F.path[0][0];
    if (Wt.seen) {
      const q = along(F.path, t), last = F.path[F.path.length - 1][0];
      Wt.x = q.x; Wt.u = q.u + Math.sin(q.k * Math.PI) * (q.i ? -40 : 60);
      Wt.left = t >= last ? true : q.left;
      if (t >= last) Wt.u += Math.sin(t * 3.1) * 9;
      if (t > arrive + 0.3) { const a = t - arrive - 0.3; Wt.u += 0.5 * 2600 * a * a; Wt.x -= 160 * a; }
    }
    // he: up over the rail, hops for joy, stands still when she comes; then her trick has him
    this.flash = null; this.bolt = null; this.gust = 0; this.cloud = 0; this.twinkle = 0;
    this.son.burn = false;
    if (this.rescue && t < F.witch) this[this.rescue + 'Rescue'](t, dt);      // (the witch's spell ends here: the son, the bubble, the two of them; or the frog and her kiss)
    else if (t < this.landT) {
      const vy = this.v0 - GRAVITY * t;
      P.u = -this.from + this.v0 * t - 0.5 * GRAVITY * t * t;
      P.x = lerp(this.x0, -BALCONY.stand, t / this.landT);
      P.behind = vy <= 0;
      P.pose = vy > 350 ? 'jumpUp' : vy < -250 ? 'falling' : 'standing';
    } else if (t < F.witch) {
      const k = (t - this.landT) % this.hopT, air = k - 0.1;
      P.behind = true; P.x = -BALCONY.stand;
      if (air < 0) { P.u = 0; P.pose = k < 0.05 ? 'bounceDown' : 'bounceUp'; P.sq = k < 0.05 ? 1 : 0.4; }
      else { P.u = F.hop * air - 0.5 * GRAVITY * air * air; P.sq = 0; P.pose = F.hop - GRAVITY * air > 350 ? 'jumpUp' : 'standing'; }
    } else if (tau < 0) { P.u = Math.max(0, P.u - 600 * dt); P.pose = 'standing'; P.sq = 0; }
    else if (this.spell === 'son') this.sonCast(tau, dt, t - arrive);      // (the witch's spell: her bubble does not bring him back)
    else if (this.again && (LEAP[this.trick] != null ? tau >= LEAP[this.trick] : t >= arrive - F.lead[this.trick])) {
      // (a top on the way: his way back onto the floor under the balcony)
      P.rot = 0; P.tint = null; P.dizzy = false; P.sq = 0; P.bubble = 0; P.leap = false; P.turn = false; P.gulp = false; P.wide = false; P.form = 'prince'; P.behind = false;
      this.landing();
      this[this.trick + 'Back'](t - arrive, dt, tau);
    } else this[this.trick + 'Top'](tau, dt);
    if (this.rescue === 'son' && t >= F.witch) this.sonOff(t - F.witch, dt);      // (the son says goodbye and is off)
    if (this.rescue === 'fairy' && t >= F.witch) this.fairyOff(t - F.witch, dt);  // (and so is the good fairy)
    if (this.rescue === 'squirrel' && t >= F.witch) this.squirrelOff(t - F.witch, dt);      // (and the squirrel, with its nut)
    // Rapunzel: out of her door, cheering, frightened, calling down from the rail
    const o = clamp((t - F.out[0]) / (F.out[1] - F.out[0]), 0, 1);
    R.x = (this.rescue === 'son' ? SON.spots.rap : BALCONY.stand) * easeOutCubic(o) - (t >= F.witch && t < F.grow ? Math.min(14, (t - F.witch) * 40) : 0);
    const glad = this.rescue && this.rescue !== 'son' ? this.joyT : this.landT;      // (the frog's rescue: she is glad once he is himself; the sleeper's: once he is awake; the acorn's: once he is traded)
    if (t < this.landT) { R.pose = 'stand'; R.dy = Math.abs(Math.sin(o * Math.PI * 2)) * 12; }
    else if (t < glad) { R.pose = this.kissing ? 'kiss' : 'stand'; R.dy = 0; }
    else if (t < F.witch - 0.6) { R.pose = 'cheer'; R.dy = Math.abs(Math.sin((t - glad) / this.hopT * Math.PI)) * 22; }
    else if (t < F.witch) { R.pose = 'stand'; R.dy = 0; }
    else if (t < F.grow + 0.4) { R.pose = 'fright'; R.dy = 0; R.x += Math.round(Math.sin(t * 38)) * 2; }
    else { R.pose = 'call'; R.dy = 0; }
    // hearts between them while they are glad
    if (t > (this.rescue ? this.joyT : this.landT + 0.1) && t < F.witch - 0.3) {
      this.heartT = (this.heartT || 0) - dt;
      if (this.heartT <= 0) { this.heartT = 0.2; this.hearts.push({ x: this.rng.range(-70, 70), u: 150 + this.rng.range(0, 60), t: 0, life: this.rng.range(1.1, 1.6), s: this.rng.range(0.7, 1.15), ph: this.rng.range(0, TAU) }); }
    }
    for (const h of this.hearts) { h.t += dt; h.u += (130 + 60 * h.s) * dt; }
    this.hearts = this.hearts.filter((h) => h.t < h.life);
    // the tower grows: its top goes up to the height it has now, slowly, then very fast, then it stands; and the
    // picture goes with it, a little behind
    const k = clamp((t - F.grow) / F.growT, 0, 1), e = easeInOutCubic(k);
    this.rise = this.growPx * PARALLAX_TOWER * e;
    this.speed = this.growPx * slope(k) / F.growT;
    this.metres = Math.round(this.at + (this.next - this.at) * e);
    if (t < F.grow) {
      if (this.camTo != null) cam.y = approach(cam.y, this.camTo, 5, dt);
      this.cam0 = cam.y; this.fy0 = H - (this.floorLy - toLayer(cam.y));
    } else if (!this.again) {
      const want = this.cam0 + this.growPx * e;
      cam.y = Math.max(approach(cam.y, want, F.lag[0], dt), want - F.lag[1]);
    }
    if (this.again) {
      // a top on the way: the picture stays, and the tower's top goes up out of it, the wall coming up under it
      const T = show.bg.top;
      if (T) { T.ly = this.topLy + this.rise; T.sill = this.floorLy + this.rise; }
      // and the tower's next rows come with it: they are built as it begins to grow, and what of them is in the
      // picture pops up while it does, one thing after another from the floor upwards, so that all of it stands
      // when he is back on that floor (world.js growTop, popIn; a skipped scene opens on it all)
      if (!this.grown && t >= F.grow) { this.grown = true; show.growTop(this.skipT == null ? { from: F.pop[0], to: F.pop[1], color: FINALE.magic[0] } : null); }
      // she steams with anger (out of her ears, to either side: her speech bubble is over her hat)
      const steam = AGAIN.anger.steam[this.anger];
      if (steam && Wt.seen && t < arrive) { this.steamT -= dt; if (this.steamT <= 0) { this.steamT = 1 / steam; this.steamSide = -(this.steamSide || 1); this.spark(Wt.x + this.steamSide * this.rng.range(34, 54), Wt.u + 36 + this.rise, 24, 0.55, 150, STEAM, this.anger > 2 ? 16 : 12); } }
    } else cam.rise = this.rise;
    // the sky's lanterns: they rise, and stay behind when the picture goes up
    if (this.camWas == null) this.camWas = cam.y;
    for (const l of this.lanterns) { if (t > F.lanterns) l.y -= l.vy * dt; l.y += cam.y - this.camWas; }
    this.camWas = cam.y;
    // her magic: from her hand while she speaks to the tower, and down the wall's edges while it grows
    const lift = cam.y - this.cam0 - this.rise;      // (what is on the tower is this far below where it would be on the ground it left, px in the picture)
    if (t >= F.growSay[0] && t < arrive && this.rng.range(0, 1) < dt * 30) this.spark(Wt.x - 56, Wt.u + 6 - lift, 160, 0.5);
    if (k > 0 && k < 1) for (let n = 0; n < 3; n++) if (this.rng.range(0, 1) < dt * 40) this.spark((this.rng.range(0, 1) < 0.5 ? -1 : 1) * (TOWER_W / 2 + this.rng.range(-10, 26)), this.rng.range(-H * 0.3, H * 0.8) - (cam.y - this.cam0), 60, 0.5, -this.speed * 0.5);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    // what is heard: his landing, her door, each of his hops for joy, what she says, the ribbon and its stars; the
    // witch's cackle and her broom, Rapunzel's fright, what the witch says (to them, to her trick, to the tower);
    // the tower on its way up with the air rushing past, Rapunzel's call from up there, and the witch off again
    if (!this.live) this.say('up', 0, () => audio.whoosh());
    this.say('land', this.landT, () => { audio.bounce(2); audio.heart(); });
    this.say('door', F.out[0], () => audio.creak());
    this.say('glad', this.landT + 0.35, () => audio.milestone());
    for (let n = 1, at = (this.rescue ? this.joyT : this.landT) + this.hopT; at < F.witch - 0.1; n++, at += this.hopT) this.say('hop' + n, at, () => audio.hop());
    this.say('hero', F.hero[0], () => audio.voice('rapunzel', this.line('hero')));
    this.say('cheer', F.ribbon[0], () => audio.start());
    for (let i = 0; i < this.stars; i++) this.say('star' + i, F.ribbon[0] + 0.5 + i * 0.22, () => audio.chime(i));
    this.say('witch', F.witch, () => { audio.witchWarn(); audio.witchSwoosh(); });
    this.say('gasp', F.witch + 0.25, () => audio.gasp());
    this.say('halt', F.halt[0], () => audio.voice('witch', this.line('halt')));
    this.say('word', F.spell[0], () => audio.voice('witch', this.word));
    this.say('spell', F.growSay[0], () => { audio.spell(); audio.voice('witch', this.line('grow')); });
    this.say('grow', F.grow, () => audio.towerGrow(F.growT));
    if (this.speed > 1200 && this.skipT == null) audio.rush((this.speed - 1200) / 5000);      // (as its streaks are drawn: drawTop)
    if (this.spell === 'son') this.say('cry', F.grow + SON.cry[0], () => audio.voice('prince', this.line('cry')));
    else this.say('call', F.grow + 0.5, () => audio.voice('rapunzel', this.line('call')));
    this.say('stands', arrive - 0.05, () => { audio.towerStop(); if (!this.again) audio.witchWarn(); });
    if (!this.again) this.say('off', arrive + 0.3, () => audio.witchSwoosh());
    // the picture shakes with the tower's speed, and once more as it stands
    const shake = k > 0 && k < 1 ? clamp(2 + this.speed / 1500, 2, 9) : t >= arrive && t < arrive + 0.3 ? 8 * (1 - (t - arrive) / 0.3) : this.jolt > 0 ? this.jolt : 0;
    if (this.jolt > 0) this.jolt -= dt * 24;
    cam.ox = shake ? Math.round((Math.random() * 2 - 1) * shake) : 0; cam.oy = shake ? Math.round((Math.random() * 2 - 1) * shake) : 0;
    show.tick(dt, NOBODY);
  }
  // A spark of her magic (or a puff of smoke, or dust): where on the stage, how fast it flies apart, how long it
  // lasts, how fast it rises, its colours and how big it is.
  spark(x, u, speed, life, up = 0, colors = FINALE.magic, size = 0) {
    if (this.sparks.length > 140) return;
    const a = this.rng.range(0, TAU), v = this.rng.range(0.3, 1) * speed;
    this.sparks.push({ x, y: u, vx: Math.cos(a) * v, vy: Math.sin(a) * v + up, t: 0, life, c: colors[this.sparks.length % colors.length], s: size || (this.rng.range(0, 1) < 0.3 ? 12 : 8) });
  }
  burst(x, u, n, speed, life, colors, size) { for (let i = 0; i < n; i++) this.spark(x, u, speed, life * this.rng.range(0.6, 1), 0, colors, size && size * this.rng.range(0.6, 1)); }

  // --- the witch's spell (spells.js), `son` ------------------------------------------
  // A hop for joy on the balcony, `k` seconds into it (the moment on the floor first).
  hopFor(f, k, x) {
    const F = this.F, air = k - 0.1;
    f.behind = true; f.x = x;
    if (air < 0) { f.u = 0; f.pose = k < 0.05 ? 'bounceDown' : 'bounceUp'; f.sq = k < 0.05 ? 1 : 0.4; }
    else { f.u = F.hop * air - 0.5 * GRAVITY * air * air; f.sq = 0; f.pose = F.hop - GRAVITY * air > 350 ? 'jumpUp' : 'standing'; }
  }
  // The son's rocket burns: its sound, and its sparks in the round's own world (where his nozzle is there).
  sonBurns() {
    const S = this.son, L = this.land;
    S.burn = true; S.pose = 'boosting';
    if (this.skipT != null) return;
    audio.rocket(1);
    if (L) this.real.particles.boostTrail(this.m * (S.x - S.fig.nozzleX), L.y + (S.u - L.u) + S.fig.nozzleY - 42);
  }
  // The spell is cast: the bubble closes round the prince and lifts him off the balcony as ever, and then it goes
  // up with the tower's top, out of the picture. When the tower stands (`b` seconds since: before it negative)
  // his son comes up from under the picture on his rocket, over the floor under where the balcony was, and down
  // onto it.
  sonCast(tau, dt, b) {
    const P = this.prince, S = this.son, N = SON;
    this.bubbleTop(tau, dt);
    P.knock = tau > 1.2;
    if (this.t >= this.F.grow) { P.u += this.rise; P.behind = false; }
    if (b < N.come) return;
    const L = this.landing(), k = clamp((b - N.come) / N.fly, 0, 1), up = 0.62, from = this.fy0 - H - 220, top = L.u + N.over;
    S.form = 'prince'; S.behind = false; S.sq = 0;
    if (k < up) { const e = easeOutCubic(k / up); S.x = L.x - 70 * (1 - e); S.u = lerp(from, top, e); this.sonBurns(); }
    else { const f = (k - up) / (1 - up); S.x = L.x; S.u = lerp(top, L.u + 30, f * f); S.pose = f < 0.25 ? 'standing' : 'falling'; }
    this.say('sonUp', this.cut + N.come, () => audio.whoosh());
  }
  // The rescue, up to the witch's coming: the son over the rail and down behind it as the prince comes; a look
  // up; his rocket takes him up to the bubble, and it bursts; he comes down again and the prince drops out of it
  // onto the balcony beside him; then the two of them hop for joy, one after the other.
  sonRescue(t, dt) {
    const P = this.prince, S = this.son, N = SON, B = this.hung, look = this.landT + N.look, pop = look + N.up, down = pop + N.drop, half = this.fig.h * 0.5;
    this.joyT = down;
    S.sq = 0;
    if (t < this.landT) {
      const vy = this.v0 - GRAVITY * t;
      S.u = -this.from + this.v0 * t - 0.5 * GRAVITY * t * t;
      S.x = lerp(this.x0, N.spots.son, t / this.landT);
      S.behind = vy <= 0;
      S.pose = vy > 350 ? 'jumpUp' : vy < -250 ? 'falling' : 'standing';
    } else if (t < look) { S.u = 0; S.x = N.spots.son; S.behind = true; S.pose = 'standing'; }
    else if (t < pop) {
      const e = easeOutCubic((t - look) / N.up);
      S.x = lerp(N.spots.son, B.x + 50, e); S.u = lerp(0, B.u - 40, e); S.behind = S.u < BALCONY.rail + 8;
      this.landing(); this.sonBurns();
    } else if (t < down) {
      const k = (t - pop) / N.drop;
      S.x = lerp(B.x + 50, N.spots.son, k); S.u = lerp(B.u - 40, 0, k * k); S.behind = S.u < BALCONY.rail + 8; S.pose = 'falling';
    } else this.hopFor(S, (t - down + this.hopT * 0.5) % this.hopT, N.spots.son);
    if (t < pop) { P.x = B.x + Math.sin(this.t * 1.3) * 8; P.u = B.u + Math.sin(this.t * 2.1) * 6; P.bubble = 1; P.knock = true; P.behind = false; }
    else if (t < down) {
      const k = (t - pop) / N.drop;
      P.bubble = 0; P.knock = false; P.pose = 'falling';
      P.x = lerp(B.x, N.spots.dad, k); P.u = lerp(B.u, 0, k * k); P.behind = P.u < BALCONY.rail + 8;
    } else this.hopFor(P, (t - down) % this.hopT, N.spots.dad);
    if (t >= pop && t < pop + 0.2) this.flash = ['#ffffff', 0.5 * (1 - (t - pop) / 0.2)];
    this.say('look', this.landT + 0.05, () => audio.voice('lord', 'Dad!'));
    this.say('pop', pop, () => { audio.bubblePop(); audio.milestone(); this.jolt = 5; this.burst(B.x, B.u + half, 22, 320, 0.7, PUFF, 20); });
    this.say('got', pop + 0.1, () => audio.voice('lord', this.line('got')));
    this.say('thud', down, () => audio.bounce(2));
  }
  // ... and after it (`a` seconds since she came): he stands by his father, says goodbye, and his rocket takes him
  // up and away before her trick.
  sonOff(a, dt) {
    const S = this.son, N = SON;
    if (S.form === 'none') return;
    if (a < N.off) { S.u = Math.max(0, S.u - 600 * dt); S.x = N.spots.son; S.behind = true; S.pose = 'standing'; S.sq = 0; return; }
    const k = a - N.off;
    S.u = 0.5 * 7000 * k * k; S.x = N.spots.son - 900 * k * k; S.behind = S.u < BALCONY.rail + 8;
    this.landing(); this.sonBurns();
    if (S.u > H) S.form = 'none';
    this.say('bye', this.F.witch + N.bye[0], () => audio.voice('lord', this.line('bye')));
    this.say('off', this.F.witch + N.off, () => audio.whoosh());
  }

  // The frog's rescue, up to the witch's coming: he comes up as the prince does, a frog, and lands on the rail
  // (behind it only his eyes would be seen); Rapunzel sees him; he leaps into her arms and she kisses him on his
  // crown, a heart over them; a flash and a puff, and it is the prince who comes down beside her and hops for joy.
  frogRescue(t, dt) {
    const P = this.prince, N = FROG, sat = this.landT + N.sit, kiss = sat + N.up, done = kiss + N.kiss, down = done + N.drop;
    const kx = BALCONY.stand + N.at[0], ku = N.at[1], mid = this.fig.h * 0.5;
    this.joyT = down;
    P.sq = 0; P.kiss = false; P.turn = false; P.gulp = false; P.leap = false; P.form = 'frog'; this.kissing = false;
    P.behind = false;
    if (t < this.landT) {
      const vy = this.v0 - GRAVITY * t, u = -this.from + this.v0 * t - 0.5 * GRAVITY * t * t, on = vy <= 0 && u <= BALCONY.rail;
      P.u = on ? BALCONY.rail : u;
      P.x = lerp(this.x0, -BALCONY.stand, t / this.landT);
      P.leap = !on;
    } else if (t < sat) { const a = t - this.landT; P.u = BALCONY.rail; P.x = -BALCONY.stand; P.sq = clamp(1 - a / 0.12, 0, 1); P.gulp = a > 0.2 && a % 0.5 < 0.25; }
    else if (t < kiss) { const k = (t - sat) / N.up; P.x = lerp(-BALCONY.stand, kx, k); P.u = lerp(BALCONY.rail, ku, k) + 4 * 50 * k * (1 - k); P.behind = k > 0.55; P.leap = true; }
    else if (t < done) { P.x = kx; P.u = ku; P.behind = true; P.kiss = true; P.sq = 0.5 + 0.5 * Math.sin((t - kiss) * 16); this.kissing = true; }
    else if (t < down) { const k = (t - done) / N.drop; P.form = 'prince'; P.pose = 'falling'; P.x = lerp(kx - 40, -BALCONY.stand, k); P.u = lerp(ku, 0, k * k); P.behind = true; }
    else { P.form = 'prince'; this.hopFor(P, (t - down) % this.hopT, -BALCONY.stand); }
    // the heart over the two of them while they kiss, and what the kiss does
    if (t >= kiss + 0.12 && t < done && !this.kissed) { this.kissed = true; this.hearts.push({ x: this.m * kx, u: 210, t: 0, life: 1.4, s: 1.7, ph: 0 }); }
    if (t >= done && t < done + 0.25) this.flash = ['#ffd0dc', 0.6 * (1 - (t - done) / 0.25)];
    this.say('croak', this.landT + 0.25, () => audio.croak());
    this.say('oh', this.landT + N.oh[0], () => audio.voice('rapunzel', this.line('oh')));
    this.say('leap', sat, () => audio.ribbit());
    this.say('kiss', kiss + 0.1, () => audio.kiss());
    this.say('prince', done, () => { audio.poof(true); audio.milestone(); this.jolt = 5; this.burst(kx, ku + mid * 0.6, 22, 300, 0.7, PUFF, 24); this.burst(kx, ku + mid * 0.6, 16, 260, 0.9, KISS); });
    this.say('thud', down, () => audio.bounce(2));
  }

  // The sleeper's rescue, up to the witch's coming: he comes up as ever, asleep, and lands behind the rail, where he
  // sleeps on; Rapunzel sees it and tickles his nose with the end of her braid (`tickling`: how far it is out, drawTop);
  // he draws breath, sneezes, the nightcap is gone in a puff and he is awake, and hops for joy. The fairy comes up
  // beside the balcony meanwhile, from where the round had her.
  fairyRescue(t, dt) {
    const P = this.prince, N = SLEEP, Fy = this.fay, seen = this.landT + N.snore, breath = seen + N.tickle, choo = breath + N.choo;
    this.joyT = choo + 0.25;
    this.sneezeT = choo;
    P.sq = 0; P.rot = 0; P.fig = FIGURES.sleeper; P.asleep = true; this.tickling = 0;
    if (t < this.landT) {
      const vy = this.v0 - GRAVITY * t;
      P.u = -this.from + this.v0 * t - 0.5 * GRAVITY * t * t;
      P.x = lerp(this.x0, -BALCONY.stand, t / this.landT);
      P.behind = vy <= 0;
      P.pose = vy > 350 ? 'jumpUp' : vy < -250 ? 'falling' : 'standing';
    } else if (t < breath) {
      // asleep on his feet: he sways, and his nose twitches when the braid is at it
      const a = t - this.landT;
      P.behind = true; P.x = -BALCONY.stand; P.u = 0; P.pose = 'standing'; P.sq = clamp(1 - a / 0.12, 0, 1) + 0.25 * (0.5 + 0.5 * Math.sin(a * 3.2));
      this.tickling = clamp((t - seen) / 0.3, 0, 1);
      if (t > seen + 0.3) P.rot = Math.sin((t - seen) * 26) * 0.03;
    } else if (t < choo) { const k = (t - breath) / N.choo; P.behind = true; P.x = -BALCONY.stand; P.u = 0; P.pose = 'bounceUp'; P.rot = -0.22 * k; this.tickling = 1 - k; }      // (he draws breath, leaning back)
    else if (t < this.joyT) { P.fig = null; P.asleep = false; P.behind = true; P.x = -BALCONY.stand; P.u = 60 * Math.sin((t - choo) / 0.25 * Math.PI); P.pose = 'hurt'; P.rot = 0.2 * (1 - (t - choo) / 0.25); }
    else { P.fig = null; P.asleep = false; this.hopFor(P, (t - this.joyT) % this.hopT, -BALCONY.stand); }
    if (t >= choo && t < choo + 0.2) this.flash = ['#ffffff', 0.55 * (1 - (t - choo) / 0.2)];
    // the fairy: up beside the balcony, on his side
    const k = easeInOutCubic(clamp((t - this.landT * 0.5) / N.glide, 0, 1));
    Fy.on = true; Fy.x = lerp(this.fay0.x, N.spot[0], k); Fy.u = lerp(this.fay0.u, N.spot[1], k); Fy.face = 1; Fy.dent = 0;
    this.say('snore', this.landT + 0.2, () => audio.snore());
    this.say('oh', this.landT + N.oh[0], () => audio.voice('rapunzel', this.line('oh')));
    this.say('tickle', seen + 0.1, () => audio.tickle());
    this.say('breath', breath, () => audio.gasp());
    this.say('choo', choo, () => { audio.sneeze(); audio.milestone(); this.jolt = 7; this.burst(-BALCONY.stand, this.fig.h * 0.8, 20, 320, 0.7, PUFF, 22); this.burst(-BALCONY.stand, this.fig.h * 0.9, 14, 280, 0.8, STARS); });
    this.say('thud', this.joyT, () => audio.bounce(2));
  }
  // ... and after it (`a` seconds since the witch came): she says goodbye and is off, up and away, before her trick.
  fairyOff(a, dt) {
    const Fy = this.fay, N = SLEEP;
    if (!Fy.on) return;
    if (a >= N.go) { const k = a - N.go; Fy.x = N.spot[0] - 700 * k * k; Fy.u = N.spot[1] + 0.5 * 5200 * k * k; Fy.face = -1; if (Fy.u > H + 300) Fy.on = false; }
    this.say('bye', this.F.witch + N.bye[0], () => audio.voice('mum', this.line('bye')));
    this.say('away', this.F.witch + N.go, () => audio.fairy());
  }

  // The acorn's rescue, up to the witch's coming: the squirrel comes up over the rail with him and sits on it (it
  // would hardly be seen behind it); Rapunzel sees the crown; she holds out a walnut; the squirrel lets go of the
  // acorn, which flies over the rail, and has the nut; a flash and a puff, and it is the prince who comes down
  // behind the rail and hops for joy, the squirrel glad on the rail before him.
  squirrelRescue(t, dt) {
    const P = this.prince, Q = this.sq, N = ACORN, trade = this.landT + N.trade, done = trade + N.fly, down = done + N.drop, mid = this.fig.h * 0.5;
    this.joyT = down;
    Q.on = true; Q.face = 1; Q.tilt = 0; Q.sq = 0; this.toss = null;
    if (t < this.landT) {
      const vy = this.v0 - GRAVITY * t, u = -this.from + this.v0 * t - 0.5 * GRAVITY * t * t, on = vy <= 0 && u <= BALCONY.rail;
      Q.u = on ? BALCONY.rail : u; Q.x = lerp(this.x0, N.seat, t / this.landT);
      Q.pose = on ? 'sit' : 'leap'; Q.tilt = clamp(vy / 900, -0.5, 0.7); Q.hold = 'prince';
      if (this.x0 < N.seat) Q.face = 1; else Q.face = -1;
    } else if (t < trade) { const a = t - this.landT; Q.x = N.seat; Q.u = BALCONY.rail; Q.pose = 'sit'; Q.hold = 'prince'; Q.sq = clamp(1 - a / 0.12, 0, 1); }
    else if (t < done) { Q.x = N.seat; Q.u = BALCONY.rail; Q.pose = 'sit'; Q.hold = null; this.toss = (t - trade) / N.fly; }
    else { const a = t - done; Q.x = N.seat; Q.u = BALCONY.rail + (a < 0.3 ? 4 * 26 * (a / 0.3) * (1 - a / 0.3) : 0); Q.pose = 'sit'; Q.hold = 'nut'; Q.sq = a < 0.3 ? 0 : 0.5 + 0.5 * Math.sin(a * 24); }      // (a hop for its nut, and it gnaws)
    P.wide = t > this.landT + N.swap[0];      // (he sees the nut he is worth)
    this.offer = t < trade ? clamp((t - this.landT - N.swap[0]) / 0.25, 0, 1) : 0;
    if (t < done) P.form = 'none';
    else if (t < down) { const k = (t - done) / N.drop; P.form = 'prince'; P.pose = 'falling'; P.x = -BALCONY.stand; P.u = lerp(70, 0, k * k); P.behind = true; P.sq = 0; P.rot = 0; }
    else { P.form = 'prince'; this.hopFor(P, (t - down) % this.hopT, -BALCONY.stand); }
    if (t >= done && t < done + 0.25) this.flash = [NUTTY[0], 0.55 * (1 - (t - done) / 0.25)];
    this.say('claws', this.landT, () => audio.clawLand());
    this.say('chatter', this.landT + 0.2, () => audio.chatter());
    this.say('oh', this.landT + N.oh[0], () => audio.voice('rapunzel', this.line('oh')));
    this.say('swap', this.landT + N.swap[0], () => audio.voice('rapunzel', this.line('swap')));
    this.say('deal', this.landT + N.deal[0], () => audio.voice('squirrel', this.line('deal')));
    this.say('toss', trade, () => audio.leap());
    this.say('prince', done, () => { audio.acornPop(); audio.poof(true); audio.milestone(); this.jolt = 5; this.burst(-BALCONY.stand, mid * 0.7, 22, 300, 0.7, PUFF, 24); this.burst(-BALCONY.stand, mid * 0.7, 16, 260, 0.9, NUTTY); });
    this.say('gnaw', done + 0.35, () => audio.gnaw());
    this.say('thud', down, () => audio.bounce(2));
  }
  // ... and after it (`a` seconds since the witch came): it looks up, says goodbye and is off the rail with its nut,
  // out to the trees, before her trick.
  squirrelOff(a, dt) {
    const Q = this.sq, N = ACORN;
    if (!Q.on) return;
    this.toss = null; this.offer = 0;
    if (a < N.go) { Q.x = N.seat; Q.u = BALCONY.rail; Q.pose = 'sit'; Q.hold = 'nut'; Q.sq = 0; Q.face = 1; }
    else { const k = a - N.go; Q.pose = 'leap'; Q.hold = 'nut'; Q.face = -1; Q.x = N.seat - 460 * k; Q.u = BALCONY.rail + 420 * k - 0.5 * 2000 * k * k; Q.tilt = clamp((420 - 2000 * k) / 900, -0.6, 0.5); if (Q.u < -H) Q.on = false; }
    this.say('bye', this.F.witch + N.bye[0], () => audio.voice('squirrel', this.line('bye')));
    this.say('away', this.F.witch + N.go, () => { audio.leap(); audio.leapSqueak(1); });
  }

  // --- her tricks, at the top: `tau` seconds after she began ---------------------
  // "Be an acorn!": a flash, a puff, and what pops up onto the rail is an acorn with his crown on its cap, rocking
  // there. A squirrel comes leaping out of the trees, lands beside it on the rail ("Mine!") and has it in its paws.
  // (Only as her spell `squirrel`: it is no trick of her five.) What follows is acornBack: it is off the rail with him.
  acornTop(tau, dt) {
    const P = this.prince, Q = this.sq, N = ACORN, mid = this.fig.h * 0.5, seat = -BALCONY.stand + N.perch;
    if (tau < N.turn) {
      this.flash = [NUTTY[0], 0.45 * (1 - tau / N.turn)];
      for (let n = 0; n < 4; n++) this.spark(P.x + this.rng.range(-70, 70), mid + this.rng.range(-110, 110), 60, 0.4, 0, NUTTY);
      P.pose = 'falling';
      return;
    }
    P.x = -BALCONY.stand; P.rot = 0; P.sq = 0; P.form = tau < N.grab ? 'acorn' : 'none'; P.wide = tau < N.up + 0.15 || tau >= N.come[0];
    if (tau < N.up) { const k = (tau - N.turn) / (N.up - N.turn); P.u = BALCONY.rail * k + 4 * 60 * k * (1 - k); P.behind = true; }
    else { const a = tau - N.up; P.u = BALCONY.rail; P.behind = false; P.sq = clamp(1 - a / 0.12, 0, 1); P.rot = Math.sin(a * 9) * 0.1 * clamp(1 - a / 1.2, 0.3, 1); }      // (it rocks on the rail)
    if (tau >= N.come[0]) {
      Q.on = true; Q.face = 1; Q.sq = 0; Q.tilt = 0;
      if (tau < N.come[1]) { const k = (tau - N.come[0]) / (N.come[1] - N.come[0]); Q.pose = 'leap'; Q.hold = null; Q.x = lerp(-W / 2 - 90, seat, k); Q.u = lerp(BALCONY.rail + 150, BALCONY.rail, k) + 4 * 120 * k * (1 - k); Q.tilt = lerp(0.45, -0.55, k); }
      else { const a = tau - N.come[1], g = tau - N.grab; Q.pose = 'sit'; Q.x = seat; Q.u = BALCONY.rail + (g >= 0 && g < 0.3 ? 4 * 30 * (g / 0.3) * (1 - g / 0.3) : 0); Q.sq = clamp(1 - a / 0.12, 0, 1); Q.hold = g >= 0 ? 'prince' : null; }
    }
    this.say('acorn', this.F.zap + N.turn, () => { audio.acornPop(); audio.poof(); this.jolt = 4; this.burst(-BALCONY.stand, mid, 18, 260, 0.6, PUFF, 26); this.burst(-BALCONY.stand, mid, 12, 220, 0.6, NUTTY); });
    this.say('rail', this.F.zap + N.up, () => audio.hop());
    this.say('in', this.F.zap + N.come[0], () => { audio.leap(); audio.leapSqueak(0); });
    this.say('claws', this.F.zap + N.come[1], () => audio.clawLand());
    this.say('mine', this.F.zap + N.mine[0], () => { audio.chatter(); audio.voice('squirrel', this.line('mine')); });
    this.say('grab', this.F.zap + N.grab, () => audio.acorn(3));
  }
  // "Sleep!": her stars rain on him and his eyes fall shut, a nightcap on his head; asleep on his feet, he sways.
  // (Only as her spell `fairy`: it is no trick of her five.) What follows is sleepBack: he hops off the balcony.
  sleepTop(tau, dt) {
    const P = this.prince, Wt = this.witch, N = SLEEP, mid = this.fig.h * 0.5;
    P.behind = true; P.x = -BALCONY.stand; P.u = 0;
    if (tau < N.nod) {
      this.flash = [STARS[1], 0.4 * (1 - tau / N.nod)];
      for (let n = 0; n < 3; n++) { const f = this.rng.range(0, 1); this.spark(lerp(Wt.x - 50, P.x, f), lerp(Wt.u - 10, mid, f), 70, 0.45, 0, STARS); }
      P.pose = 'bounceUp'; P.rot = -0.1 * (tau / N.nod);      // (a great yawn)
    } else {
      P.fig = FIGURES.sleeper; P.asleep = true; P.pose = 'standing'; P.rot = Math.sin((tau - N.nod) * 5) * 0.06; P.sq = 0.4 + 0.3 * Math.sin((tau - N.nod) * 5);
    }
    this.say('yawn', this.F.zap, () => { audio.spell(); audio.yawn(); });
    this.say('asleep', this.F.zap + N.nod, () => { audio.poof(true); this.jolt = 4; this.burst(-BALCONY.stand, this.fig.h * 0.95, 16, 240, 0.6, PUFF, 20); this.burst(-BALCONY.stand, this.fig.h, 10, 200, 0.7, STARS); });
  }

  // A soap bubble closes round him and lifts him off the balcony.
  bubbleTop(tau, dt) {
    const P = this.prince, Wt = this.witch, k = clamp((tau - 0.2) / 1.3, 0, 1), e = easeInOutCubic(k), mid = this.fig.h * 0.5;
    P.bubble = clamp(tau / 0.3, 0, 1);
    P.x = lerp(-BALCONY.stand, -236, e) + Math.sin(this.t * 1.3) * 8;
    P.u = lerp(0, 200, e) + Math.sin(this.t * 2.1) * 6;
    P.behind = P.u < BALCONY.rail + 8 && k < 0.5;
    P.pose = 'falling';
    if (tau < 0.3) { this.flash = ['#ffffff', 0.7 * (1 - tau / 0.3)]; for (let n = 0; n < 3; n++) { const f = this.rng.range(0, 1); this.spark(lerp(Wt.x - 50, P.x, f), lerp(Wt.u - 10, P.u + mid, f), 90, 0.45); } }
    if (this.rng.range(0, 1) < dt * 14) this.spark(P.x + this.rng.range(-130, 130), P.u + mid + this.rng.range(-130, 130), 30, 0.6);
    this.say('bubble', this.F.zap, () => { audio.thunderCrack(); audio.bubble(); this.jolt = 6; });
  }
  // She dives at him on her broom and sweeps him off the balcony, head over heels; then she is back where she was.
  shoveTop(tau) {
    const P = this.prince, Wt = this.witch, hit = 0.4;
    if (tau < 1.4) { const q = along([[0, 150, 352], [hit, -30, 140], [0.8, -310, 290], [1.4, 150, 352]], tau); Wt.x = q.x; Wt.u = q.u; Wt.left = q.left; }
    this.gust = tau > 0.05 && tau < 0.95 ? Math.min(1, (0.95 - tau) * 4) : 0;
    this.say('dive', this.F.zap, () => audio.witchSwoosh());
    if (tau < hit) { P.pose = 'falling'; P.u = 0; return; }      // (he sees her coming)
    const k = tau - hit;
    P.behind = false; P.pose = 'falling';
    P.x = -BALCONY.stand - 620 * k; P.u = 50 + 640 * k - 0.5 * 1500 * k * k; P.rot = -k * 11;
    this.say('shove', this.F.zap + hit, () => { audio.bonk(); audio.whoosh(); this.jolt = 7; this.burst(-BALCONY.stand, 120, 16, 420, 0.5, GOLD); });
  }
  // She turns him into a frog. It hops up onto the rail, looks about, and off it goes.
  frogTop(tau, dt) {
    const P = this.prince, turn = 0.3, up = 0.75, off = 1.4, mid = this.fig.h * 0.5;
    if (tau < turn) {
      this.flash = ['#b6ffa0', 0.45 * (1 - tau / turn)];
      for (let n = 0; n < 4; n++) this.spark(P.x + this.rng.range(-70, 70), mid + this.rng.range(-110, 110), 60, 0.4, 0, GREEN);
      P.pose = 'falling';
      return;
    }
    P.form = 'frog'; P.x = -BALCONY.stand;
    if (tau < up) { const k = (tau - turn) / (up - turn); P.u = BALCONY.rail * k + 4 * 60 * k * (1 - k); P.leap = true; P.behind = true; }
    else if (tau < off) { P.u = BALCONY.rail; P.leap = false; P.behind = false; }
    else { const k = tau - off; P.x -= 250 * k; P.u = BALCONY.rail + 520 * k - 0.5 * 1700 * k * k; P.leap = true; P.turn = true; P.behind = false; }
    P.gulp = tau >= up + 0.1 && tau < off && (tau - up) % 0.3 < 0.15;
    this.say('frog', this.F.zap + turn, () => { audio.poof(); this.burst(-BALCONY.stand, mid, 18, 260, 0.6, PUFF, 26); this.burst(-BALCONY.stand, mid, 10, 200, 0.5, GREEN); });
    this.say('croak', this.F.zap + up + 0.1, () => audio.croak());
    this.say('leap', this.F.zap + off, () => audio.ribbit());
  }
  // A storm cloud over him, her lightning: he stands there black with soot, smoking, and then goes up like a cork.
  boltTop(tau, dt) {
    const P = this.prince, strike = 0.45, go = 0.95;
    this.cloud = clamp(tau / 0.35, 0, 1) * (1 - clamp((tau - 1.1) / 0.4, 0, 1));
    this.say('cloud', this.F.zap, () => audio.thunderWarn());
    if (tau < strike) { P.pose = 'standing'; return; }
    P.tint = FINALE.soot; P.pose = 'falling';
    if (tau < strike + 0.25) {
      if (!this.zig) { this.zig = []; let x = 0; for (let i = 0; i <= 7; i++) { this.zig.push(x); x += this.rng.range(-20, 20); } }
      const k = 1 - (tau - strike) / 0.25;
      this.bolt = { k, zig: this.zig };
      this.flash = ['#ffffff', 0.85 * k];
    }
    if (tau < go) { P.u = 34 * Math.abs(Math.sin((tau - strike) / (go - strike) * Math.PI)); P.behind = true; }
    else { const k = tau - go; P.u = 0.5 * 5600 * k * k; P.behind = P.u < BALCONY.rail + 8; if (k > 0.5) this.twinkle = clamp(1 - (k - 0.5) / 0.5, 0, 1); }
    if (this.rng.range(0, 1) < dt * (tau < go ? 26 : 50)) this.spark(P.x + this.rng.range(-26, 26), P.u + this.fig.h * (tau < go ? 0.9 : 0.1), 40, 0.7, 120, SMOKE, 14);
    this.say('bolt', this.F.zap + strike, () => { audio.thunderCrack(); this.jolt = 9; });
    this.say('cork', this.F.zap + go, () => audio.whoosh());
    this.say('gone', this.F.zap + go + 0.5, () => audio.twinkle());
  }
  // Gone in a puff of smoke.
  poofTop(tau) {
    const P = this.prince, gone = 0.25, mid = this.fig.h * 0.5;
    if (tau < gone) { P.pose = 'falling'; for (let n = 0; n < 4; n++) { const a = this.rng.range(0, TAU), r = 160 * (1 - tau / gone); this.spark(P.x + Math.cos(a) * r, mid + Math.sin(a) * r, 20, 0.15); } return; }
    P.form = 'none';
    if (tau < gone + 0.2) this.flash = [FINALE.magic[0], 0.35 * (1 - (tau - gone) / 0.2)];
    this.say('poof', this.F.zap + gone, () => { audio.poof(); this.jolt = 4; this.burst(P.x, mid, 26, 300, 0.8, PUFF, 30); });
  }

  // --- her tricks, a top on the way (`again`): how he gets back onto the floor under where the balcony was.
  // `b`: seconds since the tower stood (before it: negative); `tau`: since her trick began. He is the scene's own
  // figure still (`prince`), in its measures; AGAIN.back after the tower stands he is the round's own (rejoin).
  // Where on that floor, in the world: for what the round's own dust and sparks show.
  floorX() { return this.m * this.land.x; }
  // The bubble floats down with him and bursts over the floor.
  bubbleBack(b) {
    const P = this.prince, L = this.land, F = this.F, k = clamp((b + F.lead.bubble) / F.lead.bubble, 0, 1), e = easeInOutCubic(k);
    P.pose = 'falling'; P.bubble = b < 0.06 ? 1 : 0;
    P.x = lerp(-236, L.x, e) + Math.sin(this.t * 1.3) * 8 * (1 - e);
    P.u = lerp(200, L.u + 120, e) + Math.sin(this.t * 2.1) * 6 * (1 - e);
    this.say('pop', this.cut + 0.06, () => { audio.bubblePop(); this.real.particles.sparkles(this.floorX(), L.y + 120 + this.fig.h * 0.5, 14, FINALE.magic[0]); });
  }
  // He comes down head over heels, sits there and sees stars.
  shoveBack(b) {
    const P = this.prince, L = this.land, down = this.F.lead.shove, k = clamp((b + down) / down, 0, 1);
    this.say('tumble', this.cut - down + 0.05, () => audio.whistle(down - 0.1));
    if (k < 1) { P.x = lerp(L.x - 150, L.x, k); P.u = lerp(L.u + L.top + 200, L.u, k * k); P.rot = (1 - k) * TAU * 2.5; P.pose = 'falling'; return; }
    P.x = L.x; P.u = L.u; P.pose = 'hurt'; P.dizzy = true; P.rot = Math.sin(this.t * 9) * 0.07; P.sq = clamp(1 - b / 0.15, 0, 1);
    this.say('thump', this.cut, () => { audio.bonk(); this.real.particles.landingDust(this.floorX(), L.y, 2.2); this.jolt = 7; });
    this.say('dizzy', this.cut + 0.3, () => audio.daze());
  }
  // The frog leaps off the rail and comes down on the floor, sits there, hops twice toward the tower as it comes
  // to a stand, and is himself again in a puff.
  frogBack(b, dt, tau) {
    const P = this.prince, L = this.land, k = tau - 1.4, from = L.x - 90;
    const kLand = (520 + Math.sqrt(520 * 520 + 4 * 850 * (BALCONY.rail - L.u))) / 1700;      // (when its leap is down at the floor)
    P.form = 'frog';
    if (k < kLand) { P.x = lerp(-BALCONY.stand, from, k / kLand); P.u = BALCONY.rail + 520 * k - 850 * k * k; P.leap = true; P.turn = from < -BALCONY.stand; }
    else if (b < -1) { P.x = from; P.u = L.u; P.gulp = k > kLand + 0.15 && (k - kLand) % 0.4 < 0.2; }
    else if (b < 0) { const n = Math.floor((b + 1) / 0.5), p = ((b + 1) % 0.5) / 0.5; P.x = from + 45 * (n + p); P.u = L.u + 4 * 70 * p * (1 - p); P.leap = p > 0.08 && p < 0.92; }
    else if (this.spell) { P.x = L.x; P.u = L.u; P.gulp = b % 0.4 < 0.2; }      // (the witch's spell: nothing wears off, he is a frog still)
    else { P.form = 'prince'; P.pose = 'standing'; P.x = L.x; P.u = L.u; }
    this.frogSat = k >= kLand + 0.15 && b < -1.05;      // ("Ribbit!", while it sits there)
    this.say('plop', this.F.zap + 1.4 + kLand, () => { audio.croak(); this.real.particles.landingDust(this.m * from, L.y, 0.8); });
    this.say('hop', this.cut - 0.5, () => audio.ribbit());
    if (this.spell) { this.say('fizzle', this.cut, () => { audio.croak(); this.real.particles.sparkles(this.floorX(), L.y + FROG.h * 0.5, 10, GREEN[0]); }); return; }      // (a few sparks, and that is all)
    this.say('back', this.cut, () => { audio.poof(); this.real.particles.cloudPuff(this.floorX(), L.y + this.fig.h * 0.4, 150, 14); this.real.particles.sparkles(this.floorX(), L.y + this.fig.h * 0.5, 14, FINALE.magic[0]); });
  }
  // The squirrel is off the rail with the acorn he is: down onto the floor under where the balcony was, where it
  // sits and looks about, him held fast. When the tower stands it runs for its tree at the picture's side, in
  // bounds, and the picture goes dark over it (draw): what follows is the tree's inside (hollow.js).
  acornBack(b, dt, tau) {
    const P = this.prince, Q = this.sq, L = this.land, N = ACORN, k = tau - N.off, seat = -BALCONY.stand + N.perch;
    const kLand = (520 + Math.sqrt(520 * 520 + 4 * 850 * (BALCONY.rail - L.u))) / 1700;      // (when its leap is down at the floor)
    P.form = 'none'; P.x = L.x; P.u = L.u; P.wide = true;
    Q.on = true; Q.hold = 'prince'; Q.sq = 0; Q.tilt = 0;
    if (k < kLand) { Q.pose = 'leap'; Q.face = L.x < seat ? -1 : 1; Q.x = lerp(seat, L.x, k / kLand); Q.u = BALCONY.rail + 520 * k - 850 * k * k; Q.tilt = clamp((520 - 1700 * k) / 900, -0.7, 0.5); }
    else if (b < 0) { const a = k - kLand; Q.pose = 'sit'; Q.x = L.x; Q.u = L.u; Q.sq = clamp(1 - a / 0.12, 0, 1); Q.face = a % 1.3 < 0.65 ? 1 : -1; }      // (it looks about: nobody is to have it)
    else { const e = clamp(b / N.run, 0, 1), far = -W / 2 - 110; Q.pose = 'leap'; Q.face = -1; Q.x = lerp(L.x, far, e * e * (3 - 2 * e)); Q.u = L.u + Math.abs(Math.sin(e * Math.PI * 3)) * 34; Q.tilt = 0.35 * Math.cos(e * Math.PI * 6); }
    this.say('off', this.F.zap + N.off, () => { audio.leap(); audio.leapSqueak(3); });
    this.say('plop', this.F.zap + N.off + kLand, () => { audio.clawLand(); this.real.particles.landingDust(this.floorX(), L.y, 0.8); });
    this.say('mine2', this.F.zap + N.off + kLand + 0.4, () => audio.chatter());
    this.say('run', this.cut, () => audio.leap());
    this.say('home', this.cut + N.run * 0.5, () => audio.leap());
  }
  // Asleep, he hops on: over the rail and off the balcony, down onto the floor under it, where he sleeps on on his
  // feet and then bounces as his pogo stick does. The bounces are counted back from the one that ends on the good
  // fairy's cushion: she comes flying when the tower stands, is under him as he comes down, and it throws him up a
  // little: at the top of that he is the round's own (the cushion is where the round's begins, spells.js `start`).
  sleepBack(b, dt, tau) {
    const P = this.prince, L = this.land, N = SLEEP, Fy = this.fay, G = GRAVITY, V = JUMP_VY, K = SPELLS.fairy.catch;
    const k = tau - N.off, kLand = (N.hop + Math.sqrt(N.hop * N.hop + 2 * G * -L.u)) / G;      // (when his hop off the balcony is down at the floor)
    const landB = this.F.zap + N.off + kLand - (this.F.grow + this.F.growT);                   // ... in seconds since the tower stood
    const uc = L.u + K.start, up = V / G, T = 2 * up + 0.1;                                    // her cushion's top; a bounce off the floor, and the moment on it
    const tc = N.back - N.toss / G - 0.1, dep = tc - Math.sqrt(2 * (V * V / (2 * G) - K.start) / G) - up;      // he comes down on the cushion; he left the floor for it
    P.fig = FIGURES.sleeper; P.asleep = true; P.form = 'prince'; P.sq = 0; P.rot = 0; P.behind = false;
    Fy.dent = 0;
    if (k < kLand) {
      P.x = lerp(-BALCONY.stand, L.x, k / kLand); P.u = N.hop * k - 0.5 * G * k * k;
      P.behind = k < 0.12; P.pose = N.hop - G * k > 350 ? 'jumpUp' : N.hop - G * k < -250 ? 'falling' : 'standing';
    } else if (b < tc) {
      const s = b - dep, n = Math.floor(s / T), a = s - n * T, from = dep + n * T;      // (the bounce he is in began at `from`)
      P.x = L.x;
      if (from < landB - 0.001) { P.u = L.u; P.pose = 'standing'; P.sq = clamp(1 - (b - landB) / 0.12, 0, 1) + 0.3 * (0.5 + 0.5 * Math.sin((b - landB) * 5)); P.rot = Math.sin((b - landB) * 5) * 0.05; }      // (not yet: asleep on his feet)
      else if (s < 0 && a >= 2 * up) { P.u = L.u; P.pose = a - 2 * up < 0.05 ? 'bounceDown' : 'bounceUp'; P.sq = 1; }
      else { const vy = V - G * a; P.u = L.u + V * a - 0.5 * G * a * a; P.pose = vy > 350 ? 'jumpUp' : vy < -250 ? 'falling' : 'standing'; }
    } else if (b < tc + 0.1) { P.x = L.x; P.u = uc; P.pose = b - tc < 0.05 ? 'bounceDown' : 'bounceUp'; P.sq = 1; Fy.dent = 1 - (b - tc) / 0.1; }
    else { const a = b - tc - 0.1; P.x = L.x; P.u = uc + N.toss * a - 0.5 * G * a * a; P.pose = N.toss - G * a > 350 ? 'jumpUp' : 'standing'; }
    // the fairy: in from the side with her cushion, and under him
    if (b >= N.come[0]) {
      const e = easeOutCubic(clamp((b - N.come[0]) / (N.come[1] - N.come[0]), 0, 1));
      Fy.on = true; Fy.face = -1; Fy.x = L.x + 620 * (1 - e); Fy.u = uc - K.under + 160 * (1 - e) * (1 - e);
      if (e < 1 && this.rng.range(0, 1) < dt * 40) this.spark(Fy.x + 30, Fy.u + 90, 50, 0.5, 0, GOLD);
    }
    this.say('hop', this.F.zap + N.off, () => audio.hop());
    this.say('down', this.F.zap + N.off + kLand, () => { audio.bounce(1); this.real.particles.landingDust(this.floorX(), L.y, 1); });
    this.say('snore', this.F.zap + N.off + kLand + 0.3, () => audio.snore());
    this.say('fairy', this.cut + N.come[0], () => audio.fairy());
    this.say('caught', this.cut + tc, () => audio.pillow());
    this.say('got', this.cut + N.got[0], () => audio.voice('mum', this.line('got')));
  }
  // He comes down as fast as he went up, black with soot; it wears off.
  boltBack(b) {
    const P = this.prince, L = this.land, from = -this.F.lead.bolt, down = from + 0.55;
    P.x = L.x; P.tint = mixHex(FINALE.soot, '#ffffff', clamp((b + 0.5) / 0.8, 0, 1));
    this.say('down', this.cut + from, () => audio.whistle(down - from));
    if (b < down) { const k = clamp((b - from) / (down - from), 0, 1); P.u = lerp(L.u + L.top + 200, L.u, k * k); P.pose = 'falling'; return; }
    P.u = L.u; P.pose = 'standing'; P.sq = clamp(1 - (b - down) / 0.18, 0, 1);
    if (b < -0.1 && this.rng.range(0, 1) < 0.3) this.spark(P.x + this.rng.range(-26, 26), P.u + this.fig.h * 0.8, 40, 0.7, 120, SMOKE, 14);
    this.say('crash', this.cut + down, () => { audio.bonk(); this.real.particles.landingDust(this.floorX(), L.y, 2.6); this.jolt = 8; });
  }
  // Out of a puff of smoke, a little above the floor.
  poofBack(b) {
    const P = this.prince, L = this.land;
    P.x = L.x; P.u = L.u + 80; P.pose = 'falling';
    if (b < 0) P.form = 'none';
    this.say('out', this.cut, () => { audio.poof(); this.real.particles.cloudPuff(this.floorX(), L.y + 80 + this.fig.h * 0.5, 170, 16); this.real.particles.sparkles(this.floorX(), L.y + 80 + this.fig.h * 0.5, 16, FINALE.magic[0]); });
  }

  // --- the lawn -----------------------------------------------------------------
  // The picture is shut: from here on it is the game's own world, the lawn at the tower's foot. He arrives as her
  // trick left him, the scene's own figure still; when that is over he is the world's again (`release`) and hops
  // as on the title.
  toLawn() {
    if (this.lawn) return;
    this.lawn = true;
    const real = this.real, pl = real.player;
    if (this.live) { real.forceWeather = this.weather0; real.nextTower(); }      // the tower has grown: the lawn is the next one's
    this.lawnT = Math.max(0, this.t - this.cut - FINALE.black);
    pl.frozen = true; pl.landedOn = null; pl.vx = 0; pl.vy = 0; pl.flip = 0; pl.facing = this.m;
    pl.setState('standing');
    pl.y = -1e6; pl.prevY = -1e6;      // (out of sight until then)
    this.fig2 = { x: -150, y: 0, pose: 'falling', rot: 0, tint: null, form: 'none', leap: false, bubble: 0, dizzy: false, sq: 0 };
  }
  // He is the round's own again, where the scene's figure was: in the air he drops onto the lawn, on it he hops.
  release() {
    const real = this.real, pl = real.player, f = this.fig2;
    this.popped = true;
    pl.x = this.m * f.x; pl.y = Math.max(0, f.y); pl.prevY = pl.y; pl.vy = 0; pl.frozen = false; pl.flip = 0;
    if (pl.y > 4) pl.setState('falling');
    else { pl.landedOn = real.platforms.find((p) => p.kind === 'ground'); real.hop(); }
  }
  updateLawn(dt) {
    const F = FINALE, real = this.real;
    this.lawnT += dt;
    const t = this.lawnT, at = this.cut + F.black, f = this.fig2, top = real.cam.top - real.cam.y;      // (the picture's height over the lawn's line, about)
    if (!this.popped) {
      real.tick(dt, NOBODY);
      f.rot = 0; f.tint = null; f.dizzy = false; f.sq = 0; f.bubble = 0; f.leap = false; f.form = 'prince'; f.pose = 'falling';
      this[this.trick + 'Lawn'](t, f, top, real, at);
      if (t >= TRICKS[this.trick].land) this.release();
    } else this.game.stepWorld(dt);
    // the braid comes down again, from above the picture to the lawn
    const B = F.braid, camF = toLayer(real.cam.y);
    if (t < B[0]) real.braidCut = { ly: 1e7, pieces: [], loose: true };
    else if (t < B[1]) { const k = (t - B[0]) / (B[1] - B[0]); real.braidCut = { ly: lerp(camF + H + 80, toLayer(-300), k * k * (3 - 2 * k)), pieces: [], loose: true }; }
    else real.braidCut = { ly: -Infinity, pieces: [] };
    this.say('board', at + F.board[0], () => audio.sign());
    this.say('throw', at + B[0], () => audio.whoosh());
    this.say('braid', at + B[1] - 0.12, () => audio.poof(true));
    this.say('answer', at + F.answer, () => { audio.chime(2); audio.voice(this.game.who, this.line('answer')); audio.neigh(this.fig.neigh, 0.4); });
  }
  // --- her tricks, on the lawn: `t` seconds after its picture has opened; `f` is he ------
  // The bubble sets him down and bursts.
  bubbleLawn(t, f, top, real, at) {
    const k = clamp(t / TRICKS.bubble.land, 0, 1);
    f.x = -150 + Math.sin(k * 5) * 22 * (1 - k); f.y = lerp(top + 140, 150, easeOutCubic(k)); f.bubble = 1;
    this.say('pop', at + TRICKS.bubble.land - 0.02, () => { audio.bubblePop(); real.particles.sparkles(this.m * f.x, f.y + this.fig.h * 0.5, 14, FINALE.magic[0]); });
  }
  // He comes down head over heels, sits there and sees stars.
  shoveLawn(t, f, top, real, at) {
    const down = 0.9;
    this.say('tumble', at + 0.05, () => audio.whistle(down - 0.1));
    if (t < down) { const k = t / down; f.x = lerp(-300, -150, k); f.y = lerp(top + 200, 0, k * k); f.rot = (1 - k) * TAU * 2.5; return; }
    f.x = -150; f.y = 0; f.pose = 'hurt'; f.dizzy = true; f.rot = Math.sin(t * 9) * 0.07; f.sq = clamp(1 - (t - down) / 0.15, 0, 1);
    this.say('thump', at + down, () => { audio.bonk(); real.particles.landingDust(this.m * f.x, 0, 2.2); real.cam.shake(6, 0.25); });
    this.say('dizzy', at + down + 0.3, () => audio.daze());
  }
  // The frog drops in, hops twice toward the tower, and is himself again in a puff.
  frogLawn(t, f, top, real, at) {
    const down = 0.7, back = 1.7;
    f.form = 'frog'; f.x = -200;
    if (t < down) { const k = t / down; f.y = lerp(top + 120, 0, k * k); f.leap = true; }
    else if (t < back) { const n = Math.floor((t - down) / 0.5), p = ((t - down) % 0.5) / 0.5; f.x = -200 + 45 * (n + p); f.y = 4 * 70 * p * (1 - p); f.leap = p > 0.08 && p < 0.92; }
    else { f.form = 'prince'; f.pose = 'standing'; f.x = -110; f.y = 0; }
    this.say('plop', at + down, () => { audio.croak(); real.particles.landingDust(this.m * f.x, 0, 0.8); });
    this.say('hop', at + down + 0.5, () => audio.ribbit());
    this.say('back', at + back, () => { audio.poof(); real.particles.cloudPuff(this.m * -110, this.fig.h * 0.4, 150, 14); real.particles.sparkles(this.m * -110, this.fig.h * 0.5, 14, FINALE.magic[0]); });
  }
  // He comes down as fast as he went up, black with soot; it wears off.
  boltLawn(t, f, top, real, at) {
    const from = 0.25, down = 0.8;
    f.x = -150; f.tint = mixHex(FINALE.soot, '#ffffff', clamp((t - 1.0) / 0.8, 0, 1));
    this.say('down', at + from, () => audio.whistle(down - from));
    if (t < from) { f.form = 'none'; return; }
    if (t < down) { const k = (t - from) / (down - from); f.y = lerp(top + 200, 0, k * k); return; }
    f.y = 0; f.pose = 'standing'; f.sq = clamp(1 - (t - down) / 0.18, 0, 1);
    if (t < 1.5 && this.rng.range(0, 1) < 0.3) real.particles.burst(this.m * f.x, this.fig.h * 0.8, 1, () => ({ x: this.m * f.x + (Math.random() - 0.5) * 50, y: this.fig.h * (0.5 + Math.random() * 0.4), vx: (Math.random() - 0.5) * 40, vy: 90 + Math.random() * 60, life: 0.7, size: 12, color: SMOKE[Math.floor(Math.random() * 3)], g: -0.05, drag: 1 }));
    this.say('crash', at + down, () => { audio.bonk(); real.particles.landingDust(this.m * f.x, 0, 2.6); real.cam.shake(7, 0.25); });
  }
  // Out of a puff of smoke, a little above the lawn.
  poofLawn(t, f, top, real, at) {
    const out = 0.6;
    f.x = -150; f.y = 80;
    if (t < out) f.form = 'none';
    this.say('out', at + out, () => { audio.poof(); real.particles.cloudPuff(this.m * f.x, f.y + this.fig.h * 0.5, 170, 16); real.particles.sparkles(this.m * f.x, f.y + this.fig.h * 0.5, 16, FINALE.magic[0]); });
  }

  // --- drawing ------------------------------------------------------------------
  // He, as the scene's own figure `f`, his feet at (sx, sy) in the picture: himself in one of his poses, or the
  // frog; turned, sooty or in the witch's bubble as her trick has it.
  drawFigure(g, f, sx, sy) {
    if (f.form === 'none') return;
    const art = this.game.art, left = this.m < 0;
    if (f.form === 'frog') {      // (art/frog.js: the round's own frog, the witch's spell; he looks right as drawn)
      const A = art.frog, s = f.kiss ? A.kiss : A.right[f.leap ? 'jumpUp' : f.gulp ? 'bounceUp' : 'standing'], o = left !== !!f.turn ? { flip: true } : {};
      if (f.sq) { o.sx = 1 + 0.12 * f.sq; o.sy = 1 - 0.14 * f.sq; }
      g.blit(s, sx, sy, o);
      return;
    }
    if (f.form === 'acorn') {     // (art/hollow.js: the acorn he is, the witch's spell `squirrel`)
      const o = { rot: (f.rot || 0) * this.m };
      if (f.sq) { o.sx = 1 + 0.12 * f.sq; o.sy = 1 - 0.14 * f.sq; }
      g.blit(art.hollow.big[f.wide ? 1 : 0], sx, sy, o);
      return;
    }
    const fig = f.fig || this.fig, A = art[fig.art], h = fig.h;
    if (f.knock && f.bubble > 0) { drawBubbled(g, art, sx, sy - h * 0.5, this.t, f.bubble); return; }      // (the witch's spell: in her bubble for good, knocking on its wall)
    let pose = f.pose;
    if (pose === 'boosting' && A.right.boosting2 && Math.floor(this.t * 16) % 2) pose = 'boosting2';      // (the rocket's flame, two lengths of it)
    const s = (left && A.left ? A.left : A.right)[pose] || A.right.standing;
    if (f.burn && fig.rocket) g.blit(art.hud.flame[Math.floor(this.t * 18) % 2], sx - this.m * fig.nozzleX, sy - (fig.nozzleY - 4), { rot: Math.PI, sy: 1.25 + 0.2 * Math.sin(this.t * 40), glow: 1 });
    const rot = f.rot * this.m, r = h * 0.5, ox = rot ? -Math.sin(rot) * r : 0, oy = rot ? Math.cos(rot) * r - r : 0;      // (he turns about his middle, as in a somersault)
    const o = {};
    if (rot) o.rot = rot;
    if (f.sq) { o.sx = 1 + 0.12 * f.sq; o.sy = 1 - 0.14 * f.sq; }
    if (f.tint && f.tint !== '#ffffff') o.tint = f.tint;
    if (left && !A.left) o.flip = true;
    g.blit(s, sx + ox, sy + oy, o);
    if (f.bubble > 0) {
      // the witch's bubble: the treasury's, at his size, in her colour
      const V = art.vault, by = sy - h * 0.5, sc = h / PLAYER_H * easeOutBack(f.bubble), wob = Math.sin(this.t * 5) * 0.03;
      g.halo(sx, by, 190 * sc, FINALE.magic[0], 0.28, { glow: 0.4 });
      g.blit(V.bubbleFill, sx, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.2, tint: FINALE.magic[0] });
      g.blit(V.bubble, sx, by, { sx: (1 + wob) * sc, sy: (1 - wob) * sc, alpha: 0.95, tint: '#e6d2ff', glow: 0.2 });
    }
    if (f.dizzy) for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * TAU / 3; g.blit(art.sign.star, sx + Math.cos(a) * 44, sy - h - 6 + Math.sin(a) * 12, { glow: 0.5 }); }
    // (asleep, the witch's spell `fairy`: z's rise from him)
    if (f.asleep) for (let i = 0; i < 3; i++) { const k = (this.t * 0.75 + i / 3) % 1; g.blit(i % 2 ? art.sleep.zBig : art.sleep.z, sx + this.m * (34 + 30 * k + Math.sin(k * 9) * 6), sy - h + 6 - 90 * k, { alpha: clamp(k / 0.15, 0, 1) * clamp((1 - k) * 2.5, 0, 1) }); }
  }
  // The good fairy with her cushion, the scene's own figure (`fay`): her feet at (sx, sy) in the picture.
  drawFay(g, sx, sy) {
    const art = this.game.art, Fy = this.fay, t = this.t, bob = Math.sin(t * 3.1) * 4, face = Fy.face * this.m, beat = Math.floor(t * 7) % 2 ? 'A' : 'B', d = Fy.dent;
    g.halo(sx, sy + bob - 84, 120, SPELLS.fairy.light, 0.2 + 0.05 * Math.sin(t * 5), { glow: 0.5 });
    g.blit(art.origin.fairy['cast' + beat], sx, sy + bob, { flip: face < 0, glow: 0.15 });
    g.blit(art.sign.sparkle, sx + face * 44, sy + bob - 156, { sx: 0.9 + 0.2 * Math.sin(t * 9), sy: 0.9 + 0.2 * Math.sin(t * 9), glow: 0.9 });
    g.blit(art.sleep.cushion, sx, sy - SPELLS.fairy.catch.under + bob * 0.5 + d * 10, { sx: 1 + 0.1 * d, sy: 1 - 0.3 * d });
  }
  // The squirrel, the scene's own figure (`sq`), its feet at (sx, sy) in the picture: on its haunches or in a leap,
  // and what it holds laid over its paws: the acorn he is, as big as itself, or Rapunzel's nut.
  drawSquirrel(g, sx, sy) {
    const A = this.game.art.hollow, Q = this.sq, way = Q.face * this.m, flip = way < 0, N = ACORN;
    if (Q.pose === 'leap') {
      const rot = -way * Q.tilt, cy = sy - 44, c = Math.cos(rot), s = Math.sin(rot), at = (dx, dy) => [sx + way * dx * c - dy * s, cy + way * dx * s + dy * c];
      g.blit(A.squirrel.bound, sx, cy, { flip, rot });
      if (Q.hold === 'prince') { const [x, y] = at(78, 40); g.blit(A.big[1], x, y, { rot }); }
      else if (Q.hold === 'nut') { const [x, y] = at(66, 8); g.blit(A.walnut, x, y, { rot }); }
      return;
    }
    const o = { flip };
    if (Q.sq) { o.sx = 1 + 0.1 * Q.sq; o.sy = 1 - 0.12 * Q.sq; }
    g.blit(Q.hold === 'nut' ? A.squirrel.sit.glad : A.squirrel.sit.none, sx, sy, o);
    if (Q.hold === 'prince') g.blit(A.big[this.prince.wide ? 1 : 0], sx + way * N.held[0], sy - N.held[1], { rot: way * 0.12 });
    else if (Q.hold === 'nut') g.blit(A.walnut, sx + way * 30, sy - 40 + (Q.sq ? Math.round(Q.sq * 2) * 2 : 0));
  }
  // Who stands on the balcony, between its slab and its rail (background.js drawTowerTop calls this).
  drawOn(g, x, fy) {
    const R = this.rap, A = this.game.art.finale, P = this.prince, m = this.m;
    g.blit(A.rapunzel[R.pose], x + m * R.x, fy - R.dy, m < 0 ? FLIP : undefined);
    if (P.behind) this.drawFigure(g, P, x + m * P.x, fy - P.u);
    const S = this.son;
    if (S.behind && S.form !== 'none') this.drawFigure(g, S, x + m * S.x, fy - S.u);
    // (the acorn's rescue: the walnut she holds out to the squirrel)
    if (this.offer > 0) g.blit(this.game.art.hollow.walnut, x + m * (R.x - 34 - 16 * this.offer), fy - 96 - 6 * this.offer, { sx: this.offer, sy: this.offer });
    // (the sleeper's rescue: she holds the end of her braid out to him and tickles his nose with it: a length of the
    // plait from her hand, sagging a little, its tuft at his nose, wiggling)
    if (this.tickling > 0) {
      const k = this.tickling, t = this.t, hx = x + m * (R.x - 30), hy = fy - 92, nx = x + m * (P.x + 72), ny = fy - P.u - this.fig.h + 68;
      const tx = lerp(hx, nx, k) + Math.sin(t * 30) * 4 * k, ty = lerp(hy, ny, k) + Math.cos(t * 23) * 5 * k, n = 7;
      let ax = hx, ay = hy;
      for (let i = 1; i <= n; i++) {
        const f = i / n, bx = lerp(hx, tx, f), by = lerp(hy, ty, f) + Math.sin(f * Math.PI) * 14 * k;
        g.line(ax, ay + 3, bx, by + 3, C.braidShade, 10); g.line(ax, ay, bx, by, i % 2 ? C.braid : C.braidHi, 8);
        ax = bx; ay = by;
      }
      g.blit(this.game.art.sleep.tuft, tx, ty, { rot: m * (Math.PI / 2 + Math.sin(t * 30) * 0.3), sx: 0.8, sy: 0.8 });
    }
  }

  draw(g) {
    const F = this.F, t = this.t;
    if (this.lawn) this.drawLawn(g); else this.drawTop(g);
    // out of black at the start (shown by itself), through black to the lawn, and through black when the rest is skipped
    // (a top on the way has no lawn to close for)
    let black = this.again ? 0 : this.lawn ? 1 - clamp(this.lawnT / F.black, 0, 1) : Math.max(this.live ? 0 : 1 - clamp(t / F.fadeIn, 0, 1), clamp((t - this.cut) / F.black, 0, 1));
    if (this.skipT != null) black = Math.max(black, this.skipT < F.skipFade ? this.skipT / F.skipFade : 1 - clamp((this.skipT - F.skipFade) / F.skipFade, 0, 1));
    if (black > 0) { g.layer('hud'); g.rect(0, 0, W, H, '#0b0a12', black); }
    // (the witch's spell `squirrel`: the picture goes dark as the squirrel reaches its tree, whose inside follows, and
    // comes out of the light the tree's top was left in)
    if (this.spell === 'squirrel') { const k = clamp((t - (this.cut + ACORN.back - ACORN.dusk)) / ACORN.dusk, 0, 1); if (k > 0) { g.layer('hud'); g.rect(0, 0, W, H, HOLLOW_LOOK.dark, k); } }
    if (this.rescue === 'squirrel' && t < ACORN.dawn) { g.layer('hud'); g.rect(0, 0, W, H, HOLLOW_LOOK.fade, 1 - t / ACORN.dawn); }
  }

  drawTop(g) {
    const F = this.F, t = this.t, show = this.show, cam = show.cam, art = this.game.art, m = this.m, P = this.prince, Wt = this.witch;
    show.draw(g);
    const cx = W / 2 + cam.ox;
    const fy = H - (this.floorLy - (toLayer(cam.y) - this.rise)) + cam.oy;     // her balcony's floor in the picture, wherever the tower has taken it
    const ground = this.fy0 + (cam.y - this.cam0) + cam.oy;                    // and where it was: what is not on the tower stays there
    const arrive = F.grow + F.growT, growing = t >= F.grow;
    g.layer('world');
    // the sky's lanterns, rising round the tower
    for (const l of this.lanterns) {
      if (l.y < -200 || l.y > H + 80) continue;
      const lx = W / 2 + l.x + Math.sin(t * 0.6 + l.ph) * 16;
      if (l.big) { g.halo(lx, l.y + 90, 150, '#ffbe50', 0.3, { glow: 0.8 }); g.blit(art.lanterns.big[l.look], lx, l.y, { glow: 0.5 }); continue; }
      g.halo(lx, l.y, 30 * l.s, '#ffbe50', 0.4, { glow: 1 });
      g.blit(art.lanterns.far, lx, l.y, { sx: l.s, sy: l.s, glow: 0.8 });
    }
    // her storm cloud and her lightning (the bolt)
    if (this.cloud > 0) {
      const sx = cx + m * P.x, sy = ground - 392;
      g.blit(art.clouds.storm.normal[0], sx, sy, { alpha: this.cloud });
      if (!this.bolt && t - F.zap < 0.45) g.halo(sx, sy + 30, 120, '#f4f0ff', (Math.random() < 0.35 ? 0.3 : 0.1) * this.cloud, { glow: 1 });
      if (this.bolt) {
        const k = this.bolt.k, top = sy + 40, bottom = ground - P.u - this.fig.h * 0.6, n = this.bolt.zig.length - 1;
        g.halo(sx, top, 180, '#ffffff', 0.5 * k, { glow: 1 });
        for (let i = 0; i < n; i++) {
          const x0 = sx + this.bolt.zig[i], x1 = sx + (i + 1 === n ? 0 : this.bolt.zig[i + 1]), y0 = lerp(top, bottom, i / n), y1 = lerp(top, bottom, (i + 1) / n);
          g.line(x0, y0, x1, y1, '#9ec5ff', 14, 0.35 * k);
          g.line(x0, y0, x1, y1, '#ffffff', 6, k);
        }
      }
    }
    // (the witch's spell `fairy`: the good fairy with her cushion, who is not on the tower either)
    if (this.fay.on) this.drawFay(g, cx + m * this.fay.x, ground - this.fay.u);
    // he, on his way up or off the balcony (on it he is drawn with her, behind its rail): he does not go up with the tower
    if (!P.behind) this.drawFigure(g, P, cx + m * P.x, ground - P.u);
    if (!this.son.behind && this.son.form !== 'none') this.drawFigure(g, this.son, cx + m * this.son.x, ground - this.son.u);
    // (the witch's spell `squirrel`: the squirrel, on the rail, in the air or on the floor under where the balcony was;
    // and at the rescue what flies when the trade is made: the acorn over the rail to her, her nut to the squirrel)
    if (this.sq.on) this.drawSquirrel(g, cx + m * this.sq.x, ground - this.sq.u);
    if (this.toss != null) {
      const k = this.toss, N = ACORN, R = this.rap, ax = N.seat + N.held[0], au = BALCONY.rail + N.held[1];
      g.blit(art.hollow.big[1], cx + m * lerp(ax, -BALCONY.stand, k), fy - (lerp(au, 70, k) + 4 * 90 * k * (1 - k)), { rot: m * k * TAU });
      g.blit(art.hollow.walnut, cx + m * lerp(R.x - 50, N.seat + 30, k), fy - (lerp(102, BALCONY.rail + 40, k) + 4 * 130 * k * (1 - k)), { rot: -m * k * TAU * 1.5 });
    }
    if (this.twinkle > 0) { const s = 1 + 2 * (1 - this.twinkle); g.blit(art.sign.sparkle, cx + m * P.x, 60, { sx: s, sy: s, alpha: this.twinkle, glow: 1 }); }
    // hearts
    for (const h of this.hearts) {
      const k = h.t / h.life, s = h.s * (k < 0.15 ? k / 0.15 : 1);
      g.blit(art.creatures.heart, cx + h.x + Math.sin(h.t * 4 + h.ph) * 10, fy - h.u, { sx: s, sy: s, alpha: clamp((1 - k) * 3, 0, 1), glow: 0.5 });
    }
    // the witch on her broom (she goes up with the tower), and the wind of her dive
    // (a top on the way: the angrier she is, the redder, and she shakes while she speaks)
    const speaks = (t > F.halt[0] && t < F.halt[1]) || (t > F.growSay[0] && t < F.growSay[1]), A = AGAIN.anger;
    const shake = this.again && speaks ? Math.round(Math.sin(t * 41)) * A.shake[this.anger] : 0;
    if (Wt.seen) {
      const wx = cx + m * Wt.x + shake, wy = fy - Wt.u, left = Wt.left === (m > 0);
      if (this.gust > 0) for (let i = 0; i < 4; i++) g.blit(art.wind.curls[i % 3], wx + (left ? 1 : -1) * (70 + i * 46), wy + 14 + Math.sin(t * 20 + i * 2) * 16, { alpha: this.gust * (1 - i * 0.2), flip: !left });
      // (her anger: a red light about her, and the marks of it over her hat, one after the other)
      if (this.again && this.anger && wy > -200 && wy < H + 200) {
        g.halo(wx, wy - 50, 150, A.red, A.glow[this.anger] * (0.75 + 0.25 * Math.sin(t * 11)), { glow: 0.7 });
        for (let i = 0; i < A.marks[this.anger]; i++) {
          if (Math.sin(t * 9 + i * 2.1) < -0.2) continue;
          const mx = wx + [50, -76, 68][i], my = wy - [98, 76, 50][i];      // (beside her hat and her face: her speech bubble is over the hat)
          for (const [x, y] of A.mark) g.rect(mx + x * 4, my + y * 4, 4, 4, A.ink, 1, { glow: 0.6 });
        }
      }
      if (wy > -200) g.blit((left ? art.creatures.witchL : art.creatures.witchR)[Math.floor(t * 7) % 2], wx, wy, this.again && A.tint[this.anger] ? { tint: mixHex('#ffffff', A.red, A.tint[this.anger]) } : undefined);
    }
    // her magic, smoke, dust
    for (const s of this.sparks) { const k = 1 - s.t / s.life, z = Math.max(4, Math.round(s.s * k / 4) * 4); g.rect(Math.round(cx + m * s.x - z / 2), Math.round(ground - s.y - z / 2), z, z, s.c, Math.min(1, k * 2), { glow: 1 }); }
    // the air rushing past while the tower grows
    if (this.speed > 1200) {
      const a = clamp((this.speed - 1200) / 5000, 0, 1), ride = this.again ? this.rise / PARALLAX_TOWER : cam.y - this.cam0;
      for (let i = 0; i < 16; i++) {
        const len = 160 + ((i * 53) % 7) * 60 + a * 260, span = H + len;
        g.rect((i * 151 + 37) % W, ((i * 211 + ride * (0.5 + (i % 5) * 0.12)) % span) - len, 4, len, i % 3 ? '#ffffff' : F.magic[0], 0.12 + 0.22 * a);
      }
    }
    g.layer('hud');
    // her light over the picture, and the flash of her trick
    const veil = clamp((t - F.witch) / 0.6, 0, 1) * (this.again ? 1 - clamp((t - arrive + 0.6) / 0.6, 0, 1) : 1);      // (a top on the way: it lifts as the tower comes to a stand)
    if (veil > 0) g.rect(0, 0, W, H, F.veil[0], F.veil[1] * veil);
    if (this.flash) g.rect(0, 0, W, H, this.flash[0], this.flash[1]);
    // the ribbon: which tower he has climbed
    const Rb = F.ribbon;
    if (t > Rb[0] && t < Rb[1] + 0.3) {
      const set = art.logo.gold2, word = this.again ? 'RAPUNZEL' : `TOWER ${this.tower}`, w = Math.ceil((wordWidth(set, word) + 2 * TAIL + 72) / 8) * 8, h = 80;
      const k = clamp((t - Rb[0]) / 0.35, 0, 1), out = clamp((t - Rb[1]) / 0.3, 0, 1);
      const y = Math.round((SAFE.top + 48 - 300 * (1 - easeOutBack(k, 1.1)) - 300 * out * out) / 4) * 4, x = Math.round((W - w) / 8) * 4;
      drawRibbon(g, x, y, w, h, { t });
      drawWord(g, set, word, W / 2, y + h / 2 + set.body / 2 - 2, { glow: 0.3 });
      const sub = clamp((t - Rb[0] - 0.3) / 0.2, 0, 1) * (1 - out);
      g.text(this.again ? (this.again > 1 ? `reached ${this.again} times! ${this.at} m` : `reached at ${this.at} m!`) : 'climbed!', W / 2, y + h + 34, 24, C.gold, 'center', true, { alpha: sub });
      // (a top on the way: what she gives him, in the stars' place: his hearts, and a life more or suns; his hearts
      // alone, in the middle, when one was missing as he landed: World.giveTop `only`)
      if (this.again && this.gift) {
        const G = this.gift, p = clamp((t - Rb[0] - 0.55) / 0.2, 0, 1), s = easeOutBack(p), gy = y + h + 84, who = art[this.fig.art];
        if (p > 0 && G.only) for (let i = 0; i < 3; i++) g.blit(art.creatures.heart, W / 2 - 44 + i * 44, gy, { sx: 0.8 * s, sy: 0.8 * s, alpha: 1 - out, glow: 0.5 });
        else if (p > 0) {
          for (let i = 0; i < 3; i++) g.blit(art.creatures.heart, W / 2 - 150 + i * 44, gy, { sx: 0.8 * s, sy: 0.8 * s, alpha: 1 - out, glow: 0.5 });
          g.text('+', W / 2 + 4, gy + 10, 28, '#ffffff', 'center', true, { alpha: p * (1 - out) });
          if (G.boost) { for (let i = 0; i < 3; i++) g.blit(art.hud.flame[Math.floor(t * 5 + i * 0.7) % 2], W / 2 + 56 + i * 44, gy + 40, { sx: s, sy: s, alpha: 1 - out, glow: 0.6 }); }      // (her first balcony: the boost, world.js giveTop)
          else if (G.life && who.life) { const k = (who.lifeScale || 0.5) * 1.3; g.blit(who.life, W / 2 + 70, gy + 22, { sx: k * s, sy: k * s, alpha: 1 - out }); g.text(`${G.life} life`, W / 2 + 104, gy + 10, 24, '#ffd0dc', 'left', true, { alpha: p * (1 - out) }); }
          else g.text(`${G.suns} suns`, W / 2 + 40, gy + 10, 24, C.gold, 'left', true, { alpha: p * (1 - out) });
        }
      }
      // the stars of this climb, one after the other
      if (this.stars) for (let i = 0; i < 3; i++) {
        const p = clamp((t - Rb[0] - 0.5 - i * 0.22) / 0.2, 0, 1), s = i < this.stars ? easeOutBack(p) : p;
        if (p > 0) g.blit(art.sign.star, W / 2 + (i - 1) * 56, y + h + 84, i < this.stars ? { sx: s, sy: s, alpha: 1 - out, glow: 0.5 } : { tint: '#6a5a48', alpha: 0.5 * p * (1 - out) });
      }
    }
    // how high the tower is, while it grows and when it stands
    if (growing) g.text(`${this.metres} m`, W / 2, SAFE.top + 96, 40, t >= arrive ? C.gold : '#ffffff', 'center', true, { glow: t >= arrive ? 0.5 : 0 });
    // what is said
    const say = (text, T, x, y, tx, ty) => { if (t > T[0] && t < T[1]) { const w = 26 * text.length + 44; speech(g, text, clamp(x, w / 2 + 12, W - w / 2 - 12), y, tx, ty, clamp((t - T[0]) / 0.22, 0, 1), clamp((T[1] - t) / 0.2, 0, 1)); } };
    const rx = cx + m * this.rap.x, head = fy - RAPUNZEL_H, wx = cx + m * Wt.x, wy = fy - Wt.u;
    say(this.line('hero'), F.hero, rx + m * 150, head - 96, rx + m * 30, head - 6);
    say(this.line('halt'), F.halt, wx + m * 40 + shake, wy - 150, wx - m * 10, wy - 60);
    say(this.word, F.spell, wx + m * 40, wy - 150, wx - m * 10, wy - 60);
    say(this.line('grow'), F.growSay, wx - m * 60 + shake, wy - 150, wx - m * 10, wy - 60);
    const fh = ground - P.u - FROG.h;      // (the frog's head)
    if (this.trick === 'frog' && P.form === 'frog' && !this.rescue) say('Ribbit?', [F.zap + 0.85, F.zap + 1.4], cx + m * (P.x - 130), fh - 96, cx + m * (P.x - 20), fh - 6);
    if (this.again && this.frogSat) speech(g, 'Ribbit!', clamp(cx + m * (P.x + 130), 120, W - 120), fh - 96, cx + m * (P.x + 20), fh - 6, 1, 1);
    if (this.spell === 'frog') say(this.line('still'), [arrive + FROG.still[0], arrive + FROG.still[1]], cx + m * (P.x + 150), fh - 96, cx + m * (P.x + 20), fh - 6);
    if (this.rescue === 'frog') say(this.line('oh'), [this.landT + FROG.oh[0], this.landT + FROG.oh[1]], rx + m * 150, head - 96, rx + m * 30, head - 6);
    // (the witch's spell `fairy`: the good fairy as she has him; and where it ends Rapunzel when she sees him asleep, his sneeze, the fairy's goodbye)
    const Fy = this.fay, fx = cx + m * Fy.x, fyy = ground - Fy.u - 170;
    if (this.spell === 'fairy') { const text = this.line('got'); say(text, [arrive + SLEEP.got[0], arrive + SLEEP.got[1]], fx + m * (13 * text.length + 78), fyy + 60, fx + m * 50, fyy + 70); }
    if (this.rescue === 'fairy') {
      const px = cx + m * P.x, py = fy - P.u - this.fig.h;
      say(this.line('oh'), [this.landT + SLEEP.oh[0], this.landT + SLEEP.oh[1]], rx + m * 150, head - 96, rx + m * 30, head - 6);
      say('A-CHOO!', [this.sneezeT + SLEEP.sneeze[0], this.sneezeT + SLEEP.sneeze[1]], px - m * 130, py - 90, px - m * 20, py - 4);
      if (Fy.on) say(this.line('bye'), [F.witch + SLEEP.bye[0], F.witch + SLEEP.bye[1]], fx + m * 40, Math.max(SAFE.top + 190, fyy - 90), fx + m * 20, fyy - 4);
    }
    // (the witch's spell `squirrel`: the squirrel beside its find; and where it ends Rapunzel when she sees the crown and
    // when she holds out her nut, the squirrel's answer and its goodbye)
    const Q = this.sq, qx = cx + m * Q.x, qh = ground - Q.u - ACORN.h;
    if (this.spell === 'squirrel') say(this.line('mine'), [F.zap + ACORN.mine[0], F.zap + ACORN.mine[1]], qx - m * 40, qh - 96, qx + m * 10, qh - 6);
    if (this.rescue === 'squirrel') {
      say(this.line('oh'), [this.landT + ACORN.oh[0], this.landT + ACORN.oh[1]], rx + m * 150, head - 96, rx + m * 30, head - 6);
      say(this.line('swap'), [this.landT + ACORN.swap[0], this.landT + ACORN.swap[1]], rx + m * 150, head - 96, rx + m * 30, head - 6);
      say(this.line('deal'), [this.landT + ACORN.deal[0], this.landT + ACORN.deal[1]], qx - m * 40, qh - 96, qx + m * 10, qh - 6);
      if (Q.on) say(this.line('bye'), [F.witch + ACORN.bye[0], F.witch + ACORN.bye[1]], qx - m * 40, qh - 96, qx + m * 10, qh - 6);
    }
    if (this.spell === 'son') {
      // (the witch's spell: it is the prince who calls, from the bubble on its way up)
      const bx = cx + m * P.x, by = ground - P.u - this.fig.h * 0.5;      // (under the bubble: the witch's lines are above)
      say(this.line('cry'), [F.grow + SON.cry[0], F.grow + SON.cry[1]], bx + m * 30, by + 200, bx + m * 20, by + 138);
    } else if (head > -260) say(this.line('call'), [F.grow + 0.5, this.cut], rx + m * 130, Math.max(180, head - 96), rx + m * 30, head - 6);
    if (this.rescue === 'son') {
      // (and where it ends, the son: to the bubble, and to his father before he is off)
      const S = this.son, sx = cx + m * S.x, sy = (S.behind ? fy : ground) - S.u - S.fig.h, pop = this.landT + SON.look + SON.up;
      say(this.line('got'), [pop + 0.1, pop + 1.2], sx - m * 150, Math.max(SAFE.top + 190, sy - 90), sx - m * 30, sy - 4);
      say(this.line('bye'), [F.witch + SON.bye[0], F.witch + SON.bye[1]], sx - m * 150, Math.max(SAFE.top + 190, sy - 90), sx - m * 30, sy - 4);
    }
    if (this.hint && t > 1.6 && t < this.cut - 0.4 && this.skipT == null) g.text('tap to skip', W / 2, H - 44 - SAFE.bottom, 14, '#ffffff', 'center', true, { alpha: 0.75 });
  }

  drawLawn(g) {
    const F = FINALE, t = this.lawnT, real = this.real, pl = real.player, cam = real.cam, m = this.m, f = this.fig2;
    real.draw(g);
    if (!this.popped) { g.layer('world'); this.drawFigure(g, f, cam.sx(m * f.x), cam.sy(f.y)); }
    g.layer('hud');
    // the board: which tower is next, and how high the witch has made it
    const B = F.board;
    if (t > B[0] && t < B[1] + 0.3) {
      const k = clamp((t - B[0]) / 0.4, 0, 1), out = clamp((t - B[1]) / 0.3, 0, 1), w = 432, h = 148;
      const y = Math.round((SAFE.top + 150 - 420 * (1 - easeOutBack(k, 1.0)) - 420 * out * out) / 4) * 4, x = (W - w) / 2;
      for (const rx of [x + 60, x + w - 68]) { g.rect(rx, 0, 8, y + 8, C.ropeDark); g.rect(rx, 0, 4, y + 8, C.rope); }
      drawPlankTag(g, x, y, w, h, { on: true });
      paint(g, `TOWER ${this.tower + 1}`, W / 2, y + 62, 40);
      paint(g, `now ${this.next} m high`, W / 2, y + 112, 18);
    }
    if (!this.popped && f.form === 'frog' && t > 0.85 && t < 1.6) { const sx = cam.sx(m * f.x), sy = cam.sy(f.y) - FROG.h; speech(g, 'Ribbit!', clamp(sx + m * 130, 120, W - 120), sy - 96, sx + m * 20, sy - 6, clamp((t - 0.85) / 0.22, 0, 1), clamp((1.6 - t) / 0.2, 0, 1)); }
    const ans = t - F.answer;
    if (ans > 0 && t < F.settle) {
      const px = cam.sx(pl.x), py = cam.sy(pl.y + pl.h), line = this.line('answer'), half = 13 * line.length + 34;
      speech(g, line, clamp(px + m * 150, half, W - half), py - 96, px + m * 30, py - 10, clamp(ans / 0.22, 0, 1), clamp((F.settle - t) / 0.2, 0, 1));
    }
  }
}
