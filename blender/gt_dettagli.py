# Binotto GT, i particolari della GT (docs/binotto-gt.md, «GT più bella»): parte dal modello approvato e ci aggiunge
# proiettori e vetro dei fari, stop a LED, terza luce, griglie, pinze e dischi che si scaldano, scritte sulle gomme, pilota,
# ganci di traino. Riferimento: la 911 GT3 R del GT World Challenge (foto mandate dal proprietario: quattro blocchi
# luminosi per faro, linea rossa sottile dietro, vasca nera sul cofano, prese e alette, cerchi neri, ala appesa da sopra). La forma della carrozzeria non cambia. Si rilancia sempre dal modello di partenza (senza Draco):
#   python blender/gt_dettagli.py <gt di partenza.glb> <uscita.glb>
# In Blender il davanti guarda -Y e la sinistra dell'auto è +X.
import math, sys
import bpy, bmesh
from mathutils import Matrix, Vector

ENTRA, ESCE = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENTRA)
O = bpy.data.objects
scena = bpy.context.scene
grafo = bpy.context.evaluated_depsgraph_get()

NERO, SCURO = (0.006, 0.006, 0.007), (0.02, 0.02, 0.022)
ACCIAIO, ROSSO, GIALLO = (0.45, 0.44, 0.42), (0.7, 0.02, 0.02), (0.85, 0.55, 0.02)
BIANCO, RETE = (0.8, 0.8, 0.79), (0.07, 0.07, 0.075)


def raggio(da, verso):
    ok, punto, normale, _, o, _ = scena.ray_cast(grafo, Vector(da), Vector(verso))
    return (punto, normale, o) if ok else None


def materiale(nome, colore=(1, 1, 1), brilla=None, opaco=1, ruvido=0.5, tinte=False):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    if brilla:
        b.inputs['Emission Color'].default_value = (*brilla, 1)
        b.inputs['Emission Strength'].default_value = 1
    if tinte:  # i colori stanno nella forma: senza questo nodo non finiscono nel file
        t = m.node_tree.nodes.new('ShaderNodeVertexColor')
        t.layer_name = 'Color'
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if opaco < 1:
        b.inputs['Alpha'].default_value = opaco
        m.surface_render_method = 'BLENDED'
    return m


class Pezzo:
    """una forma sola fatta di tanti pezzetti colorati"""

    def __init__(self):
        self.b = bmesh.new()
        self.c = self.b.loops.layers.color.new('Color')

    def tinge(self, facce, colore, liscio=False):
        for f in facce:
            f.smooth = liscio
            for l in f.loops:
                l[self.c] = (*colore, 1)

    def scatola(self, m, lati, colore, smusso=0.0):
        r = bmesh.ops.create_cube(self.b, size=1, matrix=m @ Matrix.Diagonal((*lati, 1)))
        facce = {f for v in r['verts'] for f in v.link_faces}
        if smusso:
            spigoli = list({e for v in r['verts'] for e in v.link_edges})
            n = bmesh.ops.bevel(self.b, geom=spigoli, offset=smusso, segments=2, affect='EDGES', clamp_overlap=True)
            facce = {f for f in facce if f.is_valid} | set(n['faces']) | {f for v in n['verts'] for f in v.link_faces}
        self.tinge(facce, colore)

    def cilindro(self, m, r1, r2, alto, colore, lati=20, liscio=True):
        r = bmesh.ops.create_cone(
            self.b, cap_ends=True, segments=lati, radius1=r1, radius2=r2, depth=alto, matrix=m
        )
        facce = {f for v in r['verts'] for f in v.link_faces}
        self.tinge(facce, colore, liscio)
        for f in facce:
            if len(f.verts) > 4:
                f.smooth = False

    def palla(self, m, colore, u=20, v=12, tieni=None):
        r = bmesh.ops.create_uvsphere(self.b, u_segments=u, v_segments=v, radius=1, matrix=m)
        facce = {f for q in r['verts'] for f in q.link_faces}
        if tieni:
            inv = m.inverted()
            via = [f for f in facce if not tieni(inv @ f.calc_center_median())]
            facce -= set(via)
            bmesh.ops.delete(self.b, geom=via, context='FACES')
        self.tinge(facce, colore, True)

    def anello(self, m, grande, piccolo, colore, giri=20, lati=8, da=0, a=2 * math.pi):
        chiuso = a - da > 6.28
        righe = []
        for i in range(giri + (0 if chiuso else 1)):
            t = da + (a - da) * i / giri
            righe.append(
                [
                    self.b.verts.new(
                        m
                        @ Vector(
                            (
                                (grande + piccolo * math.cos(k)) * math.cos(t),
                                (grande + piccolo * math.cos(k)) * math.sin(t),
                                piccolo * math.sin(k),
                            )
                        )
                    )
                    for k in (2 * math.pi * j / lati for j in range(lati))
                ]
            )
        facce = []
        for i in range(giri):
            p, q = righe[i], righe[(i + 1) % len(righe)]
            for j in range(lati):
                facce.append(self.b.faces.new((p[j], q[j], q[(j + 1) % lati], p[(j + 1) % lati])))
        self.tinge(facce, colore, True)

    def quadro(self, punti, colore):
        self.tinge([self.b.faces.new([self.b.verts.new(p) for p in punti])], colore)

    def oggetto(self, nome, mat, dove=(0, 0, 0), normali=True):
        if normali:
            bmesh.ops.recalc_face_normals(self.b, faces=self.b.faces)
        d = bpy.data.meshes.new(nome)
        self.b.to_mesh(d)
        self.b.free()
        d.color_attributes.active_color_index = d.color_attributes.render_color_index = 0
        d.materials.append(mat)
        o = bpy.data.objects.new(nome, d)
        o.location = dove
        scena.collection.objects.link(o)
        return o


