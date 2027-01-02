# Toyota TR010: dall'auto approvata (toyota-tr010.blend, con le livree) alla versione leggera per il gioco. L'auto approvata non cambia.
#   blender -b toyota-tr010.blend --python-exit-code 1 --python toyota_esporta.py -- <cartella di uscita>
# Esce toyota.glb con due versioni, da vicino e da lontano (nomi con «_lontana»). I disegni li fa toyota_disegni_gioco.py.
# Stesso metodo e stessi attrezzi della Aston Martin (valkyrie_esporta.py, da tenere accanto). 7 e 8 hanno la stessa forma: cambiano il disegno e
# la macchia di colore di specchietti e telecamera in fondo al foglio.
import ast
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

USCITA = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
os.makedirs(USCITA, exist_ok=True)
QUI = os.path.dirname(os.path.abspath(__file__))
SCENA = bpy.context.scene.collection
AUTO = bpy.data.collections['TOYOTA_nostra']
INIZIO = time.time()
L = {'__name__': 'livree', 'CARTELLA': QUI}
exec(compile(open(os.path.join(QUI, 'toyota_livree.py'), encoding='utf-8').read(), 'livree', 'exec'), L)
SERVE = {'Mucchio', 'unisci', 'leggi', 'forma', 'salda', 'alleggerisci', 'normali_vere', 'uv_carbonio', 'scuri', 'materiale', 'metti', 'colore', 'visibili'}
for n in ast.parse(open(os.path.join(QUI, 'valkyrie_esporta.py'), encoding='utf-8').read()).body:
    if getattr(n, 'name', None) in SERVE:
        exec(compile(ast.Module([n], []), 'valkyrie_esporta.py', 'exec'), globals())

# macchie di colore pieno in fondo al disegno della livrea (disegna in toyota_livree.py), centro di ognuna
MACCHIE = {n: ((3128 + 400 * i) / 8192, 7978 / 8192) for i, n in enumerate(('rosso', 'bianco', 'argento', 'accento'))}
VERNICI = {'vernice_rossa': 'rosso', 'vernice_bianca': 'bianco', 'argento': 'argento'}
DOVE = {
    'livrea_7': 'carrozzeria', **{k: 'carrozzeria' for k in VERNICI}, 'carbonio': 'carbonio', 'dentro_fibra': 'carbonio', 'vetro': 'vetri', 'vetro_faro': 'vetri', 'lampada': 'fari', 'luce_rossa': 'stop',
    **{k: 'cromature' for k in ('cromo', 'specchio', 'scarico', 'viti', 'portamozzo', 'dentro_alluminio', 'dentro_viti', 'dentro_specchio')},
}
# quanto resta di ogni pezzo; gli altri secondo quanti triangoli hanno
RESTA = {
    'pelle': .25, 'cielo': .09, 'vetro': .25, 'vetro_bordo': .35, 'int_guarnizioni': .12, 'int_tetto': .12, 'ala': .30, 'flap': .30, 'fondo': .25, 'estrattore': .24, 'splitter': .30, 'faro_vetro': .3, 'faro_bordo': .5, 'faro_alette': .5,
    'faro_riga': .6, 'faro_riga_cassa': .5, 'int_sedile': .35, 'int_sedile_panno': .35, 'int_volante': .7, 'int_volante_presa': .35, 'int_volante_ghiere': .25, 'int_volante_tasti': .5, 'int_longheroni': .12, 'int_condotti': .25,
    'int_cablaggi': .16, 'specchio': .6, 'pinna': .5, 'cornice_luci': .6, 'labbro_pancia': .5, 'finestra_muso': .6, 'finestra_pancia': .6, 'luce_anello': 1, 'mensola_faro': .8, 'pinnetta': 1, 'fuga': 1,
}
RUOTA = {'gomma': .085, 'razze': .24, 'canale': .16, 'filo': .5, 'campana': .14, 'disco': .12, 'mozzo': .16, 'dado': .12, 'perno': .16, 'tamburo': .16, 'tamburo_coperchio': .16}
FERMI = ('pinza', 'pastiglie', 'tamburo')  # sterzano con la ruota ma non girano
NUMERI = ('int_scritte_volante_schermo', 'int_volante_schermo_riquadri', 'int_scritte_tempi_dati', 'int_tempi_riquadri', 'int_scritte_radar_dati', 'int_radar_auto')  # finti: a parte, nel gioco li sostituisce il cruscotto vivo
DAVANTI = .477  # quanto peso sta davanti: da qui il baricentro, che nel gioco e' l'origine
TERRA = .033  # quota dell'asfalto nella scena: nel gioco e' zero
CENTRO_V = np.array((.167, -.352, .685))  # perno del volante (toyota_interni.py), che qui e' dritto

