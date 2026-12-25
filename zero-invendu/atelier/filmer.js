/* Filme la scène. Usage : node filmer.js <montage.json> <dossier> <largeur> <hauteur> <passes> [début] [saut] [images choisies]
   Demande Playwright et un serveur local sur PORT (8124) à la racine du site. Les images déjà faites ne sont pas refaites. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs');
const [, , montage, dos, w, h, passes, debut = 0, saut = 1, liste] = process.argv, images = JSON.parse(fs.readFileSync(montage)).images, n = images.length;
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await nav.newPage({ viewport: { width: 800, height: 600 } });
  p.on('pageerror', e => console.log('ERREUR', e.message)); p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|shader/i.test(m.text()) && !/PARALLEL|parallel/.test(m.text()))) console.log(m.text().slice(0, 600)); });
  await p.goto(`http://localhost:${process.env.PORT || 8124}/zero-invendu/atelier/`); await p.evaluate(() => document.fonts.load('800 40px Archivo', 'ÉA'));
  await p.evaluate(async ([w, h]) => { const m = await import('./film.js'); window.film = await m.creerFilm(document.getElementById('c'), w, h); }, [+w, +h]);
  fs.mkdirSync(dos, { recursive: true });
  const choix = liste ? liste.split(',').map(Number) : Array.from({ length: Math.ceil((n - debut) / saut) }, (_, k) => +debut + k * saut);
  for (const i of choix) { const f = `${dos}/${String(i).padStart(4, '0')}.webp`; if (!liste && fs.existsSync(f)) continue; const t = Date.now();
    const [b, vie] = images[i], [b0, v0] = images[Math.max(0, i-1)], [b1, v1] = images[Math.min(n-1, i+1)];
    let N = +passes; if (b > 6.05 && b < 6.97) { N = Math.ceil(N*1.75); while (N%5 === 0 || N%7 === 0) N++; } // plus de passes pendant le rembobinage, où tout va vite (jamais un multiple de 5 ni de 7 : voir film.js)
    const d = await p.evaluate(async a => { await film.image(...a); return document.getElementById('c').toDataURL('image/webp', .97); }, [b, vie, (b1-b0)/2, (v1-v0)/2, N]);
    fs.writeFileSync(f + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f); console.log(i, Date.now() - t, fs.statSync(f).size); }
  await nav.close();
})();
