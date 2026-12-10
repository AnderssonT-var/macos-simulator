/** Ajustes, Monitor del sistema, Acerca de, Reloj, Clima y Buscaminas. */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { load, save } from '../os/store';
import { sys, prefs, resetPrefs, WALLS, apps, closeWin, focusWin, notify, confirmBox, beep, reboot, fmtTime } from '../os/sys';
import { shrink } from './Media';
import { useNow, useOnline } from '../ui/Chrome';
import { AppIcon, G, Mark } from '../ui/icons';

/* ───────── Ajustes ───────── */
const TABS = [['general', 'General', 'user'], ['aspecto', 'Aspecto', 'sun'], ['fondo', 'Fondo de pantalla', 'image'], ['dock', 'Dock y pantalla', 'grid'], ['sonido', 'Sonido y avisos', 'vol'], ['seguridad', 'Bloqueo', 'lock'], ['disco', 'Almacenamiento', 'disk']];
const ACCENTS = ['#F2542D', '#FFB627', '#19B5A5', '#4C9AFF', '#A78BFA', '#F472B6', '#22C55E'];
const Row = ({ label, hint, children }) => <div className="set-row"><span><b>{label}</b>{hint && <em>{hint}</em>}</span>{children}</div>;
const Switch = ({ on, set }) => <button role="switch" aria-checked={on} className={`sw${on ? ' on' : ''}`} onClick={() => set(!on)}><i /></button>;

