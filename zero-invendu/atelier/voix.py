"""Pose la voix sur la bande-son, et la musique s'efface doucement pendant qu'elle parle.
Les prises sont dans voix/ (00.flac, 01.flac…), leur texte et la seconde du film où chacune commence dans voix/voix.json. Une phrase doit finir avant le chapitre suivant.
Pour changer de voix : remplacer ces fichiers et relancer.   Usage : python3 voix.py <sortie.mp3> <chapitres.json>   (demande numpy, scipy et ffmpeg)"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, lfilter, sosfilt
import montage
from bande_son import SR, N, DUREE, bande, ecrit, morceau, salle
ICI = Path(__file__).parent; dB = lambda x: 10 ** (x / 20)
VOIX, SOUS_VOIX = -16., -13.  # niveau de la voix (LUFS), baisse de la musique pendant qu'elle parle (dB)
# niveau moyen de la parole par tiers d'octave (Byrne et al., 1994) : le timbre de la voix en est doucement rapproché, quel que soit le micro
TIERS = [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000]
PAROLE = [54.4, 57.7, 56.8, 60.2, 60.3, 59, 62.1, 62.1, 60.5, 56.8, 53.7, 53, 52, 48.7, 48.1, 46.8, 45.6, 44.5, 44.3, 43.7, 43.4]
def lit(f):
    o = subprocess.run(['ffmpeg','-loglevel','error','-i',str(f),'-f','f32le','-ac','1','-ar',str(SR),'-'], check=True, capture_output=True).stdout
    return np.frombuffer(o, '<f4').astype(float)
def lufs(x):  # niveau perçu (norme BS.1770) d'un son joué au centre, sur les deux haut-parleurs
    y = lfilter([1.5308412300503478, -2.6509799951547297, 1.1690790799215869], [1, -1.6636551132560204, .7125954280732254], x)
    y = lfilter([1, -2, 1], [1, -1.9891696736297957, .9891990357870394], y); n = int(.4 * SR); h = n // 4
    e = np.array([(y[i:i+n] ** 2).mean() for i in range(0, max(1, len(y) - n), h)])
    e = e[e > 1e-7]; e = e[e > e.mean() / 10]; return -.691 + 10 * np.log10(2 * e.mean())
def suit(x, monte, descend, pas=32):  # enveloppe du son : monte vite, redescend lentement
    n = len(x) // pas; e = np.sqrt((x[:n*pas].reshape(n, pas) ** 2).mean(1)); a, b = (np.exp(-pas / SR / t) for t in (monte, descend)); y = 0.; s = np.empty(n)
    for i, v in enumerate(e): y = max(v, 0) + (y - v) * (a if v > y else b); s[i] = y
    return np.interp(np.arange(len(x)), np.arange(n) * pas + pas / 2, s)
def timbre(sons, dose=.4, borne=4.):  # filtre commun à toutes les phrases
    n = 8192; w = np.hanning(n); P = sum(abs(np.fft.rfft(x[i:i+n] * w)) ** 2 for x in sons for i in range(0, len(x) - n, n // 2)); fr = np.fft.rfftfreq(n, 1 / SR)
    a = np.array([10 * np.log10(P[(fr >= b / 1.122) & (fr < b * 1.122)].sum() + 1e-12) for b in TIERS]); e = np.array(PAROLE) - a; e = np.clip((e - np.median(e)) * dose, -borne, borne)
    e = np.convolve(np.r_[e[0], e, e[-1]], [.25, .5, .25], 'valid'); g = np.interp(np.log2(np.maximum(fr, 20)), np.log2(TIERS), e); h = np.fft.irfft(dB(g), n); return np.roll(h, 1024)[:2048] * np.hanning(2048), e
def prise(x):
    x = sosfilt(butter(3, 75, 'high', fs=SR, output='sos'), x); e = suit(x, .004, .03); v = np.flatnonzero(e > e.max() * dB(-46))  # les respirations restent
    x = x[max(0, v[0] - int(.03 * SR)):v[-1] + int(.12 * SR)].copy(); a, z = int(.012 * SR), int(.09 * SR); x[:a] *= np.linspace(0, 1, a); x[-z:] *= np.cos(np.linspace(0, np.pi / 2, z)) ** 2
    x *= dB(-20 - lufs(x)); g = 20 * np.log10(suit(x, .006, .14) + 1e-9); x *= dB(-np.maximum(0, g + 22) * .35)  # adoucit un peu les écarts de volume
    return x * dB(VOIX - lufs(x))
def parole(v, seuil=-34):  # moments où la voix parle, en secondes
    e = suit(v, .005, .08) > dB(VOIX + seuil + 16); c = np.flatnonzero(np.diff(np.r_[0, e, 0])); out = []
    for a, z in c.reshape(-1, 2) / SR:
        if out and a - out[-1][1] < .22: out[-1][1] = z
        elif z - a > .05: out.append([a, z])
    return out
def efface(tours):  # 1 quand la musique doit être basse, 0 quand elle est seule ; elle baisse un peu avant la voix et revient sans hâte
    m = np.zeros(N)
    for a, z in tours: m[max(0, int((a - .32) * SR)):int((z + .62) * SR)] = 1
    n = int(.6 * SR); k = np.hanning(n); L = 2 ** int(np.ceil(np.log2(N + n))); y = np.fft.irfft(np.fft.rfft(np.r_[np.full(n, m[0]), m, np.zeros(n)], L * 2) * np.fft.rfft(k / k.sum(), L * 2), L * 2)
    return np.clip(y[n + n // 2:][:N], 0, 1)
def main(sortie, chapitres):
    plan = json.load(open(ICI / 'voix/voix.json'))['phrases']; v = np.zeros(N); bornes = [c[0] for c in montage.CHAPITRES[1:]] + [DUREE - 1.]
    sons = [lit(ICI / f'voix/{k:02d}.flac') for k in range(len(plan))]; h, corr = timbre(sons); print('timbre corrigé de', ' '.join(f'{b}:{g:+.0f}' for b, g in zip(TIERS, corr)))
    for k, ph in enumerate(plan):
        x = prise(np.convolve(sons[k], h, 'same')); i = int(ph['debut'] * SR); fin = ph['debut'] + len(x) / SR; borne = min(b for b in bornes if b > ph['debut'])
        print(f"{k:2d}  {ph['debut']:5.2f} → {fin:5.2f} s  (chapitre suivant à {borne:5.2f})", '' if fin <= borne else '  TROP LONG', ph['texte'])
        v[i:i+len(x)] += x[:N - i]
    tours = parole(v); d = efface(tours); m = morceau(); lit_ = dB(SOUS_VOIX * d)
    m = np.array([(c - bande(c, 700, 4200) * .3 * d) * lit_ for c in m])  # la place de la voix est aussi libérée dans l'aigu de la musique
    p = m + salle(np.array([v, v]), .07, .32); p *= np.minimum(1, dB(-1.5) / np.maximum(suit(abs(p).max(0), .0004, .05), 1e-9) * .98); p = np.clip(p, -dB(-1.2), dB(-1.2))
    ecrit(p, sortie); infos = json.load(open(chapitres)); infos['voix'] = [[round(a, 2), round(z, 2)] for a, z in tours]; json.dump(infos, open(chapitres, 'w'), separators=(',', ':'))
    print('musique sous la voix', round(10 * np.log10((m[:, d > .98] ** 2).mean() / (v[d > .98] ** 2).mean()), 1), 'dB ; crête', round(20 * np.log10(abs(p).max()), 1), 'dB ; ensemble', round(lufs(p.mean(0)), 1), 'LUFS')
if __name__ == '__main__': main(*sys.argv[1:3])
