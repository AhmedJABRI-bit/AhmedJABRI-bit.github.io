// Calculs purs de l'atelier : aucune dépendance à la page, testables avec Node.
const Calc = (() => {
  const EPS = 1e-9;

  // ---------- Loi normale ----------
  function phi(z) { // fonction de répartition (Abramowitz-Stegun 7.1.26, erreur < 1,5e-7)
    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
    const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
  }
  function zInv(p) { // quantile par dichotomie
    let a = -6, b = 6;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (phi(m) < p) a = m; else b = m; }
    return (a + b) / 2;
  }

  // ---------- Graphe de tâches ----------
  const preds = s => String(s || '').toUpperCase().split(/[\s,;/]+/).filter(x => x && x !== '-');
  function graphe(taches) { // taches : [{nom, pred}] ; renvoie indices des prédécesseurs, successeurs et ordre topologique
    const noms = taches.map(t => String(t.nom).trim().toUpperCase()), ix = {};
    for (let i = 0; i < noms.length; i++) {
      if (!noms[i]) return { err: `La tâche ${i + 1} n'a pas de nom.` };
      if (/[\s,;/]/.test(noms[i])) return { err: `Le nom « ${noms[i]} » doit tenir en un seul mot.` };
      if (noms[i] in ix) return { err: `Le nom ${noms[i]} est utilisé deux fois.` };
      ix[noms[i]] = i;
    }
    const P = [], S = taches.map(() => []);
    for (let i = 0; i < taches.length; i++) {
      P[i] = [];
      for (const p of new Set(preds(taches[i].pred))) {
        if (!(p in ix)) return { err: `${noms[i]} a pour antécédent ${p}, qui n'existe pas.` };
        P[i].push(ix[p]); S[ix[p]].push(i);
      }
    }
    const deg = P.map(p => p.length), ordre = [], file = deg.map((d, i) => d ? -1 : i).filter(i => i >= 0), niv = taches.map(() => 0);
    while (file.length) {
      const i = file.shift(); ordre.push(i);
      for (const j of S[i]) { niv[j] = Math.max(niv[j], niv[i] + 1); if (!--deg[j]) file.push(j); }
    }
    if (ordre.length < taches.length) return { err: 'Les antécédents forment une boucle : ' + noms.filter((_, i) => deg[i] > 0).join(', ') + '.' };
    return { noms, P, S, ordre, niv };
  }

  // ---------- PERT / CPM ----------
  function pert(taches) { // {nom, pred, a, m, b}
    if (!taches.length) return { err: 'Ajoute au moins une tâche.' };
    const g = graphe(taches); if (g.err) return g;
    for (const t of taches) if (!(t.a >= 0 && t.a <= t.m && t.m <= t.b)) return { err: `${t.nom} : il faut optimiste ≤ probable ≤ pessimiste.` };
    const n = taches.length, d = taches.map(t => (t.a + 4 * t.m + t.b) / 6), v = taches.map(t => ((t.b - t.a) / 6) ** 2);
    const es = Array(n).fill(0), ef = [], ls = [], lf = [];
    for (const i of g.ordre) { es[i] = Math.max(0, ...g.P[i].map(p => ef[p])); ef[i] = es[i] + d[i]; }
    const T = Math.max(...ef);
    for (const i of [...g.ordre].reverse()) { lf[i] = Math.min(T, ...g.S[i].map(s => ls[s])); ls[i] = lf[i] - d[i]; }
    const mt = es.map((e, i) => Math.max(0, ls[i] - e)).map(x => x < 1e-7 ? 0 : x);
    const ml = ef.map((e, i) => Math.max(0, Math.min(T, ...g.S[i].map(s => es[s])) - e)).map(x => x < 1e-7 ? 0 : x);
    const crit = mt.map(m => m === 0);
    // chemin critique retenu : celui de plus grande variance s'il y en a plusieurs
    const cv = [], av = []; let fin = -1;
    for (const i of g.ordre) if (crit[i]) {
      cv[i] = v[i]; av[i] = -1; let best = -1;
      for (const p of g.P[i]) if (crit[p] && Math.abs(ef[p] - es[i]) < 1e-7 && cv[p] > best) { best = cv[p]; av[i] = p; }
      if (best >= 0) cv[i] += best;
      if (Math.abs(ef[i] - T) < 1e-7 && (fin < 0 || cv[i] > cv[fin])) fin = i;
    }
    const chemin = []; for (let i = fin; i >= 0; i = av[i]) chemin.unshift(i);
    return { ...g, d, v, es, ef, ls, lf, mt, ml, crit, T, chemin, sigma: Math.sqrt(cv[fin]) };
  }

  // ---------- Équilibrage : poids de position (Helgeson et Birnie) ----------
  function equilibrage(taches, C) {
    if (!taches.length) return { err: 'Ajoute au moins une tâche.' };
    const g = graphe(taches); if (g.err) return g;
    if (!(C > 0)) return { err: 'Le takt time doit être positif.' };
    const d = taches.map(t => t.d);
    for (let i = 0; i < d.length; i++) {
      if (!(d[i] > 0)) return { err: `${g.noms[i]} : la durée doit être positive.` };
      if (d[i] > C + EPS) return { err: `${g.noms[i]} dure ${d[i]} s, plus que le takt. Il faut la découper, la doubler ou baisser la demande.` };
    }
    const desc = d.map(() => new Set());
    for (const i of [...g.ordre].reverse()) for (const s of g.S[i]) { desc[i].add(s); desc[s].forEach(x => desc[i].add(x)); }
    const poids = d.map((x, i) => x + [...desc[i]].reduce((a, j) => a + d[j], 0));
    const pris = d.map(() => false), postes = []; let reste = d.length;
    while (reste) {
      const p = { t: [], c: 0 };
      for (;;) {
        let k = -1;
        for (let i = 0; i < d.length; i++)
          if (!pris[i] && p.c + d[i] <= C + EPS && g.P[i].every(j => pris[j]) && (k < 0 || poids[i] > poids[k] + EPS)) k = i;
        if (k < 0) break;
        pris[k] = true; p.t.push(k); p.c += d[k]; reste--;
      }
      postes.push(p);
    }
    const somme = d.reduce((a, b) => a + b, 0);
    return { ...g, d, poids, postes, somme, C, nmin: Math.ceil(somme / C - EPS), eff: somme / (postes.length * C),
      lisse: Math.sqrt(postes.reduce((a, p) => a + (Math.max(...postes.map(q => q.c)) - p.c) ** 2, 0)) };
  }

  // ---------- Ordonnancement flow-shop ----------
  function gantt(ordre, P) { // P[job][machine]
    const m = P[0].length, lib = Array(m).fill(0), deb = {}, fin = {};
    for (const j of ordre) {
      let t = 0; deb[j] = []; fin[j] = [];
      for (let k = 0; k < m; k++) { t = Math.max(t, lib[k]); deb[j][k] = t; t += P[j][k]; lib[k] = t; fin[j][k] = t; }
    }
    return { deb, fin, cmax: lib[m - 1] };
  }
  function johnson(P2) { // P2[job] = [a, b]
    const n = P2.length, tete = [], queue = [], libre = new Set(P2.map((_, i) => i)), etapes = [];
    while (libre.size) {
      let bj = -1, bk = 0, bv = Infinity;
      for (const j of libre) for (let k = 0; k < 2; k++) if (P2[j][k] < bv) { bv = P2[j][k]; bj = j; bk = k; }
      libre.delete(bj); etapes.push({ j: bj, k: bk, v: bv });
      if (bk === 0) tete.push(bj); else queue.unshift(bj);
    }
    return { ordre: [...tete, ...queue], etapes };
  }
  function neh(P) {
    const tot = P.map(r => r.reduce((a, b) => a + b, 0)), tri = P.map((_, i) => i).sort((a, b) => tot[b] - tot[a] || a - b);
    let o = [];
    for (const j of tri) {
      let best = null, bc = Infinity;
      for (let i = 0; i <= o.length; i++) { const c = [...o.slice(0, i), j, ...o.slice(i)], x = gantt(c, P).cmax; if (x < bc - EPS) { bc = x; best = c; } }
      o = best;
    }
    return o;
  }
  function cds(P) {
    const m = P[0].length; let best = null, bc = Infinity;
    for (let k = 1; k < m; k++) {
      const s = (r, a, b) => r.slice(a, b).reduce((x, y) => x + y, 0);
      const o = johnson(P.map(r => [s(r, 0, k), s(r, m - k, m)])).ordre, c = gantt(o, P).cmax;
      if (c < bc - EPS) { bc = c; best = o; }
    }
    return best;
  }
  function optimal(P, depart) { // séparation et évaluation, bornes par machine
    const n = P.length, m = P[0].length; let best = [...depart], bc = gantt(depart, P).cmax;
    const queue = P.map(r => { const q = Array(m).fill(0); for (let k = m - 2; k >= 0; k--) q[k] = q[k + 1] + r[k + 1]; return q; });
    const pris = Array(n).fill(false), cur = [];
    (function rec(lib) {
      if (cur.length === n) { if (lib[m - 1] < bc - EPS) { bc = lib[m - 1]; best = [...cur]; } return; }
      for (let k = 0; k < m; k++) {
        let s = lib[k], q = Infinity;
        for (let j = 0; j < n; j++) if (!pris[j]) { s += P[j][k]; q = Math.min(q, queue[j][k]); }
        if (s + q >= bc - EPS) return;
      }
      for (let j = 0; j < n; j++) if (!pris[j]) {
        const l = [...lib]; let t = 0;
        for (let k = 0; k < m; k++) { t = Math.max(t, l[k]) + P[j][k]; l[k] = t; }
        pris[j] = true; cur.push(j); rec(l); cur.pop(); pris[j] = false;
      }
    })(Array(m).fill(0));
    return best;
  }
  function ordonnancement(jobs, m) { // {nom, p:[...], dl}
    if (jobs.length < 2) return { err: 'Il faut au moins deux travaux.' };
    const P = jobs.map(j => Array.from({ length: m }, (_, k) => +j.p[k] || 0));
    if (P.some(r => r.some(x => x < 0))) return { err: 'Une durée ne peut pas être négative.' };
    const idx = jobs.map((_, i) => i), tot = P.map(r => r.reduce((a, b) => a + b, 0)), R = [];
    const col = k => P.map(r => r[k]);
    const add = (id, nom, ordre, note) => {
      const g = gantt(ordre, P), f = idx.map(j => g.fin[j][m - 1]), ret = idx.map(j => jobs[j].dl > 0 ? Math.max(0, f[j] - jobs[j].dl) : 0);
      R.push({ id, nom, ordre, note, ...g, flux: f.reduce((a, b) => a + b, 0) / f.length, tmax: Math.max(...ret), nret: ret.filter(x => x > EPS).length });
    };
    let j2 = null, exact = false;
    if (m === 2) { j2 = johnson(P); exact = true; add('johnson', 'Johnson', j2.ordre, 'optimal sur 2 machines'); }
    if (m === 3 && (Math.min(...col(0)) >= Math.max(...col(1)) || Math.min(...col(2)) >= Math.max(...col(1)))) {
      j2 = johnson(P.map(r => [r[0] + r[1], r[1] + r[2]])); j2.trois = true; exact = true; add('johnson', 'Johnson étendu', j2.ordre, 'optimal, M2 est dominée');
    }
    if (m > 2) { add('cds', 'CDS', cds(P), 'heuristique'); add('neh', 'NEH', neh(P), 'heuristique'); }
    if (m > 2 && !exact && jobs.length <= 9) add('opt', 'Optimum', optimal(P, neh(P)), 'recherche exacte');
    add('spt', 'SPT', [...idx].sort((a, b) => tot[a] - tot[b] || a - b), 'plus court d’abord');
    if (jobs.some(j => j.dl > 0)) add('edd', 'EDD', [...idx].sort((a, b) => (jobs[a].dl || 1e9) - (jobs[b].dl || 1e9) || a - b), 'échéance d’abord');
    add('saisi', 'Ordre saisi', idx, 'sans règle');
    return { P, R, m, johnson: j2 };
  }

  // ---------- Stocks ----------
  function stocks(s) { // D, S, taux(%), tranches[{q,p}], L (jours), sig (/jour), serv(%), jours
    const tr = s.tranches.filter(t => t.p > 0).map(t => ({ q: Math.max(0, t.q || 0), p: t.p })).sort((a, b) => a.q - b.q);
    if (!tr.length) return { err: 'Indique au moins un prix unitaire.' };
    if (!(s.D > 0 && s.S > 0 && s.taux > 0 && s.jours > 0)) return { err: 'Demande, coût de commande, taux et jours ouvrés doivent être positifs.' };
    if (!(s.serv >= 50 && s.serv < 100)) return { err: 'Le taux de service doit être entre 50 et 99,99 %.' };
    if (s.L < 0 || s.sig < 0) return { err: 'Délai et écart type ne peuvent pas être négatifs.' };
    tr[0].q = 0;
    const i = s.taux / 100;
    const ct = (Q, p) => s.D * p + s.D / Q * s.S + Q / 2 * i * p;
    tr.forEach((t, k) => {
      t.max = k + 1 < tr.length ? tr[k + 1].q : Infinity; t.H = i * t.p; t.Qw = Math.sqrt(2 * s.D * s.S / t.H);
      t.Q = t.Qw < t.q ? t.q : t.Qw < t.max ? t.Qw : null; // null : Wilson tombe dans une tranche moins chère
      t.CT = t.Q === null ? null : ct(t.Q, t.p);
    });
    const opt = tr.filter(t => t.Q !== null).reduce((a, b) => b.CT < a.CT - EPS ? b : a);
    const dj = s.D / s.jours, z = zInv(s.serv / 100), ss = z * s.sig * Math.sqrt(s.L);
    return { tr, opt, Q: opt.Q, N: s.D / opt.Q, T: opt.Q / dj, dj, z, ss, rop: dj * s.L + ss, cCmd: s.D / opt.Q * s.S, cPos: opt.Q / 2 * opt.H, cSS: ss * opt.H, CT: opt.CT,
      cout: Q => { const t = [...tr].reverse().find(t => Q >= t.q); return ct(Q, t.p); } };
  }

  // ---------- Maîtrise statistique (cartes X̄-R) ----------
  const K = { A2: [1.880, 1.023, .729, .577, .483, .419, .373, .337, .308], D3: [0, 0, 0, 0, 0, .076, .136, .184, .223],
    D4: [3.267, 2.574, 2.282, 2.114, 2.004, 1.924, 1.864, 1.816, 1.777], d2: [1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.970, 3.078] };
  function lireNombres(ligne) { // « 10,2 10,4 » ou « 10.2;10.4 » : la virgule est décimale
    return ligne.trim().split(/[\s;|]+/).filter(Boolean).map(x => Number(x.replace(',', '.')));
  }
  function spc(texte, li, ls) {
    const E = texte.split(/\n/).filter(l => l.trim()).map(lireNombres);
    if (E.length < 2) return { err: 'Il faut au moins deux échantillons, un par ligne.' };
    const n = E[0].length;
    if (n < 2 || n > 10) return { err: 'Chaque ligne doit contenir de 2 à 10 mesures, séparées par des espaces.' };
    const mauvais = E.findIndex(r => r.length !== n || r.some(x => !isFinite(x)));
    if (mauvais >= 0) return { err: `La ligne ${mauvais + 1} ne contient pas ${n} mesures lisibles.` };
    if (!(ls > li)) return { err: 'La tolérance supérieure doit dépasser la tolérance inférieure.' };
    const moy = a => a.reduce((x, y) => x + y, 0) / a.length;
    const X = E.map(moy), R = E.map(r => Math.max(...r) - Math.min(...r)), mx = moy(X), mr = moy(R), k = n - 2;
    const A2 = K.A2[k], D3 = K.D3[k], D4 = K.D4[k], d2 = K.d2[k], sg = mr / d2;
    if (!(sg > 0)) return { err: 'Toutes les étendues sont nulles : la dispersion ne peut pas être estimée.' };
    const lx = [mx - A2 * mr, mx + A2 * mr], lr = [D3 * mr, D4 * mr], al = [];
    X.forEach((x, i) => { if (x > lx[1] + EPS || x < lx[0] - EPS) al.push({ c: 'X', i, t: `Échantillon ${i + 1} : moyenne hors limites` }); });
    R.forEach((x, i) => { if (x > lr[1] + EPS || x < lr[0] - EPS) al.push({ c: 'R', i, t: `Échantillon ${i + 1} : étendue hors limites` }); });
    let suite = 0, cote = 0;
    X.forEach((x, i) => { const c = Math.sign(x - mx); suite = c && c === cote ? suite + 1 : 1; cote = c; if (suite === 8) al.push({ c: 'X', i, t: `Échantillons ${i - 6} à ${i + 1} : 8 points du même côté de la moyenne` }); });
    let sens = 0, lon = 1;
    for (let i = 1; i < X.length; i++) { const c = Math.sign(X[i] - X[i - 1]); lon = c && c === sens ? lon + 1 : 2; sens = c; if (lon === 6) al.push({ c: 'X', i, t: `Échantillons ${i - 4} à ${i + 1} : 6 points en tendance continue` }); }
    const cp = (ls - li) / (6 * sg), cpk = Math.min(ls - mx, mx - li) / (3 * sg);
    const ppm = (phi((li - mx) / sg) + 1 - phi((ls - mx) / sg)) * 1e6;
    return { E, n, X, R, mx, mr, A2, D3, D4, d2, sg, lx, lr, al, cp, cpk, ppm };
  }

  // ---------- TRS (NF E 60-182) ----------
  function trs(s) { // to, ap (min), ar (min), tc (s), nt, nr
    const tR = s.to - s.ap, tF = tR - s.ar, tN = s.nt * s.tc / 60, tU = (s.nt - s.nr) * s.tc / 60;
    if (!(tR > 0)) return { err: 'Les arrêts planifiés dépassent le temps d’ouverture.' };
    if (!(tF > 0)) return { err: 'Les arrêts subis dépassent le temps requis.' };
    if (!(s.nt > 0) || s.nr < 0 || s.nr > s.nt) return { err: 'Vérifie le nombre de pièces : les rebuts ne peuvent pas dépasser la production.' };
    if (!(s.tc > 0)) return { err: 'Le temps de cycle doit être positif.' };
    if (tN > tF + EPS) return { err: `Produire ${s.nt} pièces demande ${Math.round(tN)} min, plus que les ${Math.round(tF)} min de fonctionnement. Le temps de cycle de référence est trop long.` };
    return { tO: s.to, tR, tF, tN, tU, Do: tF / tR, Tp: tN / tF, Tq: tU / tN, trs: tU / tR, trg: tU / s.to, tre: tU / 1440 };
  }

  // ---------- Simulation de ligne à événements discrets ----------
  function alea(graine) { let a = graine >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const REP = 300; // durée moyenne d'une réparation, en secondes
  class Ligne {
    // cfg : {postes:[{nom, ct, cv(%), dispo(%), n, cap}], mode:'sature'|'takt'|'kanban', wip, dem, h}
    constructor(cfg, graine = 1) {
      this.c = cfg; this.t = 0; this.id = 0; this.fait = 0; this.enc = 0;
      this.takt = cfg.h * 3600 / cfg.dem; this.arr = cfg.mode === 'takt' ? 0 : Infinity;
      this.p = cfg.postes.map((s, i) => {
        const r = alea(graine * 7919 + i * 104729), A = s.dispo / 100, U = A < 1 ? REP * A / (1 - A) : Infinity;
        const cv = s.cv / 100, sg = Math.sqrt(Math.log(1 + cv * cv));
        return { s, r, U, sg, mu: Math.log(s.ct) - sg * sg / 2, file: [], srv: Array.from({ length: s.n }, () => ({ e: 'attente', part: null, fin: Infinity, pd: 0, pf: 0, ttf: U * this.exp(r) })) };
      });
      this.sorties = []; this.zero(); this.regler();
    }
    exp(r) { return -Math.log(1 - r()); }
    norm(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
    zero() { this.t0 = this.t; this.n0 = this.fait; this.sLT = 0; this.iWip = 0; this.p.forEach(p => p.st = { travail: 0, panne: 0, bloque: 0, attente: 0 }); }
    lancer(i, v, part) {
      const p = this.p[i]; let d = Math.exp(p.mu + p.sg * this.norm(p.r));
      v.part = part; v.e = 'travail'; v.deb = this.t; v.pd = v.pf = Infinity;
      if (v.ttf < d) { const rep = REP * this.exp(p.r); v.pd = this.t + v.ttf; v.pf = v.pd + rep; d += rep; v.ttf = p.U * this.exp(p.r); } else v.ttf -= d;
      v.fin = this.t + d;
    }
    matiere() {
      if (this.c.mode === 'takt' || (this.c.mode === 'kanban' && this.enc >= this.c.wip)) return null;
      this.enc++; return { id: ++this.id, t: this.t };
    }
    regler() { // propage pièces et blocages jusqu'à stabilité
      for (let bouge = true; bouge;) {
        bouge = false;
        for (let i = this.p.length - 1; i >= 0; i--) {
          const p = this.p[i], q = this.p[i + 1];
          if (q) for (const v of p.srv) if (v.e === 'bloque' && q.file.length < q.s.cap + q.srv.filter(x => x.e === 'attente').length) {
            q.file.push(v.part); v.part = null; v.e = 'attente'; bouge = true;
          }
          for (const v of p.srv) if (v.e === 'attente') {
            const x = p.file.length ? p.file.shift() : i === 0 ? this.matiere() : null;
            if (x) { this.lancer(i, v, x); bouge = true; }
          }
        }
      }
    }
    integrer(t1) {
      const t0 = this.t, dt = t1 - t0; if (dt <= 0) return;
      this.iWip += this.enc * dt;
      for (const p of this.p) for (const v of p.srv) {
        if (v.e === 'travail') { const x = Math.max(0, Math.min(t1, v.pf) - Math.max(t0, v.pd)); p.st.panne += x; p.st.travail += dt - x; } else p.st[v.e] += dt;
      }
      this.t = t1;
    }
    avancer(T) {
      for (;;) {
        let te = this.arr, bi = -1, bv = null;
        this.p.forEach((p, i) => { for (const v of p.srv) if (v.e === 'travail' && v.fin < te) { te = v.fin; bi = i; bv = v; } });
        if (te > T) { this.integrer(T); return; }
        this.integrer(te);
        if (!bv) { this.enc++; this.p[0].file.push({ id: ++this.id, t: this.t }); this.arr += this.takt; }
        else if (bi === this.p.length - 1) {
          this.fait++; this.enc--; this.sLT += this.t - bv.part.t; this.sorties.push({ id: bv.part.id, t: this.t, lt: this.t - bv.part.t });
          if (this.sorties.length > 400) this.sorties.splice(0, 200);
          bv.part = null; bv.e = 'attente';
        } else bv.e = 'bloque';
        this.regler();
      }
    }
    etat(v) { return v.e === 'travail' && this.t >= v.pd && this.t < v.pf ? 'panne' : v.e; }
    bilan() {
      const T = this.t - this.t0, n = this.fait - this.n0;
      return { th: n / T * 3600, wip: this.iWip / T, lt: n ? this.sLT / n : 0, postes: this.p.map(p => { const k = T * p.srv.length; return Object.fromEntries(Object.entries(p.st).map(([e, x]) => [e, x / k])); }) };
    }
  }
  function theorie(cfg) { // bornes sans aléas de file : cadence du goulot, temps de traversée brut, encours critique
    const te = cfg.postes.map(s => s.ct / (s.dispo / 100)), par = te.map((x, i) => x / cfg.postes[i].n), g = par.indexOf(Math.max(...par));
    const T0 = te.reduce((a, b) => a + b, 0);
    return { te: par, g, rb: 3600 / par[g], T0, W0: T0 / par[g], takt: cfg.h * 3600 / cfg.dem };
  }
  function simuler(cfg, rep = 20) { // rep postes de 8 h, après 1 h de mise en régime
    const B = [];
    for (let r = 1; r <= rep; r++) { const l = new Ligne(cfg, r); l.avancer(3600); l.zero(); l.avancer(9 * 3600); B.push(l.bilan()); }
    const moy = f => B.reduce((a, b) => a + f(b), 0) / rep, th = moy(b => b.th);
    const et = Math.sqrt(B.reduce((a, b) => a + (b.th - th) ** 2, 0) / Math.max(1, rep - 1));
    return { th, ic: (rep >= 20 ? 2.09 : 2.26) * et / Math.sqrt(rep), wip: moy(b => b.wip), lt: moy(b => b.lt),
      postes: cfg.postes.map((_, i) => ({ travail: moy(b => b.postes[i].travail), panne: moy(b => b.postes[i].panne), bloque: moy(b => b.postes[i].bloque), attente: moy(b => b.postes[i].attente) })) };
  }
  function cout(base, cfg) { // coût des améliorations d'une mission, en k€
    return cfg.postes.reduce((a, s, i) => { const b = base.postes[i];
      return a + Math.max(0, b.ct - s.ct) + 2 * Math.max(0, s.cap - b.cap) + 30 * Math.max(0, s.n - b.n) + 1.5 * Math.max(0, s.dispo - b.dispo) + .2 * Math.max(0, b.cv - s.cv); }, 0);
  }
  return { phi, zInv, preds, graphe, pert, equilibrage, gantt, johnson, neh, cds, optimal, ordonnancement, stocks, spc, trs, Ligne, theorie, simuler, cout, alea };
})();
if (typeof module !== 'undefined') module.exports = Calc;
