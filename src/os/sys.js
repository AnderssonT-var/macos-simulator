/** Núcleo de Tovel OS: preferencias, ventanas, avisos, diálogos y sonido. */
import { createStore, load, save } from './store';
import * as fs from './fs';

/* ───────── Preferencias (se guardan) ───────── */
const DEFAULTS = {
  user: 'Invitado',
  wallpaper: 'brasa',
  customWall: '',
  theme: 'oscuro',
  accent: '#F2542D',
  dock: 52,
  volume: 0.6,
  bright: 1,
  night: false,
  dnd: false,
  wifi: true,
  bt: true,
  sounds: true,
  h24: true,
  pass: '',
  seen: false,
};
export const prefs = createStore({ ...DEFAULTS, ...load('tovelos.prefs', {}) });
prefs.sub(() => save('tovelos.prefs', prefs.get()));
export const resetPrefs = () => prefs.set({ ...DEFAULTS });

export const WALLS = [
  ['brasa', 'Brasa'], ['medianoche', 'Medianoche'], ['aurora', 'Aurora'],
  ['costa', 'Costa'], ['grafito', 'Grafito'], ['papel', 'Papel'],
];
export const wallUrl = (p) => (p.wallpaper === 'propio' && p.customWall ? p.customWall : `./fondos/${p.wallpaper}.webp`);

/* ───────── Estado de la sesión ───────── */
export const sys = createStore({
  phase: 'boot', // boot | lock | desk | off
  wins: [],
  z: 10,
  panel: null, // launcher | spot | cc | nc
  toasts: [],
  history: [],
  menu: null,
  dialog: null,
  clip: null,
  started: Date.now(),
});

let APPS = {};
export const registerApps = (apps) => { APPS = apps; };
export const apps = () => APPS;

export const isSmall = () => window.innerWidth < 720;
const TOP = 30;

let seq = 1;
export function openApp(id, props = {}) {
  const def = APPS[id];
  if (!def) return null;
  const s = sys.get();
  if (def.single) {
    const cur = s.wins.find((w) => w.app === id);
    if (cur) {
      sys.set({ wins: s.wins.map((w) => (w.id === cur.id ? { ...w, min: false, z: s.z + 1, props: { ...w.props, ...props, _n: (w.props._n || 0) + 1 } } : w)), z: s.z + 1, panel: null });
      return cur.id;
    }
  }
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = Math.min(def.w || 760, vw - 24), h = Math.min(def.h || 500, vh - TOP - 96);
  const n = s.wins.length % 7;
  const win = {
    id: seq++, app: id, title: def.name, props,
    x: Math.max(12, Math.round((vw - w) / 2) + (n - 2) * 26),
    y: Math.max(TOP + 8, Math.round((vh - h) / 2 - 30) + (n - 2) * 22),
    w, h, min: false, max: false, z: s.z + 1, born: Date.now(),
  };
  sys.set({ wins: [...s.wins, win], z: s.z + 1, panel: null });
  beep('open');
  return win.id;
}
const patch = (id, p) => sys.set((s) => ({ wins: s.wins.map((w) => (w.id === id ? { ...w, ...(typeof p === 'function' ? p(w) : p) } : w)) }));
/** Las apps con cambios sin guardar registran aquí una pregunta antes de cerrar. */
const guards = new Map();
export const guardClose = (id, fn) => { if (fn) guards.set(id, fn); else guards.delete(id); };
export async function closeWin(id, force = false) {
  const g = guards.get(id);
  if (g && !force && !(await g())) return false;
  guards.delete(id);
  sys.set((s) => ({ wins: s.wins.filter((w) => w.id !== id) }));
  return true;
}
export const focusWin = (id) => {
  const s = sys.get();
  const w = s.wins.find((x) => x.id === id);
  if (!w || (w.z === s.z && !w.min)) return;
  sys.set({ z: s.z + 1, wins: s.wins.map((x) => (x.id === id ? { ...x, z: s.z + 1, min: false } : x)) });
};
export const minWin = (id) => patch(id, { min: true });
export const maxWin = (id) => patch(id, (w) => ({ max: !w.max }));
export const moveWin = (id, r) => patch(id, r);
export const setTitle = (id, title) => { const w = sys.get().wins.find((x) => x.id === id); if (w && w.title !== title) patch(id, { title }); };
export const topWin = (s = sys.get()) => s.wins.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0] || null;
export const setPanel = (p) => sys.set((s) => ({ panel: s.panel === p ? null : p, menu: null }));

