/* Écrit ce que la page affiche pendant le film : l'heure (en minutes) et le nombre d'invendus, dix fois par seconde, et les chapitres.
   Usage : node etats.js <montage.json> <chapitres.json>   (demande Playwright et le serveur local, comme filmer.js) */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs');
const [, , montage, sortie] = process.argv, M = JSON.parse(fs.readFileSync(montage)), PAS = 6;
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await nav.newPage();
  await p.goto(`http://localhost:${process.env.PORT || 8124}/zero-invendu/atelier/`);
  const etats = await p.evaluate(async bs => { const { creerScene } = await import('./scene.js'), S = creerScene(document.createElement('canvas')); return bs.map(b => { const E = S.etat(b); return [Math.floor(E.h*12)*5, E.invendus]; }); }, M.images.filter((_, i) => i % PAS === 0).map(x => x[0]));
  const duree = (M.images.length - 1) / M.ips; fs.writeFileSync(sortie, JSON.stringify({ duree, chapitres: M.chapitres, pas: PAS / M.ips, etats })); console.log(etats.length, 'relevés,', duree, 's'); await nav.close();
})();
