# Tavolino rotondo con il monitor olografico a 360 gradi (prova).
# Si lancia dentro Blender: costruisce tutto nella collezione «Tavolino olografico».
# Misure in metri; il tavolino sta all'origine, il piano a 0,75 m.
# Oggi (SOLO_OLOGRAMMA) ci sono lo Schermo (diametro 1,20 m, alto 0,675 m, da terra in su) e il filo.
# Oggetti esportati (nomi usati dalla pagina di prova):
#   Tavolino      piano, colonna e base (legno e metallo)
#   Proiettore    base piena e anello aperto di testa del monitor (metallo scuro)
#   Luce_anelli   le due strisce luminose (azzurro, emissivo)
#   Schermo       tubo interno dove la pagina mette il film (UV: u gira intorno, v dal basso in alto)
#   Vetro         cilindro di vetro esterno
#   Struttura     gabbia sottile a lampadario intorno all'ologramma, col filo e il rosone del soffitto (ottone)
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

NOME_COLL = "Tavolino olografico"
SEG = 64

# Per ora il monitor da solo, appoggiato a terra (il proprietario pensa di metterlo nella sala giochi):
# con True torna il tavolino rotondo e il monitor ci sta sopra.
CON_TAVOLINO = False
H_PIANO = 0.75
R_PIANO = 0.45
SP_PIANO = 0.04
# diametro raddoppiato due volte su richiesta del proprietario (31 cm -> 62 cm -> 1,24 m)
R_VETRO = 0.62
R_SCHERMO = 0.60
# Solo l'ologramma (scelta del proprietario, 12 dicembre): niente base, anelli di luce e vetro, resta lo Schermo
# alto H_VETRO. Con False tornano proiettore, anelli e vetro.
SOLO_OLOGRAMMA = True
H_BASE = 0.05
# altezza dell'ologramma: allungato in 16:9 rispetto al diametro di 1,20 m (richiesta del proprietario)
H_VETRO = 0.675
# Poi diametro allargato con la stessa altezza: visto da sotto (da chi cammina, a 4 m circa) la sagoma comprende
# anche il fondo e sembrava 4:3. Provato 2 m (troppo largo), scelto 1,70 m dal proprietario: circa 16:9 da 4 m.
R_SCHERMO = 0.85
H_TESTA = 0.03
# Struttura (oggetto «Struttura»): oggi solo il filo dal centro della cima dell'ologramma al rosone del soffitto
# (scelta del proprietario, 12 dicembre). Con CON_GABBIA = True torna la gabbia a lampadario provata prima: due anelli
# sottili sopra e sotto l'ologramma, 6 montanti, 4 cavetti che salgono a un mozzo da cui parte il filo.
# H_FILO: dalla cima dell'ologramma al soffitto (ologramma da 2,215 a 2,89 m, soffitto a 3,40).
CON_STRUTTURA = True
CON_GABBIA = False
H_FILO = 0.51
R_STRUTTURA = R_SCHERMO + 0.015
SPESSORE = 0.004  # mezzo spessore degli anelli (8 mm)


def pulisci():
    for c in list(bpy.data.collections):  # copie «.001» lasciate da prove vecchie
        if c.name.startswith(NOME_COLL + "."):
            for o in list(c.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(c)
    coll = bpy.data.collections.get(NOME_COLL)
    if coll is None:
        coll = bpy.data.collections.new(NOME_COLL)
        bpy.context.scene.collection.children.link(coll)
    for o in list(coll.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for me in list(bpy.data.meshes):  # resti di prove vecchie, così i nomi restano senza «.001»
        if me.users == 0:
            bpy.data.meshes.remove(me)
    return coll


def materiale(nome, colore, metallo=0.0, ruvido=0.5, emissione=None, forza=0.0, trasp=None):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*colore, 1)
    p.inputs["Metallic"].default_value = metallo
    p.inputs["Roughness"].default_value = ruvido
    if emissione:
        p.inputs["Emission Color"].default_value = (*emissione, 1)
        p.inputs["Emission Strength"].default_value = forza
    if trasp is not None:
        p.inputs["Alpha"].default_value = trasp
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m


def cilindro(bm, r, z0, z1, seg=SEG, tappo_su=True, tappo_giu=True, bevel=0.0):
    ris = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=z1 - z0
    )
    vs = ris["verts"]
    bmesh.ops.translate(bm, vec=(0, 0, (z0 + z1) / 2), verts=vs)
    facce = {f for v in vs for f in v.link_faces}
    togli = [f for f in facce if len(f.verts) > 4 and ((f.calc_center_median().z > (z0 + z1) / 2 and not tappo_su) or (f.calc_center_median().z < (z0 + z1) / 2 and not tappo_giu))]
    if togli:
        bmesh.ops.delete(bm, geom=togli, context="FACES_ONLY")
    if bevel > 0:
        bordi = [e for e in {e for v in vs if v.is_valid for e in v.link_edges} if e.is_valid and len(e.link_faces) == 2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=bordi, offset=bevel, segments=3, affect="EDGES", clamp_overlap=True)


def anello(bm, r_in, r_out, z0, z1, seg=SEG):
    """Tubo spesso: parete esterna, interna, sopra e sotto."""
    def giro(r, z):
        return [bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)]

    a, b, c, d = giro(r_out, z0), giro(r_out, z1), giro(r_in, z1), giro(r_in, z0)
    for g1, g2 in ((a, b), (b, c), (c, d), (d, a)):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((g1[i], g1[j], g2[j], g2[i]))


def oggetto(coll, nome, bm, mats):
    me = bpy.data.meshes.new(nome)
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(nome, me)
    coll.objects.link(ob)
    return ob


