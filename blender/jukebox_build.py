# Jukebox della sala biliardo (docs/jukebox.md): mobile di noce ad arco coi tubi al neon, schermo per il video, dietro il
# vetro la giostra con 30 dischi, il braccio che ne porta uno sul piatto e la puntina.
#   blender -b --factory-startup --python blender/jukebox_build.py
# Scrive blender/jukebox.blend (con il giro completo animato: premere Spazio) e public/lobby3d/models/jukebox.glb.
# Misure vere in metri; davanti verso -Y, dietro (muro) a y = 0,30, terra a z = 0. Le misure del meccanismo (sotto
# MECCANISMO) sono le stesse di public/jukebox-meccanica.js: cambiarle insieme.
import math
import os

import bpy
import bmesh  # dopo bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
GLB = os.path.join(os.path.dirname(QUI), 'public', 'lobby3d', 'models', 'jukebox.glb')
BLEND = os.path.join(QUI, 'jukebox.blend')

# MECCANISMO
DISCHI = 30
R_DISCO = 0.10
GIOSTRA = Vector((-0.115, 0, 1.36))  # centro dei dischi; ruota attorno alla verticale
R_GIOSTRA = 0.14  # dal centro della giostra al centro di un disco
ASSE_Z = 1.65  # l'albero in alto: ci scorre il braccio e ci pende la culla col piatto
PIATTO_X = 0.235
INCLINA = math.radians(20)  # la culla si gira verso chi guarda
PERNO = Vector((0.145, -0.022, 0.06))  # perno della puntina, dal centro del piatto
L_PUNTINA = 0.135

bpy.ops.wm.read_factory_settings(use_empty=True)
scena = bpy.context.scene
mobile = bpy.data.collections.new('Mobile')
mecc = bpy.data.collections.new('Meccanismo')
prova = bpy.data.collections.new('Luci e telecamera')
for c in (mobile, mecc, prova):
    scena.collection.children.link(c)


def materiale(nome, colore, ruvido=0.5, metallo=0.0, luce=0.0, img=None, alfa=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    m.diffuse_color = (*colore, 1)
    if luce:
        b.inputs['Emission Color'].default_value = (*colore, 1)
        b.inputs['Emission Strength'].default_value = luce
    if img:
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(img)
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if alfa < 1:
        b.inputs['Alpha'].default_value = alfa
        m.surface_render_method = 'BLENDED'
    return m


NOCE = materiale('jb_noce', (0.25, 0.1, 0.05), 0.28, img=os.path.join(QUI, 'textures', 'freccette_noce.jpg'))
NERO = materiale('jb_nero', (0.012, 0.010, 0.014), 0.45)
CROMO = materiale('jb_cromo', (0.80, 0.80, 0.83), 0.16, 1.0)
OTTONE = materiale('jb_ottone', (0.72, 0.47, 0.17), 0.24, 1.0)
PANNO = materiale('jb_panno', (0.16, 0.012, 0.03), 0.95)
FONDO = materiale('jb_fondo', (0.30, 0.035, 0.09), 0.5, 0.3)
RAGGI = materiale('jb_raggi', (0.85, 0.42, 0.12), 0.3, 0.8)
AVORIO = materiale('jb_avorio', (0.86, 0.79, 0.62), 0.35)
ROSSO = materiale('jb_rosso', (0.62, 0.02, 0.03), 0.3)
VINILE = materiale('jb_vinile', (0.010, 0.010, 0.012), 0.26)
SOLCHI = materiale('jb_solchi', (0.035, 0.035, 0.042), 0.42)
ETICHETTA = materiale('jb_etichetta', (0.80, 0.09, 0.06), 0.55)
CARTA = materiale('jb_carta', (0.90, 0.84, 0.68), 0.7)
SCHERMO = materiale('jb_schermo', (0.02, 0.03, 0.05), 0.2)
VETRO = materiale('jb_vetro', (0.75, 0.88, 1.0), 0.04, alfa=0.07)
NEON = [materiale('jb_neon_%d' % i, c, 0.4, luce=1.6) for i, c in
        enumerate([(1.0, 0.09, 0.62), (1.0, 0.62, 0.10), (0.05, 0.72, 0.95)])]
SCRITTA = materiale('jb_scritta', (1.0, 0.42, 0.06), 0.4, luce=2.2)
LAMPADA = materiale('jb_lampada', (1.0, 0.75, 0.42), 0.4, luce=6)


def oggetto(nome, bm, mats, coll=mobile, liscio=30, uv=None, dove=None):
    me = bpy.data.meshes.new(nome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if uv:
        lay = bm.loops.layers.uv.verify()
        for f in bm.faces:
            n = f.normal
            for l in f.loops:
                c = l.vert.co
                # la vena del noce corre in verticale
                p = (c.z, c.x) if abs(n.y) > 0.7 else (c.z, c.y) if abs(n.x) > 0.5 else (c.y, c.x)
                l[lay].uv = (p[0] * uv, p[1] * uv)
    bm.to_mesh(me)
    bm.free()
    for m in mats if isinstance(mats, (list, tuple)) else [mats]:
        me.materials.append(m)
    if liscio:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(liscio))
    o = bpy.data.objects.new(nome, me)
    if dove:
        o.location = dove
    coll.objects.link(o)
    return o


def cubo(bm, x0, x1, y0, y1, z0, z1, smusso=0.0, mat=0):
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1, matrix=Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @
                          Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1)))
    if smusso:
        bmesh.ops.bevel(tmp, geom=tmp.edges[:], offset=smusso, segments=3, affect='EDGES', clamp_overlap=True)
    unisci(bm, tmp, mat)


