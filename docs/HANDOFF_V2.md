# Handoff: site v2 (branch `v2/bench`)

State 27 Dec 2026: complete and tested on this branch. Publishing (merge to `main`) needs the owner's word.

- 12 guided projects: blink, traffic-light, dimmer, night-light, mood-lamp, pocket-piano, reaction-game, parking-sensor, thermometer, barrier, safe, radar.
- Next projects (ideas, in this order): dice (seg7), motion-alarm, spirit-level (mpu6050 + oled), remote-lamp (irrecv + neopixel), light-chaser (shift595), plant-guard, smart-fan, desk-clock, door-card (rfid), stepper-dial, tilt-game (joystick + matrix8), one ESP32 project.
- How to add one: copy the style of `dist/content/builds/barrier.mjs` (`L`, `at`, `mat`, `wires` from `kit.mjs`), positions that work are in the demos of `dist/content/parts/`. The rails have no holes at columns 1, 7, 13, 19, 25. Mark a play check with `idle: true` when nobody has to touch anything.
  Then `ONLY=<id> COMPILE=1 node --test tests/sim2/builds.test.mjs`, `node tools/content/index.mjs`, `node tools/content/thumbs.mjs builds <id>`, `node tools/real/build-hex.mjs`, and look at `#/build/<id>/run`.
- Checks: `npm run check` (797 tests, 10 s), `npm run e2e` (57 browser tests in three files, about 4 min; `GPU=1` is faster; run the files side by side only on an idle computer).
- Never tested: writing to a real Uno over USB (only a simulated bootloader). Say so.
- `dist/releases.mjs` (open course units) is changed only when the owner says so.
- Roll back after publishing: revert the merge commit on `main`; the course and all saved data use the same storage keys as before.
- The ESP32 course is in the new design: `dist/app/course/data.mjs` (data, progress), pages `course`, `lesson`, `notebook`. A new open unit needs pictures: `node tools/content/thumbs.mjs course`.
- Before units 11, 16, 17 and 18 open: their circuits feed the PIR sensor or the relay from 3.3 V although the real modules need 5 V (motion, visitors, irq, relay, relaybtn, room, climate). Ask the owner. Tasks with a web page of the board (unit 12+) still open in the 2D version.
- All pages share one WebGL renderer (`takeRenderer` in `dist/bench3d/bench.mjs`); the light of the room is `dist/bench3d/room.bin` (`node tools/content/room.mjs`, only after a three.js update).

## New address (27 December 2026)

Target: `https://pinbypinlab.github.io/pbyp-learninglab/`, repository `pinbypinlab/pbyp-learninglab` (organization `pinbypinlab`).
Order of the move:

1. The organization exists (it can only be opened on the GitHub website).
2. `emjnbulut.github.io` (repository of the account page) holds the content of `old-address/`, published from its main branch.
   While the project page exists it wins, so this can go first.
3. Merge the branch `move/pinbypinlab`, transfer `emjnbulut/esp32-learning-lab` to the organization with the new name, switch on
   GitHub Pages with "GitHub Actions" as the source, run "Publish site".
4. Check the new address, every old link, and that saved work comes along (`tests/moved-e2e.test.mjs` does the same locally).
5. `git remote set-url origin https://github.com/pinbypinlab/pbyp-learninglab.git`; new address in `tools/sitelink.py` of the video project.

Never create a repository named `esp32-learning-lab` under `emjnbulut` again: that would break the forwarding of the old repository links.