def verso(punto, asse, su=(0, 0, 1)):
    """matrice con la z locale lungo `asse`"""
    z = Vector(asse).normalized()
    x = Vector(su).cross(z)
    x = x.normalized() if x.length > 1e-4 else Vector((1, 0, 0))
    y = z.cross(x)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = Vector(punto)
    return m


def unisci(a, b):
    """b entra in a (stesso materiale: nessun disegno in più)"""
    b.data.materials.clear()
    b.data.materials.append(a.data.materials[0])
    bpy.ops.object.select_all(action='DESELECT')
    a.select_set(True)
    b.select_set(True)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.join()


def togli(nome, dentro):
    """via i pezzetti staccati di `nome` che stanno tutti dentro la scatola (minimo, massimo), con x senza segno"""
    b = bmesh.new()
    b.from_mesh(O[nome].data)
    chi = {}
    for v in b.verts:
        chi.setdefault(tuple(round(c, 4) for c in v.co), []).append(v)
    visti, via = set(), []
    for v in b.verts:
        if v in visti:
            continue
        pila, gruppo = [v], []
        visti.add(v)
        while pila:
            q = pila.pop()
            gruppo.append(q)
            vicini = [e.other_vert(q) for e in q.link_edges] + chi[tuple(round(c, 4) for c in q.co)]
            for w in vicini:
                if w not in visti:
                    visti.add(w)
                    pila.append(w)
        if all(dentro[0][i] <= (abs(q.co.x) if i == 0 else q.co[i]) <= dentro[1][i] for q in gruppo for i in range(3)):
            via += gruppo
    bmesh.ops.delete(b, geom=via, context='VERTS')
    b.to_mesh(O[nome].data)
    b.free()
    return len(via)


for nome, da, a in (
    ('parti', (0.53, 1.78, 0.68), (0.56, 2.2, 1.08)),  # sostegni dell'ala
    ('parti', (0.12, -1.29, 0.74), (0.44, -1.02, 0.82)),  # sfoghi piccoli sul cofano
    ('parti', (0.66, -1.43, 0.74), (0.9, -0.98, 0.8)),  # tagli sui parafanghi
    ('parti', (0.42, 1.74, 0.59), (0.85, 2.15, 0.71)),  # fondo nero dei fanali
    ('parti', (0.0, 2.03, 0.59), (0.47, 2.21, 0.7)),  # targa nera tra i fanali
    ('parti', (0.72, -2.0, 0.26), (0.98, -1.71, 0.35)),  # aletta davanti
    ('parti', (0.84, 0.71, 0.51), (0.97, 0.9, 0.75)),  # presa piccola
    ('scritte', (0.0, 2.12, 0.6), (0.35, 2.21, 0.67)),  # scritta sulla targa
):
    print('tolti', nome, togli(nome, (da, a)))
bpy.context.view_layer.update()
grafo = bpy.context.evaluated_depsgraph_get()
parti = Pezzo()  # tutto quello che è nero, acciaio o rosso e sta fermo