def unisci(bm, tmp, mat=0, matrice=None):
    if matrice:
        tmp.transform(matrice)
    v = {p: bm.verts.new(p.co) for p in tmp.verts}
    for f in tmp.faces:
        n = bm.faces.new([v[p] for p in f.verts])
        n.material_index = mat
    tmp.free()


def cilindro(bm, r1, r2, h, matrice, lati=32, mat=0, smusso=0.0):
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, segments=lati, radius1=r1, radius2=r2, depth=h)
    if smusso:
        bordi = [e for e in tmp.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(tmp, geom=bordi, offset=smusso, segments=2, affect='EDGES', clamp_overlap=True)
    unisci(bm, tmp, mat, matrice)


def tubo(bm, punti, r, lati=10, mat=0):
    n, anelli = len(punti), []
    prima = None
    for i, p in enumerate(punti):
        t = (punti[min(i + 1, n - 1)] - punti[max(i - 1, 0)]).normalized()
        u = prima - t * prima.dot(t) if prima else (Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0)))
        u = (u - t * u.dot(t)).normalized()
        prima, v = u, t.cross(u)
        anelli.append([bm.verts.new(p + (u * math.cos(k * math.tau / lati) + v * math.sin(k * math.tau / lati)) * r) for k in range(lati)])
    for a, b in zip(anelli, anelli[1:]):
        for k in range(lati):
            bm.faces.new((a[k], a[(k + 1) % lati], b[(k + 1) % lati], b[k])).material_index = mat
    bm.faces.new(anelli[0][::-1]).material_index = mat
    bm.faces.new(anelli[-1]).material_index = mat


GIRAX = Matrix.Rotation(math.pi / 2, 4, 'X')  # l'asse del cilindro lungo y
GIRAY = Matrix.Rotation(math.pi / 2, 4, 'Y')  # lungo x
T = Matrix.Translation
ZC = 1.42  # centro dell'arco


def arco(r, y, z0, passi=40):
    punti = [Vector((-r, y, z0 + (ZC - z0) * k / 8)) for k in range(8)]
    punti += [Vector((-r * math.cos(k * math.pi / passi), y, ZC + r * math.sin(k * math.pi / passi))) for k in range(passi + 1)]
    punti += [Vector((r, y, ZC - (ZC - z0) * k / 8)) for k in range(1, 9)]
    return punti


def nastro(bm, fuori, dentro, y0, y1, mat=0):
    # anello tra due linee, spesso da y0 a y1
    a = [[bm.verts.new((p.x, y, p.z)) for p in linea] for linea in (fuori, dentro) for y in (y0, y1)]
    for k in range(len(fuori) - 1):
        for p, q in ((0, 2), (2, 3), (3, 1), (1, 0)):
            bm.faces.new((a[p][k], a[p][k + 1], a[q][k + 1], a[q][k])).material_index = mat
    for k in (0, -1):
        bm.faces.new((a[0][k], a[1][k], a[3][k], a[2][k])).material_index = mat


