# Arredi della sala da poker (docs/poker.md): credenza nera lucida sul muro ovest coi quadri astratti (fiches, dadi,
# semi; oro su nero) e il vaso di rose rosse, mobiletto accanto alla porta col tablet delle luci e della musica,
# lampadario di cristallo a gocce sopra il tavolo, 4 applique d'ottone, vasetto di rose sul bancone.
# Stesse coordinate e collezione di sala_poker_build.py. Pezzi per il gioco:
#   tablet: lo schermo (materiale 0) ha UV da 0 a 1, il gioco ci disegna il pannello;
#   lampadario_luce e applique_luce: le parti che fanno luce (il gioco ne cambia colore e intensità, due gruppi);
#   vuoti luce_lampadario, luce_applique_0…3: dove il gioco mette le luci vere.
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

import poker_build as pb
import sala_poker_build as sp

W2, D2, H = sp.W2, sp.D2, sp.H
CREDENZA = dict(y0=-1.2, y1=1.2, prof=0.45, alto=0.78)
# mobiletto sul muro della porta, accanto al camino verso il bar (centro X, Y e giro: 0 = davanti verso la stanza)
MOBILETTO = dict(x=1.0, y=D2 - 0.2, giro=0.0, largo=0.5, prof=0.4, alto=0.85)
# al centro del muro della porta tra l'angolo ovest e il bancone (X da -4,125 a 2,3), la TV sopra (scelta del
# proprietario: «camino, TV e mobiletto in centro alla parete tra il bar e l'angolo, la porta scompare»)
CAMINO = dict(x=-0.91, largo=1.4, alto=1.2, prof=0.42)
QUADRI = (-0.85, 0.0, 0.85)  # Y dei tre quadri sopra la credenza
# muro e posizione lungo il muro (X per i muri della porta e di fondo, Y per ovest ed est): lontane dalla TV, che se no
# le riflette (scelta del proprietario); sul muro della porta una sola, tra la porta aperta (arriva a X 1,475) e il
# bancone, e la quarta sul muro del bar nell'angolo verso le vetrate
APPLIQUE = [('ovest', -1.45), ('ovest', 1.45), ('porta', 1.9), ('est', -2.8)]


def mat_arredi(M):
    m = pb.materiale
    M.update({
        'schermo': m('sp_schermo_tablet', '#05070a', 0.0, 0.08),
        'paralume': m('sp_paralume', '#e9dcc0', 0.0, 0.8),
        'luce_lampadario': m('sp_luce_lampadario', '#ffd9a0', 0.0, 0.3, luce=6.0),
        'luce_applique': m('sp_luce_applique', '#ffcf8a', 0.0, 0.3, luce=5.0),
        'cristallo': m('sp_cristallo', '#f4f8ff', 0.0, 0.02, alfa=0.45),
        'rosa': m('sp_rosa_rossa', '#8e0a16', 0.0, 0.55),
        'foglia': m('sp_foglia', '#244a22', 0.0, 0.6),
        'vaso': m('sp_vaso_nero', '#0c0c0e', 0.0, 0.1),
        'nero_opaco': m('sp_focolare', '#0a0909', 0.0, 0.95),
        'legna': m('sp_legna', '#3a2516', 0.0, 0.9),
        'braci': m('sp_braci', '#ff5a10', 0.0, 0.6, luce=6.0),
    })
    for k in range(3):
        nome = 'poker_quadro_%d.png' % k
        mq = m('sp_quadro_%d' % k, '#101012', 0.0, 0.5)
        f = os.path.join(sp.TEX, nome)
        if not os.path.exists(f):
            disegna_quadri()
        pb.collega_immagine(mq, f)
        M['quadro_%d' % k] = mq


