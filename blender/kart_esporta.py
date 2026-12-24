# Sbinno Kart: esporta kart e piste per la prova di guida (docs/kart.md). Prima vanno rifatti i .blend.
#   blender -b --factory-startup --python blender/kart_esporta.py -- kart        (o kartodromo, porto, luna-park)
# Scrive public/sbinno-kart/models/<nome>.glb e, per le piste, public/sbinno-kart/pista-<nome>.js coi conti già fatti
# (linea di mezzo, traiettoria, cordoli, vie di fuga, distanza delle barriere): il gioco usa le stesse misure dei modelli.
import json
import math
import os
import sys

import bpy
import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__))
FUORI = os.path.join(os.path.dirname(QUI), 'public', 'sbinno-kart')
sys.path.insert(0, QUI)
import kart_tracciato  # noqa: E402

nome = sys.argv[-1]


def glb(oggetti):
    bpy.ops.object.select_all(action='DESELECT')
    for o in oggetti:
        o.hide_set(False)
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(FUORI, 'models', f'{nome}.glb'), export_format='GLB',
                              use_selection=True, export_yup=True, export_texcoords=False, export_animations=False)


def raggio(c, d, L):
    # distanza dalla barriera (linea chiusa L) andando da c nella direzione d
    a, e = L - c, np.roll(L, -1, 0) - L
    den = d[0] * e[:, 1] - d[1] * e[:, 0]
    den[np.abs(den) < 1e-9] = 1e-9
    t = (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / den
    u = (a[:, 0] * d[1] - a[:, 1] * d[0]) / den
    buoni = t[(t > 0) & (u >= -0.01) & (u <= 1.01)]
    return float(buoni.min()) if len(buoni) else 12.0


if nome == 'kart':
    bpy.ops.wm.open_mainfile(filepath=os.path.join(QUI, 'kart.blend'))
    ogg = list(bpy.data.collections['Kart'].objects)
    nascosti = ('testa', 'capelli', 'barba', 'occhiali')
    ogg += [o for o in bpy.data.collections['Pilota di prova'].objects if not o.name.startswith(nascosti) and
            not (o.parent and o.parent.name == 'testa')]
    glb(ogg)
else:
    p = kart_tracciato.carica(nome)[0]
    m = p.larghezza / 2
    cord = {1: [0] * p.n, -1: [0] * p.n}
    for lato, da, a in p.cordoli():
        for i in range(da, a + 1):
            cord[lato][i % p.n] = 1
    fuga = {1: [0] * p.n, -1: [0] * p.n}
    for v, da, a in p.curve():
        if abs(sum(p.curva[i % p.n] for i in range(da, a))) * kart_tracciato.PASSO >= 0.7:
            for i in range(da + 4, a + 8):
                fuga[-v][i % p.n] = 1
    # dentro i tornanti stretti il raggio può mancare la barriera: vale al massimo quella più vicina più un metro e mezzo
    bar = {lato: p.barriera(lato) for lato in (1, -1)}
    def largo(i, lato):
        return min(raggio(p.P[i], p.S[i] * lato, bar[lato]), np.linalg.norm(bar[lato] - p.P[i], axis=1).min() + 1.5)

    t = lambda x, k=3: round(float(x), k)  # noqa: E731
    dati = dict(id=p.id, nome=p.nome, tema=p.tema, larghezza=p.larghezza, passo=p.lunghezza / p.n, lunghezza=t(p.lunghezza),
                # x, z, direzione (tx, tz), curvatura (+ = sinistra), traiettoria (+ = sinistra), barriera a sinistra e a
                # destra, bit: 1 cordolo sx, 2 cordolo dx, 4 via di fuga sx, 8 via di fuga dx
                punti=[[t(p.P[i][0]), t(p.P[i][1]), t(p.T[i][0], 4), t(p.T[i][1], 4), t(p.curva[i], 4), t(p.linea[i], 2),
                        t(largo(i, 1), 2), t(largo(i, -1), 2),
                        cord[1][i] + 2 * cord[-1][i] + 4 * fuga[1][i] + 8 * fuga[-1][i]] for i in range(p.n)])
    assert min(min(q[6], q[7]) for q in dati['punti']) > m + 2 and max(max(q[6], q[7]) for q in dati['punti']) < 14
    assert math.isclose(dati['passo'], 1, abs_tol=0.01)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(QUI, f'kart-{nome}.blend'))
    dati['gomme'] = [round(x, 2) for x in bpy.data.objects['gomme']['posti']]
    with open(os.path.join(FUORI, f'pista-{nome}.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Generato da blender/kart_esporta.py: non modificare a mano. Punti della pista, cordoli, barriere e gomme '
                '(docs/kart.md).\nexport default ' + json.dumps(dati, ensure_ascii=False, separators=(',', ':')) + ';\n')
    glb([o for c in ('Pista', 'Impianto', 'Paesaggio') for o in bpy.data.collections[c].objects if o.name != 'gomme'])
print('esportato', nome)
