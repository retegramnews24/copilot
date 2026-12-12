# Città di notte fuori dalle vetrate della sala da poker (docs/poker.md): grattacieli in stile New York (finestre
# accese, gradoni e corone art déco, serbatoi d'acqua sui tetti), strade illuminate con le auto, fiume col ponte.
# La sala è a un piano alto: la strada è 180 m sotto il pavimento. Le vetrate guardano verso -Y.
# La città sta nella collezione «Città (fuori dalle vetrate)» e NON si esporta: per il gioco si fa una foto a 360°
# dal centro delle vetrate (panorama()) → blender/textures/poker_citta.jpg, che le vetrate mostrano secondo la
# direzione dello sguardo (come un cielo lontano: si muove giusto camminando nella sala).
# Tutti i palazzi sono inventati (niente edifici veri).
import math
import os
import random

import bmesh
import bpy
from mathutils import Vector

import poker_build as pb
import sala_poker_build as sp

TERRA = -180.0  # quota della strada: la sala è a un piano alto (circa il 50°), si guarda sopra i tetti
COL = 'Città (fuori dalle vetrate)'
OCCHIO = (0.0, -3.0, 1.6)
TETTI = []  # i tetti dei palazzi costruiti da citta(): x0, x1, y0, y1, z, alto
PARCO = (330.0, -560.0)  # parco grande davanti alla sala (mezza larghezza, fin dove arriva): si vede lontano  # da dove si fa la foto a 360° (davanti alla vetrata di mezzo, all'altezza degli occhi)


def collezione():
    col = bpy.data.collections.get(COL)
    if not col:
        col = bpy.data.collections.new(COL)
        bpy.context.scene.collection.children.link(col)
    return col


def oggetto(nome, bm, mats):
    o = bpy.data.objects.get(nome)
    if o:
        bpy.data.objects.remove(o, do_unlink=True)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(nome, me)
    collezione().objects.link(o)
    return o


# ---------------------------------------------------------------- facciate (finestre accese, disegnate coi numeri)
def disegna_facciate(N=512):
    """Due facciate che si ripetono (finestre strette e finestre larghe), 16 finestre × 16 piani: una parte accese
    (calde, qualcuna fredda da ufficio), il resto scure con un riflesso leggero."""
    import numpy as np
    rng = np.random.default_rng(21)
    nf = 16
    cella = N // nf
    for nome, (mx, my), soglia in (('poker_facciate_strette.png', (9, 10), 0.32), ('poker_facciate_larghe.png', (5, 9), 0.24),
                                   ('poker_facciate_scure.png', (8, 9), 0.1)):
        img = np.broadcast_to(np.array((0.003, 0.003, 0.004)), (N, N, 3)).copy()
        for i in range(nf):
            for j in range(nf):
                y0, x0 = i * cella, j * cella
                f = img[y0 + my:y0 + cella - my, x0 + mx:x0 + cella - mx]
                if rng.random() < soglia:
                    t = rng.random()
                    c = np.array((1.0, 0.72, 0.38)) if t < 0.6 else np.array((0.85, 0.9, 1.0)) if t < 0.85 else \
                        np.array((1.0, 0.85, 0.6))
                    f[:] = c * (0.45 + 0.55 * rng.random())
                else:
                    f[:] = np.array((0.004, 0.005, 0.008)) + 0.004 * rng.random()
        rgb = np.where(img <= 0.0031308, img * 12.92, 1.055 * np.power(np.clip(img, 0, 1), 1 / 2.4) - 0.055)
        im = bpy.data.images.new(nome, N, N, alpha=False)
        im.pixels.foreach_set(np.concatenate([rgb, np.ones((N, N, 1))], axis=-1).astype(np.float32).ravel())
        im.filepath_raw = os.path.join(sp.TEX, nome)
        im.file_format = 'PNG'
        im.save()
        bpy.data.images.remove(im)


