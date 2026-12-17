# Portale e scivolo (docs/portale.md): il tubo colorato e il portale a colori scelti dal proprietario, più la
# telecamera «Discesa» che fa la caduta vista da chi scende.
# Si lancia nel Blender aperto: exec(open(r"...\blender\portale_scivolo_build.py", encoding="utf-8").read())
# Costruisce tutto nella collezione «Portale proposte» (la rifà da capo se c'è già); il resto della scena non si tocca.
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

COLL = "Portale proposte"
R = 0.55  # raggio interno del tubo (1,1 m di diametro, come gli scivoli veri)
SPESSORE = 0.04
GIUNTO = 2.0  # lunghezza di un pezzo di tubo tra due flange
PASSO = 0.2  # distanza tra gli anelli del tubo
LATI = 40
DISTANZA_PROPOSTE = 22.0


# ---------------------------------------------------------------- percorso


# Scelte del proprietario (17 dicembre 2026): il tubo colorato, più alto; prima curva dopo la caduta morbida; uscita
# lunga quanto la caduta. Caduta a picco di 11 m, curva larga (raggio 7 m) che porta il tubo già nella direzione
# della spirale, spirale di tre giri e mezzo, curve a S, rettilineo d'uscita di 14 m.
GIRI = 3.5
CIMA = 46.0
CADUTA = 11.0
RAGGIO_CURVA = 7.0
FINE_SPIRALE = 11.05
PENDENZA = math.radians(14)


def punti_guida():
    zc = CIMA - CADUTA  # dove finisce la caduta e comincia la curva
    p = []
    # caduta a picco, lungo x = -RAGGIO_CURVA (punti fitti come il resto, così la curva non ondeggia)
    n = int(CADUTA / 1.1)
    for k in range(n):
        p.append((-RAGGIO_CURVA, 2.0, CIMA - CADUTA * k / n))
    # curva larga dal verticale alla pendenza della spirale, verso +x (la direzione in cui parte la spirale)
    fine_curva = math.pi / 2 - PENDENZA
    for k in range(9):
        f = fine_curva * k / 8
        p.append((-RAGGIO_CURVA * math.cos(f), 2.0, zc - RAGGIO_CURVA * math.sin(f)))
    ultimo = p[-1]
    inizio_spirale = ultimo[2] - (-ultimo[0]) * math.tan(PENDENZA)
    c, rag = Vector((0, 5.0)), 3.0
    giri = GIRI
    n = int(giri * 12)
    for k in range(0, n + 1):
        a = math.radians(-90 + 360 * giri * k / n)
        z = inizio_spirale - (inizio_spirale - FINE_SPIRALE) * k / n
        p.append((c.x + rag * math.cos(a), c.y + rag * math.sin(a), z))
    p += [
        (-3, 8.6, 10.4),
        (-6, 7, 9.6),
        (-8, 4, 8.8),
        (-8.5, 1, 8.0),
        (-7, -1.5, 7.2),
        (-4, -2.5, 6.4),
        (-1, -2, 5.6),
        (2, -1.5, 4.8),
        (5, -1.5, 4.1),
    ]
    # rettilineo d'uscita, lungo quanto la caduta (pendenza leggera, poi in piano davanti al muro)
    for k in range(1, 7):
        x = 5 + 14 * k / 6
        p.append((x, -1.5, 4.1 - 2.6 * k / 6))
    p += [(20.5, -1.5, 1.38), (21.5, -1.5, 1.35)]
    return [Vector(q) for q in p]


def catmull(punti, passi=24):
    out = []
    ps = [punti[0]] + punti + [punti[-1]]
    for i in range(1, len(ps) - 2):
        p0, p1, p2, p3 = ps[i - 1], ps[i], ps[i + 1], ps[i + 2]
        for k in range(passi):
            t = k / passi
            t2, t3 = t * t, t * t * t
            out.append(
                0.5
                * (
                    (2 * p1)
                    + (-p0 + p2) * t
                    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                    + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
                )
            )
    out.append(punti[-1])
    return out


