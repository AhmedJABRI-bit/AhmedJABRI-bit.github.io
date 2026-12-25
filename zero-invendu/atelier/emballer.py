"""Range les images filmées en paquets pour la page.
Usage : python3 emballer.py <dossier ordinateur> <dossier téléphone> <etats.json> <dossier film> [qualité ordi] [qualité tél.]"""
import glob, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
def encode(a):
    f, q = a; im = Image.open(f).convert('RGB'); im = im.resize((1440, 810), Image.LANCZOS) if im.width > 1440 else im; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=5); return im.size, b.getvalue()
def main():
    d, m, etats, sortie = sys.argv[1:5]; qs = [int(x) for x in sys.argv[5:7]] or [57, 56]
    os.makedirs(sortie, exist_ok=True)
    for x in glob.glob(sortie + '/*.bin'): os.remove(x)
    infos = json.load(open(etats))
    for nom, dossier, q in (('d', d, qs[0]), ('m', m, qs[1])):
        fs = sorted(glob.glob(dossier + '/*.webp'))
        with ProcessPoolExecutor(4) as ex: ims = list(ex.map(encode, [(f, q) for f in fs], chunksize=8))
        n = len(ims); vus = set(); paquets = []
        for pas in (8, 4, 2, 1):  # une image sur 8, puis sur 4, puis sur 2, puis toutes
            ordre = [i for i in range(0, n, pas) if i not in vus] + ([n - 1] if pas == 8 and (n - 1) % 8 else []); vus |= set(ordre)
            for k in range(0, len(ordre), 54):
                lot = ordre[k:k + 54]; f = f'{nom}{len(paquets)}.bin'; open(f'{sortie}/{f}', 'wb').write(b''.join(ims[i][1] for i in lot)); paquets.append({'f': f, 'i': lot, 't': [len(ims[i][1]) for i in lot]})
        w, h = ims[0][0]; infos[nom] = {'w': w, 'h': h, 'n': n, 'paquets': paquets}
        encode_affiche = encode((fs[0], 80))[1]; open(sortie + ('/affiche.webp' if nom == 'd' else '/affiche-m.webp'), 'wb').write(encode_affiche)
        print(nom, n, 'images', round(sum(len(x[1]) for x in ims) / 1e6, 1), 'Mo ; premier paquet', round(sum(paquets[0]['t']) / 1e6, 2), 'Mo')
    json.dump(infos, open(sortie + '/film.json', 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
