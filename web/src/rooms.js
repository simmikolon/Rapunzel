import { W, H } from './config.js';
import { nightAlpha } from './altitude.js';
import { INSIDE } from './art/interior.js';
import { GREENHOUSE_LOOK } from './art/greenhouse.js';
import { KITCHEN_LOOK } from './art/kitchen.js';
import { POTIONS_LOOK, EYE, CIRCLE } from './art/potions.js';
import { OBSERVATORY_LOOK, SPHERE, DESK_CANDLE } from './art/observatory.js';
import { BATH_LOOK, BOILER_FIRE } from './art/bath.js';
import { PARLOUR_LOOK, STOVE_FIRE, TEA, PENDULUM, WHEEL, CUCKOO_DOOR } from './art/parlour.js';

// The witch's own rooms, above the belfry: the greenhouse, the bath, the
// kitchen, the parlour, the potion room and the observatory. Each is a floor of the tower like the
// four below (the painter, interior.js, takes its row from here; level.js
// ZONES_INSIDE says who lives in it), and each brings what makes a room
// another room: its own walkway and what stands on it and hangs over it,
// something at its windows, a life of its own in the air, its own thing on
// the chain where a chandelier hangs elsewhere, and its own spring where
// the bell is. Its art is `art[key]` (art/greenhouse.js and so on).
//
// A room's row:
//   key      what it goes by: level.js ZONES_INSIDE `room`, a stage's theme (stages.js `room`), `art[key]`
//   from     the height its floor begins at in the endless tower (level.js has the same bands)
//   tint, ambient, dim   the stone's tint and the room's dusk (interior.js FLOORS)
//   ivy      ivy comes in at its windows at any height
//   small    the small things beside its windows, by name (`sconce` and `herbs` are the tower's)
//   gallery  its walkway (interior.js GALLERIES): the sprite's name, what stands on it (`furniture`, with
//            `top`: how high each piece's top is over the boards, px) and what hangs high (`hung`)
//   pieces   how its big pieces are drawn, by name: (I, g, A, d, dx, dy, side, k, time) with I the painter,
//            A the room's art, d the piece (interior.js storeyOn) and (dx, dy) its top middle on the screen
//   smalls   the same for its small things
//   window   what dresses a window: (I, g, A, cx, sill, k, time, h) with `sill` the top of its sill on the
//            screen and h a hash of its own
//   life     what moves in its air: (I, g, A, cam, time, amount, camF), amount 0 to 1 as its floor fades in
//   lamp     what rides on the chain in a chandelier's place (`art[key].lamp`: two frames lit, one out):
//            the colour of its light
//   spring   the bell's place (`art[key].spring`: at rest, pressed): `sound` (an audio.js call), `spark`
//            (the colour of what flies up), `puff` (a cloud of it) and `feathers` (it loses some)
//   under    some of its ledges have `art[key].under` hanging under them (world.js)
//   (and `art[key].band`, if it has one, runs across the wall of every storey, high up: what hangs high hangs from it;
//   `art[key].cladding`, if it has one, covers the wall's stone: { side: [panels left of the window's column, drawn
//   mirrored on its right], mid: over a plain tile of the column, sill: the wall under a window's sill, arch: the
//   wall around its arch }. A room so clad is a light room: its art steps back toward its cladding, not the stone.)
const sway = (time, k, speed = 0.8, amp = 0.03) => Math.sin(time * speed + k) * amp;
const ARCH = 240;      // from a window's sill up to where its arch begins: a curtain's rod hangs there
const blit = (name) => (I, g, A, d, dx, dy) => g.blit(A[name], dx, dy);

