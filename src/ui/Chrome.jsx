/** Barra superior, dock, lanzador, buscador, centro de control y centro de avisos. */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { sys, prefs, apps, openApp, openPath, closeWin, focusWin, minWin, maxWin, topWin, setPanel, menuAt, ctx, lock, reboot, shutdown, confirmBox, alertBox, clearHistory, fmtTime, fmtDate, notify } from '../os/sys';
import { player, toggle as togglePlay, next as nextTrack } from '../os/player';
import { AppIcon, G, Mark, FileIcon } from './icons';
import { useSmall } from './Window';

export function useNow(ms = 10000) {
  const [now, set] = useState(new Date());
  useEffect(() => { const t = setInterval(() => set(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
export function useOnline() {
  const wifi = prefs.use((p) => p.wifi);
  const [on, set] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => set(true), b = () => set(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on && wifi;
}
function useBattery() {
  const [b, set] = useState(null);
  useEffect(() => {
    let bat, off = false;
    const up = () => !off && set({ level: bat.level, charging: bat.charging });
    navigator.getBattery?.().then((x) => { bat = x; up(); x.addEventListener('levelchange', up); x.addEventListener('chargingchange', up); }).catch(() => {});
    return () => { off = true; bat?.removeEventListener('levelchange', up); bat?.removeEventListener('chargingchange', up); };
  }, []);
  return b;
}
export const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => notify({ title: 'Pantalla completa', body: 'Tu navegador no lo permitió.' })));

const SHORTCUTS = 'Ctrl + K — Buscar\nAlt + W — Cerrar ventana\nAlt + M — Minimizar\nAlt + Intro — Maximizar\nAlt + L — Bloquear\nEsc — Cerrar paneles\n\nEn la Terminal: Tab completa, ↑ ↓ historial, Ctrl + L limpia.';

/* ───────── Barra superior ───────── */
export function MenuBar() {
  const wins = sys.use((s) => s.wins);
  const z = sys.use((s) => s.z);
  const panel = sys.use((s) => s.panel);
  const h24 = prefs.use((p) => p.h24);
  const now = useNow();
  const online = useOnline();
  const bat = useBattery();
  const small = useSmall();
  const top = useMemo(() => topWin({ wins }), [wins, z]); // eslint-disable-line
  const def = top ? apps()[top.app] : null;

  const power = async (what) => {
    if (wins.length && !(await confirmBox(what === 'off' ? '¿Apagar el equipo?' : '¿Reiniciar el equipo?', 'Se cerrarán las ventanas abiertas. Tus archivos quedan guardados.', { ok: what === 'off' ? 'Apagar' : 'Reiniciar' }))) return;
    what === 'off' ? shutdown() : reboot();
  };
  const M = {
    sistema: [
      { label: 'Acerca de Tovel OS', on: () => openApp('acerca') },
      { label: 'Ajustes…', on: () => openApp('ajustes') },
      { label: 'Monitor del sistema', on: () => openApp('monitor') },
      { sep: 1 },
      { label: 'Bloquear pantalla', on: lock, hint: 'Alt L' },
      { label: 'Reiniciar…', on: () => power('boot') },
      { label: 'Apagar…', on: () => power('off') },
    ],
    app: def && [
      { label: `Nueva ventana de ${def.name}`, on: () => openApp(top.app), disabled: def.single },
      { label: `Cerrar ${def.name}`, on: () => wins.filter((w) => w.app === top.app).forEach((w) => closeWin(w.id)) },
    ],
    archivo: [
      { label: 'Nueva ventana de Archivos', on: () => openApp('archivos') },
      { label: 'Nueva terminal', on: () => openApp('terminal') },
      { label: 'Nuevo documento', on: () => openApp('editor') },
      { sep: 1 },
      { label: 'Cerrar ventana', on: () => top && closeWin(top.id), disabled: !top, hint: 'Alt W' },
    ],
    ventana: [
      { label: 'Minimizar', on: () => top && minWin(top.id), disabled: !top, hint: 'Alt M' },
      { label: top?.max ? 'Restaurar tamaño' : 'Maximizar', on: () => top && maxWin(top.id), disabled: !top, hint: 'Alt ↵' },
      { label: 'Mostrar escritorio', on: () => wins.forEach((w) => minWin(w.id)), disabled: !wins.length },
      { label: document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa', on: toggleFull },
      wins.length && { sep: 1 },
      ...wins.map((w) => ({ label: w.title, on: () => focusWin(w.id), check: top?.id === w.id })),
    ],
    ayuda: [
      { label: 'Guía rápida', on: () => openPath(fs.HOME + '/Escritorio/Léeme.txt') },
      { label: 'Atajos de teclado', on: () => alertBox('Atajos de teclado', SHORTCUTS) },
      { label: 'Comandos de la Terminal', on: () => openApp('terminal', { run: 'ayuda' }) },
    ],
  };
  const open = (k) => (e) => menuAt(e.currentTarget, M[k]);

  return (
    <div className="mbar" onContextMenu={(e) => e.preventDefault()}>
      <button className="mb mark" onClick={open('sistema')} aria-label="Menú del sistema"><Mark s={15} color="var(--accent)" /></button>
      {def ? <button className="mb strong" onClick={open('app')}>{def.name}</button> : <span className="mb strong still">Escritorio</span>}
      {!small && ['archivo', 'ventana', 'ayuda'].map((k) => <button key={k} className="mb cap" onClick={open(k)}>{k}</button>)}
      <span className="grow" />
      {bat && <span className="mb still bat" title={`Batería ${Math.round(bat.level * 100)} %${bat.charging ? ' · cargando' : ''}`}>{!small && <em>{Math.round(bat.level * 100)}%</em>}<i><b style={{ width: `${bat.level * 100}%`, background: bat.level < 0.2 && !bat.charging ? '#ef4444' : undefined }} /></i>{bat.charging && <G n="bolt" s={11} fill />}</span>}
      <span className={`mb still${online ? '' : ' dim'}`} title={online ? 'En línea' : 'Sin conexión'}><G n="wifi" s={16} /></span>
      <button className={`mb${panel === 'spot' ? ' on' : ''}`} onClick={() => setPanel('spot')} title="Buscar (Ctrl + K)"><G n="search" s={15} /></button>
      <button className={`mb${panel === 'cc' ? ' on' : ''}`} onClick={() => setPanel('cc')} title="Centro de control"><G n="sliders" s={16} /></button>
      <button className={`mb clock${panel === 'nc' ? ' on' : ''}`} onClick={() => setPanel('nc')}>{!small && <span>{fmtDate(now)}</span>} <b>{fmtTime(now, h24)}</b></button>
    </div>
  );
}

/* ───────── Dock ───────── */
const PINNED = ['archivos', 'navegador', 'terminal', 'editor', 'notas', 'calendario', 'musica', 'fotos', 'ajustes'];
export function Dock() {
  const wins = sys.use((s) => s.wins);
  const z = sys.use((s) => s.z);
  const size = prefs.use((p) => p.dock);
  const small = useSmall();
  fs.fsStore.use((s) => s.v);
  const top = useMemo(() => topWin({ wins }), [wins, z]); // eslint-disable-line
  const running = [...new Set(wins.map((w) => w.app))];
  const ids = [...PINNED, ...running.filter((r) => !PINNED.includes(r) && !apps()[r]?.hidden)];
  const hide = !small && top?.max;
  const trashFull = fs.ls(fs.TRASH).length > 0;

  const click = (id) => {
    const mine = wins.filter((w) => w.app === id).sort((a, b) => b.z - a.z);
    if (!mine.length) return openApp(id);
    if (top && top.app === id && mine.length === 1) return minWin(top.id);
    const i = mine.findIndex((w) => w.id === top?.id);
    focusWin(mine[(i + 1) % mine.length].id);
  };
  const menu = (id) => (e) => {
    const mine = wins.filter((w) => w.app === id);
    ctx(e, [
      { label: mine.length ? 'Nueva ventana' : 'Abrir', on: () => openApp(id), disabled: mine.length && apps()[id].single },
      ...mine.map((w) => ({ label: w.title, on: () => focusWin(w.id) })),
      mine.length && { sep: 1 },
      mine.length && { label: 'Cerrar', on: () => mine.forEach((w) => closeWin(w.id)), danger: 1 },
    ]);
  };
  const s = small ? Math.min(size, 44) : size;
  return (
    <div className={`dock-zone${hide ? ' hide' : ''}`}>
      <nav className="dock" style={{ '--ds': s + 'px' }} aria-label="Dock">
        <button className="dk" onClick={() => setPanel('launcher')} data-tip="Aplicaciones"><AppIcon id="inicio" s={s} /></button>
        <i className="dk-sep" />
        {ids.map((id) => (
          <button key={id} className={`dk${running.includes(id) ? ' run' : ''}`} onClick={() => click(id)} onContextMenu={menu(id)} data-tip={apps()[id].name}>
            <AppIcon id={id} s={s} />
          </button>
        ))}
        <i className="dk-sep" />
        <button className={`dk${trashFull ? ' full' : ''}`} onClick={() => openApp('archivos', { path: fs.TRASH })} data-tip="Papelera"
          onContextMenu={(e) => ctx(e, [{ label: 'Abrir', on: () => openApp('archivos', { path: fs.TRASH }) }, { label: 'Vaciar papelera', danger: 1, disabled: !trashFull, on: async () => (await confirmBox('¿Vaciar la papelera?', 'Los archivos se borrarán para siempre.', { ok: 'Vaciar', danger: 1 })) && fs.emptyTrash() }])}>
          <AppIcon id="papelera" s={s} />
        </button>
      </nav>
    </div>
  );
}

/* ───────── Lanzador de aplicaciones ───────── */
export function Launcher() {
  const [q, setQ] = useState('');
  const list = Object.entries(apps()).filter(([, a]) => !a.hidden && a.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="launcher" onPointerDown={(e) => e.target === e.currentTarget && setPanel(null)}>
      <label className="lsearch"><G n="search" s={16} /><input autoFocus={!('ontouchstart' in window)} placeholder="Buscar aplicación" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && list[0] && openApp(list[0][0])} /></label>
      <div className="lgrid" onPointerDown={(e) => e.target === e.currentTarget && setPanel(null)}>
        {list.map(([id, a], i) => (
          <button key={id} className="lapp" style={{ '--i': i }} onClick={() => openApp(id)}>
            <AppIcon id={id} s={66} /><span>{a.name}</span>
          </button>
        ))}
        {!list.length && <p className="muted">Ninguna aplicación coincide.</p>}
      </div>
    </div>
  );
}

/* ───────── Buscador ───────── */
export function Spotlight() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const res = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const out = [];
    if (/^[\d\s+\-*/%().,^]+$/.test(s) && /\d/.test(s) && /[+\-*/%^]/.test(s)) {
      try { const v = Function(`"use strict";return (${s.replace(/\^/g, '**').replace(/,/g, '.')})`)(); if (Number.isFinite(v)) out.push({ k: 'calc', icon: <AppIcon id="calculadora" s={30} />, title: `= ${+v.toFixed(8)}`, sub: 'Cálculo · Intro para copiar', on: () => { navigator.clipboard?.writeText(String(+v.toFixed(8))); notify({ title: 'Resultado copiado', body: String(+v.toFixed(8)) }); } }); } catch { /* expresión incompleta */ }
    }
    Object.entries(apps()).forEach(([id, a]) => { if (!a.hidden && (a.name.toLowerCase().includes(s) || id.includes(s))) out.push({ k: 'a' + id, icon: <AppIcon id={id} s={30} />, title: a.name, sub: 'Aplicación', on: () => openApp(id) }); });
    let n = 0;
    fs.walk(fs.HOME, (p, nd) => { if (n < 8 && p !== fs.HOME && fs.base(p).toLowerCase().includes(s)) { n++; const k = nd.t === 'd' ? 'dir' : fs.kind(p); out.push({ k: p, icon: <FileIcon kind={k} s={30} />, title: fs.base(p), sub: fs.pretty(fs.parent(p)), on: () => openPath(p) }); } });
    out.push({ k: 'web', icon: <AppIcon id="navegador" s={30} />, title: `Buscar «${q.trim()}» en la web`, sub: 'Navegador', on: () => openApp('navegador', { q: q.trim() }) });
    return out;
  }, [q]);
  useEffect(() => setSel(0), [q]);
  const go = (r) => { setPanel(null); r.on(); };
  return (
    <div className="scrim" onPointerDown={(e) => e.target === e.currentTarget && setPanel(null)}>
      <div className="spot">
        <label><G n="search" s={20} /><input autoFocus placeholder="Buscar apps, archivos o calcular…" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setSel((x) => Math.min(res.length - 1, x + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((x) => Math.max(0, x - 1)); } else if (e.key === 'Enter' && res[sel]) go(res[sel]); }} /></label>
        {!!res.length && <ul>{res.map((r, i) => <li key={r.k} className={i === sel ? 'on' : ''} onPointerEnter={() => setSel(i)} onClick={() => go(r)}>{r.icon}<div><b>{r.title}</b><span>{r.sub}</span></div></li>)}</ul>}
        {!q && <p className="spot-hint">Prueba: <kbd>terminal</kbd> <kbd>léeme</kbd> <kbd>(48+12)*3</kbd></p>}
      </div>
    </div>
  );
}

