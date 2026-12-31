# Binotto GT, la Ferrari 499P (hypercar, categoria «Prototipi»). Costruita da zero, un pezzo alla volta a comando del proprietario.
# Una gabbia di punti che segue le misure lette sulla guida (altezze e larghezze a sezioni), poi suddivisa. Nessun pezzo e' preso
# dalla guida. Si lancia nel Blender aperto su ferrari-499p.blend: rifa' soltanto la raccolta FERRARI_499P.
# Muso verso -Y, ruote a terra (z = 0), assi a -1,574 e +1,574.
#
# Due gusci, come nell'auto vera: MUSO (cofano e parafanghi davanti, che finiscono netti) e CORPO (abitacolo, pance, parafanghi dietro
# e coda), che parte da sotto al muso. Per ognuno:
# - SOPRA: la pelle vista dall'alto, linee dal muso alla coda; FASCIA: il giro attorno, dal bordo di SOPRA al fondo;
# - poi i tagli netti: passaruota, bocca, fiancata scavata, coda vuota.
# Splitter, fondo, estrattore, pinna, ala, specchietti, vetri e ruote sono volumi giusti di misura ma ancora senza dettagli.
import math

import bpy
import bmesh
import numpy as np
from mathutils import Vector

NOME = 'FERRARI_499P'
SPOSTA = Vector((0, -.059, .07))  # dalle misure della guida all'auto: assi centrati, gomme a terra
ASSE_A, ASSE_P = -1.574, 1.574
RUOTA_A, RUOTA_P = (.351, .345, .815), (.362, .368, .823)  # raggio, larghezza, x del centro
ARCO_A, ARCO_P = .388, .398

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
SPECCHIO = materiale('f499_specchio', (.55, .60, .66), .03, 1.0)
LUCE = materiale('f499_luce', (.9, .92, .95), .2)
CARBONIO = materiale('f499_carbonio', (.045, .047, .052), .45)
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
_f = (446, 443, 441, 432, 424, 417, 400)  # la pancia, sotto al muso
T_CORPO = {y: r for y, r in TZ.items() if y > -.85}
T_CORPO.update({
    -1.40: (430, 428, 425, 425, 425, 425) + _f,
    -1.32: (512, 500, 440, 425, 425, 425) + _f,
    -1.22: (587, 578, 530, 440, 425, 425) + _f,
    -1.12: (668, 655, 616, 536, 455, 430) + _f,
    -1.02: (739, 729, 697, 614, 530, 440) + _f,
    -.92: (796, 788, 758, 690, 618, 508) + _f,
})
T_MUSO_Z = {y: r for y, r in TZ.items() if y < -1.25}
T_MUSO_Z.update({  # il cofano sotto all'abitacolo
    -1.22: (552, 549, 542, 534, 529, 521, 507, 585, 633, 644, 644, 609, 544),
    -1.12: (550, 547, 541, 533, 528, 523, 512, 545, 600, 622, 626, 590, 510),
    -1.02: (547, 545, 539, 531, 526, 521, 517, 524, 574, 602, 608, 574, 500),
    -.92: (545, 543, 537, 529, 524, 519, 515, 516, 550, 582, 590, 560, 490),
    -.78: (543, 541, 535, 527, 522, 517, 513, 512, 536, 564, 572, 545, 480),
})
# Il piede dell'abitacolo e del cofano motore si stringe verso la coda: le linee lo seguono (s = x come se il piede fosse sempre a PIEDE)
PIEDE = .47
BY = (0, .10, .28, .48, .68, .88, 1.08, 1.28, 1.48, 1.68, 1.9, 2.45)
BX = (.47, .47, .45, .425, .395, .365, .335, .300, .265, .240, .230, .230)
FUORI = .963


def larga(s, y):  # da s alla x vera
    b = curva(BY, BX, y)
    return s * b / PIEDE if s <= PIEDE else b + (s - PIEDE) / (FUORI - PIEDE) * (FUORI - b)


LS = (0, .05, .1, .145, .2, .25, .3, .34, .375, .41, .44, .47, .51, .56, .61, .66, .71, .76, .81, .87, .93, .965)


def colonne(T):
    return sorted(T), [[curva(TX, [z / 1000 for z in T[y]], larga(s, y)) for y in sorted(T)] for s in LS]


C_MUSO, C_CORPO = colonne(T_MUSO_Z), colonne(T_CORPO)
# la bolla dell'aria sul tetto (dritta davanti, si fonde nel cofano): altezza al centro
BOLLA = ((-.06, 1.060), (.08, 1.060), (.18, 1.049), (.28, 1.034), (.38, 1.017), (.48, .998), (.58, .977), (.68, .953), (.78, .923),
         (.88, .886), (.98, .846), (1.08, .804))


