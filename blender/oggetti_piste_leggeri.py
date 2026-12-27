# Versioni leggere degli oggetti tipici delle piste (docs/oggetti-piste.md, «Versioni leggere»).
#   blender -b --factory-startup --python blender/oggetti_piste_leggeri.py -- [nome …] [--in cartella]
# Legge i .blend approvati (non li tocca) e scrive anteprima/_prova-oggetto-<nome>.glb. In ogni file c'è, per ogni oggetto, un
# nodo «<oggetto>_vicino» e uno «<oggetto>_lontano» (li scambia THREE.LOD). I colori stanno nei vertici, così ogni versione si
# disegna in 1-4 volte: materiali «tinta» (opaco), «lucido» (vetri scuri), «metallo», «vetro» (trasparente) e le luci, a parte.
import json
import math
import os
import random
import re
import struct
import sys
from types import SimpleNamespace

import bpy
import bmesh
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import materiale, srgb  # noqa: E402

# triangoli voluti (vicino, lontano) per ogni oggetto; «gruppi»: più oggetti nello stesso file, uno per raccolta
RICETTE = {
    'ponte-lemans': dict(file='ponte-lemans', tri=(12000, 3000), intatti=(('gomma', 'battistrada', 'anelli', 'passerella'), ('gomma', 'anelli')), solo_vicino=('battistrada',)),
    'box-lemans': dict(file='box-lemans', tri=(14000, 4500), intatti=(('muri', 'facciata', 'podio', 'torre', 'ringhiere'), ('muri', 'facciata')), solo_vicino=('ringhiere',)),
    'palazzo-lusail': dict(file='palazzo-lusail', tri=(12000, 3000), intatti=(('muri', 'facciata', 'tettoia', 'rami_tetto', 'alberi', 'ringhiere'), ('muri', 'tettoia')), solo_vicino=('ringhiere', 'rami_tetto')),
    'torre-austin': dict(file='torre-austin', tri=(9000, 3200), intatti=(('scala', 'traliccio', 'piattaforma', 'velo', 'sostegni', 'palco'), ('piattaforma', 'palco'))),
    'tribuna-fuji': dict(file='tribuna-fuji', tri=(3200, 2300), intatti=(('gradinata', 'scalette', 'tetto', 'colonne', 'fascia'), ('gradinata', 'tetto', 'fascia', 'colonne')), solo_vicino=('scalette', 'scritta')),
    'tribuna-bahrain': dict(file='tribuna-bahrain', tri=(7300, 3400), intatti=(('gradinata', 'scalette', 'tetto', 'colonne', 'fascia'), ('gradinata', 'fascia')), solo_vicino=('scalette', 'scritta')),
    'torre-bahrain': dict(file='torre-bahrain', tri=(9000, 3400), intatti=(('piani', 'strisce', 'corona', 'vetri'), ('corona',)), solo_vicino=('scritta', 'ingresso')),
    'box-paulricard': dict(file='box-paulricard', tri=(7000, 2500), intatti=(('muri', 'ala_nuova', 'tetti', 'facciata', 'facciata_nuova', 'podio', 'fasce', 'bersaglio', 'ringhiere'), ('muri', 'ala_nuova', 'tetti', 'facciata', 'facciata_nuova', 'podio', 'fasce')), solo_vicino=('ringhiere', 'scritta_podio', 'scritta_ala')),
    'passerella-paulricard': dict(file='passerella-paulricard', tri=(1500, 900), intatti=(('traliccio', 'ponte', 'pannello'), ('traliccio', 'ponte', 'pannello'))),
    'palazzo-brandshatch': dict(file='palazzo-brandshatch', tri=(1600, 1200), intatti=(('muri', 'tetti', 'facciata', 'gradoni'), ('muri', 'tetti', 'facciata', 'gradoni')), solo_vicino=('scritta',)),
    'box-brandshatch': dict(file='box-brandshatch', tri=(8000, 2800), intatti=(('muri', 'tetti', 'facciata', 'fasce', 'torre', 'torre_vetri', 'torre_montanti', 'bandiere'), ('muri', 'tetti', 'facciata', 'fasce', 'torre', 'torre_vetri', 'bandiere')), solo_vicino=('torre_montanti', 'scritta', *('scritta_%d_%d' % (q, h) for q in range(4) for h in range(3)))),
    'box-misano': dict(file='box-misano', tri=(9000, 3000), intatti=(('muri', 'muri_nuovi', 'tetti', 'tetti_nuovi', 'vetri', 'vetri_nuovi', 'lamelle', 'ringhiere', 'podio'), ('muri', 'muri_nuovi', 'tetti', 'tetti_nuovi', 'vetri', 'vetri_nuovi', 'podio')), solo_vicino=('lamelle', 'ringhiere', 'scritta', 'scritta_podio')),
    'ponte-misano': dict(file='ponte-misano', tri=(8000, 2200), intatti=(('fianchi', 'traliccio', 'struttura', 'pannello'), ('fianchi', 'struttura', 'pannello')), solo_vicino=('traliccio',)),
    'box-autodromo': dict(file='box-autodromo', tri=(9000, 2600), intatti=(('muri', 'vetri', 'tetto', 'montanti', 'podio', 'torre', 'ringhiere', 'insegna'), ('muri', 'vetri', 'tetto', 'torre', 'insegna')), solo_vicino=('ringhiere', 'montanti', 'scritta_podio', *('gradino_%d' % i for i in (1, 2, 3)), *('numero_%02d' % i for i in range(1, 29)))),
    'tribuna-autodromo': dict(file='tribuna-autodromo', tri=(10000, 3000), intatti=(('gradinata', 'scalette', 'pubblico', 'tetto', 'colonne', 'bandiere'), ('gradinata', 'tetto', 'colonne', 'bandiere')), solo_vicino=('scalette', 'pubblico')),
    'passerella-autodromo': dict(file='passerella-autodromo', tri=(3000, 1500), intatti=(('arco', 'ponte', 'striscione'), ('arco', 'ponte', 'striscione'))),
    'gatta-autodromo': dict(file='gatta-autodromo', tri=(9000, 2600), intatti=(('basamento',), ('basamento',))),
    'box-magnycours': dict(file='box-magnycours', tri=(9000, 3000), intatti=(('muri', 'tetti', 'vetri', 'telaio', 'podio'), ('muri', 'tetti', 'vetri', 'podio')), solo_vicino=('telaio', 'scritta')),
    'ponte-magnycours': dict(file='ponte-magnycours', tri=(3000, 1400), intatti=(('lamiere', 'struttura', 'semafori'), ('lamiere', 'struttura', 'semafori')), solo_vicino=('tondo_0', 'tondo_1')),
    'toro': dict(file='toro-spielberg', tri=(12000, 1600), lastre=('toro_lastre',), interi=('toro_lastre',), tingi={'toro_anima': '#7d4630'}, solo_vicino=('toro_lastre',)),
    'ruota-suzuka': dict(file='ruota-suzuka', tri=(15000, 5000), ruota=True, scala_lontano=0.5),
    'ruota-nurburgring': dict(file='ruota-nurburgring', tri=(16000, 5000), ruota=True, scala_lontano=0.5),
    'senna': dict(file='senna-imola', tri=(9000, 2600), scala_lontano=0.2),
    'podio-monza': dict(file='podio-monza', tri=(15500, 5500), intatti=(('fascia_tricolore', 'disco', 'fondale', 'passerella'), ('fascia_tricolore', 'fondale', 'disco'))),
    'sopraelevata-monza': dict(file='sopraelevata-monza', tri=(3000, 700), gruppi=True, salta=('Curva montata',), griglia=('_pista',), interi=('_pista',), intatti=(('_struttura',), ('_struttura',)),
                               abbassa={'_struttura': (0.02, 0.02)}, sposta=True),
    'casino-monaco': dict(file='casino-monaco', tri=(45000, 9000), scala=1.5, intatti=(('torrette', 'tetto_e_orologio'), ())),
    'barche-monaco': dict(file='barche-monaco', tri=(2600, 500), gruppi=True, sposta=True, acqua=True),
    'biosfera': dict(file='biosfera-montreal', tri=(36000, 3500), nastri=('cupola',), centro=None, togli=('cupola_aste',), solo_vicino=('cupola_triangoli', 'cupola_esagoni'), palla=True, intatti=(('ingresso',), ('ingresso',))),
    'castello': dict(file='castello-nuerburg', tri=(30000, 6000), pietre=(3.4, 9),
                     interi=('castello_interno', 'mura_esterne', 'torri', 'recinto_strada', 'mastio', 'cortili')),
    'wing': dict(file='wing-silverstone', tri=(18000, 5000), interi=('tetto_sopra', 'tetto_sotto', 'muri', 'vetri'), intatti=(('ali_scala', 'tetto_sopra', 'muri', 'ferri'), ('ali_scala', 'tetto_sopra', 'muri'))),
    'torre-barcellona': dict(file='torre-barcellona', tri=(7500, 2600), scala_lontano=0.6, intatti=(('fianchi',), ())),
    'torri-interlagos': dict(file='torri-acqua-interlagos', tri=(2200, 450), gruppi=True),
    'vele-melbourne': dict(file='vele-melbourne', tri=(1100, 260), gruppi=True, sposta=True, acqua=True),
    'tribuna-spa': dict(file='tribuna-raidillon', tri=(13000, 2600), guarda=(0, -1e6)),
    'tribuna-hockenheim': dict(file='tribuna-hockenheim', tri=(17000, 3600), guarda=(0, -78), scala=2.0, rampa=('catino', 'struttura')),
}