const GREENHOUSE = {
  key: 'greenhouse', from: 55000, tint: '#c6e6c0', ambient: '#86a894', dim: 0.27, ivy: true,
  small: ['potBracket', 'jar', 'herbs', 'jar', 'potBracket', 'sconce'],
  gallery: { walk: 'walkway', smallAt: 208,
    furniture: [['bench', 4], ['lemon', 3], ['trellis', 4], ['barrel', 2], ['none', 1]], top: { bench: 160, lemon: 216, trellis: 232, barrel: 120 },
    hung: [['basket', 4], ['tools', 2], ['cage', 2], ['drying', 3], ['none', 2]] },
  pieces: {
    bench: blit('bench'), lemon: blit('lemon'), trellis: blit('trellis'), tools: blit('tools'), drying: blit('drying'),
    // the frog on the barrel's rim blinks, and now and then it croaks
    barrel(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.barrel, dx, dy);
      const u = (time * 0.19 + k * 0.37) % 1;
      g.blit(A.frog[u < 0.07 ? 2 : u > 0.5 && u < 0.53 ? 1 : 0], dx - 22, dy + 16);
    },
    basket(I, g, A, d, dx, dy, side, k, time) { g.blit(A.basket, dx, dy, { rot: sway(time, k) }); },
    // the bird in the cage's open door: it chirps, tail up
    cage(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.cage, dx, dy);
      g.blit(A.bird[(time * 1.1 + k * 0.29) % 1 < 0.14 ? 1 : 0], dx, dy + 96, d.look ? { flip: true } : undefined);
    },
  },
  smalls: {
    potBracket: (I, g, A, d, dx, dy) => g.blit(A.potBracket, dx, dy),
    // a glow-worm in a jar: its light breathes
    jar(I, g, A, d, dx, dy, k, time) {
      if (!d.lit) return g.blit(A.jar[1], dx, dy, { rot: sway(time, k, 0.7) });
      const fl = 0.7 + 0.3 * Math.sin(time * 1.9 + k * 1.3);
      g.halo(dx, dy + 36, 34, GREENHOUSE_LOOK.jarLight, 0.4 * fl, { glow: 0.4 });
      g.blit(A.jar[0], dx, dy, { rot: sway(time, k, 0.7), glow: 0.25 });
      I.glow(dx, dy + 36, 120, GREENHOUSE_LOOK.jarLight, 0.1 * fl);
    },
  },
  // glazing bars in every window, a flower box on most sills
  window(I, g, A, cx, sill, k, time, h) {
    g.blit(A.glazing, cx, sill);
    if (h % 100 < 70) g.blit(A.flowerBox, cx, sill);
  },
  // butterflies by day; when it is night outside, fireflies
  life(I, g, A, cam, time, amount, camF) {
    const night = nightAlpha(cam.y), span = H + 200;
    const at = (i, speed) => H + 100 - (((i * 311 + time * speed + camF * 0.7) % span) + span) % span + cam.oy;
    if (night < 0.95) {
      const set = I.art.tiles.butterflies;
      for (let i = 0; i < 4; i++) {
        const bx = W / 2 + Math.sin(time * (0.31 + i * 0.07) + i * 2.1) * (150 + i * 22) + cam.ox;
        g.blit(set[i % 3][Math.floor(time * 7 + i) % 2], bx, at(i, 9 + i * 2) + Math.sin(time * 1.7 + i) * 18, { alpha: 0.9 * amount * (1 - night), flip: Math.cos(time * (0.31 + i * 0.07) + i * 2.1) < 0 });
      }
    }
    if (night > 0.05) {
      for (let i = 0; i < 7; i++) {
        const a = Math.max(0, Math.sin(time * (1.1 + i * 0.13) + i * 1.7)) * amount * night;
        if (a < 0.03) continue;
        const fx = W / 2 + Math.sin(time * (0.23 + i * 0.05) + i * 2.6) * (110 + i * 22) + cam.ox, fy = at(i + 5, 5 + i) + Math.sin(time * 0.9 + i * 2) * 26;
        g.halo(fx, fy, 22, GREENHOUSE_LOOK.jarLight, 0.3 * a, { glow: 0.4 });
        g.blit(A.spark, fx, fy, { alpha: a, glow: 0.5 });
      }
    }
  },
  lamp: { light: GREENHOUSE_LOOK.jarLight },
  spring: { sound: 'spring', spark: '#f2dcb8', puff: true },
  under: true,
};

