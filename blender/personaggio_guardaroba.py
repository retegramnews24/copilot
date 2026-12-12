"""Guardaroba del personaggio della Lobby (docs/finiture-lobby.md, «Guardaroba del personaggio»).

Parte dal personaggio originale di blender/personaggio.blend e lo divide in «capi»: ogni capo è un oggetto figlio del
pezzo che lo porta (testa, busto, braccio, avambraccio, coscia, stinco), con il nome «<categoria><numero>_<pezzo>».
Il gioco (public/personaggio/personaggio.js) mostra solo i capi scelti da ognuno nelle Impostazioni. Il numero 0 è il
capo dell'originale (o «niente»): con tutti 0 il personaggio è identico a quello di prima.
I capelli hanno anche la parte «_sopra», che il gioco nasconde sotto i cappelli (tranne la fascia).
Si lancia una volta sola, nel Blender aperto su personaggio.blend (o con blender -b ... -P), poi si salva il file.
"""

import bpy
import bmesh
from mathutils import Matrix, Vector

O = bpy.data.objects
if "capelli0_testa" in O:
    raise SystemExit("Il guardaroba c'è già in questo file")

coll = O["personaggio"].users_collection[0]


def mat(nome, col, ruvido=0.6, metallo=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = ruvido
    b.inputs["Metallic"].default_value = metallo
    m.diffuse_color = (*col, 1)
    return m


M = {n: bpy.data.materials[n] for n in ("pg_hoodie", "pg_pants", "pg_accent", "pg_hair", "pg_skin", "pg_white")}
# colore «Accessori» scelto da ognuno (cappelli, sciarpe, montature)
M["pg_extra"] = mat("pg_extra", (0.05, 0.05, 0.06), 0.6)
# colori fissi
M["nero"] = mat("pg_fisso_nero", (0.012, 0.012, 0.014), 0.3)
M["lenti"] = mat("pg_fisso_lenti", (0.01, 0.01, 0.015), 0.08, 0.3)
M["oro"] = mat("pg_fisso_oro", (0.85, 0.62, 0.2), 0.3, 1.0)
M["argento"] = mat("pg_fisso_argento", (0.75, 0.75, 0.78), 0.25, 1.0)
M["marrone"] = mat("pg_fisso_marrone", (0.16, 0.08, 0.035), 0.45)

nascosti = []


def figlio(nome, padre, me):
    o = O.new(nome, me)
    coll.objects.link(o)
    o.parent = padre
    o.matrix_parent_inverse = Matrix.Identity(4)
    return o


def nuovo(nome, padre, scatole):
    """scatole: [(min, max, materiale)] nelle coordinate del pezzo padre"""
    me = bpy.data.meshes.new(nome)
    bm = bmesh.new()
    mats = []
    for a, b, m in scatole:
        m = M[m]
        if m not in mats:
            mats.append(m)
        r = bmesh.ops.create_cube(bm, size=1.0)
        a, b = Vector(a), Vector(b)
        for v in r["verts"]:
            v.co = Vector(tuple((v.co[i] + 0.5) * (b[i] - a[i]) + a[i] for i in range(3)))
        for f in {f for v in r["verts"] for f in v.link_faces}:
            f.material_index = mats.index(m)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    o = figlio(nome, O[padre], me)
    nascosti.append(o)
    return o


def isole(bm):
    visti, out = set(), []
    for f in bm.faces:
        if f.index in visti:
            continue
        isola, pila = {f}, [f]
        while pila:
            g = pila.pop()
            for e in g.edges:
                for h in e.link_faces:
                    if h not in isola:
                        isola.add(h)
                        pila.append(h)
        visti |= {h.index for h in isola}
        out.append(isola)
    return out


def separa(pezzo, nome, scegli=lambda mat, a, b: True):
    """sposta in un nuovo figlio le isole di facce scelte: scegli(materiale, min, max)"""
    o = O[pezzo]
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    sel = set()
    for isola in isole(bm):
        vs = [v.co for f in isola for v in f.verts]
        a = Vector(tuple(min(v[i] for v in vs) for i in range(3)))
        b = Vector(tuple(max(v[i] for v in vs) for i in range(3)))
        if scegli(me.materials[next(iter(isola)).material_index].name, a, b):
            sel |= {f.index for f in isola}
    n = figlio(nome, o, me.copy())
    n.data.name = nome
    bm2 = bmesh.new()
    bm2.from_mesh(n.data)
    bm2.faces.ensure_lookup_table()
    bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if f.index not in sel], context="FACES")
    bm2.to_mesh(n.data)
    bm2.free()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in sel], context="FACES")
    bm.to_mesh(me)
    bm.free()
    return n