export function Ajustes({ tab: start, _n }) {
  const p = prefs.use();
  const [tab, setTab] = useState(start || 'general');
  const [pw, setPw] = useState('');
  const file = useRef(null);
  fs.fsStore.use((s) => s.v);
  useEffect(() => { if (start) setTab(start); }, [start, _n]);
  const u = fs.usage();
  const set = (k) => (v) => prefs.set({ [k]: v });
  const ownWall = async (f) => { if (!f) return; try { prefs.set({ wallpaper: 'propio', customWall: await shrink(f, 1920, 0.8) }); } catch (e) { notify({ title: 'No se pudo usar la imagen', body: e.message }); } };
  const wipe = async (all) => {
    if (!(await confirmBox(all ? '¿Restablecer Tovel OS?' : '¿Restablecer los archivos?', all ? 'Se borrarán tus archivos, ajustes, notas y eventos de este navegador.' : 'Tus carpetas volverán al estado inicial. Los ajustes se conservan.', { ok: 'Restablecer', danger: 1 }))) return;
    fs.reset();
    if (all) { resetPrefs(); localStorage.removeItem('tovelos.eventos'); localStorage.removeItem('tovelos.clima'); localStorage.removeItem('tovelos.relojes'); reboot(); }
    else notify({ title: 'Archivos restablecidos', body: 'El sistema de archivos volvió al inicio.', app: 'ajustes' });
  };
  return (
    <div className="app settings">
      <aside>
        <div className="me"><i className="avatar">{p.user.trim()[0]?.toUpperCase() || 'T'}</i><span><b>{p.user}</b><em>Cuenta local</em></span></div>
        {TABS.map(([id, label, icon]) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><G n={icon} s={16} /><span>{label}</span></button>)}
      </aside>
      <section>
        <h2>{TABS.find((t) => t[0] === tab)[1]}</h2>
        {tab === 'general' && <>
          <Row label="Tu nombre" hint="Aparece en el bloqueo y en la Terminal"><input className="inp" value={p.user} maxLength={24} onChange={(e) => set('user')(e.target.value || 'Invitado')} /></Row>
          <Row label="Reloj de 24 horas"><Switch on={p.h24} set={set('h24')} /></Row>
          <Row label="Idioma"><span className="muted">Español</span></Row>
          <div className="about-card"><Mark s={42} color="var(--accent)" /><div><b>Tovel OS 2.0</b><span>Simulador de escritorio en el navegador</span><span>Desarrollado por A.T.</span></div></div>
        </>}
        {tab === 'aspecto' && <>
          <Row label="Tema"><div className="seg">{['claro', 'oscuro'].map((t) => <button key={t} className={p.theme === t ? 'on' : ''} onClick={() => set('theme')(t)}>{t}</button>)}</div></Row>
          <Row label="Color de acento"><span className="dots">{ACCENTS.map((c) => <button key={c} className={p.accent === c ? 'on' : ''} style={{ background: c }} onClick={() => set('accent')(c)} aria-label={`Acento ${c}`} />)}</span></Row>
          <Row label="Luz nocturna" hint="Tonos cálidos para descansar la vista"><Switch on={p.night} set={set('night')} /></Row>
        </>}
        {tab === 'fondo' && <>
          <div className="walls">
            {WALLS.map(([id, name]) => <button key={id} className={p.wallpaper === id ? 'on' : ''} onClick={() => set('wallpaper')(id)}><i style={{ backgroundImage: `url(./fondos/${id}-mini.webp)` }} />{name}</button>)}
            {p.customWall && <button className={p.wallpaper === 'propio' ? 'on' : ''} onClick={() => set('wallpaper')('propio')}><i style={{ backgroundImage: `url(${p.customWall})` }} />Tu imagen</button>}
          </div>
          <button className="btn" onClick={() => file.current.click()}><G n="upload" s={15} /> Usar una imagen de mi dispositivo</button>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { ownWall(e.target.files[0]); e.target.value = ''; }} />
        </>}
        {tab === 'dock' && <>
          <Row label="Tamaño del dock"><input type="range" min="38" max="68" value={p.dock} onChange={(e) => set('dock')(+e.target.value)} /></Row>
          <Row label="Brillo"><input type="range" min="0.3" max="1" step="0.01" value={p.bright} onChange={(e) => set('bright')(+e.target.value)} /></Row>
          <Row label="Resolución"><span className="muted">{window.innerWidth} × {window.innerHeight} · {window.devicePixelRatio}x</span></Row>
        </>}
        {tab === 'sonido' && <>
          <Row label="Volumen"><input type="range" min="0" max="1" step="0.01" value={p.volume} onChange={(e) => set('volume')(+e.target.value)} onPointerUp={() => beep('note')} /></Row>
          <Row label="Sonidos del sistema"><Switch on={p.sounds} set={set('sounds')} /></Row>
          <Row label="No molestar" hint="Guarda los avisos sin mostrarlos"><Switch on={p.dnd} set={set('dnd')} /></Row>
          <button className="btn" onClick={() => notify({ title: 'Aviso de prueba', body: 'Así se ven los avisos de Tovel OS.', app: 'ajustes' })}>Enviar aviso de prueba</button>
        </>}
        {tab === 'seguridad' && <>
          <Row label="Contraseña de bloqueo" hint={p.pass ? 'Activada. Se pedirá al encender y al bloquear.' : 'Sin contraseña. Solo se guarda en este navegador.'}>
            {p.pass ? <button className="btn dan" onClick={() => set('pass')('')}>Quitar</button> : <form className="row" onSubmit={(e) => { e.preventDefault(); if (pw.length >= 3) { set('pass')(pw); setPw(''); notify({ title: 'Contraseña activada', body: 'Úsala para desbloquear.', app: 'ajustes' }); } }}><input className="inp" type="password" placeholder="Mínimo 3 caracteres" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="btn pri" disabled={pw.length < 3}>Activar</button></form>}
          </Row>
          <p className="muted">Es una simulación: no uses una contraseña real de otros servicios.</p>
        </>}
        {tab === 'disco' && <>
          <div className="disk"><i><b style={{ width: `${Math.min(100, (u.used / u.total) * 100)}%` }} /></i><span>{fs.fmtSize(u.used)} usados de {fs.fmtSize(u.total)}</span></div>
          {['Documentos', 'Imágenes', 'Proyectos', 'Escritorio', 'Descargas', '.Papelera'].map((d) => <Row key={d} label={d === '.Papelera' ? 'Papelera' : d}><span className="muted">{fs.fmtSize(fs.size(fs.node(fs.HOME + '/' + d)))}</span></Row>)}
          <p className="muted">Los archivos se guardan en este navegador. Si borras los datos del sitio, se pierden.</p>
          <div className="row"><button className="btn" onClick={() => wipe(false)}>Restablecer archivos</button><button className="btn dan" onClick={() => wipe(true)}>Restablecer todo</button></div>
        </>}
      </section>
    </div>
  );
}

