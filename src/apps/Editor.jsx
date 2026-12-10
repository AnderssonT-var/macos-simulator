import { useCallback, useEffect, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { openApp, setTitle, pickFile, confirmBox, notify, guardClose } from '../os/sys';
import { G } from '../ui/icons';

/** Markdown muy básico para la vista previa (títulos, negrita, cursiva, código, listas). */
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function md(src) {
  const inline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  let out = '', list = false;
  for (const l of src.split('\n')) {
    const h = /^(#{1,3})\s+(.*)/.exec(l), li = /^\s*[-*]\s+(.*)/.exec(l);
    if (li) { if (!list) { out += '<ul>'; list = true; } out += `<li>${inline(li[1])}</li>`; continue; }
    if (list) { out += '</ul>'; list = false; }
    out += h ? `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>` : l.trim() ? `<p>${inline(l)}</p>` : '';
  }
  return out + (list ? '</ul>' : '');
}

export default function Editor({ win, path: start, _n }) {
  const [path, setPath] = useState(null);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const [size, setSize] = useState(14);
  const [wrap, setWrap] = useState(true);
  const [prev, setPrev] = useState(false);
  const [cur, setCur] = useState([1, 1]);
  const ta = useRef(null);
  const dirty = text !== saved;
  const st = useRef({});
  st.current = { path, text, dirty };

  const load = useCallback((p) => {
    try {
      const d = fs.read(p);
      if (fs.isData(d)) return notify({ title: 'No es un archivo de texto', body: fs.base(p) });
      setPath(p); setText(d); setSaved(d); setPrev(false);
    } catch (e) { notify({ title: 'No se pudo abrir', body: e.message }); }
  }, []);
  useEffect(() => { if (start) load(start); }, [start, _n, load]);
  useEffect(() => setTitle(win.id, `${path ? fs.base(path) : 'Sin título'}${dirty ? ' •' : ''}`), [path, dirty, win.id]);

  const saveAs = async () => {
    const p = await pickFile({ mode: 'save', dir: st.current.path ? fs.parent(st.current.path) : fs.HOME + '/Documentos', name: st.current.path ? fs.base(st.current.path) : 'sin título.txt' });
    if (!p) return false;
    try { fs.write(p, st.current.text); setPath(p); setSaved(st.current.text); return true; } catch (e) { notify({ title: 'No se pudo guardar', body: e.message }); return false; }
  };
  const save = async () => {
    if (!st.current.path) return saveAs();
    try { fs.write(st.current.path, st.current.text); setSaved(st.current.text); return true; } catch (e) { notify({ title: 'No se pudo guardar', body: e.message }); return false; }
  };
  const sure = async () => !st.current.dirty || (await confirmBox('Hay cambios sin guardar', '¿Quieres descartarlos?', { ok: 'Descartar', danger: 1 }));
  useEffect(() => { guardClose(win.id, sure); return () => guardClose(win.id, null); }, [win.id]); // eslint-disable-line
  const open = async () => { if (!(await sure())) return; const p = await pickFile({ kinds: ['text', 'web', 'file'] }); if (p) load(p); };
  const fresh = async () => { if (await sure()) { setPath(null); setText(''); setSaved(''); } };

  const e = path ? fs.ext(path) : '';
  const preview = async () => {
    if (e === 'md') return setPrev((v) => !v);
    if (await save()) openApp('navegador', { file: st.current.path });
  };
  const runJs = async () => { if (await save()) openApp('terminal', { cwd: fs.parent(st.current.path), run: `node ${fs.base(st.current.path).replace(/ /g, '\\ ')}` }); };
  const key = (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === 's') { ev.preventDefault(); save(); }
    if (ev.key === 'Tab') { ev.preventDefault(); const t = ev.target, s = t.selectionStart; const v = text.slice(0, s) + '  ' + text.slice(t.selectionEnd); setText(v); requestAnimationFrame(() => t.setSelectionRange(s + 2, s + 2)); }
  };
  const caret = (ev) => { const b = ev.target.value.slice(0, ev.target.selectionStart).split('\n'); setCur([b.length, b.at(-1).length + 1]); };
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="app editor">
      <div className="tbar">
        <button className="btn ic" onClick={fresh} title="Nuevo"><G n="plus" s={15} /></button>
        <button className="btn ic" onClick={open} title="Abrir"><G n="folder" s={15} /></button>
        <button className="btn" onClick={save} disabled={!dirty && !!path} title="Guardar (Ctrl + S)"><G n="disk" s={15} /> Guardar</button>
        <button className="btn ic" onClick={saveAs} title="Guardar como"><G n="copy" s={15} /></button>
        <span className="grow" />
        {(e === 'html' || e === 'htm' || e === 'md') && <button className={`btn${prev ? ' pri' : ''}`} onClick={preview}><G n="eye" s={15} /> Vista previa</button>}
        {e === 'js' && <button className="btn" onClick={runJs}><G n="play" s={13} fill /> Ejecutar</button>}
        <button className="btn ic" onClick={() => setSize((s) => Math.max(10, s - 1))} title="Letra más pequeña">A−</button>
        <button className="btn ic" onClick={() => setSize((s) => Math.min(28, s + 1))} title="Letra más grande">A+</button>
        <button className={`btn ic${wrap ? ' on' : ''}`} onClick={() => setWrap(!wrap)} title="Ajuste de línea">↵</button>
      </div>
      {prev ? <div className="md" dangerouslySetInnerHTML={{ __html: md(text) }} /> : (
        <textarea ref={ta} value={text} onChange={(ev) => setText(ev.target.value)} onKeyDown={key} onKeyUp={caret} onClick={caret} spellCheck={false} placeholder="Escribe aquí…"
          style={{ fontSize: size, whiteSpace: wrap ? 'pre-wrap' : 'pre', fontFamily: /^(txt|md|)$/.test(e) ? 'var(--font)' : 'var(--mono)' }} />
      )}
      <div className="sbar">{path ? fs.pretty(path) : 'Sin guardar'}<span>Lín. {cur[0]}, col. {cur[1]} · {words} palabras · {text.length} caracteres</span></div>
    </div>
  );
}
