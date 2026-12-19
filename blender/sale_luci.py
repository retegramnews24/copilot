"""Luci calcolate di una sala della Lobby fatta nel codice (docs/finiture-lobby.md, «Luci calcolate nelle altre sale»).

Si usa da `node scripts/sale-luci.mjs <sala>`, che prende i pezzi dalla Lobby dell'anteprima e lancia:
  blender -b --factory-startup -P blender/sale_luci.py -- <file dei pezzi> <sala> [lato] [campioni]

Costruisce i pezzi fermi della sala (coordinate del mondo, punti e triangoli nello stesso ordine del gioco), le
strisce LED e le luci del gioco, dà a tutti i pezzi una seconda mappa UV («luci», un solo quadrato) e calcola con
Cycles quanta luce arriva su ogni punto, un gruppo per canale:
  R = faretti dei tavoli, G = luci della sala, B = strisce LED e lumini, A = ombra d'ambiente.
Le luci sono bianche, con la forza della luce del gioco per la luminosità del suo colore: il colore lo mette il gioco
(colori nel json, la media dei colori del gruppo). Scrive in public/lobby3d/models:
  <file>.png  l'immagine (radice quadrata della luce; il bianco vale «massimi»)
  <file>.json massimi, colori e l'elenco dei pezzi (chiave, punti nuovi, indici)
  <file>.bin  per ogni pezzo: da quale punto vecchio viene ogni punto nuovo (Uint32), i triangoli sui punti nuovi
              (Uint32, stesso ordine di prima) e la mappa (Uint16, v girata come nei glb)
"""

import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.join(os.getcwd(), "blender")
MODELLI = os.path.join(QUI, "..", "public", "lobby3d", "models")
FILE = {"biliardo": "sala-biliardo-luci", "tavoli": "sala-tavoli-luci", "cinema": "sala-cinema-luci",
        "atrio": "sala-atrio-luci", "giochi": "sala-giochi-luci", "bowling": "sala-bowling-luci"}


def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def b(v):
    """Dal gioco (y in alto) a Blender (z in alto): x, -z, y."""
    a = np.asarray(v, dtype=np.float64).reshape(-1, 3)
    return np.stack([a[:, 0], -a[:, 2], a[:, 1]], axis=1)


def materiale(colore, emette=None):
    chiave = ("em_" + "_".join(f"{x:.4f}" for x in emette)) if emette else ("m_" + "_".join(f"{x:.4f}" for x in colore))
    m = bpy.data.materials.get(chiave)
    if m:
        return m
    m = bpy.data.materials.new(chiave)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*[min(1.0, x) for x in colore], 1)
    p.inputs["Roughness"].default_value = 1.0
    p.inputs["Metallic"].default_value = 0.0
    # niente lucido: nel calcolo i muri sono opachi del tutto, se no la luce rimbalza come su uno specchio e nascono
    # le «lucciole» (punti chiari isolati nella mappa, 13 dicembre 2026)
    if "Specular IOR Level" in p.inputs:
        p.inputs["Specular IOR Level"].default_value = 0.0
    if emette:
        p.inputs["Base Color"].default_value = (0, 0, 0, 1)
        p.inputs["Emission Color"].default_value = (*emette, 1)
        p.inputs["Emission Strength"].default_value = 1.0
        m["emette"] = 1
        # le strisce LED si cercano sempre (non solo quando un raggio ci capita per caso): è il rumore a «lucciole»
        m.cycles.emission_sampling = "FRONT_BACK"
    return m


def scena(sala):
    """Una scena a parte («Luci sala <sala>»): nel Blender aperto non si tocca niente del resto."""
    nome = f"Luci sala {sala}"
    sc = bpy.data.scenes.get(nome) or bpy.data.scenes.new(nome)
    if bpy.context.window:
        if bpy.context.object and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        bpy.context.window.scene = sc
    return sc