/* ───────── Monitor del sistema ───────── */
export function Monitor() {
  const wins = sys.use((s) => s.wins);
  const started = sys.use((s) => s.started);
  const online = useOnline();
  const [fps, setFps] = useState([]);
  const [est, setEst] = useState(null);
  const now = useNow(1000);
  const cv = useRef(null);
  useEffect(() => {
    let raf, n = 0, t0 = performance.now();
    const loop = (t) => { n++; if (t - t0 >= 500) { const v = Math.round((n * 1000) / (t - t0)); setFps((f) => [...f.slice(-59), v]); n = 0; t0 = t; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    navigator.storage?.estimate?.().then(setEst).catch(() => {});
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const g = c.getContext('2d'), w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = getComputedStyle(c).color; g.lineWidth = 2; g.beginPath();
    fps.forEach((v, i) => { const x = (i / 59) * w, y = h - (Math.min(v, 120) / 120) * (h - 6) - 3; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
  }, [fps]);
  const mem = performance.memory;
  const up = Math.round((now - started) / 1000);
  const u = fs.usage();
  const conn = navigator.connection;
  const stats = [
    ['Fotogramas', `${fps.at(-1) ?? '—'} fps`], ['Memoria de la página', mem ? `${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB` : 'No disponible'],
    ['Procesador', `${navigator.hardwareConcurrency || '?'} núcleos`], ['Memoria del equipo', navigator.deviceMemory ? `≈ ${navigator.deviceMemory} GB` : 'No disponible'],
    ['Disco virtual', `${fs.fmtSize(u.used)} / ${fs.fmtSize(u.total)}`], ['Espacio del navegador', est?.quota ? `${fs.fmtSize(est.usage || 0)} / ${fs.fmtSize(est.quota)}` : '—'],
    ['Red', online ? `En línea${conn?.effectiveType ? ' · ' + conn.effectiveType : ''}` : 'Sin conexión'], ['Encendido hace', `${Math.floor(up / 3600)} h ${Math.floor((up % 3600) / 60)} min ${up % 60} s`],
  ];
  return (
    <div className="app monitor">
      <div className="mon-top"><div className="graph"><small>Rendimiento (fps)</small><canvas ref={cv} width="520" height="90" /></div>
        <div className="stats">{stats.map(([k, v]) => <p key={k}><span>{k}</span><b>{v}</b></p>)}</div></div>
      <div className="frow head"><span>Proceso</span><span>ID</span><span>Tiempo</span><span /></div>
      <div className="procs">
        {wins.map((w) => { const s = Math.round((now - w.born) / 1000); return (
          <div key={w.id} className="frow" onDoubleClick={() => focusWin(w.id)}>
            <span><AppIcon id={w.app} s={20} />{apps()[w.app].name}<em>{w.title !== apps()[w.app].name ? w.title : ''}</em></span><span>{w.id}</span><span>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>
            <span><button className="btn sm dan" onClick={() => closeWin(w.id, true)}>Forzar cierre</button></span>
          </div>); })}
      </div>
    </div>
  );
}

export function Acerca() {
  const u = fs.usage();
  return (
    <div className="app about">
      <Mark s={70} color="var(--accent)" />
      <h2>Tovel OS</h2><span>Versión 2.0</span>
      <dl><dt>Pantalla</dt><dd>{window.innerWidth} × {window.innerHeight}</dd><dt>Procesador</dt><dd>{navigator.hardwareConcurrency || '?'} núcleos</dd><dt>Disco</dt><dd>{fs.fmtSize(u.used)} de {fs.fmtSize(u.total)}</dd><dt>Motor</dt><dd>React · Web Audio · Canvas</dd></dl>
      <small>Desarrollado por A.T. · Tovel</small>
    </div>
  );
}

/* ───────── Reloj ───────── */
const ZONES = [['Quito', 'America/Guayaquil'], ['Nueva York', 'America/New_York'], ['Ciudad de México', 'America/Mexico_City'], ['Madrid', 'Europe/Madrid'], ['Londres', 'Europe/London'], ['Tokio', 'Asia/Tokyo'], ['Buenos Aires', 'America/Argentina/Buenos_Aires'], ['Los Ángeles', 'America/Los_Angeles'], ['Sídney', 'Australia/Sydney']];
const ms = (t) => `${String(Math.floor(t / 60000)).padStart(2, '0')}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')},${String(Math.floor(t / 10) % 100).padStart(2, '0')}`;
function Face({ d, s = 150 }) {
  const h = d.getHours() % 12, m = d.getMinutes(), sec = d.getSeconds();
  const hand = (deg, len, w, c) => <line x1="50" y1="50" x2={50 + len * Math.sin((deg * Math.PI) / 180)} y2={50 - len * Math.cos((deg * Math.PI) / 180)} stroke={c} strokeWidth={w} strokeLinecap="round" />;
  return (
    <svg width={s} height={s} viewBox="0 0 100 100" className="face">
      <circle cx="50" cy="50" r="47" fill="var(--bg2)" stroke="var(--line)" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={50 + 40 * Math.sin((i * Math.PI) / 6)} y1={50 - 40 * Math.cos((i * Math.PI) / 6)} x2={50 + 44 * Math.sin((i * Math.PI) / 6)} y2={50 - 44 * Math.cos((i * Math.PI) / 6)} stroke="var(--mut)" strokeWidth={i % 3 ? 1 : 2.2} strokeLinecap="round" />)}
      {hand(h * 30 + m / 2, 24, 3.4, 'var(--fg)')}{hand(m * 6 + sec / 10, 35, 2.4, 'var(--fg)')}{hand(sec * 6, 38, 1, 'var(--accent)')}
      <circle cx="50" cy="50" r="2.6" fill="var(--accent)" />
    </svg>
  );
}
export function Reloj() {
  const [tab, setTab] = useState('mundo');
  const [zones, setZones] = useState(() => load('tovelos.relojes', ['America/Guayaquil', 'Europe/Madrid', 'Asia/Tokyo']));
  const now = useNow(1000);
  const [sw, setSw] = useState({ run: false, base: 0, t0: 0, laps: [] });
  const [tm, setTm] = useState({ min: 5, sec: 0, end: 0, left: 0, run: false });
  const [, tick] = useState(0);
  useEffect(() => { save('tovelos.relojes', zones); }, [zones]);
  useEffect(() => { if (!sw.run && !tm.run) return; const t = setInterval(() => tick((n) => n + 1), 47); return () => clearInterval(t); }, [sw.run, tm.run]);
  const elapsed = sw.base + (sw.run ? Date.now() - sw.t0 : 0);
  const left = tm.run ? Math.max(0, tm.end - Date.now()) : tm.left;
  useEffect(() => { if (tm.run && left <= 0) { setTm((t) => ({ ...t, run: false, left: 0 })); beep('done'); setTimeout(() => beep('done'), 400); notify({ title: 'Temporizador terminado', body: `Pasaron ${tm.min} min ${tm.sec} s`, app: 'reloj' }); } });
  const local = new Date();
  return (
    <div className="app clock">
      <div className="seg top">{[['mundo', 'Reloj mundial'], ['crono', 'Cronómetro'], ['temp', 'Temporizador']].map(([id, l]) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}</div>
      {tab === 'mundo' && <div className="world">
        <div className="hero"><Face d={local} /><div><b>{fmtTime(local)}</b><span>{local.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</span><em>Hora de este dispositivo</em></div></div>
        {zones.map((z) => { const name = ZONES.find((x) => x[1] === z)?.[0] || z; const d = new Date(now.toLocaleString('en-US', { timeZone: z })); const diff = Math.round((d - new Date(now.toLocaleString('en-US'))) / 3600000);
          return <p key={z}><span><b>{name}</b><em>{diff === 0 ? 'Misma hora' : `${diff > 0 ? '+' : ''}${diff} h`}</em></span><strong>{fmtTime(d)}</strong><button onClick={() => setZones(zones.filter((x) => x !== z))} aria-label="Quitar"><G n="x" s={12} w={2.4} /></button></p>; })}
        <select className="inp" value="" onChange={(e) => e.target.value && setZones([...zones, e.target.value])}><option value="">Añadir ciudad…</option>{ZONES.filter((z) => !zones.includes(z[1])).map(([n, z]) => <option key={z} value={z}>{n}</option>)}</select>
      </div>}
      {tab === 'crono' && <div className="stopw">
        <b className="digits">{ms(elapsed)}</b>
        <div className="row"><button className="btn" onClick={() => (sw.run ? setSw({ ...sw, laps: [elapsed, ...sw.laps] }) : setSw({ run: false, base: 0, t0: 0, laps: [] }))} disabled={!sw.run && !elapsed}>{sw.run ? 'Vuelta' : 'Reiniciar'}</button>
          <button className={`btn ${sw.run ? 'dan' : 'pri'}`} onClick={() => setSw(sw.run ? { ...sw, run: false, base: elapsed } : { ...sw, run: true, t0: Date.now() })}>{sw.run ? 'Detener' : 'Iniciar'}</button></div>
        <ol>{sw.laps.map((l, i) => <li key={i}><span>Vuelta {sw.laps.length - i}</span><b>{ms(l - (sw.laps[i + 1] || 0))}</b></li>)}</ol>
      </div>}
      {tab === 'temp' && <div className="stopw">
        {tm.run || left ? <b className="digits">{ms(left).slice(0, 5)}</b> : <div className="row pick"><label><input className="inp" type="number" min="0" max="180" value={tm.min} onChange={(e) => setTm({ ...tm, min: Math.max(0, +e.target.value) })} />min</label><label><input className="inp" type="number" min="0" max="59" value={tm.sec} onChange={(e) => setTm({ ...tm, sec: Math.max(0, Math.min(59, +e.target.value)) })} />s</label></div>}
        <div className="row"><button className="btn" disabled={!tm.run && !left} onClick={() => setTm({ ...tm, run: false, left: 0 })}>Cancelar</button>
          <button className={`btn ${tm.run ? 'dan' : 'pri'}`} disabled={!tm.run && !left && !(tm.min * 60 + tm.sec)} onClick={() => setTm(tm.run ? { ...tm, run: false, left } : { ...tm, run: true, end: Date.now() + (left || (tm.min * 60 + tm.sec) * 1000) })}>{tm.run ? 'Pausar' : left ? 'Continuar' : 'Iniciar'}</button></div>
        <div className="row chips">{[1, 5, 10, 25].map((m) => <button key={m} className="btn sm" onClick={() => setTm({ min: m, sec: 0, run: true, left: 0, end: Date.now() + m * 60000 })}>{m} min</button>)}</div>
      </div>}
    </div>
  );
}

/* ───────── Clima (datos reales de Open‑Meteo) ───────── */
const WX = { 0: ['Despejado', 'sun'], 1: ['Mayormente despejado', 'sun'], 2: ['Parcialmente nublado', 'part'], 3: ['Nublado', 'cloud'], 45: ['Niebla', 'fog'], 48: ['Niebla', 'fog'], 51: ['Llovizna', 'rain'], 53: ['Llovizna', 'rain'], 55: ['Llovizna', 'rain'], 61: ['Lluvia ligera', 'rain'], 63: ['Lluvia', 'rain'], 65: ['Lluvia fuerte', 'rain'], 71: ['Nieve', 'snow'], 73: ['Nieve', 'snow'], 75: ['Nieve', 'snow'], 80: ['Chubascos', 'rain'], 81: ['Chubascos', 'rain'], 82: ['Chubascos fuertes', 'rain'], 95: ['Tormenta', 'storm'], 96: ['Tormenta', 'storm'], 99: ['Tormenta', 'storm'] };
function Sky({ k, s = 40 }) {
  const cloud = <path d="M14 32a7 7 0 0 1 1-14 9 9 0 0 1 17 2 6 6 0 0 1-1 12z" fill="#E5E7EB" />;
  return (
    <svg width={s} height={s} viewBox="0 0 44 44" aria-hidden="true">
      {(k === 'sun' || k === 'part') && <circle cx={k === 'part' ? 15 : 22} cy={k === 'part' ? 14 : 22} r={k === 'part' ? 7 : 10} fill="#FDBA2D" />}
      {k !== 'sun' && cloud}
      {k === 'rain' && <path d="M15 35l-2 5M22 35l-2 5M29 35l-2 5" stroke="#60A5FA" strokeWidth="2.4" strokeLinecap="round" />}
      {k === 'storm' && <path d="M23 31l-5 7h5l-2 5 7-8h-5z" fill="#FDBA2D" />}
      {k === 'snow' && <g fill="#BFDBFE"><circle cx="15" cy="38" r="2" /><circle cx="22" cy="40" r="2" /><circle cx="29" cy="38" r="2" /></g>}
      {k === 'fog' && <path d="M10 37h24M13 41h18" stroke="#9CA3AF" strokeWidth="2.4" strokeLinecap="round" />}
    </svg>
  );
}
export function Clima() {
  const online = useOnline();
  const [city, setCity] = useState(() => load('tovelos.clima', { name: 'Quito', country: 'Ecuador', lat: -0.2298, lon: -78.525 }));
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const [w, setW] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!online) { setErr('Sin conexión a internet.'); return; }
    let off = false;
    setErr(''); setW(null);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&timezone=auto&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&hourly=temperature_2m&forecast_hours=24&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max`)
      .then((r) => r.json()).then((d) => !off && (d.current ? setW(d) : setErr('El servicio no respondió.'))).catch(() => !off && setErr('No se pudo obtener el clima.'));
    save('tovelos.clima', city);
    return () => { off = true; };
  }, [city, online]);
  const find = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    try { const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=es&name=${encodeURIComponent(q.trim())}`)).json(); setHits(d.results || []); if (!d.results) setErr(`No encontré «${q.trim()}».`); } catch { setErr('No se pudo buscar la ciudad.'); }
  };
  const cur = w?.current, [desc, icon] = WX[cur?.weather_code] || ['—', 'cloud'];
  const temps = w?.hourly?.temperature_2m || [], lo = Math.min(...temps), hi = Math.max(...temps);
  return (
    <div className="app weather">
      <form className="find" onSubmit={find}><G n="search" s={14} /><input placeholder="Buscar ciudad" value={q} onChange={(e) => { setQ(e.target.value); setHits([]); }} /></form>
      {!!hits.length && <ul className="hits">{hits.map((h) => <li key={h.id} onClick={() => { setCity({ name: h.name, country: h.country, lat: h.latitude, lon: h.longitude }); setHits([]); setQ(''); }}><b>{h.name}</b> {[h.admin1, h.country].filter(Boolean).join(', ')}</li>)}</ul>}
      {err && <div className="blank"><G n="wifi" s={32} /><b>{err}</b></div>}
      {!err && !w && <div className="blank"><i className="spin big" /><b>Consultando el clima…</b></div>}
      {w && !err && <>
        <div className="now"><Sky k={icon} s={92} /><div><span>{city.name}{city.country ? `, ${city.country}` : ''}</span><b>{Math.round(cur.temperature_2m)}°</b><em>{desc}</em></div></div>
        <div className="facts"><p><span>Sensación</span><b>{Math.round(cur.apparent_temperature)}°</b></p><p><span>Humedad</span><b>{cur.relative_humidity_2m}%</b></p><p><span>Viento</span><b>{Math.round(cur.wind_speed_10m)} km/h</b></p></div>
        <div className="hours">{temps.filter((_, i) => i % 3 === 0).map((t, i) => <p key={i}><b>{Math.round(t)}°</b><i style={{ height: 8 + ((t - lo) / (hi - lo || 1)) * 34 }} /><span>{new Date(w.hourly.time[i * 3]).getHours()} h</span></p>)}</div>
        <div className="days">{w.daily.time.map((d, i) => <p key={d}><span>{i === 0 ? 'Hoy' : new Date(d + 'T12:00').toLocaleDateString('es', { weekday: 'long' })}</span><Sky k={(WX[w.daily.weather_code[i]] || [0, 'cloud'])[1]} s={26} /><em>{w.daily.precipitation_probability_max?.[i] ?? 0}%</em><b>{Math.round(w.daily.temperature_2m_min[i])}° / {Math.round(w.daily.temperature_2m_max[i])}°</b></p>)}</div>
        <small className="muted">Datos de Open‑Meteo · actualizados {fmtTime(new Date(cur.time))}</small>
      </>}
    </div>
  );
}

