# Tavolo da poker della sala segreta (docs/poker.md): blender/poker.blend → public/lobby3d/models/poker.glb.
# Scelte del proprietario (8 dicembre 2026), come la sua foto: tavolo rotondo da 1,6 m per 6 posti, panno a 76 cm,
# bordo imbottito nero largo 11 cm, anello nero lucido coi portabicchieri d'ottone (uno per posto, vuoti: ci va solo
# quello che si ordina), panno rosso con le righe d'oro, «BINOTTOLAND» e «TEXAS HOLD'EM» in oro attorno al cerchio delle carte
# comuni, colonna centrale nera col piede tondo, poltroncine di velluto rosso trapuntato a rombi su base girevole a
# stella con le rotelle d'ottone dorato, bottone del mazziere bianco con la «B». Carte e fiches: quelle del blackjack
# e della roulette (qui non ci sono).
# Misure in metri, Z in alto, centro del tavolo all'origine. Il posto 0 è verso -Y (il davanti, +z in three), poi i
# posti girano in senso antiorario guardando dall'alto, uno ogni 60 gradi.
# Pezzi (nel vuoto «poker»):
#   gambe: colonna e piede (fermo);  piano: anello nero lucido, filetto d'ottone e sottopiano (fermo, coi buchi dei
#   portabicchieri);  bordo: bordo imbottito;  panno: disco del panno, UV da 0 a 1 sul quadrato ±PANNO_R
#   (textures/poker_panno.png);  portabicchieri: le 6 coppe d'ottone;
#   bottone: bottone del mazziere (origine al centro del fondo; il gioco lo sposta);
#   sedia_base_0…5: base a stella ferma;  sedia_0…5: poltroncina girevole, origine sul perno, il davanti (+Y locale)
#   già girato verso il tavolo;
#   vuoti per il gioco, per ogni posto k: carte_k, puntata_k, pila_k, bottone_k (sul panno, -Y locale verso chi siede);
#   e centro_carte, piatto.
# Si usa nel Blender aperto (costruisci()) oppure senza finestra:
#   blender -b --factory-startup --python blender/poker_build.py -- salva
# che costruisce in un file vuoto, disegna il panno, salva blender/poker.blend ed esporta il GLB.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if '__file__' in dir() else \
    r'C:\Users\User\Documents\GitHub\copilot'
if not os.path.isdir(os.path.join(REPO, 'blender')):
    REPO = r'C:\Users\User\Documents\GitHub\copilot'
TEX = os.path.join(REPO, 'blender', 'textures')
SMOOTH = math.radians(38)
# Pezzi tondi più lisci (sala poker, 12 dicembre 2026, richiesta del proprietario: «niente spigoli»): con LISCIO i
# solidi di rotazione e i tubi hanno almeno un lato ogni 2,5 cm di giro, mai meno di 24 (12 per i pezzi sotto 1 cm di
# raggio) e al massimo 64. Spento di base: il tavolo da poker ne ha già 64.
LISCIO = False


def lati(seg, r):
    if not LISCIO or seg <= 6:  # fino a 6 lati la forma è voluta (bottiglie quadrate, esagoni): resta com'è
        return seg
    voluti = max(math.ceil(2 * math.pi * r / 0.025), 24 if r >= 0.01 else 12)
    return max(seg, min(64, voluti))

# ---------------------------------------------------------------- misure
R_TAV = 0.80  # raggio col bordo (diametro 1,6 m)
FZ = 0.76  # altezza del panno
PANNO_R = 0.556  # raggio del panno (dentro l'anello nero)
ANELLO = (0.556, 0.70)  # anello nero lucido, da dentro a fuori
ANELLO_Z = FZ + 0.016  # cima dell'anello
BORDO_IN = 0.688  # dove comincia il bordo imbottito
POSTI = 6
SEDIA_R = 1.10  # distanza dal centro delle poltroncine
PERNO = 0.36  # altezza del perno della poltroncina
ROMBO = (0.09, 0.11)  # rombi del velluto trapuntato: largo 9 cm, alto 11
COPPA = dict(r=0.625, da=0.40, foro=0.038, parete=0.0372)  # portabicchieri: raggio, spostamento a destra (rad), buco


def ang(k):
    """Angolo del posto k: il posto 0 verso -Y, poi in senso antiorario."""
    return -math.pi / 2 + 2 * math.pi * k / POSTI


def punto(r, a, z=0.0):
    return Vector((r * math.cos(a), r * math.sin(a), z))


# ---------------------------------------------------------------- materiali
def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def materiale(nome, colore, metallo=0.0, ruvido=0.5, alfa=1.0, luce=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb(colore), 1)
    b.inputs['Metallic'].default_value = metallo
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Alpha'].default_value = alfa
    if luce:  # materiale che fa luce (strisce luminose): il gioco ne cambia il colore
        b.inputs['Emission Color'].default_value = (*srgb(colore), 1)
        b.inputs['Emission Strength'].default_value = luce
    m.diffuse_color = (*srgb(colore), alfa)
    if alfa < 1:
        try:
            m.surface_render_method = 'BLENDED'
        except (AttributeError, TypeError):
            pass
    return m


