// node lista.js  -> lee js/palabras.js y deja lista.json con las palabras que tienen definición
const fs = require('fs'); const path = require('path');
global.window = global;
require(path.join(__dirname, '../../js/palabras.js'));
fs.writeFileSync(path.join(__dirname, 'lista.json'), JSON.stringify(window.PalabrasCrucigrama.lista.map((e) => [e.p])));
console.log('palabras:', window.PalabrasCrucigrama.lista.length);
