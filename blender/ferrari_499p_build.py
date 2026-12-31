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
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

NOME = 'FERRARI_499P'
DIRE = False  # True: scrive l'esito di ogni taglio
SPOSTA = Vector((0, -.059, .07))  # dalle misure della guida all'auto: assi centrati, gomme a terra
ASSE_A, ASSE_P = -1.574, 1.574
RUOTA_A, RUOTA_P = (.351, .345, .815), (.362, .368, .823)  # raggio, larghezza, x del centro
# bordo dei passaruota visto di fianco (y, z), letto sulla guida
ARCO_A = [(-1.905, -.10), (-1.930, .10), (-1.955, .298), (-1.907, .487), (-1.760, .652), (-1.577, .704), (-1.403, .648), (-1.256, .487), (-1.200, .298), (-1.235, .13),
          (-1.283, -.10)]
ARCO_P = [(1.260, -.10), (1.222, .156), (1.193, .365), (1.240, .517), (1.370, .652), (1.560, .727), (1.712, .700), (1.826, .6405), (1.921, .517), (1.978, .346),
          (1.972, .152), (1.965, -.10)]


raccolta = bpy.data.collections.get(NOME)
if raccolta is None:
    raccolta = bpy.data.collections.new(NOME)
    bpy.context.scene.collection.children.link(raccolta)
for o in list(raccolta.objects):
    me = o.data
    bpy.data.objects.remove(o)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)


def materiale(nome, colore, ruvido=.4, metallo=0.0, alfa=1.0, acceso=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    if m.node_tree is None:
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    b.inputs['Alpha'].default_value = alfa
    b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*colore, 1), acceso
    m.surface_render_method = 'BLENDED' if alfa < 1 else 'DITHERED'
    m.diffuse_color = (*colore, alfa)
    m.roughness, m.metallic = ruvido, metallo
    return m


VERNICE = materiale('f499_vernice', (.55, .56, .58), .3)
NERO = materiale('f499_nero', (.025, .026, .03), .6)
VETRO = materiale('f499_vetro', (.03, .035, .045), .06, alfa=.38)
VETRO_FARO = materiale('f499_vetro_faro', (.05, .055, .06), .05, alfa=.30)
SPECCHIO = materiale('f499_specchio', (.55, .60, .66), .03, 1.0)
DADO = materiale('f499_dado', (.62, .63, .65), .3, .9)
PINZA = materiale('f499_pinza', (.62, .018, .014), .32)  # rosse, scelta del proprietario
ROSSO = materiale('f499_rosso', (.62, .03, .02), .4)
DISCO = materiale('f499_disco', (.13, .125, .12), .5, .6)
LUCE = materiale('f499_luce', (.9, .92, .95), .2)
RAME = materiale('f499_bulloni', (.52, .40, .17), .35, .8)
OGIVA = materiale('f499_ogiva', (.60, .52, .40), .35, .5)
FERRO = materiale('f499_ferro', (.30, .31, .32), .35, .8)
LAMPADA = materiale('f499_lampada', (.92, .95, 1.0), .1, acceso=.6)
LUCE_ROSSA = materiale('f499_luce_rossa', (.85, .02, .02), .3, acceso=.8)
IMBOTTITO = materiale('f499_imbottito', (.50, .43, .33), .8)
CARBONIO_D = materiale('f499_carbonio_dentro', (.045, .047, .052), .42)  # fibra a vista nell'abitacolo: la trama la mette la livrea
PANNELLI = materiale('f499_pannelli', (.02, .021, .024), .5)  # scritte dell'abitacolo (textures/f499-abitacolo.png)
SCHERMI = materiale('f499_schermi', (.01, .012, .016), .15)  # schermi e tasti accesi, stesso disegno
TURCHESE = materiale('f499_turchese', (.10, .36, .31), .4)
GIALLO = materiale('f499_giallo', (.72, .52, .04), .45)
VERDE = materiale('f499_verde', (.03, .42, .10), .4)
BLU = materiale('f499_blu', (.05, .16, .60), .4)
BIANCO = materiale('f499_bianco', (.75, .75, .75), .5)
SCHERMO = materiale('f499_schermo', (.012, .014, .02), .12)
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
    .88: (986, 992, 981, 957, 978, 990, 960, 930, 920),
    1.02: (988, 990, 987, 977, 988, 993, 965, 935, 925),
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


def netti(me, gradi=32):  # tondo dove la pelle e' tonda, spigolo vivo dove c'e' un taglio
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(gradi))


def scolpita(o):  # applica i modificatori
    d = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(d), depsgraph=d)
    vecchia = o.data
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(vecchia)
    me.name = o.name
    netti(me)


def svaso(z):  # z da terra
    return .045 * max(0, 1 - z / .55) ** 1.3


# ritocchi in millimetri dopo il confronto con la guida (y dell'auto: scarto a ogni x di RX)
RX = (0, .12, .2, .28, .35, .42, .5, .58, .66, .74, .82, .88, .93, .963)
R_CORPO = {
    -1.40: (0, 0, 0, 0, 0, 0, 0, 0, 0, -5, -35, -50, -50, -45), -1.25: (0, 6, 15, 12, 6, 2, 0, 0, 0, -5, -35, -50, -50, -45),
    -1.12: (0, 4, 8, 9, 6, 4, 0, 0, 0, -5, -35, -50, -50, -45), -1.03: (0, 1, 2, 4, 6, 4, 0, 0, 0, -5, -35, -50, -50, -45),
    -.94: (0, 0, 0, 3, 3, 2, -2, 0, 0, 0, -15, -32, -36, -32), -.86: (0, 2, 3, 4, 6, -8, -8, 0, 0, 0, 0, -4, -7, -6),
    -.77: (0, 0, 1, 11, 14, -5, -9, 0, 0, 0, 0, 0, 2, 2), -.51: (0, 3, 2, 5, 14, -3, -10, 0, 0, 0, 0, 0, 2, 2),
    -.16: (0, 1, 3, 5, 9, -3, -10, 0, 0, 0, 0, 0, 2, 2), .09: (0, 0, 1, 7, 13, -10, -11, 0, 0, 0, 0, 0, 2, 2),
    .27: (0, 0, -6, 5, 17, -6, -8, 0, 0, 0, 0, 0, 3, 3), .44: (0, -8, -5, 7, 19, -11, -5, 0, 0, 0, 0, 0, 3, 3),
    .53: (0, -20, -6, 7, 18, -15, -4, 0, 0, 0, 0, 0, 3, 3), .70: (8, -36, -4, 8, 13, -15, -1, 0, 0, 0, 0, 0, 2, 2),
    .87: (17, -20, 0, 10, 3, -3, 0, -4, 4, 3, 0, 2, 6, 1), 1.05: (16, -5, 3, 11, -2, -1, -6, -26, 13, 4, 0, 5, 14, 0),
    1.22: (8, 0, 3, 5, -2, -2, -23, 0, 15, 0, -25, 10, 20, 0), 1.39: (3, 1, 1, -8, -1, -4, -29, 10, 18, -18, -44, 7, 15, 5),
    1.65: (3, 5, 0, 0, 1, -4, -27, -5, 5, -15, -30, 5, 13, 7), 1.82: (2, 3, 2, 0, 2, -2, -19, 0, 10, 0, -5, 7, 17, 16),
    2.00: (1, 12, 14, 13, 15, 15, 10, 28, 40, 30, 15, 10, 0, 10), 2.08: (0, 17, 18, 15, 18, 20, 20, 29, 60, 60, 18, 12, 3, 0),
    2.17: (0, 13, 13, 9, 11, 13, 14, 24, 55, 62, 20, 25, 0, 0), 2.45: (0, 8, 8, 6, 6, 8, 8, 10, 12, 10, 5, 0, 0, 0)}
R_MUSO = {
    -1.98: (0,) * 14, -1.89: (0, 1, 1, 2, 3, 3, 0, 3, 14, 11, 11, 5, 4, 5), -1.72: (0, 0, 0, 0, 0, 0, -4, 0, 10, 10, 9, 7, 5, 8),
    -1.29: (0, 0, 0, 0, 2, 2, -6, 0, 0, 0, 0, 5, 5, 8), -1.12: (0, 0, 0, 0, 12, 9, 2, -20, 0, -5, -10, 0, 0, 0),
    -1.03: (0, 0, 0, 4, 14, 15, 10, -2, -20, -3, -5, 0, 0, 0), -.94: (0, 0, 0, 3, 8, 14, 15, 8, -12, -10, -10, 0, 0, 0)}
# e in larghezza: y dell'auto, scarto a z .30 .35 .40 .45 da terra
R_FIANCO = {-.05: (0, 0, 0, 0), .18: (0, -30, -3, 0), .35: (0, -40, -6, 0), .53: (0, -54, -11, 0), .70: (0, -56, -9, 0), .79: (0, -26, -5, 0), .96: (0, 0, 0, 0)}


def ritocco(T, K, a, y):
    Y = sorted(T)
    if K[0] <= a <= K[-1] or a > K[-1] and T is not R_FIANCO:
        return curva(K, [curva(Y, [T[q][k] for q in Y], y) for k in range(len(K))], a) / 1000
    return 0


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
            w = 60 if netto else .35 if .1 < p.y < .85 else 2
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
            q = P['s', i, j]
            q.z = float(z[i * (J + 1) + j]) + ritocco(R_MUSO if col_muso else R_CORPO, RX, q.x, q.y + SPOSTA.y)
            if not col_muso:  # davanti la pancia e' piu' stretta e nasce da sotto al parafango
                q.x -= .030 * (q.x / .963) ** 5 * min(1, max(0, (-.72 - q.y) / .22))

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
                    f -= .022 * min(1, max(0, (-.72 - p.y) / .22))  # la pancia nasce da dietro al parafango
                    f += ritocco(R_FIANCO, (.30, .35, .40, .45), z + SPOSTA.z, p.y + SPOSTA.y)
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
corpo = guscio('corpo', C_CORPO, [-1.39 + .055 * i for i in range(24)] + [-.068, -.058] + [.06 * i for i in range(41)] + [2.445, 2.484], False)

def morbido(a, b, v):
    t = min(1, max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def tratto(a, b, n):
    return [a + (b - a) * k / n for k in range(n + 1)]


# ultimi ritocchi letti sulla guida: orlo della coda piu' basso, fiancate dietro piu' strette, lama dietro alla ruota davanti piu' larga
CODA_X = (0, .1, .2, .3, .4, .5, .6, .7, .75, .8, .86)
CODA = {2.10: (0,) * 11, 2.17: (-3, 0, -1, -1, 0, -1, -3, 0, 0, -3, 0), 2.26: (-3, -6, -6, -9, -9, -8, -10, -9, -2, -6, -4), 2.34: (-8, -10, -11, -16, -16, -15, -10, -12, -9, -8, -4),
        2.39: (-9, -13, -15, -20, -21, -19, -10, -12, -9, -8, -4)}


def stretta(y):  # quanto rientra la fiancata dietro
    return curva((2.08, 2.17, 2.26, 2.34, 2.42), (0, .003, .006, .010, .012), y)


for v in corpo.data.vertices:
    x, y, z = abs(v.co.x), v.co.y, v.co.z
    if y > 2.10 and z > .30 and x < .86:
        v.co.z += curva(list(CODA), [curva(CODA_X, r, x) for r in CODA.values()], y) / 1000
    if y > 2.08:
        v.co.x -= math.copysign(stretta(y) * morbido(.80, .90, x), v.co.x)
for v in muso.data.vertices:
    x, y, z = abs(v.co.x), v.co.y, v.co.z
    v.co.x += math.copysign(.014 * morbido(-1.33, -1.24, y) * morbido(.88, .93, x) * (1 - morbido(.36, .56, z)), v.co.x)

# il cofano motore si liscia: via le piccole onde fra una sezione e l'altra
bm = bmesh.new()
bm.from_mesh(corpo.data)
piani = [v for v in bm.verts if .55 < v.co.y < 2.0 and v.co.z > .38 and .06 < abs(v.co.x) < .50]
for _ in range(30):
    bmesh.ops.smooth_vert(bm, verts=piani, factor=.5, use_axis_x=False, use_axis_y=False, use_axis_z=True)
bm.to_mesh(corpo.data)
bm.free()

# quote di sopra lette sulla guida, in millimetri: la valle del cofano motore e il bordo rialzato del foro sopra alla ruota (0 = foro)
VALLE = {
    0.85: (541, 536, 536, 536, 538, 539, 540, 542, 544, 546), 0.95: (528, 528, 528, 529, 530, 532, 533, 535, 536, 538),
    1.05: (519, 519, 520, 520, 521, 523, 524, 525, 527, 530), 1.15: (510, 510, 511, 511, 512, 513, 515, 517, 521, 529),
    1.25: (500, 500, 501, 501, 502, 503, 505, 511, 520, 547), 1.35: (490, 490, 490, 490, 491, 493, 498, 508, 533, 603),
    1.45: (480, 479, 479, 479, 480, 483, 490, 506, 550, 583), 1.55: (469, 468, 468, 468, 468, 471, 479, 494, 530, 585),
    1.65: (458, 457, 456, 456, 456, 458, 465, 479, 509, 583), 1.75: (447, 445, 444, 444, 443, 446, 452, 463, 489, 554),
    1.85: (436, 434, 432, 432, 431, 433, 439, 449, 468, 510), 1.95: (424, 422, 421, 420, 419, 421, 426, 435, 450, 475),
    2.05: (413, 411, 410, 409, 408, 410, 414, 421, 432, 449)}
BORDO_P = {
    1.36: (492, 497, 508, 543, 614, 650, 672, 689, 704, 716, 727, 732, 737, 741, 742, 744, 747, 748, 776, 796, 796, 795),
    1.40: (488, 494, 507, 548, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 764, 803, 803, 802),
    1.44: (484, 491, 506, 551, 582, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 806, 806, 806),
    1.50: (478, 485, 501, 541, 584, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 811, 811, 811),
    1.55: (471, 479, 494, 530, 585, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 812, 813, 813),
    1.60: (465, 472, 486, 520, 585, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 812, 814, 816),
    1.65: (458, 465, 479, 509, 583, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 808, 810, 810),
    1.70: (452, 458, 471, 498, 570, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 803, 804, 804),
    1.75: (446, 452, 463, 489, 554, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 795, 795, 795),
    1.80: (439, 445, 456, 479, 534, 587, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 785, 785, 786),
    1.85: (433, 439, 449, 468, 510, 589, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 769, 769, 769),
    1.90: (427, 432, 442, 459, 490, 548, 595, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 749, 749, 748),
    1.95: (421, 426, 435, 450, 475, 516, 575, 601, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 727, 726, 725),
    1.98: (418, 422, 431, 444, 465, 499, 548, 601, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 712, 713, 712, 711),
    2.00: (416, 420, 428, 441, 460, 491, 534, 584, 610, 0, 0, 0, 0, 0, 0, 0, 0, 0, 704, 704, 703, 703),
    2.02: (413, 418, 426, 437, 455, 482, 521, 566, 611, 0, 0, 0, 0, 0, 0, 0, 0, 0, 695, 695, 693, 701),
    2.04: (411, 415, 423, 434, 451, 475, 509, 552, 595, 618, 0, 0, 0, 0, 0, 0, 0, 0, 687, 685, 684, 709),
    2.06: (409, 413, 420, 431, 447, 467, 499, 538, 579, 616, 616, 0, 0, 0, 0, 0, 0, 677, 678, 677, 676, 714),
    2.08: (406, 410, 417, 428, 442, 462, 490, 524, 564, 601, 629, 0, 0, 0, 0, 0, 0, 669, 669, 669, 669, 709),
    2.10: (404, 408, 414, 425, 438, 456, 480, 512, 549, 585, 614, 636, 632, 0, 0, 0, 661, 661, 661, 661, 661, 701),
    2.12: (402, 405, 412, 422, 434, 450, 472, 501, 537, 569, 598, 621, 637, 646, 650, 652, 653, 654, 654, 654, 656, 703),
    2.14: (400, 403, 409, 418, 430, 445, 465, 492, 524, 556, 582, 605, 625, 638, 643, 645, 647, 647, 647, 648, 656, 717),
    2.16: (397, 400, 406, 415, 426, 440, 459, 482, 511, 543, 567, 590, 611, 629, 636, 639, 640, 641, 643, 648, 655, 730),
    2.18: (395, 398, 404, 412, 422, 436, 453, 474, 500, 529, 553, 575, 596, 618, 630, 633, 635, 637, 644, 649, 654, 740),
    2.20: (393, 395, 401, 409, 419, 432, 448, 467, 491, 516, 539, 562, 583, 604, 628, 633, 637, 641, 645, 648, 653, 743)}
# fra la valle e il parafango: scarto a x .58 e .66
SPALLA = {.87: (-2, 2), .96: (-5, 5), 1.05: (-13, 9), 1.13: (-24, 12), 1.22: (2, 5), 1.31: (24, 4)}


def su_misura():  # porta la pelle su quelle quote, sfumando attorno
    pelle_ = BVHTree.FromPolygons([v.co for v in corpo.data.vertices], [p.vertices[:] for p in corpo.data.polygons])
    alta = lambda x, y: pelle_.ray_cast(Vector((x, y, 1.4)), Vector((0, 0, -1)))[0].z * 1000
    gx = [.38 + .02 * k for k in range(27)]
    K = {}
    for y, r in VALLE.items():
        if y > 1.355:
            continue
        xs = gx[:10] + [.58, .66, .74, .90]
        q = [v - alta(x, y) for x, v in zip(gx, r)] + [curva(list(SPALLA), [t[k] for t in SPALLA.values()], min(max(y, .87), 1.31)) for k in (0, 1)] + [0, 0]
        K[y] = [float(np.interp(x, xs, q)) for x in gx]
    for y, r in BORDO_P.items():  # dal lato di dentro fino al bordo del foro; il parafango resta com'e'
        r = [curva(list(VALLE), [t[k] for t in VALLE.values()], min(y, 2.05)) if y <= 2.05 else alta(gx[k], y) for k in range(5)] + list(r)
        dentro = [(x, v - alta(x, y)) for x, v in zip(gx, r)]
        n = next((k for k, v in enumerate(r) if not v), 25)
        dentro = dentro[:min(n, 15 if y < 1.38 else 25)]
        xs, q = [x for x, _ in dentro], [v for _, v in dentro]
        fuori = [(x, v - alta(x, y)) for x, v in zip(gx, r) if v > 600 and xs[-1] < x < .865] if y > 2.03 else [(max(xs[-1] + .06, .80), 0)]
        K[y] = [float(np.interp(x, xs + [x_ for x_, _ in fuori] + [.92], q + [v for _, v in fuori] + [0])) for x in gx]
    Y = sorted(K)
    fitto = [.72 + .01 * k for k in range(156)]
    M_ = np.array([[curva(Y, [K[y][k] for y in Y], min(max(q, Y[0]), Y[-1])) for q in fitto] for k in range(27)])
    for v in corpo.data.vertices:
        x, y, z = abs(v.co.x), v.co.y, v.co.z
        if .72 < y < 2.27 and .34 < x < .90 and z > .36:
            w = morbido(.34, .39, x) * morbido(.72, .85, y) * (1 - morbido(2.20, 2.27, y))
            i = min(154, int((y - .72) / .01))
            t = (y - .72) / .01 - i
            v.co.z += w * curva(gx, list(M_[:, i] * (1 - t) + M_[:, i + 1] * t), max(x, .38)) / 1000
    corpo.data.update()
    bm = bmesh.new()  # in fondo al foro le quote sono fitte: via le piccole onde
    bm.from_mesh(corpo.data)
    fondo_ = [v for v in bm.verts if 1.93 < v.co.y < 2.22 and .56 < abs(v.co.x) < .85 and v.co.z > .40]
    bordo_ = [v for v in bm.verts if 1.42 < v.co.y < 2.22 and .50 < abs(v.co.x) < .85 and v.co.z > .40]
    for giri, quali in ((12, fondo_), (4, bordo_)):
        for _ in range(giri):
            bmesh.ops.smooth_vert(bm, verts=quali, factor=.5, use_axis_x=False, use_axis_y=False, use_axis_z=True)
    bm.to_mesh(corpo.data)
    bm.free()


su_misura()
# sotto alla porta la pancia si allarga un dito verso terra
for v in corpo.data.vertices:
    x, y, z = abs(v.co.x), v.co.y, v.co.z
    if x > .85 and z < .36:
        v.co.x += math.copysign(.008 * (1 - morbido(.19, .34, z)) * morbido(-.75, -.45, y) * (1 - morbido(-.12, .10, y)), v.co.x)
corpo.data.update()

INTERA = BVHTree.FromPolygons([v.co for v in corpo.data.vertices], [p.vertices[:] for p in corpo.data.polygons])


def intera(x, y):  # altezza della pelle del corpo prima di ogni taglio; oltre il bordo vale l'ultima
    for k in range(40):
        colpo = INTERA.ray_cast(Vector((x * (1 - .01 * k), y - .004 * k, 1.4)), Vector((0, 0, -1)))[0]
        if colpo and colpo.z > .30:
            return colpo.z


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


def misura(me):  # volume, bordi rimasti aperti e spigoli con tre o piu' facce
    bm = bmesh.new()
    bm.from_mesh(me)
    r = bm.calc_volume(), sum(e.is_boundary for e in bm.edges), sum(len(e.link_faces) > 2 for e in bm.edges)
    bm.free()
    return r


def taglia(o, a, come='DIFFERENCE', metodo='EXACT', almeno=0):  # almeno: quanto volume deve sparire perche' il taglio valga
    # a volte un metodo butta via il pezzo o lo lascia aperto: si guarda il risultato e se serve si riprova con un altro
    prima, _, doppi_prima = misura(o.data)
    m = o.modifiers.new('b', 'BOOLEAN')
    m.operation, m.object = come, a
    prove = [(quale, sposta) for sposta in ((0, 0, 0), (.0003, .0002, .0002), (-.0004, .0003, -.0002), (.0007, -.0006, .0004))
             for quale in dict.fromkeys((metodo, 'EXACT', 'MANIFOLD', 'FLOAT'))]
    for quale, sposta in prove:  # se due facce cadono nello stesso piano basta spostare l'attrezzo di qualche decimo di millimetro
        m.solver, a.location = quale, sposta
        bpy.context.view_layer.update()
        if come != 'DIFFERENCE':
            break
        d = bpy.context.evaluated_depsgraph_get()
        prova = bpy.data.meshes.new_from_object(o.evaluated_get(d), depsgraph=d)
        dopo, aperti, doppi = misura(prova)
        bpy.data.meshes.remove(prova)
        print('TAGLIO', o.name, quale, sposta, round(prima, 4), round(dopo, 4), aperti, doppi) if DIRE else None
        if prima * .55 < dopo < prima * 1.0005 - almeno and aperti < 8 and doppi <= doppi_prima + 2:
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


def stondo(punti, r=.35, giusto=.018, n=6):  # poligono con gli angoli stondati: poco se sono retti, molto se sono larghi
    out = []
    N = len(punti)
    for i in range(N):
        a, b, c_ = (Vector(punti[(i + k) % N]) for k in (-1, 0, 1))
        u, v = a - b, c_ - b
        largo = u.angle(v) > 2.2
        p, q = (b + w.normalized() * (w.length * .48 if largo else min(giusto, w.length * r)) for w in (u, v))
        for k in range(n + 1):
            t = k / n
            out.append(p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t)
    return out


def angoli(punti, r=.006, n=5):  # poligono con gli angoli stondati a raggio r
    out = []
    for i, q in enumerate(punti):
        q, a, b = Vector(q), Vector(punti[i - 1]), Vector(punti[(i + 1) % len(punti)])
        u, v = (a - q).normalized(), (b - q).normalized()
        t = r / math.tan(u.angle(v) / 2)
        p0, p1 = q + u * t, q + v * t
        for k in range(n + 1):
            k /= n
            out.append(tuple(p0 * (1 - k) ** 2 + q * 2 * k * (1 - k) + p1 * k * k))
    return out


def quota(o, x, y):  # altezza della pelle di o in quel punto
    ok, dove, _, _ = o.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))
    return dove.z if ok else None


