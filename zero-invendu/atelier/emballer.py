"""Range tout pour la page : les deux films, leurs images d'attente, les photos du soir et la boucle du boulanger.
Usage : python3 emballer.py <images téléphone> <images ordinateur> <photos> <dossier film> [film|photos]   (demande ffmpeg avec x264, et Pillow)"""
import json, os, subprocess, sys
from PIL import Image
import montage
COULEUR = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
def video(entree, sortie, crf, clefs=None, plus=()):
    """H.264, que tous les téléphones et ordinateurs lisent avec leur puce vidéo. Une image complète au début de chaque chapitre : on y saute sans attendre."""
    c = ['-force_key_frames', ','.join(f'{max(0, t - .5 / montage.IPS):.5f}' for t in clefs)] if clefs else []
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *plus, '-framerate', str(montage.IPS), '-i', entree, *COULEUR, '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level', '4.2',
        '-crf', str(crf), '-maxrate', '12M', '-bufsize', '18M', '-g', '120', *c, '-movflags', '+faststart', '-an', sortie], check=True)
    print(sortie, round(os.path.getsize(sortie) / 1e6, 1), 'Mo')
def photo(entree, sortie, q=82): Image.open(entree).convert('RGB').save(sortie, 'WEBP', quality=q, method=6)
def main():
    tel, ordi, photos, film = sys.argv[1:5]; quoi = sys.argv[5] if len(sys.argv) > 5 else ''; debuts = [c[0] for c in montage.CHAPITRES]
    if quoi != 'photos':
        for d, nom in ((tel, '-m'), (ordi, '')):
            if not os.path.exists(d + '/3000.webp'): print('pas encore fini :', d); continue
            video(d + '/%04d.webp', f'{film}/boulevard{nom}.mp4', 22, debuts); photo(d + '/0000.webp', f'{film}/affiche{nom}.webp')
    if quoi != 'film':
        for d, nom in (('soir-p', '-m'), ('soir-l', '')):
            for x in ('avant', 'apres'): photo(f'{photos}/{d}/{x}.webp', f'{film}/soir-{x}{nom}.webp')
        video(photos + '/salut/%03d.webp', film + '/salut.mp4', 20, None, ('-stream_loop', '7')); photo(photos + '/salut/000.webp', film + '/salut.webp')
if __name__ == '__main__': main()
