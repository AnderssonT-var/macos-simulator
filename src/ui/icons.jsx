/** Íconos originales de Tovel OS: trazos simples sobre un azulejo de color. */

const P = {
  back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', minus: 'M5 12h14', check: 'M5 12.5l4.5 4.5L19 7',
  max: 'M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5L21 21',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', list: 'M4 6h16M4 12h16M4 18h16',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01',
  music: 'M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  play: 'M7 4.5v15l12-7.5z', pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', next: 'M5 5v14l10-7zM18 5v14', prev: 'M19 5v14L9 12zM6 5v14',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v4.5h-4.5', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', power: 'M12 3v9M6.5 6.5a8 8 0 1 0 11 0',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
  wifi: 'M2.5 9.5a14 14 0 0 1 19 0M5.5 13a9.5 9.5 0 0 1 13 0M8.5 16.3a5 5 0 0 1 7 0M12 19.5h.01',
  bt: 'M7 7l10 10-5 4V3l5 4L7 17', vol: 'M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20.5a7.5 7.5 0 0 1 15 0', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5h.01',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16',
  disk: 'M5 4h11l3 3v13H5zM8 4v6h7V4M8 20v-6h8v6', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2',
  cam: 'M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4zM12 10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', undo: 'M8 5L3.5 9.5 8 14M4 9.5h10a6 6 0 0 1 0 12h-3', redo: 'M16 5l4.5 4.5L16 14M20 9.5H10a6 6 0 0 0 0 12h3',
  rot: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5', bolt: 'M13 2L5 13.5h6L10 22l8.5-12H12z', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  flag: 'M6 21V4M6 5h11l-2.5 4 2.5 4H6', cpu: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', apps: 'M5 5h4v4H5zM15 5h4v4h-4zM5 15h4v4H5zM15 15h4v4h-4zM10 5h4v4h-4zM10 15h4v4h-4zM5 10h4v4H5zM15 10h4v4h-4zM10 10h4v4h-4z',
};

export function G({ n, s = 18, fill = false, w = 1.8, ...rest }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={P[n] || P.file} />
    </svg>
  );
}

/** Marca de Tovel */
export function Mark({ s = 16, color = 'currentColor' }) {
  return (
    <svg width={s} height={s} viewBox="8 12 46 44" aria-hidden="true">
      <path d="M13 18h24M25 18v26a6 6 0 0 0 6 6h6" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="47" cy="19" r="5" fill="#FFB627" />
    </svg>
  );
}

