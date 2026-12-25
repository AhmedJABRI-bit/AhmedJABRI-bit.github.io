/* Écrit l'heure et le nombre d'invendus affichés pour chaque moment du film. Usage : node etats.js <fichier.json> */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => { const nav = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await nav.newPage();
  await p.goto(`http://localhost:${process.env.PORT || 8124}/zero-invendu/atelier/`);
  const r = await p.evaluate(async () => { const { creerScene, FIN } = await import('./scene.js'), S = creerScene(document.createElement('canvas')), n = 640;
    return { fin: FIN, etats: Array.from({ length: n }, (_, k) => { const E = S.etat(FIN * k / (n - 1)); return [Math.floor(E.h * 12) * 5, E.invendus]; }) }; });
  require('fs').writeFileSync(process.argv[2], JSON.stringify(r)); await nav.close(); })();
