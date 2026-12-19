# Freccette (richiesta del proprietario, 19 dicembre 2026, con la sua foto della sala biliardo segnata a mano).
# Allestimento «locale moderno» (scelta del proprietario dopo la ricerca sugli angoli veri, docs/freccette.md):
# parete a doghe di legno scuro con la stoffa nera dietro, bersaglio con le misure ufficiali nell'anello nero, anello
# di luce LED a 360° con le tre telecamere che contano i punti, schermo grande automatico a destra, insegna al neon
# «Freccette» sulle doghe, striscia LED calda in cima, mensolina col portafreccette, tappeto con la pedana di tiro.
# Niente cornici dorate (negli angoli veri non ci sono). Nel gioco andrà sul muro sud della sala biliardo, tra
# l'angolo dell'arco del bowling e il quadro «Carambola» (che si sposta più a destra).
#
# Si lancia nel Blender aperto (o in sottofondo: blender -b -P freccette_build.py):
#   CARTELLA = r"...\blender"; exec(open(CARTELLA + r"\freccette_build.py", encoding="utf-8").read())
# Rifà da capo le collezioni «Freccette» e «Freccette anteprima» (gli altri oggetti non li tocca). Le immagini
# (bersaglio, noce) le disegna lo script in blender/textures/freccette_*.jpg.
#
# Coordinate: il muro è il piano y = 0, la stanza sta verso -y (il davanti dei modelli guarda -Y, nel gioco +z),
# x = 0 è il centro del bersaglio, z = 0 il pavimento. Chi tira guarda verso +y: lo schermo è alla sua destra (+x).
# La freccia «freccia» ha l'origine sulla punta e il corpo verso +y.
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

# ---------------------------------------------------------------- misure ufficiali (metri; WDF e PDC)
H_BULL = 1.73  # centro del bersaglio da terra
OCHE = 2.37  # dalla faccia del bersaglio alla pedana (lato dei piedi)
R_BERSAGLIO = 0.451 / 2  # bersaglio intero (451 mm)
SPESSORE_BERSAGLIO = 0.038
# raggi interni degli anelli (dal centro): bull 12,7 mm, 25 31,8 mm, tripla 99-107, doppia 162-170
R_BULL, R_25 = 0.0127 / 2, 0.0318 / 2
R_TRIPLA, R_TRIPLA_F = 0.099, 0.107
R_DOPPIA, R_DOPPIA_F = 0.162, 0.170
R_FILO = 0.0006  # filo tondo da 1,2 mm
NUMERI = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]  # in senso orario dal 20 in alto
R_NUMERI = 0.197
# parete a doghe: stoffa nera su 1 cm di pannello, doghe di 4,5 cm con 1,5 cm d'aria, spesse 2 cm
NIC_X0, NIC_X1, NIC_Z1 = -1.20, 1.95, 3.05
Y_STOFFA = -0.010
Y_DOGHE = -0.030
# bersaglio: disco nero dietro, anello di gomma, bersaglio; faccia a 7,8 cm dal muro
Y_BASE = Y_DOGHE - 0.010
Y_FACCIA = Y_BASE - SPESSORE_BERSAGLIO
Y_OCHE = Y_FACCIA - OCHE  # lato della pedana dove stanno le punte dei piedi
R_CONTORNO = 0.36  # anello nero di gomma attorno al bersaglio (72 cm, come quelli da gara)
R_LUCE_DENTRO, R_LUCE_FUORI = 0.364, 0.392  # anello di luce (78 cm, come il Winmau Plasma da 74)
Y_LUCE = Y_FACCIA - 0.048  # bordo davanti dell'anello di luce, 5 cm davanti al bersaglio
TV_X, TV_Z, TV_L, TV_H = 1.20, 1.82, 0.968, 0.556  # schermo da 43 pollici, 16:9
INS_X, INS_Z = (NIC_X0 + NIC_X1) / 2, 2.66  # insegna al neon sulle doghe

CARTELLA = globals().get("CARTELLA") or (os.path.dirname(bpy.data.filepath) if bpy.data.filepath else
                                          os.path.dirname(os.path.abspath(__file__)))
TEXTURES = os.path.join(CARTELLA, "textures")
os.makedirs(TEXTURES, exist_ok=True)

# ---------------------------------------------------------------- collezioni
radice = bpy.context.scene.collection


def collezione(nome, padre=None):
    c = bpy.data.collections.get(nome)
    if c is None:
        c = bpy.data.collections.new(nome)
        (padre or radice).children.link(c)
    return c


for nome in ("Freccette", "Freccette anteprima"):
    vecchia = bpy.data.collections.get(nome)
    if vecchia:
        for c in [vecchia] + list(vecchia.children_recursive):
            for o in list(c.objects):
                bpy.data.objects.remove(o, do_unlink=True)
        for c in list(vecchia.children_recursive):
            bpy.data.collections.remove(c)
        bpy.data.collections.remove(vecchia)
for coll_dati in (bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.materials, bpy.data.images):
    for d in list(coll_dati):
        if d.users == 0:
            coll_dati.remove(d)

TUTTO = collezione("Freccette")
C_PARETE = collezione("Freccette parete", TUTTO)  # doghe, mensola, striscia LED, insegna
C_BERSAGLIO = collezione("Freccette bersaglio", TUTTO)  # bersaglio, anello di gomma, anello di luce, telecamere
C_SCHERMO = collezione("Freccette schermo", TUTTO)
C_PEDANA = collezione("Freccette pedana", TUTTO)  # tappeto, pedana, portafreccette
C_FRECCIA = collezione("Freccette freccia", TUTTO)
ANTEPRIMA = collezione("Freccette anteprima")  # muro, pavimento, luci, freccette e schermo di esempio: non si esporta


