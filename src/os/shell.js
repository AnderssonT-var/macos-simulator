/** Intérprete de la Terminal de Tovel OS. Los comandos actúan sobre el sistema de archivos virtual. */
import * as fs from './fs';
import { sys, prefs, apps, openApp, openPath, closeWin, notify, lock, shutdown, reboot, WALLS } from './sys';

const pad = (s, n) => String(s).padEnd(n);
const lines = (s) => (s === '' ? [] : String(s).replace(/\n$/, '').split('\n'));

/* ───────── Análisis de la línea ───────── */
function tokenize(src, env) {
  const out = [];
  let cur = '', q = null, has = false;
  const push = () => { if (has) out.push({ v: cur }); cur = ''; has = false; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === q) q = null;
      else if (c === '$' && q === '"') { const m = /^\w+/.exec(src.slice(i + 1)); if (m) { cur += env[m[0]] ?? ''; i += m[0].length; } else cur += c; }
      else cur += c;
    } else if (c === '"' || c === "'") { q = c; has = true; }
    else if (c === '\\' && i + 1 < src.length) { cur += src[++i]; has = true; }
    else if (/\s/.test(c)) push();
    else if (c === '|' || c === ';') { push(); out.push({ op: c }); }
    else if (c === '&' && src[i + 1] === '&') { push(); out.push({ op: '&&' }); i++; }
    else if (c === '>') { push(); if (src[i + 1] === '>') { out.push({ op: '>>' }); i++; } else out.push({ op: '>' }); }
    else if (c === '$') { const m = /^\w+/.exec(src.slice(i + 1)); if (m) { cur += env[m[0]] ?? ''; i += m[0].length; has = true; } else { cur += c; has = true; } }
    else { cur += c; has = true; }
  }
  if (q) throw new Error('Faltan comillas de cierre');
  push();
  return out;
}

const globRe = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
function expand(arg, cwd) {
  if (!/[*?]/.test(arg)) return [arg];
  const i = arg.lastIndexOf('/');
  const d = i >= 0 ? arg.slice(0, i) || '/' : '.';
  const re = globRe(i >= 0 ? arg.slice(i + 1) : arg);
  try {
    const hits = fs.ls(fs.norm(d, cwd)).filter((e) => re.test(e.name)).map((e) => (i >= 0 ? `${d === '/' ? '' : d}/${e.name}` : e.name));
    return hits.length ? hits : [arg];
  } catch { return [arg]; }
}

/* ───────── Comandos ───────── */
const flags = (args) => {
  const f = new Set(), rest = [];
  for (const a of args) if (/^-[a-zA-Z]+$/.test(a)) [...a.slice(1)].forEach((c) => f.add(c)); else rest.push(a);
  return [f, rest];
};
const fdate = (m) => new Date(m).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '');
const input = (c, rest) => (rest.length ? rest.map((p) => fs.read(fs.norm(p, c.cwd))).join('') : c.stdin ?? '');

const HELP = [
  ['Archivos', 'ls  cd  pwd  cat  touch  mkdir  rm  mv  cp  find  tree  du  df'],
  ['Texto', 'echo  grep  head  tail  wc  sort  uniq  rev  seq'],
  ['Sistema', 'abrir  apps  ps  kill  sysinfo  whoami  date  cal  env  export  history'],
  ['Ajustes', 'fondo  tema  notificar  bloquear  reiniciar  apagar'],
  ['Red', 'curl  ping  clima'],
  ['Código', 'node  calc  editar'],
  ['Otros', 'clear  ayuda  man  descargar  exit'],
];
const MAN = {
  ls: 'ls [-l] [-a] [ruta]   Lista el contenido de una carpeta.', cd: 'cd [ruta]   Cambia de carpeta. Sin ruta vuelve a ~.',
  cat: 'cat archivo...   Muestra el contenido.', echo: 'echo texto [> archivo]   Escribe texto. Con > lo guarda; con >> lo añade.',
  rm: 'rm [-r] ruta...   Borra de forma definitiva. Las carpetas necesitan -r.', grep: 'grep [-i] [-n] [-v] patrón [archivo]   Filtra líneas.',
  node: 'node archivo.js | node -e "código"   Ejecuta JavaScript.', abrir: 'abrir ruta|app   Abre un archivo, carpeta o aplicación.',
  find: 'find [ruta] [-name patrón]   Busca archivos.', curl: 'curl url   Descarga texto de una dirección (si el sitio lo permite).',
  clima: 'clima [ciudad]   Clima actual con datos reales.', fondo: `fondo [${WALLS.map((w) => w[0]).join('|')}]`, tema: 'tema claro|oscuro',
  calc: 'calc expresión   Ej.: calc (4+8)*3', editar: 'editar archivo   Abre el archivo en el Editor.', kill: 'kill id   Cierra una ventana (mira los id con ps).',
};