def conca(o, contorno, fondo, anelli=10, colore=1, bordo=.014, con_x=False):  # scava dentro al contorno: fondo(s, y) = profondita', s = 0 al centro e 1 sul bordo
    cx, cy = sum(p[0] for p in contorno) / len(contorno), sum(p[1] for p in contorno) / len(contorno)
    n = len(contorno)
    bm = bmesh.new()
    cima = [bm.verts.new((p[0], p[1], 1.4)) for p in contorno]
    prec, centro = cima, None
    for a in range(anelli + 1):
        s_ = (1 - a / anelli) ** .6
        if a == anelli:
            centro = bm.verts.new((cx, cy, quota(o, cx, cy) - (fondo(0, cy, abs(cx)) if con_x else fondo(0, cy))))
            break
        fila = []
        for p in contorno:
            x, y = cx + (p[0] - cx) * s_, cy + (p[1] - cy) * s_
            fila.append(bm.verts.new((x, y, quota(o, x, y) - (fondo(s_, y, abs(x)) if con_x else fondo(s_, y)) + (-bordo if a == 0 else 0))))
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


def stringi(contorno, d):  # contorno rientrato di d
    P_ = [Vector(q) for q in contorno]
    area = sum(a.x * b.y - b.x * a.y for a, b in zip(P_, P_[1:] + P_[:1]))
    out = []
    for i, q in enumerate(P_):
        u = (P_[(i + 1) % len(P_)] - P_[i - 1]).normalized()
        out.append(tuple(q + Vector((-u.y, u.x)) * (d if area > 0 else -d)))
    return out


def sotto_pelle(o, xs, ys, spesso):  # svuota sotto alla pelle di o, lasciandola spessa cosi'
    bm = bmesh.new()

    def alta(x, y):  # dove e' ripida si guarda anche attorno, cosi' non si buca
        if o is muso:
            return quota(o, x, min(y, -.905))
        return min(quota(o, x + dx, y + dy) for dx, dy in ((0, 0), (.010, 0), (-.010, 0), (0, .012), (0, -.012)))

    g = [[(bm.verts.new((x, y, alta(x, y) - spesso)), bm.verts.new((x, y, -.1))) for y in ys] for x in xs]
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
for lato in (1, -1):
    vuoti = [sotto_pelle(muso, [lato * x for x in tratto(.712, .950, 16)], tratto(-1.34, -.6, 24), .010),
             sotto_pelle(muso, [lato * x for x in tratto(.02, .700, 24)], tratto(-1.20, -.6, 20), .010),
             attrezzo(prisma([(.90, -.1)] + [(.951 + svaso(z) + .012 * (1 - morbido(.36, .56, z)), z) for z in tratto(0, .535, 12)] + [(.90, .535)],
                             lambda p, t: Vector((lato * p[0], -1.34 + .74 * t, p[1]))))]
    for a in vuoti:
        taglia(muso, a)
    BORDO = [(1.3, -1.045), (.935, -1.045), (.895, -1.034), (.855, -1.012), (.807, -.978), (.765, -.942), (.730, -.905), (.712, -.884),
             (.700, -.884), (.699, -.911), (.56, -.900), (.426, -.887), (.0, -.887), (.0, -.5), (1.3, -.5)]
    att = attrezzo(prisma(BORDO, lambda p, t: Vector((lato * p[0], p[1], -.2 + 1.5 * t))))
    for f in att.data.polygons:
        f.material_index = 0  # bordo in tinta
    taglia(muso, att)
    att = attrezzo(di_fianco([(-1.20, .30), (-1.20, .614), (-1.06, .568), (-.878, .508), (-.80, .48), (-.80, .30)], lato * .681, lato * .716))
    for f in att.data.polygons:
        f.material_index = 0
    taglia(muso, att)
    att = attrezzo(di_fianco([(-.9232, .640), (-.9192, .608), (-.876, .505), (-.80, .505), (-.80, .640)], lato * .681, lato * .716))
    for f in att.data.polygons:
        f.material_index = 0
    taglia(muso, att)
for f in muso.data.polygons:  # anche i fianchi del montante
    if f.center.y > -1.06 and .684 < abs(f.center.x) < .714:
        f.material_index = 0
# i tagli possono lasciare un triangolino aperto largo un decimo di millimetro: si chiude
def tappa(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=list({v for e in bm.edges if e.is_boundary for v in e.verts}), dist=2e-5)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=8)
    bm.to_mesh(o.data)
    bm.free()


# faccia dei fari: y della guida in millimetri per ogni x, a z = .14 .16 ... .52; sopra alla quota ORLO un labbro sporge sul pannello
FARI_X = (.63, .66, .69, .72, .75, .78, .81, .84, .87, .90, .93, .96)
ORLO = (.350, .357, .368, .381, .388, .395, .404, .417, .431, .443, .453, .461)
FARI = ((2322, 2322, 2323, 2322, 2320, 2318, 2317, 2318, 2316, 2315, 2315, 2375, 2352, 2320, 2283, 2241, 2196, 2148, 2092, 2044),
        (2335, 2335, 2334, 2333, 2331, 2330, 2329, 2328, 2327, 2327, 2329, 2359, 2339, 2307, 2272, 2232, 2191, 2145, 2090, 2047),
        (2333, 2333, 2331, 2329, 2327, 2323, 2322, 2321, 2322, 2322, 2318, 2316, 2328, 2295, 2258, 2221, 2182, 2140, 2090, 2049),
        (2317, 2313, 2309, 2305, 2302, 2297, 2295, 2293, 2291, 2289, 2286, 2284, 2282, 2285, 2240, 2206, 2171, 2135, 2093, 2047),
        (2288, 2284, 2280, 2276, 2273, 2267, 2265, 2262, 2260, 2257, 2254, 2251, 2247, 2277, 2239, 2191, 2159, 2129, 2095, 2055),
        (2256, 2253, 2249, 2246, 2243, 2237, 2234, 2231, 2228, 2225, 2221, 2218, 2215, 2268, 2232, 2182, 2146, 2118, 2091, 2061),
        (2219, 2217, 2214, 2212, 2210, 2205, 2202, 2198, 2195, 2191, 2188, 2185, 2181, 2178, 2196, 2172, 2133, 2105, 2080, 2053),
        (2177, 2177, 2175, 2175, 2174, 2170, 2166, 2162, 2158, 2154, 2150, 2146, 2143, 2140, 2137, 2134, 2117, 2091, 2065, 2038),
        (2126, 2128, 2129, 2130, 2132, 2128, 2123, 2119, 2115, 2111, 2108, 2105, 2102, 2099, 2095, 2092, 2083, 2066, 2045, 2020),
        (2073, 2075, 2077, 2080, 2082, 2084, 2078, 2075, 2072, 2069, 2066, 2063, 2060, 2057, 2054, 2051, 2050, 2034, 2017, 1995),
        (2018, 2021, 2024, 2027, 2029, 2031, 2032, 2032, 2031, 2029, 2027, 2024, 2021, 2018, 2013, 2009, 2003, 1994, 1979, 1961),
        (1963, 1967, 1971, 1974, 1977, 1980, 1981, 1982, 1982, 1981, 1979, 1977, 1974, 1970, 1965, 1960, 1953, 1947, 1936, 1923))
FARI_Z = [.14 + .02 * k for k in range(20)]


def liscia_(scelta, morbida=.05):  # superficie tesa sulle quote scelte, appena ammorbidita
    q = [(x * 10, z * 10, -v / 1000) for x, o_, r in zip(FARI_X, ORLO, FARI) for z, v in zip(FARI_Z, r) if scelta(x, z, o_)]
    P_ = np.array([v[:2] for v in q])
    kern = lambda d: d * d * np.log(np.maximum(d, 1e-9))
    A_ = np.c_[np.ones(len(q)), P_]
    M_ = np.block([[kern(np.linalg.norm(P_[:, None] - P_[None], axis=2)) + morbida * np.eye(len(q)), A_], [A_.T, np.zeros((3, 3))]])
    k = np.linalg.solve(M_, np.r_[[v[2] for v in q], 0, 0, 0])
    return lambda x, z: float(kern(np.hypot(P_[:, 0] - x * 10, P_[:, 1] - z * 10)) @ k[:-3] + k[-3] + k[-2] * x * 10 + k[-1] * z * 10)


# oltre x .83 il labbro e' finito e la faccia e' una sola
SOTTO_ = liscia_(lambda x, z, o_: z < o_ - .004 or x > .83)
SOPRA_ = liscia_(lambda x, z, o_: z > o_ + .004 or x > .83)


def faccia(x, z, sopra_):
    return (SOPRA_ if sopra_ else SOTTO_)(min(x, .96), max(z, .14)) + (max(0, x - .96) / .018) ** 2 * .07


def accosta():  # sopra al faro la pelle raggiunge le quote della guida senza lasciare una cresta
    albero = BVHTree.FromPolygons([v.co for v in muso.data.vertices], [q.vertices[:] for q in muso.data.polygons])
    gz = [.46, .48, .50, .52]
    D_ = {}
    for x in FARI_X[:-1]:
        d = []
        for z in gz:
            colpo = albero.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[0]
            d.append(faccia(x, z, True) - colpo.y if colpo and colpo.y < -1.80 else 0)
        D_[x] = d
    for v in muso.data.vertices:
        x, y, z = abs(v.co.x), v.co.y, v.co.z
        if y < -1.78 and x > .60 and .46 < z < .66:
            dy = curva(FARI_X[:-1], [curva(gz, D_[q], min(z, .52)) for q in FARI_X[:-1]], min(max(x, .63), .93))
            v.co.y += max(-.03, min(.03, dy)) * morbido(.60, .66, x) * morbido(.46, .49, z) * (1 - morbido(.52, .66, z)) * (1 - morbido(-1.92, -1.78, y))
    muso.data.update()


accosta()
PRIMA_ = BVHTree.FromPolygons([v.co for v in muso.data.vertices], [q.vertices[:] for q in muso.data.polygons])


def pelle_muso_y(x, z):  # la pelle com'era prima di spostarla
    colpo = PRIMA_.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[0]
    return colpo.y if colpo and colpo.y < -1.80 else None


for v in muso.data.vertices:  # prima la faccia viene un po' in avanti e in fuori, poi un taglio la rifinisce sulla misura
    x, y, z = abs(v.co.x), v.co.y, v.co.z
    if y < -1.70 and z < .56:
        fuori_ = morbido(.88, .94, x)  # verso la ruota lo spigolo e' piu' squadrato
        largo = .020 * morbido(-2.16, -2.0, y) * (1 - morbido(-1.86, -1.72, y)) * morbido(.80, .93, x) * (1 - morbido(.38, .50, z))
        avanti = (.045 + .045 * fuori_) * morbido(.60, .67, x) * (1 - morbido(.44 + .035 * fuori_, .485 + .027 * fuori_, z)) * (1 - morbido(-1.94, -1.80, y))
        v.co.x += math.copysign(largo, v.co.x)
        v.co.y -= avanti
muso.data.update()
for lato in (1, -1):
    bm = bmesh.new()
    g = []
    XF = tratto(.590, .960, 74) + [.9640, .9680, .9720, .9750, .9775, .9780]
    for x in XF:
        zl = curva(FARI_X, ORLO, min(max(x, .63), .96))
        fuori_ = morbido(.88, .94, x)
        cima = .50 + .020 * fuori_
        fila = []
        for sopra_, zs in ((False, [.04] + tratto(.10, zl, 30)), (True, tratto(zl + .0012, cima, 20))):
            for z in zs:
                y = faccia(x, z, sopra_)
                w = morbido(.605, .665, x) * (1 - morbido(cima - .035 + .012 * fuori_, cima, z))
                p_ = pelle_muso_y(lato * x, max(z, .12)) if w < 1 else None
                if p_ is not None:
                    y = y * w + (p_ - .0008) * (1 - w)
                fila.append((y, z))
        g.append((x, fila))
    g += [(.9785, [(-1.62, z) for _, z in g[-1][1]]), (1.10, [(-1.62, z) for _, z in g[-1][1]])]
    V = [[(bm.verts.new((lato * x, y, z)), bm.verts.new((lato * x, -2.9, z))) for y, z in fila] for x, fila in g]
    A_, B_ = len(V) - 1, len(V[0]) - 1
    for a in range(A_):
        for b in range(B_):
            for k in (0, 1):
                bm.faces.new((V[a][b][k], V[a + 1][b][k], V[a + 1][b + 1][k], V[a][b + 1][k]))
        for b in (0, B_):
            bm.faces.new((V[a][b][0], V[a + 1][b][0], V[a + 1][b][1], V[a][b][1]))
    for b in range(B_):
        for a in (0, A_):
            bm.faces.new((V[a][b][0], V[a][b + 1][0], V[a][b + 1][1], V[a][b][1]))
    att = attrezzo(bm)
    for f in att.data.polygons:
        f.material_index, f.use_smooth = 0, True
    taglia(muso, att, almeno=.004)
tappa(muso)
bm = bmesh.new()  # fra il faro e la ruota la pelle si liscia
bm.from_mesh(muso.data)
bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if .925 < abs(v.co.x) < 1.02 and v.co.y < -1.80 and .40 < v.co.z < .62], dist=.0015)
giunta = [v for v in bm.verts if .872 < abs(v.co.x) < 1.02 and v.co.y < -1.80 and (.472 if abs(v.co.x) < .955 else .40) < v.co.z < .62]
for _ in range(40):
    bmesh.ops.smooth_vert(bm, verts=giunta, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)


