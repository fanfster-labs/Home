---
name: 3d-graphics
description: The house look for 3D browser games - sun and soft shadows, a procedural HDR sky that lights the scene, contact shade, bloom, light shafts, water mirrors, glowing lamps at night, colour grading, particles and quality levels. Use it EVERY time the user asks for a 3D game, simulation or scene (new, or an upgrade of an old one), even when they say nothing about graphics, and when they ask for better graphics, lighting, shades or effects "like the city games" or "like the hotel".
---

# 3D graphics

The user wants every 3D game to have the graphics of the city games and Countryball Hotel, from the first version on. Do not ask whether to add them.

| The game | What to do |
|---|---|
| A new city game | Use the `city-game` skill. Its engine has this look built in (`Adventure/city-engine/gfx.js`) |
| Any other new 3D game | Copy `assets/gfx.js` next to the game's files and start from `assets/starter.html` |
| An old 3D game without it | Copy `assets/gfx.js` in and follow "Upgrade an old game" |

Copy the file; do not link to the skill or to another game's copy, so that a change for one game cannot break another.

## Set it up
`assets/starter.html` is a small working scene with every part wired up. In short:

1. Change `KEY` at the top of `gfx.js` to a name of the game. All games share the storage of one site.
2. Import `THREE` from `./gfx.js` in **every** file, never from `three` (add-ons such as OrbitControls may). Keep three 0.170.0: the shaders patch its source.
3. Make the renderer with `antialias: PLAIN`, then `createLight(scene, {reach})` and `createGfx({renderer, scene, camera, sun: light.sun})`. Together these set shadows, tone mapping, sun, sky and fog, so add none of your own.
4. Call `light.set(tod, place, gfx)` when the time or the place changes. `tod` goes from 0 (day) through 1 (sunset) to 2 (night). `place` is `{id, top, hor, ground, cover, fog, air, look}`. Set `gfx.changed` to a function that calls it again.
5. On resize call `gfx.resize(w, h)` instead of `renderer.setSize`.
6. Every frame: `U.gTime.value += dt`, `light.follow(x, y, z, camera)` with the player or the middle of the view, `gfx.particles(dt)`, `gfx.draw(groundY)` instead of `renderer.render`, and `gfx.watch(ms)` with the real time since the last frame.

## Use it well
- **Surfaces:** write `new THREE.MeshLambertMaterial({...})`; it becomes a rough standard material. `gfx: {detail: 0..1}` adds fine grain and `gfx: {relief: relief(canvas, {depth, rough, gloss})}` makes bumps out of the colour picture. In `gloss`, white parts shine: floors, tiles, glass. `MeshPhongMaterial` is for polished things.
- **Lamps, screens and signs:** `MeshBasicMaterial` with its colour above 1 at night, about 1.5 and never above 2, so that it blooms. `setLamps([[x, y, z], ...])` lights the ground around up to 14 lamps without real lights.
- **Water:** `makeWater(x, y, z, w, d, {color, opacity, scale})`, added straight to the scene, then `gfx.waters = [all water in view]` after every rebuild. Small pools look best with `scale: 1.5, opacity: .8`.
- **Rooms you can look into:** the sky does not light the inside of a building. Give every room a lamp in the shader: copy `F_LIGHT`, `gHotel` and `gRoom` from `Countryballs/countryball-hotel/gfx.js`.
- **Particles:** `gfx.emit(x, y, z, colour, {v, life, s0, s1, a, g, glow, flat, sway})`. Dust in the sun by day, fireflies at night, splashes, leaves, confetti.
- **Trees, mountains, rocks, plants:** no plain balls, cones and boxes; the user finds them rough. Copy `assets/nature.js` (needs only three): broad tree, bush, palm, fir, fern, cactus, olive, cypress, umbrella pine, araucaria, orange tree, flowers, rocks, snowy peak, hill, table mountain, volcano, horizon range, and mountains to walk on (`mountain` + `mountHeight`). `grow(maker, level)` gives a geometry for a material with `vertexColors`: level 2 close by, 1 on phones, 0 for the distance. With more than about 50 trees, draw level 0 everywhere and let `createNearLayer` swap in the full ones around the player (see `Countryballs/countryball-diplomats.html`).
- **Animals:** `Countryballs/countryball-hotel/nature.js` has alpaca, rabbit, sheep, reindeer, parrot, fish, whale and coral; it builds into the `Kit` of `kit.js`.
- **Places:** give each its own sky colours and a light touch of `look: {tint: [r, g, b], sat, contrast}`, within about 5 % for the tint.
- **Speed blur** for vehicles is only in the city engine's `gfx.js`.
- **Touch controls:** use the `touch-stick` skill.
- **Player's choice:** offer Auto, High, Medium and Light with `gfx.choose('auto' | 'high' | 'medium' | 'low')`, then set the light again. It returns true when the page must be reloaded (save first).

## Upgrade an old game
Swap the import, renderer, lights, sky, resize and draw call as above. Then remove what fights the look: strong hemisphere or ambient light, high `emissive` on ordinary things, white fog, cloud meshes. Keep saves and gameplay as they are. Take pictures before and after, and put them side by side.

## Check it
- Look at day, sunset and night, near and far, inside and outside, on a computer and a phone (390 x 780), and on `high`, `medium` and `low`.
- Typical faults: a day that looks washed out (lower `hi` and `env` in `DAY` before touching the sun), night lamps that burn out (colour above 2), everything orange at sunset, stripes or saw teeth on walls (shadow or contact shade), a dark inside.
- The test machine draws in software and is slow. Set the level in `localStorage` before loading so that `auto` does not step down, and set `gfx.skip = true` except for the frame of the picture.
- Real frame rates cannot be measured there. Say so; `auto` steps down by itself below about 27 pictures a second.
