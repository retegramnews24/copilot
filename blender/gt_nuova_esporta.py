# Binotto GT: dalla GT approvata (gt-nuova.blend, gt_nuova_build.py, gt_livree.py) al file per il gioco. L'auto approvata non cambia.
#   blender -b blender/gt-nuova.blend --python-exit-code 1 --python blender/gt_nuova_esporta.py -- <cartella di uscita>
# Esce gt.glb con due versioni dell'auto: quella da vicino e quella da lontano (nomi con «_lontana»), e i disegni a parte:
# gt-livrea-menta.webp (le altre livree: gt_livree_gioco.py), gt-carbonio.webp, gt-gomma.webp.
# Ogni pezzo: si alleggerisce, prende le normali da quello pieno (cosi' resta liscio) e si stende di nuovo sul disegno.
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

USCITA = sys.argv[sys.argv.index('--') + 1]
os.makedirs(USCITA, exist_ok=True)
QUI = os.path.dirname(bpy.data.filepath)
L = {'__name__': 'livree'}
exec(compile(open(os.path.join(QUI, 'gt_livree.py'), encoding='utf-8').read(), 'gt_livree', 'exec'), L)
GT = bpy.data.collections['GT_NUOVA']
SCENA = bpy.context.scene.collection

# --- materiale di Blender -> pezzo del gioco; quelli non scritti vanno in «parti» (colore nei vertici)
DOVE = {
    'livrea': 'carrozzeria', 'livrea_carbonio': 'carrozzeria',
    'carbonio': 'carbonio', 'col_pannello': 'carbonio', 'int_carbonio': 'carbonio', 'int_cinture': 'carbonio',  # le reti e le cinture hanno una trama simile
    'vetro_chiaro': 'vetri', 'faro_vetro': 'vetri', 'fanale_vetro': 'vetri', 'lucina_vetro': 'vetri',
    'faro_lente': 'fari', 'luce_rossa': 'stop',
    **{m: 'cromature' for m in ('acciaio', 'stagnola', 'rame', 'scarico', 'scarico_oro', 'scarico_viola', 'faro_cromo', 'fanale_riflettore', 'specchio', 'faro_vite')},
}
# quanto resta di ogni pezzo; le scritte e le spie non si toccano
RESTA = {'carrozzeria': .13, 'cofano': .13, 'paraurti': .14, 'parafanghi': .13, 'porte': .13, 'specchietti': .10, 'portabagagli': .13, 'paraurti_dietro': .13, 'tetto': .13, 'sottoporta': .2, 'bordo_porte': .15,
         'ala': .12, 'ala_paratie': .2, 'ala_montanti': .12, 'splitter': .10, 'fondo': .12, 'griglie': .24, 'radiatore': .16, 'fari_vetro': .10, 'fari_interno': .14, 'fari_viti': .25, 'passaruota': .10, 'sfoghi': .15,
         'fanali': .10, 'fanali_interno': .08, 'pannello_dietro': .16, 'parabrezza': .16, 'lunotto': .14, 'finestrini': .16, 'vetrini': .18, 'base_parabrezza': .12, 'volante': .32, 'sedile': .13, 'scarichi': .11,
         'estrattore_lati': .15, 'reti': 1.3, 'gabbia': .75, 'gabbia_lati': .50, 'bocchettoni_aria': .60, 'plancia': .30, 'consolle': .25, 'tergicristallo': .4, 'pinza': .13}
TUTTO = .59  # quanto si toglie ancora a tutti: circa 150.000 triangoli in tutto
RUOTA = {'gomma': .16, 'cerchio': .14, 'dado': .10, 'acciaio': .10, 'campana': .12}
PINZE = {'pinza_as': 'pinza_AS', 'pinza_ad': 'pinza_AD', 'pinza_ps': 'pinza_PS', 'pinza_pd': 'pinza_PD'}


def corto(m):
    return m.name.replace('gtn_', '') if m else ''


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


def uv_livrea(P, T, viste, mat, FONDI):  # stende di nuovo sul disegno, come fa gt_livree.py
    ob = forma('tmp', P, T, mat)
    L['stendi'](ob, viste, (mat.name,))
    me = ob.data
    uv = np.empty(len(me.loops) * 2, np.float32)
    L['strato_uv'](me).data.foreach_get('uv', uv)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return uv.reshape(-1, 3, 2)


