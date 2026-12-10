/**
 * Reproductor de Tovel OS.
 * Las pistas incluidas son originales y se sintetizan en vivo con Web Audio (no hay archivos de audio).
 * También reproduce audios que el usuario abra desde su dispositivo o desde Archivos.
 */
import { createStore } from './store';
import { audio, prefs } from './sys';

const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PEN = [0, 3, 5, 7, 10];
const _ = null;
const SONGS = [
  { title: 'Amanecer en la loma', mood: 'Calma', color: '#F2542D', bpm: 84, root: 57, scale: MAJ, wave: 'triangle', drums: 'soft', form: 'AABAABCA',
    A: { m: [4, _, 2, _, 0, _, 2, 4, 5, _, 4, _, 2, _, _, _], c: [0, 3] }, B: { m: [7, _, 5, 4, 5, _, 4, 2, 4, _, 2, 0, 1, _, _, _], c: [5, 4] }, C: { m: [0, 2, 4, 7, 9, 7, 4, 2, 1, 2, 4, 6, 8, 6, 4, _], c: [3, 4] } },
  { title: 'Circuito nocturno', mood: 'Ritmo', color: '#19B5A5', bpm: 112, root: 50, scale: MIN, wave: 'sawtooth', drums: 'beat', form: 'AAABAAAB',
    A: { m: [0, _, 0, 2, _, 4, _, 2, 0, _, 0, 2, _, 6, 4, _], c: [0, 5] }, B: { m: [7, _, 6, 4, _, 6, 4, 2, 4, _, 2, 0, _, 1, 2, _], c: [3, 4] } },
  { title: 'Lluvia en la ventana', mood: 'Suave', color: '#4C9AFF', bpm: 70, root: 60, scale: PEN, wave: 'sine', drums: 'none', form: 'ABABCBAB',
    A: { m: [4, _, _, 2, 3, _, _, _, 2, _, _, 0, 1, _, _, _], c: [0, 2] }, B: { m: [5, _, 4, _, 3, _, 2, _, 3, _, 2, _, 0, _, _, _], c: [3, 0] }, C: { m: [7, 5, 4, 5, 7, _, _, _, 6, 5, 4, 2, 3, _, _, _], c: [2, 3] } },
  { title: 'Mercado de sábado', mood: 'Alegre', color: '#FFB627', bpm: 124, root: 55, scale: MAJ, wave: 'square', drums: 'beat', form: 'AABBAACB',
    A: { m: [0, 2, 4, _, 4, 5, 4, 2, 0, 2, 4, _, 7, _, 4, _], c: [0, 4] }, B: { m: [5, 5, 4, 2, 4, _, 2, 0, 1, 1, 2, 4, 2, _, _, _], c: [3, 4] }, C: { m: [9, 7, 5, 7, 9, _, 7, _, 8, 6, 4, 6, 8, _, _, _], c: [5, 4] } },
];
const TRACKS = SONGS.map((s, i) => ({ id: 'syn' + i, title: s.title, artist: 'Tovel OS · ' + s.mood, color: s.color, song: s, dur: (s.form.length * 2 * 4 * 60) / s.bpm }));

export const player = createStore({ list: TRACKS, i: 0, playing: false, pos: 0 });

let master = null, analyser = null, timer = null, step = 0, nextAt = 0, el = null, elSrc = null, t0 = 0;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const deg = (s, d) => s.root + s.scale[((d % s.scale.length) + s.scale.length) % s.scale.length] + 12 * Math.floor(d / s.scale.length);

function chain() {
  const a = audio();
  if (!a) return null;
  if (!master) {
    master = a.createGain();
    analyser = a.createAnalyser();
    analyser.fftSize = 128;
    master.connect(analyser).connect(a.destination);
    master.gain.value = prefs.get().volume;
    prefs.sub(() => { if (master) master.gain.value = prefs.get().volume; if (el) el.volume = 1; });
  }
  return a;
}
export const getAnalyser = () => analyser;

function tone(a, f, t, d, type, vol, slide) {
  const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  lp.type = 'lowpass'; lp.frequency.value = type === 'sine' ? 6000 : 2200;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(lp).connect(g).connect(master);
  o.start(t); o.stop(t + d + 0.05);
}
let noiseBuf = null;
function hat(a, t, vol) {
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 0.1, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(), g = a.createGain(), hp = a.createBiquadFilter();
  s.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 7000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(hp).connect(g).connect(master); s.start(t);
}

