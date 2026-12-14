# Porting guide: from the browser to the app stores

How the browser game in `web/` could reach iOS (preferred) and Android,
which routes we considered, and what to keep doing now so a port stays
cheap later. Like `DESIGN.md`, this guides and does not restrict.

## Decision (2026-11-06)

Route 1, as a hand-written `WKWebView` shell in Swift, in this repository
under `ios/`. No Capacitor (iOS only for now, and the repo stays free of a
build step), no separate repository (the shell is a few files and the Xcode
project references `../web` as a folder, so any checkout runs on the phone
with Cmd+R). The game talks to the shell only through `web/src/platform.js`;
in a browser every call there is the plain web API, so the web version is
unchanged. See `ios/README.md` for building, the dev launch arguments and
the TestFlight steps.

The bridge contract (`platform.js` on one side, `ios/App/NativeBridge.swift`
on the other):

- Before the first script of every load the shell injects
  `window.__native = { platform, storage, tilt: { available }, safe, gc, debug }`:
  the saved values as strings under their localStorage keys, whether
  CoreMotion exists, the safe-area insets in CSS px, Game Center's state as
  it stood at the load (below).
- Page to shell, `window.webkit.messageHandlers.native.postMessage({ type, ... })`:
  `storage.set { key, value }`, `haptic { kind, strength? }`, `tilt.start`,
  `tilt.stop`, `log { message }`. Haptic kinds are game events (`bounce`,
  `soft`, `spring`, `boost`, `bonk`, `clank`, `stomp`, `hurt`, `over`); the
  shell owns the patterns (`ios/App/Haptics.swift`, Core Haptics), `strength`
  0..1 scales one. Game Center (`ios/App/GameCenter.swift`; what is sent
  when is `web/src/gamecenter.js`, the IDs `docs/plans/game-center.md`):
  `gc.score { board, value }` a score on a leaderboard, `gc.achieve { id,
  percent }` an achievement's progress (100 earned), `gc.open` its
  dashboard, or its sign-in sheet while he is not signed in. Dropped while
  he is not signed in; the shell leaves out achievements Game Center has
  already.
- Shell to page: `window.__nativeTilt(leanDeg)` while tilt is on (CoreMotion,
  60 Hz: the dip of the screen's right edge below its left in degrees, right
  edge down positive, the angle `input.js` leanDegrees works out in a
  browser), `window.__nativePause()`
  when the app resigns active, `window.__nativeGC({ available, signedIn,
  best })` when Game Center's state changes (after the sign-in at launch:
  `best` is his score on each leaderboard, by ID; the same object is put
  into `window.__native.gc` for a page that has not booted yet).

