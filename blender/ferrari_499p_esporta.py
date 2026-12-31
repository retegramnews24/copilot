# Binotto GT: dalla Ferrari 499P approvata (ferrari-499p.blend, ferrari_499p_build.py e ferrari_499p_livree.py) al file per il gioco. L'auto approvata non cambia.
#   blender -b ferrari-499p.blend --python-exit-code 1 --python ferrari_499p_esporta.py -- <cartella di uscita>
# Esce f499.glb con due versioni dell'auto, da vicino e da lontano (nomi con «_lontana»). I disegni li fa ferrari_499p_disegni_gioco.py.
# Stesso metodo della GT (gt_nuova_esporta.py, da cui prende gli attrezzi). Le tre auto hanno la stessa forma: cambia solo il disegno;
# quello che ha solo la 83 sta nel pezzo solo_83.
import ast
import json
import math
import os
import sys
from multiprocessing import get_context

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

USCITA = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
os.makedirs(USCITA, exist_ok=True)
QUI = os.path.dirname(os.path.abspath(__file__))
SCENA = bpy.context.scene.collection
AUTO, AUTO_83 = bpy.data.collections['FERRARI_499P'], bpy.data.collections['FERRARI_499P_83']
_serve = {'Mucchio', 'unisci', 'leggi', 'forma', 'salda', 'alleggerisci', 'normali_vere', 'uv_carbonio', 'scuri', 'materiale', 'metti', 'quota'}
for _n in ast.parse(open(os.path.join(QUI, 'gt_nuova_esporta.py'), encoding='utf-8').read()).body:
    if getattr(_n, 'name', None) in _serve or isinstance(_n, ast.Assign) and getattr(_n.targets[0], 'id', '') in _serve:
        exec(compile(ast.Module([_n], []), 'gt_nuova_esporta', 'exec'))
L = {'__name__': 'livree', 'CARTELLA_F499': QUI}
exec(compile(open(os.path.join(QUI, 'ferrari_499p_livree.py'), encoding='utf-8').read(), 'livree', 'exec'), L)

# macchie di colore pieno in fondo al disegno della livrea (ferrari_499p_disegni_gioco.py): lama sotto l'ala e specchietti
LAMA, SPECCHI = (328 / 8192, 7978 / 8192), (728 / 8192, 7978 / 8192)
DOVE = {
    'livrea_51': 'carrozzeria', 'livrea_83': 'carrozzeria', 'vernice': 'carrozzeria', 'lama_51': 'carrozzeria',
    'carbonio': 'carbonio', 'carbonio_dentro': 'carbonio', 'vetro': 'vetri', 'vetro_faro': 'vetri', 'luce': 'fari', 'lampada': 'fari', 'luce_rossa': 'stop',
    'ferro': 'cromature', 'specchio': 'cromature', 'pannelli': 'schermi', 'schermi': 'schermi',
}
# quanto resta di ogni pezzo; gli altri secondo quanti triangoli hanno
RESTA = {'corpo': .21, 'muso': .23, 'splitter': .14, 'nero_cofano': .22, 'specchietto': .20, 'paratia_ala': .25, 'ala_sotto': .30, 'ala_flap': .30, 'parabrezza': .30, 'visiera': .6, 'faro_vetro': .22,
         'faro_ghiere': .16, 'faro_lampade': .16, 'faro_bordo': .22, 'faro': .3, 'lametta_bocca': .25, 'sosp_perno': .12, 'sosp_braccio': .22, 'sosp_unione': .2, 'sosp_scodella': .16, 'sosp_portamozzo': .3,
         'sedile': .4, 'tubi_fianco': .22, 'tasti': .2, 'tasti_simboli': 1, 'luci_dietro': .4, 'volante_presa': .35, 'volante_led': .4, 'gancio_davanti': .4, 'ripiano_cupola': .2, 'cavi': .3, 'parasole': .4,
         'ripiano_cucitura': .34, 'volante_scritte': 1, 'volante_centro': 1, 'cintura': 1}
