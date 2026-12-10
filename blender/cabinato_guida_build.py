# Binotto GT, cabinato da guida (docs/binotto-gt.md, tappa 3; scelte del proprietario: sedile da corsa a vista,
# «fallo in Blender bello, poi duplichi per 4»).
# Si lancia in un Blender senza finestra, che parte vuoto:
#   blender -b --factory-startup --python blender/cabinato_guida_build.py
# Salva blender/cabinato-guida.blend (un cabinato) ed esporta public/lobby3d/models/cabinato-guida.glb.
# Davanti verso -Y (diventa +z in three): dal davanti si sale sul sedile e si guarda verso +Y lo schermo a tubo.
# Base a terra (z = 0), centro in x. Nero laccato coi neon come gli altri cabinati (docs/cabinati.md).
# Pezzi che il gioco usa per nome:
# - volante: origine nel mozzo, gira attorno alla sua z locale (in three: y locale);
# - pedale_gas, pedale_freno: origine nella cerniera in basso; leva_cambio: origine nel perno;
# - schermo: il tubo, UV da 0 a 1, origine al centro; vetro_schermo davanti;
# - insegna, fianco_sx, fianco_dx: facce da stampare (UV da 0 a 1);
# - materiali «neon» (colore del gioco), «accento» (cuciture e pomello, colore del gioco), «fianco», «vetro»,
#   «fessura_luce», «strumenti».
import bpy, bmesh, math, os
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(QUI)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes):
    bpy.data.meshes.remove(m)


def materiale(nome, colore, ruvido=0.5, metallo=0.0, emissione=None, lucido=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*colore, 1)
    p.inputs['Roughness'].default_value = ruvido
    p.inputs['Metallic'].default_value = metallo
    if lucido:
        p.inputs['Coat Weight'].default_value = lucido
    if emissione:
        p.inputs['Emission Color'].default_value = (*emissione, 1)
        p.inputs['Emission Strength'].default_value = 1.5
    return m


ROSSO = (0.78, 0.04, 0.1)
M = {
    'laccato': materiale('laccato', (0.01, 0.01, 0.012), 0.18, lucido=0.8),
    'neon': materiale('neon', ROSSO, 0.3, emissione=ROSSO),
    'fianco': materiale('fianco', (0.18, 0.18, 0.2), 0.45),
    'sedile': materiale('sedile', (0.03, 0.03, 0.035), 0.75),
    'accento': materiale('accento', ROSSO, 0.55),
    'metallo': materiale('metallo', (0.55, 0.57, 0.6), 0.28, 0.95),
    'nero_opaco': materiale('nero_opaco', (0.025, 0.025, 0.028), 0.85),
    'alluminio': materiale('alluminio', (0.75, 0.76, 0.78), 0.35, 0.9),
    'vetro': materiale('vetro', (0.6, 0.7, 0.8), 0.04),
    'schermo': materiale('schermo', (0.02, 0.03, 0.03), 0.2),
    'strumenti': materiale('strumenti', (0.9, 0.95, 1.0), 0.4, emissione=(0.35, 0.5, 0.6)),
    'fessura_luce': materiale('fessura_luce', (1.0, 0.55, 0.1), 0.4, emissione=(1.0, 0.55, 0.1)),
    'imbottitura': materiale('imbottitura', (0.07, 0.07, 0.075), 0.95),
    'griglia': materiale('griglia', (0.04, 0.04, 0.045), 0.7),
}


def smussa(punti, r, chiuso=True, n=4):
    # spigoli arrotondati: ogni angolo diventa un pezzetto di curva (al massimo r dal vertice)
    out = []
    m = len(punti)
    for i, p in enumerate(punti):
        if not chiuso and (i == 0 or i == m - 1):
            out.append(p)
            continue
        a, b = Vector(punti[i - 1]), Vector(punti[(i + 1) % m])
        p = Vector(p)
        u1, u2 = (a - p), (b - p)
        d = min(r, u1.length * 0.45, u2.length * 0.45)
        u1.normalize()
        u2.normalize()
        p1, p2 = p + u1 * d, p + u2 * d
        for k in range(n + 1):
            t = k / n
            q = p1 * (1 - t) ** 2 + p * 2 * t * (1 - t) + p2 * t * t
            out.append((q.x, q.y))
    return out


