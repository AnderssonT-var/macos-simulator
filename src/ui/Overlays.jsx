/** Menú contextual, diálogos, avisos emergentes, arranque, bloqueo y escritorio. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { sys, prefs, openApp, openPath, closeMenu, dismiss, ctx, ask, confirmBox, notify, unlock, reboot, fmtTime, beep, audio, apps } from '../os/sys';
import { AppIcon, FileIcon, G, Mark } from './icons';
import { useNow } from './Chrome';

/* ───────── Menú contextual ───────── */
export function ContextMenu() {
  const menu = sys.use((s) => s.menu);
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    if (!menu || !ref.current) return setPos(null);
    const r = ref.current.getBoundingClientRect();
    setPos({ left: Math.max(6, Math.min(menu.x, window.innerWidth - r.width - 6)), top: Math.max(6, Math.min(menu.y, window.innerHeight - r.height - 6)) });
  }, [menu]);
  useEffect(() => {
    if (!menu) return;
    const off = (e) => { if (!ref.current?.contains(e.target)) closeMenu(); };
    const t = setTimeout(() => window.addEventListener('pointerdown', off), 0);
    window.addEventListener('blur', closeMenu);
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', off); window.removeEventListener('blur', closeMenu); };
  }, [menu]);
  if (!menu) return null;
  return (
    <ul className="ctx" ref={ref} style={pos || { left: menu.x, top: menu.y, visibility: 'hidden' }} role="menu" onContextMenu={(e) => e.preventDefault()}>
      {menu.items.map((it, i) => it.sep ? <li key={i} className="sep" /> : (
        <li key={i} role="menuitem" className={`${it.disabled ? 'off' : ''}${it.danger ? ' danger' : ''}`} onClick={() => { if (it.disabled) return; closeMenu(); it.on?.(); }}>
          <span className="chk">{it.check && <G n="check" s={12} w={2.6} />}</span>{it.label}{it.hint && <kbd>{it.hint}</kbd>}
        </li>
      ))}
    </ul>
  );
}

/* ───────── Selector de archivos ───────── */
function FilePicker({ d }) {
  const [dir, setDir] = useState(fs.isDir(d.dir) ? d.dir : fs.HOME);
  const [name, setName] = useState(d.name || '');
  const [sel, setSel] = useState(null);
  fs.fsStore.use((s) => s.v);
  const list = fs.ls(dir).filter((e) => e.dir || !d.kinds || d.kinds.includes(fs.kind(e.path)));
  const save = d.mode === 'save';
  const done = async () => {
    if (save) {
      if (!name.trim()) return;
      const p = fs.join(dir, name.trim());
      if (fs.isDir(p)) return setDir(p);
      if (fs.exists(p) && !(await confirmInline(`«${name.trim()}» ya existe. ¿Reemplazarlo?`))) return;
      d.resolve(p);
    } else if (sel) d.resolve(sel);
  };
  const confirmInline = (msg) => Promise.resolve(window.confirm(msg));
  const places = [['Inicio', fs.HOME], ['Escritorio', fs.HOME + '/Escritorio'], ['Documentos', fs.HOME + '/Documentos'], ['Imágenes', fs.HOME + '/Imágenes'], ['Proyectos', fs.HOME + '/Proyectos']];
  return (
    <div className="dlg file">
      <h3>{d.title || (save ? 'Guardar como' : 'Abrir archivo')}</h3>
      <div className="fp-bar">
        <button className="btn ic" disabled={dir === '/'} onClick={() => setDir(fs.parent(dir))}><G n="up" s={15} /></button>
        <select value={places.some((p) => p[1] === dir) ? dir : ''} onChange={(e) => e.target.value && setDir(e.target.value)}>
          {!places.some((p) => p[1] === dir) && <option value="">{fs.pretty(dir)}</option>}
          {places.map(([l, p]) => <option key={p} value={p}>{l}</option>)}
        </select>
      </div>
      <ul className="fp-list">
        {list.map((e) => (
          <li key={e.path} className={sel === e.path ? 'on' : ''} onClick={() => { setSel(e.dir ? null : e.path); if (!e.dir && save) setName(e.name); }} onDoubleClick={() => (e.dir ? setDir(e.path) : d.resolve(e.path))}>
            <FileIcon kind={e.dir ? 'dir' : fs.kind(e.path)} s={22} /><span>{e.name}</span>{e.dir && <button className="btn sm" onClick={(ev) => { ev.stopPropagation(); setDir(e.path); }}>Abrir</button>}
          </li>
        ))}
        {!list.length && <li className="empty">Carpeta vacía</li>}
      </ul>
      {save && <input className="inp" autoFocus placeholder="Nombre del archivo" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && done()} />}
      <div className="dlg-act">
        <button className="btn" onClick={() => d.resolve(null)}>Cancelar</button>
        <button className="btn pri" disabled={save ? !name.trim() : !sel} onClick={done}>{save ? 'Guardar' : 'Abrir'}</button>
      </div>
    </div>
  );
}

