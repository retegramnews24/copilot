# Costruisce in Blender le montagne russe del Lunapark da un percorso (docs/lunapark.md, «Montagne russe»):
# percorso (punti ogni 0,5 m con il «su»), binario (due rotaie, spina rossa, traversine), lucine sulla spina e piloni.
# Il percorso si progetta fuori (dalle forze sul corpo, verificato con public/lunapark/montagne-fisica.js) e arriva
# come JSON: [[x, y, z, ux, uy, uz], ...] in coordinate di Blender, giro chiuso.
# Uso in Blender: PERCORSO = r"...json"; exec(open(r"...\blender\costruisci_montagne.py").read())
import bpy
import bmesh
import json
import math
from mathutils import Vector
from mathutils.kdtree import KDTree

P = json.load(open(PERCORSO))  # noqa: F821 (lo definisce chi lancia lo script)
n = len(P)
pos = [Vector(p[:3]) for p in P]
T = [(pos[(i + 1) % n] - pos[i - 1]).normalized() for i in range(n)]
U = []
for i in range(n):
    u = Vector(P[i][3:])
    U.append((u - T[i] * u.dot(T[i])).normalized())
S = [T[i].cross(U[i]).normalized() for i in range(n)]
L = [0.0]
for i in range(1, n):
    L.append(L[-1] + (pos[i] - pos[i - 1]).length)
total = L[-1] + (pos[0] - pos[-1]).length


def sostituisci(nome, me):
    o = bpy.data.objects[nome]
    old = o.data
    o.data = me
    me.name = nome
    if old.users == 0:
        bpy.data.meshes.remove(old)


# ---------- percorso: i punti con l'attributo _su (lo legge l'esportazione di percorso.json) ----------
me = bpy.data.meshes.new('montagne_percorso')
me.from_pydata([tuple(p) for p in pos], [], [])
a = me.attributes.new('_su', 'FLOAT_VECTOR', 'POINT')
for i in range(n):
    a.data[i].vector = U[i]
sostituisci('montagne_percorso', me)


def tubo(bm, centri, raggio, lati, mat):
    anelli = []
    for i, c in enumerate(centri):
        anelli.append([bm.verts.new(c + S[i] * (raggio * math.cos(2 * math.pi * k / lati)) + U[i] * (raggio * math.sin(2 * math.pi * k / lati))) for k in range(lati)])
    for i in range(len(anelli)):
        A = anelli[i]
        B = anelli[(i + 1) % len(anelli)]
        for k in range(lati):
            f = bm.faces.new([A[k], A[(k + 1) % lati], B[(k + 1) % lati], B[k]])
            f.material_index = mat
            f.smooth = True


def barra(bm, a, b, lato, w, h, mat):
    t = (b - a).normalized()
    s = lato - t * lato.dot(t)
    s.normalize()
    u = t.cross(s).normalized()
    q = [s * w / 2 + u * h / 2, -s * w / 2 + u * h / 2, -s * w / 2 - u * h / 2, s * w / 2 - u * h / 2]
    A = [bm.verts.new(a + o) for o in q]
    B = [bm.verts.new(b + o) for o in q]
    for k in range(4):
        bm.faces.new([A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]]).material_index = mat
    bm.faces.new(A[::-1]).material_index = mat
    bm.faces.new(B).material_index = mat


# ---------- binario: rotaie a ±0,5 m (acciaio), spina rossa 0,5 m sotto, traversine ogni 1,06 m ----------
bm = bmesh.new()
tubo(bm, [pos[i] + S[i] * 0.5 for i in range(n)], 0.055, 8, 0)
tubo(bm, [pos[i] - S[i] * 0.5 for i in range(n)], 0.055, 8, 0)
tubo(bm, [pos[i] - U[i] * 0.5 for i in range(n)], 0.24, 14, 1)
k = 0
for i in range(n):
    if L[i] >= k * 1.06:
        k += 1
        for sg in (1, -1):
            barra(bm, pos[i] - U[i] * 0.52 + S[i] * sg * 0.045, pos[i] - U[i] * 0.12 + S[i] * sg * 0.486, T[i], 0.04, 0.03, 1)
me = bpy.data.meshes.new('montagne_binario')
me.materials.append(bpy.data.materials['rotaia'])
me.materials.append(bpy.data.materials['spina_rossa'])
bm.to_mesh(me)
bm.free()
sostituisci('montagne_binario', me)

# ---------- lucine: una ogni ~1,1 m per fianco; uv «lucina»: u lungo il giro (sinistra 0…0,5, destra 0,5…1) ----------
bm = bmesh.new()
uvl = bm.loops.layers.uv.new('lucina')
N = int(total / 1.1)
idx = []
j = 0
for m in range(N):
    s = m * total / N
    while j < n - 1 and L[j + 1] <= s:
        j += 1
    idx.append(j)