def mat():
    M = {
        'lucido': materiale('pk_nero_lucido', '#0b0b0d', 0.0, 0.14),  # anello, colonna, sottopiano
        'pelle': materiale('pk_pelle_nera', '#141416', 0.0, 0.5),  # bordo imbottito
        'ottone': materiale('pk_ottone', '#c9a04a', 1.0, 0.28),
        'opaco': materiale('pk_nero_opaco', '#18181a', 0.0, 0.65),  # rotelle, sotto la seduta
        'velluto': materiale('pk_velluto_rosso', '#8c1420', 0.0, 0.82),
        'vetro': materiale('pk_vetro', '#e8eef2', 0.0, 0.05, alfa=0.22),
        'whisky': materiale('pk_whisky', '#b8661a', 0.0, 0.1, alfa=0.82),
        'bianco': materiale('pk_bottone', '#f3f0e8', 0.0, 0.35),
        'scritta': materiale('pk_bottone_b', '#111113', 0.0, 0.4),
        'panno': materiale('pk_panno', '#8a1c22', 0.0, 0.95),
    }
    M['trapunta'] = materiale('pk_velluto_trapuntato', '#8c1420', 0.0, 0.85)
    f = os.path.join(TEX, 'poker_panno.png')
    if os.path.exists(f):
        collega_immagine(M['panno'], f)
    f = os.path.join(TEX, 'velluto_rombi.png')
    if os.path.exists(f):
        collega_immagine(M['trapunta'], f)
        collega_rilievo(M['trapunta'], os.path.join(TEX, 'velluto_rombi_rilievo.png'))
    return M


def collega_immagine(m, f):
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.label != 'rilievo'), None) or \
        nt.nodes.new('ShaderNodeTexImage')
    tn.image = bpy.data.images.load(f, check_existing=True)
    tn.image.reload()
    nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])


def collega_rilievo(m, f):
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.label == 'rilievo'), None)
    if not tn:
        tn = nt.nodes.new('ShaderNodeTexImage')
        tn.label = 'rilievo'
    tn.image = bpy.data.images.load(f, check_existing=True)
    tn.image.reload()
    tn.image.colorspace_settings.name = 'Non-Color'
    nm = next((n for n in nt.nodes if n.type == 'NORMAL_MAP'), None) or nt.nodes.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value = 1.0
    nt.links.new(tn.outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])


def disegna_trapunta(lato=256):
    """Velluto trapuntato a rombi, un rombo per immagine (si ripete): colore (più scuro nelle pieghe e sui bottoni) in
    textures/velluto_rombi.png e rilievo (normali) in textures/velluto_rombi_rilievo.png."""
    import numpy as np
    u, v = np.meshgrid((np.arange(lato) + 0.5) / lato, (np.arange(lato) + 0.5) / lato)
    s, t = u + v, u - v
    h = np.abs(np.sin(np.pi * s) * np.sin(np.pi * t)) ** 0.4  # cuscinetti a rombo, pieghe sulle diagonali
    # bottoni negli incroci delle pieghe: (0,0), (1,0), (0,1), (1,1) e (0,5, 0,5)
    d2 = np.full_like(u, 9.0)
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1), (0.5, 0.5)):
        d2 = np.minimum(d2, (u - cx) ** 2 + (v - cy) ** 2)
    h = h - 0.35 * np.exp(-d2 / 0.0025)
    prof = 0.012  # profondità delle pieghe in metri
    hx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * lato / 2 / ROMBO[0] * prof
    hy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * lato / 2 / ROMBO[1] * prof
    n = np.stack([-hx, -hy, np.ones_like(h)], axis=-1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    base = np.array(srgb('#8c1420'))
    luce = (0.45 + 0.55 * np.clip(h, 0, 1))[..., None]
    col = base * luce
    col = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.power(np.clip(col, 0, None), 1 / 2.4) - 0.055)
    for nome, dati in (('velluto_rombi.png', col), ('velluto_rombi_rilievo.png', n * 0.5 + 0.5)):
        img = bpy.data.images.get(nome) or bpy.data.images.new(nome, lato, lato, alpha=False)
        rgba = np.concatenate([dati, np.ones((lato, lato, 1))], axis=-1).astype(np.float32)
        img.pixels.foreach_set(rgba.ravel())
        img.filepath_raw = os.path.join(TEX, nome)
        img.file_format = 'PNG'
        img.save()
        bpy.data.images.remove(img)


# ---------------------------------------------------------------- aiuti bmesh
def collezione():
    col = bpy.data.collections.get('Tavolo da poker')
    if not col:
        col = bpy.data.collections.new('Tavolo da poker')
        bpy.context.scene.collection.children.link(col)
    return col


def radice():
    r = bpy.data.objects.get('poker')
    if not r:
        r = bpy.data.objects.new('poker', None)
        r.empty_display_size = 0.5
        collezione().objects.link(r)
    return r


def togli(nome):
    o = bpy.data.objects.get(nome)
    if o:
        me = o.data if o.type == 'MESH' else None
        bpy.data.objects.remove(o, do_unlink=True)
        if me and me.users == 0:
            bpy.data.meshes.remove(me)


def oggetto(nome, bm, materiali, loc=(0, 0, 0), liscio=True):
    togli(nome)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for m in materiali:
        me.materials.append(m)
    if liscio:
        for p in me.polygons:
            p.use_smooth = True
        try:
            me.set_sharp_from_angle(angle=SMOOTH)
        except AttributeError:
            pass
    o = bpy.data.objects.new(nome, me)
    collezione().objects.link(o)
    o.parent = radice()
    o.location = loc
    return o


