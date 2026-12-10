import { useEffect, useRef, useState } from 'react';
import * as fs from '../os/fs';
import { setTitle, pickFile } from '../os/sys';
import { G, Mark } from '../ui/icons';
import { useOnline } from '../ui/Chrome';

const HOMEPAGE = 'inicio:';
const FAVS = [
  ['Wikipedia', 'https://es.wikipedia.org/wiki/Wikipedia:Portada', '#3B82F6', 'W'],
  ['Tovel', 'https://anderssont-var.github.io/AnderssonT-var.github/', '#F2542D', 'T'],
  ['Mapa', 'https://www.openstreetmap.org/export/embed.html?bbox=-78.62,-0.35,-78.38,-0.05&layer=mapnik', '#10B981', 'M'],
  ['Mi página', 'archivo://' + fs.HOME + '/Proyectos/pagina.html', '#A78BFA', '</>'],
];
const toUrl = (raw) => {
  const s = raw.trim();
  if (!s) return HOMEPAGE;
  if (/^(inicio:|archivo:\/\/|https?:\/\/)/.test(s)) return s;
  if (s.startsWith('/') || s.startsWith('~')) return 'archivo://' + fs.norm(s);
  if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(s)) return 'https://' + s;
  return 'https://es.wikipedia.org/w/index.php?search=' + encodeURIComponent(s);
};
const label = (u) => (u === HOMEPAGE ? 'Página de inicio' : u.startsWith('archivo://') ? fs.base(u.slice(10)) : (() => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } })());
let tid = 1;
const tab = (url = HOMEPAGE) => ({ id: tid++, hist: [url], i: 0, k: 0 });

export default function Navegador({ win, file, q, url, _n }) {
  const [tabs, setTabs] = useState(() => [tab(file ? 'archivo://' + file : q ? toUrl(q) : url || HOMEPAGE)]);
  const [cur, setCur] = useState(tabs[0].id);
  const [addr, setAddr] = useState('');
  const [loading, setLoading] = useState(false);
  const online = useOnline();
  const seen = useRef(_n);
  fs.fsStore.use((s) => s.v);
  const t = tabs.find((x) => x.id === cur) || tabs[0];
  const here = t.hist[t.i];

  const upd = (fn) => setTabs((ts) => ts.map((x) => (x.id === t.id ? fn(x) : x)));
  const go = (raw) => { const u = toUrl(raw); upd((x) => ({ ...x, hist: [...x.hist.slice(0, x.i + 1), u], i: x.i + 1 })); setLoading(/^https?:/.test(u)); };
  const newTab = (u) => { const n = tab(u); setTabs((ts) => [...ts, n]); setCur(n.id); };
  const close = (id) => setTabs((ts) => { const r = ts.filter((x) => x.id !== id); if (!r.length) return [tab()]; if (id === cur) setCur(r.at(-1).id); return r; });

  useEffect(() => { if (seen.current === _n) return; seen.current = _n; newTab(file ? 'archivo://' + file : q ? toUrl(q) : url || HOMEPAGE); }, [_n]); // eslint-disable-line
  useEffect(() => { setAddr(here === HOMEPAGE ? '' : here); setTitle(win.id, `${label(here)} — Navegador`); }, [here, win.id]);

  const local = here.startsWith('archivo://') ? here.slice(10) : null;
  let body;
  if (here === HOMEPAGE) {
    body = (
      <div className="bhome">
        <Mark s={54} color="var(--accent)" />
        <h2>¿A dónde vamos?</h2>
        <form onSubmit={(e) => { e.preventDefault(); go(e.target.q.value); }}><G n="search" s={17} /><input name="q" placeholder="Escribe una dirección o busca en Wikipedia" autoComplete="off" /></form>
        <div className="favs">{FAVS.map(([n, u, c, l]) => <button key={n} onClick={() => go(u)}><i style={{ background: c }}>{l}</i>{n}</button>)}</div>
        <p>Algunos sitios no permiten mostrarse dentro de otra página. Si uno queda en blanco, ábrelo con <G n="ext" s={13} /> en una pestaña real.</p>
      </div>
    );
  } else if (local) {
    body = fs.isFile(local)
      ? <iframe key={t.id + '-' + t.i + '-' + t.k} title="Archivo local" sandbox="allow-scripts allow-forms allow-modals" srcDoc={fs.read(local)} />
      : <div className="bmsg"><G n="file" s={36} /><b>No se encontró el archivo</b><span>{fs.pretty(local)}</span></div>;
  } else if (!online) {
    body = <div className="bmsg"><G n="wifi" s={36} /><b>Sin conexión a internet</b><span>Revisa el Wi‑Fi en el centro de control y vuelve a intentar.</span><button className="btn pri" onClick={() => upd((x) => ({ ...x, k: x.k + 1 }))}>Reintentar</button></div>;
  } else {
    body = <iframe key={t.id + '-' + t.i + '-' + t.k} title={label(here)} src={here} onLoad={() => setLoading(false)} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="no-referrer" />;
  }

  return (
    <div className="app browser">
      <div className="tabs" data-nodrag>
        {tabs.map((x) => (
          <div key={x.id} className={`tab${x.id === t.id ? ' on' : ''}`} onClick={() => setCur(x.id)}>
            <span>{label(x.hist[x.i])}</span>
            <button onClick={(e) => { e.stopPropagation(); close(x.id); }} aria-label="Cerrar pestaña"><G n="x" s={11} w={2.4} /></button>
          </div>
        ))}
        <button className="btn ic" onClick={() => newTab()} title="Pestaña nueva"><G n="plus" s={14} /></button>
      </div>
      <div className="tbar">
        <button className="btn ic" disabled={t.i === 0} onClick={() => upd((x) => ({ ...x, i: x.i - 1 }))} title="Atrás"><G n="back" s={15} /></button>
        <button className="btn ic" disabled={t.i >= t.hist.length - 1} onClick={() => upd((x) => ({ ...x, i: x.i + 1 }))} title="Adelante"><G n="fwd" s={15} /></button>
        <button className="btn ic" onClick={() => { upd((x) => ({ ...x, k: x.k + 1 })); setLoading(/^https?:/.test(here)); }} title="Recargar"><G n="refresh" s={15} /></button>
        <button className="btn ic" onClick={() => go(HOMEPAGE)} title="Inicio"><G n="home" s={15} /></button>
        <form className="addr" onSubmit={(e) => { e.preventDefault(); go(addr); e.target.querySelector('input').blur(); }}>
          <G n={local ? 'file' : here === HOMEPAGE ? 'search' : 'lock'} s={13} />
          <input value={addr} onChange={(e) => setAddr(e.target.value)} onFocus={(e) => e.target.select()} placeholder="Buscar o escribir dirección" spellCheck={false} autoCapitalize="off" />
          {loading && <i className="spin" />}
        </form>
        <button className="btn ic" title="Abrir un archivo de Tovel OS" onClick={async () => { const p = await pickFile({ kinds: ['web'], dir: fs.HOME + '/Proyectos', title: 'Abrir página guardada' }); if (p) go('archivo://' + p); }}><G n="folder" s={15} /></button>
        <button className="btn ic" disabled={!/^https?:/.test(here)} onClick={() => window.open(here, '_blank', 'noopener')} title="Abrir en una pestaña real"><G n="ext" s={15} /></button>
      </div>
      <div className="bview">{body}</div>
    </div>
  );
}