# --- fari: quattro proiettori per parte dentro l'anello, e il vetro sopra
proiettori, vetro, diurne = Pezzo(), Pezzo(), Pezzo()
for lato in (1, -1):
    centro = Vector((0.678 * lato, -1.773, 0.65))
    n = Vector((0.234 * lato, -0.481, 0.845)).normalized()
    u = Vector((0.959 * lato, -0.028, -0.282))
    v = n.cross(u).normalized()
    u = v.cross(n).normalized()
    # quattro blocchi a LED, due per riga: due elementi luminosi ognuno e un filo per le luci di giorno
    piano_faro = max(
        (h[0] - centro).dot(n)
        for a in (-1, 1)
        for b in (-1, 1)
        if (h := raggio(centro + u * 0.046 * a + v * 0.05 * b + n * 0.3, -n))
    )
    for a in (-1, 1):
        for b in (-1, 1):
            m = Matrix((u, v, n)).transposed().to_4x4()
            m.translation = centro + u * 0.05 * a + v * 0.06 * b + n * (piano_faro + 0.004)
            parti.scatola(m, (0.092, 0.084, 0.02), NERO, 0.006)
            for k in (-1, 1):
                proiettori.scatola(m @ Matrix.Translation((0.0205 * k, 0.005, 0.011)), (0.037, 0.048, 0.008), BIANCO, 0.003)
            diurne.scatola(m @ Matrix.Translation((0, -0.031, 0.0105)), (0.078, 0.008, 0.006), BIANCO)
    giro = Matrix((u, v, n)).transposed().to_4x4()
    giro.translation = centro + n * (piano_faro - 0.024)
    parti.palla(giro @ Matrix.Diagonal((0.122, 0.205, 0.026, 1)), NERO, 32, 16, lambda c: c.z > 0.05)
    giro.translation = centro - n * 0.006
    vetro.palla(giro @ Matrix.Diagonal((0.127, 0.212, 0.05, 1)), BIANCO, 32, 16, lambda c: c.z > 0.12)

# --- fari di prima: al posto dell'anello e della barra restano i fili delle luci di giorno
vecchi = O['fari']
nuovi = diurne.oggetto('fari_nuovi', vecchi.data.materials[0])
bpy.data.objects.remove(vecchi)
nuovi.name = nuovi.data.name = 'fari'

# --- dietro: una linea rossa sottile da lato a lato dentro una fascia nera; in frenata si accendono anche i due tratti sotto,
# verso le punte, e il fanale a LED nel paraurti
vecchio = O['stop']
bpy.data.objects.remove(vecchio)
for m in [m for m in bpy.data.materials if m.name.startswith('stop')]:
    bpy.data.materials.remove(m)
bpy.context.view_layer.update()
grafo = bpy.context.evaluated_depsgraph_get()
linea_luce, led = Pezzo(), Pezzo()
LUCE = 0.668


def dietro(x, z, sporge):
    # in mezzo, tra cofano e paraurti, la carrozzeria è aperta: lì si tira dritto dal paraurti in su
    h = raggio((x, 5, z), (0, -1, 0))
    sotto = raggio((x, 5, 0.6), (0, -1, 0))
    if not h or not sotto:
        return None
    y = sotto[0].y - max(0, z - 0.6) * 0.45
    return h[0] + h[1] * sporge if h[0].y > y - 0.006 and abs(h[1].y) > 0.25 else Vector((x, y + sporge, z))


def nastro(p, x0, x1, z0, z1, sporge, colore, passi, spesso=0.006):
    """una striscia che segue la carrozzeria vista da dietro, coi bordi"""
    for i in range(passi):
        a, b = x0 + (x1 - x0) * i / passi, x0 + (x1 - x0) * (i + 1) / passi
        q = [dietro(a, z0, sporge), dietro(b, z0, sporge), dietro(b, z1, sporge), dietro(a, z1, sporge)]
        if None in q:
            continue
        p.quadro(q, colore)
        giu = Vector((0, -spesso, 0))
        p.quadro((q[0], q[1], q[1] + giu, q[0] + giu), colore)
        p.quadro((q[3], q[2], q[2] + giu, q[3] + giu), colore)


for i in range(40):
    # la fascia nera: alta in mezzo ai fanali, a punta verso i fianchi
    a, b = (-0.86 + 1.72 * k / 40 for k in (i, i + 1))
    q = []
    for x, su in ((a, -1), (b, -1), (b, 1), (a, 1)):
        t = max(0, (abs(x) - 0.6) / 0.26)
        q.append(dietro(x, LUCE + (0.034 - 0.017 * min(1, t * 3) if su > 0 else -0.034 * (1 - t) - 0.006), 0.004))
    if None not in q:
        parti.quadro(q, NERO)
nastro(linea_luce, -0.83, 0.83, LUCE + 0.001, LUCE + 0.012, 0.0085, ROSSO, 48)
for lato in (1, -1):
    for k in range(5):
        x = 0.5 + k * 0.045
        nastro(led, x * lato, (x + 0.04) * lato, LUCE - 0.023 + 0.0015 * k, LUCE - 0.007, 0.0075, ROSSO, 3)
