/** Registro de aplicaciones de Tovel OS. */
import Archivos from './Archivos';
import Terminal from './Terminal';
import Editor from './Editor';
import Navegador from './Navegador';
import { Notas, Calculadora, Calendario } from './Oficina';
import { Musica, Fotos, Camara, Dibujo } from './Media';
import { Ajustes, Monitor, Acerca, Reloj, Clima, Minas } from './Sistema';

export const APPS = {
  archivos: { name: 'Archivos', C: Archivos, w: 860, h: 540, minW: 420 },
  navegador: { name: 'Navegador', C: Navegador, w: 980, h: 640, minW: 380, single: true },
  terminal: { name: 'Terminal', C: Terminal, w: 720, h: 460 },
  editor: { name: 'Editor de texto', C: Editor, w: 760, h: 540, minW: 360 },
  notas: { name: 'Notas', C: Notas, w: 780, h: 520, minW: 420, single: true },
  calendario: { name: 'Calendario', C: Calendario, w: 920, h: 600, minW: 420, single: true },
  calculadora: { name: 'Calculadora', C: Calculadora, w: 320, h: 520, minW: 280, minH: 420, single: true },
  musica: { name: 'Música', C: Musica, w: 820, h: 520, minW: 420, single: true },
  fotos: { name: 'Fotos', C: Fotos, w: 860, h: 580, single: true },
  camara: { name: 'Cámara', C: Camara, w: 720, h: 540, single: true },
  dibujo: { name: 'Dibujo', C: Dibujo, w: 900, h: 640, minW: 420 },
  reloj: { name: 'Reloj', C: Reloj, w: 460, h: 600, minW: 340, single: true },
  clima: { name: 'Clima', C: Clima, w: 440, h: 680, minW: 340, single: true },
  minas: { name: 'Buscaminas', C: Minas, w: 460, h: 580, minW: 340, single: true },
  monitor: { name: 'Monitor del sistema', C: Monitor, w: 760, h: 520, minW: 420, single: true },
  ajustes: { name: 'Ajustes', C: Ajustes, w: 820, h: 560, minW: 420, single: true },
  acerca: { name: 'Acerca de Tovel OS', C: Acerca, w: 360, h: 440, single: true, hidden: true },
};