def mx(a, b, m):
    """scatola e la sua copia specchiata in x"""
    return [(a, b, m), ((-b[0], a[1], a[2]), (-a[0], b[1], b[2]), m)]


# ---------- 0: l'originale diviso in capi ----------
separa("testa", "capelli0_testa_sopra", lambda m, a, b: m == "pg_hair" and a.z >= 0.44)
separa("testa", "capelli0_testa", lambda m, a, b: m == "pg_hair")
separa("busto", "maglia0_busto")
for s in "LR":
    separa("braccio_" + s, "maglia0_braccio_" + s)
    separa("avambraccio_" + s, "maglia0_avambraccio_" + s, lambda m, a, b: m != "pg_skin")
    separa("coscia_" + s, "pantaloni0_coscia_" + s)
    separa("stinco_" + s, "pantaloni0_stinco_" + s, lambda m, a, b: m == "pg_pants" or (m == "pg_accent" and b.z > -0.2))
    separa("stinco_" + s, "scarpe0_stinco_" + s)

# ---------- capelli ----------
H = "pg_hair"
nuovo("capelli1_testa_sopra", "testa", [
    ((-0.235, -0.235, 0.43), (0.235, 0.225, 0.50), H),
    ((-0.20, 0.17, 0.48), (0.10, 0.245, 0.545), H),
    ((0.10, 0.17, 0.43), (0.235, 0.235, 0.505), H)])
nuovo("capelli1_testa", "testa", [
    ((-0.235, -0.235, 0.20), (0.235, -0.215, 0.44), H),
    *mx((0.215, -0.235, 0.28), (0.235, 0.10, 0.44), H),
    *mx((0.215, 0.06, 0.19), (0.235, 0.12, 0.30), H)])
nuovo("capelli2_testa_sopra", "testa", [((-0.235, -0.235, 0.43), (0.235, 0.23, 0.49), H)])
nuovo("capelli2_testa", "testa", [
    ((-0.235, -0.235, 0.16), (0.235, -0.215, 0.44), H),
    *mx((0.215, -0.235, 0.24), (0.235, 0.12, 0.44), H),
    ((-0.235, 0.20, 0.33), (0.06, 0.245, 0.44), H),
    ((-0.07, -0.29, 0.30), (0.07, -0.233, 0.40), "pg_accent"),
    ((-0.06, -0.37, 0.12), (0.06, -0.27, 0.40), H),
    ((-0.045, -0.36, 0.02), (0.045, -0.28, 0.12), H)])
nuovo("capelli3_testa_sopra", "testa", [((-0.24, -0.24, 0.43), (0.24, 0.235, 0.52), H)])
nuovo("capelli3_testa", "testa", [
    ((-0.24, -0.26, -0.04), (0.24, -0.215, 0.44), H),
    *mx((0.215, -0.26, -0.02), (0.25, 0.10, 0.44), H),
    *mx((0.215, 0.10, 0.06), (0.245, 0.16, 0.44), H),
    ((-0.215, 0.205, 0.33), (-0.02, 0.25, 0.44), H),
    ((0.06, 0.205, 0.37), (0.215, 0.25, 0.44), H)])
nuovo("capelli4_testa_sopra", "testa", [
    ((-0.05, 0.12, 0.44), (0.05, 0.245, 0.62), H),
    ((-0.05, 0.0, 0.44), (0.05, 0.12, 0.66), H),
    ((-0.05, -0.12, 0.44), (0.05, 0.0, 0.64), H),
    ((-0.05, -0.245, 0.30), (0.05, -0.12, 0.58), H)])
nuovo("capelli4_testa", "testa", [*mx((0.218, -0.226, 0.30), (0.226, 0.10, 0.44), H),
                                   ((-0.226, -0.226, 0.22), (0.226, -0.218, 0.44), H)])
nuovo("capelli5_testa_sopra", "testa", [((-0.226, -0.226, 0.44), (0.226, 0.21, 0.452), H)])
nuovo("capelli5_testa", "testa", [*mx((0.218, -0.226, 0.30), (0.226, 0.12, 0.44), H),
                                   ((-0.226, -0.226, 0.20), (0.226, -0.218, 0.44), H),
                                   ((-0.226, 0.20, 0.40), (0.226, 0.226, 0.44), H)])

