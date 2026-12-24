// Calculs ajoutés dans la version enrichie. Complète l'objet Calc de calc.js.
{
const C = typeof module !== 'undefined' ? require('./calc.js') : Calc, EPS = 1e-9, som = a => a.reduce((x, y) => x + y, 0);
const nombres = t => String(t || '').trim().split(/[\s;|]+/).filter(Boolean).map(x => Number(x.replace(',', '.')));

// ---------- Prévisions ----------
function droite(y) { // moindres carrés, périodes 1..n
  const n = y.length, mx = (n + 1) / 2, my = som(y) / n; let a = 0, b = 0;
  y.forEach((v, i) => { a += (i + 1 - mx) * (v - my); b += (i + 1 - mx) ** 2; });
  const p = b ? a / b : 0; return { p, o: my - p * mx };
}
const METH = {
  mm: (y, k, q) => som(y.slice(-q.n)) / q.n,
  les: (y, k, q) => y.slice(1).reduce((f, v) => q.alpha * v + (1 - q.alpha) * f, y[0]), // F1 = première valeur
  holt: (y, k, q) => { let L = y[1], T = y[1] - y[0]; for (let i = 2; i < y.length; i++) { const l = q.alpha * y[i] + (1 - q.alpha) * (L + T); T = q.beta * (l - L) + (1 - q.beta) * T; L = l; } return L + k * T; },
  reg: (y, k) => { const d = droite(y); return d.o + d.p * (y.length + k); },
  sais: (y, k, q) => { const s = saison(y, q.s), t = y.length + k; return (s.d.o + s.d.p * t) * s.c[(t - 1) % q.s]; }
};
function saison(y, s) {
  const d = droite(y), r = Array.from({ length: s }, () => []); y.forEach((v, i) => r[i % s].push(v / (d.o + d.p * (i + 1))));
  const c = r.map(a => som(a) / a.length), m = som(c) / s; return { d, c: c.map(x => x / m) };
}
function previsions(e) { // {txt, n, alpha, beta, s, h}
  const y = nombres(e.txt), q = { ...e, n: Math.round(e.n), s: Math.round(e.s) };
  if (y.some(v => !isFinite(v))) return { err: 'Une valeur de la série n’est pas un nombre.' };
  if (y.length < 5) return { err: 'Il faut au moins 5 valeurs dans la série.' };
  if (!(q.n >= 1 && q.n < y.length)) return { err: 'La moyenne mobile doit porter sur au moins 1 période, et moins que la série.' };
  if (!(q.alpha > 0 && q.alpha <= 1 && q.beta >= 0 && q.beta <= 1)) return { err: 'Alpha et bêta doivent être entre 0 et 1.' };
  if (!(e.h >= 1 && e.h <= 24)) return { err: 'L’horizon doit être entre 1 et 24 périodes.' };
  const sOk = q.s > 1 && y.length >= 2 * q.s + 2 && y.every(v => v > 0), deb = Math.max(q.n, 3, sOk ? 2 * q.s : 0);
  if (deb >= y.length) return { err: 'La série est trop courte pour comparer les méthodes avec ces réglages.' };
  const noms = { mm: `Moyenne mobile sur ${q.n}`, les: 'Lissage exponentiel', holt: 'Holt, avec tendance', reg: 'Droite de tendance', sais: 'Tendance et saison' };
  const R = Object.keys(METH).filter(k => k !== 'sais' || sOk).map(id => { // chaque prévision n'utilise que le passé
    const fit = [], er = []; for (let t = deb; t < y.length; t++) { const f = METH[id](y.slice(0, t), 1, q); fit.push([t + 1, f]); er.push(y[t] - f); }
    const nz = er.map((x, i) => [x, y[deb + i]]).filter(x => x[1]);
    return { id, nom: noms[id], fit, dam: som(er.map(Math.abs)) / er.length, biais: som(er) / er.length, mape: nz.length ? som(nz.map(([x, v]) => Math.abs(x / v))) / nz.length : NaN, fut: Array.from({ length: Math.round(e.h) }, (_, k) => [y.length + k + 1, METH[id](y, k + 1, q)]) };
  });
  return { y, R, deb, d: droite(y), sais: sOk ? saison(y, q.s) : null, q, best: R.reduce((a, b) => b.dam < a.dam - EPS ? b : a) };
}

// ---------- MRP ----------
function mrp(e) { // {sem, art:[{nom, comp:'B2 C1' ou 'B:2', delai, stock, secu, lot}], pdp:[{nom, q:'0 0 50'}]}
  const H = Math.round(e.sem); if (!(H >= 2 && H <= 26)) return { err: 'L’horizon doit être entre 2 et 26 semaines.' };
  const noms = e.art.map(a => String(a.nom).trim().toUpperCase()), ix = {};
  for (let i = 0; i < noms.length; i++) { if (!noms[i]) return { err: `L’article ${i + 1} n’a pas de nom.` }; if (noms[i] in ix) return { err: `L’article ${noms[i]} est défini deux fois.` }; ix[noms[i]] = i; }
  const comp = []; for (let i = 0; i < noms.length; i++) {
    comp[i] = []; for (const m of String(e.art[i].comp || '').toUpperCase().split(/[\s,;]+/).filter(x => x && x !== '-')) {
      const [a, b] = m.split(/[:×*]/), q = b === undefined ? 1 : Number(b);
      if (!(a in ix)) return { err: `${noms[i]} contient ${a}, qui n’est pas dans la liste des articles.` };
      if (!(q > 0)) return { err: `${noms[i]} : écris les composants sous la forme B:2, pour deux B.` };
      comp[i].push([ix[a], q]); }
    const a = e.art[i]; if ([a.delai, a.stock, a.secu, a.lot].some(v => !(v >= 0))) return { err: `${noms[i]} : aucune valeur ne peut être négative.` };
  }
  const niv = noms.map(() => 0); for (let k = 0; k <= noms.length; k++) { let b = false; comp.forEach((c, i) => c.forEach(([j]) => { if (niv[j] < niv[i] + 1) { niv[j] = niv[i] + 1; b = true; } })); if (!b) break; if (k === noms.length) return { err: 'La nomenclature forme une boucle : un article se contient lui-même.' }; }
  const brut = noms.map(() => Array(H).fill(0));
  for (const p of e.pdp) { const n = String(p.nom).trim().toUpperCase(); if (!(n in ix)) return { err: `Le programme cite ${n || 'un article sans nom'}, absent de la liste des articles.` }; const q = nombres(p.q); if (q.some(v => !(v >= 0))) return { err: `Programme de ${n} : une quantité n’est pas lisible.` }; if (q.length > H) return { err: `Programme de ${n} : ${q.length} semaines saisies pour un horizon de ${H}.` }; q.forEach((v, t) => brut[ix[n]][t] += v); }
  const R = [], al = [];
  for (const i of noms.map((_, i) => i).sort((a, b) => niv[a] - niv[b] || a - b)) {
    const a = e.art[i], d = Math.round(a.delai), net = Array(H).fill(0), rec = Array(H).fill(0), lan = Array(H).fill(0), st = []; let s = a.stock;
    for (let t = 0; t < H; t++) {
      const x = s - brut[i][t]; if (x < a.secu - EPS && (brut[i][t] > 0 || t === 0 || s < a.secu)) { net[t] = a.secu - x; rec[t] = a.lot > 0 ? Math.ceil(net[t] / a.lot - EPS) * a.lot : net[t]; }
      s = x + rec[t]; st.push(s);
      if (rec[t]) { if (t - d < 0) al.push({ i, t, retard: d - t, q: rec[t] }); lan[Math.max(0, t - d)] += rec[t]; }
    }
    comp[i].forEach(([j, q]) => lan.forEach((l, t) => brut[j][t] += l * q));
    R.push({ i, nom: noms[i], niv: niv[i], brut: brut[i], net, rec, lan, st, a });
  }
  return { H, noms, comp, niv, R, al };
}

// ---------- Files d'attente M/M/c ----------
function erlang(l, m, c) {
  const a = l / m, r = a / c; if (r >= 1) return null; let t = 1, s = 1; for (let k = 1; k < c; k++) { t *= a / k; s += t; }
  const u = t * a / c / (1 - r), p0 = 1 / (s + u), pa = u * p0, lq = pa * r / (1 - r);
  return { c, a, r, p0, pa, lq, wq: lq / l, w: lq / l + 1 / m, l: lq + a };
}
function file(e) { // {lam, mu (/h), c, cs, ca (€/h), seuil (min)}
  if (!(e.lam > 0 && e.mu > 0)) return { err: 'Les cadences d’arrivée et de service doivent être positives.' };
  const c = Math.round(e.c); if (!(c >= 1 && c <= 50)) return { err: 'Le nombre de serveurs doit être entre 1 et 50.' };
  if (e.lam / e.mu > 200) return { err: 'Il faudrait plus de 200 serveurs : vérifie les cadences.' };
  if (!(e.cs >= 0 && e.ca >= 0)) return { err: 'Les coûts ne peuvent pas être négatifs.' };
  const cmin = Math.floor(e.lam / e.mu + EPS) + 1, cout = x => x.c * e.cs + x.l * e.ca, opt = [];
  for (let k = cmin; k < cmin + 60; k++) { const x = erlang(e.lam, e.mu, k); x.ct = cout(x); opt.push(x); }
  const best = opt.reduce((a, b) => b.ct < a.ct - EPS ? b : a), v = erlang(e.lam, e.mu, c); if (v) v.ct = cout(v);
  return { v, c, cmin, opt, best, rho: e.lam / e.mu / c };
}

// ---------- Programmation linéaire à deux variables ----------
function pl(e) { // {but:'max'|'min', c1, c2, k:[{a, b, s:'≤'|'≥'|'=', r}]}
  if (!(isFinite(e.c1) && isFinite(e.c2)) || (!e.c1 && !e.c2)) return { err: 'L’objectif doit avoir au moins un coefficient non nul.' };
  if (e.k.some(k => !k.a && !k.b)) return { err: 'Une contrainte a ses deux coefficients nuls.' };
  const res = K => {
    const D = [...K.map((k, i) => ({ ...k, i })), { a: 1, b: 0, s: '≥', r: 0, i: -1 }, { a: 0, b: 1, s: '≥', r: 0, i: -2 }];
    const tient = (x, y) => D.every(k => { const v = k.a * x + k.b * y - k.r, t = 1e-7 * Math.max(1, Math.abs(k.r)); return k.s === '≤' ? v <= t : k.s === '≥' ? v >= -t : Math.abs(v) <= t; });
    const S = []; for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const p = D[i], q = D[j], d = p.a * q.b - q.a * p.b; if (Math.abs(d) < 1e-12) continue;
      const x = (p.r * q.b - q.r * p.b) / d + 0, y = (p.a * q.r - q.a * p.r) / d + 0;
      if (tient(x, y) && !S.some(s => Math.hypot(s.x - x, s.y - y) < 1e-6)) S.push({ x: Math.abs(x) < 1e-9 ? 0 : x, y: Math.abs(y) < 1e-9 ? 0 : y, z: e.c1 * x + e.c2 * y }); }
    if (!S.length) return { vide: 1 };
    const g = e.but === 'max' ? 1 : -1, dirs = D.flatMap(k => [[k.b, -k.a], [-k.b, k.a]]); // directions de fuite possibles du domaine
    if (dirs.some(([u, v]) => g * (e.c1 * u + e.c2 * v) > 1e-9 && D.every(k => { const w = k.a * u + k.b * v; return k.s === '≤' ? w <= EPS : k.s === '≥' ? w >= -EPS : Math.abs(w) <= EPS; }))) return { infini: 1, S };
    const o = S.reduce((a, b) => g * b.z > g * a.z + 1e-9 ? b : a);
    return { S, o, ex: S.filter(s => Math.abs(s.z - o.z) < 1e-6 * Math.max(1, Math.abs(o.z))) };
  };
  const r = res(e.k); if (r.vide || r.infini) return r;
  r.info = e.k.map((k, i) => { const u = k.a * r.o.x + k.b * r.o.y, d = 1e-4 * Math.max(1, Math.abs(k.r)), t = s => res(e.k.map((q, j) => j === i ? { ...q, r: q.r + s * d } : q)), n = t(1);
    return { u, ecart: Math.abs(k.r - u) < 1e-7 * Math.max(1, Math.abs(k.r)) ? 0 : Math.abs(k.r - u), dual: n.o ? (n.o.z - r.o.z) / d : NaN }; }).map(x => ({ ...x, dual: Math.abs(x.dual) < 1e-6 ? 0 : x.dual }));
  return r;
}