def ricampiona(fitti, passo):
    out, s_out = [fitti[0]], [0.0]
    s, prossimo = 0.0, passo
    for a, b in zip(fitti, fitti[1:]):
        lung = (b - a).length
        while s + lung >= prossimo and lung > 0:
            t = (prossimo - s) / lung
            out.append(a.lerp(b, t))
            s_out.append(prossimo)
            prossimo += passo
        s += lung
    return out, s_out


def cornici(punti):
    tang = []
    for i in range(len(punti)):
        a = punti[max(i - 1, 0)]
        b = punti[min(i + 1, len(punti) - 1)]
        tang.append((b - a).normalized())
    n = Vector((1, 0, 0))
    n = (n - tang[0] * n.dot(tang[0])).normalized()
    norm = []
    for t in tang:
        n = (n - t * n.dot(t)).normalized()
        norm.append(n.copy())
    bino = [t.cross(nn) for t, nn in zip(tang, norm)]
    return tang, norm, bino


# ---------------------------------------------------------------- materiali


def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def imposta(bsdf, nome, valore):
    if nome in bsdf.inputs:
        bsdf.inputs[nome].default_value = valore


def plastica(nome, colore, rugosita=0.22, trasmissione=0.0, vernice=0.4):
    mat = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    mat.use_nodes = True
    b = principled(mat)
    imposta(b, "Base Color", (*colore, 1))
    imposta(b, "Roughness", rugosita)
    imposta(b, "Transmission Weight", trasmissione)
    imposta(b, "IOR", 1.46)
    imposta(b, "Coat Weight", vernice)
    imposta(b, "Coat Roughness", 0.08)
    mat.diffuse_color = (*colore, 1)
    return mat


