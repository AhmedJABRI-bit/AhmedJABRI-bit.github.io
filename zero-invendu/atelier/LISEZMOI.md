# Atelier du film Zéro Invendu

La page montre un vrai film (50 secondes, 60 images par seconde), calculé ici à partir d'une scène en 3D.

- `scene.js` : le boulevard (décors, personnages, lumière, caméra).
- `film.js` : calcule une image, avec ombres douces et flou de mouvement.
- `montage.py` : le rythme du film et les chapitres (moments où les textes de `../index.html` entrent et sortent).
- `bande_son.py` : la musique et les bruits de la rue, composés sur ce montage.
- `photos.js` : les vues « avant / après » du même soir et la boucle du boulanger qui salue.

Changer un texte : seulement `../index.html`. Changer la scène, la caméra ou le rythme : tout refaire, dans cet ordre.

```
# à la racine du site, dans un autre terminal : python3 -m http.server 8124
python3 montage.py /tmp/film/montage.json
for k in 0 1 2 3; do node filmer.js /tmp/film/montage.json /tmp/film/tel  1080 1920 12 $k 4 & done; wait   # téléphone, environ 40 min
for k in 0 1 2 3; do node filmer.js /tmp/film/montage.json /tmp/film/ordi 1920 1080 12 $k 4 & done; wait   # ordinateur, environ 40 min
node photos.js /tmp/film/photos
node etats.js /tmp/film/montage.json ../film/chapitres.json     # heure, nombre d'invendus, chapitres
python3 emballer.py /tmp/film/tel /tmp/film/ordi /tmp/film/photos ../film
python3 bande_son.py ../son/film.mp3
```

Vider d'abord les dossiers d'images : celles qui existent ne sont pas refaites. Ensuite, augmenter `VERSION` et les adresses `?v=` dans `../index.html`. Il faut Node avec Playwright, et Python avec Pillow, numpy, scipy et ffmpeg.

À savoir :

- `three.min.js` est three.js avec un seul changement : l'ombre est lue une fois par pixel au lieu de cinq. Chaque image étant la moyenne de 12 passes, le résultat est le même en beaucoup moins de temps.
- Le nombre de passes ne doit être multiple ni de 5 ni de 7 (voir `film.js`), sinon le flou de mouvement se dédouble.
- Tester avec WebKit, le moteur de Safari, et un serveur qui sait envoyer un morceau de fichier (requêtes « Range ») : sans cela, Safari ne lit pas la vidéo.
- `ahmedjabri.me/zero-invendu/?mesure` affiche à l'écran les images par seconde et les images perdues.