def uv_carbonio(Q, N):
    A = np.argmax(abs(N.mean(1)) * (1, 1.05, 1.02), 1)
    X = Q / .0165
    uv = np.where((A == 0)[:, None, None], X[..., [1, 2]], np.where((A == 1)[:, None, None], X[..., [0, 2]], X[..., [0, 1]]))
    return (uv - np.floor(uv.min(1, keepdims=True))).astype(np.float32)  # vicino allo zero: piu' preciso nel file


def fai(nome, me, M, resta, viste=None, FONDI=None):  # -> {pezzo del gioco: Mucchio}
    co, ve, no, mi = leggi(me)
    co = co @ M[:3, :3].T + M[:3, 3]
    no = no @ M[:3, :3].T
    esce = {}
    for i in np.unique(mi):
        mat = me.materials[i]
        n = corto(mat)
        s = mi == i
        P, T, buoni = salda(co, ve[s])
        if not len(T):
            continue
        q = resta(n) if callable(resta) else resta
        spia = n.startswith('int_luce') or n in ('int_filo', 'int_oro') or nome == 'targhetta'
        P2, T2 = alleggerisci(P, T, .5 if spia else q * TUTTO)
        Q = P2[T2]
        N = normali_vere(Q, (P, T, no[s][buoni]))
        dest = 'spie' if n.startswith('int_luce') else DOVE.get(n, 'parti')
        U = np.zeros((len(Q), 3, 2), np.float32)
        if dest == 'carrozzeria':
            v = viste or (('ala_su', 'ala_giu') if nome == 'ala' else ('par_se', 'par_si', 'par_de', 'par_di') if nome == 'ala_paratie' else ('spe_s', 'spe_d') if nome == 'specchietti' else
                          ('sin', 'des') if nome in ('bordo_porte', 'sottoporta') else ('alto',) if nome == 'cofano' else L['CORPO'])
            U = uv_livrea(P2, T2, v, mat, FONDI)
        elif dest == 'carbonio':
            U = uv_carbonio(Q, N)
        colore = np.array(mat.diffuse_color[:3], np.float32) if mat else np.array((.05, .05, .05), np.float32)
        esce.setdefault(dest, []).append(Mucchio(Q, N, U, np.repeat(colore[None], len(Q), 0)))
        if dest == 'carrozzeria' and nome in ('parabrezza', 'lunotto'):  # da dentro la fascia e' nera, non con le scritte al contrario
            esce.setdefault('parti', []).append(Mucchio((Q - N * .0015)[:, ::-1], -N[:, ::-1], U * 0, np.full((len(Q), 3), .006, np.float32)))
    return esce


# --- quanto e' lontana la pelle dipinta, per scegliere da dove si guarda ogni faccia
dg = bpy.context.evaluated_depsgraph_get()
dipinti = [o for o in GT.objects if any(corto(s.material) == 'livrea' for s in o.material_slots) and o.name not in ('gtn_specchietti', 'gtn_maniglie', 'gtn_viti_tetto', 'gtn_passaruota', 'gtn_presa_lato')]
for v in L['CORPO']:
    L['FONDI'][v] = L['fondale'](v, dipinti, ('gtn_livrea',))
for v in ('ala_su', 'ala_giu'):
    L['FONDI'][v] = L['fondale'](v, [bpy.data.objects['gtn_ala']], ('gtn_livrea_carbonio',))