function schedule() {
  const a = chain();
  const st = player.get();
  const tr = st.list[st.i];
  if (!a || !tr?.song) return;
  const s = tr.song, spb = 60 / s.bpm / 2, total = s.form.length * 16;
  while (nextAt < a.currentTime + 0.25) {
    if (step >= total) { clearInterval(timer); timer = null; setTimeout(() => next(true), Math.max(0, (nextAt - a.currentTime) * 1000)); return; }
    const sec = s[s.form[Math.floor(step / 16)]], k = step % 16, t = nextAt;
    const n = sec.m[k];
    if (n != null) { let len = 1; while (k + len < 16 && sec.m[k + len] == null) len++; tone(a, hz(deg(s, n) + 12), t, spb * Math.min(len, 4) * 0.95, s.wave, s.wave === 'sine' ? 0.22 : 0.11); }
    const chord = sec.c[k < 8 ? 0 : 1];
    if (k % 8 === 0) [0, 2, 4].forEach((d) => tone(a, hz(deg(s, chord + d)), t, spb * 8 * 0.98, 'sine', 0.07));
    if (k % 2 === 0) tone(a, hz(deg(s, chord) - 12), t, spb * 1.6, 'triangle', k % 8 === 0 ? 0.2 : 0.12);
    if (s.drums !== 'none') {
      if (k % 2 === 1 || s.drums === 'beat') hat(a, t, s.drums === 'beat' ? 0.05 : 0.025);
      if (s.drums === 'beat' && k % 4 === 0) tone(a, 140, t, 0.16, 'sine', 0.4, 45);
      if (s.drums === 'soft' && k % 8 === 0) tone(a, 110, t, 0.2, 'sine', 0.22, 50);
    }
    step++; nextAt += spb;
  }
}

function tick() {
  const st = player.get();
  if (!st.playing) return;
  const tr = st.list[st.i];
  const a = audio();
  const pos = tr.song ? Math.min(tr.dur, (step * 60) / tr.song.bpm / 2 - Math.max(0, nextAt - (a?.currentTime || 0))) : el?.currentTime || 0;
  if (Math.abs(pos - st.pos) > 0.2) player.set({ pos: Math.max(0, pos) });
  if (!tr.song && el && Number.isFinite(el.duration) && tr.dur !== el.duration) player.set({ list: st.list.map((x) => (x === tr ? { ...x, dur: el.duration } : x)) });
}
setInterval(tick, 250);

function halt() {
  clearInterval(timer); timer = null;
  if (el) el.pause();
  if (master) { const a = audio(); master.gain.cancelScheduledValues(a.currentTime); master.gain.setValueAtTime(0.0001, a.currentTime); master.gain.linearRampToValueAtTime(prefs.get().volume, a.currentTime + 0.35); }
}

export function play(i = player.get().i, from = 0) {
  const a = chain();
  if (!a) return;
  halt();
  const st = player.get();
  const tr = st.list[i];
  if (!tr) return;
  player.set({ i, playing: true, pos: from });
  if (tr.song) {
    step = Math.floor((from * tr.song.bpm * 2) / 60 / 16) * 16;
    nextAt = a.currentTime + 0.4;
    timer = setInterval(schedule, 60);
  } else {
    if (!el) { el = new Audio(); el.onended = () => next(true); try { elSrc = a.createMediaElementSource(el); elSrc.connect(master); } catch { /* reproduce directo */ } }
    if (el.src !== tr.src) el.src = tr.src;
    el.currentTime = from;
    el.play().catch(() => player.set({ playing: false }));
    t0 = Date.now();
  }
}
export function toggle() {
  const st = player.get();
  if (st.playing) { halt(); player.set({ playing: false }); } else play(st.i, st.list[st.i].song ? Math.floor(st.pos) : st.pos);
}
export function next(auto) {
  const st = player.get();
  play((st.i + 1) % st.list.length);
  void auto;
}
export const prev = () => { const st = player.get(); play(st.pos > 4 ? st.i : (st.i - 1 + st.list.length) % st.list.length); };
export const seek = (sec) => play(player.get().i, sec);
export function stop() { halt(); player.set({ playing: false, pos: 0 }); }
export function addTrack(title, src) {
  const st = player.get();
  const found = st.list.findIndex((t) => t.src === src);
  if (found >= 0) return found;
  player.set({ list: [...st.list, { id: 'f' + Date.now(), title, artist: 'Archivo', color: '#A78BFA', src, dur: 0 }] });
  return st.list.length;
}
void t0;