def unisci(bm, tmp, mi):
    for f in tmp.faces:
        f.material_index = mi
    me = bpy.data.meshes.new('_tmp')
    tmp.to_mesh(me)
    tmp.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def tornio(bm, prof, mi, seg=64, centro=(0, 0, 0)):
    """Solido di rotazione attorno a Z: prof = [(raggio, z), …] chiuso (l'ultimo punto torna al primo). I punti con
    raggio 0 stanno sull'asse e diventano un vertice solo."""
    seg = lati(seg, max(r for r, _ in prof))
    tmp = bmesh.new()
    cx, cy, cz = centro
    colonne = []
    asse = {}
    for k in range(seg):
        a = 2 * math.pi * k / seg
        col = []
        for i, (r, z) in enumerate(prof):
            if r < 1e-9:
                if i not in asse:
                    asse[i] = tmp.verts.new((cx, cy, cz + z))
                col.append(asse[i])
            else:
                col.append(tmp.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), cz + z)))
        colonne.append(col)
    n = len(prof)
    for k in range(seg):
        c0, c1 = colonne[k], colonne[(k + 1) % seg]
        for i in range(n):
            j = (i + 1) % n
            vs = [c0[i], c1[i], c1[j], c0[j]]
            uniq = []
            for v in vs:
                if v not in uniq:
                    uniq.append(v)
            if len(uniq) >= 3:
                tmp.faces.new(uniq)
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
    unisci(bm, tmp, mi)


def arrotonda(pts, r=0.006, n=2):
    """Arrotonda gli angoli di un profilo chiuso [(a, b), …]."""
    out = []
    m = len(pts)
    for i in range(m):
        p0, p1, p2 = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % m])
        a, b = p0 - p1, p2 - p1
        la, lb = a.length, b.length
        if la < 1e-9 or lb < 1e-9:
            continue
        rr = min(r, la * 0.45, lb * 0.45)
        s, e = p1 + a.normalized() * rr, p1 + b.normalized() * rr
        for k in range(n + 1):
            t = k / n
            q = (1 - t) ** 2 * s + 2 * (1 - t) * t * p1 + t * t * e
            out.append((q.x, q.y))
    return out


def taglia(ob, bm_taglio):
    """Toglie dal pezzo la forma del taglio (booleana esatta, un taglio alla volta)."""
    me_c = bpy.data.meshes.new('_taglio')
    bm_taglio.to_mesh(me_c)
    bm_taglio.free()
    ob_c = bpy.data.objects.new('_taglio', me_c)
    bpy.context.scene.collection.objects.link(ob_c)
    mod = ob.modifiers.new('taglio', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.object = ob_c
    if hasattr(mod, 'material_mode'):
        mod.material_mode = 'INDEX'
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    vecchia = ob.data
    nome = vecchia.name
    ob.data = me
    bpy.data.meshes.remove(vecchia)
    me.name = nome
    bpy.data.objects.remove(ob_c, do_unlink=True)
    bpy.data.meshes.remove(me_c)


# ---------------------------------------------------------------- pezzi del tavolo
def gambe(M):
    """Colonna centrale nera lucida su un piede tondo largo 80 cm, con l'anello d'ottone sul piede."""
    bm = bmesh.new()
    tornio(bm, [(0.0, 0.0), (0.40, 0.0), (0.40, 0.022), (0.385, 0.036), (0.30, 0.048), (0.16, 0.062), (0.125, 0.08),
                (0.11, 0.115), (0.105, 0.30), (0.11, 0.58), (0.13, 0.62), (0.22, 0.645), (0.22, 0.66), (0.0, 0.66)],
          0, 64)
    # anello d'ottone attorno al piede e collarino in cima al piede
    tornio(bm, [(0.398, 0.006), (0.404, 0.006), (0.405, 0.016), (0.398, 0.016)], 1, 64)
    tornio(bm, [(0.108, 0.10), (0.122, 0.10), (0.122, 0.112), (0.108, 0.112)], 1, 48)
    oggetto('gambe', bm, [M['lucido'], M['ottone']])


def piano(M):
    """Anello nero lucido tra panno e bordo (coi buchi dei portabicchieri), sottopiano sotto il panno, sottoscocca a
    cono fino alla colonna e filetto d'ottone sullo spigolo dell'anello verso il panno."""
    a0, a1 = ANELLO
    bm = bmesh.new()
    tornio(bm, arrotonda([(0.0, FZ - 0.006), (a0, FZ - 0.006), (a0, ANELLO_Z), (a1, ANELLO_Z), (a1, FZ - 0.03),
                          (0.0, FZ - 0.03)], 0.003, 2), 0, 64)
    ob = oggetto('piano', bm, [M['lucido'], M['ottone']])
    for k in range(POSTI):
        c = punto(COPPA['r'], ang(k) + COPPA['da'])
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=True, segments=20, radius1=COPPA['foro'], radius2=COPPA['foro'], depth=0.12)
        bmesh.ops.translate(t, vec=Vector((c.x, c.y, FZ)), verts=t.verts[:])
        taglia(ob, t)
    # dopo i tagli: sottoscocca e filetto (pezzi chiusi che non toccano i buchi)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    tornio(bm, [(0.20, 0.648), (0.71, FZ - 0.05), (0.71, FZ - 0.035), (0.20, 0.662)], 0, 64)
    tor = bmesh.new()
    rr, tr, nA, nB = a0 + 0.0015, 0.0032, 64, 6
    anelli = [[tor.verts.new(((rr + tr * math.cos(b)) * math.cos(a), (rr + tr * math.cos(b)) * math.sin(a),
                              ANELLO_Z - 0.0035 + tr * math.sin(b)))
               for b in (2 * math.pi * j / nB for j in range(nB))] for a in (2 * math.pi * i / nA for i in range(nA))]
    for i in range(nA):
        for j in range(nB):
            tor.faces.new((anelli[i][j], anelli[(i + 1) % nA][j], anelli[(i + 1) % nA][(j + 1) % nB],
                           anelli[i][(j + 1) % nB]))
    bmesh.ops.recalc_face_normals(tor, faces=tor.faces[:])
    unisci(bm, tor, 1)
    me = ob.data
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=SMOOTH)
    except AttributeError:
        pass