corto = lambda m: m.name.replace('toyota_', '') if m else ''


def infittisci(P, T, pieno, gradi=1.8):  # divide solo i lati lunghi dove la curva si perde: cosi' i riflessi restano tondi
    P0, T0, N0 = pieno
    bv = BVHTree.FromPolygons(P0.tolist(), T0.tolist())

    def su(X):  # punto della pelle piena piu' vicino e sua normale
        dove, quale = zip(*((h[0], h[2]) for h in (bv.find_nearest(Vector(x)) for x in X)))
        dove, quale = np.array(dove), np.array(quale)
        A, B, C = (P0[T0[quale, k]] for k in range(3))
        v0, v1, v2 = B - A, C - A, dove - A
        a, b, d, e, f = (v0 * v0).sum(1), (v0 * v1).sum(1), (v1 * v1).sum(1), (v2 * v0).sum(1), (v2 * v1).sum(1)
        q = np.maximum(a * d - b * b, 1e-18)
        v, w = np.clip((d * e - b * f) / q, 0, 1)[:, None], np.clip((a * f - b * e) / q, 0, 1)[:, None]
        M = N0[quale]
        R = M[:, 0] * (1 - v - w) + M[:, 1] * v + M[:, 2] * w
        return dove, R / np.maximum(np.linalg.norm(R, axis=1), 1e-9)[:, None]
    for _ in range(2):
        lati = np.sort(np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2), 1)
        E, di, quanti = np.unique(lati, axis=0, return_inverse=True, return_counts=True)
        di = di.ravel()
        NP = su(P)[1]
        mezzo, NM = su(P[E].mean(1))
        a, b = NP[E[:, 0]], NP[E[:, 1]]
        media = (a + b) / np.maximum(np.linalg.norm(a + b, axis=1), 1e-9)[:, None]
        lungo = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1)
        spezza = (quanti == 2) & (lungo > .016) & ((a * b).sum(1) > .5) & ((media * NM).sum(1) < math.cos(math.radians(gradi))) & ((media * NM).sum(1) > .7) & (np.linalg.norm(mezzo - P[E].mean(1), axis=1) < .2 * lungo)
        nuovo = np.full(len(E), -1)
        nuovo[spezza] = len(P) + np.arange(spezza.sum())
        P, di, esce = np.vstack([P, mezzo[spezza]]), di.reshape(-1, 3), []
        for t, m in zip(T.tolist(), nuovo[di].tolist()):
            n = sum(k >= 0 for k in m)
            if n == 3:
                esce += [(t[0], m[0], m[2]), (m[0], t[1], m[1]), (m[2], m[1], t[2]), (m[0], m[1], m[2])]
                continue
            while n and not (m[0] >= 0 and (n == 1 or m[1] >= 0)):  # il lato diviso per primo
                t, m = t[1:] + t[:1], m[1:] + m[:1]
            if n == 2:
                esce += [(m[0], t[1], m[1]), (t[0], m[0], m[1]), (t[0], m[1], t[2])]
            elif n == 1:
                esce += [(t[0], m[0], t[2]), (m[0], t[1], t[2])]
            else:
                esce.append(t)
        T = np.array(esce)
    return P, T


