# Toyota TR010: interni. Lo usa toyota_build.py: costruisci(). Guida a sinistra (x > 0), un posto solo, niente pilota.
# Misure prese dalla guida (volante, ripiano, sedile, pannello degli interruttori, schermi in alto); pedali ed estintore, che li' mancano,
# sono scelti da noi. Scritte nostre al posto dei marchi. Gli attrezzi per costruire i pezzi sono quelli degli interni della Valkyrie.
import math
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from toyota_geo import cardinali, chiuso
from valkyrie_interni import Piano, anello, estruso, nastro, rientra, rotondo, scatola, sfera, tornito, tubo

XP = .166  # mezzeria del pilota
OCCHI = Vector((XP, .02, .87))
ZR = .708  # ripiano


class Ridotto(Piano):  # lo stesso piano, disegnato in scala
    def __init__(self, c, gira, alza, k):
        super().__init__(c, gira, alza)
        self.k = k

    def __call__(self, u, v, h=0):
        return super().__call__(u * self.k, v * self.k, h)


def specchio(c):  # meta' contorno (u >= 0, dall'alto in basso) piu' l'altra
    return c + [(-q[0], *q[1:]) for q in c[::-1] if q[0] > 1e-6]


def costruisci(M):
    verso_fuori, unisci, materiale, raccolta = (M[k] for k in ('verso_fuori', 'unisci', 'materiale', 'raccolta'))
    mat = lambda n, *a, **k: materiale('toyota_dentro_' + n, *a, **k)  # noqa: E731
    FIBRA = mat('fibra', (.045, .047, .052), .38, 0, .25)
    NERO = mat('nero', (.012, .012, .013), .55)
    PLASTICA = mat('plastica', (.030, .030, .033), .5)
    GOMMA = mat('gomma', (.020, .020, .021), .72)
    STOFFA = mat('stoffa', (.020, .020, .022), .95)
    SCHIUMA = mat('schiuma', (.085, .085, .090), .9)
    CINTURA = mat('cintura', (.50, .008, .010), .75)
    ALLUMINIO = mat('alluminio', (.62, .62, .61), .34, .9)
    SCURO = mat('viti', (.22, .22, .22), .35, .9)
    BIANCO = mat('bianco', (.80, .80, .78), .5)
    TARGHE = mat('targhe', (.30, .30, .31), .5)
    ROSSO = mat('rosso', (.72, .012, .010), .3, .2)
    GIALLO = mat('giallo', (.85, .58, .01), .4)
    BLU = mat('blu', (.012, .10, .62), .35)
    VERDE = mat('verde', (.02, .42, .07), .35)
    ARANCIO = mat('arancio', (.85, .22, .008), .35)
    SPECCHIO = mat('specchio', (.75, .78, .80), .04, 1)
    BUIO = mat('schermo', (.003, .004, .006), .12, 0, .6)
    RIQUADRO = mat('schermo_riquadro', (.016, .022, .034), .3, acceso=.6)
    L = {k: mat('luce_' + k, c, .4, acceso=f) for k, c, f in (('bianca', (.85, .88, .90), 1.1), ('verde', (.03, .80, .12), 1.3), ('gialla', (.95, .62, .02), 1.2), ('viola', (.50, .10, .85), 1.5),
                                                              ('azzurra', (.10, .50, .95), 1.3), ('spia_rossa', (.90, .02, .015), 1.3), ('spenta', (.20, .22, .26), .5))}
    nodi = FIBRA.node_tree
    t = next((n for n in nodi.nodes if n.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(os.path.abspath(os.path.join(M['QUI'], 'textures', 'gt-carbonio.png')), check_existing=True)
    nodi.links.new(t.outputs['Color'], next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

    def trama(o, lato=.030):  # la fibra si stende su ogni faccia secondo il verso in cui guarda
        me = o.data
        uv = me.uv_layers.get('trama') or me.uv_layers.new(name='trama')
        for f in me.polygons:
            k = max(range(3), key=lambda i: abs(f.normal[i]))
            a, b = ((1, 2), (0, 2), (0, 1))[k]
            for i in f.loop_indices:
                p = me.vertices[me.loops[i].vertex_index].co
                uv.data[i].uv = (p[a] / lato, p[b] / lato)

    def crea(nome, V_, F_, m, gradi=38):  # senza fondere i punti: qui ci sono lettere e spessori sotto al mezzo millimetro
        me = bpy.data.meshes.new('toyota_int_' + nome)
        me.from_pydata([tuple(p) for p in V_], [], [tuple(f) for f in F_])
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(gradi))
        me.materials.append(m)
        o = bpy.data.objects.new('toyota_int_' + nome, me)
        o.location.x = M['ACCANTO']
        raccolta.objects.link(o)
        return o

    PEZZI, SCRITTE, lettere = {}, {}, {}

    def metti(nome, m, *pezzi):
        PEZZI.setdefault((nome, m.name), (m, []))[1].extend(pezzi)

    carattere = next((bpy.data.fonts.load(p, check_existing=True) for p in (r'C:\Windows\Fonts\arialbd.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(p)), None)

    def scritta(nome, m, T, testo, u, v, alto, h=.0003, largo=None, come='m', gira=0):  # alto = altezza delle maiuscole
        if testo not in lettere:
            c = bpy.data.curves.new('_scritta', 'FONT')
            c.body, c.size, c.resolution_u = testo, 1, 2
            if carattere:
                c.font = carattere
            o = bpy.data.objects.new('_scritta', c)
            bpy.context.scene.collection.objects.link(o)
            bpy.context.view_layer.update()
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            lettere[testo] = (np.array([q.co[:2] for q in me.vertices]), [tuple(f.vertices) for f in me.polygons])
            bpy.data.objects.remove(o)
            bpy.data.curves.remove(c)
            bpy.data.meshes.remove(me)
        P, F = lettere[testo]
        k = alto / .716
        x0, x1 = P[:, 0].min(), P[:, 0].max()
        sx = min(k, largo / (x1 - x0)) if largo else k
        q = np.c_[(P[:, 0] - {'m': (x0 + x1) / 2, 's': x0, 'd': x1}[come]) * sx, P[:, 1] * k - alto / 2]
        a = math.radians(gira)
        SCRITTE.setdefault((nome, m.name), (m, []))[1].append((np.array([T(u + x * math.cos(a) - y * math.sin(a), v + x * math.sin(a) + y * math.cos(a), h) for x, y in q]), F))

    def girato(T, u, w, gradi):  # lo stesso piano, spostato e ruotato
        a = math.radians(gradi)
        return lambda x, y, h=0: T(u + x * math.cos(a) - y * math.sin(a), w + x * math.sin(a) + y * math.cos(a), h)

    # pareti vere della cabina, per non uscire mai
    per_nome = {}
    for o in raccolta.objects:
        per_nome.setdefault(o.name.split('.')[0][7:], o)
    me = {n: per_nome[n] for n in ('vasca', 'cielo', 'pelle', 'vetro', 'vetro_bordo')}
    muri = [BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in me.values()]

    def lontano(a, d):
        return min((h[3] for h in (b.ray_cast(Vector(a), Vector(d).normalized(), 3) for b in muri) if h[0]), default=3)

    def muro(y, z):
        return min(lontano((0, y, z), (1, 0, 0)), .6)

    for n in ('vasca', 'cielo', 'paratia_abitacolo_dietro', 'paratia_abitacolo_davanti'):  # fianchi, fondo e tetto in fibra a vista
        o = per_nome[n]
        o.data.materials.clear()
        o.data.materials.append(FIBRA)
        trama(o)

    def suolo(u, v, h):  # pianta: u = x, v = y
        return (u, v, h)

    # --- TETTO e paratia dietro: un cielo in fibra che passa sotto ai piedi delle pinnette e alla pancia della presa d'aria
    def albero(o):
        return BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
    sopra = muri + [albero(o) for o in raccolta.objects if 'pinnetta' in o.name or 'presa_tetto' in o.name]
    gx, gy = np.linspace(-.335, .335, 56), np.linspace(-.500, .206, 60)
    H = np.array([[.72 + min((h[3] for h in (b.ray_cast(Vector((x + e, y, .72)), Vector((0, 0, 1)), 1) for b in sopra for e in (-.0042, .0003, .0044)) if h[0]), default=1) for x in gx] for y in gy])
    for filtra in (np.min, np.min, np.min, np.mean):
        W = np.pad(H, 1, mode='edge')
        H = filtra([W[1 + i:1 + i + len(gy), 1 + j:1 + j + len(gx)] for i in (-1, 0, 1) for j in (-1, 0, 1)], axis=0)
    n = len(gx)
    cielo = ([(x, y, H[i, j] - (.005 if 0 < j < n - 1 else -.004)) for i, y in enumerate(gy) for j, x in enumerate(gx)], [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(gy) - 1) for j in range(n - 1)])
    metti('tetto', FIBRA, cielo)
    muri.append(BVHTree.FromPolygons(*cielo))
    giri = (np.arange(160) + .5) * math.pi / 80
    fuori = [albero(me[n_]) for n_ in ('pelle', 'vetro', 'vetro_bordo')]
    bordo = []
    for a in giri:  # arriva al rivestimento ma non esce mai dalla pelle
        q = Vector((0, .207, .60)), Vector((-math.cos(a), 0, math.sin(a)))
        r = min([lontano(*q) + .004] + [h[3] - .009 for h in (b.ray_cast(*q, 2) for b in fuori) if h[0]])
        bordo.append((r * math.cos(a), r * math.sin(a)))
    lungo = np.array([math.hypot(*q) for q in bordo])
    taglio = np.min([np.roll(lungo, k) for k in range(-3, 4)], axis=0) + .002  # un raggio che esce da un foro non conta
    bordo = [(u * min(1, t_ / r), v * min(1, t_ / r)) for (u, v), r, t_ in zip(bordo, lungo, taglio)]
    metti('paratia', FIBRA, estruso(Piano((0, .207, .60)), bordo, -.003, .001, 0))
    metti('guarnizioni', STOFFA, tubo([(-u * f, .198, .60 + v * f) for u, v in bordo[::2] + bordo[:1] for f in (1 - .019 / math.hypot(u, v),)], .017, 14))
    for s in (1, -1):  # guarnizione dove il tetto incontra la fiancata
        P_ = np.array([p for p in M['BORDO']['tetto', 'spalla'] if -.505 < p[1] < .204])
        P_ = P_[np.argsort(P_[:, 1])]
        P_[:, 0] = np.abs(P_[:, 0])
        v = np.c_[-P_[:, 0], 0 * P_[:, 0], .72 - P_[:, 2]]
        P_ = (P_ + v / np.linalg.norm(v, axis=1)[:, None] * .017) * [s, 1, 1]
        metti('guarnizioni', STOFFA, tubo(P_[::3], .016, 16))

    # --- RIPIANO sotto al parabrezza, in panno, con la trave in fibra verso il pilota
    ys = np.linspace(-1.292, -.545, 28)
    lato = [(muro(y, ZR) - .006, y) for y in ys]
    metti('ripiano', STOFFA, estruso(suolo, [(-x, y) for x, y in lato] + [(-.400, -.545), (-.400, -.500), (.400, -.500), (.400, -.545)] + lato[::-1], ZR - .006, ZR, 0))
    metti('ripiano_fondo', FIBRA, estruso(Piano((0, -1.160, 0)), rotondo(.012 - muro(-1.160, ZR), .600, muro(-1.160, ZR) - .012, ZR - .003, .004, 1), -.004, 0, 0))
    metti('ripiano_trave', FIBRA, scatola((-.404, -.504, .682), (.404, -.484, ZR + .005), .004))
    metti('ripiano_targa', NERO, estruso(suolo, rotondo(-.256, -1.065, -.098, -.840, .012), ZR, ZR + .0012, 0))
    metti('ripiano_viti', SCURO, *[tornito(suolo, x, y, [(.0035, ZR + .001), (.0035, ZR + .0028), (.0026, ZR + .0034)], 14) for x in (-.246, -.108) for y in (-1.055, -.850)])
    # condotti dell'aria ai lati del pilota, riuniti verso il vetro
    via_a = [(-.002, -.530, ZR + .016), (-.002, -.590, ZR + .015), (.018, -.680, ZR + .013), (.075, -.780, ZR + .013), (.140, -.870, ZR + .013), (.182, -.950, ZR + .013), (.196, -1.040, ZR + .013)]
    via_b = [(.334, -.530, ZR + .016), (.334, -.590, ZR + .015), (.317, -.720, ZR + .013), (.285, -.850, ZR + .013), (.240, -.950, ZR + .013), (.206, -1.030, ZR + .013), (.192, -1.090, ZR + .012), (.182, -1.140, ZR + .010)]
    metti('condotti', FIBRA, tubo(via_a, .030, 20, schiaccia=.55, su=(0, 0, 1)), tubo(via_b, [.030, .030, .030, .030, .034, .046, .056, .060], 20, schiaccia=.5, su=(0, 0, 1)),
          tubo([(-.166, -.985, ZR + .008), (-.163, -1.010, ZR + .012), (-.152, -1.080, ZR + .013), (-.134, -1.145, ZR + .010)], [.030, .044, .047, .050], 20, schiaccia=.5, su=(0, 0, 1)))
    for x in (-.002, .334):
        metti('condotti_fascette', SCURO, tubo([(x, -.600, ZR + .015), (x, -.588, ZR + .015)], .0315, 20, morbido=False, schiaccia=.57, su=(0, 0, 1)))
        metti('bocchette', NERO, scatola((x - .040, -.542, ZR + .002), (x + .040, -.512, ZR + .036), .004))
        B_ = Piano((x, -.512, ZR + .019))
        metti('bocchette_vano', BUIO, estruso(B_, rotondo(-.035, -.0125, .035, .0125, .003), -.001, .0004, 0))
        metti('bocchette_alette', PLASTICA, *[estruso(B_, rotondo(-.034, v - .0012, .034, v + .0012, .0006, 2), 0, .004, 0) for v in (-.008, -.0027, .0027, .008)])
        metti('bocchette_viti', ALLUMINIO, *[tubo([(x + s * .039, -.527, ZR + z), (x + s * .049, -.527, ZR + z)], .0045, 12, morbido=False) for s in (1, -1) for z in (.012, .026)])
    # due barrette di luci vicino al vetro, girate verso il pilota
    for x, gira in ((.340, -10), (-.178, 18)):
        T = Piano((x, -.878, ZR + .036), gira, 8)
        metti('barre_luci', NERO, estruso(T, rotondo(-.037, -.0065, .037, .0065, .003), -.014, 0, .001))
        metti('barre_luci_staffe', ALLUMINIO, *[estruso(T, rotondo(u - .002, -.036, u + .002, -.005, .0008, 1), -.010, -.004, 0) for u in (-.022, .022)])
        metti('barre_luci_staffe', NERO, estruso(T, rotondo(-.024, -.027, .024, -.009, .002), -.016, -.005, .001))
        for i in range(10):
            metti('barre_luci_punti', L['verde' if i < 4 else 'gialla' if i < 7 else 'spia_rossa'], tornito(T, -.0295 + .00655 * i, 0, [(.0021, -.0005), (.0021, .0006), (.0012, .0012)], 10))
        y_ = [-.885, -.900, -.890, -.800, -.700]
        metti('cablaggi', NERO, tubo([(x + math.copysign(d, x) if d else x, y, ZR + .004) for d, y in zip((.03, .045, .050, .050, .035), y_)], .0026, 8))

    # --- ARCO interno dietro al parabrezza, con i montanti fino a terra
    A = Piano((0, -.515, .72))
    giri = np.linspace(0, math.pi, 91)
    raggi = np.array([min(lontano((0, y, .72), (-math.cos(a), 0, math.sin(a))) for y in (-.485, -.515, -.545)) for a in giri]) - .006
    raggi = np.minimum(raggi, np.minimum(np.r_[raggi[1:], 9], np.r_[9, raggi[:-1]]))
    largo = .037 + .040 * np.abs(np.cos(giri)) ** 3
    metti('arco', FIBRA, estruso(A, [(r * math.cos(a), r * math.sin(a)) for a, r in zip(giri, raggi)] + [((r - w) * math.cos(a), (r - w) * math.sin(a)) for a, r, w in zip(giri, raggi, largo)][::-1], -.030, .030, .004))
    for s in (1, -1):
        zs = np.linspace(.135, .722, 12)
        p = [(s * (min(muro(-.485, z), muro(-.545, z)) - .006), z) for z in zs]
        metti('arco_montanti', FIBRA, estruso(Piano((0, -.515, 0)), [(-a, b) for a, b in p] + [(-s * .408, .722), (-s * .408, .135)], -.030, .030, .003))
        # ammortizzatore della porta e tirante di sgancio
        a, b = Vector((s * .418, -.474, .640)), Vector((s * .424, -.462, .760))
        metti('porte_molla', SCURO, tubo([a, a.lerp(b, .62)], .0095, 18, morbido=False))
        metti('porte_molla', ALLUMINIO, tubo([a.lerp(b, .6), b], .0050, 14, morbido=False), sfera(a, .0095, 14), sfera(b, .0085, 14))
        y1 = np.linspace(-.486, .204, 18)
        metti('longheroni', STOFFA, tubo([(s * (muro(y, .655) - .023), y, .667) for y in y1], .019, 16))
        maniglia = [(-.345, .600, 0), (-.335, .600, .028), (-.290, .603, .034), (-.245, .606, .028), (-.235, .606, 0)]
        metti('maniglie', GOMMA, tubo([(s * (muro(y, z) - .002 - e), y, z) for y, z, e in maniglia], .0060, 12))
        metti('maniglie_cinghie', ROSSO, nastro([(s * (muro(y, z) - .004 - e), y, z) for y, z, e in ((-.430, .615, 0), (-.415, .613, .014), (-.390, .613, .014), (-.375, .615, 0))], (0, 0, 1), .018, .002))

    # --- VANO GAMBE: fianchi e riparo del piantone in schiuma grigia
    for a, b in ((-.034, -.008), (.343, .369)):
        metti('vano_gambe', SCHIUMA, scatola((a, -.949, .249), (b, -.519, .666), .005))
    sotto = [(.371, .680), (.290, .680), (.264, .668), (.246, .640), (.215, .612), (.173, .603), (.131, .612), (.100, .640), (.082, .668), (.056, .680), (-.032, .680)]
    metti('vano_gambe', SCHIUMA, estruso(Piano((0, -.665, 0)), [(-x, z) for x, z in chiuso([(.371, .699, 1), *[(*q, 1) if k in (0, 10) else q for k, q in enumerate(sotto)], (-.032, .699, 1)], .008)], -.145, .145, .003))

    # --- VOLANTE, dritto davanti al pilota
    V = Piano((XP + .001, -.352, .685))
    piastra = [(0, .0820), (.0730, .0845), (.1080, .0868, 1), (.1172, .0758), (.1208, .0656), (.1190, .0540), (.1080, .0480), (.1100, .0390), (.0690, -.0850), (.0620, -.0912), (0, -.0895)]
    metti('volante', FIBRA, estruso(V, chiuso(specchio(piastra), .005), -.022, 0, .0022))
    cornice = [(0, .0964), (.0655, .0940), (.0726, .0870), (.0726, .0690), (.0622, .0570), (.0620, .0030, 1)]
    metti('volante_cornice', NERO, estruso(V, chiuso(specchio(cornice), .004), -.018, .0055, .0014))
    metti('volante_vetro', BUIO, estruso(V, rotondo(-.0545, .0134, .0545, .0790, .0012), .0048, .0062, .0003))
    centro = [(0, .0010), (.0410, .0005), (.0480, -.0060), (.0500, -.0220), (.0410, -.0330), (.0480, -.0430), (.0455, -.0660), (.0290, -.0730), (.0150, -.0690), (.0060, -.0620), (0, -.0610)]
    metti('volante_centro', PLASTICA, estruso(V, chiuso(specchio(centro), .004), -.001, .0026, .0008))
    for i in range(15):
        metti('volante_luci', L['verde'] if i < 5 else L['gialla'] if i < 9 else L['spia_rossa'] if i < 13 else L['azzurra'], tornito(V, -.0434 + .0062 * i, .0892 - .4 * (-.0434 + .0062 * i) ** 2, [(.0021, .005), (.0021, .0062), (.0013, .0068)], 12))
    for s in (1, -1):
        for k, c in enumerate(('azzurra', 'gialla', 'spia_rossa')):
            metti('volante_luci', L[c], tornito(V, s * .0654, .0852 - .0062 * k, [(.0021, .005), (.0021, .0062), (.0013, .0068)], 12))
        # impugnatura, razze, pomello in cima
        presa = [(.1140, .0640, .0100), (.1215, .0500, .0108), (.1265, .0300, .0110), (.1300, 0, .0110), (.1290, -.0300, .0110), (.1225, -.0560, .0110), (.1130, -.0760, .0108), (.1040, -.0900, .0100)]
        metti('volante_presa', GOMMA, tubo([V(s * u, w, -.016) for u, w, _ in presa], [r for *_, r in presa], 22, passo=.006, schiaccia=1.45, su=V.n))
        metti('volante_razze', FIBRA, tubo([V(s * .1260, -.003, -.014), V(s * .1080, -.003, -.013), V(s * .0850, -.003, -.012)], [.0125, .0105, .0115], 16, passo=.006, schiaccia=.8, su=V.n),
              tubo([V(s * .1090, -.0830, -.014), V(s * .0850, -.0815, -.013), V(s * .0620, -.0810, -.012)], .0085, 16, passo=.006, schiaccia=.9, su=V.n))
        J = Piano(V(s * .094, .084, -.014), 0, 90)
        metti('volante_pomelli', PLASTICA, tornito(J, 0, 0, [(.0105, 0), (.0100, .004), (.0062, .007), (.0062, .0095)], 24))
        metti('volante_pomelli', ROSSO if s > 0 else BLU, tornito(J, 0, 0, [(.0060, .009), (.0060, .0115), (.0044, .0138)], 24))
        # rotella sul fianco e palette dietro
        fianco = Piano(V(s * .0830, -.0480, -.016))
        fianco.r, fianco.s, fianco.n = V.s, V.n, V.r * s
        metti('volante_rotelle', GIALLO if s > 0 else VERDE, tornito(fianco, 0, 0, [(.0118, -.0060), (.0128, -.0050), (.0128, .0050), (.0118, .0060)], 48, 10, .88))
        for a, b, h in ((.030, -.020, -.046), (-.040, -.074, -.050)):
            metti('volante_palette', FIBRA, estruso(V, [(s * u, w) for u, w in ((.040, a - .006), (.090, a), (.104, a - .004), (.101, b + .010), (.090, b), (.040, b + .008))], h, h + .0030, .0008))
            metti('volante_palette_attacchi', SCURO, estruso(V, rotondo(min(s * .040, s * .062), (a + b) / 2 - .009, max(s * .040, s * .062), (a + b) / 2 + .009, .002), h + .002, -.020, .001))
        metti('volante_viti', SCURO, *[tornito(V, s * u, w, [(.0020, -.001), (.0020, .0010), (.0014, .0014)], 12) for u, w in ((.0830, .0770), (.0950, .0400), (.0850, .0110), (.0560, -.0620), (.0330, -.0850))])
    # tasti: posto, colore del cappuccio, nome
    for u, w, r, m, t in ((-.1067, .0643, .0088, ROSSO, 'N'), (.1067, .0643, .0088, VERDE, 'PIT'), (-.0823, .0542, .0070, BLU, 'RAD'), (.0823, .0542, .0070, GIALLO, 'FCY'), (-.0725, .0305, .0070, BIANCO, 'DRINK'), (.0725, .0305, .0070, ARANCIO, 'FLASH'),
                          (-.0624, -.0270, .0070, GIALLO, '-10'), (.0624, -.0270, .0070, GIALLO, '+10'), (-.0560, -.0772, .0070, BIANCO, '-'), (.0560, -.0772, .0070, BIANCO, '+'), (0, -.0762, .0070, ROSSO, 'OK')):
        metti('volante_ghiere', SCURO, anello(V, u, w, r - .0014, r, -.001, .0032, 28))
        metti('volante_tasti', m, tornito(V, u, w, [(r - .0017, -.001), (r - .0017, .0042), (r - .0030, .0054), (r - .0050, .0058)], 28))
        scritta('volante_nomi', BIANCO, V, t, u, w + r + .0032, .0026, .0004 if w > -.07 else .0005)
    for u, w, t, gira in ((-.0314, -.0159, 'TC1', -25), (.0314, -.0154, 'TC2', -25), (0, -.0280, 'MAP', -30), (-.0283, -.0527, 'BRK', 25), (.0278, -.0527, 'DIFF', 85)):
        metti('volante_selettori_ghiera', BUIO, tornito(V, u, w, [(.0128, .002), (.0128, .0034), (.0122, .0038)], 40))
        for k in range(12):  # tacche e numeri attorno
            a = math.radians(90 - 30 * k)
            metti('volante_selettori_tacche', L['bianca'] if k else ROSSO, estruso(girato(V, u + .0110 * math.cos(a), w + .0110 * math.sin(a), 90 - 30 * k), rotondo(-.0013, -.0003, .0013, .0003, .0001, 1), .0036, .0041, 0))
        K = girato(V, u, w, gira)
        metti('volante_selettori', NERO, tornito(V, u, w, [(.0088, .003), (.0084, .0060), (.0076, .0066)], 32), estruso(K, chiuso([(-.0052, .0086), (.0052, .0086), (.0034, -.0074), (-.0034, -.0074)], .002), .0060, .0135, .0014))
        metti('volante_selettori_segno', BIANCO, estruso(K, rotondo(-.0006, .0016, .0006, .0076, .0002, 1), .0135, .0138, 0))
        scritta('volante_nomi', BIANCO, V, t, u, w + (.0152 if t != 'MAP' else -.0158), .0025, .0029)
    scritta('volante_nomi', BIANCO, V, 'BINOTTOLAND', 0, .0083, .0052, .0058)

    # quel che mostra lo schermo
    def casella(u0, v0, u1, v1, T, h, nome):
        metti(nome, RIQUADRO, estruso(T, rotondo(u0, v0, u1, v1, .0009, 2), h - .0002, h + .0001, 0))

    def dati(t, u, v, alto, c='bianca', come='m', T=None, h=0, nome='', largo=None):
        scritta(nome, L[c], T, t, u, v, alto, h + .0003, largo, come)
    D = Ridotto(V(0, .0464), 0, 0, .90)
    kw = {'T': D, 'h': .0064, 'nome': 'volante_schermo'}
    dati('6', 0, .0140, .0230, **kw)
    dati('294', 0, -.0080, .0072, 'azzurra', **kw)
    dati('km/h', 0, -.0150, .0024, 'spenta', **kw)
    for u0, v0, t, q, c in ((-.0525, .0160, 'LAP', '3:27.902', 'bianca'), (-.0525, .0010, 'BEST', '3:26.418', 'viola'), (-.0525, -.0140, 'FUEL', '38.4 L', 'gialla'), (.0165, .0160, 'DELTA', '-0.186', 'verde'), (.0165, .0010, 'STINT', 'LAP 7', 'bianca'), (.0165, -.0140, 'HYBRID', '82 %', 'verde')):
        casella(u0, v0, u0 + .0360, v0 + .0135, D, .0064, 'volante_schermo_riquadri')
        dati(t, u0 + .0016, v0 + .0113, .0018, 'spenta', 's', **kw)
        dati(q, u0 + .0180, v0 + .0049, .0052, c, largo=.032, **kw)
    for k, (t, q, c) in enumerate((('TC1', '4', 'azzurra'), ('TC2', '3', 'azzurra'), ('MAP', '2', 'gialla'), ('BRK', '51.8', 'bianca'), ('H2O', '94', 'bianca'), ('TYRE', '1.82', 'bianca'))):
        u0 = -.0525 + .01765 * k
        casella(u0, -.0320, u0 + .0162, -.0195, D, .0064, 'volante_schermo_riquadri')
        dati(t, u0 + .0081, -.0216, .0017, 'spenta', **kw)
        dati(q, u0 + .0081, -.0270, .0045, c, **kw)
    # piantone e sgancio rapido
    a, b = Vector(V(0, -.027, -.020)), Vector((XP + .001, -.840, .652))
    metti('piantone', SCURO, tubo([a, a.lerp(b, .07)], .027, 32, morbido=False), tubo([a.lerp(b, .11), b], .0165, 24, morbido=False))
    metti('piantone_sgancio', GIALLO, tubo([a.lerp(b, .07), a.lerp(b, .11)], .030, 32, morbido=False))

    # --- POMELLO DELLA FRENATA sulla mensola al centro
    C = Piano((-.095, -.492, .590))
    metti('frenata', NERO, estruso(C, chiuso([(-.060, .092, 1), (.060, .092, 1), (.060, -.055), (.040, -.100), (0, -.110), (-.040, -.100), (-.060, -.055)], .008), -.020, 0, .003))
    metti('frenata_disco', TARGHE, tornito(C, -.004, -.030, [(.046, -.001), (.046, .0012), (.045, .0018)], 48))
    metti('frenata_pomello', PLASTICA, tornito(C, -.004, -.030, [(.0215, .001), (.0225, .003), (.0225, .020), (.0205, .024), (.0130, .0245), (.0110, .021)], 48, 8, .90))
    metti('frenata_pomello', ROSSO, tornito(C, -.004, -.030, [(.0095, .020), (.0095, .0225), (.0080, .0232)], 24))
    metti('frenata_viti', ALLUMINIO, *[tornito(C, u, -.022, [(.0045, -.001), (.0045, .0028), (.0032, .0036)], 16) for u in (-.054, .054)])
    scritta('frenata_scritte', BIANCO, C, 'BRAKE BIAS', 0, .034, .0085, .0004)
    for s, t in ((-1, 'F'), (1, 'R')):
        scritta('frenata_scritte', NERO, C, t, -.004 + s * .034, -.030, .0090, .0020)
    metti('frenata_scritte_archi', ROSSO, anello(C, -.004, -.030, .0375, .0400, .0016, .0021, 20, 50, 130))
    metti('frenata_staffa', FIBRA, scatola((-.155, -.560, .672), (-.035, -.492, .682), .002))

    # --- LATO DEL PASSEGGERO: parete, pannello degli interruttori
    P = Piano((0, -.585, 0))
    metti('parete_destra', FIBRA, estruso(P, [(.036, .269), (.404, .269), (.404, .629), (.215, .629), (.185, .622), (.155, .606), (.036, .600)], -.006, 0, .0015))
    metti('parete_destra_vano', NERO, estruso(P, chiuso([(.055, .300), (.160, .300), (.160, .550), (.140, .553), (.128, .572), (.055, .572)], .006), -.001, .0022, .0008))
    metti('parete_destra_orlo', FIBRA, tubo([(-x, -.582, z) for x, z in ((.036, .600), (.155, .606), (.185, .622), (.215, .629), (.404, .629))], .0055, 12), tubo([(-.404, -.582, .269), (-.404, -.582, .629)], .0055, 12))
    Q = Piano((-.272, -.512, .482), 34, 4)
    for z in (.575, .385):
        metti('interruttori_staffe', SCURO, estruso(Piano((-.232, -.560, z)), rotondo(-.022, -.026, .022, .026, .012), -.022, -.002, .0015))
    corpo = [(-.107, .089), (.030, .089), (.046, .074), (.050, .050), (.066, .040), (.107, .040), (.107, -.089), (-.107, -.089)]
    metti('interruttori', NERO, estruso(Q, corpo, -.046, 0, .005))
    rialzo = [(-.105, .087), (-.048, .087), (-.048, -.034), (-.040, -.044), (-.006, -.046), (.002, -.056), (.002, -.087), (-.105, -.087)]
    metti('interruttori_rialzo', PLASTICA, estruso(Q, rientra(rialzo, .0005), -.002, .0075, .0025))

    def leva(u, w, h, nome, m=ALLUMINIO):  # interruttore a levetta
        metti('interruttori_dadi', SCURO, tornito(Q, u, w, [(.0068, h - .001), (.0068, h + .0030), (.0058, h + .0036)], 6))
        metti('interruttori_leve', m, tubo([Q(u, w, h + .003), Q(u, w - .010, h + .020)], [.0016, .0027], 12, passo=.004), sfera(Q(u, w - .010, h + .020), .0030, 12))
        scritta('interruttori_scritte', BIANCO, Q, nome, u, w + .0118, .0036, h + .0004, .024)

    def tasto(u, w, h, nome, m):
        metti('interruttori_dadi', SCURO, tornito(Q, u, w, [(.0074, h - .001), (.0074, h + .0030), (.0064, h + .0036)], 6))
        metti('interruttori_tasti', m, tornito(Q, u, w, [(.0050, h + .003), (.0050, h + .0075), (.0040, h + .0085)], 20))
        scritta('interruttori_scritte', BIANCO, Q, nome, u, w + .0118, .0036, h + .0004, .024)

    def coperto(u, w, h, nome):  # interruttore sotto al cappuccio rosso
        metti('interruttori_cappucci', ROSSO, estruso(Q, rotondo(u - .0080, w - .0170, u + .0080, w + .0170, .0025), h - .001, h + .0150, .0025))
        metti('interruttori_targhe', TARGHE, estruso(Q, rotondo(u - .0110, w + .0195, u + .0110, w + .0265, .0008, 1), h - .0005, h + .0006, 0))
        scritta('interruttori_scritte', NERO, Q, nome, u, w + .0230, .0036, h + .0009, .019)

    def manopola(u, w, h, r, nome, gira, m=NERO):
        metti('interruttori_ghiere', BUIO, tornito(Q, u, w, [(r + .0045, h - .001), (r + .0045, h + .0010), (r + .0038, h + .0014)], 32))
        K = girato(Q, u, w, gira)
        metti('interruttori_manopole', m, tornito(Q, u, w, [(r, h), (r * .94, h + .008), (r * .84, h + .009)], 28), estruso(K, rotondo(-r * .32, -r * .92, r * .32, r * .92, .002), h + .007, h + .017, .0014))
        metti('interruttori_segni', BIANCO, estruso(K, rotondo(-.0006, r * .25, .0006, r * .82, .0002, 1), h + .0169, h + .0173, 0))
        scritta('interruttori_scritte', BIANCO, Q, nome, u, w + r + .0085, .0036, h + .0004, .024)
    for f, *d in ((tasto, -.066, .063, .0075, 'START', VERDE), (leva, -.066, .027, .0075, 'PUMP 1'), (leva, -.091, -.009, .0075, 'PUMP 2'), (tasto, -.064, -.009, .0075, 'PRIME', BLU), (manopola, -.082, -.055, .0075, .0110, 'WIPER', -30),
                  (tasto, -.052, -.066, .0075, 'WASH', BIANCO), (tasto, -.022, -.068, .0075, 'RESET', GIALLO), (manopola, -.092, .036, .0075, .0058, 'DIM', 40), (coperto, -.031, .046, 0, 'IGN'), (coperto, -.031, -.011, 0, 'ECU'),
                  (coperto, .066, -.064, 0, 'HV OFF'), (manopola, .004, -.022, 0, .0095, 'FAN', 20, ARANCIO), (leva, .036, -.030, 0, 'LIGHTS'), (tasto, .070, -.026, 0, 'RAIN', ROSSO), (tasto, .084, .012, 0, 'ALT', BLU), (leva, .050, .012, 0, 'RADIO')):
        f(*d)
    metti('interruttori_ghiere', ROSSO, anello(Q, .006, .034, .0125, .0160, -.001, .0016, 36))
    metti('interruttori_manopole', ROSSO, tornito(Q, .006, .034, [(.0060, -.001), (.0060, .010), (.0120, .015), (.0120, .020), (.0095, .0225)], 28))
    scritta('interruttori_scritte', BIANCO, Q, 'FIRE', .006, .060, .0060, .0004)
    scritta('interruttori_scritte', BIANCO, Q, 'SBINNO', .020, -.080, .0052, .0004)
    metti('interruttori_viti', SCURO, *[tornito(Q, u, w, [(.0026, -.001), (.0026, .0014), (.0018, .0020)], 14) for u, w in ((.099, .033), (.099, -.081), (.030, .080))])
    for k, u in enumerate((-.06, -.02, .03, .07)):  # fascio dei cavi dietro al pannello
        a = Vector(Q(u, -.075, -.045))
        metti('cablaggi', NERO, tubo([a, a + Vector((0, -.008, -.035)), Vector((-.300 + .016 * k, -.572, .360)), Vector((-.300 + .012 * k, -.576, .268))], .0050, 10))

    # --- scatola centrale a terra con l'appoggio imbottito e i due pomelli
    metti('scatola_centrale', FIBRA, scatola((-.205, -.755, .129), (-.040, .094, .228), .006))
    metti('scatola_centrale_panno', STOFFA, estruso(suolo, chiuso([(-.158, -.060), (-.076, -.060), (-.076, -.300), (-.090, -.344), (-.146, -.344), (-.158, -.300)], .01), .226, .242, .005))
    for x, m, t in ((-.138, ROSSO, 'E'), (-.094, ALLUMINIO, 'P')):
        metti('pomelli', SCURO, tornito(suolo, x, -.428, [(.0125, .226), (.0125, .272), (.0110, .274)], 24))
        metti('pomelli', m, tornito(suolo, x, -.428, [(.0120, .272), (.0185, .277), (.0185, .284), (.0150, .2865)], 32))
    # dietro al passeggero: cassone, radiatorino, nicchia con la telecamera
    xb = min(muro(.100, z) for z in (.15, .3, .5)) - .006
    metti('cassone', FIBRA, scatola((-xb, .094, .130), (-.078, .209, .553), .010))
    metti('radiatorino', ALLUMINIO, scatola((-.411, .112, .553), (-.283, .196, .566), .002), *[scatola((-.409, .1140 + .0057 * k, .565), (-.285, .1160 + .0057 * k, .595), .0005) for k in range(15)])
    N = Piano((-.110, .207, .756), 180)
    metti('nicchia', FIBRA, estruso(N, rotondo(-.098, -.107, .098, .107, .012), -.010, .010, .003))
    metti('nicchia_vano', NERO, estruso(N, rotondo(-.080, -.070, .080, .055, .008), .008, .0112, .001))
    metti('nicchia_mensola', FIBRA, scatola((-.168, .150, .828), (-.082, .206, .842), .004))
    metti('telecamera_attacco', NERO, tornito(suolo, -.125, .176, [(.022, .840), (.022, .850), (.008, .853), (.008, .872)], 24))
    metti('telecamera', PLASTICA, scatola((-.160, .164, .870), (-.090, .188, .918), .005))
    O = Piano((-.142, .164, .902), 180)
    metti('telecamera_vetro', BUIO, estruso(O, rotondo(-.012, -.012, .012, .012, .004), -.001, .0030, .001), tornito(O, 0, 0, [(.0085, .002), (.0085, .0042), (.0060, .0050)], 24))
    metti('telecamera_luce', L['spia_rossa'], tornito(Piano((-.100, .164, .911), 180), 0, 0, [(.0016, -.0005), (.0016, .0006)], 10))

    # --- SEDILE su misura: guscio in fibra, panno nero
    sed = [(-.506, .327), (-.430, .247), (-.346, .172), (-.260, .153), (-.170, .158), (-.089, .182), (0, .285), (.065, .375), (.118, .460), (.150, .540), (.160, .600), (.160, .662)]
    fianchi = np.array([(.190, .145, .176), (.235, .148, .180), (.235, .152, .184), (.205, .154, .186), (.190, .154, .186), (.170, .152, .184), (.130, .150, .186), (.115, .154, .194), (.120, .164, .206), (.140, .176, .220), (.155, .182, .226), (.155, .184, .226)])
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(sed), axis=0).T))]
    w = np.linspace(0, t[-1], 64)
    c, q_ = cardinali(t, w) @ np.array(sed), cardinali(t, w) @ fianchi
    d = np.gradient(c, axis=0)
    N = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]  # verso il pilota

    def guscio(dentro_, spesso, taglia):
        giri = []
        for (y, z), (ny, nz), (la, wb, wt) in zip(c, N, q_):
            la = la * taglia
            p = [(-wb * .5, 0), (-wb + .028, .002), (-wb + .008, .014), (-wb, .036), (-(wb * .7 + wt * .3), la * .45), (-(wb * .2 + wt * .8), la * .85), (-wt, la)]
            p = np.array(p[::-1] + [(0, 0)] + [(-a, b) for a, b in p])
            g = np.gradient(p, axis=0)
            g = np.c_[-g[:, 1], g[:, 0]] / np.linalg.norm(g, axis=1)[:, None]
            p0, p1 = p + g * dentro_, p + g * (dentro_ + spesso)
            giri.append([(XP + a, y + ny * b, z + nz * b) for a, b in np.vstack([p0, p1[::-1]])])
        return M['cucite'](giri)
    metti('sedile', FIBRA, guscio(0, .006, 1))
    metti('sedile_panno', STOFFA, guscio(.006, .016, .90))

    def sul_sedile(k, x=0., su_=.026):  # k da 0 (ginocchia) a 1 (spalle)
        return tuple([XP + x] + [float(np.interp(k * 63, range(64), c[:, j] + N[:, j] * su_)) for j in (0, 1)])

    def verso(k):
        return Vector((0, *[float(np.interp(k * 63, range(64), N[:, j])) for j in (0, 1)])).normalized()

    # cinture rosse a sei punti, appoggiate
    kf = .455
    F_ = Piano(sul_sedile(kf, 0, .046), 0, math.degrees(math.atan2(verso(kf).z, verso(kf).y)))
    metti('cinture_fibbia', NERO, tornito(F_, 0, 0, [(.032, -.008), (.034, -.004), (.034, .005), (.031, .008)], 40))
    metti('cinture_fibbia', ALLUMINIO, anello(F_, 0, 0, .0215, .0255, .0075, .0092, 36), tornito(F_, 0, 0, [(.0165, .007), (.0165, .0115), (.0140, .0130)], 36))
    for s in (1, -1):
        punti = [(XP + s * .112, .208, .700), (XP + s * .111, .190, .702), sul_sedile(.985, s * .108, .046)] + [sul_sedile(k, s * (.100 - .070 * (1 - k) / .50), .030) for k in (.91, .83, .75, .67, .60, .55)] + [F_(-s * .020, .022, .002)]
        metti('cinture', CINTURA, nastro(punti, (1, 0, 0), .050, .0022))
        p = np.array(sul_sedile(.80, s * .074, .036))
        metti('cinture_regoli', SCURO, scatola(tuple(p - [.031, .011, .011]), tuple(p + [.031, .011, .011]), .003))
        metti('cinture_regoli', ALLUMINIO, tubo([tuple(p + [-.034, -.010, .004]), tuple(p + [.034, -.010, .004])], .0035, 10))
        metti('cinture', CINTURA, nastro([sul_sedile(.215, s * .040, .012), sul_sedile(.230, s * .040, .024), sul_sedile(.265, s * .038, .027), sul_sedile(.33, s * .034, .028), sul_sedile(.40, s * .026, .030), F_(-s * .016, -.022, .002)], (1, 0, 0), .042, .0022))
        fib = Vector(F_(0, 0))
        fianco = [F_(-s * .024, 0, .002), (XP + s * .080, fib.y + .006, fib.z + .006), (XP + s * .122, fib.y + .018, fib.z + .034), (XP + s * .140, fib.y + .030, fib.z + .085), (XP + s * .154, fib.y + .040, fib.z + .118)]
        metti('cinture', CINTURA, nastro(fianco, (0, .9, -.3), .046, .0022))
        p = Vector(fianco[2])
        metti('cinture_regoli', SCURO, tubo([p + Vector((0, -.027, .010)), p + Vector((0, .027, -.006))], .0055, 12))
        for k, x, l_ in ((.222, .040, .027),):  # cornice dell'asola, girata come il sedile in quel punto
            J = Piano(sul_sedile(k, s * x, .0222))
            J.n, J.s = verso(k), verso(k).cross(J.r)
            metti('cinture_asole', GOMMA, estruso(J, rotondo(-l_, -.009, l_, .009, .006), -.002, .0016, .0008))

    # --- POGGIATESTA: cupola e due cuscini laterali in schiuma grigia, tavole in fibra fuori
    n = 40
    giro_ = [(-.170, .672)] + [(.170 * -math.cos(a), .790 + .165 * math.sin(a)) for a in np.linspace(0, math.pi, n)] + [(.170, .672)]
    T = Piano((XP, .207, 0), 180)
    metti('poggiatesta', SCHIUMA, estruso(T, giro_, -.004, .030, .012))
    metti('poggiatesta_centro', STOFFA, estruso(T, [(u * .74, .815 + (v - .790) * .66 if v > .70 else .715) for u, v in giro_], .028, .0345, .003))
    scritta('poggiatesta_scritte', TARGHE, T, 'BINOTTO', 0, .830, .030, .0349)
    cuscino = chiuso([(.204, .671, 1), (.204, .835, 1), (.027, .835), (.005, .822), (-.050, .757), (-.075, .745), (-.300, .745), (-.326, .735), (-.328, .700), (-.305, .682), (-.200, .674)], .008)
    for s, a, b in ((1, .328, .404), (-1, -.072, .004)):
        U = Piano((0, 0, 0))
        U.r, U.s, U.n = Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0))
        metti('poggiatesta_cuscini', SCHIUMA, estruso(U, cuscino, a, b, .008))
        x = .405 if s > 0 else -.079
        metti('poggiatesta_tavole', FIBRA, estruso(U, rientra(cuscino, -.004), x, x + .006, .001))
        metti('poggiatesta_viti', SCURO, *[tubo([(x - .002 if s < 0 else x + .004, y, z), (x - .006 if s < 0 else x + .009, y, z)], .005, 12, morbido=False) for y, z in ((-.28, .712), (-.10, .712), (.08, .76))])
    metti('mensola_sedile', FIBRA, scatola((-.060, .100, .655), (.400, .209, .670), .003))

    # --- IN ALTO: specchietto fra i due schermi; quello dei tempi a sinistra, dritto e girato verso gli occhi
    metti('schermi_traversa', FIBRA, scatola((-.300, -.600, .984), (.285, -.580, .996), .003))
    for s in (1, -1):
        metti('schermi_traversa', FIBRA, scatola((s * .215 - .010, -.590, .982), (s * .215 + .010, -.530, .994), .002))
    Y = Piano((-.016, -.552, .919), 11, -4)
    sagoma = chiuso([(-.123, .027), (.123, .027), (.114, -.022), (.100, -.027), (-.100, -.027), (-.114, -.022)], .006)
    metti('specchietto', NERO, estruso(Y, sagoma, -.014, 0, .004))
    metti('specchietto_vetro', SPECCHIO, estruso(Y, rientra(sagoma, .0035), -.001, .0006, 0))
    metti('specchietto_attacco', NERO, tubo([Y(-.03, .010, -.012), (.012, -.588, .988)], .006, 12), tubo([Y(.03, .010, -.012), (-.044, -.588, .988)], .006, 12))

    def verso_occhi(p):
        d = OCCHI - Vector(p)
        return math.degrees(math.atan2(d.x, d.y)), math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))
    p = (.182, -.560, .918)
    Q = Ridotto(p, *verso_occhi(p), .86)
    metti('tempi_cassa', NERO, estruso(Q, rotondo(-.0790, -.0500, .0790, .0500, .005), -.022, 0, .002))
    metti('tempi_vetro', BUIO, estruso(Q, rotondo(-.0700, -.0420, .0700, .0420, .002, 3), -.001, .0008, 0))
    metti('tempi_viti', SCURO, *[tornito(Q, x, y, [(.0030, 0), (.0030, .0016), (.0020, .0021)], 14) for x in (-.0745, .0745) for y in (-.0250, .0250)])
    metti('tempi_staffa', SCURO, tubo([Q(0, .040, -.018), (p[0], -.588, .988)], .006, 12))
    kw = {'T': Q, 'h': .0010, 'nome': 'tempi_dati'}
    metti('tempi_riquadri', L['azzurra'], estruso(Q, rotondo(-.0690, .0310, .0690, .0410, .0008, 1), .0008, .0010, 0))
    scritta('tempi_dati', BUIO, Q, 'RACELOGIC', -.0660, .0360, .0055, .0013, come='s')
    scritta('tempi_dati', BUIO, Q, 'GPS   REC', .0660, .0360, .0038, .0013, come='d')
    dati('LAP TIME', -.0660, .0255, .0030, 'spenta', 's', **kw)
    dati('1:48.63', -.0250, .0125, .0150, largo=.080, **kw)
    metti('tempi_riquadri', L['verde'], estruso(Q, rotondo(.0230, .0045, .0680, .0220, .0015, 2), .0008, .0010, 0))
    scritta('tempi_dati', BUIO, Q, '-0.18', .0455, .0132, .0100, .0013, .038)
    dati('DELTA', .0455, .0262, .0030, 'spenta', **kw)
    for u, t, q, k in ((-.0690, 'LAST', '3:27.90', 'bianca'), (-.0225, 'BEST', '3:26.41', 'viola'), (.0240, 'KM/H', '294', 'azzurra')):
        casella(u, -.0195, u + .0450, .0000, Q, .0010, 'tempi_riquadri')
        dati(t, u + .0225, -.0035, .0027, 'spenta', **kw)
        dati(q, u + .0225, -.0125, .0074, k, largo=.040, **kw)
    for k, (t, q) in enumerate((('SECTOR 1', 'verde'), ('SECTOR 2', 'viola'), ('SECTOR 3', 'gialla'), ('LAP 7', 'bianca'))):
        u = -.0690 + .0348 * k
        metti('tempi_riquadri', L[q], estruso(Q, rotondo(u, -.0400, u + .0336, -.0240, .0012, 2), .0008, .0010, 0))
        metti('tempi_vetro', BUIO, estruso(Q, rotondo(u + .0007, -.0393, u + .0329, -.0247, .0008, 2), .0009, .0011, 0))
        dati(t, u + .0168, -.0320, .0040, q, T=Q, h=.0012, nome='tempi_dati', largo=.028)
    # a destra il radar di chi arriva da dietro: corsia, auto vicine, distanza
    p = (-.214, -.566, .926)
    R = Piano(p, *verso_occhi(p))
    metti('radar_cassa', NERO, estruso(R, rotondo(-.056, -.036, .056, .036, .005), -.016, 0, .002))
    metti('radar_vetro', BUIO, estruso(R, rotondo(-.048, -.028, .048, .028, .002, 3), -.001, .0008, 0))
    metti('radar_staffa', SCURO, tubo([R(0, .028, -.014), (p[0], -.588, .988)], .006, 12))
    metti('radar_righe', L['spenta'], *[estruso(R, [(a - .0004, -.026), (a + .0004, -.026), (b + .0003, .018), (b - .0003, .018)], .0008, .0011, 0) for a, b in ((-.040, -.014), (-.014, -.005), (.014, .005), (.040, .014))])
    for u, v, k, m in ((0, -.014, 1, 'spia_rossa'), (-.017, .002, .7, 'gialla'), (.0085, .013, .45, 'verde')):
        metti('radar_auto', L[m], estruso(R, [(u + a * k, v + b * k) for a, b in ((-.0060, .0050), (0, -.0010), (.0060, .0050), (.0060, .0010), (0, -.0060), (-.0060, .0010))][::-1], .0009, .0013, 0))
    dati('0.8 s', .046, -.022, .0065, 'spia_rossa', 'd', T=R, h=.0010, nome='radar_dati')
    dati('REAR RADAR', -.046, .0235, .0035, 'spenta', 's', T=R, h=.0010, nome='radar_dati')

    # --- montante destro: carena, due torce, telecamera della gara
    T = Piano((-.360, -.545, .830))
    xm = min(muro(-.545, z) for z in (.79, .83, .88)) - .012
    metti('montante_carena', FIBRA, estruso(T, chiuso([(-.026, .052), (.006, .050), (xm - .360 - .016, .010), (xm - .360, -.050), (-.026, -.052)], .006), -.028, .028, .004))
    for z in (.874, .844):
        metti('torce', NERO, tubo([(-.305, -.585, z), (-.305, -.515, z)], .0115, 24, morbido=False))
        metti('torce', ALLUMINIO, *[tubo([(-.305, y, z), (-.305, y + .006, z)], .0122, 24, morbido=False) for y in (-.583, -.552, -.523)])
        metti('torce', BIANCO, tornito(Piano((-.305, -.515, z)), 0, 0, [(.0090, -.001), (.0090, .0006)], 20))
        metti('torce_attacchi', SCURO, scatola((-.336, -.556, z - .008), (-.314, -.536, z + .008), .002))
    metti('telecamera_gara', PLASTICA, scatola((-.334, -.560, .776), (-.288, -.512, .822), .003))
    metti('telecamera_gara', NERO, tubo([(-.311, -.620, .799), (-.311, -.560, .799)], .0160, 28, morbido=False))
    metti('telecamera_gara_viti', ALLUMINIO, *[tornito(Piano((-.311, -.512, .799)), u, w, [(.0026, -.001), (.0026, .0014)], 12) for u in (-.018, .018) for w in (-.018, .018)])
    metti('telecamera_gara_viti', ROSSO, tornito(Piano((-.311, -.512, .799)), 0, 0, [(.0040, -.001), (.0040, .0020)], 16))
    for s in (1, -1):
        for k in range(3):  # cavi con le spine ai lati del ripiano
            x = .385 - .010 * k
            metti('cablaggi_spine', NERO, tubo([(s * x, -.640, ZR + .010 + .008 * k), (s * x, -.590, ZR + .010 + .008 * k)], [.0045, .0060], 14, morbido=False))
            metti('cablaggi', NERO, tubo([(s * x, -.700, ZR + .006), (s * x, -.640, ZR + .010 + .008 * k)], .0026, 8), tubo([(s * x, -.590, ZR + .010 + .008 * k), (s * x, -.535, ZR + .012 + .008 * k), (s * (.398 - .004 * k), -.482, ZR - .010), (s * (.398 - .004 * k), -.478, .620 - .02 * k)], .0026, 8))

    # --- cuscini sotto al tetto e tubi di sgancio delle porte
    for s in (1, -1):
        z = min(.72 + lontano((s * x, y, .72), (0, 0, 1)) for x in (.145, .23, .300) for y in (-.170, -.03, .110))
        metti('cuscini_tetto', STOFFA, scatola((min(s * .140, s * .300), -.172, z - .030), (max(s * .140, s * .300), .112, z - .004), .008))
        metti('tetto_tubi', SCURO, tubo([(s * .245, .100, z - .034), (s * .245, -.140, z - .034), (s * .252, -.168, z - .036), (s * .280, -.196, z - .042)], .0045, 12))
        metti('tetto_tubi', ROSSO, tubo([(s * .280, -.196, z - .042), (s * .302, -.214, z - .050)], .0075, 16))

    # --- PEDALI: freno largo e gas, poggiapiede, appoggio dei talloni
    def terra(y):
        return float(np.interp(y, (-.95, -.83), (.250, .134)))
    metti('pedana', FIBRA, estruso(suolo, [(.004, -1.150), (.004, -.955), (.338, -.955), (.338, -1.150)], .250, .256, .001))
    metti('pedana_strisce', GOMMA, *[scatola((.060, y - .004, .255), (.300, y + .004, .2595), .001) for y in np.linspace(-1.085, -.985, 6)])
    for x, largo_, alza in ((.085, .070, .004), (.245, .044, 0)):
        H = Piano((x, -1.100 + alza, .400), 0, 14)
        metti('pedali', ALLUMINIO, estruso(H, rotondo(-largo_ / 2, -.050, largo_ / 2, .050, .008), -.005, 0, .0015))
        metti('pedali_grani', SCURO, *[tornito(H, u, v, [(.0026, -.001), (.0022, .0022)], 8) for u in np.linspace(-largo_ / 2 + .009, largo_ / 2 - .009, 3 if largo_ < .05 else 5) for v in np.linspace(-.040, .040, 7)])
        metti('pedali_bracci', SCURO, tubo([H(0, -.010, -.006), (x, -1.130, .350), (x, -1.126, .266)], .0075, 12), tubo([(x - .020, -1.126, .266), (x + .020, -1.126, .266)], .010, 16))
    H = Piano((.310, -1.080, .385), 0, 14)
    metti('pedali', FIBRA, estruso(H, rotondo(-.018, -.055, .018, .060, .006), -.006, 0, .001))

    # --- estintore a terra dal lato del passeggero
    lungo = lambda u, v, h: (-.330 + u, h, .196 + v)  # noqa: E731
    metti('estintore', ROSSO, tornito(lungo, 0, 0, [(.014, -.455), (.040, -.450), (.055, -.430), (.055, -.215), (.040, -.195), (.014, -.190)], 40))
    metti('estintore_testa', SCURO, tornito(lungo, 0, 0, [(.014, -.192), (.016, -.188), (.016, -.168), (.011, -.164)], 24))
    metti('estintore_fasce', NERO, *[tornito(lungo, 0, 0, [(.0562, y - .009), (.0562, y + .009)], 40) for y in (-.395, -.250)], *[scatola((-.392, y - .010, .131), (-.268, y + .010, .146), .002) for y in (-.395, -.250)])
    metti('estintore_tubo', NERO, tubo([(-.330, -.166, .196), (-.330, -.130, .200), (-.300, -.060, .190), (-.235, .020, .150), (-.214, .085, .160)], .0045, 10))
    E_ = Piano((-.330, -.322, .2515), 0, 90)
    scritta('estintore_scritte', BIANCO, E_, 'SBINNO', 0, 0, .020, .0006, .090, gira=90)

    for (nome, _), (m, pezzi) in PEZZI.items():
        o = crea(nome, *verso_fuori(*unisci(pezzi)), m)
        if m is FIBRA:
            trama(o)
    for (nome, _), (m, pezzi) in SCRITTE.items():
        crea('scritte_' + nome, *unisci(pezzi), m).visible_shadow = False
