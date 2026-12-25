"""Compose la bande-son du film : une valse lente originale, écrite sur les scènes, avec quelques bruits de la rue.
Tout est calculé ici, sans enregistrement ni échantillon. Usage : python3 bande_son.py <sortie.mp3>   (demande numpy, scipy et ffmpeg)"""
import subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
import montage
SR = 44100; MESURE = 1.9; TEMPS = MESURE / 3; DUREE = 53.5; N = int(DUREE * SR); rng = np.random.default_rng(3)
NOTE = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s): # 'Bb3' -> numéro
    a = NOTE[s[0]]; i = 1
    while s[i] in '#b': a += 1 if s[i] == '#' else -1; i += 1
    return a + 12 * (int(s[i:]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# (basse, quinte de basse, voicing) : une mesure chacun
AC = {'F':('F2','C3','A3 C4 E4 G4'),'Dm':('D2','A2','F3 A3 C4 E4'),'Gm':('G2','D3','F3 Bb3 D4 A4'),'C7':('C2','G2','E3 Bb3 D4 G4'),'Am':('A2','E3','G3 C4 E4 G4'),
      'Bb':('Bb2','F2','A3 D4 F4 A4'),'Bbm':('Bb2','F2','G3 Db4 F4 Bb4'),'A7':('A2','E2','G3 C#4 E4 Bb4'),'D7':('D2','A2','F#3 C4 Eb4 A4'),'Csus':('C2','G2','F3 Bb3 D4 G4')}
# mélodie d'origine : (mesure, temps, durée en temps, note) ; les deux journées y piochent leurs mesures
MEL = [(0,0,2,'C5'),(0,2,1,'D5'),(1,0,3,'A4'),(2,0,1,'Bb4'),(2,1,1,'D5'),(2,2,1,'F5'),(3,0,3,'E5'),(4,0,2,'E5'),(4,2,1,'G5'),(5,0,2,'F5'),(5,2,1,'E5'),(6,0,1,'D5'),(6,1,1,'C5'),(6,2,1,'Bb4'),(7,0,3,'G4'),
 (8,0,1.5,'A4'),(8,1.5,.5,'Bb4'),(8,2,1,'D5'),(9,0,2,'Db5'),(9,2,1,'F5'),(10,0,2,'E5'),(10,2,1,'C5'),(11,0,2,'Eb5'),(11,2,1,'D5'),(12,0,1,'Bb4'),(12,1,1,'A4'),(12,2,1,'Bb4'),(13,0,2,'D5'),(13,2,1,'E5'),(14,0,3,'F5'),
 (16,0,1,'C5'),(16,1,1,'F5'),(16,2,1,'G5'),(17,0,2,'A5'),(17,2,1,'F5'),(18,0,1,'D5'),(18,1,1,'F5'),(18,2,1,'A5'),(19,0,3,'G5'),(20,0,2,'G5'),(20,2,1,'E5'),(21,0,2,'C#5'),(21,2,1,'E5'),(22,0,3,'F5'),(23,1,1,'E5'),(23,2,1,'D5'),
 (24,0,2,'D5'),(24,2,1,'F5'),(25,0,2,'Db5'),(25,2,1,'Bb4'),(26,0,2,'C5'),(26,2,1,'E5'),(27,0,2,'F#4'),(27,2,1,'A4'),(28,0,1,'Bb4'),(28,1,1,'D5'),(28,2,1,'C5'),(29,0,2,'Bb4'),(29,2,1,'G4'),(30,0,3,'A4')]
JOUR1, JOUR2 = 0., montage.REMBOBINE[1]
# mesure du film : (début en s, accord, mesure de la mélodie ou None, force des instruments : nappe, basse, guitare, piano, boîte à musique)
PLAN = [(JOUR1 + k * MESURE, *x) for k, x in enumerate([
  ('F', None, 1, .5, 0, 0, 1), ('Dm', None, 1, .7, 0, 0, 1), ('C7', None, 1, .9, .45, 0, .8),               # aube
  ('F', 0, .8, 1, 1, 1, 0), ('Dm', 1, .8, 1, 1, 1, 0), ('Gm', 2, .8, 1, 1, 1, 0), ('C7', 3, .8, 1, 1, 1, 0), ('Am', 4, .8, 1, 1, .95, 0),  # la journée
  ('Bb', 8, 1, 1, .55, .85, .3), ('Bbm', 9, 1.1, 1, .5, .8, .4), ('Am', 10, 1.1, 1, .45, .75, .4), ('D7', 11, 1.1, 1, .4, .75, .5), ('Gm', 12, 1.1, .9, .3, .7, .6),  # le soir
  ('A7', 21, 1.1, .8, 0, .55, .8), ('Dm', 22, 1, .7, 0, .45, 1)])]                                            # la nuit
PLAN += [(JOUR2 + k * MESURE, *x) for k, x in enumerate([
  ('F', 16, .9, 1, 1, .95, 0), ('Dm', 17, .9, 1, 1, 1, 0), ('Gm', 18, .9, 1, 1, 1, .2), ('C7', 19, .9, 1, 1, 1, .2), ('Am', 20, .95, 1, 1, 1, .2),
  ('Bb', 24, 1, 1, .7, .9, .4), ('Bbm', 25, 1.1, 1, .5, .85, .6), ('Csus', 29, 1.1, .9, .3, .8, .8), ('F', None, 1.1, 1, 0, 0, 0)])]
FINAL = PLAN[-1][0]
def pose(piste, t, son, pan=0., g=1.):
    i = int(t * SR)
    if i < 0: son = son[-i:]; i = 0
    son = son[:max(0, N - i)]; a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; piste[0][i:i+len(son)] += son * g * np.cos(a); piste[1][i:i+len(son)] += son * g * np.sin(a)
def piano(m, d, v):
    f = hz(m); L = min(d + 1.6, 5); t = np.arange(int(L * SR)) / SR; y = 0
    for k in range(1, 11):
        fk = f * k * np.sqrt(1 + 3e-4 * k * k)
        if fk > 7000: break
        a = k ** -1.75 * np.exp(-.10 * k * (1.4 - v)); dec = (.75 + f / 500) * (1 + .45 * k)
        for de in (-.35, .35): y = y + a * .5 * np.sin(2*np.pi*(fk + de * .4) * t + rng.uniform(0, .6)) * (.72 * np.exp(-dec * t) + .28 * np.exp(-dec * .28 * t))
    y *= 1 - np.exp(-t / .006); y *= np.where(t < d, 1, np.exp(-(t - d) / .22))
    b = rng.normal(size=len(t)) * np.exp(-t / .012); y += sosfilt(butter(2, 700, 'low', fs=SR, output='sos'), b) * .12  # marteau feutré
    y[-600:] *= np.linspace(1, 0, 600); return y * v
def guitare(m, v):  # corde pincée (Karplus-Strong)
    P = int(np.ceil(SR / hz(m) - .5)); n = int(1.5 * SR); b = rng.uniform(-1, 1, P); b = np.convolve(np.r_[b, b], np.ones(9) / 9, 'same')[:P]; y = np.empty(n); y[:P] = b
    for i in range(P, n, P):  # une période à la fois
        p = y[i-P:i]; q = .996 * (.5 * p + .5 * np.roll(p, 1)); y[i:i+P] = q[:n-i]
    y = np.interp(np.arange(n) * (P + .5) * hz(m) / SR, np.arange(n), y, right=0)  # accord exact
    return y * np.exp(-np.arange(n) / SR / .55) * v * np.minimum(1, np.arange(n)[::-1] / 900)
def boite(m, v):
    f = hz(m); t = np.arange(int(2.6 * SR)) / SR
    y = np.sin(2*np.pi*f*t) * np.exp(-t/.8) + .32*np.sin(2*np.pi*f*3.01*t) * np.exp(-t/.28) + .1*np.sin(2*np.pi*f*6.2*t) * np.exp(-t/.09)
    return y * (1 - np.exp(-t/.002)) * v * np.minimum(1, (t[-1] - t) / .1)
def corde(m, d, v):  # nappe : sinusoïdes légèrement désaccordées, attaque lente
    f = hz(m); t = np.arange(int((d + 1.3) * SR)) / SR; y = 0
    for de in (-.0022, .0006, .0025):
        ph = rng.uniform(0, 6.28); vib = .0011 * np.sin(2*np.pi*4.6*t + ph) / 4.6
        for k in range(1, 7): y = y + k ** -1.9 * np.sin(2*np.pi*f*k*(1 + de)*(t + vib) + ph * k)
    e = np.minimum(1, t / .75) * np.clip((t[-1] - t) / 1.25, 0, 1); return y * np.sin(e * np.pi / 2) ** 2 * v
def basse(m, d, v):
    f = hz(m); t = np.arange(int((d + .3) * SR)) / SR
    y = np.sin(2*np.pi*f*t) + .42*np.sin(4*np.pi*f*t)*np.exp(-t/.5) + .16*np.sin(6*np.pi*f*t)*np.exp(-t/.25)
    return y * (1 - np.exp(-t/.012)) * np.exp(-t/1.1) * v * np.clip((t[-1]-t)/.25, 0, 1)
def salle(p, dose, rt):  # réverbération
    n = int(rt * 1.4 * SR); t = np.arange(n) / SR; out = []; L = 2 ** int(np.ceil(np.log2(N + n)))
    for c in range(2):
        r = rng.normal(size=n) * np.exp(-6.9 * t / rt); r = sosfilt(butter(2, [180, 4200], 'band', fs=SR, output='sos'), r); r *= np.minimum(1, t / .015); r /= np.sqrt((r**2).sum())
        out.append(p[c] + dose * np.fft.irfft(np.fft.rfft(p[c], L) * np.fft.rfft(r, L), L)[:N])
    return np.array(out)
bande = lambda x, a, z: sosfilt(butter(2, [a, z], 'band', fs=SR, output='sos'), x)
rampe = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
douce = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(rampe(x, a, b))
def niveau(p, db):  # niveau moyen des passages joués
    e = np.sqrt((p ** 2).mean(0)); e = e[e > e.max() * .02]; return p * 10 ** (db / 20) / np.sqrt((e ** 2).mean())
def musique():
    corps, clair = np.zeros((2, N)), np.zeros((2, N)); h = lambda s=.01: abs(rng.normal(0, s))
    for i, (t0, nom, src, nap, bas, gui, pia, boi) in enumerate(PLAN):
        fin = t0 == FINAL; b, q, v = AC[nom]; v = [midi(x) for x in v.split()]; d = MESURE * (2.6 if fin else 1)
        for k, m in enumerate(v[:3]): pose(corps, t0 - .3, corde(m, d, .05 * nap), (k - 1) * .5)
        pose(corps, t0, basse(midi(b), (1.7 if not fin else 4) * TEMPS, .33 * bas))
        if gui and i % 2: pose(corps, t0 + 2 * TEMPS, basse(midi(q), .8 * TEMPS, .16 * bas))
        if gui:
            for tps in (1, 2):
                for k, m in enumerate(v[:3]): pose(corps, t0 + tps * TEMPS + .014 * k + h(.005), guitare(m, (.29 if tps == 1 else .23) * gui), -.35)
        if boi:
            for k, (tps, j) in enumerate([(0,0),(1,2),(2,1)] if i % 2 else [(0,1),(1.5,3),(2,2)]): pose(clair, t0 + tps * TEMPS + h(), boite(v[j] + 12, (.13 + .04 * (k == 0)) * boi), [.4,-.4,.1][k])
        if src is not None:
            for mes, tps, dur, n in MEL:
                if mes == src: pose(corps, t0 + tps * TEMPS + h(.008), piano(midi(n), dur * TEMPS * .97, (.55 if tps == 0 else .46) * pia), .12)
        if fin:  # accord d'arrivée, puis une petite montée pour l'étoile filante
            for k, n in enumerate(['F2','C3','A3','C4','F4','A4']): pose(corps, t0 + .035 * k, piano(midi(n), 4.5, .42 if k else .5), (k - 2.5) * .12)
            for k, n in enumerate(['C6','A5','F5','C5']): pose(clair, t0 + .1 + k * TEMPS * .5, boite(midi(n), .15), [.4,-.3,.2,-.1][k])
            for k, n in enumerate(['F7','D7','C7','A6','G6','F6','D6','C6']): pose(clair, ETOILE + .055 * k, boite(midi(n), .05 + .012 * k), -.6 + .17 * k)
    return salle(corps, .36, 1.8) + salle(clair, .75, 2.8)
# --- les bruits de la rue
def instants():  # à quel moment du film chaque caisse est posée : (seconde, boutique, jour)
    H = [[0,6.4],[.7,7.2],[1.7,10.5],[2.5,13.2],[3.2,17.4],[3.8,19.2],[5.4,21.2],[6,22.5],[7,6.6],[7.7,9.2],[8.6,15],[9.2,18.9],[9.9,21],[10.6,22.7]]
    s, b, _ = montage.film(); h = np.interp(b, *zip(*H)); out = []
    for j, (a, z, but) in enumerate([(19.25, 21.3, [.25, .75]), (19.2, 20.7, [.5])]):
        ok = b >= 7 if j else b < 6; q = np.clip((h - a) / (z - a), 0, 1)
        for i in range(5):
            if j and i not in (1, 3): continue
            qi = q * 1.28 - i * .07
            for x in but: out.append((float(s[ok][np.argmax(qi[ok] >= x)]), i, j))
    return sorted(out)
def bois(v):  # une caisse posée sur le trottoir
    t = np.arange(int(.35 * SR)) / SR; y = sum(a * np.sin(2*np.pi*f*t + p) * np.exp(-t / d) for a, f, d, p in [(1, 118, .05, 0), (.6, 236, .035, 1), (.35, 415, .02, 2), (.22, 790, .012, 0)])
    return (y + bande(rng.normal(size=len(t)), 300, 2200) * np.exp(-t / .012) * .8) * v * np.minimum(1, (t[-1] - t) / .05)
def oiseau(f, v, n):
    out = []
    for _ in range(n):
        L = rng.uniform(.05, .11); t = np.arange(int(L * SR)) / SR; g = f * (1 + rng.uniform(-.06, .06)); ph = 2*np.pi*np.cumsum(g * (1 + .16 * np.sin(np.pi * t / L * rng.choice([1, 2])) )) / SR
        out += [np.sin(ph) * np.sin(np.pi * t / L) ** 2, np.zeros(int(rng.uniform(.03, .09) * SR))]
    return np.concatenate(out) * v
def cloche(f, v, d=.5):
    t = np.arange(int(d * 4 * SR)) / SR; return sum(a * np.sin(2*np.pi*f*k*t) * np.exp(-t / (d / k ** .7)) for a, k in [(1, 1), (.5, 2.01), (.28, 2.99), (.12, 4.2)]) * (1 - np.exp(-t / .002)) * v
def rue():
    p = np.zeros((2, N)); x = np.arange(N) / SR
    for t in (.5, 1.35, 1.9, 2.9, 3.7, 4.4): pose(p, t + rng.uniform(0, .15), oiseau(rng.uniform(3100, 4300), .05, rng.integers(2, 5)), rng.uniform(-.8, .8))
    for t, f, pan in [(7.0, 1397, -.3), (9.4, 1760, .2), (33.4, 1397, -.2)]: pose(p, t, cloche(f, .028), pan); pose(p, t + .16, cloche(f * .749, .022), pan)  # clochette de la porte
    for t in (11.35, 11.7): pose(p, t, cloche(1047, .05, .35), -.7)  # le tram
    s = bande(rng.normal(size=N), 160, 1300); g = np.exp(-((x - 12.35) / .42) ** 2) * .16; pan = np.clip((x - 12.35) / .6, -1, 1); a = (pan + 1) * np.pi / 4; p += np.array([s * g * np.cos(a), s * g * np.sin(a)])
    for t, i, j in instants(): pose(p, t, bois(.30 if not j else .26), (i - 2) * .3)
    gr = np.sin(2*np.pi*4350*x) * (np.sin(2*np.pi*17*x) > 0) * (np.sin(2*np.pi*.9*x) > .1); gr = sosfilt(butter(2, [3500, 5500], 'band', fs=SR, output='sos'), gr)
    for a, b, c, d in [(24.5, 26.5, 28.2, 28.5), (45.5, 47, 51, 53.3)]: g = douce(x, a, b) * (1 - douce(x, c, d)) * .0045; p += np.array([gr * g, np.roll(gr, 900) * g * .7])  # grillons
    for c in range(2): p[c] += bande(rng.normal(size=N), 900, 7000) * douce(x, 33.9, 35.4) * (1 - douce(x, 37.2, 38.6)) * .022  # la pluie
    return p
def rembobine(p):  # la première journée relue à l'envers, à la vitesse des images
    a, z = montage.REMBOBINE; n0, n1 = int(a * SR), int(z * SR); u = (np.arange(n0, n1) / SR - a) / (z - a); pos = a * (1 - u**3 * (u * (u * 6 - 15) + 10)) * SR
    q = np.array([sosfilt(butter(4, 2400, 'low', fs=SR, output='sos'), c) for c in p]); r = np.array([np.interp(pos, np.arange(N), c) for c in q])
    r = np.array([bande(c, 250, 7500) for c in r]); vib = 1 + .12 * np.sin(2*np.pi*11*u*(z-a)); return n0, n1, r * vib * np.sin(np.pi * np.clip(u, 0, 1)) ** .35
s_, b_, _ = montage.film(); ETOILE = float(s_[np.argmax(b_ >= 10.42)])
def morceau():  # la musique et la rue, sans la voix (voir voix.py)
    m = niveau(musique(), -19.5); p = m + rue(); x = np.arange(N) / SR; a, z = montage.REMBOBINE
    n0, n1, r = rembobine(p); coupe = 1 - douce(x, a - .05, a + .18) + douce(x, z - .22, z - .02); p = p * coupe; p[:, n0:n1] += r * .5
    p = np.array([sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), c) for c in p]) * np.minimum(1, x / .25) * (1 - douce(x, DUREE - 2.6, DUREE - .05)); p = np.tanh(p * 1.15) / 1.15; return p * .84 / abs(p).max()
def ecrit(p, sortie):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','160k',sortie], input=p.T.astype('<f4').tobytes(), check=True)
def main(sortie):
    p = morceau(); ecrit(p, sortie)
    print('étoile filante', round(ETOILE, 2), '; accord final', round(FINAL, 2), '; caisses', [round(t, 1) for t, _, _ in instants()])
    for t in range(0, int(DUREE), 3): e = p[:, t*SR:(t+3)*SR]; print(f'{t:3d}-{t+3:<3d}s  moyen {20*np.log10(np.sqrt((e**2).mean())+1e-9):6.1f} dB  crête {20*np.log10(abs(e).max()+1e-9):6.1f} dB')
if __name__ == '__main__': main(sys.argv[1])