// Steam rising from (x, y): a few soft puffs that widen and fade.
function steam(g, x, y, time, k, n = 3) {
  for (let i = 0; i < n; i++) {
    const u = (time * 0.45 + i / n + k * 0.31) % 1, r = 8 + u * 12;
    g.puff(x + Math.sin(u * 5 + i * 2 + k) * 8 * u, y - u * 54, r, r, KITCHEN_LOOK.steam, 0.3 * Math.sin(u * Math.PI), { soft: true });
  }
}
// Where layer height `at` plus what has drifted by lies in a picture that wraps: for what floats up through a room.
const drift = (cam, camF, i, moved, span = H + 200) => H + 100 - (((i * 311 + moved + camF * 0.7) % span) + span) % span + cam.oy;

const KITCHEN = {
  key: 'kitchen', from: 85000, tint: '#ffe2c6', ambient: '#b0909c', dim: 0.32,
  small: ['spoons', 'garlic', 'herbs', 'sconce', 'spoons', 'sconce'],
  gallery: { walk: 'walkway', smallAt: 200,
    furniture: [['oven', 3], ['dresser', 3], ['stores', 3], ['baking', 3], ['none', 1]], top: { oven: 208, dresser: 232, stores: 144, baking: 128 },
    hung: [['pans', 4], ['strings', 3], ['plateRack', 3], ['none', 2]] },
  pieces: {
    dresser: blit('dresser'), stores: blit('stores'), pans: blit('pans'), strings: blit('strings'), plateRack: blit('plateRack'),
    // the fire in the oven's mouth, its light on the room, the kettle on the mantel steaming
    oven(I, g, A, d, dx, dy, side, k, time) {
      const fl = 0.8 + 0.2 * Math.sin(time * 10 + k * 1.9) * Math.sin(time * 2.7 + k);
      g.blit(A.oven, dx, dy);
      g.halo(dx, dy + 168, 60, KITCHEN_LOOK.fireLight, 0.5 * fl, { glow: 0.5 });
      g.blit(A.fire[Math.floor(time * 8 + k) % 2], dx, dy + 188, { glow: 0.4 });
      I.glow(dx, dy + 150, 280, KITCHEN_LOOK.fireLight, 0.2 * fl);
      steam(g, dx - 58, dy + 44, time, k);
    },
    // the table with the baking on it; now and then a mouse crosses under it
    baking(I, g, A, d, dx, dy, side, k, time) {
      const u = (time * 0.09 + k * 0.53) % 1, dir = d.look ? 1 : -1;
      if (u < 0.22) g.blit(A.mouse[Math.floor(time * 10) % 2], dx - dir * (70 - u / 0.22 * 140), dy + 128, dir < 0 ? { flip: true } : undefined);
      g.blit(A.table, dx, dy);
    },
  },
  smalls: { spoons: (I, g, A, d, dx, dy) => g.blit(A.spoons, dx, dy), garlic: (I, g, A, d, dx, dy, k, time) => g.blit(A.garlic, dx, dy, { rot: sway(time, k, 0.7) }) },
  // check curtains at every window; on some sills a pie, cooling
  window(I, g, A, cx, sill, k, time, h) {
    g.blit(A.curtains, cx, sill - ARCH);
    if (h % 100 < 45) { const x = cx + ((h >>> 8) % 2 ? 24 : -24); g.blit(A.pie, x, sill); steam(g, x, sill - 26, time, k, 2); }
  },
  // the room's haze: what the pots give off, drifting up
  life(I, g, A, cam, time, amount, camF) {
    for (let i = 0; i < 4; i++) g.puff(W / 2 + Math.sin(time * 0.25 + i * 2.3) * 60 + (i - 1.5) * 110 + cam.ox, drift(cam, camF, i, time * (26 + i * 5)), 36, 24, KITCHEN_LOOK.steam, 0.07 * amount, { soft: true });
  },
  lamp: { light: INSIDE.candleLight },
  spring: { sound: 'spring', spark: '#8cf08e' },
  under: true,
};

