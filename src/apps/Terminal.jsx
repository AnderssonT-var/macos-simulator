import { useEffect, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { prefs, setTitle } from '../os/sys';
import { run, complete } from '../os/shell';

/** Convierte las marcas \x01…\x02 (resaltado) y \x03…\x02 (error) en etiquetas. */
function Rich({ text }) {
  const parts = String(text).split(/(\x01[^\x02]*\x02|\x03[^\x02]*\x02)/g);
  return parts.map((p, i) => (p[0] === '\x01' ? <b key={i}>{p.slice(1, -1)}</b> : p[0] === '\x03' ? <em key={i}>{p.slice(1, -1)}</em> : p));
}

export default function Terminal({ win, cwd = fs.HOME, run: first, _n }) {
  const user = prefs.use((p) => p.user).toLowerCase().split(' ')[0] || 'tovel';
  const [lines, setLines] = useState([{ t: 'out', text: 'Tovel OS 2.0 · Terminal\nEscribe \x01ayuda\x02 para ver los comandos.\n' }]);
  const [val, setVal] = useState('');
  const [busy, setBusy] = useState(false);
  const [, force] = useState(0);
  const c = useRef({ cwd: fs.isDir(cwd) ? cwd : fs.HOME, env: { HOME: fs.HOME, USER: user, SHELL: '/sistema/bin/tsh', PWD: cwd }, history: [], winId: win.id });
  const hi = useRef(-1);
  const end = useRef(null);
  const inp = useRef(null);
  const prompt = (d = c.current.cwd) => `${user}@tovel ${fs.pretty(d)} $`;

  const exec = async (line) => {
    const before = prompt();
    if (!line.trim()) return setLines((l) => [...l, { t: 'in', p: before, text: '' }]);
    c.current.history.push(line);
    hi.current = -1;
    setBusy(true);
    setLines((l) => [...l, { t: 'in', p: before, text: line }]);
    const res = await run(line, c.current);
    const parts = res.parts;
    setLines((l) => [...(res.clear ? [] : l), ...parts.map((p) => (p.err ? { t: 'err', text: p.err } : { t: 'out', text: p.out.replace(/\n$/, '') }))].slice(-400));
    setBusy(false);
    setTitle(win.id, `Terminal — ${fs.pretty(c.current.cwd)}`);
    force((n) => n + 1);
  };
  useEffect(() => { if (first) exec(first); }, [first, _n]); // eslint-disable-line
  useEffect(() => { const el = end.current?.parentElement; if (el) el.scrollTop = el.scrollHeight; }, [lines, busy]);
  useEffect(() => { if (!busy) inp.current?.focus({ preventScroll: true }); }, [busy]);

  const key = (e) => {
    const h = c.current.history;
    if (e.key === 'Enter') { e.preventDefault(); const v = val; setVal(''); exec(v); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (h.length) { hi.current = hi.current < 0 ? h.length - 1 : Math.max(0, hi.current - 1); setVal(h[hi.current]); } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi.current >= 0) { hi.current++; if (hi.current >= h.length) { hi.current = -1; setVal(''); } else setVal(h[hi.current]); } }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const r = complete(val, c.current.cwd);
      setVal(r.line);
      if (r.options.length > 1) setLines((l) => [...l, { t: 'in', p: prompt(), text: val }, { t: 'out', text: r.options.join('   ') }]);
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]); }
    else if (e.key === 'c' && e.ctrlKey && !window.getSelection().toString()) { e.preventDefault(); setLines((l) => [...l, { t: 'in', p: prompt(), text: val + '^C' }]); setVal(''); }
  };

  return (
    <div className="app term" onClick={() => !window.getSelection().toString() && inp.current?.focus({ preventScroll: true })}>
      {lines.map((l, i) => (
        <div key={i} className={`tl ${l.t}`}>{l.t === 'in' ? <><span className="pr">{l.p}</span> {l.text}</> : <Rich text={l.text} />}</div>
      ))}
      <div className="tl in live" style={busy ? { visibility: 'hidden', height: 0 } : null}>
        <span className="pr">{prompt()}</span>
        <input ref={inp} value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={key} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" aria-label="Línea de comandos" />
      </div>
      {busy && <div className="tl out dim">…</div>}
      <div ref={end} />
    </div>
  );
}
