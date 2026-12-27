# Binotto GT, i particolari della GT (docs/binotto-gt.md, «GT più bella»): parte dal modello approvato e ci aggiunge
# proiettori e vetro dei fari, stop a LED, terza luce, griglie, pinze e dischi che si scaldano, scritte sulle gomme, pilota,
# ganci di traino. Riferimento: la 911 GT3 R del GT World Challenge (ala appesa da sopra, striscia luminosa dietro da lato a
# lato, sfoghi grandi sul cofano). La forma della carrozzeria non cambia. Si rilancia sempre dal modello di partenza (senza Draco):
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


def materiale(nome, colore=(1, 1, 1), brilla=None, opaco=1, ruvido=0.5):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    if brilla:
        b.inputs['Emission Color'].default_value = (*brilla, 1)
        b.inputs['Emission Strength'].default_value = 1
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


print('tolti', togli('parti', ((0.53, 1.78, 0.68), (0.56, 2.2, 1.08))), togli('parti', ((0.12, -1.29, 0.74), (0.44, -1.02, 0.82))))
bpy.context.view_layer.update()
grafo = bpy.context.evaluated_depsgraph_get()
parti = Pezzo()  # tutto quello che è nero, acciaio o rosso e sta fermo

# --- fari: quattro proiettori per parte dentro l'anello, e il vetro sopra
proiettori, vetro = Pezzo(), Pezzo()
for lato in (1, -1):
    centro = Vector((0.678 * lato, -1.773, 0.65))
    n = Vector((0.234 * lato, -0.481, 0.845)).normalized()
    u = Vector((0.959 * lato, -0.028, -0.282))
    v = n.cross(u).normalized()
    u = v.cross(n).normalized()
    for a in (-1, 1):
        for b in (-1, 1):
            p = centro + u * 0.043 * a + v * 0.075 * b
            h = raggio(p + n * 0.3, -n)
            q = h[0] if h else p
            m = verso(q + n * 0.004, n)
            parti.cilindro(m, 0.036, 0.032, 0.016, ACCIAIO, 24)
            parti.cilindro(verso(q + n * 0.009, n), 0.029, 0.029, 0.0125, NERO, 24)
            proiettori.palla(
                verso(q + n * 0.012, n) @ Matrix.Diagonal((0.024, 0.024, 0.011, 1)), BIANCO, 16, 8, lambda c: c.z > 0
            )
    giro = Matrix((u, v, n)).transposed().to_4x4()
    giro.translation = centro - n * 0.012
    vetro.palla(giro @ Matrix.Diagonal((0.127, 0.212, 0.05, 1)), BIANCO, 32, 16, lambda c: c.z > 0.12)

# --- dietro: i segmenti a LED dentro la cornice di oggi, che resta la luce di posizione
posizione = O['stop']
posizione.name = posizione.data.name = 'posizione'
posizione.data.materials.clear()
posizione.data.materials.append(materiale('posizione', (0.25, 0.01, 0.01), (1, 0.02, 0.02)))
led = Pezzo()


def segmento(x, z, largo, alto, sporge=0.004):
    h = raggio((x, 5, z), (0, -1, 0))
    if h:
        led.scatola(verso(h[0] + h[1] * sporge, h[1]), (largo, alto, 0.008), ROSSO, 0.0015)


for lato in (1, -1):
    x = 0.535
    while x < 0.66:
        # dove finisce il nero dentro la cornice, guardando da dietro
        nero = [
            z / 1000
            for z in range(610, 690, 2)
            if (h := raggio((x * lato, 5, z / 1000), (0, -1, 0))) and h[2].name == 'parti'
        ]
        nero = [z for z in nero if 0.632 < z < 0.672]
        if len(nero) > 2:
            segmento(x * lato, (nero[0] + nero[-1]) / 2, 0.017, max(0.007, (nero[-1] - nero[0]) * 0.8))
        x += 0.023
# la terza luce: un filo lungo il bordo dell'ala, e il fanale centrale nel paraurti
ala = [(raggio((0, 5, z / 1000), (0, -1, 0)), z / 1000) for z in range(1000, 1190, 3)]
ala = [(h[0], z) for h, z in ala if h and h[0].y > 2.0]
fondo_ala = max(p.y for p, _ in ala)
quota = [z for p, z in ala if p.y > fondo_ala - 0.01]
z_ala = sum(quota) / len(quota)
for k in range(-9, 10):
    segmento(k * 0.034, z_ala, 0.03, 0.011, 0.003)
h = raggio((0, 5, 0.375), (0, -1, 0))
m = verso(h[0], h[1])
parti.scatola(m, (0.17, 0.062, 0.03), NERO, 0.006)
for i in range(6):
    for j in range(2):
        led.scatola(
            m @ Matrix.Translation(((i - 2.5) * 0.024, (j - 0.5) * 0.023, 0.017)), (0.02, 0.018, 0.006), ROSSO, 0.002
        )