// ---------- Analyse ABC ----------
function abc(e) { // {sa, sb (%), t:[{nom, q, p}]}
  if (!(e.sa > 0 && e.sb > e.sa && e.sb <= 100)) return { err: 'Les seuils doivent vérifier 0 < A < B ≤ 100.' };
  if (e.t.some(x => !(x.q >= 0 && x.p >= 0))) return { err: 'Quantités et prix ne peuvent pas être négatifs.' };
  const L = e.t.map((x, i) => ({ nom: x.nom, i, v: x.q * x.p })).sort((a, b) => b.v - a.v || a.i - b.i), T = som(L.map(x => x.v));
  if (!T) return { err: 'La valeur totale est nulle.' };
  let c = 0; L.forEach(x => { x.cl = c / T * 100 < e.sa - EPS ? 'A' : c / T * 100 < e.sb - EPS ? 'B' : 'C'; c += x.v; x.part = x.v / T; x.cum = c / T; });
  return { L, T, cl: ['A', 'B', 'C'].map(k => { const l = L.filter(x => x.cl === k); return { k, n: l.length, pn: l.length / L.length, pv: som(l.map(x => x.part)) }; }) };
}
Object.assign(C, { previsions, droite, mrp, erlang, file, pl, abc });
if (typeof module !== 'undefined') module.exports = C;
}
