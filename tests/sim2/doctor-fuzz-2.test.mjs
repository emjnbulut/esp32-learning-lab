// The second half of doctor-fuzz.test.mjs, in a process of its own.
process.env.DOCTOR_HALF = '1';
await import('./doctor-fuzz.test.mjs');
