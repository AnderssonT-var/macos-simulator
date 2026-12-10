/** Notas, Calculadora y Calendario. */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { load, save } from '../os/store';
import { notify, confirmBox, beep } from '../os/sys';
import { G } from '../ui/icons';

/* ───────── Notas (cada nota es un archivo en ~/Documentos/Notas) ───────── */
const NDIR = fs.HOME + '/Documentos/Notas';
export function Notas() {
  fs.fsStore.use((s) => s.v);
  const [cur, setCur] = useState(null);
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState('');
  const t = useRef(null);
  const ta = useRef(null);
  if (!fs.isDir(NDIR)) fs.mkdir(NDIR, { p: true });
  const notes = fs.ls(NDIR).filter((e) => !e.dir).map((e) => ({ ...e, text: fs.read(e.path) })).filter((n) => !fs.isData(n.text) && n.text.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.m - a.m);
  const sel = notes.find((n) => n.path === cur);
  useEffect(() => { if (!cur && notes[0]) setCur(notes[0].path); }, [cur, notes]);
  useEffect(() => { if (cur && fs.isFile(cur)) setDraft(fs.read(cur)); }, [cur]);
  const add = () => { const p = fs.join(NDIR, fs.freeName(NDIR, 'Nota.txt')); fs.write(p, ''); setCur(p); setQ(''); setTimeout(() => ta.current?.focus(), 60); };
  const edit = (v) => { setDraft(v); clearTimeout(t.current); t.current = setTimeout(() => cur && fs.write(cur, v), 250); };
  const del = async () => { if (!sel) return; if (sel.text.trim() && !(await confirmBox('¿Borrar esta nota?', 'Irá a la papelera.', { ok: 'Borrar', danger: 1 }))) return; fs.trash(sel.path); setCur(null); setDraft(''); beep('trash'); };
  return (
    <div className="app notes">
      <aside>
        <div className="tbar"><label className="find"><G n="search" s={14} /><input placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} /></label><button className="btn ic" onClick={add} title="Nota nueva"><G n="edit" s={15} /></button></div>
        <div className="nlist">
          {notes.map((n) => (
            <button key={n.path} className={n.path === cur ? 'on' : ''} onClick={() => setCur(n.path)}>
              <b>{(n.path === cur ? draft : n.text).split('\n')[0].trim() || 'Nota nueva'}</b>
              <span>{new Date(n.m).toLocaleDateString('es', { day: 'numeric', month: 'short' })} · {(n.path === cur ? draft : n.text).split('\n').slice(1).join(' ').trim().slice(0, 40) || 'Sin más texto'}</span>
            </button>
          ))}
          {!notes.length && <p className="muted">{q ? 'Sin resultados' : 'Aún no hay notas'}</p>}
        </div>
      </aside>
      <section>
        {sel ? <>
          <div className="tbar"><small>{new Date(sel.m).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' })}</small><span className="grow" /><button className="btn ic" onClick={del} title="Borrar nota"><G n="trash" s={15} /></button></div>
          <textarea ref={ta} value={draft} onChange={(e) => edit(e.target.value)} placeholder="Título&#10;Escribe tu nota…" autoFocus={!('ontouchstart' in window)} />
        </> : <div className="blank"><G n="edit" s={34} /><b>Sin notas</b><button className="btn pri" onClick={add}>Crear nota</button></div>}
      </section>
    </div>
  );
}

