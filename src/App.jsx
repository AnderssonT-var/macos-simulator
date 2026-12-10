import { useEffect, useMemo } from 'react';
import { APPS } from './apps';
import { startReminders } from './apps/Oficina';
import { fsStore } from './os/fs';
import { sys, prefs, registerApps, wallUrl, topWin, closeWin, minWin, maxWin, setPanel, lock, notify } from './os/sys';
import { Window } from './ui/Window';
import { MenuBar, Dock, Launcher, Spotlight, ControlCenter, NotifCenter } from './ui/Chrome';
import { ContextMenu, Dialogs, Toasts, Boot, Lock, Off, DesktopIcons } from './ui/Overlays';

registerApps(APPS);

export default function App() {
  const phase = sys.use((s) => s.phase);
  const wins = sys.use((s) => s.wins);
  const z = sys.use((s) => s.z);
  const panel = sys.use((s) => s.panel);
  const p = prefs.use();
  const full = fsStore.use((s) => s.full);
  const top = useMemo(() => topWin({ wins }), [wins, z]); // eslint-disable-line

  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = p.theme;
    r.style.setProperty('--accent', p.accent);
  }, [p.theme, p.accent]);

  useEffect(() => { const t = startReminders(); return () => clearInterval(t); }, []);
  useEffect(() => { if (full) notify({ title: 'Almacenamiento lleno', body: 'Borra archivos o vacía la papelera para seguir guardando.' }); }, [full]);

  useEffect(() => {
    const key = (e) => {
      const s = sys.get();
      if (s.phase !== 'desk') return;
      const t = topWin(s);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPanel('spot'); }
      else if (e.key === 'Escape' && (s.panel || s.menu)) sys.set({ panel: null, menu: null });
      else if (e.altKey && e.key.toLowerCase() === 'w' && t) { e.preventDefault(); closeWin(t.id); }
      else if (e.altKey && e.key.toLowerCase() === 'm' && t) { e.preventDefault(); minWin(t.id); }
      else if (e.altKey && e.key === 'Enter' && t) { e.preventDefault(); maxWin(t.id); }
      else if (e.altKey && e.key.toLowerCase() === 'l') { e.preventDefault(); lock(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  return (
    <div className="os" style={{ backgroundImage: `url(${wallUrl(p)})` }} onContextMenu={(e) => e.preventDefault()}>
      {(phase === 'desk' || phase === 'lock') && (
        <div className={`session${phase === 'lock' ? ' locked' : ''}`} aria-hidden={phase === 'lock'}>
          <DesktopIcons />
          <div className="wins">{wins.map((w) => <Window key={w.id} win={w} active={top?.id === w.id} />)}</div>
          <MenuBar />
          <Dock />
          {panel && panel !== 'launcher' && panel !== 'spot' && <div className="veil" onPointerDown={() => setPanel(null)} />}
          {panel === 'launcher' && <Launcher />}
          {panel === 'spot' && <Spotlight />}
          {panel === 'cc' && <ControlCenter />}
          {panel === 'nc' && <NotifCenter />}
          <Toasts />
          <ContextMenu />
          <Dialogs />
        </div>
      )}
      {phase === 'lock' && <Lock />}
      {phase === 'boot' && <Boot />}
      {phase === 'off' && <Off />}
      <i className="fx night" style={{ opacity: p.night ? 0.22 : 0 }} />
      <i className="fx dim" style={{ opacity: 1 - p.bright }} />
    </div>
  );
}