def spiana(bm, lato, centro, verso, dentro, fuori, tieni=.35):  # una pezza di pelle senza pieghe: superficie tesa sui punti attorno, sfumata sul bordo
    d = Vector(verso).normalized()
    u = Vector((0, 0, 1)).cross(d).normalized()
    w = d.cross(u)
    c_ = Vector(centro)
    bm.normal_update()
    P_ = []
    for v in bm.verts:
        q = Vector((lato * v.co.x, v.co.y, v.co.z)) - c_
        a, b, h = q.dot(u), q.dot(w), q.dot(d)
        r = math.hypot(a, b)
        if r < fuori and abs(h) < .06 and Vector((lato * v.normal.x, v.normal.y, v.normal.z)).dot(d) > tieni:
            P_.append((v, a, b, h, r))
    attorno = [q for q in P_ if q[4] > dentro]
    passo = max(1, len(attorno) // 420)
    S = np.array([q[1:4] for q in attorno[::passo]])
    k = lambda A, B: (lambda r2: .5 * r2 * np.log(r2 + 1e-12))(((A[:, None, :2] - B[None, :, :2]) ** 2).sum(2))
    n = len(S)
    M = np.zeros((n + 3, n + 3))
    M[:n, :n] = k(S, S) + np.eye(n) * 2e-5
    M[:n, n:] = M[n:, :n].T
    M[:n, n], M[:n, n + 1:] = 1, S[:, :2]
    M[n:, :n] = M[:n, n:].T
    sol = np.linalg.solve(M, np.concatenate([S[:, 2], np.zeros(3)]))
    T = np.array([q[1:4] for q in P_])
    H = k(T, S) @ sol[:n] + sol[n] + T[:, :2] @ sol[n + 1:]
    for (v, _, _, h, r), nuovo in zip(P_, H):
        q = d * float(nuovo - h) * (1 - morbido(dentro, fuori, r))
        v.co += Vector((lato * q.x, q.y, q.z))


for lato in (1, -1):
    spiana(bm, lato, (.950, -1.992, .497), (.52, -.62, .59), .058, .088)
    # qui restano facce minuscole ripiegate: si toglie il pezzetto, si richiude con una toppa pulita e si tende
    togli = [v for v in bm.verts if (Vector((lato * v.co.x, v.co.y, v.co.z)) - Vector((.968, -1.945, .505))).length < .020]
    bmesh.ops.delete(bm, geom=togli, context='VERTS')
    bordo = [e for e in bm.edges if e.is_boundary]
    toppa = bmesh.ops.holes_fill(bm, edges=bordo, sides=0)['faces']
    toppa = bmesh.ops.triangulate(bm, faces=toppa)['faces']
    dentro_ = {e for f in toppa for e in f.edges} - set(bordo)
    nuove = bmesh.ops.subdivide_edges(bm, edges=list(dentro_), cuts=3, use_grid_fill=True)['geom']
    for f in nuove:
        if isinstance(f, bmesh.types.BMFace):
            f.smooth = True
    print('TOPPA', len(togli), len(bordo), len(toppa), sum(e.is_boundary for e in bm.edges)) if DIRE else None
    spiana(bm, lato, (.970, -1.938, .513), (.80, -.38, .46), .024, .050, tieni=0)
    spiana(bm, lato, (.838, -2.045, .503), (.25, -.60, .76), .026, .052)
bm.to_mesh(muso.data)
bm.free()
# bocca: il labbro segue il muso, ai lati restano i blocchi dei fari
BOCCA = [(0, .285), (.15, .289), (.30, .300), (.45, .320), (.57, .342), (.599, .3498), (.598, .25), (.599, .12), (.600, -.1)]
taglia(muso, attrezzo(prisma(BOCCA + [(-x, z) for x, z in BOCCA[:0:-1]], lambda p, t: Vector((p[0], -2.8 + .787 * t, p[1])))))
for lato in (1, -1):
    # spigolo interno del blocco: tondo, largo sei centimetri; a ogni altezza parte dalla pelle
    TONDO_ = ((.700, 0), (.690, -.007), (.680, -.0115), (.670, -.013), (.660, -.0125), (.650, -.010), (.640, -.0055), (.630, -.001), (.620, .0055), (.6125, .013),
              (.606, .026), (.601, .043), (.5985, .060))
    bm = bmesh.new()
    file_ = []
    for k in range(25):
        t = k / 24
        davanti_ = lambda x: muso.ray_cast(Vector((lato * x, -3, max(.13, -.1 + t * (.4427 + (x - .57) * .267)))), Vector((0, 1, 0)))[1].y
        base = davanti_(.700)
        punti = [(.55, -2.62), (.700, -2.62)]
        for x, dy in TONDO_:
            w = 1 - morbido(.645, .688, x)  # dalla pelle vera, poi piega come nella guida
            punti.append((x, base + dy if w == 1 else (davanti_(x) - .0006) * (1 - w) + (base + dy) * w))
        punti.append((.55, base + .060))
        file_.append([bm.verts.new((lato * x, y, -.1 + t * (.4427 + (x - .57) * .267))) for x, y in punti])
    for a, b in zip(file_, file_[1:]):
        for k in range(len(a)):
            bm.faces.new((a[k], a[(k + 1) % len(a)], b[(k + 1) % len(a)], b[k]))
    bm.faces.new(file_[0])
    bm.faces.new(file_[-1])
    att = attrezzo(bm)
    for f in att.data.polygons:
        f.material_index = 0
    taglia(muso, att, almeno=.0008)


def arco(punti):  # curva morbida per i punti
    P_ = [Vector(p) for p in punti]
    out = [P_[0]]
    for i in range(len(P_) - 1):
        a, b, c_, d = P_[max(0, i - 1)], P_[i], P_[i + 1], P_[min(len(P_) - 1, i + 2)]
        for k in range(1, 11):
            t = k / 10
            out.append(((b * 2) + (c_ - a) * t + (a * 2 - b * 5 + c_ * 4 - d) * t * t + (b * 3 - a - c_ * 3 + d) * t ** 3) / 2)
    return [(p.x, p.y) for p in out]


# aperture sopra le ruote: davanti un pannello nero a goccia appena incassato, poi il foro da cui esce la gomma
PANNELLO_A = [(.64, -2.087), (.585, -2.055), (.545, -1.99), (.52, -1.90), (.51, -1.80), (.51, -1.745), (.60, -1.742), (.76, -1.742), (.864, -1.745),
              (.864, -1.80), (.845, -1.88), (.815, -1.935), (.77, -1.99), (.716, -2.045), (.68, -2.075)]
FORO_A = [(.526, -1.754), (.862, -1.754), (.863, -1.52), (.862, -1.284), (.700, -1.278), (.549, -1.273), (.526, -1.44), (.524, -1.60)]
PANNELLO_P = [(.644, 1.085), (.600, 1.115), (.575, 1.20), (.560, 1.30), (.550, 1.41), (.60, 1.412), (.70, 1.412), (.806, 1.41), (.79, 1.34),
              (.76, 1.25), (.71, 1.15), (.675, 1.10)]
FORO_P = [(.553, 1.3978), (.851, 1.3974), (.852, 1.70), (.848, 1.90), (.838, 2.00), (.822, 2.055), (.800, 2.088), (.770, 2.107), (.738, 2.111), (.712, 2.098),
          (.690, 2.070), (.667, 2.033), (.645, 1.99), (.625, 1.94), (.606, 1.89), (.590, 1.83), (.577, 1.77), (.571, 1.70), (.570, 1.55), (.567, 1.45)]
RUOTE = ((ASSE_A, ARCO_A, PANNELLO_A, FORO_A), (ASSE_P, ARCO_P, PANNELLO_P, FORO_P))
for lato in (1, -1):
    for asse, a_, pannello, foro in RUOTE:
        conca(muso if asse < 0 else corpo, giro([(lato * x, y) for x, y in pannello]), lambda s_, y: .007, bordo=0)
        for o in (muso, corpo) if asse < 0 else (corpo,):
            if o is (muso if asse < 0 else corpo):  # verso l'interno la pelle resta intera, sotto c'e' il vano delle sospensioni
                taglia(o, sotto_pelle(o, [lato * x for x in tratto(.535, .640 if asse < 0 else .690, 14)], tratto(asse - .3413, asse + (.37 if asse < 0 else .45), 38 if asse < 0 else 64), .0102))
            taglia(o, attrezzo(di_fianco(arco(a_), lato * .628, lato * 1.2)), metodo='MANIFOLD')
            if o is (muso if asse < 0 else corpo):  # sotto alla pelle un dito d'aria sopra alla gomma
                aria = [(y, z + .012) for y, z in arco(a_) if z > .60 and min(q[1] for q in foro) + .008 < y < min(asse + .33, max(q[1] for q in foro) - .008)]
                taglia(o, attrezzo(di_fianco([(aria[0][0], .55)] + aria + [(aria[-1][0], .55)], lato * (.56 if asse < 0 else .616), lato * .945)), metodo='MANIFOLD')
            for dz in (0, .15, .30):
                ok, dove, _, _ = o.ray_cast(Vector((lato * 2, asse + .08, .30 + dz)), Vector((-lato, 0, 0)))
                assert not ok or dove.x * lato < .64, 'passaruota chiuso'
            taglia(o, attrezzo(prisma([(lx, y) for lx, y in (stondo(foro) if asse < 0 else [foro[0]] + arco(foro[1:]))], lambda p, t: Vector((lato * p[0], p[1], .45 + .6 * t)))))
    # sfogo sul cofano: parete dritta davanti e ai lati, il fondo risale verso dietro fino alla pelle e finisce tondo
    sfogo = [(.279, -1.840), (.446, -1.786), (.446, -1.53), (.279, -1.53)]
    U_, V_ = 56, 44
    bm = bmesh.new()
    g = {}
    for a in range(U_ + 1):
        for b in range(V_ + 1):
            u, v = a / U_, b / V_
            x, y = .279 + .167 * u, (-1.840 + .054 * u) * (1 - v) - 1.53 * v
            fondo_ = curva((-1.84, -1.82, -1.80, -1.76, -1.72, -1.68, -1.64, -1.60, -1.57, -1.53), (.047, .045, .042, .036, .027, .0195, .014, .0075, .003, -.003), y)
            orlo_ = curva((-1.82, -1.74, -1.66, -1.58), (.004, .012, .026, .030), y)  # largo del raccordo ai fianchi
            giu = fondo_ if fondo_ < 0 else -.002 + (fondo_ + .002) * morbido(0, orlo_, min(x - .279, .446 - x))
            z = quota(muso, lato * x, y)
            g[a, b] = bm.verts.new((lato * x, y, z - giu)), bm.verts.new((lato * x, y, z + .1))
    for a in range(U_):
        for b in range(V_):
            for k in (0, 1):
                bm.faces.new((g[a, b][k], g[a + 1, b][k], g[a + 1, b + 1][k], g[a, b + 1][k]))
    for a in range(U_):
        for b in (0, V_):
            bm.faces.new((g[a, b][0], g[a + 1, b][0], g[a + 1, b][1], g[a, b][1]))
    for b in range(V_):
        for a in (0, U_):
            bm.faces.new((g[a, b][0], g[a, b + 1][0], g[a, b + 1][1], g[a, b][1]))
    att = attrezzo(bm)
    for f in att.data.polygons:
        f.material_index, f.use_smooth = 0, abs(f.normal.z) > .6
    taglia(muso, att)
    # scarichi: due incavi nel cofano motore, dentro ci passa il tubo
    conca(corpo, giro([(lato * x, y) for x, y in [(.166, 1.62), (.168, 1.575), (.179, 1.557), (.195, 1.552), (.212, 1.557), (.226, 1.573), (.240, 1.62), (.246, 1.70),
                                                  (.235, 1.79), (.205, 1.83), (.178, 1.81), (.167, 1.72)]]),
          lambda s_, y, x: .035 * (1 - morbido(1.57, 1.79, y)) ** 1.2 * (1 - morbido(.188, .245, x)) - .0006, anelli=18, colore=0, bordo=0, con_x=True)

# fiancata scavata: sale in diagonale da dietro alla porta e finisce davanti alla ruota
# x della parete interna alle altezze SZ_, per ogni y; il bordo dello scavo e' SPIGOLO (y, z)
SZ_ = (-.10, .15, .20, .25, .30, .35, .40, .45)
SCAVO = ((-.42, (.985, 1.000)), (-.36, (.985, 1.000)), (-.27, (.962, .965, .984)), (-.20, (.950, .951, .954, .963, 1.006)),
         (-.12, (.944, .945, .946, .951, .974, 1.010)), (-.05, (.940, .940, .940, .944, .961, .993)), (.09, (.930, .930, .930, .932, .946, .979)),
         (.24, (.920, .920, .920, .921, .931, .969)), (.38, (.905, .905, .905, .906, .914, .964)), (.52, (.887, .887, .887, .889, .899, .945)),
         (.719, (.880, .880, .880, .882, .890, .925)))
SPIGOLO = [(-.42, -.1), (-.40, .15), (-.360, .1775), (-.275, .2375), (-.176, .3125), (-.145, .322), (-.10, .3245), (.20, .328), (.50, .334), (.72, .342)]


def dentro_(y, z):  # distanza dal bordo dello scavo, positiva dentro
    p, d = Vector((y, z)), 9
    for a, b in zip(SPIGOLO, SPIGOLO[1:]):
        a, b = Vector(a), Vector(b)
        t = min(1, max(0, (p - a).dot(b - a) / (b - a).length_squared))
        d = min(d, (p - a - (b - a) * t).length)
    return d if z < curva([q[0] for q in SPIGOLO], [q[1] for q in SPIGOLO], y) and y > -.415 else -d


def parete(y, z):
    def riga_(v):
        n = len(v)
        return curva(SZ_[:n], v, z) if z <= SZ_[n - 1] else v[-1] + (v[-1] - v[-2]) / (SZ_[n - 1] - SZ_[n - 2]) * (z - SZ_[n - 1])
    return curva([r[0] for r in SCAVO], [riga_(r[1]) for r in SCAVO], y)


YS_ = [-.43 + 1.149 * k / 150 for k in range(151)]
def file_z(y):  # le file della griglia seguono lo spigolo, cosi' il bordo viene pulito
    orlo = max(.142, curva([q[0] for q in SPIGOLO], [q[1] for q in SPIGOLO], y))
    return [-.10, .05] + [.13 + (orlo - .13) * k / 45 for k in range(46)] + [orlo + (.38 - orlo) * k / 15 for k in range(1, 16)]


for lato in (1, -1):
    bm = bmesh.new()
    g = []
    for y in YS_:
        fila = []
        for z in file_z(y):
            ok, dove, _, _ = corpo.ray_cast(Vector((lato * 2, min(y, .715), max(z, .10))), Vector((-lato, 0, 0)))
            pelle, e = abs(dove.x), dentro_(y, z)
            ripido = 1.1 + 1.5 * morbido(-.24, -.04, y)  # dolce sul davanti, quasi a gradino sotto alla porta
            a, b = min(parete(y, z), pelle - .004), pelle - ripido * e
            x = max(a, b) + .013 * math.exp(-abs(a - b) / .024) * min(1, e / .05) if e > 0 else b
            fila.append((bm.verts.new((lato * min(x, 1.15), y, z)), bm.verts.new((lato * 1.2, y, z))))
        g.append(fila)
    A_, B_ = len(YS_) - 1, len(file_z(0)) - 1
    for a in range(A_):
        for b in range(B_):
            for k in (0, 1):
                bm.faces.new((g[a][b][k], g[a + 1][b][k], g[a + 1][b + 1][k], g[a][b + 1][k]))
    for a in range(A_):
        for b in (0, B_):
            bm.faces.new((g[a][b][0], g[a + 1][b][0], g[a + 1][b][1], g[a][b][1]))
    for b in range(B_):
        for a in (0, A_):
            bm.faces.new((g[a][b][0], g[a][b + 1][0], g[a][b + 1][1], g[a][b][1]))
    att = attrezzo(bm)
    for f in att.data.polygons:
        f.material_index, f.use_smooth = 0, True
    taglia(corpo, att)
# sotto alla coda il bordo sale verso dietro; dietro alle ruote restano le piastre della 2026: tacca in alto, spigolo basso tagliato
def in_tinta(att):  # il taglio lascia una parete del colore dell'auto
    for f in att.data.polygons:
        f.material_index = 0
    return att


for v in corpo.data.vertices:  # nella 2026 le piastre arrivano 3 cm piu' indietro: la fiancata si allunga
    if v.co.y > 2.25:
        v.co.y += (v.co.y - 2.25) * .30 * morbido(.80, .852, abs(v.co.x))
taglia(corpo, in_tinta(attrezzo(di_fianco([(1.75, -.2), (1.75, .125), (1.972, .152), (2.222, .187), (2.236, .175), (2.300, .172), (2.450, .236), (2.7, .255), (2.7, -.2)], -1.2, 1.2))))
for lato in (1, -1):
    taglia(corpo, in_tinta(attrezzo(di_fianco([(2.270, .640), (2.284, .600), (2.286, .574), (2.440, .507), (2.455, .490), (2.455, .05), (2.7, .05), (2.7, .64)], lato * .850, lato * 1.2))))
# l'orlo della coda: dritto in mezzo, verso il parafango gira in avanti
giro_ = [(0, 2.396), (.30, 2.396), (.50, 2.394), (.56, 2.391), (.60, 2.385), (.65, 2.368), (.70, 2.343), (.75, 2.308), (.79, 2.281), (.835, 2.260), (.850, 2.254), (.850, 2.60)]
taglia(corpo, in_tinta(attrezzo(prisma([(-x, y) for x, y in giro_[:0:-1]] + giro_, lambda p, t: Vector((p[0], p[1], .05 + .95 * t))))))

for f in corpo.data.polygons:  # sotto al muso, nel vano della ruota davanti, il corpo e' nero
    if f.center.y < -1.215 and abs(f.center.x) > .44 and f.center.z < .56:
        f.material_index = 1
tappa(muso)

# coda vuota: resta una pelle di 2 cm e mezzo, le fiancate dietro alle ruote sono lame
CX, CY = [k * .015 for k in range(57)], [1.93 + .015 * k for k in range(39)]
bm = bmesh.new()
sotto, alto = {}, {}
for a, x in enumerate([-x for x in CX[:0:-1]] + CX):
    for b, y in enumerate(CY):
        yg = min(y - SPOSTA.y, 2.48)
        q = curva(LY, LX, yg) - stretta(y)
        xx = x * (q - .010) / CX[-1]
        sotto[a, b] = bm.verts.new((xx, y, -.12))
        cala = .014 * (1 - morbido(2.16, 2.24, y))  # dove la pelle e' ripida si guarda anche attorno, cosi' non si buca
        cima_ = min(intera(xx + dx, y + dy) for dx, dy in ((0, 0), (cala, 0), (-cala, 0), (0, cala), (0, -cala)))
        alto[a, b] = bm.verts.new((xx, y, cima_ - .011 + .007 * morbido(2.20, 2.37, y)))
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

# --- CABINA: vuota sotto alla pelle, con il ripiano del cruscotto davanti e il pozzo dei piedi
# contorni dei vetri: parabrezza visto da sopra (x, y), finestrino di fianco (y, z)
PARABREZZA = [(0, -1.250), (.060, -1.247), (.113, -1.237), (.170, -1.262), (.203, -1.266), (.293, -1.134), (.374, -.990), (.394, -.905), (.394, -.835),
              (.375, -.778), (.347, -.748), (.320, -.738), (.293, -.744), (.248, -.790), (.200, -.822), (.140, -.852), (.070, -.868), (0, -.873)]
FINESTRINO = [(-.610, .690), (-.320, .683), (-.190, .772), (-.055, .775), (-.058, .894), (-.535, .890)]
tutto = PARABREZZA + [(-x, y) for x, y in PARABREZZA[-2:0:-1]]
CRUSCOTTO, SPESSA = .632, .015


def cabina_alta(x, y):
    q = [quota(corpo, x + dx, y + dy) for dx, dy in ((0, 0), (.011, 0), (-.011, 0), (0, .011), (0, -.011))]
    return min(k if k is not None else 0 for k in q) - SPESSA


bm = bmesh.new()
file_ = []
for y, piano in [(y, CRUSCOTTO) for y in tratto(-1.225, -.772, 26)] + [(y, .100) for y in tratto(-.770, .020, 40)]:
    largo = .405
    while cabina_alta(largo, y) < piano + .012:
        largo -= .004
    xs = [largo * k / 28 for k in range(-28, 29)]
    file_.append([bm.verts.new((x, y, cabina_alta(x, y))) for x in xs] + [bm.verts.new((x, y, piano)) for x in xs[::-1]])
for a, b in zip(file_, file_[1:]):
    for k in range(len(a)):
        bm.faces.new((a[k], a[(k + 1) % len(a)], b[(k + 1) % len(a)], b[k]))
for f in (file_[0], file_[-1]):  # le due testate a strisce
    for k in range(56):
        bm.faces.new((f[k], f[k + 1], f[112 - k], f[113 - k]))
att = attrezzo(bm)
att.data.polygons.foreach_set('use_smooth', [True] * len(att.data.polygons))
att.data.set_sharp_from_angle(angle=.6)
taglia(corpo, att, almeno=.15)
taglia(corpo, attrezzo(scatola((-.040, -1.150, .262), (.325, -.760, .580))), almeno=.02)
taglia(corpo, attrezzo(prisma(stringi(tutto, .0015), lambda p, t: Vector((p[0], p[1], CRUSCOTTO + .004 + .6 * t)))), almeno=.002)
for lato in (1, -1):
    taglia(corpo, attrezzo(di_fianco(stringi(FINESTRINO, .0015), lato * .26, lato * .60)), almeno=.0008)
pelle_forata = corpo.data.copy()  # con i vetri aperti: per i pezzi neri attorno ai vetri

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
    o = pezzo(nome, bm, mat)
    netti(o.data)
    return o


# splitter: una lama a onda, alta in mezzo e sotto ai fari, che agli angoli sporge
def ali(nome, sezioni, mat, gradi=40):  # sezioni = [(x, contorno chiuso (y, z))] cucite una all'altra
    bm = bmesh.new()
    file_ = [[bm.verts.new((x, y, z)) for y, z in cont] for x, cont in sezioni]
    n = len(file_[0])
    for a, b in zip(file_, file_[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    for f in (file_[0], file_[-1]):  # tappi a strisce, dal filo di sopra a quello di sotto
        bm.faces.new((f[0], f[1], f[n - 1]))
        for i in range(1, n // 2):
            bm.faces.new((f[i], f[i + 1], f[n - i - 1], f[n - i]))
    o = pezzo(nome, bm, mat)
    netti(o.data, gradi)
    return o


def due_lati(xs):
    return [-x for x in xs[::-1] if x > 0] + list(xs)


SX = (0, .1, .2, .3, .4, .5, .6, .7, .8, .85, .9, .94, .96, .98, .99, .998)
SY = (-2.534, -2.532, -2.528, -2.521, -2.511, -2.499, -2.480, -2.460, -2.435, -2.420, -2.402, -2.384, -2.366, -2.327, -2.289, -2.235)
SK = (-2.50, -2.44, -2.36, -2.28, -2.18, -2.10, -2.0, -1.90)  # quote di sopra per ogni x, da davanti a dietro
SPL = {0: (170, 161, 150, 141, 134, 130, 129, 124), .10: (174, 162, 148, 140, 135, 131, 129, 126), .20: (187, 178, 165, 154, 144, 138, 133, 129),
       .30: (198, 190, 177, 164, 152, 144, 136, 130), .40: (201, 193, 180, 168, 154, 145, 136, 130), .50: (199, 189, 178, 167, 154, 145, 136, 130),
       .56: (186, 178, 169, 159, 148, 141, 134, 130), .60: (176, 168, 160, 153, 144, 139, 133, 129), .65: (161, 155, 149, 144, 138, 134, 131, 129),
       .70: (149, 143, 138, 135, 132, 131, 129, 129), .75: (138, 134, 130, 129, 128, 128, 128, 128), .80: (128, 127, 125, 124, 125, 125, 125, 125),
       .85: (120, 120, 120, 121, 122, 122, 122, 121), .90: (111, 111, 114, 115, 117, 117, 116, 114), .94: (102, 103, 104, 106, 107, 108, 108, 107),
       .97: (88, 88, 90, 92, 93, 95, 96, 95), .99: (73, 73, 73, 74, 77, 78, 79, 80), .998: (66, 66, 66, 67, 69, 70, 71, 72)}


def splitter_(x, scala=1, indietro=0):  # sezione: bordo tondo di 7 mm che s'ingrossa verso dietro
    x = abs(x)
    y0 = curva(SX, SY, x) + indietro
    piena = curva((.70, .80, .85, .90, .94, .97, .998), (.033, .028, .0245, .019, .0155, .0135, .0125), x)
    lungo = curva((.5, .7), (.055, .11), x)
    sopra, sotto_ = [], []
    for k in range(25):
        d = (y0 + 1.90) * -1 * (1 - math.cos(math.pi / 2 * k / 24)) if k else 0
        z = curva(SK, [curva(list(SPL), [r[j] for r in SPL.values()], x) for j in range(len(SK))], y0 + d) / 1000
        g_ = .007 + (piena - .007) * (1 - math.exp(-d / lungo))
        r_ = .0035 * (1 - math.sqrt(max(0, 1 - (1 - min(1, d / .0035)) ** 2)))
        sopra.append((y0 + d, z - r_))
        sotto_.append((y0 + d, z - g_ + r_))
    m = [((a[1] + b[1]) / 2) for a, b in zip(sopra, sotto_)]
    sopra = [(y, q + (z - q) * scala) for (y, z), q in zip(sopra, m)]
    sotto_ = [(y, q + (z - q) * scala) for (y, z), q in zip(sotto_, m)]
    return sopra + sotto_[:0:-1]


TAPPO = [(1.0005, .85, .006), (1.002, .55, .016), (1.0027, .2, .030)]
ali('splitter', [(-x, splitter_(.998, k, q)) for x, k, q in TAPPO[::-1]] + [(x, splitter_(x)) for x in due_lati([.998 * k / 60 for k in range(55)] + [.998 * (.9 + .1 * math.sin(math.pi / 2 * k / 12)) for k in range(1, 13)])] + [(x, splitter_(.998, k, q)) for x, k, q in TAPPO],
    CARBONIO)
# il muso si ferma dentro allo splitter, sotto non spunta niente
for lato in (1, -1):
    bm = bmesh.new()
    file_ = []
    for x in tratto(.50, 1.05, 24):
        q = [curva(list(SPL), [r[j] for r in SPL.values()], x) for j in range(len(SK))]
        file_.append([bm.verts.new((lato * x, y, z)) for y, z in [(y, curva(SK, q, y) / 1000 - .005) for y in tratto(-2.62, -1.905, 24)] + [(-1.905, -.2), (-2.62, -.2)]])
    for a, b in zip(file_, file_[1:]):
        for k in range(len(a)):
            bm.faces.new((a[k], a[(k + 1) % len(a)], b[(k + 1) % len(a)], b[k]))
    bm.faces.new(file_[0])
    bm.faces.new(file_[-1])
    taglia(muso, attrezzo(bm))
tappa(muso)
for lato in (1, -1):
    pezzo('montante_bocca', di_fianco([(-2.47, .14), (-2.44, .30), (-2.1, .30), (-2.1, .08), (-2.4, .10)], lato * .075, lato * .092), CARBONIO, smusso=.004)

    # alette dentro alla bocca, sotto ai fari
    # incavate: una cornice sottile che segue il labbro, dentro la conca
    AX = (.372, .385, .42, .46, .50, .54, .58, .618)
    AB, AF = (-2.460, -2.447, -2.424, -2.403, -2.385, -2.362, -2.338, -2.318), (-2.432, -2.415, -2.388, -2.369, -2.351, -2.328, -2.301, -2.276)
    FUORI_ = [(.372, .308), (.400, .288), (.430, .273), (.46, .267), (.50, .266), (.54, .2685), (.58, .274), (.618, .279), (.618, .345), (.58, .3455),
              (.54, .3385), (.50, .331), (.46, .325), (.42, .320), (.385, .314)]
    DENTRO_ = [(.405, .309), (.425, .296), (.45, .286), (.48, .282), (.52, .282), (.56, .285), (.580, .2875), (.596, .291), (.5965, .3365), (.58, .3345),
               (.54, .3315), (.50, .3245), (.46, .3175), (.43, .3125), (.412, .3105)]
    bm = bmesh.new()
    cont = [[bm.verts.new((lato * x, curva(AX, yy, x) + dy, z)) for x, z in q] for q, yy, dy in
            ((FUORI_, AF, .012), (FUORI_, AB, .004), ([(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25) for a, b in zip(FUORI_, DENTRO_)], AB, 0),
             ([(a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75) for a, b in zip(FUORI_, DENTRO_)], AB, 0), (DENTRO_, AB, .004), (DENTRO_, AF, 0))]
    for a, b in zip(cont, cont[1:]):
        for k in range(15):
            bm.faces.new((a[k], a[(k + 1) % 15], b[(k + 1) % 15], b[k]))
    bm.faces.new(cont[0])
    bm.faces.new(cont[-1])
    netti(pezzo('aletta_bocca', bm, CARBONIO).data, 50)

    # lama sottile sopra allo splitter, dentro alla bocca
    LX = (.16, .17, .18, .20, .25, .30, .40, .50, .56, .60)
    LZ = ((161, 167, 172, 182, 190, 192, 192, 190, 180, 165), (161, 163, 169, 180, 190, 193, 193, 191, 179, 160), (159, 164, 173, 186, 206, 210, 210, 207, 188, 159))

    def lametta_(x, t):
        a, b, d = (curva(LX, q, abs(x)) / 1000 for q in LZ)
        return a * (1 - t) * (1 - 2 * t) + b * 4 * t * (1 - t) + d * t * (2 * t - 1)


    lama('lametta_bocca', [(lato * x, curva(LX, (-2.305, -2.305, -2.305, -2.305, -2.297, -2.291, -2.272, -2.253, -2.237, -2.225), x),
                            curva((.25, .40, .60), (-2.10, -2.085, -2.063), x)) for x in tratto(.16, .60, 30)], lametta_, .007, CARBONIO)

# fondo: piatto, sporge un dito sotto alle porte; dietro sale l'estrattore
FO = [(.60, -1.95), (.60, -1.20), (.95, -1.17), (.97, -1.10), (.97, 1.16), (.60, 1.18), (.60, 1.61)]
pezzo('fondo', prisma(FO + [(-x, y) for x, y in FO[::-1]], lambda p, t: Vector((p[0], p[1], .113 + .012 * t))), CARBONIO)
ES_X = (0, .12, .20, .28, .36, .44, .52, .56, .608)
ESTRATTORE = {1.60: (116,) * 9, 1.68: (134, 134, 133, 131, 129, 126, 123, 121, 119), 1.80: (178, 178, 175, 169, 162, 153, 143, 139, 132),
              1.90: (200, 200, 197, 191, 181, 168, 154, 147, 138), 2.00: (224, 223, 220, 213, 200, 183, 164, 155, 142), 2.10: (246, 245, 242, 234, 218, 197, 176, 165, 149),
              2.20: (266, 264, 260, 251, 233, 211, 188, 176, 160), 2.30: (280, 279, 275, 264, 246, 225, 203, 191, 176), 2.40: (292, 291, 287, 276, 258, 237, 215, 204, 189),
              2.449: (295, 294, 289, 277, 260, 239, 217, 206, 191)}
lama('estrattore', [(k * .0304, 1.60, 2.449) for k in range(-20, 21)],
     lambda x, t: .010 + curva(list(ESTRATTORE), [curva(ES_X, r, abs(x)) for r in ESTRATTORE.values()], 1.60 + .849 * t) / 1000, .010, CARBONIO)
for lato in (1, -1):
    # bordo del fondo sotto alle porte e derive verso terra
    pezzo('bordo_fondo', prisma([(.90, .085), (1.012, .085), (1.022, .096), (1.022, .134), (1.012, .146), (.90, .146)],
                                lambda p, t: Vector((lato * p[0], -1.235 + 2.45 * t, p[1]))), CARBONIO, smusso=.004)
    pezzo('bordo_fondo', scatola((min(lato * .90, lato * 1.004), -1.040, .13), (max(lato * .90, lato * 1.004), -.175, .172)), CARBONIO, smusso=.004)
    pezzo('deriva_fondo', di_fianco([(-1.2287, .09), (-.9935, .09), (-1.046, .063), (-1.2287, .054)], lato * 1.008, lato * 1.016), CARBONIO)
    pezzo('deriva_fondo', di_fianco([(.971, .10), (1.212, .10), (1.212, .070), (.971, .0876)], lato * 1.008, lato * 1.016), CARBONIO)
    # piastra dentro alla fiancata scavata
    # parete del passaruota davanti: scende dal bordo dietro del foro e gira attorno alla gomma
    CURVA_ = [(-1.268, .50), (-1.236, .420), (-1.206, .330), (-1.200, .260), (-1.214, .190), (-1.236, .120)]
    bm = bmesh.new()
    g = []
    for x in tratto(.430, .912, 19):
        # sopra resta un dito sotto alla pelle
        cima = min(quota(muso, lato * x, -1.268), quota(muso, lato * x, -1.262)) - .007
        g.append([(bm.verts.new((lato * x, y, z)), bm.verts.new((lato * x, y + .005, z))) for y, z in [(-1.268, cima)] + CURVA_])
    for a in range(len(g) - 1):
        for b in range(len(CURVA_)):
            for k in (0, 1):
                bm.faces.new((g[a][b][k], g[a + 1][b][k], g[a + 1][b + 1][k], g[a][b + 1][k]))
        for b in (0, len(CURVA_)):
            bm.faces.new((g[a][b][0], g[a + 1][b][0], g[a + 1][b][1], g[a][b][1]))
    for b in range(len(CURVA_)):
        for a in (0, len(g) - 1):
            bm.faces.new((g[a][b][0], g[a][b + 1][0], g[a][b + 1][1], g[a][b][1]))
    netti(pezzo('parete_ruota', bm, NERO if 'NERO' in globals() else CARBONIO).data, 50)
    pezzo('piastra_fianco', scatola((min(lato * .89, lato * .937), .509, .13), (max(lato * .89, lato * .937), .722, .308)), VERNICE)
    pezzo('paratia_estrattore', di_fianco([(1.60, .085), (1.60, .122), (1.80, .139), (2.0, .150), (2.2, .169), (2.449, .200), (2.449, .120), (2.2, .085)], lato * .603, lato * .613), CARBONIO)
    pezzo('montante_estrattore', di_fianco([(2.33, .16), (2.33, .398), (2.355, .398), (2.355, .16)], lato * .604, lato * .612), CARBONIO)
# chiglia a V sotto all'estrattore
bm = bmesh.new()
a = [bm.verts.new((x, y, .114)) for x, y in ((-.156, 1.85), (.156, 1.85), (0, 2.446))]
b = [bm.verts.new((x, y, z)) for x, y, z in ((-.156, 1.85, .192), (.156, 1.85, .192), (0, 2.446, .298))]
bm.faces.new(a)
bm.faces.new(b)
for k in range(3):
    bm.faces.new((a[k], a[(k + 1) % 3], b[(k + 1) % 3], b[k]))
pezzo('chiglia', bm, CARBONIO)


def tubo(nome, a, b, r, mat, n=16):  # asta tonda da a a b
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b - a).length)
    M = Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    o = pezzo(nome, bm, mat, liscio=True)
    for f in o.data.polygons:
        f.use_smooth = len(f.vertices) == 4
    return o


# struttura con il gancio dietro e i tiranti
for a, b in (((-.068, .303), (-.058, .402)), ((.058, .303), (.068, .402)), ((-.068, .303), (.068, .313)), ((-.068, .392), (.068, .402))):
    pezzo('gancio_dietro', scatola((a[0], 2.300, a[1]), (b[0], 2.356, b[1])), CARBONIO)
U_ = [(-.040, .397), (-.040, .350), (-.038, .338), (-.032, .327), (-.022, .321), (0, .319), (.022, .321), (.032, .327), (.038, .338), (.040, .350), (.040, .397)]
for a, b in zip(U_, U_[1:]):
    tubo('gancio_dietro', (a[0], 2.362, a[1]), (b[0], 2.362, b[1]), .006, ROSSO)
for lato in (1, -1):
    tubo('tirante', (lato * .065, 2.345, .392), (lato * .480, 2.33, .237), .004, CARBONIO)
    tubo('tirante', (lato * .330, 2.30, .285), (lato * .480, 2.35, .350), .004, CARBONIO)

# presa d'aria sul tetto: un pezzo a se', tre bocche tonde, dietro si perde nel cofano motore
def tondo(mx, mz, cx, cz, n=48, e=.45):
    out = []
    for k in range(n):
        u, v = math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)
        out.append((cx + mx * math.copysign(abs(u) ** e, u), cz + mz * math.copysign(abs(v) ** e, v)))
    return out


# mezza larghezza a ogni y; in cima segue la schiena del cofano motore, sotto affonda nella pelle
SCHIENA = ((-.150, .146, 1.052, 1.143), (-.142, .151, 1.047, 1.148), (-.05, .151, 1.045, 1.148), (.04, .151, 1.040, 1.146)) + tuple(
    (y, curva((.04, .16, .32, .57, .75, .93, 1.18, 1.43, 1.60), (.151, .150, .136, .108, .090, .072, .056, .041, .030), y),
     quota(corpo, 0, y) - curva((.10, .30, .80, 1.6), (.105, .17, .17, .06), y), quota(corpo, 0, y) + curva((.10, 1.0, 1.35, 1.60), (.0035, .0035, .002, -.006), y))
    for y in (.10 + .06 * k for k in range(26)))
bm = bmesh.new()
prec = None
for y, mx, z0, z1 in SCHIENA:
    tetto = (z0 + z1) / 2
    fila = [bm.verts.new((x * (1 + .25 * max(0, (tetto - z) / (z1 - z0)) * min(1, max(0, y / .3))), y, z)) for x, z in tondo(mx, (z1 - z0) / 2, 0, tetto, e=.36)]
    if prec is None:
        bm.faces.new(fila)
    else:
        for k in range(48):
            bm.faces.new((prec[k], prec[(k + 1) % 48], fila[(k + 1) % 48], fila[k]))
    prec = fila
bm.faces.new(prec)
taglia(corpo, attrezzo(scatola((-.142, -.3, 1.050), (.142, .015, 1.136))))  # il vuoto dietro alle bocche
presa = pezzo('presa_tetto', bm, CARBONIO, NERO, liscio=True)
taglia(presa, attrezzo(prisma(tondo(.142, .043, 0, 1.0975, e=.3), lambda p, t: Vector((p[0], -.3 + .31 * t, p[1])))))
for lato in (1, -1):  # due divisori
    pezzo('divisore_presa', scatola((lato * .052 - .004, -.135, 1.05), (lato * .052 + .004, .015, 1.142)), CARBONIO)
# telecamera sopra alla presa
LENTE = giro([(-.004, 1.213), (.004, 1.227), (.028, 1.236), (.058, 1.238), (.088, 1.229), (.108, 1.213), (.085, 1.206), (.020, 1.205)], 5)
netti(pezzo('telecamera', di_fianco(LENTE, -.036, .036), CARBONIO).data)
for lato in (1, -1):  # le due guance, un dito piu' grandi
    netti(pezzo('telecamera', di_fianco([(.052 + (y - .052) * 1.04, 1.220 + (z - 1.220) * 1.18) for y, z in LENTE], lato * .036, lato * .047), CARBONIO).data)
pezzo('telecamera_gambo', di_fianco([(.020, 1.12), (.030, 1.21), (.085, 1.21), (.100, 1.12)], -.008, .008), CARBONIO)

# alette sul tetto: una per lato, dritte in cima e tonde davanti, e una bassa in mezzo
for lato in (1, -1):
    ys = [-.446 + .374 * (k / 40) ** 1.6 for k in range(41)]
    alto = [(y, quota(corpo, .221, y) + (1.0365 - quota(corpo, .221, y)) * min(1, max(0, (y + .446) / .055)) ** .45) for y in ys]
    pezzo('aletta_tetto', di_fianco(alto + [(y, quota(corpo, .221, y) - .02) for y in ys[::-1]], lato * .2165, lato * .2255), CARBONIO)
    # deriva lungo il bordo esterno dell'apertura davanti
    ys = [-1.885 + .675 * k / 30 for k in range(31)]
    alto = [(y, quota(muso, .884, y) + .002 + .026 * morbido(-1.90, -1.35, y)) for y in ys]
    pezzo('deriva_parafango', di_fianco(alto + [(y, z - .045) for y, z in alto[::-1]], lato * .881, lato * .887), CARBONIO)
    # gamba e bocca degli scarichi
    tubo('scarico', (lato * .194, 1.541, .5195), (lato * .194, 1.582, .514), .023, CERCHIO, 32)
    tubo('scarico', (lato * .194, 1.540, .5195), (lato * .194, 1.5825, .5139), .019, NERO, 32)
ys = [-.855 + .535 * k / 30 for k in range(31)]
pezzo('costola_tetto', di_fianco([(y, quota(corpo, 0, y) + .002 + .022 * morbido(-.90, -.35, y)) for y in ys] +
                                 [(y, quota(corpo, 0, y) - .01) for y in ys[::-1]], -.003, .003), CARBONIO)
ys = [-2.434 + 1.08 * k / 40 for k in range(41)]
pezzo('costola_cofano', di_fianco([(y, quota(muso, 0, y) + .001 + .020 * morbido(-2.45, -1.45, y)) for y in ys] +
                                  [(y, quota(muso, 0, y) - .01) for y in ys[::-1]], -.002, .002), CARBONIO)
# gancio di traino sul cofano
D_ = [(.0, -1.760), (.030, -1.752), (.048, -1.728), (.052, -1.690), (.050, -1.655), (0, -1.652), (-.050, -1.655), (-.052, -1.690), (-.048, -1.728), (-.030, -1.752)]
D_ = giro(D_, 3)
for a, b in zip(D_, D_[1:] + D_[:1]):
    tubo('gancio_davanti', (*a, quota(muso, *a) + .004), (*b, quota(muso, *b) + .004), .006, ROSSO)

# pinna, dal tetto fin quasi all'ala; il bordo dietro e' quello della 2026, 6 cm piu' avanti (foto della 51)
PINNA = [(.09, 1.06), (.09, 1.165), (.80, 1.091), (1.460, 1.031), (1.493, 1.030), (1.525, 1.040), (1.800, 1.168), (1.830, 1.174), (2.466, 1.187), (2.473, 1.181),
         (2.473, 1.087), (2.332, .974), (2.325, .930), (2.185, .910), (2.150, .887), (2.067, .828), (2.010, .785), (1.975, .745), (1.950, .680), (1.942, .590), (1.940, .44), (1.85, .47), (1.5, .60),
         (1.0, .82), (.5, 1.0)]
pezzo('pinna', di_fianco(PINNA, -.0045, .0045), CARBONIO)

# ala: due piani e le paratie che nascono dai parafanghi
def fila_(y0, y1, n=22):  # punti fitti sul naso
    return [y0 + (y1 - y0) * (1 - math.cos(math.pi / 2 * k / n)) for k in range(n + 1)]


def profilo(y0, y1, sopra, sotto_, naso, tondo_=.010, scala=1):  # contorno chiuso dalle quote di sopra e di sotto
    su, giu = [], []
    for y in fila_(y0, y1):
        q = math.sqrt(min(1, (y - y0) / tondo_))
        a, b = naso + (sopra(y) - naso) * q, naso + (sotto_(y) - naso) * q
        m = (a + b) / 2
        su.append((y, m + (a - m) * scala))
        giu.append((y, m + (b - m) * scala))
    return su + giu[:0:-1]


# piano alto, fisso
AY = (2.241, 2.25, 2.27, 2.29, 2.31, 2.33, 2.35, 2.37, 2.39, 2.41, 2.416)
AS = (.9055, .906, .905, .904, .904, .907, .910, .914, .920, .927, .929)
AG = (.899, .898, .893, .889, .887, .890, .895, .902, .911, .921, .925)
alto_p = profilo(2.241, 2.416, lambda y: curva(AY, AS, y), lambda y: curva(AY, AG, y), .902, .008)
ali('ala_sopra', [(-.918, alto_p), (.918, alto_p)], CARBONIO)
# flap: in punta il bordo dietro si alza e torna in avanti
BY = (2.401, 2.41, 2.43, 2.45, 2.47, 2.49, 2.51, 2.517)
BS, BG = (.941, .943, .948, .955, .962, .971, .981, .985), (.936, .936, .940, .945, .953, .963, .975, .9795)
SU_X = (.82, .85, .875, .89, .905, .918)
SU_ = {2.401: (0, 0, 1, 1, 1, 2), 2.43: (0, 1, 1, 3, 5, 9), 2.45: (0, 1, 2, 4, 9, 18), 2.47: (0, 1, 4, 8, 16, 27), 2.49: (0, 2, 5, 11, 24, 36), 2.517: (0, 2, 8, 17, 34, 48)}


def flap_(x):
    su = lambda y: curva(list(SU_), [curva(SU_X, r, abs(x)) for r in SU_.values()], y) / 1000
    return profilo(2.401, curva(SU_X, (2.517, 2.517, 2.513, 2.503, 2.484, 2.461), abs(x)), lambda y: curva(BY, BS, y) + su(y), lambda y: curva(BY, BG, y) + su(y), .939, .006)


ali('ala_flap', [(x, flap_(x)) for x in due_lati([0, .60] + tratto(.80, .918, 16))], CARBONIO)
# piano basso: verso le punte s'ingrossa sotto, e la punta tonda si appoggia al parafango
CY_ = (2.12, 2.16, 2.19, 2.208, 2.21, 2.215, 2.225, 2.24, 2.26, 2.28, 2.31, 2.34, 2.37, 2.40, 2.43, 2.45, 2.465, 2.4735)
CS = (.650, .643, .639, .638, .638, .639, .641, .642, .643, .643, .644, .646, .649, .652, .657, .660, .663, .665)
CGX = (0, .50, .55, .60, .65, .70, .75, .80, .85, .905)
CG = {2.12: (625, 624, 623, 620, 617, 612, 608, 607, 620, 638), 2.22: (625, 624, 623, 620, 617, 612, 608, 605, 607, 613), 2.28: (623.5, 623, 621, 617, 614, 609, 604, 601, 604, 608),
      2.34: (626, 626, 624, 621, 617, 613, 610, 608, 610, 615), 2.40: (633.5, 633, 632, 629, 627, 624, 621, 621, 624, 629),
      2.45: (647.5, 647, 646.5, 645.5, 645.5, 644.5, 643.5, 642.5, 644.5, 647.5), 2.4735: (655.5,) * 10}


def basso_(x, scala=1):
    x = abs(x)
    col = [curva(CGX, r, x) / 1000 for r in CG.values()]
    return profilo(curva((.888, .905), (2.208, 2.125), x), 2.4735, lambda y: curva(CY_, CS, y), lambda y: curva(list(CG), col, y), curva((.888, .905), (.631, .641), x), .012, scala)


PUNTA = [(.9075, .90), (.9095, .72), (.911, .42)]
o = ali('ala_sotto', [(-x, basso_(x, k)) for x, k in PUNTA[::-1]] + [(x, basso_(x)) for x in due_lati([0, .40] + tratto(.50, .88, 13) + [.888, .892, .896, .900, .905])] + [(x, basso_(x, k)) for x, k in PUNTA],
    CARBONIO)
for v in o.data.vertices:  # davanti la punta rientra e nasce da sotto alla paratia
    if v.co.y < 2.22 and abs(v.co.x) > .87:
        v.co.x -= math.copysign(.026 * ((2.22 - v.co.y) / .095) ** 1.2, v.co.x)
    if v.co.y > 2.28:  # nella 2026 la lama sporge 27 mm in piu'
        v.co.y += (v.co.y - 2.28) * .1370
pezzo('ala_sotto_labbro', scatola((-.9085, 2.4977, .656), (.9085, 2.5007, .668)), CARBONIO)
for x in (-.586, -.271, .271, .586):
    pezzo('derivetta_ala', di_fianco([(2.336, .903), (2.337, .925), (2.345, .944), (2.372, .960), (2.387, .970), (2.405, .980), (2.430, .990), (2.452, 1.000), (2.466, 1.005), (2.480, 1.0075), (2.493, 1.004), (2.502, .994), (2.506, .978), (2.506, .968), (2.430, .944), (2.405, .920)], x - .002, x + .002), CARBONIO)
# montante della 2026: sottile e inclinato in avanti fino alla coda
piede = next(k for k in range(200) if .466 - .001 * k * .877 < quota(corpo, 0, 2.157 - .001 * k) - .006)
pezzo('montante_ala', di_fianco([(2.297, .632), (2.251, .567), (2.157, .466), (2.157 - .001 * piede, .466 - .000877 * piede), (2.201 - .001 * piede, .461 - .000877 * piede),
                                 (2.201, .461), (2.289, .555), (2.340, .633)], -.0025, .0025), CARBONIO)
# paratia della 2026, calcolata insieme dalle foto della 50 (di fianco) e della 51 (di tre quarti): parte piu' avanti di quella del 2024
# e i tagli, stretti e paralleli, scendono fino alla pelle del parafango
SCHIENA = [k * .02 + 1.52 for k in range(26)]
PARATIA = [(1.503, .818), (2.032, 1.160), (2.060, 1.174), (2.092, 1.182), (2.470, 1.190), (2.479, 1.186), (2.481, 1.176), (2.477, .908), (2.468, .889), (2.445, .871),
           (2.314, .752), (2.299, .726), (2.291, .692), (2.285, .625), (2.13, .620), (2.09, .640)] + [(y, quota(corpo, .9225, y) - .012) for y in SCHIENA[::-1]]


def feritoia(y0, y1, alta=.877, pende=1.183):  # y in cima davanti e dietro; il bordo basso segue la pelle
    def giu(y):
        z = alta
        while z > .60 and z > (quota(corpo, .9225, y - (alta - z) * pende) or 0) + .004:
            z -= .001
        return y - (alta - z) * pende, z
    return [(y0, alta), (y1, alta), giu(y1), giu(y0)]


FERITOIE = [feritoia(*q) for q in ((1.861, 1.937), (2.022, 2.095), (2.183, 2.256))]
print('FERITOIE', [[(round(a, 3), round(b, 3)) for a, b in f] for f in FERITOIE], [round(q[1], 3) for q in PARATIA[16:]]) if DIRE else None
for lato in (1, -1):
    o = pezzo('paratia_ala', di_fianco(PARATIA, lato * .9175, lato * .928), CARBONIO, NERO)
    for f in FERITOIE:
        # angoli appena stondati
        taglia(o, attrezzo(di_fianco(angoli(f), lato * .90, lato * .95)))
    # in basso la paratia piega verso l'interno, fino a poggiare sull'ala bassa
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 1.2 and abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-4],
                    offset=.0028, segments=3, profile=.5, affect='EDGES', clamp_overlap=True)  # bordi tondi
    for co, no in [((0, 0, z), (0, 0, 1)) for z in (.88, .84, .80, .76, .73, .70, .68, .66)] + [((0, y, 0), (0, 1, 0)) for y in (1.75, 1.85, 1.95, 2.05, 2.13, 2.20)]:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, dist=1e-5)
    for v in bm.verts:
        v.co.x -= lato * curva((.64, .66, .68, .70, .73, .76, .80, .84, .90), (.032, .0305, .028, .025, .0205, .016, .011, .006, 0), v.co.z) \
            * min(1, max(0, (v.co.y - 1.65) / .55))
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(o.data)
    bm.free()
    netti(o.data, 40)