def costruisci(d):
    sc = scena(d["sala"])
    for o in list(sc.collection.all_objects):
        bpy.data.objects.remove(o)
    pezzi, saltati = [], []
    for i, p in enumerate(d["pezzi"]):
        v = b(p["pos"])
        tri = np.asarray(p["tri"], dtype=np.int64).reshape(-1, 3)
        # triangoli con due angoli sullo stesso punto: in Blender non si fanno (nel gioco non si vedono)
        buoni = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
        me = bpy.data.meshes.new(f"p{i}")
        me.from_pydata(v.tolist(), [], tri[buoni].tolist())
        me.update()
        # materiali per gruppo di triangoli
        idx = np.zeros(len(tri), dtype=np.int64)
        for k, g in enumerate(p["gruppi"]):
            me.materials.append(materiale(g["c"]))
            idx[g["da"]:g["da"] + g["n"]] = k
        me.polygons.foreach_set("material_index", idx[buoni])
        if p["nor"]:
            me.polygons.foreach_set("use_smooth", np.ones(int(buoni.sum()), dtype=bool))
            try:
                me.normals_split_custom_set_from_vertices(b(p["nor"]).tolist())
            except Exception as e:  # noqa: BLE001
                print("normali non messe", i, e)
        o = bpy.data.objects.new(f"p{i}", me)
        sc.collection.objects.link(o)
        pezzi.append(o)
        saltati.append(buoni)
    # pezzi che fanno solo ombra (tavoli e sedie a istanze della sala tavoli): nel calcolo ma senza mappa
    for i, s in enumerate(d.get("ombre", [])):
        me = bpy.data.meshes.new(f"ombra{i}")
        tri = np.asarray(s["tri"], dtype=np.int64).reshape(-1, 3)
        buoni = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
        me.from_pydata(b(s["pos"]).tolist(), [], tri[buoni].tolist())
        me.update()
        me.materials.append(materiale(s["c"]))
        o = bpy.data.objects.new(f"ombra{i}", me)
        sc.collection.objects.link(o)
    for i, e in enumerate(d["emettitori"]):
        # le cose piccole che brillano (lampadine di pochi centimetri) diventano lampadine puntiformi con la stessa
        # luce (flusso = π × area × luminosità): una superficie piccola e forte il calcolo la trova solo per caso e
        # lascia la grana (soffitto dell'atrio, 13 dicembre 2026); un punto lo trova sempre
        v = b(e["pos"])
        lato = float(np.max(v.max(axis=0) - v.min(axis=0)))
        if lato < 0.25 and lum(e["c"]) > 0:
            tri = np.asarray(e["tri"]).reshape(-1, 3)
            area = float(np.sum(np.linalg.norm(np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]), axis=1)) / 2)
            ld = bpy.data.lights.new(f"luce_2_e{i}", "POINT")
            ld.energy = math.pi * area * lum(e["c"])
            ld.color = tuple(min(1.0, x / lum(e["c"])) for x in e["c"])
            ld.shadow_soft_size = lato / 2
            lo = bpy.data.objects.new(ld.name, ld)
            lo.location = Vector(v.mean(axis=0))
            sc.collection.objects.link(lo)
            continue
        me = bpy.data.meshes.new(f"led{i}")
        me.from_pydata(b(e["pos"]).tolist(), [], np.asarray(e["tri"]).reshape(-1, 3).tolist())
        me.update()
        me.materials.append(materiale([0, 0, 0], emette=e["c"]))
        o = bpy.data.objects.new(f"led{i}", me)
        sc.collection.objects.link(o)
    for k, l in enumerate(d["luci"]):
        tipo = "SPOT" if l["tipo"] == "faretto" else "POINT"
        ld = bpy.data.lights.new(f"luce_{l['gruppo']}_{k}", tipo)
        ld.energy = 4 * math.pi * l["cd"] * lum(l["c"])
        ld.color = (1, 1, 1)
        ld.shadow_soft_size = 0.12 if tipo == "SPOT" else (0.1 if l["gruppo"] == 1 else 0.04)  # lampadine di 4 cm, non punti
        lo = bpy.data.objects.new(ld.name, ld)
        lo.location = Vector(b(l["pos"])[0])
        if tipo == "SPOT":
            ld.spot_size = 2 * l["angolo"]
            ld.spot_blend = l["penombra"]
            lo.rotation_euler = Vector(b(l["dir"])[0]).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(lo)
    sc.world = sc.world or bpy.data.worlds.new("mondo")
    sc.world.use_nodes = True
    bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[1].default_value = 0.0
    print("costruiti", len(pezzi), "pezzi,", len(d["emettitori"]), "LED,", len(d["luci"]), "luci")
    return pezzi, saltati