/* ───────── Buscaminas ───────── */
const LEVELS = { Fácil: [9, 9, 10], Medio: [12, 12, 24], Difícil: [14, 16, 40] };
const fresh = (lv) => { const [r, c, m] = LEVELS[lv]; return { lv, r, c, m, cells: Array.from({ length: r * c }, () => ({ mine: false, open: false, flag: false, n: 0 })), state: 'ready', t0: 0, time: 0 }; };
export function Minas() {
  const [g, setG] = useState(() => fresh('Fácil'));
  const [flagMode, setFlagMode] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { if (g.state !== 'play') return; const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, [g.state]);
  const around = (i, r, c) => { const y = Math.floor(i / c), x = i % c, out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const ny = y + dy, nx = x + dx; if ((dy || dx) && ny >= 0 && ny < r && nx >= 0 && nx < c) out.push(ny * c + nx); } return out; };
  const flag = (i) => { if (g.state === 'won' || g.state === 'lost' || g.cells[i].open) return; setG({ ...g, cells: g.cells.map((x, k) => (k === i ? { ...x, flag: !x.flag } : x)) }); };
  const reveal = (i) => {
    if (g.state === 'won' || g.state === 'lost' || g.cells[i].flag || g.cells[i].open) return;
    const cells = g.cells.map((x) => ({ ...x }));
    let state = g.state, t0 = g.t0;
    if (state === 'ready') {
      const safe = new Set([i, ...around(i, g.r, g.c)]);
      let left = g.m;
      while (left) { const k = Math.floor(Math.random() * cells.length); if (!cells[k].mine && !safe.has(k)) { cells[k].mine = true; left--; } }
      cells.forEach((x, k) => { x.n = around(k, g.r, g.c).filter((a) => cells[a].mine).length; });
      state = 'play'; t0 = Date.now();
    }
    if (cells[i].mine) { cells.forEach((x) => { if (x.mine) x.open = true; }); cells[i].boom = true; beep('error'); return setG({ ...g, cells, state: 'lost', time: Date.now() - t0 }); }
    const q = [i];
    while (q.length) { const k = q.pop(); if (cells[k].open || cells[k].flag) continue; cells[k].open = true; if (!cells[k].n) q.push(...around(k, g.r, g.c)); }
    const won = cells.every((x) => x.open || x.mine);
    if (won) { beep('done'); notify({ title: '¡Ganaste!', body: `Buscaminas ${g.lv} en ${Math.round((Date.now() - t0) / 1000)} s`, app: 'minas' }); }
    setG({ ...g, cells, state: won ? 'won' : state, t0, time: won ? Date.now() - t0 : 0 });
  };
  const secs = Math.round((g.state === 'play' ? Date.now() - g.t0 : g.time) / 1000);
  const flags = g.cells.filter((x) => x.flag).length;
  const COL = ['', '#4C9AFF', '#22C55E', '#F2542D', '#A78BFA', '#FFB627', '#19B5A5', '#F472B6', '#9CA3AF'];
  return (
    <div className="app mines">
      <div className="tbar">
        <div className="seg">{Object.keys(LEVELS).map((l) => <button key={l} className={g.lv === l ? 'on' : ''} onClick={() => setG(fresh(l))}>{l}</button>)}</div><span className="grow" />
        <b className="pill"><G n="flag" s={13} /> {g.m - flags}</b><b className="pill"><G n="clock" s={13} /> {secs}</b>
        <button className={`btn ic${flagMode ? ' pri' : ''}`} onClick={() => setFlagMode(!flagMode)} title="Modo bandera (para pantallas táctiles)"><G n="flag" s={15} /></button>
        <button className="btn" onClick={() => setG(fresh(g.lv))}>{g.state === 'won' ? '¡Otra!' : g.state === 'lost' ? 'Reintentar' : 'Nueva'}</button>
      </div>
      <div className="board-wrap"><div className={`board ${g.state}`} style={{ gridTemplateColumns: `repeat(${g.c}, 1fr)`, aspectRatio: `${g.c}/${g.r}`, maxWidth: g.c * 34 }}>
        {g.cells.map((x, i) => <button key={i} className={`${x.open ? 'open' : ''}${x.boom ? ' boom' : ''}`} style={{ color: COL[x.n] }} onClick={() => (flagMode ? flag(i) : reveal(i))} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); flag(i); }}>
          {x.open ? (x.mine ? '✹' : x.n || '') : x.flag ? <G n="flag" s={14} fill /> : ''}</button>)}
      </div></div>
      <small className="muted">{g.state === 'won' ? '¡Campo despejado!' : g.state === 'lost' ? 'Pisaste una mina.' : 'Clic para abrir · clic derecho o modo bandera para marcar.'}</small>
    </div>
  );
}
void useMemo;