What the shell changes in the game's behaviour: the silent-WAV trick that
lifts Safari's audio session to "playback" is skipped, so the ring/silent
switch mutes the game (the "No sound?" hint stays, it is now exactly
right); tilt needs no permission prompt; the picture fills the screen and
the HUD keeps out of the Dynamic Island and the home indicator (that part
is the game's own, `config.js` `H` and `SAFE`, and holds in Safari too).

Capacitor stays a possible later step for Android: its `webDir` would simply
point at `web/`, and `platform.js` would grow a second backend.

## Summary

| Route | Effort | Platforms | Verdict |
|---|---|---|---|
| Native shell around `web/` (Capacitor or a plain `WKWebView`) | days | iOS + Android | **first step** for TestFlight and the stores |
| Expo / React Native | a rewrite | iOS + Android | **not recommended** |
| Native Swift + SpriteKit | weeks | iOS only | **later**, once the gameplay has settled |

Order: keep building in the browser (the endless game is the sandbox),
ship through a native shell when the first tower is fun, and port to
Swift only when there is a concrete reason (performance on old devices,
deep iOS integration, a product decision for "truly native").

## Why the code base ports well

- **Own physics.** `player.js`, `world.js` and `level.js` use no physics
  engine: gravity, bounce, bonk, screen wrap and the fall cap are plain
  arithmetic on the constants in `config.js`. They translate almost line
  by line to Swift.
- **A narrow drawing interface.** All drawing goes through the renderer
  facade `g` (`web/src/gfx/renderer.js`, about 420 lines); gameplay code
  never touches PixiJS. A port replaces this one layer.
- **Procedural art.** Sprites in `web/src/art/` are drawn pixel by pixel
  into canvases and packed into one atlas (`gfx/atlas.js`). They can be
  exported once as PNGs (`web/dev/sprites.html` already shows the sheet)
  or the draw functions can be translated to CoreGraphics.
- **Synthesized audio.** `audio.js` generates every sound with WebAudio,
  there are no audio files to license or convert.
- **Same frame as the original.** The logical resolution 768 x 1364 is
  the original SpriteKit scene size; the prototype lives on the
  `swift-prototype` branch.

Size at the time of writing: about 6,400 lines of JavaScript.

## Route 1: native shell (recommended first)

Wrap `web/` unchanged in Capacitor (iOS and Android) or a hand-written
`WKWebView` app (iOS only).

Gains:
- One code base; the simulator, Vercel previews and the element workflow
  stay as they are.
- Native plugins fix the browser workarounds: the silent-WAV trick that
  gets Web Audio past the iOS ring/silent switch, the motion permission
  prompt and the HTTPS requirement for tilt.
- Access to Game Center, in-app purchases (the planned store), haptics,
  and native storage instead of `localStorage`.

Things to check:
- Performance on the oldest device we want to support, with `?fx=full`
  and `?fx=off`.
- Load the game from the app bundle, not from Vercel, so it works offline
  and passes review (Apple guideline 4.2 asks for an app experience, not
  a wrapped website; a full-screen game with offline play qualifies).
- Safe areas (notch, home indicator) around the 9:16 canvas.
- Pause on app background and resume (audio context, timers).

## Route 2: Expo / React Native (not recommended)

React Native is built for app UIs, not 60 fps game loops. The game would
either run in a WebView anyway (then Capacitor is the leaner shell) or be
rewritten on `expo-gl` / `react-native-skia`, a full rewrite without the
benefits of native Swift. The extra layer buys nothing for this game.

## Route 3: Swift + SpriteKit (later)

### Mapping

| Web | iOS |
|---|---|
| Game loop in `main.js` | `SKScene.update(_:)` splitting each frame into equal sub-steps of at most 1/120 s, as `main.js` does |
| Physics and gameplay (`player.js`, `world.js`, `level.js`, `enemies.js`, ...) | Swift structs/classes, same constants; **no** `SKPhysicsBody`, it would change the feel |
| Renderer facade `g` (`blit`, `rect`, `box`, `halo`, `puff`, `beam`, `sky`, `lighting`, `vignette`, `line`, `circle`, `path`, `text`) | pooled `SKSpriteNode` / `SKShapeNode` / `SKLabelNode` with increasing `zPosition`, or a retained node tree per entity |
| Layers `bg`, `world`, `light`, `glow`, `hud`, `overlay` | one `SKNode` per layer; HUD attached to the `SKCameraNode` |
| Sprite atlas (`gfx/atlas.js`) | `SKTextureAtlas` from exported PNGs, `filteringMode = .nearest` |
| Bloom and CRT (`gfx/filters.js`, GLSL) | `SKEffectNode` with CoreImage filters, or `SKShader`; bloom is the hardest single piece |
| WebAudio synth (`audio.js`) | `AVAudioEngine` with `AVAudioSourceNode` oscillators and envelopes |
| Tilt (`input.js`, `DeviceOrientationEvent`) | CoreMotion (`CMMotionManager`), same dead zone and full-tilt angle |
| Touch steering and tap to boost | `touchesBegan` / `touchesMoved` on the scene |
| `localStorage` (best score, fx preset, mute) | `UserDefaults`, later Game Center leaderboards |
| Seeded `RNG` (`util.js`) | the same algorithm in Swift, so seeds produce the same towers |

### Suggested order

1. Constants and level data (`config.js`, `ZONES`) as JSON, read by both.
2. Player state machine and physics, verified against the web version
   with identical seeds and inputs.
3. Level generation with the reachability guarantee.
4. Rendering: sprites first, then lighting, sky and vignette, bloom last.
5. Audio, input, persistence, then store features.

### Costs to plan for

- Two code bases drift apart. Every tuning change has to be made twice
  unless the shared data (step 1) carries it.
- The simulator (`web/dev/sim.js`, `tools/analyze.mjs`) is JavaScript.
  Either keep tuning in the browser and treat the Swift game as a player
  of the same data, or port the simulator as a headless Swift target.
- SpriteKit gets few new features from Apple, but it is stable and a
  good fit for a 2D pixel-art game. Metal directly is the fallback if
  SpriteKit's effects are not enough.

## What to keep doing now

- Gameplay code never touches PixiJS; everything visual goes through `g`.
- Tunables stay plain data (`config.js`, `ZONES`), no logic mixed in.
- Randomness only through the seeded `RNG`, so runs are reproducible on
  any platform.
- Platform workarounds (iOS audio unlock, tilt permission) stay inside
  `audio.js` and `input.js`.
- Later: an export of the sprite atlas as PNG files from
  `web/dev/sprites.html`.