h = raggio((0, 5, 0.385), (0, -1, 0))
m = verso(h[0], h[1])
parti.scatola(m, (0.115, 0.082, 0.03), NERO, 0.006)
for i in range(4):
    for j in range(3):
        led.scatola(
            m @ Matrix.Translation(((i - 1.5) * 0.025, (j - 1) * 0.023, 0.017)), (0.02, 0.018, 0.006), ROSSO, 0.002
        )
posizione = linea_luce.oggetto('posizione', materiale('posizione', (0.25, 0.01, 0.01), (1, 0.02, 0.02)))

# --- ala appesa da sopra: due colli di cigno che salgono dal cofano, girano davanti all'ala e la prendono da sopra
for lato in (1, -1):
    x = 0.5 * lato
    sotto = raggio((x, 1.86, 1.02), (0, 0, -1))[0].z
    sopra = raggio((x, 2.12, 3), (0, 0, -1))[0].z
    linea = [
        (1.87, sotto - 0.02, 0.13),
        (1.845, sotto + 0.08, 0.09),
        (1.8, sotto + 0.2, 0.07),
        (1.79, sopra - 0.05, 0.075),
        (1.83, sopra + 0.015, 0.055),
        (1.89, sopra + 0.045, 0.045),
        (1.98, sopra + 0.05, 0.04),
        (2.06, sopra + 0.03, 0.045),
        (2.12, sopra - 0.004, 0.07),
    ]
    bordi = []
    for i, (y, z, largo) in enumerate(linea):
        a, b = linea[max(0, i - 1)], linea[min(len(linea) - 1, i + 1)]
        t = Vector((0, b[0] - a[0], b[1] - a[1])).normalized()
        n = Vector((0, -t.z, t.y))
        if i == 0:
            n = Vector((0, -1, 0))
        c = Vector((x, y, z))
        bordi.append([c + n * largo / 2 * s + Vector((q, 0, 0)) for s, q in ((1, 0.007), (1, -0.007), (-1, -0.007), (-1, 0.007))])
    for p, q in zip(bordi, bordi[1:]):
        for j in range(4):
            parti.quadro((p[j], q[j], q[(j + 1) % 4], p[(j + 1) % 4]), SCURO)
    parti.quadro(bordi[-1], SCURO)
    parti.scatola(Matrix.Translation((x, 2.13, sopra + 0.004)) @ Matrix.Rotation(0.25, 4, 'X'), (0.07, 0.13, 0.012), SCURO, 0.003)
    parti.scatola(Matrix.Translation((x, 1.87, sotto + 0.004)) @ Matrix.Rotation(-0.25, 4, 'X'), (0.06, 0.26, 0.016), SCURO, 0.003)

# --- cofano: la vasca nera davanti al parabrezza, col labbro intorno, due gobbe e la costola in mezzo
numero = O['scritte'].data
for v in numero.vertices:  # il numero sul cofano va più avanti, dove il cofano è libero
    if abs(v.co.x) < 0.14 and -1.7 < v.co.y < -1.35:
        y = v.co.y - 0.2
        v.co = raggio((v.co.x, y, 3), (0, 0, -1))[0] + Vector((0, 0, 0.003))


def vasca(s, t):
    """s da -1 a 1 di lato, t da 0 (davanti) a 1 (parabrezza)"""
    largo = 0.29 + 0.15 * t**0.8
    x = s * largo
    y0 = -1.5 + 0.1 * abs(s) ** 3
    y1 = -0.985 + 0.14 * (x / 0.44) ** 2
    y = y0 + (y1 - y0) * t
    h = raggio((x, y, 3), (0, 0, -1))
    gobba = 0.03 * math.sin(math.pi * min(1, abs(s) * 1.05)) ** 2 * math.sin(math.pi * min(1, t * 0.62 + 0.38)) + (
        0.016 * max(0, 1 - (s / 0.09) ** 2)
    )
    return h[0] + Vector((0, 0, 0.004 + gobba * min(1, t * 4)))


righe = [[parti.b.verts.new(vasca(-1 + 2 * i / 28, j / 16)) for i in range(29)] for j in range(17)]
parti.tinge(
    [parti.b.faces.new((p[i], p[i + 1], q[i + 1], q[i])) for p, q in zip(righe, righe[1:]) for i in range(28)], SCURO, True
)
giro_vasca = [vasca(-1, 1 - k / 12) for k in range(12)] + [vasca(-1 + 2 * k / 20, 0) for k in range(21)] + [vasca(1, k / 12) for k in range(1, 13)]
for a, b in zip(giro_vasca, giro_vasca[1:]):
    parti.scatola(verso((a + b) / 2 + Vector((0, 0, 0.003)), b - a), (0.012, 0.014, (b - a).length * 1.08), NERO)