# ---------- MOBILE ----------
# cassa: zoccolo nero, corpo di noce fino al piano del meccanismo, arco di noce attorno alla cupola
bm = bmesh.new()
cubo(bm, -0.46, 0.46, -0.27, 0.29, 0, 0.09, 0.006)
oggetto('zoccolo', bm, NERO)
bm = bmesh.new()
cubo(bm, -0.49, 0.49, -0.285, 0.30, 0.08, 1.215, 0.012)
nastro(bm, arco(0.49, 0, 1.215), arco(0.412, 0, 1.215), -0.285, 0.30)
oggetto('cassa', bm, NOCE, uv=1.6)
# spigoli d'ottone davanti: fuori dai neon e attorno al vetro
bm = bmesh.new()
tubo(bm, arco(0.487, -0.288, 0.10), 0.009, 8)
tubo(bm, arco(0.408, -0.288, 1.215), 0.007, 8)
cubo(bm, -0.41, 0.41, -0.305, -0.28, 1.195, 1.222, 0.004)
cubo(bm, -0.44, 0.44, -0.29, -0.262, 0.088, 0.112, 0.004)
oggetto('profili', bm, CROMO)
# tubi al neon: tre archi, come quelli del vecchio jukebox
for i, r in enumerate((0.467, 0.447, 0.427)):
    bm = bmesh.new()
    tubo(bm, arco(r, -0.297, 0.125), 0.0085, 8)
    oggetto('neon_%d' % i, bm, NEON[i])
    bm = bmesh.new()
    for s in (-1, 1):
        cilindro(bm, 0.0105, 0.0105, 0.03, T((s * r, -0.297, 0.118)), 10)
    oggetto('neon_piede_%d' % i, bm, CROMO)

# griglia: panno rosso, raggi d'ottone a ventaglio, scritta JUKE BOX al neon (dal disegno del proprietario)
bm = bmesh.new()
cubo(bm, -0.405, 0.405, -0.291, -0.28, 0.13, 0.60)
oggetto('griglia_panno', bm, PANNO)
bm = bmesh.new()
for a, b in (((-0.405, 0.13), (0.405, 0.13)), ((0.405, 0.13), (0.405, 0.60)), ((0.405, 0.60), (-0.405, 0.60)), ((-0.405, 0.60), (-0.405, 0.13))):
    tubo(bm, [Vector((a[0], -0.294, a[1])), Vector((b[0], -0.294, b[1]))], 0.006, 8)
for k in range(1, 16):
    ang = math.pi * k / 16
    d = Vector((math.cos(ang), 0, math.sin(ang)))
    lung = min(0.40 / max(1e-6, abs(d.x)), 0.465 / max(1e-6, d.z))
    tubo(bm, [Vector((0, -0.294, 0.132)) + d * 0.075, Vector((0, -0.294, 0.132)) + d * lung], 0.0035, 6)
tubo(bm, [Vector((0.075 * math.cos(k * math.pi / 16), -0.294, 0.132 + 0.075 * math.sin(k * math.pi / 16))) for k in range(17)], 0.005, 8)
oggetto('griglia_raggi', bm, OTTONE)