pezzi, ruote, prima = {}, {}, 0
ASSE_V, CENTRO_V = np.array((0, .974, .228)), np.array((.325, -.141, .760))
for o in sorted(GT.objects, key=lambda o: o.name):
    nome = o.name[4:]
    me = o.evaluated_get(dg).to_mesh()
    me.calc_loop_triangles()
    prima += len(me.loop_triangles)
    M = np.array(o.matrix_world)
    if nome.startswith('ruota_'):
        M = np.array(o.matrix_world)
        M[:3, 3] = 0
        esce = {}
        for k, v in fai(nome, me, M, lambda n: RUOTA.get(n, .12)).items():
            esce[k] = v
        # la gomma a parte: ha il suo disegno con le scritte
        co, ve, no, mi = leggi(me)
        ig = next(i for i, m in enumerate(me.materials) if corto(m) == 'gomma')
        s = mi == ig
        P, T, buoni = salda(co @ M[:3, :3].T, ve[s])
        N0 = (no @ M[:3, :3].T)[s][buoni]
        P2, T2 = alleggerisci(P, T, RUOTA['gomma'] * TUTTO)
        Q = P2[T2]
        N = normali_vere(Q, (P, T, N0))
        lato = 1 if nome[-1] == 's' else -1
        f = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0])
        f /= np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]
        fuori = f[:, 0] * lato > .35
        U = np.where(fuori[:, None, None], np.stack([Q[..., 1] * lato, Q[..., 2]], -1) / .72 + .5, 2 / 2048).astype(np.float32)
        gomma = Mucchio(Q, N, U, np.ones((len(Q), 3), np.float32))
        nero = np.array(bpy.data.materials['gtn_gomma'].diffuse_color[:3], np.float32)
        resto = [m for v in esce.values() for m in v if not np.allclose(m.C[0], nero)]
        ruote[nome] = (gomma, unisci(resto), np.array(o.matrix_world.translation))
    elif nome in PINZE:
        ruote[nome] = unisci([m for v in fai(nome, me, M, RESTA['pinza']).values() for m in v])
    else:
        n = max(len(me.loop_triangles), 1)
        esce = fai(nome, me, M, RESTA.get(nome, .11 if n > 4000 else .24), FONDI=L['FONDI'])
        if nome == 'volante':  # gira solo quello che gira: piantone e cavo a molla restano fermi
            for k, v in esce.items():
                m = unisci(v)
                h = (m.P - CENTRO_V) @ ASSE_V
                P, T, buoni = salda(m.P.reshape(-1, 3), np.arange(len(m.P) * 3).reshape(-1, 3))
                gruppo = np.arange(len(P))
                while True:  # pezzi staccati
                    g = gruppo[T].min(1)
                    nuovo = gruppo.copy()
                    for j in range(3):
                        np.minimum.at(nuovo, T[:, j], g)
                    if (nuovo == gruppo).all():
                        break
                    gruppo = nuovo
                m = m.tieni(buoni)
                h = h[buoni]
                fondo = np.full(len(P), 9.)
                np.minimum.at(fondo, gruppo[T[:, 0]], h.min(1))
                fermo = fondo[gruppo[T[:, 0]]] < -.076
                if fermo.any():
                    pezzi.setdefault(k if k != 'spie' else 'parti', []).append(m.tieni(fermo))
                if (~fermo).any():
                    pezzi.setdefault('volante_spie' if k == 'spie' else 'volante', []).append(m.tieni(~fermo))
        else:
            for k, v in esce.items():
                pezzi.setdefault(k, []).extend(v)
    o.evaluated_get(dg).to_mesh_clear()
pezzi = {k: unisci(v) for k, v in pezzi.items()}
print('ALLEGGERITA', {k: len(m.P) for k, m in pezzi.items()}, {k: (len(v[0].P), len(v[1].P)) if isinstance(v, tuple) else len(v.P) for k, v in ruote.items()}, flush=True)

# --- via i triangoli che non si vedono ne' da fuori ne' dal posto di guida (i vetri lasciano vedere dentro)
ostacoli = np.concatenate([m.P for k, m in pezzi.items() if k not in ('vetri', 'volante', 'volante_spie')])
BV = BVHTree.FromPolygons(ostacoli.reshape(-1, 3).tolist(), np.arange(len(ostacoli) * 3).reshape(-1, 3).tolist())
OCCHI = [Vector(p) for p in ((.325, .10, .96), (.325, .22, 1.0), (.325, -.02, .92), (.25, .12, .98), (.40, .12, .98))]
DIR = []
for i in range(110):
    z = 1 - 2 * (i + .5) / 110
    if z > -.08:
        r, g = math.sqrt(1 - z * z), i * 2.399963
        DIR.append((r * math.cos(g), r * math.sin(g), z))
DIR = np.array(DIR)


