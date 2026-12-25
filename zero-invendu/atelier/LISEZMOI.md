# Atelier du film Zéro Invendu

La page montre des images calculées à l'avance. Pour changer la scène, modifier `scene.js`, puis, avec un serveur local à la racine du site (`python3 -m http.server 8124`) :

```
node filmer.js /tmp/film/d 1600 900 320 12 .95      # ordinateur
node filmer.js /tmp/film/m 720 1280 214 12 .95      # téléphone
node etats.js /tmp/etats.json                       # heure et compteur
python3 emballer.py /tmp/film/d /tmp/film/m /tmp/etats.json ../film
```

Il faut Node avec Playwright, et Python avec Pillow. Vider d'abord le dossier d'images : celles qui existent ne sont pas refaites. Après une nouvelle version, augmenter `VERSION` dans `../index.html`.

Musique : composition originale, produite par `python3 musique.py ../son` (numpy, scipy, ffmpeg).