def lettere(testo, cx, z0, lar, alt, aria):
    # lettere a tubo, tratti in una casella 1 x 1
    def giro(x, z, rx, rz, a0, a1, n=10):
        return [(x + rx * math.cos(math.radians(a0 + (a1 - a0) * k / n)), z + rz * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
    forme = {
        'J': [[(0.85, 1)] + giro(0.45, 0.33, 0.40, 0.33, 0, -165)],
        'U': [[(0.08, 1)] + giro(0.5, 0.40, 0.42, 0.40, -180, 0, 14) + [(0.92, 1)]],
        'K': [[(0.1, 0), (0.1, 1)], [(0.9, 1), (0.14, 0.46)], [(0.36, 0.62), (0.92, 0)]],
        'E': [[(0.9, 0), (0.1, 0), (0.1, 1), (0.9, 1)], [(0.1, 0.52), (0.76, 0.52)]],
        'B': [[(0.1, 0), (0.1, 1)] + giro(0.55, 0.76, 0.33, 0.24, 90, -90) + [(0.12, 0.52)], giro(0.55, 0.26, 0.37, 0.26, 90, -90) + [(0.1, 0)]],
        'O': [giro(0.5, 0.5, 0.42, 0.5, 90, 450, 24)],
        'X': [[(0.06, 0), (0.94, 1)], [(0.06, 1), (0.94, 0)]],
    }
    tot = len(testo) * lar + (len(testo) - 1) * aria
    acceso, sotto = bmesh.new(), bmesh.new()
    for i, c in enumerate(testo):
        x0 = cx - tot / 2 + i * (lar + aria)
        for tratto in forme[c]:
            p = [Vector((x0 + x * lar, -0.322, z0 + z * alt)) for x, z in tratto]
            tubo(acceso, p, 0.0095, 8)
            tubo(sotto, [q + Vector((0.004, 0.014, -0.004)) for q in p], 0.0125, 6)
    return acceso, sotto


for nome, z0 in (('JUKE', 0.375), ('BOX', 0.175)):
    a, s = lettere(nome, 0, z0, 0.125, 0.165, 0.042)
    oggetto('scritta_' + nome, a, SCRITTA)
    oggetto('scritta_fondo_' + nome, s, NERO)

# mensola inclinata: cartoncini coi titoli e tasti
bm = bmesh.new()
prof = [(-0.284, 0.785), (-0.395, 0.700), (-0.398, 0.655), (-0.284, 0.615)]
lati = [[bm.verts.new((x, y, z)) for y, z in prof] for x in (-0.405, 0.405)]
for k in range(4):
    bm.faces.new((lati[0][k], lati[1][k], lati[1][(k + 1) % 4], lati[0][(k + 1) % 4]))
for l in lati:
    bm.faces.new(l)
bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.005, segments=2, affect='EDGES', clamp_overlap=True)
oggetto('mensola', bm, CROMO)
su = Vector((0, 0.111, 0.085)).normalized()  # lungo la mensola, verso l'alto
fuori = Vector((0, -su.z, su.y))
PM = Vector((0, -0.395, 0.700))


def sulla(x, s, n=0.0):
    return PM + su * s + fuori * n + Vector((x, 0, 0))


def lastra(nome, c, u, v, lar, alt, mat, coll=mobile):
    # rettangolo con le UV da 0 a 1 (ci si disegna sopra nel gioco)
    bm = bmesh.new()
    vv = [bm.verts.new(c + u * (a * lar / 2) + v * (b * alt / 2)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vv)
    lay = bm.loops.layers.uv.verify()
    for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[lay].uv = uv
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(nome, me)
    coll.objects.link(o)
    return o


X = Vector((1, 0, 0))
lastra('cartoncini', sulla(0, 0.092, 0.003), X, su, 0.74, 0.074, CARTA)
bm = bmesh.new()
for k in range(12):
    p = sulla(-0.319 + k * 0.058, 0.026, 0.004)
    m = T(p) @ Matrix((X, su, fuori)).transposed().to_4x4()
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1, matrix=Matrix.Diagonal((0.046, 0.030, 0.022, 1)))
    bmesh.ops.bevel(tmp, geom=tmp.edges[:], offset=0.005, segments=2, affect='EDGES', clamp_overlap=True)
    unisci(bm, tmp, 1 if k in (0, 11) else 0, m)
oggetto('tasti', bm, [AVORIO, ROSSO])

# schermo del video, 16:9, cornice di cromo
SW, SH, SZ = 0.66, 0.37125, 0.992
bm = bmesh.new()
cubo(bm, -0.41, 0.41, -0.292, -0.28, 0.79, 1.196)
oggetto('schermo_fondo', bm, NERO)
lastra('schermo', Vector((0, -0.297, SZ)), X, Vector((0, 0, 1)), SW, SH, SCHERMO)
bm = bmesh.new()
a, b, g = SW / 2, SH / 2, 0.012
for x0, x1, z0, z1 in ((-a - g, a + g, SZ + b, SZ + b + g), (-a - g, a + g, SZ - b - g, SZ - b),
                       (-a - g, -a, SZ - b, SZ + b), (a, a + g, SZ - b, SZ + b)):
    cubo(bm, x0, x1, -0.312, -0.286, z0, z1, 0.004)
for s in (-1, 1):  # le due colonnine ai lati dello schermo
    for d in (0.362, 0.378, 0.394):
        tubo(bm, [Vector((s * d, -0.296, 0.80)), Vector((s * d, -0.296, 1.19))], 0.0045, 8)
oggetto('schermo_cornice', bm, CROMO)

# ---------- CUPOLA ----------
bm = bmesh.new()
p = arco(0.42, 0, 1.21)
c = bm.verts.new((0, 0.268, ZC))
v = [bm.verts.new((q.x, 0.268, q.z)) for q in p]
for i in range(len(v) - 1):
    bm.faces.new((c, v[i], v[i + 1]))
bm.faces.new((c, v[-1], v[0]))
oggetto('cupola_fondo', bm, FONDO)
bm = bmesh.new()  # raggi dorati sul fondo
for k in range(19):
    ang = math.radians(-8 + 196 * k / 18)
    d = Vector((math.cos(ang), 0, math.sin(ang)))
    n = Vector((-d.z, 0, d.x))
    c0, c1 = Vector((0, 0.264, 1.36)) + d * 0.07, Vector((0, 0.264, 1.36))
    lung = 0.40
    for l in range(400):
        q = c1 + d * lung
        if math.hypot(q.x, max(0, q.z - ZC)) <= 0.402 and q.z > 1.23:
            break
        lung -= 0.002
        if lung < 0.1:
            break
    if lung < 0.12:
        continue
    q = c1 + d * lung
    w0, w1 = 0.004, 0.004 + lung * 0.035
    f = [bm.verts.new(x) for x in (c0 - n * w0, q - n * w1, q + n * w1, c0 + n * w0)]
    cima = [bm.verts.new(x + Vector((0, -0.008, 0))) for x in (c0, q)]
    bm.faces.new((f[0], f[1], cima[1], cima[0]))
    bm.faces.new((cima[0], cima[1], f[2], f[3]))
oggetto('cupola_raggi', bm, RAGGI, liscio=0)
bm = bmesh.new()  # vetro davanti
p = arco(0.408, -0.283, 1.222)
bm.faces.new([bm.verts.new(q) for q in p])
oggetto('vetro', bm, VETRO, liscio=0)
bm = bmesh.new()  # lampade nascoste dietro l'arco
tubo(bm, [Vector((0.395 * math.cos(math.radians(a)), -0.262, ZC + 0.395 * math.sin(math.radians(a)))) for a in range(25, 156, 5)], 0.006, 8)
oggetto('lampade', bm, LAMPADA)

# ---------- MECCANISMO ----------
bm = bmesh.new()  # piano
cubo(bm, -0.41, 0.41, -0.28, 0.265, 1.212, 1.228)
oggetto('piano', bm, NERO, mecc)
bm = bmesh.new()  # albero in alto coi supporti e il motorino
cilindro(bm, 0.008, 0.008, 0.62, T((0, 0, ASSE_Z)) @ GIRAY, 14)
for x in (-0.30, 0.31):
    cilindro(bm, 0.016, 0.016, 0.02, T((x, 0, ASSE_Z)) @ GIRAY, 16)
    cubo(bm, x - 0.007, x + 0.007, 0.0, 0.265, ASSE_Z - 0.007, ASSE_Z + 0.007)
oggetto('albero', bm, CROMO, mecc)

# giostra (origine al centro dei dischi): base, colonna, pettine
bm = bmesh.new()
cilindro(bm, 0.215, 0.215, 0.010, T((0, 0, -0.115)), 60, 0, 0.003)
cilindro(bm, 0.05, 0.036, 0.035, T((0, 0, -0.092)), 32, 0)
cilindro(bm, 0.030, 0.030, 0.20, T((0, 0, 0)), 24, 1)
cilindro(bm, 0.036, 0.020, 0.018, T((0, 0, 0.109)), 24, 0)
cilindro(bm, 0.008, 0.002, 0.02, T((0, 0, 0.127)), 12, 0)
for k in range(DISCHI):  # un dentino tra un disco e l'altro
    a = (k + 0.5) * math.tau / DISCHI
    m = Matrix.Rotation(a, 4, 'Z') @ T((0.19, 0, -0.100))
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1, matrix=Matrix.Diagonal((0.03, 0.003, 0.022, 1)))
    unisci(bm, tmp, 0, m)
