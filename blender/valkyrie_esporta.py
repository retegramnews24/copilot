# Aston Martin Valkyrie: dall'auto approvata (aston-valkyrie.blend, con le livree) alla versione leggera per il gioco. L'auto approvata non cambia.
#   blender -b aston-valkyrie.blend --python-exit-code 1 --python valkyrie_esporta.py -- <cartella di uscita>
# Esce valkyrie.glb con due versioni, da vicino e da lontano (nomi con «_lontana»). I disegni li fa valkyrie_disegni_gioco.py.
# Stesso metodo della Ferrari (ferrari_499p_esporta.py). 007 e 009 hanno la stessa forma: cambiano il disegno e quattro macchie di colore in fondo al foglio.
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
AUTO = bpy.data.collections['VALKYRIE_nostra']
INIZIO = time.time()
L = {'__name__': 'livree', 'CARTELLA': QUI}
exec(compile(open(os.path.join(QUI, 'valkyrie_livree.py'), encoding='utf-8').read(), 'livree', 'exec'), L)

if '--disegni' in sys.argv:  # rifa' anche i due disegni grandi
    L['misura']()  # prima le profondita' della pelle, altrimenti il disegno esce sbagliato
    for n in ('007', '009'):
        L['disegna'](n)

# macchie di colore pieno in fondo al disegno della livrea (disegna in valkyrie_livree.py), centro di ognuna
MACCHIE = {'accento_007': (328 / 8192, 7978 / 8192), 'petrolio_chiaro': (728 / 8192, 7978 / 8192), 'petrolio_scuro': (1128 / 8192, 7978 / 8192), 'petrolio': (1528 / 8192, 7978 / 8192)}
DOVE = {
    'livrea_007': 'carrozzeria', **{k: 'carrozzeria' for k in MACCHIE}, 'carbonio': 'carbonio', 'fibra_dentro': 'carbonio', 'vetro': 'vetri', 'vetro_faro': 'vetri', 'lampada': 'fari', 'luce_rossa': 'stop',
    'cromo': 'cromature', 'specchio': 'cromature', 'scarico': 'cromature', 'cassetta': 'cromature', 'alluminio': 'cromature', 'viti': 'cromature', 'portamozzo': 'cromature',
}
# quanto resta di ogni pezzo; gli altri secondo quanti triangoli hanno
RESTA = {
    'pelle': .30, 'parete': .25, 'cielo': .10, 'estrattore': .22, 'faro_anelli': .16, 'faro_lampade': .20, 'faro_cassette': .22, 'faro_vetro': .3, 'faro_bordo': .5, 'vetro': .30, 'vetro_bordo': .35, 'int_soffitto': .10,
    'int_tubo_aria_righe': .42, 'int_tubo_aria': .34, 'int_sedile': .35, 'int_sedile_panno': .35, 'int_volante': .7, 'int_volante_presa': .35, 'int_volante_ghiere': .25, 'scarico': .18, 'splitter': .22, 'splitter_dietro': .18,
    'aletta_1': .16, 'aletta_2': .16, 'fondo': .25, 'muso_sotto': .25, 'paratia': .5, 'pinna': .5, 'specchio': .6, 'ala': 1, 'flap': 1, 'int_longheroni': .12, 'int_ripiano': .22, 'int_leve_palline': .14, 'int_leve_pallini': .14,
    'int_tiranti': .2, 'int_volante_tasti': .5, 'fuga': 1, 'muso_guancia': .3,
}
RUOTA = {'gomma': .085, 'razze': .24, 'cerchio': .20, 'campana': .14, 'disco': .16, 'mozzo': .16, 'dado': .16, 'tamburo': .16, 'anello': .16, 'perno': .25, 'fori': .25}
FERMI = ('pinza', 'pastiglie', 'tamburo')  # sterzano con la ruota ma non girano
NUMERI = ('int_volante_schermo_dati', 'int_volante_schermo_riquadri', 'int_tempi_dati', 'int_tempi_riquadri', 'int_tempi_barra_punti')  # finti: a parte, nel gioco li sostituisce il cruscotto vivo
AVANTI = .248  # di quanto l'auto va avanti nel file del gioco
CENTRO_V = np.array((0., -.600, .645))  # perno del volante (valkyrie_interni.py); la x si legge dal pezzo
# --- attrezzi, gli stessi della GT (gt_nuova_esporta.py)
class Mucchio:  # triangoli: punti, normali per angolo, uv, colore
    def __init__(self, P, N, U, C):
        self.P, self.N, self.U, self.C = P, N, U, C

    def tieni(self, m):
        return Mucchio(self.P[m], self.N[m], self.U[m], self.C[m])


