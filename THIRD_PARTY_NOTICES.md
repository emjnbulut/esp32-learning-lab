# Third-party notices

Project licenses cover only rights owned by Emin Bulut and do not override upstream terms.
Preserve actual upstream notices when redistributing dependencies or credited material.

- Playwright and playwright-core: Apache-2.0 test/development dependencies in package-lock.json.
- fsevents: optional MIT development dependency in package-lock.json.
- three.js r187 (`dist/vendor/three.mjs`): MIT, see `dist/licenses/three-LICENSE.txt`.
- Barlow, Barlow Semi Condensed and JetBrains Mono (`dist/fonts/`): SIL Open Font License 1.1, see `dist/licenses/OFL.txt`. The fonts are served by the site itself; nothing is loaded from Google Fonts.
- The characters on the simulated OLED follow the classic 5×7 font of Adafruit GFX (BSD license, Copyright (c) 2012 Adafruit Industries).
- The firmware files in `dist/real/hex/` are compiled from the project sketches in `dist/content/builds/` (MIT) together with the Arduino AVR core and Servo (LGPL-2.1-or-later), Adafruit GFX and SSD1306 (BSD), DHT sensor library (MIT), LiquidCrystal I2C (LGPL) and Keypad (GPL-3.0). The sources of these libraries are available in the Arduino Library Manager; `tools/real/build-hex.mjs` rebuilds the files.
- Arduino, ESP32 and other product names grant no trademark rights or endorsement.
- Imported lessons, media and code keep their own applicable upstream notices. three.js is the only bundled runtime library.

The noncommercial policy on new original contributions does not remove rights in separately
reusable CC BY, MIT or other third-party material. Historical project grants also remain valid;
see LICENSING.md. Consult upstream distributions for full dependency licenses.