# --- parafanghi: la cassetta con le lamelle rialzate
for lato in (1, -1):

    def parafango(s, t, su):
        h = raggio(((0.675 + 0.205 * s) * lato, -1.42 + 0.4 * t, 3), (0, 0, -1))
        return h[0] + Vector((0, 0, su))

    for i in range(6):
        for j in range(12):
            parti.quadro([parafango((i + a) / 6, (j + b) / 12, 0.003) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))], NERO)
    for k in range(5):
        t = k * 0.19
        for i in range(6):
            a, b = parafango(i / 6, t, 0.004), parafango((i + 1) / 6, t, 0.004)
            c, d = parafango((i + 1) / 6, t + 0.15, 0.022), parafango(i / 6, t + 0.15, 0.022)
            giu = Vector((0, 0.004, -0.006))
            parti.quadro((a, b, c, d), SCURO)
            parti.quadro((d, c, c + giu, d + giu), RETE)
            parti.quadro((a + giu, b + giu, c + giu, d + giu), SCURO)
    for s in (0, 1):
        for j in range(8):
            a, b = parafango(s, j / 8, 0.01), parafango(s, (j + 1) / 8, 0.01)
            parti.scatola(verso((a + b) / 2, b - a, (1, 0, 0)), (0.024, 0.006, (b - a).length * 1.05), SCURO)


# --- fianchi: la presa grande davanti alla ruota dietro e lo sfogo a lamelle dietro la ruota davanti
def fianco_auto(y, z, lato, sporge):
    h = raggio((3 * lato, y, z), (-lato, 0, 0))
    return h[0] + Vector((lato * sporge, 0, 0))


def bocca(lato, z0, z1, da, a, lamelle, inclina):
    """apertura nera sul fianco tra le quote z0 e z1; da(z) e a(z) sono i suoi bordi davanti e dietro"""

    def p(s, t, sporge):
        z = z0 + (z1 - z0) * t
        q = fianco_auto(da(z) + (a(z) - da(z)) * s, z, lato, sporge)
        # dove la carrozzeria ha già un buco si passa sopra, dritti da un bordo all'altro
        x0, x1 = (fianco_auto(y, z, lato, sporge).x * lato for y in (da(z), a(z)))
        q.x = lato * max(q.x * lato, x0 + (x1 - x0) * s)
        return q

    for i in range(14):
        for j in range(20):
            parti.quadro([p((i + q) / 14, (j + r) / 20, 0.008) for q, r in ((0, 0), (1, 0), (1, 1), (0, 1))], NERO)
    bordo = [p(k / 6, 0, 0.007) for k in range(6)] + [p(1, k / 10, 0.007) for k in range(10)]
    bordo += [p(1 - k / 6, 1, 0.007) for k in range(6)] + [p(0, 1 - k / 10, 0.007) for k in range(11)]
    for c, d in zip(bordo, bordo[1:]):
        parti.scatola(verso((c + d) / 2, d - c, (1, 0, 0)), (0.012, 0.012, (d - c).length * 1.1), SCURO)
    for k in range(lamelle):
        t = (k + 0.7) / (lamelle + 0.4)
        for i in range(5):
            c, d = p(i / 5, t, 0.006), p((i + 1) / 5, t, 0.006)
            e, f = p((i + 1) / 5, t - inclina, 0.024), p(i / 5, t - inclina, 0.024)
            parti.quadro((c, d, e, f), RETE)
            parti.quadro((f, e, e - Vector((0, 0, 0.007)), f - Vector((0, 0, 0.007))), SCURO)


ruota_d, ruota_p = O['ruota_AS'].location, O['ruota_PS'].location
for lato in (1, -1):
    bocca(
        lato,
        0.4,
        0.76,
        lambda z: 0.6 + 0.09 * (z - 0.4) / 0.36,
        lambda z: ruota_p.y - math.sqrt(0.415**2 - min(0.4, z - ruota_p.z) ** 2 if z - ruota_p.z < 0.4 else 0.012) - 0.005,
        0,
        0,
    )
    bocca(
        lato,
        0.3,
        0.63,
        lambda z: ruota_d.y + math.sqrt(0.4**2 - (z - ruota_d.z) ** 2) + 0.012,
        lambda z: -0.775,
        5,
        0.1,
    )

