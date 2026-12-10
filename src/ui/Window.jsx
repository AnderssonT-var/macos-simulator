import { memo, useEffect, useRef, useState, Component } from 'react';
import { apps, closeWin, focusWin, maxWin, minWin, moveWin, isSmall } from '../os/sys';
import { G } from './icons';

export function useSmall() {
  const [s, set] = useState(isSmall());
  useEffect(() => {
    const on = () => set(isSmall());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return s;
}

class Guard extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="crash">
        <b>Esta app dejó de responder</b>
        <span>{String(this.state.err.message || this.state.err)}</span>
        <button className="btn" onClick={() => this.setState({ err: null })}>Reintentar</button>
      </div>
    );
  }
}

const TOP = 30;
const DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

function WindowBase({ win, active }) {
  const def = apps()[win.app];
  const small = useSmall();
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  const App = def.C;
  // Al pasar al frente, el teclado queda dentro de la ventana (no en el dock).
  useEffect(() => {
    if (!active || win.min) return;
    const t = setTimeout(() => { if (ref.current && !ref.current.contains(document.activeElement)) ref.current.focus({ preventScroll: true }); }, 30);
    return () => clearTimeout(t);
  }, [active, win.min]);

  const startMove = (e) => {
    if (e.button > 0 || e.target.closest('button,input,select,a,[data-nodrag]')) return;
    focusWin(win.id);
    if (small || win.max) return;
    const sx = e.clientX, sy = e.clientY, ox = win.x, oy = win.y;
    setDrag(true);
    let last = null, moved = false;
    const move = (ev) => {
      const x = Math.min(window.innerWidth - 90, Math.max(90 - win.w, ox + ev.clientX - sx));
      const y = Math.min(window.innerHeight - 44, Math.max(TOP, oy + ev.clientY - sy));
      last = ev; moved = moved || Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 6;
      moveWin(win.id, { x, y });
    };
    const up = () => {
      // Acople: soltar contra un borde lateral ocupa media pantalla; contra el borde superior, maximiza.
      if (moved && last) {
        const vw = window.innerWidth, h = window.innerHeight - TOP;
        if (last.clientY <= TOP + 2) { moveWin(win.id, { x: ox, y: oy }); maxWin(win.id); }
        else if (last.clientX <= 6) moveWin(win.id, { x: 0, y: TOP, w: Math.round(vw / 2), h });
        else if (last.clientX >= vw - 6) moveWin(win.id, { x: Math.round(vw / 2), y: TOP, w: Math.round(vw / 2), h });
      }
      setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const startResize = (dir) => (e) => {
    e.preventDefault(); e.stopPropagation();
    focusWin(win.id);
    const sx = e.clientX, sy = e.clientY, o = { x: win.x, y: win.y, w: win.w, h: win.h };
    const mw = def.minW || 300, mh = def.minH || 200;
    setDrag(true);
    const move = (ev) => {
      let { x, y, w, h } = o;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (dir.includes('e')) w = Math.max(mw, o.w + dx);
      if (dir.includes('s')) h = Math.max(mh, o.h + dy);
      if (dir.includes('w')) { w = Math.max(mw, o.w - dx); x = o.x + o.w - w; }
      if (dir.includes('n')) { h = Math.max(mh, o.h - dy); y = Math.max(TOP, o.y + o.h - h); h = o.y + o.h - y; }
      moveWin(win.id, { x, y, w, h });
    };
    const up = () => { setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const full = small || win.max;
  const style = full ? { zIndex: win.z } : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z };
  return (
    <section
      ref={ref}
      className={`win${active ? ' on' : ''}${full ? ' full' : ''}${win.min ? ' min' : ''}${drag ? ' drag' : ''}`}
      style={style}
      onPointerDownCapture={() => focusWin(win.id)}
      aria-label={win.title}
      tabIndex={-1}
      data-app={win.app}
    >
      <header className="win-bar" onPointerDown={startMove} onDoubleClick={(e) => !e.target.closest('button') && !small && maxWin(win.id)}>
        <div className="win-ctl">
          <button title="Cerrar" className="c-x" onClick={() => closeWin(win.id)}><G n="x" s={11} w={2.6} /></button>
          <button title="Minimizar" onClick={() => minWin(win.id)}><G n="minus" s={11} w={2.6} /></button>
          {!small && <button title={win.max ? 'Restaurar' : 'Maximizar'} onClick={() => maxWin(win.id)}><G n="max" s={11} w={2.6} /></button>}
        </div>
        <div className="win-title">{win.title}</div>
        <div className="win-ctl ghost" />
      </header>
      <div className="win-body">
        <Guard><App win={win} active={active} {...win.props} /></Guard>
        {drag && <div className="win-shield" />}
      </div>
      {!full && DIRS.map((d) => <i key={d} className={`rz rz-${d}`} onPointerDown={startResize(d)} />)}
    </section>
  );
}

export const Window = memo(WindowBase);