# specchietti
for lato in (1, -1):
    # punta tonda, spigoli vivi verso dietro; taglio obliquo, specchio incassato in una cornice sottile
    SEZ = ((-1.1235, .884, .906, .757, .769), (-1.1215, .872, .915, .750, .777), (-1.115, .858, .927, .7455, .782), (-1.10, .842, .943, .7385, .788), (-1.08, .8325, .953, .729, .794),
           (-1.05, .821, .964, .718, .7995), (-1.02, .818, .972, .711, .803), (-.99, .8165, .977, .708, .805), (-.96, .816, .981, .706, .806), (-.90, .8155, .984, .705, .8065),
           (-.84, .8155, .985, .705, .8065))
    CH = [q[0] for q in SEZ]
    bm = bmesh.new()
    giri = []
    for y in [-1.1235, -1.1228, -1.1215, -1.1185] + tratto(-1.115, -.84, 30):
        x0, x1, z0, z1 = (curva(CH, [q[k] for q in SEZ], y) for k in (1, 2, 3, 4))
        vivo = curva((-1.12, -1.08, -1.02, -.96), (.75, .55, .30, .13), y)  # tondo in punta, squadrato dietro
        fila = []
        for u, v in tondo(.5, .5, 0, 0, 56, vivo):
            z = z0 + (z1 - z0) * (v + .5)
            x = x0 + (x1 - x0) * (u + .5)
            z += .009 * max(0, (.90 - x) / .085) * (.5 - v) * morbido(-1.10, -1.0, y)  # sotto sale verso l'abitacolo
            x -= .016 * max(0, u) * 2 * (.5 - v) * morbido(-1.10, -.98, y)  # il lato di fuori pende
            fila.append(bm.verts.new((lato * x, y, z)))
        giri.append(fila)
    bm.faces.new(giri[0])
    for a, b in zip(giri, giri[1:]):
        for n in range(56):
            bm.faces.new((a[n], a[(n + 1) % 56], b[(n + 1) % 56], b[n]))
    bm.faces.new(giri[-1])
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(lato * .825, -.963, .755), plane_no=(-lato * .58, 1, 0), clear_outer=True)
    bordo_ = bmesh.ops.contextual_create(bm, geom=[e for e in bm.edges if e.is_boundary])['faces']
    bmesh.ops.inset_region(bm, faces=bordo_, thickness=.0035, depth=0)
    vetro_f = bmesh.ops.extrude_discrete_faces(bm, faces=bordo_)['faces']
    bmesh.ops.translate(bm, verts=vetro_f[0].verts, vec=(lato * .58 * .006, -.006, 0))
    vetro_f[0].material_index = 1
    o = pezzo('specchietto', bm, CARBONIO, SPECCHIO, liscio=True)
    netti(o.data, 45)
    pezzo('aletta_specchietto', di_fianco([(-1.116, .778), (-1.10, .7885), (-1.08, .800), (-1.05, .809), (-1.02, .814), (-.99, .817), (-.942, .8185), (-.942, .8045), (-.99, .800), (-1.05, .785)],
                                          lato * .868, lato * .8725), CARBONIO)
    # gambo: una lama sottile che sale inclinata
    bm = bmesh.new()
    prec = None
    base = quota(muso, lato * .872, -1.085) - .012
    for x, y0, y1, z, g_ in ((.872, -1.152, -1.038, base, .021), (.872, -1.150, -1.040, base + .016, .020), (.872, -1.142, -1.048, base + .019, .013),
                            (.873, -1.136, -1.054, base + .024, .011), (.880, -1.104, -1.024, .745, .010)):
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