def oggetto(nome, bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), morbido=0, liscio=False):
    me = bpy.data.meshes.new(nome)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M[mat])
    ob = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    for p in me.polygons:
        p.use_smooth = liscio or morbido > 0
    if morbido:
        s = ob.modifiers.new('morbido', 'SUBSURF')
        s.levels = s.render_levels = morbido
    return ob


def bm_di(pezzi):
    bm = bmesh.new()
    for b in pezzi:
        me = bpy.data.meshes.new('tmp')
        b.to_mesh(me)
        b.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    return bm


def unisci(nome, pezzi, mat, **kw):
    return oggetto(nome, bm_di(pezzi), mat, **kw)


def scatola(sx, sy, sz, centro=(0, 0, 0), smusso=0.0, segmenti=2, rotx=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if smusso > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=smusso, segments=segmenti, affect='EDGES', clamp_overlap=True)
    if rotx:
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rotx, 3, 'X'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=centro, verts=bm.verts)
    return bm


def prisma(profilo, x0, x1, smusso=0.0, segmenti=3, asse='X'):
    # profilo: punti (a, b) nel piano perpendicolare all'asse; asse X → (y, z), asse Y → (x, z), asse Z → (x, y)
    bm = bmesh.new()
    def v(a, b, c):
        return {'X': (c, a, b), 'Y': (a, c, b), 'Z': (a, b, c)}[asse]
    f = bm.faces.new([bm.verts.new(v(a, b, x0)) for a, b in profilo])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    nuovi = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
    d = x1 - x0
    bmesh.ops.translate(bm, vec=v(0, 0, d), verts=nuovi)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if smusso > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=smusso, segments=segmenti, affect='EDGES', clamp_overlap=True)
    return bm


def tubo_liscio(r, punti, lati=14):
    # tubo continuo lungo una curva: un anello di vertici per punto, girati con la curva (niente gobbe ai giunti)
    bm = bmesh.new()
    P = [Vector(p) for p in punti]
    anelli, nprec = [], None
    for i, p in enumerate(P):
        tg = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        nn = tg.orthogonal().normalized() if nprec is None else (nprec - tg * nprec.dot(tg)).normalized()
        bb = tg.cross(nn)
        anelli.append([bm.verts.new(p + (nn * math.cos(a) + bb * math.sin(a)) * r)
                       for a in [2 * math.pi * k / lati for k in range(lati)]])
        nprec = nn
    for a, b in zip(anelli, anelli[1:]):
        for k in range(lati):
            bm.faces.new((a[k], a[(k + 1) % lati], b[(k + 1) % lati], b[k]))
    bm.faces.new(list(reversed(anelli[0])))
    bm.faces.new(anelli[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def tubo(r, punti, lati=12, giunti=True):
    # tubo lungo una spezzata, con giunti arrotondati (una sfera in ogni angolo)
    pezzi = []
    for a, b in zip(punti, punti[1:]):
        a, b = Vector(a), Vector(b)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=lati, radius1=r, radius2=r, depth=(b - a).length)
        q = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=q.to_matrix(), verts=bm.verts)
        bmesh.ops.translate(bm, vec=(a + b) / 2, verts=bm.verts)
        pezzi.append(bm)
    for p in punti[1:-1] if giunti else []:
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=lati, v_segments=6, radius=r)
        bmesh.ops.translate(bm, vec=p, verts=bm.verts)
        pezzi.append(bm)
    return bm_di(pezzi)


def piano_uv(nome, larghezza, altezza, mat, loc, rot, curva=0.0, nx=1, ny=1):
    # faccia da stampare che guarda verso -Y locale, UV da 0 a 1 (u a destra guardandola, v in su)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    vs = [[bm.verts.new((-larghezza / 2 + larghezza * i / nx,
                         -curva * (1 - (2 * i / nx - 1) ** 2) * (1 - (2 * j / ny - 1) ** 2),
                         -altezza / 2 + altezza * j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
            for lo in f.loops:
                co = lo.vert.co
                lo[uv].uv = ((co.x + larghezza / 2) / larghezza, (co.z + altezza / 2) / altezza)
    bm.normal_update()
    for f in bm.faces:
        if f.normal.y > 0:
            f.normal_flip()
    return oggetto(nome, bm, mat, loc, rot, liscio=curva > 0)