# la striscia che unisce i due fanali: è luce di posizione, in frenata si ravviva
striscia = Pezzo()
for k in range(-13, 14):
    h = raggio((k * 0.0365, 5, 0.679), (0, -1, 0))
    if h:
        striscia.scatola(verso(h[0] + h[1] * 0.002, h[1]), (0.0368, 0.009, 0.008), BIANCO)
unisci(posizione, striscia.oggetto('striscia', posizione.data.materials[0]))

# --- ala appesa da sopra: due colli di cigno che salgono dal cofano, girano davanti all'ala e la prendono da sopra
for lato in (1, -1):
    x = 0.4 * lato
    sotto = raggio((x, 1.86, 1.02), (0, 0, -1))[0].z
    sopra = raggio((x, 2.12, 3), (0, 0, -1))[0].z
    linea = [
        (1.87, sotto - 0.02, 0.2),
        (1.84, sotto + 0.08, 0.13),
        (1.8, sotto + 0.2, 0.09),
        (1.79, sopra - 0.05, 0.075),
        (1.82, sopra + 0.03, 0.07),
        (1.89, sopra + 0.075, 0.065),
        (1.98, sopra + 0.075, 0.06),
        (2.06, sopra + 0.045, 0.06),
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

# --- cofano: due sfoghi grandi del radiatore, col fondo nero, le lamelle e il labbro davanti
for lato in (1, -1):

    def cofano(s, t, su=0.0):
        """s da dentro a fuori, t da davanti a dietro"""
        x = 0.045 + (0.375 - 0.07 * t) * s
        y = -1.3 + 0.27 * t + 0.05 * s * (1 - t)
        h = raggio((x * lato, y, 3), (0, 0, -1))
        return h[0] + Vector((0, 0, su))

    for i in range(10):
        for j in range(8):
            q = [cofano((i + a) / 10, (j + b) / 8, 0.003) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
            parti.quadro(q, NERO)
    for t, su in ((0.0, 0.026), (0.3, 0.017), (0.58, 0.017), (0.86, 0.015)):
        for i in range(8):
            a, b = cofano(i / 8, t, 0.002), cofano((i + 1) / 8, t, 0.002)
            alza = Vector((0, 0.03, su))
            parti.quadro((a, b, b + alza, a + alza), SCURO)
            parti.quadro((a + alza, b + alza, b + alza + Vector((0, 0.002, -0.004)), a + alza + Vector((0, 0.002, -0.004))), RETE)
            parti.quadro((a + Vector((0, 0.006, 0)), b + Vector((0, 0.006, 0)), b + alza + Vector((0, 0.002, -0.004)), a + alza + Vector((0, 0.002, -0.004))), SCURO)
    for s in (0, 1):
        for j in range(8):
            a, b = cofano(s, j / 8), cofano(s, (j + 1) / 8)
            parti.scatola(verso((a + b) / 2 + Vector((0, 0, 0.004)), b - a), (0.008, 0.012, (b - a).length * 1.05), SCURO)

# --- griglie: una rete a rombi solo dove dietro c'è il vuoto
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
for x, y, alto in ((0.0, 0.62, 0.05), (0.09, 0.5, 0.03)):
    h = raggio((x, y, 3), (0, 0, -1))
    parti.cilindro(Matrix.Translation(h[0] + Vector((0, 0, alto / 2))), 0.012, 0.004, alto, NERO, 12)

# --- ruote: scritte e fascia gialla sulle gomme, pinze ferme e dischi che si scaldano
bpy.ops.object.text_add()
testo = bpy.context.object
testo.data.body = 'BINOTTO GT'
testo.data.align_x = 'CENTER'
testo.data.resolution_u = 2
testo.data.space_character = 1.2
testo.data.offset = 0.012  # più grasse
bpy.ops.object.convert(target='MESH')
lettere = testo.data
alto_t = max(v.co.y for v in lettere.vertices)

pinze, caldi = {}, {}
for nome in ('ruota_AS', 'ruota_AD', 'ruota_PS', 'ruota_PD'):
    r = O[nome]
    fuori = 1 if r.location.x > 0 else -1

    def profondo(rag, t):
        ok, p, _, _ = r.ray_cast(
            Vector((fuori * 1, rag * math.cos(t), rag * math.sin(t))), Vector((-fuori, 0, 0))
        )
        return p.x * fuori if ok else -1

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
    pinze[nome] = p.oggetto('pinza' + nome[5:], materiale('pinza') if not pinze else pinze['ruota_AS'].data.materials[0], dove)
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
p.oggetto('pilota', materiale('pilota', ruvido=0.4))

proiettori.oggetto('proiettori', materiale('proiettori', (0.8, 0.85, 0.9), (0.9, 0.95, 1)))
vetro.oggetto('vetro_fari', materiale('vetro_fari', (0.75, 0.8, 0.85), opaco=0.16, ruvido=0.05))
led.oggetto('stop', materiale('stop', (0.3, 0.01, 0.01), (1, 0.02, 0.02)))
unisci(O['parti'], parti.oggetto('parti_nuove', O['parti'].data.materials[0]))

for o in O:
    print(o.name, len(o.data.polygons))
bpy.ops.export_scene.gltf(
    filepath=ESCE, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False
)
