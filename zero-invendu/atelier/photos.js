/* Photos et boucle vidéo de la page, hors du film. Usage : node photos.js <dossier> [nom] [passes] [échelle]
   Demande Playwright et un serveur local sur PORT (8124) à la racine du site. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs');
const [, , dos, seule, passes = 48, ech = 1] = process.argv, TOUR = 2*Math.PI/5; // durée d'un salut de la main, en secondes
const SOIR1 = 5.184, SOIR2 = 9.8767; // le même soir, vers 20 h 55, sans puis avec prévision
const VUES = {
  'soir-l': { w: 1920, h: 1080, vue: [.35, 3.1, 17, .35, 2.75, 0], images: [['avant', SOIR1, 24.2], ['apres', SOIR2, 24.2]] },
  'soir-p': { w: 1080, h: 1350, vue: [.25, 2.7, 12.6, .25, 2.55, 0], images: [['avant', SOIR1, 24.2], ['apres', SOIR2, 24.2]] },
  'salut': { w: 1080, h: 1080, vue: [-.75, 2, 7.6, -.75, 2.1, 0], passes: 24, images: Array.from({ length: 75 }, (_, k) => [String(k).padStart(3, '0'), 9.62, 40 + k*TOUR/75, TOUR/75]) },
};
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  for (const [nom, V] of Object.entries(VUES)) { if (seule && seule !== nom) continue;
    const p = await nav.newPage(); p.on('pageerror', e => console.log('ERREUR', e.message));
    await p.goto(`http://localhost:${process.env.PORT || 8124}/zero-invendu/atelier/`); await p.evaluate(() => document.fonts.load('800 40px Archivo', 'ÉA'));
    await p.evaluate(async ([w, h, vue]) => { const m = await import('./film.js'); window.film = await m.creerFilm(document.getElementById('c'), w, h); film.S.vue = vue; }, [V.w*ech, V.h*ech, V.vue]);
    fs.mkdirSync(`${dos}/${nom}`, { recursive: true });
    for (const [im, b, t, dt = 0] of V.images) { const f = `${dos}/${nom}/${im}.webp`; if (fs.existsSync(f)) continue; const t0 = Date.now();
      const d = await p.evaluate(async a => { await film.image(...a); return document.getElementById('c').toDataURL('image/webp', .97); }, [b, t, 0, dt, +(V.passes && passes > V.passes ? V.passes : passes)]);
      fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(nom, im, Date.now() - t0); }
    await p.close(); }
  await nav.close();
})();