/* ───────── Centro de control ───────── */
function Tile({ on, icon, label, sub, onClick }) {
  return <button className={`tile${on ? ' on' : ''}`} onClick={onClick}><i><G n={icon} s={17} /></i><span><b>{label}</b>{sub && <em>{sub}</em>}</span></button>;
}
export function ControlCenter() {
  const p = prefs.use();
  const online = useOnline();
  const pl = player.use();
  const tr = pl.list[pl.i];
  const set = (k) => () => prefs.set({ [k]: !p[k] });
  return (
    <aside className="panel cc" onPointerDown={(e) => e.stopPropagation()}>
      <div className="cc-grid">
        <Tile on={p.wifi} icon="wifi" label="Wi‑Fi" sub={!p.wifi ? 'Apagado' : online ? 'Conectado' : 'Sin internet'} onClick={set('wifi')} />
        <Tile on={p.bt} icon="bt" label="Bluetooth" sub={p.bt ? 'Activado' : 'Apagado'} onClick={set('bt')} />
        <Tile on={p.dnd} icon="moon" label="No molestar" sub={p.dnd ? 'Activado' : 'Apagado'} onClick={set('dnd')} />
        <Tile on={p.night} icon="eye" label="Luz nocturna" sub={p.night ? 'Activada' : 'Apagada'} onClick={set('night')} />
        <Tile on={p.theme === 'oscuro'} icon={p.theme === 'oscuro' ? 'moon' : 'sun'} label="Aspecto" sub={p.theme === 'oscuro' ? 'Oscuro' : 'Claro'} onClick={() => prefs.set({ theme: p.theme === 'oscuro' ? 'claro' : 'oscuro' })} />
        <Tile on={!!document.fullscreenElement} icon="max" label="Pantalla" sub="Completa" onClick={toggleFull} />
      </div>
      <div className="cc-box"><b>Brillo</b><label className="range"><G n="sun" s={15} /><input type="range" min="0.3" max="1" step="0.01" value={p.bright} onChange={(e) => prefs.set({ bright: +e.target.value })} /></label></div>
      <div className="cc-box"><b>Sonido</b><label className="range"><G n="vol" s={15} /><input type="range" min="0" max="1" step="0.01" value={p.volume} onChange={(e) => prefs.set({ volume: +e.target.value })} /></label></div>
      <div className="cc-box now">
        <i className="cover" style={{ background: tr.color }}><G n="music" s={18} /></i>
        <span><b>{tr.title}</b><em>{pl.playing ? tr.artist : 'En pausa'}</em></span>
        <button onClick={togglePlay} aria-label="Reproducir o pausar"><G n={pl.playing ? 'pause' : 'play'} s={18} fill /></button>
        <button onClick={() => nextTrack()} aria-label="Siguiente"><G n="next" s={18} fill /></button>
      </div>
    </aside>
  );
}

