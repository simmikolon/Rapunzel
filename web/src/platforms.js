import { WILLOW, swingWillow } from './willow.js';
import { W, JUMP_VY, WEAK_JUMP_VY, SPRING_VY, CAMERA_START_Y, PARALLAX_TOWER } from './config.js';

// Platform kinds. Collision rects are relative to the platform center.
// - branchL / branchR: grows from the left / right trunk. Dry ones crumble
//   after one bounce (the original "breakable" flag).
// - ribbon: a bow tied to Rapunzel's braid; it sways with the hair. The
//   braid is part of the slower tower layer, so a ribbon stores its height
//   in layer coordinates (`ly`) and its position in the prince's plane
//   (`y`) is derived from the camera every frame, like the original did by
//   converting node positions to scene space on contact.
// - bow: a big ribbon bow that works as a spring (also on the braid).
// - swing: a plank hung on ropes between the trees: landable on top and
//   solid from below (the original "bottomCollidable" flag -> bonk).
export const KIND = {
  // Branches are anchored at their root on the trunk (|x| = 284) and reach
  // inward. Their box comes from the length class (BRANCH_LEN) times a
  // small scale (0.88 .. 1.12 for normal and long ones); `w` is the normal.
  branchL: { w: 178, cx: -195, root: -284, dir: 1, surface: 0, bounce: JUMP_VY, trunk: 'L' },
  branchR: { w: 178, cx: 195, root: 284, dir: -1, surface: 0, bounce: JUMP_VY, trunk: 'R' },
  // A bough (spells.js, the son's flight): a thick limb heavy with leaves out of a trunk, which is in his way. On
  // top of it one stands as on a branch, and its leaves give: a low hop (`bounce`); from below it is wood that
  // nothing goes through (world.js meetBough: `thickness` of it, and with thorns under it, `thorny`, so much more).
  // Its box is from its tip to beyond the picture's edge on its tree's side (`beyond` past the trunk's inner
  // edge): nobody gets past it before the trunk, nor round the picture's edge. Its lengths are BOUGH_LEN.
  boughL:  { w: 184, cx: -192, root: -284, dir: 1, surface: 0, bounce: 760, trunk: 'L', bough: true, thickness: 46, thorns: 20, beyond: 160 },
  boughR:  { w: 184, cx: 192, root: 284, dir: -1, surface: 0, bounce: 760, trunk: 'R', bough: true, thickness: 46, thorns: 20, beyond: 160 },
  ribbon:  { w: 104, cx: 0, surface: 0, bounce: JUMP_VY, onBraid: true, layer: PARALLAX_TOWER },
  // Balconies on the tower itself (windows zone): on the tower layer like
  // the ribbons, at the wall's left or right edge (x = -210 / +210). The
  // dilapidated variant is fragile under the dry rules.
  balcony: { w: 160, cx: 0, surface: 0, bounce: JUMP_VY, layer: PARALLAX_TOWER, balcony: true },
  bow:     { w: 124, cx: 0, surface: 0, bounce: SPRING_VY, onBraid: true, layer: PARALLAX_TOWER },
  swing:   { w: 224, cx: 0, surface: 0, bounce: JUMP_VY, solidBelow: true, thickness: 32 },
  // Clouds (above the trees): in the prince's plane, free x in three lanes,
  // box by size (CLOUD_SIZE); `cloud` names the behaviour (thick | wispy |
  // drift | storm). Wispy clouds use the dry flag: weak bounce, gone after one.
  cloud:   { w: 180, cx: 0, surface: 0, bounce: JUMP_VY, cloud: true },
  // the good fairy's cushion (the witch's spell `fairy`, spells.js Catch, which moves it and draws it): she flies under the
  // sleeping prince with it, and he comes down on it as on anything else
  cushion: { w: 208, cx: 0, surface: 0, bounce: JUMP_VY, cushion: true },
  // A toadstool on a trunk (figures.js): as high as a bounce and a half, and it throws him across to the other tree
  // (world.js onPlayerJump, TOSS). Nothing of a branch's (no `root`): its box is its cap's.
  toadL:   { w: 148, cx: -210, surface: 0, bounce: 2050, toad: 1 },
  toadR:   { w: 148, cx: 210, surface: 0, bounce: 2050, toad: -1 },
  // A willow rod (willow.js): a branch's box, and it gives: it bends under him and whips him up and across, the
  // further out he lands the higher (`bounce` is what it gives at the least, by the trunk).
  willowL: { w: 178, cx: -195, root: -284, dir: 1, surface: 0, bounce: JUMP_VY, trunk: 'L', willow: true },
  willowR: { w: 178, cx: 195, root: 284, dir: -1, surface: 0, bounce: JUMP_VY, trunk: 'R', willow: true },
  // Sky lanterns (sunset and night): hover with a slow bob and sway around
  // the row's height; the surface is the top of the paper. Never fragile.
  skyLantern: { w: 136, cx: 0, surface: 0, bounce: JUMP_VY, lantern: true },
  // A stork crossing the screen once: its back is a 150 px perch. Never part
  // of the row structure, so never the only way up; gone past the far edge.
  stork: { w: 150, cx: 0, surface: 0, bounce: JUMP_VY, stork: true },
  // Inside the tower (places.js). A chandelier and the bell ride on the
  // chain down the middle of the shaft as ribbons and bows ride on the
  // braid, but in the prince's plane: the chain sways, they sway with it.
  // The bell is the inside's spring. A gallery is a wooden landing in front
  // of a door in a pillar (x = -204 / +204), also in his plane.
  chandelier: { w: 112, cx: 0, surface: 0, bounce: JUMP_VY, onChain: true },
  bell:    { w: 104, cx: 0, surface: 0, bounce: SPRING_VY, onChain: true },
  // In the library the spring is a great chained book instead of the bell.
  tome:    { w: 104, cx: 0, surface: 0, bounce: SPRING_VY, onChain: true },
  gallery: { w: 160, cx: 0, surface: 0, bounce: JUMP_VY, gallery: true },
  // A gate between the outside and the inside of the tower: a stone landing
  // under a door in the tower's wall (x = -134 / +134), on the tower layer in
  // both places. Landing on it leads through (World.enterGate), once.
  gate:    { w: 180, cx: 0, surface: 0, bounce: JUMP_VY, layer: PARALLAX_TOWER, gate: true },
  // Rapunzel's balcony at a tower's top (stages.js `top`): in the middle of
  // the wall under the roof, on the tower layer; the tower's top draws it
  // (background.js drawTowerTop, art/finale.js). Landing on it is the tower
  // climbed (World.reachTop).
  bower:   { w: 264, cx: 0, surface: 0, bounce: JUMP_VY, layer: PARALLAX_TOWER, bower: true },
  // One tread of a flight of stone stairs built out from a pillar (the
  // generator builds the flight; the lowest tread carries `flight` and is
  // the one the masonry is drawn for, the top one `door`: the pillar has a
  // door there).
  step:    { w: 64, cx: 0, surface: 0, bounce: JUMP_VY, step: true },
  // The treasury (vault.js): a chest to bounce on, which opens the first
  // time and throws its suns out, and the room's floor from pillar to pillar.
  chest:   { w: 96, cx: 0, surface: 0, bounce: JUMP_VY, chest: true },
  vaultFloor: { w: 2400, cx: 0, surface: 0, bounce: JUMP_VY, floor: true },
  // The chimney (chimney.js), Lord Springalot's room: a ledge of brick out
  // of a wall of the shaft, a kettle on the pot chain down its middle, and
  // an iron damper out of a wall, which is a ceiling from below.
  flue:    { w: 104, cx: 0, surface: 0, bounce: JUMP_VY },
  kettle:  { w: 84, cx: 0, surface: 0, bounce: JUMP_VY, onChain: true },
  damper:  { w: 168, cx: 0, surface: 0, bounce: JUMP_VY, solidBelow: true, thickness: 24 },
  ground:  { w: 2400, cx: 0, surface: 0, bounce: JUMP_VY, ground: true },
};
export const GALLERY_X = 204;
export const GATE_X = 134;