# ---------------------------------------------------------------- quadri (disegnati coi numeri)
def disegna_quadri(N=768):
    """Tre quadri astratti oro su nero: fiches (cerchi con le tacche), dadi (quadrati coi punti, girati), semi delle
    carte in forme geometriche. 768 × 1024 (60 × 80 cm)."""
    import numpy as np
    Hh = int(N * 4 / 3)
    y, x = (np.mgrid[0:Hh, 0:N] + 0.5)
    x, y = x / N, y / N  # x da 0 a 1, y da 0 a 1,33
    oro = np.array(pb.srgb('#c9a04a'))
    oro_s = np.array(pb.srgb('#7a5a20'))
    rosso = np.array(pb.srgb('#7a0e18'))

    def fondo():
        rng = np.random.default_rng(3)
        b = np.array(pb.srgb('#0d0d0f')) * (0.9 + 0.2 * rng.random((Hh, N)))[..., None]
        return b

    def cerchio(cx, cy, r):
        return (x - cx) ** 2 + (y - cy) ** 2 < r * r

    def anello(cx, cy, r0, r1):
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        return (d > r0) & (d < r1)

    def salva(k, rgb):
        rgb = np.clip(rgb, 0, 1)
        rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
        rgb = rgb[::-1]  # le righe dell'immagine di Blender vanno dal basso
        img = bpy.data.images.new('poker_quadro_%d.png' % k, N, Hh, alpha=False)
        img.pixels.foreach_set(np.concatenate([rgb, np.ones((Hh, N, 1))], axis=-1).astype(np.float32).ravel())
        img.filepath_raw = os.path.join(sp.TEX, 'poker_quadro_%d.png' % k)
        img.file_format = 'PNG'
        img.save()
        bpy.data.images.remove(img)

    # 0: fiches che si sovrappongono, con le tacche sul bordo
    rgb = fondo()
    for cx, cy, r, col in ((0.38, 0.45, 0.26, oro), (0.62, 0.78, 0.2, rosso), (0.45, 1.02, 0.15, oro_s)):
        a = np.arctan2(y - cy, x - cx)
        tacche = (np.sin(a * 8) > 0.55) & anello(cx, cy, r * 0.82, r)
        rgb[cerchio(cx, cy, r)] = col * 0.25
        rgb[anello(cx, cy, r * 0.97, r) | tacche] = col
        rgb[anello(cx, cy, r * 0.55, r * 0.58)] = col
        rgb[cerchio(cx, cy, r * 0.12)] = col
    salva(0, rgb)

    # 1: dadi girati, quadrati d'oro coi punti neri
    rgb = fondo()
    for cx, cy, l, g, punti in ((0.4, 0.42, 0.34, 0.35, 5), (0.63, 0.92, 0.26, -0.5, 3)):
        c, s = math.cos(g), math.sin(g)
        u = (x - cx) * c + (y - cy) * s
        v = -(x - cx) * s + (y - cy) * c
        dado = (np.abs(u) < l / 2) & (np.abs(v) < l / 2)
        rgb[dado] = oro
        bordo = dado & ((np.abs(u) > l / 2 - 0.012) | (np.abs(v) > l / 2 - 0.012))
        rgb[bordo] = oro_s
        q = l * 0.27
        pos = {5: [(-q, -q), (q, -q), (0, 0), (-q, q), (q, q)], 3: [(-q, -q), (0, 0), (q, q)]}[punti]
        for pu, pv in pos:
            rgb[(u - pu) ** 2 + (v - pv) ** 2 < (l * 0.08) ** 2] = np.array([0.01, 0.01, 0.012])
    rgb[anello(0.5, 0.67, 0.44, 0.447)] = oro_s
    salva(1, rgb)

    # 2: i quattro semi in forme geometriche (picche, cuori, quadri, fiori), due d'oro e due rossi
    rgb = fondo()

    def cuore(cx, cy, s, giu=True):
        k = 1 if giu else -1
        m = cerchio(cx - s * 0.5, cy - k * s * 0.25, s * 0.55) | cerchio(cx + s * 0.5, cy - k * s * 0.25, s * 0.55)
        t = (y - cy) * k
        tri = (t > -s * 0.2) & (t < s * 1.1) & (np.abs(x - cx) < (s * 1.1 - t) * 0.95)
        return m | tri

    def quadri_(cx, cy, s):
        return np.abs(x - cx) / 0.7 + np.abs(y - cy) < s

    def fiori(cx, cy, s):
        m = cerchio(cx, cy - s * 0.55, s * 0.45) | cerchio(cx - s * 0.5, cy + s * 0.15, s * 0.45) | \
            cerchio(cx + s * 0.5, cy + s * 0.15, s * 0.45)
        gambo = (np.abs(x - cx) < (y - cy) * 0.35 + 0.01) & (y > cy) & (y < cy + s * 1.1)
        return m | gambo

    def picche(cx, cy, s):
        gambo = (np.abs(x - cx) < (y - cy - s * 0.3) * 0.35 + 0.01) & (y > cy + s * 0.3) & (y < cy + s * 1.2)
        return cuore(cx, cy, s, giu=False) | gambo

    for forma, cx, cy, s, col in ((picche, 0.3, 0.3, 0.13, oro), (cuore, 0.7, 0.33, 0.12, rosso),
                                  (quadri_, 0.3, 0.98, 0.18, rosso), (fiori, 0.7, 0.94, 0.13, oro)):
        m = forma(cx, cy, s)
        rgb[m] = col
    for c in (0.33, 0.67, 1.0):
        rgb[np.abs(y - c) < 0.003] = oro_s
    rgb[np.abs(x - 0.5) < 0.003] = oro_s
    salva(2, rgb)


# ---------------------------------------------------------------- mobili
def credenza(M):
    """Credenza bassa nera lucida al centro del muro ovest: quattro ante con le maniglie d'ottone, piedini d'ottone."""
    bm = bmesh.new()
    xb, xf = -W2 + 0.007, -W2 + CREDENZA['prof']
    y0, y1, al = CREDENZA['y0'], CREDENZA['y1'], CREDENZA['alto']
    xc, yc = (xb + xf) / 2, (y0 + y1) / 2
    sp.scatola(bm, (xc, yc, (0.1 + al) / 2), (xf - xb, y1 - y0, al - 0.1), 0, 0.006)
    sp.scatola(bm, (xc + 0.005, yc, al + 0.012), (xf - xb + 0.02, y1 - y0 + 0.03, 0.026), 0, 0.008)  # piano
    for x in (xb + 0.05, xf - 0.05):
        for y in (y0 + 0.06, y1 - 0.06):
            pb.tornio(bm, [(0.0, 0.001), (0.014, 0.001), (0.02, 0.105), (0.0, 0.105)], 1, 12, (x, y, 0))
    for k in range(4):
        ya, yb = y0 + (y1 - y0) * k / 4 + 0.004, y0 + (y1 - y0) * (k + 1) / 4 - 0.004
        sp.scatola(bm, (xf + 0.002, (ya + yb) / 2, (0.12 + al - 0.02) / 2), (0.012, yb - ya, al - 0.14), 0, 0.003)
        yh = yb - 0.07 if k % 2 == 0 else ya + 0.07
        sp.scatola(bm, (xf + 0.026, yh, al - 0.2), (0.012, 0.012, 0.16), 1, 0.003)
        for z in (al - 0.26, al - 0.14):
            sp.scatola(bm, (xf + 0.016, yh, z), (0.022, 0.008, 0.008), 1)
    sp.oggetto('credenza', bm, [M['nero'], M['ottone']])