giostra = oggetto('giostra', bm, [CROMO, OTTONE], mecc, dove=GIOSTRA)

# il disco: nel piano xz, faccia verso -y; foro da 45 giri, solchi, etichetta con due spicchi chiari (si vede girare)
bm = bmesh.new()
anelli = [(0.019, 0.0011, 2), (0.0205, 0.0016, 2), (0.044, 0.0016, 2), (0.0445, 0.0013, 0), (0.052, 0.0013, 1), (0.066, 0.0013, 1),
          (0.0668, 0.0010, 0), (0.0685, 0.0010, 1), (0.081, 0.0013, 1), (0.0818, 0.0010, 0), (0.0835, 0.0010, 1), (0.095, 0.0013, 1),
          (0.0965, 0.0015, 0), (R_DISCO, 0.0010, 0)]
N = 48
for s in (-1, 1):
    giri = [[bm.verts.new((r * math.cos(k * math.tau / N), s * h, r * math.sin(k * math.tau / N))) for k in range(N)] for r, h, _ in anelli]
    for i in range(len(giri) - 1):
        for k in range(N):
            f = bm.faces.new((giri[i][k], giri[i][(k + 1) % N], giri[i + 1][(k + 1) % N], giri[i + 1][k]))
            m = anelli[i][2]
            f.material_index = 3 if m == 2 and i < 2 and (k % 24) in (0, 1, 2, 3) else m
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
est = [e for e in bm.edges if e.is_boundary]
bmesh.ops.bridge_loops(bm, edges=[e for e in est if e.verts[0].co.length > 0.05])
bmesh.ops.bridge_loops(bm, edges=[e for e in est if e.is_valid and e.verts[0].co.length < 0.05])
disco = oggetto('disco', bm, [VINILE, SOLCHI, ETICHETTA, CARTA], mecc, liscio=20)
disco.location = GIOSTRA + Vector((R_GIOSTRA, 0, 0))

