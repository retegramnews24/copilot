# Da usare dentro Blender, col file gt-nuova.blend aperto:
#   DIR = r'cartella dove mettere le foto di prova'
#   exec(open(bpy.path.abspath('//strumenti-gt/prova.py'), encoding='utf-8').read())
#   sp = rifai_tutto()            rifa' tutta la raccolta GT_NUOVA (circa 45 secondi), non salva
#   foto('nome', da, a, scala=1.5, nascondi=GU)
#   controlla()                   facce rovinate, contatti, gomma dritta e sterzata di 18 gradi
import bpy, os, traceback, time
B = os.path.dirname(bpy.data.filepath)  # la cartella di gt-nuova.blend
S = os.path.join(B, 'strumenti-gt')


def rifai_tutto(parti=(), script=os.path.join(B, 'gt_nuova_build.py')):  # parti = altri script di prova da eseguire dopo
    src = open(script, encoding='utf-8').read() + ''.join('\n' + open(f, encoding='utf-8').read() for f in parti)
    sp = {}
    exec(compile(src, 'gt', 'exec'), sp)
    return sp


exec(open(os.path.join(S, 'foto.py'), encoding='utf-8').read())
exec(open(os.path.join(S, 'controllo_davanti.py'), encoding='utf-8').read())
GU = ('GUIDA_solo_da_guardare', 'GUIDA_paraurti')