def stendi(P, T, pezzo):  # di nuovo sul disegno della livrea, come fa toyota_livree.py
    ob = forma('tmp_livrea', P, T, bpy.data.materials['toyota_livrea_7'])
    L['stendi'](ob, L['DISEGNATI'][pezzo], pezzo != 'pelle')
    me = ob.data
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers['livrea'].data.foreach_get('uv', uv)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return uv.reshape(-1, 3, 2)


def fai(nome, me, M, mats, resta, scelti=None):  # -> {pezzo del gioco: [Mucchio]}
    co, ve, no, mi = leggi(me)
    co, no = co + M, no / np.maximum(np.linalg.norm(no, axis=-1, keepdims=True), 1e-9)
    if scelti is not None:  # un lato solo, e girato
        s, gira = scelti(co[ve])
        ve, no, mi = ve[s], no[s] @ gira[0].T, mi[s]
        co = (co - gira[1]) @ gira[0].T + gira[1]
    esce = {}
    for i in np.unique(mi):
        n, s = corto(mats[i]), mi == i
        P, T, buoni = salda(co, ve[s])
        if not len(T):
            continue
        dest, C = DOVE.get(n, 'parti'), colore(mats[i])
        P2, T2 = alleggerisci(P, T, resta)
        if nome == 'pelle':
            n0 = len(T2)
            P2, T2 = infittisci(P2, T2, (P, T, no[s][buoni]))
            print('PELLE', n0, '->', len(T2), flush=True)
        Q = P2[T2]
        N = normali_vere(Q, (P, T, no[s][buoni]))
        U = np.zeros((len(Q), 3, 2), np.float32)
        if nome.startswith('int_volante_luci'):
            dest = 'spie'
            C = (.012, .014, .018)  # spente: le accende il gioco
        elif nome.startswith(NUMERI):
            dest = 'numeri'
        elif n.startswith('dentro_luce_'):
            dest = 'spie'
        elif n in VERNICI:
            U[:] = MACCHIE['accento' if L['VESTE'].get(nome) == 'accento' else VERNICI[n]]
        elif dest == 'carrozzeria':
            U = stendi(P2, T2, nome)
        elif dest == 'carbonio':
            U = uv_carbonio(Q, N)
        esce.setdefault(dest, []).append(Mucchio(Q, N, U, np.repeat(np.array(C, np.float32)[None], len(Q), 0)))
    return esce


dg = bpy.context.evaluated_depsgraph_get()
L['misura']()
pezzi, ruote, prima = {}, {}, 0
# le ruote sono inclinate (campanatura): escono dritte, e l'inclinazione la mette il gioco
MOZZI = {}
for o in AUTO.objects:
    if o.name.startswith('toyota_ruota_') and '_gomma' in o.name:
        P = np.array([v.co[:] for v in o.data.vertices])
        c = (P.min(0) + P.max(0)) / 2
        w, E = np.linalg.eigh(np.cov((P - c).T))
        a = E[:, np.argmax([min(abs(w[i] - w[j]) for j in range(3) if j != i) for i in range(3)])]
        a = a * np.sign(a[0])
        chi = o.name[13] + ('S' if c[0] > 0 else 'D')  # S = sinistra, x positivo
        MOZZI[chi] = c, np.array(((a[0], 0, a[2]), (0, 1, 0), (-a[2], 0, a[0])))
        print('MOZZO', chi, c.round(4).tolist(), 'campanatura', round(abs(math.asin(a[2])), 4), 'punta', round(a[1], 5), flush=True)
