"""Luci calcolate della sala poker (grafica Media e Alta, docs/poker.md, «Luci calcolate»).

Prende i modelli già esportati (public/lobby3d/models/sala-poker.glb e poker.glb), aggiunge ai pezzi fermi della sala
una seconda mappa UV («luci»), calcola con Cycles quanta luce arriva su ogni punto da ogni gruppo di luci e la salva
in una sola immagine, un gruppo per canale:
  R = lampadario, G = applique e bar, B = caminetto, A = ombra d'ambiente (occlusione).
Le luci sono bianche: il colore e l'intensità scelti dal tablet li mette il gioco (sala-poker-luci.js).
Scrive models/sala-poker-luci.png, models/sala-poker-luci.json (quanto vale il bianco di ogni canale) e riesporta
models/sala-poker.glb con la seconda mappa UV. Dopo: node scripts/luci-leggere.mjs poker (il gioco legge il .webp).

Si usa in sottofondo, dopo ogni nuova esportazione della sala:
  blender -b --factory-startup -P blender/sala_poker_luci.py
oppure dal Blender aperto, in una scena a parte (la crea lui: «Luci sala poker»), con exec del file e poi
tutto(lato, campioni) o i passi uno per volta.
"""

import json
import math
import os
import sys

import bpy
import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.join(os.getcwd(), "blender")
MODELLI = os.path.join(QUI, "..", "public", "lobby3d", "models")
SCENA = "Luci sala poker"

# pezzi fermi che ricevono le luci calcolate (gli altri restano con le luci del gioco)
FERMI = [
    "pavimento", "soffitto", "boiserie", "vetrate", "tappeto", "bancone", "mobile_bar", "credenza", "mobiletto",
    "caminetto", "quadro_0", "quadro_1", "quadro_2", "televisore", "bastoni_tende", "macchina_caffe", "specchio",
] + [f"sgabello_bar_{k}" for k in range(6)] + [f"sgabello_bar_base_{k}" for k in range(6)]
# lampade e fuoco: le luci sono già punti luminosi, i loro pezzi non fanno ombra nel calcolo
NASCOSTI = ["lampadario", "lampadario_gocce", "lampadario_luce", "applique", "applique_luce", "caminetto_fiamme",
            "notte", "luci_mensole"]
TAVOLO = (-1.075, -0.25)  # in Blender: x, y (nel gioco x = -1.075, z = 0.25)

# luci del gioco (sala-poker.js, fuoco.js) in coordinate di Blender (x, -z, y) e intensità a 100 (candele di three);
# in Blender una luce puntiforme di P watt illumina come una di P / 4π candele
GRUPPI = {
    "lampadario": dict(punti=[(-1.075, -0.25, 2.35)], candele=24, raggio=0.25),
    "applique": dict(punti=[(-3.6, 0.0, 1.8), (1.75, 2.75, 1.8), (3.55, 0.4, 2.0)], candele=5, raggio=0.08),
    "fuoco": dict(punti=[(-0.91, 2.6, 0.5)], candele=4.2, raggio=0.2),
}


def scena():
    """La scena di lavoro: nel Blender aperto una scena a parte, in sottofondo quella vuota di partenza."""
    sc = bpy.data.scenes.get(SCENA) or bpy.data.scenes.new(SCENA)
    if bpy.context.window:
        bpy.context.window.scene = sc
    return sc


def prepara():
    sc = scena()
    for o in list(sc.collection.all_objects):
        bpy.data.objects.remove(o)
    for nome in ("sala", "tavolo", "luci"):
        c = bpy.data.collections.get(SCENA + " " + nome) or bpy.data.collections.new(SCENA + " " + nome)
        if c.name not in sc.collection.children:
            sc.collection.children.link(c)

    def importa(file, coll):
        lc = bpy.context.view_layer.layer_collection.children[coll.name]
        bpy.context.view_layer.active_layer_collection = lc
        prima = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELLI, file))
        return [o for o in bpy.data.objects if o not in prima]

    sala = importa("sala-poker.glb", bpy.data.collections[SCENA + " sala"])
    tav = importa("poker.glb", bpy.data.collections[SCENA + " tavolo"])
    for o in tav:
        if o.parent is None:
            o.location.x += TAVOLO[0]
            o.location.y += TAVOLO[1]
    for o in sala:
        base = o.name.split(".")[0]
        if base in NASCOSTI:
            o.hide_render = True
    # niente luce dalle superfici che brillano: ogni gruppo è solo le sue luci
    for o in sala + tav:
        for s in getattr(o, "material_slots", []):
            m = s.material
            if m and m.use_nodes:
                for n in m.node_tree.nodes:
                    if n.type == "BSDF_PRINCIPLED":
                        if "luci_em" not in m:
                            m["luci_em"] = n.inputs["Emission Strength"].default_value  # rimessa da esporta()
                        n.inputs["Emission Strength"].default_value = 0.0
    luci = bpy.data.collections[SCENA + " luci"]
    for g, d in GRUPPI.items():
        for k, p in enumerate(d["punti"]):
            ld = bpy.data.lights.new(f"luce_{g}_{k}", "POINT")
            ld.energy = 4 * math.pi * d["candele"]
            ld.shadow_soft_size = d["raggio"]
            ld.color = (1, 1, 1)
            lo = bpy.data.objects.new(f"luce_{g}_{k}", ld)
            lo.location = p
            luci.objects.link(lo)
    # mondo nero: fuori dalle vetrate è notte
    sc.world = sc.world or bpy.data.worlds.new(SCENA)
    sc.world.use_nodes = True
    bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[1].default_value = 0.0
    print("importati", len(sala), "pezzi della sala e", len(tav), "del tavolo")
    return sala


