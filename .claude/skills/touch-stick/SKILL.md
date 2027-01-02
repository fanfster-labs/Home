---
name: touch-stick
description: The calm on-screen stick for games. Use it EVERY time a game gets a directional button, joystick, thumb stick or D-pad for touch screens, in new games and when fixing one that is too sensitive, instead of writing a new one.
---

# Touch stick

The user found the first stick of Countryball Hotel too sensitive and wants every directional button to feel like the corrected one.

## Use it
1. Copy `assets/stick.js` next to the game's files. Do not write another stick and do not link to this copy.
2. Markup and style: a round base with one child as the knob. Show it only on touch screens (`@media (pointer: coarse)`).
   ```html
   <div id="stick" aria-hidden="true"><i></i></div>
   ```
   ```css
   #stick{position:fixed;left:18px;bottom:22px;width:124px;height:124px;border-radius:50%;background:rgba(255,250,238,.45);border:3px solid rgba(23,50,60,.55);touch-action:none}
   #stick i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:#FFFAEE;border:3px solid #17323C}
   ```
3. `const stick = makeStick(element)`. Every frame call `stick.tick(dt)` once, then read `stick.x` (right) and `stick.y` (down), from -1 to 1. `stick.on` tells whether it is pushed or still easing out. Call `stick.reset()` when the player leaves the game or a window opens.
4. Use the length of (x, y) as the speed: a light push must be a slow walk. Do not normalise it to full speed, and do not add a second dead zone above .03.
5. While `stick.on`, multiply the top speed by `stick.speed` (.85) and every automatic turn of the camera by `stick.turn` (.5). In a first-person view do not steer relative to the camera, because the camera follows the walker and the two chase each other (pulling back makes the player spin). There, `x` turns the head (`sign(x) * abs(x)**1.35 * .85` radians per second, eased in at 5 per second; 1.5 was still too sensitive for the user) and `y` walks forward (60 % of the speed) or straight back (40 %) without turning; take a quarter of the other direction off each, since a thumb never pushes quite straight. Turning stops at once on release. Keyboard values stay as they are.

## What makes it calm
| Setting | Value | Effect |
|---|---|---|
| `rest` | .16 | a small wobble does nothing |
| `curve` | 1.6 | fine control near the middle |
| `full` | 58 px | a longer way to full speed |
| `free` | 30 px | the middle is where the thumb lands, so a touch off centre does not jerk |
| `ease`, `stop` | 7, 16 | starts softly, stops fast |

These are the user's setting: keep them unless they ask for a change. Change them for one game with `makeStick(element, {...})`.

## Check it
With real touch events on a 390 x 780 screen: a tap off centre and a 7 px wobble give speed 0; a 25 px push about 15 % of walking speed; 40 px about 40 %; 70 px the full .85. After letting go it stands still within half a second. `Countryballs/countryball-hotel/main.js` (`move`) is a working example.