# ---------------------------------------------------------------- pedana
L, P = 0.94, 1.95
prof = [(-L / 2, 0.0), (L / 2, 0.0), (L / 2, 0.09), (-L / 2, 0.09)]
oggetto('pedana', prisma(prof, -P / 2, P / 2, 0.025, 3, asse='Y'), 'laccato')
# gradino davanti per salire, con la lamiera d'alluminio
unisci('gradino', [scatola(0.6, 0.16, 0.012, (0, -P / 2 + 0.1, 0.096), 0.004)], 'alluminio')
oggetto('neon_pedana', tubo(0.007, [(-L / 2 + 0.01, P / 2 - 0.02, 0.095), (-L / 2 + 0.01, -P / 2 + 0.02, 0.095),
                                     (L / 2 - 0.01, -P / 2 + 0.02, 0.095), (L / 2 - 0.01, P / 2 - 0.02, 0.095)], 8),
        'neon')

# ---------------------------------------------------------------- sedile a guscio
ys, zs = -0.4, 0.44  # centro della seduta
# seduta: sezione a U vista da davanti (x, z), estrusa lungo y; il modificatore la arrotonda
U_seduta = [(-0.27, 0.13), (-0.25, 0.0), (0.25, 0.0), (0.27, 0.13), (0.2, 0.13), (0.17, 0.05), (-0.17, 0.05), (-0.2, 0.13)]
seduta = prisma(U_seduta, -0.25, 0.25, 0.018, 3, asse='Y')
bmesh.ops.translate(seduta, vec=(0, ys, zs - 0.06), verts=seduta.verts)
# schienale: sezione a U vista dall'alto (x, y), estrusa in altezza, poi inclinato all'indietro
# schienale da corsa: guscio curvo fatto di sezioni a U (vista dall'alto) una sopra l'altra: largo coi fianchi in
# basso, più stretto alle spalle, poggiatesta tutto d'un pezzo in cima
def guscio(sezioni, sp=0.045, n=10):
    bm = bmesh.new()
    anelli = []
    for z, w, d, c in sezioni:
        fuori = [(-(w / 2) * math.cos(math.pi * k / n), d - (d + c) * math.sin(math.pi * k / n)) for k in range(n + 1)]
        wi, ci = w / 2 - sp, c - sp
        dentro = [(-(wi) * math.cos(math.pi * k / n), d - (d + ci) * math.sin(math.pi * k / n)) for k in range(n, -1, -1)]
        anelli.append([bm.verts.new((x, y, z)) for x, y in fuori + dentro])
    for a, b in zip(anelli, anelli[1:]):
        m = len(a)
        for i in range(m):
            bm.faces.new((a[i], a[(i + 1) % m], b[(i + 1) % m], b[i]))
    bm.faces.new(list(reversed(anelli[0])))
    bm.faces.new(anelli[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


schiena = guscio([
    (0.0, 0.52, 0.15, 0.05), (0.12, 0.54, 0.17, 0.055), (0.28, 0.53, 0.16, 0.05), (0.44, 0.5, 0.14, 0.045),
    (0.56, 0.44, 0.11, 0.04), (0.63, 0.32, 0.07, 0.035), (0.7, 0.3, 0.07, 0.035), (0.82, 0.3, 0.06, 0.035),
    (0.84, 0.26, 0.04, 0.03),
])
for b in (schiena,):
    bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(15), 3, 'X'), verts=b.verts)
    bmesh.ops.translate(b, vec=(0, ys - 0.24, zs - 0.02), verts=b.verts)
oggetto('sedile', bm_di([seduta]), 'sedile')
oggetto('schienale', schiena, 'sedile', liscio=True)
# cuciture del colore del gioco lungo le ali e asole delle cinture
acc = []
for x in (-0.235, 0.235):
    acc.append(scatola(0.014, 0.42, 0.014, (x, ys, zs + 0.075)))
unisci('accento_sedile', acc, 'accento')
asole = []
for x in (-0.09, 0.09):
    b = scatola(0.05, 0.016, 0.09, (x * 0.9, 0.035, 0.6))
    bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(15), 3, 'X'), verts=b.verts)
    bmesh.ops.translate(b, vec=(0, ys - 0.24, zs - 0.02), verts=b.verts)
    asole.append(b)
unisci('asole_cinture', asole, 'nero_opaco')