RUOTA = {'gomma': .10, 'razze': .24, 'cerchio': .20, 'pinza': .16, 'disco': .20, 'mozzo': .16, 'campana': .20, 'bulloni': .25, 'portamozzo': .25, 'fori_mozzo': .25, 'tamburo': .3, 'campana_fondo': .2, 'pinza_ferri': .2,
         'ogiva': .4, 'pastiglie': .3, 'dado': .4, 'usura': .6, 'corona': .6}
FERMI = {'pinza', 'pinza_ferri', 'pastiglie', 'portamozzo', 'tamburo'}  # sterzano con la ruota ma non girano
CENTRO_V = np.array((.145, -.664, .605))  # perno del volante (sul_volante in ferrari_499p_build.py)
corto = lambda m: m.name.replace('f499_', '') if m else ''


def stendi(P, T, visiera):  # di nuovo sul disegno della livrea, come fa ferrari_499p_livree.py
    ob = forma('visiera_tmp' if visiera else 'corpo_tmp', P, T, bpy.data.materials['f499_vernice'])
    ob.name = 'visiera_tmp' if visiera else 'corpo_tmp'
    L['stendi499'](ob)
    me = ob.data
    uv = np.empty(len(me.loops) * 2, np.float32)
    L['strato_uv'](me).data.foreach_get('uv', uv)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return uv.reshape(-1, 3, 2)


def fai(nome, o, me, M, resta):  # -> {pezzo del gioco: [Mucchio]}
    co, ve, no, mi = leggi(me)
    co = co @ M[:3, :3].T + M[:3, 3]
    no = no @ M[:3, :3].T
    no /= np.maximum(np.linalg.norm(no, axis=-1, keepdims=True), 1e-9)
    uv0 = None
    esce = {}
    for i in np.unique(mi):
        mat = o.material_slots[i].material
        n = corto(mat)
        s = mi == i
        P, T, buoni = salda(co, ve[s])
        if not len(T):
            continue
        dest = DOVE.get(n, 'parti')
        if dest == 'schermi':  # scritte: restano come sono, col loro posto nel disegno
            lo = np.array([t.loops for t in me.loop_triangles])[s]
            uv0 = np.empty(len(me.loops) * 2, np.float32)
            me.uv_layers.active.data.foreach_get('uv', uv0)
            esce.setdefault(dest, []).append(Mucchio(co[ve[s]], no[s], uv0.reshape(-1, 2)[lo], np.ones((s.sum(), 3), np.float32)))
            continue
        P2, T2 = alleggerisci(P, T, resta * (.55 if n == 'nero' and nome in ('corpo', 'muso') else 1))
        Q = P2[T2]
        N = normali_vere(Q, (P, T, no[s][buoni]))
        U = np.zeros((len(Q), 3, 2), np.float32)
        C = mat.diffuse_color[:3]
        if nome == 'volante_led':
            dest, C = 'spie', (.012, .014, .018)  # spenti: li accende il gioco (cruscotto.js)
        elif nome == 'schermo_led':
            dest = 'spie'
        elif nome == 'specchietto' and dest == 'carbonio':
            dest = 'carrozzeria'
            U[:] = SPECCHI
        elif n == 'lama_51':
            U[:] = LAMA
        elif dest == 'carrozzeria':
            U = stendi(P2, T2, nome == 'visiera')
        elif dest == 'carbonio':
            U = uv_carbonio(Q, N)
        if nome == 'visiera':  # da dentro la fascia e' nera, non con le scritte al contrario
            esce.setdefault('parti', []).append(Mucchio((Q - N * .0008)[:, ::-1], -N[:, ::-1], U * 0, np.full((len(Q), 3), .006, np.float32)))
        esce.setdefault(dest, []).append(Mucchio(Q, N, U, np.repeat(np.array(C, np.float32)[None], len(Q), 0)))
    return esce


dg = bpy.context.evaluated_depsgraph_get()
grandi = [o for o in AUTO.objects if o.name.split('.')[0] in ('muso', 'corpo', 'maniglia')]
for v in L['CORPO']:
    L['FONDI'][v] = L['fondale'](v, grandi, ('f499_vernice',))