Z_ = 2 * math.pi


def cuci(bm, file_, tappi=True):  # unisce sezioni con lo stesso numero di punti
    n = len(file_[0])
    for a, b in zip(file_, file_[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if tappi:
        bm.faces.new(file_[0])
        bm.faces.new(file_[-1])


def morbida_(P, n=5):  # linea aperta e morbida che passa per i punti
    out = []
    for i in range(len(P) - 1):
        a, b, c_, d = (Vector(P[min(max(i + k, 0), len(P) - 1)]) for k in (-1, 0, 1, 2))
        for k in range(n):
            t = k / n
            out.append(tuple((b * 2 + (c_ - a) * t + (a * 2 - b * 5 + c_ * 4 - d) * t * t + (b * 3 - a - c_ * 3 + d) * t ** 3) / 2))
    return out + [tuple(P[-1])]


# --- VETRI: il pezzo di pelle dentro al contorno, appena sopra la vernice
# coordinate dell'auto
# linea della porta: di fianco (y, z), poi vista da sopra (x, y) dove sale sul tetto
PORTA_F = [(-.007, .800), (-.0175, .695), (-.0475, .6275), (-.130, .587), (-.280, .5795), (-.450, .580), (-.625, .5825),
           (-.692, .605), (-.715, .650), (-.6775, .7775), (-.620, .850)]
PORTA_A = [(.315, -.549), (.260, -.495), (.217, -.450), (.118, -.342), (.092, -.285), (.080, -.220), (.084, -.170), (.112, -.115), (.160, -.085), (.235, -.045), (.320, -.015)]
PORTA_NERA = [(-.690, .665), (-.630, .650), (-.420, .646), (-.300, .652), (-.180, .735), (-.060, .742), (.000, .762), (.034, .787), (.031, .815), (.012, .855), (-.004, .888), (-.028, .911), (-.060, .919),
              (-.300, .926), (-.540, .922), (-.640, .850)]  # la cornice nera attorno al finestrino, a punta dietro (corta come nella 2026)


def lastra(nome, contorno, posto, pelle=None, mat=VETRO, su=.0025):
    bm = bmesh.new()
    a = [bm.verts.new(posto(p, 0)) for p in contorno]
    b = [bm.verts.new(posto(p, 1)) for p in contorno]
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


lastra('parabrezza', tutto, lambda p, t: Vector((p[0], p[1], .50 + .7 * t)))
for nome, lato in (('finestrino_S', 1), ('finestrino_D', -1)):
    fianco = lambda p, t: Vector((lato * (.22 + .3 * t), p[0], p[1]))
    lastra(nome, FINESTRINO, fianco, su=.005)
    lastra('nero_' + nome, giro(PORTA_NERA, 4), fianco, pelle_forata, CARBONIO)
    # la fessura scura fra la porta e la carrozzeria, dal tetto alla cornice (2026)
    lastra('fessura_porta', [(.240, -.0455), (.262, -.0355), (.285, -.0268), (.305, -.0190), (.325, -.0120), (.345, -.0060), (.372, .000), (.372, -.040), (.345, -.042), (.325, -.044), (.300, -.047), (.270, -.049)], lambda p, t: Vector((lato * p[0], p[1], .875 + .3 * t)), pelle_forata, NERO, .0014)

# davanti al vetro il cofano e' nero fin quasi al gancio; ai lati i montanti neri arrivano alla porta
COFANO_NERO = [(0, -1.440), (.12, -1.438), (.222, -1.430), (.252, -1.395), (.325, -1.205), (.372, -1.07), (.385, -.96), (.30, -.92), (0, -.92)]
for pelle in (pelle_muso, pelle_forata):
    lastra('nero_cofano', COFANO_NERO + [(-x, y) for x, y in COFANO_NERO[-2:0:-1]], lambda p, t: Vector((p[0], p[1], .45 + .60 * t)), pelle, CARBONIO, .0010)
for lato in (1, -1):
    lastra('nero_montante', giro([(-.885, .642), (-.800, .634), (-.700, .652), (-.640, .680), (-.610, .800), (-.560, .900), (-.600, .915), (-.700, .880), (-.800, .812), (-.860, .730)], 4),
           lambda p, t: Vector((lato * (.18 + .35 * t), p[0], p[1])), pelle_forata, CARBONIO, .0015)
# la cresta in carbonio che dalla presa scende sul cofano motore fino alla pinna
CRESTA = [(.044, 1.35), (.041, 1.43), (.026, 1.65), (.012, 1.88), (0, 1.95)]
CRESTA = CRESTA + [(-x, y) for x, y in CRESTA[-2::-1]]
lastra('cresta', CRESTA, lambda p, t: Vector((p[0], p[1], .40 + .85 * t)), pelle_vetri, CARBONIO, .0015)
# tergicristallo: perno carenato e braccio che sale in mezzo al vetro
pieno = bpy.data.objects.new('pieno', pelle_vetri)  # la pelle com'era prima di aprire i vetri
raccolta.objects.link(pieno)
bpy.context.view_layer.update()


def vetro_(y):
    return max(quota(pieno, 0, y), quota(muso, 0, y))


ys = [-1.385 + .15 * k / 20 for k in range(21)]
bm = bmesh.new()
prec = None
for k, y in enumerate(ys):
    m = .004 + .017 * math.sin(math.pi * min(1, (k + .5) / 21) ** .8)
    fila = [bm.verts.new((m * math.cos(t), y, vetro_(y) - .004 + 1.5 * m * max(0, math.sin(t)))) for t in (2 * math.pi * n / 20 for n in range(20))]
    if prec is None:
        bm.faces.new(fila)
    else:
        for n in range(20):
            bm.faces.new((prec[n], prec[(n + 1) % 20], fila[(n + 1) % 20], fila[n]))
    prec = fila
bm.faces.new(prec)
pezzo('tergi_perno', bm, CARBONIO, liscio=True)
ys = [-1.29 + .30 * k / 16 for k in range(17)]
pezzo('tergi_braccio', di_fianco([(y, vetro_(y) + .026 - .008 * k / 16) for k, y in enumerate(ys)] +
                                 [(y, vetro_(y) + .013) for y in ys[::-1]], -.005, .005), CARBONIO)
ys = [-1.235 + .27 * k / 16 for k in range(17)]
pezzo('tergi_spazzola', di_fianco([(y, vetro_(y) + .012) for y in ys] + [(y, vetro_(y) + .001) for y in ys[::-1]], -.0035, .0035), NERO)
bpy.data.objects.remove(pieno)
# fari: una striscia di luce sullo spigolo del muso; sotto, incassato dietro al vetro, il blocco dei proiettori
# la striscia e' misurata sulle foto delle auto 50 e 51, il faro sulla guida: contorni (x, z) visti da davanti
FARO = [(.450, .334), (.515, .356), (.645, .398), (.80, .450), (.889, .4835), (.8935, .480), (.9035, .4545), (.900, .4505), (.80, .413), (.645, .366), (.530, .338), (.460, .327)]
SCURO = [(.682, .354), (.735, .374), (.806, .398), (.828, .410), (.845, .424), (.865, .444), (.885, .457), (.902, .460), (.913, .450), (.9165, .42), (.9175, .36), (.9165, .30),
         (.908, .271), (.890, .250), (.866, .238), (.78, .227), (.716, .226), (.704, .240)]
FONDO = [(.60, 2.190), (.690, 2.126), (.912, 1.980), (1.0, 1.955)]  # x, -y del fondo dell'incasso
# il blocco in carbonio: tre pannelli a scalino divisi da due costole; x, -y
BLOCCO = [(.684, 2.279), (.7935, 2.148), (.7945, 2.172), (.8115, 2.168), (.8125, 2.137), (.8475, 2.0985), (.8485, 2.1025), (.8505, 2.100), (.8515, 2.0895), (.915, 2.011)]
PROIETTORI = ([(x, z, y, .0130) for x, z, y in ((.7195, .338, 2.248), (.7245, .3025, 2.244), (.7305, .2665, 2.241), (.746, .343, 2.215), (.7515, .3065, 2.213),
                                               (.7575, .270, 2.209), (.771, .348, 2.185), (.7765, .310, 2.182), (.782, .272, 2.180))] +
              [(.821 + .0032 * k + .0132 * h, .3755 - .0216 * k + .003 * h, 2.133 - .002 * k - .017 * h, .0088) for k in range(5) for h in (0, 1)] +
              [(.861 + .0032 * k + .0165 * h, .3830 - .0217 * k + .003 * h, 2.080 - .002 * k - .020 * h, .0088) for k in range(5) for h in (0, 1)])


def fra(contorno, x):  # quote minima e massima del contorno a quella x
    q = [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(contorno, contorno[1:] + contorno[:1]) if min(a[0], b[0]) <= x <= max(a[0], b[0]) and a[0] != b[0]]
    return min(q), max(q)


for lato in (1, -1):
    davanti = lambda p, t: Vector((lato * p[0], -2.7 + .72 * t, p[1]))
    lastra('faro_bordo', [(x, z - (.007 if k > 6 else -.002)) for k, (x, z) in enumerate(FARO)], davanti, pelle_muso, NERO, .0012)
    lastra('faro', FARO, davanti, pelle_muso, LUCE, .003)
    lastra('faro_vetro', giro(SCURO, 3), davanti, pelle_muso, VETRO_FARO, .0015)
    # incasso
    fx, fy = [q[0] for q in FONDO], [q[1] for q in FONDO]
    taglia(muso, attrezzo(prisma(stringi(giro(SCURO, 3), .0010), lambda p, t: Vector((lato * p[0], -2.7 if t == 0 else -float(np.interp(p[0], fx, fy)), p[1])))), almeno=.0008)
    bm = bmesh.new()
    sez = []
    bx, by = [q[0] for q in BLOCCO], [q[1] for q in BLOCCO]
    for x in sorted(set(bx + [round(.69 + .006 * k, 4) for k in range(38)])):
        z0, z1 = fra(SCURO, min(max(x, .6836), .914))
        z1 = min(z1, .412)
        y = -float(np.interp(x, bx, by))
        dietro = -float(np.interp(x, fx, fy)) - .001
        sez.append([bm.verts.new((lato * x, a, b)) for a, b in ((dietro, z0 + .002), (y, z0 + .002), (y + .004, z1 - .003), (dietro, z1 - .003))])
    cuci(bm, sez)
    pezzo('faro_blocco', bm, CARBONIO)
    for nome, mat, su, k_ in (('faro_ghiere', CERCHIO, 0, 1.0), ('faro_lampade', LAMPADA, .0012, .84)):
        bm = bmesh.new()
        for x, z, y, r in PROIETTORI:  # cilindri dritti in avanti, con la bocca parallela al pannello
            cuci(bm, [[bm.verts.new((lato * (x + .77 * r * k_ * math.cos(t)), -y - su + e + .64 * r * k_ * math.cos(t) * 1.15, z + r * k_ * math.sin(t))) for t in (Z_ * h / 20 for h in range(20))]
                      for e in (0, .030)])
        for x, z in ((.8725, .4275), (.8915, .4275), (.882, .4440)):
            cuci(bm, [[bm.verts.new((lato * (x + .0082 * k_ * math.cos(t)), -2.0265 - su + e, z + .0082 * k_ * math.sin(t))) for t in (Z_ * h / 20 for h in range(20))] for e in (0, .012)])
        pezzo(nome, bm, mat)
    pezzo('faro_trio', prisma(giro([(.8605, .4170), (.9035, .4170), (.9040, .4300), (.888, .4555), (.876, .4555), (.8610, .4300)], 4), lambda p, t: Vector((lato * p[0], -2.0235 + .028 * t, p[1]))), CARBONIO)

tappa(muso)


def tingi(o, mat, quali):  # cambia materiale alle facce della pelle scelte dal loro centro
    if mat.name not in [m.name for m in o.data.materials]:
        o.data.materials.append(mat)
    k = [m.name for m in o.data.materials].index(mat.name)
    for f in o.data.polygons:
        if quali(f.center, f.normal):
            f.material_index = k


# fra la striscia di luce e il vetro del faro la pelle e' nera, come nella guida
sotto_ = sorted(q for q in FARO[7:])
tingi(muso, NERO, lambda q, n: .6836 < abs(q.x) < .905 and q.y < -1.97 and fra(SCURO, min(abs(q.x), .9))[1] - .002 < q.z < float(np.interp(abs(q.x), [v[0] for v in sotto_], [v[1] for v in sotto_])) + .003)
# il bordo basso del guscio dietro e' coperto dal fondo in carbonio
tingi(corpo, NERO, lambda q, n: q.z < .126 and abs(q.x) < .56)

# luci dietro: la fila di led sul bordo della lama bassa e quelle verticali sul taglio delle paratie
def dietro_(z, x, nomi):  # y piu' indietro di quei pezzi in quel punto
    d = bpy.context.evaluated_depsgraph_get()
    q = [o.evaluated_get(d).ray_cast(o.matrix_world.inverted() @ Vector((x, 3, z)), Vector((0, -1, 0))) for o in raccolta.objects if o.name.split('.')[0] in nomi]
    return max(p[1].y for p in q if p[0])


bpy.context.view_layer.update()
led, base = bmesh.new(), bmesh.new()


def blocchetto(bm, a, b):
    v = [bm.verts.new((a[0] if k & 1 else b[0], a[1] if k & 2 else b[1], a[2] if k & 4 else b[2])) for k in range(8)]
    for q in ((0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)):
        bm.faces.new([v[k] for k in q])


for lato in (1, -1):
    y = dietro_(.660, .4, ('ala_sotto',))
    blocchetto(base, (lato * 0, y - .004, .6568), (lato * .905, y + .0006, .6672))
    for k in range(57):
        blocchetto(led, (lato * (.003 + .014 * k), y, .6585), (lato * (.013 + .014 * k), y + .0014, .6655))
    blocchetto(led, (lato * .808, y, .6580), (lato * .903, y + .0016, .6660))
    y = dietro_(1.08, lato * .923, ('paratia_ala',))
    for z0 in (1.0210, 1.0980):
        for k in range(23):
            blocchetto(led, (lato * .9214, y - .001, z0 + .00218 * k), (lato * .9248, y + .0008, z0 + .00218 * k + .0015))
pezzo('luci_dietro_base', base, NERO)
pezzo('luci_dietro', led, LUCE_ROSSA)


lastra('placca_muso', tondo(.0565, .0155, 0, .3040, 40, .35), lambda p, t: Vector((p[0], -2.7 + .3 * t, p[1])), pelle_muso, NERO, .001)
tingi(muso, NERO, lambda q, n: q.y < -2.30 and abs(q.x) < .30 and q.z < .300 and n.z < -.55)  # sotto al labbro

# le due lucine quadrate sul labbro del muso (2026): nicchia, vetrino scuro e sei punti luce. Quote uguali nelle foto di 51 e 83
for lato in (1, -1):
    # il piano segue la pelle in quel punto
    a_, b_ = (muso.ray_cast(Vector((lato * .180, -3, z)), Vector((0, 1, 0)))[1].copy() for z in (.350, .312))
    c0, giu_ = (a_ + b_) / 2, Vector((0, b_.y - a_.y, b_.z - a_.z)).normalized()
    fuori_ = Vector((0, giu_.z, -giu_.y))
    luce_ = lambda x, v, su: Vector((lato * x, c0.y, c0.z)) + giu_ * v + fuori_ * su
    contorno = angoli([(.1400, .0330), (.1400, -.0310), (.2140, -.0330), (.2200, .0290)], .006, 4)
    taglia(muso, attrezzo(prisma(contorno, lambda p, t: luce_(*p, -.014 + .090 * t))))
    pezzo('lucina_fondo', prisma(stringi(contorno, .0008), lambda p, t: luce_(*p, -.0150 + .004 * t)), CARBONIO)
    for u in (.157, .179, .201):
        for v in (-.015, .014):
            tubo('lucina', luce_(u, v, -.0115), luce_(u, v, -.0085), .0094, CERCHIO, 20)  # spente: lenti scure con un punto chiaro
            tubo('lucina', luce_(u, v, -.0088), luce_(u, v, -.0080), .0020, FERRO, 10)
    pezzo('lucina_vetro', prisma(stringi(contorno, .0010), lambda p, t: luce_(*p, -.0045 + .0015 * t)), VETRO)
tappa(muso)

# --- LINEE E DETTAGLI SULLA PELLE
def riga(nome, P_, largo=.004, aperta=False):  # sottile linea nera appoggiata alla pelle: punti e normali
    bm = bmesh.new()
    prec = None
    n = len(P_)
    for k in range(n if aperta else n + 1):
        p, nor = P_[k % n]
        t = (P_[min(k + 1, n - 1) if aperta else (k + 1) % n][0] - P_[max(k - 1, 0) if aperta else (k - 1) % n][0]).cross(nor).normalized() * largo / 2
        q = [bm.verts.new(p + nor * .0012 + t), bm.verts.new(p + nor * .0012 - t)]
        if prec:
            bm.faces.new((prec[0], q[0], q[1], prec[1]))
        prec = q
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    return rete(nome, me, NERO)


for lato in (1, -1):
    porta = []
    for q, da, v in [((lato * 2, y, z), None, (-lato, 0, 0)) for y, z in PORTA_F] + [((lato * x, y, 2), None, (0, 0, -1)) for x, y in PORTA_A]:
        porta.append(corpo.ray_cast(Vector(q), Vector(v))[1].copy())
    n, linea = len(porta), []
    for i in range(n):  # curva morbida nello spazio, poi riportata sulla pelle
        a, b, c_, d = (porta[(i + k) % n] for k in (-1, 0, 1, 2))
        for k in range(10):
            t = k / 10
            linea.append(corpo.closest_point_on_mesh(((b * 2) + (c_ - a) * t + (a * 2 - b * 5 + c_ * 4 - d) * t * t + (b * 3 - a - c_ * 3 + d) * t ** 3) / 2)[1:3])
    riga('linea_porta', linea)


# --- DETTAGLI 2026, letti dalle foto ufficiali di 51 e 83 e riportati sulla pelle. Di fianco: (y, z)
SPORTELLO = [(.082, .905), (.120, .917), (.245, .917), (.312, .868), (.372, .782), (.420, .700), (.418, .650), (.385, .634), (.240, .632), (.130, .635), (.093, .646), (.080, .690), (.080, .760), (.079, .840)]
SPORTELLINO = [(.124, .890), (.233, .895), (.297, .838), (.338, .770), (.342, .700), (.332, .667), (.185, .661), (.147, .666), (.134, .687), (.124, .790)]
MANIGLIE = [(.133, .795), (.196, .793), (.200, .706), (.138, .697)], [(.239, .797), (.271, .798), (.275, .710), (.243, .706)]
CUFFIA = [(.262, .955), (.330, .925), (.415, .894), (.480, .858), (.500, .808), (.503, .742), (.497, .662), (.492, .605), (.488, .570)]
OVALE = [(.4565 + .0245 * math.sin(a) + dy, .8015 + dz + .0245 * math.cos(a)) for dy, dz, da in ((-.0085, .0240, -90), (.0095, -.0240, 90)) for a in (math.radians(da + 180 * k / 12) for k in range(13))]


def sulla_pelle(q, lato):  # dal fianco alla pelle: punto e normale
    return [v.copy() for v in corpo.ray_cast(Vector((lato * 2, *q)), Vector((-lato, 0, 0)))[1:3]]


def incavo(contorno, lato, fondo, colore=1):  # scava dal fianco seguendo la pelle
    P_ = {tuple(q): sulla_pelle(q, lato)[0].x for q in contorno}
    att = attrezzo(prisma([tuple(q) for q in contorno], lambda p, t: Vector((P_[p] - lato * fondo if t == 0 else P_[p] + lato * .10, *p))))
    for f in att.data.polygons:
        f.material_index = colore
    taglia(corpo, att)


for lato in (1, -1):
    # tappi in tinta: solo sulla 83, dove l'ovale e la prima maniglia sono coperti (li toglie dalle altre ferrari_499p_livree.py)
    fianco = lambda p, t: Vector((lato * (.20 + .4 * t), p[0], p[1]))
    for contorno in (OVALE, angoli(MANIGLIE[0], .006, 3)):
        lastra('coperto_83', contorno, fianco, pelle_vetri, VERNICE, .0006)
    riga('linea_sportello', [sulla_pelle(q, lato) for q in giro(SPORTELLO, 6)], .0028)
    riga('linea_sportello', [sulla_pelle(q, lato) for q in giro(SPORTELLINO, 6)], .0022)
    for y, z in ((.110, .652), (.392, .664), (.262, .897), (.158, .678), (.322, .684), (.142, .872)):  # viti
        q, nor = sulla_pelle((y, z), lato)
        tubo('vite_sportello', q - nor * .002, q + nor * .0010, .0036, NERO, 12)
    cuffia = [sulla_pelle(q, lato) for q in morbida_(CUFFIA[:-1], 6)]
    cuffia += [[v.copy() for v in corpo.ray_cast(Vector((lato * x, y, 1)), Vector((0, 0, -1)))[1:3]] for x, y in ((.560, .470), (.615, .459), (.670, .451), (.722, .448))]
    riga('linea_cuffia', [corpo.closest_point_on_mesh(Vector(q))[1:3] for q in morbida_([v[0] for v in cuffia[:-5:4]] + [v[0] for v in cuffia[-4:]], 6)], .003, True)
    maniglia_ = [sulla_pelle(q, lato)[0].x for q in ((.176, .790), (.197, .790), (.201, .710), (.180, .705))]
    for m_ in MANIGLIE:
        incavo(angoli(m_, .006, 3), lato, .028, 0)
    bm = prisma(angoli([(.174, .7925), (.1945, .7915), (.1985, .7085), (.179, .7005)], .005, 3), lambda p, t: Vector((float(np.interp(p[1], (.70, .79), (sum(maniglia_[2:]) / 2, sum(maniglia_[:2]) / 2))) + lato * (-.029 + .0315 * t), *p)))
    pezzo('maniglia', bm, VERNICE)
    # presa ovale del carburante: buco scuro con il tappo in fondo
    q, nor = sulla_pelle((.4565, .8015), lato)
    incavo(OVALE, lato, .024)
    for r, a, b, mat in ((.0215, -.026, -.019, CARBONIO), (.0150, -.020, -.015, CERCHIO), (.0085, -.016, -.0135, NERO)):
        tubo('bocchettone', q + nor * a, q + nor * b, r, mat, 32)
    # tre feritoie sulla spalla: scalino davanti, poi il fondo risale fino alla pelle
    for k in range(3):
        bordo = []
        for x, dy in ((.538, 0), (.538, .040), (.922, .131), (.922, .091)):
            y = .002 + .072 * k + dy
            bordo.append((lato * x, y, quota(corpo, lato * x, y) + (-.017 if dy in (0, .091) else .0015)))
        bm = bmesh.new()
        a = [bm.verts.new(v) for v in bordo]
        b = [bm.verts.new((v[0], v[1], v[2] + .06)) for v in bordo]
        bm.faces.new(a), bm.faces.new(b[::-1])
        for i in range(4):
            bm.faces.new((a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4]))
        taglia(corpo, in_tinta(attrezzo(bm)))
    # chiusure rapide: piastrina scura con il perno, sulla spalla e sul parafango dietro
    # la piastrina e' un pezzo di pelle alzato di un millimetro e mezzo; sul parafango finisce tonda attorno al perno
    dall_alto = lambda p, t: Vector((lato * p[0], p[1], .40 + .30 * t))
    lastra('chiusura', angoli([(.722, .385), (.722, .510), (.766, .510), (.766, .385)], .003, 3), dall_alto, pelle_vetri, CARBONIO, .0015)
    lastra('chiusura', [(1.405, .761), (1.405, .789)] + [(1.485 + .015 * math.sin(g), .7725 + .014 * math.cos(g)) for g in (math.pi * k / 14 for k in range(15))],
           lambda p, t: Vector((lato * (.70 + .5 * t), p[0], p[1])), pelle_vetri, CARBONIO, .0015)
    _, q, nor, _ = corpo.ray_cast(Vector((lato * .744, .482, 1)), Vector((0, 0, -1)))
    for q, nor in ((q.copy(), nor.copy()), sulla_pelle((1.485, .7725), lato)):
        tubo('chiusura_perno', q - nor * .002, q + nor * .0032, .011, CERCHIO, 24)
        tubo('chiusura_perno', q - nor * .002, q + nor * .0040, .005, NERO, 16)

# --- ABITACOLO: sedile, volante, plancia, schermo, barra, estintori, specchietto. Quote della guida; il volante e' quello vero, dalle foto
# posti nel disegno delle scritte (4096 punti, dal basso): inizio, misure, poi a che quote corrisponde
ATLANTE = {'volante': (0, 0, 2800, 2432, -.095, -.085, .095, .080), 'schermo': (0, 2440, 2240, 840, -.048, .016, .048, .052), 'tasti': (2808, 0, 1280, 1280, 0, 0, 4, 4),
           'racelogic': (2808, 1300, 1280, 898, .07, .632, .93, .728), 'plancia': (2808, 2220, 1280, 906, .148, .427, .398, .604)}


def foglio(nome, contorno, posto, dove, mat):  # figura piana con il suo pezzo di disegno: contorno nelle quote del riquadro
    px, py, pw, ph, u0, v0, u1, v1 = ATLANTE[dove]
    bm = bmesh.new()
    strato = bm.loops.layers.uv.new('trama')
    f = bm.faces.new([bm.verts.new(posto(u, v)) for u, v in contorno])
    for l, (u, v) in zip(f.loops, contorno):
        l[strato].uv = ((px + (u - u0) / (u1 - u0) * pw) / 4096, (py + (v - v0) / (v1 - v0) * ph) / 4096)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    return rete(nome, me, mat)


def scatole(nome, mat, *lista, smusso=.003):
    bm = bmesh.new()
    for a, b in lista:
        blocchetto(bm, a, b)
    return pezzo(nome, bm, mat, smusso=smusso)


def cavo(nome, punti, r, mat, n=10):  # tubo morbido che passa per i punti
    P_ = [Vector(q) for q in morbida_(punti, 7)]
    bm = bmesh.new()
    sez = []
    u = Vector((.13, .21, .97))
    for i, q in enumerate(P_):
        t = (P_[min(i + 1, len(P_) - 1)] - P_[max(i - 1, 0)]).normalized()
        u = (u - t * u.dot(t)).normalized()
        w = t.cross(u)
        sez.append([bm.verts.new(q + (u * math.cos(Z_ * k / n) + w * math.sin(Z_ * k / n)) * r) for k in range(n)])
    cuci(bm, sez)
    o = pezzo(nome, bm, mat, liscio=True)
    netti(o.data, 50)
    return o


# sedile: guscio a U che segue gambe, seduta e schiena. y, z del fondo, direzione verso il pilota, sponda, mezza larghezza sotto e sopra
SEDILE = ((-.866, .283, 0, 1, .122, .146, .162), (-.725, .271, .15, .99, .132, .149, .166), (-.650, .200, .50, .87, .155, .147, .168), (-.575, .134, .35, .94, .150, .146, .170),
          (-.500, .116, .05, 1, .128, .144, .173), (-.400, .112, 0, 1, .124, .143, .176), (-.310, .119, -.20, .98, .128, .142, .186), (-.245, .172, -.66, .75, .118, .141, .200),
          (-.200, .239, -.88, .47, .140, .146, .210), (-.125, .392, -.88, .47, .185, .172, .224), (-.050, .508, -.91, .41, .200, .188, .234), (-.005, .570, -.99, .15, .168, .194, .238),
          (.012, .598, -1, .02, .140, .196, .238))
bm = bmesh.new()
sez = []
for y, z, ny, nz, L, wb, wt in morbida_(SEDILE, 5):
    k = math.hypot(ny, nz)
    q = [(-wt, L), (-(wt * .75 + wb * .25), L * .66), (-(wt * .3 + wb * .7), L * .33), (-wb, .040), (-wb + .006, .016), (-wb + .024, .003), (-wb * .5, 0), (0, 0)]
    q = q + [(-a, b) for a, b in q[-2::-1]]
    sez.append([bm.verts.new((.144 + a, y + ny / k * b, z + nz / k * b)) for a, b in q])
for a, b in zip(sez, sez[1:]):
    for k in range(len(a) - 1):
        bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
o = pezzo('sedile', bm, CARBONIO_D, IMBOTTITO, liscio=True)
m = o.modifiers.new('s', 'SOLIDIFY')
m.thickness, m.offset = .009, 0
m.material_offset, m.material_offset_rim = 1, 0  # imbottito verso il pilota, guscio in fibra dietro e sul bordo
# cinture: due spalline che escono dalle feritoie, due laterali, una in mezzo e la fibbia
for x0, x1 in ((.068, .118), (.220, .170)):
    bm = bmesh.new()
    sez = []
    for x, y, z in morbida_([(x0, -.040, .535), (x0, -.075, .497), (x0 + (x1 - x0) * .3, -.142, .386), (x0 + (x1 - x0) * .75, -.222, .245), (x1, -.262, .190)], 5):
        sez.append([bm.verts.new((x + a, y + b, z + b * .5)) for a, b in ((-.023, -.007), (.023, -.007), (.023, -.010), (-.023, -.010))])
    cuci(bm, sez)
    pezzo('cintura', bm, NERO)
    pezzo('cintura', scatola((x0 - .030, -.062, .488), (x0 + .030, -.034, .530)), NERO, smusso=.004)
for v in (1, -1):
    bm = bmesh.new()
    cuci(bm, [[bm.verts.new((.144 + v * x, y + a, z + b)) for a, b in ((-.022, 0), (.022, .004), (.022, .007), (-.022, .003))]
              for x, y, z in morbida_([(.020, -.290, .175), (.075, -.300, .168), (.130, -.310, .180), (.158, -.312, .215)], 4)])
    pezzo('cintura', bm, NERO)
bm = cilindro(-.030, .030, 0, 0, .030, 6)
bmesh.ops.scale(bm, vec=(.25, 1, 1), verts=bm.verts)
bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2 - .35, 3, 'Y') @ Matrix.Rotation(0, 3, 'X'))
bmesh.ops.translate(bm, verts=bm.verts, vec=(.144, -.282, .184))
pezzo('fibbia', bm, ROSSO, smusso=.003)

