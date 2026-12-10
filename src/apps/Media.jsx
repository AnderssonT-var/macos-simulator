/** Música, Fotos, Cámara y Dibujo. */
import { useEffect, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { prefs, openApp, notify, ctx, ask, beep, setTitle, confirmBox } from '../os/sys';
import { player, play, toggle, next, prev, seek, stop, addTrack, getAnalyser } from '../os/player';
import { G } from '../ui/icons';

const IMG = fs.HOME + '/Imágenes';
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stamp = () => new Date().toLocaleString('sv').replace(/[: ]/g, '-').slice(0, 19);

/** Reduce una imagen del dispositivo para que quepa en el almacenamiento del navegador. */
export function shrink(file, max = 1280, q = 0.82) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No es una imagen válida')); };
    im.src = url;
  });
}
const saveImg = (name, data) => { if (!fs.isDir(IMG)) fs.mkdir(IMG, { p: true }); return fs.write(fs.join(IMG, fs.freeName(IMG, name)), data); };

/* ───────── Música ───────── */
export function Musica({ path, _n }) {
  const st = player.use();
  const tr = st.list[st.i];
  const cv = useRef(null);
  const file = useRef(null);
  useEffect(() => () => stop(), []);
  useEffect(() => { if (path && fs.isFile(path)) play(addTrack(fs.base(path).replace(/\.\w+$/, ''), fs.read(path))); }, [path, _n]);
  useEffect(() => {
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = cv.current, an = getAnalyser();
      if (!c) return;
      const g = c.getContext('2d'), w = c.width, h = c.height, n = 40;
      g.clearRect(0, 0, w, h);
      const data = new Uint8Array(64);
      if (an && player.get().playing) an.getByteFrequencyData(data);
      g.fillStyle = player.get().list[player.get().i].color;
      for (let i = 0; i < n; i++) { const v = Math.max(3, (data[Math.floor(i * 1.3)] / 255) * h * 0.95); g.fillRect(i * (w / n) + 1, h - v, w / n - 3, v); }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  const addFiles = (files) => { let first = -1; [...files].forEach((f) => { const i = addTrack(f.name.replace(/\.\w+$/, ''), URL.createObjectURL(f)); if (first < 0) first = i; }); if (first >= 0) play(first); };
  return (
    <div className="app music">
      <aside>
        <small>Pistas</small>
        {st.list.map((t, i) => (
          <button key={t.id} className={i === st.i ? 'on' : ''} onClick={() => play(i)}>
            <i style={{ background: t.color }}>{i === st.i && st.playing ? <G n="vol" s={14} /> : <G n="music" s={14} />}</i>
            <span><b>{t.title}</b><em>{t.artist}</em></span><small>{t.dur ? mmss(t.dur) : ''}</small>
          </button>
        ))}
        <button className="btn add" onClick={() => file.current.click()}><G n="plus" s={14} /> Abrir audio de mi dispositivo</button>
        <input ref={file} type="file" accept="audio/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      </aside>
      <section style={{ '--c': tr.color }}>
        <div className="cover"><canvas ref={cv} width="400" height="170" /></div>
        <h2>{tr.title}</h2><p>{tr.artist}</p>
        <div className="seek"><span>{mmss(st.pos)}</span><input type="range" min="0" max={tr.dur || 1} step="1" value={Math.min(st.pos, tr.dur || 1)} onChange={(e) => seek(+e.target.value)} aria-label="Posición" /><span>{tr.dur ? mmss(tr.dur) : '--:--'}</span></div>
        <div className="ctl">
          <button onClick={prev} aria-label="Anterior"><G n="prev" s={24} fill /></button>
          <button className="big" onClick={toggle} aria-label="Reproducir o pausar"><G n={st.playing ? 'pause' : 'play'} s={28} fill /></button>
          <button onClick={() => next()} aria-label="Siguiente"><G n="next" s={24} fill /></button>
        </div>
        <label className="range"><G n="vol" s={15} /><input type="range" min="0" max="1" step="0.01" value={prefs.use((p) => p.volume)} onChange={(e) => prefs.set({ volume: +e.target.value })} aria-label="Volumen" /></label>
        <small className="muted">Las pistas incluidas son originales y suenan generadas en vivo.</small>
      </section>
    </div>
  );
}

/* ───────── Fotos ───────── */
export function Fotos({ win, path, _n }) {
  fs.fsStore.use((s) => s.v);
  const [open, setOpen] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const file = useRef(null);
  const list = [];
  fs.walk(fs.HOME, (p, n) => { if (n.t === 'f' && fs.kind(p) === 'img' && !p.startsWith(fs.TRASH)) list.push({ path: p, name: fs.base(p), m: n.m }); });
  list.sort((a, b) => b.m - a.m);
  useEffect(() => { if (path) { setOpen(path); setZoom(1); setRot(0); } }, [path, _n]);
  const i = list.findIndex((x) => x.path === open);
  const cur = list[i];
  useEffect(() => setTitle(win.id, cur ? cur.name : 'Fotos'), [cur, win.id]);
  const step = (d) => { const n = list[(i + d + list.length) % list.length]; if (n) { setOpen(n.path); setZoom(1); setRot(0); } };
  const add = async (files) => { for (const f of files) try { saveImg(f.name.replace(/\.\w+$/, '') + '.jpg', await shrink(f)); } catch (e) { notify({ title: 'No se pudo importar', body: e.message }); } };
  const wall = (p) => { prefs.set({ wallpaper: 'propio', customWall: fs.read(p) }); notify({ title: 'Fondo cambiado', body: fs.base(p), app: 'fotos' }); };
  const del = (p) => { fs.trash(p); beep('trash'); if (open === p) setOpen(null); };
  const menu = (it) => (e) => ctx(e, [{ label: 'Abrir', on: () => setOpen(it.path) }, { label: 'Usar como fondo', on: () => wall(it.path) }, { label: 'Descargar', on: () => fs.download(it.path) }, { label: 'Mostrar en Archivos', on: () => openApp('archivos', { path: fs.parent(it.path) }) }, { sep: 1 }, { label: 'Mover a la papelera', danger: 1, on: () => del(it.path) }]);

  if (cur) return (
    <div className="app photos view" tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'Escape') setOpen(null); }}>
      <div className="tbar">
        <button className="btn" onClick={() => setOpen(null)}><G n="back" s={15} /> Todas</button><span className="grow" />
        <button className="btn ic" onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))} title="Alejar"><G n="minus" s={15} /></button>
        <small>{Math.round(zoom * 100)}%</small>
        <button className="btn ic" onClick={() => setZoom((z) => Math.min(4, z + 0.25))} title="Acercar"><G n="plus" s={15} /></button>
        <button className="btn ic" onClick={() => setRot((r) => r + 90)} title="Girar"><G n="rot" s={15} /></button>
        <button className="btn ic" onClick={() => wall(cur.path)} title="Usar como fondo"><G n="image" s={15} /></button>
        <button className="btn ic" onClick={() => fs.download(cur.path)} title="Descargar"><G n="download" s={15} /></button>
        <button className="btn ic" onClick={() => del(cur.path)} title="Papelera"><G n="trash" s={15} /></button>
      </div>
      <div className="stage">
        {list.length > 1 && <button className="nav l" onClick={() => step(-1)} aria-label="Anterior"><G n="back" s={20} /></button>}
        <img src={fs.read(cur.path)} alt={cur.name} style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }} draggable={false} />
        {list.length > 1 && <button className="nav r" onClick={() => step(1)} aria-label="Siguiente"><G n="fwd" s={20} /></button>}
      </div>
    </div>
  );
  return (
    <div className="app photos" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))); }}>
      <div className="tbar"><b>{list.length} {list.length === 1 ? 'foto' : 'fotos'}</b><span className="grow" />
        <button className="btn" onClick={() => openApp('camara')}><G n="cam" s={15} /> Cámara</button>
        <button className="btn pri" onClick={() => file.current.click()}><G n="upload" s={15} /> Importar</button>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { add([...e.target.files]); e.target.value = ''; }} /></div>
      {list.length ? <div className="pgrid">{list.map((it) => <button key={it.path} style={{ backgroundImage: `url(${fs.read(it.path)})` }} onClick={() => { setOpen(it.path); setZoom(1); setRot(0); }} onContextMenu={menu(it)} aria-label={it.name} />)}</div>
        : <div className="blank"><G n="image" s={36} /><b>Tu galería está vacía</b><span>Importa imágenes, toma una foto con la Cámara o guarda un dibujo.</span></div>}
    </div>
  );
}

