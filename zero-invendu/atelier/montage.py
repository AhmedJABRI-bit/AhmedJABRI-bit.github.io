"""Monte le film : pour chaque image, le moment de l'histoire (b) et le temps de la rue (t), plus les chapitres et leurs textes.
Usage : python3 montage.py <montage.json>   (demande numpy et scipy)"""
import json, sys
import numpy as np
from scipy.interpolate import PchipInterpolator
IPS = 60; FIN = 10.6
# (seconde du film, moment de l'histoire dans scene.js) ; entre deux points le mouvement est continu, sans arrêt ni à-coup
PLAN = [(0, 0), (4.6, .74), (6.9, 1.36), (10.4, 2.42), (13.8, 3.22), (16.3, 3.84), (25.4, 5.45), (27.6, 5.94), (28.5, 6.0), (29.2, 6.09), (31.0, 6.91), (31.7, 7.0), (32.4, 7.1), (35.0, 7.72), (38.2, 8.52), (41.2, 9.27), (45.6, 10.02), (50, FIN)]
REMBOBINE = (28.5, 31.7)  # la rue repart en arrière, jusqu'à son premier instant
# chapitres : début (là où un défilement arrive), puis entrée et sortie du texte, en secondes
CHAPITRES = [(0, 0, 4.4), (5.7, 6.3, 10.2), (10.4, 10.7, 13.7), (15.4, 16, 24.9), (25.4, 25.8, 28.2), (28.3, 28.7, 31.7), (32, 32.3, 34.9), (35.1, 35.3, 38), (38.2, 38.4, 41), (41.4, 41.7, 45.2), (45.6, 46.2, 999)]
def film():
    n = PLAN[-1][0] * IPS + 1; s = np.arange(n) / IPS; b = PchipInterpolator(*zip(*PLAN, (PLAN[-1][0] + 2, FIN)))(s)  # le point ajouté fait arriver la caméra en douceur
    a, z = REMBOBINE; u = np.clip((s - a) / (z - a), 0, 1)
    doux = u * u * u * (u * (u * 6 - 15) + 10)  # démarrage et arrêt progressifs
    t = np.where(s < a, s, np.where(s <= z, a * (1 - doux), s - z)); return s, b, t
if __name__ == '__main__':
    s, b, t = film()
    json.dump({'ips': IPS, 'images': [[round(float(x), 5), round(float(y), 5)] for x, y in zip(b, t)], 'chapitres': CHAPITRES}, open(sys.argv[1], 'w'))
    print(len(s), 'images,', s[-1], 's')