// Branch length classes: the box width (the sprite is 22 px longer: 11 px
// of root inside the trunk, 11 px of leaves past the tip) and the sprite
// length in art px. The prince's 40 px body must overlap the box, so the
// landing window is the box plus 40 px.
export const BRANCH_LEN = {
  stub:   { box: 58,  art: 20 },
  short:  { box: 106, art: 32 },
  normal: { box: 178, art: 50 },
  long:   { box: 282, art: 76 },
};

// A bough's lengths (art/trees.js drawBough): how far it reaches out of its trunk (px), and that in art px.
export const BOUGH_LEN = [{ box: 88, art: 22 }, { box: 136, art: 34 }, { box: 184, art: 46 }, { box: 232, art: 58 }, { box: 280, art: 70 }];

// Cloud sizes: box width in px (the sprite is the box; a cloud is soft to
// its edge) and the sprite size in art px.
export const CLOUD_SIZE = {
  small:  { box: 150, art: [38, 15] },
  normal: { box: 225, art: [56, 17] },
  wide:   { box: 325, art: [81, 20] },
};

// After the braid is cut, the pieces below the cut and the ribbons and
// bows on them fall together: the distance fallen after t seconds (half
// gravity, the hair drags) and a little sideways swing.
export const fallDist = (t) => 525 * t * t;
export const fallSwing = (t) => Math.sin(t * 3.2) * 26 * Math.min(1, t * 1.5);