pezzi, ruote, prima = {}, {}, 0
# le ruote sono inclinate (campanatura): escono dritte, col mozzo nel loro centro, e l'inclinazione la mette il gioco (veicoli.js),
# se no girando ballerebbero
MOZZI = {}
for o in AUTO.objects:
    if o.name.startswith('ruota_') and '_gomma' in o.name:
        x = [q[0] for q in o.bound_box]
        M, lato = np.array(o.matrix_world), 1 if o.name[7] == 'S' else -1
        R = M[:3, :3] @ np.diag((lato, 1, 1))
        xc = (min(x) + max(x)) / 2
        MOZZI[o.name[6:8]] = xc, M[:3, :3] @ (xc, 0, 0) + M[:3, 3]
        print('MOZZO', o.name[6:8], MOZZI[o.name[6:8]][1].round(4).tolist(), 'campanatura', round(math.asin(-R[2, 0]) * lato, 4), 'altri giri', round(R[1, 0], 5), round(R[2, 1], 5), flush=True)
for o in sorted(AUTO.objects, key=lambda o: o.name) + [o for o in AUTO_83.objects if o.name.startswith('coperto_83')]:
    if o.type != 'MESH':
        continue
    nome = o.name.split('.')[0]
    me = o.evaluated_get(dg).to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    M = np.array(o.matrix_world)
    if nome.startswith('coperto_83'):
        nome = 'coperto_83'
        M[0, 3] += 5.2  # la 83 sta accanto alle altre
    else:
        prima += n
    if nome.startswith('ruota_'):
        s, cosa = nome[6:8], nome[9:]
        xc, dove = MOZZI[s]
        lato = 1 if s[1] == 'S' else -1
        M = np.eye(4)
        M[0, 0], M[:3, 3] = lato, dove - (lato * xc, 0, 0)
        r = ruote.setdefault(s, {'fermi': [], 'girano': [], 'dove': dove})
        m = [m for v in fai(nome, o, me, M, RUOTA[cosa]).values() for m in v]
        if cosa == 'gomma':
            r['gomma'] = unisci(m)
        else:
            r['fermi' if cosa in FERMI else 'girano'] += m
    else:
        gruppo = 'volante_' if nome.startswith('volante') else 'solo_83_' if nome == 'coperto_83' else ''
        for k, v in fai(nome, o, me, M, RESTA.get(nome, .15 if n > 4000 else .3 if n > 900 else .5 if n > 300 else 1)).items():
            if gruppo == 'volante_' and k in ('parti', 'cromature'):
                k = 'parti'
            pezzi.setdefault(gruppo + k, []).extend(v)
    o.evaluated_get(dg).to_mesh_clear()
pezzi = {k: unisci(v) for k, v in pezzi.items()}
for s, r in ruote.items():
    r['fermi'], r['girano'] = unisci(r['fermi']), unisci(r['girano'])
    # le scritte della gomma: stesso conto di gomme() in ferrari_499p_livree.py
    g, lato, fianco = r['gomma'], 1 if s[1] == 'S' else -1, 1.012 if s[0] == 'P' else 1
    f = np.cross(g.P[:, 1] - g.P[:, 0], g.P[:, 2] - g.P[:, 0])
    f /= np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]
    X = (g.P - r['dove']) / fianco
    g.U = np.where((f[:, 0] * lato > .35)[:, None, None], np.stack([X[..., 1] * lato, X[..., 2]], -1) / .72 + .5, 2 / 2048).astype(np.float32)
print('ALLEGGERITA', prima, {k: len(m.P) for k, m in pezzi.items()}, {s: [len(r[k].P) for k in ('gomma', 'girano', 'fermi')] for s, r in ruote.items()}, flush=True)

# --- via i triangoli che non si vedono ne' da fuori ne' dal posto di guida (i vetri lasciano vedere dentro)
ostacoli = np.concatenate([m.P for k, m in pezzi.items() if k != 'vetri' and not k.startswith(('volante', 'solo_83'))])
BV = BVHTree.FromPolygons(ostacoli.reshape(-1, 3).tolist(), np.arange(len(ostacoli) * 3).reshape(-1, 3).tolist())
OCCHI = [Vector(p) for p in ((.144, -.15, .80), (.144, -.05, .84), (.144, -.25, .78), (.07, -.13, .82), (.22, -.13, .82))]
DIR = []
for i in range(110):
    z = 1 - 2 * (i + .5) / 110
    if z > -.08:
        r, g = math.sqrt(1 - z * z), i * 2.399963
        DIR.append((r * math.cos(g), r * math.sin(g), z))
