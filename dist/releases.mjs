// Which units are public. Since 27 December 2026 the whole course is open, also the units whose videos are still to come.
// A unit that has content but is not in this list shows under "Coming with the next videos" and stays closed.
export const PUBLIC_RELEASED=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18];
// Every unit with content.
export const ALL_UNITS=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18];
// Tests (and only tests) can open everything: node tests set RELEASE_ALL=1 and tools/serve.mjs
// serves an all-open copy of this file when started with RELEASE_ALL=1. Browsers have no `process`.
const testing=typeof process!=='undefined'&&process.env?.RELEASE_ALL==='1';
export const RELEASED_UNITS=testing?ALL_UNITS:PUBLIC_RELEASED;
