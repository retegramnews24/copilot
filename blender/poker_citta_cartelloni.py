"""Cartelloni pubblicitari sui tetti della città fuori dalla sala poker (docs/poker.md, «Città viva»).

Ricostruisce la città (sala_poker_citta.citta, sempre la stessa), mette i cartelloni sui tetti dei palazzi che si
vedono dalle vetrate (telaio d'acciaio sulle gambe, girato verso la sala) e fa due foto a 360° dal punto di sempre:
  models/poker-citta.jpg             la città come prima, coi cartelloni (lo schermo spento, scuro)
  models/poker-citta-cartelloni.png  la «mappa»: dove si vede lo schermo di ogni cartellone; rosso e verde = il
                                     punto dello schermo (da 0 a 1), blu = quale cartellone (k / 16), trasparente
                                     dove non c'è (i palazzi davanti lo coprono)
Le pubblicità le disegna il gioco sopra la mappa (public/lobby3d/citta-viva.js) e le fa cambiare.
  blender -b --factory-startup -P blender/poker_citta_cartelloni.py -- [verifica]
Con «verifica» fa solo una foto piccola senza cartelloni, per controllare che la città sia quella di prima.
"""

import math
import os
import sys

import bpy

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
MODELLI = os.path.join(QUI, "..", "public", "lobby3d", "models")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

import poker_build as pb  # noqa: E402
import sala_poker_build as sp  # noqa: E402
import sala_poker_citta as spc  # noqa: E402

OCCHIO = spc.OCCHIO


def _scegli(settori, gradi, adatto, dist_max):
    """Per ogni settore di direzione davanti alle vetrate, il palazzo adatto più «alto» visto dalla sala."""
    scelti, usati = [], set()
    for s in range(settori):
        a0 = math.radians(-gradi + 2 * gradi * s / settori)
        a1 = math.radians(-gradi + 2 * gradi * (s + 1) / settori)
        meglio = None
        for i, t in enumerate(spc.TETTI):
            cx, cy = (t["x0"] + t["x1"]) / 2, (t["y0"] + t["y1"]) / 2
            dx, dy = cx - OCCHIO[0], cy - OCCHIO[1]
            dist = math.hypot(dx, dy)
            ang = math.atan2(-dx, -dy)  # 0 davanti (-Y)
            if i in usati or not (a0 <= ang < a1) or not (200 < dist < dist_max) or not adatto(t):
                continue
            alzo = math.atan2(t["z"] - OCCHIO[2], dist)
            if meglio is None or alzo > meglio[0]:
                meglio = (alzo, i)
        if meglio:
            usati.add(meglio[1])
            scelti.append(spc.TETTI[meglio[1]])
    return scelti


def scegli():
    """Cartelloni sui tetti (10, palazzi sotto i 200 m e larghi almeno 25 m, entro 800 m). Gli schermi sulle facciate
    dei grattacieli (facciata=True) si possono aggiungere, ma vengono troppo piccoli (la cima dei grattacieli è stretta)."""
    tetti = _scegli(10, 64, lambda t: t["alto"] <= 200 and t["x1"] - t["x0"] >= 25, 800)
    return [(t, False) for t in tetti]


