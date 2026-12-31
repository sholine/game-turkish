/* node tests/test.js : vérifie chaque règle, puis joue des donnes complètes de 2 à 10 joueurs. */
const assert = require('assert'), R = require('../jeu/regles.js'), creerParties = require('../jeu/parties.js');
const P = 0, C = 1, K = 2, T = 3, c = (v, coul = P, ex = 0) => ex * 56 + coul * 14 + v - 1;
const table = (n, o) => Object.assign({ n, main: Array.from({ length: n }, () => [c(5), c(6)]), vis: Array.from({ length: n }, () => [null, null, null]),
  cach: Array.from({ length: n }, () => [c(3), null, null]), deb: Array(n).fill(true), connu: Array.from({ length: n }, () => []), pli: [], ecart: [], tour: 0, sens: 1, fin: null }, o);
let nb = 0; const test = (nom, f) => { try { f(); nb++; } catch (e) { console.error('ÉCHEC : ' + nom); throw e; } };
const ok = e => { assert.equal(typeof e, 'object', e); return e; }, non = e => assert.equal(typeof e, 'string');

test('distribution', () => { for (let n = 2; n <= 10; n++) { const co = R.tirerCouleurs(n), d = R.distribuer(co, n - 1);
  assert.equal(d.tour, 0); const t = [...d.main, ...d.vis, ...d.cach].flat(); assert.equal(new Set(t).size, 14 * n);
  for (let i = 0; i < n; i++) assert.deepEqual([d.main[i].length, d.vis[i].length, d.cach[i].length], [8, 3, 3]);
  assert.equal(new Set(co.slice(0, 4).map(x => x % 4)).size, Math.min(4, n)); if (n > 4) assert.equal(new Set(co.slice(4, 8).map(x => x % 4)).size, Math.min(4, n - 4)); } });
test('égal ou inférieur, as le plus faible', () => { const d = table(3, { main: [[c(9), c(14), c(1), c(9, C)], [], []], pli: [{ s: 2, ids: [c(9, T)] }] });
  non(R.jouer(d, 0, { t: 'j', ids: [c(14)] })); ok(R.jouer(d, 0, { t: 'j', ids: [c(9), c(9, C)] })); assert.equal(d.tour, 1);
  assert(R.passe({ pli: [{ ids: [c(2)] }] }, 1)); assert(!R.passe({ pli: [{ ids: [c(1)] }] }, 2)); assert(R.passe({ pli: [{ ids: [c(1)] }] }, 10)); });
test('visibles après la première carte, jamais mélangées', () => { const d = table(2, { main: [[c(5)], [c(4)]], vis: [[c(5, C), c(8), null], [null, null, null]], deb: [false, false] });
  non(R.jouer(d, 0, { t: 'j', ids: [c(8)] })); non(R.jouer(d, 0, { t: 'j', ids: [c(5), c(5, C)] })); non(R.jouer(d, 0, { t: 'c', p: 0 }));
  ok(R.jouer(d, 0, { t: 'j', ids: [c(5)] })); d.tour = 0; ok(R.jouer(d, 0, { t: 'j', ids: [c(5, C)] })); });
test('ramasser relance, puis au suivant', () => { const d = table(3, { main: [[c(14), c(14, C), c(2)], [c(4)], [c(4)]], pli: [{ s: 1, ids: [c(3), c(3, C)] }, { s: 2, ids: [c(2, T)] }] });
  const e = ok(R.jouer(d, 0, { t: 'r', ids: [c(14), c(14, C)] })); assert.equal(e.ram, 3); assert.equal(d.main[0].length, 4); assert.deepEqual(d.pli, [{ s: 0, ids: [c(14), c(14, C)] }]); assert.equal(d.tour, 1); });
test('10 en relance refusé, tapis vide non ramassable', () => { const d = table(2, { main: [[c(10), c(4)], [c(4)]], pli: [{ s: 1, ids: [c(3)] }] });
  non(R.jouer(d, 0, { t: 'r', ids: [c(10)] })); d.pli = []; non(R.jouer(d, 0, { t: 'r', ids: [c(4)] })); });
test('balayette : le pli sort, même joueur', () => { const d = table(3, { main: [[c(10), c(4)], [c(4)], [c(4)]], pli: [{ s: 2, ids: [c(1)] }] });
  assert(ok(R.jouer(d, 0, { t: 'j', ids: [c(10)] })).bal); assert.equal(d.tour, 0); assert.equal(d.pli.length, 0); assert.equal(d.ecart.length, 2); });
test('finir avec un 10 de la main ou caché', () => { let d = table(2, { main: [[c(10)], [c(4)]], cach: [[null, null, null], [null, null, null]] }); R.jouer(d, 0, { t: 'j', ids: [c(10)] }); assert.equal(d.fin, 0);
  d = table(2, { main: [[], [c(4)]], cach: [[null, c(10), null], [null, null, null]], pli: [{ s: 1, ids: [c(2)] }] }); R.jouer(d, 0, { t: 'c', p: 1 }); assert.equal(d.fin, 0);
  d = table(2, { main: [[c(3)], [c(4)]], cach: [[null, c(10), null], [null, null, null]] }); R.jouer(d, 0, { t: 'c', p: 1 }); assert.equal(d.fin, null); assert.equal(d.tour, 0); });