const S = { fill: 'none', stroke: '#fff', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
const TILES = {
  archivos: ['#3B82F6', '#1D4ED8', <><path d="M10 17a3 3 0 0 1 3-3h6l3 3.5h13a3 3 0 0 1 3 3V33a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#fff" opacity=".95" /><path d="M10 22h28" stroke="#1D4ED8" strokeWidth="2" opacity=".35" /></>],
  terminal: ['#2B2F38', '#0F1115', <><path d="M13 18l7 6-7 6" {...S} stroke="#7CF3C8" /><path d="M24 31h11" {...S} /></>],
  editor: ['#FBBF24', '#D97706', <><rect x="13" y="10" width="22" height="28" rx="3" fill="#fff" /><path d="M17.5 17h13M17.5 22.5h13M17.5 28h8" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" /></>],
  notas: ['#FDE68A', '#F59E0B', <><path d="M12 12h24v17l-7 7H12z" fill="#fff" /><path d="M36 29h-7v7" fill="#FCD34D" /><path d="M17 19h14M17 25h9" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" /></>],
  navegador: ['#22D3EE', '#0E7490', <><circle cx="24" cy="24" r="13" {...S} /><path d="M11 24h26M24 11c5 4 5 22 0 26M24 11c-5 4-5 22 0 26" {...S} strokeWidth="2" /></>],
  calculadora: ['#52525B', '#18181B', <><rect x="13" y="10" width="22" height="9" rx="2.5" fill="#A7F3D0" /><g fill="#fff">{[0, 1, 2].map((i) => [0, 1].map((j) => <circle key={`${i}${j}`} cx={16.5 + i * 7.5} cy={26 + j * 8} r="2.6" />))}</g><circle cx="31.5" cy="34" r="2.6" fill="#F2542D" /></>],
  calendario: ['#FFFFFF', '#E5E7EB', <><path d="M10 12a3 3 0 0 1 3-3h22a3 3 0 0 1 3 3v6H10z" fill="#F2542D" /><text x="24" y="35.5" textAnchor="middle" fontSize="16" fontWeight="700" fill="#18181B" fontFamily="system-ui">{new Date().getDate()}</text></>],
  musica: ['#F472B6', '#BE185D', <><path d="M20 31V15l14-3v16" {...S} /><circle cx="16.5" cy="31" r="4" fill="#fff" /><circle cx="30.5" cy="28" r="4" fill="#fff" /></>],
  fotos: ['#34D399', '#047857', <><rect x="10" y="13" width="28" height="22" rx="3.5" fill="#fff" /><path d="M10 31l8-8 6 6 4-4 10 9" fill="#6EE7B7" /><circle cx="30" cy="20" r="3" fill="#FBBF24" /></>],
  camara: ['#A1A1AA', '#3F3F46', <><path d="M10 18a3 3 0 0 1 3-3h4l2-3h10l2 3h4a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#fff" /><circle cx="24" cy="25" r="6" fill="#3F3F46" /><circle cx="24" cy="25" r="2.6" fill="#93C5FD" /></>],
  dibujo: ['#A78BFA', '#6D28D9', <><path d="M32 10l6 6-17 17-8 2 2-8z" fill="#fff" /><path d="M13 35l2-8 6 6z" fill="#FBBF24" /><path d="M28 14l6 6" stroke="#6D28D9" strokeWidth="2" /></>],
  reloj: ['#27272A', '#09090B', <><circle cx="24" cy="24" r="13" fill="#fff" /><path d="M24 16v8l5 3" stroke="#18181B" strokeWidth="2.6" strokeLinecap="round" fill="none" /><circle cx="24" cy="24" r="1.8" fill="#F2542D" /></>],
  clima: ['#60A5FA', '#2563EB', <><circle cx="19" cy="19" r="6" fill="#FDE047" /><path d="M17 34a6 6 0 0 1 1-12 8 8 0 0 1 15 2 5 5 0 0 1-1 10z" fill="#fff" /></>],
  ajustes: ['#9CA3AF', '#4B5563', <><circle cx="24" cy="24" r="5" {...S} /><path d="M24 9v5M24 34v5M9 24h5M34 24h5M13.4 13.4l3.5 3.5M31.1 31.1l3.5 3.5M34.6 13.4l-3.5 3.5M16.9 31.1l-3.5 3.5" {...S} /></>],
  monitor: ['#10B981', '#064E3B', <><path d="M9 26h7l3-10 5 17 4-12 2 5h9" {...S} /></>],
  minas: ['#F87171', '#B91C1C', <><circle cx="24" cy="25" r="9" fill="#fff" /><path d="M24 11v5M24 34v5M10 25h5M33 25h5M14.5 15.5l3.5 3.5M30 31l3.5 3.5M33.5 15.5L30 19M18 31l-3.5 3.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /><circle cx="21" cy="22" r="2.2" fill="#B91C1C" /></>],
  papelera: ['#D4D4D8', '#71717A', <><path d="M14 17h20l-2 20H16z" fill="#fff" /><path d="M12 16h24M20 16v-4h8v4" {...S} strokeWidth="2.4" /><path d="M20.5 22v10M27.5 22v10" stroke="#71717A" strokeWidth="2" strokeLinecap="round" /></>],
  inicio: ['#F2542D', '#B8321A', <g fill="#fff">{[0, 1, 2].map((i) => [0, 1, 2].map((j) => <rect key={`${i}${j}`} x={11.5 + i * 9} y={11.5 + j * 9} width="7" height="7" rx="2" />))}</g>],
  acerca: ['#14161A', '#0B0B0D', <g transform="translate(5 4) scale(.62)"><path d="M13 18h24M25 18v26a6 6 0 0 0 6 6h6" fill="none" stroke="#F2542D" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><circle cx="47" cy="19" r="5" fill="#FFB627" /></g>],
};

export function AppIcon({ id, s = 48 }) {
  const [a, b, glyph] = TILES[id] || TILES.archivos;
  const gid = `g-${id}`;
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true" className="appicon">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="11" fill={`url(#${gid})`} />
      <rect x="2.5" y="2.5" width="43" height="43" rx="10.5" fill="none" stroke="#fff" strokeOpacity=".18" />
      {glyph}
    </svg>
  );
}

/** Ícono de archivo según su tipo (para Archivos y el escritorio). */
export function FileIcon({ kind, s = 44, thumb }) {
  if (thumb) return <span className="fthumb" style={{ width: s, height: s, backgroundImage: `url(${thumb})` }} />;
  const c = { dir: '#4C9AFF', img: '#34D399', audio: '#F472B6', web: '#22D3EE', text: '#E5E7EB', file: '#A1A1AA' }[kind] || '#A1A1AA';
  if (kind === 'dir') return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true"><path d="M5 13a4 4 0 0 1 4-4h9l4 5h17a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="#2F7BE8" /><path d="M5 20a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill={c} /></svg>
  );
  const label = { img: 'IMG', audio: '♪', web: '</>', text: 'TXT', file: '···' }[kind] || '';
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M11 5h17l10 10v26a2.5 2.5 0 0 1-2.5 2.5h-24A2.5 2.5 0 0 1 9 41V7.500A2.500 2.500 0 0 1 11 5z" fill="#F8FAFC" stroke="#CBD5E1" />
      <path d="M28 5v10h10" fill="#E2E8F0" />
      <rect x="13" y="26" width="22" height="11" rx="3" fill={kind === 'text' ? '#64748B' : c} />
      <text x="24" y="34.500" textAnchor="middle" fontSize="7.500" fontWeight="700" fill="#fff" fontFamily="system-ui">{label}</text>
    </svg>
  );
}