for o in sorted(AUTO.objects, key=lambda o: o.name):
    nome = o.name.split('.')[0].replace('toyota_', '', 1)
    if o.type != 'MESH':
        continue
    e = o.evaluated_get(dg)
    me = e.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    prima += n
    mats = [s.material for s in o.material_slots]
    M = np.zeros(3, np.float32)  # le forme sono gia' al loro posto: la posizione dell'oggetto serve solo ad affiancarle
    if nome.startswith('ruota_'):
        cosa = nome.split('_', 2)[2]
        for lato in 'SD':
            chi = nome[6] + lato
            dove, R = MOZZI[chi]
            m = [m for v in fai(nome, me, M, mats, RUOTA.get(cosa, .18 if n > 1000 else .4 if n > 300 else 1), lambda Q: ((Q[:, :, 0].mean(1) > 0) == (lato == 'S'), (R, dove))).values() for m in v] if n else []
            if not m:
                continue
            r = ruote.setdefault(chi, {'fermi': [], 'girano': [], 'dove': dove})
            if cosa == 'gomma':
                r['gomma'] = unisci(m)
            else:
                r['fermi' if cosa.startswith(FERMI) else 'girano'] += m
    else:
        gruppo = 'volante_' if nome.startswith(('int_volante', 'int_scritte_volante')) else ''
        piano = any(k in nome for k in ('scritte', 'segni', 'segno', 'riquadri', 'tacche', 'radar', 'targa'))  # lettere e disegnini: non si toccano
        for k, v in fai(nome, me, M, mats, 1 if piano else RESTA.get(nome, .15 if n > 4000 else .22 if n > 1500 else .32 if n > 900 else .5 if n > 300 else 1)).items():
            if gruppo and k in ('parti', 'cromature'):
                k = 'parti'
            if nome.startswith(('faro_', 'sosp_')) and k == 'cromature':
                k = 'minuti'  # specchietti dei fari e ferri delle sospensioni: da lontano non servono
            pezzi.setdefault(gruppo + k, []).extend(v)
    e.to_mesh_clear()
pezzi = {k: unisci(v) for k, v in pezzi.items()}
for s, r in ruote.items():
    r['fermi'], r['girano'] = unisci(r['fermi']), unisci(r['girano'])
    g, lato = r['gomma'], 1 if s[1] == 'S' else -1  # le scritte: stesso conto di toyota_ruote.py
    f = np.cross(g.P[:, 1] - g.P[:, 0], g.P[:, 2] - g.P[:, 0])
    f /= np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]
    X = g.P - r['dove']
    g.U = np.where((f[:, 0] * lato > .35)[:, None, None], np.stack([X[..., 1] * lato, X[..., 2]], -1) / .731 + .5, 2 / 2048).astype(np.float32)
print('ALLEGGERITA', prima, {k: len(m.P) for k, m in pezzi.items()}, {s: [len(r[k].P) for k in ('gomma', 'girano', 'fermi')] for s, r in ruote.items()}, round(time.time() - INIZIO), 's', flush=True)

# --- via i triangoli che non si vedono ne' da fuori ne' dal posto di guida (i vetri lasciano vedere dentro)
ostacoli = np.concatenate([m.P for k, m in pezzi.items() if k != 'vetri' and not k.startswith('volante')])
BV = BVHTree.FromPolygons(ostacoli.reshape(-1, 3).tolist(), np.arange(len(ostacoli) * 3).reshape(-1, 3).tolist())
X0 = CENTRO_V[0]
OCCHI = [Vector(p) for p in ((X0, .02, .87), (X0, .10, .87), (X0, -.10, .86), (X0 - .08, .01, .86), (X0 + .08, .01, .86))]
DIR = []
for i in range(110):
    z = 1 - 2 * (i + .5) / 110
    if z > -.08:
        r, g = math.sqrt(1 - z * z), i * 2.399963
        DIR.append((r * math.cos(g), r * math.sin(g), z))
DIR = np.array(DIR)


fuori, lavori = {}, []
for k, m in pezzi.items():
    if k not in ('vetri', 'spie', 'numeri') and not k.startswith('volante'):
        lavori += [(k, a) for a in range(0, len(m.P), 1500)]