def sulla_schiena(b):
    bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(15), 3, 'X'), verts=b.verts)
    bmesh.ops.translate(b, vec=(0, ys - 0.24, zs - 0.02), verts=b.verts)
    return b


# imbottiture più chiare dentro il guscio
unisci('imbottiture', [
    scatola(0.3, 0.4, 0.026, (0, ys + 0.01, zs + 0.003), 0.011, 2),
    sulla_schiena(scatola(0.3, 0.02, 0.46, (0, 0.03, 0.28), 0.009, 2)),
    sulla_schiena(scatola(0.18, 0.02, 0.12, (0, 0.03, 0.74), 0.009, 2)),
], 'imbottitura')
# cinture a quattro punti del colore del gioco, con la fibbia
unisci('cinture', [
    sulla_schiena(scatola(0.045, 0.008, 0.52, (-0.08, 0.045, 0.32))),
    sulla_schiena(scatola(0.045, 0.008, 0.52, (0.08, 0.045, 0.32))),
    scatola(0.38, 0.045, 0.008, (0, ys + 0.12, zs + 0.022)),
    scatola(0.045, 0.14, 0.008, (0, ys + 0.2, zs + 0.022)),
], 'accento')
fibbia = bmesh.new()
bmesh.ops.create_cone(fibbia, cap_ends=True, segments=16, radius1=0.035, radius2=0.035, depth=0.012)
bmesh.ops.translate(fibbia, vec=(0, ys + 0.12, zs + 0.03), verts=fibbia.verts)
oggetto('fibbia', fibbia, 'metallo', liscio=True)
# staffe d'alluminio che tengono il guscio sui binari
unisci('staffe', [scatola(0.012, 0.34, 0.14, (x, ys, zs - 0.08), 0.004) for x in (-0.285, 0.285)], 'alluminio')

# ---------------------------------------------------------------- telaio a tubi
binari = []
for x in (-0.19, 0.19):
    binari.append(tubo(0.016, [(x, ys - 0.3, 0.17), (x, ys + 0.28, 0.17)]))
    for y in (ys - 0.2, ys + 0.18):
        binari.append(tubo(0.018, [(x, y, 0.09), (x, y, zs - 0.05)]))
# cornice di tubi sulla pedana e traverse dal sedile al mobile: il cabinato sembra un pezzo solo
yh = -0.955
binari.append(tubo(0.02, [(-0.42, yh, 0.12), (0.42, yh, 0.12), (0.42, 0.3, 0.12), (-0.42, 0.3, 0.12), (-0.42, yh, 0.12)]))
for x in (-0.36, 0.36):
    binari.append(tubo(0.022, [(x, yh + 0.05, 0.12), (x, ys - 0.38, 0.22), (x, 0.2, 0.22), (x, 0.32, 0.3)]))
oggetto('telaio', bm_di(binari), 'metallo', liscio=True)
# roll-bar dietro il sedile, verniciato del colore del gioco, con due puntoni
arco = [(-0.3, yh, 0.12), (-0.3, yh, 0.92)]
arco += [(0.3 * math.cos(a), yh, 0.92 + 0.3 * math.sin(a)) for a in [math.pi - math.pi * k / 24 for k in range(1, 24)]]
arco += [(0.3, yh, 0.92), (0.3, yh, 0.12)]
traversa = tubo(0.018, [(-0.3, yh, 0.55), (0.3, yh, 0.55)], 10)
oggetto('roll_bar', bm_di([tubo_liscio(0.024, arco, 14), traversa]), 'accento', liscio=True)

# leva del cambio sequenziale a destra del sedile, col pomello del colore del gioco
leva = tubo(0.012, [(0, 0, 0), (0, 0.02, 0.24)], 10)
pomo = bmesh.new()
bmesh.ops.create_uvsphere(pomo, u_segments=14, v_segments=8, radius=0.032)
bmesh.ops.translate(pomo, vec=(0, 0.02, 0.26), verts=pomo.verts)
base_leva = scatola(0.08, 0.12, 0.05, (0, 0, -0.02), 0.012)
oggetto('leva_cambio', bm_di([leva, base_leva]), 'metallo', loc=(0.33, ys + 0.12, 0.3))
oggetto('pomello', pomo, 'accento', loc=(0.33, ys + 0.12, 0.3), liscio=True)
unisci('supporto_leva', [scatola(0.06, 0.06, 0.2, (0.33, ys + 0.12, 0.19), 0.01)], 'nero_opaco')