const C = {
  ayuda: () => 'Comandos de Tovel OS\n\n' + HELP.map(([g, c]) => `  ${pad(g, 9)} ${c}`).join('\n') + '\n\nUsa «man comando» para ver detalles. Tab completa nombres. ↑ ↓ recorre el historial.\nPuedes encadenar:  ls | grep txt   ·   echo hola > a.txt && cat a.txt',
  man: (c, [n]) => MAN[n] || (C[n] ? `${n}: sin página de ayuda todavía.` : `No hay manual para «${n || ''}».`),
  pwd: (c) => c.cwd,
  cd: (c, [p = '~']) => {
    const t = fs.norm(p === '-' ? c.env.OLDPWD || c.cwd : p, c.cwd);
    if (!fs.exists(t)) throw new Error(`cd: no existe: ${p}`);
    if (!fs.isDir(t)) throw new Error(`cd: no es una carpeta: ${p}`);
    c.env.OLDPWD = c.cwd; c.cwd = t; c.env.PWD = t;
    return '';
  },
  ls: (c, args) => {
    const [f, rest] = flags(args);
    const targets = rest.length ? rest : ['.'];
    return targets.map((t) => {
      const p = fs.norm(t, c.cwd);
      if (fs.isFile(p)) return t;
      const list = fs.ls(p, { hidden: f.has('a') });
      const head = targets.length > 1 ? `${t}:\n` : '';
      if (f.has('l')) return head + list.map((e) => `${e.dir ? 'd' : '-'}rw-r--r--  ${pad(prefs.get().user.toLowerCase().split(' ')[0], 9)} ${String(e.dir ? e.count : e.size).padStart(7)}  ${pad(fdate(e.m), 14)} ${e.dir ? `\x01${e.name}/\x02` : e.name}`).join('\n');
      return head + list.map((e) => (e.dir ? `\x01${e.name}/\x02` : e.name)).join(c.piped ? '\n' : '  ');
    }).join('\n\n');
  },
  cat: (c, args) => { if (!args.length && c.stdin == null) throw new Error('cat: falta el archivo'); const d = input(c, args); return fs.isData(d) ? '[archivo binario: ábrelo con «abrir»]' : d; },
  echo: (c, args) => args.join(' '),
  touch: (c, args) => { if (!args.length) throw new Error('touch: falta el nombre'); args.forEach((a) => { const p = fs.norm(a, c.cwd); if (!fs.exists(p)) fs.write(p, ''); }); return ''; },
  mkdir: (c, args) => { const [f, rest] = flags(args); if (!rest.length) throw new Error('mkdir: falta el nombre'); rest.forEach((a) => fs.mkdir(fs.norm(a, c.cwd), { p: f.has('p') })); return ''; },
  rm: (c, args) => {
    const [f, rest] = flags(args);
    if (!rest.length) throw new Error('rm: falta la ruta');
    rest.forEach((a) => { const p = fs.norm(a, c.cwd); if (fs.isDir(p) && !f.has('r')) throw new Error(`rm: «${a}» es una carpeta (usa -r)`); fs.rm(p); });
    return '';
  },
  mv: (c, args) => { if (args.length < 2) throw new Error('mv: origen y destino'); const d = args.pop(); args.forEach((a) => fs.mv(fs.norm(a, c.cwd), fs.norm(d, c.cwd))); return ''; },
  cp: (c, args) => { const [, rest] = flags(args); if (rest.length < 2) throw new Error('cp: origen y destino'); const d = rest.pop(); rest.forEach((a) => fs.cp(fs.norm(a, c.cwd), fs.norm(d, c.cwd))); return ''; },
  find: (c, args) => {
    const i = args.indexOf('-name');
    const re = i >= 0 ? globRe(args[i + 1] || '*') : null;
    const start = args[0] && args[0] !== '-name' ? args[0] : '.';
    const out = [];
    const rootp = fs.norm(start, c.cwd);
    if (!fs.exists(rootp)) throw new Error(`find: no existe: ${start}`);
    fs.walk(rootp, (p) => { if (!re || re.test(fs.base(p))) out.push(p === rootp ? start : start.replace(/\/$/, '') + p.slice(rootp.length)); });
    return out.join('\n');
  },
  tree: (c, [p = '.']) => {
    const rootp = fs.norm(p, c.cwd);
    const out = [p];
    let nd = 0, nf = 0;
    const go = (path, pre) => {
      const list = fs.ls(path);
      list.forEach((e, i) => {
        const last = i === list.length - 1;
        out.push(pre + (last ? '└── ' : '├── ') + (e.dir ? `\x01${e.name}\x02` : e.name));
        if (e.dir) { nd++; go(e.path, pre + (last ? '    ' : '│   ')); } else nf++;
      });
    };
    go(rootp, '');
    return out.join('\n') + `\n\n${nd} carpetas, ${nf} archivos`;
  },
  du: (c, [p = '.']) => `${fs.fmtSize(fs.size(fs.node(fs.norm(p, c.cwd))))}\t${p}`,
  df: () => { const u = fs.usage(); return `Disco         Tamaño   Usado    Libre   Uso\nnavegador     ${pad(fs.fmtSize(u.total), 8)} ${pad(fs.fmtSize(u.used), 8)} ${pad(fs.fmtSize(u.total - u.used), 7)} ${Math.round((u.used / u.total) * 100)}%`; },
  grep: (c, args) => {
    const [f, rest] = flags(args);
    const [pat, ...files] = rest;
    if (pat == null) throw new Error('grep: falta el patrón');
    let re; try { re = new RegExp(pat, f.has('i') ? 'i' : ''); } catch { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), f.has('i') ? 'i' : ''); }
    return lines(input(c, files)).map((l, i) => [l, i]).filter(([l]) => re.test(l) !== f.has('v')).map(([l, i]) => (f.has('n') ? `${i + 1}:${l}` : l)).join('\n');
  },
  head: (c, args) => { const n = args[0] === '-n' ? +args.splice(0, 2)[1] : 10; return lines(input(c, args)).slice(0, n).join('\n'); },
  tail: (c, args) => { const n = args[0] === '-n' ? +args.splice(0, 2)[1] : 10; return lines(input(c, args)).slice(-n).join('\n'); },
  wc: (c, args) => { const [f, rest] = flags(args); const t = input(c, rest); const r = { l: lines(t).length, w: t.split(/\s+/).filter(Boolean).length, c: t.length }; const ks = f.size ? [...f] : ['l', 'w', 'c']; return ks.map((k) => r[k]).join('  ') + (rest[0] ? '  ' + rest[0] : ''); },
  sort: (c, args) => { const [f, rest] = flags(args); const r = lines(input(c, rest)).sort((a, b) => (f.has('n') ? parseFloat(a) - parseFloat(b) : a.localeCompare(b, 'es'))); return (f.has('r') ? r.reverse() : r).join('\n'); },
  uniq: (c, args) => lines(input(c, args)).filter((l, i, a) => l !== a[i - 1]).join('\n'),
  rev: (c, args) => lines(input(c, args)).map((l) => [...l].reverse().join('')).join('\n'),
  seq: (c, [a, b]) => { const s = b == null ? 1 : +a, e = b == null ? +a : +b; if (!(e - s < 5000)) throw new Error('seq: rango inválido'); return Array.from({ length: Math.max(0, e - s + 1) }, (_, i) => s + i).join('\n'); },
  whoami: () => prefs.get().user,
  date: () => new Date().toLocaleString('es', { dateStyle: 'full', timeStyle: 'medium' }),
  cal: () => {
    const d = new Date(), y = d.getFullYear(), m = d.getMonth();
    const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    let out = `   ${d.toLocaleDateString('es', { month: 'long', year: 'numeric' })}\nlu ma mi ju vi sá do\n` + '   '.repeat(first);
    for (let i = 1; i <= days; i++) out += (i === d.getDate() ? `\x01${String(i).padStart(2)}\x02` : String(i).padStart(2)) + ((first + i) % 7 === 0 ? '\n' : ' ');
    return out;
  },
  uname: (c, args) => (args.includes('-a') ? `TovelOS 2.0 web ${navigator.platform || ''} ${navigator.hardwareConcurrency || '?'} núcleos` : 'TovelOS'),
  env: (c) => Object.entries(c.env).map(([k, v]) => `${k}=${v}`).join('\n'),
  export: (c, args) => { args.forEach((a) => { const i = a.indexOf('='); if (i > 0) c.env[a.slice(0, i)] = a.slice(i + 1); }); return ''; },
  history: (c) => c.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n'),
  clear: (c) => { c.clear = true; return ''; },
  exit: (c) => { closeWin(c.winId); return ''; },
  apps: () => Object.entries(apps()).filter(([, a]) => !a.hidden).map(([id, a]) => `${pad(id, 12)} ${a.name}`).join('\n'),
  abrir: (c, [t]) => {
    if (!t) throw new Error('abrir: indica un archivo, carpeta o app');
    const key = t.toLowerCase();
    const id = apps()[key] ? key : Object.keys(apps()).find((k) => apps()[k].name.toLowerCase() === key);
    if (id) { openApp(id); return `Abriendo ${apps()[id].name}…`; }
    const p = fs.norm(t, c.cwd);
    if (!fs.exists(p)) throw new Error(`abrir: no existe «${t}»`);
    openPath(p);
    return '';
  },
  editar: (c, [t]) => { if (!t) throw new Error('editar: falta el archivo'); const p = fs.norm(t, c.cwd); if (!fs.exists(p)) fs.write(p, ''); openApp('editor', { path: p }); return ''; },
  descargar: (c, [t]) => { if (!t) throw new Error('descargar: falta el archivo'); fs.download(fs.norm(t, c.cwd)); return `Descargando ${t} a tu dispositivo…`; },
  ps: () => 'ID   APP           TÍTULO\n' + sys.get().wins.map((w) => `${pad(w.id, 4)} ${pad(w.app, 13)} ${w.title}${w.min ? ' (minimizada)' : ''}`).join('\n'),
  kill: (c, [id]) => { const w = sys.get().wins.find((x) => x.id === +id); if (!w) throw new Error(`kill: no hay ventana ${id}`); closeWin(w.id); return `Ventana ${id} cerrada.`; },
  sysinfo: () => {
    const p = prefs.get(), u = fs.usage(), up = Math.round((Date.now() - sys.get().started) / 1000);
    const rows = [['Sistema', 'Tovel OS 2.0'], ['Usuario', p.user], ['Pantalla', `${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio}x`], ['Procesador', `${navigator.hardwareConcurrency || '?'} núcleos`], ['Memoria', navigator.deviceMemory ? `${navigator.deviceMemory} GB` : 'no disponible'], ['Disco', `${fs.fmtSize(u.used)} de ${fs.fmtSize(u.total)}`], ['Encendido', `${Math.floor(up / 60)} min ${up % 60} s`], ['Ventanas', sys.get().wins.length], ['Tema', p.theme], ['Red', navigator.onLine ? 'en línea' : 'sin conexión']];
    const art = ['\x01 ████████████ \x02', '\x01 ▀▀▀▀██▀▀▀▀▀▀ \x02', '\x01     ██    ●  \x02', '\x01     ██       \x02', '\x01     ██       \x02', '\x01     ▀█▄▄▄▄   \x02', '\x01       ▀▀▀▀   \x02'];
    return rows.map(([k, v], i) => `${art[i] || ' '.repeat(14)}  ${pad(k, 11)} ${v}`).join('\n');
  },
  calc: (c, args) => {
    const e = args.join(' ').replace(/\^/g, '**').replace(/,/g, '.');
    if (!/^[\d\s+\-*/%().e]+$/i.test(e)) throw new Error('calc: solo números y + - * / % ^ ( )');
    return String(Function(`"use strict";return (${e})`)());
  },
  node: async (c, args) => {
    let code;
    if (args[0] === '-e') code = args.slice(1).join(' ');
    else if (args[0]) code = fs.read(fs.norm(args[0], c.cwd));
    else throw new Error('node: usa «node archivo.js» o «node -e "código"»');
    const out = [];
    const show = (v) => (typeof v === 'string' ? v : (() => { try { return JSON.stringify(v, null, 1).replace(/\n\s*/g, ' '); } catch { return String(v); } })());
    const log = (...a) => out.push(a.map(show).join(' '));
    try {
      const r = await new Function('console', 'fs', `"use strict";return (async()=>{${code}\n})()`)({ log, info: log, warn: log, error: log }, { leer: (p) => fs.read(fs.norm(p, c.cwd)), escribir: (p, d) => fs.write(fs.norm(p, c.cwd), String(d)), listar: (p = '.') => fs.ls(fs.norm(p, c.cwd)).map((e) => e.name) });
      if (r !== undefined) out.push(show(r));
    } catch (e) { out.push(`\x03${e.name}: ${e.message}\x02`); }
    return out.join('\n');
  },
  curl: async (c, [url]) => {
    if (!url) throw new Error('curl: falta la dirección');
    try {
      const r = await fetch(/^https?:/.test(url) ? url : 'https://' + url);
      const t = await r.text();
      return t.length > 6000 ? t.slice(0, 6000) + `\n… (${t.length} caracteres en total)` : t;
    } catch { throw new Error('curl: el sitio no respondió o no permite leerlo desde el navegador (CORS)'); }
  },
  ping: async (c, [host]) => {
    if (!host) throw new Error('ping: falta el destino');
    const url = (/^https?:/.test(host) ? host : 'https://' + host).replace(/\/$/, '') + '/favicon.ico?' + Date.now();
    const out = [`PING ${host}`];
    for (let i = 0; i < 3; i++) {
      const t = performance.now();
      try { await fetch(url, { mode: 'no-cors', cache: 'no-store' }); out.push(`respuesta de ${host}: tiempo=${Math.round(performance.now() - t)} ms`); }
      catch { out.push(`${host}: sin respuesta`); }
    }
    return out.join('\n');
  },
  clima: async (c, args) => {
    const city = args.join(' ') || 'Quito';
    try {
      const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=${encodeURIComponent(city)}`)).json();
      const loc = g.results?.[0];
      if (!loc) return `No encontré «${city}».`;
      const w = (await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,apparent_temperature`)).json()).current;
      return `${loc.name}, ${loc.country}\n  Temperatura  ${w.temperature_2m} °C (sensación ${w.apparent_temperature} °C)\n  Humedad      ${w.relative_humidity_2m} %\n  Viento       ${w.wind_speed_10m} km/h`;
    } catch { throw new Error('clima: sin conexión con el servicio'); }
  },
  fondo: (c, [n]) => { if (!WALLS.some((w) => w[0] === n)) return 'Fondos: ' + WALLS.map((w) => w[0]).join(', '); prefs.set({ wallpaper: n }); return `Fondo cambiado a ${n}.`; },
  tema: (c, [t]) => { if (!['claro', 'oscuro'].includes(t)) return 'Uso: tema claro|oscuro'; prefs.set({ theme: t }); return `Tema ${t}.`; },
  notificar: (c, args) => { notify({ title: 'Terminal', body: args.join(' ') || 'Hola', app: 'terminal' }); return ''; },
  bloquear: () => { lock(); return ''; },
  reiniciar: () => { reboot(); return ''; },
  apagar: () => { shutdown(); return ''; },
  sleep: (c, [s = 1]) => new Promise((r) => setTimeout(() => r(''), Math.min(+s || 1, 10) * 1000)),
  which: (c, [n]) => (C[ALIAS[n] || n] ? `/sistema/bin/${ALIAS[n] || n}` : `${n}: no encontrado`),
};
const ALIAS = { help: 'ayuda', open: 'abrir', limpiar: 'clear', cls: 'clear', fecha: 'date', neofetch: 'sysinfo', nano: 'editar', dir: 'ls', ll: 'ls', less: 'cat', more: 'cat', shutdown: 'apagar', reboot: 'reiniciar' };
export const COMMANDS = [...Object.keys(C), ...Object.keys(ALIAS)].sort();