def mobiletto(M):
    """Mobiletto nero accanto al camino, con un'anta e il tablet appoggiato sul leggio d'ottone. Si fa col davanti
    verso -Y attorno all'origine, poi si gira (MOBILETTO['giro']) e si mette al suo posto."""
    bm = bmesh.new()
    al = MOBILETTO['alto']
    x0, x1 = -MOBILETTO['largo'] / 2, MOBILETTO['largo'] / 2
    yb, yf = MOBILETTO['prof'] / 2 - 0.007, -MOBILETTO['prof'] / 2
    xc, yc = (x0 + x1) / 2, (yb + yf) / 2
    sp.scatola(bm, (xc, yc, (0.1 + al) / 2), (x1 - x0, yb - yf, al - 0.1), 0, 0.006)
    sp.scatola(bm, (xc, yc - 0.005, al + 0.012), (x1 - x0 + 0.03, yb - yf + 0.02, 0.026), 0, 0.008)
    for x in (x0 + 0.05, x1 - 0.05):
        for y in (yb - 0.05, yf + 0.05):
            pb.tornio(bm, [(0.0, 0.001), (0.014, 0.001), (0.02, 0.105), (0.0, 0.105)], 1, 12, (x, y, 0))
    sp.scatola(bm, (xc, yf - 0.002, (0.12 + al - 0.02) / 2), (x1 - x0 - 0.01, 0.012, al - 0.14), 0, 0.003)
    sp.scatola(bm, (x1 - 0.08, yf - 0.026, al - 0.2), (0.012, 0.012, 0.16), 1, 0.003)
    for z in (al - 0.26, al - 0.14):
        sp.scatola(bm, (x1 - 0.08, yf - 0.016, z), (0.008, 0.022, 0.008), 1)
    # leggio d'ottone
    zt = al + 0.025
    sp.scatola(bm, (xc, yc - 0.05, zt + 0.002), (0.2, 0.08, 0.006), 1, 0.002)
    sp.scatola(bm, (xc, yc - 0.02, zt + 0.059), (0.012, 0.01, 0.12), 1, 0.002, 0.0)
    gira = Matrix.Rotation(MOBILETTO['giro'], 3, 'Z')
    dove = Vector((MOBILETTO['x'], MOBILETTO['y'], 0.0))
    bmesh.ops.rotate(bm, verts=bm.verts[:], cent=Vector(), matrix=gira)
    bmesh.ops.translate(bm, vec=dove, verts=bm.verts[:])
    sp.oggetto('mobiletto', bm, [M['nero'], M['ottone']])
    # tablet: lastra nera inclinata verso chi arriva dalla stanza; lo schermo (materiale 0, UV da 0 a 1) davanti
    t = bmesh.new()
    w, h, s = 0.26, 0.18, 0.008
    sp.scatola(t, (0, 0, 0), (w, s, h), 1, 0.006)
    for f in t.faces:
        f.material_index = 1
    sp.scatola(t, (0, -s / 2 + 0.0002, 0), (w - 0.016, 0.0016, h - 0.016), 0)
    uv = t.loops.layers.uv.verify()
    for f in t.faces:
        if f.material_index == 0:
            for lo in f.loops:
                lo[uv].uv = ((lo.vert.co.x + (w - 0.016) / 2) / (w - 0.016), (lo.vert.co.z + (h - 0.016) / 2) / (h - 0.016))
    qui = gira @ Vector((xc, yc - 0.06, 0.0)) + dove
    o = sp.oggetto('tablet', t, [M['schermo'], M['nero']], loc=(qui.x, qui.y, zt + 0.006 + h / 2 * math.cos(0.3)),
                   liscio=False)
    o.rotation_euler = (-0.3, 0, MOBILETTO['giro'])


# profilo della cornice dei quadri, dal bordo esterno verso la tela: (quanto dentro, quanto sporge dal muro, parte)
# parte 0 = oro, 1 = listello scuro verso la tela. Bordo, perlina esterna, gola, piano, perlina interna, gradino, listello.
PROFILO_CORNICE = [
    (0.0, 0.004, 0), (0.0, 0.03, 0), (0.004, 0.04, 0), (0.01, 0.046, 0), (0.017, 0.044, 0), (0.022, 0.036, 0),
    (0.03, 0.031, 0), (0.038, 0.034, 0), (0.046, 0.036, 0), (0.051, 0.042, 0), (0.056, 0.038, 0), (0.06, 0.03, 1),
    (0.07, 0.026, 1), (0.07, 0.004, 1)
]