export function Dialogs() {
  const d = sys.use((s) => s.dialog);
  const [val, setVal] = useState('');
  useEffect(() => { if (d?.type === 'ask') setVal(d.value || ''); }, [d]);
  useEffect(() => {
    if (!d) return;
    const key = (e) => { if (e.key === 'Escape') d.resolve(d.type === 'alert' ? true : d.type === 'confirm' ? false : null); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [d]);
  if (!d) return null;
  return (
    <div className="scrim modal">
      {d.type === 'file' ? <FilePicker d={d} key={d.title} /> : (
        <form className="dlg" onSubmit={(e) => { e.preventDefault(); d.resolve(d.type === 'ask' ? val.trim() || null : true); }}>
          <h3>{d.title}</h3>
          {d.body && <p>{d.body}</p>}
          {d.type === 'ask' && <input className="inp" autoFocus value={val} onChange={(e) => setVal(e.target.value)} onFocus={(e) => { const i = e.target.value.lastIndexOf('.'); e.target.setSelectionRange(0, i > 0 ? i : e.target.value.length); }} placeholder={d.placeholder} type={d.password ? 'password' : 'text'} />}
          <div className="dlg-act">
            {d.type !== 'alert' && <button type="button" className="btn" onClick={() => d.resolve(d.type === 'confirm' ? false : null)}>Cancelar</button>}
            <button className={`btn ${d.danger ? 'dan' : 'pri'}`} autoFocus={d.type !== 'ask'}>{d.ok || 'Aceptar'}</button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ───────── Avisos emergentes ───────── */
export function Toasts() {
  const toasts = sys.use((s) => s.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast" onClick={() => dismiss(t.id)}>
          <AppIcon id={apps()[t.app] ? t.app : 'acerca'} s={30} />
          <div><b>{t.title}</b><span>{t.body}</span></div>
        </div>
      ))}
    </div>
  );
}

/* ───────── Arranque, bloqueo y apagado ───────── */
export function Boot() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let v = 0;
    const t = setInterval(() => { v = Math.min(100, v + 4 + Math.random() * 9); setP(v); if (v >= 100) { clearInterval(t); setTimeout(() => sys.set({ phase: 'lock' }), 260); } }, 90);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="boot">
      <Mark s={86} color="#F2542D" />
      <div className="boot-bar"><i style={{ width: p + '%' }} /></div>
      <small>Tovel OS</small>
      <em>Desarrollado por A.T.</em>
    </div>
  );
}

export function Lock() {
  const p = prefs.use();
  const now = useNow(1000);
  const [pw, setPw] = useState('');
  const [bad, setBad] = useState(false);
  const enter = (e) => {
    e?.preventDefault();
    if (p.pass && pw !== p.pass) { setBad(true); setPw(''); beep('error'); return setTimeout(() => setBad(false), 500); }
    audio();
    unlock();
    beep('done');
    if (!p.seen) { prefs.set({ seen: true }); setTimeout(() => notify({ title: 'Bienvenido a Tovel OS', body: 'Abre «Léeme» en el escritorio o pulsa Ctrl + K para buscar.' }), 900); }
  };
  useEffect(() => {
    if (p.pass) return;
    const k = (e) => (e.key === 'Enter' || e.key === ' ') && enter();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="lock" onClick={() => !p.pass && enter()}>
      <div className="lock-time"><span>{now.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</span><b>{fmtTime(now, p.h24)}</b></div>
      <form className={`lock-user${bad ? ' bad' : ''}`} onSubmit={enter} onClick={(e) => e.stopPropagation()}>
        <i className="avatar big">{p.user.trim()[0]?.toUpperCase() || 'T'}</i>
        <b>{p.user}</b>
        {p.pass ? <input autoFocus type="password" placeholder="Contraseña" value={pw} onChange={(e) => setPw(e.target.value)} /> : <button className="btn pri" autoFocus>Entrar</button>}
        <small>{p.pass ? 'Escribe tu contraseña y pulsa Intro' : 'Pulsa Intro o toca la pantalla'}</small>
      </form>
    </div>
  );
}

export function Off() {
  return (
    <div className="off">
      <button onClick={reboot} aria-label="Encender"><G n="power" s={30} /></button>
      <small>Pulsa para encender</small>
    </div>
  );
}

/* ───────── Escritorio ───────── */
export function DesktopIcons() {
  fs.fsStore.use((s) => s.v);
  const [sel, setSel] = useState(null);
  const dir = fs.HOME + '/Escritorio';
  const list = fs.isDir(dir) ? fs.ls(dir) : [];
  const newItem = async (folder) => {
    const name = await ask(folder ? 'Nombre de la carpeta' : 'Nombre del archivo', folder ? 'Carpeta nueva' : 'documento.txt');
    if (!name) return;
    try { folder ? fs.mkdir(fs.join(dir, name)) : fs.write(fs.join(dir, fs.freeName(dir, name)), ''); } catch (e) { notify({ title: 'No se pudo crear', body: e.message }); }
  };
  const deskMenu = (e) => ctx(e, [
    { label: 'Carpeta nueva', on: () => newItem(true) },
    { label: 'Archivo de texto nuevo', on: () => newItem(false) },
    { sep: 1 },
    { label: 'Abrir Terminal aquí', on: () => openApp('terminal', { cwd: dir }) },
    { label: 'Ver en Archivos', on: () => openApp('archivos', { path: dir }) },
    { sep: 1 },
    { label: 'Cambiar fondo…', on: () => openApp('ajustes', { tab: 'fondo' }) },
    { label: 'Ajustes…', on: () => openApp('ajustes') },
  ]);
  const itemMenu = (it) => (e) => {
    setSel(it.path);
    ctx(e, [
      { label: 'Abrir', on: () => openPath(it.path) },
      { label: 'Cambiar nombre', on: async () => { const n = await ask('Nuevo nombre', it.name); if (n && n !== it.name) try { fs.mv(it.path, fs.join(dir, n)); } catch (er) { notify({ title: 'No se pudo', body: er.message }); } } },
      !it.dir && { label: 'Descargar a mi dispositivo', on: () => fs.download(it.path) },
      { sep: 1 },
      { label: 'Mover a la papelera', danger: 1, on: () => { fs.trash(it.path); beep('trash'); } },
    ]);
  };
  return (
    <div className="desk" onContextMenu={deskMenu} onPointerDown={(e) => e.target === e.currentTarget && setSel(null)}
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const raw = e.dataTransfer.getData('text/tovel-paths'); if (raw) JSON.parse(raw).forEach((p) => { if (fs.parent(p) !== dir) try { fs.mv(p, fs.join(dir, fs.freeName(dir, fs.base(p)))); } catch (er) { notify({ title: 'No se pudo mover', body: er.message }); } }); [...e.dataTransfer.files].forEach((f) => fs.importFile(f, dir).catch((er) => notify({ title: 'No se pudo copiar', body: er.message }))); }}>
      {list.map((it) => {
        const k = it.dir ? 'dir' : fs.kind(it.path);
        return (
          <button key={it.path} className={`dicon${sel === it.path ? ' on' : ''}`} onClick={(e) => { setSel(it.path); if (e.detail === 0 || matchMedia('(pointer: coarse)').matches) openPath(it.path); }} onDoubleClick={() => openPath(it.path)} onContextMenu={itemMenu(it)}>
            <FileIcon kind={k} s={50} thumb={k === 'img' ? fs.read(it.path) : null} />
            <span>{it.name}</span>
          </button>
        );
      })}
    </div>
  );
}