def mappa_uv(pezzi, margine=0.002):
    for o in pezzi:
        o.data.uv_layers.new(name="luci")
    bpy.ops.object.select_all(action="DESELECT")
    for o in pezzi:
        o.select_set(True)
    bpy.context.view_layer.objects.active = pezzi[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margine, area_weight=0.0,
                             correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=margine, shape_method="CONCAVE", margin_method="FRACTION")
    bpy.ops.object.mode_set(mode="OBJECT")


def unisci(pezzi):
    """Una copia di tutti i pezzi in un pezzo solo, per il calcolo (Cycles calcola un pezzo alla volta: 169 pezzi
    erano 169 calcoli). La mappa «luci» resta quella di ogni pezzo; i pezzi veri servono solo per salvarla."""
    sc = bpy.context.scene
    vecchio = sc.objects.get("tutti_uniti")
    if vecchio:
        bpy.data.objects.remove(vecchio)
    # i pezzi attaccati a una lampadina (paralumi dei lampadari) restano a parte e non fermano la luce, come nel gioco
    # (le luci di three non hanno ombre): chiusa nel paralume la luce usciva solo rimbalzando e la mappa veniva granulosa
    # (atrio, 13 dicembre 2026: 12% di grana contro il 2-5% delle altre sale)
    lampadine = [o.matrix_world.translation.copy() for o in sc.objects if o.type == "LIGHT"]

    def vicino(o):
        pts = [o.matrix_world @ Vector(v) for v in o.bound_box]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))) - Vector((0.15,) * 3)
        hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))) + Vector((0.15,) * 3)
        return any(all(lo[i] <= q[i] <= hi[i] for i in range(3)) for q in lampadine)

    copie, aparte = [], []
    for o in pezzi:
        c = o.copy()
        c.data = o.data.copy()
        sc.collection.objects.link(c)
        if vicino(o):
            # né ombra né rimbalzo: illuminati da vicinissimo, rimandavano la luce a caso (grana sul soffitto)
            c.visible_shadow = False
            c.visible_diffuse = False
            c.visible_glossy = False
            c.visible_transmission = False
            aparte.append(c)
        else:
            copie.append(c)
    bpy.ops.object.select_all(action="DESELECT")
    for c in copie:
        c.select_set(True)
    bpy.context.view_layer.objects.active = copie[0]
    bpy.ops.object.join()
    uno = bpy.context.view_layer.objects.active
    uno.name = "tutti_uniti"
    for o in pezzi:
        o.hide_render = True
    print("a parte (vicino alle lampadine):", len(aparte))
    return [uno] + aparte


