{
// ===== Outils d'affichage =====
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const f = (x, d = 1) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d }).replace(/^-0$/, '0'), pc = (x, d = 1) => f(x * 100, d) + ' %';
const f2 = (x, d) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const lire = v => { const s = String(v).replace(/[\s\u202f\u00a0]/g, '').replace(',', '.'); return s === '' ? NaN : Number(s); };
const clone = o => JSON.parse(JSON.stringify(o)), ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pl = (n, s) => `${f(n)} ${s}${n >= 2 ? 's' : ''}`;
const kpi = L => `<dl class="kpi">${L.map(([v, u, t, fort, sub]) => `<div${fort ? ' class="fort"' : ''}><dt>${t}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd>${sub ? `<em>${sub}</em>` : ''}</div>`).join('')}</dl>`;
const OUV = {}; // volets ouverts par le lecteur
const volet = (id, titre, h, ouvert) => `<details class="volet" data-det="${id}"${OUV[id] ?? ouvert ? ' open' : ''}><summary>${titre}</summary><div class="pile">${h}</div></details>`;
const calcul = L => volet('calcul', 'Voir le calcul, étape par étape', `<ol class="cal">${L.map(x => `<li>${x}</li>`).join('')}</ol>`, !!S.exo[S.tab]);
const lien = (S, k) => k.split('.').reduce((o, x) => o[x], S);
const poser = (S, k, v) => { const p = k.split('.'), d = p.pop(); p.reduce((o, x) => o[x], S)[d] = v; };

// ===== Données de départ =====
const P = r => r.map(([nom, ct, cv, dispo, n, cap]) => ({ nom, ct, cv, dispo, n, cap }));
const LIGNES = {
  m1: { postes: P([['Découpe', 44, 20, 96, 1, 4], ['Perçage', 48, 25, 95, 1, 4], ['Soudure', 58, 30, 90, 1, 4], ['Peinture', 46, 15, 97, 1, 4], ['Contrôle', 42, 35, 100, 1, 4]]), mode: 'sature', wip: 10, dem: 488, h: 8 },
  m2: { postes: P([['Tournage', 46, 15, 82, 1, 1], ['Fraisage', 45, 15, 97, 1, 1], ['Lavage', 38, 10, 99, 1, 1], ['Montage', 47, 20, 98, 1, 1]]), mode: 'sature', wip: 8, dem: 528, h: 8 },
  m3: { postes: P([['Presse', 40, 20, 97, 1, 12], ['Ébavurage', 46, 30, 96, 1, 12], ['Soudure', 55, 20, 94, 1, 12], ['Peinture', 47, 20, 96, 1, 12], ['Emballage', 44, 30, 99, 1, 12]]), mode: 'sature', wip: 40, dem: 460, h: 8 }
};
const MISSIONS = {
  m1: { nom: 'Le bon poste', th: 61, budget: 12, txt: 'Atteignez 61 pièces/h. Avec 12 k€, un seul poste mérite l’argent.' },
  m2: { nom: 'La machine capricieuse', th: 66, lt: 5.05, budget: 16, txt: 'Atteignez 66 pièces/h en gardant la traversée à 5 min. Le tour tombe souvent en panne.' },
  m3: { nom: 'Zéro euro', th: 57.5, lt: 10, budget: 0, txt: 'La traversée dépasse 25 min. Descendez sous 10 min sans passer sous 57,5 pièces/h, et sans rien dépenser.' }
};
const DEF = () => { const d = Usine.creer(0); return {
  v: 1, tab: 'ligne', bak: {}, exo: {}, libre: {}, usine: d.u,
  ligne: { cfg: d.cfg, sel: Usine.PRODUITS[0].sel, vit: 30, mission: '', ref: null, libre: null, sc: [] },
  equilibrage: { dem: 400, h: 7.5, t: [['A', '', 40], ['B', 'A', 30], ['C', 'A', 45], ['D', 'B', 35], ['E', 'B', 12], ['F', 'C', 25], ['G', 'C', 15], ['H', 'D E', 20], ['I', 'F G', 18], ['J', 'H I', 30]].map(([nom, pred, d]) => ({ nom, pred, d })) },
  ordonnancement: { m: 3, choix: '', t: [['A', 5, 8, 6, 45], ['B', 9, 3, 7, 40], ['C', 4, 10, 5, 30], ['D', 7, 6, 9, 60], ['E', 3, 5, 8, 25], ['F', 8, 7, 4, 55]].map(([nom, a, b, c, dl]) => ({ nom, p: [a, b, c, 4, 6], dl })) },
  stocks: { D: 12000, S: 80, taux: 20, L: 5, sig: 12, serv: 95, jours: 250, tranches: [{ q: 0, p: 12 }, { q: 1500, p: 11.6 }, { q: 5000, p: 11.5 }] },
  pert: { X: 32, t: [['A', '', 2, 3, 4], ['B', '', 4, 6, 8], ['C', 'A', 3, 5, 10], ['D', 'A', 2, 4, 6], ['E', 'B C', 5, 7, 12], ['F', 'D', 4, 6, 8], ['G', 'E', 3, 4, 5], ['H', 'E F', 6, 8, 16], ['I', 'G H', 2, 3, 4]].map(([nom, pred, a, m, b]) => ({ nom, pred, a, m, b })) },
  qualite: { li: 24.9, ls: 25.1, txt: '25,01 24,98 25,02 25,00 24,99\n25,03 25,00 25,01 24,97 25,02\n24,99 25,01 24,98 25,00 25,02\n25,00 25,04 25,01 25,02 24,99\n24,97 25,00 24,99 25,01 24,98\n25,02 25,01 25,03 24,99 25,00\n25,01 25,03 25,00 25,02 25,04\n25,02 25,04 25,03 25,01 25,05\n25,06 25,04 25,07 25,03 25,05\n25,01 24,99 25,02 25,00 25,03' },
  trs: { to: 480, ap: 40, ar: 55, tc: 45, nt: 460, nr: 14 },
  previsions: { txt: '112 148 176 104 121 160 189 113 130 171 204 120 139 184 218 129', n: 4, alpha: .3, beta: .2, s: 4, h: 4, choix: '' },
  mrp: { sem: 8, art: [['Vélo', 'Roue:2 Cadre:1', 1, 10, 0, 0], ['Roue', 'Rayon:32 Jante:1', 1, 40, 10, 50], ['Cadre', '', 3, 25, 5, 20], ['Jante', '', 2, 60, 0, 100], ['Rayon', '', 1, 2000, 200, 1000]].map(([nom, comp, delai, stock, secu, lot]) => ({ nom, comp, delai, stock, secu, lot })), pdp: [{ nom: 'Vélo', q: '0 0 0 0 40 0 60 50' }, { nom: 'Roue', q: '0 0 0 10 0 0 10 0' }] },
  attente: { lam: 22, mu: 12, c: 2, cs: 18, ca: 12 },
  pl: { but: 'max', c1: 40, c2: 30, k: [[2, 1, '≤', 100], [1, 1, '≤', 80], [1, 0, '≤', 40]].map(([a, b, s, r]) => ({ a, b, s, r })) },
  abc: { sa: 80, sb: 95, t: [['Moteur', 120, 85], ['Vérin', 90, 62], ['Capteur', 340, 9], ['Courroie', 210, 7.5], ['Joint', 2600, 0.4], ['Vis M6', 9000, 0.05], ['Roulement', 150, 12], ['Carter', 45, 22], ['Câble', 400, 1.8], ['Voyant', 160, 2.1]].map(([nom, q, p]) => ({ nom, q, p })) }
}; };
const CLE = 'atelier-101-usine-1', ANCIENNE = 'atelier-production-plus-1';
let S = DEF();