def unisci(lista):
    return Mucchio(*(np.concatenate([getattr(m, k) for m in lista]) for k in 'PNUC'))


def leggi(me):
    me.calc_loop_triangles()
    n, nl, nv = len(me.loop_triangles), len(me.loops), len(me.vertices)
    co, lo, ve, no, mi = np.empty(nv * 3, np.float32), np.empty(n * 3, int), np.empty(n * 3, int), np.empty(nl * 3, np.float32), np.empty(n, int)
    me.vertices.foreach_get('co', co)
    me.loop_triangles.foreach_get('loops', lo)
    me.loop_triangles.foreach_get('vertices', ve)
    me.loop_triangles.foreach_get('material_index', mi)
    me.corner_normals.foreach_get('vector', no)
    return co.reshape(-1, 3), ve.reshape(-1, 3), no.reshape(-1, 3)[lo.reshape(-1, 3)], mi


def forma(nome, P, T, mat=None):
    me = bpy.data.meshes.new(nome)
    me.from_pydata(P.tolist(), [], T.tolist())
    me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(nome, me)
    SCENA.objects.link(ob)
    return ob


def salda(P, T, passo=2e-5):  # punti doppi via, triangoli schiacciati via
    k = np.round(P / passo).astype(np.int64)
    _, primo, dove = np.unique(k, axis=0, return_index=True, return_inverse=True)
    T = dove.ravel()[T]
    buoni = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])
    usati, T2 = np.unique(T[buoni], return_inverse=True)
    return P[primo][usati], T2.reshape(-1, 3), buoni


def alleggerisci(P, T, resta):
    if resta >= 1 or len(T) < 24:
        return P, T
    ob = forma('tmp', P, T)
    d = ob.modifiers.new('d', 'DECIMATE')
    d.ratio = resta
    d.use_collapse_triangulate = True
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co, ve, _, _ = leggi(me)
    co, ve = co.copy(), ve.copy()
    me = ob.data
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return (co, ve) if len(ve) else (P, T)


def normali_vere(Q, pieno):  # Q (n, 3, 3): per ogni angolo la normale del pezzo pieno, presa un po' verso il centro del triangolo
    P, T, N = pieno
    bv = BVHTree.FromPolygons(P.tolist(), T.tolist())
    c = Q.mean(1, keepdims=True)
    S = (Q + (c - Q) * .12).reshape(-1, 3)
    faccia = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0])
    faccia /= np.maximum(np.linalg.norm(faccia, axis=1), 1e-12)[:, None]
    faccia = np.repeat(faccia, 3, 0)
    dove, quale = np.empty_like(S), np.empty(len(S), int)
    for i, s in enumerate(S):
        h = bv.find_nearest(Vector(s))
        dove[i], quale[i] = h[0], h[2]
    A, B, C = (P[T[quale, k]] for k in range(3))
    v0, v1, v2 = B - A, C - A, dove - A
    a, b, d, e, f = (v0 * v0).sum(1), (v0 * v1).sum(1), (v1 * v1).sum(1), (v2 * v0).sum(1), (v2 * v1).sum(1)
    q = np.maximum(a * d - b * b, 1e-18)
    v, w = np.clip((d * e - b * f) / q, 0, 1), np.clip((a * f - b * e) / q, 0, 1)
    M = N[quale]
    R = M[:, 0] * (1 - v - w)[:, None] + M[:, 1] * v[:, None] + M[:, 2] * w[:, None]
    R /= np.maximum(np.linalg.norm(R, axis=1), 1e-9)[:, None]
    giu = (R * faccia).sum(1)
    R[giu < 0] *= -1  # facce doppie: si tiene il verso della faccia nuova
    R[abs(giu) < .35] = faccia[abs(giu) < .35]
    # angoli dello stesso punto quasi uguali: una normale sola, cosi' il file pesa meno
    k = np.round(Q.reshape(-1, 3) / 2e-5).astype(np.int64)
    _, g = np.unique(k, axis=0, return_inverse=True)
    g = g.ravel()
    somma = np.zeros((g.max() + 1, 3))
    np.add.at(somma, g, R)
    somma /= np.maximum(np.linalg.norm(somma, axis=1), 1e-9)[:, None]
    m = (somma[g] * R).sum(1) > .94
    R[m] = somma[g][m]
    return R.reshape(-1, 3, 3).astype(np.float32)