def costruisci():
    coll = pulisci()
    legno = materiale("Olo_legno", (0.16, 0.08, 0.04), ruvido=0.35)
    ferro = materiale("Olo_ferro", (0.05, 0.05, 0.06), metallo=1.0, ruvido=0.3)
    luce = materiale("Olo_luce", (0.2, 0.8, 1.0), emissione=(0.2, 0.8, 1.0), forza=6.0)
    schermo = materiale("Olo_schermo", (0, 0, 0), emissione=(1, 1, 1), forza=1.0)
    vetro = materiale("Olo_vetro", (0.7, 0.9, 1.0), ruvido=0.05, trasp=0.15)

    # Tavolino: piano smussato, colonna, base a disco.
    if CON_TAVOLINO:
        bm = bmesh.new()
        cilindro(bm, R_PIANO, H_PIANO - SP_PIANO, H_PIANO, bevel=0.008)
        cilindro(bm, 0.045, 0.03, H_PIANO - SP_PIANO, seg=32)
        cilindro(bm, 0.24, 0.0, 0.03, bevel=0.006)
        ob = oggetto(coll, "Tavolino", bm, [legno, ferro])
        # piano in legno (indice 0), colonna e base in ferro (indice 1)
        for p in ob.data.polygons:
            p.material_index = 0 if p.center.z > H_PIANO - SP_PIANO - 0.001 else 1

    z = H_PIANO if CON_TAVOLINO else 0.0
    if SOLO_OLOGRAMMA:
        schermo_tubo(coll, schermo, z, z + H_VETRO)
        if CON_STRUTTURA:
            struttura(coll, z)
        print("fatto:", [o.name for o in coll.objects])
        return
    # Proiettore: base e testa in metallo scuro.
    bm = bmesh.new()
    cilindro(bm, R_VETRO + 0.015, z, z + H_BASE, bevel=0.006)
    zt = z + H_BASE + H_VETRO
    # testa aperta ad anello: guardando dall'alto si vede dentro (un coperchio pieno copriva il film)
    anello(bm, R_VETRO - 0.012, R_VETRO + 0.015, zt, zt + H_TESTA)
    oggetto(coll, "Proiettore", bm, [ferro])

    # Strisce luminose sopra la base e sotto la testa.
    bm = bmesh.new()
    anello(bm, R_VETRO - 0.004, R_VETRO + 0.016, z + H_BASE, z + H_BASE + 0.006)
    anello(bm, R_VETRO - 0.004, R_VETRO + 0.016, zt - 0.006, zt)
    oggetto(coll, "Luce_anelli", bm, [luce])

    schermo_tubo(coll, schermo, z + H_BASE + 0.008, zt - 0.008)

    # Vetro esterno.
    bm = bmesh.new()
    cilindro(bm, R_VETRO, z + H_BASE, zt, tappo_su=False, tappo_giu=False)
    oggetto(coll, "Vetro", bm, [vetro])
    print("fatto:", [o.name for o in coll.objects])


def tubo(bm, a, b, r, seg=8):
    """Tubetto tondo da a a b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    ris = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=d.length)
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ rot, verts=ris["verts"])


def struttura(coll, z):
    """Gabbia sottile a lampadario intorno all'ologramma, col filo fino al soffitto (oggetto «Struttura»)."""
    ottone = materiale("Olo_ottone", (0.55, 0.42, 0.22), metallo=1.0, ruvido=0.3)
    zt = z + H_VETRO
    bm = bmesh.new()
    cima = zt + H_FILO
    if CON_GABBIA:
        s = SPESSORE
        for zz in (z, zt):  # anelli sopra e sotto
            anello(bm, R_STRUTTURA - s, R_STRUTTURA + s, zz - s, zz + s)
        for i in range(6):  # montanti
            a = 2 * math.pi * i / 6 + math.pi / 6
            x, y = R_STRUTTURA * math.cos(a), R_STRUTTURA * math.sin(a)
            tubo(bm, (x, y, z), (x, y, zt), 0.003)
        mozzo = zt + H_FILO * 0.55
        for i in range(4):  # cavetti dall'anello in alto al mozzo
            a = 2 * math.pi * i / 4 + math.pi / 4
            tubo(bm, (R_STRUTTURA * math.cos(a), R_STRUTTURA * math.sin(a), zt), (0, 0, mozzo), 0.0018, seg=6)
        cilindro(bm, 0.014, mozzo - 0.015, mozzo + 0.015, seg=16)  # mozzo
        partenza = mozzo + 0.015
    else:
        partenza = zt  # il filo scende fino al centro della cima dell'ologramma
    tubo(bm, (0, 0, partenza), (0, 0, cima - 0.02), 0.0025, seg=6)  # filo
    cilindro(bm, 0.06, cima - 0.02, cima, seg=32, bevel=0.004)  # rosone al soffitto
    oggetto(coll, "Struttura", bm, [ottone])


def schermo_tubo(coll, schermo, z0, z1):
    """Schermo: tubo aperto con UV, u intorno (da -Y, il davanti), v dal basso."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    giu, su = [], []
    for i in range(SEG + 1):
        a = -math.pi / 2 + 2 * math.pi * i / SEG
        x, y = R_SCHERMO * math.cos(a), R_SCHERMO * math.sin(a)
        giu.append(bm.verts.new((x, y, z0)))
        su.append(bm.verts.new((x, y, z1)))
    for i in range(SEG):
        f = bm.faces.new((giu[i], giu[i + 1], su[i + 1], su[i]))
        for l, (u, v) in zip(f.loops, ((i / SEG, 0), ((i + 1) / SEG, 0), ((i + 1) / SEG, 1), (i / SEG, 1))):
            l[uv].uv = (u, v)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0)  # la cucitura resta: i vertici hanno u diverso
    oggetto(coll, "Schermo", bm, [schermo])


costruisci()
