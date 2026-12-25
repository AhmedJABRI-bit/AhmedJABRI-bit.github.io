/* Usage : node filmer.js <dossier> <largeur> <hauteur> <nb images> <passes> <qualité> <début> <saut> [images choisies]
   Demande Playwright et un serveur local sur PORT (8124) à la racine du site. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs');
const [, , dos, w, h, n, passes, qual, debut = 0, saut = 1, liste] = process.argv;
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await nav.newPage({ viewport: { width: 800, height: 600 } });
  p.on('pageerror', e => console.log('ERREUR', e.message)); p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|shader/i.test(m.text()) && !/PARALLEL|parallel/.test(m.text()))) console.log(m.text().slice(0, 600)); });
  await p.goto(`http://localhost:${process.env.PORT || 8124}/zero-invendu/atelier/`); await p.evaluate(() => document.fonts.load('800 40px Archivo', 'ÉA'));
  await p.evaluate(async ([w, h]) => { const m = await import('./film.js'); window.film = await m.creerFilm(document.getElementById('c'), w, h); }, [+w, +h]);
  fs.mkdirSync(dos, { recursive: true });
  const im = liste ? liste.split(',').map(Number) : Array.from({ length: Math.ceil((n - debut) / saut) }, (_, k) => +debut + k * saut);
  for (const i of im) { const f = `${dos}/${String(i).padStart(3, '0')}.webp`; if (!liste && fs.existsSync(f)) continue; const t = Date.now();
    const d = await p.evaluate(async ([i, n, N, q, pas]) => { const c = document.getElementById('c'); await film.image(film.FIN * i / (n - 1), N, film.FIN / pas); return c.toDataURL('image/webp', q); }, [i, +n, +passes, +qual, +(process.env.FLOU || n - 1)]);
    fs.writeFileSync(f + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f); console.log(i, Date.now() - t, fs.statSync(f).size); }
  await nav.close();
})();