# braccio che porta il disco (origine all'albero): carrello, asta, due dita sul bordo
bm = bmesh.new()
ALTO = ASSE_Z - GIOSTRA.z  # dall'albero al centro del disco
cilindro(bm, 0.017, 0.017, 0.05, GIRAY, 20, 0, 0.003)
cubo(bm, -0.018, 0.018, 0.0, 0.03, -0.022, 0.012, 0.003, 1)
cilindro(bm, 0.005, 0.005, ALTO - R_DISCO - 0.015, T((0, 0, -(ALTO - R_DISCO - 0.015) / 2)), 12, 0)
cubo(bm, -0.026, 0.026, -0.009, 0.009, -(ALTO - R_DISCO) + 0.006, -(ALTO - R_DISCO) + 0.022, 0.003, 1)
braccio = oggetto('braccio', bm, [CROMO, OTTONE], mecc, dove=(0.10, 0, ASSE_Z))
dita = []
for nome, s in (('dito_a', -1), ('dito_b', 1)):
    bm = bmesh.new()
    for x in (-0.017, 0.017):
        cubo(bm, x - 0.004, x + 0.004, s * 0.0035 - 0.0014, s * 0.0035 + 0.0014, -0.020, 0.012, 0.001)
    o = oggetto(nome, bm, CROMO, mecc, dove=(0, 0, -(ALTO - R_DISCO)))
    o.parent = braccio
    dita.append(o)

