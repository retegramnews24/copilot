# Binotto GT, Genesis GMR-001: interni. Lo usa genesis_build.py: costruisci(). Guida a sinistra (x > 0), un posto solo, niente pilota.
# Le forme (guscio, sedile, volante, pannello, pedali, poggiatesta) sono misurate sulla guida: genesis_interni.json.
# Fibra, tessuto, scritte, schermi, strumento dei tempi, radar e cinture sono nostri; nessun marchio.
import json
import math
import os

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from toyota_interni import Ridotto
from valkyrie_interni import Piano, anello, estruso, nastro, rotondo, tornito, tubo

XP = .1688  # mezzeria del pilota
OCCHI = Vector((XP, -.10, .83))
TERRA = .620  # ripiano sotto al parabrezza
TEMPI = (XP, -.740, .703)  # strumento dei tempi
# spie del pannello: posto, altezza, raggio, colore
SPIE = ((-.0846, .0222, -.0059, .0042, 'spia_rossa'), (-.0846, -.0013, -.0059, .0042, 'spia_rossa'), (-.0846, -.0249, -.0059, .0042, 'gialla'), (-.0846, -.0485, -.0059, .0042, 'gialla'),
        (.0720, .0206, -.0059, .0042, 'gialla'), (.0724, -.0318, -.0058, .0042, 'gialla'), (.0866, -.0053, .0004, .0068, 'verde'))