# ---------------------------------------------------------------- colori e materiali
def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def materiale(nome, colore, ruvido=0.5, metallo=0.0, emissione=None, forza=1.0, immagine=None, rilievo=0.0,
              vernice=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (400, 0)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    b.inputs["Base Color"].default_value = (*lin(colore), 1)
    b.inputs["Roughness"].default_value = ruvido
    b.inputs["Metallic"].default_value = metallo
    if vernice:
        b.inputs["Coat Weight"].default_value = vernice
        b.inputs["Coat Roughness"].default_value = 0.05
    if emissione:
        b.inputs["Emission Color"].default_value = (*lin(emissione), 1)
        b.inputs["Emission Strength"].default_value = forza
    if immagine is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = immagine
        t.location = (-400, 0)
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        if rilievo:  # il rilievo dall'immagine stessa (si vede in Blender; nel gioco lo fa il codice)
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = rilievo
            bump.inputs["Distance"].default_value = 0.0004
            nt.links.new(t.outputs["Color"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    m.diffuse_color = (*lin(colore), 1)
    return m


def salva_immagine(nome, rgb):
    """rgb: array (alto, largo, 3) in sRGB 0-1, riga 0 in basso. Salva un JPEG in textures/ e lo ricarica."""
    alto, largo = rgb.shape[:2]
    percorso = os.path.join(TEXTURES, nome + ".jpg")
    img = bpy.data.images.new(nome, largo, alto)
    rgba = np.ones((alto, largo, 4), np.float32)
    rgba[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = percorso
    img.file_format = "JPEG"
    try:
        img.save(quality=90)
    except TypeError:
        img.save()
    bpy.data.images.remove(img)
    return bpy.data.images.load(percorso, check_existing=False)


rng = np.random.default_rng(20261219)


def sfoca(a, passi=1):
    for _ in range(passi):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


def hexrgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def immagine_bersaglio(n=2048):
    """La faccia del bersaglio: settori, anelli e la grana della fibra di sisal (punti chiari e scuri)."""
    s = (np.arange(n, dtype=np.float32) + 0.5) / n * 2 - 1
    x, z = np.meshgrid(s * R_BERSAGLIO, s * R_BERSAGLIO)  # riga 0 = in basso
    r = np.hypot(x, z)
    ang = np.degrees(np.arctan2(z, x))
    settore = (np.floor(((90 - ang) % 360 + 9) / 18).astype(int)) % 20
    scuro = settore % 2 == 0  # il 20 è nero
    NERO, CREMA, ROSSO, VERDE = hexrgb("#1c1b19"), hexrgb("#e3d5b5"), hexrgb("#b3242a"), hexrgb("#1d7640")
    img = np.empty((n, n, 3), np.float32)
    img[:] = NERO
    singolo = np.where(scuro[..., None], NERO, CREMA)
    anello = np.where(scuro[..., None], ROSSO, VERDE)
    img = np.where((r < R_DOPPIA_F)[..., None], anello, img)
    img = np.where((r < R_DOPPIA)[..., None], singolo, img)
    img = np.where((r < R_TRIPLA_F)[..., None], anello, img)
    img = np.where((r < R_TRIPLA)[..., None], singolo, img)
    img = np.where((r < R_25)[..., None], VERDE, img)
    img = np.where((r < R_BULL)[..., None], ROSSO, img)
    # fibra: tante punte di fibre viste di testa (grana fine) più qualche ciuffo più chiaro o più scuro
    fine = rng.random((n, n), dtype=np.float32)
    ciuffi = sfoca(rng.random((n, n), dtype=np.float32), 4)
    ciuffi = (ciuffi - ciuffi.mean()) / (ciuffi.std() + 1e-6)
    luce = 0.86 + 0.22 * fine + 0.05 * ciuffi
    luce = np.where(fine < 0.06, luce * 0.72, luce)  # i buchini fra le fibre
    img *= luce[..., None]
    img = np.where((r > R_BERSAGLIO * 0.995)[..., None], NERO * 0.6, img)
    return img


def immagine_noce(n=512):
    """Noce: venature lunghe in orizzontale, ondulate; si ripete."""
    yy, xx = np.meshgrid(np.arange(n, dtype=np.float32) / n, np.arange(n, dtype=np.float32) / n, indexing="ij")
    onda = sfoca(rng.random((n, n), dtype=np.float32), 6)
    onda = (onda - onda.mean()) / (onda.std() + 1e-6)
    v = np.sin((yy * 38 + 0.35 * np.sin(xx * 2 * np.pi * 2) + 0.25 * onda) * 2 * np.pi)
    fibra = sfoca(rng.random((n, n), dtype=np.float32), 1)
    t = 0.5 + 0.3 * v + 0.25 * (fibra - 0.5)
    chiaro, scuro = hexrgb("#6a4126"), hexrgb("#2e1a10")
    return scuro + (chiaro - scuro) * np.clip(t, 0, 1)[..., None]


IMG_BERSAGLIO = salva_immagine("freccette_bersaglio", immagine_bersaglio())
IMG_NOCE = salva_immagine("freccette_noce", immagine_noce())

M_BERSAGLIO = materiale("bersaglio_sisal", "#ffffff", 0.92, immagine=IMG_BERSAGLIO, rilievo=0.25)
M_BORDO = materiale("bersaglio_bordo", "#141414", 0.45, 0.6)
M_FILI = materiale("bersaglio_fili", "#e4e6e8", 0.18, 1.0)
M_CONTORNO = materiale("freccette_contorno", "#0e0e0e", 0.88)
M_NOCE = materiale("freccette_noce", "#ffffff", 0.35, immagine=IMG_NOCE, vernice=0.4)
M_STOFFA = materiale("freccette_stoffa", "#0b0b0c", 0.95)  # feltro nero dietro le doghe
M_NERO_OPACO = materiale("freccette_nero_opaco", "#121214", 0.55)  # anello di luce, telecamere, staffe
M_OTTONE = materiale("freccette_ottone", "#c9a45e", 0.28, 1.0)  # ottone delle finiture del club
M_INCISO = materiale("freccette_inciso", "#2a1c0c", 0.6)
M_LUCE = materiale("freccette_luce_anello", "#ffffff", 0.3, emissione="#f6f8ff", forza=12)  # LED bianchi freddi
M_STRISCIA = materiale("freccette_striscia_led", "#ffd9a0", 0.3, emissione="#ffc887", forza=6)  # LED caldi in cima
M_OBIETTIVO = materiale("freccette_obiettivo", "#05070c", 0.05, vernice=1.0)
M_SPIA = materiale("freccette_spia", "#ff2a2a", 0.3, emissione="#ff2a2a", forza=6)
M_CASSA = materiale("schermo_cornice", "#0d0d0f", 0.3, vernice=0.6)
M_SCHERMO = materiale("tabellone_schermo", "#04070f", 0.15, emissione="#0a1734", forza=1.0)  # lo disegna il gioco
M_NEON_SCRITTA = materiale("insegna_neon", "#ffe1a5", 0.3, emissione="#ffe1a5", forza=4)  # il crema del «Biliardo»
M_NEON_ROSSO = materiale("insegna_neon_rosso", "#ff3a44", 0.3, emissione="#ff3a44", forza=4)
M_NEON_VERDE = materiale("insegna_neon_verde", "#33e07a", 0.3, emissione="#33e07a", forza=4)
M_GOMMA = materiale("freccette_tappeto", "#151515", 0.9)
M_RIGA = materiale("freccette_riga", "#d8c58c", 0.6)
M_FORO = materiale("freccette_foro", "#050505", 0.9)
M_PUNTA = materiale("freccia_punta", "#c9ccd0", 0.25, 1.0)
M_FUSTO = materiale("freccia_fusto", "#6d6f73", 0.38, 1.0)
M_STELO = materiale("freccia_stelo", "#111111", 0.35)
M_ALETTE = materiale("freccia_alette", "#c0262d", 0.55)  # il colore lo cambia il gioco (uno per giocatore)


# ---------------------------------------------------------------- forme
def oggetto(nome, bm, mats, coll, liscio=False, uv_xz=None):
    if uv_xz:  # UV piane sulla faccia (x, z): uv_xz = (cx, cz, mezza larghezza, mezza altezza)
        cx, cz, mx, mz = uv_xz
        lay = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for l in f.loops:
                l[lay].uv = ((l.vert.co.x - cx) / (2 * mx) + 0.5, (l.vert.co.z - cz) / (2 * mz) + 0.5)
    if liscio:
        for f in bm.faces:
            f.smooth = True
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(nome, me)
    coll.objects.link(ob)
    return ob


def uv_metri(bm, scala=1.0):
    """UV dalle coordinate in metri, scegliendo per ogni faccia il piano più dritto (per il legno)."""
    lay = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for l in f.loops:
            co = l.vert.co
            if abs(n.y) >= max(abs(n.x), abs(n.z)):
                uv = (co.x, co.z)
            elif abs(n.z) >= abs(n.x):
                uv = (co.x, co.y)
            else:
                uv = (co.y, co.z)
            l[lay].uv = (uv[0] * scala, uv[1] * scala)


def bm_scatola(x0, x1, y0, y1, z0, z1, smusso=0.0, bm=None, mat=0):
    bm = bm or bmesh.new()
    nuovo = bmesh.new()
    bmesh.ops.create_cube(nuovo, size=1.0)
    for v in nuovo.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0),
                       (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if smusso > 0:
        bmesh.ops.bevel(nuovo, geom=list(nuovo.edges) + list(nuovo.verts), offset=smusso, segments=2,
                        affect="EDGES", profile=0.5, clamp_overlap=True)
    for f in nuovo.faces:
        f.material_index = mat
    me = bpy.data.meshes.new("tmp")
    nuovo.to_mesh(me)
    nuovo.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    return bm


def scatola(nome, x0, x1, y0, y1, z0, z1, mat, coll, smusso=0.0, legno=False):
    bm = bm_scatola(x0, x1, y0, y1, z0, z1, smusso)
    if legno:
        bm.normal_update()
        uv_metri(bm, 1.6)
    return oggetto(nome, bm, [mat], coll)


def bm_tornio(profilo, lati, bm=None, matrice=None, mat=0, petali=0, gonfio=0.0):
    """Solido di rotazione attorno all'asse y: profilo [(raggio, y), ...]; i raggi a 0 diventano punte.
    petali/gonfio: il raggio ondeggia attorno (per le rosette)."""
    bm = bm or bmesh.new()
    anelli = []
    for r, y in profilo:
        if r <= 0:
            anelli.append([bm.verts.new((0, y, 0))])
        else:
            giro = []
            for k in range(lati):
                a = 2 * math.pi * k / lati
                rr = r * (1 + gonfio * math.cos(petali * a)) if petali else r
                giro.append(bm.verts.new((rr * math.cos(a), y, rr * math.sin(a))))
            anelli.append(giro)
    facce = []
    for a, b in zip(anelli, anelli[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for k in range(lati):
            k2 = (k + 1) % lati
            if len(a) == 1:
                facce.append(bm.faces.new((a[0], b[k2], b[k])))
            elif len(b) == 1:
                facce.append(bm.faces.new((a[k], a[k2], b[0])))
            else:
                facce.append(bm.faces.new((a[k], a[k2], b[k2], b[k])))
    for f in facce:
        f.material_index = mat
    if matrice is not None:
        verts = [v for anello in anelli for v in anello]
        bmesh.ops.transform(bm, matrix=matrice, verts=verts)
    return bm


def anello_tondo(bm, R, r, y, cz, lati_R=160, lati_r=6, mat=0, cx=0.0):
    """Toro attorno all'asse y, centro (cx, y, cz)."""
    giri = []
    for i in range(lati_R):
        a = 2 * math.pi * i / lati_R
        c, s = math.cos(a), math.sin(a)
        giro = []
        for j in range(lati_r):
            b = 2 * math.pi * j / lati_r
            rr = R + r * math.cos(b)
            giro.append(bm.verts.new((cx + rr * c, y + r * math.sin(b), cz + rr * s)))
        giri.append(giro)
    for i in range(lati_R):
        g1, g2 = giri[i], giri[(i + 1) % lati_R]
        for j in range(lati_r):
            j2 = (j + 1) % lati_r
            bm.faces.new((g1[j], g1[j2], g2[j2], g2[j])).material_index = mat


def tubo(bm, p0, p1, r, lati=6, tappi=True, mat=0):
    p0, p1 = Vector(p0), Vector(p1)
    asse = (p1 - p0).normalized()
    a = asse.orthogonal().normalized()
    b = asse.cross(a)
    giri = []
    for p in (p0, p1):
        giri.append([bm.verts.new(p + r * (math.cos(2 * math.pi * k / lati) * a + math.sin(2 * math.pi * k / lati) * b))
                     for k in range(lati)])
    for k in range(lati):
        k2 = (k + 1) % lati
        bm.faces.new((giri[0][k], giri[0][k2], giri[1][k2], giri[1][k])).material_index = mat
    if tappi:
        bm.faces.new(list(reversed(giri[0]))).material_index = mat
        bm.faces.new(giri[1]).material_index = mat


def disco(bm, raggio, y, cz, lati=128, verso=-1, mat=0, cx=0.0):
    """Disco nel piano y, centro (cx, y, cz); verso -1 = guarda -y."""
    c = bm.verts.new((cx, y, cz))
    giro = [bm.verts.new((cx + raggio * math.cos(2 * math.pi * k / lati), y,
                          cz + raggio * math.sin(2 * math.pi * k / lati))) for k in range(lati)]
    for k in range(lati):
        k2 = (k + 1) % lati
        f = bm.faces.new((c, giro[k2], giro[k]) if verso < 0 else (c, giro[k], giro[k2]))
        f.material_index = mat
    return giro


def lastra(bm, x0, x1, z0, z1, y, mat=0):
    """Rettangolo piatto nel piano y che guarda -y (la stanza). Fino al 19 dicembre 2026 guardava il muro: lo schermo
    nella Lobby non si vedeva (materiale a una faccia)."""
    vs = [bm.verts.new((x1, y, z0)), bm.verts.new((x1, y, z1)), bm.verts.new((x0, y, z1)), bm.verts.new((x0, y, z0))]
    bm.faces.new(vs).material_index = mat


def font(*nomi):
    for n in nomi:
        p = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", n)
        if os.path.exists(p):
            return bpy.data.fonts.load(p, check_existing=True)
    return None


def curva_in_mesh(nome, cu, mat, coll, pos=(0, 0, 0), rot=(math.radians(90), 0, 0)):
    """Curva (scritta o tubo) trasformata in mesh; rot di base: in piedi sul muro, si legge da -y."""
    tmp = bpy.data.objects.new(nome + "_tmp", cu)
    radice.objects.link(tmp)
    tmp.location = pos
    tmp.rotation_euler = rot
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    me.transform(tmp.matrix_world)
    bpy.data.objects.remove(tmp, do_unlink=True)
    bpy.data.curves.remove(cu)
    me.name = nome
    me.materials.clear()
    me.materials.append(mat)
    ob = bpy.data.objects.new(nome, me)
    coll.objects.link(ob)
    return ob


def testo_mesh(nome, corpo, dimensione, mat, coll, pos, fonte=None, spessore=0.0008, rot=(math.radians(90), 0, 0),
               smusso=0.0, risoluzione=3):
    cu = bpy.data.curves.new(nome + "_curva", "FONT")
    cu.body = corpo
    cu.size = dimensione
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = spessore
    cu.resolution_u = risoluzione
    if smusso:
        cu.bevel_depth = smusso
        cu.bevel_resolution = 1
    if fonte:
        cu.font = fonte
    return curva_in_mesh(nome, cu, mat, coll, pos, rot)


def neon(nome, linee, raggio, mat, coll, chiuse=False):
    """Tubi di neon: linee = liste di punti (x, y, z); tubo tondo coi tappi."""
    cu = bpy.data.curves.new(nome + "_curva", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = raggio
    cu.bevel_resolution = 2
    cu.use_fill_caps = True
    for pts in linee:
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            sp.points[i].co = (*p, 1)
        sp.use_cyclic_u = chiuse
    return curva_in_mesh(nome, cu, mat, coll, rot=(0, 0, 0))


def unisci(nome, oggetti, coll):
    bm = bmesh.new()
    mats = []
    for ob in oggetti:
        me = ob.data
        idx = []
        for m in me.materials:
            if m not in mats:
                mats.append(m)
            idx.append(mats.index(m))
        tmp = bmesh.new()
        tmp.from_mesh(me)
        for f in tmp.faces:
            f.material_index = idx[f.material_index] if idx else 0
        m2 = bpy.data.meshes.new("tmp")
        tmp.to_mesh(m2)
        tmp.free()
        bm.from_mesh(m2)
        bpy.data.meshes.remove(m2)
    for ob in oggetti:
        me = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.meshes.remove(me)
    return oggetto(nome, bm, mats, coll)


# ================================================================ PARETE A DOGHE (la nicchia del gioco)
# Pannello di stoffa nera, doghe verticali di noce da 4,5 cm con 1,5 cm d'aria, fianchi e cappello di noce, zoccolo
# nero; sotto il cappello la striscia LED calda che illumina le doghe dall'alto.
bm = bmesh.new()
lastra(bm, NIC_X0, NIC_X1, 0.0, NIC_Z1, Y_STOFFA)
oggetto("nicchia_stoffa", bm, [M_STOFFA], C_PARETE)
LARGO_DOGA, PASSO_DOGA = 0.045, 0.060
dentro0, dentro1 = NIC_X0 + 0.035, NIC_X1 - 0.035
n_doghe = int((dentro1 - dentro0 + PASSO_DOGA - LARGO_DOGA) / PASSO_DOGA)
x_primo = (dentro0 + dentro1) / 2 - (n_doghe - 1) * PASSO_DOGA / 2
bm = bmesh.new()
for i in range(n_doghe):
    xc = x_primo + i * PASSO_DOGA
    bm_scatola(xc - LARGO_DOGA / 2, xc + LARGO_DOGA / 2, Y_DOGHE, Y_STOFFA, 0.10, NIC_Z1 - 0.06, 0.003, bm)
bm.normal_update()
lay = bm.loops.layers.uv.verify()
for f in bm.faces:  # venatura in verticale lungo le doghe; ogni doga un pezzo di legno diverso
    sposta = (round(f.calc_center_median().x / PASSO_DOGA) * 0.37) % 1.0
    for l in f.loops:
        co = l.vert.co
        l[lay].uv = (co.z * 0.9 + sposta, (co.x + co.y) * 1.8)
oggetto("nicchia_doghe", bm, [M_NOCE], C_PARETE)
bm = bmesh.new()
for x0_, x1_ in ((NIC_X0, NIC_X0 + 0.035), (NIC_X1 - 0.035, NIC_X1)):  # fianchi
    bm_scatola(x0_, x1_, Y_DOGHE - 0.012, 0.0, 0.0, NIC_Z1, 0.004, bm)
bm_scatola(NIC_X0 - 0.01, NIC_X1 + 0.01, Y_DOGHE - 0.03, 0.0, NIC_Z1 - 0.06, NIC_Z1, 0.005, bm)  # cappello
bm.normal_update()
uv_metri(bm, 1.6)
oggetto("nicchia_legno", bm, [M_NOCE], C_PARETE)
scatola("nicchia_zoccolo", NIC_X0 + 0.035, NIC_X1 - 0.035, Y_DOGHE - 0.004, Y_STOFFA, 0.0, 0.10, M_NERO_OPACO, C_PARETE,
        smusso=0.002)
scatola("nicchia_striscia_led", NIC_X0 + 0.02, NIC_X1 - 0.02, Y_DOGHE - 0.026, Y_DOGHE - 0.014, NIC_Z1 - 0.066,
        NIC_Z1 - 0.06, M_STRISCIA, C_PARETE)

# ================================================================ BERSAGLIO, ANELLO DI GOMMA, ANELLO DI LUCE
# disco nero dietro (tiene il bersaglio staccato dalle doghe)
bm = bm_tornio([(0, Y_DOGHE), (0.37, Y_DOGHE), (0.37, Y_BASE), (0, Y_BASE)], 96, matrice=Matrix.Translation((0, 0, H_BULL)))
oggetto("bersaglio_disco", bm, [M_NERO_OPACO], C_BERSAGLIO)
bm = bm_tornio([(R_BERSAGLIO + 0.001, Y_BASE), (R_BERSAGLIO + 0.001, Y_BASE - 0.03), (R_CONTORNO - 0.008, Y_BASE - 0.03),
                (R_CONTORNO, Y_BASE - 0.022), (R_CONTORNO, Y_BASE), (R_BERSAGLIO + 0.001, Y_BASE)], 128,
               matrice=Matrix.Translation((0, 0, H_BULL)))
oggetto("contorno", bm, [M_CONTORNO], C_BERSAGLIO)

bm = bmesh.new()
disco(bm, R_BERSAGLIO, Y_FACCIA, H_BULL, 160)
oggetto("bersaglio", bm, [M_BERSAGLIO], C_BERSAGLIO, uv_xz=(0, H_BULL, R_BERSAGLIO, R_BERSAGLIO))
bm = bm_tornio([(R_BERSAGLIO - 0.002, Y_FACCIA - 0.0005), (R_BERSAGLIO + 0.0005, Y_FACCIA + 0.001),
                (R_BERSAGLIO + 0.001, Y_BASE - 0.002), (R_BERSAGLIO - 0.004, Y_BASE)], 160,
               matrice=Matrix.Translation((0, 0, H_BULL)))
oggetto("bersaglio_bordo", bm, [M_BORDO], C_BERSAGLIO, liscio=True)

# ragnatela di filo tondo: sei anelli e i 20 raggi dal 25 alla doppia, mezzi affondati nella fibra
bm = bmesh.new()
y_filo = Y_FACCIA + R_FILO * 0.35
for R in (R_BULL, R_25, R_TRIPLA, R_TRIPLA_F, R_DOPPIA, R_DOPPIA_F):
    anello_tondo(bm, R, R_FILO, y_filo, H_BULL, lati_R=max(24, int(R * 1000)))
for k in range(20):
    a = math.radians(90 - 9 - 18 * k)
    c, s = math.cos(a), math.sin(a)
    tubo(bm, (R_25 * c, y_filo, H_BULL + R_25 * s), (R_DOPPIA_F * c, y_filo, H_BULL + R_DOPPIA_F * s), R_FILO)
oggetto("bersaglio_fili", bm, [M_FILI], C_BERSAGLIO, liscio=True)

# numeri di filo sull'anello esterno, dritti
F_NUMERI = font("arialbd.ttf", "ARIALBD.TTF")
pezzi = []
for k, num in enumerate(NUMERI):
    a = math.radians(90 - 18 * k)
    pezzi.append(testo_mesh("num_%d" % num, str(num), 0.036, M_FILI, C_BERSAGLIO,
                            (R_NUMERI * math.cos(a), Y_FACCIA - 0.0004, H_BULL + R_NUMERI * math.sin(a)), F_NUMERI, 0.0008))
unisci("bersaglio_numeri", pezzi, C_BERSAGLIO)

# anello di luce a 360° (come il Winmau Plasma): guscio nero opaco attorno all'anello di gomma, avvitato alle doghe,
# 5 cm davanti al bersaglio; i LED nella gola interna guardano il bersaglio e non fanno ombre
CEN = Matrix.Translation((0, 0, H_BULL))
RI, RF = R_LUCE_DENTRO, R_LUCE_FUORI
bm = bm_tornio([(RI, Y_DOGHE), (RF - 0.004, Y_DOGHE), (RF, Y_DOGHE - 0.004), (RF, Y_LUCE + 0.006), (RF - 0.006, Y_LUCE),
                (RI + 0.006, Y_LUCE), (RI, Y_LUCE + 0.005), (RI, Y_LUCE + 0.012)], 128, matrice=CEN)
bm_tornio([(RI, Y_LUCE + 0.012), (RI + 0.004, Y_LUCE + 0.014), (RI + 0.004, Y_LUCE + 0.030), (RI, Y_LUCE + 0.032)], 128,
          bm=bm, matrice=CEN, mat=1)
bm_tornio([(RI, Y_LUCE + 0.032), (RI, Y_DOGHE)], 128, bm=bm, matrice=CEN)
oggetto("luce_anello", bm, [M_NERO_OPACO, M_LUCE], C_BERSAGLIO, liscio=True)
# tre telecamere sul davanti dell'anello (in alto, in basso a sinistra, in basso a destra) che guardano il bersaglio:
# contano i punti da sole, come nei locali veri; lucina rossa accesa
bm = bmesh.new()
for gradi in (90, 210, 330):
    a = math.radians(gradi)
    r = (RI + RF) / 2
    pos = Vector((r * math.cos(a), Y_LUCE - 0.016, H_BULL + r * math.sin(a)))
    mira = (Vector((0, Y_FACCIA, H_BULL)) - pos).normalized()
    giro = Vector((0, 1, 0)).rotation_difference(mira).to_matrix().to_4x4()
    M = Matrix.Translation(pos) @ giro
    prima = set(bm.verts)
    bm_scatola(-0.026, 0.026, -0.016, 0.018, -0.016, 0.016, 0.005, bm)
    bmesh.ops.transform(bm, matrix=M, verts=[v for v in bm.verts if v not in prima])
    bm_tornio([(0.0095, 0.018), (0.0095, 0.024), (0.0075, 0.026), (0, 0.026)], 24, bm=bm, mat=0, matrice=M)
    bm_tornio([(0.0062, 0.02605), (0, 0.0262)], 24, bm=bm, mat=1, matrice=M)
    bm_tornio([(0, 0.0185), (0.0022, 0.0185), (0, 0.0205)], 10, bm=bm, mat=2,
              matrice=M @ Matrix.Translation((0.018, 0, 0.009)))

oggetto("telecamere", bm, [M_NERO_OPACO, M_OBIETTIVO, M_SPIA], C_BERSAGLIO, liscio=True)

# ================================================================ SCHERMO AUTOMATICO (alla destra di chi tira)
# Televisore da 43 pollici a cornice sottile, appeso alle doghe; i punti li scrive il gioco (materiale e oggetto
# `tabellone_schermo`, UV da 0 a 1).
Y_TV = Y_DOGHE - 0.008
bm = bm_scatola(TV_X - 0.24, TV_X + 0.24, Y_TV, Y_DOGHE, TV_Z - 0.16, TV_Z + 0.16, 0.003)  # staffa dietro
oggetto("schermo_staffa", bm, [M_NERO_OPACO], C_SCHERMO)
bm = bm_scatola(TV_X - TV_L / 2 - 0.009, TV_X + TV_L / 2 + 0.009, Y_TV - 0.028, Y_TV, TV_Z - TV_H / 2 - 0.020,
                TV_Z + TV_H / 2 + 0.009, 0.004)
oggetto("schermo_cornice", bm, [M_CASSA], C_SCHERMO)
bm = bmesh.new()
lastra(bm, TV_X - TV_L / 2, TV_X + TV_L / 2, TV_Z - TV_H / 2, TV_Z + TV_H / 2, Y_TV - 0.0282)
oggetto("tabellone_schermo", bm, [M_SCHERMO], C_SCHERMO, uv_xz=(TV_X, TV_Z, TV_L / 2, TV_H / 2))
F_TARGA = font("georgiab.ttf", "georgia.ttf")
testo_mesh("schermo_marchio", "BINOTTOLAND", 0.011, M_OTTONE, C_SCHERMO,
           (TV_X, Y_TV - 0.0283, TV_Z - TV_H / 2 - 0.0105), F_TARGA, 0.0002, risoluzione=2)

# ================================================================ INSEGNA AL NEON (sulle doghe)
# Scritta «Freccette» crema nel corsivo del neon «Biliardo» della sala e, a sinistra, bersaglio di neon (verde fuori,
# rosso dentro, puntino) con la freccia di neon piantata; i tubi stanno su mollette nere avvitate alle doghe.
Y_NEON = Y_DOGHE - 0.022
F_NEON = font("segoescb.ttf", "segoesc.ttf")
scritta = testo_mesh("insegna_scritta", "Freccette", 0.30, M_NEON_SCRITTA, C_PARETE, (0, Y_NEON, 0), F_NEON,
                     0.002, smusso=0.004, risoluzione=3)
xs = [v.co.x for v in scritta.data.vertices]
zs = [v.co.z for v in scritta.data.vertices]
LARGO_SCRITTA = max(xs) - min(xs)
R_LOGO = 0.14
LARGO = 2 * R_LOGO + 0.10 + LARGO_SCRITTA
X_LOGO = INS_X - LARGO / 2 + R_LOGO
X_SCRITTA = X_LOGO + R_LOGO + 0.10 + LARGO_SCRITTA / 2
scritta.data.transform(Matrix.Translation((X_SCRITTA - (max(xs) + min(xs)) / 2, 0, INS_Z - (max(zs) + min(zs)) / 2 - 0.01)))


def cerchio(cx, cz, r, n=48):
    return [(cx + r * math.cos(2 * math.pi * k / n), Y_NEON, cz + r * math.sin(2 * math.pi * k / n)) for k in range(n)]


neon("insegna_neon_verde", [cerchio(X_LOGO, INS_Z, R_LOGO)], 0.005, M_NEON_VERDE, C_PARETE, chiuse=True)
neon("insegna_neon_rosso", [cerchio(X_LOGO, INS_Z, R_LOGO * 0.58), cerchio(X_LOGO, INS_Z, 0.016, 16)], 0.005,
     M_NEON_ROSSO, C_PARETE, chiuse=True)
d = Vector((math.cos(math.radians(40)), 0, math.sin(math.radians(40))))  # dalla punta verso la coda
nrm = Vector((-d.z, 0, d.x))
P = Vector((X_LOGO, Y_NEON - 0.004, INS_Z))


def lungo(t, s=0.0):
    q = P + d * t + nrm * s
    return (q.x, q.y, q.z)


k_ = R_LOGO / 0.115
linee = [[lungo(0.01 * k_), lungo(0.07 * k_)],  # punta
         [lungo(0.07 * k_, 0.012 * k_), lungo(0.15 * k_, 0.012 * k_), lungo(0.15 * k_, -0.012 * k_),
          lungo(0.07 * k_, -0.012 * k_), lungo(0.07 * k_, 0.012 * k_)],  # corpo
         [lungo(0.15 * k_), lungo(0.205 * k_)],  # stelo
         [lungo(0.175 * k_), lungo(0.215 * k_, 0.045 * k_), lungo(0.245 * k_, 0.045 * k_), lungo(0.205 * k_)],
         [lungo(0.175 * k_), lungo(0.215 * k_, -0.045 * k_), lungo(0.245 * k_, -0.045 * k_), lungo(0.205 * k_)]]
neon("insegna_neon_freccia", linee, 0.0045, M_NEON_SCRITTA, C_PARETE)
bm = bmesh.new()  # mollette: sotto la scritta e attorno al bersaglio
mollette = [(X_SCRITTA + LARGO_SCRITTA * f, INS_Z - 0.06) for f in (-0.38, -0.1, 0.18, 0.42)]
mollette += [(X_LOGO + R_LOGO * math.cos(a), INS_Z + R_LOGO * math.sin(a)) for a in (math.radians(200), math.radians(-20))]
for mx, mz in mollette:
    bm_tornio([(0, Y_DOGHE), (0.006, Y_DOGHE), (0.006, Y_NEON + 0.004), (0.008, Y_NEON + 0.002), (0, Y_NEON + 0.001)], 10,
              bm=bm, matrice=Matrix.Translation((mx, 0, mz)))
oggetto("insegna_mollette", bm, [M_NERO_OPACO], C_PARETE, liscio=True)

# ================================================================ MENSOLA E PORTAFRECCETTE (a sinistra del bersaglio)
MZ = 1.12  # piano della mensola
scatola("mensola", -1.14, -0.56, Y_DOGHE - 0.17, Y_DOGHE, MZ - 0.035, MZ, M_NOCE, C_PARETE, smusso=0.004, legno=True)
scatola("mensola_bordo", -1.14, -0.56, Y_DOGHE - 0.174, Y_DOGHE - 0.166, MZ - 0.03, MZ - 0.004, M_OTTONE, C_PARETE,
        smusso=0.0015)
PX, PY = -0.85, Y_DOGHE - 0.075
PZ = MZ + 0.06
bm = bm_scatola(PX - 0.12, PX + 0.12, PY - 0.0325, PY + 0.0325, MZ, PZ, 0.005)
bm.normal_update()
uv_metri(bm, 4.0)
oggetto("portafreccette", bm, [M_NOCE], C_PEDANA)
bm = bm_scatola(PX - 0.115, PX + 0.115, PY - 0.0295, PY + 0.0295, PZ, PZ + 0.004, 0.0015)
oggetto("portafreccette_ottone", bm, [M_OTTONE], C_PEDANA)
FORI = [(PX + 0.08 * (i - 1) + dxf, PY + dyf) for i in range(3)
        for dxf, dyf in ((-0.013, -0.009), (0.013, -0.009), (0.0, 0.012))]
bm = bmesh.new()
for fx, fy in FORI:
    giro = [bm.verts.new((fx + 0.0032 * math.cos(2 * math.pi * k / 10), fy + 0.0032 * math.sin(2 * math.pi * k / 10),
                          PZ + 0.0042)) for k in range(10)]
    bm.faces.new(giro)
oggetto("portafreccette_fori", bm, [M_FORO], C_PEDANA)

# ================================================================ PEDANA: tappeto e linea di tiro rialzata
T_Y0, T_Y1 = Y_OCHE - 0.62, Y_DOGHE - 0.04
scatola("tappeto", -0.45, 0.45, T_Y0, T_Y1, 0, 0.006, M_GOMMA, C_PEDANA, smusso=0.002)
for xs_ in (-0.43, 0.43):  # righe dorate ai lati, stampate
    scatola("tappeto_riga", xs_ - 0.004, xs_ + 0.004, T_Y0 + 0.02, T_Y1 - 0.02, 0.006, 0.0062, M_RIGA, C_PEDANA)
# oche: 61 cm, alta 38 mm sopra il tappeto; il lato dei piedi a 2,37 m dalla faccia del bersaglio; noce col piano
# d'ottone, quattro viti e la misura incisa
bm = bm_scatola(-0.305, 0.305, Y_OCHE, Y_OCHE + 0.05, 0.006, 0.040, 0.004)
bm.normal_update()
uv_metri(bm, 4.0)
oggetto("oche", bm, [M_NOCE], C_PEDANA)
bm = bm_scatola(-0.305, 0.305, Y_OCHE - 0.001, Y_OCHE + 0.051, 0.040, 0.044, 0.0015)
for x in (-0.28, -0.10, 0.10, 0.28):
    bm_tornio([(0, 0.0447), (0.004, 0.0447), (0.0045, 0.044), (0, 0.044)], 12, bm=bm,
              matrice=Matrix.Translation((x, Y_OCHE + 0.025, 0)) @ Matrix.Rotation(math.radians(90), 4, "X"))
oggetto("oche_ottone", bm, [M_OTTONE], C_PEDANA)
testo_mesh("oche_misura", "2,37 m", 0.022, M_INCISO, C_PEDANA, (0, Y_OCHE + 0.025, 0.0442), F_TARGA, 0.0003,
           rot=(0, 0, 0))

# ================================================================ FRECCIA (punta d'acciaio): origine sulla punta
# 15,2 cm in tutto (il limite è 30,5), circa 22 g (il limite è 50): punta 32 mm, fusto di tungsteno 50 mm con la
# zigrinatura, stelo 35 mm, alette «standard» 40 × 30 mm a croce.
prof = [(0, 0.0), (0.0004, 0.0008), (0.0009, 0.004), (0.00115, 0.012), (0.00118, 0.031)]
bm = bm_tornio(prof + [(0.00118, 0.0315), (0, 0.0315)], 12, mat=0)
fusto = [(0, 0.0315), (0.0026, 0.0318), (0.0029, 0.034), (0.0032, 0.040)]
y = 0.042
while y < 0.070:  # anelli della zigrinatura
    fusto += [(0.0032, y), (0.0029, y + 0.0006), (0.0029, y + 0.0016), (0.0032, y + 0.0022)]
    y += 0.003
fusto += [(0.0032, 0.074), (0.0030, 0.080), (0.0024, 0.084), (0, 0.084)]
bm_tornio(fusto, 24, bm=bm, mat=1)
bm_tornio([(0, 0.084), (0.0021, 0.084), (0.0021, 0.086), (0.0019, 0.110), (0.0024, 0.112), (0.0024, 0.1185),
           (0, 0.1185)], 16, bm=bm, mat=2)
SP = 0.00025  # alette: quattro vele sottili a croce
vela = [(0.0018, 0.106), (0.0300, 0.126), (0.0300, 0.146), (0.0018, 0.152)]
for k in range(4):
    a = math.pi / 2 * k + math.pi / 4
    c, s = math.cos(a), math.sin(a)
    n = Vector((-s, 0, c))
    davanti = [bm.verts.new(Vector((r * c, yy, r * s)) + n * SP) for r, yy in vela]
    dietro = [bm.verts.new(Vector((r * c, yy, r * s)) - n * SP) for r, yy in vela]
    bm.faces.new(davanti).material_index = 3
    bm.faces.new(list(reversed(dietro))).material_index = 3
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((davanti[j], davanti[i], dietro[i], dietro[j])).material_index = 3
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
for f in bm.faces:
    f.smooth = f.material_index != 3
FRECCIA = oggetto("freccia", bm, [M_PUNTA, M_FUSTO, M_STELO, M_ALETTE], C_FRECCIA)
# per guardarla in Blender: nel primo foro del portafreccette, in piedi con la punta in giù (all'esportazione torna
# all'origine)
FRECCIA.location = (FORI[0][0], FORI[0][1], PZ + 0.004 - 0.02)
FRECCIA.rotation_euler = (math.radians(90), 0, 0)

# ================================================================ ANTEPRIMA: muro, pavimento, freccette, schermo, luci
M_MURO = materiale("anteprima_muro", "#6e2a26", 0.85)
M_BOISERIE = materiale("anteprima_boiserie", "#3e2519", 0.5)
M_CIMASA = materiale("anteprima_cimasa", "#8a6a3a", 0.35, 0.6)
M_PAVIMENTO = materiale("anteprima_pavimento", "#1e2b27", 0.6)
M_SCIA = materiale("anteprima_scia", "#ffd23f", 0.5, emissione="#ffd23f", forza=3)
M_SCHERMO_TESTO = materiale("anteprima_schermo_testo", "#ffffff", 0.5, emissione="#f4f1e6", forza=3)
M_SCHERMO_ORO = materiale("anteprima_schermo_oro", "#ffc24a", 0.5, emissione="#ffc24a", forza=3)
M_SCHERMO_BARRA = materiale("anteprima_schermo_barra", "#13284f", 0.5, emissione="#13284f", forza=1.5)
scatola("muro", -1.6, 2.4, 0, 0.1, 0, 3.4, M_MURO, ANTEPRIMA)
# boiserie e cimasa della sala solo ai lati: dietro la parete a doghe nel gioco vanno tolte (trimWall con il buco)
for lato, (xa, xb) in enumerate(((-1.6, NIC_X0), (NIC_X1, 2.4))):
    scatola("boiserie_%d" % lato, xa, xb, -0.02, 0, 0, 1.17, M_BOISERIE, ANTEPRIMA)
    scatola("boiserie_cimasa_%d" % lato, xa, xb, -0.035, 0, 1.17, 1.22, M_CIMASA, ANTEPRIMA, smusso=0.006)
scatola("pavimento", -1.6, 2.4, -3.6, 0, -0.05, 0, M_PAVIMENTO, ANTEPRIMA)


def freccia_piantata(nome, raggio, gradi, discesa=17.0, giro=0.0, affondo=0.009):
    """Una copia della freccia piantata nel bersaglio: punto (raggio, angolo come i numeri), arrivata scendendo."""
    a = math.radians(gradi)
    punto = Vector((raggio * math.cos(a), Y_FACCIA, H_BULL + raggio * math.sin(a)))
    coda = Vector((0, -math.cos(math.radians(discesa)), math.sin(math.radians(discesa))))  # dalla punta alla coda
    q = Vector((0, 1, 0)).rotation_difference(coda)
    ob = bpy.data.objects.new(nome, FRECCIA.data)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = q @ Matrix.Rotation(giro, 4, "Y").to_quaternion()
    ob.location = punto - coda * affondo
    ANTEPRIMA.objects.link(ob)
    return ob


freccia_piantata("esempio_tripla_20", (R_TRIPLA + R_TRIPLA_F) / 2, 91.5, 17, 0.4)
freccia_piantata("esempio_20", 0.135, 95, 15, 1.3)
freccia_piantata("esempio_1", 0.07, 74, 19, 2.2)
# gli altri due giochi nel portafreccette, con le alette blu e verdi
for gioco, colore in ((1, "#2a62d8"), (2, "#2fa35a")):
    me = FRECCIA.data.copy()
    me.name = "freccia_gioco_%d" % (gioco + 1)
    me.materials[3] = materiale("anteprima_alette_%d" % (gioco + 1), colore, 0.55)
    for i in range(3):
        fx, fy = FORI[gioco * 3 + i]
        ob = bpy.data.objects.new("esempio_portafreccette_%d_%d" % (gioco + 1, i + 1), me)
        ob.location = (fx, fy, PZ + 0.004 - 0.02)
        ob.rotation_euler = (math.radians(90), 0, math.radians(25 * i + 10 * gioco))
        ANTEPRIMA.objects.link(ob)
for i in (1, 2):
    fx, fy = FORI[i]
    ob = bpy.data.objects.new("esempio_portafreccette_1_%d" % (i + 1), FRECCIA.data)
    ob.location = (fx, fy, PZ + 0.004 - 0.02)
    ob.rotation_euler = (math.radians(90), 0, math.radians(30 * i))
    ANTEPRIMA.objects.link(ob)

# schermo di esempio: come lo scriverà il gioco (501, due giocatori, il turno in corso)
yS = Y_TV - 0.0286
F_SCHERMO = font("bahnschrift.ttf", "segoeuib.ttf")
cx1, cx2 = TV_X - TV_L / 4, TV_X + TV_L / 4
alto, basso = TV_Z + TV_H / 2, TV_Z - TV_H / 2
bm = bmesh.new()
lastra(bm, TV_X - TV_L / 2, TV_X + TV_L / 2, alto - 0.075, alto, yS + 0.0001)
lastra(bm, TV_X - TV_L / 2, TV_X + TV_L / 2, basso, basso + 0.085, yS + 0.0001)
oggetto("schermo_barre", bm, [M_SCHERMO_BARRA], ANTEPRIMA)
testo_mesh("schermo_titolo", "501 · DOPPIO IN USCITA · LEG 1", 0.036, M_SCHERMO_ORO, ANTEPRIMA, (TV_X, yS, alto - 0.04),
           F_SCHERMO, 0.0002)
testo_mesh("schermo_nome_1", "› GIOCATORE 1", 0.040, M_SCHERMO_ORO, ANTEPRIMA, (cx1, yS, alto - 0.13), F_SCHERMO, 0.0002)
testo_mesh("schermo_nome_2", "GIOCATORE 2", 0.040, M_SCHERMO_TESTO, ANTEPRIMA, (cx2, yS, alto - 0.13), F_SCHERMO, 0.0002)
testo_mesh("schermo_punti_1", "321", 0.17, M_SCHERMO_TESTO, ANTEPRIMA, (cx1, yS, TV_Z - 0.02), F_SCHERMO, 0.0002)
testo_mesh("schermo_punti_2", "140", 0.17, M_SCHERMO_TESTO, ANTEPRIMA, (cx2, yS, TV_Z - 0.02), F_SCHERMO, 0.0002)
testo_mesh("schermo_turno", "T20    20    T1    =  83", 0.040, M_SCHERMO_ORO, ANTEPRIMA, (TV_X, yS, basso + 0.043),
           F_SCHERMO, 0.0002)

# tiro di esempio: rilascio 45 cm davanti alla pedana, a 1,70 m, 5,5 m/s, alla tripla 20 (docs/freccette.md, «Fisica»)
G, V = 9.81, 5.5
P0 = Vector((0.1, Y_OCHE + 0.45, 1.70))
P1 = Vector((0.0, Y_FACCIA, H_BULL + (R_TRIPLA + R_TRIPLA_F) / 2))
D = (P1 - P0).xy.length
dz = P1.z - P0.z
# D tanθ − g D² (1 + tan²θ) / (2 v²) = dz  →  equazione di secondo grado in tanθ, la soluzione bassa
k = G * D * D / (2 * V * V)
tan_t = (D - math.sqrt(D * D - 4 * k * (k + dz))) / (2 * k)
theta = math.atan(tan_t)
T = D / (V * math.cos(theta))
cu = bpy.data.curves.new("tiro_esempio", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 0.0025
sp = cu.splines.new("POLY")
N_PUNTI = 40
sp.points.add(N_PUNTI - 1)
for i in range(N_PUNTI):
    t = T * i / (N_PUNTI - 1)
    xy = P0.xy + (P1.xy - P0.xy).normalized() * V * math.cos(theta) * t
    z = P0.z + V * math.sin(theta) * t - G * t * t / 2
    sp.points[i].co = (xy.x, xy.y, z, 1)
cu.materials.append(M_SCIA)
ANTEPRIMA.objects.link(bpy.data.objects.new("tiro_esempio", cu))
vz_arrivo = V * math.sin(theta) - G * T
print("tiro di esempio: distanza %.2f m, angolo %.1f°, volo %.3f s, arriva scendendo di %.1f°, picco %.2f m" % (
    D, math.degrees(theta), T, math.degrees(math.atan2(-vz_arrivo, V * math.cos(theta))),
    P0.z + (V * math.sin(theta)) ** 2 / (2 * G)))


# luci per guardare: sole (regola del proprietario), anello di luce, striscia LED, alone dell'insegna, mondo grigio
def luce(nome, tipo, energia, colore, pos, verso=None, **altro):
    dati = bpy.data.lights.new(nome, tipo)
    dati.energy = energia
    dati.color = lin(colore)
    for k_, v_ in altro.items():
        setattr(dati, k_, v_)
    ob = bpy.data.objects.new(nome, dati)
    ob.location = pos
    if verso is not None:
        ob.rotation_mode = "QUATERNION"
        ob.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(Vector(verso).normalized())
    ANTEPRIMA.objects.link(ob)
    return ob


ob = luce("anteprima_sole", "SUN", 3.0, "#ffffff", (0, 0, 4), angle=math.radians(8))
ob.rotation_euler = (math.radians(55), 0, math.radians(20))  # dalla stanza verso il muro, dall'alto
for gradi in range(0, 360, 15):  # l'anello di luce: 24 lampadine deboli nella gola (senza coni: luce uniforme)
    a = math.radians(gradi)
    p = Vector((RI * 0.97 * math.cos(a), Y_LUCE + 0.022, H_BULL + RI * 0.97 * math.sin(a)))
    luce("anteprima_anello_%d" % gradi, "POINT", 0.8, "#f2f5ff", p, shadow_soft_size=0.01)
luce("anteprima_striscia", "AREA", 60, "#ffc887", (INS_X, Y_DOGHE - 0.02, NIC_Z1 - 0.07), (0, 0, -1), shape="RECTANGLE",
     size=NIC_X1 - NIC_X0 - 0.05, size_y=0.02)
luce("anteprima_insegna", "AREA", 6, "#ffd9a0", (INS_X, Y_NEON - 0.18, INS_Z), (0, 1, 0), shape="ELLIPSE",
     size=LARGO + 0.3, size_y=0.6)
mondo = bpy.context.scene.world or bpy.data.worlds.new("Mondo")
bpy.context.scene.world = mondo
try:
    mondo.use_nodes = True
except Exception:
    pass
fondo = next((n for n in mondo.node_tree.nodes if n.type == "BACKGROUND"), None)
if fondo:
    fondo.inputs[0].default_value = (0.45, 0.45, 0.45, 1)
    fondo.inputs[1].default_value = 0.35


# ================================================================ esportazione (quando si fa il gioco)
GRUPPI = (C_PARETE, C_BERSAGLIO, C_SCHERMO, C_PEDANA, C_FRECCIA)


def esporta(percorso):
    """GLB con parete, bersaglio, schermo, pedana e la freccia all'origine; senza l'anteprima.
    Poi: node scripts/comprimi-modelli.mjs se supera i 500 KB."""
    pos, rot = FRECCIA.location.copy(), FRECCIA.rotation_euler.copy()
    FRECCIA.location, FRECCIA.rotation_euler = (0, 0, 0), (0, 0, 0)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for c in GRUPPI:
        for o in c.objects:
            o.select_set(True)
    try:
        bpy.ops.export_scene.gltf(filepath=percorso, export_format="GLB", use_selection=True, export_yup=True,
                                  export_apply=True, export_image_format="JPEG", export_lights=False,
                                  export_cameras=False)
    finally:
        FRECCIA.location, FRECCIA.rotation_euler = pos, rot
    print("esportato", percorso, os.path.getsize(percorso) // 1024, "KB")


n_tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for c in GRUPPI for o in c.objects if o.type == "MESH")
print("freccette: %d oggetti, %d triangoli; faccia del bersaglio a y %.4f, pedana a y %.4f; insegna larga %.2f m" % (
    sum(len(c.objects) for c in GRUPPI), n_tri, Y_FACCIA, Y_OCHE, LARGO))
for c in GRUPPI:
    for o in c.objects:
        t = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if t > 2000:
            print("  ", o.name, t)
if globals().get("ESPORTA"):
    esporta(ESPORTA)