let nextId = 1;

export class Platform {
  constructor(kind, y, opts = {}) {
    this.id = nextId++;
    this.kind = kind;
    this.def = KIND[kind];
    this.len = opts.len || 'normal';      // branches: length class (BRANCH_LEN)
    this.lenScale = opts.lenScale || 1;   // branches: small scale on top of the class
    this.variant = opts.variant || 0;     // branches: which drawing of the class
    this.style = opts.style || 0;         // branches: tree style (zone look)
    this.tint = opts.tint || null;        // branches: slight bark tint
    this.side = opts.side || 'L';         // balconies: which edge of the wall; galleries: which pillar
    this.size = opts.size || 'normal';    // clouds: size class (CLOUD_SIZE)
    this.cloud = opts.cloud || null;      // clouds: behaviour (thick | wispy | drift | storm)
    this.drift = opts.drift || null;      // drifting clouds: { amp, omega, phase } patrol around baseX
    this.bob = opts.bob || null;          // lanterns: { x, y }: how far one swings to and fro and up and down (figures.js; null: a sky lantern's little)
    this.vx = opts.vx || 0;               // sideways speed (storks fly, drifting clouds patrol)
    this.phase = opts.phase || 0;         // clouds: breathing phase
    this.reach = opts.reach || 0;         // boughs: which length (BOUGH_LEN)
    this.thorny = !!opts.thorny;          // boughs: a bramble under it, which pricks from below
    const bough = this.def.bough ? BOUGH_LEN[this.reach].box : 0;
    this.boxW = bough ? bough + this.def.beyond : (this.def.root != null ? BRANCH_LEN[this.len].box : this.def.cloud ? CLOUD_SIZE[this.size].box : this.def.w) * this.lenScale;
    this.baseX = opts.x != null ? opts.x : bough ? this.def.root + this.def.dir * (bough - this.def.beyond) / 2 : (this.def.root != null ? this.def.root + this.def.dir * this.boxW / 2 : this.def.cx);
    this.x = this.baseX;              // current center x (ribbons sway)
    this.layer = this.def.layer || 1; // parallax factor of the layer it belongs to
    this.ly = opts.ly != null ? opts.ly : y;   // height in layer coordinates
    this.y = y;                       // surface height in the prince's plane
    this.baseY = y;                   // rest height (lanterns bob around it)
    this.dry = !!opts.dry;            // breakable
    this.sway = opts.sway || 0;       // horizontal sway amplitude (ribbons)
    this.swayPhase = opts.swayPhase || 0;
    this.state = 'normal';            // normal | jumpedOn | bottomHit | breaking | falling | gone
    this.t = 0;                       // time in state
    this.alive = true;
    this.used = false;                // dry branches: bounced on once
    this.squash = 0;                  // visual squash 0..1
    this.wobble = 0;
    this.rungAt = -10;                // the bell: when it was last landed on (world time)
    this.unlit = !!opts.unlit;        // a chandelier where the lights are out: dark until he lands on it
    this.gold = opts.gold || null;    // a gate: 'in' is a golden door into the treasury, 'out' the one out of it
    this.chimney = !!opts.chimney;    // such a door, but the room behind it is the chimney (chimney.js): a fireplace in, a soot door out
    this.opened = false;              // a chest: landed on once, its suns are out
    this.openedAt = -10;              // and when (world time)
    this.prevX = this.x;
    this.bend = 0; this.bendV = 0;    // a willow rod: how far down its tip is (px) and how fast it goes (willow.js)
    this.rider = null;                // ... who is on it,
    this.flungAt = -10;               // and when it last threw somebody, and its robin (world time)
  }
  // A branch that is a willow rod from now on (level.js bendWillow): the same box at the same height.
  toWillow() { this.kind = this.kind === 'branchL' ? 'willowL' : 'willowR'; this.def = KIND[this.kind]; return this; }
  // Where on it the golden line's middle lies (flow.js `momentum`): on its own, but on a willow rod near the tip.
  get sweet() { return this.def.willow ? this.def.root + this.def.dir * WILLOW.gold * this.boxW : this.x; }