def visibili(m):  # 2 si vede da fuori, 1 solo dal posto di guida, 0 mai
    si = np.zeros(len(m.P), int)
    F = np.cross(m.P[:, 1] - m.P[:, 0], m.P[:, 2] - m.P[:, 0])
    F /= np.maximum(np.linalg.norm(F, axis=1), 1e-12)[:, None]
    for i, (Q, n) in enumerate(zip(m.P, F)):
        c = Q.mean(0)
        k = DIR @ n
        ordine = np.argsort(-abs(k))
        punti = [c, *(c + (Q - c) * .8)]
        if max(np.linalg.norm(Q - Q[[1, 2, 0]], axis=1)) > .04:  # triangolo lungo: puo' spuntare solo un pezzetto
            punti += [Q[a] * u + Q[b] * v + Q[k] * (1 - u - v) for a, b, k in ((0, 1, 2), (1, 2, 0), (2, 0, 1)) for u, v in ((.48, .48), (.7, .25), (.25, .7))]
        for p in punti:
            su, giu = Vector(p + n * .0005), Vector(p - n * .0005)
            for j in ordine:
                if BV.ray_cast(su if k[j] > 0 else giu, Vector(DIR[j]))[0] is None:
                    si[i] = 2
                    break
            if not si[i]:
                for o in OCCHI:
                    d = o - Vector(p)
                    a = su if d.dot(Vector(n)) > 0 else giu
                    if BV.ray_cast(a, d.normalized(), d.length)[0] is None:
                        si[i] = 1
                        break
            if si[i] == 2:
                break
    return si


fuori = {}
for k in list(pezzi):
    if k not in ('volante', 'volante_spie', 'vetri', 'spie'):
        si = visibili(pezzi[k])
        fuori[k] = pezzi[k].tieni(si == 2)
        pezzi[k] = pezzi[k].tieni(si > 0)
print('VISIBILE', {k: len(m.P) for k, m in pezzi.items()}, flush=True)


# --- versione da lontano: quello che si vede da fuori, molto piu' leggero, tutto in pochi pezzi
def lontano(m, resta, livrea=False):
    P, T, buoni = salda(m.P.reshape(-1, 3), np.arange(len(m.P) * 3).reshape(-1, 3), 1e-4)
    N0, C0 = m.N[buoni], m.C[buoni]
    P2, T2 = alleggerisci(P, T, resta)
    Q = P2[T2]
    N = normali_vere(Q, (P, T, N0))
    bv = BVHTree.FromPolygons(P.tolist(), T.tolist())
    C = C0[[bv.find_nearest(Vector(c))[2] for c in Q.mean(1)]]
    U = np.zeros((len(Q), 3, 2), np.float32)
    if livrea:
        # corpo, ala, paratie e specchietti hanno riquadri diversi: li dice la posizione
        c = Q.mean(1)
        ala = (c[:, 1] > 1.95) & (c[:, 2] > .985)
        par = ala & (abs(c[:, 0]) > .917)
        spe = (abs(c[:, 0]) > .80) & (c[:, 2] > .735) & (c[:, 1] > -.49) & (c[:, 1] < -.2)
        for quali, viste, mat in ((ala & ~par, ('ala_su', 'ala_giu'), 'gtn_livrea_carbonio'), (par, ('par_se', 'par_si', 'par_de', 'par_di'), 'gtn_livrea_carbonio'), (spe, ('spe_s', 'spe_d'), 'gtn_livrea'), (~ala & ~spe, L['CORPO'], 'gtn_livrea')):
            if quali.any():
                U[quali] = uv_livrea(P2, T2[quali], viste, bpy.data.materials[mat], L['FONDI'])
    return Mucchio(Q, N, U, C)


def scuri(m, c):
    m.C = np.repeat(np.array(c, np.float32)[None], len(m.P), 0)
    return m


print('DA FUORI', {k: len(m.P) for k, m in fuori.items()}, flush=True)
quota = lambda m, n: min(1, n / max(1, len(m.P)))
lontani = {
    'carrozzeria': lontano(fuori['carrozzeria'], quota(fuori['carrozzeria'], 9000), True),
    'parti': unisci([lontano(fuori['parti'], quota(fuori['parti'], 5000)), scuri(lontano(fuori['carbonio'], quota(fuori['carbonio'], 2200)), (.022, .022, .025)), lontano(fuori['cromature'], quota(fuori['cromature'], 700))]),
    'vetri': lontano(pezzi['vetri'], quota(pezzi['vetri'], 700)),
    'fari': lontano(pezzi['fari'], quota(pezzi['fari'], 150)),
    'stop': lontano(pezzi['stop'], quota(pezzi['stop'], 150)),
}


# --- file per il gioco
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


for m in [m for m in bpy.data.materials if not m.library]:  # quelli della guida sono collegati: non si toccano
    m.name = 'v_' + m.name