/** Ejecuta una línea completa. ctx = { cwd, env, history, winId } → { out, err, clear } */
export async function run(line, ctx) {
  ctx.clear = false;
  let tokens;
  try { tokens = tokenize(line, ctx.env); } catch (e) { return { parts: [{ err: e.message }] }; }
  const chains = [[]];
  for (const t of tokens) if (t.op === ';' || t.op === '&&') chains.push([{ join: t.op }]); else chains.at(-1).push(t);
  const outs = [];
  let failed = false;
  for (const chain of chains) {
    const joiner = chain[0]?.join; if (joiner) chain.shift();
    if (joiner === '&&' && failed) continue;
    if (!chain.length) continue;
    failed = false;
    const stages = [[]];
    for (const t of chain) if (t.op === '|') stages.push([]); else stages.at(-1).push(t);
    let stdin = null, err = null;
    for (const [si, stage] of stages.entries()) {
      let redir = null;
      const words = [];
      for (let i = 0; i < stage.length; i++) {
        if (stage[i].op === '>' || stage[i].op === '>>') { redir = { append: stage[i].op === '>>', to: stage[++i]?.v }; } else words.push(stage[i].v);
      }
      if (!words.length) continue;
      const assign = /^(\w+)=(.*)$/.exec(words[0]);
      if (assign && words.length === 1) { ctx.env[assign[1]] = assign[2]; stdin = ''; continue; }
      let [name, ...args] = words;
      if (ALIAS[name]) { if (name === 'll') args.unshift('-l'); name = ALIAS[name]; }
      const fn = C[name];
      try {
        if (!fn) throw new Error(`${name}: comando no encontrado. Escribe «ayuda».`);
        ctx.stdin = stdin;
        ctx.piped = si < stages.length - 1 || !!redir;
        let res = await fn(ctx, args.flatMap((a) => expand(a, ctx.cwd)));
        res = res == null ? '' : String(res);
        if (ctx.piped) res = res.replace(/[\x01\x02\x03]/g, '');
        if (redir) {
          if (!redir.to) throw new Error('Falta el archivo después de >');
          fs.write(fs.norm(redir.to, ctx.cwd), res.replace(/[\x01\x02\x03]/g, '') + (res.endsWith('\n') ? '' : '\n'), { append: redir.append });
          res = '';
        }
        stdin = res;
      } catch (e) { err = e.message; break; }
    }
    if (err) { outs.push({ err }); failed = true; } else if (stdin) outs.push({ out: stdin });
    if (ctx.clear) outs.length = 0;
  }
  return { parts: outs, clear: ctx.clear };
}

/** Autocompletado con Tab: devuelve { line, options } */
export function complete(line, cwd) {
  const m = /(\S*)$/.exec(line);
  const word = m[1];
  const before = line.slice(0, line.length - word.length);
  const first = !/\S/.test(before.split(/[|;]|&&/).pop());
  let cands;
  if (first && !word.includes('/')) cands = COMMANDS.filter((c) => c.startsWith(word)).map((c) => c + ' ');
  else {
    const i = word.lastIndexOf('/');
    const d = i >= 0 ? word.slice(0, i + 1) : '';
    const stem = i >= 0 ? word.slice(i + 1) : word;
    try { cands = fs.ls(fs.norm(d || '.', cwd), { hidden: stem.startsWith('.') }).filter((e) => e.name.startsWith(stem)).map((e) => d + e.name.replace(/ /g, '\\ ') + (e.dir ? '/' : ' ')); } catch { cands = []; }
  }
  if (!cands.length) return { line, options: [] };
  if (cands.length === 1) return { line: before + cands[0], options: [] };
  let pre = cands[0];
  for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
  return { line: before + (pre.length > word.length ? pre : word), options: cands.map((c) => c.trim()) };
}