const POTIONS = {
  key: 'potions', from: 115000, tint: '#d4bcf0', ambient: '#7d70b8', dim: 0.4,
  small: ['flask', 'hourglass', 'herbs', 'flask', 'sconce', 'flask'],
  gallery: { walk: 'walkway', smallAt: 204,
    furniture: [['cauldron', 4], ['still', 3], ['shelves', 3], ['orb', 2], ['none', 1]], top: { cauldron: 184, still: 184, shelves: 232, orb: 160 },
    hung: [['croc', 3], ['slate', 3], ['dried', 3], ['niche', 1], ['none', 2]] },
  pieces: {
    // the brew glows and seethes: bubbles rise from it and are gone
    cauldron(I, g, A, d, dx, dy, side, k, time) {
      const fl = 0.75 + 0.25 * Math.sin(time * 3.1 + k) * Math.sin(time * 1.3 + k * 2);
      g.halo(dx, dy + 48, 90, POTIONS_LOOK.brewLight, 0.3 * fl, { glow: 0.5 });
      g.blit(A.cauldron, dx, dy);
      for (let i = 0; i < 3; i++) {
        const u = (time * (0.35 + i * 0.08) + i / 3 + k * 0.17) % 1;
        g.blit(A.bubble[i % 2], dx - 36 + i * 30 + Math.sin(u * 7 + i) * 6, dy + 40 - u * 70, { alpha: Math.min(1, (1 - u) * 2.5) * 0.9, glow: 0.3 });
      }
      I.glow(dx, dy + 60, 260, POTIONS_LOOK.brewLight, 0.16 * fl);
    },
    // the still's burner flickers under the retort
    still(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.still, dx, dy);
      g.halo(dx - 52, dy + 92, 24, INSIDE.torchLight, 0.3 + 0.1 * Math.sin(time * 9 + k), { glow: 0.4 });
    },
    // the eye in its jar looks at the prince
    shelves(I, g, A, d, dx, dy, side, k, time, world) {
      g.blit(A.shelves, dx, dy);
      const ex = dx + (EYE.x - 17) * 4, ey = dy + EYE.y * 4, pl = world && world.player;
      const lx = pl ? Math.max(-1, Math.min(1, Math.round((world.cam.sx(pl.x) - ex) / 130))) : 0, ly = pl ? Math.max(-1, Math.min(1, Math.round((world.cam.sy(pl.y + 60) - ey) / 220))) : 0;
      g.rect(ex + lx * 4, ey + ly * 4, 4, 4, '#000000');
    },
    orb(I, g, A, d, dx, dy, side, k, time) {
      const fl = 0.6 + 0.4 * Math.sin(time * 1.4 + k);
      g.halo(dx, dy + 28, 54, POTIONS_LOOK.orbLight, 0.35 * fl, { glow: 0.5 });
      g.blit(A.orb, dx, dy, { glow: 0.15 });
      I.glow(dx, dy + 28, 170, POTIONS_LOOK.orbLight, 0.12 * fl);
    },
    croc(I, g, A, d, dx, dy, side, k, time) { g.blit(A.croc, dx, dy, { rot: sway(time, k, 0.7, 0.04), flip: side > 0 }); },
    // the circle chalked on the slate comes alight now and then
    slate(I, g, A, d, dx, dy, side, k, time) {
      const a = Math.max(0, Math.sin(time * 0.7 + k * 1.9));
      if (a > 0.05) g.halo(dx + (CIRCLE.x - 15) * 4, dy + CIRCLE.y * 4, 64, POTIONS_LOOK.circleLight, 0.32 * a, { glow: 0.4 });
      g.blit(A.slate, dx, dy);
    },
    dried(I, g, A, d, dx, dy, side, k, time) { g.blit(A.dried, dx, dy, { rot: sway(time, k, 0.6, 0.012) }); },
  },
  smalls: {
    flask(I, g, A, d, dx, dy, k, time) {
      if (!d.lit) return g.blit(A.flask[1], dx, dy);
      const fl = 0.7 + 0.3 * Math.sin(time * 2.3 + k * 1.3);
      g.halo(dx, dy + 34, 30, POTIONS_LOOK.brewLight, 0.4 * fl, { glow: 0.4 });
      g.blit(A.flask[0], dx, dy, { glow: 0.25 });
      I.glow(dx, dy + 34, 110, POTIONS_LOOK.brewLight, 0.1 * fl);
    },
    hourglass: (I, g, A, d, dx, dy) => g.blit(A.hourglass, dx, dy),
  },
  // bottles on most sills, the light in their glass
  window(I, g, A, cx, sill, k, time, h) {
    if (h % 100 >= 75) return;
    g.halo(cx - 36, sill - 18, 26, POTIONS_LOOK.brewLight, 0.22, { glow: 0.3 }); g.halo(cx + 22, sill - 18, 26, POTIONS_LOOK.circleLight, 0.2, { glow: 0.3 });
    g.blit(A.sillBottles, cx, sill, (h >>> 8) % 2 ? { flip: true } : undefined);
  },
  // bubbles of the brew, loose in the room
  life(I, g, A, cam, time, amount, camF) {
    for (let i = 0; i < 6; i++) {
      const x = W / 2 + Math.sin(i * 12.9898) * 230 + Math.sin(time * (0.6 + i * 0.1) + i * 2) * 18 + cam.ox;
      g.blit(A.bubble[i % 2], x, drift(cam, camF, i, time * (16 + i * 4)), { alpha: (0.3 + 0.2 * Math.sin(time * 1.3 + i * 2.2)) * amount });
    }
  },
  lamp: { light: POTIONS_LOOK.brewLight },
  spring: { sound: 'spring', spark: POTIONS_LOOK.brewLight },
  under: true,
};

