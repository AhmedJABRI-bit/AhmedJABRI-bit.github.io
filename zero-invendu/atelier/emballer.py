"""Range les images filmées en paquets pour la page.
Usage : python3 emballer.py <dossier ordinateur> <dossier téléphone> <etats.json> <dossier film> [qualité ordi] [qualité tél.]"""
import glob, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
TAILLES = {'d': (1280, 720), 'm': (640, 1138)}; TRONCON = 80
def encode(a):
    f, q, t = a; im = Image.open(f).convert('RGB').resize(t, Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=5); return im.size, b.getvalue()
def main():
    d, m, etats, sortie = sys.argv[1:5]; qs = [int(x) for x in sys.argv[5:7]] or [56, 52]
    os.makedirs(sortie, exist_ok=True)
    for x in glob.glob(sortie + '/*.bin'): os.remove(x)
    infos = json.load(open(etats))
    for nom, dossier, q in (('d', d, qs[0]), ('m', m, qs[1])):
        fs = sorted(glob.glob(dossier + '/*.webp'))
        with ProcessPoolExecutor(4) as ex: ims = list(ex.map(encode, [(f, q, TAILLES[nom]) for f in fs], chunksize=8))
        n = len(ims); paquets = []
        # paquet 0 : une image sur 8 pour tout le film ; ensuite toutes les autres, par tronçons de 80
        lots = [sorted({*range(0, n, 8), n - 1})] + [[i for i in range(k, min(k + TRONCON, n)) if i % 8 and i != n - 1] for k in range(0, n, TRONCON)]
        for lot in lots:
            f = f'{nom}{len(paquets)}.bin'; open(f'{sortie}/{f}', 'wb').write(b''.join(ims[i][1] for i in lot)); paquets.append({'f': f, 'i': lot, 't': [len(ims[i][1]) for i in lot]})
        w, h = ims[0][0]; infos[nom] = {'w': w, 'h': h, 'n': n, 'troncon': TRONCON, 'paquets': paquets}
        encode_affiche = encode((fs[0], 80, Image.open(fs[0]).size))[1]; open(sortie + ('/affiche.webp' if nom == 'd' else '/affiche-m.webp'), 'wb').write(encode_affiche)
        print(nom, n, 'images', round(sum(len(x[1]) for x in ims) / 1e6, 1), 'Mo ; premier paquet', round(sum(paquets[0]['t']) / 1e6, 2), 'Mo')
    json.dump(infos, open(sortie + '/film.json', 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