/** Abre un archivo o carpeta con la app que corresponde. */
export function openPath(path) {
  const p = fs.norm(path);
  if (!fs.exists(p)) return notify({ title: 'No se encontró', body: fs.pretty(p) });
  const k = fs.kind(p);
  if (k === 'dir') return openApp('archivos', { path: p });
  if (k === 'img') return openApp('fotos', { path: p });
  if (k === 'audio') return openApp('musica', { path: p });
  if (k === 'web') return openApp('navegador', { file: p });
  if (fs.isData(fs.read(p))) return notify({ title: 'Sin app para este archivo', body: 'Puedes descargarlo desde Archivos.' });
  return openApp('editor', { path: p });
}

/* ───────── Avisos ───────── */
let nid = 1;
export function notify({ title, body = '', app = 'sistema', quiet = false }) {
  const n = { id: nid++, title, body, app, at: Date.now() };
  const dnd = prefs.get().dnd;
  sys.set((s) => ({ history: [n, ...s.history].slice(0, 40), toasts: dnd || quiet ? s.toasts : [...s.toasts, n].slice(-4) }));
  if (!dnd && !quiet) { beep('note'); setTimeout(() => dismiss(n.id), 5200); }
  return n.id;
}
export const dismiss = (id) => sys.set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
export const clearHistory = () => sys.set({ history: [] });

/* ───────── Menú contextual y diálogos ───────── */
export function ctx(e, items) {
  e.preventDefault();
  e.stopPropagation();
  const pt = e.touches?.[0] || e;
  sys.set({ menu: { x: pt.clientX, y: pt.clientY, items: items.filter(Boolean) } });
}
export const menuAt = (el, items) => { const r = el.getBoundingClientRect(); sys.set({ menu: { x: r.left, y: r.bottom + 4, items: items.filter(Boolean), anchored: true } }); };
export const closeMenu = () => sys.get().menu && sys.set({ menu: null });

const dialog = (d) => new Promise((resolve) => sys.set({ dialog: { ...d, resolve: (v) => { sys.set({ dialog: null }); resolve(v); } } }));
export const ask = (title, value = '', opts = {}) => dialog({ type: 'ask', title, value, ...opts });
export const confirmBox = (title, body = '', opts = {}) => dialog({ type: 'confirm', title, body, ...opts });
export const alertBox = (title, body = '') => dialog({ type: 'alert', title, body });
export const pickFile = (opts = {}) => dialog({ type: 'file', mode: 'open', dir: fs.HOME + '/Documentos', ...opts });

/* ───────── Sonido ───────── */
let actx = null;
export function audio() {
  if (!actx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    actx = new C();
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
const TONES = { open: [520, 0.05, 'sine'], note: [880, 0.12, 'triangle'], error: [180, 0.16, 'square'], click: [1200, 0.02, 'sine'], done: [660, 0.3, 'triangle'], trash: [240, 0.1, 'sine'] };
export function beep(kind = 'click') {
  const p = prefs.get();
  if (!p.sounds || p.volume <= 0) return;
  const a = audio();
  if (!a || a.state !== 'running') return;
  const [f, d, type] = TONES[kind] || TONES.click;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f;
  if (kind === 'done') o.frequency.setValueAtTime(880, a.currentTime + 0.12);
  g.gain.setValueAtTime(0.0001, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.09 * p.volume, a.currentTime + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + d + 0.02);
}

/* ───────── Energía ───────── */
export const lock = () => sys.set({ phase: 'lock', panel: null, menu: null });
export const unlock = () => sys.set({ phase: 'desk' });
export const shutdown = () => sys.set({ phase: 'off', wins: [], panel: null, menu: null });
export const reboot = () => sys.set({ phase: 'boot', wins: [], panel: null, menu: null, started: Date.now() });

export const fmtTime = (d = new Date(), h24 = prefs.get().h24) => d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: !h24 });
export const fmtDate = (d = new Date()) => d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
