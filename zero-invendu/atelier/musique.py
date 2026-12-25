"""Compose la musique de la page : une valse lente originale, en trois pistes de même durée qui bouclent sans coupure.
  nappe : accords tenus et contrebasse (toujours) ; jour : piano feutré et guitare ; nuit : boîte à musique.
Usage : python3 musique.py <dossier de sortie>   (demande numpy, scipy et ffmpeg)"""
import subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; TEMPO = 92; TEMPS = 60 / TEMPO; MESURES = 32; N = int(round(MESURES * 3 * TEMPS * SR)); rng = np.random.default_rng(3)
NOTE = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s): # 'Bb3' -> numéro
    a = NOTE[s[0]]; i = 1
    while s[i] in '#b': a += 1 if s[i] == '#' else -1; i += 1
    return a + 12 * (int(s[i:]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# (basse, quinte de basse, voicing) : une mesure chacun
AC = {'F':('F2','C3','A3 C4 E4 G4'),'Dm':('D2','A2','F3 A3 C4 E4'),'Gm':('G2','D3','F3 Bb3 D4 A4'),'C7':('C2','G2','E3 Bb3 D4 G4'),'Am':('A2','E3','G3 C4 E4 G4'),
      'Bb':('Bb2','F2','A3 D4 F4 A4'),'Bbm':('Bb2','F2','G3 Db4 F4 Bb4'),'A7':('A2','E2','G3 C#4 E4 Bb4'),'D7':('D2','A2','F#3 C4 Eb4 A4'),'Csus':('C2','G2','F3 Bb3 D4 G4')}
GRILLE = 'F Dm Gm C7 Am Dm Gm Csus Bb Bbm Am D7 Gm C7 F C7 F Dm Gm C7 Am A7 Dm Dm Bb Bbm Am D7 Gm Csus F Csus'.split()
# mélodie : (mesure, temps, durée en temps, note)
MEL = [(0,0,2,'C5'),(0,2,1,'D5'),(1,0,3,'A4'),(2,0,1,'Bb4'),(2,1,1,'D5'),(2,2,1,'F5'),(3,0,3,'E5'),(4,0,2,'E5'),(4,2,1,'G5'),(5,0,2,'F5'),(5,2,1,'E5'),(6,0,1,'D5'),(6,1,1,'C5'),(6,2,1,'Bb4'),(7,0,3,'G4'),
 (8,0,1.5,'A4'),(8,1.5,.5,'Bb4'),(8,2,1,'D5'),(9,0,2,'Db5'),(9,2,1,'F5'),(10,0,2,'E5'),(10,2,1,'C5'),(11,0,2,'Eb5'),(11,2,1,'D5'),(12,0,1,'Bb4'),(12,1,1,'A4'),(12,2,1,'Bb4'),(13,0,2,'D5'),(13,2,1,'E5'),(14,0,3,'F5'),
 (16,0,1,'C5'),(16,1,1,'F5'),(16,2,1,'G5'),(17,0,2,'A5'),(17,2,1,'F5'),(18,0,1,'D5'),(18,1,1,'F5'),(18,2,1,'A5'),(19,0,3,'G5'),(20,0,2,'G5'),(20,2,1,'E5'),(21,0,2,'C#5'),(21,2,1,'E5'),(22,0,3,'F5'),(23,1,1,'E5'),(23,2,1,'D5'),
 (24,0,2,'D5'),(24,2,1,'F5'),(25,0,2,'Db5'),(25,2,1,'Bb4'),(26,0,2,'C5'),(26,2,1,'E5'),(27,0,2,'F#4'),(27,2,1,'A4'),(28,0,1,'Bb4'),(28,1,1,'D5'),(28,2,1,'C5'),(29,0,2,'Bb4'),(29,2,1,'G4'),(30,0,3,'A4')]
def pose(piste, t, son, pan=0., g=1.):  # ajoute un son en bouclant sur la fin
    i = (int(t * SR) + np.arange(len(son))) % N; a = (pan + 1) * np.pi / 4
    np.add.at(piste[0], i, son * g * np.cos(a)); np.add.at(piste[1], i, son * g * np.sin(a))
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
def salle(p, dose, rt):  # réverbération circulaire : la queue de la fin retombe au début
    n = int(rt * 1.4 * SR); t = np.arange(n) / SR; out = []
    for c in range(2):
        r = rng.normal(size=n) * np.exp(-6.9 * t / rt); r = sosfilt(butter(2, [180, 4200], 'band', fs=SR, output='sos'), r); r *= np.minimum(1, t / .015); r /= np.sqrt((r**2).sum())
        h = np.zeros(N); h[:n] = r; out.append(p[c] + dose * np.fft.irfft(np.fft.rfft(p[c]) * np.fft.rfft(h), N))
    return np.array(out)
def main(sortie):
    nappe, jour, nuit = (np.zeros((2, N)) for _ in range(3)); T = lambda mes, tps: (mes * 3 + tps) * TEMPS
    for i, a in enumerate(GRILLE):
        b, q, v = AC[a]; v = [midi(x) for x in v.split()]; h = lambda s=.012: rng.normal(0, s)
        for k, m in enumerate(v[:3]): pose(nappe, T(i, 0) - .3, corde(m, 3 * TEMPS, .05), (k - 1) * .5)
        pose(nappe, T(i, 0), basse(midi(b), 1.7 * TEMPS, .34)); 
        if i % 2: pose(nappe, T(i, 2), basse(midi(q), .8 * TEMPS, .17))
        for tps in (1, 2):
            for k, m in enumerate(v[:3]): pose(jour, T(i, tps) + .014 * k + abs(h(.006)), guitare(m, .30 if tps == 1 else .24), -.35)
        for k, (tps, j) in enumerate([(0,0),(1,2),(2,1)] if i % 2 else [(0,1),(1.5,3),(2,2)]): pose(nuit, T(i, tps) + abs(h()), boite(v[j] + 12, .13 + .04 * (k == 0)), [.4,-.4,.1][k])
        if i % 2 == 0:
            for k, m in enumerate(v[:3]): pose(nuit, T(i, 0) + .03 * k, piano(m, 5 * TEMPS, .20), -.1)
    for mes, tps, d, n in MEL: pose(jour, T(mes, tps) + abs(rng.normal(0, .01)), piano(midi(n), d * TEMPS * .97, .55 if tps == 0 else .46), .15)
    for mes, tps, d, n in MEL:  # la nuit, il ne reste que le premier temps de la mélodie
        if tps == 0 and mes % 2 == 0: pose(nuit, T(mes, 0), boite(midi(n) + 12, .16), .25)
    P = {'nappe': salle(nappe, .5, 2.2), 'jour': salle(jour, .42, 1.6), 'nuit': salle(nuit, .8, 3.)}
    cible = {'nappe': -25, 'jour': -21.5, 'nuit': -24}  # niveau moyen en dB
    for nom, p in P.items():
        p = sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), np.tile(p, 2))[:, N:]; p *= 10 ** (cible[nom] / 20) / np.sqrt((p**2).mean()); p = np.tanh(p * 1.1) / 1.1; P[nom] = p
        m = int(.25 * SR); w = np.concatenate([p[:, -m:], p, p[:, :m]], 1)  # marge de chaque côté : le format MP3 décale un peu le début
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','96k',f'{sortie}/{nom}.mp3'], input=w.T.astype('<f4').tobytes(), check=True)
        print(nom, 'crête', round(20*np.log10(abs(p).max()), 1), 'dB ; saut à la boucle', round(float(abs(p[:, 0] - p[:, -1]).max()), 4), '; pas moyen', round(float(abs(np.diff(p)).mean()), 4))
    s = P['nappe'] + P['jour']; print('jour crête', round(20*np.log10(abs(s).max()), 1)); s = P['nappe'] + P['nuit']; print('nuit crête', round(20*np.log10(abs(s).max()), 1)); print('durée de la boucle', N / SR)
    return P
if __name__ == '__main__': main(sys.argv[1])