// ===== Champs =====
const ERR = {};
const champ = (k, lab) => `<label>${lab}<input id="${k.replace(/\./g, '-')}" data-k="${k}" data-num inputmode="decimal" autocomplete="off" value="${aff(lien(S, k))}"></label>`;
const aff = v => v === null || v === undefined || Number.isNaN(v) ? '' : String(v).replace('.', ',');
const cell = (k, num, lab) => `<td><input id="${k.replace(/\./g, '-')}" data-k="${k}" aria-label="${lab}" autocomplete="off" ${num ? 'data-num inputmode="decimal"' : 'autocapitalize="characters" maxlength="90"'} value="${esc(num ? aff(lien(S, k)) : lien(S, k))}"></td>`;
function table(base, cols, plus) {
  const T = lien(S, base);
  return `<div class="scroll"><table class="saisie"><thead><tr>${cols.map(c => `<th${c.w ? ` style="width:${c.w}"` : ''}>${c.t}</th>`).join('')}${plus ? '<th class="x"></th>' : ''}</tr></thead><tbody>${T.map((_, i) =>
    `<tr>${cols.map(c => c.sel ? `<td><select id="${`${base}.${i}.${c.k}`.replace(/\./g, '-')}" data-k="${base}.${i}.${c.k}" aria-label="${c.t}, ligne ${i + 1}">${c.sel.map(([v, t]) => `<option value="${v}"${lien(S, `${base}.${i}.${c.k}`) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></td>` : cell(`${base}.${i}.${c.k}`, c.num, `${c.t}, ligne ${i + 1}`)).join('')}${plus ? `<td class="x"><button data-a="moins" data-b="${base}" data-i="${i}" aria-label="Supprimer la ligne ${i + 1}">×</button></td>` : ''}</tr>`).join('')}</tbody></table></div>${plus ? `<div class="rang"><button data-a="plus" data-b="${base}">${plus}</button></div>` : ''}`;
}
const nomLibre = T => { const pris = new Set(T.map(t => t.nom.toUpperCase())); for (let i = 0; ; i++) { const n = i < 26 ? String.fromCharCode(65 + i) : 'T' + i; if (!pris.has(n)) return n; } };
const NOUV = { 'equilibrage.t': T => ({ nom: nomLibre(T), pred: '', d: 20 }), 'pert.t': T => ({ nom: nomLibre(T), pred: '', a: 2, m: 3, b: 4 }), 'ordonnancement.t': T => ({ nom: nomLibre(T), p: [5, 5, 5, 5, 5], dl: 0 }), 'mrp.art': T => ({ nom: nomLibre(T), comp: '', delai: 1, stock: 0, secu: 0, lot: 0 }), 'mrp.pdp': () => ({ nom: S.mrp.art[0].nom, q: '0 0 0 0 10' }), 'pl.k': () => ({ a: 1, b: 1, s: '≤', r: 50 }), 'abc.t': T => ({ nom: 'Article ' + (T.length + 1), q: 100, p: 1 }), 'stocks.tranches': T => ({ q: (T.at(-1)?.q || 0) + 1000, p: T.at(-1)?.p || 10 }) };

// ===== Graphiques =====
function grapheTaches(r, sous) { // réseau de tâches, de gauche à droite
  const col = []; r.niv.forEach((n, i) => (col[n] ||= []).push(i));
  const lh = 66, lw = 112, H = Math.max(...col.map(c => c.length)) * lh, W = col.length * lw, xy = [];
  col.forEach((c, x) => c.forEach((i, y) => xy[i] = [x * lw + 36, (y + .5) * H / c.length]));
  const ar = []; r.P.forEach((p, i) => p.forEach(j => { const c = r.crit && r.crit[i] && r.crit[j] && Math.abs(r.ef[j] - r.es[i]) < 1e-7, [x1, y1] = xy[j], [x2, y2] = xy[i]; ar.push(`<path d="M${x1 + 32} ${y1}C${x1 + 62} ${y1} ${x2 - 62} ${y2} ${x2 - 34} ${y2}" fill="none" stroke="var(${c ? '--acc' : '--mute'})" stroke-width="${c ? 3.5 : 1.5}"/><circle cx="${x2 - 33}" cy="${y2}" r="4" fill="var(${c ? '--acc' : '--mute'})"/>`); }));
  return `<div class="scroll"><svg viewBox="0 0 ${W} ${H}" style="width:${W}px;height:${H}px" role="img" aria-label="Réseau des tâches">${ar.join('')}${xy.map(([x, y], i) => { const c = r.crit?.[i]; return `<rect x="${x - 32}" y="${y - 23}" width="64" height="46" rx="6" fill="var(${c ? '--acc' : '--trav'})"/><text x="${x}" y="${y - 2}" text-anchor="middle" style="fill:light-dark(#fff,#06262c);font-weight:700;font-size:17px">${esc(r.noms[i].slice(0, 6))}</text><text x="${x}" y="${y + 15}" text-anchor="middle" style="fill:light-dark(#fff,#06262c)">${sous(i)}</text>`; }).join('')}</svg></div>`;
}
const pas = (max, n) => { const b = max / n, p = 10 ** Math.floor(Math.log10(b)); return [1, 2, 5, 10].map(x => x * p).find(x => x >= b); };
function axeX(max, x, y, W) { const p = pas(max, Math.max(3, W / 90)); let o = ''; for (let t = 0; t <= max + 1e-9; t += p) o += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${y}" stroke="var(--line)"/><text class="m" x="${x(t)}" y="${y + 18}" text-anchor="middle">${f(t)}</text>`; return o; }
function courbe(W, H, pts, o) { // pts : séries [{p:[[x,y]], c, w, d}] ; o : bornes et repères
  const g = 52, x = v => g + (v - o.x0) / (o.x1 - o.x0) * (W - g - 14), y = v => H - 26 - (v - o.y0) / (o.y1 - o.y0) * (H - 44);
  return `<svg class="cb" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="${o.titre}">${(o.ty || []).map(v => `<line x1="${g}" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text class="m" x="${g - 7}" y="${y(v) + 5}" text-anchor="end">${(o.fy || f)(v)}</text>`).join('')}${(o.tx || []).map(v => `<text class="m" x="${x(v)}" y="${H - 5}" text-anchor="middle">${f(v)}</text>`).join('')}${pts.map(s => `<polyline points="${s.p.map(([a, b]) => x(a).toFixed(1) + ',' + y(b).toFixed(1)).join(' ')}" fill="none" stroke="var(${s.c})" stroke-width="${s.w || 2.5}" stroke-linejoin="round"/>`).join('')}${(o.pt || []).map(q => `<circle cx="${x(q.x)}" cy="${y(q.y)}" r="${q.r || 5}" fill="var(${q.c})"/>${q.t ? `<text x="${x(q.x)}" y="${y(q.y) - 12}" text-anchor="middle" style="font-weight:700">${q.t}</text>` : ''}`).join('')}${(o.h || []).map(h => `<line x1="${g}" x2="${W - 14}" y1="${y(h.v)}" y2="${y(h.v)}" stroke="var(${h.c})" stroke-width="2" stroke-dasharray="${h.d || '7 5'}"/><text x="${h.g ? g + 6 : W - 14}" y="${y(h.v) + (h.b ? 17 : -6)}" text-anchor="${h.g ? 'start' : 'end'}" style="fill:var(${h.c})">${h.t}</text>`).join('')}</svg>`;
}
const ticks = (a, b, n) => { const p = pas(b - a, n), o = []; for (let v = Math.ceil(a / p) * p; v <= b + 1e-9; v += p) o.push(+v.toFixed(9)); return o; };

// ===== Les six outils de cours =====
const T = {
equilibrage: {
  nom: 'Équilibrage', titre: 'Équilibrer une chaîne', sous: 'Répartir les tâches entre postes sans dépasser le takt time, par la méthode des poids de position.',
  form: () => `<div class="champs">${champ('equilibrage.dem', 'Demande par jour')}${champ('equilibrage.h', 'Heures ouvertes par jour')}</div>${table('equilibrage.t', [{ k: 'nom', t: 'Tâche', w: '24%' }, { k: 'pred', t: 'Antécédents' }, { k: 'd', t: 'Durée (s)', num: 1, w: '26%' }], 'Ajouter une tâche')}`,
  calc: s => s.dem > 0 && s.h > 0 ? Calc.equilibrage(s.t, s.h * 3600 / s.dem) : { err: 'La demande et les heures ouvertes doivent être positives.' },
  sortie: (r, s) => `<p class="verdict">${pl(r.postes.length, 'poste')}, ${pc(r.eff)} d’efficacité${r.postes.length === r.nmin ? ' : impossible de faire moins de postes' : `. Le minimum théorique est de ${r.nmin}`}</p>
  ${kpi([[f(r.C), 's', 'takt time'], [r.postes.length, '', 'postes ouverts', 1], [pc(1 - r.eff), '', 'perte d’équilibrage'], [f(Math.max(...r.postes.map(p => p.c))), 's', 'poste le plus chargé']])}
  <section><h3>Charge de chaque poste face au takt</h3><div class="barres">${r.postes.map((p, k) => `<div class="bl"><span>Poste ${k + 1}</span><div class="bb">${p.t.map(i => `<i class="tch" style="width:${r.d[i] / r.C * 100}%;background:var(--trav);color:light-dark(#fff,#06262c);border-right:2px solid var(--bg);text-align:center;font-style:normal;font-weight:700;font-size:15px;line-height:26px;overflow:hidden">${esc(r.noms[i])}</i>`).join('')}</div><b>${f(p.c)} s</b>${s.t[p.t[0]].lib ? `<small>${p.t.map(i => `${esc(r.noms[i])} ${esc(s.t[i].lib)}`).join(', ')}</small>` : ''}</div>`).join('')}</div></section>
  <div class="rang"><button class="pri" data-a="simuler">${relie('equilibrage') ? 'Appliquer cette répartition à la ligne' : 'Simuler cette chaîne'}</button></div>
  <section><h3>Réseau des antécédents</h3>${grapheTaches(r, i => f(r.d[i]) + ' s')}</section>
  ${calcul([`Takt = temps d’ouverture / demande = ${f(s.h * 3600)} / ${f(s.dem)} = <b>${f(r.C, 2)} s</b>.`, `Nombre minimal de postes = somme des durées / takt = ${f(r.somme)} / ${f(r.C, 2)} = ${f(r.somme / r.C, 2)}, arrondi au-dessus : <b>${r.nmin}</b>.`,
    `Poids de position = durée de la tâche + durées de toutes celles qui la suivent. Classement : ${r.poids.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).map(([p, i]) => `${esc(r.noms[i])} ${f(p)}`).join(', ')}.`,
    'On remplit chaque poste avec la tâche de plus grand poids dont les antécédents sont placés et qui tient dans le temps restant. Si aucune ne tient, on ouvre un poste.',
    `Efficacité = ${f(r.somme)} / (${r.postes.length} × ${f(r.C, 2)}) = <b>${pc(r.eff)}</b>.`])}`,
  exo: { gen: () => { const n = ri(6, 8), t = []; for (let i = 0; i < n; i++) t.push({ nom: String.fromCharCode(65 + i), pred: i === 0 ? '' : [...new Set([ri(Math.max(0, i - 3), i - 1), ri(Math.max(0, i - 3), i - 1)])].sort().map(x => String.fromCharCode(65 + x)).join(' '), d: ri(3, 12) * 5 }); return { dem: [360, 400, 450][ri(0, 2)], h: [7, 7.5, 8][ri(0, 2)], t }; },
    q: r => [['Takt time (s)', r.C, .1], ['Nombre minimal de postes', r.nmin, 0], ['Poids de position de A', r.poids[0], 0], ['Postes ouverts par la méthode', r.postes.length, 0]] }
},
ordonnancement: {
  nom: 'Ordonnancement', titre: 'Ordonnancer un atelier', sous: 'Tous les travaux passent sur les machines dans le même ordre. Comparez les règles et touchez une ligne pour voir son Gantt.',
  form: s => `<div><p class="mute" id="lm">Nombre de machines</p><div class="seg" role="group" aria-labelledby="lm">${[2, 3, 4, 5].map(m => `<button data-a="mach" data-i="${m}" aria-pressed="${s.m === m}">${m}</button>`).join('')}</div></div>${table('ordonnancement.t', [{ k: 'nom', t: 'Travail' }, ...Array.from({ length: s.m }, (_, i) => ({ k: 'p.' + i, t: 'M' + (i + 1), num: 1 })), { k: 'dl', t: 'Échéance', num: 1 }], 'Ajouter un travail')}<p class="mute">Une échéance à 0 veut dire que le travail n’a pas de date limite.</p>`,
  calc: s => { const r = Calc.ordonnancement(s.t, s.m); if (!r.err) { r.min = Math.min(...r.R.map(x => x.cmax)); r.v = r.R.find(x => x.id === s.choix) || r.R.find(x => x.cmax === r.min); } return r; },
  sortie: (r, s, W) => { const v = r.v, m = r.m, x = t => 34 + t / v.cmax * (W - 40), hh = 46, H = m * hh, cr = ['--trav', '--jaune', '--acc'];
    const nom = j => esc(s.t[j].nom), saisi = r.R.find(q => q.id === 'saisi'), exact = r.R.some(q => q.id === 'opt' || q.id === 'johnson');
    return `<p class="verdict">${exact ? 'L’optimum est de' : 'La meilleure règle donne'} ${f(r.min)} ${s.u || 'unités de temps'}${saisi.cmax > r.min ? `, soit ${f(saisi.cmax - r.min)} de moins que l’ordre saisi` : ''}</p>
    <section><h3>${v.nom} : ${v.ordre.map(nom).join(' → ')}</h3><svg viewBox="0 0 ${W} ${H + 24}" style="height:${H + 24}px" role="img" aria-label="Diagramme de Gantt">${axeX(v.cmax, x, H, W)}${Array.from({ length: m }, (_, k) => `<text x="0" y="${k * hh + 28}" style="font-weight:700">M${k + 1}</text>`).join('')}${v.ordre.map((j, n) => r.P[j].map((d, k) => d ? `<rect x="${x(v.deb[j][k])}" y="${k * hh + 5}" width="${Math.max(1, d / v.cmax * (W - 40) - 2)}" height="${hh - 10}" rx="3" fill="var(${cr[n % 3]})"/>${d / v.cmax * (W - 40) > 16 ? `<text x="${x(v.deb[j][k] + d / 2)}" y="${k * hh + 28}" text-anchor="middle" style="font-weight:700;fill:${n % 3 === 1 ? '#10262c' : 'light-dark(#fff,#06262c)'}">${nom(j).slice(0, 5)}</text>` : ''}` : '').join('')).join('')}</svg></section>
    <section><h3>Comparaison des règles</h3><div class="scroll"><table><thead><tr><th>Règle</th><th class="n">C<sub>max</sub></th><th class="n">Temps de séjour moyen</th><th class="n">Retard max</th></tr></thead><tbody>${r.R.map(q => `<tr data-choix="${q.id}" tabindex="0" class="${q === v ? 'on' : ''}"><td><b>${q.nom}</b><br><span class="mute">${q.note}</span></td><td class="n ${q.cmax === r.min ? 'ok' : ''}">${f(q.cmax)}</td><td class="n">${f(q.flux)}</td><td class="n">${f(q.tmax)}${q.nret ? `<br><span class="mute">${pl(q.nret, 'travail').replace('travails', 'travaux')}</span>` : ''}</td></tr>`).join('')}</tbody></table></div></section>
    ${calcul(r.johnson ? [...(r.johnson.trois ? ['M2 est dominée : on se ramène à deux machines fictives, M1 + M2 et M2 + M3.'] : []), 'Johnson : on cherche la plus petite durée restante. Sur la première machine, le travail se place au plus tôt. Sur la seconde, au plus tard.', ...r.johnson.etapes.map(e => `Minimum ${f(e.v)} : ${nom(e.j)} sur la ${e.k ? 'seconde' : 'première'} machine, on le place ${e.k ? 'à la fin' : 'au début'}.`), `Séquence : <b>${r.R[0].ordre.map(nom).join(' → ')}</b>, C<sub>max</sub> = <b>${f(r.R[0].cmax)}</b>.`]
      : ['Chaque opération démarre à la plus tardive de deux dates : la libération de la machine et la fin de l’opération précédente du travail.', `CDS : on construit ${m - 1} problèmes à deux machines fictives, on applique Johnson à chacun et on garde le meilleur. Ici C<sub>max</sub> = <b>${f(r.R.find(q => q.id === 'cds').cmax)}</b>.`, `NEH : on trie les travaux par durée totale décroissante (${r.P.map((p, j) => [p.reduce((a, b) => a + b, 0), j]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([t, j]) => `${nom(j)} ${f(t)}`).join(', ')}), puis on insère chacun à la position qui donne le plus petit C<sub>max</sub>. Résultat : <b>${f(r.R.find(q => q.id === 'neh').cmax)}</b>.`, exact ? 'L’optimum est prouvé par séparation et évaluation, possible jusqu’à 9 travaux.' : 'Au-delà de 9 travaux, l’optimum n’est pas calculé : ces valeurs sont des heuristiques.'])}`; },
  exo: { gen: () => ({ m: 2, choix: 'saisi', t: Array.from({ length: ri(5, 6) }, (_, i) => ({ nom: String.fromCharCode(65 + i), p: [ri(1, 12), ri(1, 12), 5, 5, 5], dl: 0 })) }),
    q: r => [['Cmax en suivant l’ordre saisi', r.R.find(x => x.id === 'saisi').cmax, 0], ['Cmax optimal (Johnson)', r.R[0].cmax, 0]] }
},
stocks: {
  nom: 'Stocks', titre: 'Dimensionner un stock', sous: 'Quantité économique de Wilson, remises par quantité, stock de sécurité et point de commande.',
  form: () => `<div class="champs">${champ('stocks.D', 'Demande annuelle')}${champ('stocks.jours', 'Jours ouvrés par an')}${champ('stocks.S', 'Coût d’une commande (€)')}${champ('stocks.taux', 'Taux de possession (%/an)')}${champ('stocks.L', 'Délai (jours)')}${champ('stocks.sig', 'Écart type par jour')}${champ('stocks.serv', 'Taux de service (%)')}</div>${table('stocks.tranches', [{ k: 'q', t: 'À partir de (pièces)', num: 1 }, { k: 'p', t: 'Prix unitaire (€)', num: 1 }], 'Ajouter une remise')}`,
  calc: s => Calc.stocks(s),
  sortie: (r, s, W) => {
    const Q = r.Q, x1 = Math.max(Q * 2.6, ...r.tr.map(t => t.q * 1.15)), x0 = Math.max(1, Math.min(Q, ...r.tr.map(t => t.Qw)) * .3), pts = [], ruptures = r.tr.slice(1).map(t => t.q);
    let seg = []; const segs = [seg]; for (let i = 0; i <= 160; i++) { const q = x0 + (x1 - x0) * i / 160; if (ruptures.some(b => q >= b && x0 + (x1 - x0) * (i - 1) / 160 < b)) segs.push(seg = []); seg.push([q, r.cout(q)]); }
    const ys = segs.flat().map(p => p[1]), mn = Math.min(...ys, r.CT), mxx = Math.min(Math.max(...ys), mn * 1.12 + 1); segs.forEach(g => g.forEach(p => p[1] = Math.min(p[1], mxx)));
    const al = Calc.alea(7), J = Math.min(260, Math.ceil(r.T * 4 + s.L)), ev = []; let st = r.ss + Q, att = [], rupt = 0; ev.push([0, st]); while (att.length < 60 && st + att.length * Q <= r.rop) att.push(Math.max(1, Math.round((att.length + 1) * r.T))); // commandes déjà en route
    for (let j = 1; j <= J && J > 1; j++) { while (att.length && att[0] <= j) { att.shift(); ev.push([j, st]); st += Q; ev.push([j, st]); } const g = Math.sqrt(-2 * Math.log(1 - al())) * Math.cos(6.2832 * al()); st -= Math.max(0, r.dj + s.sig * g); if (st < 0) rupt++; ev.push([j, st]); for (let gd = 0; gd < 50 && st + att.length * Q <= r.rop; gd++) att.push(j + Math.max(1, Math.round(s.L))); }
    const y0 = Math.min(0, ...ev.map(e => e[1])), y1 = Math.max(...ev.map(e => e[1])) * 1.08;
    return `<p class="verdict">Commander ${f(Q, 0)} pièces dès que le stock, commandes en cours comprises, descend à ${f(r.rop, 0)}</p>
    ${kpi([[f(Q, 0), '', 'quantité à commander', 1], [f(r.rop, 0), '', 'point de commande', 1], [f(r.ss, 0), '', 'stock de sécurité'], [f(r.N), '', 'commandes par an', 0, `une tous les ${f(r.T)} jours ouvrés`], [f(r.CT / 1000, 0), 'k€', 'coût annuel, achats compris', 0, 'hors stock de sécurité']])}
    <section><h3>Coût annuel selon la quantité (€)</h3>${courbe(W, 230, segs.map(p => ({ p, c: '--trav', w: 3 })), { titre: 'Coût annuel selon la quantité', x0, x1, y0: mn - (mxx - mn) * .12, y1: mxx, ty: ticks(mn, mxx, 4), fy: v => f(v / 1000, 1) + ' k', tx: ticks(x0, x1 * .97, Math.max(3, W / 110)), pt: [{ x: Q, y: r.CT, c: '--acc', r: 7, t: f(Q, 0) }] })}</section>
    <section><h3>Le stock jour après jour, avec une demande aléatoire</h3>${courbe(W, 230, [{ p: ev, c: '--trav' }], { titre: 'Évolution du stock', x0: 0, x1: J, y0, y1, ty: ticks(y0, y1, 4), fy: v => f(v, 0), tx: ticks(0, J * .97, Math.max(3, W / 110)), h: [...(r.rop <= y1 ? [{ v: r.rop, c: '--acc', t: 'point de commande' }] : []), ...(r.ss > 0 ? [{ v: r.ss, c: '--mute', t: 'stock de sécurité', b: 1, g: 1 }] : [])] })}<p class="mute">${rupt ? `Sur ce tirage de ${J} jours, le stock passe sous zéro ${pl(rupt, 'jour')}.` : `Aucune rupture sur ce tirage de ${J} jours.`}</p></section>
    ${calcul([...r.tr.map(t => `${r.tr.length > 1 ? `Au prix de ${f(t.p, 2)} € : ` : ''}Q* = √(2DS / H) = √(2 × ${f(s.D)} × ${f(s.S)} / ${f(t.H, 3)}) = <b>${f(t.Qw, 0)}</b>. ${t.Q === null ? `Ce volume donne droit à un prix plus bas, on écarte cette tranche.` : t.Q > t.Qw + 1e-6 ? `C’est sous le seuil, on prend donc ${f(t.Q, 0)}. Coût total : ${f(t.CT, 0)} €.` : `Coût total : ${f(t.CT, 0)} €.`}`),
      `Le coût total ajoute achats (D × p), commandes (D/Q × S = ${f(r.cCmd, 0)} €) et possession (Q/2 × H = ${f(r.cPos, 0)} €).`, `Stock de sécurité = z × σ × √L = ${f(r.z, 3)} × ${f(s.sig)} × √${f(s.L)} = <b>${f(r.ss)}</b>. Il coûte ${f(r.cSS, 0)} € de plus par an.`, `Point de commande = demande pendant le délai + sécurité = ${f(r.dj)} × ${f(s.L)} + ${f(r.ss)} = <b>${f(r.rop)}</b>.`])}`; },
  exo: { gen: () => ({ D: ri(4, 40) * 500, S: ri(4, 20) * 10, taux: ri(3, 6) * 5, L: [4, 9, 16][ri(0, 2)], sig: ri(2, 12) * 2, serv: [90, 95, 97.5, 99][ri(0, 3)], jours: 250, tranches: [{ q: 0, p: ri(4, 40) }] }),
    q: r => [['Quantité économique', r.Q, r.Q * .01], ['Stock de sécurité', r.ss, Math.max(1, r.ss * .02)], ['Point de commande', r.rop, Math.max(1.5, r.rop * .02)]] }
},
pert: {
  nom: 'PERT', titre: 'Planifier un projet', sous: 'Chemin critique, marges et probabilité de tenir une date, à partir de trois estimations par tâche.',
  form: () => `<div class="champs">${champ('pert.X', 'Date visée (jours)')}</div>${table('pert.t', [{ k: 'nom', t: 'Tâche', w: '19%' }, { k: 'pred', t: 'Antéc.' }, { k: 'a', t: 'Opt.', num: 1, w: '17%' }, { k: 'm', t: 'Prob.', num: 1, w: '17%' }, { k: 'b', t: 'Pess.', num: 1, w: '17%' }], 'Ajouter une tâche')}<p class="mute">Durées optimiste, probable et pessimiste, en jours. Mettez trois fois la même valeur pour une durée certaine.</p>`,
  calc: s => { const r = Calc.pert(s.t); if (!r.err) r.pX = r.sigma > 1e-9 ? Calc.phi((s.X - r.T) / r.sigma) : s.X >= r.T - 1e-9 ? 1 : 0; return r; },
  sortie: (r, s, W) => { const g = 44, x = t => g + t / r.T * (W - g - 8), h = 30, H = r.d.length * h;
    return `<p class="verdict">${f(r.T)} jours, ${s.X >= 0 ? `et ${pc(r.pX, 0)} de chances de finir en ${f(s.X)} jours` : 'par le chemin critique'}</p>
    ${kpi([[f(r.T), 'j', 'durée attendue', 1], [f(r.sigma, 2), 'j', 'écart type'], [f(r.T + Calc.zInv(.95) * r.sigma), 'j', 'date sûre à 95 %']])}
    <section><h3>Chemin critique : ${r.chemin.map(i => esc(r.noms[i])).join(' → ')}</h3>${grapheTaches(r, i => f(r.d[i]) + ' j')}</section>
    <section><h3>Calendrier au plus tôt, avec les marges</h3><svg viewBox="0 0 ${W} ${H + 24}" style="height:${H + 24}px" role="img" aria-label="Gantt du projet">${axeX(r.T, x, H, W)}${r.ordre.map((i, k) => `<text x="0" y="${k * h + 20}" style="font-weight:700">${esc(r.noms[i].slice(0, 5))}</text><rect x="${x(r.es[i])}" y="${k * h + 4}" width="${Math.max(2, x(r.ef[i]) - x(r.es[i]))}" height="${h - 9}" rx="3" fill="var(${r.crit[i] ? '--acc' : '--trav'})"/>${r.mt[i] ? `<rect x="${x(r.ef[i])}" y="${k * h + 10}" width="${x(r.lf[i]) - x(r.ef[i])}" height="${h - 21}" fill="var(--jaune)"/>` : ''}`).join('')}</svg><p class="cle"><span><i style="background:var(--acc)"></i>critique</span><span><i style="background:var(--trav)"></i>non critique</span><span><i style="background:var(--jaune)"></i>marge totale</span></p></section>
    <section><h3>Dates et marges (jours)</h3><div class="scroll"><table><thead><tr><th>Tâche</th><th class="n">Durée</th><th class="n">Début tôt</th><th class="n">Fin tôt</th><th class="n">Début tard</th><th class="n">Fin tard</th><th class="n">Marge totale</th><th class="n">Marge libre</th></tr></thead><tbody>${r.d.map((d, i) => `<tr class="${r.crit[i] ? 'crit' : ''}"><td>${esc(r.noms[i])}</td>${[d, r.es[i], r.ef[i], r.ls[i], r.lf[i], r.mt[i], r.ml[i]].map(v => `<td class="n">${f(v, 2)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
    ${calcul(['Durée attendue = (optimiste + 4 × probable + pessimiste) / 6. Variance = ((pessimiste − optimiste) / 6)².', 'Au plus tôt : une tâche commence quand son dernier antécédent finit. Au plus tard : elle finit avant le premier départ au plus tard de ses successeurs.', 'Marge totale = début au plus tard − début au plus tôt. Une marge nulle désigne une tâche critique.', `Variance du chemin critique : ${r.chemin.map(i => f(r.v[i], 2)).join(' + ')} = ${f(r.sigma ** 2, 2)}, donc σ = <b>${f(r.sigma, 2)}</b>.`, ...(s.X >= 0 && r.sigma > 0 ? [`z = (${f(s.X)} − ${f(r.T, 2)}) / ${f(r.sigma, 2)} = ${f((s.X - r.T) / r.sigma, 2)}, d’où P = <b>${pc(r.pX)}</b>.`] : []), 'Cette probabilité ne regarde qu’un seul chemin : si d’autres sont presque critiques, elle est trop optimiste.'])}`; },
  exo: { gen: () => { const n = ri(6, 8), t = []; for (let i = 0; i < n; i++) { const m = ri(3, 9), e = ri(0, 2); t.push({ nom: String.fromCharCode(65 + i), pred: i < 2 ? '' : [...new Set([ri(Math.max(0, i - 3), i - 1), ri(Math.max(0, i - 3), i - 1)])].sort().map(x => String.fromCharCode(65 + x)).join(' '), a: m - e, m, b: m + e }); } const r = Calc.pert(t); return { X: Math.ceil(r.T + r.sigma), t }; },
    q: (r, s) => { const i = Math.max(0, r.mt.findIndex(m => m > 0)); return [['Durée du projet (j)', r.T, .05], [`Marge totale de ${esc(r.noms[i])} (j)`, r.mt[i], .05], ['Écart type du chemin critique (j)', r.sigma, .03]]; } }
},
qualite: {
  nom: 'Qualité', titre: 'Surveiller un procédé', sous: 'Cartes de contrôle moyenne et étendue, puis capabilité face aux tolérances.',
  form: s => `<div class="champs">${champ('qualite.li', 'Tolérance inférieure')}${champ('qualite.ls', 'Tolérance supérieure')}</div><label>Mesures : un échantillon par ligne, valeurs séparées par des espaces<textarea id="qualite-txt" data-k="qualite.txt" rows="11" inputmode="text" autocomplete="off" spellcheck="false">${esc(s.txt)}</textarea></label>`,
  calc: s => Calc.spc(s.txt, s.li, s.ls),
  sortie: (r, s, W) => { const dec = 3, F = v => f2(v, dec), al = c => new Set(r.al.filter(a => a.c === c).map(a => a.i));
    const carte = (V, m, l, c, t) => { const lo = Math.min(...V, l[0]), hi = Math.max(...V, l[1]), e = (hi - lo) * .16, bad = al(c); return courbe(W, 210, [{ p: V.map((v, i) => [i + 1, v]), c: '--trav' }], { titre: t, x0: .6, x1: V.length + .4, y0: lo - e, y1: hi + e, tx: V.map((_, i) => i + 1).filter(i => V.length < 16 || i % 5 === 0), h: [{ v: l[1], c: '--acc', t: 'LSC ' + F(l[1]) }, { v: m, c: '--mute', t: F(m), d: '0', g: 1 }, { v: l[0], c: '--acc', t: 'LIC ' + F(l[0]), b: 1 }], pt: V.map((v, i) => ({ x: i + 1, y: v, c: bad.has(i) ? '--acc' : '--trav', r: bad.has(i) ? 8 : 5 })) }); };
    return `<p class="verdict">${r.al.length ? 'Procédé hors contrôle : chercher la cause avant de juger la capabilité' : r.cpk >= 1.33 ? 'Procédé stable et capable' : r.cp >= 1.33 ? 'Procédé stable mais décentré : il faut le recentrer' : 'Procédé stable mais trop dispersé pour ces tolérances'}</p>
    ${kpi([[f2(r.cp, 2), '', 'Cp, dispersion seule'], [f2(r.cpk, 2), '', 'Cpk, avec le centrage', 1, 'cible courante : 1,33'], [r.ppm < 1 ? '< 1' : f(r.ppm, 0), 'ppm', 'hors tolérance estimés']])}
    ${r.al.length ? `<ul style="margin:0;padding-left:20px">${r.al.map(a => `<li class="ko">${a.t}</li>`).join('')}</ul>` : ''}
    <section><h3>Carte des moyennes</h3>${carte(r.X, r.mx, r.lx, 'X', 'Carte des moyennes')}</section><section><h3>Carte des étendues</h3>${carte(r.R, r.mr, r.lr, 'R', 'Carte des étendues')}</section>
    ${calcul([`${r.X.length} échantillons de ${r.n} mesures. Moyenne générale ${F(r.mx)}, étendue moyenne ${f(r.mr, 4)}.`, `Pour n = ${r.n} : A2 = ${f(r.A2, 3)}, D3 = ${f(r.D3, 3)}, D4 = ${f(r.D4, 3)}, d2 = ${f(r.d2, 3)}.`, `Moyennes : ${F(r.mx)} ± ${f(r.A2, 3)} × ${f(r.mr, 4)}, soit <b>[${F(r.lx[0])} ; ${F(r.lx[1])}]</b>.`, `Étendues : <b>[${F(r.lr[0])} ; ${F(r.lr[1])}]</b>.`, `σ estimé = R̄ / d2 = ${f(r.sg, 4)}. Cp = (${f(s.ls, 4)} − ${f(s.li, 4)}) / 6σ = <b>${f2(r.cp, 2)}</b>.`, `Cpk = plus petite distance entre la moyenne et une tolérance, divisée par 3σ = <b>${f2(r.cpk, 2)}</b>.`, 'Les ppm supposent une distribution normale et un procédé stable.'])}`; },
  exo: { gen: () => { const c = ri(20, 60), sg = .02, dx = (Math.random() - .5) * .04, n = ri(3, 5), g = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73 * sg; return { li: +(c - .1).toFixed(2), ls: +(c + .1).toFixed(2), txt: Array.from({ length: 6 }, () => Array.from({ length: n }, () => (c + dx + g()).toFixed(2).replace('.', ',')).join(' ')).join('\n') }; },
    q: r => [['Limite supérieure des moyennes', r.lx[1], .003], ['Cp', r.cp, .03], ['Cpk', r.cpk, .03]] }
},
trs: {
  nom: 'TRS', titre: 'Mesurer une machine', sous: 'Taux de rendement synthétique selon la norme NF E 60-182, avec l’endroit où le temps se perd.',
  form: () => `<div class="champs">${champ('trs.to', 'Temps d’ouverture (min)')}${champ('trs.ap', 'Arrêts planifiés (min)')}${champ('trs.ar', 'Pannes et réglages (min)')}${champ('trs.tc', 'Cycle de référence (s)')}${champ('trs.nt', 'Pièces produites')}${champ('trs.nr', 'dont rebuts')}</div>`,
  calc: s => Calc.trs(s),
  sortie: (r, s) => { const pert = [['pannes et réglages', r.tR - r.tF, ''], ['ralentissements et micro-arrêts', r.tF - r.tN, ''], ['rebuts', r.tN - r.tU, '']].sort((a, b) => b[1] - a[1]);
    return `<p class="verdict">${pc(r.trs)} de TRS : la plus grosse perte vient des ${pert[0][0]}, ${f(pert[0][1], 0)} min</p>
    ${kpi([[pc(r.trs), '', 'TRS', 1], [pc(r.Do), '', 'disponibilité'], [pc(r.Tp), '', 'performance'], [pc(r.Tq), '', 'qualité'], [pc(r.trg), '', 'TRG, sur l’ouverture']])}
    <section><h3>Où passe le temps (min)</h3><div class="barres">${[['Ouverture', r.tO, 'arrêts planifiés', 0], ['Requis', r.tR, '', s.ap], ['Fonction.', r.tF, '', s.ar], ['Net', r.tN], ['Utile', r.tU]].map(([n, v], i) => `<div class="bl"><span>${n}</span><div class="bb"><i style="width:${v / r.tO * 100}%;background:var(${i === 4 ? '--acc' : '--trav'})"></i></div><b>${f(v, 0)}</b></div>`).join('')}</div></section>
    ${calcul([`Temps requis = ${f(s.to)} − ${f(s.ap)} = ${f(r.tR)} min. Fonctionnement = ${f(r.tR)} − ${f(s.ar)} = ${f(r.tF)} min.`, `Disponibilité = ${f(r.tF)} / ${f(r.tR)} = <b>${pc(r.Do)}</b>.`, `Temps net = ${f(s.nt)} × ${f(s.tc)} / 60 = ${f(r.tN)} min. Performance = ${f(r.tN)} / ${f(r.tF)} = <b>${pc(r.Tp)}</b>.`, `Qualité = (${f(s.nt)} − ${f(s.nr)}) / ${f(s.nt)} = <b>${pc(r.Tq)}</b>.`, `TRS = ${pc(r.Do)} × ${pc(r.Tp)} × ${pc(r.Tq)} = <b>${pc(r.trs)}</b>, ou temps utile / temps requis.`])}`; },
  exo: { gen: () => { const to = [480, 450, 420][ri(0, 2)], ap = ri(2, 8) * 5, ar = ri(4, 14) * 5, tc = [30, 40, 45, 60][ri(0, 3)], nt = Math.floor((to - ap - ar) * 60 / tc * (.8 + Math.random() * .17)); return { to, ap, ar, tc, nt, nr: ri(3, 25) }; },
    q: r => [['Disponibilité (%)', r.Do * 100, .15], ['Performance (%)', r.Tp * 100, .15], ['Qualité (%)', r.Tq * 100, .15], ['TRS (%)', r.trs * 100, .2]] }
}
};

// ===== Outils ajoutés dans la version enrichie =====
const choixSel = (k, lab, L) => `<label>${lab}<select id="${k.replace(/\./g, '-')}" data-k="${k}">${L.map(([v, t]) => `<option value="${v}"${lien(S, k) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const zone = (k, lab, n) => `<label>${lab}<textarea id="${k.replace(/\./g, '-')}" data-k="${k}" rows="${n}" autocomplete="off" spellcheck="false">${esc(lien(S, k))}</textarea></label>`;
const sgn = (v, x, premier) => v ? `${v < 0 ? '− ' : premier ? '' : '+ '}${Math.abs(v) === 1 ? '' : f(Math.abs(v), 3) + ' '}${x} ` : '';
Object.assign(T, {
previsions: {
  nom: 'Prévisions', titre: 'Prévoir la demande', sous: 'Cinq méthodes comparées sur le même historique. Chaque prévision n’utilise que les valeurs déjà connues à sa date.',
  form: () => `${zone('previsions.txt', 'Historique : valeurs dans l’ordre, séparées par des espaces', 4)}<div class="champs">${champ('previsions.n', 'Moyenne mobile (périodes)')}${champ('previsions.alpha', 'Alpha, niveau')}${champ('previsions.beta', 'Bêta, tendance')}${champ('previsions.s', 'Périodes par saison')}${champ('previsions.h', 'Horizon à prévoir')}</div><p class="mute">Saison : 4 pour des trimestres, 12 pour des mois, 1 s’il n’y en a pas. Il faut au moins deux saisons complètes et deux valeurs.</p>`,
  calc: s => { const r = Calc.previsions(s); if (!r.err) r.v = r.R.find(x => x.id === s.choix) || r.best; return r; },
  sortie: (r, s, W) => { const v = r.v, N = r.y.length, tous = [...r.y, ...v.fit.map(p => p[1]), ...v.fut.map(p => p[1])], lo = Math.min(...tous), hi = Math.max(...tous), e = (hi - lo || 1) * .14, tx = ticks(1, N + s.h, Math.max(3, W / 80));
    return `<p class="verdict">Prochaine période : ${f(v.fut[0][1])}${v === r.best ? `, par la méthode qui se trompe le moins` : ''}</p>
    ${kpi([[f(v.fut[0][1]), '', 'prévision suivante', 1], [f(v.dam), '', 'écart absolu moyen'], [isFinite(v.mape) ? pc(v.mape) : '–', '', 'erreur relative moyenne'], [(v.biais > 0 ? '+' : '') + f(v.biais), '', 'biais', 0, v.biais > 0 ? 'prévoit trop bas en moyenne' : v.biais < 0 ? 'prévoit trop haut en moyenne' : '']])}
    <section><h3>${v.nom}</h3>${courbe(W, 250, [{ p: r.y.map((y, i) => [i + 1, y]), c: '--trav', w: 3 }, { p: [...v.fit, ...v.fut], c: '--acc', w: 2.5 }], { titre: 'Demande et prévisions', x0: 1, x1: N + Math.round(s.h), y0: lo - e, y1: hi + e, ty: ticks(lo - e, hi + e, 4), tx, pt: v.fut.map(p => ({ x: p[0], y: p[1], c: '--acc' })) })}<p class="cle"><span><i style="background:var(--trav)"></i>demande réelle</span><span><i style="background:var(--acc)"></i>prévision, les points sont le futur</span></p></section>
    <section><h3>Comparer les méthodes</h3><div class="scroll"><table><thead><tr><th>Méthode</th><th class="n">Écart absolu moyen</th><th class="n">Erreur relative</th><th class="n">Prochaine</th></tr></thead><tbody>${r.R.map(q => `<tr data-choix="${q.id}" tabindex="0" class="${q === v ? 'on' : ''}"><td><b>${q.nom}</b></td><td class="n ${q === r.best ? 'ok' : ''}">${f(q.dam, 2)}</td><td class="n">${isFinite(q.mape) ? pc(q.mape) : '–'}</td><td class="n">${f(q.fut[0][1])}</td></tr>`).join('')}</tbody></table></div><p class="mute">Erreurs mesurées sur les périodes ${r.deb + 1} à ${N}, les mêmes pour toutes. Touchez une méthode pour la voir.</p></section>
    ${calcul([`Moyenne mobile : (${r.y.slice(-r.q.n).map(x => f(x)).join(' + ')}) / ${r.q.n} = <b>${f(r.R[0].fut[0][1], 2)}</b>.`, `Lissage exponentiel : F(t+1) = α × D(t) + (1 − α) × F(t), avec α = ${f(s.alpha, 2)} et F(1) = D(1) = ${f(r.y[0])}. Prochaine valeur : <b>${f(r.R[1].fut[0][1], 2)}</b>.`, `Holt : le niveau et la tendance sont lissés séparément, avec α = ${f(s.alpha, 2)} et β = ${f(s.beta, 2)}. Le départ est D(2) pour le niveau et D(2) − D(1) pour la tendance.`, `Droite des moindres carrés : D(t) = ${f(r.d.o, 2)} ${r.d.p < 0 ? '−' : '+'} ${f(Math.abs(r.d.p), 3)} × t.`, ...(r.sais ? [`Coefficients saisonniers (demande / tendance) : ${r.sais.c.map((c, i) => `${i + 1} : ${f(c, 3)}`).join(', ')}. On multiplie la droite par le coefficient de la période.`] : ['Pas de saison calculée : série trop courte, valeur nulle ou saison de 1 période.']), 'Écart absolu moyen = moyenne des |réel − prévu|. Le biais garde le signe : loin de zéro, la méthode se trompe toujours du même côté.'])}`; },
  exo: { gen: () => { const b = ri(8, 20) * 10, p = ri(-4, 8); return { txt: Array.from({ length: 8 }, (_, i) => b + p * i + ri(-12, 12)).join(' '), n: ri(2, 4), alpha: ri(1, 5) / 10, beta: .2, s: 1, h: 1, choix: 'les' }; },
    q: r => [['Moyenne mobile, période 9', r.R[0].fut[0][1], .1], ['Lissage exponentiel, période 9 (départ F1 = D1)', r.R[1].fut[0][1], .15], ['Pente de la droite de tendance', r.d.p, .03]] }
},
mrp: {
  nom: 'MRP', titre: 'Calculer les besoins nets', sous: 'Du programme directeur aux ordres à lancer, niveau par niveau dans la nomenclature.',
  form: () => `<div class="champs">${champ('mrp.sem', 'Horizon (semaines)')}</div><div><h3>Articles</h3><div class="large">${table('mrp.art', [{ k: 'nom', t: 'Article' }, { k: 'comp', t: 'Contient', w: '36%' }, { k: 'delai', t: 'Délai', num: 1 }, { k: 'stock', t: 'Stock', num: 1 }, { k: 'secu', t: 'Sécu.', num: 1 }, { k: 'lot', t: 'Lot', num: 1 }], 'Ajouter un article')}</div><p class="mute" style="margin-top:8px">« B:2 C:1 » veut dire deux B et un C par unité. Lot à 0 : on commande juste le besoin. Sinon, un multiple du lot.</p></div><div><h3>Programme directeur</h3>${table('mrp.pdp', [{ k: 'nom', t: 'Article', w: '22%' }, { k: 'q', t: 'Quantités, semaine 1, 2, 3…' }], 'Ajouter une demande')}</div>`,
  calc: s => Calc.mrp(s),
  sortie: (r, s) => { const tot = r.R.reduce((a, x) => a + x.lan.filter(v => v).length, 0), lig = (n, v, c) => `<tr class="${c || ''}"><td>${n}</td>${v.map(x => `<td class="n">${x ? f(x, 2) : '<span class="mute">·</span>'}</td>`).join('')}</tr>`;
    return `<p class="verdict">${r.al.length ? `${pl(r.al.length, 'ordre')} à lancer avant la semaine 1 : le programme ne peut pas être tenu tel quel` : `${pl(tot, 'ordre')} à lancer, tous dans les délais`}</p>
    ${r.al.length ? `<ul style="margin:0;padding-left:20px">${r.al.map(a => `<li class="ko">${esc(r.noms[a.i])} : ${f(a.q, 2)} pour la semaine ${a.t + 1}, ${pl(a.retard, 'semaine')} de retard</li>`).join('')}</ul>` : ''}
    <section><h3>Ordres à lancer</h3><div class="scroll"><table class="mrp"><thead><tr><th>Article</th>${Array.from({ length: r.H }, (_, t) => `<th class="n">S${t + 1}</th>`).join('')}</tr></thead><tbody>${r.R.map(x => lig(`<b>${esc(x.nom)}</b>`, x.lan)).join('')}</tbody></table></div></section>
    ${volet('articles', 'Détail article par article', r.R.map(x => `<section><h3>${esc(x.nom)}, niveau ${x.niv}</h3><div class="scroll"><table class="mrp"><thead><tr><th>Délai ${f(x.a.delai)} sem.</th>${Array.from({ length: r.H }, (_, t) => `<th class="n">S${t + 1}</th>`).join('')}</tr></thead><tbody>${lig('Besoin brut', x.brut)}${lig('Besoin net', x.net)}${lig('Réception', x.rec)}${lig('Stock final', x.st)}${lig('<b>Lancement</b>', x.lan, 'on')}</tbody></table></div></section>`).join(''), !!S.exo.mrp)}
    ${calcul(['On traite les articles du niveau 0 vers le bas, chacun à son niveau le plus bas dans la nomenclature. Ainsi, tous ses besoins sont connus avant son calcul.', 'Besoin brut = programme directeur + somme des (lancements du parent × quantité par parent), dans la semaine de lancement du parent.', 'Besoin net = besoin brut + stock de sécurité − stock de la semaine précédente, s’il est positif.', 'Réception = besoin net arrondi au multiple du lot. Lancement = réception avancée du délai.', 'Un lancement qui tomberait avant la semaine 1 est mis en semaine 1 et signalé en retard.'])}`; },
  exo: { gen: () => { const d = ri(1, 2), q = ri(2, 4), D = Array(8).fill(0); D[5] = ri(4, 12) * 10; D[6] = ri(2, 10) * 10; D[7] = ri(2, 10) * 10; return { sem: 8, art: [{ nom: 'A', comp: 'B:' + q, delai: d, stock: ri(1, 3) * 10, secu: 0, lot: 0 }, { nom: 'B', comp: '', delai: ri(1, 2), stock: ri(2, 8) * 10, secu: ri(0, 2) * 10, lot: [50, 100][ri(0, 1)] }], pdp: [{ nom: 'A', q: D.join(' ') }] }; },
    q: r => { const [a, b] = r.R, p = b.lan.findIndex(v => v); return [['Premier lancement de A, quantité', a.lan.find(v => v) || 0, 0], ['Besoin brut total de B', b.brut.reduce((x, y) => x + y, 0), 0], ['Premier lancement de B, semaine', p + 1, 0], ['Total de B à lancer', b.lan.reduce((x, y) => x + y, 0), 0]]; } }
},
attente: {
  nom: 'Files d’attente', titre: 'Dimensionner un guichet', sous: 'Modèle M/M/c : combien de serveurs pour tenir l’attente, et combien pour payer le moins.',
  form: () => `<div class="champs">${champ('attente.lam', 'Arrivées par heure')}${champ('attente.mu', 'Clients servis par heure et par serveur')}${champ('attente.c', 'Nombre de serveurs')}${champ('attente.cs', 'Coût d’un serveur (€/h)')}${champ('attente.ca', 'Coût d’un client présent (€/h)')}</div><p class="mute">Vaut aussi pour un magasin d’outillage, un quai de chargement ou une équipe de maintenance.</p>`,
  calc: s => Calc.file(s),
  sortie: (r, s) => { const v = r.v, i0 = r.opt.indexOf(r.best), L = r.opt.slice(0, Math.max(5, Math.min(i0 + 3, 8))), mw = Math.max(...L.map(x => x.wq)), mc = Math.max(...L.map(x => x.ct));
    return `<p class="verdict">${v ? `${f(v.wq * 60)} min d’attente en moyenne avec ${pl(r.c, 'serveur')}` : `La file grandit sans fin : il faut au moins ${pl(r.cmin, 'serveur')}`}${r.best.c !== r.c ? `. Le moins cher est d’en mettre ${r.best.c}` : ', et c’est le choix le moins cher'}</p>
    ${v ? kpi([[f(v.wq * 60, 2), 'min', 'attente dans la file', 1], [pc(v.r), '', 'occupation des serveurs'], [f(v.lq, 2), '', 'clients dans la file'], [pc(v.pa), '', 'risque de devoir attendre'], [f(v.ct), '€/h', 'coût total']]) : kpi([[pc(r.rho), '', 'charge des serveurs', 1, 'doit rester sous 100 %']])}
    <section><h3>Attente selon le nombre de serveurs</h3><div class="barres">${L.map(x => `<div class="bl"><span>${pl(x.c, 'serveur')}</span><div class="bb"><i style="width:${x.wq / mw * 100}%;background:var(${x.c === r.c ? '--acc' : '--trav'})"></i></div><b>${f(x.wq * 60)} min</b></div>`).join('')}</div></section>
    <section><h3>Coût par heure, serveurs et clients présents</h3><div class="barres">${L.map(x => `<div class="bl"><span>${pl(x.c, 'serveur')}</span><div class="bb"><i style="width:${x.c * s.cs / mc * 100}%;background:var(--trav)"></i><i style="width:${x.l * s.ca / mc * 100}%;background:var(--jaune)"></i></div><b${x === r.best ? ' class="ok"' : ''}>${f(x.ct, 0)} €</b></div>`).join('')}</div><p class="cle" style="margin-top:12px"><span><i style="background:var(--trav)"></i>serveurs</span><span><i style="background:var(--jaune)"></i>clients présents</span></p></section>
    ${calcul(v ? [`Charge a = λ / μ = ${f(s.lam, 2)} / ${f(s.mu, 2)} = ${f(v.a, 3)}. Occupation ρ = a / c = <b>${pc(v.r)}</b>.`, `Probabilité que le système soit vide : P0 = 1 / [Σ aᵏ/k! (k de 0 à c − 1) + aᶜ / (c! (1 − ρ))] = <b>${f(v.p0, 4)}</b>.`, `Risque d’attendre (Erlang C) = aᶜ / (c! (1 − ρ)) × P0 = <b>${f(v.pa, 4)}</b>.`, `Lq = ${f(v.pa, 4)} × ρ / (1 − ρ) = <b>${f(v.lq, 3)}</b> clients.`, `Loi de Little : Wq = Lq / λ = ${f(v.lq, 3)} / ${f(s.lam, 2)} h = <b>${f(v.wq * 60, 2)} min</b>. Temps total W = Wq + 1/μ = ${f(v.w * 60, 2)} min, et L = λW = ${f(v.l, 2)} clients.`, 'Hypothèses : arrivées de Poisson, services exponentiels, une seule file, premier arrivé premier servi, régime établi.'] : [`Occupation ρ = λ / (c μ) = ${f(s.lam, 2)} / (${r.c} × ${f(s.mu, 2)}) = <b>${pc(r.rho)}</b>. À 100 % ou plus, il n’y a pas de régime établi.`])}`; },
  exo: { gen: () => { const c = ri(1, 2), mu = ri(3, 12) * 2; return { lam: Math.max(1, Math.round(mu * c * ri(55, 88) / 100)), mu, c, cs: 20, ca: 15 }; }, q: r => [['Occupation (%)', r.v.r * 100, .2], ['Clients dans la file, Lq', r.v.lq, Math.max(.02, r.v.lq * .02)], ['Attente dans la file (min)', r.v.wq * 60, Math.max(.05, r.v.wq * 1.2)]] }
},
pl: {
  nom: 'Programmation linéaire', titre: 'Optimiser un mix produit', sous: 'Deux variables, des contraintes, et l’optimum lu sur le graphique. x et y sont positifs ou nuls.',
  form: () => `<div class="champs">${choixSel('pl.but', 'Objectif', [['max', 'Maximiser z'], ['min', 'Minimiser z']])}${champ('pl.c1', 'Coefficient de x')}${champ('pl.c2', 'Coefficient de y')}</div>${table('pl.k', [{ k: 'a', t: 'x', num: 1 }, { k: 'b', t: 'y', num: 1 }, { k: 's', t: 'Sens', w: '70px', sel: [['≤', '≤'], ['≥', '≥'], ['=', '=']] }, { k: 'r', t: 'Limite', num: 1 }], 'Ajouter une contrainte')}`,
  calc: s => Calc.pl(s),
  sortie: (r, s, W) => {
    if (r.vide) return '<p class="verdict">Aucune solution : les contraintes se contredisent</p>';
    const H = Math.min(440, Math.max(300, W * .72)), g = 44, V = r.S, ref = (a, h) => { const m = Math.max(...V.map(v => v[a]), 0), it = s.k.map(k => k.r / (a === 'x' ? k.a : k.b)).filter(v => isFinite(v) && v > 0); return 1.12 * Math.max(m, ...it.filter(v => v <= (m || Infinity) * 2.5), m ? 0 : h) || 10; };
    const X = ref('x', 10), Y = ref('y', 10), px = x => g + x / X * (W - g - 12), py = y => H - 28 - y / Y * (H - 44);
    let P = [[0, 0], [X, 0], [X, Y], [0, Y]]; // domaine : le cadre, coupé par chaque contrainte
    const coupe = (a, b, c) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 1e-9) o.push(p); if ((u < -1e-9 && v > 1e-9) || (u > 1e-9 && v < -1e-9)) { const t = u / (u - v); o.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }); P = o; };
    s.k.forEach(k => { if (k.s !== '≥') coupe(k.a, k.b, k.r); if (k.s !== '≤') coupe(-k.a, -k.b, -k.r); });
    const bord = (a, b, c) => { const o = []; const add = (x, y) => { if (x >= -1e-9 && x <= X + 1e-9 && y >= -1e-9 && y <= Y + 1e-9 && !o.some(p => Math.hypot((p[0] - x) / X, (p[1] - y) / Y) < 1e-6)) o.push([x, y]); }; if (b) { add(0, c / b); add(X, (c - a * X) / b); } if (a) { add(c / a, 0); add((c - b * Y) / a, Y); } return o; };
    const trait = (p, st) => p.length > 1 ? `<line x1="${px(p[0][0])}" y1="${py(p[0][1])}" x2="${px(p[1][0])}" y2="${py(p[1][1])}" ${st}/>` : '', o = r.o, places = [];
    const etiq = (p, i) => { if (p.length < 2) return ''; for (const t of [.12, .3, .5, .7, .88]) { const x = px(p[0][0] + (p[1][0] - p[0][0]) * t), y = py(p[0][1] + (p[1][1] - p[0][1]) * t); if ((!o || Math.hypot(x - px(o.x), y - py(o.y)) > 46) && places.every(q => Math.hypot(q[0] - x, q[1] - y) > 30)) { places.push([x, y]); return `<text x="${x + 7}" y="${y - 7}" style="font-weight:700">C${i + 1}</text>`; } } return ''; };
    const L = s.k.map(k => bord(k.a, k.b, k.r)), gr = `<section><h3>Domaine réalisable</h3><svg class="cb" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="Domaine réalisable et optimum">${ticks(0, X, Math.max(3, W / 90)).map(v => `<line x1="${px(v)}" x2="${px(v)}" y1="${py(0)}" y2="${py(Y)}" stroke="var(--line)"/><text class="m" x="${px(v)}" y="${H - 8}" text-anchor="middle">${f(v, 2)}</text>`).join('')}${ticks(0, Y, 5).map(v => `<line x1="${g}" x2="${W - 12}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)"/><text class="m" x="${g - 7}" y="${py(v) + 5}" text-anchor="end">${f(v, 2)}</text>`).join('')}<polygon points="${P.map(p => px(p[0]) + ',' + py(p[1])).join(' ')}" fill="var(--jaune)" fill-opacity=".55" stroke="var(--jaune)" stroke-width="3"/>${L.map(p => trait(p, 'stroke="var(--trav)" stroke-width="2.5"')).join('')}${o ? trait(bord(s.c1, s.c2, o.z), 'stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="8 6"') : ''}${L.map(etiq).join('')}${V.map(v => `<circle cx="${px(v.x)}" cy="${py(v.y)}" r="5" fill="var(--ink)"/>`).join('')}${o ? `<circle cx="${px(o.x)}" cy="${py(o.y)}" r="9" fill="var(--acc)"/>` : ''}</svg><p class="mute">x en abscisse, y en ordonnée.${o ? ' Le trait pointillé est la droite z = ' + f(o.z, 2) + '.' : ''}</p></section>`;
    if (r.infini) return `<p class="verdict">Pas d’optimum fini : z peut ${s.but === 'max' ? 'augmenter' : 'baisser'} sans limite</p>${gr}`;
    return `<p class="verdict">Optimum : x = ${f(o.x, 2)}, y = ${f(o.y, 2)}, pour z = ${f(o.z, 2)}</p>${r.ex.length > 1 ? `<p>L’optimum n’est pas unique : tout le segment jusqu’à (${f(r.ex.find(q => q !== o).x, 2)} ; ${f(r.ex.find(q => q !== o).y, 2)}) donne le même z.</p>` : ''}${gr}
    <section><h3>Ce que vaut chaque contrainte</h3><div class="scroll"><table><thead><tr><th>Contrainte</th><th class="n">Utilisé</th><th class="n">Écart</th><th class="n">Prix dual</th></tr></thead><tbody>${s.k.map((k, i) => `<tr class="${r.info[i].ecart ? '' : 'crit'}"><td>C${i + 1} : ${k.lib ? esc(k.lib) : `${sgn(k.a, 'x', 1)}${sgn(k.b, 'y', !k.a)}${k.s} ${f(k.r, 2)}`}</td><td class="n">${f(r.info[i].u, 2)}</td><td class="n">${f(r.info[i].ecart, 2)}</td><td class="n">${isFinite(r.info[i].dual) ? f(r.info[i].dual, 3) : '–'}</td></tr>`).join('')}</tbody></table></div><p class="mute">Le prix dual est le gain sur z pour une unité de limite en plus. Une contrainte saturée a un écart nul.</p></section>
    ${calcul([`${s.but === 'max' ? 'Maximiser' : 'Minimiser'} z = ${sgn(s.c1, 'x', 1)}${sgn(s.c2, 'y', !s.c1).trim()}. L’optimum se trouve toujours sur un sommet du domaine.`, `Valeur de z à chaque sommet : ${[...V].sort((a, b) => a.z - b.z).map(v => `(${f(v.x, 2)} ; ${f(v.y, 2)}) → ${f(v.z, 2)}`).join(', ')}.`, `Le meilleur sommet est <b>(${f(o.x, 2)} ; ${f(o.y, 2)})</b>, avec z = <b>${f(o.z, 2)}</b>.`])}`; },
  exo: { gen: () => { for (;;) { const e = { but: 'max', c1: ri(2, 9) * 10, c2: ri(2, 9) * 10, k: [0, 1, 2].map(() => ({ a: ri(1, 5), b: ri(1, 5), s: '≤', r: ri(4, 20) * 6 })) }, r = Calc.pl(e); if (r.o && r.ex.length === 1 && r.o.x > 0 && r.o.y > 0) return e; } },
    q: r => [['x optimal', r.o.x, .02], ['y optimal', r.o.y, .02], ['z optimal', r.o.z, Math.max(.5, r.o.z * .002)]] }
},
abc: {
  nom: 'ABC', titre: 'Classer les articles', sous: 'Analyse ABC, ou Pareto : trouver le peu d’articles qui portent l’essentiel de la valeur.',
  form: () => `<div class="champs">${champ('abc.sa', 'Seuil de la classe A (%)')}${champ('abc.sb', 'Seuil de la classe B (%)')}</div>${table('abc.t', [{ k: 'nom', t: 'Article', w: '34%' }, { k: 'q', t: 'Quantité/an', num: 1 }, { k: 'p', t: 'Prix (€)', num: 1 }], 'Ajouter un article')}`,
  calc: s => Calc.abc(s),
  sortie: (r, s, W) => { const H = 260, g = 46, n = r.L.length, bw = (W - g - 10) / n, y = v => H - 30 - v * (H - 46), C = { A: '--acc', B: '--trav', C: '--mute' }, a = r.cl[0];
    return `<p class="verdict">${pl(a.n, 'article')} sur ${n} ${a.n > 1 ? 'font' : 'fait'} ${pc(a.pv, 0)} de la valeur</p>
    <section><h3>Part de la valeur et cumul</h3><svg class="cb" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="Diagramme de Pareto">${[0, .5, 1].map(v => `<line x1="${g}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text class="m" x="${g - 7}" y="${y(v) + 5}" text-anchor="end">${v * 100} %</text>`).join('')}${r.L.map((x, i) => `<rect x="${g + i * bw + 2}" y="${y(x.part)}" width="${Math.max(1, bw - 4)}" height="${y(0) - y(x.part)}" rx="2" fill="var(${C[x.cl]})"/>${bw > 24 ? `<text x="${g + (i + .5) * bw}" y="${H - 10}" text-anchor="middle">${esc(x.nom.slice(0, Math.floor(bw / 8.5)))}</text>` : ''}`).join('')}<polyline points="${r.L.map((x, i) => `${g + (i + .5) * bw},${y(x.cum)}`).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>${r.L.map((x, i) => `<circle cx="${g + (i + .5) * bw}" cy="${y(x.cum)}" r="4" fill="var(--ink)"/>`).join('')}</svg><p class="cle"><span><i style="background:var(--acc)"></i>classe A</span><span><i style="background:var(--trav)"></i>classe B</span><span><i style="background:var(--mute)"></i>classe C</span></p></section>
    <section><h3>Classement</h3><div class="scroll"><table><thead><tr><th>Article</th><th class="n">Valeur (€)</th><th class="n">Part</th><th class="n">Cumul</th><th class="n">Classe</th></tr></thead><tbody>${r.L.map(x => `<tr class="${x.cl === 'A' ? 'crit' : ''}"><td>${esc(x.nom)}</td><td class="n">${f(x.v, 0)}</td><td class="n">${pc(x.part)}</td><td class="n">${pc(x.cum)}</td><td class="n"><b>${x.cl}</b></td></tr>`).join('')}</tbody></table></div></section>
    ${calcul([`Valeur annuelle = quantité × prix. Total : <b>${f(r.T, 0)} €</b>.`, 'On trie par valeur décroissante, puis on cumule les parts.', `Un article est en A si le cumul avant lui est sous ${f(s.sa)} %, en B s’il est sous ${f(s.sb)} %, sinon en C. Certains cours prennent le cumul après l’article : le dernier de chaque classe peut alors changer.`, ...r.cl.map(c => `Classe ${c.k} : ${pl(c.n, 'article')}, soit ${pc(c.pn, 0)} des références et ${pc(c.pv)} de la valeur.`)])}`; },
  exo: { gen: () => ({ sa: 80, sb: 95, t: Array.from({ length: 8 }, (_, i) => ({ nom: 'R' + (i + 1), q: ri(2, 40) * 10, p: i < 2 ? ri(40, 90) : ri(1, 15) })).sort(() => Math.random() - .5) }), q: r => [['Valeur annuelle totale (€)', r.T, 1], ['Part du premier article (%)', r.L[0].part * 100, .15], ['Nombre d’articles en A', r.cl[0].n, 0]] }
}
});

// ===== Formulaire =====
const FORMULES = [
  ['ligne', 'Flux', [['Takt time', 'temps d’ouverture / demande'], ['Loi de Little', 'encours = cadence × temps de traversée'], ['Cycle réel d’un poste', 'temps de cycle / (disponibilité × nombre de machines)'], ['Encours critique', 'temps de traversée sans attente / cycle du goulot']]],
  ['equilibrage', 'Équilibrage', [['Nombre minimal de postes', 'somme des durées / takt, arrondi au-dessus'], ['Efficacité', 'somme des durées / (postes × takt)'], ['Poids de position', 'durée de la tâche + durées de tous ses successeurs']]],
  ['ordonnancement', 'Ordonnancement', [['Johnson, 2 machines', 'plus petite durée sur M1 : au début ; sur M2 : à la fin'], ['Date de début', 'max(libération de la machine, fin de l’opération précédente)'], ['Retard', 'max(0, date de fin − échéance)']]],
  ['stocks', 'Stocks', [['Quantité de Wilson', 'Q* = √(2 D S / H)'], ['Coût total', 'D × p + (D / Q) × S + (Q / 2) × H'], ['Stock de sécurité', 'z × σ × √L'], ['Point de commande', 'demande par jour × délai + stock de sécurité'], ['Valeurs de z', '90 % : 1,28 ; 95 % : 1,645 ; 97,5 % : 1,96 ; 99 % : 2,33']]],
  ['abc', 'ABC', [['Valeur annuelle', 'quantité consommée × prix unitaire'], ['Seuils courants', 'A jusqu’à 80 % du cumul, B jusqu’à 95 %, C ensuite']]],
  ['previsions', 'Prévisions', [['Moyenne mobile', 'moyenne des n dernières demandes'], ['Lissage exponentiel', 'F(t+1) = α D(t) + (1 − α) F(t)'], ['Pente de tendance', 'Σ (t − t̄)(D − D̄) / Σ (t − t̄)²'], ['Écart absolu moyen', 'Σ |D − F| / n']]],
  ['mrp', 'MRP', [['Besoin net', 'besoin brut + stock de sécurité − stock disponible − réceptions attendues'], ['Date de lancement', 'date de réception − délai'], ['Besoin brut d’un composant', 'lancements du parent × quantité par parent']]],
  ['pert', 'PERT', [['Durée attendue', '(a + 4 m + b) / 6'], ['Variance', '((b − a) / 6)²'], ['Marge totale', 'début au plus tard − début au plus tôt'], ['Marge libre', 'plus petit début au plus tôt des successeurs − fin au plus tôt'], ['Probabilité de tenir X', 'P(Z ≤ (X − T) / σ du chemin critique)']]],
  ['attente', 'Files d’attente', [['Occupation', 'ρ = λ / (c μ), toujours sous 1'], ['M/M/1, clients dans la file', 'Lq = ρ² / (1 − ρ)'], ['M/M/1, temps dans le système', 'W = 1 / (μ − λ)'], ['Attente dans la file', 'Wq = Lq / λ']]],
  ['pl', 'Programmation linéaire', [['Optimum', 'toujours sur un sommet du domaine réalisable, s’il existe'], ['Prix dual', 'variation de z pour une unité de limite en plus'], ['Contrainte non saturée', 'son prix dual est nul']]],
  ['qualite', 'Qualité', [['Limites des moyennes', 'X̿ ± A2 × R̄'], ['Limites des étendues', 'D3 × R̄ et D4 × R̄'], ['σ estimé', 'R̄ / d2'], ['Cp', '(TS − TI) / (6 σ)'], ['Cpk', 'min(TS − X̿, X̿ − TI) / (3 σ)']]],
  ['trs', 'TRS', [['TRS', 'disponibilité × performance × qualité = temps utile / temps requis'], ['Disponibilité', 'temps de fonctionnement / temps requis'], ['Performance', 'pièces produites × cycle de référence / temps de fonctionnement'], ['Qualité', 'pièces bonnes / pièces produites'], ['TRG', 'temps utile / temps d’ouverture']]]
];
const plat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listeFormules(q) { const k = plat(q.trim()), G = FORMULES.map(([id, n, L]) => [id, n, L.filter(x => !k || plat(n + ' ' + x.join(' ')).includes(k))]).filter(g => g[2].length);
  return G.length ? G.map(([id, n, L]) => `<section><h3>${n}</h3><dl class="fo">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><a class="vers" href="#${id}">Ouvrir l’outil</a></section>`).join('') : '<p>Aucune formule ne correspond. Essayez un mot plus court.</p>'; }

// ===== Ligne : scène animée =====
let L = null, vus = new Map(), geo = null, pause = matchMedia('(prefers-reduced-motion: reduce)').matches, dernier = 0, bilan = null;
const toile = $('#toile'), cx = toile.getContext('2d');
const COUL = { travail: '#6fe0c0', panne: '#ff6a3d', bloque: '#ffc93c', attente: '#c9d8d8' }, ETAT = { travail: 'travaille', panne: 'en panne', bloque: 'bloqué par l’aval', attente: 'attend des pièces' };
function relancer() { L = new Calc.Ligne(clone(S.ligne.cfg), 3); L.avancer(3600); L.sorties = []; vus.clear(); tracer(); placer(1e9); dessiner(); }
function tracer() {
  const W = toile.clientWidth || 360, n = L.p.length, col = W < 640 ? 2 : n, rg = Math.ceil(n / col), rh = 138, H = rg * rh + 26, r = Math.min(2, devicePixelRatio || 1);
  toile.style.height = H + 'px'; toile.width = W * r; toile.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
  const pos = L.p.map((_, i) => { const q = Math.floor(i / col); let c = i % col; if (q % 2) c = col - 1 - c; return [(c + .5) * W / col, 74 + q * rh]; });
  const pts = [[-30, pos[0][1]], ...pos, [(rg - 1) % 2 ? -30 : W + 30, pos[n - 1][1]]], s = [0];
  for (let i = 1; i < pts.length; i++) s[i] = s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const mw = Math.max(66, Math.min(126, W / col * .52));
  geo = { W, H, pts, s, mw, pos };
}
const point = d => { const { pts, s } = geo; let i = 1; while (i < s.length - 1 && d > s[i]) i++; const k = Math.max(0, Math.min(1, (d - s[i - 1]) / (s[i] - s[i - 1]))); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
function placer(dt) { // chaque caisse glisse vers sa place réelle dans la simulation
  const but = new Map();
  L.p.forEach((p, i) => {
    const s = geo.s[i + 1], vert = i > 0 && Math.abs(geo.pos[i][0] - geo.pos[i - 1][0]) < 1, m = vert ? 46 : geo.mw / 2 + 4, lib = s - geo.s[i] - (i ? 2 * m : m), e = Math.min(19, lib / Math.max(1, Math.max(p.s.cap, i ? 0 : Math.min(8, p.file.length))));
    p.file.slice(0, 30).forEach((x, k) => but.set(x.id, Math.max(i ? geo.s[i] + m : 0, s - m - e * (k + .5))));
    p.srv.forEach(v => { if (v.part) but.set(v.part.id, s); });
  });
  const fin = geo.s.at(-1);
  for (const [id, d] of but) { const c = vus.get(id) || { s: Math.max(0, d - 60) }; c.b = d; vus.set(id, c); }
  for (const [id, c] of vus) { if (!but.has(id)) c.b = fin; const k = c.b - c.s; c.s = k > 0 ? Math.min(c.b, c.s + Math.max(170, k * 5) * dt) : c.b; if (c.s >= fin - 1) vus.delete(id); }
}
function boite(x, y, w, h, r) { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); }
function dessiner() {
  const { W, H, pts, pos, mw } = geo; cx.clearRect(0, 0, W, H); cx.lineJoin = 'round'; cx.lineCap = 'butt';
  const voie = (l, c, d, dx = 0, dy = 0) => { cx.beginPath(); pts.forEach(([x, y], i) => cx[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); cx.lineWidth = l; cx.strokeStyle = c; cx.setLineDash(d || []); cx.stroke(); cx.setLineDash([]); };
  voie(66, '#ffffff12'); voie(32, '#00000038', 0, 4, 7); voie(32, '#dfe9e6'); voie(25, '#294950'); voie(25, '#38606a', [3, 7]);
  for (const c of vus.values()) { const [x, y] = point(c.s); cx.fillStyle = '#0000004d'; cx.fillRect(x - 5, y - 4, 15, 14); cx.fillStyle = '#e89a1c'; cx.fillRect(x - 7, y - 5, 14, 13); cx.fillStyle = '#ffd05a'; cx.fillRect(x - 7, y - 9, 14, 10); cx.fillStyle = '#b87412'; cx.fillRect(x - 1.5, y - 9, 3, 17); }
  const g = bilan ? bilan.g : -1;
  L.p.forEach((p, i) => {
    const [x, y] = pos[i], w = mw, h = 78, a = x - w / 2, b = y - 48;
    const es = p.srv.map(v => L.etat(v)), e = es.includes('panne') ? 'panne' : es.includes('travail') ? 'travail' : es.includes('bloque') ? 'bloque' : 'attente';
    cx.fillStyle = '#0000003d'; cx.beginPath(); cx.moveTo(a + 6, b + h); cx.lineTo(a + w, b + 8); cx.lineTo(a + w + 14, b + 20); cx.lineTo(a + w + 14, b + h + 12); cx.lineTo(a + 16, b + h + 12); cx.fill();
    cx.fillStyle = '#fbf6e9'; boite(a, b, w, h, 7); cx.fill(); cx.fillStyle = '#d9d2bf'; cx.fillRect(a, b + h - 15, w, 9); cx.fillStyle = '#c4bca6'; boite(a, b + h - 9, w, 9, 4); cx.fill();
    cx.fillStyle = '#163f48'; boite(a + 8, y - 17, w - 16, 30, 4); cx.fill();
    if (p.srv.some(v => v.part)) { cx.fillStyle = '#e89a1c'; cx.fillRect(x - 8, y - 5, 16, 14); cx.fillStyle = '#ffd05a'; cx.fillRect(x - 8, y - 10, 16, 10); }
    if (e === 'travail') { const k = pause ? 0 : Math.sin(dernier / 90 + i) * 4; cx.fillStyle = '#9fb8bb'; cx.fillRect(x - 3, y - 17, 6, 6 + k); cx.fillStyle = '#ffffff30'; cx.beginPath(); cx.moveTo(a + 12, y + 13); cx.lineTo(a + 26, y - 17); cx.lineTo(a + 36, y - 17); cx.lineTo(a + 22, y + 13); cx.fill(); }
    p.srv.forEach((v, k) => { const l = (w - 16 - (p.srv.length - 1) * 4) / p.srv.length, u = a + 8 + k * (l + 4), av = v.e === 'travail' ? (L.t - v.deb) / (v.fin - v.deb) : v.e === 'bloque' ? 1 : 0; cx.fillStyle = '#a9a28d'; cx.fillRect(u, b + h - 13, l, 6); cx.fillStyle = es[k] === 'panne' ? '#d63a12' : es[k] === 'bloque' ? '#e0a100' : '#0b6d7b'; cx.fillRect(u, b + h - 13, l * Math.min(1, av), 6); });
    cx.fillStyle = '#8fa5a7'; cx.fillRect(a + w - 15, b - 9, 4, 10); cx.fillStyle = COUL[e]; boite(a + w - 20, b - 22, 14, 14, 4); cx.fill(); if (e === 'panne') { cx.fillStyle = '#ff6a3d44'; cx.beginPath(); cx.arc(a + w - 13, b - 15, 15, 0, 7); cx.fill(); }
    cx.textAlign = 'center'; cx.fillStyle = '#10262c'; cx.font = '700 15px "Barlow Condensed",sans-serif'; cx.fillText(p.s.nom, x, b + 20, w - 10);
    if (i === S.ligne.sel) { cx.strokeStyle = '#ffc93c'; cx.lineWidth = 3; boite(a - 4, b - 4, w + 8, h + 8, 10); cx.stroke(); }
    cx.font = '600 14px Barlow,sans-serif'; cx.textAlign = 'left'; cx.fillStyle = i === g ? '#ffc93c' : '#d3e7e7';
    const descend = pos[i + 1] && pos[i + 1][1] !== y, bas = b + h + 21; // un convoyeur part vers le bas : l'état se met à côté
    if (descend) { cx.textAlign = 'right'; cx.fillText(i === g ? 'goulot' : { travail: 'travaille', panne: 'en panne', bloque: 'bloqué', attente: 'attend' }[e], x - 38, bas); }
    else { cx.textAlign = 'center'; cx.fillText(i === g ? 'goulot' : ETAT[e], x, bas, w + 40); }
  });
}
function boucle(t) {
  const dt = Math.min(.1, (t - dernier) / 1000 || 0); dernier = t;
  if (S.tab === 'ligne' && L && !pause && !document.hidden) {
    L.avancer(L.t + dt * S.ligne.vit); placer(dt * Math.max(1, S.ligne.vit / 60)); dessiner();
    const s = Math.floor(L.t - 3600), so = L.sorties; $('#horloge').textContent = `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}, ${pl(L.fait - 0 - faits0, 'pièce')} sortie${L.fait - faits0 >= 2 ? 's' : ''}, ${L.enc} en cours`;
  }
  requestAnimationFrame(boucle);
}
let faits0 = 0;
const PARAMS = [['ct', 'Temps pour une pièce', 10, 120, 1, v => v + ' s'], ['dispo', 'Temps sans panne', 60, 100, 1, v => v + ' %'], ['cv', 'Variabilité', 0, 100, 5, v => v + ' %'], ['cap', 'Tampon devant le poste', 0, 15, 1, v => pl(v, 'place')], ['n', 'Machines en parallèle', 1, 3, 1, v => v]];
const curseur = ([k, t, a, b, e, F], p) => `<label class="cur"><span>${t}</span><b>${F(p[k])}</b><input type="range" id="l-${k}" data-p="${k}" min="${a}" max="${Math.max(b, Math.ceil(p[k]))}" step="${e}" value="${p[k]}"></label>`;
function formLigne() {
  const s = S.ligne, c = s.cfg, p = c.postes[s.sel], M = MISSIONS[s.mission], [ct, dispo, ...reste] = PARAMS;
  return `<section class="pile"><div><h2>Modifier la ligne</h2><p class="mute">Bougez un réglage : la ligne et tout le reste du site sont recalculés.</p></div><p id="direct" role="status"></p>
  ${M ? '' : `<div class="champs">${champ('ligne.cfg.dem', 'Demande par jour')}${champ('ligne.cfg.h', 'Heures ouvertes par jour')}</div>`}
  <div><h3>Machine choisie : ${esc(p.nom)}</h3><div class="seg" role="group" aria-label="Machine à régler">${c.postes.map((q, i) => `<button data-a="poste" data-i="${i}" aria-pressed="${i === s.sel}">${esc(q.nom)}</button>`).join('')}</div></div>
  <div class="pile" style="gap:10px">${curseur(ct, p)}${curseur(dispo, p)}</div>
  ${volet('avance', 'Réglages avancés', `<label>Nom du poste<input id="l-nom" data-k="ligne.cfg.postes.${s.sel}.nom" maxlength="16" autocomplete="off" value="${esc(p.nom)}"></label>
  <div class="pile" style="gap:10px">${reste.filter(q => !(q[0] === 'cap' && s.sel === 0)).map(q => curseur(q, p)).join('')}</div>
  ${M ? '' : `<div class="rang"><button data-a="ajposte" ${c.postes.length > 7 ? 'disabled' : ''}>Ajouter un poste après</button><button data-a="suposte" ${c.postes.length < 3 ? 'disabled' : ''}>Retirer ce poste</button></div>`}
  <div><h3>Pilotage de l’entrée</h3><div class="seg" role="group" aria-label="Pilotage">${[['sature', 'Flux poussé'], ['takt', 'Au takt'], ['kanban', 'Encours limité']].map(([k, t]) => `<button data-a="mode" data-i="${k}" aria-pressed="${c.mode === k}">${t}</button>`).join('')}</div>
  <p class="mute" style="margin:8px 0">${{ sature: 'Le premier poste a toujours de la matière.', takt: 'Une pièce entre au rythme de la demande, que la ligne suive ou non.', kanban: 'Une pièce entre quand une autre sort (CONWIP).' }[c.mode]}</p>
  ${c.mode === 'kanban' ? `<label class="cur"><span>Encours maximal</span><b>${pl(c.wip, 'pièce')}</b><input type="range" id="l-wip" data-w="wip" min="1" max="50" value="${c.wip}"></label>` : ''}</div>`)}
  ${M ? '' : `<div class="rang"><button data-a="origine">Remettre la ligne d’origine</button></div>`}</section>`;
}
const ligneOk = () => { const c = S.ligne.cfg; return c.dem > 0 && c.h > 0 && c.h <= 24; };
function calcLigne() { return ligneOk() ? tout().sim : { err: 'La demande doit être positive et l’ouverture entre 0 et 24 h.' }; }
function delta(a, b, bon, d = 1) { const x = a - b; return Math.abs(x) < .05 ? 'identique à la référence' : `<span class="${x * bon > 0 ? 'ok' : 'ko'}">${x > 0 ? '+' : '−'}${f(Math.abs(x), d)}</span> face à la référence`; }
function sortieLigne(r) {
  const s = S.ligne, c = s.cfg, M = MISSIONS[s.mission], g = c.postes[r.g], R = s.ref, tient = r.th >= .995 * r.dh, gn = esc(g.nom);
  const N = nomLot(), v = tient && r.rb >= r.dh ? `La ligne tient la demande : ${f(r.th)} ${N} par heure pour ${f(r.dh)} demand${accord()}` : `La ligne ne suit pas : ${f(r.th)} ${N} par heure pour ${f(r.dh)} demand${accord()}`;
  const quoi = r.rb < r.dh ? `Le poste ${gn} est trop lent, même sans aucun aléa. C’est le goulot : il fixe la cadence de toute la ligne.` : !tient ? `Le poste ${gn} suffirait si tout était régulier. Les pannes et les variations font perdre le reste.` : `Le poste ${gn} est le plus chargé. C’est lui qui cédera le premier si la demande monte.`;
  let mis = '';
  if (M) { const k = Calc.cout(LIGNES[s.mission], c), a = r.th >= M.th, b = !M.lt || r.lt / 60 <= M.lt, d = k <= M.budget + 1e-9, L1 = (o, t) => `<li class="${o ? 'ok' : 'ko'}">${o ? 'Atteint' : 'À faire'} : ${t}</li>`;
    mis = `<section class="exo"><h3 style="margin:0">Mission : ${M.nom}</h3><p>${M.txt}</p><ul style="margin:0;padding-left:20px;font-weight:600"><li>${a ? 'Atteint' : 'À faire'} : ${f(r.th)} pièces/h sur ${f(M.th)}</li>${M.lt ? `<li>${b ? 'Atteint' : 'À faire'} : traversée de ${f(r.lt / 60)} min pour ${f(Math.floor(M.lt * 10) / 10)} max</li>` : ''}<li>${d ? 'Respecté' : 'Dépassé'} : ${f(k)} k€ dépensés sur ${M.budget}</li></ul>${a && b && d ? '<p class="verdict">Mission réussie.</p>' : ''}<p>Tarifs : 1 k€ la seconde gagnée, 1,5 k€ le point de disponibilité, 2 k€ la place de tampon, 1 k€ les 5 points de variabilité, 30 k€ la machine.</p><div class="rang"><button data-a="mission" data-i="${s.mission}">Recommencer</button><button data-a="finmission">Quitter la mission</button></div></section>`; }
  const maxb = Math.max(...r.te, r.takt) * 1.06;
  $('#mission').innerHTML = mis; $('#direct').textContent = `${f(r.th)} pièces/h, ${f(r.lt / 60)} min, ${f(r.wip)} en cours`;
  return `<div class="pile" style="gap:10px"><p class="verdict">${v}</p><p>${quoi}</p></div>
  ${kpi([[f(r.th), '/h', `${N} produit${accord() === 'és' ? 's' : 'es'} en moyenne`, 1, R ? delta(r.th, R.th, 1) : ''], [f(r.lt / 60), 'min', 'pour traverser la ligne', 0, R ? delta(r.lt / 60, R.lt / 60, -1) : ''], [f(r.wip), '', 'en cours de fabrication', 0, R ? delta(r.wip, R.wip, -1) : ''], [f(r.takt), 's', 'le rythme à tenir', 0, 'takt time : temps ouvert / demande']])}
  <div class="rang"><button class="pri" data-a="agir">Où agir en premier ?</button>${R ? '<button data-a="deref">Oublier la référence</button>' : '<button data-a="ref">Garder comme référence</button>'}</div><div id="agir"></div>
  ${M ? '' : reponses()}
  ${volet('analyse', 'Analyse détaillée de la ligne', `
  <section><h3>Ce que fait chaque poste de son temps</h3><div class="barres">${r.postes.map((p, i) => `<div class="bl"><span>${esc(c.postes[i].nom)}</span><div class="bb">${[['travail', '--trav'], ['panne', '--acc'], ['bloque', '--jaune']].map(([k, q]) => `<i style="width:${p[k] * 100}%;background:var(${q})"></i>`).join('')}</div><b>${pc(p.travail, 0)}</b></div>`).join('')}</div>
  <p class="cle" style="margin-top:12px"><span><i style="background:var(--trav)"></i>travail</span><span><i style="background:var(--acc)"></i>panne</span><span><i style="background:var(--jaune)"></i>bloqué par l’aval</span><span><i style="background:var(--vide)"></i>attend des pièces</span></p></section>
  <section><h3>Cycle réel de chaque poste, pannes comprises, face au takt</h3><div class="barres">${r.te.map((t, i) => `<div class="bl"><span>${esc(c.postes[i].nom)}</span><div class="bb"><i style="width:${t / maxb * 100}%;background:var(${t > r.takt ? '--acc' : '--trav'})"></i><i style="position:absolute;left:${r.takt / maxb * 100}%;width:3px;background:var(--ink)"></i></div><b>${f(t)} s</b></div>`).join('')}</div><p class="mute" style="margin-top:10px">Le trait marque le takt de ${f(r.takt)} s. Au-delà, le poste ne peut pas suivre la demande.</p></section>
  <div class="rang"><button data-a="courbeligne">Cadence selon l’encours</button>${M ? '' : '<button data-a="sauver">Enregistrer ce scénario</button>'}</div><div id="courbe"></div>
  ${!M && s.sc.length ? `<section><h3>Scénarios enregistrés</h3><div class="scroll"><table><thead><tr><th>Nom</th><th class="n">Pièces/h</th><th class="n">Traversée</th><th class="n">Encours</th><th></th></tr></thead><tbody>${s.sc.map((q, i) => `<tr><td><b>${esc(q.nom)}</b></td><td class="n">${f(q.th)}</td><td class="n">${f(q.lt / 60)} min</td><td class="n">${f(q.wip)}</td><td class="n"><button data-a="charger" data-i="${i}">Charger</button> <button data-a="jeter" data-i="${i}" aria-label="Supprimer ${esc(q.nom)}">×</button></td></tr>`).join('')}</tbody></table></div></section>` : ''}
  ${calcul([`Takt = ouverture / demande = ${f(c.h * 3600)} / ${f(c.dem)} = <b>${f(r.takt)} s</b>.`, `Goulot = poste au plus grand temps de cycle réel, soit cycle / (disponibilité × machines). ${gn} : ${f(g.ct)} / (${f2(g.dispo / 100, 2)} × ${g.n}) = <b>${f(r.te[r.g])} s</b>, donc au mieux ${f(r.rb)} pièces/h.`, `Loi de Little : encours = cadence × traversée = ${f(r.th)} × ${f(r.lt / 3600, 3)} h = <b>${f(r.th * r.lt / 3600)}</b>. La simulation mesure ${f(r.wip)}.`, `Encours critique = temps de traversée sans attente / cycle du goulot = ${f(r.T0)} / ${f(r.te[r.g])} = <b>${f(r.W0)}</b> pièces. En dessous, le goulot manque de travail. Bien au-dessus, on n’ajoute que de l’attente.`, 'Les résultats sont la moyenne de 20 journées simulées de 8 h, après 1 h de mise en régime. Temps lognormaux, pannes exponentielles, réparation de 5 min en moyenne.'])}
  ${M ? '' : `<section><h3>Missions</h3><p class="mute" style="margin-bottom:12px">Trois lignes en difficulté, un budget serré. Vos réglages actuels sont gardés.</p><div class="rang">${Object.entries(MISSIONS).map(([k, m]) => `<button data-a="mission" data-i="${k}">${m.nom}</button>`).join('')}</div></section>`}`)}`;
}
function agir() { // teste une amélioration à la fois et classe les gains
  const c = S.ligne.cfg, E = [], jeu = JSON.stringify(c), b = Calc.simuler(c, 20).th;
  c.postes.forEach((p, i) => { const add = (t, fn) => { const d = clone(c); fn(d.postes[i]); E.push({ t: `${p.nom} : ${t}`, d }); };
    add('cycle −10 %', q => q.ct *= .9); if (p.dispo < 100) add(`disponibilité +${Math.min(5, 100 - p.dispo)} points`, q => q.dispo = Math.min(100, q.dispo + 5)); if (p.cv > 0) add('variabilité divisée par 2', q => q.cv /= 2); if (i) add('2 places de tampon en plus', q => q.cap += 2); });
  const z = $('#agir'); let k = 0;
  (function suite() {
    if (!z.isConnected || JSON.stringify(S.ligne.cfg) !== jeu) return;
    const t = performance.now(); while (k < E.length && performance.now() - t < 40) { E[k].g = Calc.simuler(E[k].d, 20).th - b; k++; }
    if (k < E.length) { z.innerHTML = `<p class="mute" role="status">${k} améliorations testées sur ${E.length}</p>`; return setTimeout(suite); }
    E.sort((x, y) => y.g - x.g); const top = E.slice(0, 5), m = Math.max(.01, top[0].g);
    z.innerHTML = `<section role="status"><h3>${top[0].g < .3 ? 'Aucune petite amélioration ne change vraiment la cadence' : `Commencer par ${esc(top[0].t)}`}</h3><div class="barres">${top.map(e => `<div><div style="display:flex;justify-content:space-between;gap:12px"><span>${esc(e.t)}</span><b>${e.g < 0 ? '−' : '+'}${f2(Math.abs(e.g), 1)} /h</b></div><div class="bb" style="height:12px"><i style="width:${Math.max(0, e.g / m * 100)}%;background:var(--acc)"></i></div></div>`).join('')}</div><p class="mute" style="margin-top:10px">${E.length} améliorations testées une par une, 20 journées simulées chacune. Un écart de quelques dixièmes n’est pas significatif.</p></section>`;
  })();
}

function courbeLigne() { // cadence et traversée pour chaque plafond d'encours, par simulation
  const c = S.ligne.cfg, jeu = JSON.stringify(c), t = Calc.theorie(c), max = Math.min(40, Math.max(12, Math.ceil(t.W0 * 4))), pasW = Math.max(1, Math.ceil(max / 24)), W = [], z = $('#courbe'); for (let w = 1; w <= max; w += pasW) W.push(w);
  const P = [];
  (function suite() {
    if (!z.isConnected || JSON.stringify(S.ligne.cfg) !== jeu) return;
    const t0 = performance.now(); while (P.length < W.length && performance.now() - t0 < 40) { const d = clone(c); d.mode = 'kanban'; d.wip = W[P.length]; P.push({ w: d.wip, ...Calc.simuler(d, 20) }); }
    if (P.length < W.length) { z.innerHTML = `<p class="mute" role="status">${P.length} niveaux d’encours simulés sur ${W.length}</p>`; return setTimeout(suite); }
    const fin = P.at(-1).th, bon = P.find(p => p.th >= .95 * fin), l = Math.max(280, z.parentElement.clientWidth), hi = Math.max(t.rb, ...P.map(p => p.th)) * 1.12;
    z.innerHTML = `<section role="status"><h3>${pl(bon.w, 'pièce')} en cours suffisent pour 95 % de la cadence maximale</h3>${courbe(l, 250, [{ p: P.map(p => [p.w, p.th]), c: '--trav', w: 3 }], { titre: 'Cadence selon l’encours autorisé', x0: 0, x1: W.at(-1), y0: 0, y1: hi, ty: ticks(0, hi, 4), tx: ticks(0, W.at(-1), 5), h: [{ v: t.rb, c: '--mute', t: 'cadence du goulot' }], pt: [{ x: bon.w, y: bon.th, c: '--acc', r: 7 }] })}<p class="mute">En abscisse, le nombre maximal de pièces dans la ligne. En ordonnée, les pièces par heure. Avec ${bon.w} en cours, la traversée est de ${f(bon.lt / 60)} min ; avec ${P.at(-1).w}, elle est de ${f(P.at(-1).lt / 60)} min pour ${f(fin - bon.th)} pièces/h de plus.</p></section>`;
  })();
}

// ===== Tout est relié : chaque outil lit la ligne commune =====
let memo = [null, null], vu = {};
const relie = id => !S.exo[id] && !S.libre[id];
function tout() { const c = JSON.stringify([S.usine, S.ligne.cfg]); if (memo[0] !== c) memo = [c, Usine.deriver(S.usine, S.ligne.cfg)]; return memo[1]; }
const donnees = id => relie(id) ? tout().D[id] : S[id];
const prod = () => Usine.PRODUITS[S.usine.pid], FEM = new Set(['machines à café', 'chaises', 'trottinettes', 'cartes', 'paires']);
const nomLot = () => S.ligne.mission ? 'pièces' : prod().des, accord = () => S.ligne.mission || FEM.has(prod().des) ? 'ées' : 'és';
function produit(pid) { // une autre ligne, donc une autre usine : tous les outils se relient à elle
  const { u, cfg } = Usine.creer(pid), l = S.ligne; S.usine = u; Object.assign(l, { cfg, sel: Usine.PRODUITS[pid].sel, mission: '', libre: null, ref: null });
  S.exo = {}; S.bak = {}; S.libre = {}; rendre(); if (S.tab === 'ligne') { $('#pnom').classList.remove('neuf'); void $('#pnom').offsetWidth; $('#pnom').classList.add('neuf'); }
}
function majProduit() { const m = MISSIONS[S.ligne.mission]; $('#prang').textContent = m ? 'Mission' : `Ligne ${S.usine.pid + 1} sur ${Usine.PRODUITS.length}`; $('#pnom').textContent = m ? m.nom : prod().nom; $('#pphr').textContent = m ? 'Une ligne en difficulté, avec un budget limité.' : prod().phr; }

// q : la question que se pose l'industriel ; but : à quoi sert l'outil ; rep : la réponse courte ; recu : ce qui vient d'ailleurs ; suite : ce que l'outil alimente
const INFO = {
previsions: { titre: (r, d) => `Prochaine semaine : ${f(r.v.fut[0][1], 0)} ${nomLot()}`, q: 'Combien va-t-on vendre ?', but: 'Tout part de là. Une prévision trop basse vide les rayons, une prévision trop haute remplit l’entrepôt. L’outil compare cinq méthodes et garde celle qui s’est le moins trompée.',
  rep: (r, d) => `${f(r.v.fut[0][1], 0)} ${nomLot()} la semaine prochaine`,
  recu: () => [['Ventes des 16 dernières semaines', `autour de ${f(tout().sem, 0)} par semaine`, 'ligne']], suite: ['Ces quantités deviennent le programme de production.', 'mrp'],
  lire: (r, d) => `En moyenne, cette méthode s’est trompée de ${pc(r.v.mape)} sur les dernières semaines. La courbe rouge est la prévision, ses points sont le futur.`,
  form: () => `<div class="champs">${champ('usine.prev.n', 'Moyenne mobile (semaines)')}${champ('usine.prev.s', 'Semaines par saison')}${champ('usine.prev.alpha', 'Alpha, poids du récent')}${champ('usine.prev.beta', 'Bêta, poids de la tendance')}</div>` },
abc: { q: 'Quels composants surveiller en premier ?', but: 'On ne peut pas tout suivre de près. Quelques composants portent presque toute la valeur achetée : ce sont eux qu’il faut négocier, compter et sécuriser. C’est l’analyse ABC, ou loi de Pareto.',
  rep: r => `${r.L.filter(x => x.cl === 'A').map(x => x.nom).join(', ')} : ${pc(r.cl[0].pv, 0)} de la valeur achetée`,
  recu: () => [['Production annuelle', `${f(S.ligne.cfg.dem * 250, 0)} ${nomLot()}`, 'ligne']], suite: ['Le stock se dimensionne composant par composant, en commençant par la classe A.', 'stocks'],
  lire: r => `${pl(r.cl[0].n, 'composant')} de classe A à suivre de près, ${pl(r.cl[2].n, 'composant')} de classe C à commander en gros sans y passer de temps.`,
  form: () => `${table('usine.comps', [{ k: 'nom', t: 'Composant', w: '40%' }, { k: 'qte', t: 'Par produit', num: 1 }, { k: 'prix', t: 'Prix (€)', num: 1 }], 'Ajouter un composant')}<div class="champs">${champ('usine.abc.sa', 'Seuil de la classe A (%)')}${champ('usine.abc.sb', 'Seuil de la classe B (%)')}</div>` },
stocks: { q: 'Quand recommander, et combien ?', but: 'Commander souvent coûte en transport et en temps, stocker beaucoup immobilise de l’argent. L’outil trouve la quantité la moins chère et le niveau qui doit déclencher la commande.',
  rep: (r, d) => `${esc(d.comp)} : commander ${f(r.Q, 0)} pièces, ${f(r.N, 0)} fois par an`,
  recu: d => [['Besoin annuel', `${f(d.D, 0)} pièces`, 'ligne'], ['Prix', `${f(d.tranches[0].p, 2)} €`, 'abc'], ['Délai', pl(d.L, 'jour'), 'mrp'], ['Incertitude', `± ${f(d.sig, 0)} par jour`, 'previsions']], suite: ['Les stocks disponibles entrent dans le calcul des besoins.', 'mrp'],
  lire: (r, d) => `Le délai est de ${pl(d.L, 'jour')} : on consomme ${f(r.dj * d.L, 0)} pièces en attendant la livraison. On y ajoute ${f(r.ss, 0)} pièces de sécurité, pour les semaines où la vente dépasse la prévision.`,
  form: () => `<label>Composant étudié<select id="usine-stk-comp" data-k="usine.stk.comp">${S.usine.comps.map((c, i) => `<option value="${i}"${+S.usine.stk.comp === i ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label><div class="champs">${champ('usine.stk.S', 'Coût d’une commande (€)')}${champ('usine.stk.taux', 'Coût de possession (% par an)')}${champ('usine.stk.serv', 'Taux de service visé (%)')}</div>` },
mrp: { q: 'Que faut-il commander, et cette semaine ?', but: 'Pour livrer à temps, chaque composant doit être lancé assez tôt. Le MRP (calcul des besoins) part des ventes prévues, retire le stock et remonte les délais.',
  rep: r => r.al.length ? `${pl(r.al.length, 'commande')} déjà en retard : ${[...new Set(r.al.map(a => esc(r.noms[a.i]).toLowerCase()))].join(', ')}` : `${pl(r.R.reduce((a, x) => a + (x.lan[0] ? 1 : 0), 0), 'commande')} à lancer dès cette semaine`,
  recu: d => [['Ventes prévues, semaine 1', f(+d.pdp[0].q.split(' ')[0]), 'previsions'], ['Composants et quantités', pl(S.usine.comps.length, 'article'), 'abc']], suite: ['Une fois les pièces commandées, il faut répartir le travail entre les postes.', 'equilibrage'],
  lire: r => r.al.length ? `Une commande en retard aurait dû partir avant aujourd’hui : le stock ne couvre pas le délai du fournisseur. Il faut livrer en urgence, ou décaler la production.` : `Chaque ligne du tableau donne la quantité à lancer et la semaine où le faire. Le stock actuel couvre les délais.`,
  form: () => `<div class="moyen">${table('usine.comps', [{ k: 'nom', t: 'Composant', w: '26%' }, { k: 'delai', t: 'Délai (sem.)', num: 1 }, { k: 'stock', t: 'En stock', num: 1 }, { k: 'secu', t: 'Sécurité', num: 1 }, { k: 'lot', t: 'Lot', num: 1 }])}</div><div class="champs">${champ('usine.fini.stock', 'Produits finis en stock')}${champ('usine.fini.delai', 'Délai d’assemblage (sem.)')}</div>` },
equilibrage: { q: 'Combien de postes faut-il ?', but: 'Si un poste a trop de travail, les autres l’attendent. L’équilibrage répartit les tâches pour que personne ne dépasse le rythme imposé par la demande, avec le moins de postes possible.',
  rep: r => { const n = S.ligne.cfg.postes.length, k = r.postes.length; return `${pl(k, 'poste')}${k < n ? `, contre ${n} aujourd’hui` : k > n ? `, il en manque ${k - n}` : ', comme aujourd’hui'}`; },
  recu: () => [['Goulot actuel', esc(S.ligne.cfg.postes[tout().g].nom), 'ligne']], suite: ['Les postes sont prêts, reste à choisir quelle commande passe d’abord.', 'ordonnancement'],
  lire: (r, d) => `Pour tenir la demande, une pièce doit sortir toutes les ${f(r.C)} secondes. Chaque barre montre le travail d’un poste : la partie vide est du temps d’attente.`,
  form: d => `<div class="champs">${champ('ligne.cfg.dem', 'Demande par jour')}${champ('ligne.cfg.h', 'Heures ouvertes par jour')}</div><p class="mute">Modifier une durée ici change aussi la machine sur la ligne.</p><table class="saisie"><thead><tr><th style="width:9%"></th><th>Tâche</th><th style="width:27%">Durée (s)</th></tr></thead><tbody>${d.t.map(x => `<tr><td><b>${x.nom}</b></td><td>${esc(x.lib)}<br><span class="mute">${esc(x.poste)}</span></td><td><input id="ta-${x.i}-${x.j}" data-tache="${x.i}.${x.j}" data-num inputmode="decimal" autocomplete="off" aria-label="Durée de ${esc(x.lib)}" value="${aff(x.d)}"></td></tr>`).join('')}</tbody></table>` },
ordonnancement: { q: 'Quelle commande passer en premier ?', but: 'Les mêmes commandes, dans un autre ordre, finissent plus tôt ou plus tard. L’outil compare plusieurs règles et montre le planning des machines, appelé diagramme de Gantt.',
  rep: (r, d) => { const s = r.R.find(q => q.id === 'saisi'); return `Ordre ${r.v.ordre.map(j => esc(d.t[j].nom)).join(', ')}${s.cmax > r.v.cmax ? ` : ${f(s.cmax - r.v.cmax)} min gagnées` : ''}`; },
  recu: () => [['Commandes du jour', `${f(S.ligne.cfg.dem)} ${nomLot()} à répartir`, 'ligne'], ...S.ligne.cfg.postes.map((p, i) => [`M${i + 1}, ${esc(p.nom)}`, `${f(p.ct)} s par pièce`, 'ligne'])], suite: ['Le planning suppose des machines qui tournent bien. Le TRS vérifie.', 'trs'],
  lire: (r, d) => `Dernière commande terminée après ${f(r.v.cmax)} min${r.v.nret ? `, avec ${pl(r.v.nret, 'commande')} hors délai` : ', toutes dans les délais'}. Chaque ligne du planning est une machine, chaque bloc une commande.`,
  form: () => table('usine.cmd', [{ k: 'nom', t: 'Commande' }, { k: 'part', t: 'Part du jour (%)', num: 1 }, { k: 'dl', t: 'À finir avant (min)', num: 1 }]) },
trs: { q: 'La machine produit-elle ce qu’elle devrait ?', but: 'Une machine ouverte 8 heures ne produit jamais 8 heures. Le TRS (taux de rendement synthétique) mesure ce qui reste après les pannes, les attentes et les rebuts.',
  rep: (r, d) => `${esc(S.ligne.cfg.postes[d.im].nom)} : ${pc(r.trs, 0)} du temps vraiment utile`,
  recu: d => [['Ouverture', `${f(d.to)} min`, 'ligne'], ['Arrêts subis', `${f(d.ar, 0)} min`, 'ligne'], ['Temps par pièce', `${f(d.tc, 1)} s`, 'ligne'], ['Pièces produites', f(d.nt), 'ligne'], ['Rebuts', f(d.nr), 'qualite']], suite: ['Les rebuts viennent du contrôle qualité.', 'qualite'],
  lire: (r, d) => `Sur ${f(r.tR, 0)} minutes prévues, la machine en a passé ${f(r.tU, 0)} à faire de bonnes pièces. Une usine bien tenue vise souvent autour de 85 %.`,
  form: () => `<label>Machine étudiée<select id="usine-trs-m" data-k="usine.trs.m"><option value="">Le goulot, automatiquement</option>${S.ligne.cfg.postes.map((p, i) => `<option value="${i}"${String(S.usine.trs.m) === String(i) ? ' selected' : ''}>${esc(p.nom)}</option>`).join('')}</select></label><div class="champs">${champ('usine.trs.ap', 'Arrêts prévus : pauses, réglages (min)')}</div>` },
qualite: { q: 'Le produit est-il conforme, et le restera-t-il ?', but: 'Contrôler chaque pièce coûte cher et arrive trop tard. On mesure quelques pièces par heure et on réagit dès que le procédé dérive, avant de produire des rebuts.',
  rep: r => r.al.length ? 'Le procédé dérive, il faut chercher la cause' : `Procédé stable${r.cpk < 1 ? ' mais trop dispersé' : ''}, ${r.ppm < 1 ? 'moins d’un défaut' : pl(Math.round(r.ppm), 'défaut')} par million`,
  recu: () => [['Cote suivie', `${S.usine.qual.cote} (${S.usine.qual.unite})`, 'ligne']], suite: ['Les machines s’arrêtent aussi pour panne : combien de techniciens faut-il ?', 'attente'],
  lire: r => r.al.length ? 'Un point est sorti des limites rouges : quelque chose a changé dans le procédé, même si les pièces semblent encore bonnes.' : `Tous les points restent entre les limites rouges : rien d’anormal.${r.cpk < 1 ? ' Mais les pièces varient trop par rapport à la tolérance, d’où des rebuts.' : r.cpk < 1.33 ? ' La marge avec la tolérance reste mince.' : ''}`,
  form: () => `<div class="champs">${champ('usine.qual.li', 'Minimum accepté')}${champ('usine.qual.ls', 'Maximum accepté')}</div>${zone('usine.qual.txt', 'Mesures : cinq pièces par ligne, une ligne par heure', 11)}` },
attente: { q: 'Combien de techniciens de maintenance ?', but: 'Quand deux machines tombent en panne en même temps, la seconde attend. Trop peu de techniciens et la ligne s’arrête, trop et ils attendent. La théorie des files d’attente donne le bon nombre.',
  rep: r => `${pl(r.best.c, 'technicien')}, pour ${f(r.best.wq * 60)} min d’attente par panne`,
  recu: d => [['Pannes', `${f(d.lam, 1)} par heure ouverte`, 'ligne'], ['Réparation', '5 min en moyenne', 'ligne']], suite: ['La capacité restante se partage entre les versions du produit.', 'pl'],
  lire: (r, d) => r.v ? `Les techniciens sont occupés ${pc(r.v.r, 0)} du temps. Ajouter quelqu’un réduit l’attente, mais coûte ${f(d.cs, 0)} € de plus par heure.` : 'Les pannes arrivent plus vite qu’on ne les répare.',
  form: () => `<div class="champs">${champ('usine.mnt.c', 'Techniciens présents')}${champ('usine.mnt.cs', 'Coût d’un technicien (€/h)')}${champ('usine.mnt.ca', 'Coût d’une machine arrêtée (€/h)')}</div>` },
pl: { titre: r => r.o ? `Fabriquer ${INFO.pl.rep(r)}` : '', q: 'Quelle version du produit fabriquer ?', but: 'La version haut de gamme rapporte plus mais occupe plus longtemps les machines. L’outil cherche le mélange qui rapporte le plus sans dépasser la capacité. C’est la programmation linéaire.',
  rep: r => r.o ? `${f(Math.floor(r.o.x + 1e-6))} ${esc(S.usine.v[0].nom)} et ${f(Math.floor(r.o.y + 1e-6))} ${esc(S.usine.v[1].nom)} par jour` : 'Aucun mélange possible',
  recu: d => d.k.map((k, i) => [`C${i + 1}, ${esc(k.lib)}`, f(k.r), 'ligne']), suite: ['Et si la ligne ne suffit plus, combien de temps pour en installer une autre ?', 'pert'],
  lire: r => r.o ? `Ce mélange rapporte ${f(r.o.z, 0)} € par jour. La zone jaune contient tout ce que l’usine peut faire, le point rouge est le meilleur choix.` : '',
  form: () => `<p class="mute">x compte la version ${esc(S.usine.v[0].nom)}, y la version ${esc(S.usine.v[1].nom)}.</p><div>${table('usine.v', [{ k: 'nom', t: 'Version', w: '30%' }, { k: 'marge', t: 'Marge (€)', num: 1 }, { k: 'f1', t: 'Temps machine (×)', num: 1 }, { k: 'max', t: 'Ventes max (%)', num: 1 }])}</div>` },
pert: { q: 'En combien de temps installer cette ligne ?', but: 'Un projet ne dure pas la somme de ses tâches : certaines avancent en parallèle. Le PERT repère celles dont le moindre retard décale tout, et la probabilité de tenir la date.',
  rep: (r, d) => `${f(r.T, 0)} jours, surtout pour ${esc(d.t[r.chemin.reduce((a, b) => r.d[b] > r.d[a] ? b : a)].lib.toLowerCase())}`,
  recu: d => [['Machines à installer', pl(S.ligne.cfg.postes.length, 'poste'), 'ligne'], ...d.t.map(x => [x.nom, esc(x.lib), ''])], suite: ['Le tour est complet. Retour à la ligne.', 'ligne'],
  lire: (r, d) => `En rouge, les étapes critiques : un jour de retard sur l’une décale tout le projet d’un jour. Les autres ont de la marge, en jaune.`,
  form: () => `<div class="champs">${champ('usine.pert.X', 'Date visée (jours)')}</div><p class="mute">Pour chaque étape : durée au mieux, probable, au pire, en jours.</p><div>${table('usine.pert.t', [{ k: 'nom', t: 'Étape', w: '40%' }, { k: 'a', t: 'Au mieux', num: 1 }, { k: 'm', t: 'Probable', num: 1 }, { k: 'b', t: 'Au pire', num: 1 }])}</div>` }
};
const ETAPES = [['Prévoir et acheter', ['previsions', 'abc', 'stocks', 'mrp']], ['Produire', ['equilibrage', 'ordonnancement', 'trs', 'qualite']], ['Décider et améliorer', ['attente', 'pl', 'pert']]];
const nomOutil = id => id === 'ligne' ? 'Ligne' : T[id].nom;
function reponse(id) { const d = tout().D[id], r = T[id].calc(d); try { return r.err ? 'À revoir : ' + esc(r.err) : INFO[id].rep(r, d); } catch { return 'Ouvrir l’outil'; } }
function reponses() {
  return `<section id="chaine"><h2>Ce que cette ligne décide pour toute l’usine</h2><p class="mute">Onze questions, onze réponses calculées à partir de la ligne. Changez un réglage : celles qui en dépendent s’allument.</p>${ETAPES.map(([t, L]) => `<div class="etape"><h3>${t}</h3>${L.map(id => `<a class="rep" href="#${id}" data-rep="${id}"><span class="qu">${INFO[id].q.replace(/ \?/, '\u00a0?')}</span><b>${reponse(id)}</b><span class="ou">${nomOutil(id)}</span></a>`).join('')}</div>`).join('')}</section>`;
}
function signaler() { document.querySelectorAll('[data-rep]').forEach(a => { const id = a.dataset.rep, t = a.querySelector('b').textContent; if (vu[id] !== undefined && vu[id] !== t) a.classList.add('bouge'); vu[id] = t; }); } // la réponse qui vient de changer s'allume
const repris = (id, d) => `<h3>Repris automatiquement</h3><dl class="repris">${INFO[id].recu(d).map(([n, v, src]) => `<div><dt>${n}</dt><dd>${v}</dd>${src ? `<a href="#${src}">${nomOutil(src)}</a>` : ''}</div>`).join('')}</dl>`;
function habiller(id, h, r, d) { // une phrase pour lire le résultat, et les mots du terrain à la place de ceux du cours
  if (!relie(id)) return h;
  const v = INFO[id].titre?.(r, d); if (v) h = h.replace(/<p class="verdict">.*?<\/p>/, () => `<p class="verdict">${v}</p>`);
  const i = h.indexOf('</p>') + 4; h = h.slice(0, i) + `<p>${INFO[id].lire(r, d)}</p>` + h.slice(i);
  if (id !== 'attente') return h;
  return h.replace(/clients présents/g, 'machines arrêtées').replace(/clients dans la file/g, 'machines qui attendent').replace(/clients/g, 'machines').replace(/serveur/g, 'technicien').replace(/attente dans la file/g, 'attente avant réparation');
}
function pageOutil(id) {
  const t = T[id], I = INFO[id], l = relie(id), c = S.ligne.cfg, ex = !!S.exo[id];
  const tete = l ? `<h2>${I.q}</h2><p><b>${t.nom}.</b> ${I.but}</p>` : `<h2>${t.titre}</h2><p class="mute">${t.sous}</p>`;
  const bande = l ? `<div class="bande"><p><b>${S.ligne.mission ? 'Mission : ' + MISSIONS[S.ligne.mission].nom : prod().nom}</b><span>${f(c.dem)} par jour, ${pl(c.postes.length, 'poste')}, goulot : ${ligneOk() ? esc(c.postes[tout().g].nom) : '–'}</span></p><div class="rang"><a class="bt" href="#ligne">Modifier la ligne</a><button data-a="regen">Régénérer une autre ligne</button></div></div>`
    : ex ? '' : `<div class="bande"><p><b>Vos propres données</b><span>Cette page ne suit plus la ligne de production.</span></p><div class="rang"><button data-a="relier">Relier à la ligne</button></div></div>`;
  const etu = `<div class="rang"><button data-a="exo">M’entraîner sur un énoncé</button>${l ? '<button data-a="libre">Saisir mes propres données</button>' : '<button data-a="exemple">Remettre l’exemple du cours</button>'}</div>`;
  const form = l ? `<div id="repris"></div><div class="pile"><h3 style="margin:0">À régler ici</h3>${I.form(donnees(id))}</div>${volet('etu', 'Pour les étudiants', etu)}` : `${t.form(S[id])}${ex ? '' : etu}`;
  return `${bande}<div class="intro">${tete}</div><div class="duo${ex ? '' : ' res'}"><div class="pile" id="form">${form}</div><div class="pile"><div id="exo">${carteExo(id)}</div><div class="pile" id="out"></div></div></div>${l ? `<a class="suite" href="#${I.suite[1]}"><span>${I.suite[0]}</span><b>${I.suite[1] === 'ligne' ? 'Revoir la ligne' : INFO[I.suite[1]].q}</b></a>` : ''}`;
}

// ===== Entraînement =====
function carteExo(id) {
  const e = S.exo[id]; if (!e) return '';
  const r = T[id].calc(donnees(id)), Q = r.err ? [] : T[id].exo.q(r, S[id]);
  return `<section class="exo"><div><h3 style="margin:0 0 4px">À vous de calculer</h3><p>L’énoncé est dans les données saisies. ${id === 'pert' ? 'Les durées sont symétriques, la moyenne se lit tout de suite.' : ''}</p></div><div class="champs">${Q.map(([t], i) => `<label>${t}<input id="exo-${id}-${i}" data-e="${i}" inputmode="decimal" autocomplete="off" value="${esc(e.rep[i] ?? '')}"></label>`).join('')}</div><p class="res" id="exores" role="status"></p><div class="rang"><button class="pri" data-a="verif">Vérifier</button><button data-a="corr">${e.vu ? 'Cacher la correction' : 'Voir la correction'}</button><button data-a="exo">Autre énoncé</button><button data-a="finexo">Quitter l’exercice</button></div></section>`;
}

// ===== Espace privé : contenu chiffré (AES-256-GCM), déchiffré dans le navigateur avec le mot de passe =====
let extra = null;
const JETON = 'atelier-prive', oct = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)), b64 = u => btoa(String.fromCharCode(...u));
const vuePrive = () => `<div><h2>Accès privé</h2><p class="mute">Cette partie est réservée à Ahmed Jabri.</p></div>${extra ? '<div class="rang"><button data-a="fermer">Verrouiller</button></div>' : '<form id="porte" class="pile"><input type="text" name="username" autocomplete="username" value="atelier" hidden><label>Mot de passe<input id="mdp" type="password" autocomplete="current-password" required></label><p class="err" id="refus" role="alert" hidden></p><div class="rang"><button class="pri">Ouvrir</button></div></form>'}`;
async function cle(mdp, c) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp.trim().normalize('NFC')), 'PBKDF2', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: oct(c.sel), iterations: c.tours }, k, 256)); }
async function ouvrir(donner) { // donner(coffre) renvoie la clé ; échoue si elle est fausse
  const rep = await fetch('prive.json', { cache: 'no-cache' }); if (!rep.ok) throw new Error('reseau');
  const c = await rep.json(), brut = await donner(c), k = await crypto.subtle.importKey('raw', brut, 'AES-GCM', false, ['decrypt']);
  const code = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: oct(c.iv) }, k, oct(c.data)));
  extra = new Function('$', 'esc', 'f', 'pc', 'lire', 'clone', 'T', 'DEF', 'S', 'rendre', 'garder', code)($, esc, f, pc, lire, clone, T, DEF, () => S, rendre, garder);
  Object.assign(A, extra.actions); VUES.push(...Object.keys(extra.vues));
  for (const [id, nom] of Object.entries(extra.noms)) document.querySelectorAll('.tete a[href="#ligne"]').forEach(a => a.after(Object.assign(document.createElement('a'), { href: '#' + id, textContent: nom })));
  try { sessionStorage.setItem(JETON, b64(brut)); } catch { }
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'porte') return; e.preventDefault();
  const b = e.target.querySelector('button'), r = $('#refus'), m = $('#mdp').value; b.disabled = true; b.textContent = 'Ouverture'; r.hidden = true;
  try { await ouvrir(c => cle(m, c)); location.hash = Object.keys(extra.vues)[0]; }
  catch (x) { r.textContent = x.name === 'OperationError' ? 'Mot de passe incorrect.' : 'Impossible d’ouvrir cette partie. Vérifiez votre connexion et réessayez.'; r.hidden = false; b.disabled = false; b.textContent = 'Ouvrir'; $('#mdp').select(); }
});