FACCE = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
for lato, (off, v) in enumerate([(-1, 0.0), (1, 1 / 3)]):
    for m, j in enumerate(idx):
        c = pos[j] - U[j] * 0.48 + S[j] * off * 0.255
        u_ = (m / N) * 0.5 + 0.5 * lato
        ax = [S[j] * off * 0.0105, T[j] * 0.026, U[j] * 0.026]
        vs = [bm.verts.new(c + sx * ax[0] + sy * ax[1] + sz * ax[2]) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        for fi in FACCE:
            f = bm.faces.new([vs[q] for q in fi])
            for lp in f.loops:
                lp[uvl].uv = (u_, v)
me = bpy.data.meshes.new('montagne_lucine')
me.materials.append(bpy.data.materials['lucina'])
bm.to_mesh(me)
bm.free()
sostituisci('montagne_lucine', me)

# ---------- piloni ----------
# ostacoli da evitare con i plinti: ringhiere, arredi, ombrelloni, cancellata, alberi, vialetti
kd_ost = []
for o in bpy.data.objects:
    if o.type != 'MESH' or not o.visible_get():
        continue
    if not o.name.startswith(('lungomare_ringhiera', 'lungomare_arredo', 'spiaggia_ombrelloni', 'recinti_giostre', 'citta_cancellata', 'viali_alberi', 'viali_lampioni', 'montagne_stazione', 'montagne_ingresso')):
        continue
    mw = o.matrix_world
    for v in o.data.vertices:
        p = mw @ v.co
        if p.z < 2.5:
            kd_ost.append((p.x, p.y))
kd = KDTree(len(kd_ost))
for i, (x, y) in enumerate(kd_ost):
    kd.insert((x, y, 0), i)
kd.balance()
kd_bin = KDTree(n)
for i, p in enumerate(pos):
    kd_bin.insert(p, i)
kd_bin.balance()


def libero(x, y, r=0.9):
    return kd.find((x, y, 0))[2] > r


bm = bmesh.new()


def colonna(x, y, z0, z1, r=0.24, lati=8):
    b = [bm.verts.new((x + r * math.cos(2 * math.pi * k / lati), y + r * math.sin(2 * math.pi * k / lati), z0)) for k in range(lati)]
    t = [bm.verts.new((x + r * math.cos(2 * math.pi * k / lati), y + r * math.sin(2 * math.pi * k / lati), z1)) for k in range(lati)]
    for k in range(lati):
        f = bm.faces.new([b[k], b[(k + 1) % lati], t[(k + 1) % lati], t[k]])
        f.material_index = 0
        f.smooth = True
    bm.faces.new(t).material_index = 0


def plinto(x, y):
    w = 0.53
    v = [bm.verts.new((x + sx * w, y + sy * w, z)) for z in (-0.15, 0.35) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for k in range(4):
        bm.faces.new([v[k], v[(k + 1) % 4], v[4 + (k + 1) % 4], v[4 + k]]).material_index = 1
    bm.faces.new(v[4:]).material_index = 1


def tirante(a, b, r=0.12):
    t = (b - a).normalized()
    s = Vector((0, 0, 1)).cross(t)
    if s.length < 1e-3:
        s = Vector((1, 0, 0))
    s.normalize()
    u = t.cross(s)
    A = [bm.verts.new(a + s * r * math.cos(2 * math.pi * k / 6) + u * r * math.sin(2 * math.pi * k / 6)) for k in range(6)]
    B = [bm.verts.new(b + s * r * math.cos(2 * math.pi * k / 6) + u * r * math.sin(2 * math.pi * k / 6)) for k in range(6)]
    for k in range(6):
        f = bm.faces.new([A[k], A[(k + 1) % 6], B[(k + 1) % 6], B[k]])
        f.material_index = 0
        f.smooth = True


def nessun_binario_sopra(x, y, z):
    # la colonna non deve passare attraverso un altro pezzo di binario più in basso
    for zz in [z * f for f in (0.2, 0.4, 0.6, 0.8)]:
        if kd_bin.find((x, y, zz))[2] < 1.3:
            return False
    return True


def in_stazione(p):
    return 34.0 < p.x < 41.0 and -51 < p.y < -21


cavatappi = [i for i in range(n) if U[i].z < 0.9 and abs(T[i].z) < 0.6 and 50 < pos[i].x < 58 and -12 < pos[i].y < 45 and pos[i].z < 8]
nel_cavatappi = set(cavatappi)
piloni = 0
prossimo = 0.0
for i in range(n):
    if L[i] < prossimo or i in nel_cavatappi:
        continue
    spina = pos[i] - U[i] * 0.5
    if U[i].z < 0.5 or in_stazione(pos[i]):
        continue
    cima = spina.z - 0.2
    if cima < 1.0 or not libero(spina.x, spina.y) or not nessun_binario_sopra(spina.x, spina.y, cima):
        continue
    plinto(spina.x, spina.y)
    colonna(spina.x, spina.y, 0.35, cima)
    piloni += 1
    prossimo = L[i] + 6

# giri della morte: gambe ai lati dove il binario è verticale, dal lato lontano dall'altra metà del giro
gambe = 0
ultimo = None
for i in range(n):
    if not (abs(T[i].z) > 0.97 and U[i].z < 0.3 and pos[i].z > 6):
        continue
    if ultimo is not None and (pos[i] - ultimo).length < 6:
        continue
    vicini = [p for (p, _, _) in kd_bin.find_range(pos[i], 15)]
    cx = sum(p.x for p in vicini) / len(vicini)
    spina = pos[i] - U[i] * 0.5
    lato = Vector((S[i].x, S[i].y, 0)).normalized()
    if lato.dot(Vector((spina.x - cx, 0, 0))) < 0:
        lato = -lato
    piede = spina + lato * 1.8
    plinto(piede.x, piede.y)
    colonna(piede.x, piede.y, 0.35, spina.z, 0.2)
    tirante(Vector((piede.x, piede.y, spina.z)), spina)
    gambe += 1
    ultimo = pos[i]

# cavatappi: portali (due colonne ai lati e una trave sopra) ogni 6 m, con un tirante fino alla spina quando passa vicino
portali = 0
if cavatappi:
    ys = [pos[i].y for i in cavatappi]
    xs = [pos[i].x for i in cavatappi]
    zs = [pos[i].z for i in cavatappi]
    ax_x = (max(xs) + min(xs)) / 2
    r = (max(xs) - min(xs)) / 2
    z_ax = (max(zs) + min(zs)) / 2
    trave = max(zs) + 1.3
    y = max(ys) - 3
    while y > min(ys) + 2:
        for sg in (-1, 1):
            xx = ax_x + sg * (r + 1.6)
            plinto(xx, y)
            colonna(xx, y, 0.35, trave, 0.2)
        barra(bm, Vector((ax_x - r - 1.8, y, trave)), Vector((ax_x + r + 1.8, y, trave)), Vector((0, 1, 0)), 0.3, 0.3, 0)
        # tirante verso la spina più vicina in questo punto
        j = min(cavatappi, key=lambda q: abs(pos[q].y - y))
        sp = pos[j] - U[j] * 0.5
        if sp.z > z_ax:
            tirante(Vector((sp.x, y, trave)), sp, 0.1)
        else:
            sg = 1 if sp.x > ax_x else -1
            tirante(Vector((ax_x + sg * (r + 1.6), y, sp.z)), sp, 0.1)
        portali += 1
        y -= 6
# elica finale (se c'è: ELICA = (cx, cy, R)): colonne tutt'attorno, fuori dal cerchio, con un braccio verso ogni
# passaggio del binario a quell'angolo (i passaggi sono uno sopra l'altro: sotto non ci va niente)
colonne_elica = 0
elica = globals().get('ELICA')
if elica:
    cx, cy, R = elica
    vicini = [i for i in range(n) if abs((pos[i].xy - Vector((cx, cy))).length - R) < 0.8 and pos[i].z < 9]
    for kk in range(8):
        a = kk * math.pi / 4
        d = Vector((math.cos(a), math.sin(a)))
        piede = Vector((cx, cy)) + d * (R + 1.7)
        if not (34.0 < piede.x < 59.5 and -59.5 < piede.y):
            continue
        sui = [i for i in vicini if (pos[i].xy - Vector((cx, cy))).normalized().dot(d) > math.cos(math.radians(8))]
        if not sui:
            continue
        # un punto per passaggio (raggruppati per altezza)
        passaggi = []
        for i in sorted(sui, key=lambda q: pos[q].z):
            if not passaggi or pos[i].z - pos[passaggi[-1]].z > 1.5:
                passaggi.append(i)
        cima = max(pos[i].z for i in passaggi)
        plinto(piede.x, piede.y)
        colonna(piede.x, piede.y, 0.35, cima - 0.3, 0.2)
        for i in passaggi:
            sp = pos[i] - U[i] * 0.5
            tirante(Vector((piede.x, piede.y, sp.z)), sp, 0.11)
        colonne_elica += 1
me = bpy.data.meshes.new('montagne_piloni')
me.materials.append(bpy.data.materials['acciaio_bianco'])
me.materials.append(bpy.data.materials['cemento_chiaro'])
bm.to_mesh(me)
bm.free()
sostituisci('montagne_piloni', me)
print('montagne russe: punti', n, 'lunghezza', round(total, 1), 'piloni', piloni, 'gambe dei giri', gambe, 'portali del cavatappi', portali, 'colonne dell\'elica', colonne_elica)
