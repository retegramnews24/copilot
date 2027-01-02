# Binotto GT, Cadillac V-Series.R: interni. Lo usa cadillac_build.py: costruisci(). Guida a sinistra (x > 0), un posto solo, niente pilota.
# Le forme (guscio, sedile, volante, pannello, pedali, condotti, cavi) sono misurate sulla guida: cadillac_interni.json; «cavi» = linea di centro e raggio.
# Fibra, tessuto, scritte, schermi, strumento dei tempi, radar e cinture sono nostri; nessun marchio.
import json
import math
import os

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from valkyrie_interni import Piano, anello, estruso, nastro, rotondo, tornito, tubo

XP = .1669  # mezzeria del pilota
OCCHI = Vector((XP, -.10, .83))
TEMPI = (.018, -.925)  # strumento dei tempi, sul cruscotto fra i due schermi


class Ridotto(Piano):  # lo stesso piano, disegnato in scala
    def __init__(self, c, gira, alza, k):
        super().__init__(c, gira, alza)
        self.k = k

    def __call__(self, u, v, h=0):
        return super().__call__(u * self.k, v * self.k, h)


def dritto(V):  # la guida e' piu' larga di 2 mm a destra: il bordo rientra, se no spunta dalla carrozzeria
    V = np.array(V, float)
    V[:, 0] += .0022 * np.clip((-.335 - V[:, 0]) / .05, 0, 1)
    return V


