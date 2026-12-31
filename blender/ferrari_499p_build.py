# Binotto GT, la Ferrari 499P (hypercar, categoria «Prototipi»). Costruita da zero, un pezzo alla volta a comando del proprietario.
# Una gabbia di punti che segue le misure lette sulla guida (altezze e larghezze a sezioni), poi suddivisa. Nessun pezzo e' preso
# dalla guida. Si lancia nel Blender aperto su ferrari-499p.blend: rifa' soltanto la raccolta FERRARI_499P.
# Muso verso -Y, ruote a terra (z = 0), assi a -1,574 e +1,574.
#
# - SOPRA: la pelle vista dall'alto, linee a x fissa dal muso alla coda (muso, cofano, abitacolo, pance, parafanghi, coda);
# - FASCIA: il giro attorno all'auto dal bordo di SOPRA al fondo;
# - poi i tagli netti: passaruota, bocca davanti, vuoto dietro; vetri appoggiati sopra. Tutti da rifinire nei passi dopo.
import math

import bpy
import bmesh
import numpy as np
from mathutils import Vector

NOME = 'FERRARI_499P'
SPOSTA = Vector((0, -.059, .07))  # dalle misure della guida all'auto: assi centrati, gomme a terra
ASSE_A, ASSE_P = -1.574, 1.574
RUOTA_A, RUOTA_P = (.351, .345, .815), (.362, .368, .823)  # raggio, larghezza, x del centro
ARCO_A, ARCO_P = .392, .402

raccolta = bpy.data.collections.get(NOME)
if raccolta is None:
    raccolta = bpy.data.collections.new(NOME)
    bpy.context.scene.collection.children.link(raccolta)
for o in list(raccolta.objects):
    me = o.data
    bpy.data.objects.remove(o)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)