// ===== Rendu =====
const vue = $('#vue'), VUES = ['ligne', 'prive', 'formulaire', ...Object.keys(T)];
let cache = null;
function rendre() { // tout l'onglet
  const id = S.tab; document.querySelectorAll('.tete a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('#scene').hidden = id !== 'ligne'; if (id === 'ligne') majProduit();
  if (id === 'formulaire') { vue.innerHTML = `<div><h2>Formulaire</h2><p class="mute">Toutes les formules utilisées sur le site, outil par outil.</p></div><label>Chercher une formule<input id="cherche" type="search" autocomplete="off" placeholder="marge, Wilson, Cpk"></label><div class="forms" id="fl">${listeFormules('')}</div>`; return; }
  if (id === 'prive') { vue.innerHTML = vuePrive(); return; }
  if (extra?.vues[id]) { vue.innerHTML = extra.vues[id](); return; }
  if (id === 'ligne') { vue.innerHTML = `<div id="mission"></div><div class="duo res fixe"><div id="form">${formLigne()}</div><div class="pile" id="out"></div></div>`; vu = {}; relancer(); faits0 = L.fait; majBoutons(); }
  else vue.innerHTML = pageOutil(id);
  sortie();
}
function sortie() { // résultats seulement, la saisie garde le focus
  const id = S.tab, o = $('#out'), e = S.exo[id]; if (!o) return;
  const vides = [...$('#form').querySelectorAll('[data-num]')].filter(i => !isFinite(lire(i.value))); $('#form').querySelectorAll('[data-num]').forEach(i => i.toggleAttribute('aria-invalid', false)); vides.forEach(i => i.setAttribute('aria-invalid', 'true'));
  if (vides.length) { o.innerHTML = '<p class="err">Il manque un nombre dans la case encadrée.</p>'; return; }
  if (id !== 'ligne' && relie(id) && !ligneOk()) { o.innerHTML = '<p class="err">La demande doit être positive et l’ouverture entre 0 et 24 h.</p>'; return; }
  const d = id === 'ligne' ? null : donnees(id), r = id === 'ligne' ? calcLigne() : T[id].calc(d); if (id === 'ligne') bilan = r.err ? null : r;
  if (id !== 'ligne' && e && !e.vu) { o.innerHTML = ''; return; }
  o.innerHTML = r.err ? `<p class="err">${esc(r.err)}</p>` : id === 'ligne' ? sortieLigne(r) : habiller(id, T[id].sortie(r, d, Math.max(280, o.parentElement.clientWidth)), r, d);
  if (id !== 'ligne' && relie(id)) $('#repris').innerHTML = repris(id, d);
  if (id === 'ligne') signaler();
  if (!r.err && id !== 'ligne') o.insertAdjacentHTML('beforeend', '<div class="rang"><button data-a="copier">Copier ces résultats</button></div>');
  if (id === 'ligne' && L) dessiner();
}
function majBoutons() { $('#pause').textContent = pause ? 'Lancer' : 'Pause'; document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.ligne.vit)); }
let ts, tl; const garder = () => { clearTimeout(ts); ts = setTimeout(() => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { } }, 250); };
const majLigne = () => { clearTimeout(tl); tl = setTimeout(() => { if (S.tab !== 'ligne') return; const c = S.ligne.cfg; if (c.dem > 0 && c.h > 0) { relancer(); faits0 = L.fait; } sortie(); }, 120); };