MAT = {
    'carrozzeria': materiale('carrozzeria', (1, 1, 1), ruvido=.3), 'carbonio': materiale('carbonio', (1, 1, 1), ruvido=.38), 'parti': materiale('parti'), 'cromature': materiale('cromature', ruvido=.3, metallo=.85),
    'spie': materiale('spie'), 'vetri': materiale('vetri', (.10, .12, .14), alfa=.24, ruvido=.03), 'fari': materiale('fari', (.86, .93, 1), (.86, .93, 1), .9), 'stop': materiale('stop', (.75, .03, .025), (1, .02, .01), 1),
    'volante': materiale('volante'), 'ruota': materiale('ruota', (1, 1, 1), ruvido=.85), 'cerchio': materiale('cerchio', ruvido=.35, metallo=.3),
}
conti, gioco = {}, []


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


for k, m in pezzi.items():
    if not k.startswith('volante'):
        metti(k, m, k, disegno=k in ('carrozzeria', 'carbonio'))
v = metti('volante', pezzi['volante'], 'volante', CENTRO_V)
pezzi['volante_spie'].P = pezzi['volante_spie'].P - CENTRO_V
metti('volante_spie', pezzi['volante_spie'], 'spie', padre=v)
for k, m in lontani.items():
    metti(k + '_lontana', m, k, disegno=k == 'carrozzeria')
for s in ('as', 'ad', 'ps', 'pd'):
    gomma, resto, dove = ruote['ruota_' + s]
    for m in (gomma, resto):
        m.P = m.P + dove
    S = s.upper()
    r = metti('ruota_' + S, gomma, 'ruota', dove, disegno=True)
    resto.P = resto.P - dove
    metti('cerchio_' + S, resto, 'cerchio', padre=r)
    metti('pinza_' + S, ruote['pinza_' + s], 'cerchio', dove)
    # da lontano: gomma e cerchio in un pezzo solo, senza scritte
    nero = scuri(Mucchio(gomma.P - dove, gomma.N, gomma.U, gomma.C), (.018, .018, .02))
    metti(f'ruota_{S}_lontana', unisci([lontano(nero, quota(nero, 420)), lontano(resto.tieni(np.ones(len(resto.P), bool)), quota(resto, 650))]), 'cerchio', padre=None).location = dove

for o in bpy.context.view_layer.objects:
    o.select_set(o in gioco)
file = os.path.join(USCITA, 'gt.glb')
bpy.ops.export_scene.gltf(filepath=file, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_cameras=False, export_lights=False, export_normals=True, export_texcoords=True,
                          export_vertex_color='MATERIAL', export_draco_mesh_compression_enable=True, export_draco_position_quantization=15, export_draco_normal_quantization=10, export_draco_color_quantization=10,
                          export_draco_texcoord_quantization=15)


# --- disegni: piu' piccoli e leggeri di quelli di Blender
def disegno(da, lato, nome, qualita):
    im = bpy.data.images.load(os.path.join(QUI, 'textures', da + '.png'), check_existing=False)
    w, h = im.size
    k = w // lato
    if k > 1:
        A = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(A)
        A = A.reshape(h, w, 4)
        A = A.reshape(h // k, k, w // k, k, 4).mean((1, 3))
        im = bpy.data.images.new(nome, w // k, h // k)
        im.pixels.foreach_set(A.astype(np.float32).ravel())
    im.file_format = 'WEBP'
    im.filepath_raw = os.path.join(USCITA, nome + '.webp')
    im.save(quality=qualita)
    return round(os.path.getsize(im.filepath_raw) / 1024)


KB = {'gt.glb': round(os.path.getsize(file) / 1024)}
# solo la livrea di base; le altre, coi disegni per il telefono e le foto del menu: gt_livree_gioco.py
KB['menta'] = disegno('gt-livrea-menta', 4096, 'gt-livrea-menta', 90)
KB['carbonio'], KB['gomma'] = disegno('gt-carbonio', 512, 'gt-carbonio', 90), disegno('gt-gomma', 1024, 'gt-gomma', 90)
vicino = sum(n for k, n in conti.items() if 'lontana' not in k)
print('ESITO', json.dumps({'prima': prima, 'vicino': vicino, 'lontano': sum(conti.values()) - vicino, 'pezzi': conti, 'KB': KB}), flush=True)