# ================================================================ geometria di appoggio
def isole(bm):
    visto, out = set(), []
    for f in bm.faces:
        if f.index in visto:
            continue
        pila, F, V = [f], [], set()
        visto.add(f.index)
        while pila:
            g = pila.pop()
            F.append(g)
            for v in g.verts:
                if v.index not in V:
                    V.add(v.index)
                    for h in v.link_faces:
                        if h.index not in visto:
                            visto.add(h.index)
                            pila.append(h)
        out.append((F, sorted(V)))
    return out


def sfoltisci(righe, tol):
    # Douglas-Peucker su «righe»: ogni passo è una lista di punti paralleli, l'errore è il peggiore di tutti
    def errore(a, b, i):
        e = 0
        for P in righe:
            p, q, r = P[a], P[b], P[i]
            d = q - p
            k = max(0, min(1, (r - p).dot(d) / d.length_squared)) if d.length_squared > 1e-12 else 0
            e = max(e, (p + d * k - r).length)
        return e
    n = len(righe[0])
    tieni, pila = {0, n - 1}, [(0, n - 1)]
    while pila:
        a, b = pila.pop()
        if b - a < 2:
            continue
        e, i = max((errore(a, b, i), i) for i in range(a + 1, b))
        if e > tol:
            tieni.add(i)
            pila += [(a, i), (i, b)]
    return sorted(tieni)