# --- davanti: i montanti della bocca diventano neri (una bocca sola da lato a lato) e due alette per angolo
for lato in (1, -1):
    def bocca_davanti(s, t, sporge):
        z = 0.135 + 0.215 * t
        dentro, fuori = 0.41, 0.665 + 0.045 * t
        y = [raggio((x * lato, -5, z), (0, 1, 0))[0].y for x in (dentro + (fuori - dentro) * s, fuori)]
        y0 = raggio((0.452 * lato, -5, z), (0, 1, 0))[0].y  # il montante tra le due bocche di prima
        q = max(0, (dentro + (fuori - dentro) * s - 0.452) / (fuori - 0.452))
        return Vector(((dentro + (fuori - dentro) * s) * lato, min(y[0], y0 + (y[1] - y0) * q) - sporge, z))

    for i in range(12):
        for j in range(8):
            parti.quadro([bocca_davanti((i + a) / 12, (j + b) / 8, 0.014) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))], NERO)
    for i in range(11):
        for j in range(8):
            for a, b in (((0, 0), (1, 1)), ((1, 0), (0, 1))):
                p, q = (bocca_davanti((i + k[0]) / 11, (j + k[1]) / 8, 0.0165) for k in (a, b))
                w = Vector((0, 0, 0.0018))
                parti.quadro((p - w, q - w, q + w, p + w), RETE)
    for z0, sale, lunga in ((0.27, 0.05, 0.3), (0.385, 0.045, 0.22)):
        bordo = []
        for k in range(9):
            t = k / 8
            y = -1.7 - lunga * (1 - t)
            z = z0 + sale * t
            h = raggio((3 * lato, y, z), (-lato, 0, 0))
            w = 0.012 + 0.05 * math.sin(math.pi * (0.15 + 0.6 * t))
            bordo.append((h[0] - Vector((lato * 0.01, 0, 0)), h[0] + Vector((lato * w, 0, 0.008))))
        for (a, b), (c, d) in zip(bordo, bordo[1:]):
            s = Vector((0, 0, 0.006))
            parti.quadro((a, b, d, c), SCURO)
            parti.quadro((a - s, b - s, d - s, c - s), SCURO)
            parti.quadro((b, d, d - s, b - s), SCURO)
        a, b = bordo[-1]
        parti.quadro((a, b, b + Vector((0, 0, 0.035)), a + Vector((0, 0, 0.035))), SCURO)

# --- pinne grandi dell'estrattore
for x in (0.2, 0.46, 0.7):
    for lato in (1, -1):
        parti.scatola(Matrix.Translation((x * lato, 2.06, 0.13)), (0.012, 0.56, 0.15), SCURO)

# --- griglie: una rete# --- griglie: una rete a rombi solo dove dietro c'è il vuoto
def griglia(x0, x1, z0, z1, y, davanti, passo=0.026, filo=0.0035):
    segno = -1 if davanti else 1

    def libero(p):
        h = raggio((p.x, segno * 5, p.z), (0, -segno, 0))
        return h and h[0].y * segno < y * segno - 0.012

    nx, nz = int((x1 - x0) / passo), int((z1 - z0) / passo)
    for i in range(nx):
        for j in range(nz):
            for a, b in (((0, 0), (1, 1)), ((1, 0), (0, 1))):
                p = Vector((x0 + (i + a[0]) * passo, y, z0 + (j + a[1]) * passo))
                q = Vector((x0 + (i + b[0]) * passo, y, z0 + (j + b[1]) * passo))
                if not (libero(p) and libero(q) and libero((p + q) / 2)):
                    continue
                t = (q - p).normalized()
                w = Vector((0, 1, 0)).cross(t) * filo
                f = Vector((0, segno * filo, 0))
                parti.quadro((p - w, q - w, q + f, p + f), RETE)
                parti.quadro((p + f, q + f, q + w, p + w), RETE)


griglia(-0.42, 0.42, 0.125, 0.36, -2.1, True)
for lato in (1, -1):
    griglia(min(0.48 * lato, 0.64 * lato), max(0.48 * lato, 0.64 * lato), 0.17, 0.34, -2.02, True)
griglia(-0.62, 0.62, 0.245, 0.35, 2.12, False)

# --- ganci di traino, perni del cofano, antenne
for x, y, z in ((-0.56, -2.13, 0.4), (0.6, 2.17, 0.36)):
    h = raggio((x, 5 * (1 if y > 0 else -1), z), (0, -1 if y > 0 else 1, 0))
    m = verso(h[0] + h[1] * 0.018, (1, 0, 0), (0, 0, 1))
    parti.anello(m, 0.026, 0.0065, ROSSO, 20, 8)