def plastica_spirale(nome, fondo, striscia, trasmissione):
    """Plastica traslucida con una striscia a spirale opaca (usa le coordinate UV del tubo)."""
    mat = plastica(nome, fondo, rugosita=0.12, trasmissione=trasmissione)
    nt = mat.node_tree
    b = principled(mat)
    uv = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs[0])
    giro = nt.nodes.new("ShaderNodeMath")
    giro.operation = "MULTIPLY_ADD"
    giro.inputs[1].default_value = 0.5  # quanto è inclinata la spirale
    nt.links.new(sep.outputs["Y"], giro.inputs[0])
    nt.links.new(sep.outputs["X"], giro.inputs[2])
    fr = nt.nodes.new("ShaderNodeMath")
    fr.operation = "FRACT"
    nt.links.new(giro.outputs[0], fr.inputs[0])
    scal = nt.nodes.new("ShaderNodeMath")
    scal.operation = "LESS_THAN"
    scal.inputs[1].default_value = 0.18
    nt.links.new(fr.outputs[0], scal.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (*fondo, 1)
    mix.inputs["B"].default_value = (*striscia, 1)
    nt.links.new(scal.outputs[0], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "MULTIPLY_ADD"
    inv.inputs[1].default_value = -trasmissione
    inv.inputs[2].default_value = trasmissione
    nt.links.new(scal.outputs[0], inv.inputs[0])
    nt.links.new(inv.outputs[0], b.inputs["Transmission Weight"])
    return mat


def vortice(nome, rampa, bracci=3, torsione=2.2, forza=2.0):
    """Disco del portale: spirale che gira (bracci + torsione), più scuro al centro come un buco."""
    mat = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])

    def m(op, a=None, b=None, va=None, vb=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        if a is not None:
            nt.links.new(a, n.inputs[0])
        elif va is not None:
            n.inputs[0].default_value = va
        if b is not None:
            nt.links.new(b, n.inputs[1])
        elif vb is not None:
            n.inputs[1].default_value = vb
        return n.outputs[0]

    ang = m("ARCTAN2", sep.outputs["Y"], sep.outputs["X"])
    ang = m("DIVIDE", ang, vb=2 * math.pi)
    r2 = m("ADD", m("MULTIPLY", sep.outputs["X"], sep.outputs["X"]), m("MULTIPLY", sep.outputs["Y"], sep.outputs["Y"]))
    r = m("SQRT", r2)
    # il vortice gira: mezzo giro di spirale al secondo, guardando l'animazione (Spazio)
    tempo = nt.nodes.new("ShaderNodeValue")
    drv = tempo.outputs[0].driver_add("default_value").driver
    drv.expression = "frame / 48"
    onda = m("ADD", m("MULTIPLY", ang, vb=bracci), m("MULTIPLY", r, vb=torsione * bracci))
    onda = m("ADD", onda, tempo.outputs[0])
    onda = m("FRACT", onda)
    onda = m("PINGPONG", onda, vb=0.5)
    onda = m("MULTIPLY", onda, vb=2.0)
    cr = nt.nodes.new("ShaderNodeValToRGB")
    els = cr.color_ramp.elements
    for i, (pos, col) in enumerate(rampa):
        e = els[i] if i < len(els) else els.new(pos)
        e.position = pos
        e.color = (*col, 1)
    nt.links.new(onda, cr.inputs[0])
    # buco al centro e bordo che sfuma
    centro = nt.nodes.new("ShaderNodeMapRange")
    nt.links.new(r, centro.inputs["Value"])
    centro.inputs["From Min"].default_value = 0.05
    centro.inputs["From Max"].default_value = 0.6
    luce = m("MULTIPLY", centro.outputs["Result"], vb=forza)
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(cr.outputs["Color"], em.inputs["Color"])
    nt.links.new(luce, em.inputs["Strength"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    mat.diffuse_color = (*rampa[len(rampa) // 2][1], 1)
    return mat


def luce_piatta(nome, colore, forza=6.0):
    mat = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    mat.use_nodes = True
    b = principled(mat)
    imposta(b, "Base Color", (*colore, 1))
    imposta(b, "Emission Color", (*colore, 1))
    imposta(b, "Emission Strength", forza)
    imposta(b, "Metallic", 0.8)
    imposta(b, "Roughness", 0.25)
    return mat


# ---------------------------------------------------------------- oggetti


def collezione():
    vecchia = bpy.data.collections.get(COLL)
    if vecchia:
        for o in list(vecchia.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
        for c in list(vecchia.children_recursive):
            bpy.data.collections.remove(c)
        bpy.data.collections.remove(vecchia)
    c = bpy.data.collections.new(COLL)
    bpy.context.scene.collection.children.link(c)
    return c


def oggetto(nome, bm, coll, materiali, liscio=True):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for mt in materiali:
        me.materials.append(mt)
    if liscio:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(nome, me)
    coll.objects.link(ob)
    return ob


def tubo(nome, coll, materiali, pezzo_mat, sposta):
    punti, s = ricampiona(catmull(punti_guida()), PASSO)
    tang, norm, bino = cornici(punti)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    anelli = []
    for p, nn, bb in zip(punti, norm, bino):
        anello = []
        for j in range(LATI):
            a = 2 * math.pi * j / LATI
            anello.append(bm.verts.new(p + sposta + R * (math.cos(a) * nn + math.sin(a) * bb)))
        anelli.append(anello)
    circ = 2 * math.pi * R
    for i in range(len(anelli) - 1):
        pezzo = int(s[i] // GIUNTO)
        for j in range(LATI):
            j2 = (j + 1) % LATI
            f = bm.faces.new((anelli[i][j], anelli[i][j2], anelli[i + 1][j2], anelli[i + 1][j]))
            f.material_index = pezzo_mat(pezzo)
            u0, u1 = j / LATI, (j + 1) / LATI
            v0, v1 = s[i] / circ, s[i + 1] / circ
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uvl].uv = uv
    bm.normal_update()
    ob = oggetto(nome, bm, coll, materiali)
    mod = ob.modifiers.new("Spessore", "SOLIDIFY")
    mod.thickness = SPESSORE
    mod.offset = 1.0
    # flange tra un pezzo e l'altro
    fb = bmesh.new()
    k = 1
    for i, si in enumerate(s):
        if si < k * GIUNTO:
            continue
        k += 1
        p, nn, bb, t = punti[i] + sposta, norm[i], bino[i], tang[i]
        anello_f = []
        for j in range(LATI):
            a = 2 * math.pi * j / LATI
            d = math.cos(a) * nn + math.sin(a) * bb
            anello_f.append(
                [
                    fb.verts.new(p + d * (R + SPESSORE) - t * 0.05),
                    fb.verts.new(p + d * (R + SPESSORE + 0.05) - t * 0.05),
                    fb.verts.new(p + d * (R + SPESSORE + 0.05) + t * 0.05),
                    fb.verts.new(p + d * (R + SPESSORE) + t * 0.05),
                ]
            )
        for j in range(LATI):
            j2 = (j + 1) % LATI
            for q in range(3):
                fb.faces.new((anello_f[j][q], anello_f[j2][q], anello_f[j2][q + 1], anello_f[j][q + 1]))
    flange = oggetto(nome + " flange", fb, coll, [materiali[0]])
    return ob, flange, punti, tang, norm, bino, s


def disco(nome, coll, mat, cornice_mat, centro, normale, raggio=0.85):
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, cap_tris=True, segments=64, radius=raggio)
    ob = oggetto(nome, bm, coll, [mat], liscio=False)
    ob.location = centro
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(normale)
    tb = bmesh.new()
    bmesh.ops.create_circle(tb, segments=64, radius=raggio + 0.06)
    anello = oggetto(nome + " bordo", tb, coll, [cornice_mat])
    sk = anello.modifiers.new("Bordo", "SKIN")
    anello.location = centro
    anello.rotation_mode = "QUATERNION"
    anello.rotation_quaternion = ob.rotation_quaternion
    for v in anello.data.skin_vertices[0].data:
        v.radius = (0.035, 0.035)
    sub = anello.modifiers.new("Liscio", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    return ob, anello


def pavimento(coll, centro, misura, mat):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=misura / 2)
    ob = oggetto("Pavimento prova", bm, coll, [mat], liscio=False)
    ob.location = centro
    return ob


def muro(nome, coll, centro, normale, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    ob = oggetto(nome, bm, coll, [mat], liscio=False)
    ob.scale = (3.0, 0.2, 3.0)
    ob.location = centro
    ob.rotation_euler = (0, 0, math.atan2(normale.y, normale.x) - math.pi / 2)
    return ob


# ---------------------------------------------------------------- scena


def luci_e_mondo(coll):
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("Mondo")
    sc.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.62, 0.64, 0.66, 1)
    bg.inputs[1].default_value = 0.8
    sole = bpy.data.lights.new("Sole portale", "SUN")
    sole.energy = 3.5
    sole.angle = math.radians(2)
    so = bpy.data.objects.new("Sole portale", sole)
    so.rotation_euler = (math.radians(40), math.radians(10), math.radians(35))
    coll.objects.link(so)
    try:
        sc.eevee.use_raytracing = True
    except AttributeError:
        pass


def costruisci():
    coll = collezione()
    luci_e_mondo(coll)

    # Scelto: plastica opaca lucida a pezzi colorati, come gli scivoli dei parchi acquatici.
    # (Le proposte scartate del 17 dicembre: tubo blu traslucido con la spirale bianca, `plastica_spirale`, e
    # arancio/giallo con un pezzo trasparente ogni tre.)
    colori = [(0.85, 0.08, 0.06), (0.95, 0.62, 0.04), (0.05, 0.32, 0.85), (0.1, 0.62, 0.2)]
    mats = [plastica(f"Scivolo {i}", c) for i, c in enumerate(colori)]
    rampe = [
        [(0.0, (0.004, 0.002, 0.0)), (0.55, (0.09, 0.045, 0.005)), (0.85, (0.85, 0.5, 0.08)), (1.0, (1.0, 0.85, 0.5))],
        [(0.0, (0.004, 0.0, 0.012)), (0.55, (0.08, 0.01, 0.16)), (0.85, (0.55, 0.12, 0.95)), (1.0, (0.45, 0.9, 1.0))],
        [(0.0, (0.3, 0.02, 0.01)), (0.33, (0.8, 0.45, 0.02)), (0.66, (0.04, 0.45, 0.12)), (1.0, (0.05, 0.2, 0.8))],
    ]
    nomi_v = ["oro", "viola", "colori"]
    cornici_m = [
        luce_piatta("Bordo oro", (1.0, 0.62, 0.15), 1.2),
        luce_piatta("Bordo viola", (0.55, 0.2, 1.0), 1.2),
        luce_piatta("Bordo bianco", (1.0, 1.0, 1.0), 0.8),
    ]
    muro_m = plastica("Muro prova", (0.55, 0.5, 0.45), rugosita=0.8, vernice=0.0)
    pav_m = plastica("Pavimento prova", (0.35, 0.36, 0.38), rugosita=0.9, vernice=0.0)

    sposta = Vector((0, 0, 0))
    _, _, punti, tang, *_ = tubo("Scivolo", coll, mats, lambda k: k % 4, sposta)
    vortici = [vortice(f"Portale {nomi_v[i]}", rampe[i]) for i in range(3)]
    # entrata: sul pavimento, sopra la caduta a picco. Scelto il portale a colori (oro e viola scartati).
    cima = punti[0] + Vector((0, 0, 0.02))
    disco("Portale entrata", coll, vortici[2], cornici_m[2], cima, Vector((0, 0, 1)))
    top = pavimento(coll, punti[0], 7, pav_m)
    top.name = "Pavimento entrata"
    # uscita: il tubo finisce dietro un muro, il portale è sull'altra faccia (lato della Lobby)
    fine = punti[-1]
    dir_fine = Vector((tang[-1].x, tang[-1].y, 0)).normalized()
    disco("Portale uscita", coll, vortici[2], cornici_m[2], fine + dir_fine * 0.37, dir_fine)
    # da dentro il tubo, in fondo, si vede arrivare il vortice d'uscita
    disco("Portale uscita dentro", coll, vortici[2], cornici_m[2], fine + dir_fine * 0.13, -dir_fine, raggio=R)
    muro("Muro uscita", coll, fine + dir_fine * 0.25 + Vector((0, 0, 0.1)), dir_fine, muro_m)
    pavimento(coll, Vector((6, 3, 0)), 36, pav_m)
    print("tubo lungo circa", round(len(punti) * PASSO, 1), "m, cima a", CIMA, "m")
    discesa(coll, punti, tang)
    return coll


# ---------------------------------------------------------------- discesa vista da chi cade


FPS = 24
OCCHI = 1.6  # si parte in piedi sul portale
SOPRA_FONDO = 0.3  # da quanto sopra il fondo del tubo guarda chi scivola
ATTRITO = 0.15  # frenata della plastica (in proporzione a g): con ARIA tiene la spirale intorno ai 5 m/s
ARIA = 0.04  # frenata dell'aria (in proporzione a v²)
VELOCITA = 3.25  # scelta del proprietario (17 dicembre 2026) col cursore su staging (come scivolo-percorso.js)


def discesa(coll, punti, tang):
    """Telecamera «Discesa»: un attimo fermi sul portale, poi giù a picco e lungo tutto il tubo, fuori dal muro."""
    # percorso: dagli occhi sopra il portale, dentro il tubo, fino a 3 m fuori dal muro d'uscita
    via = [punti[0] + Vector((0, 0, OCCHI - k * PASSO)) for k in range(int(OCCHI / PASSO))]
    fuori = Vector((tang[-1].x, tang[-1].y, 0)).normalized()
    via += punti + [punti[-1] + fuori * (k + 1) * PASSO for k in range(int(3.0 / PASSO))]
    # posizione lungo il percorso secondo la fisica: gravità sulla pendenza, attrito, aria
    lung = [0.0]
    for a, b in zip(via, via[1:]):
        lung.append(lung[-1] + (b - a).length)

    def punto(s):
        s = max(0.0, min(s, lung[-1]))
        i = min(int(s / PASSO), len(via) - 2)
        t = (s - lung[i]) / max(lung[i + 1] - lung[i], 1e-6)
        return via[i].lerp(via[i + 1], min(max(t, 0.0), 1.0)), i

    s, v, dt = 0.0, 0.0, VELOCITA / FPS / 8  # stessa fisica, tempo che scorre 1,5 volte più svelto
    posizioni = [0.0] * FPS  # un secondo fermi sul portale
    uscita = lung[-1] - 3.0
    while s < lung[-1] - 0.05 and len(posizioni) < FPS * 60:
        for _ in range(8):
            p0, i = punto(s)
            p1, _ = punto(s + 0.3)
            giu = max(-1.0, min(1.0, (p0.z - p1.z) / 0.3))
            if s > uscita:  # fuori dal portale d'uscita: si frena e ci si ferma
                acc = -max(4.0, v * 1.5)
            elif s < OCCHI + 0.5:
                acc = 9.81  # caduta libera
            else:
                acc = 9.81 * giu - 9.81 * ATTRITO - ARIA * v * v
            v = max(0.6 if s <= uscita else 0.0, v + acc * dt)
            s += v * dt
        posizioni.append(s)
        if v == 0.0:
            break
    posizioni += [posizioni[-1]] * FPS  # un secondo fermi nella Lobby
    print("discesa:", round(len(posizioni) / FPS, 1), "s,", round(lung[-1], 1), "m")

    cam_d = bpy.data.cameras.new("Discesa")
    cam_d.lens = 14
    cam_d.clip_start = 0.02
    cam = bpy.data.objects.new("Discesa", cam_d)
    coll.objects.link(cam)
    cam.rotation_mode = "QUATERNION"
    # piccola luce che porta con sé chi scende (dentro il tubo opaco altrimenti si vede poco)
    lu = bpy.data.lights.new("Luce discesa", "POINT")
    lu.energy = 25
    lu.shadow_soft_size = 0.2
    lu.color = (1.0, 0.92, 0.8)
    lo = bpy.data.objects.new("Luce discesa", lu)
    coll.objects.link(lo)
    lo.parent = cam
    lo.location = (0, 0.15, 0.1)

    su_prima = Vector((0, 1, 0))
    q_prima = None
    for f, s in enumerate(posizioni, start=1):
        p, _ = punto(s)
        avanti = (punto(s + 2.5)[0] - p)
        if avanti.length < 1e-4:
            avanti = fuori.copy()
        avanti.normalize()
        if f <= FPS:  # fermi sul portale: si guarda giù, verso il vortice
            avanti = Vector((0, 0.45, -1)).normalized()
        su = Vector((0, 0, 1)) - avanti * avanti.z
        su = su.normalized() if su.length > 0.2 else su_prima
        su_prima = su
        # dentro il tubo si scivola sul fondo, non al centro
        dentro = min(max((s - OCCHI - 0.6) / 2.0, 0.0), 1.0) * min(max((lung[-1] - 3.2 - s) / 1.5, 0.0), 1.0)
        pos = p - su * (R - SOPRA_FONDO) * dentro
        dietro = -avanti
        destra = su.cross(dietro).normalized()
        su = dietro.cross(destra).normalized()
        q = Matrix((destra, su, dietro)).transposed().to_quaternion()
        if q_prima is not None and q.dot(q_prima) < 0:
            q.negate()
        q_prima = q
        cam.location = pos
        cam.rotation_quaternion = q
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_quaternion", frame=f)
    sc = bpy.context.scene
    sc.camera = cam
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 1, len(posizioni)
    return cam


costruisci()