/* ───────── Calculadora ───────── */
const FN = { sin: 'S', cos: 'C', tan: 'T', ln: 'L', log: 'G', '√': 'R' };
function compute(expr, deg) {
  let s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').replace(/π/g, '(Math.PI)').replace(/\^/g, '**').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  Object.entries(FN).forEach(([k, v]) => { s = s.split(k + '(').join(v + '('); });
  if (!/^[\d\s+\-*/().eSCTLGRMathPI]*$/.test(s)) throw new Error('x');
  const k = deg ? Math.PI / 180 : 1;
  const open = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
  const v = Function('S', 'C', 'T', 'L', 'G', 'R', `"use strict";return (${s}${')'.repeat(Math.max(0, open))})`)((x) => Math.sin(x * k), (x) => Math.cos(x * k), (x) => Math.tan(x * k), Math.log, Math.log10, Math.sqrt);
  if (!Number.isFinite(v)) throw new Error('x');
  return +v.toPrecision(12);
}
const fmt = (n) => String(n).replace('.', ',');
export function Calculadora({ active }) {
  const [e, setE] = useState('');
  const [res, setRes] = useState(null);
  const [sci, setSci] = useState(false);
  const [deg, setDeg] = useState(true);
  const [tape, setTape] = useState([]);
  const live = useMemo(() => { try { return e && /[+\-×÷^%(√a-z]/.test(e.slice(1)) ? compute(e, deg) : null; } catch { return null; } }, [e, deg]);
  const press = (k) => {
    if (k === 'C') { setE(''); setRes(null); }
    else if (k === '⌫') setE((v) => v.replace(/(sin|cos|tan|ln|log|√)\($|.$/, ''));
    else if (k === '=') { try { const v = compute(e, deg); setTape((t) => [{ e, v }, ...t].slice(0, 20)); setRes(v); setE(fmt(v)); } catch { setRes('Error'); beep('error'); } }
    else if (k === '±') setE((v) => (v.startsWith('−') ? v.slice(1) : '−' + v));
    else { setRes(null); setE((v) => (res !== null && /^[\dπ(]|^(sin|cos|tan|ln|log|√)/.test(k) && v === fmt(res) ? k : v + k)); }
  };
  useEffect(() => {
    if (!active) return;
    const map = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Escape: 'C', Delete: 'C', '.': ',' };
    const on = (ev) => { if (ev.target.tagName === 'INPUT' || ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = map[ev.key] || ev.key; if (/^[\d+×÷−,()%^=⌫C]$/.test(k)) { ev.preventDefault(); press(k); } };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const KEYS = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '⌫', '0', ',', '='];
  const SCI = ['sin(', 'cos(', 'tan(', '(', ')', 'ln(', 'log(', '√(', '^', 'π'];
  return (
    <div className={`app calc${sci ? ' sci' : ''}`}>
      <div className="calc-top"><button className={sci ? 'on' : ''} onClick={() => setSci(!sci)}>Científica</button>{sci && <button onClick={() => setDeg(!deg)}>{deg ? 'Grados' : 'Radianes'}</button>}</div>
      <div className="calc-tape">{tape.slice(0, 3).reverse().map((t, i) => <p key={i} onClick={() => setE(fmt(t.v))}>{t.e} = <b>{fmt(t.v)}</b></p>)}</div>
      <div className="calc-disp"><span>{e || '0'}</span>{live !== null && res === null && <em>= {fmt(live)}</em>}{res === 'Error' && <em className="bad">Expresión no válida</em>}</div>
      {sci && <div className="calc-sci">{SCI.map((k) => <button key={k} onClick={() => press(k)}>{k.replace('(', k.length > 1 ? '' : '(')}</button>)}</div>}
      <div className="calc-keys">{KEYS.map((k) => <button key={k} className={/[÷×−+=]/.test(k) ? 'op' : /[C±%⌫]/.test(k) ? 'fn' : ''} onClick={() => press(k)}>{k}</button>)}</div>
    </div>
  );
}

/* ───────── Calendario ───────── */
const EKEY = 'tovelos.eventos';
const COLORS = ['#F2542D', '#FFB627', '#19B5A5', '#4C9AFF', '#A78BFA'];
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const getEvents = () => load(EKEY, []);

/** Avisa cuando llega la hora de un evento. Se llama una vez al encender. */
export function startReminders() {
  const fired = new Set();
  return setInterval(() => {
    const now = new Date(), day = ymd(now), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    getEvents().forEach((e) => { if (e.date === day && e.time === hm && !fired.has(e.id)) { fired.add(e.id); notify({ title: e.title, body: `Evento de hoy a las ${e.time}`, app: 'calendario' }); } });
  }, 20000);
}

export function Calendario() {
  const today = new Date();
  const [view, setView] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [day, setDay] = useState(ymd(today));
  const [events, setEvents] = useState(getEvents);
  const [form, setForm] = useState({ title: '', time: '', color: COLORS[0] });
  const put = (list) => { setEvents(list); save(EKEY, list); };
  const y = view.getFullYear(), m = view.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first + days) / 7) * 7 }, (_, i) => new Date(y, m, i - first + 1));
  const list = events.filter((e) => e.date === day).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const add = (ev) => { ev.preventDefault(); if (!form.title.trim()) return; put([...events, { id: Date.now(), date: day, ...form, title: form.title.trim() }]); setForm({ ...form, title: '', time: '' }); };
  const d = new Date(day + 'T12:00');
  return (
    <div className="app cal">
      <section>
        <div className="tbar">
          <h3>{view.toLocaleDateString('es', { month: 'long' })} <span>{y}</span></h3><span className="grow" />
          <button className="btn ic" onClick={() => setView(new Date(y, m - 1, 1))} title="Mes anterior"><G n="back" s={15} /></button>
          <button className="btn" onClick={() => { setView(new Date(today.getFullYear(), today.getMonth(), 1)); setDay(ymd(today)); }}>Hoy</button>
          <button className="btn ic" onClick={() => setView(new Date(y, m + 1, 1))} title="Mes siguiente"><G n="fwd" s={15} /></button>
        </div>
        <div className="cal-grid">
          {['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((n) => <em key={n}>{n}</em>)}
          {cells.map((c) => {
            const k = ymd(c), evs = events.filter((e) => e.date === k);
            return (
              <button key={k} className={`${c.getMonth() !== m ? 'out' : ''}${k === ymd(today) ? ' today' : ''}${k === day ? ' on' : ''}`} onClick={() => setDay(k)}>
                <b>{c.getDate()}</b>
                {evs.slice(0, 2).map((e) => <i key={e.id} style={{ background: e.color }}>{e.title}</i>)}
                {evs.length > 2 && <small>+{evs.length - 2}</small>}
              </button>
            );
          })}
        </div>
      </section>
      <aside>
        <h4>{d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</h4>
        <div className="cal-list">
          {list.map((e) => <p key={e.id}><i style={{ background: e.color }} /><span><b>{e.title}</b><em>{e.time || 'Todo el día'}</em></span><button onClick={() => put(events.filter((x) => x.id !== e.id))} aria-label="Borrar evento"><G n="x" s={12} w={2.4} /></button></p>)}
          {!list.length && <p className="muted">Sin eventos este día.</p>}
        </div>
        <form onSubmit={add}>
          <input className="inp" placeholder="Nuevo evento" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="row"><input className="inp" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} aria-label="Hora" />
            <span className="dots">{COLORS.map((c) => <button type="button" key={c} className={form.color === c ? 'on' : ''} style={{ background: c }} onClick={() => setForm({ ...form, color: c })} aria-label="Color" />)}</span></div>
          <button className="btn pri" disabled={!form.title.trim()}>Añadir</button>
        </form>
      </aside>
    </div>
  );
}
