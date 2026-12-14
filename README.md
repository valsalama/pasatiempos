# Pasatiempos

Una colección de juegos de lógica, palabras y cartas que no se terminan nunca: cada partida se genera al momento, así que siempre hay un tablero nuevo. Hecho con HTML, CSS y JavaScript puro, sin frameworks ni paso de compilación.

Sitio en vivo: https://pasatiempos.vercel.app

## Juegos

32 juegos en total.

- **Lógica y números:** Sudoku, 2048, Nonogramas, Lights Out, Buscaminas, Torres de Hanoi, Mastermind, Flow, Puzzle deslizante, Pirámide matemática, Sort Liquid, Sokoban, Parking Jam, Loop Line, Tangram.
- **Palabras:** Crucigrama autodefinido, Sopa de letras, Ahorcado, Wordle, Anagramas, Spelling Bee, Conexiones, Criptograma, Escalera de palabras.
- **Clásicos y cartas:** Solitario, Mahjong solitario, Tateti, Memoria, Laberinto, Cuatro en línea, Reversi, Simon dice.

Al entrar a un juego que tiene desafío del día se elige entre partida libre y desafío del día. El desafío es un único tablero para todas las personas ese día.

Cada juego tiene un botón "Cómo se juega" que abre una mini partida guiada: un tablero chico donde se hacen los movimientos paso a paso, con pistas si te trabás (`js/tutorial.js` es el motor y `js/tutoriales-a.js` a `js/tutoriales-d.js` tienen el guion de cada juego).

## Características

- Partidas generadas aleatoriamente, con varios niveles de dificultad.
- Autoguardado: podés cerrar la pestaña y retomar la partida donde la dejaste.
- Controles con mouse, teclado y táctil (tocar, arrastrar y deslizar).
- Menú a pantalla completa con forma de aldea isométrica: cada juego es una plataforma con su edificio, ordenadas de más a menos jugado y unidas por un camino.
- Estilo "aldea" en todo el sitio, de día y de noche (de noche se encienden las ventanas y los faroles).
- Diseños completos para elegir desde el botón de la paleta (22 diseños en 8 familias): Rústico (Carpintería, Fieltro de taberna, Cuero y pergamino, Biblioteca victoriana), Pixel arcade (Cabina arcade, Neón vaporwave, Cyberpunk pixel, con sonidos retro), Café y prensa cozy (Café y pastelería, Herbario en el jardín, Librería y diario de viaje), Minimalista zen (Tinta sumi-e, Silencio botánico), Claymorphic (Bloques de madera pintada, con un dado 3D), Neón cyberpunk (Vaporwave cyber-grid, Neón underground, Neo-Tokyo y megalópolis nocturna), Galaxia cósmica (Nebulosa profunda, Retro sci-fi pulp, Observatorio astronómico) y Cómic y pop art (Animación de los años 30 con personajes propios, Novela gráfica noir, Publicidad vintage pop). Cada uno viste el menú, los botones y los tableros, y se carga solo cuando se elige.
- Efectos livianos automáticos en equipos lentos, con ahorro de datos o si el sistema pide menos movimiento.
- Diseño responsive, probado desde 280 px de ancho hasta pantallas grandes.
- Ranking opcional en la nube con inicio de sesión de Google (Supabase). El sitio funciona completo sin cuenta; los récords se guardan en el navegador.
- Sin cookies de seguimiento ni analítica. Ver `privacidad.html`.

## Tecnología

- HTML, CSS y JavaScript sin dependencias (cada juego es un módulo en `js/`).
- Router por hash y política de seguridad de contenido estricta (sin scripts inline).
- Sistema de estilos con variables CSS en `css/`.
- Tipografías alojadas en el propio sitio (`fonts/`: Source Sans 3 y Fraunces; y para los diseños Alegreya, Alegreya SC, Rye, Press Start 2P, Pixelify Sans, VT323, Playfair Display, Lora, Caveat, Noto Serif JP, Zen Kaku Gothic New, Fredoka, Orbitron, Rajdhani, Permanent Marker, Exo 2, Bungee, Cinzel, Bangers, Comic Neue y Special Elite), sin pedidos a Google Fonts. Todas con licencia libre: OFL, salvo Permanent Marker y Special Elite que son Apache 2.0.
- Botón de sonido en la barra con dos volúmenes, música y efectos (`js/sonido.js`, se guardan en el equipo). Cualquier sonido nuevo tiene que leer `Sonido.volumen('musica')` o `Sonido.volumen('efectos')`. Por ahora suenan los diseños pixel, sintetizados en el navegador (Web Audio), sin archivos de audio.
- Supabase (Postgres + autenticación) solo para el ranking.
- Hosting estático en Vercel.