# ---------------------------------------------------------------- mobile sagomato (vista di lato: y, z)
W = 0.84
# davanti: pozzetto dei pedali, cruscotto sporgente, schermo inclinato, visiera, insegna grande inclinata in avanti;
# tutti gli spigoli arrotondati
davanti = [(0.32, 0.09), (0.3, 0.32), (0.52, 0.38), (0.52, 0.62), (0.25, 0.68), (0.2, 0.8), (0.3, 0.9), (0.36, 1.5),
           (0.1, 1.56), (0.12, 1.63), (0.36, 1.65), (0.28, 1.99)]
profilo = smussa([(0.98, 0.09)] + davanti + [(0.98, 2.03)], 0.05)
oggetto('mobile', prisma(profilo, -W / 2, W / 2, 0.02, 3), 'laccato')
# neon che segue il profilo davanti, sui due lati
neon = []
for x in (-W / 2 - 0.004, W / 2 + 0.004):
    neon.append(tubo_liscio(0.008, [(x, y - 0.006, z) for y, z in smussa(davanti, 0.05, chiuso=False)], 6))
oggetto('neon_mobile', bm_di(neon), 'neon', liscio=True)
# guance del tunnel dello schermo, dalla visiera al cruscotto
guancia = [(0.2, 0.84), (0.3, 0.9), (0.36, 1.5), (0.1, 1.56)]
unisci('tunnel', [prisma(guancia, s * (W / 2 - 0.035), s * (W / 2 - 0.005), 0.006, 2) for s in (-1, 1)], 'laccato')
# casse ai lati dello schermo: un woofer e un tweeter per parte, con l'anello cromato
inc0 = math.atan2(0.06, 0.6)
casse, anelli = [], []
for s in (-1, 1):
    for zc, rr in ((1.1, 0.05), (1.38, 0.027)):
        for lista, raggio, prof, mat_y in ((casse, rr, 0.012, 0.0), (anelli, rr + 0.008, 0.006, -0.004)):
            b = bmesh.new()
            bmesh.ops.create_cone(b, cap_ends=True, segments=20, radius1=raggio, radius2=raggio, depth=prof)
            bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90) - inc0, 3, 'X'), verts=b.verts)
            y0 = 0.3 + (zc - 0.9) * 0.1 - 0.008 + mat_y
            bmesh.ops.translate(b, vec=(s * 0.355, y0, zc), verts=b.verts)
            lista.append(b)
oggetto('casse', bm_di(casse), 'griglia', liscio=True)
oggetto('anelli_casse', bm_di(anelli), 'metallo', liscio=True)
# schermo piatto moderno con la cornice sottile (10 dicembre 2026, il proprietario: «allarga la visuale dello schermo,
# più spazio, versione schermo moderno»): l'immagine riempie tutta l'apertura fino alle casse, 56 × 48 cm (prima un
# tubo curvo di 50 × 37,5 dentro una cornice larga 5 cm). Il gioco disegna la corsa nella stessa proporzione.
inc = math.atan2(0.06, 0.6)  # il davanti dello schermo è inclinato all'indietro
SW, SH = 0.56, 0.48  # schermo
cornice = []
for (sx, sz, cx, cz) in ((0.02, SH + 0.04, -(SW / 2 + 0.01), 1.2), (0.02, SH + 0.04, SW / 2 + 0.01, 1.2),
                         (SW + 0.04, 0.02, 0, 1.2 - SH / 2 - 0.01), (SW + 0.04, 0.02, 0, 1.2 + SH / 2 + 0.01)):
    b = scatola(sx, 0.03, sz, (cx, 0, cz - 1.2), 0.006)
    bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=Matrix.Rotation(-inc, 3, 'X'), verts=b.verts)
    bmesh.ops.translate(b, vec=(0, 0.33, 1.2), verts=b.verts)
    cornice.append(b)