# ---------- cappelli ----------
E = "pg_extra"
nuovo("cappello1_testa", "testa", [  # coppola
    ((-0.258, -0.258, 0.40), (0.258, 0.25, 0.50), E),
    ((-0.245, -0.245, 0.50), (0.245, 0.262, 0.53), E),
    ((-0.20, 0.25, 0.40), (0.20, 0.34, 0.43), E)])
nuovo("cappello2_testa", "testa", [  # cappellino con la visiera
    ((-0.258, -0.258, 0.40), (0.258, 0.258, 0.55), E),
    ((-0.20, 0.258, 0.40), (0.20, 0.41, 0.42), E),
    ((-0.05, 0.258, 0.45), (0.05, 0.264, 0.51), "pg_accent"),
    ((-0.025, -0.025, 0.55), (0.025, 0.025, 0.57), "pg_accent")])
nuovo("cappello3_testa", "testa", [  # berretto di lana col pon pon
    ((-0.258, -0.258, 0.43), (0.258, 0.258, 0.56), E),
    ((-0.264, -0.264, 0.38), (0.264, 0.264, 0.43), "pg_accent"),
    ((-0.06, -0.06, 0.56), (0.06, 0.06, 0.67), "pg_white")])
nuovo("cappello4_testa", "testa", [  # cilindro
    ((-0.32, -0.32, 0.40), (0.32, 0.32, 0.425), E),
    ((-0.20, -0.20, 0.425), (0.20, 0.20, 0.75), E),
    ((-0.205, -0.205, 0.425), (0.205, 0.205, 0.47), "pg_accent")])
nuovo("cappello5_testa", "testa", [((-0.258, -0.262, 0.36), (0.258, 0.262, 0.40), E)])  # fascia

# ---------- occhiali ----------
aste = [*mx((0.14, 0.228, 0.245), (0.228, 0.236, 0.257), E), *mx((0.222, 0.02, 0.245), (0.23, 0.236, 0.257), E)]
nuovo("occhiali1_testa", "testa", [  # da vista
    *mx((0.04, 0.228, 0.267), (0.14, 0.238, 0.28), E),
    *mx((0.04, 0.228, 0.199), (0.14, 0.238, 0.212), E),
    *mx((0.04, 0.228, 0.199), (0.053, 0.238, 0.28), E),
    *mx((0.127, 0.228, 0.199), (0.14, 0.238, 0.28), E),
    ((-0.04, 0.228, 0.245), (0.04, 0.236, 0.257), E), *aste])
nuovo("occhiali2_testa", "testa", [  # da sole
    *mx((0.04, 0.228, 0.195), (0.145, 0.245, 0.285), "lenti"),
    ((-0.04, 0.228, 0.255), (0.04, 0.24, 0.27), E), *aste])
nuovo("occhiali3_testa", "testa", [  # tondi
    *mx((0.065, 0.228, 0.29), (0.115, 0.238, 0.30), E),
    *mx((0.065, 0.228, 0.18), (0.115, 0.238, 0.19), E),
    *mx((0.03, 0.228, 0.215), (0.04, 0.238, 0.265), E),
    *mx((0.14, 0.228, 0.215), (0.15, 0.238, 0.265), E),
    *mx((0.04, 0.228, 0.265), (0.065, 0.238, 0.29), E),
    *mx((0.115, 0.228, 0.265), (0.14, 0.238, 0.29), E),
    *mx((0.04, 0.228, 0.19), (0.065, 0.238, 0.215), E),
    *mx((0.115, 0.228, 0.19), (0.14, 0.238, 0.215), E),
    ((-0.03, 0.228, 0.25), (0.03, 0.236, 0.26), E),
    *mx((0.15, 0.228, 0.245), (0.228, 0.236, 0.257), E), *mx((0.222, 0.02, 0.245), (0.23, 0.236, 0.257), E)])

# ---------- barba ----------
nuovo("barba1_testa", "testa", [((-0.08, 0.218, 0.138), (0.08, 0.236, 0.162), H)])  # baffi
nuovo("barba2_testa", "testa", [  # barba piena
    ((-0.16, 0.215, -0.03), (0.16, 0.24, 0.10), H),
    *mx((0.16, 0.13, -0.03), (0.226, 0.24, 0.22), H),
    ((-0.09, 0.218, 0.135), (0.09, 0.238, 0.165), H),
    *mx((0.075, 0.218, 0.10), (0.16, 0.238, 0.165), H)])
