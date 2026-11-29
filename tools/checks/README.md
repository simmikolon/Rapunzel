# Checks

What is run before a push. They catch exceptions and regressions, not
feel: whether something is fun is found out by playing it.

All of them need the dev server (`python3 tools/serve.py`, port 8000);
`flow.mjs` also needs the landing page's (`python3 tools/serve.py --site
8002`). Playwright is looked for in `NODE_PATH` and then where this
machine has it (`lib.mjs`). Pictures go to `check-out/` (ignored by git;
`OUT=<dir>` puts them elsewhere).

| Check | What it does |
|---|---|
| `identity.sh` | The simulator's five reports on fixed seeds, compared with `baseline/`. A change that is only for the eye must leave them exactly as they are. About five minutes. |
| `flow.mjs` | The game's flow in the browser: the title's selector, a round inside, a death, again, back outside; the inside's `?spawn` helpers; the landing page still draws with the game's modules. |
| `stages.mjs` | The stages of the towers: the title offers them, a stage ends at a floor with a door and nothing above, the camera rests on that floor, the door leads into the next stage in the other place, a fall goes on from that door with the height kept and a life less, and with the last life a fall ends the round. Pictures of each step. (A tower's last stage, which ends at Rapunzel's balcony, is `finale.mjs`'s.) |
| `settings.mjs` | The settings' sign (`web/src/settings.js`) and the ways to steer (`web/src/input.js`): SETTINGS opens it and only DONE closes it, a choice takes effect, is kept and is there at the next start, the effects are off whatever an old save chose, `?fx=` is for a visit; a finger slides to steer (by how far, the middle coming along), a second finger or a tap boosts, a held side steers as before; the lean is the same angle flat, upright and past upright; in the app (the shell stood in for) there are the app's rows, tilt starts without asking, and the choices are in the shell's storage. |
| `story.mjs` | The opening story: told from the tower's top to the lawn (a picture of each moment, its clock stepped by hand), the title follows, a tap on Rapunzel tells it again and a tap skips it, and it is told once per device. `FX=full DSF=2` for pictures to show. |
| `finale.mjs` | A tower's finale (`web/src/finale.js`, `?scene=finale`): he comes up over the rail onto Rapunzel's balcony, she comes out and is glad; the witch comes, her spell puts him in a bubble, and the tower rises out of the picture with Rapunzel calling from it; the picture opens on the lawn, the bubble sets him down, a board says which tower is next, the braid comes down again and he answers; the title follows and a round begins from it as ever; a tap skips to the lawn; another tower's, with Lord Springalot. And in a round: the first tower ends at her balcony under the roof (where the wall's last tile ends, nothing above it), landing on it is the tower climbed and the finale takes the round's world over, the lawn it opens on is the second tower's, its countdown follows without the title's sign, and the round goes on with the height he had, all his hearts and all his lives; `?tower=3` begins at the third tower's foot. A picture of each moment (its clock stepped by hand). `FX=full DSF=2` for pictures to show. |
| `rooms.mjs` | The rooms above the belfry (`web/src/rooms.js`): each of the five is drawn where another floor would be (`?room=`) with its own thing on the chain, its spring at rest and pressed, the lamp lit and out, and something hanging under a ledge; the endless tower has each at its own height (with the lights going out there); below the belfry's end the tower is the tower it was; in stages every theme that names a room is climbed as that room at its own height; the light room (the parlour) has its wall clad and the others the tower's stone; no room's piece goes by a name of the tower's own. No error in the page; a picture of each. |
| `atlas.mjs` | The sprite atlas: its size (it has to stay under the smallest `MAX_TEXTURE_SIZE` we support, 4096), and every sprite. The atlas keeps a sprite at art size, so each one has to be on the art grid (every block of 4 x 4 pixels one colour) and the atlas has to hold it as drawn; a sprite that is off the grid without saying `fine: true` is named, and the check fails. The game gives the sprites' own canvases back once the atlas is packed, so the check builds the art a second time (in a frame of its own) for its pixels, and fails if a sprite of the game still holds a canvas. It also keeps a budget (`BUDGET` in the file): the sprites' own canvases, at four times their art size and all there together while the game starts, may be 80 MB in all (55 MB on 2026-11-27), and two sprites may be kept off the grid; it prints where the size goes (the groups, the biggest sprites) and fails past the budget. Run it after any change to the art. |
| `shots.mjs` | Pictures of the game frozen at given heights, outside or inside: `node tools/checks/shots.mjs outside 20,180,420`. |
| `treasury_camera.mjs` | Climbs a treasury (the section it begins with, `1` to `6`, as its argument), counts the frames in which the camera goes down (there must be none), then drops the prince out of the picture and watches the bubble set him down. |
| `treasury_exit.mjs` | The top of a treasury and the way out by its door. |
| `rocket.mjs` | Lord Springalot and his rocket (`?who=lord`; `web/src/player.js` FIGURES): he is on the title's lawn and climbs with the prince's jump; the boost held burns the rocket on the boost's charges for as long as it is held (a charge in half a second, about 9 m from rest, no faster than its top speed), a tap is a short burn, an empty tank burns nothing, a landing brings half a charge, and while it burns he is shielded; the prince's boost is the tap it was. Pictures. |
| `chimney.mjs` | The chimney (`web/src/chimney.js`): a fireplace above the start leads into it and somebody small is the one played; his hops are his own, the walls stop him, a damper is a ceiling, one who drops out of the picture is carried back up; a small bot climbs the shaft, and out of the soot door the prince goes on. Pictures of each step. |
| `treasury_room.mjs`, `stitch.py` | A whole treasury in one picture, floor to ceiling. |

For gameplay numbers there is the simulator itself (`tools/analyze.mjs`,
see `CLAUDE.md`). A seed replays exactly, so two builds are compared on
the same seeds; where a change sends runs down other paths (a door in the
hall, say), one set of 120 runs is not enough and three sets (seed bases
1, 1001 and 2001) are.