def materiale(nome, colore, ruvido=.4, metallo=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    if m.node_tree is None:
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    m.diffuse_color = (*colore, 1)
    m.roughness, m.metallic = ruvido, metallo
    return m


VERNICE = materiale('f499_vernice', (.55, .56, .58), .3)
NERO = materiale('f499_nero', (.025, .026, .03), .6)
VETRO = materiale('f499_vetro', (.03, .035, .045), .08)
CERCHIO = materiale('f499_cerchio', (.10, .10, .11), .4, .5)
GOMMA = materiale('f499_gomma', (.03, .03, .032), .8)


def curva(K, V, q):  # passa per i punti senza gobbe
    n = len(K)
    if q <= K[0]:
        return V[0]
    if q >= K[-1]:
        return V[-1]
    i = next(k for k in range(n - 1) if K[k + 1] >= q)
    d = [(V[k + 1] - V[k]) / (K[k + 1] - K[k]) for k in range(n - 1)]

    def pend(k):
        if k in (0, n - 1):
            return d[0 if k == 0 else -1]
        if d[k - 1] * d[k] <= 0:
            return 0
        h0, h1 = K[k] - K[k - 1], K[k + 1] - K[k]
        w1, w2 = 2 * h1 + h0, h1 + 2 * h0
        return (w1 + w2) / (w1 / d[k - 1] + w2 / d[k])

    h = K[i + 1] - K[i]
    t = (q - K[i]) / h
    return ((2 * t**3 - 3 * t * t + 1) * V[i] + (t**3 - 2 * t * t + t) * h * pend(i)
            + (3 * t * t - 2 * t**3) * V[i + 1] + (t**3 - t * t) * h * pend(i + 1))


# --- SOPRA: altezza in millimetri per ogni y (righe) e x (colonne). I fori sopra le ruote per ora sono chiusi.
TX = (0, .1, .2, .3, .36, .42, .5, .6, .7, .8, .87, .93, .965)
TZ = {
    -2.47: (258, 257, 255, 256, 260, 264, 270, 280, 300, 350, 385, 415, 425),
    -2.42: (296, 293, 288, 282, 276, 272, 274, 282, 302, 350, 385, 415, 425),
    -2.32: (355, 351, 342, 335, 330, 326, 318, 300, 308, 350, 385, 415, 425),
    -2.22: (402, 397, 385, 378, 375, 371, 365, 356, 336, 352, 385, 415, 425),
    -2.12: (440, 435, 423, 415, 413, 410, 405, 399, 390, 371, 385, 415, 425),
    -2.02: (471, 467, 455, 447, 445, 442, 440, 434, 434, 434, 410, 415, 425),
    -1.92: (496, 492, 481, 473, 471, 469, 468, 476, 494, 498, 483, 440, 425),
    -1.82: (517, 513, 502, 493, 490, 488, 486, 526, 566, 577, 575, 547, 499),
    -1.72: (533, 529, 518, 502, 497, 495, 498, 570, 616, 636, 643, 621, 591),
    -1.62: (544, 541, 529, 515, 508, 503, 502, 580, 640, 667, 671, 656, 627),
    -1.52: (549, 547, 536, 525, 515, 510, 503, 585, 652, 680, 685, 666, 636),
    -1.42: (550, 548, 539, 530, 523, 516, 504, 588, 650, 676, 680, 658, 624),
    -1.32: (553, 552, 548, 537, 529, 519, 505, 594, 642, 662, 664, 636, 595),
    -1.22: (587, 580, 562, 543, 533, 522, 507, 585, 633, 644, 644, 609, 544),
    -1.12: (668, 655, 623, 551, 538, 527, 513, 545, 596, 614, 618, 581, 491),
    -1.02: (739, 729, 697, 619, 547, 533, 521, 517, 571, 592, 598, 562, 475),
    -.92: (796, 788, 758, 690, 622, 537, 524, 515, 545, 568, 574, 540, 460),
    -.86: (825, 820, 794, 732, 662, 540, 470, 465, 470, 470, 470, 455, 425),
    -.82: (844, 838, 815, 756, 686, 546, 446, 443, 441, 432, 424, 417, 400),
    -.72: (880, 875, 858, 820, 759, 583, 454, 451, 447, 439, 432, 426, 405),
    -.62: (908, 904, 885, 848, 778, 626, 463, 458, 455, 448, 441, 435, 419),
    -.52: (930, 926, 905, 862, 801, 627, 469, 464, 461, 456, 450, 445, 430),
    -.32: (952, 949, 923, 875, 825, 628, 477, 473, 472, 469, 465, 461, 448),
    -.12: (953, 951, 928, 881, 831, 642, 481, 479, 478, 477, 474, 470, 458),
    .08: (948, 942, 918, 861, 823, 629, 480, 481, 481, 481, 480, 477, 466),
    .18: (945, 938, 913, 858, 804, 593, 480, 482, 483, 484, 483, 481, 470),
    .28: (940, 930, 897, 845, 777, 558, 480, 483, 485, 486, 486, 485, 475),
    .38: (930, 918, 884, 825, 747, 534, 481, 484, 486, 489, 490, 490, 480),
    .48: (918, 903, 864, 806, 688, 509, 480, 484, 488, 491, 494, 494, 485),
    .58: (906, 888, 841, 777, 662, 489, 478, 483, 488, 493, 496, 497, 490),
    .68: (900, 878, 816, 744, 617, 477, 476, 483, 489, 495, 498, 501, 494),
    .78: (885, 856, 790, 714, 550, 472, 475, 483, 491, 497, 501, 504, 498),
    .88: (862, 813, 761, 676, 496, 467, 472, 482, 504, 518, 525, 529, 513),
    .98: (833, 772, 727, 623, 470, 460, 466, 479, 536, 560, 568, 566, 532),
    1.08: (796, 734, 690, 555, 454, 452, 457, 487, 575, 603, 611, 603, 551),
    1.18: (756, 698, 651, 480, 444, 443, 447, 525, 612, 632, 653, 642, 570),
    1.28: (713, 663, 610, 452, 434, 434, 438, 558, 632, 665, 691, 682, 612),
    1.38: (669, 628, 569, 434, 424, 423, 430, 575, 660, 700, 718, 711, 660),
    1.48: (624, 593, 526, 421, 414, 412, 423, 575, 676, 722, 735, 728, 689),
    1.58: (581, 558, 484, 409, 403, 401, 413, 562, 680, 733, 742, 736, 700),
    1.68: (543, 522, 432, 398, 393, 389, 399, 545, 676, 734, 742, 738, 696),
    1.78: (507, 487, 417, 388, 382, 378, 385, 520, 660, 722, 730, 724, 679),
    1.88: (470, 455, 404, 378, 371, 366, 372, 490, 635, 700, 708, 696, 644),
    1.98: (434, 424, 386, 361, 354, 350, 353, 450, 595, 662, 670, 645, 569),
    2.08: (398, 390, 362, 338, 329, 322, 322, 410, 535, 615, 624, 576, 490),
    2.18: (375, 370, 350, 327, 317, 310, 306, 380, 490, 575, 584, 520, 440),
    2.28: (366, 365, 353, 332, 322, 315, 308, 366, 465, 548, 560, 500, 420),
    2.38: (364, 365, 350, 329, 319, 312, 311, 358, 448, 536, 545, 485, 410),
    2.45: (364, 365, 350, 329, 319, 312, 311, 356, 444, 532, 540, 480, 405),
}
TY = sorted(TZ)
# Il piede dell'abitacolo e del cofano motore si stringe verso la coda: le linee lo seguono (s = x come se il piede fosse sempre a PIEDE)
PIEDE = .47
BY = (0, .10, .28, .48, .68, .88, 1.08, 1.28, 1.48, 1.68, 1.9, 2.45)
BX = (.47, .47, .45, .425, .395, .365, .335, .300, .265, .240, .230, .230)
FUORI = .963


def larga(s, y):  # da s alla x vera
    b = curva(BY, BX, y)
    return s * b / PIEDE if s <= PIEDE else b + (s - PIEDE) / (FUORI - PIEDE) * (FUORI - b)


LS = (0, .05, .1, .145, .2, .25, .3, .34, .375, .41, .44, .47, .51, .56, .61, .66, .71, .76, .81, .87, .93, .965)
COLONNE = [[curva(TX, [z / 1000 for z in TZ[y]], larga(s, y)) for y in TY] for s in LS]
# la bolla dell'aria sul tetto (dritta davanti, si fonde nel cofano): altezza al centro
BOLLA = ((-.06, 1.060), (.08, 1.060), (.18, 1.049), (.28, 1.034), (.38, 1.017), (.48, .998), (.58, .977), (.68, .953), (.78, .923),
         (.88, .886), (.98, .846), (1.08, .804))


def sopra(x, y):  # x e' la linea s
    z = curva(LS, [curva(TY, c, y) for c in COLONNE], x)
    if y < -.065 or y > 1.08 or x > .165:
        return z
    t = curva([a for a, _ in BOLLA], [b for _, b in BOLLA], y) - (.004 if x > .09 else 0) - (.008 if x > .13 else 0)
    fine = min(1, max(0, (1.08 - y) / .45))
    return max(z, z + (t - z) * fine) if x < .15 else z


# pianta: dove finisce il muso (y) per ogni x, dove finisce la fiancata (x) per ogni y
MX = (0, .1, .2, .3, .37, .5, .62, .75, .83, .9, .945, .962)
MY = (-2.465, -2.461, -2.452, -2.436, -2.42, -2.38, -2.32, -2.22, -2.12, -2.02, -1.94, -1.88)
LY = (-1.88, -1.7, -1.5, -1.3, -1.1, -.95, -.8, -.4, .1, .6, 1.0, 1.4, 1.8, 1.98, 2.08, 2.18, 2.28, 2.38, 2.45)
LX = (.962, .962, .962, .962, .968, .966, .963, .963, .963, .965, .970, .968, .965, .950, .935, .918, .902, .886, .876)
Y_FISSA = -1.80
XC = [0, .05, .1, .145, .160, .2, .25, .3, .34, .375, .41, .445, .49, .54, .59, .64, .69, .74, .79, .835, .875, .91, .94, .963]
T_MUSO = [0, .035, .1, .2, .32, .45, .6, .8]
YC = [Y_FISSA + .06 * i for i in range(29)]  # fino a -0,12
YC += [-.068, -.058] + [.0 + .06 * i for i in range(41)] + [2.445]
J = len(XC) - 1
righe = len(T_MUSO) + len(YC)


def punto(i, j):
    x = XC[j]
    if i < len(T_MUSO):
        x = x * .962 / XC[J]
        y0 = curva(MX, MY, x)
        y = y0 + (Y_FISSA - y0) * T_MUSO[i]
    else:
        y = YC[i - len(T_MUSO)]
        return Vector((larga(x, y) * curva(LY, LX, y) / XC[J], y, sopra(x * curva(LY, LX, y) / XC[J], y)))
    return Vector((x, y, sopra(x, y)))


P = {}  # chiave -> posizione (meta' con x positiva, l'altra e' uno specchio)
for i in range(righe):
    for j in range(J + 1):
        P['s', i, j] = punto(i, j)

# distende le ondulazioni tra una sezione e l'altra: ogni punto resta vicino alla sua misura, le linee diventano dolci
MORBIDO, N = .30, righe * (J + 1)
A, b = np.zeros((N, N)), np.zeros(N)
for i in range(righe):
    for j in range(J + 1):
        n, p = i * (J + 1) + j, P['s', i, j]
        netto = -.98 < p.y < -.76 and XC[j] > .44 or -.13 < p.y < .10 and XC[j] < .19 or i in (0, righe - 1) or j == J
        w = 60 if netto else .35 if p.y > -.7 else 1
        A[n, n] += w
        b[n] += w * p.z
        for a, d in (((i, j - 1), (i, j + 1)), ((i - 1, j), (i + 1, j))):
            if min(a) < 0 or d[0] >= righe or d[1] > J:
                if j or a[1] >= 0:
                    continue
                a = d  # sull'asse l'altra meta' e' uno specchio
            h0, h1 = (p - P[('s', *a)]).length, (p - P[('s', *d)]).length
            k0, k1 = h1 / (h0 + h1), h0 / (h0 + h1)
            r = {}
            for m, q in ((n, 1), (a[0] * (J + 1) + a[1], -k0), (d[0] * (J + 1) + d[1], -k1)):
                r[m] = r.get(m, 0) + q
            for m, q in r.items():
                for m2, q2 in r.items():
                    A[m, m2] += MORBIDO * 10 * q * q2
z = np.linalg.solve(A, b)
for i in range(righe):
    for j in range(J + 1):
        P['s', i, j].z = float(z[i * (J + 1) + j])

# --- FASCIA: x della fiancata in millimetri alle varie altezze; il muso e la coda scendono quasi dritti
FZ = (.02, .12, .20, .28, .36, .44, .52, .60, .66)
FX = {
    -1.88: (952, 955, 957, 958, 958, 960, 960, 958, 950),
    -1.30: (958, 960, 962, 963, 964, 965, 964, 960, 945),
    -1.12: (978, 985, 985, 984, 982, 978, 966, 940, 930),
    -.92: (965, 968, 968, 968, 968, 964, 950, 930, 920),
    -.72: (972, 977, 975, 977, 976, 966, 950, 930, 920),
    -.42: (994, 998, 992, 990, 988, 968, 950, 930, 920),
    -.12: (955, 962, 972, 993, 991, 978, 950, 930, 920),
    .28: (920, 924, 930, 970, 988, 985, 955, 930, 920),
    .58: (928, 934, 938, 956, 984, 989, 955, 930, 920),
    .88: (985, 990, 984, 966, 983, 990, 960, 930, 920),
    1.28: (988, 990, 990, 990, 992, 992, 986, 970, 950),
    1.68: (985, 987, 988, 988, 989, 990, 988, 983, 975),
    1.98: (978, 982, 982, 981, 980, 978, 972, 952, 930),
    2.18: (950, 951, 948, 944, 940, 933, 922, 905, 890),
    2.45: (872, 880, 884, 882, 880, 876, 866, 850, 840),
}
FY = sorted(FX)
FCOL = [[FX[y][k] / 1000 for y in FY] for k in range(len(FZ))]
giro = [('s', 0, j) for j in range(J)] + [('s', i, J) for i in range(righe)] + [('s', righe - 1, j) for j in range(J - 1, -1, -1)]
FILE = (.06, .2, .4, .62, .83, 1)
FONDO = .02
for g, k in enumerate(giro):
    p = P[k]
    for r, t in enumerate(FILE):
        z = p.z + (FONDO - p.z) * t
        if k[1] == 0 and k[2] < J:  # muso: rientra appena scendendo
            q = Vector((p.x, p.y + .10 * t * t * (1 - p.x) + .004 * t, z))
            q.y -= .006 if r == 0 else 0
        elif k[1] == righe - 1 and k[2] < J:  # coda
            q = Vector((p.x, p.y + .006 - .03 * t, z))
        else:
            f = curva(FZ, [curva(FY, c, p.y) for c in FCOL], z)
            q = Vector((max(f, p.x - .02) if t < .3 else f, p.y, z))
        P['f', r, g] = q

facce = []
for i in range(righe - 1):
    for j in range(J):
        facce.append((('s', i, j), ('s', i, j + 1), ('s', i + 1, j + 1), ('s', i + 1, j)))
prec = giro
for r in range(len(FILE)):
    fila = [('f', r, g) for g in range(len(giro))]
    for g in range(len(giro) - 1):
        facce.append((prec[g], fila[g], fila[g + 1], prec[g + 1]))
    prec = fila


def rete(nome, me, *mat, liscio=True):
    o = bpy.data.objects.new(nome, me)
    raccolta.objects.link(o)
    for m in mat:
        me.materials.append(m)
    if liscio:
        me.shade_smooth()
    return o


def scolpita(o):  # applica i modificatori
    d = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(d), depsgraph=d)
    vecchia = o.data
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(vecchia)
    me.name = o.name