nuovo("barba3_testa", "testa", [  # pizzetto
    ((-0.04, 0.215, 0.03), (0.04, 0.238, 0.105), H),
    ((-0.075, 0.218, 0.138), (0.075, 0.236, 0.155), H),
    *mx((0.06, 0.218, 0.10), (0.075, 0.236, 0.155), H)])

# ---------- collo ----------
nuovo("collo1_busto", "busto", [  # sciarpa
    ((-0.17, -0.16, 0.60), (0.17, 0.15, 0.70), E),
    ((0.04, 0.12, 0.30), (0.12, 0.16, 0.60), E),
    ((0.038, 0.12, 0.40), (0.122, 0.165, 0.43), "pg_accent"),
    ((0.038, 0.12, 0.48), (0.122, 0.165, 0.51), "pg_accent")])
nuovo("collo2_busto", "busto", [  # papillon
    ((-0.075, 0.12, 0.60), (0.075, 0.15, 0.655), E),
    ((-0.022, 0.12, 0.595), (0.022, 0.158, 0.66), E)])
nuovo("collo3_busto", "busto", [  # cravatta
    ((-0.03, 0.12, 0.60), (0.03, 0.15, 0.65), E),
    ((-0.045, 0.12, 0.25), (0.045, 0.145, 0.60), E),
    ((-0.03, 0.12, 0.22), (0.03, 0.145, 0.25), E)])
nuovo("collo4_busto", "busto", [  # collana
    *mx((0.09, 0.12, 0.58), (0.11, 0.135, 0.60), "oro"),
    *mx((0.06, 0.12, 0.55), (0.09, 0.135, 0.58), "oro"),
    *mx((0.03, 0.12, 0.52), (0.06, 0.135, 0.55), "oro"),
    ((-0.025, 0.12, 0.47), (0.025, 0.14, 0.52), "oro")])

# ---------- maglie ----------
S = "pg_hoodie"
T = ((-0.225, -0.125, 0.0), (0.225, 0.125, 0.66))
MANICA = ((-0.108, -0.108, -0.285), (0.108, 0.108, 0.055))
AVAMB = ((-0.112, -0.112, -0.165), (0.112, 0.112, 0.005))


def maniche(n, braccio, avambraccio):
    for s in "LR":
        nuovo(f"maglia{n}_braccio_{s}", "braccio_" + s, braccio)
        nuovo(f"maglia{n}_avambraccio_{s}", "avambraccio_" + s, avambraccio)


# 1: camicia e gilet (gilet del colore della maglietta, camicia bianca)
nuovo("maglia1_busto", "busto", [
    (*T, "pg_white"),
    ((-0.232, -0.132, 0.06), (0.232, 0.06, 0.58), S),
    *mx((0.035, 0.0, 0.06), (0.232, 0.132, 0.50), S),
    *mx((0.09, 0.0, 0.50), (0.232, 0.132, 0.58), S),
    *mx((0.02, 0.10, 0.62), (0.09, 0.135, 0.67), "pg_white"),
    *[((0.045, 0.132, z), (0.065, 0.14, z + 0.02), "oro") for z in (0.12, 0.22, 0.32, 0.42)]])
maniche(1, [(*MANICA, "pg_white")],
        [(*AVAMB, "pg_white"), ((-0.116, -0.116, -0.17), (0.116, 0.116, -0.12), "pg_white")])
# 2: canotta col numero 7 (braccia scoperte, polsini del colore dei dettagli)
nuovo("maglia2_busto", "busto", [
    (*T, S),
    ((-0.08, 0.12, 0.60), (0.08, 0.128, 0.661), "pg_skin"),
    ((-0.04, 0.12, 0.56), (0.04, 0.128, 0.60), "pg_skin"),
    ((-0.07, 0.125, 0.45), (0.07, 0.132, 0.49), "pg_white"),
    ((-0.07, 0.125, 0.40), (-0.03, 0.132, 0.45), "pg_white"),
    ((-0.05, 0.125, 0.35), (-0.01, 0.132, 0.40), "pg_white"),
    ((-0.03, 0.125, 0.30), (0.01, 0.132, 0.35), "pg_white"),
    ((-0.01, 0.125, 0.22), (0.03, 0.132, 0.30), "pg_white"),
    *mx((0.225, -0.03, 0.04), (0.231, 0.03, 0.60), "pg_accent")])
maniche(2, [((-0.104, -0.104, -0.285), (0.104, 0.104, 0.05), "pg_skin")],
        [((-0.104, -0.104, -0.165), (0.104, 0.104, 0.005), "pg_skin"),
         ((-0.108, -0.108, -0.20), (0.108, 0.108, -0.14), "pg_accent")])
