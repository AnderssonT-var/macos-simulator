/**
 * Sistema de archivos virtual de Tovel OS.
 * Árbol en memoria que se guarda en el navegador (localStorage).
 * Nodo carpeta: { t:'d', c:{nombre: nodo}, m }   Nodo archivo: { t:'f', d:texto|dataURL, m }
 */
import { createStore, load } from './store';

export const HOME = '/home/tovel';
export const TRASH = HOME + '/.Papelera';
const KEY = 'tovelos.fs.v1';

const now = () => Date.now();
const dir = (c = {}) => ({ t: 'd', c, m: now() });
const file = (d = '') => ({ t: 'f', d, m: now() });

const LEEME = `Bienvenido a Tovel OS
=====================

Este es un sistema de escritorio que vive en tu navegador.
Todo lo que hagas aquí se guarda en este dispositivo.

Prueba esto:
  1. Abre la Terminal y escribe:  ayuda
  2. Crea un archivo:             echo "hola" > hola.txt
  3. Búscalo en Archivos, dentro de tu carpeta personal.
  4. Arrastra un archivo de tu computadora a la ventana de Archivos.
  5. Pulsa Ctrl + K para buscar apps, archivos o hacer una cuenta.

Desarrollado por A.T. · Tovel
`;

const PAGINA = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Mi primera página</title>
<style>
  body{font-family:system-ui;margin:0;min-height:100vh;display:grid;place-items:center;background:#14161A;color:#F4EEE4}
  h1{font-size:44px;margin:0 0 8px} b{color:#F2542D}
  button{font:inherit;padding:10px 18px;border-radius:999px;border:0;background:#F2542D;color:#fff;cursor:pointer}
</style>
</head>
<body>
  <main style="text-align:center">
    <h1>Hola desde <b>Tovel OS</b></h1>
    <p>Edita este archivo en el Editor y pulsa «Vista previa».</p>
    <button onclick="this.textContent='Clics: '+(++n)">Púlsame</button>
  </main>
  <script>let n=0</script>
</body>
</html>
`;

function seed() {
  return dir({
    home: dir({
      tovel: dir({
        Escritorio: dir({ 'Léeme.txt': file(LEEME) }),
        Documentos: dir({
          'pendientes.txt': file('- Probar la terminal\n- Cambiar el fondo en Ajustes\n- Dibujar algo\n'),
          Notas: dir({ 'Ideas.txt': file('Ideas\nApunta aquí lo que se te ocurra.') }),
        }),
        Descargas: dir(),
        Imágenes: dir(),
        Música: dir(),
        Proyectos: dir({
          'pagina.html': file(PAGINA),
          'suma.js': file('// Ejecútalo en la Terminal:  node suma.js\nconst numeros = [4, 8, 15, 16, 23, 42];\nconst total = numeros.reduce((a, b) => a + b, 0);\nconsole.log("Total:", total);\n'),
        }),
        '.Papelera': dir(),
      }),
    }),
    sistema: dir({
      'version.txt': file('Tovel OS 2.0\nNúcleo web · React\n'),
      'licencia.txt': file('Tovel OS · Desarrollado por A.T.\n'),
    }),
    tmp: dir(),
  });
}

let root = load(KEY, null) || seed();
export const fsStore = createStore({ v: 0, full: false });

let timer = null;
function persist() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(root));
      if (fsStore.get().full) fsStore.set({ full: false });
    } catch {
      fsStore.set({ full: true });
    }
  }, 150);
}
function touch() {
  fsStore.set((s) => ({ v: s.v + 1 }));
  persist();
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    try { localStorage.setItem(KEY, JSON.stringify(root)); } catch { /* sin espacio */ }
  });
}

/** Devuelve la ruta absoluta y limpia. Acepta ~, . y .. */
export function norm(path, cwd = HOME) {
  let p = String(path || '').trim();
  if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
  if (!p.startsWith('/')) p = cwd + '/' + p;
  const out = [];
  for (const part of p.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return '/' + out.join('/');
}
export const parent = (p) => norm(p + '/..');
export const base = (p) => p.split('/').filter(Boolean).pop() || '/';
export const ext = (p) => {
  const b = base(p);
  const i = b.lastIndexOf('.');
  return i > 0 ? b.slice(i + 1).toLowerCase() : '';
};
export const join = (a, b) => norm(a + '/' + b);
export const pretty = (p) => (p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p);

export function node(path) {
  const p = norm(path);
  let n = root;
  for (const part of p.split('/').filter(Boolean)) {
    if (!n || n.t !== 'd') return null;
    n = n.c[part];
  }
  return n || null;
}
export const exists = (p) => !!node(p);
export const isDir = (p) => node(p)?.t === 'd';
export const isFile = (p) => node(p)?.t === 'f';

const fail = (msg) => { throw new Error(msg); };

export function size(n) {
  if (!n) return 0;
  if (n.t === 'f') return n.d.length;
  return Object.values(n.c).reduce((a, c) => a + size(c), 0);
}

export function ls(path, { hidden = false } = {}) {
  const n = node(path);
  if (!n) fail(`No existe: ${path}`);
  if (n.t !== 'd') fail(`No es una carpeta: ${path}`);
  return Object.entries(n.c)
    .filter(([name]) => hidden || !name.startsWith('.'))
    .map(([name, c]) => ({ name, path: join(path, name), dir: c.t === 'd', size: size(c), m: c.m, count: c.t === 'd' ? Object.keys(c.c).length : 0 }))
    .sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name, 'es', { numeric: true }) : a.dir ? -1 : 1));
}

export function read(path) {
  const n = node(path);
  if (!n) fail(`No existe: ${path}`);
  if (n.t !== 'f') fail(`Es una carpeta: ${path}`);
  return n.d;
}

export function mkdir(path, { p = false } = {}) {
  const abs = norm(path);
  const parts = abs.split('/').filter(Boolean);
  let n = root;
  parts.forEach((part, i) => {
    if (!n.c[part]) {
      if (i < parts.length - 1 && !p) fail(`No existe la carpeta: /${parts.slice(0, i + 1).join('/')}`);
      n.c[part] = dir();
    } else if (n.c[part].t !== 'd') fail(`Ya existe un archivo: ${part}`);
    else if (i === parts.length - 1 && !p) fail(`Ya existe: ${abs}`);
    n = n.c[part];
  });
  touch();
  return abs;
}

export function write(path, data, { append = false } = {}) {
  const abs = norm(path);
  const par = node(parent(abs));
  if (!par || par.t !== 'd') fail(`No existe la carpeta: ${parent(abs)}`);
  const name = base(abs);
  const cur = par.c[name];
  if (cur && cur.t === 'd') fail(`Es una carpeta: ${abs}`);
  if (cur) { cur.d = append ? cur.d + data : data; cur.m = now(); }
  else par.c[name] = file(data);
  par.m = now();
  touch();
  return abs;
}

export function rm(path) {
  const abs = norm(path);
  if (abs === '/' || abs === HOME || abs === TRASH) fail('No se puede borrar esa carpeta');
  const par = node(parent(abs));
  if (!par || !par.c[base(abs)]) fail(`No existe: ${path}`);
  delete par.c[base(abs)];
  touch();
}

/** Nombre libre dentro de una carpeta: "foto.png" → "foto 2.png" */
export function freeName(folder, name) {
  const n = node(folder);
  if (!n || !n.c[name]) return name;
  const i = name.lastIndexOf('.');
  const stem = i > 0 ? name.slice(0, i) : name;
  const e = i > 0 ? name.slice(i) : '';
  let k = 2;
  while (n.c[`${stem} ${k}${e}`]) k++;
  return `${stem} ${k}${e}`;
}

export function mv(from, to) {
  const a = norm(from);
  let b = norm(to);
  const src = node(a);
  if (!src) fail(`No existe: ${from}`);
  if (isDir(b)) b = join(b, base(a));
  if (a === b) return b;
  if (b.startsWith(a + '/')) fail('No se puede mover una carpeta dentro de sí misma');
  const dest = node(parent(b));
  if (!dest || dest.t !== 'd') fail(`No existe la carpeta: ${parent(b)}`);
  delete node(parent(a)).c[base(a)];
  dest.c[base(b)] = src;
  src.m = now();
  touch();
  return b;
}

export function cp(from, to) {
  const a = norm(from);
  let b = norm(to);
  const src = node(a);
  if (!src) fail(`No existe: ${from}`);
  if (isDir(b)) b = join(b, base(a));
  if (b === a || b.startsWith(a + '/')) fail('El destino está dentro del origen');
  const dest = node(parent(b));
  if (!dest || dest.t !== 'd') fail(`No existe la carpeta: ${parent(b)}`);
  dest.c[base(b)] = JSON.parse(JSON.stringify(src));
  touch();
  return b;
}

/** Mueve a la papelera y recuerda de dónde salió. */
export function trash(path) {
  const a = norm(path);
  if (a.startsWith(TRASH)) return rm(a);
  const name = freeName(TRASH, base(a));
  const n = node(a);
  if (!n) fail(`No existe: ${path}`);
  n.from = a;
  return mv(a, join(TRASH, name));
}
export function restore(path) {
  const n = node(path);
  const target = n?.from || join(HOME, base(path));
  if (!isDir(parent(target))) mkdir(parent(target), { p: true });
  delete n.from;
  return mv(path, join(parent(target), freeName(parent(target), base(target))));
}
export function emptyTrash() {
  node(TRASH).c = {};
  touch();
}

/** Recorre el árbol. cb(ruta, nodo) */
export function walk(path, cb, { hidden = false } = {}) {
  const n = node(path);
  if (!n) return;
  const go = (p, nd) => {
    cb(p, nd);
    if (nd.t === 'd') for (const [name, c] of Object.entries(nd.c)) if (hidden || !name.startsWith('.')) go(join(p, name), c);
  };
  go(norm(path), n);
}

export function usage() {
  let used = 0;
  try { used = (localStorage.getItem(KEY) || JSON.stringify(root)).length; } catch { /* nada */ }
  return { used, total: 5 * 1024 * 1024 };
}

export function reset() {
  root = seed();
  touch();
}

export const isData = (d) => typeof d === 'string' && d.startsWith('data:');
export const KIND = {
  img: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'],
  audio: ['mp3', 'wav', 'ogg', 'm4a'],
  text: ['txt', 'md', 'js', 'json', 'css', 'csv', 'log', 'sh', 'py', 'xml', ''],
  web: ['html', 'htm'],
};
export const kind = (p) => (isDir(p) ? 'dir' : Object.keys(KIND).find((k) => KIND[k].includes(ext(p))) || 'file');

export const fmtSize = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

/** Lee un archivo del dispositivo y lo guarda en la carpeta indicada. */
export function importFile(f, folder) {
  return new Promise((resolve, reject) => {
    const isText = /^text\/|json|javascript|xml/.test(f.type) || KIND.text.includes(f.name.split('.').pop().toLowerCase()) || KIND.web.includes(f.name.split('.').pop().toLowerCase());
    if (f.size > 1.5 * 1024 * 1024) return reject(new Error(`«${f.name}» pesa más de 1,5 MB`));
    const r = new FileReader();
    r.onerror = () => reject(new Error('No se pudo leer el archivo'));
    r.onload = () => {
      try { resolve(write(join(folder, freeName(folder, f.name)), r.result)); } catch (e) { reject(e); }
    };
    if (isText) r.readAsText(f); else r.readAsDataURL(f);
  });
}

/** Descarga un archivo virtual al dispositivo real. */
export function download(path) {
  const d = read(path);
  const a = document.createElement('a');
  a.download = base(path);
  a.href = isData(d) ? d : URL.createObjectURL(new Blob([d], { type: 'text/plain;charset=utf-8' }));
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (!isData(d)) setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