# culla (origine all'albero, sopra il piatto): asta, motore, sostegno della puntina
bm = bmesh.new()
cilindro(bm, 0.014, 0.014, 0.036, T((0.045, 0, 0)) @ GIRAY, 18, 0, 0.003)
cubo(bm, 0.040, 0.052, 0.030, 0.042, -ALTO - 0.02, 0.006, 0.003, 0)
cubo(bm, 0.040, 0.052, 0.0, 0.042, -0.008, 0.008, 0.003, 0)
cilindro(bm, 0.040, 0.040, 0.040, T((0, 0.052, -ALTO)) @ GIRAX, 28, 1, 0.006)
cubo(bm, 0.0, PERNO.x + 0.012, 0.030, 0.040, -ALTO + PERNO.z - 0.012, -ALTO + PERNO.z + 0.012, 0.003, 0)
cilindro(bm, 0.010, 0.010, 0.056, T((PERNO.x, 0.006, -ALTO + PERNO.z)) @ GIRAX, 18, 0, 0.002)
culla = oggetto('culla', bm, [CROMO, NERO], mecc, dove=(PIATTO_X, 0, ASSE_Z))
# piatto: origine sulla faccia davanti, dietro il disco; il mozzo entra nel foro
bm = bmesh.new()
cilindro(bm, 0.086, 0.086, 0.010, T((0, 0.0075, 0)) @ GIRAX, 56, 0, 0.0025)
cilindro(bm, 0.078, 0.078, 0.002, T((0, 0.002, 0)) @ GIRAX, 48, 1)
cilindro(bm, 0.0185, 0.0165, 0.012, T((0, -0.004, 0)) @ GIRAX, 28, 2, 0.002)
piatto = oggetto('piatto', bm, [CROMO, PANNO, OTTONE], mecc, dove=(0, 0.024, -ALTO))
piatto.parent = culla
# puntina: origine al perno, braccio lungo +x a riposo zero
bm = bmesh.new()
cilindro(bm, 0.013, 0.013, 0.012, GIRAX, 20, 0, 0.002)
cilindro(bm, 0.008, 0.008, 0.026, T((-0.026, 0, 0)) @ GIRAY, 16, 1, 0.002)
tubo(bm, [Vector((-0.03, 0, 0)), Vector((0.04, -0.002, 0)), Vector((0.085, -0.002, 0.006)), Vector((0.112, 0.001, 0.003))], 0.0034, 8)
cubo(bm, 0.108, 0.142, -0.004, 0.008, -0.006, 0.007, 0.002, 2)
cilindro(bm, 0.0016, 0.0003, 0.010, T((L_PUNTINA, 0.012, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'), 8, 1)
puntina = oggetto('puntina', bm, [CROMO, NERO, ROSSO], mecc, dove=(PERNO.x, PERNO.y, -ALTO + PERNO.z))
puntina.parent = culla

# un oggetto per materiale tra i pezzi fermi: pochi disegni nel gioco
FERMI = {}
for o in list(mobile.objects) + [bpy.data.objects['piano'], bpy.data.objects['albero']]:
    if o.name in ('schermo', 'cartoncini', 'vetro'):
        continue
    FERMI.setdefault(o.data.materials[0].name if len(o.data.materials) == 1 else o.name, []).append(o)
for nome, lista in FERMI.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in lista:
        o.select_set(True)
    bpy.context.view_layer.objects.active = lista[0]
    if len(lista) > 1:
        bpy.ops.object.join()
    lista[0].name = nome.replace('jb_', 'fisso_')

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', export_yup=True, export_animations=False, use_selection=True,
                          export_image_format='JPEG')
print('triangoli', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'),
      'pezzi', len([o for o in bpy.data.objects if o.type == 'MESH']), 'KB', os.path.getsize(GLB) // 1024)

# ---------- SOLO PER BLENDER: gli altri 29 dischi, il giro animato, luci e telecamera ----------
colori = [(0.80, 0.09, 0.06), (0.05, 0.30, 0.62), (0.88, 0.55, 0.05), (0.06, 0.42, 0.22), (0.45, 0.10, 0.50), (0.85, 0.30, 0.50)]
for k in range(1, DISCHI):
    a = k * math.tau / DISCHI
    o = disco.copy()
    o.data = disco.data.copy()
    e = ETICHETTA.copy() if k < len(colori) else bpy.data.materials['jb_etichetta.%03d' % (k % len(colori))] if k % len(colori) else ETICHETTA
    if k < len(colori):
        e.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*colori[k], 1)
    o.data.materials[2] = e
    o.name = 'disco_%02d' % k
    mecc.objects.link(o)
    o.parent = giostra
    o.location = (R_GIOSTRA * math.cos(a), R_GIOSTRA * math.sin(a), 0)
    o.rotation_euler = (0, 0, a)

FPS = 24
scena.render.fps = FPS


def chiave(o, dato, t, valore, lineare=False):
    setattr(o, dato, valore)
    o.keyframe_insert(dato, frame=1 + round(t * FPS))


ANG_VERSO_CENTRO = math.atan2(-PERNO.z, -PERNO.x)
D = math.hypot(PERNO.x, PERNO.z)


def ang_puntina(r):
    # angolo del braccio (dal +x del modello, nel piano del disco) con la punta a distanza r dal centro
    c = (D * D + L_PUNTINA ** 2 - r * r) / (2 * D * L_PUNTINA)
    return ANG_VERSO_CENTRO + math.tau - math.acos(max(-1, min(1, c)))


RIPOSO = math.radians(142)
XP = GIOSTRA.x + R_GIOSTRA
ZD = GIOSTRA.z


def disco_su(x, th):  # centro del disco col piatto a x e la culla girata di th
    return Vector((x, -ALTO * math.sin(th), ASSE_Z - ALTO * math.cos(th)))


# tempi come in public/jukebox-meccanica.js: la giostra cerca, il braccio prende, porta, la culla si gira, la puntina scende
F = {'cerca': 2.0, 'prende': 2.8, 'porta': 4.0, 'mozzo': 4.4, 'lascia': 4.7, 'gira': 5.6, 'puntina': 6.6}
SUONA = 12.0
FINE = SUONA + 6.6
for t, z in ((0, math.radians(-96)), (F['cerca'], 0), (FINE - F['cerca'], 0), (FINE, math.radians(96))):
    chiave(giostra, 'rotation_euler', t, (0, 0, z))
for t, x in ((0, 0.10), (F['cerca'], 0.10), (F['prende'], XP), (F['prende'] + 0.2, XP), (F['porta'], PIATTO_X),
             (FINE - F['porta'], PIATTO_X), (FINE - F['prende'] - 0.2, XP), (FINE - F['prende'], XP), (FINE - F['cerca'], 0.10)):
    chiave(braccio, 'location', t, (x, 0, ASSE_Z))
for o, s in zip(dita, (-1, 1)):
    for t, ap in ((0, 1), (F['prende'], 1), (F['prende'] + 0.2, 0), (F['mozzo'], 0), (F['lascia'], 1),
                  (FINE - F['lascia'], 1), (FINE - F['mozzo'], 0), (FINE - F['prende'] - 0.2, 0), (FINE - F['prende'], 1)):
        chiave(o, 'location', t, (0, s * 0.006 * ap, -(ALTO - R_DISCO)))
for t, y in ((0, 0.024), (F['porta'], 0.024), (F['mozzo'], 0.002), (FINE - F['mozzo'], 0.002), (FINE - F['porta'], 0.024)):
    chiave(piatto, 'location', t, (0, y, -ALTO))
for t, th in ((0, 0), (F['lascia'], 0), (F['gira'], 1), (FINE - F['gira'], 1), (FINE - F['lascia'], 0)):
    chiave(culla, 'rotation_euler', t, (-INCLINA * th, 0, 0))
for t, a in ((0, RIPOSO), (F['gira'], RIPOSO), (F['puntina'], ang_puntina(0.092)), (SUONA, ang_puntina(0.075)), (FINE - F['gira'], RIPOSO)):
    chiave(puntina, 'rotation_euler', t, (0, -a, 0))
for t in (0, F['prende'] + 0.2, FINE - F['prende'] - 0.2, FINE):
    chiave(disco, 'location', t, (XP, 0, ZD))
for t in (F['porta'], F['lascia'], FINE - F['lascia'], FINE - F['porta']):
    chiave(disco, 'location', t, (PIATTO_X, 0, ZD))
n = 8
for k in range(n + 1):  # mentre la culla si gira il disco segue l'arco
    s = k / n
    e = s * s * (3 - 2 * s)
    p = disco_su(PIATTO_X, INCLINA * e)
    chiave(disco, 'location', F['lascia'] + (F['gira'] - F['lascia']) * s, p)
    chiave(disco, 'location', FINE - F['lascia'] - (F['gira'] - F['lascia']) * s, p)
# giri del piatto: 45 al minuto, dentro l'inclinazione (ordine YXZ: prima il giro, poi l'inclinazione)
disco.rotation_mode = 'YXZ'
giri = (SUONA + 0.4 - F['gira']) * 0.75 * math.tau
giri = round(giri / math.tau) * math.tau
for t, th, g in ((0, 0, 0), (F['lascia'], 0, 0), (F['gira'], 1, 0), (FINE - F['gira'], 1, giri), (FINE - F['lascia'], 0, giri), (FINE, 0, giri)):
    chiave(disco, 'rotation_euler', t, (-INCLINA * th, g, 0))
scena.frame_start, scena.frame_end = 1, 1 + round(FINE * FPS)

for loc, e, dim, col in (((1.6, -2.2, 2.4), 60, 1.2, (1, 0.9, 0.78)), ((-1.8, -1.8, 1.6), 25, 1.0, (0.75, 0.85, 1)),
                         ((0, -0.15, 1.80), 9, 0.3, (1, 0.8, 0.55))):
    l = bpy.data.lights.new('luce', 'AREA')
    l.energy, l.size, l.color = e, dim, col
    o = bpy.data.objects.new('luce', l)
    o.location = loc
    o.rotation_euler = (Vector((0, 0.05, 1.3 if e < 10 else 1.0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    prova.objects.link(o)
cam = bpy.data.objects.new('telecamera', bpy.data.cameras.new('telecamera'))
cam.location = (0.55, -3.0, 1.55)
cam.rotation_euler = (Vector((0, 0, 0.98)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
prova.objects.link(cam)
scena.camera = cam
scena.world = bpy.data.worlds.new('mondo')
scena.world.use_nodes = True
scena.world.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.035, 0.045, 1)
scena.render.engine = 'BLENDER_EEVEE'
scena.view_settings.view_transform = 'AgX'
scena.frame_set(1 + round(9 * FPS))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)

if os.environ.get('GUARDA'):
    scena.render.engine = 'CYCLES'
    scena.cycles.samples = 20
    scena.cycles.use_denoising = False
    scena.render.resolution_x, scena.render.resolution_y = 520, 640
    for nome, t in (('tutto', 9),) if os.environ.get('SOLO') else (('tutto', 9), ('v0', 1), ('v1', 3.5), ('v2', 4.6), ('v3', 9)):
        if nome != 'tutto':
            cam.data.lens = 95
            cam.rotation_euler = (Vector((0, 0, 1.42)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
            scena.render.resolution_y = 460
        scena.frame_set(1 + round(t * FPS))
        scena.render.filepath = os.path.join(os.environ['GUARDA'], 'jb-%s.png' % nome)
        bpy.ops.render.render(write_still=True)