for x, y in ((0.4, -1.62), (-0.4, -1.62), (0.5, -1.12), (-0.5, -1.12)):
    h = raggio((x, y, 3), (0, 0, -1))
    parti.cilindro(verso(h[0], h[1]), 0.016, 0.014, 0.007, ACCIAIO, 16)
    parti.scatola(verso(h[0] + h[1] * 0.006, h[1]), (0.004, 0.026, 0.004), NERO)
for x, y, alto in ((0.0, 0.62, 0.2), (0.09, 0.5, 0.03)):
    h = raggio((x, y, 3), (0, 0, -1))
    parti.cilindro(Matrix.Translation(h[0] + Vector((0, 0, alto / 2))), 0.012, 0.004, alto, NERO, 12)

# --- ruote: scritte e fascia gialla sulle gomme, pinze ferme e dischi che si scaldano
bpy.ops.object.text_add()
testo = bpy.context.object
testo.data.body = 'BINOTTO GT'
testo.data.align_x = 'CENTER'
testo.data.resolution_u = 2
testo.data.space_character = 1.2
bpy.ops.object.convert(target='MESH')
lettere = testo.data
alto_t = max(v.co.y for v in lettere.vertices)

bpy.ops.object.text_add()
firma = bpy.context.object
firma.data.body = 'BINOTTOLAND'
firma.data.align_x = 'CENTER'
firma.data.resolution_u = 2
firma.data.space_character = 1.15
firma.data.offset = 0.03
bpy.ops.object.convert(target='MESH')
alto_f = max(v.co.y for v in firma.data.vertices)
for f in firma.data.polygons:
    q = [dietro(-c.x * 0.052 / alto_f, 0.557 + 0.052 * c.y / alto_f, 0.0025) for c in (firma.data.vertices[i].co for i in f.vertices)]
    parti.quadro(q, NERO)
bpy.data.objects.remove(firma)

pinze, caldi = {}, {}
for nome in ('ruota_AS', 'ruota_AD', 'ruota_PS', 'ruota_PD'):
    r = O[nome]
    fuori = 1 if r.location.x > 0 else -1

    def profondo(rag, t):
        ok, p, _, _ = r.ray_cast(
            Vector((fuori * 1, rag * math.cos(t), rag * math.sin(t))), Vector((-fuori, 0, 0))
        )
        return p.x * fuori if ok else -1

    # cerchi neri: tutto quello che è grigio diventa quasi nero, il dado resta rosso
    colori = r.data.color_attributes.active_color
    for q in colori.data:
        k = q.color
        if max(k[:3]) - min(k[:3]) < 0.08:
            q.color = (*(min(c, 0.35) * 0.35 for c in k[:3]), 1)

    fianco = max(profondo(0.29, t) for t in (0.1, 1.3, 2.6))
    disco = min(d for k in range(40) if (d := profondo(0.12, k * 0.157)) > -0.5)
    g = Pezzo()
    for mezzo in (0, math.pi):
        for f in lettere.polygons:
            punti = []
            for i in f.vertices:
                c = lettere.vertices[i].co
                rag = 0.272 + 0.034 * c.y / alto_t
                t = mezzo + math.pi / 2 - fuori * c.x * 0.034 / alto_t / 0.289
                x = max(profondo(rag, t), fianco - 0.03) + 0.0012
                punti.append((fuori * x, rag * math.cos(t), rag * math.sin(t)))
            g.quadro(punti, BIANCO)
        for k in range(24):
            t0, t1 = (mezzo - 0.55 + 1.1 * q / 24 for q in (k, k + 1))
            punti = []
            for rag, t in ((0.276, t0), (0.276, t1), (0.286, t1), (0.286, t0)):
                punti.append((fuori * (fianco + 0.0012), rag * math.cos(t), rag * math.sin(t)))
            g.quadro(punti, GIALLO)
    g.b.normal_update()
    for f in g.b.faces:
        if f.normal.x * fuori < 0:
            f.normal_flip()
    pezzo = g.oggetto(nome + '_segni', r.data.materials[0], r.location, False)
    dove = r.location.copy()
    unisci(r, pezzo)
    r.location = dove
    # la pinza abbraccia il disco dalla parte di dietro; davanti sterza con la ruota ma non gira
    p = Pezzo()
    tagli = []
    for k in range(13):
        t = -0.6 + k * 0.1
        stretto = 0.008 if k in (0, 12) else 0
        tagli.append(
            [
                p.b.verts.new((fuori * (disco + dx), q * math.cos(t), q * math.sin(t)))
                for dx, q in (
                    (-0.02, 0.106 + stretto),
                    (0.022, 0.106 + stretto),
                    (0.029, 0.113 + stretto),
                    (0.029, 0.154 - stretto),
                    (0.022, 0.161 - stretto),
                    (-0.02, 0.161 - stretto),
                )
            ]
        )
    p.tinge([p.b.faces.new((a[j], b[j], b[(j + 1) % 6], a[(j + 1) % 6])) for a, b in zip(tagli, tagli[1:]) for j in range(6)], GIALLO)
    p.tinge([p.b.faces.new(tagli[0]), p.b.faces.new(tagli[-1])], GIALLO)
    pinze[nome] = p.oggetto('pinza' + nome[5:], materiale('pinza', tinte=True) if not pinze else pinze['ruota_AS'].data.materials[0], dove)
    c = Pezzo()
    giri = 40
    for k in range(giri):
        t0, t1 = 2 * math.pi * k / giri, 2 * math.pi * (k + 1) / giri
        c.quadro(
            [
                (fuori * (disco + 0.0015), q * math.cos(t), q * math.sin(t))
                for q, t in ((0.085, t0), (0.085, t1), (0.152, t1), (0.152, t0))
            ],
            (0.05, 0.05, 0.05),
        )
    c.b.normal_update()
    for f in c.b.faces:
        if f.normal.x * fuori < 0:
            f.normal_flip()
    caldi[nome] = c.oggetto('disco' + nome[5:], materiale('disco', (0.05, 0.05, 0.05), (1, 0.12, 0.01)) if not caldi else caldi['ruota_AS'].data.materials[0], dove, False)