def bordo(M):
    """Bordo imbottito di pelle nera: largo 11 cm, appoggiato sull'anello, gonfio in alto (cima a 79 cm)."""
    prof = arrotonda([(BORDO_IN, FZ + 0.004), (BORDO_IN - 0.002, FZ + 0.024), (0.70, FZ + 0.036),
                      (0.735, FZ + 0.041), (0.775, FZ + 0.034), (R_TAV, FZ + 0.006), (R_TAV - 0.002, FZ - 0.035),
                      (0.785, FZ - 0.055), (0.74, FZ - 0.062), (0.70, FZ - 0.05)], 0.014, 2)
    bm = bmesh.new()
    tornio(bm, prof, 0, 64)
    oggetto('bordo', bm, [M['pelle']])


def panno(M):
    """Disco del panno, UV da 0 a 1 sul quadrato ±PANNO_R (il disegno è in textures/poker_panno.png)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    n = 128
    f = bm.faces.new([bm.verts.new((PANNO_R * math.cos(2 * math.pi * i / n), PANNO_R * math.sin(2 * math.pi * i / n),
                                    FZ)) for i in range(n)])
    for l in f.loops:
        c = l.vert.co
        l[uv].uv = ((c.x + PANNO_R) / (2 * PANNO_R), (c.y + PANNO_R) / (2 * PANNO_R))
    bmesh.ops.triangulate(bm, faces=[f])
    oggetto('panno', bm, [M['panno']], liscio=False)


def portabicchieri(M):
    """Sei coppe d'ottone nei buchi dell'anello, col labbro appoggiato sopra (1 mm dentro l'anello)."""
    bm = bmesh.new()
    p = COPPA['parete']
    prof = [(0.0, -0.052), (p, -0.052), (p, -0.001), (0.046, -0.001), (0.0472, 0.0006), (0.0455, 0.002),
            (0.0365, 0.002), (0.034, -0.002), (0.034, -0.048), (0.0, -0.048)]
    for k in range(POSTI):
        c = punto(COPPA['r'], ang(k) + COPPA['da'])
        tornio(bm, prof, 0, 20, (c.x, c.y, ANELLO_Z))
    oggetto('portabicchieri', bm, [M['ottone']])


def bicchieri(M):
    """Un bicchiere basso di whisky in ogni portabicchieri (vetro spesso, due dita di whisky): uno per posto
    (bicchiere_tavolo_<k>, origine al centro della coppa), così il barman toglie solo quello del posto dove porta il
    cocktail."""
    vetro = [(0.0, 0.0), (0.030, 0.0), (0.0315, 0.003), (0.0325, 0.085), (0.0318, 0.0858), (0.0305, 0.085),
             (0.029, 0.012), (0.0, 0.012)]
    liquido = [(0.0, 0.0125), (0.02895, 0.0125), (0.0294, 0.042), (0.0, 0.042)]
    for k in range(POSTI):
        bm = bmesh.new()
        c = punto(COPPA['r'], ang(k) + COPPA['da'])
        tornio(bm, vetro, 0, 16, (0, 0, 0))
        tornio(bm, liquido, 1, 16, (0, 0, 0))
        oggetto('bicchiere_tavolo_%d' % k, bm, [M['vetro'], M['whisky']], loc=(c.x, c.y, ANELLO_Z - 0.0475))


def bottone(M):
    """Bottone del mazziere: dischetto bianco con la «B» di Binottoland in rilievo (si legge da -Y)."""
    bm = bmesh.new()
    tornio(bm, [(0.0, 0.0), (0.026, 0.0), (0.028, 0.002), (0.028, 0.007), (0.026, 0.009), (0.0, 0.009)], 0, 40)
    font = None
    for f in ('C:/Windows/Fonts/georgiab.ttf', 'C:/Windows/Fonts/georgia.ttf'):
        if os.path.exists(f):
            font = bpy.data.fonts.load(f, check_existing=True)
            break
    cu = bpy.data.curves.new('_b', 'FONT')
    cu.body = 'B'
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.size = 0.032
    cu.extrude = 0.001
    cu.resolution_u = 3
    if font:
        cu.font = font
    to = bpy.data.objects.new('_b', cu)
    bpy.context.scene.collection.objects.link(to)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(to.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(to, do_unlink=True)
    bpy.data.curves.remove(cu)
    t = bmesh.new()
    t.from_mesh(me)
    bpy.data.meshes.remove(me)
    bmesh.ops.translate(t, vec=Vector((0, 0, 0.0095)), verts=t.verts[:])
    unisci(bm, t, 1)
    c = punto(0.40, ang(0) - 0.30, FZ + 0.0005)
    oggetto('bottone', bm, [M['bianco'], M['scritta']], loc=tuple(c), liscio=False)


# ---------------------------------------------------------------- poltroncine
def base_sedia(M, k, p):
    """Base ferma: stella a 5 razze d'ottone con le rotelle nere, colonna del gas d'ottone fino al perno."""
    bm = bmesh.new()
    tornio(bm, [(0.0, 0.075), (0.055, 0.075), (0.06, 0.09), (0.055, 0.15), (0.0, 0.15)], 0, 16)  # mozzo
    tornio(bm, [(0.0, 0.148), (0.022, 0.148), (0.022, PERNO + 0.005), (0.0, PERNO + 0.005)], 0, 12)  # colonna
    tornio(bm, [(0.0, 0.16), (0.034, 0.16), (0.034, 0.27), (0.028, 0.28), (0.0, 0.28)], 0, 16)  # guaina
    for i in range(5):
        a = 2 * math.pi * i / 5 + math.pi / 2
        u = Vector((math.cos(a), math.sin(a), 0))
        s = Vector((-u.y, u.x, 0))
        razza = bmesh.new()
        # razza: sezione larga alla radice e stretta in punta, scende verso la punta
        pts = []
        for r, z0, z1, w in ((0.045, 0.085, 0.135, 0.028), (0.29, 0.062, 0.082, 0.016)):
            c = u * r
            pts.append([razza.verts.new(c + s * sx * w + Vector((0, 0, z))) for sx, z in
                        ((-1, z0), (1, z0), (1, z1), (-1, z1))])
        a_, b_ = pts
        razza.faces.new(list(reversed(a_)))
        razza.faces.new(b_)
        for j in range(4):
            jj = (j + 1) % 4
            razza.faces.new((a_[j], a_[jj], b_[jj], b_[j]))
        bmesh.ops.recalc_face_normals(razza, faces=razza.faces[:])
        bmesh.ops.bevel(razza, geom=razza.edges[:], offset=0.004, segments=2, profile=0.5, affect='EDGES',
                        clamp_overlap=True)
        unisci(bm, razza, 0)
        # forcella d'ottone e rotella nera (asse lungo s)
        c = u * 0.275
        forc = bmesh.new()
        bmesh.ops.create_cube(forc, size=1.0)
        bmesh.ops.scale(forc, vec=Vector((0.03, 0.03, 0.03)), verts=forc.verts[:])
        bmesh.ops.rotate(forc, verts=forc.verts[:], cent=Vector(), matrix=Matrix.Rotation(a, 3, 'Z'))
        bmesh.ops.translate(forc, vec=c + Vector((0, 0, 0.055)), verts=forc.verts[:])
        unisci(bm, forc, 0)
        ruota = bmesh.new()
        bmesh.ops.create_cone(ruota, cap_ends=True, segments=10, radius1=0.025, radius2=0.025, depth=0.022)
        rot = Vector((0, 0, 1)).rotation_difference(s).to_matrix()
        bmesh.ops.rotate(ruota, verts=ruota.verts[:], cent=Vector(), matrix=rot)
        bmesh.ops.translate(ruota, vec=c + Vector((0, 0, 0.025)), verts=ruota.verts[:])
        unisci(bm, ruota, 1)
    oggetto('sedia_base_%d' % k, bm, [M['ottone'], M['opaco']], loc=(p.x, p.y, 0))


def smooth01(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def poltroncina(M, k, p):
    """Poltroncina a pozzetto: guscio di velluto rosso trapuntato a rombi dentro e fuori, schienale alto dietro che
    scende sui braccioli, cuscino tondo. Origine sul perno; il davanti (+Y locale) verso il tavolo."""
    bm = bmesh.new()
    tornio(bm, [(0.0, 0.0), (0.12, 0.0), (0.12, 0.035), (0.0, 0.035)], 1, 24)  # piastra sotto
    tornio(bm, [(0.0, 0.028), (0.205, 0.028), (0.215, 0.04), (0.0, 0.04)], 1, 40)  # fondo del sedile
    if LISCIO:  # cuscino col fianco tondo (mezza ellisse), senza la piega che si vedeva come uno spigolo
        fianco = [(0.203 + 0.03 * math.cos(t), 0.0725 + 0.0405 * math.sin(t))
                  for t in (math.pi * (k / 12 - 0.5) for k in range(13))]
        tornio(bm, [(0.0, 0.032)] + fianco + [(0.15, 0.1155), (0.1, 0.117), (0.0, 0.118)], 0, 28)
    else:
        tornio(bm, [(0.0, 0.032), (0.2, 0.032), (0.226, 0.042), (0.233, 0.07), (0.228, 0.1), (0.2, 0.113),
                    (0.1, 0.117), (0.0, 0.118)], 0, 28)  # cuscino
    # guscio: sezione (raggio, altezza) fatta girare attorno al dietro (-Y) fino a 128 gradi per parte. Davanti, dove ci
    # si siede, i braccioli scendono un po' e finiscono con una punta arrotondata: le ultime sezioni si stringono verso il
    # loro centro (prima il guscio finiva con un taglio dritto e piatto, spesso 6 cm: segnalato dal proprietario)
    n, NI, NO = 28, 9, 9
    RI, RO, RT = 0.236, 0.300, 0.032
    fi_fine = math.radians(128)
    punta = [(4, 0.94), (7, 0.8), (9.5, 0.58), (11, 0.3), (11.6, 0.08)]  # gradi oltre la fine e quanto resta
    giri = ([(-fi_fine - math.radians(dd), s) for dd, s in reversed(punta)]
            + [(-fi_fine + 2 * fi_fine * i / n, 1.0) for i in range(n + 1)]
            + [(fi_fine + math.radians(dd), s) for dd, s in punta])

    def sezione(fi):
        a = min(abs(fi), fi_fine)
        ztop = 0.26 + 0.18 * smooth01((math.radians(115) - a) / math.radians(70))
        ztop -= 0.045 * smooth01((a - math.radians(105)) / math.radians(23))  # il bracciolo scende verso l'ingresso
        zt = ztop - 0.035
        sez = []  # (raggio, z)
        for j in range(NI):
            sez.append((RI, 0.07 + (zt - 0.07) * j / (NI - 1)))
        for j in range(1, 6):
            t = math.pi - math.pi * j / 6
            sez.append((RI + RT + RT * math.cos(t), zt + RT * math.sin(t)))
        for j in range(NO):
            sez.append((RO, zt - (zt - 0.05) * j / (NO - 1)))
        sez.append((0.288, 0.022))
        sez.append((0.255, 0.03))
        return sez

    g = bmesh.new()
    anelli = []
    for fi, s in giri:
        d = Vector((math.sin(fi), -math.cos(fi), 0))
        sez = sezione(fi)
        if s < 1.0:  # la punta: la sezione si stringe verso il suo centro
            rc = sum(r for r, _ in sez) / len(sez)
            zc = sum(z for _, z in sez) / len(sez)
            sez = [(rc + (r - rc) * s, zc + (z - zc) * s) for r, z in sez]
        anello = []
        for r, z in sez:
            anello.append((g.verts.new(d * r + Vector((0, 0, z))), fi * r / ROMBO[0], z / ROMBO[1]))
        anelli.append(anello)
    n = len(anelli) - 1
    # UV: u lungo il giro (in rombi), v in altezza (in rombi): il rilievo dei rombi è in textures/velluto_rombi_*.png
    uv = g.loops.layers.uv.verify()
    m = len(anelli[0])
    for i in range(n):
        for j in range(m):
            jj = (j + 1) % m
            q = (anelli[i][j], anelli[i + 1][j], anelli[i + 1][jj], anelli[i][jj])
            f = g.faces.new([x[0] for x in q])
            for l, x in zip(f.loops, q):
                l[uv].uv = (x[1], x[2])
    for i in (0, n):
        # tappo: la sezione è convessa, quindi un ventaglio dal centro (niente triangoli schiacciati sulle righe dritte)
        f = g.faces.new([x[0] for x in anelli[i]])
        for l, x in zip(f.loops, anelli[i]):
            l[uv].uv = (x[1], x[2])
        bmesh.ops.poke(g, faces=[f])
    bmesh.ops.recalc_face_normals(g, faces=g.faces[:])
    for f in g.faces:
        f.material_index = 2
    me = bpy.data.meshes.new('_tmp')
    g.to_mesh(me)
    g.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    o = oggetto('sedia_%d' % k, bm, [M['velluto'], M['opaco'], M['trapunta']], loc=(p.x, p.y, PERNO))
    o.rotation_euler = (0, 0, ang(k) + math.pi / 2)


def sedie(M):
    for k in range(POSTI):
        p = punto(SEDIA_R, ang(k))
        base_sedia(M, k, p)
        poltroncina(M, k, p)


def segnaposto(M):
    """Vuoti per il gioco: dove vanno carte, puntata, pila di fiches e bottone di ogni posto; -Y locale verso chi
    siede (così le carte si leggono dal suo posto)."""
    def vuoto(nome, c, giro, forma='PLAIN_AXES', mis=0.04):
        togli(nome)
        o = bpy.data.objects.new(nome, None)
        o.empty_display_type = forma
        o.empty_display_size = mis
        collezione().objects.link(o)
        o.parent = radice()
        o.location = c
        o.rotation_euler = (0, 0, giro)
        return o
    for k in range(POSTI):
        a = ang(k)
        g = a + math.pi / 2
        vuoto('carte_%d' % k, punto(0.43, a, FZ), g, 'ARROWS', 0.05)
        vuoto('puntata_%d' % k, punto(0.33, a, FZ), g, 'CIRCLE', 0.03)
        vuoto('pila_%d' % k, punto(0.46, a + 0.26, FZ), g, 'CIRCLE', 0.03)
        vuoto('bottone_%d' % k, punto(0.40, a - 0.30, FZ), g, 'CIRCLE', 0.03)
    vuoto('centro_carte', Vector((0, 0, FZ)), 0.0, 'ARROWS', 0.08)
    vuoto('piatto', Vector((0, 0.13, FZ)), 0.0, 'CIRCLE', 0.05)


# i bicchieri di whisky nei portabicchieri non ci sono più (scelta del proprietario, 8 dicembre 2026: sul tavolo solo
# quello che si ordina al barman); la funzione resta per chi li volesse rivedere
PEZZI = {'gambe': gambe, 'piano': piano, 'bordo': bordo, 'panno': panno, 'portabicchieri': portabicchieri,
         'bottone': bottone, 'sedie': sedie, 'segnaposto': segnaposto}


# ---------------------------------------------------------------- controllo
def controlla(col=None):
    """Facce nulle, bordi aperti, facce coincidenti o a meno di 0,3 mm (tra pezzi diversi, o nello stesso pezzo con
    verso opposto). Le facce si raggruppano per piano, così il controllo resta svelto anche con tanti triangoli.
    col: la collezione da controllare (di base quella del tavolo; la usa anche sala_poker_build.py)."""
    bpy.context.view_layer.update()
    obs = [o for o in (col or collezione()).all_objects if o.type == 'MESH']
    esito = {}
    gruppi = {}
    for o in obs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.transform(o.matrix_world)
        bm.normal_update()  # transform non rifà le normali: senza, i pezzi girati danno falsi allarmi
        nulle = sum(1 for f in bm.faces if f.calc_area() < 1e-8)
        aperti = sum(1 for e in bm.edges if not e.is_manifold)
        esito[o.name] = {'triangoli': sum(len(f.verts) - 2 for f in bm.faces), 'nulle': nulle, 'bordi aperti': aperti}
        for f in bm.faces:
            if f.calc_area() < 1e-6:
                continue
            no = f.normal.copy()
            # verso canonico: la prima componente non nulla positiva
            s = next((1 if c > 0 else -1) for c in no if abs(c) > 1e-6)
            nc = no * s
            c = f.calc_center_median()
            dist = nc.dot(c)
            chiave = (round(nc.x, 3), round(nc.y, 3), round(nc.z, 3))
            vs = [v.co.copy() for v in f.verts]
            mn = Vector([min(v[i] for v in vs) for i in range(3)])
            mx = Vector([max(v[i] for v in vs) for i in range(3)])
            gruppi.setdefault((chiave, round(dist / 0.0003)), []).append((o.name, no, dist, mn, mx, c))
        bm.free()
    vicine = []
    for (chiave, b), lista in gruppi.items():
        altre = list(lista)
        for db in (1,):
            altre += gruppi.get((chiave, b + db), [])
        for i in range(len(lista)):
            n1, no1, d1, mn1, mx1, c1 = lista[i]
            for j in range(i + 1, len(altre)):
                n2, no2, d2, mn2, mx2, c2 = altre[j]
                if abs(d2 - d1) > 0.0003:
                    continue
                if n1 == n2 and no1.dot(no2) > 0:
                    continue
                if all(mn1[q] < mx2[q] - 1e-5 and mn2[q] < mx1[q] - 1e-5 for q in range(3) if abs(no1[q]) < 0.9):
                    vicine.append((n1, tuple(round(x, 3) for x in c1), n2, tuple(round(x, 3) for x in c2)))
    totale = sum(e['triangoli'] for e in esito.values())
    return esito, vicine, len(vicine), totale


def costruisci(pezzi=None):
    M = mat()
    for nome in pezzi or PEZZI:
        PEZZI[nome](M)
    return controlla()


# ---------------------------------------------------------------- disegno del panno (textures/poker_panno.png)
def disegna_panno():
    """Panno rosso con le fibre, righe d'oro (cerchio delle carte comuni, fascia delle scritte, righe tra i posti,
    cerchio vicino al bordo), «BINOTTOLAND» verso il posto 0 e «TEXAS HOLD'EM» verso il posto 3, i semi ai lati.
    Camera dall'alto sul quadrato ±PANNO_R, 2048 punti."""
    out = os.path.join(TEX, 'poker_panno.png')
    main = bpy.context.scene
    sc = bpy.data.scenes.get('poker_panno') or bpy.data.scenes.new('poker_panno')
    for o in list(sc.collection.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    ORO = (0.62, 0.42, 0.13)

    def emissione(nome, costruisci_colore):
        m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
        m.use_nodes = True
        nt = m.node_tree
        for x in list(nt.nodes):
            nt.nodes.remove(x)
        e = nt.nodes.new('ShaderNodeEmission')
        costruisci_colore(nt, e.inputs['Color'])
        u = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(e.outputs[0], u.inputs['Surface'])
        return m

    def fibre(nt, inp):
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n1 = nt.nodes.new('ShaderNodeTexNoise')
        n1.inputs['Scale'].default_value = 520.0
        n1.inputs['Detail'].default_value = 6.0
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = 3.0
        n2.inputs['Detail'].default_value = 1.0
        nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
        nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMath')
        mx.operation = 'MULTIPLY_ADD'
        nt.links.new(n1.outputs['Fac'], mx.inputs[0])
        mx.inputs[1].default_value = 0.55
        nt.links.new(n2.outputs['Fac'], mx.inputs[2])
        r = nt.nodes.new('ShaderNodeValToRGB')
        el = r.color_ramp.elements
        el[0].position, el[0].color = 0.35, (0.115, 0.006, 0.009, 1)
        el[1].position, el[1].color = 0.85, (0.20, 0.012, 0.016, 1)
        nt.links.new(mx.outputs[0], r.inputs['Fac'])
        nt.links.new(r.outputs['Color'], inp)

    m_panno = emissione('pkp_panno', fibre)
    m_oro = emissione('pkp_oro', lambda nt, inp: setattr(inp, 'default_value', (*ORO, 1)))

    def metti(nome, bm, m, z):
        me = bpy.data.meshes.new(nome)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(m)
        o = bpy.data.objects.new(nome, me)
        o.location.z = z
        sc.collection.objects.link(o)
        return o

    def fascia(r0, r1, seg=256):
        bm = bmesh.new()
        rows = [[bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), 0))
                 for r in (r0, r1)] for k in range(seg)]
        for k in range(seg):
            bm.faces.new((rows[k][0], rows[(k + 1) % seg][0], rows[(k + 1) % seg][1], rows[k][1]))
        return bm

    def riga(a, r0, r1, lw):
        bm = bmesh.new()
        u = Vector((math.cos(a), math.sin(a), 0))
        s = Vector((-u.y, u.x, 0)) * lw / 2
        bm.faces.new([bm.verts.new(v) for v in (u * r0 - s, u * r1 - s, u * r1 + s, u * r0 + s)])
        return bm

    L = 0.004  # spessore delle righe
    bm = bmesh.new()
    E = PANNO_R + 0.01
    bm.faces.new([bm.verts.new(v) for v in ((-E, -E, 0), (E, -E, 0), (E, E, 0), (-E, E, 0))])
    metti('fondo', bm, m_panno, 0.0)
    for r, lw in ((0.205, L), (0.215, L * 0.5), (0.30, L * 0.5), (0.31, L), (0.53, L)):
        metti('cerchio', fascia(r - lw / 2, r + lw / 2), m_oro, 0.002)
    for k in range(POSTI):  # righe che dividono i posti
        metti('riga', riga(ang(k) + math.pi / POSTI, 0.31, 0.53, L), m_oro, 0.002)

    def carattere(*nomi):
        for f in nomi:
            if os.path.exists(f):
                return bpy.data.fonts.load(f, check_existing=True)
        return None

    serif = carattere('C:/Windows/Fonts/georgiab.ttf', 'C:/Windows/Fonts/georgia.ttf', 'C:/Windows/Fonts/times.ttf')
    simboli = carattere('C:/Windows/Fonts/seguisym.ttf')

    def scritta_ad_arco(testo, r, alto, giro, font, spazio=1.0):
        """Scritta sull'arco di raggio r (base sull'arco, lettere verso il centro), centrata sull'angolo giro+(-90°):
        si legge da chi siede da quella parte."""
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body = testo
        cu.align_x = 'CENTER'
        cu.size = alto
        cu.space_character = spazio
        if font:
            cu.font = font
        to = bpy.data.objects.new('t', cu)
        sc.collection.objects.link(to)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(to.evaluated_get(dg), depsgraph=dg)
        bpy.data.objects.remove(to, do_unlink=True)
        for v in me.vertices:
            a = v.co.x / r
            rr = r - v.co.y
            x, y = rr * math.sin(a), -rr * math.cos(a)
            c, s = math.cos(giro), math.sin(giro)
            v.co = (x * c - y * s, x * s + y * c, 0.0)
        me.materials.append(m_oro)
        o = bpy.data.objects.new('scritta', me)
        o.location.z = 0.003
        sc.collection.objects.link(o)

    scritta_ad_arco('BINOTTOLAND', 0.268, 0.038, 0.0, serif, 1.25)
    scritta_ad_arco("TEXAS HOLD'EM", 0.268, 0.034, math.pi, serif, 1.15)
    if simboli:
        scritta_ad_arco('\u2660  \u2665', 0.262, 0.05, math.pi / 2, simboli, 1.0)
        scritta_ad_arco('\u2663  \u2666', 0.262, 0.05, -math.pi / 2, simboli, 1.0)

    cam_d = bpy.data.cameras.get('cam_pk') or bpy.data.cameras.new('cam_pk')
    cam_d.type = 'ORTHO'
    cam_d.ortho_scale = 2 * PANNO_R
    cam = bpy.data.objects.new('cam_pk', cam_d)
    cam.location = (0, 0, 1)
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x = sc.render.resolution_y = 2048
    sc.render.resolution_percentage = 100
    try:
        sc.render.engine = 'CYCLES'
        sc.cycles.samples = 16
        sc.cycles.use_denoising = False
        sc.cycles.device = 'CPU'
    except (TypeError, AttributeError):
        pass
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.get('nero') or bpy.data.worlds.new('nero')
    sc.render.filepath = out
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    if bpy.context.window:
        bpy.context.window.scene = sc
        bpy.ops.render.render(write_still=True)
        bpy.context.window.scene = main
    else:
        bpy.ops.render.render(write_still=True, scene=sc.name)
    # la scena del disegno non serve più nel file
    for o in list(sc.collection.objects):
        d = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if isinstance(d, bpy.types.Mesh) and d.users == 0:
            bpy.data.meshes.remove(d)
    bpy.data.scenes.remove(sc)
    return out


def esporta():
    glb = os.path.join(REPO, 'public', 'lobby3d', 'models', 'poker.glb')
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for o in collezione().objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_tangents=True, export_image_format='JPEG', export_jpeg_quality=88)
    return glb, os.path.getsize(glb)


def misure():
    righe = ['POSTI (sedie) ' + str([tuple(round(c, 3) for c in punto(SEDIA_R, ang(k)).xy) for k in range(POSTI)])]
    for nome in ('carte', 'puntata', 'pila', 'bottone'):
        righe.append(nome.upper() + ' ' + str([tuple(round(c, 3) for c in bpy.data.objects['%s_%d' % (nome, k)].location.xy)
                                               for k in range(POSTI)]))
    righe.append('PANNO r %.3f a %.2f m; bordo r %.2f; perno sedie %.2f' % (PANNO_R, FZ, R_TAV, PERNO))
    return '\n'.join(righe)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if 'salva' in argv:
        # file vuoto: tolgo cubo, camera e luce della partenza
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.context.scene.unit_settings.system = 'METRIC'
        disegna_panno()
        disegna_trapunta()
        print('CONTROLLO', costruisci())
        print(misure())
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(REPO, 'blender', 'poker.blend'))
        print('GLB', esporta())
    else:
        print(costruisci())