test('cachée trop forte : pli en main, elle relance', () => { const d = table(3, { main: [[], [c(4)], [c(4)]], cach: [[c(14), null, null], [null, null, null], [null, null, null]], pli: [{ s: 2, ids: [c(2)] }] });
  const e = ok(R.jouer(d, 0, { t: 'c', p: 0 })); assert.equal(e.ram, 1); assert.deepEqual(d.main[0], [c(2)]); assert.equal(R.haut(d), 14); assert.equal(d.tour, 1); assert.equal(d.fin, null); });
test('cachée jouable avec des cartes en main', () => { const d = table(2); assert.equal(ok(R.jouer(d, 0, { t: 'c', p: 0 })).src, 'c'); });
test('7 de carreau', () => { const f = (n, ids, t = 'j') => { const d = table(n, { pli: t === 'r' ? [{ s: 1, ids: [c(2)] }] : [] }); d.main[0] = [...ids, c(2, C)]; ok(R.jouer(d, 0, { t, ids })); return d; };
  assert.equal(f(4, [c(7, K)]).tour, 3); assert.equal(f(4, [c(7, K), c(7)]).tour, 3); assert.equal(f(5, [c(7, K), c(7, K, 1)]).tour, 1); assert.equal(f(9, [c(7, K), c(7, K, 1), c(7, K, 2)]).tour, 8);
  assert.equal(f(4, [c(7, K)], 'r').tour, 3); assert.equal(f(2, [c(7, K)]).sens, 1); assert.equal(f(4, [c(7, C)]).tour, 1); });
test('score', () => { const d = table(2, { main: [[c(10), c(14), c(1)], []], vis: [[c(10, C), null, null], []], cach: [[c(10, K), c(11), null], []] }); assert.equal(R.points(d, 0), 20 + 10 + 5 + 20 + 5 + 10); });

/* Donnes complètes */
for (let n = 2; n <= 10; n++) { let coups = 0, pts = 0, max = 0, bloque = 0; const N = 400;
  for (let i = 0; i < N; i++) { const co = R.tirerCouleurs(n), d = R.distribuer(co, i % n); let k = 0;
    for (; d.fin === null && k < 5000; k++) { ok(R.jouer(d, d.tour, R.choisir(d, d.tour)));
      if (k % 7 === 0) assert.equal(new Set([...d.main.flat(), ...d.vis.flat(), ...d.cach.flat(), ...d.ecart, ...d.pli.flatMap(p => p.ids)].filter(x => x !== null)).size, 14 * n); }
    if (d.fin === null) bloque++; coups += k; max = Math.max(max, k); for (let s = 0; s < n; s++) if (s !== d.fin) pts += R.points(d, s); }
  console.log(`${n} joueurs : ${Math.round(coups / N)} coups par donne (max ${max}), ${Math.round(pts / N / (n - 1))} points par perdant, ${bloque} donne sans fin`);
  assert.equal(bloque, 0); }

/* Partie complète par l'interface du serveur, avec confidentialité des vues */
(async () => {
  const m = {}; let u = 0;
  const p = creerParties(R, { lire: k => m[k], ecrire: (k, v) => { m[k] = v; }, codes: () => Object.keys(m), supprimer: k => delete m[k], uuid: () => 'j' + ++u, rythme: 0 });
  let a = p.api('creer', { nom: 'Nico' }), id = { code: a.vue.code, jeton: a.jeton };
  const b = p.api('rejoindre', { code: id.code, nom: 'Léa' }), id2 = { code: id.code, jeton: b.jeton };
  assert(p.api('rejoindre', { code: id.code, nom: 'léa' }).err); assert(p.api('reglage', { ...id2, n: 3 }).err);
  p.api('reglage', { ...id, n: 3, donnes: 2 }); assert(p.api('lancer', id2).err); p.api('lancer', id);
  let vus = 0, donnes = 0;
  for (let i = 0; i < 100000; i++) {
    const v = p.api('etat', id).vue, w = p.api('etat', id2).vue;
    if (v.phase === 'fin') { donnes++; assert.equal(v.donne, 2); assert.equal(v.hist.length, 2); assert.deepEqual(v.hist[1], v.joueurs.map(j => j.total)); assert(v.hist[1].every((t, i) => t >= v.hist[0][i])); break; }
    if (v.phase === 'bilan') { donnes++; p.api('suite', { ...id, donne: v.donne }); assert.equal(p.api('suite', { ...id2, donne: v.donne }).vue.donne, 2); continue; }
    const s = JSON.stringify(v), g = JSON.parse(m[id.code]); assert(!s.includes('jeton') && !s.includes('connu')); assert(v.joueurs.every(j => j.cach.every(x => typeof x === 'boolean'))); vus++;
    if (g.d.tour < 2) { const q = [id, id2][g.d.tour]; assert(p.api('jouer', { ...[id2, id][g.d.tour], m: { t: 'c', p: 0 } }).err); assert(!p.api('jouer', { ...q, m: R.choisir(g.d, g.d.tour) }).err); }
    else await new Promise(r => setTimeout(r, 1));
  }
  assert.equal(donnes, 2); assert(!p.api('revanche', id).err); assert.equal(p.api('etat', id).vue.joueurs.length, 2);
  console.log(nb + ' règles vérifiées, partie complète par le serveur en ' + vus + ' étapes : tout est bon.');
})();