const OBSERVATORY = {
  key: 'observatory', from: 130000, tint: '#bcc8ff', ambient: '#6f7cc8', dim: 0.4,
  small: ['starLamp', 'charts', 'starLamp', 'hourglass', 'sconce', 'starLamp'],
  gallery: { walk: 'walkway', smallAt: 204,
    furniture: [['telescope', 4], ['armillary', 3], ['globe', 3], ['desk', 3], ['none', 1]], top: { telescope: 200, armillary: 192, globe: 168, desk: 144 },
    hung: [['starChart', 3], ['mobile', 3], ['phases', 2], ['astrolabe', 2], ['none', 2]] },
  pieces: {
    globe: blit('globe'), phases: blit('phases'),
    telescope(I, g, A, d, dx, dy, side) { g.blit(A.telescope, dx, dy, side > 0 ? { flip: true } : undefined); },      // it looks out of the window
    // a planet goes round the sphere on its level hoop: behind it, then before it
    armillary(I, g, A, d, dx, dy, side, k, time) {
      const a = time * 0.7 + k, px = Math.round((dx + (SPHERE.x - 15 + Math.cos(a) * SPHERE.rx) * 4) / 4) * 4, py = Math.round((dy + (SPHERE.y + Math.sin(a) * SPHERE.ry) * 4) / 4) * 4;
      if (Math.sin(a) < 0) g.blit(A.planet, px, py);
      g.blit(A.armillary, dx, dy);
      if (Math.sin(a) >= 0) g.blit(A.planet, px, py);
    },
    // the candle on the desk
    desk(I, g, A, d, dx, dy, side, k, time) {
      const fl = 0.85 + 0.15 * Math.sin(time * 10 + k * 2.3) * Math.sin(time * 2.9 + k), cx = dx + (DESK_CANDLE.x - 18) * 4, cy = dy + DESK_CANDLE.y * 4;
      g.halo(cx, cy, 36, INSIDE.candleLight, 0.42 * fl, { glow: 0.4 });
      g.blit(A.desk, dx, dy);
      I.glow(cx, cy, 150, INSIDE.candleLight, 0.12 * fl);
    },
    starChart(I, g, A, d, dx, dy, side, k, time) { g.blit(A.starChart, dx, dy, { rot: sway(time, k, 0.6, 0.012) }); },
    mobile(I, g, A, d, dx, dy, side, k, time) { g.blit(A.mobile, dx, dy, { rot: sway(time, k, 0.5, 0.06) }); },
    astrolabe(I, g, A, d, dx, dy, side, k, time) { g.blit(A.astrolabe, dx, dy, { rot: sway(time, k, 0.9, 0.04) }); },
  },
  smalls: {
    // a pierced lantern: the light in its stars
    starLamp(I, g, A, d, dx, dy, k, time) {
      if (!d.lit || I.darkAt(d.ly) > 0.5) return g.blit(A.starLamp[1], dx, dy);
      const fl = 0.8 + 0.2 * Math.sin(time * 2.1 + k * 1.7);
      g.halo(dx, dy + 32, 34, OBSERVATORY_LOOK.lampLight, 0.4 * fl, { glow: 0.4 });
      g.blit(A.starLamp[0], dx, dy, { glow: 0.25 });
      I.glow(dx, dy + 32, 120, OBSERVATORY_LOOK.lampLight, 0.1 * fl);
    },
    charts: (I, g, A, d, dx, dy) => g.blit(A.charts, dx, dy),
  },
  // a pelmet of stars over every window; on some sills a spyglass
  window(I, g, A, cx, sill, k, time, h) {
    g.blit(A.pelmet, cx, sill - ARCH);
    if (h % 100 < 55) g.blit(A.spyglass, cx + ((h >>> 8) % 2 ? 14 : -14), sill, (h >>> 8) % 2 ? undefined : { flip: true });
  },
  // motes of starlight in the air
  life(I, g, A, cam, time, amount, camF) {
    for (let i = 0; i < 9; i++) {
      const a = Math.max(0, Math.sin(time * (0.9 + i * 0.17) + i * 2.1)) * amount;
      if (a > 0.03) g.blit(A.mote, W / 2 + Math.sin(i * 12.9898) * 250 + Math.sin(time * 0.1 + i) * 14 + cam.ox, drift(cam, camF, i, time * 3), { alpha: a * 0.9, glow: 0.5 });
    }
  },
  lamp: { light: OBSERVATORY_LOOK.starLight },
  spring: { sound: 'bell', spark: '#fff1c4' },
  under: true,
};