# meta' destra e sinistra insieme, suddivise; poi il fondo piatto
bm = bmesh.new()
V = {}
for lato in (1, -1):
    for k, p in P.items():
        if lato < 0 and p.x < 1e-6:
            V[lato, k] = V[1, k]
        else:
            V[lato, k] = bm.verts.new((p.x * lato, p.y, p.z))
    for f in facce:
        v = [V[lato, k] for k in f]
        bm.faces.new(v if lato > 0 else v[::-1])
bm.normal_update()
if next(f for f in bm.faces if f.calc_center_median().z > .9).normal.z < 0:
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
me = bpy.data.meshes.new('carrozzeria')
bm.to_mesh(me)
bm.free()
corpo = rete('carrozzeria', me, VERNICE, NERO)
s = corpo.modifiers.new('s', 'SUBSURF')
s.levels = s.render_levels = 2
bpy.context.view_layer.update()
scolpita(corpo)
bm = bmesh.new()
bm.from_mesh(corpo.data)
bordo = [e for e in bm.edges if e.is_boundary]
bmesh.ops.contextual_create(bm, geom=bordo)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
bmesh.ops.translate(bm, verts=bm.verts, vec=SPOSTA)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
if bm.calc_volume(signed=True) < 0:
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
bm.to_mesh(corpo.data)
bm.free()


