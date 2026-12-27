import { T, pick, esc, md, icon, actions } from '../ui.mjs';
import { BUILDS } from '../../content/builds/index.mjs';
import { kitOf, saveKit, missing } from '../kit.mjs';
import { card } from './builds.mjs';
import { thumb } from '../thumbs.mjs';
import { partInfo } from '../live.mjs';
import { load, KEYS } from '../ui.mjs';

const HERO = 'night-light', FIRST = 'blink';
const BOX = ['uno', 'breadboard', 'led', 'resistor', 'button', 'pot', 'buzzer', 'photores', 'rgb', 'hcsr04', 'servo', 'lcd1602', 'dht11', 'keypad', 'irrecv', 'joystick', 'pir', 'shift595'];

// The bench in the header builds a real project over and over, with the same steps as the guided page
async function hero(root, box, loadBench) {
  const Bench = await loadBench(), id = BUILDS.some(b => b.id === HERO) ? HERO : FIRST; if (!root.isConnected) return null;
  const [{ default: build }, { placeText, wireText }, { stripMarkers }, { Live }] = await Promise.all([import(`../../content/builds/${id}.mjs`), import('../../content/wording.mjs'), import('../../content/kit.mjs'), import('../live.mjs')]);
  const touch = matchMedia('(pointer:coarse)').matches, bench = new Bench(root, { controls: !touch }), live = new Live(bench), code = stripMarkers(build.code), d = build.diagram; let alive = true, awake = true;
  if (bench.controls.enableZoom !== undefined) { bench.controls.enableZoom = false; bench.controls.enablePan = false; } bench.canvas.tabIndex = -1; bench.canvas.setAttribute('aria-hidden', 'true');
  const place = () => { const wide = bench.w > 820; bench.setShift(wide ? 0.21 : 0, wide ? -0.02 : 0); }; place(); const offSize = bench.on('resize', () => { const wide = bench.w > 820; if (!!bench.shift !== wide) place(); });
  const seen = new IntersectionObserver(e => { awake = e[0].isIntersecting; }, { threshold: 0.15 }); seen.observe(root);
  const wait = ms => new Promise(r => setTimeout(r, ms)), ready = async () => { while (alive && (!awake || document.hidden)) await wait(300); return alive; };
  const say = (n, text, small = '') => { box.innerHTML = `<b>${n}</b><p>${small ? `<small>${esc(small)}</small>` : ''}${md(text)}</p>`; box.classList.add('on'); };
  const boards = new Set(build.steps[0].parts), view = () => { const wide = bench.w > 820; bench.frame(null, { ms: 0, el: 42, az: wide ? 22 : 12, pad: wide ? 1.42 : 1.04 }); };
  const all = () => { bench.setDiagram(d); bench.usb(true); live.start(d, code); for (const a of build.script?.actions || []) if (a.set && a.at < 200) live.set(a.set, a.key, a.value); };
  bench.setDiagram(d, { parts: boards, wires: new Set() }); view();
  (async () => {
    if (bench.reduced) { all(); say(icon('check', 30), T('The finished circuit, running.', 'Bitmiş devre çalışıyor.')); return; }
    while (await ready()) {
      live.stop(true); bench.usb(false); bench.setDiagram(d, { parts: boards, wires: new Set() }); await wait(900); let n = 1;
      for (const s of build.steps.slice(1)) for (const [kind, key] of [...s.parts.map(k => ['p', k]), ...s.wires.map(k => ['w', k])]) {
        if (!await ready()) return; const part = d.parts.find(p => p.id === key), wire = d.wires.find(w => w.id === key); n++;
        say(n, pick(kind === 'p' ? placeText(part, d) : wireText(wire, d)), kind === 'p' ? pick(partInfo(part.type).label) : ''); if (kind === 'p') await bench.placePart(part, { ms: 1300 }); else await bench.drawWire(wire, { ms: 1500 }); if (!alive) return; await wait(850);
      }
      if (!await ready()) return; await bench.usb(true, { animate: true }); if (!alive) return; live.start(d, code); say(icon('play', 28), pick(build.tagline));
      const actions = [...(build.script?.actions || [])].sort((a, b) => a.at - b.at), t0 = performance.now(); for (const a of actions) { await wait(Math.max(0, a.at - (performance.now() - t0))); if (!alive) return; if (a.set) live.sim?.setInput(a.set, a.key, a.value); } await wait(4200);
    }
  })();
  return () => { alive = false; seen.disconnect(); offSize(); live.destroy(); bench.destroy(); };
}

