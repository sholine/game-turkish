/* TURKISH - serveur autonome (Node.js, sans dépendance), repris de « Pieu ! ». */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const Regles = require('../jeu/regles.js'), creerParties = require('../jeu/parties.js');

const RACINE = path.join(__dirname, '..');
const PORT = +process.env.PORT || 3000;
const FICHIER = path.join(process.env.DONNEES || path.join(RACINE, 'donnees'), 'parties.json');
const ATTENTE = +process.env.ATTENTE_MS || 25000;   // durée maximale d'une demande « du nouveau ? »
const MAX_PARTIES = 1000;

/* ---------- Parties : en mémoire, copiées sur disque ---------- */
let parties = new Map();
fs.mkdirSync(path.dirname(FICHIER), { recursive: true });
try { parties = new Map(Object.entries(JSON.parse(fs.readFileSync(FICHIER, 'utf8')))); }
catch (e) {
  if (e.code !== 'ENOENT') {
    fs.renameSync(FICHIER, FICHIER + '.abime-' + Date.now());
    console.error('Fichier des parties illisible, mis de côté :', e.message);
  }
}
let minuterie = null;
function sauver() {
  clearTimeout(minuterie); minuterie = null;
  try {
    fs.writeFileSync(FICHIER + '.tmp', JSON.stringify(Object.fromEntries(parties)));
    fs.renameSync(FICHIER + '.tmp', FICHIER);
  } catch (e) { console.error('Sauvegarde impossible :', e.message); }
}
const attentes = new Map();   // code de partie -> fonctions à réveiller quand elle change
const jeu = creerParties(Regles, {
  lire: c => parties.get(c), codes: () => [...parties.keys()], supprimer: c => parties.delete(c), uuid: () => crypto.randomUUID(),
  ecrire: (c, texte) => {
    parties.set(c, texte);
    if (!minuterie) minuterie = setTimeout(sauver, 1000);
    const liste = attentes.get(c);
    if (liste) { attentes.delete(c); setImmediate(() => liste.forEach(f => f())); }
  }
});

/* ---------- Page et polices ---------- */
const modele = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8').replace('/*REGLES*/', () => fs.readFileSync(path.join(RACINE, 'jeu/regles.js'), 'utf8'));
const page = code => modele.replace('/*DEPART*/{}', () => JSON.stringify({ code }));
const polices = {};
for (const f of fs.readdirSync(path.join(RACINE, 'polices'))) if (f.endsWith('.woff2')) polices['/polices/' + f] = fs.readFileSync(path.join(RACINE, 'polices', f));

/* ---------- Limites par adresse, contre les abus (10 téléphones peuvent partager une adresse) ---------- */
const LIMITES = { creer: [30, 3600e3], rejoindre: [60, 60e3], autre: [3000, 60e3] };
const compteurs = new Map();
setInterval(() => { const t = Date.now(); for (const [k, c] of compteurs) if (c.fin < t) compteurs.delete(k); }, 60e3).unref();
function tropDeDemandes(ip, action) {
  const type = Object.hasOwn(LIMITES, action) ? action : 'autre', cle = type + ' ' + ip, t = Date.now();
  let c = compteurs.get(cle);
  if (!c || c.fin < t) compteurs.set(cle, c = { n: 0, fin: t + LIMITES[type][1] });
  return ++c.n > LIMITES[type][0];
}
/* Le reverse proxy ajoute l'adresse réelle du visiteur à la fin de cet en-tête. */
const adresse = req => String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress;

const SECURITE = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
function repondre(res, statut, type, corps, cache) {
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(statut, { 'Content-Type': type, 'Cache-Control': cache || 'no-store', ...SECURITE });
  res.end(corps);
}
const texte = (res, statut, t) => repondre(res, statut, 'text/plain; charset=utf-8', t);
const json = (res, o, statut) => repondre(res, statut || 200, 'application/json; charset=utf-8', JSON.stringify(o));

function traiter(req, res, corps) {
  let action, d;
  try { [action, d] = JSON.parse(corps); } catch (e) { return json(res, { err: 'Demande illisible.' }, 400); }
  if (typeof action !== 'string' || !d || typeof d !== 'object') return json(res, { err: 'Demande illisible.' }, 400);
  if (tropDeDemandes(adresse(req), action)) return json(res, { err: 'Trop de demandes, patiente un peu.' });
  if (action === 'creer' && parties.size >= MAX_PARTIES) {
    jeu.menage();
    if (parties.size >= MAX_PARTIES) return json(res, { err: 'Trop de parties en cours, réessaie plus tard.' });
  }
  const r = jeu.api(action, d);
  if (action !== 'etat' || !r.pareil) return json(res, r);
  /* Rien de neuf : la réponse attend le prochain changement, ce qui évite d'interroger sans cesse. */
  const code = String(d.code).toUpperCase();
  let fini = false;
  const finir = () => {
    if (fini) return;
    fini = true; clearTimeout(limite);
    const l = attentes.get(code);
    if (l) { l.delete(finir); if (!l.size) attentes.delete(code); }
    if (!res.destroyed) json(res, jeu.api('etat', d));
  };
  const limite = setTimeout(finir, ATTENTE);
  if (!attentes.has(code)) attentes.set(code, new Set());
  attentes.get(code).add(finir);
  res.on('close', finir);
}

const serveur = http.createServer((req, res) => {
  const chemin = req.url.split('?')[0];
  if (req.method === 'POST' && chemin === '/api') {
    let corps = '', taille = 0;
    req.setEncoding('utf8');
    req.on('data', m => { taille += m.length; if (taille > 5000) { json(res, { err: 'Demande trop longue.' }, 413); req.destroy(); } else corps += m; });
    req.on('end', () => {
      try { traiter(req, res, corps); }
      catch (e) { console.error(e); json(res, { err: 'Erreur du serveur.' }, 500); }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return texte(res, 405, 'Méthode refusée');
  if (chemin === '/sante') return texte(res, 200, 'ok');
  if (chemin === '/robots.txt') return texte(res, 200, 'User-agent: *\nDisallow: /');
  if (Object.hasOwn(polices, chemin)) return repondre(res, 200, 'font/woff2', polices[chemin], 'public, max-age=2592000');
  const m = chemin.match(/^\/([A-Za-z]{4})?\/?$/);   /* / ou /ABCD */
  if (!m) return texte(res, 404, 'Page introuvable');
  repondre(res, 200, 'text/html; charset=utf-8', page((m[1] || '').toUpperCase()));
});
serveur.requestTimeout = 30000;
serveur.listen(PORT, () => console.log('Turkish écoute sur le port ' + PORT + ', ' + parties.size + ' partie(s) reprise(s)'));

for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { sauver(); process.exit(0); });
