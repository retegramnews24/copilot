# Sala bowling (richiesta del proprietario, 18 dicembre 2026, foto di una sala con 10 piste e il muro LED in fondo):
# 8 piste di misura vera, 8 divani, 8 schermini (tablet sui caricatori) e 8 schermi sopra la rincorsa,
# 4 caricatori con 10 palle colorate, birilli, muro LED in fondo per le proiezioni, luci come nella foto.
# Nel file c'è solo la sala bowling col muro d'ingresso e l'arco (la Lobby è stata tolta il 18 dicembre).
# Si lancia nel Blender aperto su blender/sala-biliardo-bowling.blend:
#   exec(open(r"...\blender\bowling_build.py", encoding="utf-8").read())
# Rifà da capo la collezione «Sala bowling» (gli altri oggetti non li tocca).
# Coordinate come la Lobby importata: Blender (x, y, z) = three (x, -z, y). La sala sta dietro il muro di fondo della
# sala biliardo (x 19-19,3); la porta ad arco a destra della rastrelliera guardando dall'atrio.
import math
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

# ---------------------------------------------------------------- misure (metri)
X0 = 19.3  # faccia del muro del biliardo, lato bowling
PORTA_Y, PORTA_L, PORTA_H = -1.6, 1.4, 2.6  # centro, larghezza, altezza in cima all'arco
SEDUTE = 6.0  # dal muro d'ingresso alla rincorsa: 4 m di passaggio e 2 m di divani. Misurato sulla foto: chi l'ha
# scattata stava a 10,3 m dalla linea di fallo (obiettivo da 52 mm, a 1,66 m da terra); con 4 m non ci stava
APPROCCIO = 4.57  # rincorsa (15 piedi)
PISTA = 18.29  # dalla linea di fallo al birillo di testa (60 piedi)
XA = X0 + SEDUTE  # inizio della rincorsa
XF = XA + APPROCCIO  # linea di fallo
XH = XF + PISTA  # birillo di testa
XFONDO = XH + 2.3  # muro di fondo
H = 3.4  # soffitto (come il biliardo)
N = 8
L_PISTA, CANALINA, DIVISORE, RITORNO = 1.066, 0.235, 0.20, 0.32
PASSO_BIRILLI, FILA_BIRILLI = 0.3048, 0.3048 * math.sqrt(3) / 2
R_PALLA = 0.109
# potenza delle luci (watt di Blender)
P_SOFFITTO, P_RINCORSA, P_DIVANETTI, P_PISTA, P_BIRILLI, P_NEON, P_LILLA = 1500, 1500, 450, 800, 260, 120, 4000

# piste: centro y di ogni pista (pista 1 a sinistra guardando i birilli, cioè y più grandi)
_tot = N * (L_PISTA + 2 * CANALINA) + 4 * RITORNO + 3 * DIVISORE
Y_SX = _tot / 2
Y_DX = -_tot / 2
LATO = Y_SX + 0.7  # muri laterali a ±LATO
PISTE, DIVISORI = [], []  # DIVISORI: (y centro, larghezza, è un ritorno delle palle)
_y = Y_SX
for i in range(N):
    _y -= CANALINA + L_PISTA / 2
    PISTE.append(_y)
    _y -= L_PISTA / 2 + CANALINA
    if i < N - 1:
        w = RITORNO if i % 2 == 0 else DIVISORE
        DIVISORI.append((_y - w / 2, w, i % 2 == 0))
        _y -= w

# ---------------------------------------------------------------- collezioni
radice = bpy.context.scene.collection


def collezione(nome, padre=None):
    c = bpy.data.collections.get(nome)
    if c is None:
        c = bpy.data.collections.new(nome)
        (padre or radice).children.link(c)
    return c


