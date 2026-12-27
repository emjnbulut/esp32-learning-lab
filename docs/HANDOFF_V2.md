# Handoff: site v2 (branch `v2/bench`)

State 27 Dec 2026: complete and tested on this branch. Publishing (merge to `main`) needs the owner's word.

- 12 guided projects: blink, traffic-light, dimmer, night-light, mood-lamp, pocket-piano, reaction-game, parking-sensor, thermometer, barrier, safe, radar.
- Next projects (ideas, in this order): dice (seg7), motion-alarm, spirit-level (mpu6050 + oled), remote-lamp (irrecv + neopixel), light-chaser (shift595), plant-guard, smart-fan, desk-clock, door-card (rfid), stepper-dial, tilt-game (joystick + matrix8), one ESP32 project.
- How to add one: copy the style of `dist/content/builds/barrier.mjs` (`L`, `at`, `mat`, `wires` from `kit.mjs`), positions that work are in the demos of `dist/content/parts/`. The rails have no holes at columns 1, 7, 13, 19, 25. Mark a play check with `idle: true` when nobody has to touch anything.
  Then `ONLY=<id> COMPILE=1 node --test tests/sim2/builds.test.mjs`, `node tools/content/index.mjs`, `node tools/content/thumbs.mjs builds <id>`, `node tools/real/build-hex.mjs`, and look at `#/build/<id>/run`.
- Checks: `npm run check` (797 tests, 10 s), `npm run e2e` (57 browser tests in three files, about 4 min; `GPU=1` is faster; run the files side by side only on an idle computer).
- Never tested: writing to a real Uno over USB (only a simulated bootloader). Say so.
- The whole ESP32 course is open since 27 December 2026 (owner's decision): 18 units, nothing locked. When an episode is published, add its YouTube id to `videos` of the unit in `dist/model.mjs` (13-18 are still missing).
- Roll back after publishing: revert the merge commit on `main`; the course and all saved data use the same storage keys as before.
- The ESP32 course is in the new design: `dist/app/course/data.mjs` (data, progress), pages `course`, `lesson`, `notebook`. A new open unit needs pictures: `node tools/content/thumbs.mjs course`.
- 5 V modules (PIR sensor, relay) take their supply straight from VIN; the + rail stays at 3.3 V for everything whose signal goes to a pin of the ESP32 (`dist/missions-sensors.mjs`). Leave room for the real width of a module. Tasks with a web page of the board (unit 12+) still open in the 2D version.
- All pages share one WebGL renderer (`takeRenderer` in `dist/bench3d/bench.mjs`); the light of the room is `dist/bench3d/room.bin` (`node tools/content/room.mjs`, only after a three.js update).

## Address

Since 27 December 2026: https://pinbypinlab.github.io/, repository `pinbypinlab/pinbypinlab.github.io` (this name puts the site at the
root, so it must not change). For a few hours the site was at `/pbyp-learninglab/`; `dist/pbyp-learninglab/` and `dist/404.html` forward it.
Publishing: branch, pull request, green checks, merge into `main` ("Publish site" runs by itself).

- The old address `emjnbulut.github.io/esp32-learning-lab/` is served by the repository `emjnbulut/emjnbulut.github.io`, a copy of
  `old-address/`. Every old link opens the same page here and brings saved work along (`dist/app/moved.mjs`,
  `tests/moved-e2e.test.mjs`). After a change in `old-address/`, copy it there too.
- Never create a repository named `esp32-learning-lab` under `emjnbulut` again: that would end the forwarding of old
  repository links and hide the forwarding pages.
- `node tools/content/preload.mjs` after adding or removing a module that the home page loads (`npm run check` tells you).