# --- TAGLI provvisori
def attrezzo(bm):
    me = bpy.data.meshes.new('attrezzo')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(VERNICE)
    me.materials.append(NERO)
    for f in me.polygons:
        f.material_index = 1
    o = bpy.data.objects.new('attrezzo', me)
    raccolta.objects.link(o)
    return o


def taglia(o, a, come='DIFFERENCE', metodo='EXACT'):
    m = o.modifiers.new('b', 'BOOLEAN')
    m.operation, m.solver, m.object = come, metodo, a
    bpy.context.view_layer.update()
    scolpita(o)
    me = a.data
    bpy.data.objects.remove(a)
    bpy.data.meshes.remove(me)


def cilindro(x0, x1, y, z, r, n=160):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=1)
    for v in bm.verts:
        v.co = (x0 + (v.co.z + .5) * (x1 - x0), y + v.co.y, z + v.co.x)
    return bm


def scatola(a, b):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = [a[i] + (v.co[i] + .5) * (b[i] - a[i]) for i in range(3)]
    return bm


def pozzetto(lato, x0, x1, y0, y1):  # apertura sopra la ruota, coi bordi tondi, vista dall'alto
    bm = bmesh.new()
    cx, cy, ax, ay = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    giro_ = []
    for n in range(72):
        t = 2 * math.pi * n / 72
        u, v = math.cos(t), math.sin(t)
        giro_.append((lato * (cx + ax * math.copysign(abs(u) ** .62, u)), cy + ay * math.copysign(abs(v) ** .62, v)))
    a = [bm.verts.new((x, y, .45)) for x, y in giro_]
    b = [bm.verts.new((x, y, 1.0)) for x, y in giro_]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for n in range(72):
        k = (n + 1) % 72
        bm.faces.new((a[n], b[n], b[k], a[k]))
    return bm