def costruisci(M):
    bpy, bmesh, materiale, raccolta = M['bpy'], M['bmesh'], M['materiale'], M['raccolta']
    mat = lambda n, *a, **k: materiale('cadillac_dentro_' + n, *a, **k)  # noqa: E731
    FIBRA = mat('fibra', (.045, .047, .052), .38, 0, .25)
    TESSUTO = mat('tessuto', (.040, .040, .043), .92)
    SABBIA = mat('aramide', (.58, .49, .30), .55)
    NERO = mat('nero', (.013, .013, .014), .55)
    GOMMA = mat('gomma', (.020, .020, .021), .7)
    SCURO = mat('plastica', (.032, .032, .035), .5)
    MEDIO = mat('grigio', (.065, .065, .070), .5)
    FERRO = mat('ferro', (.20, .20, .205), .38, .8)
    CHIARO = mat('alluminio', (.62, .62, .61), .34, .9)
    BIANCO = mat('bianco', (.80, .80, .78), .5)
    ROSSO = mat('rosso', (.72, .012, .010), .32, .1)
    BLU = mat('blu', (.010, .20, .62), .32, .2)
    CIELO = mat('azzurro', (.30, .68, .78), .35)
    INDACO = mat('indaco', (.12, .16, .72), .35)
    ARANCIO = mat('arancio', (.80, .42, .06), .35)
    GIALLO = mat('giallo', (.80, .66, .03), .4)
    ROSA = mat('rosa', (.74, .42, .70), .35)
    CARNE = mat('rosato', (.80, .58, .54), .35)
    VIOLA = mat('viola', (.30, .07, .45), .35)
    VERDE = mat('verde', (.05, .45, .03), .35)
    ACQUA = mat('acqua', (.04, .55, .30), .35)
    CINTURA = mat('cintura', (.50, .020, .012), .75)
    SPECCHIO = mat('specchio', (.75, .78, .80), .04, 1)
    BUIO = mat('schermo', (.003, .004, .006), .12, 0, .6)
    RIQUADRO = mat('schermo_riquadro', (.016, .022, .034), .3, acceso=.6)
    TASTO = mat('tasto', (.055, .050, .062), .5, acceso=.35)
    TARGA = mat('targa', (.022, .024, .034), .5)
    L = {k: mat('luce_' + k, c, .4, acceso=f) for k, c, f in (('bianca', (.85, .88, .90), 1.1), ('verde', (.03, .80, .12), 1.3), ('gialla', (.95, .62, .02), 1.2), ('viola', (.50, .10, .85), 1.5),
                                                              ('azzurra', (.10, .50, .95), 1.3), ('rossa', (.90, .02, .015), 1.3), ('spenta', (.20, .22, .26), .5))}
    TRAMA = {FIBRA: ('gt-carbonio.png', .020), TESSUTO: ('cadillac-tessuto.png', .024), SABBIA: ('cadillac-aramide.png', .030)}
    for m, (n, _) in TRAMA.items():
        nodi = m.node_tree
        t = next((x for x in nodi.nodes if x.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.abspath(os.path.join(M['QUI'], 'textures', n)), check_existing=True)
        nodi.links.new(t.outputs['Color'], next(x for x in nodi.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

    def trama(me, lato):  # il disegno si stende su ogni faccia secondo il verso in cui guarda
        uv = me.uv_layers.get('trama') or me.uv_layers.new(name='trama')
        V = np.array([v.co[:] for v in me.vertices])
        F = np.array([p.normal[:] for p in me.polygons])
        k = np.repeat(np.abs(F).argmax(1), np.array([p.loop_total for p in me.polygons]))
        p = V[np.array([q.vertex_index for q in me.loops])]
        a, b = np.array((1, 0, 0))[k], np.array((2, 2, 1))[k]
        i = np.arange(len(p))
        uv.data.foreach_set('uv', (np.stack([p[i, a], p[i, b]], 1) / lato).astype('f4').ravel())

    def oggetto(nome, V, F, m, N=None, gradi=38):
        me = bpy.data.meshes.new('cadillac_int_' + nome)
        me.from_pydata(np.asarray(V).tolist(), [], [tuple(f) for f in (F.tolist() if hasattr(F, 'tolist') else F)])
        if N is None:
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me)
            bm.free()
        me.shade_smooth()
        if N is None:
            me.set_sharp_from_angle(angle=math.radians(gradi))
        else:
            me.normals_split_custom_set(np.asarray(N).reshape(-1, 3).tolist())
        me.materials.append(m)
        if m in TRAMA:
            trama(me, TRAMA[m][1])
        o = bpy.data.objects.new(me.name, me)
        o.location.x = M['ACCANTO']
        raccolta.objects.link(o)
        return o

    # --- forme misurate
    MAT = dict(guscio=FIBRA, fibraA=FIBRA, fibraB=FIBRA, volante=FIBRA, sedile=TESSUTO, plancia=TESSUTO, sabbia=SABBIA, manopole=NERO, pulsantiera=SCURO, fianco=MEDIO, tubi=GOMMA, bianco=BIANCO, specchio=SPECCHIO,
               pedali=FERRO, dett_dx=SCURO, dett_cen=MEDIO, dett_sx=SCURO, dett_su=SCURO, dett_vari=NERO, dett_fini=SCURO, condotti=SCURO, schermi=BUIO)
    with open(os.path.join(M['QUI'], 'cadillac_interni.json'), encoding='utf-8') as f:
        J = json.load(f)
    ALB = {}
    for nome, g in J['pezzi'].items():
        ln, C = M['apri'](g, J['unita'])
        v, f, a, _ = M['superficie'](nome, ln, C, None, (), g['scala'], True)
        v = dritto(v - [.5, 0, 0])
        if nome in ('sedile', 'plancia', 'guscio', 'pulsantiera'):
            ALB[nome] = BVHTree.FromPolygons(v.tolist(), f.tolist())
        oggetto('volante_' + nome if nome in ('volante', 'manopole') else nome, v, f, MAT[nome], a)
    SED = ALB['sedile']

    # --- pezzi nostri
    PEZZI, SCRITTE, lettere = {}, {}, {}

    def metti(nome, m, *pezzi):
        PEZZI.setdefault((nome, m.name), (m, []))[1].extend(pezzi)

    for P, r in J['cavi']:
        metti('cavi', GOMMA if r > .0055 else NERO, tubo(dritto(P), r, 10 if r < .004 else 14))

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

    def casella(u0, v0, u1, v1, T, h, nome):
        metti(nome, RIQUADRO, estruso(T, rotondo(u0, v0, u1, v1, .0009, 2), h - .0002, h + .0001, 0))

    def dati(t, u, v, alto, c='bianca', come='m', T=None, h=0, nome='', largo=None):
        scritta(nome, L[c], T, t, u, v, alto, h + .0003, largo, come)

    def targa(T, u, v, a, b, h=0, bordo=GIALLO):  # targhetta scura col bordo colorato, larga a e alta b
        metti('targhe', bordo, estruso(T, rotondo(u - a / 2, v - b / 2, u + a / 2, v + b / 2, .0020, 3), h + .0001, h + .0004, 0))
        metti('targhe', TARGA, estruso(T, rotondo(u - a / 2 + .0007, v - b / 2 + .0007, u + a / 2 - .0007, v + b / 2 - .0007, .0015, 3), h + .0002, h + .0006, 0))

    # --- VOLANTE: luci, schermo, anelli dei tasti e dei pomelli. Piano dello schermo, al centro del volante
    V = Piano((XP, -.6828, .6832))
    dove = lambda x, z: (XP - x, z - .6832)  # noqa: E731
    luce = lambda m, x, z: metti('volante_luci', m, tornito(V, *dove(x, z), [(.0021, .0010), (.0021, .0021), (.0013, .0026)], 14))  # noqa: E731
    for k, (x, z) in enumerate(((.1172, .7295), (.1282, .7316), (.1392, .7332), (.1503, .7341), (.1614, .7347))):
        for x1 in (x, 2 * XP - x):
            luce(L[('verde', 'verde', 'gialla', 'gialla', 'rossa')[k]], x1, z)
    for x, z in ((.0946, .7230), (.1016, .7251), (.1017, .7180), (.2324, .7180), (.2394, .7230), (.2325, .7251)):
        luce(L['bianca'], x, z)
    metti('volante_vetro', BUIO, estruso(V, rotondo(-.0555, -.0330, .0555, .0330, .0015), -.0002, .0006, 0))
    D = Ridotto(V(0, .0005), 0, 0, 1.0)
    kw = {'T': D, 'h': .0008, 'nome': 'volante_schermo'}
    dati('5', 0, .0140, .0230, **kw)
    dati('287', 0, -.0080, .0072, 'azzurra', **kw)
    dati('km/h', 0, -.0150, .0024, 'spenta', **kw)
    for u0, v0, t, q, c in ((-.0525, .0160, 'LAST', '3:27.902', 'bianca'), (-.0525, .0010, 'B LAST', '3:26.418', 'viola'), (-.0525, -.0140, 'F LEVEL', '41.6 L', 'gialla'), (.0165, .0160, 'DELTA', '-0.186', 'verde'),
                            (.0165, .0010, 'STINT', 'LAP 7', 'bianca'), (.0165, -.0140, 'SOC', '82 %', 'verde')):
        casella(u0, v0, u0 + .0360, v0 + .0135, D, .0008, 'volante_schermo_riquadri')
        dati(t, u0 + .0016, v0 + .0113, .0018, 'spenta', 's', **kw)
        dati(q, u0 + .0180, v0 + .0049, .0052, c, largo=.032, **kw)
    for k, (t, q, c) in enumerate((('TC S', '4', 'azzurra'), ('TC L', '3', 'azzurra'), ('MODE', '2', 'gialla'), ('BBAL', '51.8', 'bianca'), ('FARB', '5', 'bianca'), ('RARB', '3', 'bianca'))):
        u0 = -.0525 + .01765 * k
        casella(u0, -.0320, u0 + .0162, -.0195, D, .0008, 'volante_schermo_riquadri')
        dati(t, u0 + .0081, -.0216, .0017, 'spenta', **kw)
        dati(q, u0 + .0081, -.0270, .0045, c, **kw)
    for x, z, t, m in ((.2685, .7196, '-1', ROSA), (.2506, .7091, 'OT', ROSA), (.2356, .6946, 'PIT', VERDE), (.2337, .6738, 'RAD', BLU), (.2336, .6529, 'FCY', CARNE), (.2354, .6321, 'N', VERDE),
                       (.0655, .7196, '+1', ROSA), (.0834, .7091, 'PG', ROSA), (.0984, .6946, 'LT', GIALLO), (.1004, .6738, 'OK', INDACO), (.1004, .6529, 'DRK', CIELO), (.0987, .6321, 'R', ROSSO)):
        u, v = dove(x, z)
        metti('volante_ghiere', m, anello(V, u, v, .0044, .0064, .0066, .0101, 36))
        scritta('volante_nomi', BIANCO, V, t, u, v, .0032, .0101, .0070)
    for x, y, z, n in ((.0514, -.6710, .6950, (.24, .87, .43)), (.2826, -.6710, .6950, (-.24, .87, .43)), (.0730, -.6754, .6446, (.75, .66, -.07)), (.2610, -.6754, .6446, (-.75, .66, -.07))):
        T = Piano((x, y, z), math.degrees(math.atan2(n[0], n[1])), math.degrees(math.asin(n[2])))
        metti('volante_ghiere', GIALLO, anello(T, 0, 0, .0034, .0043, -.0004, .0008, 30))
    for x, z, t, m, a, (du, dv) in ((.1279, .6200, 'MULTI', ACQUA, 180, (.0069, -.0078)), (.1494, .5963, 'DEPLOY', BLU, 0, (.0072, .0073)), (.2062, .6200, 'OPTION', GIALLO, 0, (-.0067, -.0080)), (.1846, .5963, 'STRAT', ROSSO, 180, (.0073, -.0072))):
        u, v = dove(x, z)
        metti('volante_selettori', m, anello(V, u, v, .0108, .0160, .0022, .0026, 20, a - 42, a + 42))
        for k, c in enumerate(t):  # le lettere seguono l'arco
            g = a + (len(t) - 1) * 6.2 - k * 12.4
            scritta('volante_nomi', NERO, V, c, u + .0134 * math.cos(math.radians(g)), v + .0134 * math.sin(math.radians(g)), .0030, .0027, gira=g - 90)
        metti('volante_selettori', m, estruso(V, [(u + du + p, v + dv + q) for p, q in ((.0028, 0), (0, .0028), (-.0028, 0), (0, -.0028))], .0022, .0026, 0))

    # --- PANNELLO al centro: piano della faccia, misurato sulle targhette
    Q = Piano((-.1200, -.7665, .6000), 17.76)
    colonne = (-.0513, -.0266, -.0020, .0227, .0473)
    targa(Q, -.0008, .0684, .1170, .0115)
    for k, u in enumerate(colonne):
        scritta('pannello_nomi', GIALLO, Q, str(k + 1), u, .0684, .0068, .0007)
    targa(Q, -.0751, .0306, .0105, .0385)
    for t, v in (('Q', .0440), ('R', .0172)):
        scritta('pannello_nomi', GIALLO, Q, t, -.0751, v, .0068, .0007)
    for v, riga in ((.0435, ('LIGHTS', 'RAIN', 'FAN', 'G/BOX', 'PUMP')), (.0186, ('R', 'WIPER', 'FOG', 'WET', 'LIFT'))):
        for u, t in zip(colonne, riga):
            metti('pannello_tasti', TASTO, estruso(Q, rotondo(u - .0086, v - .0086, u + .0086, v + .0086, .0018, 3), .0030, .0036, 0))
            metti('pannello_tasti', L['spenta'], *[estruso(Q, r, .0034, .0039, 0) for r in (rotondo(u - .0086, v + .0079, u + .0086, v + .0086, .0003, 1), rotondo(u - .0086, v - .0086, u + .0086, v - .0079, .0003, 1),
                                                                                         rotondo(u - .0086, v - .0079, u - .0079, v + .0079, .0003, 1), rotondo(u + .0079, v - .0079, u + .0086, v + .0079, .0003, 1))])
            scritta('pannello_nomi', L['bianca'], Q, t, u, v, .0090 if len(t) == 1 else .0044, .0038, .0142)
    targa(Q, .0016, -.0002, .0840, .0125, .0002, MEDIO)
    scritta('pannello_nomi', BIANCO, Q, 'BINOTTO', .0016, -.0002, .0066, .0010, .070)
    targa(Q, -.0242, -.0419, .1120, .0440)
    for t, u, v, come in (('ECU', -.0768, -.0330, 's'), ('A', -.0768, -.0384, 's'), ('CONFIRM', -.0790, -.0572, 's'), ('ENG', -.0408, -.0330, 's'), ('FUNC', -.0408, -.0384, 's'), ('PDM', -.0220, -.0545, 's'), ('FUNC', -.0220, -.0600, 's'),
                          ('ECU', -.0020, -.0330, 's'), ('B', -.0020, -.0384, 's')):
        scritta('pannello_nomi', GIALLO, Q, t, u, v, .0036, .0007, come=come)
    for x, y, m in ((-.0683, -.7830, ARANCIO), (-.1040, -.7714, VIOLA)):
        u = (x + .12) * -math.cos(math.radians(17.76)) + (y + .7665) * math.sin(math.radians(17.76))
        metti('pannello_ghiere', m, anello(Q, u, -.0334, .0098, .0134, .0005, .0012, 48))
        for k in range(12):
            a = math.radians(90 - 30 * k)
            scritta('pannello_nomi', BIANCO, Q, str(k or 12), u + .0116 * math.cos(a), -.0334 + .0116 * math.sin(a), .0021, .0013)
    metti('pannello_ghiere', GIALLO, anello(Q, .0555, -.0424, .0188, .0206, .0003, .0007, 30, 20, 172), estruso(Q, [(.0355 + a, -.0404 + b) for a, b in ((-.0032, .0030), (.0034, .0030), (.0002, -.0030))], .0003, .0007, 0))
    metti('pannello_pomello', BIANCO, estruso(Q, rotondo(.0547, -.0424, .0563, -.0300, .0004, 2), .0128, .0133, 0))
    scritta('pannello_nomi', BIANCO, Q, 'BRK', .0555, -.0468, .0042, .0132, .016)
    metti('targhe', BIANCO, tornito(Q, .0818, .0364, [(.0110, .0001), (.0110, .0005)], 40))
    metti('targhe', ROSSO, anello(Q, .0818, .0364, .0092, .0108, .0004, .0008, 40))
    scritta('pannello_nomi', ROSSO, Q, 'E', .0818, .0364, .0098, .0008)
    targa(Q, .0820, -.0014, .0210, .0370)
    for t, v in (('P2', .0105), ('P1', -.0014), ('P0', -.0133)):
        scritta('pannello_nomi', GIALLO, Q, t, .0820, v, .0066, .0007)
    metti('targhe', ROSSO, anello(Q, .1133, .0360, .0147, .0172, .0002, .0008, 44), estruso(Q, rotondo(.1000, .0500, .1266, .0620, .0015, 3), .0001, .0006, 0))
    scritta('pannello_nomi', BIANCO, Q, 'FIRE', .1133, .0566, .0060, .0008)
    for k, m in ((1, BIANCO), (.78, BLU)):
        metti('targhe', m, estruso(Q, [(.1419 + a * k, -.0010 + b * k) for a, b in ((-.0129, .0110), (.0129, .0110), (0, -.0137))], .0001, .0004 if k == 1 else .0006, 0))
    metti('targhe', ROSSO, estruso(Q, [(.1419 + a, -.0010 + b) for a, b in ((-.0020, .0080), (.0015, .0080), (.0005, .0030), (.0030, .0030), (-.0004, -.0070), (.0002, .0008), (-.0026, .0008))], .0005, .0008, 0))
    targa(Q, .1410, -.0421, .0215, .0170)
    for t, v in (('PDM', -.0382), ('RESET', -.0458)):
        scritta('pannello_nomi', GIALLO, Q, t, .1410, v, .0038, .0007, .0175)
    W = Piano((-.3000, -.7215, .6105))  # parte destra del pannello, dritta
    targa(W, 0, 0, .0660, .0360)
    for v, riga in ((.0125, ('ECP-R', 'ESS', 'CLUTCH')), (-.0125, ('ECP-L', 'MGU', 'EBS'))):
        for u, t in zip((-.0215, 0, .0215), riga):
            scritta('pannello_nomi', GIALLO, W, t, u, v, .0034, .0007, .0185)
    for v, h in ((.0260, .0152), (-.0260, .0142)):
        for u, t in zip((-.0211, 0, .0211), ('40', '30', '40')):
            metti('pannello_interruttori', BIANCO, tornito(W, u, v, [(.0048, h - .0006), (.0048, h + .0004)], 28))
            scritta('pannello_nomi', NERO, W, t, u, v, .0042, h + .0006, .0070)

    # --- schermi sul cruscotto: davanti al pilota la gara, a destra la macchina
    def verso(c, n):
        return c, math.degrees(math.atan2(n[0], n[1])), math.degrees(math.asin(n[2]))
    A = Piano(*verso((.1705, -1.0145, .7265), (0, .675, .738)))
    metti('gara_vetro', BUIO, estruso(A, rotondo(-.0940, -.0210, .0940, .0210, .002, 3), .0004, .0012, 0))
    kw = {'T': A, 'h': .0013, 'nome': 'gara_dati'}
    for u0, u1, t, q, c in ((-.0920, -.0560, 'POS', 'P2', 'gialla'), (-.0540, .0010, 'AHEAD', '+3.412', 'bianca'), (.0030, .0580, 'BEHIND', '-1.805', 'rossa'), (.0600, .0920, 'LAP', '7', 'azzurra')):
        casella(u0, -.0190, u1, .0190, A, .0012, 'gara_riquadri')
        dati(t, (u0 + u1) / 2, .0135, .0042, 'spenta', **kw)
        dati(q, (u0 + u1) / 2, -.0040, .0165, c, largo=u1 - u0 - .005, **kw)
    B = Piano(*verso((-.1148, -.8507, .7294), (.121, .899, .421)))
    metti('auto_vetro', BUIO, estruso(B, rotondo(-.0860, -.0210, .0860, .0210, .002, 3), .0008, .0016, 0))
    kw = {'T': B, 'h': .0017, 'nome': 'auto_dati'}
    for k, (t, a, b, c) in enumerate((('TYRE F', '92', '94', 'verde'), ('TYRE R', '97', '99', 'gialla'), ('BRAKE F', '486', '491', 'bianca'), ('BRAKE R', '402', '398', 'bianca'), ('OIL  H2O', '104', '91', 'azzurra'))):
        u0 = -.0845 + .0339 * k
        casella(u0, -.0195, u0 + .0325, .0195, B, .0016, 'auto_riquadri')
        dati(t, u0 + .01625, .0148, .0036, 'spenta', largo=.028, **kw)
        dati(a, u0 + .01625, .0035, .0092, c, **kw)
        dati(b, u0 + .01625, -.0115, .0092, c, **kw)

    # --- radar posteriore nella cassa a destra
    R = Piano(*verso((-.2708, -.7016, .7535), (.964, .247, -.098)))
    metti('radar_vetro', BUIO, estruso(R, rotondo(-.0450, -.0245, .0450, .0245, .002, 3), .0008, .0016, 0))
    metti('radar_righe', L['spenta'], *[estruso(R, [(a - .0004, -.023), (a + .0004, -.023), (b + .0003, .015), (b - .0003, .015)], .0016, .0019, 0) for a, b in ((-.036, -.013), (-.013, -.005), (.013, .005), (.036, .013))])
    for u, v, k, m in ((0, -.013, 1, 'rossa'), (-.016, .001, .7, 'gialla'), (.008, .011, .45, 'verde')):
        metti('radar_auto', L[m], estruso(R, [(u + a * k, v + b * k) for a, b in ((-.0060, .0050), (0, -.0010), (.0060, .0050), (.0060, .0010), (0, -.0060), (-.0060, .0010))][::-1], .0017, .0021, 0))
    dati('0.8 s', .042, -.018, .0062, 'rossa', 'd', T=R, h=.0017, nome='radar_dati')
    dati('REAR RADAR', -.042, .0205, .0034, 'spenta', 's', T=R, h=.0017, nome='radar_dati')

    # --- strumento dei tempi, dritto verso gli occhi del pilota
    terra = max((q[0].z for q in (ALB[n].ray_cast(Vector((*TEMPI, .80)), Vector((0, 0, -1))) for n in ('plancia', 'guscio', 'pulsantiera')) if q[0]), default=.69)
    p = Vector((*TEMPI, terra + .046))
    d = OCCHI - p
    Q = Ridotto(p, math.degrees(math.atan2(d.x, d.y)), math.degrees(math.atan2(d.z, math.hypot(d.x, d.y))), .60)
    metti('tempi_cassa', NERO, estruso(Q, rotondo(-.0790, -.0500, .0790, .0500, .005), -.026, 0, .002))
    metti('tempi_piede', SCURO, tubo([Q(0, -.030, -.018), (p.x, p.y - .020, terra + .004)], .006, 14, morbido=False), tornito(lambda a, b, h: (p.x + a, p.y - .020 + b, h), 0, 0, [(.019, terra - .004), (.019, terra + .003), (.008, terra + .007)], 28))
    metti('tempi_vetro', BUIO, estruso(Q, rotondo(-.0700, -.0420, .0700, .0420, .002, 3), -.001, .0008, 0))
    metti('tempi_viti', FERRO, *[tornito(Q, x, y, [(.0030, 0), (.0030, .0016), (.0020, .0021)], 14) for x in (-.0745, .0745) for y in (-.0250, .0250)])
    kw = {'T': Q, 'h': .0010, 'nome': 'tempi_dati'}
    metti('tempi_riquadri', L['azzurra'], estruso(Q, rotondo(-.0690, .0310, .0690, .0410, .0008, 1), .0008, .0010, 0))
    scritta('tempi_dati', NERO, Q, 'RACELOGIC', -.0660, .0360, .0055, .0013, come='s')
    scritta('tempi_dati', NERO, Q, 'GPS   REC', .0660, .0360, .0038, .0013, come='d')
    dati('LAP TIME', -.0660, .0255, .0030, 'spenta', 's', **kw)
    dati('1:48.63', -.0250, .0125, .0150, largo=.080, **kw)
    metti('tempi_riquadri', L['verde'], estruso(Q, rotondo(.0230, .0045, .0680, .0220, .0015, 2), .0008, .0010, 0))
    scritta('tempi_dati', NERO, Q, '-0.18', .0455, .0132, .0100, .0013, .038)
    dati('DELTA', .0455, .0262, .0030, 'spenta', **kw)
    for u, t, q, k in ((-.0690, 'LAST', '3:27.90', 'bianca'), (-.0225, 'BEST', '3:26.41', 'viola'), (.0240, 'KM/H', '287', 'azzurra')):
        casella(u, -.0195, u + .0450, .0000, Q, .0010, 'tempi_riquadri')
        dati(t, u + .0225, -.0035, .0027, 'spenta', **kw)
        dati(q, u + .0225, -.0125, .0074, k, largo=.040, **kw)
    for k, (t, q) in enumerate((('SECTOR 1', 'verde'), ('SECTOR 2', 'viola'), ('SECTOR 3', 'gialla'), ('LAP 7', 'bianca'))):
        u = -.0690 + .0348 * k
        metti('tempi_riquadri', L[q], estruso(Q, rotondo(u, -.0400, u + .0336, -.0240, .0012, 2), .0008, .0010, 0))
        metti('tempi_vetro', BUIO, estruso(Q, rotondo(u + .0007, -.0393, u + .0329, -.0247, .0008, 2), .0009, .0011, 0))
        dati(t, u + .0168, -.0320, .0040, q, T=Q, h=.0012, nome='tempi_dati', largo=.028)

    # --- CINTURE a sei punti, appoggiate al sedile misurato
    PERNO = Vector((0, -.25, .55))

    def sul_sedile(gradi, x=0., su=.012):  # 0 in basso, 90 dritto dietro
        a = math.radians(gradi)
        d = Vector((0, math.sin(a), -math.cos(a)))
        h = SED.ray_cast(Vector((XP + x, PERNO.y, PERNO.z)), d)
        q = h[0] if h[0] else Vector((XP + x, *(PERNO + d * .25)[1:]))
        return tuple(q - d * su)
    a = math.radians(2)
    F_ = Piano(sul_sedile(2, 0, .050), 0, math.degrees(math.atan2(math.cos(a), -math.sin(a))))
    metti('cinture_fibbia', NERO, tornito(F_, 0, 0, [(.032, -.008), (.034, -.004), (.034, .005), (.031, .008)], 40))
    metti('cinture_fibbia', CHIARO, anello(F_, 0, 0, .0215, .0255, .0075, .0092, 36), tornito(F_, 0, 0, [(.0165, .007), (.0165, .0115), (.0140, .0130)], 36))
    for s in (1, -1):
        spalla = [sul_sedile(88, s * .078, -.004), sul_sedile(86, s * .078, .005)] + [sul_sedile(g, s * x, .010) for g, x in ((80, .077), (72, .075), (64, .072), (56, .068), (48, .063), (40, .056), (32, .048), (24, .039))] + [F_(-s * .022, .020, .002)]
        metti('cinture', CINTURA, nastro(spalla, (1, 0, 0), .050, .0022))
        alto = [Vector(sul_sedile(g, s * .078, 0)) for g in (84, 91)]  # feritoia nello schienale
        asse = (alto[1] - alto[0]).normalized()
        N_ = Piano(tuple((alto[0] + alto[1]) / 2), 0, math.degrees(math.atan2(asse.y, -asse.z)) + 90)
        metti('cinture_feritoie', NERO, estruso(N_, rotondo(-.032, -.011, .032, .011, .006), -.003, .0016, .0006))
        p = Vector(sul_sedile(60, s * .070, .014))
        metti('cinture_regoli', FERRO, tubo([p + Vector((-.031, 0, 0)), p + Vector((.031, 0, 0))], .0060, 14, morbido=False))
        metti('cinture', CINTURA, nastro([F_(-s * .016, -.024, .002), sul_sedile(-12, s * .030, .030), sul_sedile(-22, s * .036, .016), sul_sedile(-30, s * .040, .004)], (1, 0, 0), .042, .0022))
        # i fianchi scendono lungo il sedile e ci entrano: il punto d'arrivo si cerca sul sedile
        c = F_(0, 0)
        h = SED.ray_cast(Vector((XP, c[1] + .050, c[2] + .030)), Vector((s, .05, 0)))[0]
        fine = h if h else Vector((XP + s * .15, c[1] + .06, c[2]))
        metti('cinture', CINTURA, nastro([F_(-s * .026, 0, .002), (XP + s * .058, c[1] + .010, c[2] + .004), (XP + s * .092, c[1] + .030, c[2] + .016), tuple(fine + Vector((s * .004, 0, 0)))], (0, .9, -.3), .046, .0022))

    # --- borraccia dietro: una targhetta nostra
    T = Piano((-.2575, -.0222, .6321), 170)
    metti('targhe', BIANCO, estruso(T, rotondo(-.0140, -.0700, .0140, .0700, .002, 3), .0004, .0008, 0))
    scritta('pannello_nomi', BLU, T, 'DRINK', 0, 0, .0120, .0009, gira=90)

    def unisci(P):
        VV, FF, k = [], [], 0
        for v, f in P:
            VV.append(np.asarray(v, float))
            FF += [tuple(i + k for i in q) for q in f]
            k += len(v)
        return np.vstack(VV), FF
    for (nome, _), (m, pezzi) in PEZZI.items():
        oggetto(nome, *unisci(pezzi), m)
    for (nome, _), (m, pezzi) in SCRITTE.items():
        oggetto('scritte_' + nome, *unisci(pezzi), m).visible_shadow = False