// ===== Actions =====
const A = {
  courbeligne: courbeLigne, fermer: () => { try { sessionStorage.removeItem(JETON); } catch { } location.hash = 'ligne'; location.reload(); },
  sauver: () => { const s = S.ligne; let i = s.sc.length + 1; while (s.sc.some(q => q.nom === 'Scénario ' + i)) i++; s.sc.push({ nom: 'Scénario ' + i, u: clone(S.usine), cfg: clone(s.cfg), th: bilan.th, lt: bilan.lt, wip: bilan.wip }); sortie(); },
  charger: d => { const s = S.ligne; s.cfg = clone(s.sc[+d.i].cfg); if (s.sc[+d.i].u) S.usine = clone(s.sc[+d.i].u); s.sel = Math.min(s.sel, s.cfg.postes.length - 1); rendre(); }, jeter: d => { S.ligne.sc.splice(+d.i, 1); sortie(); },
  copier: async () => { const o = $('#out'), b = o.querySelector('[data-a=copier]'), t = [T[S.tab]?.titre || 'Ligne de production', ...[...o.querySelectorAll('.verdict,.kpi>div,h3,li,tr')].map(e => e.matches('.kpi>div') ? `${e.querySelector('dt').textContent} : ${e.querySelector('dd').textContent}` : e.tagName === 'TR' ? [...e.cells].filter(c => !c.querySelector('button')).map(c => c.innerText.replace(/\n/g, ' ')).join('\t') : (e.tagName === 'H3' ? '\n' : '') + e.textContent)].join('\n'); try { await navigator.clipboard.writeText(t); b.textContent = 'Copié'; } catch { b.textContent = 'La copie est bloquée par ce navigateur'; } },
  moins: d => { const T = lien(S, d.b); if (T.length > 1) T.splice(+d.i, 1); rendre(); },
  plus: d => { const T = lien(S, d.b); T.push(NOUV[d.b](T)); rendre(); $(`#${d.b.replace(/\./g, '-')}-${T.length - 1}-${{ 'stocks.tranches': 'q', 'pl.k': 'a' }[d.b] || 'nom'}`)?.focus({ preventScroll: true }); },
  mach: d => { S.ordonnancement.m = +d.i; S.ordonnancement.choix = ''; rendre(); },
  regen: () => produit((S.usine.pid + 1) % Usine.PRODUITS.length), origine: () => produit(S.usine.pid),
  poste: d => { S.ligne.sel = +d.i; $('#form').innerHTML = formLigne(); sortie(); $(`[data-a=poste][data-i="${d.i}"]`)?.focus({ preventScroll: true }); },
  libre: () => { const id = S.tab, d = clone(donnees(id)); if (id === 'ordonnancement') { d.m = Math.min(5, d.m); d.t.forEach(x => { while (x.p.length < 5) x.p.push(5); }); } S[id] = d; S.libre[id] = 1; rendre(); scrollTo(0, 0); },
  relier: () => { delete S.libre[S.tab]; rendre(); scrollTo(0, 0); },
  exemple: () => { S[S.tab] = DEF()[S.tab]; rendre(); },
  simuler: () => { const e = donnees('equilibrage'), r = T.equilibrage.calc(e), l = S.ligne; if (r.postes.length < 2 || r.postes.length > 8) { const o = $('[data-a=simuler]'); o.outerHTML = '<p class="mute">La simulation accepte de 2 à 8 postes.</p>'; return; } l.mission = ''; l.libre = null; l.ref = null; l.sel = 0; l.cfg = { postes: r.postes.map((p, i) => ({ nom: 'Poste ' + (i + 1), ct: +p.c.toFixed(2), cv: 15, dispo: 97, n: 1, cap: 3, t: p.t.map(k => ({ nom: e.t[k].lib || 'Tâche ' + r.noms[k], part: r.d[k] })) })), mode: 'sature', wip: 10, dem: e.dem, h: e.h }; location.hash = 'ligne'; scrollTo(0, 0); },
  mode: d => { S.ligne.cfg.mode = d.i; $('#form').innerHTML = formLigne(); sortie(); majLigne(); },
  ajposte: () => { const s = S.ligne; s.cfg.postes.splice(s.sel + 1, 0, { nom: 'Poste ' + (s.cfg.postes.length + 1), ct: 45, cv: 20, dispo: 97, n: 1, cap: 4 }); s.sel++; rendre(); },
  suposte: () => { const s = S.ligne; s.cfg.postes.splice(s.sel, 1); s.sel = Math.min(s.sel, s.cfg.postes.length - 1); rendre(); },
  ref: () => { const { th, lt, wip } = bilan; S.ligne.ref = { th, lt, wip }; sortie(); }, deref: () => { S.ligne.ref = null; sortie(); }, agir,
  mission: d => { const s = S.ligne; if (!s.mission) s.libre = clone({ cfg: s.cfg, ref: s.ref }); s.mission = d.i; s.cfg = clone(LIGNES[d.i]); s.sel = 0; s.ref = null; rendre(); scrollTo(0, 0); },
  finmission: () => { const s = S.ligne; s.mission = ''; s.cfg = s.libre?.cfg || Usine.creer(S.usine.pid).cfg; s.ref = s.libre?.ref || null; s.libre = null; s.sel = 0; rendre(); },
  exo: () => { const id = S.tab; OUV.calcul = undefined; if (!S.exo[id]) S.bak[id] = S[id]; for (let k = 0; k < 50; k++) { S[id] = { ...clone(S[id]), ...T[id].exo.gen() }; if (!T[id].calc(S[id]).err) break; } S.exo[id] = { rep: [], vu: false }; rendre(); vue.scrollIntoView(); },
  finexo: () => { const id = S.tab; S[id] = S.bak[id] || DEF()[id]; delete S.bak[id]; delete S.exo[id]; rendre(); },
  corr: d => { const e = S.exo[S.tab]; e.vu = !e.vu; document.querySelector('[data-a=corr]').textContent = e.vu ? 'Cacher la correction' : 'Voir la correction'; sortie(); },
  verif: () => { const id = S.tab, Q = T[id].exo.q(T[id].calc(S[id]), S[id]), rep = S.exo[id].rep; let ok = 0; const faux = []; Q.forEach(([t, v, tol], i) => { const x = lire(rep[i] ?? ''), b = isFinite(x) && Math.abs(x - v) <= tol + 1e-6; $(`#exo-${id}-${i}`).setAttribute('aria-invalid', !b); if (b) ok++; else faux.push(t); }); $('#exores').textContent = ok === Q.length ? 'Tout est juste. Passez à un autre énoncé.' : `${ok} sur ${Q.length}. À revoir : ${faux.join(', ')}.`; }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'), r = e.target.closest('[data-choix]'), v = e.target.closest('[data-v]');
  if (b && !b.disabled && A[b.dataset.a]) { A[b.dataset.a](b.dataset); garder(); }
  else if (r) { if (relie(S.tab)) S.usine.choix[S.tab] = r.dataset.choix; else S[S.tab].choix = r.dataset.choix; sortie(); garder(); }
  else if (v) { S.ligne.vit = +v.dataset.v; pause = false; majBoutons(); garder(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.choix) { e.target.click(); } });