def anelli(F, V):
    # pezzi tirati lungo un percorso (tubi, travi, prismi, gradinate): i primi n punti e gli ultimi n sono i tappi
    primo = min(V)
    if V[-1] - primo != len(V) - 1:
        return 0
    if len(V) % 2 == 0 and all(len(f.verts) == 4 for f in F):  # tubi aperti, senza tappi
        for f in F:
            i = sorted(v.index - primo for v in f.verts)
            n = i[2]
            if i[:2] == [0, 1] and i[3] == n + 1 and n > 2 and len(V) % n == 0 and len(F) == (len(V) // n - 1) * n:
                return -n
    for f in F:
        n = len(f.verts)
        if n >= 3 and len(V) % n == 0 and len(V) > n and len(F) == (len(V) // n - 1) * n + 2:
            idx = {v.index for v in f.verts}
            if max(idx) == primo + n - 1 and min(idx) == primo:
                coda = {primo + len(V) - 1 - i for i in range(n)}
                if any(len(g.verts) == n and {v.index for v in g.verts} == coda for g in F):
                    return n
    return 0


class Cesta:  # facce nuove, col materiale
    def __init__(self):
        self.v, self.f, self.m, self.liscio = [], [], [], []

    def metti(self, V, F, m, liscio=False):
        k = len(self.v)
        self.v += V
        self.f += [[k + i for i in f] for f in F]
        self.m += [m] * len(F)
        self.liscio += [liscio] * len(F)


def tira(c, righe, m, tappi, liscio=False):
    n, k = len(righe[0]), len(righe)
    F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(k - 1) for j in range(n)]
    if tappi:
        F += [list(range(n))[::-1], list(range((k - 1) * n, k * n))]
    c.metti([p for r in righe for p in r], F, m, liscio)


def alleggerisci(ob, liv, ric):
    """Restituisce una mesh nuova (coordinate del mondo) coi materiali di ob."""
    lontano = liv == 1
    if lontano and 'scala_lontano' in ric:
        ric = {**ric, 'scala': ric['scala_lontano']}
    nome = ob.name
    piccolo = (0.13, 0.75)[liv] * ric.get('scala', 1)      # pezzi staccati più piccoli di così spariscono
    sottile = (0.012, 0.075)[liv] * ric.get('scala', 1)    # raggio minimo di un tubo
    tol = (0.03, 0.22)[liv] * ric.get('scala', 1)
    lungo_ = (0.015, 0.1)[liv]
    if any(nome.endswith(x) for x in ric.get('fini', ())):
        tol = lungo_ = lungo_ / 3
    if any(nome.startswith(x) for x in ric.get('rampa', ())) or nome == 'cemento':
        tol = max(tol, 0.5)                                # i gradoni sotto i sedili diventano una rampa
    intatto = ric.get('intatti', ((), ()))[liv]
    intatto = any(nome.endswith(x) or nome.startswith(x) for x in intatto)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.transform(ob.matrix_world)
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    bm.faces.index_update()
    colorato = 'Col' in ob.data.color_attributes
    c, via = Cesta(), []
    if intatto:
        piccolo = 0
    elif not colorato:
        I = isole(bm)
        sedili, folla = 'sedili' in nome, nome == 'pubblico'
        nastro = any(nome.startswith(x) for x in ric.get('nastri', ()))
        if sedili:
            quote = sorted({round(bm.verts[V[0]].co.z, 2) for F, V in I if len(V) >= 8})
        caso = random.Random(7)
        for F, V in I:
            m = F[0].material_index
            P = [bm.verts[i].co.copy() for i in V]
            if folla:
                via += F
                if len(V) != 10:
                    continue
                if caso.random() > (0.85, 0.35)[liv]:
                    continue
                o = sum(P, Vector()) / 10
                g = ric['guarda']
                d = Vector((g[0] - o.x, g[1] - o.y, 0)).normalized()
                w = Vector((-d.y, d.x, 0))
                l, h = ((0.23, 0.34), (0.3, 0.5))[liv]
                c.metti([o - w * l - Vector((0, 0, h)), o + w * l - Vector((0, 0, h)), o + w * l * 0.8 + Vector((0, 0, h)), o - w * l * 0.8 + Vector((0, 0, h))], [[0, 1, 2, 3]], m)
                if not lontano:
                    pelle = next((i for i, x in enumerate(ob.data.materials) if 'pelle' in x.name), m)
                    t = o + Vector((0, 0, 0.42))
                    c.metti([t - w * 0.1 - Vector((0, 0, 0.13)), t + w * 0.1 - Vector((0, 0, 0.13)), t + w * 0.1 + Vector((0, 0, 0.13)), t - w * 0.1 + Vector((0, 0, 0.13))], [[0, 1, 2, 3]], pelle)
                continue
            if sedili:  # una striscia inclinata per fila al posto dei sedili uno per uno
                via += F
                if len(V) < 8:
                    continue
                r = quote.index(round(P[0].z, 2))
                if lontano and r % 2:
                    continue
                righe = [P[i:i + 4] for i in range(0, len(P), 4)]
                righe = [righe[i] for i in sfoltisci([[q[3] for q in righe]], (0.05, 0.5)[liv])]
                L = []
                for q in righe:
                    fuori = (q[2] - q[3])
                    fuori.z = 0
                    L.append([q[3], q[2] + fuori.normalized() * (0.1, 0.9)[liv] + Vector((0, 0, (0.38, 0.75)[liv]))])
                c.metti([p for q in L for p in q], [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(len(L) - 1)], m)
                continue
            lato = max(max(p[k] for p in P) - min(p[k] for p in P) for k in range(3))
            aperto = any(len(e.link_faces) == 1 for f in F for e in f.edges)
            if lato < piccolo and not aperto:
                via += F
                continue
            n = anelli(F, V)
            if not n:
                continue
            tappi, n = n > 0, abs(n)
            A = [P[i:i + n] for i in range(0, len(P), n)]
            C = [sum(a, Vector()) / n for a in A]
            R = [(p - C[0]).length for p in A[0]]
            lungo = sum((b - a).length for a, b in zip(C, C[1:]))
            r = max(R)
            tondo = r / max(min(R), 1e-6) < 1.5
            via += F
            if r < sottile and lungo > 4 * r:
                continue
            if tondo and lungo > 3 * r and (r < (0.16, 0.5)[liv] or nastro):
                if nastro:  # aste della cupola: strisce che guardano in fuori
                    o = ric['centro']
                    a, b = C[0], C[-1]
                    if lontano and (b - a).length < 1.0:
                        continue
                    w = (b - a).cross((a + b) / 2 - o).normalized() * r * (1.0, 1.5)[liv]
                    c.metti([a - w, b - w, b + w, a + w], [[0, 1, 2, 3]], m)
                    continue
                T = [C[i] for i in sfoltisci([C], max(tol, r * 0.5))]
                righe, u = [], None
                for i, p in enumerate(T):
                    t = (T[min(i + 1, len(T) - 1)] - T[max(i - 1, 0)])
                    t = t.normalized() if t.length > 1e-9 else Vector((0, 0, 1))
                    u = (u - t * u.dot(t)) if u else t.orthogonal()
                    u = u.normalized() if u.length > 1e-6 else t.orthogonal().normalized()
                    w = t.cross(u)
                    righe.append([p + (u * math.cos(g) + w * math.sin(g)) * r * 1.15 for g in (0, math.tau / 3, 2 * math.tau / 3)])
                tira(c, righe, m, tappi and r > 0.08, True)
                continue
            # profilo e percorso con meno punti
            giro = [A[0], A[-1]]
            meta = max(range(n), key=lambda i: (A[0][i] - A[0][0]).length)
            J = sorted(set(sfoltisci([[a[i] for i in range(meta + 1)] for a in giro], tol))
                       | {(meta + i) % n for i in sfoltisci([[a[(meta + i) % n] for i in range(n - meta + 1)] for a in giro], tol)})
            K = sfoltisci([[a[i] for a in A] for i in J], lungo_) if len(J) >= 3 else []
            if len(J) < 3:
                # lastre più sottili della tolleranza (tettoie, solai): si tengono se sono grandi
                if lato < piccolo * 5:
                    continue
                J, K = list(range(n)) if n <= 8 else list(range(0, n, 2)), sfoltisci([[a[i] for a in A] for i in range(n)], lungo_)
            tira(c, [[A[k][j] for j in J] for k in K], m, tappi, tondo and len(J) > 6)
    bmesh.ops.delete(bm, geom=via, context='FACES')
    # le superfici fatte di facce staccate si saldano; solo dopo si buttano le briciole
    if not intatto:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0003)
    if ric.get('acqua'):  # sotto il pelo dell'acqua non si vede
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(v.co.z for v in f.verts) < -0.12], context='FACES')
    bm.verts.index_update()
    bm.faces.index_update()
    via = []
    for F, V in isole(bm):
        P = [v.co for f in F for v in f.verts]
        if max(max(p[k] for p in P) - min(p[k] for p in P) for k in range(3)) < piccolo:
            via += F
    bmesh.ops.delete(bm, geom=via, context='FACES')
    if nome in ric.get('lastre', ()):
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(24), verts=bm.verts, edges=bm.edges)
    if nome in ric.get('griglia', ()) or any(nome.endswith(x) for x in ric.get('griglia', ())):
        bmesh.ops.unsubdivide(bm, verts=bm.verts, iterations=2)
    if not colorato and not intatto:
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians((1.5, 5)[liv]), use_dissolve_boundaries=False, verts=bm.verts, edges=bm.edges, delimit={'MATERIAL'})
    giu = next((v for x, v in ric.get('abbassa', {}).items() if nome.endswith(x)), None)
    if giu:  # la soletta sta un po' più sotto, così non buca la pista sfoltita
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -giu[liv]))
        for v in c.v:
            v.z -= giu[liv]
    me = bpy.data.meshes.new(nome + '_resto')
    bm.to_mesh(me)
    bm.free()
    for x in ob.data.materials:
        me.materials.append(x)
    nuova = bpy.data.meshes.new(nome + '_nuovi')
    nuova.from_pydata(c.v, [], c.f)
    for x in ob.data.materials:
        nuova.materials.append(x)
    nuova.polygons.foreach_set('material_index', c.m)
    nuova.polygons.foreach_set('use_smooth', c.liscio)
    if not (nome == 'pubblico' or 'sedili' in nome or any(nome.startswith(x) for x in ric.get('nastri', ()))):
        b = bmesh.new()
        b.from_mesh(nuova)
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        b.to_mesh(nuova)
        b.free()
    return me, nuova