def costruisci(M):
    bpy, bmesh, materiale, raccolta = M['bpy'], M['bmesh'], M['materiale'], M['raccolta']
    mat = lambda n, *a, **k: materiale('genesis_dentro_' + n, *a, **k)  # noqa: E731
    FIBRA = mat('fibra', (.045, .047, .052), .38, 0, .25)
    TESSUTO = mat('tessuto', (.58, .42, .16), .9)
    GRIGIO = mat('rivestimento', (.115, .115, .120), .85)
    NERO = mat('nero', (.013, .013, .014), .55)
    SCURO = mat('plastica', (.032, .032, .035), .5)
    MEDIO = mat('grigio', (.065, .065, .070), .5)
    FERRO = mat('ferro', (.20, .20, .205), .38, .8)
    CHIARO = mat('alluminio', (.62, .62, .61), .34, .9)
    OTTONE = mat('ottone', (.42, .32, .15), .35, .8)
    TUBO = mat('condotto', (.150, .122, .098), .6)
    BIANCO = mat('bianco', (.80, .80, .78), .5)
    ROSSO = mat('rosso', (.72, .012, .010), .32, .1)
    BLU = mat('blu', (.010, .20, .62), .32, .2)
    ARANCIO = mat('arancio', (.85, .25, .008), .35)
    GIALLO = mat('giallo', (.85, .58, .01), .4)
    VIOLA = mat('viola', (.36, .02, .42), .35)
    VERDE = mat('verde', (.02, .42, .12), .35)
    CINTURA = mat('cintura', (.50, .030, .010), .75)
    SPECCHIO = mat('specchio', (.75, .78, .80), .04, 1)
    BUIO = mat('schermo', (.003, .004, .006), .12, 0, .6)
    RIQUADRO = mat('schermo_riquadro', (.016, .022, .034), .3, acceso=.6)
    L = {k: mat('luce_' + k, c, .4, acceso=f) for k, c, f in (('bianca', (.85, .88, .90), 1.1), ('verde', (.03, .80, .12), 1.3), ('gialla', (.95, .62, .02), 1.2), ('viola', (.50, .10, .85), 1.5),
                                                              ('azzurra', (.10, .50, .95), 1.3), ('spia_rossa', (.90, .02, .015), 1.3), ('spenta', (.20, .22, .26), .5))}
    for m, n in ((FIBRA, 'gt-carbonio.png'), (TESSUTO, 'genesis-tessuto.png')):
        nodi = m.node_tree
        t = next((x for x in nodi.nodes if x.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.abspath(os.path.join(M['QUI'], 'textures', n)), check_existing=True)
        nodi.links.new(t.outputs['Color'], next(x for x in nodi.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

    def trama(me, lato):  # il disegno si stende su ogni faccia secondo il verso in cui guarda
        uv = me.uv_layers.get('trama') or me.uv_layers.new(name='trama')
        V = np.array([v.co[:] for v in me.vertices])
        F = np.array([p.normal[:] for p in me.polygons])
        inizio = np.array([p.loop_total for p in me.polygons])
        k = np.repeat(np.abs(F).argmax(1), inizio)
        p = V[np.array([q.vertex_index for q in me.loops])]
        a, b = np.array((1, 0, 0))[k], np.array((2, 2, 1))[k]
        i = np.arange(len(p))
        uv.data.foreach_set('uv', (np.stack([p[i, a], p[i, b]], 1) / lato).astype('f4').ravel())

    def oggetto(nome, V, F, m, N=None, gradi=38):
        me = bpy.data.meshes.new('genesis_int_' + nome)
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
        if m in (FIBRA, TESSUTO):
            trama(me, .030 if m is FIBRA else .036)
        o = bpy.data.objects.new(me.name, me)
        o.location.x = M['ACCANTO']
        raccolta.objects.link(o)
        return o

    # --- forme misurate
    MAT = dict(fibraA=FIBRA, fibraB=FIBRA, guscio=FIBRA, sedile=FIBRA, grigio=GRIGIO, testa=TESSUTO, specchio=SPECCHIO, scuro1=SCURO, scuro2=SCURO, nero1=NERO, nero2=NERO, grigio2=MEDIO, ferro1=FERRO, ferro2=FERRO,
               chiaro=CHIARO, rosso=ROSSO, blu=BLU, ottone=OTTONE, tubo=TUBO, pulsantiera=SCURO, colonna=NERO, volante=SCURO, palette=MEDIO, pom=NERO, oro=GIALLO, rot1=VIOLA, rot2=VERDE, rot3=BIANCO, rot4=BIANCO, rot5=ARANCIO, rot6=ARANCIO,
               giallo=GIALLO, verde=VERDE)
    with open(os.path.join(M['QUI'], 'genesis_interni.json'), encoding='utf-8') as f:
        J = json.load(f)
    SED = None
    for nome, g in J['pezzi'].items():
        ln, C = M['apri'](g, J['unita'])
        v, f, a, _ = M['superficie'](nome, ln, C, None, (), g['scala'], True)
        v = v - [.5, 0, 0]
        if nome == 'sedile':
            SED = BVHTree.FromPolygons(v.tolist(), f.tolist())
        volante = nome in ('volante', 'palette', 'pom', 'oro') or nome[:3] == 'rot'
        oggetto(('volante_' if volante else '') + nome, v, f, MAT[nome], a)

    # --- pezzi nostri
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

    def casella(u0, v0, u1, v1, T, h, nome):
        metti(nome, RIQUADRO, estruso(T, rotondo(u0, v0, u1, v1, .0009, 2), h - .0002, h + .0001, 0))

    def dati(t, u, v, alto, c='bianca', come='m', T=None, h=0, nome='', largo=None):
        scritta(nome, L[c], T, t, u, v, alto, h + .0003, largo, come)

    # --- VOLANTE: luci, schermo, nomi dei tasti e dei pomelli
    V = Piano((XP, -.5255, .5949))
    giri = ((.1194, .6387), (.1304, .6406), (.1414, .6422), (.1524, .6432), (.1634, .6438), (.1743, .6438), (.1852, .6432), (.1964, .6422), (.2072, .6406), (.2183, .6387))
    for i, (x, z) in enumerate(giri[::-1]):  # dai lati verso il centro: verdi, gialle, rosse
        c = ('verde', 'verde', 'gialla', 'gialla', 'spia_rossa')[min(i, 9 - i)]
        metti('volante_luci', L[c], tornito(V, XP - x, z - .5949, [(.0021, -.0002), (.0021, .0009), (.0013, .0014)], 14))
    for x, z, c in ((.0968, .6322, 'azzurra'), (.1038, .6272, 'spia_rossa'), (.1038, .6343, 'gialla'), (.2338, .6272, 'spia_rossa'), (.2338, .6343, 'gialla'), (.2408, .6322, 'azzurra')):
        metti('volante_luci', L[c], tornito(V, XP - x, z - .5949, [(.0021, -.0002), (.0021, .0009), (.0013, .0014)], 14))
    metti('volante_vetro', BUIO, estruso(V, rotondo(-.0495, -.0300, .0495, .0300, .0015), -.0002, .0006, 0))
    D = Ridotto(V(0, .0012), 0, 0, .90)
    kw = {'T': D, 'h': .0008, 'nome': 'volante_schermo'}
    dati('6', 0, .0140, .0230, **kw)
    dati('294', 0, -.0080, .0072, 'azzurra', **kw)
    dati('km/h', 0, -.0150, .0024, 'spenta', **kw)
    for u0, v0, t, q, c in ((-.0525, .0160, 'LAP', '3:27.902', 'bianca'), (-.0525, .0010, 'BEST', '3:26.418', 'viola'), (-.0525, -.0140, 'FUEL', '38.4 L', 'gialla'), (.0165, .0160, 'DELTA', '-0.186', 'verde'),
                            (.0165, .0010, 'STINT', 'LAP 7', 'bianca'), (.0165, -.0140, 'HYBRID', '82 %', 'verde')):
        casella(u0, v0, u0 + .0360, v0 + .0135, D, .0008, 'volante_schermo_riquadri')
        dati(t, u0 + .0016, v0 + .0113, .0018, 'spenta', 's', **kw)
        dati(q, u0 + .0180, v0 + .0049, .0052, c, largo=.032, **kw)
    for k, (t, q, c) in enumerate((('TC1', '4', 'azzurra'), ('TC2', '3', 'azzurra'), ('MAP', '2', 'gialla'), ('BRK', '51.8', 'bianca'), ('H2O', '94', 'bianca'), ('TYRE', '1.82', 'bianca'))):
        u0 = -.0525 + .01765 * k
        casella(u0, -.0320, u0 + .0162, -.0195, D, .0008, 'volante_schermo_riquadri')
        dati(t, u0 + .0081, -.0216, .0017, 'spenta', **kw)
        dati(q, u0 + .0081, -.0270, .0045, c, **kw)
    sinistra = (('PIT', ARANCIO), ('FCY', GIALLO), ('KILL', BIANCO), ('N', ROSSO), ('RAD', BLU), ('-1', VIOLA))
    destra = (('PAGE', ARANCIO), ('LIGHT', GIALLO), ('WIP', BIANCO), ('OK', GIALLO), ('DRINK', BIANCO), ('+1', VIOLA))
    for s, nomi in ((-1, sinistra), (1, destra)):
        for (t, m), (u, z) in zip(nomi, ((.1010, .6306), (.0829, .6203), (.0684, .6056), (.0662, .5850), (.0660, .5643), (.0681, .5436))):
            metti('volante_ghiere', m, anello(V, s * u, z - .5949, .0052, .0066, .0084, .0093, 36))
            scritta('volante_nomi', BIANCO, V, t, s * u, z - .5949, .0030, .0094, .0088)
    for x, z, t, m, gira, zt, xt in ((.2076, .5312, 'TC', ROSSO, -35, .5126, .2110), (.1863, .5070, 'MAP', BIANCO, -15, .4955, .2066), (.1513, .5070, 'BRK', GIALLO, 20, .4954, .1310), (.1298, .5310, 'DIFF', BLU, 40, .5123, .1266)):
        u, v = XP - x, z - .5949
        su = .0019 if t == 'TC' else 0  # questo pomello ha un dischetto sotto
        metti('volante_selettori', m, anello(V, u, v, .0112, .0128, su - .0004, su + .0012, 44))
        for k in range(12):
            a = math.radians(30 * k)
            metti('volante_selettori', BIANCO, estruso(lambda p, q, h, u=u, v=v, a=a: V(u + p * math.cos(a) - q * math.sin(a), v + p * math.sin(a) + q * math.cos(a), h), rotondo(.0114, -.0003, .0126, .0003, .0001, 1), su + .0011, su + .0015, 0))
        metti('volante_targhe', NERO, estruso(V, rotondo(XP - xt - .0072, zt - .5949 - .0028, XP - xt + .0072, zt - .5949 + .0028, .0006, 2), -.0004, .0006, 0))
        scritta('volante_nomi', BIANCO, V, t, XP - xt, zt - .5949, .0034, .0008, .0125)

    # --- PANNELLO al centro: venti tasti con la scritta accesa
    Q = Piano((-.1119, -.5728, .5469), 17.91)
    nomi = (('ON', 'N', 'LAP', 'SET'), ('ECU', 'FUEL', 'ALT', 'OIL'), ('WASH', 'WIPE', 'FOG', 'OUT'), ('LIGHT', 'RAIN', 'DASH', 'BOX'), ('SC', '<', '>', 'SOC'))
    for v, riga in zip((.0612, .0299, -.0015, -.0329, -.0641), nomi):
        for u, t in zip((-.0457, -.0157, .0143, .0443), riga):
            for a, b, c, d in ((-.0082, .0074, .0082, .0082), (-.0082, -.0082, .0082, -.0074), (-.0082, -.0074, -.0074, .0074), (.0074, -.0074, .0082, .0074)):
                metti('pannello_riquadri', L['bianca'], estruso(Q, [(u + a, v + b), (u + c, v + b), (u + c, v + d), (u + a, v + d)], .0000, .0004, 0))
            scritta('pannello_nomi', L['verde'] if t == 'ON' else L['bianca'], Q, t, u, v, .0050 if len(t) > 1 else .0080, .0004, .0125)
    for u, v, h, r, m in SPIE:
        metti('pannello_spie', L[m], tornito(Q, u, v, [(r, h - .0015), (r, h + .0004), (r * .6, h + .0010)], 18))

    # --- sul ripiano: due barre di luci, strumento dei tempi dritto davanti al pilota, radar a destra
    for c0, gira, posti in (((-.0001, -.8049, .6930), 0, ((-.0344, .6944), (-.0244, .6950), (-.0146, .6952), (-.0048, .6950), (.0049, .6944), (.0148, .6933), (.0245, .6918), (.0342, .6900))),
                            ((.3086, -.8304, .6567), -15, ((.2794, .6555), (.2876, .6566), (.2961, .6574), (.3044, .6578), (.3127, .6578), (.3212, .6574), (.3294, .6566), (.3378, .6556)))):
        B = Piano(c0, gira)
        for k, (x, z) in enumerate(posti[::-1]):
            metti('barre_luci', L[('verde', 'verde', 'verde', 'gialla', 'gialla', 'spia_rossa', 'spia_rossa', 'azzurra')[k]], tornito(B, (c0[0] - x) / math.cos(math.radians(gira)), z - c0[2], [(.0030, -.001), (.0030, .0006), (.0020, .0012)], 14))

    def verso_occhi(p):
        d = OCCHI - Vector(p)
        return math.degrees(math.atan2(d.x, d.y)), math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))
    p = TEMPI
    Q = Ridotto(p, *verso_occhi(p), .66)
    metti('tempi_cassa', NERO, estruso(Q, rotondo(-.0790, -.0500, .0790, .0500, .005), -.030, 0, .002))
    metti('tempi_piede', SCURO, tubo([Q(0, -.030, -.020), (p[0], p[1] - .022, p[2] - .075)], .007, 14, morbido=False), tornito(lambda a, b, h: (p[0] + a, p[1] - .022 + b, h), 0, 0, [(.020, TERRA), (.020, TERRA + .003), (.008, TERRA + .007)], 28))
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
    for u, t, q, k in ((-.0690, 'LAST', '3:27.90', 'bianca'), (-.0225, 'BEST', '3:26.41', 'viola'), (.0240, 'KM/H', '294', 'azzurra')):
        casella(u, -.0195, u + .0450, .0000, Q, .0010, 'tempi_riquadri')
        dati(t, u + .0225, -.0035, .0027, 'spenta', **kw)
        dati(q, u + .0225, -.0125, .0074, k, largo=.040, **kw)
    for k, (t, q) in enumerate((('SECTOR 1', 'verde'), ('SECTOR 2', 'viola'), ('SECTOR 3', 'gialla'), ('LAP 7', 'bianca'))):
        u = -.0690 + .0348 * k
        metti('tempi_riquadri', L[q], estruso(Q, rotondo(u, -.0400, u + .0336, -.0240, .0012, 2), .0008, .0010, 0))
        metti('tempi_vetro', BUIO, estruso(Q, rotondo(u + .0007, -.0393, u + .0329, -.0247, .0008, 2), .0009, .0011, 0))
        dati(t, u + .0168, -.0320, .0040, q, T=Q, h=.0012, nome='tempi_dati', largo=.028)
    R = Piano((-.3181, -.6170, .7080), math.degrees(math.atan2(.5571, .8305)))  # schermo misurato, 97 x 55 mm
    metti('radar_vetro', BUIO, estruso(R, rotondo(-.0482, -.0275, .0482, .0275, .001, 2), -.0008, .0004, 0))
    metti('radar_righe', L['spenta'], *[estruso(R, [(a - .0004, -.026), (a + .0004, -.026), (b + .0003, .018), (b - .0003, .018)], .0005, .0008, 0) for a, b in ((-.040, -.014), (-.014, -.005), (.014, .005), (.040, .014))])
    for u, v, k, m in ((0, -.014, 1, 'spia_rossa'), (-.017, .002, .7, 'gialla'), (.0085, .013, .45, 'verde')):
        metti('radar_auto', L[m], estruso(R, [(u + a * k, v + b * k) for a, b in ((-.0060, .0050), (0, -.0010), (.0060, .0050), (.0060, .0010), (0, -.0060), (-.0060, .0010))][::-1], .0006, .0010, 0))
    dati('0.8 s', .046, -.021, .0065, 'spia_rossa', 'd', T=R, h=.0006, nome='radar_dati')
    dati('REAR RADAR', -.046, .0230, .0035, 'spenta', 's', T=R, h=.0006, nome='radar_dati')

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
        spalla = [sul_sedile(g, s * x, .010) for g, x in ((88, .078), (80, .077), (72, .075), (64, .072), (56, .068), (48, .063), (40, .056), (32, .048), (24, .039))] + [F_(-s * .022, .020, .002)]
        metti('cinture', CINTURA, nastro(spalla, (1, 0, 0), .050, .0022))
        p = Vector(sul_sedile(60, s * .070, .014))
        metti('cinture_regoli', FERRO, tubo([p + Vector((-.031, 0, 0)), p + Vector((.031, 0, 0))], .0060, 14, morbido=False))
        metti('cinture', CINTURA, nastro([F_(-s * .016, -.024, .002), sul_sedile(-12, s * .030, .030), sul_sedile(-22, s * .036, .016), sul_sedile(-30, s * .040, .004)], (1, 0, 0), .042, .0022))
        metti('cinture', CINTURA, nastro([F_(-s * .026, 0, .002), (XP + s * .070, F_(0, 0)[1] + .012, F_(0, 0)[2] + .004), (XP + s * .110, F_(0, 0)[1] + .030, F_(0, 0)[2] + .020), (XP + s * .136, F_(0, 0)[1] + .050, F_(0, 0)[2] + .050)], (0, .9, -.3), .046, .0022))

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