DIR = np.array(DIR)


def visibili(P):  # 2 si vede da fuori, 1 solo dal posto di guida, 0 mai
    si = np.zeros(len(P), int)
    F = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    F /= np.maximum(np.linalg.norm(F, axis=1), 1e-12)[:, None]
    for i, (Q, n) in enumerate(zip(P, F)):
        c = Q.mean(0)
        k = DIR @ n
        ordine = np.argsort(-abs(k))
        punti = [c, *(c + (Q - c) * .8)]
        if max(np.linalg.norm(Q - Q[[1, 2, 0]], axis=1)) > .04:  # triangolo lungo: puo' spuntare solo un pezzetto
            punti += [Q[a] * u + Q[b] * v + Q[e] * (1 - u - v) for a, b, e in ((0, 1, 2), (1, 2, 0), (2, 0, 1)) for u, v in ((.48, .48), (.7, .25), (.25, .7))]
        for p in punti:
            su, giu = Vector(p + n * .0005), Vector(p - n * .0005)
            if any(BV.ray_cast(su if k[j] > 0 else giu, Vector(DIR[j]))[0] is None for j in ordine):
                si[i] = 2
                break
            if not si[i]:
                for o in OCCHI:
                    d = o - Vector(p)
                    if BV.ray_cast(su if d.dot(Vector(n)) > 0 else giu, d.normalized(), d.length)[0] is None:
                        si[i] = 1
                        break
    return si


fuori, lavori = {}, []
for k, m in pezzi.items():
    if k not in ('vetri', 'spie', 'schermi') and not k.startswith(('volante', 'solo_83')):
        lavori += [(k, a) for a in range(0, len(m.P), 1500)]


def lavora(q):
    return visibili(pezzi[q[0]].P[q[1]:q[1] + 1500])


if sys.platform == 'linux':
    with get_context('fork').Pool(min(4, os.cpu_count() or 1)) as pool:
        esiti = pool.map(lavora, lavori, chunksize=1)
else:
    esiti = [lavora(q) for q in lavori]
for k in {k for k, _ in lavori}:
    si = np.concatenate([e for (q, _), e in zip(lavori, esiti) if q == k])
    fuori[k] = pezzi[k].tieni(si == 2)
    pezzi[k] = pezzi[k].tieni(si > 0)
print('VISIBILE', {k: len(m.P) for k, m in pezzi.items()}, 'DA FUORI', {k: len(m.P) for k, m in fuori.items()}, flush=True)


# --- versione da lontano: quello che si vede da fuori, molto piu' leggero, tutto in pochi pezzi
def lontano(m, quanti, livrea=False):
    P, T, buoni = salda(m.P.reshape(-1, 3), np.arange(len(m.P) * 3).reshape(-1, 3), 1e-4)
    N0, C0, U0 = m.N[buoni], m.C[buoni], m.U[buoni]
    P2, T2 = alleggerisci(P, T, min(1, quanti / max(1, len(P[T]))))
    Q = P2[T2]
    N = normali_vere(Q, (P, T, N0))
    bv = BVHTree.FromPolygons(P.tolist(), T.tolist())
    da = [bv.find_nearest(Vector(c))[2] for c in Q.mean(1)]
    U = np.zeros((len(Q), 3, 2), np.float32)
    if livrea:
        c = Q.mean(1)
        macchia = (U0[da][:, :, 1].min(1) > 7850 / 8192) & (U0[da][:, :, 0].max(1) < 900 / 8192)  # lama e specchietti
        vetro = (U0[da][:, :, 0].min(1) > 5800 / 8192) & (U0[da][:, :, 1].min(1) > 6100 / 8192)
        U[macchia] = U0[da][macchia][:, :1]
        for quali, visiera in ((vetro, True), (~vetro & ~macchia, False)):
            if quali.any():
                U[quali] = stendi(P2, T2[quali], visiera)
    return Mucchio(Q, N, U, C0[da])