# volante: u e w dal centro, il pilota guarda verso -y
VX, VY, VZ = .145, -.664, .605


def sul_volante(u, w, su=0):  # leggermente inclinato verso il pilota
    return Vector((VX - u, VY + su - w * .10, VZ + w))


def piastra(nome, contorno, y0, y1, mat, smusso=.002):
    return pezzo(nome, prisma(contorno, lambda p, t: sul_volante(p[0], p[1], y0 + (y1 - y0) * t)), mat, smusso=smusso)


meta = [(0, .070), (.050, .069), (.074, .060), (.086, .040), (.084, .010), (.078, -.020), (.066, -.052), (.044, -.074), (0, -.077)]
piastra('volante', giro(meta + [(-u, w) for u, w in meta[-2:0:-1]], 4), -.022, 0, CARBONIO_D, .004)
CONTORNO_V = [(u * .945, w * .94) for u, w in giro(meta + [(-u, w) for u, w in meta[-2:0:-1]], 4)]
foglio('volante_scritte', CONTORNO_V, lambda u, w: sul_volante(u, w, .0004), 'volante', PANNELLI)
piastra('volante_schermo_cornice', angoli([(-.050, .012), (.050, .012), (.053, .056), (-.053, .056)], .004), 0, .0030, NERO, .001)
foglio('volante_schermo', [(-.045, .016), (.045, .016), (.048, .052), (-.048, .052)], lambda u, w: sul_volante(u, w, .0034), 'schermo', SCHERMI)
for v in (1, -1):  # impugnature
    bm = bmesh.new()
    sez = []
    presa = [(.074, .058, .010), (.100, .056, .0135), (.118, .038, .0160), (.1235, .008, .0165), (.1200, -.026, .0165), (.1090, -.056, .0150), (.0900, -.070, .0120), (.062, -.060, .009)]
    fini = morbida_(presa, 5)
    for i, (u, w, r) in enumerate(fini):
        a, b = fini[max(i - 1, 0)], fini[min(i + 1, len(fini) - 1)]
        t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        sez.append([bm.verts.new(sul_volante(v * (u + t.y * r * .85 * math.cos(q)), w - t.x * r * .85 * math.cos(q), -.010 + r * math.sin(q))) for q in (Z_ * k / 16 for k in range(16))])
    cuci(bm, sez)
    pezzo('volante_presa', bm, NERO, liscio=True)
    piastra('volante_paletta', [(v * a, b) for a, b in ((.040, -.010), (.100, .004), (.104, .034), (.050, .034))], -.036, -.033, CARBONIO_D, .001)


def manopole(nome, mat, *lista):  # u, w, raggio, sporgenza
    bm = bmesh.new()
    for u, w, r, su in lista:
        cuci(bm, [[bm.verts.new(sul_volante(u + r * k_ * math.cos(Z_ * k / 18), w + r * k_ * math.sin(Z_ * k / 18), e)) for k in range(18)] for e, k_ in ((0, 1), (su * .8, 1), (su, .86))])
    pezzo(nome, bm, mat)


# posizioni lette dalla foto del volante vero: quattro tasti per lato, in mezzo il selettore a 12 scatti, sotto tre manettini con l'aletta
TASTI_V = [(v * u, w) for v in (1, -1) for u, w in ((.067, .054), (.072, .037), (.071, .020), (.069, .003), (.056, -.040))]
manopole('volante_ghiere', CERCHIO, *[(u, w, .0066, .0028) for u, w in TASTI_V])
manopole('volante_tasti', NERO, *[(u, w, .0047, .0058) for u, w in TASTI_V])
manopole('volante_led', LUCE, *[(-.0365 + .0056 * k, .0625, .0017, .0010) for k in range(14)], *[(v * .0568, w, .0014, .0010) for v in (1, -1) for w in (.046, .039, .032)])


def zigrinata(nome, mat, u, w, r, su, denti=16, alza=0):  # manopola con i denti
    bm = bmesh.new()
    cuci(bm, [[bm.verts.new(sul_volante(u + r * k_ * (1 if k % 4 < 2 else .88) * math.cos(Z_ * k / (4 * denti)), w + r * k_ * (1 if k % 4 < 2 else .88) * math.sin(Z_ * k / (4 * denti)), alza + e)) for k in range(4 * denti)]
              for e, k_ in ((0, 1), (su * .85, 1), (su, .90))])
    return pezzo(nome, bm, mat)


zigrinata('volante_selettore', NERO, 0, -.026, .0125, .0125, 20)
foglio('volante_centro', [(.0092 * math.cos(Z_ * k / 32), -.026 + .0092 * math.sin(Z_ * k / 32)) for k in range(32)], lambda u, w: sul_volante(u, w, .0128), 'volante', PANNELLI)
for v in (1, -1):
    zigrinata('volante_manettino', NERO, v * .049, -.018, .0070, .0100, 9)
    for mat, u, w in ((ROSSO, .0785, -.005), (BIANCO, .0725, -.028)):  # rotelle che spuntano sul bordo, girano con il pollice
        bm = bmesh.new()
        cuci(bm, [[bm.verts.new(sul_volante(v * (u + a), w + r * (1 if k % 4 < 2 else .84) * math.cos(Z_ * k / 56), -.004 + r * (1 if k % 4 < 2 else .84) * math.sin(Z_ * k / 56))) for k in range(56)] for a, r in ((-.0050, .0085), (-.0042, .0095), (.0042, .0095), (.0050, .0085))])
        pezzo('volante_rotella', bm, mat)
for mat, u, w, gira in ((VERDE, -.039, -.047, .5), (BIANCO, -.010, -.055, -.35), (ROSSO, .021, -.045, .9)):  # manettini con l'aletta
    manopole('volante_manettino', mat, (u, w, .0088, .0050))
    aletta = [(.0100, .0022), (.0085, .0030), (-.0075, .0026), (-.0090, 0), (-.0075, -.0026), (.0085, -.0030), (.0100, -.0022)]
    pezzo('volante_manettino', prisma([(u + a * math.sin(gira) + b * math.cos(gira), w + a * math.cos(gira) - b * math.sin(gira)) for a, b in aletta], lambda p, t: sul_volante(p[0], p[1], .004 + .0115 * t)), mat, smusso=.0008)