def sopra(x, y, C=C_CORPO):  # x e' la linea s
    z = curva(LS, [curva(C[0], c, y) for c in C[1]], x)
    if C is C_MUSO or y < -.065 or y > 1.08 or x > .165:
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
XC = [0, .05, .1, .145, .160, .2, .25, .3, .34, .375, .41, .44, .458, .476, .50, .54, .59, .64, .69, .74, .79, .835, .875, .91, .94, .963]
T_MUSO = [0, .035, .1, .2, .32, .45, .6, .8]
J = len(XC) - 1

# --- FASCIA: x della fiancata in millimetri alle varie altezze; il muso e la coda scendono quasi dritti
FZ = (.02, .12, .20, .28, .36, .44, .52, .60, .66)
FX = {
    -1.88: (952, 955, 957, 958, 958, 960, 960, 958, 950),
    -1.30: (958, 960, 962, 963, 964, 965, 964, 960, 945),
    -1.12: (966, 970, 972, 972, 972, 970, 964, 940, 930),
    -.92: (965, 968, 968, 968, 968, 964, 950, 930, 920),
    -.72: (972, 977, 977, 977, 976, 966, 950, 930, 920),
    -.42: (992, 994, 992, 990, 988, 968, 950, 930, 920),
    -.12: (990, 993, 993, 993, 991, 978, 950, 930, 920),
    .28: (988, 990, 990, 990, 988, 985, 955, 930, 920),
    .58: (986, 988, 988, 988, 987, 986, 955, 930, 920),
    .88: (986, 990, 988, 985, 985, 988, 960, 930, 920),
    1.28: (988, 990, 990, 990, 992, 992, 986, 970, 950),
    1.68: (985, 987, 988, 988, 989, 990, 988, 983, 975),
    1.98: (978, 982, 982, 981, 980, 978, 972, 952, 930),
    2.18: (950, 951, 948, 944, 940, 933, 922, 905, 890),
    2.45: (872, 880, 884, 882, 880, 876, 866, 850, 840),
}
FY = sorted(FX)
FCOL = [[FX[y][k] / 1000 for y in FY] for k in range(len(FZ))]
FILE = (.05, .15, .32, .5, .68, .84, .95, 1)
FONDO = .02
MORBIDO = .30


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


def svaso(z):  # z da terra
    return .045 * max(0, 1 - z / .55) ** 1.3


