"""Range tout pour la page : les deux films, leurs images d'attente, les photos du soir et la boucle du boulanger.
Usage : python3 emballer.py <images téléphone> <images ordinateur> <photos> <dossier film> [film|photos]   (demande ffmpeg avec x264 et x265, et Pillow)"""
import json, os, subprocess, sys
from PIL import Image
import montage
COULEUR = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
CODEC = {  # H.265 pour Safari (iPhone, iPad, Mac) : même image, fichier presque deux fois plus léger ; H.264 pour les autres
    'h265': ['-c:v', 'libx265', '-preset', 'medium', '-tag:v', 'hvc1', '-x265-params', 'log-level=error:aq-mode=3:keyint=120:min-keyint=1:open-gop=0:level-idc=4.1:vbv-maxrate=8000:vbv-bufsize=12000'],
    'h264': ['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-level', '4.2', '-g', '120', '-maxrate', '10M', '-bufsize', '15M']}
def video(entree, sortie, codec, crf, clefs=None, plus=()):
    """Une image complète au début de chaque chapitre : on y saute sans attendre."""
    c = ['-force_key_frames', ','.join(f'{max(0, t - .5 / montage.IPS):.5f}' for t in clefs)] if clefs else []
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *plus, '-framerate', str(montage.IPS), '-i', entree, *COULEUR, *CODEC[codec], '-crf', str(crf), *c, '-movflags', '+faststart', '-an', sortie], check=True)
    print(sortie, round(os.path.getsize(sortie) / 1e6, 1), 'Mo', flush=True)
def photo(entree, sortie, q=82): Image.open(entree).convert('RGB').save(sortie, 'WEBP', quality=q, method=6)
def main():
    tel, ordi, photos, film = sys.argv[1:5]; quoi = sys.argv[5] if len(sys.argv) > 5 else ''; debuts = [c[0] for c in montage.CHAPITRES]
    if quoi != 'photos':
        for d, nom in ((tel, '-m'), (ordi, '')):
            if not os.path.exists(d + '/3000.webp'): print('pas encore fini :', d); continue
            video(d + '/%04d.webp', f'{film}/boulevard{nom}-h265.mp4', 'h265', 24, debuts); video(d + '/%04d.webp', f'{film}/boulevard{nom}.mp4', 'h264', 26, debuts); photo(d + '/0000.webp', f'{film}/affiche{nom}.webp')
    if quoi != 'film':
        for d, nom in (('soir-p', '-m'), ('soir-l', '')):
            for x in ('avant', 'apres'): photo(f'{photos}/{d}/{x}.webp', f'{film}/soir-{x}{nom}.webp')
        video(photos + '/salut/%03d.webp', film + '/salut.mp4', 'h264', 20, None, ('-stream_loop', '7')); photo(photos + '/salut/000.webp', film + '/salut.webp')
if __name__ == '__main__': main()