def uv_carbonio(Q, N):
    A = np.argmax(abs(N.mean(1)) * (1, 1.05, 1.02), 1)
    X = Q / .0165
    uv = np.where((A == 0)[:, None, None], X[..., [1, 2]], np.where((A == 1)[:, None, None], X[..., [0, 2]], X[..., [0, 1]]))
    return (uv - np.floor(uv.min(1, keepdims=True))).astype(np.float32)  # vicino allo zero: piu' preciso nel file


def scuri(m, c):
    m.C = np.repeat(np.array(c, np.float32)[None], len(m.P), 0)
    return m


def materiale(nome, colore=None, luce=None, forza=0, alfa=1, ruvido=.5, metallo=0.):
    m = bpy.data.materials.new('x')
    m.name = nome
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = ruvido, metallo
    if colore:
        b.inputs['Base Color'].default_value = (*colore, 1)
    else:
        c = m.node_tree.nodes.new('ShaderNodeVertexColor')
        c.layer_name = 'Color'
        m.node_tree.links.new(c.outputs['Color'], b.inputs['Base Color'])
    if luce:
        b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*luce, 1), forza
    if alfa < 1:
        b.inputs['Alpha'].default_value = alfa
        m.surface_render_method = 'BLENDED'
    return m


def metti(nome, m, mat, posto=(0, 0, 0), padre=None, disegno=False):
    posto = np.array(posto)
    Q = m.P - posto
    P, T, buoni = salda(Q.reshape(-1, 3), np.arange(len(Q) * 3).reshape(-1, 3))
    N, U, C = m.N[buoni], m.U[buoni], m.C[buoni]
    ob = forma('x', P, T, MAT[mat])
    ob.name = ob.data.name = nome
    me = ob.data
    if disegno:
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', U.ravel())
    if mat in ('parti', 'cromature', 'spie', 'volante', 'cerchio'):
        c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        c.data.foreach_set('color', np.concatenate([np.repeat(C[:, None], 3, 1), np.ones((len(C), 3, 1), np.float32)], 2).ravel())
        me.color_attributes.active_color = c
    me.normals_split_custom_set(N.reshape(-1, 3).tolist())
    ob.location = posto
    if padre:
        ob.parent = padre
        ob.location = (0, 0, 0)
    conti[nome] = len(T)
    gioco.append(ob)
    return ob


# --- pezzi
corto = lambda m: m.name.replace('valkyrie_', '') if m else ''


def colore(m):
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    return tuple(b.inputs['Base Color'].default_value[:3])


def stendi(P, T, pezzo):  # di nuovo sul disegno della livrea, come fa valkyrie_livree.py
    ob = forma('tmp_livrea', P, T, bpy.data.materials['valkyrie_livrea_007'])
    viste = {'pelle': L['CORPO'], 'parete': ('sin', 'des'), 'pinna': ('pin_s', 'pin_d'), 'paratia': ('par_s', 'par_d')}[pezzo]
    L['stendi'](ob, viste, pezzo == 'parete')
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
        Q = P2[T2]
        N = normali_vere(Q, (P, T, no[s][buoni]))
        U = np.zeros((len(Q), 3, 2), np.float32)
        if nome.startswith('int_volante_luci') or nome.startswith('int_volante_targa_segni'):
            dest = 'spie'
            C = (.012, .014, .018) if 'luci' in nome else C  # spente: le accende il gioco
        elif nome.startswith(NUMERI):
            dest = 'numeri'
        elif n.startswith('luce_') and dest == 'parti' or n == 'scritta_lime':
            dest = 'spie'
        elif n in MACCHIE:
            U[:] = MACCHIE[n]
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
    if o.name.startswith('valkyrie_ruota_') and '_gomma' in o.name:
        P = np.array([v.co[:] for v in o.data.vertices])
        c = (P.min(0) + P.max(0)) / 2
        w, E = np.linalg.eigh(np.cov((P - c).T))
        a = E[:, np.argmax([min(abs(w[i] - w[j]) for j in range(3) if j != i) for i in range(3)])]
        a = a * np.sign(a[0])
        chi = o.name[15] + ('S' if c[0] > 0 else 'D')  # S = sinistra, x positivo
        MOZZI[chi] = c, np.array(((a[0], 0, a[2]), (0, 1, 0), (-a[2], 0, a[0])))
        print('MOZZO', chi, c.round(4).tolist(), 'campanatura', round(abs(math.asin(a[2])), 4), 'punta', round(a[1], 5), flush=True)