export default async function page(main, { loadBench }) {
  const kit = kitOf(), states = load(KEYS.builds, {}), first = BUILDS.find(b => b.id === FIRST) || BUILDS[0], going = BUILDS.filter(b => states[b.id] && !states[b.id].done && Object.keys(states[b.id].progress || {}).length).slice(0, 1)[0];
  main.innerHTML = `<section class="hero"><div class="hero-bench"></div><div class="hero-copy"><h1 tabindex="-1"><span>${T('See inside it.', 'İçini gör.')}</span><span>${T('Then build it.', 'Sonra kur.')}</span></h1><p>${T('Arduino projects on a 3D bench that shows where every part, every wire and every line of code goes.', 'Her parçanın, her kablonun ve her kod satırının yerini gösteren 3D masada Arduino projeleri.')}</p>
     <div class="row"><a class="btn main big" href="#/build/${(going || first).id}">${going ? T('Continue: ', 'Devam et: ') + esc(pick(going.title)) : T('Light your first LED', 'İlk LED’ini yak')}${icon('arrow')}</a><a class="btn big" href="#/builds">${T('All projects', 'Tüm projeler')}</a></div></div><div class="hero-step" aria-hidden="true"></div></section>
   <section class="band sheet-bg"><div><h2>${T('What is in your box?', 'Kutunda ne var?')}</h2><p class="lead">${T('Tap the parts you have. You will see at once what you can build with them.', 'Sahip olduğun parçalara dokun. Onlarla neler kurabileceğini hemen gör.')}</p>
     <div class="box-pick">${BOX.map(t => `<label><input type="checkbox" value="${t}" ${kit[t] ? 'checked' : ''}>${thumb({ type: t })}${esc(short(t))}</label>`).join('')}</div>
     <div class="verdict" role="status"></div><div class="cards" id="fit" style="margin-top:24px"></div></div></section>
   <section class="band"><div><h2>${T('Three ways to build the same circuit', 'Aynı devreyi kurmanın üç yolu')}</h2><div class="ways">
     <article><img src="./thumbs/ways/place.webp" alt="" width="640" height="480" loading="lazy"><h3>${icon('hand')}${T('On the screen', 'Ekranda')}</h3><p>${T('Put every part and wire in its hole yourself. A wrong hole gets an answer: which column you hit and what it is joined with.', 'Her parçayı ve kabloyu deliğine kendin tak. Yanlış delikte hangi sütuna dokunduğunu ve oranın nereye bağlı olduğunu öğrenirsin.')}</p></article>
     <article><img src="./thumbs/ways/desk.webp" alt="" width="640" height="480" loading="lazy"><h3>${icon('desk')}${T('At your desk', 'Masanda')}</h3><p>${T('Build with real parts next to the screen. The bench shows one move, waits for you, and can read the steps aloud while your hands are busy.', 'Gerçek parçalarla, ekranın yanında kur. Masa bir hareketi gösterir, seni bekler, ellerin doluyken adımları sesli okur.')}</p></article>
     <article><img src="./thumbs/ways/watch.webp" alt="" width="640" height="480" loading="lazy"><h3>${icon('eye')}${T('Just watch', 'Sadece izle')}</h3><p>${T('The circuit builds itself, wire by wire. Pause it, turn the bench around and look closer.', 'Devre kablo kablo kendi kendine kurulur. Durdur, masayı çevir, yakından bak.')}</p></article></div></div></section>
   <section class="band sheet-bg"><div class="split"><div><h2>${T('Help with the code, as much as you want', 'Kodda istediğin kadar yardım')}</h2><p class="lead">${T('The sketch grows one piece at a time. Let it be written for you, fill in the gaps, or type it yourself. Try one line:', 'Program parça parça büyür. İster senin için yazılsın, ister boşlukları doldur, ister kendin yaz. Bir satır dene:')}</p>
       <div class="demo" style="margin-top:26px"><i class="f">digitalWrite</i>(LED_PIN, <span class="slot">?</span>);<div class="pickline">${['HIGH', 'LOW', 'high'].map(v => `<button data-do="try" data-arg="${v}">${v}</button>`).join('')}</div><output aria-live="polite">${T('Which word puts 5 volts on the pin?', 'Hangi kelime pine 5 volt verir?')}</output></div></div>
      <div class="demo-led"><img src="./thumbs/ways/led-off.webp" alt="${T('An LED', 'Bir LED')}" width="420" height="420" loading="lazy"></div></div></section>
   <section class="band dark"><div class="split"><div><h2>${T('From the browser into your Uno', 'Tarayıcıdan Uno’na')}</h2><p class="lead">${T('When it works on the screen, connect your Arduino Uno by USB and press one button. Chrome and Edge on a computer write the program straight into the board, without installing anything.', 'Ekranda çalışınca Arduino Uno’nu USB ile bağla ve tek düğmeye bas. Bilgisayardaki Chrome ve Edge programı doğrudan karta yazar, hiçbir şey kurmazsın.')}</p></div>
      <div><h2>${T('An empty bench', 'Boş bir masa')}</h2><p class="lead">${T('Drop any part on it, wire it your way, write your own sketch. The circuit check finds what is wrong and says why. Share the result as a link.', 'İstediğin parçayı koy, istediğin gibi bağla, kendi programını yaz. Devre kontrolü neyin yanlış olduğunu bulur ve nedenini söyler. Sonucu bağlantı olarak paylaş.')}</p><p style="margin-top:22px"><a class="btn main" href="#/bench">${icon('bench')}${T('Open the free bench', 'Serbest masayı aç')}</a></p></div></div></section>
   <section class="band"><div class="split"><div><h2>${T('ESP32 From Zero', 'Sıfırdan ESP32')}</h2><p class="lead">${T('The course to the video series: missions, quizzes and checkpoints for each episode, at your own speed.', 'Video serisinin kursu: her bölüm için görevler, sorular ve kontrol noktaları, kendi hızında.')}</p></div><div class="row wrap"><a class="btn main" href="./course.html">${icon('learn')}${T('Open the course', 'Kursu aç')}</a><a class="btn" href="https://www.youtube.com/channel/UCOGFzocCfvfYWiA5-MfHHwQ">${icon('video')}${T('Watch on YouTube', 'YouTube’da izle')}</a></div></div></section>`;
  const fit = () => {
    const n = Object.keys(kit).length, can = BUILDS.filter(b => !missing(b, kit).length); main.querySelector('.verdict').innerHTML = n ? `<span>${T(`Enough for <b>${can.length}</b> of ${BUILDS.length} projects`, `${BUILDS.length} projeden <b>${can.length}</b> tanesine yeter`)}</span><a class="btn" href="#/parts">${T('Mark more parts', 'Daha fazla parça işaretle')}</a>` : `<span>${T('Nothing marked yet. Building on the screen needs no parts at all.', 'Henüz bir şey işaretlemedin. Ekranda kurmak için hiç parça gerekmez.')}</span>`;
    const list = n ? [...can, ...BUILDS.filter(b => missing(b, kit).length === 1)].slice(0, 4) : BUILDS.slice(0, 4); main.querySelector('#fit').innerHTML = list.map(b => card(b, kit, states)).join('');
  };
  fit(); main.querySelector('.box-pick').onchange = e => { if (e.target.checked) kit[e.target.value] = 1; else delete kit[e.target.value]; saveKit(kit); fit(); };
  const off = actions(main, { try: v => { const ok = v === 'HIGH', slot = main.querySelector('.slot'); slot.textContent = v; main.querySelector('.demo-led img').src = `./thumbs/ways/led-${ok ? 'on' : 'off'}.webp`; main.querySelector('.demo output').textContent = ok ? T('Right. The pin goes to 5 V, current flows, the LED lights up.', 'Doğru. Pin 5 V olur, akım geçer, LED yanar.') : v === 'LOW' ? T('LOW is 0 V. Without a voltage difference no current flows, and the LED stays dark.', 'LOW 0 V demektir. Gerilim farkı olmayınca akım geçmez ve LED sönük kalır.') : T('Almost. Arduino distinguishes capital letters: `high` is an unknown word for it.', 'Az kaldı. Arduino büyük ve küçük harfi ayırır: high onun bilmediği bir kelimedir.').replace(/`/g, ''); } });
  let stop = null, gone = false; hero(main.querySelector('.hero-bench'), main.querySelector('.hero-step'), loadBench).then(f => { if (gone) f?.(); else stop = f; }).catch(e => { console.warn(e); main.querySelector('.hero-bench').innerHTML = `<img class="hero-poster" src="./thumbs/builds/${FIRST}.webp" alt="">`; main.querySelector('.hero-step').remove(); });
  return () => { gone = true; stop?.(); off(); };
}
const short = t => ({ uno: 'Arduino Uno', breadboard: 'Breadboard', hcsr04: T('Distance sensor', 'Mesafe sensörü'), servo: T('Servo motor', 'Servo motor'), lcd1602: T('LCD display', 'LCD ekran'), dht11: T('Temperature sensor', 'Sıcaklık sensörü'), irrecv: T('Infrared receiver', 'Kızılötesi alıcı'), pir: T('Motion sensor', 'Hareket sensörü'), shift595: '74HC595', photores: T('Light sensor', 'Işık sensörü') }[t] || pick(partInfo(t).label));