def lavora(q):
    return visibili(pezzi[q[0]].P[q[1]:q[1] + 1500])


if sys.platform == 'linux':
    from multiprocessing import get_context

    with get_context('fork').Pool(min(4, os.cpu_count() or 1)) as pool:
        esiti = pool.map(lavora, lavori, chunksize=1)
else:
    esiti = [lavora(q) for q in lavori]
for k in {k for k, _ in lavori}:
    si = np.concatenate([e for (q, _), e in zip(lavori, esiti) if q == k])
    fuori[k] = pezzi[k].tieni(si == 2)
    pezzi[k] = pezzi[k].tieni(si > 0)
print('VISIBILE', {k: len(m.P) for k, m in pezzi.items()}, 'DA FUORI', {k: len(m.P) for k, m in fuori.items()}, round(time.time() - INIZIO), 's', flush=True)

pezzi['cromature'] = unisci([pezzi['cromature'], pezzi.pop('minuti')])


# --- versione da lontano: quello che si vede da fuori, molto piu' leggero, tutto in pochi pezzi
def lontano(m, quanti, livrea=False):
    P, T, buoni = salda(m.P.reshape(-1, 3), np.arange(len(m.P) * 3).reshape(-1, 3), 1e-4)
    N0, C0, U0 = m.N[buoni], m.C[buoni], m.U[buoni]
    P2, T2 = alleggerisci(P, T, min(1, quanti / max(1, len(P[T]))))
    Q = P2[T2]
    N = normali_vere(Q, (P, T, N0))
    bv = BVHTree.FromPolygons(P.tolist(), T.tolist())
    da = np.array([bv.find_nearest(Vector(c))[2] for c in Q.mean(1)])
    U = np.zeros((len(Q), 3, 2), np.float32)
    if livrea:
        # ogni triangolo resta sul riquadro del disegno dove stava quello pieno
        u, v = U0[da].mean(1).T * 8192
        m = (v > 7700) & (u > 2950)  # le macchie di colore
        U[m] = U0[da][m][:, :1]
        for asse, verso, ua, va, u0, v0, lu, lv, px, py in L['VISTE'].values():
            t = (u >= px) & (u <= px + lu * 1400) & (v >= py) & (v <= py + lv * 1400)
            U[t, :, 0] = (px + np.clip(Q[t][..., ua] - u0, .001, lu - .001) * 1400) / 8192
            U[t, :, 1] = (py + np.clip(Q[t][..., va] - v0, .001, lv - .001) * 1400) / 8192
    return Mucchio(Q, N, U, C0[da])


lontani = {
    'carrozzeria': lontano(fuori['carrozzeria'], 9500, True),
    'parti': unisci([lontano(fuori['parti'], 2600), scuri(lontano(fuori['carbonio'], 4600), (.022, .022, .025)), lontano(fuori['cromature'], 700)]),
    'vetri': lontano(pezzi['vetri'], 700),
    'fari': lontano(pezzi['fari'], 450),
    'stop': lontano(pezzi['stop'], 200),
}

# --- file per il gioco
for m in [m for m in bpy.data.materials if not m.library]:
    m.name = 't_' + m.name
for o in [o for o in bpy.data.objects if not o.library] + [q for q in bpy.data.meshes if not q.library]:  # i nomi liberi servono ai pezzi del gioco
    o.name = 't_' + o.name
