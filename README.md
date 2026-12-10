# Tovel OS · Simulador de escritorio

Un sistema de escritorio completo que funciona dentro del navegador, hecho con React.
No es una maqueta: las ventanas, los archivos, la terminal y las aplicaciones funcionan de verdad
y todo lo que haces queda guardado en tu dispositivo.

**Demo en vivo:** [anderssont-var.github.io/AnderssonT-var.github/demos/macos/](https://anderssont-var.github.io/AnderssonT-var.github/demos/macos/)

> El diseño, los íconos, los fondos y la música son originales de Tovel. No usa marcas ni recursos de terceros.

## Capturas

![Escritorio con Archivos, Terminal y Clima abiertos](docs/capturas/escritorio.jpg)

![Tema claro](docs/capturas/tema-claro.jpg)

![En el celular](docs/capturas/celular.jpg)

## Qué hace

**Sistema**

- Arranque, pantalla de bloqueo (con contraseña opcional), reinicio y apagado
- Ventanas reales: mover, redimensionar por los 8 bordes, minimizar, maximizar, varias a la vez y acople a los bordes
- Barra superior con menús, batería y conexión reales del dispositivo
- Dock, lanzador de aplicaciones y buscador (`Ctrl + K`) de apps, archivos y cálculos
- Centro de control (brillo, volumen, luz nocturna, no molestar, tema) y centro de avisos con calendario
- Menús contextuales en todo el sistema y atajos de teclado
- Temas claro y oscuro, color de acento, 6 fondos propios o una imagen tuya
- Se adapta al celular: cada ventana ocupa la pantalla y cada app se reacomoda a su ancho

**Sistema de archivos**

- Carpetas y archivos que se guardan en el navegador (`localStorage`)
- Papelera con restaurar y vaciar
- Subir archivos del dispositivo (arrastrando o con botón) y descargarlos de vuelta
- Copiar, cortar, pegar, duplicar, renombrar y arrastrar entre carpetas

**Terminal**

- Más de 50 comandos sobre el mismo sistema de archivos: `ls cd cat echo mkdir rm mv cp find tree grep head tail wc sort`…
- Tuberías, redirección y encadenado: `ls | grep txt`, `echo hola > a.txt && cat a.txt`
- Autocompletado con Tab, historial con flechas, variables y comodines
- `node archivo.js` ejecuta JavaScript, `clima quito` consulta el clima real, `abrir` lanza apps

**Aplicaciones (16)**

| App | Qué hace |
| --- | --- |
| Archivos | Explorador con vistas, búsqueda, arrastre y papelera |
| Navegador | Pestañas, historial, páginas web y archivos HTML guardados |
| Terminal | Intérprete de comandos |
| Editor de texto | Abrir, guardar, vista previa de HTML y Markdown, ejecutar JS |
| Notas | Notas con guardado automático (son archivos reales) |
| Calendario | Eventos con recordatorio a la hora indicada |
| Calculadora | Estándar y científica, con teclado e historial |
| Música | Pistas originales sintetizadas en vivo y audios del dispositivo |
| Fotos | Galería, zoom, giro, usar como fondo |
| Cámara | Usa la cámara real y guarda en Imágenes |
| Dibujo | Pincel, formas, relleno, deshacer, guardar |
| Reloj | Reloj mundial, cronómetro y temporizador |
| Clima | Datos reales de Open‑Meteo y pronóstico de 7 días |
| Buscaminas | Tres niveles, modo bandera para pantallas táctiles |
| Monitor del sistema | Rendimiento, memoria, procesos y cierre forzado |
| Ajustes | Aspecto, fondo, dock, sonido, bloqueo y almacenamiento |

## Tecnologías

React 19 · Vite · CSS (container queries) · Web Audio · Canvas · sin librerías de interfaz

## Estructura

```
src/
  os/     núcleo: archivos (fs.js), terminal (shell.js), ventanas y ajustes (sys.js), música (player.js)
  ui/     ventanas, barra, dock, paneles, diálogos e íconos
  apps/   las aplicaciones
public/fondos/   fondos de pantalla originales
```

## Ejecutar en local

```bash
npm install
npm run dev
```

Para generar la versión de producción: `npm run build` (la carpeta `dist/` funciona en cualquier ruta).

## Historial

- **2.0** — Reescritura completa como Tovel OS: sistema de archivos, terminal y 16 aplicaciones funcionales.
- **1.0** — Primera versión (etiqueta `v1-enfoco` en este repositorio).

---
Desarrollado por A.T. · [Tovel](https://anderssont-var.github.io/AnderssonT-var.github/)