def facciata(nome, file):
    f = os.path.join(sp.TEX, file)
    if not os.path.exists(f):
        disegna_facciate()
    fac = pb.materiale(nome, '#08080a', 0.2, 0.4)
    nt = fac.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
    tn.image = bpy.data.images.load(f, check_existing=True)
    # foschia: più lontano, meno luce e più colore dell'orizzonte (distanza dalla camera)
    cam = nt.nodes.new('ShaderNodeCameraData')
    fx = nt.nodes.new('ShaderNodeMapRange')
    fx.inputs['From Min'].default_value, fx.inputs['From Max'].default_value = 400.0, 3000.0
    fx.inputs['To Min'].default_value, fx.inputs['To Max'].default_value = 0.0, 0.6
    nt.links.new(cam.outputs['View Distance'], fx.inputs['Value'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(fx.outputs['Result'], mix.inputs['Factor'])
    nt.links.new(tn.outputs['Color'], mix.inputs['A'])
    mix.inputs['B'].default_value = (0.035, 0.025, 0.03, 1)
    nt.links.new(mix.outputs['Result'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 2.2
    return fac


def materiali():
    m = pb.materiale
    return {
        'strette': facciata('ct_facciata_strette', 'poker_facciate_strette.png'),
        'larghe': facciata('ct_facciata_larghe', 'poker_facciate_larghe.png'),
        'scure': facciata('ct_facciata_scure', 'poker_facciate_scure.png'),
        'tetto': m('ct_tetto', '#141416', 0.0, 0.8),
        'strada': m('ct_strada', '#0c0c0e', 0.0, 0.6),
        'lampioni': m('ct_lampioni', '#ffb060', 0.0, 0.5, luce=12.0),
        'fari': m('ct_fari', '#fff2d8', 0.0, 0.5, luce=20.0),
        'stop': m('ct_stop', '#ff2a1a', 0.0, 0.5, luce=14.0),
        'corona': m('ct_corona', '#ffe2a0', 0.0, 0.3, luce=6.0),
        'acciaio': m('ct_guglia', '#9aa0a8', 1.0, 0.3),
        'rosso': m('ct_luce_rossa', '#ff2020', 0.0, 0.5, luce=25.0),
        'legno': m('ct_serbatoio', '#3a2a1e', 0.0, 0.8),
        'acqua': m('ct_fiume', '#05080e', 0.6, 0.08),
        'ponte': m('ct_ponte', '#cfe0ff', 0.0, 0.5, luce=10.0),
        'prato': m('ct_prato', '#05090a', 0.0, 0.9),
    }


# ---------------------------------------------------------------- pezzi della città
def scatola_uv(bm, x0, x1, y0, y1, z0, z1, uoff, voff, larghe):
    """Parallelepipedo con le facciate a finestre (materiale 0 strette o 2 larghe) e il tetto (materiale 1). UV in
    finestre: una ogni 2 m (larghe: 3 m), un piano ogni 3,5 m; l'immagine ha 16 × 16 finestre e si ripete."""
    v = [bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                   (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    uv = bm.loops.layers.uv.verify()
    lw = 3.0 if larghe else 2.0  # larghe: True, False, oppure None (facciata con poche luci)
    for a, b, lungo in ((0, 1, x1 - x0), (1, 2, y1 - y0), (2, 3, x1 - x0), (3, 0, y1 - y0)):
        f = bm.faces.new((v[a], v[(a + 1) % 4 if b != 0 else 0], v[b + 4], v[a + 4]))
        f.material_index = {True: 2, False: 0, None: 3}[larghe]
        for lo, (s, t) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lo[uv].uv = (uoff + s * lungo / lw / 16.0, voff + ((z0 - TERRA) + t * (z1 - z0)) / 3.5 / 16.0)
    top = bm.faces.new((v[4], v[5], v[6], v[7]))
    top.material_index = 1
    bot = bm.faces.new((v[3], v[2], v[1], v[0]))
    bot.material_index = 1

def guglia(bm, x, y, z, h, mi_a, mi_r):
    """Antenna d'acciaio con la luce rossa in cima."""
    sp.cilindro(bm, (x, y, z), (x, y, z + h), 0.6, mi_a, 6)
    sp.sfera(bm, (x, y, z + h), 1.0, mi_r, 6, 4)


def corona(bm, x, y, z, r, mi_c, mi_a, mi_r):
    """Corona art déco inventata: cinque anelli che si stringono, coi bordi accesi, e la guglia."""
    for k in range(5):
        rr = r * (1 - k * 0.17)
        pb.tornio(bm, [(0.0, 0.0), (rr, 0.0), (rr * 0.9, 6.0), (0.0, 6.0)], mi_a, 12, (x, y, z + k * 6))
        pb.tornio(bm, [(rr * 0.9 + 0.05, 5.6), (rr * 0.9 + 0.35, 5.6), (rr * 0.9 + 0.35, 6.2), (rr * 0.9 + 0.05, 6.2)],
                  mi_c, 12, (x, y, z + k * 6))
    guglia(bm, x, y, z + 30, 35, mi_a, mi_r)


def serbatoio(bm, x, y, z, mi_l, mi_a):
    """Serbatoio d'acqua di legno sul tetto, sui pali, col cappello a cono."""
    for dx, dy in ((-1.5, -1.5), (1.5, -1.5), (1.5, 1.5), (-1.5, 1.5)):
        sp.cilindro(bm, (x + dx, y + dy, z), (x + dx, y + dy, z + 4), 0.15, mi_a, 4)
    pb.tornio(bm, [(0.0, 4.0), (2.4, 4.0), (2.4, 9.0), (2.6, 9.0), (0.0, 11.0)], mi_l, 12, (x, y, z))


def citta(seme=1):
    """Costruisce la città: isolati a griglia davanti alle vetrate (fino a 2,5 km), strade coi lampioni e le auto, un
    fiume con un ponte sospeso illuminato sulla sinistra in lontananza."""
    col = collezione()
    for o in list(col.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    M = materiali()
    rnd = random.Random(seme)
    TETTI.clear()
    pal = bmesh.new()
    extra = bmesh.new()
    strade = bmesh.new()
    passo, isolato = 95.0, 75.0
    fiume = (-1500.0, -1700.0)  # il fiume taglia la città da sinistra a destra lontano
    for j in range(28):
        y1 = -45.0 - j * passo
        y0 = y1 - isolato
        if y1 < fiume[0] and y0 > fiume[1]:
            continue
        oltre = y1 < fiume[1]
        for i in range(-14, 15):
            x0 = i * passo - isolato / 2
            # isolato diviso in 1-3 palazzi
            n = rnd.choice((1, 2, 2, 3))
            tagli = sorted(rnd.uniform(0.25, 0.75) for _ in range(n - 1))
            xs = [x0] + [x0 + isolato * t for t in tagli] + [x0 + isolato]
            if abs(i * passo) < PARCO[0] and y0 > PARCO[1]:
                continue  # il parco davanti alla sala: niente palazzi
            for a, b in zip(xs, xs[1:]):
                dist = math.hypot((a + b) / 2, (y0 + y1) / 2)
                alto = rnd.uniform(40, 165)
                if rnd.random() < 0.16:
                    alto = rnd.uniform(220, 420)  # grattacielo, più alto della sala
                if oltre:
                    alto *= 0.5
                if dist < 160:
                    alto = rnd.uniform(90, 165)  # i palazzi di fronte: si vedono i tetti dall'alto
                larghe = None if rnd.random() < 0.25 else rnd.random() < 0.4
                uoff, voff = rnd.random(), rnd.random()
                yy0, yy1 = y0 + rnd.uniform(0, 8), y1 - rnd.uniform(0, 8)
                aa, bb = a + 1.5, b - 1.5
                z = TERRA
                # gradoni: i grattacieli si stringono salendo
                livelli = 1 if alto < 180 else rnd.choice((2, 3, 3, 4))
                h = alto
                for liv in range(livelli):
                    hh = h * (0.55 if liv < livelli - 1 else 1.0) if livelli > 1 else h
                    scatola_uv(pal, aa, bb, yy0, yy1, z, z + hh, uoff, voff, larghe)
                    if liv == livelli - 1:  # il tetto (per i cartelloni: poker_citta_cartelloni.py)
                        TETTI.append(dict(x0=aa, x1=bb, y0=yy0, y1=yy1, z=z + hh, alto=alto))
                    z += hh
                    h -= hh
                    s = 0.14 * (bb - aa)
                    t = 0.14 * (yy1 - yy0)
                    aa, bb, yy0, yy1 = aa + s, bb - s, yy0 + t, yy1 - t
                cx, cy = (aa + bb) / 2, (yy0 + yy1) / 2
                if alto > 260 and rnd.random() < 0.5:
                    corona(extra, cx, cy, z, min(bb - aa, yy1 - yy0) / 2, 2, 3, 4)
                elif alto > 200 and rnd.random() < 0.6:
                    guglia(extra, cx, cy, z, rnd.uniform(15, 45), 3, 4)
                elif alto < 170 and rnd.random() < 0.4:
                    serbatoio(extra, cx + rnd.uniform(-5, 5), cy + rnd.uniform(-5, 5), z, 5, 3)
    # strade: asfalto, file di lampioni e di auto sui viali (lungo Y) e sulle vie (lungo X)
    sp.scatola(strade, (0, -1500, TERRA - 0.5), (3200, 3200, 1.0), 0)
    for i in range(-14, 16):
        x = i * passo - passo / 2
        for lato in (-7.0, 7.0):
            for k in range(0, 80):
                y = -10 - k * 36.0
                if fiume[1] < y < fiume[0]:
                    continue
                sp.scatola(strade, (x + lato, y, TERRA + 6), (0.6, 0.6, 0.4), 1)
        for k in range(0, 60):
            if rnd.random() < 0.5:
                y = -20 - rnd.uniform(0, 2600)
                if fiume[1] < y < fiume[0]:
                    continue
                verso = 1 if rnd.random() < 0.5 else -1
                for d in (-0.8, 0.8):
                    sp.scatola(strade, (x + 2.5 * verso + d, y, TERRA + 0.8), (0.35, 0.2, 0.25),
                               2 if verso > 0 else 3)
    for j in range(30):
        y = -45.0 - j * passo + (passo - isolato) / 2 + 0.0
        if fiume[1] < y < fiume[0]:
            continue
        for k in range(-80, 81, 4):
            sp.scatola(strade, (k * 17.0, y + 5.0, TERRA + 6), (0.6, 0.6, 0.4), 1)
    # il parco: prato scuro, laghetto, vialetti coi lampioni
    sp.scatola(strade, (0, (-40 + PARCO[1]) / 2, TERRA + 0.3), (2 * PARCO[0] - 30, -40 - PARCO[1] - 20, 0.4), 7)
    sp.scatola(strade, (60, -330, TERRA + 0.6), (220, 120, 0.2), 4)
    for k in range(220):
        x, y = rnd.uniform(-PARCO[0] + 20, PARCO[0] - 20), rnd.uniform(PARCO[1] + 20, -60)
        if abs(x - 60) < 115 and abs(y + 330) < 65:
            continue
        sp.scatola(strade, (x, y, TERRA + 4), (0.5, 0.5, 0.4), 1)
    # fiume e ponte sospeso illuminato (inventato) verso sinistra
    sp.scatola(strade, (0, (fiume[0] + fiume[1]) / 2, TERRA - 0.2), (3200, fiume[0] - fiume[1], 0.4), 4)
    xp = -420.0
    for yt in (fiume[0] - 20, fiume[1] + 20):
        sp.scatola(strade, (xp, yt, TERRA + 60), (8, 8, 120), 5)  # torri del ponte
        for zz in range(10, 120, 12):
            sp.scatola(strade, (xp, yt, TERRA + zz), (8.3, 8.3, 0.6), 6)
    ya, yb = fiume[0] - 20, fiume[1] + 20
    for k in range(41):
        t = k / 40
        y = ya + (yb - ya) * t
        zc = TERRA + 120 - 95 * (1 - (2 * t - 1) ** 2)
        for dx in (-6, 6):
            sp.sfera(strade, (xp + dx, y, zc), 0.9, 6, 6, 4)
            sp.sfera(strade, (xp + dx, y, TERRA + 22), 0.7, 1, 6, 4)
    oggetto('citta_palazzi', pal, [M['strette'], M['tetto'], M['larghe'], M['scure']])
    oggetto('citta_tetti', extra, [M['strette'], M['tetto'], M['corona'], M['acciaio'], M['rosso'], M['legno']])
    oggetto('citta_strade', strade, [M['strada'], M['lampioni'], M['fari'], M['stop'], M['acqua'], M['tetto'],
                                     M['ponte'], M['prato']])
    cielo()
    return sum(len(p.vertices) - 2 for o in col.objects for p in o.data.polygons)


def cielo():
    """Cielo di notte per la scena: blu scurissimo in alto, chiaro arancio-viola sull'orizzonte (luci della città)."""
    w = bpy.context.scene.world or bpy.data.worlds.new('notte')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    norm = nt.nodes.new('ShaderNodeVectorMath')
    norm.operation = 'NORMALIZE'
    nt.links.new(tc.outputs['Generated'], norm.inputs[0])
    sep2 = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(norm.outputs[0], sep2.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.06, 0.03, 0.035, 1)
    el[1].position, el[1].color = 0.35, (0.004, 0.006, 0.018, 1)
    e = el.new(0.06)
    e.color = (0.025, 0.018, 0.04, 1)
    nt.links.new(sep2.outputs['Z'], ramp.inputs['Fac'])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