// The bath: one of the two light rooms (its wall is tiled, art/bath.js `cladding`), so its dusk is slight.
const BATH = {
  key: 'bath', from: 70000, tint: '#e6f2f4', ambient: '#a9c6d2', dim: 0.15,
  small: ['sponge', 'soap', 'sconce', 'sponge', 'herbs', 'soap'],
  gallery: { walk: 'walkway', smallAt: 204,
    furniture: [['tub', 4], ['washstand', 3], ['boiler', 3], ['screen', 3], ['none', 1]], top: { tub: 144, washstand: 192, boiler: 208, screen: 216 },
    hung: [['towelRail', 3], ['brushes', 3], ['salts', 3], ['mirror', 2], ['none', 2]] },
  pieces: {
    washstand: blit('washstand'), screen: blit('screen'), towelRail: blit('towelRail'), brushes: blit('brushes'), salts: blit('salts'),
    // the duck rides the foam, the tap drips into it, the bath steams
    tub(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.tub, dx, dy);
      g.blit(A.duckling, dx - 20 + Math.sin(time * 0.5 + k) * 14, dy + 24 + Math.round(Math.sin(time * 2.1 + k)) * 4, Math.cos(time * 0.5 + k) < 0 ? { flip: true } : undefined);
      const u = (time * 0.7 + k * 0.31) % 1;
      if (u < 0.5) g.blit(A.drop, dx + 56, dy + 32 + Math.round(u * 5) * 4);
      steam(g, dx - 6, dy + 14, time, k);
    },
    // the fire behind the boiler's door, and what it lets off
    boiler(I, g, A, d, dx, dy, side, k, time) {
      const fl = 0.8 + 0.2 * Math.sin(time * 9 + k * 1.7) * Math.sin(time * 2.3 + k), fx = dx + (BOILER_FIRE.x - 14) * 4, fy = dy + BOILER_FIRE.y * 4;
      g.blit(A.boiler, dx, dy);
      g.halo(fx, fy, 40, BATH_LOOK.fireLight, 0.45 * fl, { glow: 0.5 });
      I.glow(fx, fy, 200, BATH_LOOK.fireLight, 0.14 * fl);
      steam(g, dx + 46, dy + 108, time, k + 3, 2);
    },
  },
  smalls: { sponge: (I, g, A, d, dx, dy, k, time) => g.blit(A.sponge, dx, dy, { rot: sway(time, k, 0.7) }), soap: (I, g, A, d, dx, dy) => g.blit(A.soap, dx, dy) },
  // a half curtain of lace in every window
  window(I, g, A, cx, sill) { g.blit(A.lace, cx, sill); },
  // drops from the pipes above, and the room's steam
  life(I, g, A, cam, time, amount, camF) {
    for (let i = 0; i < 4; i++) {
      const u = (time * (0.5 + i * 0.07) + i * 0.37) % 1;
      if (u < 0.6) g.blit(A.drop, W / 2 + Math.sin(i * 12.9898 + Math.floor(time * (0.5 + i * 0.07) + i * 0.37) * 7.1) * 240 + cam.ox, Math.round(u / 0.6 * H / 4) * 4 + cam.oy, { alpha: 0.8 * amount });
    }
    for (let i = 0; i < 3; i++) g.puff(W / 2 + Math.sin(time * 0.2 + i * 2.3) * 70 + (i - 1) * 150 + cam.ox, drift(cam, camF, i, time * (22 + i * 5)), 40, 26, BATH_LOOK.steam, 0.1 * amount, { soft: true });
  },
  lamp: { light: BATH_LOOK.lampLight },
  spring: { sound: 'spring', spark: BATH_LOOK.water },
  under: true,
};