lontani = {
    'carrozzeria': lontano(fuori['carrozzeria'], 9500, True),
    'parti': unisci([lontano(fuori['parti'], 3200), scuri(lontano(fuori['carbonio'], 4200), (.022, .022, .025)), lontano(fuori['cromature'], 400)]),
    'vetri': lontano(pezzi['vetri'], 700),
    'fari': lontano(pezzi['fari'], 250),
    'stop': lontano(pezzi['stop'], 200),
}

# --- file per il gioco
for m in [m for m in bpy.data.materials if not m.library]:  # quelli della guida sono collegati: non si toccano
    m.name = 'v_' + m.name
for o in [o for o in bpy.data.objects if not o.library] + [q for q in bpy.data.meshes if not q.library]:  # i nomi liberi servono ai pezzi del gioco
    o.name = 'v_' + o.name
MAT = {
    'carrozzeria': materiale('carrozzeria', (1, 1, 1), ruvido=.3), 'carbonio': materiale('carbonio', (1, 1, 1), ruvido=.38), 'parti': materiale('parti'), 'cromature': materiale('cromature', ruvido=.3, metallo=.85),
    'spie': materiale('spie'), 'schermi': materiale('schermi', (1, 1, 1)), 'vetri': materiale('vetri', (.10, .12, .14), alfa=.24, ruvido=.03), 'fari': materiale('fari', (.86, .93, 1), (.86, .93, 1), .9),
    'stop': materiale('stop', (.75, .03, .025), (1, .02, .01), 1), 'volante': materiale('volante'), 'ruota': materiale('ruota', (1, 1, 1), ruvido=.85), 'cerchio': materiale('cerchio', ruvido=.35, metallo=.3),
}
conti, gioco = {}, []
CON_DISEGNO = ('carrozzeria', 'carbonio', 'schermi')
for k, m in pezzi.items():
    if not k.startswith(('volante_', 'solo_83')):
        metti(k, m, k, disegno=k in CON_DISEGNO)
metti('solo_83', pezzi['solo_83_carrozzeria'], 'carrozzeria', disegno=True)
v = metti('volante', pezzi['volante_parti'], 'volante', CENTRO_V)
for k, m in pezzi.items():
    if k.startswith('volante_') and k != 'volante_parti':
        m.P = m.P - CENTRO_V
        metti(k, m, k[8:], padre=v, disegno=k[8:] in CON_DISEGNO)
for k, m in lontani.items():
    metti(k + '_lontana', m, k, disegno=k == 'carrozzeria')
for s, r in ruote.items():
    dove = r['dove']
    g = metti('ruota_' + s, r['gomma'], 'ruota', dove, disegno=True)
    r['girano'].P = r['girano'].P - dove
    metti('cerchio_' + s, r['girano'], 'cerchio', padre=g)
    metti('pinza_' + s, r['fermi'], 'cerchio', dove)
    nero = scuri(Mucchio(r['gomma'].P - dove, r['gomma'].N, r['gomma'].U, r['gomma'].C), (.018, .018, .02))
    metti(f'ruota_{s}_lontana', unisci([lontano(nero, 420), lontano(r['girano'], 700)]), 'cerchio').location = dove

for o in bpy.context.view_layer.objects:
    o.select_set(o in gioco)
file = os.path.join(USCITA, 'f499.glb')
bpy.ops.export_scene.gltf(filepath=file, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_cameras=False, export_lights=False, export_normals=True, export_texcoords=True,
                          export_vertex_color='MATERIAL', export_draco_mesh_compression_enable=True, export_draco_position_quantization=15, export_draco_normal_quantization=10, export_draco_color_quantization=10,
                          export_draco_texcoord_quantization=15)
vicino = sum(n for k, n in conti.items() if 'lontana' not in k)
print('ESITO', json.dumps({'prima': prima, 'vicino': vicino, 'lontano': sum(conti.values()) - vicino, 'pezzi': conti, 'KB': round(os.path.getsize(file) / 1024)}), flush=True)