def fermi():
    return [o for o in bpy.data.collections[SCENA + " sala"].objects if o.type == "MESH" and o.name.split(".")[0] in FERMI]


def mappa_uv(margine=0.002):
    """Seconda mappa UV «luci», tutti i pezzi fermi insieme in un solo quadrato, stessa densità per tutti."""
    obs = fermi()
    for o in obs:
        if o.data.users > 1:
            o.data = o.data.copy()
        # una sala già passata di qui ha la mappa delle luci vecchia come seconda: si toglie (resta solo la prima)
        while len(o.data.uv_layers) > 1:
            o.data.uv_layers.remove(o.data.uv_layers[-1])
        uv = o.data.uv_layers.new(name="luci")
        o.data.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object and bpy.context.object.mode != "OBJECT" else None
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margine, area_weight=0.0,
                             correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=margine, shape_method="CONCAVE", margin_method="FRACTION")
    bpy.ops.object.mode_set(mode="OBJECT")
    print("mappa UV su", len(obs), "pezzi")


def _immagine(lato):
    im = bpy.data.images.get("luci_cotte")
    if im and im.size[0] != lato:
        bpy.data.images.remove(im)
        im = None
    if not im:
        im = bpy.data.images.new("luci_cotte", lato, lato, alpha=False, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    for o in fermi():
        for s in o.material_slots:
            m = s.material
            if not m or not m.use_nodes:
                continue
            nt = m.node_tree
            n = nt.nodes.get("luci_cotte") or nt.nodes.new("ShaderNodeTexImage")
            n.name = "luci_cotte"
            n.image = im
            nt.nodes.active = n
    return im


def cuoci(gruppo, lato=2048, campioni=256):
    """Calcola un gruppo («lampadario», «applique», «fuoco» o «ombra») e restituisce i valori (lato x lato)."""
    sc = scena()
    sc.render.engine = "CYCLES"
    try:
        p = bpy.context.preferences.addons["cycles"].preferences
        p.compute_device_type = "OPTIX"
        p.refresh_devices()
        for d in p.devices:
            d.use = True
        sc.cycles.device = "GPU"
    except Exception:
        sc.cycles.device = "CPU"
    sc.cycles.samples = campioni
    sc.cycles.use_denoising = False
    for o in bpy.data.collections[SCENA + " luci"].objects:
        o.hide_render = not o.name.startswith(f"luce_{gruppo}_")
    im = _immagine(lato)
    bpy.ops.object.select_all(action="DESELECT")
    obs = fermi()
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    sc.render.bake.margin = 3
    sc.render.bake.target = "IMAGE_TEXTURES"
    if gruppo == "ombra":
        sc.cycles.samples = max(64, campioni // 2)
        sc.world.light_settings.distance = 0.6  # solo le ombre vicine: angoli, fessure, sotto i mobili
        bpy.ops.object.bake(type="AO")
    else:
        sc.render.bake.use_pass_direct = True
        sc.render.bake.use_pass_indirect = True
        sc.render.bake.use_pass_color = False
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    px = np.empty(lato * lato * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(lato, lato, 4)
    v = px[..., 0] * 0.2126 + px[..., 1] * 0.7152 + px[..., 2] * 0.0722
    np.save(os.path.join(bpy.app.tempdir, f"luci_{gruppo}.npy"), v)
    print("cotto", gruppo, "massimo", float(v.max()), "medio", float(v[v > 0].mean()) if (v > 0).any() else 0)
    return v


def salva(canali):
    """canali: dict gruppo -> valori. PNG RGBA con radice quadrata (più precisione negli scuri) e il json dei massimi."""
    ordine = ["lampadario", "applique", "fuoco"]
    lato = canali["ombra"].shape[0]
    out = np.zeros((lato, lato, 4), dtype=np.float32)
    massimi = {}
    for i, g in enumerate(ordine):
        v = canali[g]
        m = float(np.percentile(v[v > 0], 99.7)) if (v > 0).any() else 1.0
        massimi[g] = round(m, 5)
        out[..., i] = np.sqrt(np.clip(v / m, 0, 1))
    out[..., 3] = np.clip(canali["ombra"], 0, 1)
    im = bpy.data.images.get("luci_png") or bpy.data.images.new("luci_png", lato, lato, alpha=True)
    im.scale(lato, lato)
    im.colorspace_settings.name = "Non-Color"
    im.alpha_mode = "STRAIGHT"
    im.pixels.foreach_set(out.ravel())
    im.filepath_raw = os.path.join(MODELLI, "sala-poker-luci.png")
    im.file_format = "PNG"
    im.save()
    with open(os.path.join(MODELLI, "sala-poker-luci.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"canali": ordine + ["ombra"], "massimi": massimi, "lato": lato}, f)
        f.write("\n")
    print("salvato", massimi)


def esporta(file=None):
    """Riesporta la sala (solo i suoi pezzi, non il tavolo) con la seconda mappa UV."""
    for o in fermi():
        for s in o.material_slots:
            m = s.material
            if m and m.use_nodes and m.node_tree.nodes.get("luci_cotte"):
                m.node_tree.nodes.remove(m.node_tree.nodes["luci_cotte"])
        o.data.uv_layers.active = o.data.uv_layers[0]
    for o in bpy.data.collections[SCENA + " sala"].objects:
        o.hide_render = False
        for s in getattr(o, "material_slots", []):
            m = s.material
            if m and "luci_em" in m:
                for n in m.node_tree.nodes:
                    if n.type == "BSDF_PRINCIPLED":
                        n.inputs["Emission Strength"].default_value = m["luci_em"]
                del m["luci_em"]
    # solo la raccolta della sala (nel Blender aperto le altre scene possono avere pezzi selezionati)
    lc = bpy.context.view_layer.layer_collection.children[SCENA + " sala"]
    bpy.context.view_layer.active_layer_collection = lc
    file = file or os.path.join(MODELLI, "sala-poker.glb")
    bpy.ops.export_scene.gltf(filepath=file, export_format="GLB", use_selection=False, use_active_scene=True,
                              use_active_collection=True, use_active_collection_with_nested=True, export_yup=True,
                              export_texcoords=True, export_normals=True, export_apply=False, export_animations=False,
                              export_extras=False, export_cameras=False, export_lights=False)
    pulisci_nomi(file)
    print("esportato", file)


def pulisci_nomi(file):
    """Nel Blender aperto i nomi già usati da altre scene prendono «.001», «.003»…: nel glb tornano quelli del modello."""
    import re
    import struct

    with open(file, "rb") as f:
        b = f.read()
    n = struct.unpack_from("<I", b, 12)[0]
    j = json.loads(b[20:20 + n])
    for chiave in ("nodes", "meshes", "materials"):
        for x in j.get(chiave, []):
            if "name" in x:
                x["name"] = re.sub(r"\.\d{3}$", "", x["name"])
    t = json.dumps(j, separators=(",", ":")).encode("utf-8")
    t += b" " * (-len(t) % 4)
    resto = b[20 + n:]
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(t) + len(resto)) + struct.pack("<II", len(t), 0x4E4F534A) + t + resto
    with open(file, "wb") as f:
        f.write(out)


def tutto(lato=2048, campioni=256, file=None):
    prepara()
    mappa_uv()
    canali = {g: cuoci(g, lato, campioni) for g in ["lampadario", "applique", "fuoco", "ombra"]}
    salva(canali)
    esporta(file)


if __name__ == "__main__" and bpy.app.background:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "riusa" in argv:
        # cambiati solo pezzi che non sono nel calcolo (bottiglie, bicchieri…): stessa mappa UV dei pezzi fermi
        # (smart_project dà sempre lo stesso risultato sugli stessi pezzi), si tiene l'immagine delle luci che c'è
        prepara()
        mappa_uv()
        esporta()
    else:
        tutto(int(argv[0]) if argv else 2048, int(argv[1]) if len(argv) > 1 else 256)