/* ───────── Centro de avisos ───────── */
export function NotifCenter() {
  const history = sys.use((s) => s.history);
  const now = useNow();
  const y = now.getFullYear(), m = now.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const events = useMemo(() => { try { return JSON.parse(localStorage.getItem('tovelos.eventos') || '[]'); } catch { return []; } }, []);
  const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const today = events.filter((e) => e.date === key);
  return (
    <aside className="panel nc" onPointerDown={(e) => e.stopPropagation()}>
      <div className="nc-date"><span>{now.toLocaleDateString('es', { weekday: 'long' })}</span><b>{now.toLocaleDateString('es', { day: 'numeric', month: 'long' })}</b></div>
      <div className="mini-cal" onClick={() => openApp('calendario')}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => <em key={i}>{d}</em>)}
        {Array.from({ length: first }, (_, i) => <span key={'b' + i} />)}
        {Array.from({ length: days }, (_, i) => <span key={i} className={`${i + 1 === now.getDate() ? 'today' : ''}${events.some((e) => e.date === `${key.slice(0, 8)}${String(i + 1).padStart(2, '0')}`) ? ' has' : ''}`}>{i + 1}</span>)}
      </div>
      <div className="nc-box"><b>Hoy</b>{today.length ? today.map((e) => <p key={e.id}><i style={{ background: e.color }} />{e.time && <em>{e.time}</em>} {e.title}</p>) : <p className="muted">Sin eventos para hoy.</p>}</div>
      <div className="nc-head"><b>Avisos</b>{!!history.length && <button onClick={clearHistory}>Borrar todo</button>}</div>
      <div className="nc-list">
        {history.map((n) => <div key={n.id} className="note"><AppIcon id={apps()[n.app] ? n.app : 'acerca'} s={26} /><div><b>{n.title}</b><span>{n.body}</span></div><em>{fmtTime(new Date(n.at))}</em></div>)}
        {!history.length && <p className="muted">No tienes avisos.</p>}
      </div>
    </aside>
  );
}