for lato in (1, -1):
    for asse, (r, _, _), (y0, y1) in ((ASSE_A, RUOTA_A, (-1.80, -1.33)), (ASSE_P, RUOTA_P, (1.33, 1.94))):
        taglia(corpo, attrezzo(cilindro(lato * .62, lato * .78, asse, r, r + .012)))
        taglia(corpo, attrezzo(pozzetto(lato, .585, .772, y0, y1)))
taglia(corpo, attrezzo(scatola((-.63, -2.7, -.1), (.63, -2.02, .272))))
taglia(corpo, attrezzo(scatola((-.62, 2.02, -.1), (.62, 2.7, .325))))
taglia(corpo, attrezzo(scatola((-1.2, 1.75, -.1), (1.2, 2.7, .185))))

for lato in (1, -1):
    for asse, r, arco in ((ASSE_A, RUOTA_A[0], ARCO_A), (ASSE_P, RUOTA_P[0], ARCO_P)):
        taglia(corpo, attrezzo(cilindro(lato * .775, lato * 1.2, asse, r, arco)), metodo='FLOAT')  # EXACT lascia la pelle sul foro
for lato in (1, -1):
    for asse in (ASSE_A, ASSE_P):
        ok, dove, _, _ = corpo.ray_cast(Vector((lato * 2, asse + .08, .36)), Vector((-lato, 0, 0)))
        assert not ok or abs(dove.x) < .80, 'passaruota chiuso'