document.addEventListener('input', e => {
  const i = e.target, d = i.dataset;
  if (i.id === 'cherche') { $('#fl').innerHTML = listeFormules(i.value); return; }
  if (i.id === 'mdp') return;
  if (extra?.saisie(i, d)) return;
  if (d.e !== undefined) { S.exo[S.tab].rep[+d.e] = i.value; i.removeAttribute('aria-invalid'); }
  else if (d.tache) { const [a, b] = d.tache.split('.'), p = S.ligne.cfg.postes[a], L = Usine.taches(p).map(x => ({ nom: x.nom, part: x.d })), v = lire(i.value); if (v > 0) { L[b].part = v; p.t = L; p.ct = +(L.reduce((s, x) => s + x.part, 0) * p.n).toFixed(1); } sortie(); }
  else if (d.p) { const q = PARAMS.find(p => p[0] === d.p); S.ligne.cfg.postes[S.ligne.sel][d.p] = +i.value; i.previousElementSibling.textContent = q[5](+i.value); majLigne(); }
  else if (d.w) { S.ligne.cfg.wip = +i.value; i.previousElementSibling.textContent = pl(+i.value, 'pièce'); majLigne(); }
  else if (d.k) { const v = 'num' in d ? lire(i.value) : i.value; poser(S, d.k, v); if (S.tab === 'ligne') { if (d.k.endsWith('nom')) { $('#form h3').textContent = 'Machine choisie : ' + i.value; $(`[data-a=poste][data-i="${S.ligne.sel}"]`).textContent = i.value; } majLigne(); } else sortie(); }
  garder();
});
$('#pause').addEventListener('click', () => { pause = !pause; majBoutons(); });
toile.addEventListener('click', e => { const b = toile.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let k = 0, m = 1e9; geo.pos.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; k = i; } }); S.ligne.sel = k; $('#form').innerHTML = formLigne(); sortie(); garder(); if (innerWidth < 960) $('#form').scrollIntoView({ behavior: 'smooth' }); });
document.addEventListener('click', e => { const v = e.target.closest('.volet>summary')?.parentElement; if (v) OUV[v.dataset.det] = !v.open; });
const aller = () => { const h = location.hash.slice(1); S.tab = VUES.includes(h) ? h : 'ligne'; $('#menu').open = false; rendre(); garder(); };
addEventListener('hashchange', () => { aller(); scrollTo(0, 0); });
let larg = 0; const ro = new ResizeObserver(() => { const w = vue.clientWidth; if (Math.abs(w - larg) < 2) return; const prem = !larg; larg = w; if (prem) return; if (S.tab === 'ligne') { tracer(); vus.clear(); placer(1e9); dessiner(); } else sortie(); }); ro.observe(vue);