def cornice(bm, w, h, mi_oro, mi_scuro, profilo=PROFILO_CORNICE):
    """Cornice modanata attorno a una tela w × h (sul piano y-z, che sporge verso +x): il profilo fatto girare sui
    quattro lati, con gli angoli a 45° (gli anelli sono rettangoli che si stringono)."""
    c = profilo[-1][0]
    anelli = []
    for d, x, _p in profilo:
        a, b = w / 2 + c - d, h / 2 + c - d
        anelli.append([bm.verts.new((x, sy * a, sz * b)) for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    n = len(anelli)
    for i in range(n):
        j = (i + 1) % n
        parte = mi_scuro if profilo[i][2] or profilo[j][2] else mi_oro
        for k in range(4):
            f = bm.faces.new((anelli[i][k], anelli[i][(k + 1) % 4], anelli[j][(k + 1) % 4], anelli[j][k]))
            f.material_index = parte


def quadri(M):
    """Tre quadri sopra la credenza (60 × 80 cm) con la cornice dorata modanata; la tela (UV da 0 a 1) è il disegno."""
    for k, y in enumerate(QUADRI):
        bm = bmesh.new()
        w, h = 0.6, 0.8
        sp.scatola(bm, (0.012, 0, 0), (0.012, w + 0.004, h + 0.004), 0)
        uv = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for lo in f.loops:
                lo[uv].uv = ((lo.vert.co.y + w / 2) / w, (lo.vert.co.z + h / 2) / h)
        cr = bmesh.new()
        cornice(cr, w, h, 1, 2)
        bmesh.ops.recalc_face_normals(cr, faces=cr.faces[:])
        mats = [f.material_index for f in cr.faces]
        me = bpy.data.meshes.new('_c')
        cr.to_mesh(me)
        cr.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
        for f, mi in zip(bm.faces[-len(mats):], mats):
            f.material_index = mi
        sp.oggetto('quadro_%d' % k, bm, [M['quadro_%d' % k], M['ottone'], M['legno_scuro']],
                       loc=(-W2 + 0.012, y, 1.75))


def rose(bm, c, n, alto, raggio, M_idx):
    """Mazzo di rose: steli verdi e boccioli rossi (sfere schiacciate) a ventaglio sopra il punto c."""
    vr, vf = M_idx
    for i in range(n):
        a = i * 2.399
        r = raggio * math.sqrt((i + 0.5) / n)
        cima = Vector((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + alto - 0.05 * (r / raggio)))
        sp.cilindro(bm, c, cima, 0.003, vf, 5)
        t = bmesh.new()
        bmesh.ops.create_uvsphere(t, u_segments=6, v_segments=4, radius=0.026)
        bmesh.ops.scale(t, vec=Vector((1, 1, 0.8)), verts=t.verts[:])
        bmesh.ops.translate(t, vec=cima, verts=t.verts[:])
        pb.unisci(bm, t, vr)
        sp.scatola(bm, cima - Vector((0, 0, 0.06 + 0.02 * (i % 3))), (0.04, 0.016, 0.002), vf, 0.0, a)


def fiori(M):
    """Vaso nero lucido di rose rosse sulla credenza e vasetto piccolo sul bancone."""
    bm = bmesh.new()
    xv, yv, zv = -W2 + 0.23, 0.42, CREDENZA['alto'] + 0.0255
    pb.tornio(bm, [(0.0, 0.0), (0.07, 0.0), (0.09, 0.08), (0.075, 0.24), (0.06, 0.27), (0.065, 0.28),
                   (0.055, 0.28), (0.0, 0.26)], 0, 20, (xv, yv, zv))
    rose(bm, (xv, yv, zv + 0.2), 11, 0.28, 0.13, (1, 2))
    bm2 = bmesh.new()
    xb, yb, zb = 2.6, 2.2, 1.1005
    pb.tornio(bm2, [(0.0, 0.0), (0.03, 0.0), (0.035, 0.08), (0.02, 0.13), (0.024, 0.14), (0.0, 0.13)], 0, 14,
              (xb, yb, zb))
    rose(bm2, (xb, yb, zb + 0.1), 3, 0.15, 0.04, (1, 2))
    sp.oggetto('fiori_credenza', bm, [M['vaso'], M['rosa'], M['foglia']])
    sp.oggetto('fiori_bancone', bm2, [M['vaso'], M['rosa'], M['foglia']])


# ---------------------------------------------------------------- luci
def vuoto(nome, c, mis=0.1):
    pb.togli(nome)
    o = bpy.data.objects.new(nome, None)
    o.empty_display_type = 'SPHERE'
    o.empty_display_size = mis
    sp.collezione().objects.link(o)
    o.location = c
    return o


def lampadario(M):
    """Lampadario di cristallo tondo a gocce sopra il tavolo: rosone e asta d'ottone, tre anelli d'ottone con le
    file di gocce di cristallo appese, lampadine calde dentro (lampadario_luce)."""
    lampadario_tamburo(M)


def disegna_gocce(Wd=64, Hd=1024, perle=16):
    """Fila di gocce di cristallo (rombi sfaccettati col filo in mezzo) su fondo trasparente: textures/poker_gocce.png."""
    import numpy as np
    v, u = (np.mgrid[0:Hd, 0:Wd] + 0.5)
    u, v = u / Wd, v / Hd * perle
    fv = v % 1.0
    d = np.abs(u - 0.5) / 0.42 + np.abs(fv - 0.5) / 0.48
    perla = d < 1
    luce = 0.75 + 0.25 * np.sign((u - 0.5) * (fv - 0.5)) - 0.2 * d
    filo = (np.abs(u - 0.5) < 0.04) & ~perla
    rgba = np.zeros((Hd, Wd, 4))
    rgba[perla, :3] = np.clip(luce[perla, None] * np.array([0.95, 0.97, 1.0]), 0, 1)
    rgba[perla, 3] = 0.55 + 0.4 * (1 - d[perla])
    rgba[filo, :3] = 0.8
    rgba[filo, 3] = 0.5
    img = bpy.data.images.new('poker_gocce.png', Wd, Hd, alpha=True)
    img.pixels.foreach_set(rgba[::-1].astype(np.float32).ravel())
    img.filepath_raw = os.path.join(sp.TEX, 'poker_gocce.png')
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def lampadario_tamburo(M):
    """Lampadario a tamburo di cristallo come la foto: quattro giri di file di gocce (due lamine incrociate con le
    gocce disegnate, così pesa poco), sempre più lunghe verso il centro; disco, anelli, asta e rosone d'ottone;
    lampadine calde dentro (lampadario_luce)."""
    f = os.path.join(sp.TEX, 'poker_gocce.png')
    if not os.path.exists(f):
        disegna_gocce()
    mg = pb.materiale('sp_gocce', '#ffffff', 0.0, 0.05)
    nt = mg.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
    tn.image = bpy.data.images.load(f, check_existing=True)
    nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(tn.outputs['Alpha'], b.inputs['Alpha'])
    try:
        mg.surface_render_method = 'BLENDED'
    except (AttributeError, TypeError):
        pass
    mg.use_backface_culling = False
    bm = bmesh.new()
    gocce = bmesh.new()
    uv = gocce.loops.layers.uv.verify()
    luce = bmesh.new()
    cx, cy = sp.TAVOLO
    zt = H - 0.001
    pb.tornio(bm, [(0.0, zt), (0.12, zt), (0.1, zt - 0.03), (0.0, zt - 0.04)], 0, 20, (cx, cy, 0))
    sp.cilindro(bm, (cx, cy, zt - 0.035), (cx, cy, 2.96), 0.012, 0, 10)
    pb.tornio(bm, [(0.0, 2.95), (0.47, 2.95), (0.48, 2.958), (0.47, 2.966), (0.0, 2.966)], 0, 48, (cx, cy, 0))
    giri = ((0.45, 2.94, 0.55, 72), (0.33, 2.935, 0.66, 52), (0.2, 2.93, 0.78, 32), (0.08, 2.925, 0.9, 12))
    for r, z, lungo, n in giri:
        tor = bmesh.new()
        nA, nB, tr = 48, 5, 0.007
        an = [[tor.verts.new((cx + (r + tr * math.cos(q)) * math.cos(a), cy + (r + tr * math.cos(q)) * math.sin(a),
                              z + tr * math.sin(q))) for q in (2 * math.pi * j / nB for j in range(nB))]
              for a in (2 * math.pi * i / nA for i in range(nA))]
        for i in range(nA):
            for j in range(nB):
                tor.faces.new((an[i][j], an[(i + 1) % nA][j], an[(i + 1) % nA][(j + 1) % nB], an[i][(j + 1) % nB]))
        bmesh.ops.recalc_face_normals(tor, faces=tor.faces[:])
        pb.unisci(bm, tor, 0)
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * (n % 2 + 1) * 0.5) / n
            p = Vector((cx + r * math.cos(a), cy + r * math.sin(a)))
            tng = Vector((-math.sin(a), math.cos(a)))
            rad = Vector((math.cos(a), math.sin(a)))
            l = lungo * (0.92 + 0.08 * ((i * 7) % 5) / 4)  # file di lunghezze un po' diverse
            for dirz in (tng, rad):
                w = dirz * 0.011
                vs = [gocce.verts.new((p.x + s * w.x, p.y + s * w.y, zz)) for s, zz in
                      ((-1, z - 0.008), (1, z - 0.008), (1, z - 0.008 - l), (-1, z - 0.008 - l))]
                fc = gocce.faces.new(vs)
                for lo, (uu, vv) in zip(fc.loops, ((0, l / 0.5), (1, l / 0.5), (1, 0), (0, 0))):
                    lo[uv].uv = (uu, vv)
    for k in range(8):
        a = 2 * math.pi * k / 8
        sp.sfera(luce, (cx + 0.26 * math.cos(a), cy + 0.26 * math.sin(a), 2.8), 0.024, 0, 10, 6)
        sp.cilindro(bm, (cx + 0.26 * math.cos(a), cy + 0.26 * math.sin(a), 2.955),
                    (cx + 0.26 * math.cos(a), cy + 0.26 * math.sin(a), 2.815), 0.006, 0, 6)
    sp.oggetto('lampadario', bm, [M['ottone']])
    sp.oggetto('lampadario_gocce', gocce, [mg], liscio=False)
    sp.oggetto('lampadario_luce', luce, [M['luce_lampadario']])
    vuoto('luce_lampadario', (cx, cy, 2.6), 0.15)


def applique(M):
    """Quattro applique d'ottone basse: piastra al muro, braccio e paralume chiaro con la lampadina dentro."""
    bm = bmesh.new()
    luce = bmesh.new()
    muri = {m.nome: m for m in sp.MURI}
    for k, (nome, pos) in enumerate(APPLIQUE):
        m = muri[nome]
        u = (pos - m.a.x) * m.t.x if abs(m.t.x) > 0.5 else (pos - m.a.y) * m.t.y
        z = 1.7
        m.blocco(bm, u - 0.05, u + 0.05, 0.013, 0.03, z - 0.09, z + 0.09, 0, 0.006)
        a, b = m.punto(u, 0.028, z - 0.04), m.punto(u, 0.17, z + 0.02)
        sp.cilindro(bm, a, b, 0.008, 0, 8)
        c = m.punto(u, 0.17, z + 0.02)
        pb.tornio(bm, [(0.07, 0.0), (0.075, 0.0), (0.052, 0.16), (0.047, 0.16)], 1, 16, (c.x, c.y, c.z))
        sp.sfera(luce, (c.x, c.y, c.z + 0.06), 0.025, 0, 10, 6)
        vuoto('luce_applique_%d' % k, (c.x, c.y, c.z + 0.06), 0.08)
    sp.oggetto('applique', bm, [M['ottone'], M['paralume']])
    sp.oggetto('applique_luce', luce, [M['luce_applique']])


def disegna_fiamme(N=256):
    """Lingue di fuoco su fondo trasparente (giallo alla base, arancio e rosso in punta): textures/poker_fiamme.png."""
    import numpy as np
    rng = np.random.default_rng(5)
    v, u = (np.mgrid[0:N, 0:N] + 0.5) / N  # v: 0 in basso (righe di Blender dal basso)
    a = np.zeros((N, N))
    for cx, w, h in ((0.5, 0.2, 0.95), (0.3, 0.13, 0.7), (0.7, 0.14, 0.75), (0.17, 0.08, 0.45), (0.83, 0.09, 0.5)):
        cx = cx + rng.uniform(-0.02, 0.02)
        largo = w * (1 - v / h) ** 0.7 * (1 + 0.25 * np.sin(v * 18 + cx * 9))
        dentro = np.clip(1 - np.abs(u - cx - 0.03 * np.sin(v * 9 + cx * 5)) / np.maximum(largo, 1e-4), 0, 1)
        a = np.maximum(a, dentro * (v < h))
    a = np.clip(a * 1.6, 0, 1) * np.clip(v * 12, 0, 1)
    col = np.stack([np.ones_like(v), np.clip(1.0 - v * 1.1, 0.15, 1.0) * 0.85, np.clip(0.5 - v, 0, 1) * 0.6], -1)
    rgba = np.concatenate([col * a[..., None] + (1 - a[..., None]) * col, a[..., None]], -1)
    img = bpy.data.images.new('poker_fiamme.png', N, N, alpha=True)
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    img.filepath_raw = os.path.join(sp.TEX, 'poker_fiamme.png')
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def disegna_quadro_camino(W=1024, Hq=704):
    """Quadro sopra il caminetto: una mano di poker vista dall'alto, a mo' di pittura a olio scura e calda (panno
    rosso con la riga d'oro, cinque carte comuni, due carte coperte, pile di fiches, il bottone; pennellate e
    vignetta). textures/poker_quadro_camino.png (1,1 × 0,75 m)."""
    import numpy as np
    rng = np.random.default_rng(9)
    y, x = (np.mgrid[0:Hq, 0:W] + 0.5)
    x, y = x / W, y / W  # x da 0 a 1, y da 0 a 0,69 (dall'alto)
    cy = Hq / W / 2
    rgb = np.broadcast_to(np.array(pb.srgb('#1a0e0a')), (Hq, W, 3)).copy()
    # panno: ellisse rossa col bordo nero e la riga d'oro
    e = ((x - 0.5) / 0.46) ** 2 + ((y - cy) / 0.3) ** 2
    rgb[e < 1.0] = np.array(pb.srgb('#141012'))
    rgb[e < 0.86] = np.array(pb.srgb('#7a1a1e'))
    rgb[np.abs(e - 0.62) < 0.012] = np.array(pb.srgb('#b8903e'))

    def rett(cx, cy_, w, h, g, col, bordo=None):
        c, s = math.cos(g), math.sin(g)
        u = (x - cx) * c + (y - cy_) * s
        v = -(x - cx) * s + (y - cy_) * c
        m = (np.abs(u) < w / 2) & (np.abs(v) < h / 2)
        rgb[m] = col
        if bordo is not None:
            rgb[m & ((np.abs(u) > w / 2 - 0.003) | (np.abs(v) > h / 2 - 0.003))] = bordo
        return u, v, m

    bianco, nero, rosso = np.array(pb.srgb('#e8e0cc')), np.array((0.02, 0.02, 0.02)), np.array(pb.srgb('#a01018'))
    for k in range(5):  # carte comuni con un seme al centro
        cxk = 0.33 + 0.085 * k
        u, v, m = rett(cxk, cy - 0.02, 0.07, 0.1, 0.0, bianco, np.array((0.4, 0.38, 0.34)))
        col = rosso if k % 2 else nero
        rgb[m & ((u / 0.018) ** 2 + ((v + 0.006) / 0.016) ** 2 < 1)] = col
        rgb[m & (np.abs(u + 0.022) < 0.006) & (np.abs(v + 0.035) < 0.008)] = col
    for dx, g in ((-0.012, -0.15), (0.012, 0.12)):  # due carte coperte di un giocatore
        rett(0.5 + dx, cy + 0.2, 0.07, 0.1, g, np.array(pb.srgb('#8a1a22')), np.array(pb.srgb('#d8c8a0')))
    for px, py, colore, n in ((0.26, cy + 0.12, '#c9a04a', 6), (0.74, cy + 0.11, '#2a2a7a', 5),
                              (0.7, cy - 0.17, '#1e6a2a', 4), (0.3, cy - 0.16, '#e0dcd0', 7),
                              (0.58, cy + 0.07, '#a01018', 3)):  # pile di fiches (cerchi con le tacche)
        for j in range(n):
            ox, oy = px + 0.003 * j, py - 0.004 * j
            d = np.sqrt((x - ox) ** 2 + (y - oy) ** 2)
            a = np.arctan2(y - oy, x - ox)
            rgb[d < 0.03] = np.array(pb.srgb(colore)) * 0.85
            rgb[(d < 0.03) & (d > 0.022) & (np.sin(a * 6) > 0.3)] = bianco
    d = np.sqrt((x - 0.38) ** 2 + (y - (cy + 0.16)) ** 2)
    rgb[d < 0.022] = bianco  # bottone
    rgb[(np.abs(x - 0.38) < 0.004) & (np.abs(y - cy - 0.16) < 0.011)] = nero
    # pittura a olio: macchie di colore morbide, pennellate in diagonale, vignetta calda
    k = 5
    for _ in range(2):
        rgb = (rgb + np.roll(rgb, k, 0) + np.roll(rgb, -k, 0) + np.roll(rgb, k, 1) + np.roll(rgb, -k, 1)) / 5
    pen = np.sin((x * 3 + y * 2) * 260 + rng.random() * 6) * 0.5 + 0.5
    rgb *= (0.88 + 0.12 * pen)[..., None] * (0.92 + 0.16 * rng.random((Hq, W)))[..., None]
    vign = np.clip(1.25 - 1.1 * (((x - 0.5) / 0.6) ** 2 + ((y - cy) / 0.45) ** 2), 0.25, 1)
    rgb *= vign[..., None] * np.array((1.05, 0.95, 0.8))
    rgb = np.clip(rgb, 0, 1)
    rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)[::-1]
    img = bpy.data.images.new('poker_quadro_camino.png', W, Hq, alpha=False)
    img.pixels.foreach_set(np.concatenate([rgb, np.ones((Hq, W, 1))], axis=-1).astype(np.float32).ravel())
    img.filepath_raw = os.path.join(sp.TEX, 'poker_quadro_camino.png')
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