MAT = {
    'carrozzeria': materiale('carrozzeria', (1, 1, 1), ruvido=.3), 'carbonio': materiale('carbonio', (1, 1, 1), ruvido=.38), 'parti': materiale('parti'), 'cromature': materiale('cromature', ruvido=.3, metallo=.85),
    'spie': materiale('spie'), 'vetri': materiale('vetri', (.10, .12, .14), alfa=.24, ruvido=.03), 'fari': materiale('fari', (1, .95, .86), (1, .95, .86), .9),
    'stop': materiale('stop', (.75, .03, .025), (1, .02, .01), 1), 'volante': materiale('volante'), 'ruota': materiale('ruota', (1, 1, 1), ruvido=.85), 'cerchio': materiale('cerchio', ruvido=.35, metallo=.3),
}
conti, gioco = {}, []
CON_DISEGNO = ('carrozzeria', 'carbonio')
for k, m in pezzi.items():
    if not k.startswith('volante_'):
        metti(k, m, 'spie' if k == 'numeri' else k, disegno=k in CON_DISEGNO)
v = metti('volante', pezzi['volante_parti'], 'volante', CENTRO_V)
for k, m in pezzi.items():
    if k.startswith('volante_') and k != 'volante_parti':
        m.P = m.P - CENTRO_V
        metti(k, m, 'spie' if k[8:] == 'numeri' else k[8:], padre=v, disegno=k[8:] in CON_DISEGNO)
for k, m in lontani.items():
    metti(k + '_lontana', m, k, disegno=k == 'carrozzeria')
for s, r in ruote.items():
    dove = r['dove']
    g = metti('ruota_' + s, r['gomma'], 'ruota', dove, disegno=True)
    r['girano'].P = r['girano'].P - dove
    metti('cerchio_' + s, r['girano'], 'cerchio', padre=g)
    metti('pinza_' + s, r['fermi'], 'cerchio', dove)
    nero = scuri(Mucchio(r['gomma'].P - dove, r['gomma'].N, r['gomma'].U, r['gomma'].C), (.018, .018, .02))
    a, x = np.linspace(0, 2 * math.pi, 25), (-.115 if s[1] == 'S' else .115)  # fondo nero dietro ai raggi: da lontano niente fessure
    D = np.array([[(x, 0, 0), (x, .262 * math.cos(u), .262 * math.sin(u)), (x, .262 * math.cos(v), .262 * math.sin(v))] for u, v in zip(a, a[1:])], np.float32)
    D = D if s[1] == 'S' else D[:, ::-1]
    fondo = Mucchio(D, np.tile(np.array((1 if s[1] == 'S' else -1, 0, 0), np.float32), (24, 3, 1)), np.zeros((24, 3, 2), np.float32), np.full((24, 3), .006, np.float32))
    metti(f'ruota_{s}_lontana', unisci([lontano(nero, 560), lontano(r['girano'], 1000), fondo]), 'cerchio').location = dove

# il gioco vuole l'asfalto a zero e il baricentro nell'origine
ya, yp = (np.mean([ruote[k + l]['dove'][1] for l in 'SD']) for k in 'AP')
AVANTI = ya + (yp - ya) * (1 - DAVANTI)
for o in gioco:
    if not o.parent:
        o.location.y -= AVANTI
        o.location.z -= TERRA
for o in bpy.context.view_layer.objects:
    o.select_set(o in gioco)
file = os.path.join(USCITA, 'toyota.glb')
bpy.ops.export_scene.gltf(filepath=file, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_cameras=False, export_lights=False, export_normals=True, export_texcoords=True,
                          export_vertex_color='MATERIAL', export_draco_mesh_compression_enable=True, export_draco_position_quantization=15, export_draco_normal_quantization=10, export_draco_color_quantization=10,
                          export_draco_texcoord_quantization=15)
vicino = sum(n for k, n in conti.items() if 'lontana' not in k)
print('ESITO', json.dumps({'prima': prima, 'vicino': vicino, 'lontano': sum(conti.values()) - vicino, 'volante': CENTRO_V.round(4).tolist(), 'avanti': round(AVANTI, 4), 'passo': round(yp - ya, 4), 'pezzi': conti, 'KB': round(os.path.getsize(file) / 1024), 'secondi': round(time.time() - INIZIO)}), flush=True)