def cartellone(k, t, facciata):
    """Sul tetto: telaio sulle gambe sul bordo verso la sala. Sulla facciata: schermo appeso alla facciata verso la sala,
    un po' sotto il tetto. Girato verso la sala; lo schermo è un oggetto a parte."""
    import bmesh

    cx = (t["x0"] + t["x1"]) / 2
    larga = t["x1"] - t["x0"]
    if facciata:
        w = min(50.0, larga * 0.85)
        h = w * 0.55
        y = t["y1"] + 1.0  # davanti alla facciata
        z0 = t["z"] - h - 12.0
    else:
        w = min(60.0, larga * 0.95)
        h = w * 0.4
        y = t["y1"] - 3.0  # 3 m dentro dal bordo verso la sala
        z0 = t["z"] + 3.0  # sulle gambe
    giro = math.atan2(OCCHIO[0] - cx, -(OCCHIO[1] - y))  # lo schermo (-Y locale) verso la sala
    acciaio = pb.materiale("ct_cartellone_telaio", "#2a2c30", 0.6, 0.5)
    bm = bmesh.new()
    for s in ((-0.35, 0.35) if not facciata else ()):  # gambe e traversi
        sp.cilindro(bm, (s * w, 0.6, -3.0), (s * w, 0.6, 0.2), 0.35, 0, 6)
        sp.cilindro(bm, (s * w, 0.6, -3.0), (s * w, 3.0, -3.0), 0.25, 0, 6)
    sp.scatola(bm, (0, 0.35, h / 2), (w + 0.8, 0.5, h + 0.8), 0)  # cassa dietro lo schermo
    for s in (-0.3, 0.0, 0.3):  # lampade sopra
        sp.cilindro(bm, (s * w, 0.3, h + 0.4), (s * w, -1.2, h + 0.9), 0.15, 0, 6)
    tel = spc.oggetto("cartellone_telaio_%d" % k, bm, [acciaio, bpy.data.materials["ct_tetto"]])
    schermo = pb.materiale("ct_cartellone_schermo", "#050507", 0.0, 0.4)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    v = [bm.verts.new(p) for p in ((-w / 2, 0.08, 0), (w / 2, 0.08, 0), (w / 2, 0.08, h), (-w / 2, 0.08, h))]
    f = bm.faces.new(v)
    # visto da davanti (da -Y) il lato a -X è a destra: lì u = 1, così le scritte non sono a specchio
    for lo, c in zip(f.loops, ((1, 0), (0, 0), (0, 1), (1, 1))):
        lo[uv].uv = c
    f.normal_update()
    if f.normal.y > 0:
        f.normal_flip()
    sch = spc.oggetto("cartellone_schermo_%d" % k, bm, [schermo])
    for o in (tel, sch):
        o.location = (cx, y, z0)
        o.rotation_euler = (0, 0, giro)
    return sch


def camera():
    sc = bpy.context.scene
    cd = bpy.data.cameras.new("panorama")
    cd.type = "PANO"
    try:
        cd.panorama_type = "EQUIRECTANGULAR"
    except AttributeError:
        sc.cycles.panorama_type = "EQUIRECTANGULAR"
    cd.clip_start, cd.clip_end = 1.0, 6000.0
    cam = bpy.data.objects.new("panorama", cd)
    sc.collection.objects.link(cam)
    cam.location = OCCHIO
    cam.rotation_euler = (math.pi / 2, 0, math.pi)  # come poker_citta_foto.py
    sc.camera = cam
    sc.render.engine = "CYCLES"
    try:
        p = bpy.context.preferences.addons["cycles"].preferences
        p.compute_device_type = "OPTIX"
        p.get_devices()
        for d in p.devices:
            d.use = True
        sc.cycles.device = "GPU"
    except Exception:
        sc.cycles.device = "CPU"


def foto(file, lato, campioni):
    sc = bpy.context.scene
    sc.cycles.samples = campioni
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = lato, lato // 2
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 88
    sc.render.filepath = file
    bpy.ops.render.render(write_still=True)
    print("FOTO", file, os.path.getsize(file))


def mappa(schermi, file):
    """Solo gli schermi, che emettono (u, v, k/16); tutto il resto li copre ma non si vede (holdout)."""
    sc = bpy.context.scene
    for o in sc.objects:
        if o.type == "MESH" and o not in schermi:
            o.is_holdout = True
    for k, o in enumerate(schermi):
        m = bpy.data.materials.new("mappa_%d" % k)
        m.use_nodes = True
        nt = m.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["UV"], sep.inputs[0])
        com = nt.nodes.new("ShaderNodeCombineXYZ")
        nt.links.new(sep.outputs["X"], com.inputs["X"])
        nt.links.new(sep.outputs["Y"], com.inputs["Y"])
        com.inputs["Z"].default_value = (k + 1) / 16
        em = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(com.outputs[0], em.inputs["Color"])
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(em.outputs[0], out.inputs["Surface"])
        o.data.materials.clear()
        o.data.materials.append(m)
    sc.cycles.samples = 1
    sc.cycles.use_denoising = False
    sc.cycles.filter_width = 0.01
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Raw" if "Raw" in [
        i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items_static
    ] else "Standard"
    sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.render.filepath = file
    bpy.ops.render.render(write_still=True)
    print("MAPPA", file, os.path.getsize(file), sc.view_settings.view_transform)


spc.citta(1)
camera()
if "verifica" in argv:
    foto(argv[1], 1024, 32)
else:
    scelti = scegli()
    print("CARTELLONI", len(scelti), [(round((t["x0"] + t["x1"]) / 2), round(t["y1"]), round(t["z"]), f) for t, f in scelti])
    schermi = [cartellone(k, t, f) for k, (t, f) in enumerate(scelti)]
    foto(os.path.join(MODELLI, "poker-citta.jpg"), 4096, 96)
    mappa(schermi, os.path.join(MODELLI, "poker-citta-cartelloni.png"))