TV = dict(w=1.6, h=0.9, cornice=0.025, prof=0.03)  # schermo 16:9 (il quadro di prima ingrandito del 50%)


def quadro_camino(M):
    """Televisore piatto sopra il caminetto (scelta del proprietario: il quadro diventa un monitor, più grande del 50%):
    cornice nera sottile (televisore) e schermo 16:9 (schermo_tv, origine al centro, UV da 0 a 1). Spento, lo schermo
    mostra il quadro della mano di poker (come una cornice digitale); acceso, il gioco ci mette sopra il canale scelto
    dal tablet tra i preferiti del cinema."""
    pb.togli('quadro_camino')
    f = os.path.join(sp.TEX, 'poker_quadro_camino.png')
    if not os.path.exists(f):
        disegna_quadro_camino()
    mq = pb.materiale('sp_schermo_tv', '#101012', 0.0, 0.35)
    pb.collega_immagine(mq, f)
    w, h, c, p = TV['w'], TV['h'], TV['cornice'], TV['prof']
    zc = CAMINO['alto'] + 0.07 + 0.06 + h / 2 + c
    yb = D2 - 0.004  # dietro, staccato dal muro
    bm = bmesh.new()
    sp.scatola(bm, (0, -p / 2, 0), (w + 2 * c, p, h + 2 * c), 0, 0.008, seg=2)
    sp.oggetto('televisore', bm, [M['nero']], loc=(CAMINO['x'], yb, zc))
    # schermo: lastra sottile appena davanti alla cornice; il quadro (704 di alto su 1024) tagliato in 16:9 al centro
    s = bmesh.new()
    sp.scatola(s, (0, -0.001, 0), (w, 0.002, h), 0)
    uv = s.loops.layers.uv.verify()
    taglio = (1 - (h / w) / (704 / 1024)) / 2
    for fc in s.faces:
        for lo in fc.loops:
            lo[uv].uv = ((lo.vert.co.x + w / 2) / w, taglio + (1 - 2 * taglio) * (lo.vert.co.z + h / 2) / h)
    sp.oggetto('schermo_tv', s, [mq], loc=(CAMINO['x'], yb - p - 0.0005, zc), liscio=False)