def cuoci(pezzi, gruppo, lato, campioni):
    """gruppo 0, 1, 2 (luci) o «ombra»: valori lato x lato (luminosità)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    try:
        p = bpy.context.preferences.addons["cycles"].preferences
        p.compute_device_type = "OPTIX"
        p.refresh_devices()
        for dv in p.devices:
            dv.use = True
        sc.cycles.device = "GPU"
    except Exception:  # noqa: BLE001
        sc.cycles.device = "CPU"
    # i LED sono luci deboli e sparse: più campioni, se no il rumore si vede quando la mappa si porta al massimo
    sc.cycles.samples = campioni * 4 if gruppo == 2 else campioni
    sc.cycles.use_denoising = False
    # contro le «lucciole»: niente caustiche, riflessi sfocati, e un tetto alla luce di un solo rimbalzo
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    print("dispositivo", sc.cycles.device, bpy.context.preferences.addons["cycles"].preferences.compute_device_type,
          flush=True)
    for o in sc.objects:
        if o.type == "LIGHT":
            o.hide_render = not o.name.startswith(f"luce_{gruppo}_")
    for m in bpy.data.materials:
        if "emette" in m:
            pr = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            pr.inputs["Emission Strength"].default_value = 1.0 if gruppo == 2 else 0.0
    im = bpy.data.images.get("luci_cotte")
    if im and im.size[0] != lato:
        bpy.data.images.remove(im)
        im = None
    if not im:
        im = bpy.data.images.new("luci_cotte", lato, lato, alpha=False, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    # solo i materiali di questo calcolo («m_…»): nel Blender aperto gli altri materiali non si toccano
    for m in bpy.data.materials:
        if "emette" in m or not m.use_nodes or not m.name.startswith("m_"):
            continue
        nt = m.node_tree
        pr = next((x for x in nt.nodes if x.type == "BSDF_PRINCIPLED"), None)
        if pr and "Specular IOR Level" in pr.inputs:
            pr.inputs["Specular IOR Level"].default_value = 0.0  # anche nei materiali già fatti: opachi del tutto
        n = nt.nodes.get("luci_cotte") or nt.nodes.new("ShaderNodeTexImage")
        n.name = "luci_cotte"
        n.image = im
        nt.nodes.active = n
    bpy.ops.object.select_all(action="DESELECT")
    for o in pezzi:
        o.select_set(True)
    bpy.context.view_layer.objects.active = pezzi[0]
    sc.render.bake.margin = 3
    sc.render.bake.target = "IMAGE_TEXTURES"
    if gruppo == "normali":
        # verso dove guarda ogni punto della mappa: guida il pulitore (non mescola pezzi diversi vicini nella mappa)
        sc.cycles.samples = 1
        bpy.ops.object.bake(type="NORMAL", normal_space="OBJECT")
        px = np.empty(lato * lato * 4, dtype=np.float32)
        im.pixels.foreach_get(px)
        return px.reshape(lato, lato, 4)[..., :3] * 2 - 1
    if gruppo == "ombra":
        sc.cycles.samples = max(64, campioni // 2)
        sc.world.light_settings.distance = 0.6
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
    print("cotto", gruppo, "massimo", float(v.max()))
    return v


def pulisci(v, normali):
    """Il pulitore della luce di Blender (OIDN, nodo Denoise del compositor) su una mappa calcolata: toglie la grana
    che resta anche con molti raggi (13 dicembre 2026, il proprietario: «il disturbo sul tetto c'è sempre, anche sulle
    pareti»: nelle zone scure del soffitto un punto su due saltava del 5%). Guidato dalla direzione delle superfici,
    così non mescola la luce di pezzi diversi che stanno vicini nella mappa. Fuori dalle isole resta com'era."""
    import tempfile

    lato = v.shape[0]
    valido = np.linalg.norm(normali, axis=2) > 0.5
    # fuori dalle isole: i valori dei vicini (se no il bordo delle isole si scurisce col nero di fuori)
    pieno, ok = v.copy(), valido.copy()
    for _ in range(12):
        somma = np.zeros_like(pieno)
        n = np.zeros_like(pieno)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            somma += np.roll(np.roll(np.where(ok, pieno, 0), dy, 0), dx, 1)
            n += np.roll(np.roll(ok.astype(np.float32), dy, 0), dx, 1)
        nuovo = ~ok & (n > 0)
        pieno[nuovo] = somma[nuovo] / n[nuovo]
        ok |= nuovo

    def immagine(nome, px):
        im = bpy.data.images.get(nome)
        if im:
            bpy.data.images.remove(im)
        im = bpy.data.images.new(nome, lato, lato, alpha=True, float_buffer=True)
        im.colorspace_settings.name = "Non-Color"
        im.pixels.foreach_set(px.astype(np.float32).ravel())
        return im

    px = np.ones((lato, lato, 4), np.float32)
    px[..., 0] = px[..., 1] = px[..., 2] = pieno
    nor = np.ones((lato, lato, 4), np.float32)
    nor[..., :3] = normali
    sc = bpy.data.scenes.get("Pulitore") or bpy.data.scenes.new("Pulitore")
    sc.render.resolution_x = sc.render.resolution_y = lato
    sc.render.resolution_percentage = 100
    try:
        sc.render.engine = "BLENDER_WORKBENCH"  # la scena è vuota: conta solo il compositor
    except TypeError:
        pass
    if not sc.camera:
        cam = bpy.data.objects.new("cam_pulitore", bpy.data.cameras.new("cam_pulitore"))
        sc.collection.objects.link(cam)
        sc.camera = cam
    ng = bpy.data.node_groups.get("pulitore") or bpy.data.node_groups.new("pulitore", "CompositorNodeTree")
    ng.nodes.clear()
    if not any(getattr(s, "in_out", "") == "OUTPUT" for s in ng.interface.items_tree):
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    entra = ng.nodes.new("CompositorNodeImage")
    entra.image = immagine("pul_luce", px)
    verso = ng.nodes.new("CompositorNodeImage")
    verso.image = immagine("pul_normali", nor)
    den = ng.nodes.new("CompositorNodeDenoise")
    if "HDR" in den.inputs:
        den.inputs["HDR"].default_value = True
    esce = ng.nodes.new("NodeGroupOutput")
    ng.links.new(entra.outputs[0], den.inputs["Image"])
    ng.links.new(verso.outputs[0], den.inputs["Normal"])
    den.inputs["Albedo"].default_value = (1, 1, 1, 1)
    ng.links.new(den.outputs[0], esce.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    bpy.ops.render.render(scene=sc.name)
    file = os.path.join(tempfile.gettempdir(), "luci_pulite.exr")
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "32"
    bpy.data.images["Render Result"].save_render(filepath=file, scene=sc)
    pi = bpy.data.images.load(file, check_existing=False)
    r = np.array(pi.pixels[:], np.float32).reshape(lato, lato, 4)[..., 0]
    bpy.data.images.remove(pi)
    return np.where(valido, np.maximum(r, 0), v)


def colori(d):
    """Il colore di ogni gruppo: media dei colori (luminosità 1) pesata con la forza."""
    out = []
    for g in range(3):
        somma, peso = np.zeros(3), 0.0
        for l in d["luci"]:
            if l["gruppo"] == g and lum(l["c"]) > 0:
                w = l["cd"] * lum(l["c"])
                somma += w * np.asarray(l["c"]) / lum(l["c"])
                peso += w
        if g == 2:
            for e in d["emettitori"]:
                if lum(e["c"]) > 0:
                    somma += 10 * np.asarray(e["c"]) / lum(e["c"])
                    peso += 10
        out.append([round(float(x), 5) for x in (somma / peso if peso else np.ones(3))])
    return out


def salva(d, sala, pezzi, saltati, canali):
    nome = FILE[sala]
    lato = canali["ombra"].shape[0]
    out = np.zeros((lato, lato, 4), dtype=np.float32)
    massimi = []
    for i in range(3):
        v = canali[i]
        m = float(np.percentile(v[v > 0], 99.7)) if (v > 0).any() else 1.0
        massimi.append(round(m, 5))
        out[..., i] = np.sqrt(np.clip(v / m, 0, 1))
    out[..., 3] = np.clip(canali["ombra"], 0, 1)
    im = bpy.data.images.new("luci_png", lato, lato, alpha=True)
    im.colorspace_settings.name = "Non-Color"
    im.alpha_mode = "STRAIGHT"
    im.pixels.foreach_set(out.ravel())
    im.filepath_raw = os.path.join(MODELLI, nome + ".png")
    im.file_format = "PNG"
    im.save()
    # punti nuovi: un punto per ogni coppia (punto vecchio, posto nella mappa)
    elenco, parti = [], []
    for p, o, buoni in zip(d["pezzi"], pezzi, saltati):
        tri = np.asarray(p["tri"], dtype=np.int64)
        uv = np.zeros((len(tri), 2), dtype=np.float64)
        n = len(o.data.loops)
        luv = np.empty(n * 2, dtype=np.float64)
        o.data.uv_layers["luci"].data.foreach_get("uv", luv)
        angoli = np.repeat(buoni, 3)  # gli angoli dei triangoli fatti in Blender, nello stesso ordine
        uv[angoli] = luv.reshape(-1, 2)
        qu = np.clip(np.round(uv[:, 0] * 65535), 0, 65535).astype(np.int64)
        qv = np.clip(np.round((1 - uv[:, 1]) * 65535), 0, 65535).astype(np.int64)
        chiavi = (tri << 32) | (qu << 16) | qv
        uniche, indici = np.unique(chiavi, return_inverse=True)
        remap = (uniche >> 32).astype(np.uint32)
        uvn = np.stack([(uniche >> 16) & 0xFFFF, uniche & 0xFFFF], axis=1).astype(np.uint16)
        elenco.append({"k": p["k"], "v": int(len(remap)), "i": int(len(indici))})
        parti += [remap.tobytes(), indici.astype(np.uint32).tobytes(), uvn.tobytes()]
    with open(os.path.join(MODELLI, nome + ".bin"), "wb") as f:
        for x in parti:
            f.write(x)
    with open(os.path.join(MODELLI, nome + ".json"), "w", encoding="utf-8", newline="\n") as f:
        # forze: quanta luce (candele per luminosità) c'era nel calcolo per gruppo: il gioco la confronta con le luci
        # vere a ogni fotogramma (nel cinema col film si abbassano)
        forze = [round(sum(l["cd"] * lum(l["c"]) for l in d["luci"] if l["gruppo"] == g), 5) for g in range(3)]
        json.dump({"canali": ["faretti", "sala", "led", "ombra"], "lato": lato, "massimi": massimi,
                   "colori": colori(d), "forze": forze, "pezzi": elenco}, f, separators=(",", ":"))
        f.write("\n")
    print("salvato", nome, "massimi", massimi, "pezzi", len(elenco))


def tutto(file, sala, lato=2048, campioni=1024, finale=False):
    # finale: il calcolo pulito (13 dicembre 2026, il proprietario: «il disturbo sul tetto c'è sempre, anche sulle
    # pareti»): 8 volte i raggi per faretti e luci della sala (la luce che rimbalza sul soffitto era a grana), il doppio
    # per LED e ombra d'ambiente
    # 1024 campioni (256 lasciavano la grana, che si vede sui muri chiari: 13 dicembre 2026)
    with open(file, encoding="utf-8") as f:
        d = json.load(f)
    pezzi, saltati = costruisci(d)
    mappa_uv(pezzi)
    uniti = unisci(pezzi)
    volte = {0: 8, 1: 8, 2: 2, "ombra": 2} if finale else {}
    canali = {g: cuoci(uniti, g, lato, campioni * volte.get(g, 1)) for g in [0, 1, 2, "ombra"]}
    # il pulitore di Blender su ogni mappa, guidato dalla direzione delle superfici
    normali = cuoci(uniti, "normali", lato, 1)
    for g, v in canali.items():
        if float(v.max()) > 0:
            canali[g] = pulisci(v, normali)
            print("pulito", g, flush=True)
    salva(d, sala, pezzi, saltati, canali)


if __name__ == "__main__" and bpy.app.background:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    # «finale» in fondo (scripts/sale-luci.mjs --finale): il calcolo pulito, 19 dicembre 2026 (giro 4 delle prestazioni)
    tutto(argv[0], argv[1], int(argv[2]) if len(argv) > 2 else 2048, int(argv[3]) if len(argv) > 3 else 1024,
          finale="finale" in argv[4:])
