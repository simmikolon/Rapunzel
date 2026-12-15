// Altitude-keyed amounts shared by the background and the atmosphere
// (100 px = 1 m). Zone bands: forest floor 0, deep forest 120 m, windows
// 250 m, above the trees 400 m, then sunset and night.
//
// These bands are the tower as a height says it: a tower's stage is built
// by them (stages.js), and so is whatever has no scene. The endless tower
// has one (journey.js): there a height is a wood with a look of its own,
// and every amount here is read through it (`setScene`; a world sets its
// own before it steps and before it draws, world.js). `sceneY` is the
// height of old for what is keyed to the bands elsewhere (the sky's and the
// light's colours, the wall's recipes), `treeline()` where the trees end.
import { invLerp, smoothstep } from './util.js';

let scene = null;
export function setScene(s) { scene = s || null; }
export const sceneY = (y) => (scene ? scene.y(y) : y);
const via = (key, f) => (y) => (scene ? scene.num(key, f, y) : f(y));

const forest0 = (y) => 1 - smoothstep(invLerp(27000, 40000, y));
const cloud0 = (y) => smoothstep(invLerp(34000, 42000, y)) * (1 - 0.5 * smoothstep(invLerp(66000, 70000, y)));
// (the night by the height itself, whatever the scene: the towers' chart, title.js)
export const nightAlpha0 = (y) => smoothstep(invLerp(66000, 70000, y));
export const forestAlpha = via('forest', forest0);
export const cloudAlpha = via('cloud', cloud0);
export const nightAlpha = via('night', nightAlpha0);
// Deep forest atmosphere (fog, leaves, boughs, dapple): rises into the band
// and thins out toward the windows. By the height it is one amount; a wood
// of the endless tower says each by itself: the canopy's shade (dapple on
// the wall, boughs with birds, owls, the dark that lights the wall's
// lanterns), the mist, the falling leaves and the strings of lights.
const deep0 = (y) => smoothstep(invLerp(7000, 13000, y)) * (1 - smoothstep(invLerp(22000, 29000, y)));
export const deepForestAmount = via('canopy', deep0);
export const fogAmount = via('fog', deep0);
export const leafAmount = via('leaves', deep0);
export const lightsAmount = via('lights', deep0);
// How much is on the trees' trunks (moss, fungus, burls, the vines that climb them, the lianas that hang from them):
// all of it by the height of old; a wood of the endless tower's journey says less (journey.js `dress`: bare trunks
// first, the forest dressed with the climb).
export const dressAmount = via('dress', () => 1);
// Sunlight through the canopy: forest floor and deep forest, gone above the trees.
export const shaftAmount = via('shafts', (y) => 1 - smoothstep(invLerp(24000, 34000, y)));
// Forest life (butterflies, birds): floor and deep forest.
export const lifeAmount = via('life', (y) => 1 - smoothstep(invLerp(22000, 29000, y)));
// The treeline: branches hand over to cloud platforms between 420 and
// 460 m; the trunks end at TREELINE_Y with a crown tile. (In the endless
// tower's journey the trees end much higher: `treeline()` is where, and
// `worldY` the height at which its upper part is at a height of old.)
export const TREELINE_Y = 46000;
export const treeline = () => (scene ? scene.treeline : TREELINE_Y);
export const worldY = (old) => (scene ? scene.world(old) : old);
export const cloudAmount = via('clouds', (y) => smoothstep(invLerp(42000, 46000, y)));

export function hash(k) { let h = (k * 2654435761) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; }

// Tree look per zone: 0 oak (forest floor), 1 mossy giant (deep forest),
// 2 birch-like (windows), 3 bare (above the trees). Trunks crossfade over
// ~30 m around each boundary; a branch takes the nearest style.
const TREE_BOUNDS = [12000, 25000, 40000];
const TREE_FADE = 1500;
function trees0(y) {
  for (let i = 0; i < TREE_BOUNDS.length; i++) {
    const b = TREE_BOUNDS[i];
    if (y < b - TREE_FADE) return { a: i, b: i, t: 0 };
    if (y < b + TREE_FADE) return { a: i, b: i + 1, t: smoothstep(invLerp(b - TREE_FADE, b + TREE_FADE, y)) };
  }
  return { a: TREE_BOUNDS.length, b: TREE_BOUNDS.length, t: 0 };
}
export const treeStyleAt = (y) => (scene ? scene.trees(trees0, y) : trees0(y));
export const treeStyleIndexAt = (y) => { const s = treeStyleAt(y); return s.t < 0.5 ? s.a : s.b; };
// Sky lanterns: from the sunset band on, strongest at night.
export const lanternAmount = via('skyLanterns', (y) => smoothstep(invLerp(52000, 60000, y)));