def caminetto(M):
    """Caminetto classico di marmo nero venato (lo stesso del bancone) a destra della porta: due lesene, architrave,
    mensola sporgente col filetto d'ottone, bocca bordata d'ottone col focolare nero, piano di marmo a terra davanti,
    alari d'ottone con la legna. Pezzi a parte per il gioco: caminetto_braci e caminetto_fiamme (si accendono e si
    spengono dal tablet, uguale per tutti), vuoto luce_caminetto (luce calda tremolante)."""
    xc, w, h, d = CAMINO['x'], CAMINO['largo'], CAMINO['alto'], CAMINO['prof']
    yw = D2 - 0.004  # dietro del caminetto, davanti al muro
    yf = yw - d  # davanti
    bm = bmesh.new()
    marmo = bmesh.new()
    les, arch = 0.2, 0.22
    bx0, bx1, bz1 = xc - w / 2 + les, xc + w / 2 - les, h - arch  # bocca
    # corpo di marmo: lesene, architrave e zoccoli; tutto un poco sporgente dal focolare
    for x0, x1, z0, z1 in ((xc - w / 2, bx0, 0.05, h), (bx1, xc + w / 2, 0.05, h), (bx0 - 0.002, bx1 + 0.002, bz1, h)):
        sp.scatola(marmo, ((x0 + x1) / 2, (yw + yf) / 2, (z0 + z1) / 2), (x1 - x0, yw - yf, z1 - z0), 0, 0.006)
    sp.scatola(marmo, (xc, yf + 0.13, h + 0.024), (w + 0.16, 0.3, 0.05), 0, 0.01, seg=3)  # mensola (1 mm dentro)
    sp.scatola(marmo, (xc, yf - 0.1, 0.021), (w + 0.3, 0.5, 0.04), 0, 0.006)  # piano a terra (1 mm sopra il parquet)
    for x in (xc - w / 2 + les / 2, xc + w / 2 - les / 2):
        sp.scatola(marmo, (x, yf + d / 2 - 0.01, 0.07), (les + 0.03, d + 0.02, 0.06), 0, 0.006)  # basi delle lesene
    uv = marmo.loops.layers.uv.verify()
    for f in marmo.faces:
        n = f.normal
        for lo in f.loops:
            c = lo.vert.co
            lo[uv].uv = ((c.x + c.y * abs(n.x)) / 1.2, (c.z + c.y * abs(n.z)) / 1.2)
    pb.unisci(bm, marmo, 0)
    # focolare: scatola nera dentro la bocca, un poco più bassa della bocca
    # focolare vuoto: fondo, fianchi, cielo e pavimento neri (lastre sottili dentro la bocca)
    yb = yw - 0.03
    zt = bz1 + 0.012  # le lastre entrano 1 cm nell'architrave
    for c, s in (((xc, yb, (0.04 + zt) / 2), (bx1 - bx0 + 0.01, 0.02, zt - 0.04)),
                 ((bx0 + 0.012, (yb + yf) / 2 + 0.03, (0.04 + zt) / 2), (0.02, yb - yf - 0.04, zt - 0.04)),
                 ((bx1 - 0.012, (yb + yf) / 2 + 0.03, (0.04 + zt) / 2), (0.02, yb - yf - 0.04, zt - 0.04)),
                 ((xc, (yb + yf) / 2 + 0.03, bz1 - 0.005), (bx1 - bx0 - 0.002, yb - yf - 0.04, 0.02)),
                 ((xc, (yb + yf) / 2 + 0.03, 0.036), (bx1 - bx0 - 0.002, yb - yf - 0.04, 0.02))):
        sp.scatola(bm, c, s, 1)
    # cornice d'ottone attorno alla bocca e filetto sotto la mensola
    t = 0.022
    for x0, x1, z0, z1 in ((bx0 - t, bx0 + 0.004, 0.04, bz1 + t), (bx1 - 0.004, bx1 + t, 0.04, bz1 + t),
                           (bx0 - t + 0.002, bx1 + t - 0.002, bz1 - 0.004, bz1 + t)):
        sp.scatola(bm, ((x0 + x1) / 2, yf - 0.006, (z0 + z1) / 2), (x1 - x0, 0.016, z1 - z0), 2, 0.003)
    sp.scatola(bm, (xc, yf - 0.012, h - 0.012), (w + 0.02, 0.012, 0.012), 2, 0.003)
    # alari d'ottone e legna (tronchi di corteccia scura)
    zf = 0.0465  # sopra il pavimento del focolare
    for x in (xc - 0.22, xc + 0.22):
        sp.cilindro(bm, (x, yf + 0.08, zf + 0.12), (x, yf + 0.33, zf + 0.06), 0.012, 2, 8)
        sp.cilindro(bm, (x, yf + 0.08, zf), (x, yf + 0.08, zf + 0.16), 0.012, 2, 8)
        sp.sfera(bm, (x, yf + 0.08, zf + 0.18), 0.024, 2, 10, 6)
    for (x0, y0, z0), (x1, y1, z1), r in (((xc - 0.3, yf + 0.2, zf + 0.06), (xc + 0.3, yf + 0.24, zf + 0.06), 0.045),
                                          ((xc - 0.28, yf + 0.3, zf + 0.07), (xc + 0.26, yf + 0.27, zf + 0.07), 0.04),
                                          ((xc - 0.2, yf + 0.22, zf + 0.14), (xc + 0.18, yf + 0.29, zf + 0.12), 0.035)):
        sp.cilindro(bm, (x0, y0, z0), (x1, y1, z1), r, 3, 10)
    sp.oggetto('caminetto', bm, [M['marmo'], M['nero_opaco'], M['ottone'], M['legna']])
    # braci: sotto e tra i tronchi, si accendono (emissione arancio)
    br = bmesh.new()
    for i in range(14):
        x = xc - 0.28 + 0.56 * ((i * 0.618) % 1)
        y = yf + 0.18 + 0.15 * ((i * 0.37) % 1)
        sp.scatola(br, (x, y, zf + 0.012), (0.05, 0.04, 0.02), 0, 0.0, i * 0.9)
    sp.oggetto('caminetto_braci', br, [M['braci']])
    # fiamme: lamine incrociate con le lingue di fuoco (texture con trasparenza), il gioco le fa tremolare
    f = os.path.join(sp.TEX, 'poker_fiamme.png')
    if not os.path.exists(f):
        disegna_fiamme()
    mf = pb.materiale('sp_fiamme', '#ffb040', 0.0, 0.5, luce=4.0)
    nt = mf.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
    tn.image = bpy.data.images.load(f, check_existing=True)
    nt.links.new(tn.outputs['Color'], b.inputs['Emission Color'])
    nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(tn.outputs['Alpha'], b.inputs['Alpha'])
    try:
        mf.surface_render_method = 'BLENDED'
    except (AttributeError, TypeError):
        pass
    mf.use_backface_culling = False
    fi = bmesh.new()
    uvf = fi.loops.layers.uv.verify()
    # sei lamine a ventaglio di altezze diverse: da ogni lato il fuoco ha volume (nel gioco tremolano e salgono)
    for k, (dx, dy, g, s) in enumerate(((0.0, 0.25, 0.0, 1.15), (-0.12, 0.22, 0.6, 0.9), (0.13, 0.27, -0.55, 0.95),
                                        (-0.05, 0.3, 1.2, 0.8), (0.06, 0.2, -1.1, 0.85), (0.0, 0.24, 1.57, 0.7))):
        c = Vector((xc + dx, yf + dy, zf + 0.06))
        ww, hh = 0.5 * s, 0.42 * s
        dirx = Vector((math.cos(g), math.sin(g), 0))
        vs = [fi.verts.new(c + dirx * (sx * ww / 2) + Vector((0, 0, sz * hh))) for sx, sz in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
        fc = fi.faces.new(vs)
        for lo, uvv in zip(fc.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lo[uvf].uv = uvv
    sp.oggetto('caminetto_fiamme', fi, [mf], liscio=False)
    vuoto('luce_caminetto', (xc, yf + 0.1, 0.45), 0.1)


PEZZI = {'credenza': credenza, 'mobiletto': mobiletto, 'quadri': quadri, 'fiori': fiori, 'lampadario': lampadario,
         'applique': applique, 'caminetto': caminetto, 'quadro_camino': quadro_camino}


def costruisci(pezzi=None):
    M = sp.mat()
    sp.mat_bar(M)
    mat_arredi(M)
    for nome in pezzi or PEZZI:
        PEZZI[nome](M)
    return pb.controlla(sp.collezione())