  // Height in the prince's plane of a point at layer height `ly` on a layer
  // with parallax factor `f` while the view bottom is at `camY`.
  static layerToWorld(ly, f, camY) { return ly + (camY - CAMERA_START_Y) * (1 - f); }
  static worldToLayer(y, f, camY) { return y - (camY - CAMERA_START_Y) * (1 - f); }
  static layerFactor(kind) { return KIND[kind].layer || 1; }

  get w() { return this.boxW; }
  get left() { return this.x - this.boxW / 2; }
  get right() { return this.x + this.boxW / 2; }
  get bounceVy() { return this.dry ? WEAK_JUMP_VY : this.def.bounce; }
  get solidBelow() { return !!this.def.solidBelow; }
  get bottom() { return this.y - (this.def.thickness || 0) - (this.thorny ? this.def.thorns : 0); }
  get tip() { return this.def.root + this.def.dir * BOUGH_LEN[this.reach].box; }      // a bough's free end

  // Called by the world each frame. `braidX(ly)` gives the hair's sway offset
  // (inside the tower: the chain's, at a plain height).
  update(dt, time, braidX, cam) {
    this.t += dt;
    if (this.layer < 1) this.y = Platform.layerToWorld(this.ly, this.layer, cam.y);
    if (this.def.onBraid || this.def.onChain) this.x = this.baseX + braidX(this.ly) + this.sway * Math.sin(time * 1.3 + this.swayPhase);
    if (this.state === 'falling') {
      // on a cut piece of the braid: rides it down (background.js draws the piece the same way)
      this.y -= fallDist(this.t); this.x += fallSwing(this.t);
      this.wobble = Math.sin(this.t * 7) * 40 * Math.min(1, this.t * 2);
      if (this.y < cam.y - 400) { this.state = 'gone'; this.alive = false; }
      return;
    }
    if (this.def.stork) {
      this.x += this.vx * dt;
      this.y = this.baseY + 8 * Math.sin(time * 7 + this.phase);
      if (Math.abs(this.x) > W / 2 + 220) this.alive = false;
    }
    if (this.def.lantern) {
      const B = this.bob;
      this.y = this.baseY + (B ? B.y : 20) * Math.sin(time * 1.05 + this.phase);
      this.x = this.baseX + (B ? B.x : 12) * Math.sin(time * 0.7 + this.phase);
      if (B) this.vx = B.x * 0.7 * Math.cos(time * 0.7 + this.phase);
    }
    if (this.drift && this.state !== 'breaking') {
      // a drifting cloud patrols its lane: slow, smooth, always fully on screen
      const { amp, omega, phase } = this.drift;
      this.x = this.baseX + amp * Math.sin(time * omega + phase);
      this.vx = amp * omega * Math.cos(time * omega + phase);
    }
    if (this.def.willow) swingWillow(this, dt);
    if (this.state === 'jumpedOn') {
      this.squash = Math.max(0, 1 - this.t / 0.18);
      if (this.t > 0.18) { this.state = this.used && this.dry ? 'breaking' : 'normal'; this.t = 0; }
    } else if (this.state === 'bottomHit') {
      this.wobble = Math.sin(this.t * 40) * Math.max(0, 1 - this.t / 0.3) * 4;
      if (this.t > 0.3) { this.state = 'normal'; this.t = 0; this.wobble = 0; }
    } else if (this.state === 'breaking') {
      if (this.def.cloud) {
        // a wispy cloud dissolves where it is
        if (this.t > 0.5) { this.state = 'gone'; this.alive = false; }
      } else {
        // falls away, spinning slightly
        this.y -= 400 * this.t * dt * 4;
        this.wobble = this.t * 25;
        if (this.t > 0.6) { this.state = 'gone'; this.alive = false; }
      }
    }
  }

  // The braid was cut above this ribbon: it goes down with the hair.
  fallAway() {
    if (this.state === 'falling' || this.state === 'gone') return;
    this.state = 'falling'; this.t = 0;
  }

  // The player bounced on it.
  jumpedOn() {
    if (this.state === 'breaking' || this.state === 'falling' || this.state === 'gone') return false;
    this.state = 'jumpedOn';
    this.t = 0;
    if (this.dry) this.used = true;
    return true;
  }

  hitFromBelow() {
    if (this.state === 'normal') { this.state = 'bottomHit'; this.t = 0; }
  }

  get landable() { return this.alive && this.state !== 'breaking' && this.state !== 'falling' && this.state !== 'gone'; }
}
