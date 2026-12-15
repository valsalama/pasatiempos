# Generador de grillas del Crucigrama

Las grillas del crucigrama no se arman en el navegador: se generan acá, una vez, y quedan en
`js/grillas-crucigrama.js`. El juego elige una al azar en cada partida (y a veces la traspone).

Hace falta Node.js. Desde esta carpeta:

1. `node lista.js` (lee `js/palabras.js` y arma `lista.json`).
2. Generar las grillas de cada tamaño (tamaño, proporción de negras, cantidad, límite de búsqueda, semilla, salida):
   - `node generar.js 7 0.18 250 3000 101 g7.json`
   - `node generar.js 9 0.2 250 5000 202 g9.json`
   - `node generar.js 11 0.18 300 8000 303 g11.json`
3. Cobertura: grillas extra hasta usar todas las palabras al menos una vez (el último argumento son las grillas ya hechas):
   - `node generar.js 9 0.2 40000 5000 404 c9.json g7.json,g9.json,g11.json`
   - `node generar.js 11 0.18 20000 8000 505 c11.json g7.json,g9.json,g11.json,c9.json`
4. `node armar.js ../../js/grillas-crucigrama.js g7.json g9.json g11.json c9.json c11.json`
   (al final dice cuántas palabras quedaron sin usar).

Las 11×11 tardan bastante (unos 30 a 60 minutos). Esta carpeta no se publica: está en `.vercelignore`.