for o in sorted(AUTO.objects, key=lambda o: o.name):
    nome = o.name.split('.')[0].replace('valkyrie_', '', 1)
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
        gruppo = 'volante_' if nome.startswith('int_volante') else ''
        if nome == 'int_volante':
            CENTRO_V[0] = np.mean([v.co.x for v in o.data.vertices])
        piano = any(k in nome for k in ('scritte', 'segni', 'simboli', 'dati', 'riquadri', 'triangolo', 'targa'))  # lettere e disegnini: non si toccano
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
    g, lato = r['gomma'], 1 if s[1] == 'S' else -1  # le scritte: stesso conto di valkyrie_ruote.py
    f = np.cross(g.P[:, 1] - g.P[:, 0], g.P[:, 2] - g.P[:, 0])
    f /= np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]
    X = g.P - r['dove']
    g.U = np.where((f[:, 0] * lato > .35)[:, None, None], np.stack([X[..., 1] * lato, X[..., 2]], -1) / .731 + .5, 2 / 2048).astype(np.float32)
print('ALLEGGERITA', prima, {k: len(m.P) for k, m in pezzi.items()}, {s: [len(r[k].P) for k in ('gomma', 'girano', 'fermi')] for s, r in ruote.items()}, round(time.time() - INIZIO), 's', flush=True)

# --- via i triangoli che non si vedono ne' da fuori ne' dal posto di guida (i vetri lasciano vedere dentro)
ostacoli = np.concatenate([m.P for k, m in pezzi.items() if k != 'vetri' and not k.startswith('volante')])
BV = BVHTree.FromPolygons(ostacoli.reshape(-1, 3).tolist(), np.arange(len(ostacoli) * 3).reshape(-1, 3).tolist())
X0 = CENTRO_V[0]
OCCHI = [Vector(p) for p in ((X0, -.09, .84), (X0, .01, .86), (X0, -.20, .82), (X0 - .08, -.08, .84), (X0 + .08, -.08, .84))]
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
    VD = [Vector(d) for d in DIR]
    for i, (Q, n) in enumerate(zip(P, F)):
        c = Q.mean(0)
        k = DIR @ n
        ordine = np.argsort(-abs(k)).tolist()
        k = k.tolist()
        punti = [c, *(c + (Q - c) * .8)]
        if max(np.linalg.norm(Q - Q[[1, 2, 0]], axis=1)) > .04:  # triangolo lungo: puo' spuntare solo un pezzetto
            punti += [Q[a] * u + Q[b] * v + Q[e] * (1 - u - v) for a, b, e in ((0, 1, 2), (1, 2, 0), (2, 0, 1)) for u, v in ((.48, .48), (.7, .25), (.25, .7))]
        for p in punti:
            su, giu = Vector(p + n * .0005), Vector(p - n * .0005)
            if any(BV.ray_cast(su if k[j] > 0 else giu, VD[j])[0] is None for j in ordine):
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
        U[v > 7700] = U0[da][v > 7700][:, :1]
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
    m.name = 'v_' + m.name
for o in [o for o in bpy.data.objects if not o.library] + [q for q in bpy.data.meshes if not q.library]:  # i nomi liberi servono ai pezzi del gioco
    o.name = 'v_' + o.name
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

# il gioco vuole il baricentro nell'origine: 47,7% del peso davanti, a 1,64 m dai mozzi davanti (a e b in veicoli.js)
for o in gioco:
    if not o.parent:
        o.location.y -= AVANTI
for o in bpy.context.view_layer.objects:
    o.select_set(o in gioco)
file = os.path.join(USCITA, 'valkyrie.glb')
bpy.ops.export_scene.gltf(filepath=file, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_cameras=False, export_lights=False, export_normals=True, export_texcoords=True,
                          export_vertex_color='MATERIAL', export_draco_mesh_compression_enable=True, export_draco_position_quantization=15, export_draco_normal_quantization=10, export_draco_color_quantization=10,
                          export_draco_texcoord_quantization=15)
vicino = sum(n for k, n in conti.items() if 'lontana' not in k)
print('ESITO', json.dumps({'prima': prima, 'vicino': vicino, 'lontano': sum(conti.values()) - vicino, 'volante': CENTRO_V.round(4).tolist(), 'pezzi': conti, 'KB': round(os.path.getsize(file) / 1024), 'secondi': round(time.time() - INIZIO)}), flush=True)