// The parlour: the other light room (its wall is panelled, art/parlour.js `cladding`), warm where the bath is cool.
const PARLOUR = {
  key: 'parlour', from: 100000, tint: '#ffe6cc', ambient: '#c8a48a', dim: 0.2,
  small: ['plate', 'silhouette', 'sconce', 'keys', 'plate', 'sconce'],
  gallery: { walk: 'walkway', smallAt: 204,
    furniture: [['stove', 3], ['armchair', 4], ['longcase', 3], ['spinning', 3], ['none', 1]], top: { stove: 224, armchair: 168, longcase: 240, spinning: 160 },
    hung: [['cuckooClock', 3], ['sampler', 2], ['lute', 2], ['pictures', 3], ['tapestry', 1], ['mirror', 1], ['none', 2]] },
  pieces: {
    sampler: blit('sampler'),
    // the fire behind the stove's door
    stove(I, g, A, d, dx, dy, side, k, time) {
      const fl = 0.8 + 0.2 * Math.sin(time * 9 + k * 1.7) * Math.sin(time * 2.3 + k), fx = dx + (STOVE_FIRE.x - 18) * 4, fy = dy + STOVE_FIRE.y * 4;
      g.blit(A.stove, dx, dy);
      g.halo(fx, fy, 44, PARLOUR_LOOK.fireLight, 0.45 * fl, { glow: 0.5 });
      I.glow(fx, fy, 220, PARLOUR_LOOK.fireLight, 0.15 * fl);
    },
    // the tea beside the chair is still hot, and the candle by it burns
    armchair(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.armchair, dx, dy);
      steam(g, dx + (TEA.x - 20) * 4, dy + TEA.y * 4, time, k, 2);
      g.halo(dx + 74, dy + 54, 26, INSIDE.candleLight, 0.35 + 0.08 * Math.sin(time * 9 + k), { glow: 0.4 });
    },
    // the pendulum behind the long case clock's glass
    longcase(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.clock, dx, dy);
      g.blit(A.pendulum, dx + (PENDULUM.x - 11) * 4, dy + PENDULUM.y * 4, { rot: Math.sin(time * 2.6 + k) * 0.14 });
    },
    // the wheel turns by itself, between its uprights
    spinning(I, g, A, d, dx, dy, side, k, time) {
      const flip = side > 0;
      g.blit(A.wheel, dx + (flip ? -1 : 1) * (WHEEL.x - 19) * 4, dy + WHEEL.y * 4, { rot: time * 1.3 * (flip ? -1 : 1) });
      g.blit(A.spinning, dx, dy, flip ? { flip: true } : undefined);
    },
    // every so often the cuckoo comes out of its door, and nods
    cuckooClock(I, g, A, d, dx, dy, side, k, time) {
      g.blit(A.cuckooClock, dx, dy);
      const u = (time * 0.12 + k * 0.37) % 1;
      if (u < 0.14) g.blit(A.cuckoo, dx + (CUCKOO_DOOR.x - 11) * 4, dy + (CUCKOO_DOOR.y + 1) * 4 + (Math.floor(u * 60) % 2) * 4);
    },
    lute(I, g, A, d, dx, dy, side, k, time) { g.blit(A.lute, dx, dy, { rot: sway(time, k, 0.6, 0.02) }); },
  },
  smalls: { plate: (I, g, A, d, dx, dy) => g.blit(A.plate, dx, dy), silhouette: (I, g, A, d, dx, dy) => g.blit(A.silhouette, dx, dy) },
  // curtains to the sill at every window; on some sills a plant in a pot
  window(I, g, A, cx, sill, k, time, h) {
    g.blit(A.drapes, cx, sill - ARCH);
    if (h % 100 < 55) g.blit(A.plant, cx + ((h >>> 8) % 2 ? 20 : -20), sill);
  },
  // dust in the light
  life(I, g, A, cam, time, amount, camF) {
    for (let i = 0; i < 9; i++) {
      const a = (0.25 + 0.25 * Math.sin(time * (0.7 + i * 0.11) + i * 2.1)) * amount;
      g.rect(Math.round((W / 2 + Math.sin(i * 12.9898) * 230 + Math.sin(time * 0.3 + i) * 20 + cam.ox) / 4) * 4, Math.round(drift(cam, camF, i, -time * (5 + i)) / 4) * 4, 4, 4, PARLOUR_LOOK.mote, a);
    }
  },
  lamp: { light: INSIDE.candleLight },
  spring: { sound: 'spring', spark: '#8fb4f0', feathers: true },
  under: true,
};

export const ROOMS = [GREENHOUSE, BATH, KITCHEN, PARLOUR, POTIONS, OBSERVATORY];
export const ROOM = Object.fromEntries(ROOMS.map((r) => [r.key, r]));
// Every room's pieces and small things in one table each, by name: { room, draw }. A name is one room's, and none
// of the tower's own (interior.js drawPiece and drawSmall know those: a room may list them in its gallery, as the
// potion room hangs the tower's niches, but a piece of its own by such a name would never be drawn: the parlour's
// long case clock is `longcase` because the belfry has a `clock`).
export const ROOM_PIECES = {}, ROOM_SMALLS = {};
for (const r of ROOMS) {
  for (const [table, own] of [[ROOM_PIECES, r.pieces], [ROOM_SMALLS, r.smalls]]) {
    for (const [name, draw] of Object.entries(own)) {
      if (table[name]) throw new Error(`rooms.js: ${name} is in ${table[name].room} and in ${r.key}`);
      table[name] = { room: r.key, draw };
    }
  }
}
