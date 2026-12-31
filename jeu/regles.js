/* TURKISH - règles du jeu (voir REGLES.md). Même code pour le serveur et la page.
   Une carte est un nombre : exemplaire * 56 + couleur * 14 + valeur - 1.
   Valeurs : 1 as, 2 à 10, 11 valet, 12 cavalier, 13 dame, 14 roi. Couleurs : 0 pique, 1 coeur, 2 carreau, 3 trèfle. */
const Regles = (() => {
  'use strict';
  const valeur = id => id % 14 + 1, couleur = id => Math.floor(id % 56 / 14);
  const estSept = id => id % 56 === 34;   /* 7 de carreau */

  function melanger(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Une couleur par joueur, chacune sortant une fois avant de recommencer. Rend le numéro de chaque couleur (exemplaire * 4 + couleur). */
  function tirerCouleurs(n) {
    const r = [];
    for (let ex = 0; r.length < n; ex++) r.push(...melanger([0, 1, 2, 3]).slice(0, n - r.length).map(c => ex * 4 + c));
    return r;
  }
  const paquet = couleurs => couleurs.flatMap(c => Array.from({ length: 14 }, (_, i) => c * 14 + i));

  function distribuer(couleurs, donneur) {
    const n = couleurs.length, p = melanger(paquet(couleurs)), prendre = k => Array.from({ length: n }, () => p.splice(0, k));
    const cach = prendre(3), vis = prendre(3), main = prendre(8);
    return { n, main, vis, cach, deb: Array(n).fill(false), connu: Array.from({ length: n }, () => []),
      pli: [], ecart: [], tour: (donneur + 1) % n, sens: 1, fin: null };
  }

  const haut = d => d.pli.length ? valeur(d.pli[d.pli.length - 1].ids[0]) : 0;
  const passe = (d, v) => v === 10 || !d.pli.length || v <= haut(d);
  const visFinies = (d, s) => d.vis[s].every(x => x === null);
  const vide = (d, s) => !d.main[s].length && visFinies(d, s) && d.cach[s].every(x => x === null);

  const oter = (a, ids) => { for (const id of ids) { const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); } };
  function ramasser(d, s) {
    let nb = 0;
    for (const p of d.pli) { d.main[s].push(...p.ids); d.connu[s].push(...p.ids); nb += p.ids.length; }
    d.pli = [];
    return nb;
  }

  /* Joue le coup m du joueur s. Rend l'événement, ou une phrase si le coup est refusé (rien n'est alors modifié).
     m.t : 'j' jouer m.ids ; 'r' ramasser et relancer avec m.ids ; 'c' retourner la carte cachée m.p. */
  function jouer(d, s, m) {
    if (d.fin !== null || d.tour !== s) return 'Ce n\'est pas ton tour.';
    const e = { s, t: m.t };
    if (m.t === 'c') {
      if (!visFinies(d, s)) return 'Joue d\'abord tes trois cartes visibles.';
      if (![0, 1, 2].includes(m.p) || d.cach[s][m.p] === null) return 'Cette carte n\'est plus là.';
      e.ids = [d.cach[s][m.p]]; e.src = 'c'; e.p = m.p; d.cach[s][m.p] = null;
      if (!passe(d, valeur(e.ids[0]))) e.ram = ramasser(d, s);
    } else if (m.t === 'j' || m.t === 'r') {
      const ids = m.ids;
      if (!Array.isArray(ids) || !ids.length || ids.length > 40 || new Set(ids).size !== ids.length || !ids.every(Number.isInteger)) return 'Choisis une carte.';
      const v = valeur(ids[0]);
      if (ids.some(x => valeur(x) !== v)) return 'Les cartes doivent être de même valeur.';
      if (ids.every(x => d.main[s].includes(x))) e.src = 'm';
      else if (ids.every(x => d.vis[s].includes(x))) e.src = 'v';
      else return 'Prends toutes tes cartes au même endroit : ta main ou tes visibles.';
      if (e.src === 'v' && !d.deb[s]) return 'Tes visibles se jouent après ta première carte.';
      if (m.t === 'j' && !passe(d, v)) return 'Cette carte est trop forte.';
      if (m.t === 'r' && !d.pli.length) return 'Il n\'y a rien à ramasser.';
      if (m.t === 'r' && v === 10) return 'Le 10 balaie le pli : joue-le directement.';
      if (e.src === 'm') { oter(d.main[s], ids); oter(d.connu[s], ids); } else d.vis[s] = d.vis[s].map(x => ids.includes(x) ? null : x);
      e.ids = ids.slice();
      if (m.t === 'r') e.ram = ramasser(d, s);
    } else return 'Coup inconnu.';

    d.deb[s] = true;
    d.pli.push({ s, ids: e.ids });
    if (d.n > 2 && e.ids.filter(estSept).length % 2) { d.sens = -d.sens; e.inv = true; }
    if (valeur(e.ids[0]) === 10) { e.bal = true; for (const p of d.pli) d.ecart.push(...p.ids); d.pli = []; }
    if (vide(d, s)) { d.fin = s; e.fin = true; } else if (!e.bal) d.tour = (s + d.sens + d.n) % d.n;
    return e;
  }

  const ptsCarte = v => v === 10 ? 20 : v > 10 ? 10 : 5;
  function points(d, s) {
    const somme = (a, f) => a.reduce((t, id) => id === null ? t : t + f(valeur(id)), 0);
    return somme(d.main[s], ptsCarte) + somme(d.vis[s], ptsCarte) + somme(d.cach[s], v => v === 10 ? 5 : ptsCarte(v));
  }

  /* ---------- Ordinateur, niveau normal : la plus forte carte possible, le 10 quand il est bloqué ---------- */
  function choisir(d, s) {
    const h = haut(d) || 15, main = d.main[s], vis = d.vis[s], deb = d.deb[s];
    let bm = 0, bv = 0, fm = 0, fv = 0, dix = null, dixVis = null, resteVis = false;
    for (const id of main) { const v = valeur(id); if (v === 10) dix = id; else { if (v > fm) fm = v; if (v <= h && v > bm) bm = v; } }
    for (const id of vis) if (id !== null) { resteVis = true; const v = valeur(id); if (v === 10) dixVis = id; else { if (v > fv) fv = v; if (v <= h && v > bv) bv = v; } }
    if (!deb) { bv = fv = 0; dixVis = null; }
    const tous = (a, v) => a.filter(id => id !== null && valeur(id) === v);
    if (bm || bv) return { t: 'j', ids: bv >= bm ? tous(vis, bv) : tous(main, bm) };
    if (dixVis !== null) return { t: 'j', ids: [dixVis] };
    if (dix !== null) return { t: 'j', ids: fm ? [dix] : tous(main, 10) };
    if (!resteVis) { const p = d.cach[s].findIndex(x => x !== null); if (p >= 0) return { t: 'c', p }; }
    return { t: 'r', ids: fv >= fm ? tous(vis, fv) : tous(main, fm) };
  }

  /* ---------- Niveau difficile ----------
     Il ne sait que ce que sait un joueur attentif : ses cartes, les visibles, le pli, les cartes sorties et celles que chacun a ramassées.
     Il imagine des répartitions possibles du reste, joue la fin de chacune et garde le coup qui réussit le mieux. */
  function candidats(d, s) {
    const r = [];
    for (const src of [d.main[s], d.deb[s] ? d.vis[s].filter(x => x !== null) : []]) {
      const g = {};
      for (const id of src) (g[valeur(id)] = g[valeur(id)] || []).push(id);
      for (const k in g) {
        const v = +k, ids = g[k].sort((a, b) => estSept(a) - estSept(b)), sans = ids.filter(x => !estSept(x)), jeux = [ids];
        if (ids.length > 1) jeux.push(ids.slice(0, 1));
        if (sans.length && sans.length < ids.length && sans.length > 1) jeux.push(sans);
        if (passe(d, v)) jeux.forEach(j => r.push({ t: 'j', ids: j }));
        if (d.pli.length && v !== 10) r.push({ t: 'r', ids });
      }
    }
    if (visFinies(d, s)) { const p = d.cach[s].findIndex(x => x !== null); if (p >= 0) r.push({ t: 'c', p }); }
    return r;
  }
  const copie = d => ({ n: d.n, main: d.main.map(a => a.slice()), vis: d.vis.map(a => a.slice()), cach: d.cach.map(a => a.slice()), deb: d.deb.slice(),
    connu: d.main.map(() => []), pli: d.pli.map(p => ({ s: p.s, ids: p.ids })), ecart: [], tour: d.tour, sens: d.sens, fin: d.fin });
  function imaginer(d, s, inconnues) {
    const t = copie(d), p = melanger(inconnues.slice());
    for (let i = 0; i < d.n; i++) {
      if (i !== s) { t.main[i] = d.connu[i].slice(); while (t.main[i].length < d.main[i].length) t.main[i].push(p.pop()); }
      t.cach[i] = d.cach[i].map(x => x === null ? null : p.pop());
    }
    return t;
  }
  function choisirDur(d, s, cartes, ms) {
    const cand = candidats(d, s);
    if (cand.length === 1) return cand[0];
    const vues = new Set([...d.ecart, ...d.main[s], ...d.pli.flatMap(p => p.ids), ...d.vis.flat(), ...d.connu.flat()]);
    const inconnues = cartes.filter(x => !vues.has(x)), note = cand.map(() => 0), limite = Date.now() + (ms || 150);
    let tours = 0;
    do {
      const monde = imaginer(d, s, inconnues);
      cand.forEach((m, i) => {
        const t = copie(monde);
        jouer(t, s, m);
        for (let k = 0; k < 500 && t.fin === null; k++) jouer(t, t.tour, choisir(t, t.tour));
        let autres = 0;
        for (let j = 0; j < t.n; j++) if (j !== s) autres += points(t, j);
        note[i] += autres / (t.n - 1) - points(t, s);
      });
      tours++;
    } while (tours < 200 && Date.now() < limite);
    return cand[note.indexOf(Math.max(...note))];
  }

  return { valeur, couleur, estSept, tirerCouleurs, paquet, distribuer, haut, passe, visFinies, jouer, points, choisir, choisirDur, candidats };
})();
if (typeof module !== 'undefined') module.exports = Regles;
