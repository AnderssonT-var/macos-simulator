import { useEffect, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { sys, openApp, openPath, setTitle, ctx, ask, confirmBox, alertBox, notify, beep } from '../os/sys';
import { FileIcon, G } from '../ui/icons';

const PLACES = [
  ['Inicio', fs.HOME, 'home'], ['Escritorio', fs.HOME + '/Escritorio', 'grid'], ['Documentos', fs.HOME + '/Documentos', 'file'],
  ['Descargas', fs.HOME + '/Descargas', 'download'], ['Imágenes', fs.HOME + '/Imágenes', 'image'], ['Música', fs.HOME + '/Música', 'music'],
  ['Proyectos', fs.HOME + '/Proyectos', 'code'], ['Sistema', '/', 'disk'], ['Papelera', fs.TRASH, 'trash'],
];
const say = (title) => (e) => notify({ title, body: e.message });

export default function Archivos({ win, path: start = fs.HOME, active }) {
  const [hist, setHist] = useState({ list: [fs.isDir(start) ? start : fs.HOME], i: 0 });
  const [view, setView] = useState('grid');
  const [sel, setSel] = useState([]);
  const [q, setQ] = useState('');
  const [over, setOver] = useState(null);
  const input = useRef(null);
  fs.fsStore.use((s) => s.v);
  const clip = sys.use((s) => s.clip);
  const dir = fs.isDir(hist.list[hist.i]) ? hist.list[hist.i] : fs.HOME;
  const inTrash = dir === fs.TRASH || dir.startsWith(fs.TRASH + '/');
  const coarse = matchMedia('(pointer: coarse)').matches;

  const go = (p) => { setHist((h) => ({ list: [...h.list.slice(0, h.i + 1), p], i: h.i + 1 })); setSel([]); setQ(''); };
  const nav = (d) => { setHist((h) => ({ ...h, i: Math.max(0, Math.min(h.list.length - 1, h.i + d)) })); setSel([]); };
  useEffect(() => setTitle(win.id, dir === fs.HOME ? 'Inicio' : dir === fs.TRASH ? 'Papelera' : fs.base(dir)), [dir, win.id]);

  let items = [];
  if (q.trim()) fs.walk(dir, (p, n) => { if (p !== dir && fs.base(p).toLowerCase().includes(q.trim().toLowerCase())) items.push({ name: fs.base(p), path: p, dir: n.t === 'd', size: fs.size(n), m: n.m, count: n.t === 'd' ? Object.keys(n.c).length : 0 }); });
  else items = fs.ls(dir);

  const open = (it) => (it.dir ? go(it.path) : inTrash ? notify({ title: 'Está en la papelera', body: 'Restaura el archivo para abrirlo.' }) : openPath(it.path));
  const create = async (folder) => {
    const name = await ask(folder ? 'Nombre de la carpeta' : 'Nombre del archivo', folder ? 'Carpeta nueva' : 'sin título.txt');
    if (!name) return;
    try { folder ? fs.mkdir(fs.join(dir, name)) : fs.write(fs.join(dir, fs.freeName(dir, name)), ''); } catch (e) { say('No se pudo crear')(e); }
  };
  const rename = async (it) => { const n = await ask('Nuevo nombre', it.name); if (n && n !== it.name) try { fs.mv(it.path, fs.join(fs.parent(it.path), n)); setSel([]); } catch (e) { say('No se pudo cambiar el nombre')(e); } };
  const remove = async (paths) => {
    if (!paths.length) return;
    if (inTrash && !(await confirmBox(`¿Borrar ${paths.length > 1 ? paths.length + ' elementos' : '«' + fs.base(paths[0]) + '»'} para siempre?`, 'Esta acción no se puede deshacer.', { ok: 'Borrar', danger: 1 }))) return;
    paths.forEach((p) => { try { fs.trash(p); } catch (e) { say('No se pudo borrar')(e); } });
    beep('trash'); setSel([]);
  };
  const paste = () => {
    if (!clip) return;
    clip.paths.forEach((p) => { try { const dest = fs.join(dir, fs.freeName(dir, fs.base(p))); clip.cut ? fs.mv(p, dest) : fs.cp(p, dest); } catch (e) { say('No se pudo pegar')(e); } });
    if (clip.cut) sys.set({ clip: null });
  };
  const upload = (files) => [...files].forEach((f) => fs.importFile(f, dir).then(() => beep('note')).catch(say('No se pudo copiar')));
  const info = (it) => alertBox(it.name, `Tipo: ${it.dir ? 'Carpeta' : (fs.ext(it.path) || 'archivo').toUpperCase()}\nTamaño: ${fs.fmtSize(it.size)}${it.dir ? ` · ${it.count} elementos` : ''}\nUbicación: ${fs.pretty(fs.parent(it.path))}\nModificado: ${new Date(it.m).toLocaleString('es')}`);

  const itemMenu = (it) => (e) => {
    const paths = sel.includes(it.path) ? sel : [it.path];
    setSel(paths);
    ctx(e, inTrash ? [
      { label: 'Restaurar', on: () => paths.forEach((p) => { try { fs.restore(p); } catch (er) { say('No se pudo restaurar')(er); } }) },
      { label: 'Borrar para siempre', danger: 1, on: () => remove(paths) },
    ] : [
      { label: 'Abrir', on: () => open(it) },
      !it.dir && fs.kind(it.path) !== 'text' && !fs.isData(fs.read(it.path)) && { label: 'Abrir en el Editor', on: () => openApp('editor', { path: it.path }) },
      it.dir && { label: 'Abrir Terminal aquí', on: () => openApp('terminal', { cwd: it.path }) },
      { sep: 1 },
      { label: 'Cambiar nombre', on: () => rename(it), disabled: paths.length > 1, hint: 'F2' },
      { label: 'Duplicar', on: () => paths.forEach((p) => fs.cp(p, fs.join(fs.parent(p), fs.freeName(fs.parent(p), fs.base(p))))) },
      { label: 'Copiar', on: () => sys.set({ clip: { paths, cut: false } }) },
      { label: 'Cortar', on: () => sys.set({ clip: { paths, cut: true } }) },
      !it.dir && { label: 'Descargar a mi dispositivo', on: () => paths.filter(fs.isFile).forEach(fs.download) },
      { label: 'Información', on: () => info(it) },
      { sep: 1 },
      { label: 'Mover a la papelera', danger: 1, on: () => remove(paths), hint: 'Supr' },
    ]);
  };
  const bgMenu = (e) => ctx(e, inTrash ? [{ label: 'Vaciar papelera', danger: 1, disabled: !items.length, on: emptyTrash }] : [
    { label: 'Carpeta nueva', on: () => create(true) },
    { label: 'Archivo nuevo', on: () => create(false) },
    { label: 'Subir desde mi dispositivo…', on: () => input.current.click() },
    { sep: 1 },
    { label: `Pegar${clip ? ` (${clip.paths.length})` : ''}`, on: paste, disabled: !clip },
    { label: 'Abrir Terminal aquí', on: () => openApp('terminal', { cwd: dir }) },
  ]);
  const emptyTrash = async () => (await confirmBox('¿Vaciar la papelera?', 'Los archivos se borrarán para siempre.', { ok: 'Vaciar', danger: 1 })) && fs.emptyTrash();

  const key = (e) => {
    if (e.target.tagName === 'INPUT') return;
    const cur = items.filter((i) => sel.includes(i.path));
    if (e.key === 'Delete' || (e.key === 'Backspace' && e.metaKey)) remove(sel);
    else if (e.key === 'Enter' && cur[0]) open(cur[0]);
    else if (e.key === 'F2' && cur[0]) rename(cur[0]);
    else if (e.key === 'Backspace' && dir !== '/') go(fs.parent(dir));
    else if ((e.ctrlKey || e.metaKey) && e.key === 'c' && sel.length) sys.set({ clip: { paths: sel, cut: false } });
    else if ((e.ctrlKey || e.metaKey) && e.key === 'x' && sel.length) sys.set({ clip: { paths: sel, cut: true } });
    else if ((e.ctrlKey || e.metaKey) && e.key === 'v') paste();
    else if ((e.ctrlKey || e.metaKey) && e.key === 'a') { e.preventDefault(); setSel(items.map((i) => i.path)); }
    else if (e.key.startsWith('Arrow') && items.length) { const i = items.findIndex((x) => x.path === sel[0]); const n = items[Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1)))]; setSel([n.path]); e.preventDefault(); }
  };
  const dropOn = (target) => (e) => {
    e.preventDefault(); e.stopPropagation(); setOver(null);
    if (e.dataTransfer.files.length) return [...e.dataTransfer.files].forEach((f) => fs.importFile(f, target).catch(say('No se pudo copiar')));
    const raw = e.dataTransfer.getData('text/tovel-paths');
    if (!raw) return;
    JSON.parse(raw).forEach((p) => { if (fs.parent(p) !== target && p !== target) try { target === fs.TRASH ? fs.trash(p) : fs.mv(p, target); } catch (er) { say('No se pudo mover')(er); } });
    setSel([]);
  };
  const crumbs = dir === '/' ? [] : dir.split('/').filter(Boolean);
  const u = fs.usage();

  return (
    <div className="app files" tabIndex={0} onKeyDown={key}>
      <aside className="side">
        <small>Lugares</small>
        {PLACES.map(([label, p, icon]) => (
          <button key={p} className={`${dir === p ? 'on' : ''}${over === p ? ' drop' : ''}`} onClick={() => go(p)} onDragOver={(e) => { e.preventDefault(); setOver(p); }} onDragLeave={() => setOver(null)} onDrop={dropOn(p)}>
            <G n={icon} s={16} />{label}
          </button>
        ))}
        <div className="side-foot"><i><b style={{ width: `${Math.min(100, (u.used / u.total) * 100)}%` }} /></i>{fs.fmtSize(u.used)} de {fs.fmtSize(u.total)}</div>
      </aside>
      <div className="main">
        <div className="tbar">
          <button className="btn ic" disabled={hist.i === 0} onClick={() => nav(-1)} title="Atrás"><G n="back" s={15} /></button>
          <button className="btn ic" disabled={hist.i >= hist.list.length - 1} onClick={() => nav(1)} title="Adelante"><G n="fwd" s={15} /></button>
          <button className="btn ic" disabled={dir === '/'} onClick={() => go(fs.parent(dir))} title="Subir"><G n="up" s={15} /></button>
          <div className="crumbs" data-nodrag>
            <button onClick={() => go('/')}>/</button>
            {crumbs.map((c, i) => <button key={i} onClick={() => go('/' + crumbs.slice(0, i + 1).join('/'))}>{c === '.Papelera' ? 'Papelera' : c}</button>)}
          </div>
          {inTrash ? <button className="btn" disabled={!items.length} onClick={emptyTrash}>Vaciar</button> : <>
            <button className="btn ic" onClick={() => create(true)} title="Carpeta nueva"><G n="folder" s={15} /></button>
            <button className="btn ic" onClick={() => create(false)} title="Archivo nuevo"><G n="plus" s={15} /></button>
            <button className="btn ic" onClick={() => input.current.click()} title="Subir desde mi dispositivo"><G n="upload" s={15} /></button>
          </>}
          <button className="btn ic" onClick={() => setView(view === 'grid' ? 'list' : 'grid')} title="Cambiar vista"><G n={view === 'grid' ? 'list' : 'grid'} s={15} /></button>
          <label className="find"><G n="search" s={14} /><input placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <input ref={input} type="file" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        </div>
        <div className={`flist ${view}${over === dir ? ' drop' : ''}`} onContextMenu={bgMenu} onPointerDown={(e) => e.target === e.currentTarget && setSel([])}
          onDragOver={(e) => { e.preventDefault(); if (e.dataTransfer.types.includes('Files')) setOver(dir); }} onDragLeave={(e) => e.target === e.currentTarget && setOver(null)} onDrop={dropOn(dir)}>
          {view === 'list' && !!items.length && <div className="frow head"><span>Nombre</span><span>Tamaño</span><span>Modificado</span></div>}
          {items.map((it) => {
            const k = it.dir ? 'dir' : fs.kind(it.path);
            const on = sel.includes(it.path);
            const cut = clip?.cut && clip.paths.includes(it.path);
            const props = {
              className: `${view === 'grid' ? 'fitem' : 'frow'}${on ? ' on' : ''}${cut ? ' cut' : ''}${over === it.path ? ' drop' : ''}`,
              draggable: !coarse,
              onDragStart: (e) => { const paths = on ? sel : [it.path]; e.dataTransfer.setData('text/tovel-paths', JSON.stringify(paths)); e.dataTransfer.effectAllowed = 'move'; },
              onDragOver: it.dir ? (e) => { e.preventDefault(); e.stopPropagation(); setOver(it.path); } : undefined,
              onDragLeave: it.dir ? () => setOver(null) : undefined,
              onDrop: it.dir ? dropOn(it.path) : undefined,
              onClick: (e) => { if (coarse) return open(it); setSel(e.ctrlKey || e.metaKey ? (on ? sel.filter((p) => p !== it.path) : [...sel, it.path]) : [it.path]); },
              onDoubleClick: () => !coarse && open(it),
              onContextMenu: itemMenu(it),
            };
            const thumb = k === 'img' && it.size < 400000 ? fs.read(it.path) : null;
            return view === 'grid'
              ? <div key={it.path} {...props}><FileIcon kind={k} s={52} thumb={thumb} /><span>{it.name}</span></div>
              : <div key={it.path} {...props}><span><FileIcon kind={k} s={20} thumb={thumb} />{it.name}{q && <em>{fs.pretty(fs.parent(it.path))}</em>}</span><span>{it.dir ? `${it.count} elem.` : fs.fmtSize(it.size)}</span><span>{new Date(it.m).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>;
          })}
          {!items.length && <div className="blank"><G n={inTrash ? 'trash' : q ? 'search' : 'folder'} s={34} /><b>{inTrash ? 'La papelera está vacía' : q ? 'Sin resultados' : 'Carpeta vacía'}</b>{!inTrash && !q && <span>Arrastra archivos aquí o usa el botón de subir.</span>}</div>}
        </div>
        <div className="sbar">{sel.length ? `${sel.length} seleccionado${sel.length > 1 ? 's' : ''}` : `${items.length} elemento${items.length === 1 ? '' : 's'}`}<span>{fs.pretty(dir)}</span></div>
      </div>
      {void active}
    </div>
  );
}
