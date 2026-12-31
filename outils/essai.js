/* node outils/essai.js : fabrique essai/index.html, la version solo en un seul fichier. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), lire = f => fs.readFileSync(path.join(R, f), 'utf8');
const essai = `(() => { const m = {}; let n = 0; return { essai: creerParties(Regles, { lire: c => m[c], ecrire: (c, t) => { m[c] = t; }, codes: () => Object.keys(m), supprimer: c => { delete m[c]; }, uuid: () => 'j' + ++n }) }; })()`;
const html = lire('index.html')
  .replace(/url\(\/polices\/([^)]+)\)/g, (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(R, 'polices', f)).toString('base64') + ')')
  .replace('var DEPART = /*DEPART*/{};\n/*REGLES*/', () => lire('jeu/regles.js') + lire('jeu/parties.js') + 'var DEPART = ' + essai + ';');
fs.mkdirSync(path.join(R, 'essai'), { recursive: true });
fs.writeFileSync(path.join(R, 'essai/index.html'), html);