// ===== Démarrage =====
function demarrer(d) {
  let s = d && d.v === 1 ? d : null;
  if (!s) try { s = JSON.parse(localStorage.getItem(CLE)); } catch { }
  if (s && s.v === 1 && s.usine && Usine.PRODUITS[s.usine.pid]) { const d0 = DEF(); S = { ...d0, ...s, ligne: { ...d0.ligne, ...s.ligne } }; }
  else try { const a = JSON.parse(localStorage.getItem(ANCIENNE)); if (a?.exam) S.exam = a.exam; } catch { } // les notes de l'ancienne version sont gardées
  const h = location.hash.slice(1); if (VUES.includes(h)) S.tab = h; if (!VUES.includes(S.tab)) S.tab = 'ligne';
  try { rendre(); } catch (x) { S = DEF(); rendre(); }
  document.fonts?.ready.then(() => S.tab === 'ligne' && dessiner());
  requestAnimationFrame(boucle);
}
const chaud = window.claude?.hot; chaud?.snapshot?.(() => S);
let jeton = null; try { jeton = sessionStorage.getItem(JETON); } catch { }
const partir = () => { if (chaud?.ready) chaud.ready(demarrer); else demarrer(chaud?.data); };
if (jeton) ouvrir(() => oct(jeton)).catch(() => { try { sessionStorage.removeItem(JETON); } catch { } }).then(partir); else partir();
}
