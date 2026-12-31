/* TURKISH - gestion des parties : salon, tours, scores, joueurs ordinateur.
   creerParties() reçoit le stockage ; il ne dépend ni de Node ni du navigateur. */
'use strict';
const creerParties = (R, { lire, ecrire, codes, supprimer, uuid, rythme = 1300 }) => {
  const MAX = 10, BOTS = ['Ada', 'Gus', 'Zoé', 'Max', 'Lou', 'Tom', 'Eva', 'Sam', 'Mia', 'Léo'];
  const refus = (msg, perdu) => { throw Object.assign(new Error(msg), { jeu: true, perdu }); };
  const minuteries = new Map();

  function charger(code) {
    code = String(code || '').toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) refus('Le code comporte 4 lettres.', true);
    const s = lire(code);
    if (!s) refus('Aucune partie avec le code ' + code + '.', true);
    return JSON.parse(s);
  }
  function garder(g) { g.v++; g.date = Date.now(); ecrire(g.code, JSON.stringify(g)); planifier(g); }
  function menage() {
    for (const c of codes()) {
      let vieux = true;
      try { vieux = Date.now() - JSON.parse(lire(c)).date > 7 * 864e5; } catch (e) {}
      if (vieux) supprimer(c);
    }
  }
  const siege = (g, jeton) => jeton ? g.sieges.findIndex(s => s.jeton === jeton) : -1;

  /* Ce qu'un joueur a le droit de voir : jamais la main des autres ni les cartes cachées, pas même les siennes. */
  function voir(g, d) {
    const moi = siege(g, d.jeton);
    if (moi < 0) refus('Tu ne fais plus partie de cette partie.', true);
    if (d.v === g.v) return { pareil: true };
    const x = g.d;
    return { vue: {
      code: g.code, v: g.v, n: g.n, phase: g.phase, moi, hote: g.sieges[moi].jeton === g.hote,
      niveau: g.niveau, mode: g.mode, donnes: g.donnes, score: g.score, couleurs: g.couleurs, donne: g.donne, donneur: g.donneur,
      joueurs: g.sieges.map((s, i) => ({ nom: s.nom, bot: !!s.bot, hote: s.jeton === g.hote, total: g.total ? g.total[i] : 0,
        cartes: x ? x.main[i].length : 0, vis: x ? x.vis[i] : [], cach: x ? x.cach[i].map(c => c !== null) : [] })),
      main: x ? x.main[moi] : [], deb: x ? x.deb[moi] : false, pli: x ? x.pli : [], tour: x ? x.tour : 0, sens: x ? x.sens : 1,
      evt: g.evt, points: g.points, hist: g.phase === 'salon' ? [] : g.hist || [], gagnant: x ? x.fin : null
    } };
  }

  function nomValide(x) {
    x = String(x || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (!x) refus('Indique ton prénom.');
    return x;
  }
  function donner(g) {
    g.donne++; g.d = R.distribuer(g.couleurs, g.donneur); g.evt = null; g.points = null; g.phase = 'jeu';
  }
  function coup(g, s, m) {
    const e = R.jouer(g.d, s, m);
    if (typeof e === 'string') refus(e);
    e.k = ++g.k; g.evt = e;
    if (g.d.fin === null) return;
    g.points = g.sieges.map((_, i) => i === g.d.fin ? 0 : R.points(g.d, i));
    g.total = g.total.map((t, i) => t + g.points[i]);
    if (g.hist) g.hist.push(g.total);   /* totaux après chaque donne ; absent des parties commencées avant la version 1.1 */
    g.phase = (g.mode === 'score' ? Math.max(...g.total) >= g.score : g.donne >= g.donnes) ? 'fin' : 'bilan';
  }

  /* Un coup d'ordinateur à la fois, à un rythme que l'on peut suivre des yeux. */
  function planifier(g) {
    if (minuteries.has(g.code) || g.phase !== 'jeu' || !g.sieges[g.d.tour].bot || g.sieges.every(s => s.bot)) return;
    const e = g.evt, pause = rythme * (e && (e.bal || e.ram) ? 2 : 1);
    minuteries.set(g.code, setTimeout(() => {
      minuteries.delete(g.code);
      let x;
      try { x = charger(g.code); } catch (err) { return; }
      if (x.phase !== 'jeu' || !x.sieges[x.d.tour].bot) return;
      const s = x.d.tour;
      coup(x, s, x.niveau === 'difficile' ? R.choisirDur(x.d, s, R.paquet(x.couleurs)) : R.choisir(x.d, s));
      garder(x);
    }, pause));
  }

  const entre = (x, a, b, defaut) => { x = Math.round(+x); return x >= a && x <= b ? x : defaut; };

  function agir(action, d) {
    if (action === 'creer') {
      const nom = nomValide(d.nom), jeton = uuid();
      menage();
      let code;
      do code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join(''); while (lire(code));
      const g = { code, v: 0, n: 4, phase: 'salon', niveau: 'normal', mode: 'donnes', donnes: 4, score: 200, hote: jeton, sieges: [{ nom, jeton }], k: 0, donne: 0 };
      garder(g);
      return { jeton, vue: voir(g, { jeton }).vue };
    }
    const g = charger(d.code);
    if (action === 'rejoindre') {
      const nom = nomValide(d.nom), jeton = uuid(), s = g.sieges.find(x => x.jeton && x.nom.toLowerCase() === nom.toLowerCase());
      if (g.phase === 'salon') {
        if (s) refus('Ce prénom est déjà pris dans la partie.');
        if (g.sieges.length >= MAX) refus('La partie est complète.');
        g.sieges.push({ nom, jeton }); g.n = Math.max(g.n, g.sieges.length);
      } else {
        /* Même prénom : le joueur revient à sa place (téléphone changé, page fermée). */
        if (!s) refus('La partie a commencé. Pour reprendre ta place, entre le même prénom.');
        if (g.hote === s.jeton) g.hote = jeton;
        s.jeton = jeton; s.bot = false;
      }
      garder(g);
      return { jeton, vue: voir(g, { jeton }).vue };
    }
    const moi = siege(g, d.jeton);
    if (moi < 0) refus('Tu ne fais plus partie de cette partie.', true);
    const hote = g.sieges[moi].jeton === g.hote;

    if (action === 'reglage') {
      if (!hote || g.phase !== 'salon') refus('Seul le créateur peut changer les réglages.');
      if ('n' in d) g.n = entre(d.n, Math.max(2, g.sieges.length), MAX, g.n);
      if ('niveau' in d) g.niveau = d.niveau === 'difficile' ? 'difficile' : 'normal';
      if ('mode' in d) g.mode = d.mode === 'score' ? 'score' : 'donnes';
      if ('donnes' in d) g.donnes = entre(d.donnes, 1, 50, g.donnes);
      if ('score' in d) g.score = entre(d.score, 50, 2000, g.score);
    } else if (action === 'lancer') {
      if (!hote || g.phase !== 'salon') refus('Seul le créateur peut lancer la partie.');
      const pris = g.sieges.map(s => s.nom.toLowerCase()), noms = BOTS.filter(b => !pris.includes(b.toLowerCase()));
      while (g.sieges.length < g.n) g.sieges.push({ nom: noms.shift() || 'Robot ' + g.sieges.length, bot: true });
      g.couleurs = R.tirerCouleurs(g.n); g.total = g.sieges.map(() => 0); g.hist = []; g.donne = 0;
      g.donneur = Math.floor(Math.random() * g.n);
      donner(g);
    } else if (action === 'jouer') {
      if (g.phase !== 'jeu') refus('Ce n\'est pas ton tour.');
      coup(g, moi, d.m || {});
    } else if (action === 'suite') {
      /* Deux joueurs peuvent toucher le bouton en même temps : le second ne fait rien. */
      if (g.phase !== 'bilan' || d.donne !== g.donne) return voir(g, { jeton: d.jeton });
      g.donneur = (g.donneur + 1) % g.n;
      donner(g);
    } else if (action === 'bot') {
      const s = g.sieges[d.s];
      if (!s || d.s === moi || g.phase === 'salon') refus('Action impossible.');
      s.bot = true;
    } else if (action === 'revanche') {
      if (!hote || g.phase !== 'fin') refus('Seul le créateur peut relancer.');
      g.phase = 'salon'; g.sieges = g.sieges.filter(s => s.jeton && !s.bot); g.d = null; g.total = null; g.hist = null; g.evt = null; g.points = null;
    } else if (action === 'quitter') {
      if (g.phase === 'salon') g.sieges.splice(moi, 1); else g.sieges[moi].bot = true;
      if (hote) { const h = g.sieges.find(s => s.jeton && !s.bot); if (h) g.hote = h.jeton; }
    } else refus('Action inconnue.');

    garder(g);
    return action === 'quitter' ? { ok: true } : voir(g, { jeton: d.jeton });
  }

  return {
    menage,
    api(action, d) {
      try {
        if (action !== 'etat') return agir(action, d || {});
        const g = charger(d.code), r = voir(g, d);
        planifier(g);   /* relance l'ordinateur après un redémarrage du serveur */
        return r;
      } catch (e) {
        if (!e.jeu) console.error(e);
        return { err: e.jeu ? e.message : 'Erreur du serveur, réessaie.', perdu: !!e.perdu };
      }
    }
  };
};
if (typeof module !== 'undefined') module.exports = creerParties;