# 3: giubbotto di pelle con la maglietta del colore dei dettagli
nuovo("maglia3_busto", "busto", [
    (*T, S),
    ((-0.075, 0.12, 0.04), (0.075, 0.129, 0.661), "pg_accent"),
    *mx((0.075, 0.125, 0.40), (0.13, 0.134, 0.661), S),
    *mx((0.075, 0.129, 0.04), (0.083, 0.133, 0.40), "argento"),
    *mx((0.16, 0.125, 0.60), (0.185, 0.133, 0.625), "argento"),
    *mx((0.195, 0.125, 0.60), (0.22, 0.133, 0.625), "argento"),
    *mx((0.13, 0.125, 0.25), (0.20, 0.134, 0.265), "argento"),
    ((-0.229, -0.129, 0.0), (0.229, 0.129, 0.05), S)])
maniche(3, [(*MANICA, S)], [(*AVAMB, S), ((0.104, -0.02, -0.16), (0.116, 0.02, -0.08), "argento")])
# 4: cardigan con la camicia del colore dei dettagli
nuovo("maglia4_busto", "busto", [
    (*T, S),
    ((-0.035, 0.12, 0.25), (0.035, 0.129, 0.661), "pg_accent"),
    *mx((0.035, 0.12, 0.62), (0.07, 0.132, 0.661), "pg_accent"),
    *mx((0.035, 0.125, 0.0), (0.05, 0.131, 0.661), S),
    *[((-0.012, 0.125, z), (0.012, 0.137, z + 0.024), "marrone") for z in (0.06, 0.13, 0.20)],
    *mx((0.09, 0.125, 0.12), (0.18, 0.137, 0.22), S),
    ((-0.233, -0.133, 0.0), (0.233, 0.133, 0.045), S)])
maniche(4, [(*MANICA, S)], [(*AVAMB, S), ((-0.116, -0.116, -0.17), (0.116, 0.116, -0.115), S)])

# ---------- pantaloni ----------
P = "pg_pants"
for s in "LR":
    c, st = "coscia_" + s, "stinco_" + s
    # 1: corti
    nuovo("pantaloni1_" + c, c, [((-0.11, -0.11, -0.2), (0.11, 0.11, 0.005), P),
                                 ((-0.103, -0.103, -0.295), (0.103, 0.103, -0.2), "pg_skin")])
    nuovo("pantaloni1_" + st, st, [((-0.103, -0.103, -0.24), (0.103, 0.103, 0.005), "pg_skin")])
    # 2: jeans coi buchi alle ginocchia e il risvolto
    nuovo("pantaloni2_" + c, c, [((-0.108, -0.108, -0.295), (0.108, 0.108, 0.005), P),
                                 ((-0.05, 0.104, -0.29), (0.05, 0.112, -0.24), "pg_skin")])
    nuovo("pantaloni2_" + st, st, [((-0.112, -0.112, -0.24), (0.112, 0.112, 0.005), P),
                                   ((-0.116, -0.116, -0.24), (0.116, 0.116, -0.19), P)])
    # ---------- scarpe ----------
    nuovo("scarpe1_" + st, st, [((-0.116, -0.116, -0.355), (0.116, 0.17, -0.235), "nero"),
                                ((-0.118, -0.118, -0.37), (0.118, 0.172, -0.355), "marrone")])
    nuovo("scarpe2_" + st, st, [((-0.118, -0.118, -0.37), (0.118, 0.17, -0.15), "nero"),
                                ((-0.122, -0.122, -0.37), (0.122, 0.174, -0.33), "nero"),
                                *[((-0.03, 0.118, z), (0.03, 0.124, z + 0.012), "argento") for z in (-0.3, -0.25, -0.2)]])
    nuovo("scarpe3_" + st, st, [((-0.118, -0.118, -0.33), (0.118, 0.17, -0.06), "marrone"),
                                ((-0.122, -0.122, -0.11), (0.122, 0.122, -0.06), "marrone"),
                                ((-0.118, -0.118, -0.37), (0.118, 0.0, -0.33), "marrone"),
                                ((-0.118, 0.06, -0.37), (0.118, 0.17, -0.33), "marrone")])

# in Blender si vede l'originale: i capi nuovi restano nascosti (l'esportazione li rende tutti visibili)
for o in nascosti:
    o.hide_set(True)
    o.hide_render = True
print("capi:", sorted(o.name for o in O if o.name[:1].isalpha() and any(ch.isdigit() for ch in o.name.split("_")[0])))