vecchia = bpy.data.collections.get("Sala bowling")
if vecchia:
    for c in [vecchia] + list(vecchia.children_recursive):
        for o in list(c.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    for c in list(vecchia.children_recursive):
        bpy.data.collections.remove(c)
    bpy.data.collections.remove(vecchia)
for coll_dati in (bpy.data.meshes, bpy.data.curves, bpy.data.lights):
    for d in list(coll_dati):
        if d.users == 0:
            coll_dati.remove(d)

SALA = collezione("Sala bowling")
C_STRUTTURA = collezione("Bowling struttura", SALA)
C_PISTE = collezione("Bowling piste", SALA)
C_BIRILLI = collezione("Bowling birilli", SALA)
C_CARICATORI = collezione("Bowling caricatori e palle", SALA)
C_DIVANETTI = collezione("Bowling divanetti", SALA)
C_SCHERMI = collezione("Bowling schermi", SALA)
C_LUCI = collezione("Bowling luci", SALA)
C_SOFFITTO = collezione("Bowling soffitto", SALA)


# ---------------------------------------------------------------- materiali
def materiale(nome, colore, ruvido=0.5, metallo=0.0, emissione=None, forza=1.0, velluto=0.0, vernice=0.0):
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
    b.inputs["Base Color"].default_value = (*colore, 1)
    b.inputs["Roughness"].default_value = ruvido
    b.inputs["Metallic"].default_value = metallo
    if emissione:
        b.inputs["Emission Color"].default_value = (*emissione, 1)
        b.inputs["Emission Strength"].default_value = forza
    if velluto:
        b.inputs["Sheen Weight"].default_value = velluto
        b.inputs["Sheen Roughness"].default_value = 0.4
    if vernice:
        b.inputs["Coat Weight"].default_value = vernice
        b.inputs["Coat Roughness"].default_value = 0.03
    m.diffuse_color = (*colore, 1)
    return m


def principled(m):
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def legno_pista(nome, chiaro, scuro, ruvido=0.08, vernice=0.6, riflesso=0.5):
    """Doghe di acero laccato lungo la pista (39 doghe in 1,066 m), coordinate UV in metri."""
    m = materiale(nome, chiaro, ruvido=ruvido, vernice=vernice)
    principled(m).inputs["Specular IOR Level"].default_value = riflesso
    nt = m.node_tree
    b = principled(m)
    uv = nt.nodes.new("ShaderNodeTexCoord")
    uv.location = (-1200, 0)
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.location = (-800, 200)
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.0006
    br.inputs["Brick Width"].default_value = 3.2
    br.inputs["Row Height"].default_value = L_PISTA / 39
    br.offset = 0.37
    br.inputs["Color1"].default_value = (*chiaro, 1)
    br.inputs["Color2"].default_value = (*scuro, 1)
    br.inputs["Mortar"].default_value = (scuro[0] * 0.55, scuro[1] * 0.55, scuro[2] * 0.55, 1)
    nt.links.new(uv.outputs["UV"], br.inputs["Vector"])
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.location = (-1000, -200)
    mp.inputs["Scale"].default_value = (0.08, 6.0, 1.0)
    nt.links.new(uv.outputs["UV"], mp.inputs["Vector"])
    vena = nt.nodes.new("ShaderNodeTexNoise")
    vena.location = (-800, -200)
    vena.inputs["Scale"].default_value = 18
    vena.inputs["Detail"].default_value = 6
    nt.links.new(mp.outputs[0], vena.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.location = (-400, 100)
    mix.data_type = "RGBA"
    mix.blend_type = "OVERLAY"
    mix.inputs[0].default_value = 0.25
    nt.links.new(br.outputs["Color"], mix.inputs[6])
    nt.links.new(vena.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    return m


def schermo_led(nome):
    """Muro LED come nella foto: trattini accesi di lunghezze diverse su fondo bordeaux scuro, a zone di colore
    (arancio, verde, azzurro, blu, rosa, rosso, giallo, verde, blu da sinistra a destra); alcuni più fiochi.
    Poi diventa lo schermo delle proiezioni. UV in metri: U lungo lo schermo, V in alto."""
    m = materiale(nome, (0.01, 0.004, 0.005), ruvido=0.35, emissione=(0, 0, 0), forza=8.0)
    nt = m.node_tree
    b = principled(m)
    COLONNE = 43.0  # 14,6 m di schermo in celle da 34 cm (alte 9,5 cm)

    def nodo(tipo, x, y, **prop):
        n = nt.nodes.new(tipo)
        n.location = (x, y)
        for k, v in prop.items():
            setattr(n, k, v)
        return n

    def conto(op, x, y, a, b_=None, c=None):
        n = nodo("ShaderNodeMath", x, y, operation=op)
        for i, v in enumerate((a, b_, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    uv = nodo("ShaderNodeTexCoord", -1800, 0)
    cella = nodo("ShaderNodeMapping", -1600, 0)
    cella.inputs["Scale"].default_value = (1 / 0.34, 1 / 0.095, 1.0)
    nt.links.new(uv.outputs["UV"], cella.inputs["Vector"])
    piano = nodo("ShaderNodeVectorMath", -1400, 150, operation="FLOOR")
    nt.links.new(cella.outputs[0], piano.inputs[0])
    fraz = nodo("ShaderNodeVectorMath", -1400, -150, operation="FRACTION")
    nt.links.new(cella.outputs[0], fraz.inputs[0])
    caso = nodo("ShaderNodeTexWhiteNoise", -1200, 300, noise_dimensions="3D")
    nt.links.new(piano.outputs[0], caso.inputs["Vector"])
    rgb = nodo("ShaderNodeSeparateColor", -1000, 300)
    nt.links.new(caso.outputs["Color"], rgb.inputs[0])
    dentro = nodo("ShaderNodeSeparateXYZ", -1200, -150)
    nt.links.new(fraz.outputs[0], dentro.inputs[0])
    col = nodo("ShaderNodeSeparateXYZ", -1200, 50)
    nt.links.new(piano.outputs[0], col.inputs[0])
    # tinta: un giro e mezzo d'arcobaleno lungo lo schermo partendo dall'arancio, a macchie larghe, un po' a caso
    macchie = nodo("ShaderNodeTexNoise", -1200, -400, noise_dimensions="2D")
    macchie.inputs["Scale"].default_value = 0.06
    macchie.inputs["Detail"].default_value = 1.0
    nt.links.new(piano.outputs[0], macchie.inputs["Vector"])
    giro = conto("MULTIPLY_ADD", -1000, 50, col.outputs[0], 1.45 / COLONNE, 0.05)
    giro = conto("MULTIPLY_ADD", -800, 50, macchie.outputs[0], 0.22, giro)
    giro = conto("MULTIPLY_ADD", -600, 50, rgb.outputs[0], 0.07, giro)
    tinta = conto("FRACT", -400, 50, giro)
    # acceso una cella su due; lungo da mezzo trattino a tutta la cella (allora si unisce a quello dopo)
    acceso = conto("GREATER_THAN", -800, 300, rgb.outputs[1], 0.56)
    lungo = conto("MULTIPLY_ADD", -800, -150, rgb.outputs[2], 0.65, 0.45)
    lx = conto("LESS_THAN", -600, -150, dentro.outputs[0], lungo)
    ly = conto("LESS_THAN", -600, -300, dentro.outputs[1], 0.50)
    forma = conto("MULTIPLY", -400, -200, lx, ly)
    forma = conto("MULTIPLY", -200, -200, forma, acceso)
    # alcuni trattini più fiochi
    chiaro = conto("POWER", -600, 450, caso.outputs["Value"], 1.6)
    chiaro = conto("MULTIPLY_ADD", -400, 450, chiaro, 0.85, 0.15)
    hsv = nodo("ShaderNodeCombineColor", -200, 100, mode="HSV")
    nt.links.new(tinta, hsv.inputs[0])
    hsv.inputs[1].default_value = 1.0
    nt.links.new(chiaro, hsv.inputs[2])
    fin = nodo("ShaderNodeMix", 0, 0, data_type="RGBA")
    fin.inputs[6].default_value = (0.022, 0.004, 0.004, 1)  # fondo bordeaux scuro come la foto
    nt.links.new(forma, fin.inputs[0])
    nt.links.new(hsv.outputs[0], fin.inputs[7])
    nt.links.new(fin.outputs[2], b.inputs["Emission Color"])
    return m


def palla_marmo(nome, c1, c2):
    m = materiale(nome, c1, ruvido=0.12, vernice=1.0)
    nt = m.node_tree
    b = principled(m)
    no = nt.nodes.new("ShaderNodeTexNoise")
    no.location = (-700, 0)
    no.inputs["Scale"].default_value = 3.0
    no.inputs["Detail"].default_value = 8
    no.inputs["Distortion"].default_value = 3.0
    rampa = nt.nodes.new("ShaderNodeValToRGB")
    rampa.location = (-450, 0)
    rampa.color_ramp.elements[0].position = 0.42
    rampa.color_ramp.elements[0].color = (*c1, 1)
    rampa.color_ramp.elements[1].position = 0.58
    rampa.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(no.outputs["Fac"], rampa.inputs[0])
    nt.links.new(rampa.outputs[0], b.inputs["Base Color"])
    return m


M = {
    # piste chiare e a specchio come la foto: ci si riflettono birilli, muro LED e neon
    "legno": legno_pista("bowling_acero", (0.80, 0.62, 0.50), (0.74, 0.56, 0.44), ruvido=0.05, vernice=1.0, riflesso=1.0),
    "legno_mazzo": legno_pista("bowling_acero_birilli", (0.82, 0.62, 0.40), (0.74, 0.53, 0.33), ruvido=0.05, vernice=1.0, riflesso=1.0),
    "segno": materiale("bowling_segni", (0.05, 0.03, 0.03), ruvido=0.3),
    "fallo": materiale("bowling_linea_fallo", (0.01, 0.01, 0.01), ruvido=0.3),
    "canalina": materiale("bowling_canalina", (0.04, 0.04, 0.06), ruvido=0.18, metallo=0.6),
    "divisore": materiale("bowling_divisore", (0.03, 0.03, 0.05), ruvido=0.25, vernice=0.5),
    "led_rosa": materiale("bowling_led_rosa", (1, 0.3, 0.6), emissione=(1.0, 0.22, 0.42), forza=6),
    "led_blu": materiale("bowling_led_blu", (0.2, 0.4, 1), emissione=(0.15, 0.35, 1.0), forza=6),
    "led_bianco": materiale("bowling_led_bianco", (1, 1, 1), emissione=(1.0, 0.92, 0.85), forza=10),
    "muro": materiale("bowling_muro", (0.035, 0.012, 0.03), ruvido=0.85),
    "pannello": materiale("bowling_pannello_nero", (0.012, 0.01, 0.014), ruvido=0.5),
    "soffitto": materiale("bowling_soffitto", (0.12, 0.07, 0.10), ruvido=0.9),
    "moquette": materiale("bowling_moquette", (0.03, 0.025, 0.08), ruvido=0.95),
    "birillo": materiale("bowling_birillo", (0.93, 0.92, 0.90), ruvido=0.15, vernice=0.8),
    "birillo_righe": materiale("bowling_birillo_righe", (0.75, 0.03, 0.03), ruvido=0.15, vernice=0.8),
    "caricatore": materiale("bowling_caricatore", (0.03, 0.06, 0.25), ruvido=0.25, metallo=0.3, vernice=0.8),
    "cromo": materiale("bowling_cromo", (0.8, 0.8, 0.82), ruvido=0.15, metallo=1.0),
    "vassoio": materiale("bowling_vassoio", (0.02, 0.45, 0.08), ruvido=0.35, vernice=0.3),
    "tablet": materiale("bowling_tablet", (0.02, 0.02, 0.025), ruvido=0.3),
    "schermino": materiale("bowling_schermino", (0.1, 0.2, 0.3), emissione=(0.55, 0.75, 1.0), forza=1.4),
    "monitor": materiale("bowling_monitor", (0.8, 0.85, 0.9), emissione=(0.85, 0.9, 1.0), forza=1.6),
    "scritta": materiale("bowling_scritta", (0.01, 0.02, 0.06), ruvido=0.5),
    "scritta_bianca": materiale("bowling_scritta_bianca", (1, 1, 1), emissione=(1, 1, 1), forza=6),
    "velluto": materiale("bowling_velluto_blu", (0.03, 0.07, 0.32), ruvido=0.6, velluto=0.8),
    "piede": materiale("bowling_piede", (0.02, 0.02, 0.02), ruvido=0.4, metallo=0.5),
    "faretto": materiale("bowling_faretto", (0.015, 0.015, 0.015), ruvido=0.4, metallo=0.4),
    "luce_faretto": materiale("bowling_luce_faretto", (1, 0.9, 0.8), emissione=(1.0, 0.72, 0.48), forza=4),
    "led_schermo": schermo_led("bowling_muro_led"),
    "cornice_porta": materiale("bowling_cornice_porta", (0.12, 0.06, 0.03), ruvido=0.35, vernice=0.4),
    "ottone": materiale("bowling_ottone", (0.75, 0.55, 0.25), ruvido=0.3, metallo=1.0),
}
PALLE = [
    palla_marmo("palla_arancio", (1.0, 0.35, 0.02), (0.9, 0.12, 0.02)),
    palla_marmo("palla_verde", (0.25, 0.8, 0.05), (0.02, 0.35, 0.05)),
    palla_marmo("palla_blu", (0.05, 0.25, 1.0), (0.02, 0.05, 0.35)),
    palla_marmo("palla_rossa", (0.85, 0.02, 0.05), (0.35, 0.0, 0.02)),
    palla_marmo("palla_viola", (0.55, 0.1, 0.9), (0.15, 0.02, 0.35)),
]


# ---------------------------------------------------------------- pezzi
def oggetto(nome, bm, mats, coll, liscio=False, uv_metri=False):
    if uv_metri:  # UV = coordinate x, y in metri (per il legno)
        lay = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for l in f.loops:
                l[lay].uv = (l.vert.co.x, l.vert.co.y)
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


def bm_scatola(x0, x1, y0, y1, z0, z1, smusso=0.0, bm=None):
    bm = bm or bmesh.new()
    nuovo = bmesh.new()
    bmesh.ops.create_cube(nuovo, size=1.0)
    for v in nuovo.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if smusso > 0:
        bmesh.ops.bevel(nuovo, geom=list(nuovo.edges) + list(nuovo.verts), offset=smusso, segments=3,
                        affect="EDGES", profile=0.5, clamp_overlap=True)
    me = bpy.data.meshes.new("tmp")
    nuovo.to_mesh(me)
    nuovo.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    return bm


def scatola(nome, x0, x1, y0, y1, z0, z1, mat, coll, smusso=0.0, uv_metri=False):
    return oggetto(nome, bm_scatola(x0, x1, y0, y1, z0, z1, smusso), [mat], coll, uv_metri=uv_metri)


def prisma(nome, profilo, xa, xb, mat, coll):
    """Prisma chiuso: profilo (y, z) in senso antiorario, da xa a xb."""
    bm = bmesh.new()
    a = [bm.verts.new((xa, y, z)) for y, z in profilo]
    b = [bm.verts.new((xb, y, z)) for y, z in profilo]
    bm.faces.new(list(reversed(a)))
    bm.faces.new(b)
    n = len(profilo)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return oggetto(nome, bm, [mat], coll)


def arco(yc, larg, alto, passi=24, margine=0.0):
    """Profilo di una porta ad arco (rettangolo più mezzo cerchio), in senso antiorario visto da +x."""
    r = larg / 2 + margine
    zs = alto - larg / 2  # dove parte l'arco
    pts = [(yc + r, -margine - 0.05), (yc + r, zs)]
    for k in range(1, passi):
        t = math.pi * k / passi
        pts.append((yc + r * math.cos(t), zs + r * math.sin(t)))
    pts += [(yc - r, zs), (yc - r, -margine - 0.05)]
    return pts


def cornice_arco(nome, yc, larg, alto, spessore, xa, xb, mat, coll, passi=24):
    """Stipiti e arco (a U, senza la soglia): fra il profilo interno e quello esterno."""
    def linea(r):
        zs = alto - larg / 2
        p = [(yc + r, 0.0), (yc + r, zs)]
        for k in range(1, passi):
            t = math.pi * k / passi
            p.append((yc + r * math.cos(t), zs + r * math.sin(t)))
        return p + [(yc - r, zs), (yc - r, 0.0)]

    dentro, fuori = linea(larg / 2), linea(larg / 2 + spessore)
    bm = bmesh.new()
    va = [[bm.verts.new((x, y, z)) for y, z in l] for x in (xa, xb) for l in (dentro, fuori)]
    ia, oa, ib, ob_ = va
    n = len(dentro)
    for i in range(n - 1):
        bm.faces.new((ia[i], ia[i + 1], oa[i + 1], oa[i]))
        bm.faces.new((ib[i], ob_[i], ob_[i + 1], ib[i + 1]))
        bm.faces.new((ia[i], ib[i], ib[i + 1], ia[i + 1]))
        bm.faces.new((oa[i], oa[i + 1], ob_[i + 1], ob_[i]))
    for i in (0, n - 1):
        bm.faces.new((ia[i], oa[i], ob_[i], ib[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return oggetto(nome, bm, [mat], coll)


def testo(nome, corpo, pos, dimensione, mat, coll, verso="-x", spessore=0.002):
    cu = bpy.data.curves.new(nome, "FONT")
    cu.body = corpo
    cu.size = dimensione
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = spessore
    cu.materials.append(mat)
    ob = bpy.data.objects.new(nome, cu)
    ob.location = pos
    # verso: dove guarda la scritta (chi la legge sta da quella parte)
    ob.rotation_euler = {"-x": Euler((math.radians(90), 0, math.radians(-90))),
                         "+x": Euler((math.radians(90), 0, math.radians(90))),
                         "su": Euler((0, 0, math.radians(-90)))}[verso]
    coll.objects.link(ob)
    return ob


# ---------------------------------------------------------------- materiali delle altre sale (stile «Circolo»)
def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# colori di public/lobby3d (atrio.js: billiardWall; lobby3d.js: TRIM.pool; ceiling della sala biliardo)
M["muro"] = materiale("bowling_muro_pompeiano", lin("#6e2a26"), ruvido=0.85)
M["soffitto"] = materiale("bowling_soffitto", (0.42, 0.28, 0.34), ruvido=0.85)  # la tinta rosa la danno le luci


def _quadrotti(m, lato=0.6):
    """Soffitto a pannelli quadrati come la foto (righe sottili scure fra i pannelli), UV in metri."""
    nt = m.node_tree
    b = principled(m)
    uv = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Brick Width"].default_value = lato
    br.inputs["Row Height"].default_value = lato
    br.inputs["Mortar Size"].default_value = 0.006
    br.inputs["Color1"].default_value = (0.42, 0.28, 0.34, 1)
    br.inputs["Color2"].default_value = (0.40, 0.27, 0.33, 1)
    br.inputs["Mortar"].default_value = (0.12, 0.08, 0.10, 1)
    nt.links.new(uv.outputs["UV"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])


_quadrotti(M["soffitto"])
M["boiserie"] = materiale("bowling_boiserie", lin("#3e2519"), ruvido=0.5, vernice=0.2)
M["battisedia"] = materiale("bowling_battisedia", lin("#8a6a3a"), ruvido=0.35, metallo=0.6)
M["zoccolo"] = materiale("bowling_zoccolo", lin("#22140d"), ruvido=0.55)
M["cornice"] = materiale("bowling_cornice", lin("#8a6a3a"), ruvido=0.4, metallo=0.5)
M["led_cornice"] = materiale("bowling_led_cornice", (1, 0.58, 0.22), emissione=(1.0, 0.58, 0.22), forza=3.0)


def parquet_atrio():
    """Il parquet dell'atrio importato dal gioco (immagine ripetuta ogni 4 m), con le UV in metri."""
    src = None
    atrio = bpy.data.collections.get("Atrio")
    for o in (atrio.objects if atrio else []):
        if o.type != "MESH":
            continue
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        lx = max(v.x for v in bb) - min(v.x for v in bb)
        ly = max(v.y for v in bb) - min(v.y for v in bb)
        lz = max(v.z for v in bb) - min(v.z for v in bb)
        if lz < 0.01 and 13 < lx < 15 and 11 < ly < 13 and abs(min(v.x for v in bb) + 7) < 0.1:
            m = o.data.materials[0]
            if m and any(n.type == "TEX_IMAGE" for n in m.node_tree.nodes):
                src = m
                break
    m = bpy.data.materials.get("bowling_parquet")
    if src is None:
        # la Lobby non è più nel file (tolta il 18 dicembre): resta il parquet già copiato la prima volta
        if m and any(n.type == "TEX_IMAGE" for n in m.node_tree.nodes):
            m.use_fake_user = True
            return m
        return materiale("bowling_parquet", lin("#8a5a35"), ruvido=0.4)
    if m:
        bpy.data.materials.remove(m)
    m = src.copy()
    m.name = "bowling_parquet"
    nt = m.node_tree
    uv = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.25, 0.25, 1)
    nt.links.new(uv.outputs["UV"], mp.inputs["Vector"])
    for n in nt.nodes:
        if n.type == "TEX_IMAGE":
            nt.links.new(mp.outputs[0], n.inputs["Vector"])
    return m


M["parquet"] = parquet_atrio()

# ---------------------------------------------------------------- struttura: pavimento, muri, soffitto, porta
scatola("Pavimento zona divanetti", X0, XA, -LATO, LATO, -0.10, 0.0, M["parquet"], C_STRUTTURA, uv_metri=True)
scatola("Pavimento lato sinistro", XA, XFONDO, Y_SX, LATO, -0.10, 0.0, M["parquet"], C_STRUTTURA, uv_metri=True)
scatola("Pavimento lato destro", XA, XFONDO, -LATO, Y_DX, -0.10, 0.0, M["parquet"], C_STRUTTURA, uv_metri=True)
scatola("Muro sinistro", X0, XFONDO, LATO, LATO + 0.3, 0, H, M["muro"], C_STRUTTURA)
scatola("Muro destro", X0, XFONDO, -LATO - 0.3, -LATO, 0, H, M["muro"], C_STRUTTURA)
scatola("Muro di fondo bowling", XFONDO, XFONDO + 0.3, -LATO - 0.3, LATO + 0.3, 0, H, M["muro"], C_STRUTTURA)
# muro d'ingresso (quello di fondo della sala biliardo, x 19-19,3), intero: nel file è rimasta solo la sala bowling
muro_ingresso = scatola("Muro d'ingresso (con l'arco)", 19.0, X0 + 0.01, -LATO - 0.3, LATO + 0.3, 0, H, M["muro"],
                        C_STRUTTURA)
sof = scatola("Soffitto bowling", X0, XFONDO, -LATO, LATO, H, H + 0.1, M["soffitto"], C_SOFFITTO, uv_metri=True)

# porta ad arco nel muro di fondo del biliardo (taglio non applicato: il muro vero è nel codice)
muro_bil = bpy.data.objects.get("Muro di fondo sala biliardo (x 19)")
taglio = prisma("Taglio porta bowling", arco(PORTA_Y, PORTA_L, PORTA_H), 18.9, 19.4, M["pannello"], C_STRUTTURA)
taglio.display_type = "WIRE"
taglio.hide_render = True
taglio.visible_camera = False
taglio.hide_set(True)
# il buco della porta nel muro d'ingresso
md = muro_ingresso.modifiers.new("Porta bowling", "BOOLEAN")
md.operation = "DIFFERENCE"
md.object = taglio
try:
    md.solver = "EXACT"
except Exception:
    pass
if muro_bil:
    for md in list(muro_bil.modifiers):
        if md.name == "Porta bowling":
            muro_bil.modifiers.remove(md)
    md = muro_bil.modifiers.new("Porta bowling", "BOOLEAN")
    md.operation = "DIFFERENCE"
    md.object = taglio
    try:
        md.solver = "EXACT"
    except Exception:
        pass
# battisedia, zoccolo e boiserie del biliardo importati passano davanti alla porta: stesso taglio (non applicato)
_lobby = bpy.data.collections.get("Lobby dal gioco")
for o in (list(_lobby.all_objects) if _lobby else []):
    if o.type != "MESH" or o == muro_bil:
        continue
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    if max(v.x for v in bb) < 18.8 or min(v.x for v in bb) > 19.05 or min(v.z for v in bb) > PORTA_H:
        continue
    if max(v.z for v in bb) < 0.02:  # il pavimento no
        for md in list(o.modifiers):
            if md.name == "Porta bowling":
                o.modifiers.remove(md)
        continue
    if max(v.y for v in bb) < PORTA_Y - PORTA_L / 2 or min(v.y for v in bb) > PORTA_Y + PORTA_L / 2:
        continue
    for md in list(o.modifiers):
        if md.name == "Porta bowling":
            o.modifiers.remove(md)
    md = o.modifiers.new("Porta bowling", "BOOLEAN")
    md.operation = "DIFFERENCE"
    md.object = taglio
    print("taglio della porta su", o.name)
# le boiserie del biliardo davanti alla porta: nascoste (nel codice si toglieranno)
for o in bpy.data.objects:
    if o.name.startswith("BufferGeometry#7") and o.name in ("BufferGeometry#76", "BufferGeometry#77"):
        o.hide_set(True)
        o.hide_render = True
cornice_arco("Cornice porta lato biliardo", PORTA_Y, PORTA_L, PORTA_H, 0.09, 18.94, 18.99, M["cornice_porta"], C_STRUTTURA)
cornice_arco("Cornice porta lato bowling", PORTA_Y, PORTA_L, PORTA_H, 0.09, X0 + 0.01, X0 + 0.06, M["cornice_porta"], C_STRUTTURA)
cornice_arco("Imbotte porta", PORTA_Y, PORTA_L - 0.002, PORTA_H - 0.001, 0.0, 19.0, X0, M["cornice_porta"], C_STRUTTURA)
testo("Insegna BOWLING lato bowling", "BOWLING", (X0 + 0.04, PORTA_Y, PORTA_H + 0.32), 0.26, M["led_rosa"], C_STRUTTURA, verso="+x", spessore=0.01)
testo("Insegna BOWLING lato biliardo", "BOWLING", (18.93, PORTA_Y, PORTA_H + 0.32), 0.26, M["led_rosa"], C_STRUTTURA, verso="-x", spessore=0.01)

# ---------------------------------------------------------------- rifiniture delle pareti come la sala biliardo
# (trimWall di public/lobby3d/muri.js con TRIM.pool: zoccolo, boiserie fino a 1,2 m coi pannelli di Blender,
# battisedia, cornice sotto il soffitto e la striscia di luce calda del biliardo)
RAIL_H = 1.2
# il pannello di boiserie di models/finiture.glb: veniva dalla Lobby importata, ora resta nel file col suo nome
PANNELLO = bpy.data.meshes.get("bowling_pannello_boiserie")
for o in ([] if PANNELLO else bpy.data.objects):
    if o.type == "MESH" and o.material_slots and o.material_slots[0].link == "OBJECT" and \
            o.material_slots[0].material and o.material_slots[0].material.name.startswith("boiserie_"):
        PANNELLO = o.data
        PANNELLO.name = "bowling_pannello_boiserie"
        break
if PANNELLO:
    PANNELLO.use_fake_user = True
LED_CORNICE = bpy.data.materials.get("MeshBasicMaterial.036") or M["led_cornice"]
rif = {k: bmesh.new() for k in ("zoccolo", "boiserie", "battisedia", "cornice", "led")}


def rifinitura(asse, a, b, faccia, n, buchi=()):
    """asse 'x': parete lungo x con la faccia a y = faccia; 'y': lungo y con la faccia a x = faccia.
    n: verso la stanza (+1/-1). buchi: (centro, mezza larghezza) delle porte."""
    tratti = [(a, b)]
    for c, w in buchi:
        tratti = [t for s, e in tratti for t in ([(s, e)] if c + w <= s or c - w >= e else [(s, c - w), (c + w, e)]) if t[1] - t[0] > 0.05]

    def pezzo(chi, s, e, z0, z1, dentro):
        if asse == "x":
            bm_scatola(s, e, min(faccia, faccia + n * dentro), max(faccia, faccia + n * dentro), z0, z1, bm=rif[chi])
        else:
            bm_scatola(min(faccia, faccia + n * dentro), max(faccia, faccia + n * dentro), s, e, z0, z1, bm=rif[chi])

    pannelli = []
    for s, e in tratti:
        pezzo("zoccolo", s, e, 0.0, 0.14, 0.035)
        pezzo("cornice", s, e, H - 0.10, H, 0.07)
        pezzo("led", s, e, H - 0.14, H - 0.10, 0.02)
        pezzo("boiserie", s, e, 0.14, RAIL_H, 0.02)
        pezzo("battisedia", s, e, RAIL_H - 0.025, RAIL_H + 0.025, 0.045)
        k = max(1, round((e - s) / 0.9))
        for i in range(k + 1):  # montanti
            p = s + (e - s) * i / k
            pezzo("boiserie", p - 0.0225, p + 0.0225, 0.24, RAIL_H - 0.1, 0.03)
        for i in range(k):
            pannelli.append((s + (e - s) * (i + 0.5) / k, (e - s) / k))
    for p, w in pannelli:  # pannelli veri (stessa forma del gioco), alla misura del riquadro
        if not PANNELLO:
            break
        ob = bpy.data.objects.new("Pannello boiserie", PANNELLO)
        ob.material_slots[0].link = "OBJECT"
        ob.material_slots[0].material = M["boiserie"]
        verso = {("x", -1): 0, ("x", 1): math.pi, ("y", 1): math.pi / 2, ("y", -1): -math.pi / 2}[(asse, n)]
        loc = (p, faccia + n * 0.02, 0.14) if asse == "x" else (faccia + n * 0.02, p, 0.14)
        ob.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(verso, 4, "Z") @ Matrix.Diagonal((w, 1, RAIL_H - 0.14, 1))
        C_STRUTTURA.objects.link(ob)


# muri lunghi fino al fondo della zona birilli (dopo c'è il riempimento nero), muro d'ingresso con la porta
rifinitura("x", X0, XH - 0.55, LATO, -1)
rifinitura("x", X0, XH - 0.55, -LATO, 1)
rifinitura("y", -LATO, LATO, X0 + 0.01, 1, [(PORTA_Y, PORTA_L / 2 + 0.1)])
for chi, mat in (("zoccolo", M["zoccolo"]), ("boiserie", M["boiserie"]), ("battisedia", M["battisedia"]),
                 ("cornice", M["cornice"]), ("led", LED_CORNICE)):
    oggetto(f"Rifiniture {chi}", rif[chi], [mat], C_STRUTTURA)

# ---------------------------------------------------------------- piste
FINE_PISTA = XH + 3 * FILA_BIRILLI + 0.35  # fine del mazzo dei birilli
FOSSA = FINE_PISTA + 0.9  # dove finisce la fossa (sotto la tenda nera)
# misurato sulla foto: l'apertura dei birilli è bassa (55 cm), il muro LED va da 55 cm a 2,5 m, sopra è nero
Z_MASC, Z_LED = 0.55, 2.50
# rincorsa chiara come la foto (quasi bianca a doghe sottili: con la luce viola diventa lilla)
M["legno_rincorsa"] = legno_pista("bowling_rincorsa_chiara", (0.80, 0.78, 0.76), (0.74, 0.72, 0.70), ruvido=0.30, vernice=0.15)  # satinata, non a specchio
scatola("Rincorsa", XA, XF, Y_DX, Y_SX, -0.10, 0.0, M["legno_rincorsa"], C_PISTE, uv_metri=True)


def bm_canalina(y_c, xa, xb, larg=CANALINA, fondo=0.065, passi=14):
    bm = bmesh.new()
    prof = [(y_c + larg / 2 * math.cos(math.pi + math.pi * k / passi), -fondo * math.sin(math.pi * k / passi)) for k in range(passi + 1)]
    a = [bm.verts.new((xa, y, z)) for y, z in prof]
    b = [bm.verts.new((xb, y, z)) for y, z in prof]
    for i in range(passi):
        bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    return bm


segni_bm = bmesh.new()
for i, yc in enumerate(PISTE):
    n = i + 1
    scatola(f"Pista {n}", XF, FINE_PISTA, yc - L_PISTA / 2, yc + L_PISTA / 2, -0.10, 0.0,
            M["legno"], C_PISTE, uv_metri=True)
    for lato in (1, -1):
        g = oggetto(f"Canalina {n} {'sx' if lato > 0 else 'dx'}",
                    bm_canalina(yc + lato * (L_PISTA / 2 + CANALINA / 2), XF, FINE_PISTA),
                    [M["canalina"]], C_PISTE, liscio=True)
    # linea di fallo
    bm_scatola(XF - 0.005, XF + 0.005, yc - L_PISTA / 2 - CANALINA, yc + L_PISTA / 2 + CANALINA, 0.0, 0.0008, bm=segni_bm)
    tavola = L_PISTA / 39
    # frecce (tavole 5, 10, 15, 20, 25, 30, 35): la centrale più lontana, da 3,66 a 4,88 m
    for k, tv in enumerate((5, 10, 15, 20, 25, 30, 35)):
        y = yc + L_PISTA / 2 - (tv - 0.5) * tavola
        d = 3.66 + (1.22 * (1 - abs(k - 3) / 3))
        x = XF + d
        t = bmesh.new()
        v1 = t.verts.new((x + 0.16, y, 0.0008))
        v2 = t.verts.new((x, y + 0.022, 0.0008))
        v3 = t.verts.new((x, y - 0.022, 0.0008))
        t.faces.new((v3, v1, v2))
        me = bpy.data.meshes.new("tmp")
        t.to_mesh(me)
        t.free()
        segni_bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    # pallini sulla pista (2,13 m) e sulla rincorsa (a 0,05 e 3,66 m dalla linea)
    for tv in (3, 5, 8, 11, 14, 26, 29, 32, 35, 37):
        y = yc + L_PISTA / 2 - (tv - 0.5) * tavola
        for x in (XF + 2.13, XF - 3.66, XF - 4.47):
            bmesh.ops.create_circle(segni_bm, cap_ends=True, radius=0.009, segments=12,
                                    matrix=Matrix.Translation((x, y, 0.0008)))
oggetto("Segni delle piste", segni_bm, [M["segno"]], C_PISTE)

# divisori fra le piste, come la foto ingrandita: fra due coppie una copertura scura piatta, fra le due piste di una
# coppia la copertura di legno rossiccio del ritorno delle palle. Lungo il bordo di ogni canalina corre una ringhiera
# bassa: un tubo di luce chiara su montanti neri ogni 76 cm, con un pannellino di legno sotto (vista da dietro sembra
# una scaletta) e un tappo blu verso la linea di fallo. (Prima: strisce LED rosa e blu a filo, che nella foto non ci sono.)
M["legno_ritorno"] = legno_pista("bowling_legno_ritorno", (0.50, 0.22, 0.12), (0.42, 0.18, 0.10))
# neon come la foto: crema-arancio molto accesi, uno blu (quello fra le piste 1 e 2, dalla parte della 2);
# i pannellini sotto prendono la luce e da dietro si vedono arancio
NEON_CALDO, NEON_BLU = (1.0, 0.60, 0.36), (0.15, 0.35, 1.0)
M["tubo_luce"] = materiale("bowling_tubo_luce", (1, 0.9, 0.8), emissione=NEON_CALDO, forza=7.0)
M["tubo_luce_blu"] = materiale("bowling_tubo_luce_blu", (0.6, 0.7, 1), emissione=NEON_BLU, forza=9.0)
M["pannello_tubo"] = materiale("bowling_pannello_tubo", (0.30, 0.15, 0.08), ruvido=0.25, emissione=(1.0, 0.30, 0.12), forza=0.7)
M["tappo_tubo"] = materiale("bowling_tappo_tubo", (0.03, 0.10, 0.55), ruvido=0.3)
for k, (yc, w, ritorno) in enumerate(DIVISORI):
    scatola(f"{'Ritorno palle' if ritorno else 'Divisore'} {k + 1}", XF, FOSSA, yc - w / 2, yc + w / 2, -0.10, 0.06 if ritorno else 0.04,
            M["legno_ritorno"] if ritorno else M["divisore"], C_PISTE, smusso=0.01, uv_metri=ritorno)
for y in (Y_SX, Y_DX):  # bordi esterni
    s = 1 if y > 0 else -1
    scatola(f"Bordo esterno {'sx' if s > 0 else 'dx'}", XF, FOSSA, min(y, y + s * 0.25), max(y, y + s * 0.25), -0.10, 0.05,
            M["divisore"], C_PISTE, smusso=0.01)

X_TUBO0, X_TUBO1 = XF + 0.16, XH - 0.62  # dalla linea di fallo fin quasi ai birilli
Z_TUBO, R_TUBO, PASSO_MONTANTI = 0.125, 0.022, 0.76
tubi, tubi_blu, montanti, pannelli, tappi = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
NEON_BLU_DOVE = (1, 1)  # (pista da 0, lato): la pista 2, a sinistra
for i, yc in enumerate(PISTE):
    for lato in (1, -1):
        y = yc + lato * (L_PISTA / 2 + CANALINA + 0.03)  # 3 cm oltre il bordo della canalina, sulla copertura
        bmesh.ops.create_cone(tubi_blu if (i, lato) == NEON_BLU_DOVE else tubi, cap_ends=True, segments=12, radius1=R_TUBO, radius2=R_TUBO, depth=X_TUBO1 - X_TUBO0,
                              matrix=Matrix.Translation(((X_TUBO0 + X_TUBO1) / 2, y, Z_TUBO)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
        bm_scatola(X_TUBO0, X_TUBO1, y - 0.004, y + 0.004, 0.035, Z_TUBO - R_TUBO, bm=pannelli)
        x = X_TUBO0 + 0.10
        while x < X_TUBO1:
            bm_scatola(x - 0.011, x + 0.011, y - 0.016, y + 0.016, 0.03, Z_TUBO, bm=montanti)
            x += PASSO_MONTANTI
        bm_scatola(X_TUBO0 - 0.05, X_TUBO0 + 0.01, y - 0.027, y + 0.027, Z_TUBO - 0.045, Z_TUBO + 0.03, smusso=0.01, bm=tappi)
        bm_scatola(X_TUBO0 - 0.03, X_TUBO0 - 0.008, y - 0.016, y + 0.016, 0.03, Z_TUBO - 0.04, bm=montanti)
for f in list(tubi.faces) + list(tubi_blu.faces):
    f.smooth = len(f.verts) == 4
oggetto("Tubi di luce delle piste", tubi, [M["tubo_luce"]], C_PISTE)
oggetto("Tubo di luce blu", tubi_blu, [M["tubo_luce_blu"]], C_PISTE)
oggetto("Montanti dei tubi di luce", montanti, [M["piede"]], C_PISTE)
oggetto("Pannelli dei tubi di luce", pannelli, [M["pannello_tubo"]], C_PISTE)
oggetto("Tappi dei tubi di luce", tappi, [M["tappo_tubo"]], C_PISTE)

# fondo delle piste: fossa, sponde fra i mazzi, macchine dei birilli (scure), tenda nera
scatola("Fossa", FINE_PISTA, FOSSA, Y_DX - 0.25, Y_SX + 0.25, -0.35, -0.25, M["pannello"], C_PISTE)
scatola("Tenda della fossa", FOSSA, FOSSA + 0.05, Y_DX - 0.25, Y_SX + 0.25, -0.35, Z_MASC, M["pannello"], C_PISTE)
for k, (yc, w, ritorno) in enumerate(DIVISORI):
    scatola(f"Sponda {k + 1}", XH - 0.55, FOSSA, yc - 0.03, yc + 0.03, 0.0, Z_MASC, M["pannello"], C_PISTE)
for y in (Y_SX + 0.03, Y_DX - 0.03):
    scatola(f"Sponda esterna {'sx' if y > 0 else 'dx'}", XH - 0.55, FOSSA, y - 0.03, y + 0.03, 0.0, Z_MASC, M["pannello"], C_PISTE)
scatola("Macchine dei birilli", XH + 0.05, XFONDO, Y_DX - 0.25, Y_SX + 0.25, Z_MASC, H, M["pannello"], C_PISTE)
scatola("Riempimento fondo sx", XH - 0.55, XFONDO, Y_SX + 0.25, LATO, 0.0, H, M["pannello"], C_PISTE)
scatola("Riempimento fondo dx", XH - 0.55, XFONDO, -LATO, Y_DX - 0.25, 0.0, H, M["pannello"], C_PISTE)
# striscia di luce bianca sopra i birilli (sotto il muro LED)
scatola("Luce dei birilli", XH - 0.48, XH - 0.42, Y_DX - 0.2, Y_SX + 0.2, Z_MASC - 0.03, Z_MASC, M["led_bianco"], C_PISTE)

# ---------------------------------------------------------------- muro LED in fondo (schermo per le proiezioni)
LED_X = XH - 0.55
scatola("Cornice muro LED", LED_X - 0.06, LED_X, Y_DX - 0.3, Y_SX + 0.3, Z_MASC - 0.05, H - 0.05, M["pannello"], C_SCHERMI)
bm = bmesh.new()
y0, y1, z0, z1 = Y_DX - 0.2, Y_SX + 0.2, Z_MASC, Z_LED
vs = [bm.verts.new(p) for p in ((LED_X - 0.065, y1, z0), (LED_X - 0.065, y0, z0), (LED_X - 0.065, y0, z1), (LED_X - 0.065, y1, z1))]
f = bm.faces.new(vs)
lay = bm.loops.layers.uv.verify()
for l in f.loops:  # U lungo lo schermo (verso destra per chi guarda), V in alto, in metri
    l[lay].uv = (y1 - l.vert.co.y, l.vert.co.z - z0)
oggetto("Muro LED (schermo delle proiezioni)", bm, [M["led_schermo"]], C_SCHERMI)
for i, yc in enumerate(PISTE):
    testo(f"Numero pista {i + 1}", str(i + 1), (LED_X - 0.07, yc, Z_MASC + 0.08), 0.11, M["scritta_bianca"], C_SCHERMI)

# ---------------------------------------------------------------- birilli (10 per pista, misura vera: 38,1 cm)
PROFILO_BIRILLO = [(0.0, 0.0), (0.0258, 0.0), (0.040, 0.025), (0.053, 0.06), (0.0602, 0.10), (0.0605, 0.114),
                   (0.058, 0.15), (0.050, 0.185), (0.038, 0.215), (0.027, 0.24), (0.0228, 0.254), (0.023, 0.27),
                   (0.028, 0.30), (0.0318, 0.33), (0.0315, 0.35), (0.027, 0.367), (0.016, 0.378), (0.0, 0.381)]


Z_BARICENTRO = 0.145


def mesh_birillo(passi=32, nome="birillo"):
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in PROFILO_BIRILLO]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=passi, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
        z = f.calc_center_median().z
        f.material_index = 1 if (0.238 < z < 0.252 or 0.262 < z < 0.276) else 0
    # origine nel baricentro (14,5 cm da terra, come i birilli veri): la fisica di Blender lo mette nell'origine,
    # e con l'origine alla base i birilli non cadevano, strisciavano dritti
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -Z_BARICENTRO))
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M["birillo"])
    me.materials.append(M["birillo_righe"])
    return me


ME_BIRILLO = mesh_birillo()
for i, yc in enumerate(PISTE):
    k = 0
    for fila in range(4):
        for j in range(fila + 1):
            k += 1
            ob = bpy.data.objects.new(f"Birillo {i + 1}-{k}", ME_BIRILLO)
            ob.location = (XH + fila * FILA_BIRILLI, yc + (fila / 2 - j) * PASSO_BIRILLI, Z_BARICENTRO)
            C_BIRILLI.objects.link(ob)

# ---------------------------------------------------------------- caricatori (uno per coppia di piste) con 5 palle
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=R_PALLA)
for f in bm.faces:
    f.smooth = True
ME_PALLA = bpy.data.meshes.new("palla")
bm.to_mesh(ME_PALLA)
bm.free()
ME_PALLA.materials.append(PALLE[0])
# tre buchi delle dita (dischi scuri appena sopra la superficie)
buchi = bmesh.new()
for a, b_, r in ((0, 0.0, 0.011), (math.radians(14), math.radians(-7), 0.0095), (math.radians(14), math.radians(7), 0.0095)):
    d = Vector((math.cos(a) * math.cos(b_), math.cos(a) * math.sin(b_), math.sin(a)))
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    bmesh.ops.create_circle(buchi, cap_ends=True, radius=r, segments=12,
                            matrix=Matrix.Translation(d * (R_PALLA + 0.0004)) @ rot)
ME_BUCHI = bpy.data.meshes.new("buchi palla")
buchi.to_mesh(ME_BUCHI)
buchi.free()
ME_BUCHI.materials.append(M["fallo"])

# Guardata da vicino, la foto non mostra un portale ad arco (era un'illusione): è una rastrelliera lunga con due file
# di 5 palle che scendono piano verso chi gioca; l'«arco» è la bocca scura del cofano blu, un metro più indietro;
# davanti c'è il piatto verde sul gambo; ai lati due colonne blu separate che reggono i tablet.
# Sta sulla rincorsa, fra le due piste della coppia. Misure prese dalla foto (la palla, 21,8 cm, fa da metro).
XP = XA + 0.80  # centro del piatto verde: le prime palle sono a 3,7 m dalla linea di fallo
PEND = math.radians(3.5)  # la rastrelliera sale appena verso il cofano
N_FILA, PASSO_PALLE, Y_FILA = 5, 2 * R_PALLA + 0.004, 0.119  # palle per fila, passo, mezza distanza fra le file
Z_PIATTO = 0.33
X_PALLA0, Z_PALLA0 = XP + 0.07, Z_PIATTO + R_PALLA + 0.002  # centro delle due palle davanti
X_BOCCA = X_PALLA0 + (N_FILA - 1) * PASSO_PALLE * math.cos(PEND) + R_PALLA + 0.05  # dove comincia il cofano
L_COFANO = 0.95
X_TABLET, Y_TABLET, Z_TABLET = XP + 0.10, 0.245, 1.00  # centro dei tablet (in cima a 1,11 m)
Y_COLONNA = 0.29
M["caricatore"] = materiale("bowling_caricatore", (0.02, 0.06, 0.32), ruvido=0.22, metallo=0.15, vernice=0.9)
M["caricatore_dentro"] = materiale("bowling_caricatore_dentro", (0.004, 0.004, 0.008), ruvido=0.6)
# tablet come la foto: schermo scuro grigio-blu con le scritte chiare
M["schermino"] = materiale("bowling_schermino", (0.03, 0.05, 0.08), ruvido=0.2, emissione=(0.10, 0.16, 0.26), forza=1.0)
M["scritta_tablet"] = materiale("bowling_scritta_tablet", (1, 1, 1), emissione=(0.9, 0.95, 1.0), forza=2.5)
PALLE += [
    palla_marmo("palla_azzurra", (0.80, 0.88, 1.0), (0.08, 0.30, 0.90)),
    palla_marmo("palla_acqua", (0.0, 0.60, 0.55), (0.0, 0.25, 0.30)),
    palla_marmo("palla_corallo", (1.0, 0.25, 0.10), (0.70, 0.05, 0.02)),
]
# i colori delle due file, da davanti verso il cofano, come la foto
FILA_SX = [PALLE[0], PALLE[3], PALLE[2], PALLE[5], PALLE[6]]  # arancio, rossa, blu, azzurra, verde acqua
FILA_DX = [PALLE[1], PALLE[7], PALLE[4], PALLE[5], PALLE[1]]  # verde, corallo, viola, azzurra, verde


def asta(bm, p0, p1, r, lati=12):
    d = (p1 - p0)
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lati, radius1=r, radius2=r, depth=d.length,
                          matrix=Matrix.Translation((p0 + p1) / 2) @ rot)


def profilo_arco(r, z0, zs, passi=16):
    """Contorno (y, z): da (-r, z0) su fino a zs, mezzo cerchio in cima, giù a (r, z0)."""
    p = [(-r, z0)]
    for i in range(passi + 1):
        a = math.pi - math.pi * i / passi
        p.append((r * math.cos(a), zs + r * math.sin(a)))
    return p + [(r, z0)]


def cofano(yc):
    """Il cofano blu da cui escono le palle: largo 52 cm, alto 77, tondo in cima, che scende verso le piste;
    davanti la bocca scura (è quella che nella foto sembra un arco dietro le palle)."""
    bm = bmesh.new()
    fuori = profilo_arco(0.26, 0.0, 0.51)
    bocca = profilo_arco(0.215, Z_PIATTO + 0.01, 0.465)
    n = len(fuori)
    sezioni = [(0.0, 1.0, 1.0), (0.30, 1.0, 1.0), (0.55, 0.92, 0.78), (0.80, 0.75, 0.45), (L_COFANO, 0.62, 0.25)]
    anelli = [[bm.verts.new((X_BOCCA + u, yc + y * sy, z * sz)) for y, z in fuori] for u, sy, sz in sezioni]
    for a, b in zip(anelli, anelli[1:]):
        for i in range(n - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])).smooth = True
    bm.faces.new(anelli[-1])
    vb = [bm.verts.new((X_BOCCA, yc + y, z)) for y, z in bocca]  # cornice attorno alla bocca
    for i in range(n - 1):
        bm.faces.new((anelli[0][i + 1], anelli[0][i], vb[i], vb[i + 1]))
    bm.faces.new((anelli[0][0], anelli[0][-1], vb[-1], vb[0]))
    vd = [bm.verts.new((X_BOCCA + 0.28, yc + y, z)) for y, z in bocca]  # la bocca: una galleria scura
    for i in range(n - 1):
        bm.faces.new((vb[i + 1], vb[i], vd[i], vd[i + 1])).material_index = 1
    bm.faces.new((vb[0], vb[-1], vd[-1], vd[0])).material_index = 1
    bm.faces.new(vd).material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


for k, (yc, w, ritorno) in enumerate([d for d in DIVISORI if d[2]]):
    piste = (2 * k + 1, 2 * k + 2)
    nome = f"Caricatore piste {piste[0]}-{piste[1]}"
    oggetto(nome + " cofano", cofano(yc), [M["caricatore"], M["caricatore_dentro"]], C_CARICATORI)
    # piatto verde col bordo, sul gambo cromato con due puntoni blu: ci si fermano le due palle davanti
    vas = bmesh.new()
    bmesh.ops.create_cone(vas, cap_ends=True, segments=48, radius1=0.215, radius2=0.225, depth=0.03,
                          matrix=Matrix.Translation((XP, yc, Z_PIATTO - 0.015)))
    bmesh.ops.create_cone(vas, cap_ends=False, segments=48, radius1=0.225, radius2=0.24, depth=0.035,
                          matrix=Matrix.Translation((XP, yc, Z_PIATTO + 0.0175)))
    for f in vas.faces:
        f.smooth = abs(f.normal.z) < 0.9
    oggetto(nome + " piatto", vas, [M["vassoio"]], C_CARICATORI)
    ped = bmesh.new()
    asta(ped, Vector((XP, yc, 0.0)), Vector((XP, yc, Z_PIATTO - 0.03)), 0.03, 20)
    bmesh.ops.create_cone(ped, cap_ends=True, segments=40, radius1=0.16, radius2=0.14, depth=0.02,
                          matrix=Matrix.Translation((XP, yc, 0.01)))
    for f in ped.faces:
        f.smooth = abs(f.normal.z) < 0.9
    oggetto(nome + " gambo", ped, [M["cromo"]], C_CARICATORI)
    pun = bmesh.new()
    for s in (1, -1):
        asta(pun, Vector((XP + 0.06, yc + s * 0.19, 0.0)), Vector((XP, yc + s * 0.11, Z_PIATTO - 0.03)), 0.014, 10)
    for f in pun.faces:
        f.smooth = True
    oggetto(nome + " puntoni", pun, [M["caricatore"]], C_CARICATORI)
    # binari (due per fila) dal piatto fin dentro la bocca del cofano
    dir_ = Vector((math.cos(PEND), 0, math.sin(PEND)))
    alza = math.sqrt(R_PALLA ** 2 - 0.058 ** 2) + 0.008
    lungo = (X_BOCCA - X_PALLA0) / math.cos(PEND) + 0.15
    bi = bmesh.new()
    for fila in (1, -1):
        for d in (-0.058, 0.058):
            base = Vector((X_PALLA0, yc + fila * Y_FILA + d, Z_PALLA0 - alza))
            asta(bi, base - dir_ * 0.10, base + dir_ * lungo, 0.008, 10)
    for f in bi.faces:
        f.smooth = True
    oggetto(nome + " binari", bi, [M["cromo"]], C_CARICATORI)
    # le palle: due file di 5, una dietro l'altra
    for fila, colori, lato in ((1, FILA_SX, "sx"), (-1, FILA_DX, "dx")):
        for i in range(N_FILA):
            ob = bpy.data.objects.new(f"Palla {piste[0]}-{piste[1]} {lato} {i + 1}", ME_PALLA)
            ob.location = Vector((X_PALLA0, yc + fila * Y_FILA, Z_PALLA0)) + dir_ * (i * PASSO_PALLE)
            # i buchi delle dita in alto, un po' diversi da palla a palla
            ob.rotation_euler = (math.radians(25 * i * fila), math.radians(-110 + 17 * i), math.radians(35 * i + 20 * k))
            ob.material_slots[0].link = "OBJECT"
            ob.material_slots[0].material = colori[i]
            C_CARICATORI.objects.link(ob)
            bu = bpy.data.objects.new(f"Buchi palla {piste[0]}-{piste[1]} {lato} {i + 1}", ME_BUCHI)
            bu.parent = ob
            C_CARICATORI.objects.link(bu)
    # canale coperto del ritorno, dal cofano alla linea di fallo (sotto passa la palla che torna)
    oggetto(nome + " canale di ritorno",
            bm_scatola(X_BOCCA + L_COFANO - 0.05, XF, yc - 0.14, yc + 0.14, 0.0, 0.035, smusso=0.012),
            [M["divisore"]], C_CARICATORI)
    # due colonne blu ai lati delle palle davanti; in cima si allargano verso il mezzo e reggono i tablet.
    # Tablet come la foto: inclinati all'indietro di 40° e girati di 35° verso il divano della loro pista, così gli
    # angoli in alto quasi si toccano in mezzo e sotto si aprono a V rovesciata
    for s, n in ((1, piste[0]), (-1, piste[1])):
        rot = Matrix.Rotation(math.radians(s * -35), 4, "Z") @ Matrix.Rotation(math.radians(40), 4, "Y")
        T = Matrix.Translation((X_TABLET, yc + s * Y_TABLET, Z_TABLET)) @ rot
        nrm = (rot @ Vector((-1, 0, 0, 0))).xyz
        p0 = T.translation
        ya, yb = sorted((yc + s * (Y_COLONNA - 0.03), yc + s * (Y_COLONNA + 0.03)))
        col = bm_scatola(XP + 0.04, XP + 0.16, ya, yb, 0.0, 0.80, smusso=0.012)
        yt = sorted((yc + s * 0.215, yc + s * (Y_COLONNA + 0.03)))
        testa = bmesh.new()
        bmesh.ops.create_cube(testa, size=1.0)
        for v in testa.verts:
            alto = v.co.z > 0
            v.co.x = XP + 0.05 + (0.11 if v.co.x > 0 else 0.0)
            if alto:  # in cima: largo, tagliato di sbieco come il dietro del tablet
                v.co.y = yt[1] if v.co.y > 0 else yt[0]
                v.co.z = p0.z - (nrm.x * (v.co.x - p0.x) + nrm.y * (v.co.y - p0.y)) / nrm.z - 0.012 / nrm.z
            else:  # sotto: stretto come la colonna
                v.co.y = yb if v.co.y > 0 else ya
                v.co.z = 0.72
        me = bpy.data.meshes.new("tmp")
        testa.to_mesh(me)
        testa.free()
        col.from_mesh(me)
        bpy.data.meshes.remove(me)
        oggetto(f"Colonna schermino {n}", col, [M["caricatore"]], C_CARICATORI)
        tb = bmesh.new()
        bm_scatola(-0.014, 0.014, -0.18, 0.18, -0.145, 0.145, smusso=0.01, bm=tb)
        sc = bmesh.new()
        fs = sc.faces.new([sc.verts.new(p) for p in ((-0.0145, 0.158, -0.122), (-0.0145, -0.158, -0.122),
                                                      (-0.0145, -0.158, 0.122), (-0.0145, 0.158, 0.122))])
        lay = sc.loops.layers.uv.verify()
        for l, uv in zip(fs.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            l[lay].uv = uv
        tb.transform(T)
        sc.transform(T)
        oggetto(f"Schermino pista {n}", tb, [M["tablet"]], C_SCHERMI)
        oggetto(f"Schermino pista {n} vetro", sc, [M["schermino"]], C_SCHERMI)
        for testo_, yy, z_, dim in ((str(n), 0.10, -0.03, 0.14), ("Benvenuti al", -0.035, 0.07, 0.025),
                                    ("BINOTTOLAND", -0.035, 0.035, 0.03), ("pista pronta", -0.035, -0.04, 0.022)):
            t = testo(f"Schermino pista {n} scritta {testo_}", testo_, (0, 0, 0), dim, M["scritta_tablet"], C_SCHERMI, spessore=0.0005)
            t.matrix_world = T @ Matrix.Translation((-0.0155, yy, z_)) @ Euler((math.radians(90), 0, math.radians(-90))).to_matrix().to_4x4()

# ---------------------------------------------------------------- divani (due per coppia di piste) e tavolino
# Come la foto, guardata da vicino: divani DRITTI, lungo le piste, uno di fronte all'altro col tavolino basso in
# mezzo; schiena contro schiena con quelli della coppia accanto. Schienale: una lastra imbottita alta 84 cm, tonda
# in cima, appena inclinata; seduta: un cuscino spesso 25 cm, tondo davanti; tutto a costine. Finiscono dove
# comincia la rincorsa. Misure dalla foto: 2,06 m fra i davanti delle due sedute, seduta a 45 cm, profonda 52.
# (Versioni scartate: panche curve di fronte alle piste; panche attaccate al tavolino.)
# blu pieno come la foto: niente rosso nel colore (la luce rosa della sala li faceva viola) e poco riflesso
M["pelle_divanetto"] = materiale("bowling_divanetto_blu_notte", (0.0, 0.03, 0.50), ruvido=0.45)
principled(M["pelle_divanetto"]).inputs["Specular IOR Level"].default_value = 0.1
M["tavolino"] = materiale("bowling_tavolino_rovere", lin("#9a7a55"), ruvido=0.35, vernice=0.3)
L_DIVANO = 2.0
Y_SEDUTA = 1.03  # dal centro della coppia di piste al davanti della seduta
P_FONDO = 0.745  # dal dietro dello schienale al davanti della seduta


def _ccw(prof):
    a = sum(prof[i][0] * prof[(i + 1) % len(prof)][1] - prof[(i + 1) % len(prof)][0] * prof[i][1] for i in range(len(prof)))
    return prof if a > 0 else list(reversed(prof))


def imbottito(prof, L, costina=0.045, rilievo=0.007):
    """Pezzo imbottito a costine con poche facce, tutte quadrate: la sezione prof [(v, z)] tirata lungo x da 0 a L,
    4 sezioni per costina (solco, salita, cima, discesa) e la suddivisione di Blender che le arrotonda.
    Ai due capi la sezione rientra di 5 cm in tre passi e si chiude: con la suddivisione vengono tondi."""
    prof = _ccw(prof)
    n = len(prof)
    norm = []
    for i in range(n):
        a, b = prof[i - 1], prof[(i + 1) % n]
        t = Vector((b[0] - a[0], b[1] - a[1]))
        norm.append(Vector((t.y, -t.x)).normalized())
    capo = [(0.0, 0.05), (0.015, 0.02), (0.04, 0.005)]  # (x dal capo, di quanto rientra)
    coste = max(4, round((L - 0.10) / costina))
    passo = (L - 0.10) / coste
    sezioni = [(x, r, 0.0) for x, r in capo]
    for c in range(coste):
        x0 = 0.05 + c * passo
        for k, g in ((0, 0.0), (1, 0.75), (2, 1.0), (3, 0.75)):
            sezioni.append((x0 + passo * k / 4, 0.0, g * rilievo))
    sezioni.append((L - 0.05, 0.0, 0.0))
    sezioni += [(L - x, r, 0.0) for x, r in reversed(capo)]
    bm = bmesh.new()
    anelli = []
    for x, r, g in sezioni:
        anello = []
        for p, nn in zip(prof, norm):
            q = Vector(p) + nn * (g - r)
            anello.append(bm.verts.new((x, q.x, q.y)))
        anelli.append(anello)
    for k in range(len(anelli) - 1):
        A, B = anelli[k], anelli[k + 1]
        for j in range(n):
            bm.faces.new((A[j], B[j], B[(j + 1) % n], A[(j + 1) % n]))
    bm.faces.new(list(reversed(anelli[0])))
    bm.faces.new(anelli[-1])
    for f in bm.faces:
        f.smooth = True
    return bm


def ruota2(prof, perno, gradi):
    c, s = math.cos(math.radians(gradi)), math.sin(math.radians(gradi))
    return [(perno[0] + (v - perno[0]) * c - (z - perno[1]) * s, perno[1] + (v - perno[0]) * s + (z - perno[1]) * c) for v, z in prof]


# sezioni (v, z): v = 0 al dietro dello schienale e cresce verso il davanti della seduta
SCHIENA = ruota2([(0.07, 0.12), (0.07, 0.74), (0.085, 0.80), (0.115, 0.835), (0.145, 0.84), (0.175, 0.835),
                  (0.205, 0.80), (0.22, 0.74), (0.22, 0.45), (0.22, 0.12)], (0.22, 0.45), 8)  # in alto va all'indietro
SEDUTA = [(0.20, 0.20), (0.62, 0.20), (0.69, 0.22), (0.73, 0.27), (0.745, 0.325), (0.73, 0.38), (0.69, 0.43),
          (0.62, 0.45), (0.40, 0.455), (0.20, 0.45)]


def divano(nome, yc, s):
    """Divano dritto lungo le piste, dalla parte s (+1 verso y più grandi) della coppia col centro in yc; guarda
    verso il centro della coppia. Arriva fino all'inizio della rincorsa."""
    x0 = XA - L_DIVANO

    def al_posto(v, w):
        return x0 + v, yc + s * (Y_SEDUTA + P_FONDO - w)

    for parte, prof, rilievo in (("schienale", SCHIENA, 0.008), ("seduta", SEDUTA, 0.006)):
        bm = imbottito(prof, L_DIVANO, rilievo=rilievo)
        for v in bm.verts:
            v.co.x, v.co.y = al_posto(v.co.x, v.co.y)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ob = oggetto(f"{nome} {parte}", bm, [M["pelle_divanetto"]], C_DIVANETTI)
        sd = ob.modifiers.new("Suddivisione", "SUBSURF")
        sd.levels, sd.render_levels = 1, 2
    ya, yb = sorted((al_posto(0, 0.10)[1], al_posto(0, 0.66)[1]))
    oggetto(nome + " zoccolo", bm_scatola(x0 + 0.06, XA - 0.06, ya, yb, 0.0, 0.21), [M["piede"]], C_DIVANETTI)


for k, (yc, w, ritorno) in enumerate([d for d in DIVISORI if d[2]]):
    a, b = 2 * k + 1, 2 * k + 2
    divano(f"Divano pista {a}", yc, 1)
    divano(f"Divano pista {b}", yc, -1)
    # tavolino basso in mezzo: largo 55 cm, restano 75 cm per parte per sedersi e passare; finisce mezzo metro prima
    # dei divani, e da lì al caricatore c'è 1,3 m per andare sulla rincorsa
    oggetto(f"Tavolino piste {a}-{b}", bm_scatola(XA - 1.70, XA - 0.50, yc - 0.275, yc + 0.275, 0.41, 0.45, smusso=0.012),
            [M["tavolino"]], C_DIVANETTI)
    oggetto(f"Tavolino piste {a}-{b} base", bm_scatola(XA - 1.50, XA - 0.70, yc - 0.16, yc + 0.16, 0.0, 0.41),
            [M["piede"]], C_DIVANETTI)


# ---------------------------------------------------------------- schermi sopra la rincorsa (tre per coppia di piste)
# Come la foto, ingrandita e misurata: per ogni coppia di piste tre schermi attaccati, punti · televisore · punti;
# ognuno largo poco più di un metro (48 pollici), col bordo basso a 2,57 m, a 1,36 m dalla linea di fallo. Fra un
# gruppo e l'altro restano 36 cm. Schermo dei punti a riposo: a sinistra il riquadro col numero grande della pista,
# a destra il campo chiaro, sotto la barra blu con la scritta. (Prima: uno per pista, largo 1,42 m, con la tabella.)
M["tabella"] = materiale("bowling_tabella", (0.85, 0.88, 0.92), emissione=(0.80, 0.85, 0.95), forza=1.1)
M["riquadro"] = materiale("bowling_riquadro_numero", (1, 1, 1), emissione=(0.92, 0.96, 1.0), forza=1.4)
M["barra_schermo"] = materiale("bowling_barra_schermo", (0.02, 0.06, 0.2), emissione=(0.03, 0.12, 0.42), forza=1.2)
M["cifra_schermo"] = materiale("bowling_cifra_schermo", (0.10, 0.14, 0.24), emissione=(0.10, 0.15, 0.27), forza=1.0)
M["tv_spenta"] = materiale("bowling_tv_spenta", (0.004, 0.005, 0.010), ruvido=0.12)
XM = XF - 1.36
LW, LH, LT = 1.065, 0.615, 1.10  # schermo dei punti (larghezza, altezza) e larghezza del televisore in mezzo
ZC = 2.566 + LH / 2  # centro degli schermi
BORDO, BARRA = 0.012, 0.055


def _schermo(nome, yc, larg, tv=False, numero=None):
    T = Matrix.Translation((XM, yc, ZC)) @ Matrix.Rotation(math.radians(-10), 4, "Y")  # appena inclinato in giù
    cas = bm_scatola(-0.03, 0.03, -larg / 2, larg / 2, -LH / 2, LH / 2, smusso=0.006)
    cas.transform(T)
    oggetto(nome, cas, [M["tablet"]], C_SCHERMI)
    oggetto(nome + " attacco", bm_scatola(XM + 0.02, XM + 0.05, yc - 0.02, yc + 0.02, ZC + LH / 2 - 0.05, H),
            [M["piede"]], C_SCHERMI)

    def quad(y0, y1, z0, z1, dx=-0.031):
        b = bmesh.new()
        f = b.faces.new([b.verts.new(p) for p in ((dx, y1, z0), (dx, y0, z0), (dx, y0, z1), (dx, y1, z1))])
        lay = b.loops.layers.uv.verify()  # mappa da 0 a 1: il gioco ci disegna sopra lo schermo (esporta())
        for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            l[lay].uv = uv
        b.transform(T)
        return b

    def scritta(nome_, corpo, yy, zz, dim, mat):
        t = testo(nome_, corpo, (0, 0, 0), dim, mat, C_SCHERMI, spessore=0.0005)
        t.matrix_world = T @ Matrix.Translation((-0.0325, yy, zz)) @ Euler((math.radians(90), 0, math.radians(-90))).to_matrix().to_4x4()

    ya, yb = -larg / 2 + BORDO, larg / 2 - BORDO  # y locale: + a sinistra di chi guarda
    za, zb = -LH / 2 + BORDO, LH / 2 - BORDO
    if tv:
        oggetto(nome + " vetro", quad(ya, yb, za, zb), [M["tv_spenta"]], C_SCHERMI)
        return
    # tutto lo schermo in un riquadro solo, nascosto: serve solo al file per il gioco (esporta())
    intero = oggetto(nome + " schermo", quad(ya, yb, za, zb, dx=-0.0305), [M["tabella"]], C_SCHERMI)
    intero.hide_render = True
    intero.hide_set(True)
    ysep = yb - 0.33  # il riquadro del numero: un terzo dello schermo, a sinistra
    zbar = za + BARRA
    oggetto(nome + " numero (fondo)", quad(ysep + 0.002, yb, zbar, zb), [M["riquadro"]], C_SCHERMI)
    oggetto(nome + " campo", quad(ya, ysep - 0.002, zbar, zb), [M["tabella"]], C_SCHERMI)
    oggetto(nome + " barra", quad(ya, yb, za, zbar - 0.002), [M["barra_schermo"]], C_SCHERMI)
    scritta(nome + " PISTA", "PISTA", (ysep + yb) / 2, zb - 0.055, 0.045, M["cifra_schermo"])
    scritta(nome + " cifra", str(numero), (ysep + yb) / 2, (zbar + zb) / 2 - 0.03, 0.30, M["cifra_schermo"])
    scritta(nome + " stato", "pista libera", (ya + ysep) / 2, (zbar + zb) / 2, 0.038, M["cifra_schermo"])
    scritta(nome + " scritta", "tocca il tablet per giocare", ya + 0.27, (za + zbar) / 2, 0.026, M["scritta_tablet"])


for k, (yc, w, ritorno) in enumerate([d for d in DIVISORI if d[2]]):
    a, b = 2 * k + 1, 2 * k + 2
    _schermo(f"Schermo punti pista {a}", yc + (LT + LW) / 2, LW, numero=a)
    _schermo(f"Televisore piste {a}-{b}", yc, LT, tv=True)
    _schermo(f"Schermo punti pista {b}", yc - (LT + LW) / 2, LW, numero=b)

# ---------------------------------------------------------------- faretti sul soffitto (righe come la foto)
fari, luci_f = bmesh.new(), bmesh.new()
for k, (yc, w, ritorno) in enumerate(DIVISORI + [(Y_SX + 0.6, 0, 0), (Y_DX - 0.6, 0, 0)]):
    x = XA - 1.0
    while x < XH - 0.8:
        # faretto come la foto: scatola nera rettangolare appesa al binario, con la faccia sotto appena accesa
        # (prima erano coni con un dischetto molto acceso: sembravano file di lampadine)
        bm_scatola(x - 0.012, x + 0.012, yc - 0.012, yc + 0.012, H - 0.07, H - 0.03, bm=fari)
        bm_scatola(x - 0.08, x + 0.08, yc - 0.055, yc + 0.055, H - 0.16, H - 0.07, bm=fari)
        luci_f.faces.new([luci_f.verts.new(p) for p in ((x - 0.065, yc - 0.042, H - 0.161), (x - 0.065, yc + 0.042, H - 0.161),
                                                        (x + 0.065, yc + 0.042, H - 0.161), (x + 0.065, yc - 0.042, H - 0.161))])
        x += 2.2
    bm_scatola(XA - 1.2, XH - 0.6, yc - 0.015, yc + 0.015, H - 0.03, H, bm=fari)  # binario
oggetto("Faretti", fari, [M["faretto"]], C_LUCI)
oggetto("Faretti accesi", luci_f, [M["luce_faretto"]], C_LUCI)


# ---------------------------------------------------------------- luci di Blender (per vedere la sala come la foto)
def luce(nome, tipo, pos, colore, potenza, dim=(1, 1), rot=(0, 0, 0), angolo=None):
    ld = bpy.data.lights.new(nome, tipo)
    ld.color = colore
    ld.energy = potenza
    if tipo == "AREA":
        ld.shape = "RECTANGLE"
        ld.size, ld.size_y = dim
    if tipo == "SPOT" and angolo:
        ld.spot_size = angolo
        ld.spot_blend = 0.6
    ob = bpy.data.objects.new(nome, ld)
    ob.location = pos
    ob.rotation_euler = rot
    C_LUCI.objects.link(ob)
    return ob


# sonde dei riflessi e della luce rimbalzata dentro la sala (senza, EEVEE prende il grigio del mondo e i divanetti
# vengono chiari ai lati); la sonda VOLUME va calcolata (Proprietà della sonda → Bake) se si cambia la sala
for nome, tipo, pos, scala in (("Sonda riflessi divanetti", "SPHERE", ((X0 + XA) / 2, 0, 1.4), (3.0, 3.0, 3.0)),
                               ("Sonda riflessi piste", "SPHERE", ((XA + XH) / 2, 0, 1.4), (12.0, 12.0, 12.0)),
                               ("Sonda luce sala", "VOLUME", ((X0 + XFONDO) / 2, 0, H / 2), ((XFONDO - X0) / 2, LATO, H / 2))):
    pr = bpy.data.lightprobes.new(nome, tipo)
    ob = bpy.data.objects.new(nome, pr)
    ob.location = pos
    if tipo == "SPHERE":
        try:
            pr.influence_distance = scala[0]
        except Exception:
            pass
    else:
        ob.scale = scala
        try:
            pr.resolution_x, pr.resolution_y, pr.resolution_z = 24, 12, 4
        except Exception:
            pass
    C_LUCI.objects.link(ob)

LUNGO = XH - XA
# Luci tarate sulla foto coi numeri: resa piccola dalla telecamera della foto e colore medio di sei zone (soffitto,
# pista lontana e vicina, rincorsa, muro, divano) messo accanto a quello delle stesse zone della foto.
# Nella foto: soffitto rosa, piste chiare rosa-lilla, rincorsa lilla, muri quasi neri, divani blu pieno.
luce("Luce rosa sul soffitto", "AREA", ((X0 + XH) / 2, 0, H - 0.35), (1.0, 0.10, 0.35), P_SOFFITTO, (XH - X0, 2 * LATO),
     rot=(math.pi, 0, 0))
luce("Luce viola sulla rincorsa", "AREA", ((XA + XF) / 2, 0, H - 0.12), (0.25, 0.30, 1.0), P_RINCORSA, (XF - XA, 2 * LATO))
# nella foto le piste vicino alla linea di fallo sono le più chiare, rosa-lilla: una luce lilla sui primi 7 metri
luce("Luce lilla piste vicine", "AREA", (XF + 3.5, 0, H - 0.12), (0.70, 0.55, 1.0), P_LILLA, (7.0, 2 * Y_SX))
luce("Luce blu dei divanetti", "AREA", ((X0 + XA) / 2, 0, H - 0.12), (0.05, 0.15, 1.0), P_DIVANETTI, (XA - X0, 2 * LATO))
# la luce dei neon: una striscia lunga accanto a ogni tubo, girata verso la sua pista
for i, yc in enumerate(PISTE):
    for lato in (1, -1):
        y = yc + lato * (L_PISTA / 2 + CANALINA + 0.03 - R_TUBO - 0.012)
        luce(f"Luce neon pista {i + 1} {'sx' if lato > 0 else 'dx'}", "AREA", ((X_TUBO0 + X_TUBO1) / 2, y, Z_TUBO),
             NEON_BLU if (i, lato) == NEON_BLU_DOVE else NEON_CALDO, P_NEON, (X_TUBO1 - X_TUBO0, 0.03),
             rot=(math.radians(-lato * 40), 0, 0)).data.specular_factor = 0.4  # meno riga bianca riflessa sulla pista
for i, yc in enumerate(PISTE):
    luce(f"Luce pista {i + 1}", "AREA", ((XF + XH) / 2, yc, H - 0.15), (1.0, 0.45, 0.85), P_PISTA, (PISTA, 0.5))
    luce(f"Luce birilli {i + 1}", "SPOT", (XH - 0.45, yc, Z_MASC - 0.03), (1.0, 0.97, 0.92), P_BIRILLI,
         rot=(0, math.radians(-40), 0), angolo=math.radians(70))

# le luci delle piste e dei neon non toccano muri e divani (collegamento delle luci di Blender): nella foto i muri
# restano bui e i divani blu, mentre qui la luce delle piste li schiariva tutti
buio = bpy.data.collections.get("Bowling muri al buio") or bpy.data.collections.new("Bowling muri al buio")
for o in list(buio.objects):
    buio.objects.unlink(o)
for o in list(C_STRUTTURA.objects) + list(C_DIVANETTI.objects):
    if o.name.startswith(("Muro sinistro", "Muro destro", "Muro d'ingresso", "Rifiniture boiserie", "Rifiniture zoccolo",
                          "Rifiniture battisedia", "Pannello boiserie", "Divano")):
        buio.objects.link(o)
for co in buio.collection_objects:
    co.light_linking.link_state = "EXCLUDE"
for o in C_LUCI.objects:
    if o.type == "LIGHT" and o.name.startswith(("Luce pista", "Luce neon", "Luce viola", "Luce lilla")):
        o.light_linking.receiver_collection = buio
    # le luci di servizio (che nella sala non si vedono) non si riflettono: sul pavimento lucido facevano strisce
    # bianche. I riflessi restano quelli delle cose vere: birilli, muro LED, neon, schermi, faretti
    if o.type == "LIGHT" and o.name.startswith(("Luce pista", "Luce viola", "Luce lilla", "Luce rosa")):
        o.data.specular_factor = 0.0


# ---------------------------------------------------------------- come si vede: bagliore dei LED, colori, luce cotta
def bagliore():
    """Alone attorno alle luci forti (muro LED, strisce, schermi), nel compositore: si vede anche nella vista 3D."""
    sc = bpy.context.scene
    g = bpy.data.node_groups.get("Bagliore bowling") or bpy.data.node_groups.new("Bagliore bowling", "CompositorNodeTree")
    g.nodes.clear()
    if not g.interface.items_tree:
        g.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = g.nodes.new("CompositorNodeRLayers")
    gl = g.nodes.new("CompositorNodeGlare")
    out = g.nodes.new("NodeGroupOutput")
    gl.location, out.location = (300, 0), (600, 0)
    for nome, v in (("Type", "Bloom"), ("Threshold", 1.2), ("Strength", 0.55), ("Size", 0.45), ("Saturation", 1.0)):
        try:
            gl.inputs[nome].default_value = v
        except Exception as e:
            print("bagliore:", nome, e)
    g.links.new(rl.outputs["Image"], gl.inputs["Image"])
    g.links.new(gl.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = g
    try:
        sc.view_settings.look = "AgX - Punchy"  # più contrasto e colori più pieni
    except Exception as e:
        print("colori:", e)


def cuoci_luce():
    """Cuoce la sonda «Sonda luce sala»: senza, EEVEE mette nella sala il grigio del mondo e la schiarisce tutta."""
    ob = bpy.data.objects["Sonda luce sala"]
    vl = bpy.context.view_layer
    for o in vl.objects:
        o.select_set(False)
    ob.select_set(True)
    vl.objects.active = ob
    win = bpy.context.window_manager.windows[0]
    area = next(a for a in win.screen.areas if a.type == "VIEW_3D")
    reg = next(r for r in area.regions if r.type == "WINDOW")
    with bpy.context.temp_override(window=win, area=area, region=reg, active_object=ob, selected_objects=[ob], object=ob):
        print("luce cotta:", bpy.ops.object.lightprobe_cache_bake("EXEC_DEFAULT", subset="ACTIVE"))
    ob.select_set(False)


try:
    bagliore()
    cuoci_luce()
except Exception as e:
    print("bagliore o luce cotta non riusciti:", e)

print("sala bowling:", len(SALA.all_objects), "oggetti; linea di fallo x", round(XF, 2), "birillo di testa x", round(XH, 2),
      "fondo x", round(XFONDO, 2), "muri y ±", round(LATO, 2))

# la telecamera nel punto della foto del proprietario (misurato con la prospettiva: punto di fuga, larghezza delle
# piste ai birilli e alla linea di fallo, diametro delle palle), al centro della coppia di piste 5-6
cam = bpy.data.objects.get("Camera bowling")
if cam:
    cam.location = (XF - 10.3, DIVISORI[4][0], 1.66)
    cam.rotation_euler = (math.radians(86.8), 0, math.radians(-90))
    cam.data.lens = 52
    cam.data.sensor_width = 36
    cam.data.clip_start = 0.05


# ---------------------------------------------------------------- esportazione per la Lobby 3D
def esporta(percorso=None):
    """Scrive public/lobby3d/models/bowling.glb per la Lobby 3D (public/lobby3d/sala-bowling.js). Si chiama a mano
    dopo aver rifatto la sala: esporta(). Dentro:
    - i pezzi fermi uniti per materiale («bw_» più il nome del materiale), nelle coordinate del mondo (in three: x,
      z di Blender in alto, -y);
    - gli schermi, uno per pezzo con la sua mappa da 0 a 1 («schermo_punti_N», «schermo_tablet_N», «schermo_tv_N»):
      quello che c'è scritto lo disegna il gioco;
    - un birillo («birillo») e una palla («palla») all'origine, che il gioco ripete.
    Fuori: muri, pavimenti, soffitto e boiserie (li fa il codice della Lobby come nelle altre sale), scritte, muro
    LED (lo disegna il gioco), birilli e palle al loro posto, luci. I divani senza la suddivisione (leggeri)."""
    import os
    percorso = percorso or os.path.normpath(os.path.join(os.path.dirname(bpy.data.filepath), "..", "public", "lobby3d",
                                                         "models", "bowling.glb"))
    scena = bpy.context.scene
    spenti = []
    # (sempre su una copia dell'elenco: scorrere SALA.all_objects mentre si creano mesh fa chiudere Blender)
    for o in list(SALA.all_objects):  # i divani senza la suddivisione
        for md in o.modifiers:
            if md.type == "SUBSURF" and md.show_viewport:
                md.show_viewport = False
                spenti.append(md)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    mucchi = {}  # materiale -> bmesh coi pezzi uniti
    da_soli = []  # (nome nel file, mesh nel mondo)

    def schermo(n):
        if n.startswith("Schermo punti pista") and n.endswith(" schermo"):
            return "schermo_punti_" + n.split()[3]
        if n.startswith("Schermino pista") and n.endswith(" vetro"):
            return "schermo_tablet_" + n.split()[2]
        if n.startswith("Televisore piste") and n.endswith(" vetro"):
            return "schermo_tv_" + n.split()[2].split("-")[0]
        return None

    def prende(o):
        n = o.name
        gruppi = {c.name for c in o.users_collection}
        if gruppi & {"Bowling soffitto", "Bowling birilli"}:
            return False
        if "Bowling struttura" in gruppi:
            return n.startswith(("Cornice porta", "Imbotte porta"))
        if o.hide_render or n.startswith(("Palla ", "Buchi palla", "Muro LED", "Taglio")) or "(fisica)" in n:
            return False
        return not n.endswith((" numero (fondo)", " campo", " barra"))

    for o in list(SALA.all_objects):
        if o.type != "MESH":
            continue
        da_solo = schermo(o.name)
        if not da_solo and not prende(o):
            continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_world)
        if da_solo:
            da_soli.append((da_solo, me))
            continue
        nomi = [m.name if m else "senza" for m in me.materials] or ["senza"]
        for i in sorted({p.material_index for p in me.polygons}):
            bm = bmesh.new()
            bm.from_mesh(me)
            via = [f for f in bm.faces if f.material_index != i]
            if via:
                bmesh.ops.delete(bm, geom=via, context="FACES")
            for f in bm.faces:
                f.material_index = 0
            tmp = bpy.data.meshes.new("tmp")
            bm.to_mesh(tmp)
            bm.free()
            mucchi.setdefault(nomi[min(i, len(nomi) - 1)], bmesh.new()).from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
        bpy.data.meshes.remove(me)
    for md in spenti:
        md.show_viewport = True

    gruppo = bpy.data.collections.new("Esporta bowling")
    scena.collection.children.link(gruppo)
    oggetti, triangoli = [], {}

    def metti(nome, me, mat):
        if mat and not me.materials:
            me.materials.append(mat)
        me.calc_loop_triangles()
        triangoli[nome] = len(me.loop_triangles)
        ob = bpy.data.objects.new(nome, me)
        gruppo.objects.link(ob)
        oggetti.append(ob)

    for nome, bm in mucchi.items():
        me = bpy.data.meshes.new("bw_" + nome)
        bm.to_mesh(me)
        bm.free()
        metti("bw_" + nome, me, bpy.data.materials.get(nome))
    for nome, me in da_soli:
        me.materials.clear()
        metti(nome, me, M["tv_spenta"])
    # birillo leggero (16 spicchi invece di 32) e palla leggera, all'origine: il gioco li ripete
    metti("birillo", mesh_birillo(16, "birillo leggero"), None)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=R_PALLA)
    for f in bm.faces:
        f.smooth = True
    me = bpy.data.meshes.new("palla leggera")
    bm.to_mesh(me)
    bm.free()
    metti("palla", me, materiale("bowling_palla", (0.8, 0.8, 0.8), ruvido=0.15))

    vl = bpy.context.view_layer
    for o in vl.objects:
        o.select_set(False)
    for o in oggetti:
        o.select_set(True)
    vl.objects.active = oggetti[0]
    opzioni = dict(filepath=percorso, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
                   export_animations=False, export_cameras=False, export_lights=False, export_texcoords=True,
                   export_normals=True, export_tangents=False, export_materials="EXPORT", export_vertex_color="NONE")
    finestre = bpy.context.window_manager.windows
    if len(finestre):  # nel Blender aperto
        win = finestre[0]
        area = next(a for a in win.screen.areas if a.type == "VIEW_3D")
        reg = next(r for r in area.regions if r.type == "WINDOW")
        with bpy.context.temp_override(window=win, area=area, region=reg, active_object=oggetti[0], selected_objects=oggetti):
            bpy.ops.export_scene.gltf(**opzioni)
    else:  # in sottofondo (blender -b, blender/bowling_esporta.py)
        bpy.ops.export_scene.gltf(**opzioni)
    for o in oggetti:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.meshes.remove(me)
    bpy.data.collections.remove(gruppo)
    print("esportato", percorso, round(os.path.getsize(percorso) / 1024), "KB;", sum(triangoli.values()), "triangoli")
    for nome, n in sorted(triangoli.items(), key=lambda t: -t[1])[:12]:
        print("  ", nome, n)