def quanti(me):
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def riduci(me, quota):
    if quota >= 0.98 or not me.polygons:
        return me
    o = bpy.data.objects.new('riduci', me)
    bpy.context.scene.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE')
    d.ratio = quota
    d.use_collapse_triangulate = True
    bpy.context.view_layer.update()
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    return out


# ================================================================ colori nei vertici e pochi materiali
FINALI = {}


def finale(nome, ruvido=0.8, metallo=0.0, colore=None, luce=0.0, alfa=1.0):
    if nome in FINALI:
        return FINALI[nome]
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    N = m.node_tree
    p = next(n for n in N.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value = ruvido
    p.inputs['Metallic'].default_value = metallo
    if colore:
        p.inputs['Base Color'].default_value = colore
        p.inputs['Emission Color'].default_value = colore
        p.inputs['Emission Strength'].default_value = luce
    else:
        a = N.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Color'
        N.links.new(a.outputs['Color'], p.inputs['Base Color'])
    if alfa < 1:
        p.inputs['Alpha'].default_value = alfa
        m.surface_render_method = 'BLENDED'
    m.use_backface_culling = False
    FINALI[nome] = m
    return m


def leggi(m):
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    g = lambda k: p.inputs[k].default_value  # noqa: E731
    col = tuple(g('Base Color'))
    luce = g('Emission Strength') if max(g('Emission Color')[:3]) > 0.01 else 0
    if luce > 0 and not m.name.startswith('led_'):
        f = finale('schermo', 0.6)  # colore pieno, senza ombre: vedi «senza_ombre»
    elif luce > 0:
        f = finale('luce_' + m.name, 0.6, 0, tuple(g('Emission Color')), luce)
    elif g('Alpha') < 0.98:
        f = finale('vetro', 0.1, 0, None, 0, max(0.25, g('Alpha')))
    elif g('Metallic') >= 0.5:
        f = finale('metallo', 0.4, 0.45)
    elif g('Roughness') < 0.22:
        f = finale('lucido', 0.15)
    else:
        f = finale('tinta', 0.8)
    return col, p.inputs['Base Color'].is_linked, f


def unisci(nome, pezzi, sposta=Vector(), tingi=None):
    V, F, M, C, L, mats, k = [], [], [], [], [], [], 0
    for me in pezzi:
        info = [leggi(m) for m in me.materials]
        att = me.color_attributes.get('Col')
        for x, esa in (tingi or {}).items():
            if me.name.startswith(x):
                info = [((*srgb(esa), 1), False, f[2]) for f in info]
        for f in info:
            if f[2] not in mats:
                mats.append(f[2])
        for p in me.polygons:
            col, usa, fin = info[p.material_index]
            F.append([k + v for v in p.vertices])
            M.append(mats.index(fin))
            L.append(p.use_smooth)
            for li, v in zip(p.loop_indices, p.vertices):
                C += [*(att.data[v if att.domain == 'POINT' else li].color[:3] if usa and att else col[:3]), 1]
        V += [v.co - sposta for v in me.vertices]
        k = len(V)
    out = bpy.data.meshes.new(nome)
    out.from_pydata(V, [], F)
    for m in mats:
        out.materials.append(m)
    out.polygons.foreach_set('material_index', M)
    out.polygons.foreach_set('use_smooth', L)
    a = out.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
    a.data.foreach_set('color', C)
    out.color_attributes.active_color = a
    out.color_attributes.render_color_index = 0
    b = bmesh.new()
    b.from_mesh(out)
    bmesh.ops.triangulate(b, faces=b.faces)  # prima dei conti: una faccia ripiegata su sé stessa ha normale nulla
    b.to_mesh(out)
    b.free()
    ombra(out)
    return out


def ombra(me):
    # normali d'angolo a mano: media delle sole facce vicine entro 40 gradi. Blender da solo sbaglia (facce nere)
    # dove due facce si danno la schiena o tre si toccano sullo stesso spigolo.
    N = [p.normal.copy() for p in me.polygons]
    A = [p.area for p in me.polygons]
    giro = [[] for _ in me.vertices]
    for p in me.polygons:
        for v in p.vertices:
            giro[v].append(p.index)
    soglia, fuori = math.cos(math.radians(40)), []
    for p in me.polygons:
        n = N[p.index]
        for v in p.vertices:
            m = n * max(A[p.index], 1e-9)
            if p.use_smooth:
                for q in giro[v]:
                    if q != p.index and N[q].dot(n) > soglia:
                        m = m + N[q] * A[q]
            fuori.append(m.normalized() if m.length > 1e-12 else Vector((0, 0, 1)))
    me.edges.foreach_set('use_edge_sharp', [True] * len(me.edges))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.normals_split_custom_set(fuori)


def paga(n, quota):
    return 1 if n < 40 else min(1, quota * (3 if n < 400 else 1))


def versione(oggetti, liv, ric, meta):
    oggetti = [o for o in oggetti if o.name not in ric.get('togli', ())]
    if liv:
        oggetti = [o for o in oggetti if o.name not in ric.get('solo_vicino', ())]
    pezzi = [alleggerisci(o, liv, ric) for o in oggetti]
    if '--conta' in sys.argv:
        for o, (a, b) in zip(oggetti, pezzi):
            print('CONTA', liv, o.name, quanti(o.data), '->', quanti(a), '+', quanti(b))
    interi = [any(o.name.endswith(x) or o.name.startswith(x) for x in (*ric.get('interi', ()), *ric.get('intatti', ((), ()))[liv])) for o in oggetti]
    fissi = sum(quanti(b) + (quanti(a) if i else 0) for (a, b), i in zip(pezzi, interi))
    resto = [0 if i else quanti(a) for (a, b), i in zip(pezzi, interi)]
    libero = max(meta - fissi, meta * 0.3)
    quota = 1.0
    if sum(resto) > libero:
        # i pezzi scolpiti e grandi pagano di più di quelli già piccoli
        a, b = 0.0, 1.0
        for _ in range(30):
            quota = (a + b) / 2
            t = sum(n * paga(n, quota) for n in resto)
            a, b = (quota, b) if t < libero else (a, quota)
    out = []
    for (r, nu), n in zip(pezzi, resto):
        out += [r if not n else riduci(r, paga(n, quota)), nu]
    if liv and ric.get('palla'):  # da lontano la cupola è un velo: una sfera sola, appena trasparente
        c, R, n, k = ric['centro'], ric['raggio'], 32, 14
        fine = math.acos(max(-1, -c.z / R))
        V = [c + Vector((math.sin(fine * i / k) * math.cos(math.tau * j / n), math.sin(fine * i / k) * math.sin(math.tau * j / n), math.cos(fine * i / k))) * R for i in range(k + 1) for j in range(n)]
        me = bpy.data.meshes.new('palla')
        me.from_pydata(V, [], [[i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n] for i in range(k) for j in range(n)])
        me.materials.append(materiale('velo', '#e3e9ec', 0.6, alfa=0.38))
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        out.append(me)
    return [m for m in out if m.polygons]


def senza_ombre(file):
    # il materiale «schermo» diventa KHR_materials_unlit: brilla da solo coi colori dei vertici, in un disegno solo
    b = open(file, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    for m in j.get('materials', []):
        if m['name'].split('.')[0] == 'schermo':
            m.setdefault('extensions', {})['KHR_materials_unlit'] = {}
            m.pop('emissiveFactor', None)
            j['extensionsUsed'] = sorted(set(j.get('extensionsUsed', [])) | {'KHR_materials_unlit'})
    t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
    t += b' ' * (-len(t) % 4)
    r = b[20 + n:]
    open(file, 'wb').write(b[:8] + struct.pack('<III', 20 + len(t) + len(r), len(t), 0x4E4F534A) + t + r)


def fai(nome, dove):
    FINALI.clear()
    ric = dict(RICETTE[nome])
    bpy.ops.wm.open_mainfile(filepath=os.path.join(QUI, ric['file'] + '.blend'))
    bpy.context.view_layer.update()
    racc = [c for c in bpy.data.collections if c.name not in ('Vista',) + ric.get('salta', ()) and any(o.type == 'MESH' for o in c.objects)]
    if ric.get('nastri'):
        P = [o.matrix_world @ v.co for c in racc for o in c.objects if o.name == 'cupola_aste' for v in o.data.vertices]
        ric['centro'] = Vector([(min(p[k] for p in P) + max(p[k] for p in P)) / 2 for k in (0, 1)] + [max(p.z for p in P) - (max(p.x for p in P) - min(p.x for p in P)) / 2])
        ric['raggio'] = (max(p.x for p in P) - min(p.x for p in P)) / 2
    gruppi = [(c.name, [o for o in c.objects if o.type == 'MESH']) for c in racc] if ric.get('gruppi') else [(nome, [o for c in racc for o in c.objects if o.type == 'MESH'])]
    prima, scena, nuovi = {}, bpy.context.scene, []
    rifatti = {}
    if ric.get('pietre'):  # il castello si ricostruisce col suo script e pietre più grandi, una versione per volta
        prova = open(os.path.join(QUI, ric['file'].replace('-', '_') + '_build.py'), encoding='utf-8').read()
        for liv, k in enumerate(ric['pietre']):
            t = re.sub(r'\b(riga|lungo)=(0\.\d+)', lambda m: '%s=%.3f' % (m[1], float(m[2]) * k), prova)
            t = re.sub(r'(CALDA|ARDESIA), (0\.\d+|cono / n), (0\.\d+)', lambda m: '%s, %s * %s, %s * %s' % (m[1], m[2], k, m[3], k), t)
            t = re.sub(r'\bu = (\d\.\d+|\d+)\b(?!\s*[*+/-])', lambda m: 'u = %s * %s' % (m[1], k / 2), t)
            t = re.sub(r'(\], ang4\[\d\], colmo.*?|colmo\[\d\], colmo\[\d\]), (18|9), 7\)', lambda m: '%s, %d, 2)' % (m[1], int(m[2]) // 4), t)
            t = t.split('# ---------------------------------------------------------------- controlli')[0].replace('\npulisci()\n', '\n')
            gia = set(bpy.data.objects)
            exec(compile(t, ric['file'], 'exec'), {'__file__': os.path.join(QUI, 'x.py'), '__name__': 'x'})
            nuove = [o for o in bpy.data.objects if o not in gia and o.type == 'MESH' and not any(c.name.startswith('Vista') for c in o.users_collection)]
            rifatti[liv] = [SimpleNamespace(name=o.name.split('.')[0], data=o.data, matrix_world=o.matrix_world.copy()) for o in nuove]

    def vista(obs, liv):
        return rifatti.get(liv, obs)

    def nodo(n, me=None, padre=None, luogo=(0, 0, 0)):
        o = bpy.data.objects.new(n, me)
        scena.collection.objects.link(o)
        o.parent, o.location = padre, luogo
        nuovi.append(o)
        return o
    for g, obs in gruppi:
        prima[g] = [sum(quanti(o.data) for o in obs)]
        base = g.replace(' ', '_')
        o0 = min(obs, key=lambda o: o.matrix_world.translation.z).matrix_world.translation.copy() if ric.get('sposta') else Vector()
        for liv, coda in enumerate(('vicino', 'lontano')):
            su = nodo('%s_%s' % (base, coda), None if ric.get('ruota') else unisci('%s_%s' % (base, coda), versione(vista(obs, liv), liv, ric, max(ric['tri'][liv], (0.4, 0.07)[liv] * prima[g][0]) if ric.get('acqua') else ric['tri'][liv]), o0, ric.get('tingi') if liv else None), None, o0)
            if ric.get('ruota'):
                # la parte ferma, quella che gira attorno al mozzo, le cabine sui loro perni (stessa forma ripetuta)
                mozzo = bpy.data.objects['ruota']
                c = mozzo.matrix_world.translation
                cab = sorted((o for o in obs if o.name.startswith('cabina_')), key=lambda o: o.name)
                gira = [o for o in obs if o.parent == mozzo]
                fermi = [o for o in obs if o not in cab and o not in gira]
                tot = ric['tri'][liv]
                nodo('ferma_' + coda, unisci('ferma_' + coda, versione(fermi, liv, ric, tot * 0.25)), su)
                r = nodo('ruota_' + coda, unisci('ruota_' + coda, versione(gira, liv, ric, tot * 0.35), c), su, c)
                forme = {}
                for o in cab:
                    if o.data.name not in forme:
                        forme[o.data.name] = unisci('cabina_%s_%d' % (coda, len(forme)), versione([o], liv, ric, tot * 0.4 / len(cab)), o.matrix_world.translation)
                    nodo('%s_%s' % (o.name, coda), forme[o.data.name], r, o.matrix_world.translation - c)
            tutti = [su] + list(su.children_recursive)
            prima[g].append(sum(quanti(o.data) for o in tutti if o.data))
            prima[g].append(max(len(o.data.materials) for o in tutti if o.data))
    bpy.ops.object.select_all(action='DESELECT')
    for o in nuovi:
        o.select_set(True)
    file = os.path.join(dove, '_prova-oggetto-%s.glb' % nome)
    bpy.ops.export_scene.gltf(filepath=file, use_selection=True, export_yup=True, export_animations=False, export_texcoords=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=False)
    senza_ombre(file)
    for g, t in prima.items():
        print('LEGGERO %-20s %-28s %7d -> %6d (%d materiali)  %5d (%d)' % (nome, g, *t))
    print('PESO', nome, os.path.getsize(file) // 1024, 'KB')


if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    dove = os.path.join(QUI, '..', 'anteprima')
    if '--conta' in arg:
        arg.remove('--conta')
    if '--in' in arg:
        k = arg.index('--in')
        dove = arg[k + 1]
        del arg[k:k + 2]
    for n in arg or RICETTE:
        fai(n, dove)
