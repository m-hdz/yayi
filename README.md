# Lienzo Botánico

Una floristería virtual inmersiva hecha de píxeles y voxels. Elige flores en una tienda 3D, compón un ramo, escríbele una tarjeta a quien quieras y compártelo con un enlace que no se marchita.

> Proyecto React + TypeScript + Vite + Three.js. Sin backend: el ramo y la dedicatoria viajan comprimidos dentro del propio enlace.

## Qué puedes hacer

- **Entrar al invernadero**: pantalla de bienvenida con cielo estrellado, un ramo 3D que gira y pétalos flotando.
- **Explorar la tienda en 3D**: muévete con WASD / flechas, arrastra para mirar, rueda para acercar; en móvil hay joystick táctil. Hay 9 variedades de flores repartidas en estantes, cestas colgantes y mesas.
- **Elegir flores**: toca una flor para añadirla a la canasta (hasta 27 tallos). La canasta muestra las flores agrupadas, permite quitar una a una, vaciarla con confirmación y pasar al taller.
- **Hablar con Granola**: una chihuahua voxel color caramelo, con orejas enormes, pecho y patas blancas y ojos oscuros. Te ofrece un trato: *«Si no me das una galleta, me siento encima de las peonías. ¿Trato?»*. Puedes aceptar, darle una galleta o acariciarla; mueve las orejas, parpadea y lanza corazones.
- **Diseñar el ramo**: escena 3D con el ramo formado por tus flores reales. Elige papel a la izquierda, lazo a la derecha y una de las cuatro formas (clásico, vertical, salvaje o jardín) desde el selector «La forma». Usa «Más colores» para desbloquear toda la paleta.
- **Escribir la dedicatoria**: tarjeta de papel crema con textura y bordes rasgados, tipografía manuscrita, sugerencias de mensajes, contador de caracteres y validación. Opcionalmente, ponle música con el buscador de canciones.
- **Recibir el regalo**: cielo nocturno con estrellas y partículas, tarjeta, ramo interactivo y botones para descargar el ramo en PNG (1080 × 1350), compartir con la Web Share API, copiar el enlace o enviarlo por WhatsApp. En escritorio el ramo queda a la izquierda y la tarjeta a la derecha.
- **Abrir un enlace compartido**: el ramo se reconstruye exactamente igual, sin instalar nada ni crear cuentas. Si el enlace está dañado se muestra una pantalla de recuperación amable.
- **Instalar como app**: manifest, iconos y service worker con soporte offline. El build inyecta los assets con hash en la caché del service worker, así que una sola visita online basta para abrir la app (y los ramos compartidos) sin conexión.

## Música opcional

La tarjeta acepta una canción. El buscador intenta primero el servidor local **Neptune** (Tidal, Qobuz o Apple Music, pistas completas) y, si no está encendido, usa la API pública de iTunes con previews de 30 segundos. Todo ocurre en el navegador: no hay claves ni backend en el build.

### Neptune local (opcional)

El servidor del ZIP adjunto vive en la carpeta `neptune/`. Se arranca en el mismo ordenador:

```bash
cd neptune
node discover.mjs
node server.mjs
```

Queda escuchando en `http://127.0.0.1:8788` con CORS abierto. La app lo detecta sola al buscar y muestra «Neptune local · pistas completas» cuando responde. El servidor debe seguir encendido para reproducir esas pistas completas; el enlace guarda el identificador de la pista y la app pide un flujo nuevo al abrirlo.

Sin Neptune, todo sigue funcionando con iTunes y el reproductor de previews.

## Tecnologías

- **React 18 + TypeScript + Vite 5**
- **Three.js 0.170** con escenas propias (sin react-three-fiber)
- Geometría voxel procedural: `BoxGeometry` instanciado, colores por instancia, sin imágenes externas ni emojis
- **lz-string** para comprimir el ramo dentro del hash (`#/ramo/<payload>`)
- Canvas 2D para iconos de flores y exportación del PNG final
- Búsqueda de música en el navegador: Neptune local (opcional) + iTunes Search API como respaldo
- **@fontsource**: Pixelify Sans, Caveat y Nunito (autoalojadas, funcionan offline)
- PWA manual (`manifest.webmanifest` + `sw.js`) y despliegue con GitHub Actions

## Cómo arrancarlo

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

### Build de producción

```bash
npm run build
npm run preview
```

El build queda en `dist/`. El proyecto usa `base: './'` y rutas por hash, así que funciona en cualquier subcarpeta estática.

### Comprobar tipos

```bash
npx tsc -b
```

### Regenerar iconos y portada OG (opcional)

```bash
python -m pip install pillow fonttools brotli
python scripts/make_icons.py
```

Los archivos se escriben en `public/icons/`.

## Desplegar en GitHub Pages

1. Crea un repositorio y sube el proyecto a la rama `main`.
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. El workflow `.github/workflows/deploy.yml` compila y publica en cada push a `main`.
4. La primera vez que cargues la página, el service worker se registra en producción.

No hace falta configurar ninguna variable: el enlace compartido se genera con la URL actual (`window.location`), por lo que funciona igual en localhost, en Pages o en cualquier hosting estático.

## Estructura

```
src/
  components/       Piezas de interfaz (canasta, diálogo de Granola, buscador de canciones, joystick, toasts, modales...)
  data/             Catálogo de flores, paletas, formas de ramo, layout de la tienda y búsqueda de música
  hooks/            Temporizadores de carga
  models/           Generadores voxel (flores, ramo, Granola, props de la tienda)
  scenes/           Escenas Three.js (intro, tienda, taller, entrega)
  screens/          Pantallas React (intro, tienda, diseño, dedicatoria, entrega, enlace inválido)
  state/            Reducer del ramo y codificación/decodificación del enlace
  utils/            Color, iconos pixel-art en canvas
  types.ts          Tipos y límites compartidos
public/
  icons/            Iconos PWA y portada OG generados
  manifest.webmanifest
  sw.js
neptune/            Servidor local opcional de música (Tidal/Qobuz/Apple) del ZIP adjunto
scripts/
  make_icons.py     Generador de iconos y portada
```

## Detalles del enlace compartido

- El estado se serializa con claves cortas (`v, f, w, r, a, to, m, fr, sg`) y se comprime con `compressToEncodedURIComponent`.
- Se validan especie, color, papel, lazo, forma del ramo, longitudes de la dedicatoria y la canción opcional al decodificar. Los enlaces antiguos siguen abriéndose con la forma clásica y sin música.
- Al terminar el ramo, la URL se actualiza sola con `#/ramo/...`. Si abres ese enlace, la app entra directamente en la pantalla de entrega en modo regalo.
- No hay servidor ni base de datos: el enlace es el regalo.

## Créditos

Flores, ramos, Granola, tienda y tarjetas se dibujan por código. Tipografías de Google Fonts vía Fontsource. Hecho con píxeles, cariño y ninguna galleta real.