# --- VETRI: il pezzo di pelle dentro al contorno, appena sopra la vernice
PARABREZZA = [(0, -1.262), (.10, -1.262), (.19, -1.235), (.225, -1.262), (.27, -1.225), (.345, -1.08), (.385, -.93), (.394, -.84),
              (.388, -.79), (.372, -.765), (.35, -.768), (.32, -.788), (.28, -.817), (.24, -.841), (.20, -.861), (.15, -.880),
              (.10, -.892), (.05, -.898), (0, -.90)]  # x, y sulla guida
FINESTRINO = [(-.572, .628), (-.325, .628), (-.275, .690), (-.045, .690), (-.045, .812), (-.51, .812)]  # y, z sulla guida


def lastra(nome, contorno, posto):
    bm = bmesh.new()
    a = [bm.verts.new(posto(p, 0) + SPOSTA) for p in contorno]
    b = [bm.verts.new(posto(p, 1) + SPOSTA) for p in contorno]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(a)):
        k = (i + 1) % len(a)
        bm.faces.new((a[i], b[i], b[k], a[k]))
    att = attrezzo(bm)
    o = bpy.data.objects.new(nome, corpo.data.copy())
    raccolta.objects.link(o)
    taglia(o, att, 'INTERSECT')
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1], context='FACES')
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * .0025
    for f in bm.faces:
        f.material_index = 0
        f.smooth = True
    bm.to_mesh(o.data)
    bm.free()
    o.data.materials.clear()
    o.data.materials.append(VETRO)


tutto = PARABREZZA + [(-x, y) for x, y in PARABREZZA[-2:0:-1]]
lastra('parabrezza', tutto, lambda p, t: Vector((p[0], p[1], .50 + .7 * t)))
for nome, lato in (('finestrino_S', 1), ('finestrino_D', -1)):
    lastra(nome, FINESTRINO, lambda p, t: Vector((lato * (.22 + .3 * t), p[0], p[1])))

# --- RUOTE provvisorie
for nome, lato, y, (r, largo, x) in (('AS', 1, ASSE_A, RUOTA_A), ('AD', -1, ASSE_A, RUOTA_A), ('PS', 1, ASSE_P, RUOTA_P),
                                     ('PD', -1, ASSE_P, RUOTA_P)):
    profilo = [(-largo / 2, r * .62), (-largo / 2, r * .90), (-largo / 2 + .03, r), (largo / 2 - .03, r), (largo / 2, r * .90),
               (largo / 2, r * .62), (largo / 2 - .03, r * .60), (largo / 2 - .05, 0.0)]
    bm = bmesh.new()
    N = 96
    giri = [[bm.verts.new((lato * a, b * math.cos(2 * math.pi * n / N), b * math.sin(2 * math.pi * n / N))) for n in range(N)]
            for a, b in profilo[:-1]]
    for g0, g1 in zip(giri, giri[1:]):
        for n in range(N):
            bm.faces.new((g0[n], g0[(n + 1) % N], g1[(n + 1) % N], g1[n]))
    for g, a in ((giri[-1], lato * profilo[-1][0]), (giri[0], lato * profilo[0][0])):
        centro = bm.verts.new((a, 0, 0))
        for n in range(N):
            bm.faces.new((g[n], g[(n + 1) % N], centro))
    for f in bm.faces:
        f.material_index = int(max((v.co.yz).length for v in f.verts) < r * .63)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('prova_ruota_' + nome)
    bm.to_mesh(me)
    bm.free()
    o = rete('prova_ruota_' + nome, me, GOMMA, CERCHIO, liscio=False)
    o.location = (lato * x, y, r)