bpy.data.objects.remove(testo)

# --- chi guida: casco, tuta, braccia fino al volante
p = Pezzo()
testa = Matrix.Translation((0.33, 0.2, 0.97))
p.palla(testa @ Matrix.Diagonal((0.118, 0.142, 0.132, 1)), BIANCO, 28, 18)
p.palla(testa @ Matrix.Diagonal((0.121, 0.146, 0.135, 1)), NERO, 40, 26, lambda c: c.y < -0.35 and -0.28 < c.z < 0.32)
p.palla(testa @ Matrix.Diagonal((0.1205, 0.145, 0.1345, 1)), ROSSO, 40, 26, lambda c: abs(c.x) < 0.2 and c.z > 0.4)
p.cilindro(Matrix.Translation((0.33, 0.215, 0.85)), 0.075, 0.06, 0.08, NERO, 16)
p.palla(Matrix.Translation((0.33, 0.27, 0.68)) @ Matrix.Diagonal((0.225, 0.13, 0.19, 1)), SCURO, 20, 12)
for lato in (1, -1):
    p.scatola(Matrix.Translation((0.33 + 0.075 * lato, 0.15, 0.735)) @ Matrix.Rotation(0.35, 4, 'X'), (0.045, 0.02, 0.24), ROSSO, 0.004)
    spalla, gomito, mano = (
        Vector((0.33 + 0.2 * lato, 0.24, 0.76)),
        Vector((0.33 + 0.27 * lato, 0.07, 0.66)),
        Vector((0.33 + 0.145 * lato, -0.09, 0.77)),
    )
    for a, b, r1, r2 in ((spalla, gomito, 0.055, 0.045), (gomito, mano, 0.045, 0.034)):
        p.cilindro(verso((a + b) / 2, b - a, (0, 0.2, 1)), r1, r2, (b - a).length, SCURO, 14)
    p.palla(Matrix.Translation(gomito) @ Matrix.Scale(0.047, 4), SCURO, 12, 8)
    p.palla(Matrix.Translation(mano) @ Matrix.Diagonal((0.035, 0.04, 0.045, 1)), ROSSO, 12, 8)
p.oggetto('pilota', materiale('pilota', ruvido=0.4, tinte=True))

proiettori.oggetto('proiettori', materiale('proiettori', (0.8, 0.85, 0.9), (0.9, 0.95, 1)))
vetro.oggetto('vetro_fari', materiale('vetro_fari', (0.75, 0.8, 0.85), opaco=0.07, ruvido=0.05))
led.oggetto('stop', materiale('stop', (0.3, 0.01, 0.01), (1, 0.02, 0.02)))
unisci(O['parti'], parti.oggetto('parti_nuove', O['parti'].data.materials[0]))

for o in O:
    print(o.name, len(o.data.polygons))
bpy.ops.export_scene.gltf(
    filepath=ESCE, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False
)