for q, b, r in ((-.690, -.720, .028), (-.715, -.790, .019)):
    tubo('piantone', (VX, q, .604), (VX, b, .598), r, CERCHIO, 24)
pezzo('volante_cavo', di_fianco([(-.700, .520), (-.690, .520), (-.700, .470), (-.712, .470)], VX - .012, VX + .012), NERO)

# plancia: pannello dei tasti al centro e quello degli interruttori a destra
scatole('plancia', CARBONIO_D, ((-.400, -.7705, .425), (-.004, -.745, .606)))
scatole('tastiera', NERO, ((-.143, -.746, .442), (-.012, -.740, .568)))
scatole('tasti', NERO, *[((-.0355 - .027 * (k % 4), -.741, .5395 - .030 * (k // 4)), (-.0145 - .027 * (k % 4), -.7355, .5615 - .030 * (k // 4))) for k in range(16)], smusso=.0015)
for k in range(16):  # simbolo acceso su ogni tasto; il pilota guarda verso -y, quindi la sua destra e' -x
    x0, z0 = -.0145 - .027 * (k % 4), .5395 - .030 * (k // 4)
    foglio('tasti_simboli', [(k % 4 + a, 3 - k // 4 + b) for a, b in angoli([(.09, .09), (.91, .09), (.91, .91), (.09, .91)], .14)], lambda u, v, k=k, x0=x0, z0=z0: Vector((x0 - .021 * (u - k % 4), -.7353, z0 + .022 * (v - 3 + k // 4))), 'tasti', SCHERMI)
foglio('plancia_scritte', [(.150, .429), (.396, .429), (.396, .602), (.150, .602)], lambda u, v: Vector((-u, -.7447, v)), 'plancia', PANNELLI)


def pomelli(nome, mat, *lista, fondo=-.7447, n=20):  # tondi sulla plancia: x, z, raggio, sporgenza
    bm = bmesh.new()
    for x, z, r, su in lista:
        cuci(bm, [[bm.verts.new((x + r * k_ * math.cos(Z_ * k / n), fondo + e, z + r * k_ * math.sin(Z_ * k / n))) for k in range(n)] for e, k_ in ((0, 1), (su * .75, 1), (su, .8))])
    return pezzo(nome, bm, mat)


pomelli('plancia_viti', FERRO, *[(x, z, .0052, .0030) for x in (-.158, -.272, -.388) for z in (.594, .436)])
pomelli('interruttori', CERCHIO, (-.172, .540, .0125, .003), (-.235, .474, .0095, .0035), (-.205, .474, .0095, .0035), (-.262, .474, .0095, .0035), (-.292, .474, .0095, .0035), (-.330, .540, .0185, .003), (-.366, .546, .0075, .003), (-.386, .546, .0075, .003))
pomelli('interruttori', VERDE, (-.172, .540, .0095, .012))
pomelli('interruttori', NERO, (-.366, .546, .0055, .009), (-.386, .546, .0055, .009))
pomelli('interruttori', ROSSO, (-.330, .540, .0125, .017))
for a, b in ((-1, 1), (1, 1), (0, -1)):  # collare rosso attorno all'interruttore generale
    pezzo('interruttori', prisma([(-.330 + (.0165 + e) * math.cos(q), .540 + (.0165 + e) * math.sin(q)) for e, giro_ in ((0, 1), (.0025, -1)) for q in [math.atan2(b, a * 1.2) + giro_ * (k / 6 - .5) * 1.5 for k in range(7)]], lambda p, t: Vector((p[0], -.7447 + .014 * t, p[1]))), ROSSO)
for x, piega in ((-.205, .5), (-.235, .5), (-.262, -.5), (-.292, .5)):  # levette
    tubo('levette', (x, -.742, .474), (x, -.7355, .474), .0052, FERRO, 6)
    a, b = Vector((x, -.7365, .474)), Vector((x, -.7365 + .021 * math.cos(piega), .474 + .021 * math.sin(piega)))
    tubo('levette', a, b, .0021, FERRO, 10)
    capsula_ = bmesh.new()
    bmesh.ops.create_uvsphere(capsula_, u_segments=12, v_segments=8, radius=.0036)
    bmesh.ops.translate(capsula_, verts=capsula_.verts, vec=b)
    pezzo('levette', capsula_, FERRO, liscio=True)
for x, z, gira, r in ((-.245, .538, .5, .0150), (-.345, .474, -.7, .0130)):  # commutatori con l'aletta
    pomelli('commutatori', NERO, (x, z, r, .006))
    aletta = [(r * 1.05, .0024), (r * .85, .0042), (-r * .85, .0036), (-r * .95, 0), (-r * .85, -.0036), (r * .85, -.0042), (r * 1.05, -.0024)]
    pezzo('commutatori', prisma([(x + a * math.sin(gira) + b * math.cos(gira), z + a * math.cos(gira) - b * math.sin(gira)) for a, b in aletta], lambda p, t: Vector((p[0], -.7400 + .013 * t, p[1]))), TURCHESE, smusso=.001)
# schermo dei tempi a destra, girato verso il pilota: cassa con la cima curva, luci sopra e cornice
# guarda dritto agli occhi del pilota, che stanno circa a (.144, -.15, .80)
guarda = (Vector((.144, -.15, 0)) - Vector((-.285, -.745, 0))).normalized()
a_, b_ = (Vector((-.285, -.745, 0)) + Vector((guarda.y, -guarda.x, 0)) * .0795 * v for v in (1, -1))
lungo_, verso = (b_ - a_), Vector(((b_ - a_).y, -(b_ - a_).x, 0)).normalized()
su_schermo = lambda m_, z, e: a_ + lungo_ * m_ + verso * e + Vector((0, 0, z))
cima = [(1 - k / 10, .750 + .009 * math.sin(math.pi * k / 10) ** .7) for k in range(11)]
pezzo('schermo_cassa', prisma([(0.03, .612), (.97, .612), (1, .618)] + cima + [(0, .618)], lambda p, t: su_schermo(p[0], p[1], -.012 + .020 * t)), NERO, smusso=.004)
pezzo('schermo_cornice', prisma(angoli([(.045, .627), (.955, .627), (.955, .733), (.045, .733)], .0001), lambda p, t: su_schermo(p[0], p[1], .0075 + .0015 * t)), CERCHIO)
foglio('schermo_vetro', [(.07, .632), (.93, .632), (.93, .728), (.07, .728)], lambda u, v: su_schermo(u, v, .0093), 'racelogic', SCHERMI)
for mat, quali in ((VERDE, (0, 1, 2, 3)), (GIALLO, (4, 5, 6)), (ROSSO, (7, 8, 9))):
    bm = bmesh.new()
    for k in quali:
        c0, r = (.23 + .06 * k, .7435 + .004 * math.sin(math.pi * (.23 + .06 * k))), .0022
        cuci(bm, [[bm.verts.new(su_schermo(c0[0] + r * f * math.cos(Z_ * j / 10) / .159, c0[1] + r * f * math.sin(Z_ * j / 10), e)) for j in range(10)] for e, f in ((.007, 1), (.0092, 1), (.0100, .6))])
    pezzo('schermo_led', bm, mat)
tubo('schermo_perno', (-.285, -.754, .600), (-.285, -.754, .625), .010, FERRO)
# sul ripiano: antenna con il quadratino chiaro, condotto a sinistra, telecamera
scatole('antenna', CARBONIO_D, ((-.287, -1.087, .630), (-.150, -.992, .640)), ((-.262, -1.072, .636), (-.172, -1.004, .652)), smusso=.006)
scatole('antenna_bianca', BIANCO, ((-.236, -1.062, .650), (-.198, -1.024, .672)), smusso=.002)
scatole('telecamera', NERO, ((-.329, -.956, .632), (-.300, -.888, .685)), smusso=.004)
tubo('telecamera', (-.314, -.956, .670), (-.314, -.972, .670), .013, FERRO, 20)
cavo('cavo_telecamera', [(-.314, -.885, .650), (-.300, -.860, .640), (-.250, -.900, .637), (-.215, -.990, .642)], .003, NERO, 8)
fuori_ = morbida_([(.090, -1.205), (.170, -1.170), (.250, -1.080), (.312, -.960), (.338, -.805)], 5)
dentro_c = morbida_([(.110, -1.165), (.160, -1.130), (.205, -1.060), (.245, -.950), (.262, -.805)], 5)
pezzo('condotto', prisma(fuori_ + dentro_c[::-1], lambda p, t: Vector((p[0], p[1], .630 + .020 * t))), NERO, smusso=.003)
# fascia parasole: il bordo scuro in cima al parabrezza, dietro al vetro
FASCIA = [(-.352, -.790), (-.330, -.880), (-.240, -.945), (-.120, -.975), (0, -.985), (.120, -.975), (.240, -.945), (.330, -.880), (.352, -.790), (.320, -.730), (.200, -.800), (0, -.850), (-.200, -.800), (-.320, -.730)]
lastra('parasole', giro(FASCIA, 4), lambda p, t: Vector((p[0], p[1], .64 + .6 * t)), pelle_vetri, CARBONIO_D, -.002)
# specchietto interno
pezzo('specchietto_dentro', prisma(angoli([(-.119, .797), (.090, .797), (.090, .860), (-.119, .860)], .012), lambda p, t: Vector((p[0], -.722 + .028 * t + (p[0] + .015) * .18, p[1]))), NERO, smusso=.004)
pezzo('specchietto_vetro', prisma(angoli([(-.106, .806), (.077, .806), (.077, .851), (-.106, .851)], .006), lambda p, t: Vector((p[0], -.694 + .0008 * t + (p[0] + .015) * .18, p[1]))), SPECCHIO)
tubo('specchietto_asta', (-.012, -.722, .850), (-.012, -.760, .905), .006, CARBONIO, 10)
# barra gialla di protezione fra pilota e passeggero, poi la cassa nera fino alla paratia
pezzo('barra', prisma(angoli([(-.092, .603), (-.018, .603), (-.018, .669), (-.080, .669)], .008), lambda p, t: Vector((p[0] - .012 * t, -.678 + .314 * t, p[1]))), GIALLO, smusso=.002)
pezzo('cassa', di_fianco([(-.362, .608), (.018, .608), (.018, .747), (-.232, .747), (-.300, .690), (-.362, .660)], -.147, -.026), CARBONIO_D, smusso=.006)
tubo('barra_perno', (-.055, -.640, .668), (-.055, -.640, .684), .006, FERRO, 12)
cavo('cavo_radio', [(-.060, -.640, .680), (-.110, -.690, .665), (-.120, -.735, .560), (-.128, -.700, .455), (-.118, -.560, .430)], .0045, NERO, 8)
# bombole e cavi dal lato del passeggero
tubo('bombola', (-.201, -.118, .433), (-.201, -.118, .722), .046, NERO, 36)
tubo('bombola_testa', (-.201, -.118, .722), (-.201, -.118, .809), .0465, ROSSO, 36)
scatole('mensola', CARBONIO_D, ((-.365, -.232, .425), (-.128, .018, .4385)), ((-.340, -.185, .640), (-.147, -.050, .655)))
tubo('estintore', (-.312, -.300, .366), (-.186, -.300, .366), .052, CERCHIO, 36)
tubo('cilindro_plancia', (-.172, -.780, .372), (-.172, -.690, .372), .040, NERO, 32)
tubo('cilindro_plancia', (-.172, -.690, .372), (-.172, -.640, .372), .030, FERRO, 32)
for dx in (-.014, .014):
    cavo('cavi', [(-.300 + dx, -.755, .250), (-.262 + dx, -.700, .290), (-.215 + dx, -.600, .312), (-.209 + dx, -.500, .310), (-.206 + dx, -.420, .318), (-.236 + dx, -.330, .385), (-.300 + dx, -.260, .372)], .0085, NERO)
tubo('cavi_giunto', (-.209, -.545, .311), (-.209, -.455, .312), .026, ROSSO, 20)
# bordo del ripiano con la cucitura, cupola in mezzo, poggiatesta ad arco, pannelli delle porte con la cinghia rossa, tubi lungo i fianchi
tubo('ripiano_bordo', (-.396, -.800, .628), (.396, -.800, .628), .0065, NERO, 16)
scatole('ripiano_cucitura', BIANCO, *[((-.388 + .0125 * k, -.8130, .6322), (-.381 + .0125 * k, -.8118, .6328)) for k in range(62)], smusso=0)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=1)
for v in bm.verts:
    v.co = (v.co.x * .058, -1.120 + v.co.y * .058, .628 + v.co.z * .026)
pezzo('ripiano_cupola', bm, NERO, liscio=True)
arco = [(.144 + .178 * math.cos(math.pi * k / 24), .725 + .165 * math.sin(math.pi * k / 24)) for k in range(25)]
pezzo('poggiatesta', prisma([(.322, .590)] + arco + [(-.034, .590)], lambda p, t: Vector((p[0], .024 - .016 * t, p[1]))), CARBONIO_D, smusso=.005)
dentro_a = [(.144 + (x - .144) * .93, .725 + (z - .725) * .92) for x, z in arco]
pezzo('poggiatesta_bordo', prisma([(.322, .590)] + arco + [(-.034, .590), (-.022, .590)] + dentro_a[::-1] + [(.310, .590)], lambda p, t: Vector((p[0], .010 - .010 * t, p[1]))), NERO, smusso=.003)
pezzo('poggiatesta_cuscino', prisma(angoli([(.052, .650), (.236, .650), (.222, .800), (.066, .800)], .022), lambda p, t: Vector((p[0], .012 - .046 * t, p[1]))), IMBOTTITO, smusso=.012)
for v in (1, -1):
    scatole('porta_dentro', CARBONIO_D, ((min(v * .398, v * .408), -.700, .528), (max(v * .398, v * .408), -.035, .690)), smusso=.004)
    tubo('porta_cinghia', (v * .392, -.655, .590), (v * .392, -.075, .622), .0032, ROSSO, 10)
    for y, z in ((-.660, .590), (-.070, .622)):
        scatole('porta_attacchi', FERRO, ((min(v * .386, v * .400), y - .020, z - .011), (max(v * .386, v * .400), y + .020, z + .011)), smusso=.004)
    cavo('porta_maniglia', [(v * .398, -.520, .664), (v * .384, -.505, .664), (v * .380, -.440, .664), (v * .384, -.375, .664), (v * .398, -.360, .664)], .0060, NERO)
for dz in (0, -.0185):
    cavo('tubi_fianco', [(.352, -.800, .652 + dz), (.378, -.768, .642 + dz), (.387, -.735, .590 + dz), (.3885, -.690, .528 + dz), (.3890, -.600, .505 + dz), (.3890, -.300, .496 + dz), (.3885, -.020, .490 + dz), (.3885, .022, .489 + dz)], .0072, CARBONIO, 12)
cavo('tubi_fianco', [(-.345, -.812, .690), (-.374, -.790, .688), (-.386, -.745, .655), (-.388, -.730, .590), (-.388, -.735, .500), (-.380, -.765, .452)], .0088, CARBONIO, 12)
for q in (muso, corpo):  # pareti dell'abitacolo in fibra a vista; anche quelle vicino ai piedi, che prendevano la vernice
    q.data.materials.append(CARBONIO_D)
    n = len(q.data.materials) - 1
    for f in q.data.polygons:
        x, y, z = f.center
        nome = q.data.materials[f.material_index].name
        if nome == 'f499_nero' and abs(x) < .408 and -1.29 < y < .024 and .12 < z < 1.04 or nome == 'f499_vernice' and abs(x) < .34 and -1.25 < y < -.80 and .12 < z < .60:
            f.material_index = n
# pedali nel pozzo dei piedi
for x in (.065, .215):
    pezzo('pedale', di_fianco([(-1.085, .300), (-1.075, .300), (-1.045, .420), (-1.055, .420)], x - .035, x + .035), FERRO, smusso=.003)

# --- RUOTE: gomma, cerchio a nove razze, dado, disco forato con campana e bulloni, pinza con pastiglie, tamburo
# Quote nel piano della ruota: x lungo il mozzo (assoluta, sul centro del disco), poi raggio; gli angoli partono dall'alto e girano verso la coda.


def polo(x, r, g):  # punto a raggio r e angolo g (radianti)
    return x, r * math.sin(g), r * math.cos(g)


def tornio(nome, profilo, mat, n=96, chiuso=True, punta=False):  # profilo (x, raggio) fatto girare attorno all'asse x
    bm = bmesh.new()
    giri = [[bm.verts.new(polo(a, r, Z_ * k / n)) for k in range(n)] for a, r in profilo]
    for a, b in zip(giri, giri[1:] + (giri[:1] if chiuso else [])):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if punta:
        bm.faces.new(giri[0])
    o = pezzo(nome, bm, mat, liscio=True)
    netti(o.data, 28)
    return o


def cilindri(nome, mat, posti, n=16):  # tanti cilindretti lungo x in un pezzo solo: (x0, x1, raggio, dove, angolo)
    bm = bmesh.new()
    for x0, x1, r, dove, g, lati in posti:
        _, y, z = polo(0, dove, g)
        file_ = [[bm.verts.new((x, y + r * math.sin(Z_ * k / lati + g), z + r * math.cos(Z_ * k / lati + g))) for k in range(lati)] for x in (x0, x1)]
        cuci(bm, file_)
    return pezzo(nome, bm, mat)


# gomma, da dentro a fuori: tallone, fianco, spalla, battistrada
GOMMA_A = ([(.6545, .2455), (.6575, .262), (.660, .285), (.6655, .312), (.676, .3305), (.692, .3405), (.722, .3452), (.765, .3465)],
           [(.880, .3465), (.910, .3448), (.934, .3400), (.951, .3310), (.962, .3170), (.9695, .2995), (.9742, .282), (.9760, .262), (.9745, .2525), (.9695, .2475)])
GOMMA_P = ([(.6590, .2325), (.6545, .255), (.6515, .285), (.6525, .315), (.6600, .3355), (.678, .3482), (.708, .3538), (.752, .3555)],
           [(.890, .3555), (.925, .3535), (.951, .3482), (.971, .3385), (.984, .3230), (.9925, .3040), (.9970, .284), (.9950, .262), (.9900, .2400), (.9865, .2345)])
# razza: raggio, mezza larghezza, x dietro, x davanti
RAZZA_A = ((.060, .021, .857, .896), (.066, .0235, .859, .903), (.072, .0218, .861, .908), (.078, .0180, .864, .913), (.084, .0155, .867, .9175), (.090, .0142, .871, .922),
           (.097, .0130, .876, .927), (.105, .0118, .881, .933), (.115, .0110, .887, .939), (.130, .0099, .896, .947), (.150, .0086, .905, .954), (.170, .0079, .911, .959),
           (.190, .0069, .9137, .960), (.205, .0064, .909, .962), (.215, .0061, .899, .964), (.222, .0060, .888, .966), (.230, .0060, .900, .968), (.238, .0066, .915, .9692),
           (.2445, .0075, .940, .9705))
RAZZA_P = ((.057, .021, .865, .908), (.062, .0230, .867, .915), (.067, .0218, .869, .920), (.072, .0180, .871, .9245), (.078, .0152, .875, .9295), (.084, .0140, .8795, .935),
           (.090, .0127, .884, .940), (.097, .0117, .889, .946), (.105, .0108, .895, .951), (.115, .0102, .9015, .958), (.130, .0090, .9115, .9675), (.150, .0080, .920, .973),
           (.170, .0070, .925, .977), (.190, .0065, .9235, .979), (.205, .0061, .911, .9815), (.210, .0061, .901, .983), (.218, .0061, .912, .985), (.226, .0066, .930, .9875),
           (.2325, .0075, .955, .9895))
# pinza: lungo la corda (a), distanza della corda dentro e fuori, x della faccia
FACCE = ((-.153, .133, .1385, .842), (-.130, .133, .149, .873), (-.106, .133, .1665, .8965), (-.090, .133, .1745, .9095), (-.045, .133, .1815, .910), (0, .133, .183, .910),
         (.045, .133, .1815, .910), (.090, .133, .1745, .9095), (.106, .133, .1665, .8965), (.130, .133, .149, .873), (.153, .133, .1385, .842))
PONTI = ((.066, .1965, .004), (.087, .1915, .008), (.112, .180, .022), (.136, .166, .031), (.150, .150, .036), (.157, .138, .038))  # a, altezza, smusso


def ruota(davanti):  # lato esterno verso +x
    c = .854 if davanti else .864
    G1, G2 = GOMMA_A if davanti else GOMMA_P
    pz = [tornio('gomma', morbida_(G1) + morbida_(G2), GOMMA, 144)]
    if davanti:
        C_ = [(.9610, .2378), (.9625, .2398), (.9630, .2438), (.9655, .2445), (.9728, .2448), (.9742, .2475), (.9722, .2508), (.9670, .2525), (.9550, .2525), (.9480, .2445),
              (.905, .2330), (.690, .2330), (.668, .2440), (.659, .2525), (.6535, .2520), (.6512, .2480), (.6530, .2445), (.6595, .2435), (.6605, .2400), (.6625, .2378),
              (.6730, .2362), (.6890, .2222), (.6930, .2206), (.8890, .2206), (.8935, .2216), (.9260, .2360), (.9300, .2370)]
        M_ = [(.857, .027), (.857, .068), (.858, .072), (.862, .0742), (.899, .0742), (.907, .073), (.908, .072), (.906, .069), (.8935, .059), (.8815, .052), (.880, .048), (.880, .027)]
        D_ = [(.9545, .0008), (.9535, .005), (.950, .0115), (.9445, .0175), (.937, .0225), (.931, .0248), (.930, .0268), (.922, .0320), (.878, .0320), (.878, .0008)]
        razza, g0, xd = RAZZA_A, 10.25, .880
        x0, x1, ri, re, xb, xc, k_ = .8322, .8703, .131, .182, .8639, .8729, 1
        cap = [(.850, .066), (.850, .124), (xc, .121), (xc, .092), (.8837, .0783), (.8877, .0731), (.8877, .066)]
    else:
        C_ = [(.9795, .2262), (.9805, .2282), (.9812, .2318), (.9835, .2328), (.9915, .2332), (.9930, .2360), (.9908, .2393), (.9850, .2410), (.9720, .2408), (.9640, .2330),
              (.920, .2215), (.684, .2215), (.660, .2325), (.6500, .2410), (.6445, .2405), (.6418, .2365), (.6440, .2328), (.6505, .2318), (.6512, .2285), (.6535, .2262),
              (.6655, .2246), (.6825, .2110), (.6865, .2095), (.9000, .2095), (.9050, .2106), (.9400, .2243), (.9440, .2255)]
        M_ = [(.865, .024), (.865, .062), (.867, .069), (.872, .0702), (.912, .0702), (.920, .0693), (.921, .068), (.919, .065), (.906, .0555), (.892, .049), (.890, .047), (.890, .024)]
        D_ = [(.9722, .0008), (.971, .005), (.967, .011), (.9605, .0168), (.952, .0215), (.945, .0236), (.944, .0256), (.935, .0302), (.888, .0302), (.888, .0008)]
        razza, g0, xd = RAZZA_P, 9.25, .890
        x0, x1, ri, re, xb, xc, k_ = .8435, .8798, .1246, .1732, .8737, .8823, .951
        cap = [(.860, .0628), (.860, .118), (xc, .1151), (xc, .0877), (.8925, .0745), (.8964, .0695), (.8964, .0628)]
    pz.append(tornio('cerchio', C_, CERCHIO, 128))
    pz.append(tornio('mozzo', M_, CERCHIO, 96))
    pz.append(tornio('dado', D_[5:], FERRO, 48, chiuso=False))
    pz.append(tornio('ogiva', D_[:6], OGIVA, 48, chiuso=False, punta=True))
    # corona dentata attorno al dado e giro di fori nel mozzo
    bm = bmesh.new()
    for k in range(20):
        q = scatola((xd - .002, -.0021, .031), (xd + .0165, .0021, .0415 if davanti else .0398))
        bmesh.ops.rotate(q, verts=q.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-Z_ * k / 20, 3, 'X'))
        me = bpy.data.meshes.new('t')
        q.to_mesh(me)
        q.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    pz.append(pezzo('corona', bm, FERRO))
    pz.append(cilindri('fori_mozzo', NERO, [(xd - .001, xd + .0006, .0028, .0453 if davanti else .0438, Z_ * (k + .5) / 20, 12) for k in range(20)]))
    # razze: la faccia davanti segue il cono del mozzo, cosi' alla radice si fondono una nell'altra
    R_, X0, X1 = [q[0] for q in razza], [q[2] for q in razza], [q[3] for q in razza]
    bm = bmesh.new()
    for i in range(9):
        g = math.radians(g0) + Z_ * i / 9
        file_ = []
        for r, w, _, _ in razza:
            fila = []
            for u, v in tondo(w, 1, 0, 0, 28, .42):
                vero = min(math.hypot(r, u), R_[-1])
                a, b = float(np.interp(vero, R_, X0)), float(np.interp(vero, R_, X1))
                y, z = r * math.sin(g) + u * math.cos(g), r * math.cos(g) - u * math.sin(g)
                fila.append(bm.verts.new(((a + b) / 2 + v * (b - a) / 2, y, z)))
            file_.append(fila)
        cuci(bm, file_)
    pz.append(pezzo('razze', bm, CERCHIO, liscio=True))
    netti(pz[-1].data, 40)
    # disco: due facce e in mezzo le finestre dell'aria, aperte sul bordo
    n = 180
    f0, f1, rf = x0 + (.0132 if davanti else .0123), x0 + (.0253 if davanti else .0241), re - .013
    bm = bmesh.new()
    giri = [[bm.verts.new(polo(x, r, Z_ * k / n)) for k in range(n)] for x, r in ((x0, ri), (x0, re - .0012), (x0 + .0012, re), (f0, re), (f1, re), (x1 - .0012, re), (x1, re - .0012), (x1, ri))]
    buio = []
    for j in range(8):
        a, b = giri[j], giri[(j + 1) % 8]
        for k in range(n):
            if j == 3 and k % 5 in (0, 1):  # finestra: pareti e fondo
                if k % 5 == 0:
                    q = [a[k], a[(k + 1) % n], a[(k + 2) % n], b[(k + 2) % n], b[(k + 1) % n], b[k]]
                    p = [bm.verts.new(polo(v.co.x, rf, math.atan2(v.co.y, v.co.z))) for v in q]
                    for h in range(6):
                        buio.append(bm.faces.new((q[h], q[(h + 1) % 6], p[(h + 1) % 6], p[h])))
                    buio.append(bm.faces.new(p))
            else:
                bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    for f in buio:
        f.material_index = 1
    pz.append(pezzo('disco', bm, DISCO, NERO, liscio=True))
    netti(pz[-1].data, 30)
    # campana: bordo a onde sotto ai dodici bulloni, gradino, cono e piatto
    gb = [math.radians(5) + Z_ * k / 12 for k in range(12)]
    bm = bmesh.new()
    file_ = []
    for j, (x, r) in enumerate(cap):
        fila = []
        for k in range(144):
            g = Z_ * k / 144
            q = r
            if j in (1, 2):  # onde
                q = r + (.0075 * k_) * max(0, math.cos(12 * (g - gb[0]))) ** .8
            fila.append(bm.verts.new(polo(x, q, g)))
        file_.append(fila)
    cuci(bm, file_)
    pz.append(pezzo('campana', bm, CERCHIO, liscio=True))
    netti(pz[-1].data, 25)
    pz.append(tornio('campana_fondo', [(xb - .012, .060 * k_), (xb - .012, ri + .001), (xb, ri + .001), (xb, .060 * k_)], NERO, 96))
    pz.append(cilindri('bulloni', RAME, [(xc - .002, xc + .0025, .0088, .1185 * k_, g, 20) for g in gb] + [(xc + .002, xc + .0072, .0057, .1185 * k_, g, 6) for g in gb]))
    # segni di usura e portamozzo che si vede fra le razze
    pz.append(cilindri('usura', NERO, [(x1 - .001, x1 + .0004, .0032, re - q, math.radians(255 + p + h), 14) for q, p in ((.015, 0), (.022, 5)) for h in (0, 120, 240)]))
    # tamburo in carbonio verso l'interno, tagliato dritto dove sta la pinza; dietro il portamozzo
    s = 1 if davanti else .94
    dx = 0 if davanti else .0124
    gp = math.radians(113 if davanti else 252)

    def lungo(x, a, b):  # a lungo la corda della pinza, b verso fuori
        return x, b * math.sin(gp) + a * math.cos(gp), b * math.cos(gp) - a * math.sin(gp)

    def posto(x, a, b):  # quote della pinza davanti portate sulla ruota giusta
        return lungo(x if davanti else .7258 + (x - .7105) * .95, a * s, b * s - (0 if davanti else .003))

    rt = .2150 if davanti else .2030
    taglio_ = .112 * s
    g_ = math.acos(taglio_ / rt)
    bordo = [(rt * math.sin(g_ + (Z_ - 2 * g_) * k / 72), rt * math.cos(g_ + (Z_ - 2 * g_) * k / 72)) for k in range(73)]
    bm = bmesh.new()
    cuci(bm, [[bm.verts.new(lungo(x + dx, a * q, b * q)) for a, b in bordo] for x, q in ((.764, .955), (.768, .985), (.775, 1), (.790, 1), (.798, .985), (.801, .955))])
    pz.append(pezzo('tamburo', bm, CARBONIO, liscio=True))
    netti(pz[-1].data, 40)
    bm = bmesh.new()
    giri = []
    for k in range(48 if davanti else 0):  # solo davanti: dietro il tamburo e' liscio
        g = Z_ * k / 48
        rm = (.122 + .006 * math.cos(2 * g)) * s
        giri.append([bm.verts.new(polo(.754 + dx + .014 * math.cos(q), rm + .010 * math.sin(q), g)) for q in (Z_ * h / 12 for h in range(12))])
    if davanti:
        cuci(bm, giri + giri[:1], tappi=False)
        pz.append(pezzo('portamozzo', bm, CARBONIO, liscio=True))
    else:
        bm.free()
    # pinza: due mezzi corpi, due ponti alle estremita', in mezzo la finestra con pastiglie, traverse e molla
    bm = bmesh.new()
    FINI = morbida_(FACCE, 3)
    x_in = lambda x: .7105 + (.910 - x) * .9
    cuci(bm, [[bm.verts.new(posto(*p)) for p in ((min(.8745, x - .022), a, bi), (x - .004, a, bi), (x, a, bi + (bo - bi) * .24), (x, a, bo - .001), (min(.8745, x - .022), a, bo))]
              for a, bi, bo, x in FINI])
    cuci(bm, [[bm.verts.new(posto(*p)) for p in ((.795, a, bi), (x_in(x) + .004, a, bi), (x_in(x), a, bi + (bo - bi) * .24), (x_in(x), a, bo - .001), (.795, a, bo))] for a, bi, bo, x in FINI])
    for v in (1, -1):
        sez = []
        for a, bo, sm in morbida_(PONTI, 3):
            bi = max(.1865 ** 2 - a * a, .127 ** 2) ** .5
            x = float(np.interp(a, [q[0] for q in FACCE[5:]], [q[3] for q in FACCE[5:]]))
            xl, xh = max(x_in(x) + .004, .735), min(x - .004, .8755)
            sez.append([bm.verts.new(posto(*p)) for p in ((xl, v * a, bi), (xh, v * a, bi), (xh, v * a, bo - min(sm * .8, (bo - bi) * .6)), (xh - sm, v * a, bo), (xl + sm, v * a, bo), (xl, v * a, bo - min(sm * .8, (bo - bi) * .6)))])
        cuci(bm, sez)
    for a in (-.036, .036):  # orecchie delle traverse
        for xa, xb_ in ((.8600, .8755), (.7430, .7580)):
            cuci(bm, [[bm.verts.new(posto(x, a + p, q)) for p, q in ((-.010, .170), (.010, .170), (.008, .2045), (.004, .2095), (-.004, .2095), (-.008, .2045))] for x in (xa, xb_)])
    pz.append(pezzo('pinza', bm, PINZA, smusso=.0022))
    netti(pz[-1].data, 24)
    bm = bmesh.new()
    for xa, xb_ in ((.8130, .8285), (.8595, .8720)) if davanti else ((.8165, .8315), (.8700, .8745)):  # pastiglie ai due lati del disco
        file_ = [[bm.verts.new(posto(x, a, b)) for a, b in ((-.062, .137), (.062, .137), (.066, .150), (.062, .1835), (.012, .1870), (-.012, .1870), (-.062, .1835), (-.066, .150))] for x in (xa, xb_)]
        cuci(bm, file_)
    pz.append(pezzo('pastiglie', bm, DISCO, smusso=.0015))
    bm = bmesh.new()

    def asta(p, q, r, lati=12):
        p, q = Vector(posto(*p)), Vector(posto(*q))
        M = (q - p).to_track_quat('Z', 'Y').to_matrix()
        cuci(bm, [[bm.verts.new(e + M @ Vector((r * math.cos(Z_ * k / lati), r * math.sin(Z_ * k / lati), 0))) for k in range(lati)] for e in (p, q)])

    for a in (-.036, .036):
        asta((.745, a, .2035), (.880, a, .2035), .0046)
        asta((.8755, a, .2035), (.8795, a, .2035), .0075, 6)
    for a in (-.010, .010):
        asta((.742, a, .1925), (.886, a, .1925), .0018, 8)
    for a in (-.050, 0, .050):  # pistoncini
        asta((.790, a, .1605), (.8135, a, .1605), .0185, 24)
    for v in (-.128, .133):  # spurghi
        asta((.7450, v, .150), (.7450, v * 1.025, .162), .0042, 10)
        asta((.7450, v * 1.025, .162), (.7450, v * 1.04, .167), .0026, 8)
    cuci(bm, [[bm.verts.new(posto(x, a, b)) for x, b in ((.8035, .2015), (.8215, .2015), (.8215, .2045), (.8035, .2045))] for a in (-.036, .036)])
    pz.append(pezzo('pinza_ferri', bm, FERRO, liscio=True))
    netti(pz[-1].data, 35)
    return pz, c


for nome, asse, davanti, alto_c, inclina in (('A', ASSE_A, True, .353, 3.0), ('P', ASSE_P, False, .3605, 2.3)):
    pz, c = ruota(davanti)
    q = math.radians(inclina)  # in alto le ruote pendono verso l'auto
    for o in pz:
        base = o.name.split('.')[0]
        o.name = 'ruota_%sS_%s' % (nome, base)
        o.location = (c * (1 - math.cos(q)), asse, alto_c - c * math.sin(q))
        o.rotation_euler = (0, -q, 0)
        d = bpy.data.objects.new('ruota_%sD_%s' % (nome, base), o.data)  # l'altro lato e' lo stesso pezzo girato allo specchio
        d.location = (-o.location.x, asse, o.location.z)
        d.rotation_euler = (0, q, 0)
        d.scale = (-1, 1, 1)
        for m in o.modifiers:
            k = d.modifiers.new(m.name, m.type)
            k.width, k.segments, k.limit_method, k.angle_limit = m.width, m.segments, m.limit_method, m.angle_limit
        raccolta.objects.link(d)
# SOSPENSIONI, misure lette sulla guida: due triangoli piatti, tirante, portamozzo con i suoi perni; dietro anche il semiasse.
# braccio: (x, y davanti, y dietro, altezza a meta'), dalla scocca al mozzo
BRACCI = {
    'A': [([(.246, -1.690, -1.643, .464), (.461, -1.670, -1.622, .4545), (.639, -1.652, -1.599, .447), (.711, -1.644, -1.588, .443), (.751, -1.627, -1.580, .443)], .0165),
          ([(.246, -1.292, -1.235, .431), (.461, -1.437, -1.382, .4375), (.639, -1.562, -1.508, .4415), (.711, -1.612, -1.558, .4425), (.747, -1.634, -1.582, .443)], .0185),
          ([(.220, -1.6885, -1.644, .294), (.405, -1.671, -1.622, .2895), (.516, -1.661, -1.605, .2865), (.590, -1.654, -1.584, .2845), (.664, -1.647, -1.557, .2825), (.735, -1.636, -1.540, .2815)], .016),
          ([(.220, -1.164, -1.107, .301), (.405, -1.288, -1.232, .2965), (.516, -1.364, -1.307, .292), (.590, -1.422, -1.357, .289), (.664, -1.476, -1.408, .2855), (.737, -1.530, -1.464, .282)], .015)],
    'P': [([(.345, 1.318, 1.358, .4145), (.506, 1.384, 1.424, .4265), (.621, 1.432, 1.472, .435), (.698, 1.465, 1.507, .441), (.741, 1.484, 1.530, .4435)], .0165),
          ([(.198, 1.612, 1.652, .4235), (.352, 1.599, 1.640, .4295), (.467, 1.588, 1.632, .434), (.583, 1.578, 1.623, .439), (.698, 1.565, 1.615, .4425), (.741, 1.556, 1.605, .4435)], .0175),
          ([(.330, 1.320, 1.359, .2685), (.497, 1.388, 1.427, .274), (.617, 1.435, 1.473, .278), (.697, 1.467, 1.505, .2825), (.741, 1.486, 1.534, .2835)], .0165),
          ([(.178, 1.753, 1.793, .2415), (.298, 1.730, 1.769, .251), (.417, 1.706, 1.746, .2615), (.537, 1.682, 1.723, .271), (.657, 1.658, 1.700, .281), (.741, 1.631, 1.679, .2855)], .0165)]}
# lastra che unisce i due bracci vicino al mozzo: (x in mezzo alla conca, y davanti, y dietro, altezza)
UNIONI = {'A': [(.672, -1.632, -1.566, .4435), (.676, -1.625, -1.480, .2830)], 'P': [(.692, 1.478, 1.600, .4430), (.694, 1.480, 1.670, .2840)]}
# perni: da, a, raggio; tirante: scocca, mozzo; semiasse
PERNI = {'A': [((.738, -1.4785, .434), (.738, -1.687, .449), .011), ((.738, -1.468, .285), (.738, -1.692, .279), .011), ((.738, -1.584, .249), (.738, -1.589, .473), .007), ((.738, -1.660, .247), (.738, -1.665, .471), .007)],
         'P': [((.738, 1.473, .444), (.738, 1.683, .441), .011), ((.738, 1.469, .281), (.738, 1.693, .288), .011), ((.738, 1.669, .286), (.739, 1.665, .511), .007), ((.738, 1.500, .283), (.739, 1.495, .508), .007)]}
TIRANTE = {'A': ((.227, -1.7535, .475), (.712, -1.667, .4485), (.737, -1.6625, .447), .009), 'P': ((.179, 1.4585, .3865), (.668, 1.527, .2905), (.702, 1.5315, .2845), .0085)}


def da_parete(a, b, x=.49):  # la parete del passaruota sta a .535: l'asta comincia appena dentro, cosi' non arriva nell'abitacolo
    t = max(0, (x - a[0]) / (b[0] - a[0]))
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def capsula(nome, a, b, r, mat, n=16):  # asta coi capi tondi
    a, b = Vector(a), Vector(b)
    v = (b - a).normalized()
    M = v.to_track_quat('Z', 'Y').to_matrix()
    bm = bmesh.new()
    giri = []
    for c0, q in [(a + v * (r - r * math.cos(k * math.pi / 8)), r * math.sin(k * math.pi / 8)) for k in (1, 2, 3, 4)] + [(b - v * (r - r * math.cos(k * math.pi / 8)), r * math.sin(k * math.pi / 8)) for k in (4, 3, 2, 1)]:
        giri.append([bm.verts.new(c0 + M @ Vector((q * math.cos(Z_ * k / n), q * math.sin(Z_ * k / n), 0))) for k in range(n)])
    cuci(bm, giri)
    return pezzo(nome, bm, mat, liscio=True)


for nome in ('A', 'P'):
    for lato in (1, -1):
        for posti, alto_b in BRACCI[nome]:
            bm = bmesh.new()
            file_ = []
            for x, y0, y1, z in [da_parete(a, b) for a, b in zip(posti, posti[1:]) if b[0] > .49] + posti[-1:]:
                file_.append([bm.verts.new((lato * x, y, h)) for y, h in tondo((y1 - y0) / 2, alto_b / 2, (y0 + y1) / 2, z, 28, .5)])
            cuci(bm, file_)
            netti(pezzo('sosp_braccio', bm, CARBONIO, liscio=True).data, 50)
        for x0, y0, y1, z in UNIONI[nome]:
            bordo_ = [(x0 - .012 * abs(2 * k / 16 - 1) ** 2.5, y0 + (y1 - y0) * k / 16) for k in range(17)]
            pezzo('sosp_unione', prisma(bordo_ + [(.744, y1), (.744, y0)], lambda p, t: Vector((lato * p[0], p[1], z - .007 + .014 * t))), CARBONIO, smusso=.003)
        for a, b, r in PERNI[nome]:
            capsula('sosp_perno', (lato * a[0], *a[1:]), (lato * b[0], *b[1:]), r, FERRO)
        a, b, c_, r = TIRANTE[nome]
        a = da_parete(a, b)
        capsula('sosp_tirante', (lato * a[0], *a[1:]), (lato * b[0], *b[1:]), r, CARBONIO)
        tubo('sosp_tirante_capo', (lato * (b[0] - .01), *b[1:]), (lato * c_[0], *c_[1:]), r * .5, FERRO, 12)
        if nome == 'P':
            tubo('sosp_semiasse', (lato * .490, 1.5802, .3574), (lato * .742, 1.587, .3845), .0155, FERRO, 24)
        # portamozzo: blocco svasato e scodella tonda verso il disco
        cy, cz = (-1.586, .348) if nome == 'A' else (1.574, .3845)
        bm = bmesh.new()
        cuci(bm, [[bm.verts.new((lato * x, y, h)) for y, h in tondo(m1, m2, cy, cz, 32, .3)]
                  for x, m1, m2 in ((.7295, .030, .037), (.732, .034, .040), (.738, .049, .047), (.745, .059, .055), (.752, .063, .059), (.760, .063, .059))])
        netti(pezzo('sosp_portamozzo', bm, FERRO, liscio=True).data, 35)
        cy, cz, r = (-1.5745, .346, .1268) if nome == 'A' else (1.5855, .382, .1285)
        bm = bmesh.new()
        cuci(bm, [[bm.verts.new((lato * x, cy + q * math.sin(Z_ * k / 72), cz + q * math.cos(Z_ * k / 72))) for k in range(72)] for x, q in ((.757, r - .002), (.759, r), (.7885, r), (.7885, r - .003), (.761, r - .003))])
        netti(pezzo('sosp_scodella', bm, CARBONIO, liscio=True).data, 35)
bpy.context.view_layer.update()
