"""Venti personaggi a caso coi capi del guardaroba (docs/finiture-lobby.md, «Guardaroba del personaggio»).

Si lancia nel Blender aperto su blender/personaggio.blend (dopo personaggio_guardaroba.py): copia il personaggio
venti volte con capi e colori a caso (sempre gli stessi: il caso parte da un numero fisso), in file da 5 x 4, e salva
il risultato come blender/personaggio_2.blend senza il personaggio di partenza. personaggio.blend non viene salvato.
I colori sono quelli che si scelgono nelle Impostazioni (public/appearance.js).
"""

import os
import random
import re

import bpy

QUI = os.path.dirname(os.path.abspath(bpy.data.filepath))
O = bpy.data.objects
radice = O["personaggio"]
caso = random.Random(20)

MAGLIETTE = ["#eee4c9", "#e5be43", "#d6813c", "#cf514d", "#d58da9", "#8662b1", "#66b8cf", "#3c62a3", "#529766", "#333b42"]
DETTAGLI = ["#d62828", "#f2f0ea", "#f2c230", "#ef7d22", "#e36aa5", "#8a5ad6", "#3cc4e6", "#2f5fd0", "#36b25a", "#1d1f23"]
CAPELLI = ["#4a2a17", "#1c1612", "#c9a256", "#8e3b1f", "#8a8a86", "#2d5fa8", "#d56fa0"]
PELLI = ["#f1c7a5", "#e9b393", "#d79a6b", "#b77b4c", "#8d5a3b", "#5e3a26"]
ACCESSORI = ["#1d1f23", "#8a8f96", "#f2f0ea", "#cdb48a", "#6b4426", "#b8262b", "#2f4f8f", "#3f7a4a", "#e2b833", "#d97aa6"]
# quanti capi per categoria (0 compreso) e quanto spesso esce lo 0 («niente» o l'originale)
CATEGORIE = {"cappello": (6, 0.4), "capelli": (6, 0.2), "occhiali": (4, 0.5), "barba": (4, 0.6), "collo": (5, 0.4),
             "maglia": (5, 0.2), "pantaloni": (3, 0.3), "scarpe": (4, 0.3)}
CAPO = re.compile(r"^(" + "|".join(CATEGORIE) + r")(\d)_")


def lineare(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def tinta(base, nome, colore):
    m = base.copy()
    m.name = nome
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*lineare(colore), 1)
    m.diffuse_color = (*lineare(colore), 1)
    return m


COLORE_DI = {"pg_hoodie": "maglietta", "pg_pants": "pantaloni", "pg_accent": "dettagli", "pg_hair": "capelli",
             "pg_skin": "pelle", "pg_extra": "accessori"}

for k in range(1, 21):
    scelta = {c: (0 if caso.random() < p0 else caso.randrange(1, n)) for c, (n, p0) in CATEGORIE.items()}
    colori = {"maglietta": caso.choice(MAGLIETTE), "pantaloni": caso.choice(MAGLIETTE), "dettagli": caso.choice(DETTAGLI),
              "capelli": caso.choice(CAPELLI), "pelle": caso.choice(PELLI), "accessori": caso.choice(ACCESSORI)}
    mats = {n: tinta(bpy.data.materials[n], f"{n}__{k:02d}", colori[c]) for n, c in COLORE_DI.items()}
    sotto_cappello = scelta["cappello"] in (1, 2, 3, 4)

    def copia(o, padre):
        m = CAPO.match(o.name)
        if m and int(m.group(2)) != scelta[m.group(1)]:
            return
        if m and m.group(1) == "capelli" and o.name.endswith("_sopra") and sotto_cappello:
            return
        n = o.copy()
        n.name = f"{o.name}_{k:02d}"
        if o.data:
            n.data = o.data.copy()
            n.data.name = n.name
            for i, s in enumerate(n.data.materials):
                if s and s.name in mats:
                    n.data.materials[i] = mats[s.name]
        for c in o.users_collection:
            c.objects.link(n)
        n.parent = padre
        n.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        n.hide_render = False
        for c in o.children:
            copia(c, n)
        return n

    r = copia(radice, None)
    r.location = ((k - 1) % 5 * 1.1, -((k - 1) // 5) * 1.4, 0)
    r["capi"] = "".join(str(scelta[c]) for c in CATEGORIE)
    print(k, r["capi"], colori)

for o in [radice] + list(radice.children_recursive):
    bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, "personaggio_2.blend"))
print("salvato", bpy.data.filepath)