/* ───────── Cámara ───────── */
export function Camara() {
  const video = useRef(null);
  const stream = useRef(null);
  const [state, setState] = useState('ask');
  const [front, setFront] = useState(true);
  const [mirror, setMirror] = useState(true);
  const [flash, setFlash] = useState(false);
  const [last, setLast] = useState(null);
  const [count, setCount] = useState(0);
  const start = async () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    if (!navigator.mediaDevices?.getUserMedia) return setState('none');
    setState('wait');
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: front ? 'user' : 'environment', width: { ideal: 1280 } }, audio: false });
      video.current.srcObject = stream.current;
      await video.current.play();
      setState('on');
    } catch (e) { setState(e.name === 'NotAllowedError' ? 'denied' : 'none'); }
  };
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => { if (state !== 'ask') start(); }, [front]); // eslint-disable-line
  const shoot = () => {
    const v = video.current, k = Math.min(1, 1000 / v.videoWidth);
    const c = document.createElement('canvas');
    c.width = v.videoWidth * k; c.height = v.videoHeight * k;
    const g = c.getContext('2d');
    if (mirror && front) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.drawImage(v, 0, 0, c.width, c.height);
    try { const p = saveImg(`Foto ${stamp()}.jpg`, c.toDataURL('image/jpeg', 0.82)); setLast(p); } catch (e) { notify({ title: 'No se pudo guardar', body: e.message }); }
    setFlash(true); beep('click'); setTimeout(() => setFlash(false), 180);
  };
  const timer = () => { let n = 3; setCount(n); const t = setInterval(() => { n--; setCount(n); if (n <= 0) { clearInterval(t); shoot(); } }, 1000); };
  return (
    <div className="app camera">
      <video ref={video} playsInline muted style={{ transform: mirror && front ? 'scaleX(-1)' : 'none', opacity: state === 'on' ? 1 : 0 }} />
      {state !== 'on' && <div className="blank">
        <G n="cam" s={40} />
        {state === 'ask' && <><b>Cámara</b><span>Usa la cámara real de tu dispositivo. Las fotos se guardan en Imágenes.</span><button className="btn pri" onClick={start}>Activar cámara</button></>}
        {state === 'wait' && <b>Esperando permiso…</b>}
        {state === 'denied' && <><b>Permiso denegado</b><span>Permite el uso de la cámara en tu navegador y vuelve a intentar.</span><button className="btn" onClick={start}>Reintentar</button></>}
        {state === 'none' && <><b>No se encontró una cámara</b><span>Este dispositivo o navegador no ofrece cámara.</span></>}
      </div>}
      {flash && <i className="flash" />}
      {count > 0 && <b className="count">{count}</b>}
      {state === 'on' && <div className="cam-bar">
        <button onClick={() => setMirror(!mirror)} title="Espejo" className={mirror ? 'on' : ''}><G n="rot" s={18} /></button>
        <button onClick={timer} title="Temporizador de 3 s"><G n="clock" s={18} /></button>
        <button className="shot" onClick={shoot} aria-label="Tomar foto" />
        <button onClick={() => setFront(!front)} title="Cambiar de cámara"><G n="refresh" s={18} /></button>
        {last ? <button className="thumb" style={{ backgroundImage: `url(${fs.read(last)})` }} onClick={() => openApp('fotos', { path: last })} aria-label="Ver última foto" /> : <span className="thumb" />}
      </div>}
    </div>
  );
}