## Estructura

```
index.html          Página principal
privacidad.html     Política de privacidad
vercel.json         Cabeceras de seguridad y URLs limpias
404.html            Página de error para direcciones que no existen
robots.txt, sitemap.xml, llms.txt
og-image.png        Imagen que se ve al compartir el enlace
css/                Estilos base, estilos temáticos y estilos de los juegos
css/temas/          Un archivo por familia (rustico.css, pixel.css, cozy.css, zen.css, neon.css, galaxia.css, comic.css) y uno por diseño (se cargan solo al elegirlo)
js/temas/           Scripts de los diseños que los necesitan (pixel.js: sonidos)
img/disenos/        Vistas previas de cada diseño para la ventana de elección
img/temas/          Dibujos (SVG) y texturas/fondos (WebP) de los diseños, todos hechos para este sitio: maderas, cuero, lino, mimbre,
                    acuarelas, aguadas de tinta, callejón y calle de neón, nebulosa, póster pulp y páginas de historieta
img/ganaste/        Ilustración de la animación de "¡Ganaste!" de cada diseño
fonts/              Tipografías (woff2, licencia OFL)
js/                 Un archivo por juego, más almacenamiento, récords, tema y nube
supabase/           Scripts SQL del ranking (schema.sql y actualizaciones)
```

## Correr en local

No hay nada que instalar. Servilo con cualquier servidor estático, por ejemplo:

```
python -m http.server 8000
```

y abrí http://localhost:8000. Para el ranking en la nube hay que configurar tu propio proyecto de Supabase: ejecutar `supabase/schema.sql` y luego `supabase/actualizar-fase-2.sql` y `supabase/actualizar-fase-3.sql`, y completar `js/config-nube.js` con la URL y la clave pública (anon) de tu proyecto. Nunca subas la clave de servicio (service_role).

## Animación de ganaste

Al ganar, el diálogo muestra una escena animada (`crearGanaste` en `js/app.js`) en lugar del cartel de texto, y solo quedan los botones Nuevo juego y Cerrar. La base está en `css/styles.css` (bloque "Ganaste") y cada diseño la viste al final de su CSS (bloque `/* ---------- Ganaste ---------- */`) con su ilustración de `img/ganaste/<id>.svg`, sus partículas y su palabra. Con efectos bajos o movimiento reducido se muestra quieta.

## Cómo sumar un diseño

1. Crear `css/temas/<id>.css` con todo adentro de `html[data-diseno="<id>"] { ... }`. Así no afecta a los demás diseños ni a la lógica de los juegos. Lo que comparte toda la familia va en `css/temas/<familia>.css`.
2. Definir las variables de colores (las mismas de `css/estilos.css`) y las del fondo de página: `--pagina-color`, `--pagina-img` y `--pagina-tam`. El menú con diseño lo arma `js/menu-diseno.js` (una pieza por juego) y cada diseño lo viste con CSS.
3. Si necesita efectos que el CSS no puede hacer, crear `js/temas/<nombre>.js` y registrar `window.TemasJS["<nombre>"] = { activar(id, op) {}, desactivar() {} }`. `op.bajos` dice si hay que usar efectos livianos.
4. En `js/disenos.js`, en la fila del diseño: `listo: true`, `tono` (`claro` u `oscuro`), `comun: true` si usa el CSS de la familia, `js: "<nombre>"` si tiene script y `evitar: [...]` con los juegos donde el diseño no deja leer el tablero (ahí se ve la aldea). Si cambia el CSS de un tema ya publicado, subir `VERSION` en ese mismo archivo.
5. Sumar la vista previa en `img/disenos/<id>.webp` (640 × 400).
6. Las bibliotecas van en `js/vendor/` y las tipografías en `fonts/`. Nada se carga desde otros sitios.

## Publicar

```
vercel --prod
```

## Autora

Valentina Salama. Proyecto personal.
