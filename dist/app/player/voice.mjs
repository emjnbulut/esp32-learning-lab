// Hands-free building: reads the steps aloud and listens for "next", "back", "again".
// Speech recognition is a browser feature; Chrome sends the sound to its own service, so it is off until asked for and says so once.
import { getLang, T, dialog, setting, setSetting } from '../ui.mjs';

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const WORDS = {
  next: /\b(next|done|okay|ok|continue)\b|ileri|sıradaki|siradaki|tamam|taktım|taktim|devam/i,
  back: /\b(back|previous)\b|geri|önceki|onceki/i,
  again: /\b(again|repeat|show)\b|tekrar|yeniden|göster|goster/i
};
export class Voice {
  static canListen() { return !!Recognition; }
  say(text) {
    if (!globalThis.speechSynthesis) return; this.quiet(); const u = new SpeechSynthesisUtterance(text.replace(/[`*]/g, '')); u.lang = getLang() === 'tr' ? 'tr-TR' : 'en-US'; u.rate = 0.96;
    const voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith(getLang())); if (voice) u.voice = voice;
    u.onstart = () => { this.speaking = true; }; u.onend = u.onerror = () => { this.speaking = false; }; speechSynthesis.speak(u);
  }
  quiet() { globalThis.speechSynthesis?.cancel(); this.speaking = false; }
  async listen(commands, changed) {
    if (!setting('micNote', false)) {
      const { value } = await dialog({ title: T('Listen to your voice?', 'Sesini dinleyeyim mi?'), body: `<p>${T('Your browser does the speech recognition. Chrome sends the sound to its own service for that. This site stores nothing.', 'Konuşmayı tarayıcın tanır. Chrome bunun için sesi kendi servisine gönderir. Bu site hiçbir şey kaydetmez.')}</p>`, buttons: [{ value: 'no', label: T('Cancel', 'Vazgeç') }, { value: 'yes', label: T('Listen', 'Dinle'), main: true }] });
      if (value !== 'yes') { changed(true); return; } setSetting('micNote', true);
    }
    const r = this.rec = new Recognition(); r.lang = getLang() === 'tr' ? 'tr-TR' : 'en-US'; r.continuous = true; r.interimResults = false; this.listening = true; this.last = 0;
    r.onresult = e => { if (this.speaking) return; const said = e.results[e.results.length - 1][0].transcript, cmd = Object.keys(WORDS).find(k => WORDS[k].test(said)); if (cmd && performance.now() - this.last > 900) { this.last = performance.now(); commands[cmd](); } };
    r.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) { this.listening = false; changed(false); } };
    r.onend = () => { if (this.listening && this.rec === r) { try { r.start(); } catch { this.listening = false; changed(false); } } };      // browsers stop after a pause
    try { r.start(); changed(true); } catch { this.listening = false; changed(false); }
  }
  stop() { this.quiet(); this.listening = false; const r = this.rec; this.rec = null; try { r?.stop(); } catch { /* it had stopped already */ } }
}