def guscio(nome, C, YC, col_muso):
    capo = len(T_MUSO) if col_muso else 0
    righe = capo + len(YC)
    P = {}  # chiave -> posizione (meta' con x positiva, l'altra e' uno specchio)
    for i in range(righe):
        for j, x in enumerate(XC):
            if i < capo:
                x = x * .962 / XC[J]
                y0 = curva(MX, MY, x)
                y = y0 + (Y_FISSA - y0) * T_MUSO[i]
                P['s', i, j] = Vector((x, y, sopra(x, y, C)))
            else:
                y = YC[i - capo]
                q = curva(LY, LX, y) / XC[J]
                P['s', i, j] = Vector((larga(x, y) * q, y, sopra(x * q, y, C)))
    # distende le ondulazioni tra una sezione e l'altra: ogni punto resta vicino alla sua misura, le linee diventano dolci
    N = righe * (J + 1)
    A, b = np.zeros((N, N)), np.zeros(N)
    for i in range(righe):
        for j in range(J + 1):
            n, p = i * (J + 1) + j, P['s', i, j]
            netto = not col_muso and -.13 < p.y < .10 and XC[j] < .19 or i in (0, righe - 1) or j == J
            w = 60 if netto else .35 if p.y > .1 else 2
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

    giro = [('s', 0, j) for j in range(J)] + [('s', i, J) for i in range(righe)] + [('s', righe - 1, j) for j in range(J - 1, -1, -1)]
    for g, k in enumerate(giro):
        p = P[k]
        for r, t in enumerate(FILE):
            z = p.z + (FONDO - p.z) * t
            if k[1] == 0 and k[2] < J:  # davanti: rientra appena scendendo
                q = Vector((p.x, p.y + (.10 * t * t * (1 - p.x) + .004 * t if col_muso else 0) - (.006 if r == 0 else 0), z))
            elif k[1] == righe - 1 and k[2] < J:  # coda
                q = Vector((p.x, p.y + .006 - .03 * t, z))
            else:
                f = curva(FZ, [curva(FY, c, p.y) for c in FCOL], z)
                if not col_muso:
                    f -= .035 * min(1, max(0, (-.72 - p.y) / .22))  # la pancia nasce da dietro al parafango
                else:  # la lama dietro alla ruota si apre verso terra
                    f += svaso(z + SPOSTA.z) * min(1, max(0, (p.y + 1.36) / .14))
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
    bm = bmesh.new()
    V = {}
    for lato in (1, -1):
        for k, p in P.items():
            V[lato, k] = V[1, k] if lato < 0 and p.x < 1e-6 else bm.verts.new((p.x * lato, p.y, p.z))
        for f in facce:
            v = [V[lato, k] for k in f]
            bm.faces.new(v if lato > 0 else v[::-1])
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = rete(nome, me, VERNICE, NERO)
    m = o.modifiers.new('s', 'SUBSURF')
    m.levels = m.render_levels = 2
    bpy.context.view_layer.update()
    scolpita(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.contextual_create(bm, geom=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bmesh.ops.translate(bm, verts=bm.verts, vec=SPOSTA)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


muso = guscio('muso', C_MUSO, [Y_FISSA + .06 * i for i in range(18)], True)
corpo = guscio('corpo', C_CORPO, [-1.39 + .055 * i for i in range(24)] + [-.068, -.058] + [.06 * i for i in range(41)] + [2.445], False)


# --- TAGLI. Da qui le misure sono quelle dell'auto (assi centrati, terra a z = 0)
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


def misura(me):  # volume e bordi rimasti aperti
    bm = bmesh.new()
    bm.from_mesh(me)
    r = bm.calc_volume(), sum(e.is_boundary for e in bm.edges)
    bm.free()
    return r


def taglia(o, a, come='DIFFERENCE', metodo='EXACT'):
    # a volte un metodo butta via il pezzo o lo lascia aperto: si guarda il risultato e se serve si riprova con un altro
    prima = misura(o.data)[0]
    m = o.modifiers.new('b', 'BOOLEAN')
    m.operation, m.object = come, a
    for quale in dict.fromkeys((metodo, 'EXACT', 'MANIFOLD', 'FLOAT')):
        m.solver = quale
        bpy.context.view_layer.update()
        if come != 'DIFFERENCE':
            break
        d = bpy.context.evaluated_depsgraph_get()
        prova = bpy.data.meshes.new_from_object(o.evaluated_get(d), depsgraph=d)
        dopo, aperti = misura(prova)
        bpy.data.meshes.remove(prova)
        if prima * .55 < dopo < prima * 1.0005 and aperti < 8:
            break
    else:
        raise RuntimeError('taglio non riuscito su ' + o.name)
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


def prisma(contorno, posto):  # contorno chiuso, tirato tra posto(p, 0) e posto(p, 1)
    bm = bmesh.new()
    a = [bm.verts.new(posto(p, 0)) for p in contorno]
    b = [bm.verts.new(posto(p, 1)) for p in contorno]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(a)):
        k = (i + 1) % len(a)
        bm.faces.new((a[i], b[i], b[k], a[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def di_fianco(contorno, x0, x1):  # contorno (y, z) tirato in larghezza
    return prisma(contorno, lambda p, t: Vector((x0 + (x1 - x0) * t, p[0], p[1])))


def giro(punti, n=8):  # contorno chiuso e morbido che passa per i punti
    out = []
    N = len(punti)
    for i in range(N):
        a, b, c_, d = (Vector(punti[(i + k) % N]) for k in (-1, 0, 1, 2))
        for k in range(n):
            t = k / n
            out.append((b * 2 + (c_ - a) * t + (a * 2 - b * 5 + c_ * 4 - d) * t * t + (b * 3 - a - c_ * 3 + d) * t ** 3) / 2)
    return out


def quota(o, x, y):  # altezza della pelle di o in quel punto
    ok, dove, _, _ = o.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))
    return dove.z if ok else None


def conca(o, contorno, fondo, anelli=10, colore=1, bordo=.014):  # scava dentro al contorno: fondo(s, y) = profondita', s = 0 al centro e 1 sul bordo
    cx, cy = sum(p[0] for p in contorno) / len(contorno), sum(p[1] for p in contorno) / len(contorno)
    n = len(contorno)
    bm = bmesh.new()
    cima = [bm.verts.new((p[0], p[1], 1.4)) for p in contorno]
    prec, centro = cima, None
    for a in range(anelli + 1):
        s_ = (1 - a / anelli) ** .6
        if a == anelli:
            centro = bm.verts.new((cx, cy, quota(o, cx, cy) - fondo(0, cy)))
            break
        fila = []
        for p in contorno:
            x, y = cx + (p[0] - cx) * s_, cy + (p[1] - cy) * s_
            fila.append(bm.verts.new((x, y, quota(o, x, y) - fondo(s_, y) + (-bordo if a == 0 else 0))))
        for k in range(n):
            bm.faces.new((prec[k], prec[(k + 1) % n], fila[(k + 1) % n], fila[k]))
        prec = fila
    for k in range(n):
        bm.faces.new((prec[k], prec[(k + 1) % n], centro))
    bm.faces.new(cima[::-1])
    att = attrezzo(bm)
    for f in att.data.polygons:
        f.material_index = colore
        f.use_smooth = True
    taglia(o, att)


def sotto_pelle(o, xs, ys, spesso):  # svuota sotto alla pelle di o, lasciandola spessa cosi'
    bm = bmesh.new()
    g = [[(bm.verts.new((x, y, quota(o, x, min(y, -.905)) - spesso)), bm.verts.new((x, y, -.1))) for y in ys] for x in xs]
    A_, B_ = len(xs) - 1, len(ys) - 1
    for k in (0, 1):
        for a in range(A_):
            for b in range(B_):
                bm.faces.new((g[a][b][k], g[a + 1][b][k], g[a + 1][b + 1][k], g[a][b + 1][k]))
    for a in range(A_):
        for b in (0, B_):
            bm.faces.new((g[a][b][0], g[a + 1][b][0], g[a + 1][b][1], g[a][b][1]))
    for b in range(B_):
        for a in (0, A_):
            bm.faces.new((g[a][b][0], g[a][b + 1][0], g[a][b + 1][1], g[a][b][1]))
    return attrezzo(bm)


# dietro alla ruota il muso e' solo pelle: un arco vuoto sopra alla pancia e, verso l'abitacolo, un labbro sottile con sotto un condotto.
# Fra i due resta un montante. Il bordo dietro va in diagonale: lama a -1,045, punta del montante a -0,882.
def tratto(a, b, n):
    return [a + (b - a) * k / n for k in range(n + 1)]


for lato in (1, -1):
    vuoti = [sotto_pelle(muso, [lato * x for x in tratto(.712, .950, 16)], tratto(-1.34, -.6, 24), .010),
             sotto_pelle(muso, [lato * x for x in tratto(.02, .686, 24)], tratto(-1.20, -.6, 20), .010),
             attrezzo(prisma([(.90, -.1)] + [(.951 + svaso(z), z) for z in tratto(0, .46, 10)] + [(.90, .46)],
                             lambda p, t: Vector((lato * p[0], -1.34 + .74 * t, p[1]))))]
    for a in vuoti:
        taglia(muso, a)
    BORDO = [(1.3, -1.045), (.935, -1.045), (.895, -1.034), (.855, -1.012), (.807, -.978), (.765, -.942), (.730, -.905), (.712, -.884),
             (.686, -.884), (.685, -.911), (.56, -.900), (.426, -.887), (.0, -.887), (.0, -.5), (1.3, -.5)]
    att = attrezzo(prisma(BORDO, lambda p, t: Vector((lato * p[0], p[1], -.2 + 1.5 * t))))
    for f in att.data.polygons:
        f.material_index = 0  # bordo in tinta
    taglia(muso, att)
for f in muso.data.polygons:  # anche i fianchi del montante
    if f.center.y > -1.06 and .684 < abs(f.center.x) < .714:
        f.material_index = 0
# bocca: il labbro segue il muso, ai lati restano i blocchi dei fari
BOCCA = [(0, .285), (.15, .289), (.30, .300), (.45, .320), (.57, .342), (.645, .362), (.665, .345), (.660, .25), (.640, .12), (.625, -.1)]
taglia(muso, attrezzo(prisma(BOCCA + [(-x, z) for x, z in BOCCA[:0:-1]], lambda p, t: Vector((p[0], -2.8 + .85 * t, p[1])))))

# aperture sopra le ruote: a goccia, la punta davanti; una conca nera scende verso la gomma, dietro resta l'arco
GOCCIA_A = [(.72, -2.08), (.635, -2.02), (.575, -1.92), (.545, -1.78), (.54, -1.60), (.543, -1.42), (.550, -1.315), (.575, -1.282),
            (.64, -1.276), (.70, -1.275), (.77, -1.276), (.832, -1.282), (.856, -1.315), (.860, -1.42), (.862, -1.60), (.858, -1.78),
            (.838, -1.93), (.79, -2.04)]
GOCCIA_P = [(.72, 1.10), (.64, 1.16), (.585, 1.27), (.56, 1.42), (.555, 1.60), (.558, 1.80), (.575, 1.95), (.63, 2.06), (.71, 2.095), (.79, 2.06),
            (.845, 1.95), (.865, 1.80), (.868, 1.60), (.862, 1.42), (.838, 1.27), (.79, 1.16)]
BUCHI = ((ASSE_A, RUOTA_A, ARCO_A, GOCCIA_A, .56), (ASSE_P, RUOTA_P, ARCO_P, GOCCIA_P, .57))


def morbido(a, b, v):
    t = min(1, max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


for lato in (1, -1):
    for asse, (r, _, _), arco, buco, dentro in BUCHI:
        y0 = buco[0][1]
        conca(muso if asse < 0 else corpo, giro([(lato * x, y) for x, y in buco]),
              lambda s_, y: .19 * (1 - s_ ** 7) * morbido(y0, y0 + .30, y))
        for o in (muso, corpo) if asse < 0 else (corpo,):
            taglia(o, attrezzo(cilindro(lato * dentro, lato * .82, asse, r, r + .012)))
    # presa d'aria sul cofano: una rampa che scende e finisce contro una parete dritta
    rampa = [(.300, -1.84), (.440, -1.84), (.447, -1.70), (.455, -1.585), (.440, -1.572), (.295, -1.572), (.278, -1.585), (.290, -1.70)]
    conca(muso, [Vector((lato * (a[0] + (b[0] - a[0]) * k / 6), a[1] + (b[1] - a[1]) * k / 6)) for a, b in zip(rampa, rampa[1:] + rampa[:1])
                 for k in range(6)], lambda s_, y: .055 * (1 - s_ ** 14) * morbido(-1.86, -1.60, y), colore=0, bordo=.002)

# fiancata scavata: sale in diagonale da dietro alla porta e finisce davanti alla ruota
SCAVO = [(-.42, -.1), (-.40, .10), (-.36, .165), (-.27, .245), (-.17, .310), (-.05, .355), (.10, .382), (.30, .395), (.66, .402), (.690, .39), (.695, .36), (.695, -.1)]
for lato in (1, -1):
    taglia(corpo, attrezzo(di_fianco(SCAVO, lato * .915, lato * 1.2)))
taglia(corpo, attrezzo(scatola((-1.2, 1.75, -.1), (1.2, 2.7, .185))))

# coda vuota: resta una pelle di 2 cm e mezzo, le fiancate dietro alle ruote sono lame
CX, CY = [k * .03 for k in range(29)], [1.93 + .03 * k for k in range(17)]
bm = bmesh.new()
sotto, alto = {}, {}
for a, x in enumerate([-x for x in CX[:0:-1]] + CX):
    for b, y in enumerate(CY):
        yg = min(y - SPOSTA.y, 2.44)
        q = curva(LY, LX, yg)
        xx = x * (q - .022) / CX[-1]
        beta = curva(BY, BX, yg)
        u = abs(xx) / q * XC[J]
        u = u * PIEDE / beta if u < beta else PIEDE + (u - beta) / (FUORI - beta) * (FUORI - PIEDE)
        sotto[a, b] = bm.verts.new((xx, y, -.12))
        alto[a, b] = bm.verts.new((xx, y, sopra(u, yg) + SPOSTA.z - .026))
na, nb = 2 * len(CX) - 1, len(CY)
for a in range(na - 1):
    for b in range(nb - 1):
        bm.faces.new((alto[a, b], alto[a + 1, b], alto[a + 1, b + 1], alto[a, b + 1]))
        bm.faces.new((sotto[a, b], sotto[a, b + 1], sotto[a + 1, b + 1], sotto[a + 1, b]))
for a in range(na - 1):
    for b in (0, nb - 1):
        bm.faces.new((sotto[a, b], sotto[a + 1, b], alto[a + 1, b], alto[a, b]))
for b in range(nb - 1):
    for a in (0, na - 1):
        bm.faces.new((sotto[a, b], sotto[a, b + 1], alto[a, b + 1], alto[a, b]))
taglia(corpo, attrezzo(bm))

pelle_vetri, pelle_muso = corpo.data.copy(), muso.data.copy()  # prima degli ultimi tagli

for lato in (1, -1):
    for asse, (r, _, _), arco, _, _ in BUCHI:
        for o in (muso, corpo) if asse < 0 else (corpo,):
            taglia(o, attrezzo(cilindro(lato * .80, lato * 1.2, asse, r, arco)), metodo='FLOAT')  # EXACT lascia la pelle sul foro
            ok, dove, _, _ = o.ray_cast(Vector((lato * 2, asse + .08, .36)), Vector((-lato, 0, 0)))
            assert not ok or abs(dove.x) < .83, 'passaruota chiuso'


# --- PEZZI AGGIUNTI: volumi giusti di misura, dettagli dopo
def pezzo(nome, bm, *mat, smusso=0, liscio=False):
    me = bpy.data.meshes.new(nome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = rete(nome, me, *mat, liscio=liscio)
    if smusso:
        m = o.modifiers.new('b', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit = smusso, 3, 'ANGLE', .6
        me.shade_auto_smooth(angle=.7) if hasattr(me, 'shade_auto_smooth') else None
    return o


def lama(nome, bordo, alto_, spesso, mat):  # lastra: bordo = [(x, y davanti, y dietro)], alto_(x, t) = altezza da davanti a dietro
    bm = bmesh.new()
    n = 14
    g = {}
    for a, (x, y0, y1) in enumerate(bordo):
        for b in range(n + 1):
            t = b / n
            for c_ in (0, 1):
                g[a, b, c_] = bm.verts.new((x, y0 + (y1 - y0) * t, alto_(x, t) - spesso * c_))
    A_ = len(bordo) - 1
    for a in range(A_):
        for b in range(n):
            bm.faces.new((g[a, b, 0], g[a + 1, b, 0], g[a + 1, b + 1, 0], g[a, b + 1, 0]))
            bm.faces.new((g[a, b, 1], g[a, b + 1, 1], g[a + 1, b + 1, 1], g[a + 1, b, 1]))
        for b in (0, n):
            bm.faces.new((g[a, b, 0], g[a + 1, b, 0], g[a + 1, b, 1], g[a, b, 1]))
    for b in range(n):
        for a in (0, A_):
            bm.faces.new((g[a, b, 0], g[a, b + 1, 0], g[a, b + 1, 1], g[a, b, 1]))
    return pezzo(nome, bm, mat)


# splitter: una lama a onda, alta in mezzo e sotto ai fari, che agli angoli sporge
SX = (0, .2, .4, .6, .75, .88, .95, .985)
SY = (-2.545, -2.542, -2.525, -2.475, -2.425, -2.375, -2.33, -2.25)
SZ = (.135, .150, .155, .118, .085, .062, .055, .055)
xs = [k * .985 / 40 for k in range(41)]
xs = [-x for x in xs[:0:-1]] + xs
lama('splitter', [(x, curva(SX, SY, abs(x)), -1.93) for x in xs],
     lambda x, t: curva(SX, SZ, abs(x)) * (1 - t) ** 1.5 + .07 * (1 - (1 - t) ** 1.5), .012, CARBONIO)
for lato in (1, -1):
    pezzo('montante_bocca', di_fianco([(-2.47, .14), (-2.44, .30), (-2.1, .30), (-2.1, .08), (-2.4, .10)], lato * .080, lato * .092), CARBONIO)

# fondo: piatto, sporge un dito sotto alle porte; dietro sale l'estrattore
FO = [(.60, -1.95), (.60, -1.20), (1.0, -1.17), (1.02, -1.10), (1.02, 1.16), (.60, 1.18), (.60, 1.55)]
pezzo('fondo', prisma(FO + [(-x, y) for x, y in FO[::-1]], lambda p, t: Vector((p[0], p[1], .055 + .045 * t))), CARBONIO)
lama('estrattore', [(k * .03, 1.5, 2.44) for k in range(-20, 21)],
     lambda x, t: .10 + (.13 - .20 * (x * x) + .06 * max(0, 1 - abs(x) / .16)) * t ** 1.6, .012, CARBONIO)
for lato in (1, -1):
    pezzo('paratia_estrattore', di_fianco([(1.55, .06), (1.55, .11), (2.42, .20), (2.42, .07)], lato * .598, lato * .608), CARBONIO)

# presa d'aria sul tetto: un pezzo a se', tre bocche tonde, dietro si perde nel cofano motore
def tondo(mx, mz, cx, cz, n=48, e=.45):
    out = []
    for k in range(n):
        u, v = math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)
        out.append((cx + mx * math.copysign(abs(u) ** e, u), cz + mz * math.copysign(abs(v) ** e, v)))
    return out


bm = bmesh.new()
prec = None
for y, mx, z0, z1 in ((-.150, .146, 1.052, 1.143), (-.142, .151, 1.047, 1.148), (.0, .151, 1.045, 1.147), (.15, .142, 1.03, 1.140),
                      (.32, .118, 1.0, 1.118), (.52, .08, .93, 1.06)):
    fila = [bm.verts.new((x, y, z)) for x, z in tondo(mx, (z1 - z0) / 2, 0, (z0 + z1) / 2)]
    if prec is None:
        bm.faces.new(fila)
    else:
        for k in range(48):
            bm.faces.new((prec[k], prec[(k + 1) % 48], fila[(k + 1) % 48], fila[k]))
    prec = fila
bm.faces.new(prec)
taglia(corpo, attrezzo(scatola((-.142, -.3, 1.058), (.142, .125, 1.139))))  # il vuoto dietro alle bocche
presa = pezzo('presa_tetto', bm, CARBONIO, NERO, liscio=True)
for cx in (-.094, 0, .094):
    taglia(presa, attrezzo(prisma(tondo(.042, .038, cx, 1.0975, e=.6), lambda p, t: Vector((p[0], -.3 + .42 * t, p[1])))))

# alette sul tetto, una per lato
for lato in (1, -1):
    ys = [-.46 + .02 * k for k in range(21)]
    alto = [(y, quota(corpo, .22, y) + .034 * morbido(-.47, -.30, y)) for y in ys]
    pezzo('aletta_tetto', di_fianco(alto + [(y, quota(corpo, .22, y) - .02) for y in ys[::-1]], lato * .216, lato * .225), CARBONIO)

# pinna, dal tetto fin quasi all'ala
PINNA = [(.16, 1.06), (.16, 1.172), (1.50, 1.035), (1.60, 1.055), (1.82, 1.180), (2.24, 1.200), (2.24, .43), (1.9, .46), (1.5, .60), (1.0, .82), (.5, 1.0)]
pezzo('pinna', di_fianco(PINNA, -.0075, .0075), CARBONIO)

# ala: due piani e le paratie che nascono dai parafanghi
PROFILO = [(0, .000), (.02, .020), (.08, .030), (.20, .028), (.40, .010), (.65, -.012), (1, -.010), (1, -.022), (.65, -.050), (.40, -.058), (.20, -.045),
           (.06, -.022)]  # y, z per un metro di corda: naso davanti, pancia sotto


def piano(nome, y, z, corda, giu, mezza, mat):
    ca, sa = math.cos(giu), math.sin(giu)
    P_ = [(y + corda * (a * ca - b * 1.6 * sa), z + corda * (a * sa + b * 1.6 * ca)) for a, b in PROFILO]
    return pezzo(nome, di_fianco(P_, -mezza, mezza), mat)


piano('ala_sopra', 2.25, .935, .21, .10, .922, CARBONIO)
piano('ala_flap', 2.44, .975, .10, .40, .922, CARBONIO)
piano('ala_sotto', 2.22, .640, .22, .12, .905, CARBONIO)
PARATIA = [(1.62, .800), (1.74, .885), (2.14, 1.170), (2.20, 1.190), (2.50, 1.200), (2.50, .885), (2.40, .720), (2.33, .665), (2.24, .640), (2.05, .66), (1.85, .74)]
for lato in (1, -1):
    o = pezzo('paratia_ala', di_fianco(PARATIA, lato * .920, lato * .932), CARBONIO, NERO)
    for y in (2.00, 2.09, 2.18):  # tre feritoie inclinate
        taglia(o, attrezzo(di_fianco([(y, .715), (y + .032, .715), (y + .132, .865), (y + .100, .865)], lato * .90, lato * .95)))

# specchietti
for lato in (1, -1):
    # scatola a quattro lati, piu' alta verso fuori, muso stondato; lo specchio e' incassato e guarda il pilota
    # ogni sezione: x fuori, x dentro, z sotto e sopra fuori, z sotto e sopra dentro, y fuori, y dentro
    SEZ = ((.925, .868, .756, .778, .756, .776, -1.120, -1.118), (.942, .852, .738, .792, .742, .788, -1.108, -1.106),
           (.957, .840, .724, .803, .732, .796, -1.075, -1.072), (.972, .826, .712, .809, .725, .800, -1.010, -1.025),
           (.984, .814, .706, .808, .723, .798, -.876, -.972))
    bm = bmesh.new()
    prec = None

    def anello(q, stretto=1, avanti=0):
        xf, xd, sf, af, sd, ad, yf, yd = q
        out = []
        for u, v in tondo(.5 * stretto, .5 * stretto, .5, .5, 48, .28):
            z0, z1 = sf + (sd - sf) * u, af + (ad - af) * u
            out.append(bm.verts.new((lato * (xf + (xd - xf) * u), yf + (yd - yf) * u - avanti, z0 + (z1 - z0) * v)))
        return out

    giri = [anello(q) for q in SEZ] + [anello(SEZ[-1], .94), anello(SEZ[-1], .93, .014)]
    bm.faces.new(giri[0])
    for a, b in zip(giri, giri[1:]):
        for n in range(48):
            bm.faces.new((a[n], a[(n + 1) % 48], b[(n + 1) % 48], b[n]))
    bm.faces.new(giri[-1]).material_index = 1
    o = pezzo('specchietto', bm, CARBONIO, SPECCHIO, liscio=True)
    for f in o.data.polygons:
        if abs(f.normal.y) > .75 and f.center.y > -1.05:
            f.use_smooth = False
    # gambo: una lama sottile che sale inclinata
    bm = bmesh.new()
    prec = None
    base = quota(muso, lato * .872, -1.085) - .012
    for x, y0, y1, z, g_ in ((.872, -1.150, -1.030, base, .013), (.872, -1.140, -1.035, base + .02, .008), (.880, -1.105, -1.015, .742, .007)):
        fila = []
        for k in range(24):
            u, v = math.cos(2 * math.pi * k / 24), math.sin(2 * math.pi * k / 24)
            fila.append(bm.verts.new((lato * (x + g_ * v), (y0 + y1) / 2 + (y1 - y0) / 2 * u, z)))
        if prec is None:
            bm.faces.new(fila)
        else:
            for n in range(24):
                bm.faces.new((prec[n], prec[(n + 1) % 24], fila[(n + 1) % 24], fila[n]))
        prec = fila
    bm.faces.new(prec)
    pezzo('gambo_specchietto', bm, CARBONIO, liscio=True)

# --- VETRI: il pezzo di pelle dentro al contorno, appena sopra la vernice
PARABREZZA = [(0, -1.262), (.10, -1.262), (.19, -1.235), (.225, -1.262), (.27, -1.225), (.345, -1.08), (.385, -.93), (.394, -.84),
              (.388, -.79), (.372, -.765), (.35, -.768), (.32, -.788), (.28, -.817), (.24, -.841), (.20, -.861), (.15, -.880),
              (.10, -.892), (.05, -.898), (0, -.90)]  # x, y sulla guida
FINESTRINO = [(-.572, .628), (-.325, .628), (-.275, .690), (-.045, .690), (-.045, .812), (-.51, .812)]  # y, z sulla guida

PORTA_NERA = [(-.74, .60), (-.60, .585), (-.35, .590), (-.27, .640), (-.05, .650), (.03, .690), (.085, .755), (.03, .825), (-.10, .850), (-.35, .855),
              (-.58, .840), (-.70, .76)]  # la cornice nera attorno al finestrino, a punta dietro


def lastra(nome, contorno, posto, pelle=None, mat=VETRO, su=.0025):
    bm = bmesh.new()
    a = [bm.verts.new(posto(p, 0) + SPOSTA) for p in contorno]
    b = [bm.verts.new(posto(p, 1) + SPOSTA) for p in contorno]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(len(a)):
        k = (i + 1) % len(a)
        bm.faces.new((a[i], b[i], b[k], a[k]))
    att = attrezzo(bm)
    o = bpy.data.objects.new(nome, (pelle or pelle_vetri).copy())
    raccolta.objects.link(o)
    taglia(o, att, 'INTERSECT')
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1], context='FACES')
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * su
    for f in bm.faces:
        f.material_index = 0
        f.smooth = True
    bm.to_mesh(o.data)
    bm.free()
    o.data.materials.clear()
    o.data.materials.append(mat)


tutto = PARABREZZA + [(-x, y) for x, y in PARABREZZA[-2:0:-1]]
lastra('parabrezza', tutto, lambda p, t: Vector((p[0], p[1], .50 + .7 * t)))
for nome, lato in (('finestrino_S', 1), ('finestrino_D', -1)):
    fianco = lambda p, t: Vector((lato * (.22 + .3 * t), p[0], p[1]))
    lastra(nome, FINESTRINO, fianco, su=.005)
    lastra('nero_' + nome, giro(PORTA_NERA, 4), fianco, mat=CARBONIO)

# fari: una striscia di luce sullo spigolo del muso e sotto il pannello scuro
FARO = [(.50, .366), (.645, .400), (.80, .446), (.952, .512), (.952, .482), (.80, .416), (.645, .368), (.50, .334)]
SCURO = [(.71, .374), (.80, .400), (.952, .466), (.957, .33), (.93, .262), (.86, .240), (.71, .240)]
for lato in (1, -1):
    davanti = lambda p, t: Vector((lato * p[0], -2.7 + .65 * t, p[1])) - SPOSTA
    lastra('faro', FARO, davanti, pelle_muso, LUCE, .003)
    lastra('faro_scuro', SCURO, davanti, pelle_muso, VETRO, .002)

# --- RUOTE provvisorie
for nome, lato, y, (r, largo, x) in (('AS', 1, ASSE_A, RUOTA_A), ('AD', -1, ASSE_A, RUOTA_A), ('PS', 1, ASSE_P, RUOTA_P),
                                     ('PD', -1, ASSE_P, RUOTA_P)):
    # gomma dalle spalle tonde e copricerchio pieno, quasi piatto, col mozzo
    m_ = largo / 2
    profilo = [(-m_ + .01, r * .72), (-m_, r * .80), (-m_ + .012, r * .93), (-m_ + .035, r * .985), (-m_ + .06, r), (m_ - .06, r),
               (m_ - .035, r * .985), (m_ - .012, r * .93), (m_, r * .82), (m_ - .008, r * .735), (m_ - .016, r * .72), (m_ - .012, r * .71),
               (m_ - .022, r * .40), (m_ - .035, r * .16), (m_ - .012, r * .13), (m_ - .012, r * .06), (m_ - .012, 0)]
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
        f.material_index = int(max((v.co.yz).length for v in f.verts) < r * .725)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('prova_ruota_' + nome)
    bm.to_mesh(me)
    bm.free()
    o = rete('prova_ruota_' + nome, me, GOMMA, CERCHIO, liscio=False)
    o.location = (lato * x, y, r)