/* ───────── Dibujo ───────── */
const PAL = ['#14161A', '#F4EEE4', '#F2542D', '#FFB627', '#19B5A5', '#4C9AFF', '#A78BFA', '#F472B6', '#22C55E', '#8B5A2B'];
const TOOLS = [['pincel', 'edit', 'Pincel'], ['goma', 'x', 'Borrador'], ['linea', 'minus', 'Línea'], ['rect', 'max', 'Rectángulo'], ['elipse', 'globe', 'Elipse'], ['bote', 'down', 'Relleno']];
export function Dibujo() {
  const cv = useRef(null);
  const [tool, setTool] = useState('pincel');
  const [color, setColor] = useState(PAL[2]);
  const [size, setSize] = useState(6);
  const hist = useRef({ list: [], i: -1 });
  const [, bump] = useState(0);
  const W = 960, H = 600;
  const g = () => cv.current.getContext('2d', { willReadFrequently: true });
  const snap = () => { const h = hist.current; h.list = h.list.slice(0, h.i + 1); h.list.push(g().getImageData(0, 0, W, H)); if (h.list.length > 25) h.list.shift(); h.i = h.list.length - 1; bump((n) => n + 1); };
  useEffect(() => { const c = g(); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); snap(); }, []); // eslint-disable-line
  const move = (d) => { const h = hist.current; const n = h.i + d; if (n < 0 || n >= h.list.length) return; h.i = n; g().putImageData(h.list[n], 0, 0); bump((x) => x + 1); };
  const pt = (e) => { const r = cv.current.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const fill = (x, y) => {
    const c = g(), im = c.getImageData(0, 0, W, H), d = im.data;
    x = Math.floor(x); y = Math.floor(y);
    const at = (px, py) => (py * W + px) * 4, s = at(x, y), t = [d[s], d[s + 1], d[s + 2]];
    const n = parseInt(color.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255];
    if (t.every((v, k) => Math.abs(v - rgb[k]) < 3)) return;
    const ok = (p) => Math.abs(d[p] - t[0]) + Math.abs(d[p + 1] - t[1]) + Math.abs(d[p + 2] - t[2]) < 60;
    const stack = [[x, y]];
    while (stack.length) {
      let [px, py] = stack.pop();
      while (px >= 0 && ok(at(px, py))) px--;
      px++;
      let up = false, dn = false;
      while (px < W && ok(at(px, py))) {
        const p = at(px, py); d[p] = rgb[0]; d[p + 1] = rgb[1]; d[p + 2] = rgb[2]; d[p + 3] = 255;
        if (py > 0) { const o = ok(at(px, py - 1)); if (o && !up) stack.push([px, py - 1]); up = o; }
        if (py < H - 1) { const o = ok(at(px, py + 1)); if (o && !dn) stack.push([px, py + 1]); dn = o; }
        px++;
      }
    }
    c.putImageData(im, 0, 0);
  };
  const down = (e) => {
    e.preventDefault();
    const c = g(), [x0, y0] = pt(e);
    if (tool === 'bote') { fill(x0, y0); return snap(); }
    cv.current.setPointerCapture(e.pointerId);
    const base = c.getImageData(0, 0, W, H);
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = tool === 'goma' ? size * 3 : size; c.strokeStyle = tool === 'goma' ? '#fff' : color;
    let [lx, ly] = [x0, y0];
    if (tool === 'pincel' || tool === 'goma') { c.beginPath(); c.arc(x0, y0, c.lineWidth / 2, 0, 7); c.fillStyle = c.strokeStyle; c.fill(); }
    const mv = (ev) => {
      const [x, y] = pt(ev);
      if (tool === 'pincel' || tool === 'goma') { c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke(); [lx, ly] = [x, y]; return; }
      c.putImageData(base, 0, 0); c.beginPath();
      if (tool === 'linea') { c.moveTo(x0, y0); c.lineTo(x, y); }
      else if (tool === 'rect') c.rect(x0, y0, x - x0, y - y0);
      else c.ellipse((x0 + x) / 2, (y0 + y) / 2, Math.abs(x - x0) / 2, Math.abs(y - y0) / 2, 0, 0, 7);
      c.stroke();
    };
    const up = () => { cv.current?.removeEventListener('pointermove', mv); cv.current?.removeEventListener('pointerup', up); cv.current?.removeEventListener('pointercancel', up); snap(); };
    cv.current.addEventListener('pointermove', mv); cv.current.addEventListener('pointerup', up); cv.current.addEventListener('pointercancel', up);
  };
  const clear = async () => { if (!(await confirmBox('¿Borrar todo el dibujo?', '', { ok: 'Borrar', danger: 1 }))) return; const c = g(); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); snap(); };
  const save = async () => { const name = await ask('Nombre del dibujo', `Dibujo ${stamp().slice(0, 10)}.jpg`); if (!name) return; try { const p = saveImg(/\.(jpe?g|png)$/i.test(name) ? name : name + '.jpg', cv.current.toDataURL('image/jpeg', 0.9)); notify({ title: 'Dibujo guardado', body: fs.pretty(p), app: 'dibujo' }); } catch (e) { notify({ title: 'No se pudo guardar', body: e.message }); } };
  const dl = () => { const a = document.createElement('a'); a.download = 'dibujo.png'; a.href = cv.current.toDataURL('image/png'); a.click(); };
  const h = hist.current;
  return (
    <div className="app paint">
      <div className="tbar">
        {TOOLS.map(([id, ic, name]) => <button key={id} className={`btn ic${tool === id ? ' pri' : ''}`} onClick={() => setTool(id)} title={name}><G n={ic} s={15} /></button>)}
        <i className="vsep" />
        <button className="btn ic" disabled={h.i <= 0} onClick={() => move(-1)} title="Deshacer"><G n="undo" s={15} /></button>
        <button className="btn ic" disabled={h.i >= h.list.length - 1} onClick={() => move(1)} title="Rehacer"><G n="redo" s={15} /></button>
        <button className="btn ic" onClick={clear} title="Borrar todo"><G n="trash" s={15} /></button>
        <span className="grow" />
        <button className="btn ic" onClick={dl} title="Descargar PNG"><G n="download" s={15} /></button>
        <button className="btn pri" onClick={save}><G n="disk" s={15} /> Guardar</button>
      </div>
      <div className="paint-opts">
        {PAL.map((c) => <button key={c} className={color === c ? 'on' : ''} style={{ background: c }} onClick={() => { setColor(c); if (tool === 'goma') setTool('pincel'); }} aria-label={`Color ${c}`} />)}
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Otro color" />
        <label className="range"><i style={{ width: Math.max(4, size), height: Math.max(4, size), background: color }} /><input type="range" min="1" max="40" value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Grosor" /></label>
      </div>
      <div className="canvas-wrap"><canvas ref={cv} width={W} height={H} onPointerDown={down} style={{ cursor: 'crosshair' }} /></div>
    </div>
  );
}