oggetto('cornice_schermo', bm_di(cornice), 'nero_opaco')
piano_uv('schermo', SW, SH, 'schermo', (0, 0.322, 1.2), (-inc, 0, 0))
piano_uv('vetro_schermo', SW, SH, 'vetro', (0, 0.318, 1.2), (-inc, 0, 0))
piano_uv('insegna', W - 0.1, 0.3, 'laccato', (0, 0.3, 1.815), (math.radians(13), 0, 0))
# fianchi da stampare (il davanti del cabinato a sinistra guardando da dx e a destra guardando da sx)
piano_uv('fianco_dx', 0.42, 0.92, 'fianco', (W / 2 + 0.011, 0.74, 1.12), (0, 0, math.radians(90)))
piano_uv('fianco_sx', 0.42, 0.92, 'fianco', (-W / 2 - 0.011, 0.74, 1.12), (0, 0, math.radians(-90)))
# strumenti sul cruscotto: due quadranti accesi sotto una palpebra
strum = [scatola(0.3, 0.1, 0.07, (0, 0.27, 0.9), 0.015)]
unisci('palpebra', strum, 'nero_opaco')
quad = []
for x in (-0.07, 0.07):
    b = bmesh.new()
    bmesh.ops.create_circle(b, cap_ends=True, radius=0.04, segments=16)
    bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, 'X'), verts=b.verts)
    bmesh.ops.translate(b, vec=(x, 0.218, 0.895), verts=b.verts)
    quad.append(b)
oggetto('strumenti', bm_di(quad), 'strumenti')

# ---------------------------------------------------------------- volante sportivo
corona = bmesh.new()
R, r, nA, nB = 0.165, 0.021, 28, 8
vv = [[corona.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
       for b in [k * 2 * math.pi / nB for k in range(nB)]] for a in [k * 2 * math.pi / nA for k in range(nA)]]
for i in range(nA):
    for k in range(nB):
        corona.faces.new((vv[i][k], vv[(i + 1) % nA][k], vv[(i + 1) % nA][(k + 1) % nB], vv[i][(k + 1) % nB]))
razze = [scatola(0.3, 0.032, 0.014, (0, -0.01, 0), 0.005), scatola(0.034, 0.16, 0.014, (0, -0.08, 0), 0.005),
         scatola(0.11, 0.09, 0.04, (0, -0.01, 0.005), 0.015)]
paddle = [scatola(0.05, 0.1, 0.008, (x, 0.04, -0.035), 0.004) for x in (-0.13, 0.13)]
oggetto('volante', bm_di([corona, *razze, *paddle]), 'nero_opaco', loc=(0, 0.2, 0.92), rot=(math.radians(65), 0, 0),
        liscio=True)
# il segno in alto sulla corona e il mozzo coi colori del gioco: girano col volante (figli)
segno = oggetto('segno_volante', scatola(0.022, 0.03, 0.046, (0, R, 0), 0.004), 'accento')
segno.parent = bpy.data.objects['volante']
# piantone col copripiantone
oggetto('piantone', tubo(0.03, [(0, 0.5, 0.76), (0, 0.22, 0.9)], 14), 'nero_opaco', liscio=True)

# ---------------------------------------------------------------- pedali d'alluminio con le asole
for nome, x, w in (('pedale_freno', -0.09, 0.08), ('pedale_gas', 0.1, 0.06)):
    pezzi = [scatola(w, 0.012, 0.17, (0, 0, 0.085), 0.004)]
    pezzi += [scatola(w * 0.6, 0.016, 0.012, (0, -0.002, 0.03 + k * 0.04)) for k in range(4)]
    ob = unisci(nome, pezzi, 'alluminio', loc=(x, 0.38, 0.12), rot=(math.radians(-36), 0, 0))
# porta delle monete sotto il cruscotto, a destra, con la fessura accesa
unisci('porta_monete', [scatola(0.12, 0.03, 0.16, (0.29, 0.485, 0.5), 0.012)], 'nero_opaco')
unisci('fessure', [scatola(0.008, 0.01, 0.05, (0.29, 0.468, 0.53))], 'fessura_luce')

tri = 0
dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if o.type == 'MESH':
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        tri += len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
print('oggetti', len(bpy.data.objects), 'triangoli', tri)
pesi = []
for o in bpy.data.objects:
    if o.type == 'MESH':
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        pesi.append((len(me.loop_triangles), o.name))
        o.evaluated_get(dg).to_mesh_clear()
print('più pesanti', sorted(pesi, reverse=True)[:8])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'cabinato-guida.blend'))
for o in bpy.data.objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(REPO, 'public', 'lobby3d', 'models', 'cabinato-guida.glb'),
                          export_format='GLB', use_selection=True, export_yup=True, export_apply=True)
print('fatto')
