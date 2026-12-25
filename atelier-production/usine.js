// Une seule ligne de production, et tout ce qui en découle. Aucun affichage ici.
{
const C = typeof module !== 'undefined' ? require('./calc-plus.js') : Calc;
const JOURS = 5, AN = 250, MTTR = 5; // jours ouvrés par semaine, par an ; réparation moyenne en minutes, comme dans la simulation

// postes : nom, cycle (s), variabilité, disponibilité, machines, tampon, [tâche, part, tâche, part]
// comps : nom, quantité par produit, prix (€), délai (semaines), lot, couverture du stock (semaines)
// mesure : cote suivie, unité, cible, tolérance ±, écart type, décalage, décimales, dérive finale
const PRODUITS = [
  { nom: 'Vélo de ville', art: 'Vélo', des: 'vélos', phr: 'Cinq postes, du cadre soudé au dernier contrôle.', dem: 450, h: 8, sel: 2,
    postes: [['Découpe', 44, 20, 96, 1, 4, ['Couper les tubes', .6, 'Ébavurer', .4]], ['Perçage', 48, 25, 95, 1, 4, ['Percer le cadre', .55, 'Tarauder', .45]], ['Soudure', 58, 30, 90, 1, 4, ['Souder le cadre', .62, 'Redresser', .38]], ['Peinture', 46, 15, 97, 1, 4, ['Peindre', .65, 'Poser les logos', .35]], ['Contrôle', 42, 35, 100, 1, 4, ['Monter les roues', .6, 'Essayer', .4]]],
    comps: [['Cadre', 1, 38, 2, 500, 2.2], ['Roue', 2, 14, 1, 500, 1.2], ['Frein', 2, 6.5, 1, 1000, 1.2], ['Selle', 1, 7, 1, 500, 1.2], ['Chaîne', 1, 4.2, 1, 500, 1.2], ['Pédale', 2, 1.6, 2, 2000, 2.2], ['Rayon', 64, .04, 1, 20000, 1.2], ['Visserie', 30, .02, 1, 20000, 1.2]],
    mesure: ['Diamètre du tube de selle', 'mm', 27.2, .1, .035, .008, 2, 0], v: [['Classique', 62, 1, 1], ['Électrique', 118, 1.5, 1.15]], saison: [-.1, .04, .13, -.07], pente: .006, k: 1 },
  { nom: 'Machine à café', art: 'Cafetière', des: 'machines à café', phr: 'Cinq postes, et chaque appareil est testé avant de partir.', dem: 480, h: 8, sel: 3,
    postes: [['Coque', 38, 15, 97, 1, 5, ['Clipser la coque', .55, 'Poser le réservoir', .45]], ['Pompe', 47, 20, 96, 1, 5, ['Fixer la pompe', .6, 'Raccorder', .4]], ['Câblage', 52, 30, 98, 1, 5, ['Câbler la carte', .65, 'Visser le capot', .35]], ['Test', 55, 10, 95, 1, 5, ['Mettre en pression', .5, 'Mesurer la chauffe', .5]], ['Emballage', 36, 25, 99, 1, 5, ['Mettre en boîte', .6, 'Étiqueter', .4]]],
    comps: [['Pompe', 1, 11.5, 3, 500, 3.2], ['Carte', 1, 9.8, 3, 1000, 2.6], ['Résistance', 1, 6.2, 2, 500, 2.2], ['Coque', 1, 5.4, 1, 500, 1.2], ['Réservoir', 1, 2.3, 1, 500, 1.2], ['Tuyau', 3, .45, 1, 2000, 1.2], ['Joint', 6, .08, 1, 5000, 1.2], ['Vis', 22, .02, 1, 20000, 1.2]],
    mesure: ['Température de l’eau', '°C', 92, 2, .62, .15, 1, 0], v: [['Compacte', 34, 1, 1], ['Expresso', 61, 1.45, 1.3]], saison: [.05, -.08, .12, -.09], pente: .012, k: .9 },
  { nom: 'Flacon de parfum', art: 'Flacon', des: 'flacons', phr: 'Une ligne rapide en deux équipes, où l’aspect compte autant que la cadence.', dem: 2600, h: 14, sel: 4,
    postes: [['Remplissage', 14, 10, 97, 1, 10, ['Remplir', .7, 'Peser', .3]], ['Pompe', 16, 15, 95, 1, 10, ['Poser la pompe', .5, 'Sertir', .5]], ['Capot', 15, 15, 97, 1, 10, ['Poser le capot', .6, 'Vérifier l’aspect', .4]], ['Étiquetage', 13, 10, 96, 1, 10, ['Étiqueter', .6, 'Marquer le lot', .4]], ['Étui', 17, 25, 90, 1, 10, ['Former l’étui', .45, 'Glisser le flacon', .55]]],
    comps: [['Essence', 1, 7.8, 4, 5000, 4.3], ['Verre', 1, 3.1, 3, 5000, 3.2], ['Pompe', 1, .9, 2, 10000, 2.3], ['Capot', 1, 1.6, 3, 5000, 3.2], ['Étui', 1, .75, 2, 10000, 2.3], ['Étiquette', 2, .06, 1, 20000, 1.3], ['Notice', 1, .03, 1, 20000, 1.4], ['Film', 1, .02, 1, 20000, 1.4]],
    mesure: ['Volume rempli', 'ml', 50, .8, .24, -.06, 2, .45], v: [['Flacon seul', 21, 1, 1], ['Coffret', 34, 1.4, 1.1]], saison: [-.06, .02, .15, -.11], pente: .015, k: .8 },
  { nom: 'Chaise de bureau', art: 'Chaise', des: 'chaises', phr: 'Un montage surtout manuel, où l’assise prend du temps.', dem: 340, h: 7.5, sel: 1,
    postes: [['Piètement', 62, 20, 98, 1, 3, ['Assembler l’étoile', .55, 'Poser les roulettes', .45]], ['Assise', 74, 35, 92, 1, 3, ['Coller la mousse', .45, 'Agrafer le tissu', .55]], ['Dossier', 70, 30, 97, 1, 3, ['Tendre la maille', .55, 'Fixer le dossier', .45]], ['Vérin', 48, 15, 96, 1, 3, ['Monter le vérin', .6, 'Régler la hauteur', .4]], ['Emballage', 55, 20, 100, 1, 3, ['Emballer', .7, 'Étiqueter', .3]]],
    comps: [['Mécanisme', 1, 13.5, 3, 500, 3.2], ['Vérin', 1, 8.2, 2, 500, 2.2], ['Maille', 1, 6.8, 2, 500, 2.2], ['Mousse', 1, 3.9, 1, 500, 1.2], ['Étoile', 1, 5.6, 2, 500, 2.2], ['Roulette', 5, .7, 1, 5000, 1.3], ['Accoudoir', 2, 2.1, 2, 1000, 2.2], ['Vis', 18, .03, 1, 10000, 1.2]],
    mesure: ['Course du vérin', 'mm', 100, 1.5, .49, .25, 1, 0], v: [['Standard', 29, 1, 1], ['Ergonomique', 58, 1.6, 1.25]], saison: [.08, -.05, .06, -.09], pente: .004, k: 1 },
  { nom: 'Trottinette électrique', art: 'Trottinette', des: 'trottinettes', phr: 'Six postes, avec une batterie à monter et un essai pour chaque engin.', dem: 380, h: 8, sel: 4,
    postes: [['Châssis', 52, 20, 97, 1, 4, ['Assembler le châssis', .6, 'Monter la potence', .4]], ['Batterie', 66, 30, 95, 1, 4, ['Loger la batterie', .55, 'Raccorder', .45]], ['Câblage', 60, 30, 97, 1, 4, ['Câbler le moteur', .6, 'Poser l’écran', .4]], ['Roues', 44, 15, 98, 1, 4, ['Monter les roues', .65, 'Régler le frein', .35]], ['Essai', 72, 20, 91, 1, 4, ['Rouler au banc', .6, 'Lire les défauts', .4]], ['Emballage', 40, 20, 100, 1, 4, ['Plier et caler', .6, 'Fermer le carton', .4]]],
    comps: [['Batterie', 1, 74, 4, 250, 3.4], ['Moteur', 1, 41, 4, 500, 4.3], ['Châssis', 1, 28, 2, 500, 2.2], ['Écran', 1, 12, 3, 500, 3.2], ['Roue', 2, 6.5, 1, 500, 1.2], ['Frein', 1, 7.5, 2, 500, 2.2], ['Câble', 4, .9, 1, 2000, 1.2], ['Vis', 26, .02, 1, 10000, 1.2]],
    mesure: ['Tension de la batterie', 'V', 36.5, .6, .19, .03, 2, 0], v: [['Urbaine', 71, 1, 1], ['Longue portée', 126, 1.35, 1.4]], saison: [-.09, .03, .14, -.08], pente: .018, k: 1.2 },
  { nom: 'Sac à dos', art: 'Sac', des: 'sacs', phr: 'Un atelier textile, avec deux machines à coudre en parallèle.', dem: 540, h: 8, sel: 1,
    postes: [['Coupe', 28, 15, 97, 1, 6, ['Dérouler le tissu', .4, 'Couper', .6]], ['Piquage', 97, 30, 95, 2, 6, ['Piquer le corps', .55, 'Coudre les poches', .45]], ['Sangles', 45, 25, 98, 1, 6, ['Coudre les sangles', .65, 'Poser les boucles', .35]], ['Finition', 40, 30, 99, 1, 6, ['Poser le zip', .6, 'Couper les fils', .4]], ['Contrôle', 30, 35, 100, 1, 6, ['Contrôler', .5, 'Emballer', .5]]],
    comps: [['Toile', 1, 5.9, 3, 2000, 3.2], ['Zip', 3, .85, 2, 5000, 2.2], ['Sangle', 2, .7, 1, 5000, 1.3], ['Boucle', 4, .22, 2, 10000, 2.2], ['Mousse', 1, 1.1, 1, 2000, 1.3], ['Doublure', 1, 1.8, 2, 2000, 2.2], ['Fil', 1, .12, 1, 5000, 1.4], ['Étiquette', 1, .05, 1, 10000, 1.6]],
    mesure: ['Résistance de la couture', 'N', 400, 60, 19, 8, 0, 0], v: [['Ville', 17, 1, 1], ['Randonnée', 31, 1.55, 1.2]], saison: [.02, .1, -.04, -.08], pente: -.006, k: .7 },
  { nom: 'Carte électronique', art: 'Carte', des: 'cartes', phr: 'Une ligne très automatisée, qui tourne en deux équipes.', dem: 1700, h: 16, sel: 1,
    postes: [['Sérigraphie', 22, 5, 98, 1, 8, ['Déposer la pâte', .6, 'Inspecter', .4]], ['Pose', 30, 10, 92, 1, 8, ['Poser les puces', .65, 'Poser les connecteurs', .35]], ['Four', 27, 5, 99, 1, 8, ['Refusion', .75, 'Refroidir', .25]], ['Test', 31, 25, 96, 1, 8, ['Programmer', .45, 'Tester', .55]], ['Emballage', 18, 15, 100, 1, 8, ['Mettre sous sachet', .5, 'Étiqueter', .5]]],
    comps: [['Processeur', 1, 8.9, 6, 5000, 6.2], ['Mémoire', 2, 2.4, 5, 10000, 4.4], ['Circuit', 1, 3.2, 3, 5000, 3.2], ['Connecteur', 4, .35, 2, 20000, 2.2], ['Bobine', 6, .11, 2, 50000, 2.3], ['Condensateur', 48, .01, 2, 200000, 2.2], ['Résistance', 60, .003, 1, 500000, 1.6], ['Sachet', 1, .04, 1, 10000, 1.5]],
    mesure: ['Épaisseur de pâte à braser', 'µm', 120, 15, 4.3, 1, 1, 0], v: [['Basique', 9, 1, 1], ['Avancée', 15.5, 1.5, 1.35]], saison: [.03, -.05, .08, -.06], pente: .01, k: 1.3 },
  { nom: 'Paire de baskets', art: 'Paire', des: 'paires', phr: 'De la découpe du cuir à la mise en boîte, avec un collage délicat.', dem: 550, h: 8, sel: 2,
    postes: [['Découpe', 34, 15, 97, 1, 5, ['Découper la tige', .6, 'Marquer', .4]], ['Piquage', 88, 30, 96, 2, 5, ['Assembler la tige', .6, 'Poser les œillets', .4]], ['Montage', 47, 25, 91, 1, 5, ['Mettre en forme', .5, 'Encoller', .5]], ['Semelle', 43, 20, 96, 1, 5, ['Presser la semelle', .7, 'Ébavurer', .3]], ['Contrôle', 33, 30, 100, 1, 5, ['Contrôler', .45, 'Mettre en boîte', .55]]],
    comps: [['Cuir', 1, 9.5, 3, 2000, 3.2], ['Semelle', 2, 2.6, 3, 5000, 2.5], ['Doublure', 1, 2.2, 2, 2000, 2.2], ['Lacet', 2, .25, 1, 5000, 1.3], ['Œillet', 24, .02, 1, 50000, 1.4], ['Colle', 1, .4, 1, 5000, 1.5], ['Boîte', 1, .55, 1, 5000, 1.4], ['Papier', 2, .03, 1, 10000, 1.4]],
    mesure: ['Force de collage', 'N/cm', 45, 10, 2.9, -1.5, 1, 0], v: [['Toile', 23, 1, 1], ['Cuir', 41, 1.45, 1.25]], saison: [-.05, .09, .05, -.09], pente: .008, k: .8 }
];

const gauss = al => Math.sqrt(-2 * Math.log(1 - al())) * Math.cos(6.2832 * al());
const TACHES = ['Préparer', .5, 'Réaliser', .5];
const taches = p => { const t = p.t && p.t.length ? p.t : [{ nom: TACHES[0], part: .5 }, { nom: TACHES[2], part: .5 }]; const s = t.reduce((a, x) => a + x.part, 0); return t.map(x => ({ nom: x.nom, d: +(p.ct * x.part / s / p.n).toFixed(1) })); };
const lettre = i => i < 26 ? String.fromCharCode(65 + i) : 'T' + i;

function creer(pid) { // état de départ d'un produit : la ligne et ce qui n'appartient qu'à lui
  const P = PRODUITS[pid], sem = P.dem * JOURS, al = C.alea(pid * 7 + 11), [cote, unite, cible, tol, sg, dx, dec, derive] = P.mesure;
  const cfg = { postes: P.postes.map(([nom, ct, cv, dispo, n, cap, t]) => ({ nom, ct, cv, dispo, n, cap, t: [{ nom: t[0], part: t[1] }, { nom: t[2], part: t[3] }] })), mode: 'sature', wip: 10, dem: P.dem, h: P.h };
  const forme = Array.from({ length: 16 }, (_, t) => (1 + P.pente * (t - 13.5)) * (1 + P.saison[t % 4]) * (1 + (al() - .5) * .07));
  const mesures = Array.from({ length: 10 }, (_, i) => Array.from({ length: 5 }, () => (cible + dx + (derive && i > 7 ? derive : 0) + sg * gauss(al)).toFixed(dec).replace('.', ',')).join(' ')).join('\n');
  const u = {
    pid, forme, prev: { n: 4, alpha: .3, beta: .2, s: 4 }, choix: {},
    comps: P.comps.map(([nom, qte, prix, delai, lot, couv]) => ({ nom, qte, prix, delai, lot, stock: Math.round(couv * sem * qte / 10) * 10, secu: Math.round(.1 * sem * qte / 10) * 10 })),
    fini: { delai: 1, stock: Math.round(1.25 * sem / 10) * 10, secu: Math.round(.05 * sem / 10) * 10 },
    abc: { sa: 80, sb: 95 }, stk: { comp: 0, S: 250, taux: 20, serv: 95 },
    cmd: [['A', 24, 1], ['B', 14, 1.5], ['C', 26, 2.2], ['D', 12, 1.2], ['E', 24, 2.6]].map(([nom, part, e]) => ({ nom, part, dl: Math.round(P.h * 60 * e * .8 / 10) * 10, fac: P.postes.map(() => +(.6 + al() * .9).toFixed(2)) })),
    trs: { ap: 30, m: '' }, qual: { cote, unite, li: +(cible - tol).toFixed(3), ls: +(cible + tol).toFixed(3), txt: mesures },
    mnt: { c: 1, cs: 38, ca: 160 },
    v: P.v.map(([nom, marge, f1, f2], i) => ({ nom, marge, f1, f2, max: i ? 45 : 85 })),
    pert: { X: 0, t: [['Étudier la ligne', 5, 8, 12], ['Commander les machines', 15, 20, 31], ['Former les équipes', 5, 8, 12], ['Faire les essais', 4, 6, 11], ['Qualifier la ligne', 3, 5, 9], ['Lancer la production', 1, 2, 4]].map(([nom, ...d]) => { const [a, m, b] = d.map(x => Math.max(1, Math.round(x * P.k))); return { nom, a, m, b }; }) }
  };
  const r = C.pert(projet(u, cfg).t); u.pert.X = Math.ceil(r.T) + 3;
  return { u, cfg };
}

function projet(u, cfg) {
  const F = u.pert.t, n = cfg.postes.length, t = [], add = (nom, pred, x, auto) => { t.push({ nom: lettre(t.length), lib: nom, pred, a: x.a, m: x.m, b: x.b, auto }); return lettre(t.length - 1); };
  const A = add(F[0].nom, '', F[0]), B = add(F[1].nom, A, F[1]);
  const I = cfg.postes.map((p, i) => add('Installer ' + p.nom, B, { a: 1 + p.n, m: 1 + 2 * p.n + i % 2, b: 2 + 4 * p.n + i % 2 }, 1));
  const G = add(F[2].nom, A, F[2]), E = add(F[3].nom, I.join(' '), F[3]), Q = add(F[4].nom, E + ' ' + G, F[4]); add(F[5].nom, Q, F[5]);
  return { X: u.pert.X, t };
}

function deriver(u, cfg) { // u et cfg suffisent : tout le reste est recalculé
  const P = PRODUITS[u.pid], D = {}, R = {}, sem = cfg.dem * JOURS, th = C.theorie(cfg), sim = C.simuler(cfg), g = th.g, G = cfg.postes[g], code = s => String(s).trim().replace(/[\s,;:×*]+/g, '-') || '?';
  D.previsions = { txt: u.forme.map(x => Math.max(1, Math.round(x * sem))).join(' '), ...u.prev, h: 8, choix: u.choix.previsions || '' };
  R.previsions = C.previsions(D.previsions); const pv = R.previsions; if (!pv.err) pv.v = pv.R.find(x => x.id === D.previsions.choix) || pv.best;
  const fut = pv.err ? Array(8).fill(sem) : pv.v.fut.map(x => Math.max(0, Math.round(x[1]))), dam = pv.err ? 0 : pv.v.dam;
  D.abc = { ...u.abc, t: u.comps.map(c => ({ nom: c.nom, q: Math.round(cfg.dem * AN * c.qte), p: c.prix })) };
  const k = u.comps[+u.stk.comp] || u.comps[0];
  D.stocks = { D: Math.round(cfg.dem * AN * k.qte), S: u.stk.S, taux: u.stk.taux, L: k.delai * JOURS, sig: +(1.25 * dam / Math.sqrt(JOURS) * k.qte).toFixed(1), serv: u.stk.serv, jours: AN, tranches: [{ q: 0, p: k.prix }], comp: k.nom };
  D.mrp = { sem: 8, art: [{ nom: P.art, comp: u.comps.filter(c => c.qte > 0).map(c => `${code(c.nom)}:${c.qte}`).join(' '), ...u.fini, lot: 0 }, ...u.comps.map(c => ({ nom: code(c.nom), comp: '', delai: c.delai, stock: c.stock, secu: c.secu, lot: c.lot }))], pdp: [{ nom: P.art, q: fut.join(' ') }] };
  let avant = [], t = []; cfg.postes.forEach((p, i) => { const ici = taches(p).map((x, j) => { t.push({ nom: lettre(t.length), lib: x.nom, poste: p.nom, i, j, pred: avant.join(' '), d: x.d }); return t.at(-1).nom; }); avant = ici; });
  D.equilibrage = { dem: cfg.dem, h: cfg.h, t };
  const m = cfg.postes.length; // une commande = une part de la demande du jour, durées en minutes
  D.ordonnancement = { m, choix: u.choix.ordonnancement || '', u: 'min', t: u.cmd.map(c => ({ nom: c.nom, dl: c.dl, p: cfg.postes.map((p, i) => Math.max(1, Math.round(c.part / 100 * cfg.dem * p.ct * (c.fac[i % c.fac.length] || 1) / (60 * p.n * p.dispo / 100)))) })) };
  D.qualite = { li: u.qual.li, ls: u.qual.ls, txt: u.qual.txt }; R.qualite = C.spc(D.qualite.txt, D.qualite.li, D.qualite.ls);
  const im = u.trs.m === '' ? g : Math.min(+u.trs.m, m - 1), M = cfg.postes[im], to = cfg.h * 60, req = to - u.trs.ap, ar = +(req * (1 - M.dispo / 100)).toFixed(1), tc = +(M.ct / M.n).toFixed(2), nt = Math.max(1, Math.min(Math.floor((req - ar) * 60 / tc), Math.round(sim.th * req / 60)));
  D.trs = { to, ap: u.trs.ap, ar, tc, nt, nr: R.qualite.err ? 0 : Math.min(nt, Math.round(nt * R.qualite.ppm / 1e6)), im };
  const lam = cfg.postes.reduce((a, p) => a + p.n * (1 - p.dispo / 100) * 60 / MTTR, 0);
  D.attente = { lam: Math.max(.01, +lam.toFixed(2)), mu: 60 / MTTR, ...u.mnt };
  D.pert = projet(u, cfg);
  const g2 = th.te.map((x, i) => [x, i]).filter(x => x[1] !== g).sort((a, b) => b[0] - a[0])[0][1], [x, y] = u.v, min = p => +(cfg.h * 60 * p.n * p.dispo / 100).toFixed(0), H = cfg.postes[g2];
  D.pl = { but: 'max', c1: x.marge, c2: y.marge, k: [{ a: +(G.ct / 60).toFixed(3), b: +(G.ct * y.f1 / 60).toFixed(3), s: '≤', r: min(G), lib: `minutes de ${G.nom} par jour` }, { a: +(H.ct / 60).toFixed(3), b: +(H.ct * y.f2 / 60).toFixed(3), s: '≤', r: min(H), lib: `minutes de ${H.nom} par jour` }, { a: 1, b: 0, s: '≤', r: Math.round(cfg.dem * x.max / 100), lib: `ventes possibles de la version ${x.nom}` }, { a: 0, b: 1, s: '≤', r: Math.round(cfg.dem * y.max / 100), lib: `ventes possibles de la version ${y.nom}` }] };
  return { D, sim: { ...sim, ...th, dh: 3600 / th.takt }, g, sem, fut, comp: k };
}
const Usine = { PRODUITS, creer, deriver, taches };
if (typeof module !== 'undefined') module.exports = Usine; else globalThis.Usine = Usine;
}
