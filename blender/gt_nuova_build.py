# Binotto GT, la GT nuova (27 dicembre 2026). Carrozzeria nostra costruita da zero: una gabbia di punti scritti a mano
# seguendo le misure della guida (profilo, larghezze, passo, passaruota), poi suddivisa. Nessun pezzo e' preso da li'.
# Si lancia nel Blender aperto su gt-nuova.blend: rifa' soltanto la raccolta GT_NUOVA. Muso verso -Y, ruote a terra (z = 0).
#
# La gabbia (meta' destra, l'altra e' speculare):
# - SOPRA: 9 linee dal muso alla coda (0 centro ... 8 spalla) per 33 stazioni: cofano, vetri, tetto, coda;
# - FASCIA: 6 file dalla spalla al fondo che girano attorno all'auto: paraurti, fiancate, paraurti dietro.
import math

import bpy
import bmesh
import numpy as np
from mathutils import Vector

NOME = 'GT_NUOVA'
ASSE_A, ASSE_P = -1.239, 1.221  # assi delle ruote (raggio 0,353)
Z_ARCO, R_ARCO = 0.320, {ASSE_A: 0.400, ASSE_P: 0.388}  # passaruota, misurati sulla guida
LIVELLI = 3
PESO = 60  # quanto i punti restano attaccati alle misure (piu' alto = meno disteso)

raccolta = bpy.data.collections.get(NOME)
if raccolta is None:
    raccolta = bpy.data.collections.new(NOME)
    bpy.context.scene.collection.children.link(raccolta)
for o in list(raccolta.objects):
    me = o.data
    bpy.data.objects.remove(o)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)


def materiale(nome, colore, ruvido=0.4, metallo=0.0):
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


VERNICE = materiale('gtn_vernice', (0.55, 0.56, 0.58), 0.3)
VETRO = materiale('gtn_vetro', (0.03, 0.035, 0.045), 0.1)


def curva(chiavi, y):
    # passa per i punti senza gobbe
    n = len(chiavi)
    if y <= chiavi[0][0]:
        return chiavi[0][1]
    if y >= chiavi[-1][0]:
        return chiavi[-1][1]
    i = next(k for k in range(n - 1) if chiavi[k + 1][0] >= y)
    h = chiavi[i + 1][0] - chiavi[i][0]
    t = (y - chiavi[i][0]) / h
    d = [(chiavi[k + 1][1] - chiavi[k][1]) / (chiavi[k + 1][0] - chiavi[k][0]) for k in range(n - 1)]

    def pend(k):
        if k in (0, n - 1):
            return d[0 if k == 0 else -1]
        if d[k - 1] * d[k] <= 0:
            return 0
        h0, h1 = chiavi[k][0] - chiavi[k - 1][0], chiavi[k + 1][0] - chiavi[k][0]
        w1, w2 = 2 * h1 + h0, h1 + 2 * h0
        return (w1 + w2) / (w1 / d[k - 1] + w2 / d[k])

    return (
        (2 * t**3 - 3 * t * t + 1) * chiavi[i][1]
        + (t**3 - 2 * t * t + t) * h * pend(i)
        + (3 * t * t - 2 * t**3) * chiavi[i + 1][1]
        + (t**3 - t * t) * h * pend(i + 1)
    )


# --- SOPRA: posizione delle stazioni lungo l'auto, per le quattro linee principali (le altre stanno in mezzo)
Y0 = [-2.13, -1.97, -1.80, -1.64, -1.52, -1.43, -1.335, -1.24, -1.15, -1.08, -1.02, -0.965, -0.70, -0.42, -0.17, 0.03, 0.28,
      0.55, 0.86, 0.95, 1.04, 1.13, 1.22, 1.31, 1.40, 1.50, 1.64, 1.80, 1.98]
Y3 = [-1.985, -1.87, -1.75, -1.62, -1.50, -1.41, -1.31, -1.21, -1.08, -0.95, -0.81, -0.68, -0.50, -0.34, -0.19, 0.03, 0.28,
      0.55, 0.84, 0.95, 1.04, 1.13, 1.22, 1.31, 1.40, 1.50, 1.64, 1.78, 1.93]
Y6 = [-1.875, -1.79, -1.70, -1.61, -1.51, -1.42, -1.33, -1.235, -1.10, -0.95, -0.78, -0.60, -0.46, -0.32, -0.15, 0.03, 0.28,
      0.55, 0.82, 0.95, 1.04, 1.13, 1.22, 1.31, 1.40, 1.50, 1.62, 1.74, 1.84]
Y8 = [-1.755, -1.70, -1.64, -1.58, -1.515, -1.43, -1.335, -1.24, -1.145, -1.05, -0.965, -0.87, -0.755, -0.65, -0.33, 0.03, 0.28,
      0.55, 0.80, 0.955, 1.04, 1.13, 1.22, 1.31, 1.40, 1.49, 1.58, 1.66, 1.72]

# ogni linea: larghezza x e altezza z lungo l'auto, piu' le ultime quattro stazioni (coda: labbro, sotto, incavo, bordo)
LINEE = [
    ([(0, 0)],
     [(-2.13, .555), (-2.0, .609), (-1.9, .652), (-1.8, .691), (-1.65, .727), (-1.5, .752), (-1.35, .775), (-1.2, .801),
      (-1.08, .824), (-.965, .838), (-.85, .882), (-.75, .932), (-.65, .983), (-.5, 1.06), (-.35, 1.133), (-.2, 1.190), (0, 1.211),
      (.2, 1.214), (.4, 1.208), (.6, 1.194), (.8, 1.162), (1.0, 1.115), (1.2, 1.055), (1.4, .993), (1.55, .944), (1.7, .892),
      (1.8, .862), (1.9, .832), (2.0, .810)],
     [(0, 2.165, .820), (0, 2.100, .765), (0, 2.085, .665), (0, 2.225, .635)]),
    ([(0, .20)],
     [(-2.12, .551), (-2.0, .600), (-1.9, .643), (-1.8, .683), (-1.65, .722), (-1.5, .749), (-1.35, .773), (-1.2, .799),
      (-1.08, .821), (-.945, .832), (-.85, .869), (-.75, .921), (-.65, .973), (-.5, 1.051), (-.35, 1.125), (-.2, 1.186), (0, 1.214),
      (.2, 1.219), (.4, 1.212), (.6, 1.196), (.8, 1.160), (1.0, 1.107), (1.2, 1.047), (1.4, .986), (1.55, .938), (1.7, .886),
      (1.8, .856), (1.9, .826), (2.0, .805)],
     [(.20, 2.160, .817), (.20, 2.095, .762), (.20, 2.080, .664), (.20, 2.218, .634)]),
    ([(0, .40)],
     [(-2.08, .548), (-2.0, .582), (-1.9, .624), (-1.8, .664), (-1.65, .713), (-1.5, .750), (-1.35, .777), (-1.2, .799),
      (-1.05, .817), (-.875, .819), (-.75, .885), (-.65, .939), (-.5, 1.019), (-.35, 1.098), (-.2, 1.163), (0, 1.197), (.2, 1.206),
      (.4, 1.199), (.6, 1.177), (.8, 1.139), (1.0, 1.089), (1.2, 1.029), (1.4, .968), (1.55, .920), (1.7, .868), (1.8, .837),
      (1.9, .809), (2.0, .793)],
     [(.40, 2.138, .806), (.40, 2.075, .755), (.40, 2.062, .661), (.40, 2.192, .633)]),
    ([(-1.985, .560), (-1.5, .553), (-1.2, .565), (-.95, .612), (-.81, .655), (-.68, .692), (-.5, .665), (-.34, .620), (-.19, .568),
      (.03, .555), (.28, .552), (.55, .547), (.84, .536), (1.22, .522), (1.5, .508), (1.64, .504), (1.93, .508)],
     [(-1.985, .553), (-1.9, .604), (-1.8, .660), (-1.65, .714), (-1.5, .749), (-1.35, .777), (-1.2, .799), (-1.05, .812),
      (-.95, .817), (-.81, .819), (-.68, .826), (-.5, .930), (-.34, 1.030), (-.19, 1.118), (.03, 1.168), (.28, 1.178), (.55, 1.156),
      (.84, 1.100), (1.0, 1.065), (1.22, 1.008), (1.4, .950), (1.5, .915), (1.64, .869), (1.78, .820), (1.93, .786)],
     [(.505, 2.108, .795), (.508, 2.055, .748), (.512, 2.045, .659), (.520, 2.157, .632)]),
    ([(-1.945, .632), (-1.5, .632), (-1.2, .642), (-.95, .680), (-.8, .706), (-.653, .727), (-.487, .712), (-.333, .680),
      (-.177, .646), (.03, .622), (.28, .615), (.55, .608), (.83, .594), (.95, .603), (1.13, .628), (1.22, .630), (1.35, .618), (1.5, .592), (1.63, .577),
      (1.77, .573), (1.90, .583)],
     [(-1.945, .557), (-1.9, .600), (-1.8, .679), (-1.65, .742), (-1.5, .769), (-1.35, .788), (-1.2, .800), (-1.0, .810),
      (-.8, .815), (-.653, .821), (-.487, .890), (-.333, .985), (-.177, 1.060), (.03, 1.100), (.28, 1.100), (.55, 1.077),
      (.83, 1.014), (.95, .972), (1.13, .920), (1.22, .904), (1.35, .881), (1.5, .849), (1.63, .824), (1.77, .788), (1.90, .751)],
     [(.594, 1.985, .716), (.598, 2.020, .697), (.601, 2.045, .662), (.606, 2.112, .629)]),
    ([(-1.915, .702), (-1.5, .716), (-1.2, .724), (-.95, .737), (-.785, .742), (-.627, .746), (-.473, .739), (-.327, .723),
      (-.163, .708), (.03, .702), (.28, .690), (.55, .672), (.82, .655), (.95, .660), (1.13, .668), (1.22, .668), (1.35, .660), (1.5, .645), (1.63, .638),
      (1.75, .641), (1.87, .652)],
     [(-1.915, .563), (-1.8, .680), (-1.65, .752), (-1.5, .781), (-1.35, .794), (-1.2, .801), (-1.0, .807), (-.785, .810),
      (-.627, .815), (-.473, .850), (-.327, .908), (-.163, .940), (.03, .950), (.28, .950), (.55, .938), (.82, .918), (.95, .905),
      (1.13, .888), (1.22, .881), (1.35, .864), (1.5, .838), (1.63, .816), (1.75, .779), (1.87, .738)],
     [(.660, 1.938, .713), (.664, 1.972, .694), (.667, 2.000, .661), (.671, 2.058, .627)]),
    ([(-1.875, .768), (-1.7, .787), (-1.5, .800), (-1.2, .803), (-.95, .793), (-.78, .776), (-.60, .763), (-.46, .757), (-.15, .755),
      (.55, .750), (.82, .738), (.95, .725), (1.22, .706), (1.5, .702), (1.62, .706), (1.74, .714), (1.84, .721)],
     [(-1.875, .573), (-1.8, .640), (-1.65, .727), (-1.5, .766), (-1.35, .782), (-1.2, .788), (-1.0, .789), (-.78, .796),
      (-.60, .805), (-.46, .816), (-.15, .816), (.28, .813), (.55, .815), (.82, .830), (.95, .847), (1.22, .862), (1.4, .850),
      (1.5, .833), (1.62, .805), (1.74, .769), (1.84, .731)],
     [(.727, 1.890, .710), (.730, 1.925, .691), (.733, 1.957, .660), (.738, 2.002, .625)]),
    ([(-1.815, .828), (-1.67, .862), (-1.5, .884), (-1.24, .890), (-1.0, .870), (-.87, .845), (-.735, .817), (-.6, .805), (-.24, .803),
      (.55, .802), (.81, .808), (.95, .818), (1.22, .828), (1.5, .815), (1.6, .810), (1.7, .806), (1.78, .803)],
     [(-1.815, .586), (-1.74, .640), (-1.67, .681), (-1.6, .710), (-1.5, .737), (-1.35, .759), (-1.24, .766), (-1.0, .760),
      (-.87, .760), (-.735, .770), (-.6, .778), (-.24, .781), (.55, .779), (.81, .795), (.95, .812), (1.22, .830), (1.4, .820),
      (1.5, .802), (1.6, .778), (1.7, .747), (1.78, .713)],
     [(.803, 1.824, .691), (.805, 1.858, .673), (.808, 1.887, .648), (.812, 1.924, .620)]),
    ([(-1.755, .872), (-1.64, .915), (-1.515, .944), (-1.34, .957), (-1.24, .958), (-1.145, .951), (-1.05, .937), (-.965, .921),
      (-.87, .900), (-.755, .870), (-.65, .856), (-.33, .853), (.28, .850), (.55, .853), (.80, .874), (.955, .902), (1.04, .915),
      (1.22, .927), (1.4, .922), (1.49, .913), (1.58, .903), (1.66, .894), (1.72, .888)],
     [(-1.755, .600), (-1.7, .637), (-1.64, .667), (-1.58, .690), (-1.515, .710), (-1.34, .741), (-1.24, .749), (-1.145, .746),
      (-1.05, .738), (-.965, .729), (-.87, .720), (-.755, .717), (-.65, .719), (.28, .720), (.55, .721), (.80, .744), (.955, .769),
      (1.04, .779), (1.22, .786), (1.4, .766), (1.49, .743), (1.58, .714), (1.66, .687), (1.72, .665)],
     [(.884, 1.758, .650), (.881, 1.788, .637), (.878, 1.815, .625), (.875, 1.842, .613)]),
]
STAZ = 33


def stazioni_y(j):
    if j <= 3:
        q = (0, 0.07, 0.33, 1)[j]
        return [a + (b - a) * q for a, b in zip(Y0, Y3)]
    if j <= 6:
        return [a + (b - a) * (j - 3) / 3 for a, b in zip(Y3, Y6)]
    return [a + (b - a) * (j - 6) / 2 for a, b in zip(Y6, Y8)]


punti = {}  # chiave -> posizione voluta
for j, (kx, kz, fine) in enumerate(LINEE):
    for i, y in enumerate(stazioni_y(j)):
        punti['s', j, i] = Vector((curva(kx, y), y, curva(kz, y)))
    for n, p in enumerate(fine):
        punti['s', j, 29 + n] = Vector(p)

# --- FASCIA: colonne f0..f7 (muso, dal centro), i0..i32 (lato), b7..b0 (coda, verso il centro)
XF = [0, .20, .40, .565, .655, .730, .795, .850]
MUSO1 = [(0, -2.215), (.2, -2.195), (.4, -2.148), (.5, -2.111), (.6, -2.068), (.7, -2.018), (.75, -1.987), (.8, -1.945), (.85, -1.885),
         (.895, -1.815)]
# pianta del muso nel punto piu' sporgente: colonne f0..f7 e i0..i4
MUSO = [(0, -2.284), (.200, -2.266), (.400, -2.224), (.565, -2.159), (.655, -2.108), (.730, -2.056), (.795, -1.993), (.850, -1.922),
        (.900, -1.845), (.940, -1.776), (.970, -1.715), (.989, -1.668), (.997, -1.642)]
FILE_M = {1: (.505, 0), 2: (.435, 0), 3: (.355, .002), 4: (.265, .006), 5: (.180, .013), 6: (.110, .022)}


def muso(n, r, quanto=1):
    p = Vector((*MUSO[n], 0))
    a, b = MUSO[max(n - 1, 0)], MUSO[min(n + 1, len(MUSO) - 1)]
    no = Vector((-(b[1] - a[1]), b[0] - a[0], 0)).normalized() if n else Vector((0, 1, 0))
    z, d = FILE_M[r]
    return p + no * d * quanto + Vector((0, 0, z))

# pianta della coda nel punto piu' sporgente, dalla ruota al centro: colonne i25..i32 e b7..b0
CODA = [(1.004, 1.570), (.992, 1.622), (.976, 1.667), (.956, 1.714), (.938, 1.754), (.920, 1.794), (.900, 1.836), (.874, 1.886),
        (.834, 1.951), (.778, 2.024), (.710, 2.089), (.632, 2.141), (.540, 2.181), (.400, 2.220), (.200, 2.247), (0, 2.254)]
FILE_C = {1: (.552, .012), 2: (.480, 0), 3: (.400, .008), 4: (.320, .012), 5: (.245, .018), 6: (.185, .024)}  # altezza, rientro


def coda(n, r, quanto=1):
    p = Vector((*CODA[n], 0))
    a, b = CODA[max(n - 1, 0)], CODA[min(n + 1, len(CODA) - 1)]
    no = Vector((-(b[1] - a[1]), b[0] - a[0], 0)).normalized() if n < len(CODA) - 1 else Vector((0, -1, 0))
    z, d = FILE_C[r]
    return p + no * d * quanto + Vector((0, 0, z))

for r in range(1, 7):
    for j, x in enumerate(XF):
        punti['f', r, j] = Vector((x, curva(MUSO1, x), FILE_M[1][0])) if r == 1 else muso(j, r)
    for j in range(8):
        punti['b', r, j] = coda(15 - j, r)


def arco(cy, gradi, x):
    a = math.radians(gradi)
    return (x, cy + R_ARCO[cy] * math.sin(a), Z_ARCO + R_ARCO[cy] * math.cos(a))


GRADI = (-54, -36, -18, 0, 18, 36, 54)
LATO = {
    1: [(.895, -1.815, .507), (.926, -1.735, .548), (.952, -1.662, .588), (.971, -1.592, .630), (.982, -1.522, .670),
        (.986, -1.430, .708), (.987, -1.336, .727), (.987, -1.240, .735), (.984, -1.145, .730), (.974, -1.050, .713),
        (.957, -.958, .682), (.924, -.862, .655), (.876, -.752, .640), (.877, -.660, .636),
        (.879, -.33, .634), (.876, .03, .633), (.873, .28, .634), (.873, .55, .636), (.908, .79, .660), (.965, .950, .700),
        (.975, 1.040, .728), (.981, 1.130, .744), (.983, 1.220, .748), (.983, 1.310, .742), (.980, 1.400, .720), (.977, 1.492, .683),
        (.960, 1.575, .648), (.946, 1.640, .624), (.931, 1.698, .603), (.916, 1.745, .585), (.901, 1.787, .570), (.886, 1.830, .559),
        (.875, 1.866, .552)],
    2: [(.900, -1.845, .437), (.938, -1.768, .462), (.970, -1.700, .498), (.989, -1.632, .538)]
       + [arco(ASSE_A, g, x) for g, x in zip(GRADI, (.998, .999, .999, .999, .999, .998, .995))]
       + [(.953, -.858, .556), (.881, -.752, .545), (.882, -.660, .540),
          (.884, -.33, .538), (.880, .03, .537), (.877, .28, .538), (.878, .55, .540), (.948, .78, .556)]
       + [arco(ASSE_P, g, x) for g, x in zip(GRADI, (1.000, 1.005, 1.006, 1.006, 1.006, 1.006, 1.005))]
       + [(.986, 1.598, .560), (.971, 1.662, .532), (.953, 1.722, .511), (.935, 1.765, .498), (.918, 1.803, .490), (.900, 1.838, .484),
          (.880, 1.876, .480)],
    3: [(.900, -1.850, .357), (.943, -1.772, .368), (.975, -1.700, .388), (.993, -1.640, .422), (.999, -1.597, .460),
        None, None, None, None, None,
        (.997, -.838, .449), (.934, -.795, .443), (.877, -.742, .436), (.879, -.660, .434),
        (.880, -.33, .432), (.875, .03, .432), (.872, .28, .433), (.888, .55, .436), (.972, .76, .446), (1.004, .867, .460),
        None, None, None, None, None,
        (1.002, 1.575, .460), (.992, 1.624, .441), (.975, 1.672, .425), (.952, 1.724, .414), (.934, 1.763, .408), (.917, 1.798, .404),
        (.899, 1.832, .402), (.879, 1.864, .400)],
    4: [(.900, -1.842, .267), (.944, -1.768, .277), (.977, -1.702, .291), (.994, -1.658, .306), (.999, -1.628, .320),
        None, None, None, None, None,
        (.990, -.790, .326), (.922, -.762, .322), (.862, -.734, .320), (.868, -.660, .320),
        (.868, -.33, .320), (.864, .03, .320), (.862, .28, .320), (.902, .55, .320), (.980, .745, .320), (1.004, .832, .325),
        None, None, None, None, None,
        (.996, 1.608, .325), (.985, 1.643, .322), (.969, 1.682, .320), (.947, 1.727, .320), (.929, 1.763, .320), (.912, 1.795, .320),
        (.894, 1.826, .320), (.875, 1.853, .320)],
    5: [(.896, -1.830, .182), (.940, -1.760, .188), (.973, -1.698, .195), (.990, -1.660, .200), (.996, -1.636, .205),
        None, None, None, None, None,
        None, None, (.856, -.728, .205), (.861, -.660, .205),
        (.860, -.33, .205), (.860, .03, .205), (.866, .28, .205), (.915, .55, .205), (.984, .740, .205), (1.002, .828, .205),
        None, None, None, None, None,
        (.990, 1.617, .215), (.978, 1.647, .220), (.960, 1.682, .225), (.937, 1.722, .230), (.918, 1.755, .235), (.900, 1.784, .238),
        (.882, 1.811, .242), (.862, 1.834, .245)],
    6: [(.884, -1.812, .110), (.928, -1.746, .110), (.962, -1.690, .110), (.982, -1.658, .110), (.990, -1.638, .110),
        None, None, None, None, None,
        None, None, (.853, -.722, .085), (.855, -.660, .085),
        (.854, -.33, .085), (.856, .03, .085), (.866, .28, .085), (.920, .56, .085), (.978, .765, .085), (.996, .905, .085),
        None, None, None, None, None,
        (.982, 1.617, .140), (.968, 1.645, .145), (.948, 1.676, .152), (.923, 1.710, .160), (.902, 1.738, .167), (.883, 1.764, .174),
        (.864, 1.787, .180), (.842, 1.806, .185)],
}
for r, fila in LATO.items():
    assert len(fila) == STAZ, (r, len(fila))
    for i, p in enumerate(fila):
        if p:
            punti['l', r, i] = Vector(p)
# di lato, dietro la ruota, le file scendono piano fino a quelle della coda
for r in range(1, 7):
    for i in range({1: 32, 2: 28}.get(r, 26), 33):
        voluto = coda(i - 25, r, min(1, (i - 25) / 3.5))
        punti['l', r, i].x, punti['l', r, i].y = voluto.x, voluto.y

for r in range(3, 7):
    for i in range(4):
        voluto = muso(8 + i, r, (1, .8, .5, .2)[i])
        punti['l', r, i].x, punti['l', r, i].y = voluto.x, voluto.y
# bordi verticali dei passaruota, letti sulla guida
for (i, r), y in {(4, 3): -1.617, (4, 4): -1.638, (4, 5): -1.643, (4, 6): -1.644,  # paraurti davanti
                  (19, 3): .857, (19, 4): .834, (19, 5): .851, (19, 6): .895,  # davanti alla ruota dietro: gira verso la gomma
                  (25, 3): 1.583, (25, 4): 1.606, (25, 5): 1.608, (25, 6): 1.606}.items():
    punti['l', r, i].y = y
for r, x in ((3, 1.004), (4, 1.004), (5, .998), (6, .980)):
    punti['l', r, 25].x = x
# il fondo non e' piatto. Davanti sale verso la ruota (li' si appoggia lo splitter), dietro sale verso il centro
FONDO_M = [.114, .114, .111, .106, .107, .112, .119, .127, .138, .152, .169, .181, .187]  # a filo dello splitter
FONDO_C = [.167, .168, .170, .174, .178, .182, .187, .192, .198, .207, .228, .265, .290, .302, .330, .340]
for n, z in enumerate(FONDO_M):
    k = [('f', r, n) if n < 8 else ('l', r, n - 8) for r in (3, 4, 5, 6)]
    for q, t in zip(k[1:], (.62, .30, 0)):
        punti[q].z = z + (punti[k[0]].z - z) * t
for n, z in enumerate(FONDO_C):
    k = [('l', r, n + 25) if n < 8 else ('b', r, 15 - n) for r in (3, 4, 5, 6)]
    for q, t in zip(k[1:], (.62, .30, 0)):
        punti[q].z = z + (punti[k[0]].z - z) * t
# punta davanti del vetro laterale: le tre linee si stringono
punti['s', 5, 11] = Vector((.735, -.648, .819))
punti['s', 6, 11] = Vector((.745, -.638, .814))


# --- distende le linee: la curvatura deve cambiare piano (niente onde), restando a pochi millimetri dai punti scritti
def distendi(peso):
    nomi = list(punti)
    ind = {k: n for n, k in enumerate(nomi)}
    fermi = {k for k in nomi if k[0] == 'l' and (k[1] == 6 or (k[1] >= 2 and k[2] in (*range(4, 11), *range(19, 26))) or (k[1] >= 3 and k[2] in (11, 12)))}
    fermi |= {k for k in nomi if k[0] in 'fb' and k[1] == 6}

    def spigolo_lungo(k):  # punti dove la linea che va dal muso alla coda ha uno spigolo voluto
        if k[0] == 's':
            return (k[1] <= 5 and k[2] >= 29) or (k[1] <= 6 and k[2] in (10, 11, 12)) or (k[1] <= 3 and k[2] in (28,))
        return k[0] == 'l' and k[2] in (11, 12, 13) and k[1] >= 2  # fine del parafango

    def spigolo_traverso(k):  # e quelli dove ce l'ha la linea che scende di lato
        if k[0] == 's':
            return (k[1] in (3, 4) and k[2] >= 11) or (k[1] == 6 and 11 <= k[2] <= 18) or k[2] >= 29
        return False

    linee = []
    for j in range(9):
        linee.append(([('s', j, i) for i in range(STAZ)], spigolo_lungo))
    for r in range(1, 7):
        giro = [('f', r, j) for j in range(8)] + [('l', r, i) for i in range(STAZ)] + [('b', r, j) for j in range(7, -1, -1)]
        linee.append((giro, spigolo_lungo))
    for i in range(STAZ):
        linee.append(([('s', j, i) for j in range(9)] + [('l', r, i) for r in range(1, 7)], spigolo_traverso))
    for j in range(8):
        linee.append(([('b', r, j) for r in range(6, 0, -1)] + [('s', j, i) for i in range(32, 28, -1)], lambda k: k[0] == 's'))
        linee.append(([('f', r, j) for r in range(6, 0, -1)] + [('s', j, i) for i in range(0, 5)], lambda k: k[0] == 'f' and k[1] <= 2))
    righe, noti = [], []
    for asse in range(3):
        A = np.zeros((0, len(nomi)))
        blocchi = []
        for linea, spigolo in linee:
            pezzi = [(k, 1) for k in linea if k in ind]
            interi = [k in ind for k in linea]
            if not all(interi):  # linea interrotta dal passaruota
                gruppi, g = [], []
                for k in linea:
                    if k in ind:
                        g.append((k, 1))
                    elif g:
                        gruppi.append(g)
                        g = []
                gruppi.append(g)
            else:
                gruppi = [pezzi]
            for g in gruppi:
                if len(g) > 2 and abs(punti[g[0][0]].x) < 1e-6:
                    g = [(g[1][0], -1)] + g
                if len(g) > 2 and abs(punti[g[-1][0]].x) < 1e-6:
                    g = g + [(g[-2][0], -1)]
                for q in range(len(g) - 3):
                    quattro = g[q:q + 4]
                    if spigolo(quattro[1][0]) or spigolo(quattro[2][0]):
                        continue
                    pos = [Vector((punti[k].x * s, punti[k].y, punti[k].z)) for k, s in quattro]
                    h = [max((b - a).length, .01) for a, b in zip(pos, pos[1:])]
                    c1 = np.array([1 / h[0], -1 / h[0] - 1 / h[1], 1 / h[1], 0]) * 2 / (h[0] + h[1])
                    c2 = np.array([0, 1 / h[1], -1 / h[1] - 1 / h[2], 1 / h[2]]) * 2 / (h[1] + h[2])
                    c = (c2 - c1) * h[1] ** 1.5
                    riga = np.zeros(len(nomi))
                    for (k, s), v in zip(quattro, c):
                        riga[ind[k]] += v * (s if asse == 0 else 1)
                    blocchi.append(riga)
        A = np.array(blocchi)
        b0 = np.array([punti[k][asse] for k in nomi])
        w = np.array([1e4 if k in fermi or (asse == 0 and abs(punti[k].x) < 1e-6) else peso for k in nomi])
        righe.append(np.linalg.solve(A.T @ A + np.diag(w), w * b0))
    mossi = []
    for n, k in enumerate(nomi):
        nuovo = Vector((righe[0][n], righe[1][n], righe[2][n]))
        d = nuovo - punti[k]
        if d.length > .010:
            d = d.normalized() * .010
        mossi.append(d.length * 1000)
        punti[k] = punti[k] + d
        if k[0] in 'sfb' and k[-1 if k[0] != 's' else 1] == 0:
            punti[k].x = 0
    return round(sum(mossi) / len(mossi), 2), round(max(mossi), 2)


DISTESO = distendi(PESO)

# --- la maglia
chiavi = list(punti)
num = {k: n for n, k in enumerate(chiavi)}


def colonna(c):
    # nome delle file per ogni colonna della fascia
    if c < 8:
        return [('s', c, 0)] + [('f', r, c) for r in range(1, 7)]
    if c < 8 + STAZ:
        i = c - 8
        return [('s', 8, i)] + [('l', r, i) for r in range(1, 7)]
    j = 7 - (c - 8 - STAZ)
    return [('s', j, STAZ - 1)] + [('b', r, j) for r in range(1, 7)]


facce, vetri = [], set()
for j in range(8):
    for i in range(STAZ - 1):
        vetro = (j < 3 and (11 <= i < 14 or 18 <= i < 26)) or (4 <= j < 6 and 11 <= i < 21)
        if vetro:
            vetri.add(len(facce))
        facce.append([num['s', j, i], num['s', j + 1, i], num['s', j + 1, i + 1], num['s', j, i + 1]])
COL = 8 + STAZ + 8
for c in range(COL - 1):
    a, b = colonna(c), colonna(c + 1)
    for r in range(6):
        q = [a[r], a[r + 1], b[r + 1], b[r]]
        if all(k in num for k in q) and not (r >= 2 and (12 <= c < 18 or 27 <= c < 33)) and not (r >= 4 and 18 <= c < 20):
            facce.append([num[k] for k in q])

me = bpy.data.meshes.new('carrozzeria')
me.from_pydata([punti[k] for k in chiavi], [], facce)
me.materials.append(VERNICE)
me.materials.append(VETRO)
for n, p in enumerate(me.polygons):
    p.use_smooth = True
    p.material_index = 1 if n in vetri else 0
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.faces.ensure_lookup_table()
tetto = bm.faces[15]
if tetto.normal.z < 0:
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
# pieghe volute
piega = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
bm.verts.ensure_lookup_table()


def segna(a, b, k):
    if a in num and b in num:
        e = bm.edges.get((bm.verts[num[a]], bm.verts[num[b]]))
        if e:
            e[piega] = k


for j in range(3):
    segna(('s', j, 29), ('s', j + 1, 29), 0.75)  # labbro della coda
    segna(('s', j, 32), ('s', j + 1, 32), 0.45)  # bordo del paraurti dietro
    segna(('s', j, 11), ('s', j + 1, 11), 0.35)  # attacco del parabrezza
for i in range(27, 31):
    segna(('s', 3, i), ('s', 3, i + 1), (.2, .5, .7, .5)[i - 27])  # fianco del labbro
for r in range(2, 6):
    for i, k in ((12, 0.45),):
        segna(('l', r, i), ('l', r + 1, i), k)  # fine del parafango davanti
angoli = bm.verts.layers.float.get('crease_vert') or bm.verts.layers.float.new('crease_vert')
for k in (('l', 6, 4), ('l', 6, 12), ('l', 6, 19), ('l', 6, 25), ('l', 4, 10), ('l', 4, 12)):
    bm.verts[num[k]][angoli] = 1.0
RISVOLTO = {}
# bordi dei passaruota: qui il risvolto lo fa piu' avanti fai_passaruota
ORLO_A = [('l', r, 4) for r in (6, 5, 4, 3)] + [('l', 2, i) for i in range(4, 11)] + [('l', 3, 10), ('l', 4, 10), ('l', 4, 11), ('l', 4, 12), ('l', 5, 12), ('l', 6, 12)]
ORLO_P = [('l', r, 19) for r in (6, 5, 4, 3)] + [('l', 2, i) for i in range(19, 26)] + [('l', r, 25) for r in (3, 4, 5, 6)]
RISVOLTO_RUOTE = set()
bordo = [e for e in bm.edges if e.is_boundary and not all(abs(v.co.x) < 1e-6 for v in e.verts)]
nuovi_v = {}
for v in {v for e in bordo for v in e.verts}:
    k = chiavi[v.index]
    dritto = Vector((-.055, 0, 0))
    if k[0] in 'fb':
        a = v.co
        c = Vector((0, a.y * .72, a.z))
        dritto = (c - a).normalized() * .055
        if abs(v.co.x) < 1e-6:
            dritto.x = 0
    RISVOLTO[v.index] = dritto
    nuovi_v[v.index] = bm.verts.new(v.co + dritto)
    nuovi_v[v.index][angoli] = v[angoli]  # angoli netti anche sul risvolto
for quale, e in enumerate(bordo):
    a, b = e.verts
    if any(chiavi[a.index] in orlo_ and chiavi[b.index] in orlo_ for orlo_ in (ORLO_A, ORLO_P)):
        RISVOLTO_RUOTE.add(len(facce) + quale)
    f0 = e.link_faces[0]
    f = bm.faces.new((a, b, nuovi_v[b.index], nuovi_v[a.index]))
    giro = [(l.vert, l.link_loop_next.vert) for l in f0.loops]
    if (a, b) in giro:
        f.normal_flip()
    f.smooth = True
    e[piega] = 1.0
    e.smooth = False
bm.verts.index_update()
RISVOLTO = {nuovi_v[i].index: (i, d) for i, d in RISVOLTO.items()}
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new('gtn_carrozzeria', me)
raccolta.objects.link(o)
m = o.modifiers.new('specchio', 'MIRROR')
m.use_clip, m.merge_threshold = True, 0.0005
m = o.modifiers.new('suddivisione', 'SUBSURF')
m.levels = m.render_levels = LIVELLI
m.boundary_smooth = 'PRESERVE_CORNERS'

# la superficie finita deve passare per i punti scritti sopra: si corregge la gabbia finche' ci passa
for giro in range(8):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    liscia = ev.to_mesh()
    err = 0
    nuovi = []
    for n, k in enumerate(chiavi):
        d = punti[k] - liscia.vertices[n].co
        err = max(err, d.length)
        nuovi.append(d)
    ev.to_mesh_clear()
    if giro < 7:
        for n, d in enumerate(nuovi):
            v = me.vertices[n]
            v.co += d * 0.7
            if punti[chiavi[n]].x == 0:
                v.co.x = 0
        for n, (i, d) in RISVOLTO.items():
            me.vertices[n].co = me.vertices[i].co + d
        me.update()
        bpy.context.view_layer.update()
# --- SPLITTER: una lama che gira attorno al muso. Al centro si alza; di lato si sdoppia: la lama sale fino alla ruota,
# sotto resta un piedino e in mezzo c'e' un incavo. Ogni stazione: punta in pianta, direzione, poi 13 punti del profilo
# (rientro dalla punta, altezza): dalla radice sopra, attorno al bordo, fino alla radice sotto.
CARBONIO = materiale('gtn_carbonio', (0.075, 0.078, 0.085), 0.35)
CARBONIO.diffuse_color = (0.3, 0.3, 0.32, 1)  # in vista piu' chiaro, per leggere la forma
SPLITTER = [
    ((0, -2.398), 0, [(.18, .118), (.125, .117), (.075, .122), (.027, .1335), (.007, .137), (0, .132), (.003, .125), (.008, .1195),
                      (.015, .1145), (.028, .107), (.048, .0995), (.10, .087), (.17, .0815)]),
    ((.200, -2.383), 10, [(.18, .119), (.125, .1175), (.075, .1205), (.028, .128), (.008, .130), (0, .1245), (.003, .119), (.008, .1145),
                          (.015, .1095), (.028, .102), (.048, .0945), (.10, .084), (.17, .080)]),
    ((.396, -2.339), 20, [(.18, .114), (.125, .1145), (.075, .1125), (.028, .114), (.009, .1135), (.001, .109), (.002, .104), (.006, .100),
                          (.013, .0955), (.027, .089), (.048, .082), (.10, .077), (.17, .080)]),
    ((.547, -2.279), 28, [(.18, .113), (.12, .109), (.075, .1005), (.030, .0975), (.009, .0965), (.001, .092), (0, .088), (.005, .084),
                          (.012, .080), (.026, .076), (.048, .0715), (.10, .069), (.17, .078)]),
    ((.673, -2.211), 35, [(.18, .118), (.12, .112), (.075, .099), (.032, .093), (.011, .090), (.002, .088), (0, .0845), (.003, .0795),
                          (.010, .075), (.024, .072), (.045, .069), (.09, .070), (.15, .080)]),
    ((.794, -2.132), 43, [(.17, .122), (.11, .114), (.07, .1055), (.035, .098), (.013, .0935), (.004, .090), (.001, .0865), (.001, .0825),
                          (.006, .078), (.020, .0745), (.042, .072), (.085, .073), (.13, .078)]),
    ((.886, -2.048), 52, [(.16, .129), (.10, .119), (.06, .111), (.028, .1045), (.010, .100), (.005, .096), (.003, .092), (.002, .087),
                          (.001, .082), (.007, .0765), (.035, .0725), (.075, .072), (.12, .075)]),
    ((.949, -1.939), 64, [(.15, .138), (.10, .132), (.05, .125), (.022, .1195), (.006, .1145), (.004, .108), (.004, .100), (.004, .092),
                          (.002, .0855), (0, .079), (.022, .0705), (.055, .070), (.11, .071)]),
    ((.990, -1.8215), 74, [(.14, .156), (.085, .153), (.05, .148), (.022, .143), (.004, .137), (.011, .1295), (.014, .120), (.014, .100),
                           (.011, .0905), (0, .0835), (.012, .0715), (.05, .069), (.11, .069)]),
    ((1.004, -1.750), 84, [(.13, .170), (.06, .163), (.038, .161), (.016, .1585), (.002, .154), (.014, .147), (.021, .137), (.020, .100),
                           (.014, .0905), (0, .083), (.012, .0715), (.045, .069), (.11, .069)]),
    ((1.010, -1.700), 90, [(.13, .182), (.06, .178), (.038, .1765), (.018, .1745), (.003, .1685), (.015, .161), (.021, .150), (.020, .100),
                           (.015, .0905), (0, .083), (.012, .0715), (.045, .069), (.11, .069)]),
    ((1.012, -1.660), 90, [(.13, .191), (.06, .190), (.035, .189), (.015, .1865), (.003, .180), (.009, .171), (.012, .155), (.014, .100),
                           (.012, .0905), (0, .083), (.013, .0715), (.045, .069), (.11, .069)]),
    ((1.008, None), 90, [(.13, .190), (.06, .1895), (.035, .1885), (.020, .186), (.012, .179), (.006, .170), (.005, .155), (.006, .100),
                         (.005, .0905), (0, .083), (.014, .0715), (.045, .069), (.11, .069)]),
]


def costruisci_splitter():
    voluti = []
    for (x, y), gradi, prof in SPLITTER:
        a = math.radians(gradi)
        for s, z in prof:
            # l'ultima stazione e' la faccia verso la ruota, inclinata
            y0 = y if y is not None else -1.599 - .28 * (z - .075)
            voluti.append(Vector((x - s * math.sin(a) if gradi else 0, y0 + s * math.cos(a), z)))
    n, m = len(SPLITTER), 13
    v = lambda i, k: i * m + k % m
    facce = [[v(i, k), v(i + 1, k), v(i + 1, k + 1), v(i, k + 1)] for i in range(n - 1) for k in range(m)]
    u = n - 1
    tappo = [[v(u, k), v(u, k + 1), v(u, 11 - k), v(u, 12 - k)] for k in range(5)] + [[v(u, 5), v(u, 6), v(u, 7)]]
    me = bpy.data.meshes.new('splitter')
    me.from_pydata(voluti, [], facce + [list(reversed(f)) for f in tappo])
    me.materials.append(CARBONIO)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table()
    if bm.faces[1].normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table()
    piega = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
    for f in bm.faces:
        f.smooth = True
    for k in range(m):
        e = bm.edges.get((bm.verts[v(u, k)], bm.verts[v(u, k + 1)]))
        e[piega] = .85  # bordo della faccia verso la ruota
    for i in range(n - 1):  # filo della lama e del piedino: netti di lato, tondi davanti
        for k, forza in ((4, (0, 0, 0, 0, 0, 0, .15, .35, .5, .6, .6, .6)), (9, (0, 0, 0, 0, 0, 0, .1, .3, .5, .6, .6, .6))):
            bm.edges.get((bm.verts[v(i, k)], bm.verts[v(i + 1, k)]))[piega] = forza[i]
        for k in (0, 12):  # radici nascoste: spigolo vivo, cosi' il fondo resta piatto
            bm.edges.get((bm.verts[v(i, k)], bm.verts[v(i + 1, k)]))[piega] = 1.0
    netti = bm.verts.layers.float.get('crease_vert') or bm.verts.layers.float.new('crease_vert')
    for k in (0, 4, 9, 12):
        bm.verts[v(u, k)][netti] = 1.0
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('gtn_splitter', me)
    raccolta.objects.link(o)
    s = o.modifiers.new('specchio', 'MIRROR')
    s.use_clip, s.merge_threshold = True, 0.0005
    s = o.modifiers.new('suddivisione', 'SUBSURF')
    s.levels = s.render_levels = LIVELLI
    for giro in range(8):
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        liscia = ev.to_mesh()
        scarti = [p - liscia.vertices[q].co for q, p in enumerate(voluti)]
        ev.to_mesh_clear()
        if giro < 7:
            for q, d in enumerate(scarti):
                me.vertices[q].co += d * .6
                if voluti[q].x == 0:
                    me.vertices[q].co.x = 0
            me.update()
            bpy.context.view_layer.update()
    return round(max(d.length for d in scarti) * 1000, 2)


SCARTO_SPLITTER = costruisci_splitter()


# --- BOCCA del paraurti, come nelle foto della GT3 R vera: una sola, larga, con la cornice incassata attorno e i montanti dentro.
# Contorni (x, z) visti da davanti. La zona viene rifatta con una maglia fitta che poggia sulla stessa superficie.
GRIGLIA = materiale('gtn_griglia', (0.05, 0.05, 0.055), 0.5)
GRIGLIA.diffuse_color = (0.16, 0.16, 0.17, 1)
BUIO = materiale('gtn_buio', (0.006, 0.006, 0.007), 0.9)
# 1 = spigolo
BOCCA = [(0, .3385, 1), (.15, .3385, 0), (.35, .3375, 0), (.49, .3345, 0), (.543, .3285, 0), (.577, .3130, 0), (.601, .286, 0), (.620, .245, 0),
         (.6355, .200, 0), (.648, .152, 0), (.656, .112, 0), (.662, .080, 1)]
CORNICE = [(0, .3660, 1), (.15, .3660, 0), (.35, .3670, 0), (.52, .3705, 0), (.64, .3725, 0), (.704, .3690, 0), (.747, .3545, 0), (.774, .325, 0), (.791, .280, 0),
           (.804, .225, 0), (.814, .165, 0), (.821, .110, 0), (.825, .080, 1)]
FONDO_GRIGLIA = [(0, -2.207), (.1, -2.203), (.2, -2.192), (.3, -2.172), (.4, -2.143), (.5, -2.103), (.6, -2.054), (.66, -2.020), (.70, -1.995)]
FESSURA = [(0, .4360), (.40, .4360), (.60, .4340), (.70, .4280), (.7376, .4180), (.763, .4000), (.777, .3800)]  # il ciglio sotto al muso

def gradino(t):
    t = min(max(t, 0), 1)
    return t * t * (3 - 2 * t)


def fessura(x, z):
    # sotto il ciglio la superficie rientra di poco, poi torna fuori con una rampa
    if x > .777:
        return 0
    return .0075 * gradino((curva(FESSURA, x) - z) / .007) * (1 - gradino((.408 - z) / .026)) * (1 - gradino((x - .60) / .14))

def contorno(punti_c, chiuso, passo=.006):
    # curva morbida per i punti, con gli spigoli appena arrotondati, a passo costante
    P = [np.array(p[:-1], float) for p in punti_c]
    S = [p[-1] for p in punti_c]
    n = len(P)
    fitta = []
    for i in range(n if chiuso else n - 1):
        p1, p2 = P[i], P[(i + 1) % n]
        p0 = P[(i - 1) % n] if not S[i] and (chiuso or i > 0) else 2 * p1 - p2
        p3 = P[(i + 2) % n] if not S[(i + 1) % n] and (chiuso or i + 2 < n) else 2 * p2 - p1
        d = [max(np.linalg.norm((b - a)[:2]), 1e-6) ** .5 for a, b in ((p0, p1), (p1, p2), (p2, p3))]
        t0, t1, t2, t3 = 0, d[0], d[0] + d[1], sum(d)
        q = max(int(np.linalg.norm((p2 - p1)[:2]) / .001), 2)
        for k in range(q):
            t = t1 + (t2 - t1) * k / q
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            fitta.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    if not chiuso:
        fitta.append(P[-1])
    C = np.array(fitta)

    def ricampiona(C, passo):
        D = np.vstack([C, C[:1]]) if chiuso else C
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(D[:, :2], axis=0), axis=1))])
        q = int(round(s[-1] / passo))
        u = np.linspace(0, s[-1], q + 1)[: q if chiuso else q + 1]
        return np.stack([np.interp(u, s, D[:, k]) for k in range(D.shape[1])], 1)

    C = ricampiona(C, .001)
    for _ in range(14):  # smussa gli spigoli
        if chiuso:
            C = (np.roll(C, 1, 0) + 2 * C + np.roll(C, -1, 0)) / 4
        else:
            C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    return ricampiona(C, passo)


def distanza(Q, C, chiuso):
    # distanza dei punti Q (n, 2) dalla spezzata C
    A = C[:, :2]
    B = np.roll(A, -1, 0) if chiuso else A[1:]
    A = A if chiuso else A[:-1]
    d = B - A
    w = Q[:, None, :] - A[None]
    t = np.clip((w * d).sum(2) / (d * d).sum(1), 0, 1)
    return np.linalg.norm(w - t[..., None] * d[None], axis=2).min(1)


def dentro(Q, poligono):
    x, y = Q[:, 0:1], Q[:, 1:2]
    A = np.asarray(poligono)[:, :2]
    B = np.roll(A, -1, 0)
    su = (A[:, 1] > y) != (B[:, 1] > y)
    with np.errstate(divide='ignore', invalid='ignore'):
        xi = A[:, 0] + (y - A[:, 1]) * (B[:, 0] - A[:, 0]) / (B[:, 1] - A[:, 1])
    return ((su & (x < xi)).sum(1) % 2) == 1


FINE = []


def apri_prese(o):
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import delaunay_2d_cdt

    # facce della gabbia da rifare: dal naso al fondo, dal centro fino a dove il muso gira
    da_rifare, conta = set(), 8 * (STAZ - 1)
    for c in range(COL - 1):
        a, b = colonna(c), colonna(c + 1)
        for r in range(6):
            q = [a[r], a[r + 1], b[r + 1], b[r]]
            if all(k in num for k in q) and not (r >= 2 and (12 <= c < 18 or 27 <= c < 33)) and not (r >= 4 and 18 <= c < 20):
                if c < 9 and r >= 1:
                    da_rifare.add(conta)
                conta += 1
    assert conta == len(facce)
    n_gabbia = len(o.data.polygons)

    def maglia(livello):
        o.modifiers['suddivisione'].levels = livello
        bpy.context.view_layer.update()
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = ev.to_mesh()
        V = [v.co.copy() for v in m.vertices]
        F = [(tuple(p.vertices), p.material_index) for p in m.polygons]
        ev.to_mesh_clear()
        return V, F

    V5, F5 = maglia(5)
    per = 4 ** 5
    FINE.extend([V5, [f for f, _ in F5[: 330 * per]]])  # la pelle fitta del davanti serve anche per i fari
    sup = BVHTree.FromPolygons(V5, [f for i in da_rifare for f, _ in F5[i * per:(i + 1) * per]])
    V, F = maglia(LIVELLI)
    per = 4 ** LIVELLI
    tieni, lati = [], {}
    for n, (f, mat) in enumerate(F[: n_gabbia * per]):
        g = n // per
        if g in da_rifare:
            for a, b in zip(f, f[1:] + f[:1]):
                lati[frozenset((a, b))] = lati.get(frozenset((a, b)), 0) + 1
            continue
        if g in RISVOLTO_RUOTE:
            continue
        c = sum((V[k] for k in f), Vector()) / 4
        if g >= len(facce) and c.x < .925 and c.y < -1.75 and c.z < .16:
            continue  # risvolto sotto il paraurti: lo copre lo splitter
        tieni.append((f, mat))
    vicini = {}
    for e, k in lati.items():
        if k == 1:
            a, b = e
            vicini.setdefault(a, []).append(b)
            vicini.setdefault(b, []).append(a)
    giro = [next(iter(vicini))]
    while True:
        dopo = [k for k in vicini[giro[-1]] if k not in giro[-2:]]
        if not dopo or dopo[0] == giro[0] or len(giro) > len(vicini):
            break
        giro.append(dopo[0])
    assert len(giro) == len(vicini), (len(giro), len(vicini))
    orlo = np.array([(V[k].x, V[k].z) for k in giro])

    def pelle(x, z):
        h = sup.ray_cast(Vector((max(x, 1e-5), -4, z)), Vector((0, 1, 0)))[0]
        if h is None:
            h = sup.find_nearest(Vector((x, -2.2 + .5 * max(x - .4, 0), z)))[0]
        return h.y

    aperture = [(contorno(BOCCA, False), False, .008)]
    corn = contorno(CORNICE, False)
    corn_p = np.vstack([corn[:, :2], [[-.01, corn[-1, 1]], [-.01, corn[0, 1]]]])
    ANELLI = [(1 - math.sin(math.radians(g)), 1 - math.cos(math.radians(g))) for g in (90, 70, 50, 30, 14, 0)]  # distanza, profondita'
    punti2, spigoli = [tuple(p) for p in orlo], []
    q = len(orlo)
    spigoli += [(i, (i + 1) % q) for i in range(q)]

    def aggiungi(C, chiuso):
        b = len(punti2)
        punti2.extend((float(p[0]), float(p[1])) for p in C)
        spigoli.extend((b + i, b + (i + 1) % len(C)) for i in range(len(C) if chiuso else len(C) - 1))

    poligoni = []
    for C, chiuso, r in aperture:
        XZ = C[:, :2]
        if chiuso:
            tg = np.roll(XZ, -1, 0) - np.roll(XZ, 1, 0)
            area = (XZ[:, 0] * np.roll(XZ[:, 1], -1) - np.roll(XZ[:, 0], -1) * XZ[:, 1]).sum()
        else:
            tg = np.gradient(XZ, axis=0)
            tg[0] = (1, 0)
            area = -1
        no = np.stack([tg[:, 1], -tg[:, 0]], 1) / np.linalg.norm(tg, axis=1)[:, None] * (1 if area > 0 else -1)  # verso fuori
        for d, _ in ANELLI:
            aggiungi(XZ + no * (r * d), chiuso)
        poligoni.append(XZ if chiuso else np.vstack([XZ, [[-.01, XZ[-1, 1]], [-.01, XZ[0, 1]]]]))
    xs = np.linspace(0, .764, 128)
    for dz in (-.0105, -.0055, -.002, .0008, .002, .0032, .0046, .0064, .0095, .0135, .018, .023, .028, .034, .040, .047):
        fila_ = np.array([(x, curva(FESSURA, x) - dz) for x in xs if x < .70 or -.004 < dz < .008])
        buoni = ~dentro(fila_, corn_p) & (distanza(fila_, corn[:, :2], False) > .0135)
        n_ = len(fila_) if buoni.all() else int(np.argmin(buoni))
        if n_ > 3:
            aggiungi(fila_[:n_], False)
    tg = np.gradient(corn[:, :2], axis=0)
    tg[0] = (1, 0)
    nc_ = np.stack([-tg[:, 1], tg[:, 0]], 1) / np.linalg.norm(tg, axis=1)[:, None]
    for d in (-.0095, -.0050, -.0020, 0, .0016, .0032, .0048, .0064, .0085, .0120):
        aggiungi(corn[:, :2] - nc_ * d, False)
    fissi = np.array(punti2)
    griglia = np.array([(.006 + .012 * i + (.006 if j % 2 else 0), .09 + .0104 * j) for j in range(42) for i in range(80)])
    griglia = griglia[dentro(griglia, orlo)]
    lontano = np.array([np.linalg.norm(fissi - g, axis=1).min() for g in griglia])
    vicino = np.min([distanza(griglia, C, ch) for C, ch, _ in aperture], 0)
    griglia = griglia[(lontano > .0065) & (vicino > .009) & (distanza(griglia, orlo, True) > .005)]
    punti2.extend(map(tuple, griglia))
    vv, _, ff, orig, _, _ = delaunay_2d_cdt([Vector(p) for p in punti2], spigoli, [], 0, 1e-6)
    Q = np.array([(v.x, v.y) for v in vv])
    cen = np.array([Q[list(f)].mean(0) for f in ff])
    buono = dentro(cen, orlo)
    for pol in poligoni:
        buono &= ~dentro(cen, pol)
    larga = lambda f: abs((Q[f[1]] - Q[f[0]])[0] * (Q[f[2]] - Q[f[0]])[1] - (Q[f[1]] - Q[f[0]])[1] * (Q[f[2]] - Q[f[0]])[0]) > 2e-8
    ff = [f for f, b in zip(ff, buono) if b and larga(f)]  # via i triangoli schiacciati lungo il centro
    dist = [distanza(Q, C, ch) for C, ch, _ in aperture]
    in_cornice = np.where(dentro(Q, corn_p), distanza(Q, corn[:, :2], False), 0)

    def profondita(n):
        s = fessura(*Q[n]) + .0085 * gradino(in_cornice[n] / .0064)
        for (C, ch, r), d in zip(aperture, dist):
            if d[n] < r:
                s += r - math.sqrt(max(r * r - (r - d[n]) ** 2, 0))
        return s

    bm = bmesh.new()
    strato = {}

    def vert(k):
        if k not in strato:
            strato[k] = bm.verts.new(V[k])
        return strato[k]

    vecchie = set()
    for f, mat in tieni:
        g = bm.faces.new([vert(k) for k in f])
        vecchie.add(g)
        g.material_index, g.smooth = mat, True
    toppa = {}
    for f in ff:
        for n in f:
            if n not in toppa:
                bordo_ = [k for k in orig[n] if k < q]
                if bordo_:
                    toppa[n] = vert(giro[bordo_[0]])
                    toppa[n].co.y += profondita(n)  # anche il filo del bordo segue la cornice
                    continue
                x, z = Q[n]
                toppa[n] = bm.verts.new((0 if x < 1e-5 else x, pelle(x, z) + profondita(n), z))
        a, b, c = (toppa[n].co for n in f)
        g = bm.faces.new([toppa[n] for n in (f if (b - a).cross(c - a).y < 0 else reversed(f))])
        g.smooth = True

    def fondo(quale, x, z):
        x = abs(x)
        if quale == 2:
            return pelle(x, z) + .014 + .004
        return curva(FONDO_GRIGLIA, x)

    # pareti: dal bordo arrotondato fino a dietro la griglia
    for quale, ((C, ch, r), d) in enumerate(zip(aperture, dist)):
        file = []
        for p in C:
            x, z = p[0], p[1]
            bx, bz = (p[2], p[3]) if len(p) > 2 else (x, z)
            if not ch and z < orlo[:, 1].min() + .001:
                break
            n = int(np.linalg.norm(Q - (x, z), axis=1).argmin())
            su = toppa.get(n) if np.linalg.norm(Q[n] - (x, z)) < 1e-5 else None
            if su is None:
                break
            y0, y1 = su.co.y, fondo(quale, bx, bz)
            fila = [su]
            for t in (.06, .2, .4, .6, .8, 1):
                fila.append(bm.verts.new((x + (bx - x) * t, y0 + (y1 - y0) * t, z + (bz - z) * t)))
            fila.append(bm.verts.new((bx, y1 + .010, bz)))  # oltre la griglia va dritto
            file.append(fila)
        coppie = list(zip(file, file[1:])) + ([(file[-1], file[0])] if ch else [])
        for A, B in coppie:
            for k in range(len(A) - 1):
                g = bm.faces.new((A[k], A[k + 1], B[k + 1], B[k]))
                g.smooth = True
    bm.verts.ensure_lookup_table()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table()
    alto = max(bm.faces, key=lambda f: f.calc_center_median().z)
    if alto.normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for e in bm.edges:  # il bordo col risvolto resta netto
        if len(e.link_faces) == 2 and all(f in vecchie for f in e.link_faces) and e.calc_face_angle(0) > math.radians(50):
            e.smooth = False
    nuova = bpy.data.meshes.new('carrozzeria')
    for m in o.data.materials:
        nuova.materials.append(m)
    bm.to_mesh(nuova)
    bm.free()
    vecchia = o.data
    o.modifiers.remove(o.modifiers['suddivisione'])
    o.data = nuova
    bpy.data.meshes.remove(vecchia)

    # griglie a nido d'ape, col buio dietro
    def limite(quale, x, z):  # la griglia della terza apertura non deve spuntare dentro la presa accanto
        if quale < 2:
            return x
        return max(x, curva([(.161, .674), (.2025, .668), (.241, .658), (.279, .6455), (.314, .6295), (.337, .610)], z))

    R = .0098
    GV, GF, GM = [], [], []
    fondi = [poligoni[0]]
    for quale, pol in enumerate(fondi):
        lx, lz = (pol[:, 0].min(), pol[:, 0].max()), (pol[:, 1].min(), pol[:, 1].max())
        for i in range(int(lx[0] / (1.5 * R)) - 1, int(lx[1] / (1.5 * R)) + 3):
            for j in range(int(lz[0] / (R * 3 ** .5)) - 1, int(lz[1] / (R * 3 ** .5)) + 3):
                cx, cz = i * 1.5 * R, (j + (.5 if i % 2 else 0)) * R * 3 ** .5
                if cx < 0 or cz < .108:
                    continue
                P = np.array([(cx, cz)])
                if not dentro(P, pol)[0] and distanza(P, pol, True)[0] > R * 1.05:
                    continue
                for s in ((1,) if i == 0 else (1, -1)):
                    b = len(GV)
                    for raggio, dy in ((1, 0), (.80, .002), (.78, .008)):
                        for k in range(6):
                            a = k * math.pi / 3
                            x, z = cx + R * raggio * math.cos(a), cz + R * raggio * math.sin(a)
                            x = limite(quale, x, z)
                            GV.append((s * x, fondo(quale, x, z) + dy, z))
                    for g in (0, 6):
                        for k in range(6):
                            f = (b + g + k, b + g + (k + 1) % 6, b + g + 6 + (k + 1) % 6, b + g + 6 + k)
                            GF.append(f if s > 0 else f[::-1])
                            GM.append(0)
        passi = [np.linspace(max(lx[0] - .006, 0), lx[1] + .006, 25), np.linspace(max(lz[0] - .006, .10), lz[1] + .006, 9)]
        for s in (1, -1):
            b = len(GV)
            for x in passi[0]:
                for z in passi[1]:
                    x = limite(quale, x, z)
                    GV.append((s * x, fondo(quale, x, min(max(z, .13), .40)) + .009, z))
            for i in range(24):
                for j in range(8):
                    f = (b + i * 9 + j, b + (i + 1) * 9 + j, b + (i + 1) * 9 + j + 1, b + i * 9 + j + 1)
                    GF.append(f if s > 0 else f[::-1])
                    GM.append(1)
    me = bpy.data.meshes.new('griglie')
    me.from_pydata(GV, [], GF)
    me.materials.append(GRIGLIA)
    me.materials.append(BUIO)
    me.polygons.foreach_set('material_index', GM)
    me.update()
    g = bpy.data.objects.new('gtn_griglie', me)
    raccolta.objects.link(g)
    return {'triangoli_corpo': 2 * sum(len(p.vertices) - 2 for p in nuova.polygons), 'triangoli_griglie': 2 * len(GF)}


PRESE = apri_prese(o)


# --- FARI. Contorno e bombatura del vetro misurati sulla guida; l'interno e' ridisegnato guardando le foto della GT3 R da gara
# piu' recente: colonna di due moduli in mezzo, quattro blocchi di piccole lenti ai lati, bordo nero con otto viti.
FARO_NERO = materiale('gtn_faro_nero', (0.012, 0.012, 0.014), 0.85)
FARO_NERO.diffuse_color = (0.055, 0.055, 0.062, 1)
FARO_BORDO = materiale('gtn_faro_bordo', (0.008, 0.008, 0.009), 0.3)
FARO_BORDO.diffuse_color = (0.03, 0.03, 0.034, 1)
FARO_CROMO = materiale('gtn_faro_cromo', (0.82, 0.83, 0.85), 0.12, 1.0)
FARO_CROMO.diffuse_color = (0.78, 0.80, 0.83, 1)
FARO_CROMO.metallic = 0.45  # solo nella vista normale, altrimenti sembra nero
FARO_LENTE = materiale('gtn_faro_lente', (0.86, 0.93, 1.0), 0.08)
FARO_COPPA = materiale('gtn_faro_coppa', (0.03, 0.031, 0.034), 0.5)
FARO_COPPA.diffuse_color = (0.11, 0.112, 0.12, 1)
FARO_VITE = materiale('gtn_faro_vite', (0.35, 0.36, 0.38), 0.3, 1.0)
FARO_VETRO = materiale('gtn_faro_vetro', (0.95, 0.97, 1.0), 0.03)
FARO_VETRO.diffuse_color = (0.75, 0.82, 0.9, 0.09)  # trasparente anche nella vista normale
FARO_VETRO.surface_render_method = 'BLENDED'
_b = next(n for n in FARO_VETRO.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
_b.inputs['Alpha'].default_value = 0.12
MATERIALI_FARO = [FARO_NERO, FARO_CROMO, FARO_LENTE, FARO_VITE, FARO_COPPA]
NERO, CROMO, LENTE, VITE, COPPA = range(5)

FARO = [(.6821, -1.9474, .5313), (.7086, -1.9383, .5315), (.7345, -1.9234, .5348), (.7594, -1.9028, .5407), (.7825, -1.8772, .5498),
        (.8036, -1.8472, .5646), (.8220, -1.8139, .5824), (.8351, -1.7782, .6035), (.8422, -1.7410, .6294), (.8420, -1.7047, .6567),
        (.8355, -1.6710, .6824), (.8237, -1.6418, .7066), (.8075, -1.6186, .7271), (.7876, -1.6017, .7424), (.7641, -1.5910, .7541),
        (.7380, -1.5864, .7623), (.7107, -1.5876, .7666), (.6832, -1.5947, .7661), (.6562, -1.6080, .7607), (.6309, -1.6278, .7500),
        (.6078, -1.6544, .7346), (.5886, -1.6883, .7153), (.5743, -1.7257, .6941), (.5648, -1.7647, .6722), (.5593, -1.8041, .6488),
        (.5586, -1.8411, .6254), (.5635, -1.8733, .6042), (.5742, -1.9004, .5858), (.5897, -1.9218, .5709), (.6089, -1.9372, .5571),
        (.6315, -1.9466, .5443), (.6562, -1.9501, .5357)]
FARO_VITI = [(.622, -1.657, .736), (.650, -1.939, .552), (.775, -1.872, .563), (.825, -1.775, .616), (.820, -1.669, .695), (.750, -1.603, .753),
             (.581, -1.748, .686), (.573, -1.858, .620)]
# piano del faro (centro, direzione che esce) e bombatura: altezza sul piano, polinomio in (u / 0,14, w / 0,21)
FARO_C, FARO_N = np.array([.6977, -1.7691, .6447]), np.array([.1737, -.547, .8189])
FARO_N = FARO_N / np.linalg.norm(FARO_N)
FARO_U = np.array([1, 0, 0]) - FARO_N[0] * FARO_N
FARO_U = FARO_U / np.linalg.norm(FARO_U)
FARO_W = np.cross(FARO_N, FARO_U)
BOMBATURA = [.04863, -.00106, -.032, .00324, -.01312, .00025, .03005, -.00401, -.00342, -.0395, .00096, -.02076, .00222, .00292, -.01098]


def fai_fari(o):
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import delaunay_2d_cdt

    V5, F5 = FINE
    sup = BVHTree.FromPolygons(V5, F5)
    nn = Vector(FARO_N)

    def nel_piano(P):
        d = np.asarray(P, float) - FARO_C
        return np.stack([d @ FARO_U, d @ FARO_W, d @ FARO_N], -1)

    def spazio(a, b, h):
        return Vector(FARO_C + a * FARO_U + b * FARO_W + h * FARO_N)

    def pelle_prima(a, b):
        h = sup.ray_cast(spazio(a, b, .2), -nn)[0]
        return float((np.array(h) - FARO_C) @ FARO_N)

    def pelle(a, b):
        return pelle_prima(a, b) + float(incavo(np.array([[a, b]]))[0])

    def bomba(a, b):
        a, b = a / .14, b / .21
        return sum(k * a**i * b**j for k, (i, j) in zip(BOMBATURA, ((i, j) for i in range(5) for j in range(5 - i))))

    C = contorno([(*p, 0) for p in nel_piano(FARO)], True, .0055)
    if (C[:, 0] * np.roll(C[:, 1], -1) - np.roll(C[:, 0], -1) * C[:, 1]).sum() < 0:
        C = C[::-1]
    # attorno al faro la pelle si adagia sul contorno misurato (sotto rientra, sopra sale) e in 7,5 cm torna quella di prima
    LARGO = .075
    salto = C[:, 2] - np.array([pelle_prima(*p[:2]) for p in C])
    for _ in range(12):
        salto = (np.roll(salto, 1) + 2 * salto + np.roll(salto, -1)) / 4
    C = C[:, :2]

    def incavo(Q):  # quanto si sposta la pelle nei punti Q del piano
        A, B = C, np.roll(C, -1, 0)
        w = Q[:, None] - A[None]
        dd = B - A
        t = np.clip((w * dd).sum(2) / (dd * dd).sum(1), 0, 1)
        l = np.linalg.norm(w - t[..., None] * dd, axis=2)
        # media pesata dei tratti vicini: niente scatti passando da uno all'altro
        m = l.min(1)
        peso = np.exp(-((l - m[:, None]) / (.004 + .35 * m[:, None])) ** 2)
        s = ((salto + (np.roll(salto, -1) - salto) * t) * peso).sum(1) / peso.sum(1)
        m = np.where(dentro(Q, C), 0, m)
        return s * np.clip(1 - m / LARGO, 0, 1) ** 2

    N = len(C)
    tg = np.roll(C, -1, 0) - np.roll(C, 1, 0)
    fuori = np.stack([tg[:, 1], -tg[:, 0]], 1) / np.linalg.norm(tg, axis=1)[:, None]

    # 1) la sede nel parafango: foro col bordo arrotondato, 2,5 mm piu' largo del vetro
    LUCE, RAGGIO = .0025, .004
    foro = C + fuori * LUCE
    vecchia = o.data
    V = [v.co.copy() for v in vecchia.vertices]
    F = [(tuple(p.vertices), p.material_index) for p in vecchia.polygons]
    netti = {frozenset(e.vertices) for e in vecchia.edges if e.use_edge_sharp}
    L = nel_piano([tuple(v) for v in V])
    vicino = np.zeros(len(V), bool)
    cand = np.where((abs(L[:, 0]) < .24) & (abs(L[:, 1]) < .31) & (abs(L[:, 2]) < .12))[0]
    cand = np.array([k for k in cand if sup.find_nearest(V[k])[3] < .004])
    d = distanza(L[cand][:, :2], foro, True)
    vicino[cand] = dentro(L[cand][:, :2], foro) | (d < .016)
    for k, s in zip(cand, incavo(L[cand][:, :2])):
        V[k] = V[k] + nn * float(s)
    tolte = [any(vicino[k] for k in f) for f, _ in F]
    lati = {}
    for (f, _), t in zip(F, tolte):
        if t:
            for a, b in zip(f, f[1:] + f[:1]):
                lati[frozenset((a, b))] = lati.get(frozenset((a, b)), 0) + 1
    vicini = {}
    for e, k in lati.items():
        if k == 1:
            a, b = e
            vicini.setdefault(a, []).append(b)
            vicini.setdefault(b, []).append(a)
    assert all(len(x) == 2 for x in vicini.values())
    giro = [next(iter(vicini))]
    while len(giro) < len(vicini):
        dopo = [k for k in vicini[giro[-1]] if k not in giro[-2:]]
        if not dopo or dopo[0] == giro[0]:
            break
        giro.append(dopo[0])
    assert len(giro) == len(vicini), (len(giro), len(vicini))
    orlo = L[giro][:, :2]
    ANELLI = [(1 - math.sin(math.radians(g)), 1 - math.cos(math.radians(g))) for g in (90, 70, 50, 30, 14, 0)]
    punti2, q = [tuple(p) for p in orlo], len(orlo)
    spigoli = [(i, (i + 1) % q) for i in range(q)]
    for dd, _ in ANELLI:
        b = len(punti2)
        punti2.extend(map(tuple, foro + fuori * RAGGIO * dd))
        spigoli.extend((b + i, b + (i + 1) % N) for i in range(N))
    fissi = np.array(punti2)
    griglia = np.array([(-.2 + .010 * i + (.005 if j % 2 else 0), -.27 + .0087 * j) for j in range(63) for i in range(41)])
    griglia = griglia[dentro(griglia, orlo) & ~dentro(griglia, foro)]
    griglia = griglia[(np.linalg.norm(griglia[:, None] - fissi[None], axis=2).min(1) > .006) & (distanza(griglia, foro, True) > .008) & (distanza(griglia, orlo, True) > .0045)]
    punti2.extend(map(tuple, griglia))
    vv, _, ff, orig, _, _ = delaunay_2d_cdt([Vector(p) for p in punti2], spigoli, [], 0, 1e-6)
    Q = np.array([(v.x, v.y) for v in vv])
    cen = np.array([Q[list(f)].mean(0) for f in ff])
    ff = [f for f, si in zip(ff, dentro(cen, orlo) & ~dentro(cen, foro)) if si]
    dist = distanza(Q, foro, True)
    bm = bmesh.new()
    strato = {}

    def vert(k):
        if k not in strato:
            strato[k] = bm.verts.new(V[k])
        return strato[k]

    for (f, mat), t in zip(F, tolte):
        if not t:
            g = bm.faces.new([vert(k) for k in f])
            g.material_index, g.smooth = mat, True
    toppa = {}
    for f in ff:
        for n in f:
            if n not in toppa:
                b = [k for k in orig[n] if k < q]
                if b:
                    toppa[n] = vert(giro[b[0]])
                else:
                    r = max(RAGGIO - dist[n], 0)
                    toppa[n] = bm.verts.new(spazio(*Q[n], pelle(*Q[n]) - (RAGGIO - math.sqrt(max(RAGGIO**2 - r * r, 0)))))
        a, b, c = (toppa[n].co for n in f)
        g = bm.faces.new([toppa[n] for n in (f if (b - a).cross(c - a).dot(nn) > 0 else reversed(f))])
        g.smooth = True
    file = []
    PROF = .014  # quanto scende la sede
    altezza = np.array([pelle(*p) for p in C])
    for i, p in enumerate(foro):
        n = int(np.linalg.norm(Q - p, axis=1).argmin())
        su = toppa[n]
        assert np.linalg.norm(Q[n] - p) < 1e-5
        file.append([su] + [bm.verts.new(su.co - nn * t) for t in (.003, .007, PROF - RAGGIO)])
    for A, B in zip(file, file[1:] + file[:1]):
        for k in range(3):
            bm.faces.new((A[k], B[k], B[k + 1], A[k + 1])).smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table()
    if max(bm.faces, key=lambda f: f.calc_center_median().z).normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for k in netti:
        a, b = k
        if a in strato and b in strato:
            e = bm.edges.get((strato[a], strato[b]))
            if e:
                e.smooth = False
    nuova = bpy.data.meshes.new('carrozzeria')
    for m in vecchia.materials:
        nuova.materials.append(m)
    bm.to_mesh(nuova)
    bm.free()
    o.data = nuova
    bpy.data.meshes.remove(vecchia)

    # 2) il vetro: anelli dal bordo al centro. Al bordo sta a filo del parafango, poi prende la bombatura della guida
    scarto = altezza - .0005 - np.array([bomba(*p) for p in C])
    BANDA = .014  # bordo nero

    def rientro(d):  # contorno rientrato di d
        R = C - fuori * d
        for _ in range(int(d / .002)):
            R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
        return R

    def quota(i, p, t):  # t = 1 al bordo, 0 al centro
        return bomba(*p) + scarto[i] * t**2

    linea = rientro(BANDA)
    centro = linea.mean(0)
    GV, GF, GM = [], [], []

    def anello(P, H):
        GV.extend(spazio(p[0], p[1], h) for p, h in zip(P, H))

    # fianco nascosto nella sede, bordo tondo, fascia nera, vetro
    b0 = np.array([bomba(*p) for p in C]) + scarto
    anello(C - fuori * .0006, b0 - .013)
    anello(C - fuori * .0002, b0 - .004)
    for g in (15, 40, 65, 90):
        s, c = math.sin(math.radians(g)), math.cos(math.radians(g))
        P = C - fuori * .0025 * (1 - c)
        anello(P, [quota(i, p, 1 - np.linalg.norm(p - C[i]) / .12) - .0025 * (1 - s) for i, p in enumerate(P)])
    for dd in (.005, .008, .011, BANDA):
        P = C + (linea - C) * dd / BANDA
        anello(P, [quota(i, p, 1 - dd / .12) for i, p in enumerate(P)])
    for t in np.linspace(1, 0, 15)[1:-1]:
        P = centro + (linea - centro) * t
        anello(P, [quota(i, p, (1 - BANDA / .12) * t) for i, p in enumerate(P)])
    righe = len(GV) // N
    for r in range(righe - 1):
        for i in range(N):
            j = (i + 1) % N
            GF.append((r * N + i, r * N + j, (r + 1) * N + j, (r + 1) * N + i))
            GM.append(0 if r < 9 else 1)
    GV.append(spazio(*centro, bomba(*centro)))
    for i in range(N):
        GF.append(((righe - 1) * N + i, (righe - 1) * N + (i + 1) % N, len(GV) - 1))
        GM.append(1)

    def oggetto(nome, V, F, M, materiali, angolo=None):
        me = bpy.data.meshes.new(nome)
        me.from_pydata(V, [], F)
        for m in materiali:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', M)
        me.polygons.foreach_set('use_smooth', [True] * len(F))
        me.update()
        if angolo:
            me.set_sharp_from_angle(angle=math.radians(angolo))
        ob = bpy.data.objects.new('gtn_' + nome, me)
        raccolta.objects.link(ob)
        m = ob.modifiers.new('specchio', 'MIRROR')
        m.use_mirror_merge = False
        return ob

    oggetto('fari_vetro', GV, GF, GM, [FARO_BORDO, FARO_VETRO])
    vetro = BVHTree.FromPolygons(GV, GF)

    # 3) l'interno
    IV, IF, IM = [], [], []

    def tira(anelli, mat, verso=1, tappo=False, chiuso=True):
        # superficie che passa per anelli con lo stesso numero di punti (antiorari visti da davanti); mat: uno o uno per fascia
        b, n = len(IV), len(anelli[0])
        for a in anelli:
            IV.extend(Vector(p) for p in a)
        for r in range(len(anelli) - 1):
            for i in range(n if chiuso else n - 1):
                j = (i + 1) % n
                f = (b + r * n + i, b + r * n + j, b + (r + 1) * n + j, b + (r + 1) * n + i)
                IF.append(f if verso > 0 else f[::-1])
                IM.append(mat if isinstance(mat, int) else mat[r])
        if tappo:
            f = tuple(b + (len(anelli) - 1) * n + i for i in range(n))
            IF.append(f if verso > 0 else f[::-1])
            IM.append(mat if isinstance(mat, int) else mat[-1])

    # coppa: parte dal fianco del vetro, va dritta indietro e si chiude con un fondo. Tutto sotto la pelle
    def fondo_y(z):
        return -1.69 + (z - .53) * .30

    R0 = [spazio(*p, h - .0125) for p, h in zip(C + fuori * (LUCE + .0005), b0)]
    R1 = [spazio(*p, h - .0135) for p, h in zip(rientro(.005), b0)]
    mezzo = sum(R1, Vector()) / N
    coppa = [R0, R1]
    limite_c = rientro(.0045)
    for t, k in ((.05, .987), (.16, .978), (.165, .957), (.19, .955), (.40, .953), (.65, .951), (.93, .95), (1, .93)):  # con un gradino tutto attorno
        a = []
        for p in R1:
            x, z = mezzo.x + (p.x - mezzo.x) * k, mezzo.z + (p.z - mezzo.z) * k
            p = Vector((x, p.y + (max(fondo_y(z), p.y + .005) - p.y) * t, z))
            a_, b_, h_ = nel_piano(tuple(p))
            for q_ in range(3):  # mai oltre il contorno del vetro
                i = int(np.linalg.norm(limite_c - (a_, b_), axis=1).argmin())
                oltre = float(((a_, b_) - limite_c[i]) @ fuori[i])
                if oltre > 0:
                    a_, b_ = a_ - fuori[i][0] * oltre, b_ - fuori[i][1] * oltre
            a.append(spazio(a_, b_, h_))
        if t > .5:  # fondo senza angoli
            for _ in range(60):
                a = [(a[i - 1] + a[i] * 2 + a[(i + 1) % N]) / 4 for i in range(N)]
        coppa.append(a)
    tira(coppa, [NERO, NERO, NERO, COPPA, COPPA, NERO, NERO, NERO, NERO], tappo=True)

    def rett(x0, x1, z0, z1, y, n=6):  # contorno di un rettangolo, n punti per lato
        s = [k / n for k in range(n)]
        return ([(x0 + (x1 - x0) * t, y, z0) for t in s] + [(x1, y, z0 + (z1 - z0) * t) for t in s]
                + [(x1 + (x0 - x1) * t, y, z1) for t in s] + [(x0, y, z1 + (z0 - z1) * t) for t in s])

    def tondo(x0, x1, z0, z1, y, forma, n=6):  # stesso giro di punti, ma arrotondato: 1 = ovale, 0 = quasi rettangolo
        cx, cz, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        ris = []
        for (px, _, pz) in rett(-1, 1, -1, 1, 0, n):
            l = math.hypot(px, pz)
            k = 1 / l * forma + (1 - forma) * min(1, 1.24 / l)
            ris.append((cx + a * px * k, y, cz + b * pz * k))
        return ris

    def scatola(x0, x1, z0, z1, y, dietro, mat=NERO):  # fianchi di un modulo, bordo davanti smussato
        s = .0012
        tira([rett(x0 + s, x1 - s, z0 + s, z1 - s, y), rett(x0, x1, z0, z1, y + s),
              [(p[0], fondo_y(p[2]) + .001 if dietro is None else dietro, p[2]) for p in rett(x0, x1, z0, z1, 0)]], mat, -1)

    def cella(x0, x1, z0, z1, y):  # una lente LED: cornice cromata, lente bombata chiara e in mezzo il puntino scuro
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        m = .0008
        tira([rett(x0, x1, z0, z1, y), tondo(x0 + m, x1 - m, z0 + m, z1 - m, y, .3), tondo(x0 + m * 1.6, x1 - m * 1.6, z0 + m * 1.6, z1 - m * 1.6, y + .0035, .3)], CROMO)
        a, b = (x1 - x0) / 2 - m * 1.6, (z1 - z0) / 2 - m * 1.6
        L = [tondo(cx - a * k, cx + a * k, cz - b * k, cz + b * k, y + p, f) for k, p, f in
             ((1, .0035, .3), (.92, .0016, .35), (.76, .0004, .5), (.60, .0004, .7), (.46, .0010, .9), (.38, .0055, 1), (.18, .0062, 1))]
        tira(L, [LENTE] * 4 + [CROMO, NERO], tappo=True)
    def sfaccettato(x0, x1, z0, z1, y):  # riflettore a quattro facce, col LED in fondo
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        m = .0012
        l = .0028
        A = [rett(x0, x1, z0, z1, y), rett(x0 + m, x1 - m, z0 + m, z1 - m, y), rett(cx - l * 1.7, cx + l * 1.7, cz - l * 1.7, cz + l * 1.7, y + .011),
             rett(cx - l, cx + l, cz - l, cz + l, y + .013)]
        tira(A, CROMO)
        tira([rett(cx - l, cx + l, cz - l, cz + l, y + .013)], LENTE, tappo=True)

    def conca(x0, x1, z0, z1, y):  # finestra scura con dentro una parabola e il suo LED
        cx, cz, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        m = .0010
        A = [rett(x0, x1, z0, z1, y), tondo(x0 + m, x1 - m, z0 + m, z1 - m, y, .55)]
        for k, p in ((.985, .002), (.90, .0085), (.74, .0155), (.52, .021), (.28, .024)):
            A.append(tondo(cx - a * k, cx + a * k, cz - b * k, cz + b * k, y + p, .55 + .45 * (1 - k)))
        tira(A, [NERO, NERO, CROMO, CROMO, CROMO, CROMO])
        tira([tondo(cx - a * .28, cx + a * .28, cz - b * .28, cz + b * .28, y + .024 - q, 1) for q in (0,)], LENTE, tappo=True)

    def alette(x0, x1, z, y):  # alette di raffreddamento sopra il modulo
        for k in range(6):
            p = y + .009 + .0068 * k
            if p + .0022 > fondo_y(z) - .003:
                break
            tira([rett(x0 + .004, x1 - .004, z - .0005, z + .0014, p), rett(x0 + .004, x1 - .004, z - .0005, z + .0014, p + .0022)], COPPA, -1)
            tira([rett(x0 + .004, x1 - .004, z - .0005, z + .0014, p)], COPPA, tappo=True)

    def davanti(x0, x1, z0, z1):  # il punto piu' avanzato possibile: dietro al vetro in ogni punto del modulo
        ys = []
        for x in np.linspace(x0, x1, 9):
            for z in np.linspace(z0, z1, 9):
                h = vetro.ray_cast(Vector((x, -4, z)), Vector((0, 1, 0)))[0]
                assert h is not None, (x, z)
                ys.append(h.y)
        return max(ys)

    X0 = .700
    ARIA = .010  # distanza minima dal vetro
    LARGO_C, LATI, STACCO = .032, (.052, .049), .0035  # la fila in basso e' piu' stretta perche' il faro li' si chiude
    righe_z = [(.6495, .7155), (.5815, .6475)]  # moduli in alto e in basso
    fronti = [davanti(X0 - LARGO_C - STACCO - l, X0 + LARGO_C + STACCO + l, a, b) + ARIA for (a, b), l in zip(righe_z, LATI)]
    fronti[1] = max(fronti[1], fronti[0] - .040)
    for (z0, z1), y, LARGO_L in zip(righe_z, fronti, LATI):
        dietro = None  # fino al fondo
        # colonna centrale: due parabole scure sopra, tre riflettori sfaccettati sotto
        x0, x1 = X0 - LARGO_C, X0 + LARGO_C
        scatola(x0, x1, z0, z1, y, dietro)
        alette(x0, x1, z1, y)
        g, t = .0012, .026
        tira([rett(x0 + g, x1 - g, z0 + g, z1 - g, y), rett(x0 + .002, x1 - .002, z0 + .002, z1 - .002, y)], NERO)
        zm = z0 + .002 + t
        for k in range(3):
            a = x0 + .002 + (x1 - x0 - .004) * k / 3
            sfaccettato(a, a + (x1 - x0 - .004) / 3, z0 + .002, zm, y)
        for k in range(2):
            a = x0 + .002 + (x1 - x0 - .004) * k / 2
            conca(a, a + (x1 - x0 - .004) / 2, zm, z1 - .002, y)
        scatola(x0 + .001, x1 - .001, z1 - .0014, z1 + .0008, y - .0022, y + .004, CROMO)  # filetto sopra
        tira([rett(x0 + .0022, x1 - .0022, z1 - .0002, z1 - .0004, y - .0022)], CROMO, tappo=True)
        # blocchi ai lati
        for lato in (-1, 1):
            a = X0 + lato * (LARGO_C + STACCO)
            b = a + lato * LARGO_L
            x0, x1 = min(a, b), max(a, b)
            scatola(x0, x1, z0, z1, y, dietro)
            alette(x0, x1, z1, y)
            tira([rett(x0 + g, x1 - g, z0 + g, z1 - g, y), rett(x0 + .002, x1 - .002, z0 + .0035, z1 - .002, y)], NERO)
            zm = z0 + .0035 + .040
            for i in range(4):
                for j in range(2):
                    p = x0 + .002 + (x1 - x0 - .004) * i / 4
                    r = z0 + .0035 + .020 * j
                    cella(p, p + (x1 - x0 - .004) / 4, r, r + .020, y)
            # sopra le lenti: testata nera inclinata con la finestrella quadrata
            q0, q1, c = zm, z1 - .002, X0 + lato * (LARGO_C + STACCO + LARGO_L * .56)
            l, zc = .0056, (q0 + q1) / 2
            tira([rett(x0 + .002, x1 - .002, q0, q1, y), rett(x0 + .0035, x1 - .0035, q0 + .0015, q1 - .0015, y + .003),
                  rett(c - l - .0016, c + l + .0016, zc - l - .0016, zc + l + .0016, y + .003)], NERO)
            tira([rett(c - l - .0016, c + l + .0016, zc - l - .0016, zc + l + .0016, y + .003), rett(c - l - .0012, c + l + .0012, zc - l - .0012, zc + l + .0012, y + .0018),
                  rett(c - l, c + l, zc - l, zc + l, y + .0018)], CROMO)
            tira([rett(c - l, c + l, zc - l, zc + l, y + .0018), rett(c - l, c + l, zc - l, zc + l, y + .012)], NERO, tappo=True)
            scatola(x0 + .001, x1 - .001, z0 - .0004, z0 + .0022, y - .0025, y + .004, CROMO)  # labbro sotto le lenti
            tira([rett(x0 + .0022, x1 - .0022, z0 + .0008, z0 + .0010, y - .0025)], CROMO, tappo=True)
    oggetto('fari_interno', IV, IF, IM, MATERIALI_FARO, 32)

    # 4) le viti sul bordo nero: testa bassa, con l'esagono incavato
    IV, IF, IM = [], [], []
    pv = nel_piano(FARO_VITI)[:, :2]
    for p in pv:
        i = int(np.linalg.norm(C - p, axis=1).argmin())
        c = C[i] - fuori[i] * .0082
        h0 = quota(i, c, 1 - .0082 / .12)
        e = .002
        no = Vector((-(quota(i, c + (e, 0), 1 - .0082 / .12) - h0) / e, -(quota(i, c + (0, e), 1 - .0082 / .12) - h0) / e, 1))
        no = (no.x * Vector(FARO_U) + no.y * Vector(FARO_W) + no.z * nn).normalized()
        ax = no.orthogonal().normalized()
        ay = no.cross(ax)
        P0 = spazio(*c, h0)
        def giro_(r, h, esa=False):
            ris = []
            for k in range(24):
                a = 2 * math.pi * k / 24
                rr = r * (math.cos(math.pi / 6) / math.cos((a % (math.pi / 3)) - math.pi / 6) if esa else 1)
                ris.append(P0 + ax * rr * math.cos(a) + ay * rr * math.sin(a) + no * h)
            return ris
        tira([giro_(.0042, -.0015), giro_(.0042, .0008), giro_(.0036, .0014), giro_(.0024, .0014, True), giro_(.0024, -.0004, True)], [VITE] * 3 + [NERO], tappo=True)
    oggetto('fari_viti', IV, IF, IM, MATERIALI_FARO, 32)
    return {'fronti_y': [round(f, 4) for f in fronti], 'punti_contorno': N,
            'triangoli': {n: 2 * sum(len(p.vertices) - 2 for p in bpy.data.objects['gtn_' + n].data.polygons) for n in ('fari_vetro', 'fari_interno', 'fari_viti', 'carrozzeria')}}


FARI = fai_fari(o)


# --- PASSARUOTA: labbro verniciato di 5 cm, poi un guscio nero che segue l'arco e una parete piatta dentro.
# Davanti, dietro la ruota, c'e' il pannello curvo che va dalla parete alla portiera (x, y visto da sopra), misurato sulla guida.
PASSARUOTA = materiale('gtn_passaruota', (0.018, 0.018, 0.02), 0.85)
PASSARUOTA.diffuse_color = (0.085, 0.085, 0.092, 1)
PANNELLO = [(.564, -.920), (.60, -.916), (.65, -.890), (.70, -.864), (.75, -.835), (.80, -.801), (.82, -.781), (.84, -.756), (.862, -.734)]
PARETE = {ASSE_A: .564, ASSE_P: .635}
LABBRO, SCALINO = .050, .008


def fai_passaruota(o):
    from mathutils.geometry import delaunay_2d_cdt

    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    liberi = [e for e in bm.edges if e.is_boundary and not all(abs(v.co.x) < 1e-5 for v in e.verts)]
    vicini = {}
    for e in liberi:
        a, b = e.verts
        vicini.setdefault(a, []).append(b)
        vicini.setdefault(b, []).append(a)

    def angolo(k):
        return min(vicini, key=lambda v: (v.co - punti[k]).length)

    def percorso(inizio, fine):  # lungo il bordo da un angolo all'altro, passando per l'arco
        for primo in vicini[inizio]:
            giro = [inizio, primo]
            while giro[-1] is not fine:
                dopo = [v for v in vicini[giro[-1]] if v is not giro[-2]]
                if len(dopo) != 1 or len(giro) > 400:
                    break
                giro.append(dopo[0])
            if giro[-1] is fine and max(v.co.z for v in giro) > .68:
                return giro
        raise RuntimeError('bordo del passaruota non trovato')

    GV, GF, GM = [], [], []

    def rete(righe, mat, salta=None):
        b, n = len(GV), len(righe[0])
        for r in righe:
            GV.extend(r)
        for i in range(len(righe) - 1):
            for j in range(n - 1):
                if salta and salta(i, j):
                    continue
                f = (b + i * n + j, b + i * n + j + 1, b + (i + 1) * n + j + 1, b + (i + 1) * n + j)
                GF.append(f)
                GM.append(mat(i, j) if callable(mat) else mat)

    esito_ = {}
    for asse, chiave0, chiave1 in ((ASSE_A, ('l', 6, 4), ('l', 6, 12)), (ASSE_P, ('l', 6, 19), ('l', 6, 25))):
        giro = percorso(angolo(chiave0), angolo(chiave1))
        davanti = asse == ASSE_A
        if davanti:
            punta, spigolo = angolo(('l', 4, 10)), angolo(('l', 4, 12))
            i1, i2 = giro.index(punta), giro.index(spigolo)
        else:
            i1 = i2 = len(giro) - 1
        arco_, sotto, giu = giro[: i1 + 1], [v.co.copy() for v in giro[i1: i2 + 1]], [v.co.copy() for v in giro[i2:]]
        xw = PARETE[asse]
        # labbro, nella carrozzeria
        dentro_ = [bm.verts.new(v.co - Vector((LABBRO, 0, 0))) for v in arco_]
        for a, b, c, d in zip(arco_, arco_[1:], dentro_[1:], dentro_):
            f = bm.faces.new((a, b, c, d))
            f.normal_update()
            if f.normal.dot(Vector((0, asse, .30)) - Vector((0, f.calc_center_median().y, f.calc_center_median().z))) < 0:
                f.normal_flip()
            f.smooth = True
            bm.edges.get((a, b)).smooth = False
        # guscio: una riga per ogni punto dell'arco, dal labbro verso la parete
        TONDO = .014  # raccordo con la parete
        comune = [.862 + (xw + TONDO - .862) * k / 16 for k in range(17)]
        fuori_ = 6 if davanti else 0

        def ypan(x):
            return curva(PANNELLO, x)

        righe = []
        for quale, v in enumerate(dentro_):
            p = v.co
            sfuma = gradino(min(quale, 99 if davanti else len(dentro_) - 1 - quale) / 8)  # in basso torna a filo
            if davanti:
                xs = [p.x + (.862 - p.x) * k / fuori_ for k in range(fuori_)] + comune
            else:
                xs = [p.x + (xw + TONDO - p.x) * k / 20 for k in range(21)]
            riga = [p.copy()]
            # dietro al labbro il guscio si allarga di 8 mm: piu' aria attorno alla gomma, da fuori non si vede
            raggio = Vector((0, p.y - asse, max(p.z - Z_ARCO, 0))).normalized() * SCALINO * sfuma
            xs[1] = p.x
            for x in xs[1:]:
                y, z = p.y + raggio.y, p.z + raggio.z
                if davanti and y > -1.05:
                    q = ypan(min(x, .862))
                    h = max(.012 - abs(y - q), 0) / .012  # incontro dolce tra arco e pannello
                    y = min(y, q) - h * h * .003 if x <= .862 else y
                riga.append(Vector((x, y, z)))
            righe.append(riga)
        if davanti:
            # sotto il paraurti, all'interno dello splitter, il guscio scende ancora
            z0, y0 = righe[0][0].z, righe[0][0].y
            giu_ = []
            for k in range(1, 6):
                z = z0 + (.088 - z0) * k / 5
                giu_.append([Vector((x.x, y0 + .010 * k / 5, z)) for x in righe[0]])
            n_giu = len(giu_)
            tutte = giu_[::-1] + righe
            rete(tutte, 1, salta=lambda i, j: i < n_giu and j < 3)
            # chiusura sotto la punta del parafango
            zp = lambda x: curva(sorted((p.x, p.z) for p in sotto), x)
            yp = lambda x: curva(sorted((p.x, p.y) for p in sotto), x)
            ultima = righe[-1]
            primo = giu[0]
            basse = []
            for p in giu:  # pannello, dal filo della portiera alla parete
                xs = [p.x + (xw + TONDO - p.x) * k / 16 for k in range(17)]
                basse.append([Vector((x, ypan(x + (primo.x - p.x) * (x - xw) / (p.x - xw)) + (p.y - primo.y) * ((x - xw) / (p.x - xw)) ** 2, p.z)) for x in xs])
            cap = [Vector((p.x, yp(p.x), zp(p.x))) for p in ultima[:fuori_]] + basse[0]
            rete([ultima, cap], lambda i, j: 0 if j < fuori_ else 1)
            lato = [p for p in sotto if p.x > ultima[0].x + 1e-4]
            b = len(GV)
            GV.extend([ultima[0].copy()] + lato + [cap[0].copy()])
            for k in range(1, len(lato) + 1):
                GF.append((b, b + k, b + k + 1))
                GM.append(0)
            rete(basse, 1)
            profilo = [r[-1] for r in tutte] + [r[-1] for r in basse]
        else:
            rete(righe, 1)
            profilo = [r[-1] for r in righe]
        # raccordo tondo e parete
        P = [np.array((p.y, p.z)) for p in profilo]
        pulito = [P[0]]
        for p in P[1:]:
            if np.linalg.norm(p - pulito[-1]) > .0015:
                pulito.append(p)
        P = np.array(pulito)
        tg = np.gradient(P, axis=0)
        for _ in range(3):
            tg[1:-1] = (tg[:-2] + 2 * tg[1:-1] + tg[2:]) / 4
        no = np.stack([tg[:, 1], -tg[:, 0]], 1) / np.linalg.norm(tg, axis=1)[:, None]
        if ((np.array((asse, .3)) - P) * no).sum() < 0:
            no = -no
        no[0], no[-1] = (np.sign(no[0][0]), 0), (np.sign(no[-1][0]), 0)
        anelli = []
        for g in (0, 22.5, 45, 67.5, 90):
            s, c = math.sin(math.radians(g)), math.cos(math.radians(g))
            Q = P + no * TONDO * (1 - c)
            anelli.append([Vector((xw + TONDO * (1 - s), q[0], q[1])) for q in Q])
        rete([list(r) for r in zip(*anelli)], 1)
        Q = np.array([(p.y, p.z) for p in anelli[-1]])
        vv, _, ff, *_ = delaunay_2d_cdt([Vector(q) for q in Q], [(i, (i + 1) % len(Q)) for i in range(len(Q))], [], 0, 1e-7)
        V2 = np.array([(v.x, v.y) for v in vv])
        cen = np.array([V2[list(f)].mean(0) for f in ff])
        b = len(GV)
        GV.extend(Vector((xw, *q)) for q in V2)
        for f, si in zip(ff, dentro(cen, Q)):
            if si:
                GF.append(tuple(b + k for k in f))
                GM.append(1)
        esito_['davanti' if davanti else 'dietro'] = len(giro)
    bm.to_mesh(o.data)
    bm.free()

    me = bpy.data.meshes.new('passaruota')
    me.from_pydata(GV, [], GF)
    me.materials.append(VERNICE)
    me.materials.append(PASSARUOTA)
    me.polygons.foreach_set('material_index', GM)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # il verso buono e' quello della parete, che guarda in fuori
    visti = set()
    for f0 in bm.faces:
        if f0 in visti:
            continue
        pila, pezzo = [f0], []
        visti.add(f0)
        while pila:
            f = pila.pop()
            pezzo.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in visti:
                        visti.add(g)
                        pila.append(g)
        if sum(f.normal.x * f.calc_area() for f in pezzo) < 0:
            bmesh.ops.reverse_faces(bm, faces=pezzo)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2 and (e.calc_face_angle(0) > math.radians(38) or e.link_faces[0].material_index != e.link_faces[1].material_index):
            e.smooth = False
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('gtn_passaruota', me)
    raccolta.objects.link(ob)
    m = ob.modifiers.new('specchio', 'MIRROR')
    m.use_mirror_merge = False
    esito_['triangoli'] = 2 * sum(len(p.vertices) - 2 for p in me.polygons)
    return esito_


VANI = fai_passaruota(o)


# --- RUOTE: gomma, cerchio a cinque razze doppie, dado centrale e disco in un pezzo che gira; la pinza e' a parte e sta ferma.
# Misure prese dalla guida attorno all'asse: r = distanza dal mozzo, x = verso fuori. L'origine di ogni ruota e' nel suo centro.
GOMMA = materiale('gtn_gomma', (0.022, 0.022, 0.024), 0.85)
CERCHIO = materiale('gtn_cerchio', (0.10, 0.10, 0.11), 0.3, 0.7)
DADO = materiale('gtn_dado', (0.55, 0.02, 0.02), 0.3, 0.6)
ACCIAIO = materiale('gtn_acciaio', (0.42, 0.42, 0.43), 0.32, 0.9)
CAMPANA = materiale('gtn_campana', (0.035, 0.035, 0.038), 0.45, 0.5)
PINZA = materiale('gtn_pinza', (0.36, 0.365, 0.335), 0.36, 0.55)  # alluminio anodizzato, grigio titanio
SCUDO = materiale('gtn_pinza_scudo', (0.07, 0.073, 0.07), 0.42, 0.3)
PASTIGLIA = materiale('gtn_pastiglia', (0.05, 0.05, 0.05), 0.95)
PIASTRINA = materiale('gtn_piastrina', (0.03, 0.035, 0.14), 0.4, 0.5)
SPURGO = materiale('gtn_spurgo', (0.03, 0.12, 0.45), 0.3, 0.5)
# freni come quelli delle GT3 da gara di oggi: (raggio del disco, spessore, lunghezza della pinza)
FRENO_A, FRENO_P = (.1950, .0357, 1.0), (.1850, .0321, .86)
XD = .856  # mezzeria del disco
XC, RAGGIO_R = .828, .353  # centro della gomma davanti e raggio
RIENTRO_P = .0065  # le ruote dietro stanno un filo piu' in dentro
FASE = 15.4  # come sono girate le razze nella guida
PINZA_A, PINZA_P = 127, -136  # gradi dall'alto: davanti sta dietro al disco, dietro sta davanti

FACCIA = [(.034, .9050), (.040, .9110), (.046, .9170), (.052, .9230), (.058, .9282), (.066, .9354), (.074, .9423), (.082, .9487), (.090, .9545),
          (.098, .9600), (.106, .9652), (.114, .9700), (.122, .9730), (.130, .9751), (.146, .9786), (.162, .9808), (.178, .9823), (.194, .9833),
          (.210, .9839), (.226, .9851), (.237, .9861)]
RETRO = [(.034, .8930), (.062, .8950), (.080, .9050), (.090, .9130), (.100, .9220), (.120, .9370), (.150, .9500), (.180, .9560), (.210, .9585), (.237, .9570)]
# fori tra le razze: (distanza dal mozzo in mm, mezza apertura in gradi); davanti e in fondo, dove il foro si stringe
FORO_U = [(62.6, 0), (62.9, 6), (63.8, 13), (66, 18.5), (70, 22.4), (74, 23.96), (78, 24.7), (86, 25.3), (94, 25.37), (102, 25.27), (110, 25.1), (118, 24.7),
          (126, 24.0), (138, 22.96), (154, 21.6), (170, 20.4), (186, 19.35), (202, 18.4), (218, 17.45), (225, 16.9), (229, 16), (231.4, 14), (232.2, 10), (232.4, 5)]
FONDO_U = [(71.8, 0), (72.4, 5), (74, 9.5), (76, 13.65), (80, 18.1), (86, 21.4), (92, 22.76), (98, 23.2), (106, 23), (114, 22.56), (126, 21.8), (142, 20.6),
           (160, 19.3), (178, 18.2), (196, 17.36), (214, 16.67), (222, 16.2), (227, 15.6), (229.4, 14), (230.4, 10), (230.6, 5)]
FORO_V = [(117.6, 0), (118.6, 1.6), (122, 3.8), (126, 5.36), (130, 6.5), (138, 8.35), (146, 9.8), (154, 11), (170, 13.1), (186, 14.7), (202, 15.9), (214, 16.5),
          (222, 16.4), (228, 15.6), (231, 13.6), (232.2, 10), (232.4, 5)]
FONDO_V = [(121.8, 0), (124, 3.3), (126, 4.5), (130, 6.05), (136, 7.65), (148, 9.95), (160, 11.67), (178, 13.72), (196, 15.3), (208, 16.2), (218, 16.3),
           (225, 15.7), (229, 14), (230.4, 10), (230.6, 5)]
SCAVO = [(.062, .0040), (.080, .0052), (.100, .0045), (.130, .0030), (.170, .0026), (.190, .0018), (.205, .0006), (.213, 0)]  # fianchi scavati, solo nei fori grandi
SPALLA = [(.1580, .2535), (.1590, .2580), (.1612, .2660), (.1627, .2770), (.1625, .2860), (.1610, .2945), (.1595, .3010), (.1568, .3090), (.1532, .3170),
          (.1490, .3250), (.1440, .3320), (.1375, .3388), (.1270, .3440), (.1100, .3478), (.0840, .3510), (.0450, .3525), (0, .3530)]


def polare(r, gradi):
    a = math.radians(gradi)
    return r * math.sin(a), r * math.cos(a)


class Pezzo:
    def __init__(self):
        self.V, self.F, self.M = [], [], []

    def punti(self, P):
        b = len(self.V)
        self.V.extend(tuple(float(c) for c in p) for p in P)
        return list(range(b, b + len(P)))

    def fascia(self, A, B, mat, chiuso=True):
        n = len(A)
        for i in range(n if chiuso else n - 1):
            j = (i + 1) % n
            f = tuple(dict.fromkeys((A[i], A[j], B[j], B[i])))  # in punta due angoli coincidono: resta un triangolo
            if len(f) > 2:
                self.F.append(f)
                self.M.append(mat)

    def tornio(self, profilo, n, mat, chiuso=True, primo=None, ultimo=None):  # profilo (x, r) girato attorno all'asse
        anelli = [primo] if primo else []
        for x, r in profilo:
            if r < 1e-6:
                anelli.append(self.punti([(x, 0, 0)]) * n)
            else:
                anelli.append(self.punti([(x, *polare(r, 360 * k / n)) for k in range(n)]))
        if ultimo:
            anelli.append(ultimo)
        for A, B in zip(anelli, anelli[1:] + (anelli[:1] if chiuso else [])):
            self.fascia(A, B, mat)

    def lastra(self, fuori, fori, fx, mat, passo):  # superficie x = fx(r) tra un contorno e i suoi fori
        from mathutils.geometry import delaunay_2d_cdt

        giri = [fuori] + fori
        ids, spigoli = [], []
        for g in giri:
            b = len(ids)
            ids += g
            spigoli += [(b + k, b + (k + 1) % len(g)) for k in range(len(g))]
        piano = [np.array([self.V[k][1:] for k in g]) for g in giri]
        Q = np.concatenate(piano)
        if passo:
            m, M = Q.min(0), Q.max(0)
            G = np.array([(m[0] + passo * (i + .5 * (j % 2)), m[1] + passo * .866 * j) for j in range(int((M[1] - m[1]) / passo / .866) + 2) for i in range(int((M[0] - m[0]) / passo) + 2)])
            G = G[dentro(G, piano[0])]
            for f in piano[1:]:
                G = G[~dentro(G, f)]
            for f in piano:
                G = G[distanza(G, f, True) > passo * .55]
            ids = ids + self.punti([(fx(math.hypot(*q)), *q) for q in G])
            Q = np.concatenate([Q, G])
        vv, _, ff, ov, *_ = delaunay_2d_cdt([Vector(q) for q in Q], spigoli, [], 0, 1e-8)
        cen = np.array([np.mean([vv[k] for k in f], 0) for f in ff])
        ok = dentro(cen, piano[0])
        for f in piano[1:]:
            ok &= ~dentro(cen, f)
        for f, si in zip(ff, ok):
            if si:
                self.F.append(tuple(ids[ov[k][0]] for k in f))
                self.M.append(mat)

    def mesh(self, nome, materiali, specchia=False, angolo=32):
        me = bpy.data.meshes.new(nome)
        me.from_pydata([(-x, y, z) if specchia else (x, y, z) for x, y, z in self.V], [], self.F)
        for m in materiali:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.M)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angolo):
                e.smooth = False
        bm.to_mesh(me)
        bm.free()
        me.validate()
        if angolo < 32:  # riflessi puliti sui pezzi scavati: contano di piu' le facce grandi, senza passare gli spigoli
            bm = bmesh.new()
            bm.from_mesh(me)
            norme = [None] * len(me.loops)
            for v in bm.verts:
                resta = set(v.link_faces)
                while resta:
                    pila = [resta.pop()]
                    gruppo = []
                    while pila:
                        f = pila.pop()
                        gruppo.append(f)
                        for e in f.edges:
                            if v in e.verts and e.smooth:
                                for g in e.link_faces:
                                    if g in resta:
                                        resta.remove(g)
                                        pila.append(g)
                    m = sum((f.normal * f.calc_area() for f in gruppo), Vector())
                    m = m.normalized() if m.length > 1e-14 else Vector((0, 0, 1))
                    for f in gruppo:
                        norme[next(k for k, x in zip(me.polygons[f.index].loop_indices, f.verts) if x is v)] = tuple(m)
            bm.free()
            me.normals_split_custom_set(norme)
        return me


def ruota(freno):
    p = Pezzo()
    G, C, D, A, K = range(5)  # gomma, cerchio, dado, acciaio, campana
    dx = lambda x: x - XC
    faccia, retro = (lambda r: dx(curva(FACCIA, r))), (lambda r: dx(curva(RETRO, r)))

    # gomma, con due filetti sottili sul fianco
    lato = contorno([(*q, 0) for q in SPALLA], False, .009)[:, :2].tolist()
    for rc in (.2675, .2990):
        lato = [q for q in lato if abs(q[1] - rc) > .0022 or q[0] < .14]
        su = [(np.interp(rc + d, [q[1] for q in SPALLA], [q[0] for q in SPALLA]) + h, rc + d) for d, h in ((-.0014, 0), (-.0006, .0008), (.0006, .0008), (.0014, 0))]
        k = next(i for i, q in enumerate(lato) if q[1] > rc)
        lato[k:k] = su
    profilo = lato[:-1] + [(-x, r) for x, r in lato[::-1]]
    p.tornio(profilo, 144, G)

    # cerchio: faccia e retro con dieci fori, fianchi delle razze, canale
    N, R1 = 160, .2365
    fuori_a = p.punti([(faccia(R1), *polare(R1, 360 * k / N)) for k in range(N)])
    fuori_r = p.punti([(retro(R1), *polare(R1, 360 * k / N)) for k in range(N)])
    mozzo_a = p.punti([(faccia(.0345), *polare(.0345, 6 * k)) for k in range(60)])
    mozzo_r = p.punti([(retro(.0345), *polare(.0345, 6 * k)) for k in range(60)])
    p.fascia(mozzo_a, mozzo_r, C)
    fori_a, fori_r = [], []
    for davanti, dietro, grande in ((FORO_U, FONDO_U, True), (FORO_V, FONDO_V, False)):
        giro = lambda T: [(*polare(r / 1000, g), 0) for r, g in T] + [(*polare(r / 1000, -g), 0) for r, g in T[:0:-1]]
        P = contorno(giro(davanti), True, .0042)[:, :2]
        B = contorno(giro(dietro), True, .001)[:, :2]
        tg = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        no = np.stack([tg[:, 1], -tg[:, 0]], 1) / np.linalg.norm(tg, axis=1)[:, None]
        if not dentro(P[:1] + no[:1] * .003, P)[0]:
            no = -no  # verso l'interno del foro
        stringe = distanza(P, B, True)
        for _ in range(6):
            stringe = (np.roll(stringe, 1) + 2 * stringe + np.roll(stringe, -1)) / 4
        rp = np.linalg.norm(P, axis=1)
        scavo = np.array([curva(SCAVO, r) if grande else 0 for r in rp])
        fx, bx = np.array([faccia(r) for r in rp]), np.array([retro(r) for r in rp])
        SM, SR = .0012, .0035 if grande else .0018  # smusso davanti e dietro
        righe = []  # (spostamento verso il foro, x)
        for g in (0, 30, 60, 90):
            s = -SM * (1 - math.sin(math.radians(g)))
            q = P + no * s
            righe.append((q, np.array([faccia(math.hypot(*c)) for c in q]) - SM * (1 - math.cos(math.radians(g)))))
        for s in (.10, .22, .36, .52, .68, .82, .93) if grande else (.33, .66):
            onda = math.sin(math.pi * min(s / .72, 1)) ** .7 if s < .72 else 0
            righe.append((P + no * (stringe * s ** 3.2 - scavo * onda)[:, None], (fx - SM) * (1 - s) + (bx + SR) * s))
        for g in (0, 30, 60, 90):
            q = P + no * (stringe - SR * (1 - math.cos(math.radians(g))))[:, None]
            righe.append((q, np.array([retro(math.hypot(*c)) for c in q]) + SR * (1 - math.sin(math.radians(g)))))
        for k in range(5):
            a = math.radians(72 * k + (0 if grande else 36))
            ca, sa = math.cos(a), math.sin(a)
            anelli = [p.punti([(x, y * ca + z * sa, -y * sa + z * ca) for (y, z), x in zip(q, xx)]) for q, xx in righe]
            for r0, r1 in zip(anelli, anelli[1:]):
                p.fascia(r0, r1, C)
            fori_a.append(anelli[0])
            fori_r.append(anelli[-1])
    p.lastra(fuori_a, [mozzo_a] + fori_a, faccia, C, .0070)
    p.lastra(fuori_r, [mozzo_r] + fori_r, retro, C, .0120)
    canale = [(.9858, .2372), (.9832, .2384), (.9832, .2450), (.9864, .2464), (.9872, .2480), (.9873, .2515), (.9866, .2537), (.9850, .2545), (.9780, .2545), (.9700, .2525),
              (.6880, .2525), (.6820, .2545), (.6712, .2545), (.6698, .2532), (.6698, .2492), (.6720, .2476), (.6900, .2462), (.7200, .2455), (.9440, .2455), (.9500, .2446), (.9545, .2418)]
    p.tornio([(dx(x), r) for x, r in canale], N, C, False, fuori_a, fuori_r)

    # dado centrale: corona, venti denti e collare; in mezzo la punta del mozzo
    p.tornio([(dx(x), r) for x, r in ((.9100, .0408), (.9172, .0408), (.9190, .0416), (.9195, .0432), (.9185, .0447), (.9165, .0453), (.9130, .0450), (.9100, .0440))], 80, D)
    p.tornio([(dx(x), r) for x, r in ((.9000, .0268), (.9370, .0268), (.9382, .0274), (.9382, .0286), (.9370, .0292), (.9250, .0296), (.9000, .0296))], 80, D)
    for k in range(20):
        g = math.radians(18 * k + 9)
        u, t = np.array([0, math.sin(g), math.cos(g)]), np.array([0, math.cos(g), -math.sin(g)])
        sez = []
        for s in (0, .15, .4, .7, 1):
            r, x = .0290 + (.0412 - .0290) * s, dx(.9345 + (.9165 - .9345) * s)
            w = .0010 + .0010 * abs(2 * s - .75) ** 2
            alto, basso = u * r + np.array([x, 0, 0]), u * (r - .0016) + np.array([x - .0034, 0, 0])
            sez.append(p.punti([alto - t * w * .6, alto + t * w * .6, alto + t * w - (alto - basso) * .3, basso + t * w, basso - t * w, alto - t * w - (alto - basso) * .3]))
        for r0, r1 in zip(sez, sez[1:]):
            p.fascia(r0, r1, D)
        for r in (sez[0], sez[-1]):
            p.F.append(tuple(r))
            p.M.append(D)
    p.tornio([(dx(x), r) for x, r in ((.9812, 0), (.9808, .0025), (.9795, .0070), (.9765, .0115), (.9720, .0162), (.9660, .0210), (.9605, .0246), (.9575, .0258), (.9540, .0262),
                                      (.8440, .0262), (.8420, .0250), (.8420, 0))], 64, A, False)

    # disco ventilato: due piste d'acciaio con le alette in mezzo, dodici sfregi curvi, e dodici orecchie forate che lo tengono alla campana
    RD, SP, _ = freno
    RI, ND = .1240, 120
    xa, xb = XD + SP / 2, XD - SP / 2
    LAMA = SP * .26  # spessore di ogni pista
    fa, fi = p.punti([(dx(xa), *polare(RD - .0009, 3 * k)) for k in range(ND)]), p.punti([(dx(xa), *polare(RI + .0009, 3 * k)) for k in range(ND)])
    p.tornio([(dx(x), r) for x, r in ((xa - .0009, RD), (xa - LAMA, RD), (xa - LAMA, RI), (xa - .0009, RI))], ND, A, False, fa, fi)
    sfregi = []
    for k in range(12):
        asse = [(RI + .0085 + (RD - RI - .0165) * s, 30 * k + 27 * s ** .8) for s in np.linspace(0, 1, 13)]
        L = np.array([polare(*q) for q in asse])
        tt = np.gradient(L, axis=0)
        tt /= np.linalg.norm(tt, axis=1)[:, None]
        nn = np.stack([tt[:, 1], -tt[:, 0]], 1) * .0015
        testa = lambda c, t, n: [c + n * math.cos(a) + t * .0015 * math.sin(a) for a in (math.pi * j / 5 for j in range(1, 5))]
        C2 = np.array([*(L + nn), *testa(L[-1], tt[-1], nn[-1]), *(L - nn)[::-1], *testa(L[0], -tt[0], -nn[0])])
        su, giu = p.punti([(dx(xa), *q) for q in C2]), p.punti([(dx(xa - .0016), *q) for q in C2])
        p.fascia(su, giu, K)
        p.lastra(giu, [], lambda r: dx(xa - .0016), K, 0)
        sfregi.append(su)
    p.lastra(fa, [fi] + sfregi, lambda r: dx(xa), A, .011)
    p.tornio([(dx(x), r) for x, r in ((xb + LAMA, RI), (xb + LAMA, RD), (xb + .0009, RD), (xb, RD - .0009), (xb, RI + .0009), (xb + .0009, RI))], ND, A)
    for k in range(48):
        fila = []
        for s in np.linspace(0, 1, 4):
            y, z = polare(RI + .001 + (RD - RI - .003) * s, 7.5 * k + 11 * s)
            t = np.array(polare(1, 7.5 * k + 11 * s + 90)) * .0016
            fila.append(p.punti([(dx(x), y + v * t[0], z + v * t[1]) for x, v in ((xb + LAMA - .0004, -1), (xb + LAMA - .0004, 1), (xa - LAMA + .0004, 1), (xa - LAMA + .0004, -1))]))
        for r0, r1 in zip(fila, fila[1:]):
            p.fascia(r0, r1, A)
        for r in (fila[0], fila[-1]):
            p.F.append(tuple(r))
            p.M.append(A)
    # orecchie: anello sottile col bordo interno a lobi
    x1, x0 = xa - .0030, xa - .0095
    lobi = [(math.radians(1.5 * k), RI - .0165 * gradino((math.cos(math.radians(18 * k)) + .42) / .62)) for k in range(240)]
    est = [p.punti([(dx(x), *polare(RI + .0004, 1.5 * k)) for k in range(240)]) for x in (x1, x0)]
    inn = [p.punti([(dx(x), r * math.sin(a), r * math.cos(a)) for a, r in lobi]) for x in (x1, x0)]
    p.fascia(est[0], inn[0], A)
    p.fascia(inn[0], inn[1], A)
    p.fascia(inn[1], est[1], A)
    p.fascia(est[1], est[0], A)
    # campana anodizzata: cono con dieci fori, flangia dietro alle orecchie
    cono = lambda r: dx(.8915 - (.8915 - (x0 - .0008)) * gradino((r - .066) / .040))
    ce, ci = p.punti([(cono(.1060), *polare(.1060, 3.75 * k)) for k in range(96)]), p.punti([(cono(.0640), *polare(.0640, 3.75 * k)) for k in range(96)])
    tondi = []
    for k in range(10):
        cy_, cz_ = polare(.0865, 36 * k + 18)
        cerchio = [(cy_ + .0078 * math.sin(a), cz_ + .0078 * math.cos(a)) for a in (2 * math.pi * j / 24 for j in range(24))]
        su = p.punti([(cono(math.hypot(*q)), *q) for q in cerchio])
        giu = p.punti([(cono(math.hypot(*q)) - .0045, *q) for q in cerchio])
        p.fascia(su, giu, K)
        fondo = p.punti([(dx(XD - .004), *q) for q in cerchio])
        p.fascia(giu, fondo, G)
        p.lastra(fondo, [], lambda r: 0, G, 0)
        tondi.append(su)
    p.lastra(ce, [ci] + tondi, cono, K, .009)
    xf = x0 - .0008
    p.tornio([(dx(x), r) for x, r in ((xf, .1195), (xf - .0010, .1205), (xf - .0060, .1205), (xf - .0070, .1195), (XD - .0060, .1000), (XD - .0060, .0264), (.8915, .0264))], 96, K, False, ce, ci)
    for k in range(12):  # nottolini: bussola e vite in ogni orecchia
        cy_, cz_ = polare(.1140, 30 * k)
        giri = [p.punti([(dx(x), cy_ + r * math.sin(a), cz_ + r * math.cos(a)) for a in (2 * math.pi * j / n for j in range(n))])
                for x, r, n in ((x1 - .001, .0062, 18), (x1 + .0014, .0062, 18), (x1 + .0020, .0056, 18), (x1 + .0020, .0036, 18), (x1 + .0006, .0030, 18))]
        for r0, r1 in zip(giri, giri[1:]):
            p.fascia(r0, r1, A)
        for r in (giri[0], giri[-1]):
            p.F.append(tuple(r))
            p.M.append(K if r is giri[-1] else A)
    return p


def pinza(freno):
    # corpo unico a cavallo del disco (t = lungo la pinza, u = distanza dall'asse, h = dalla mezzeria del disco), scavato come quelli da gara
    RD, SP, LU = freno
    giu = RD - .1950
    d = SP / 2 + .0025
    dx = lambda h: h + XD - XC
    lungo = lambda t: LU * t * (.90 if t < 0 else 1)  # un capo e' piu' corto dell'altro
    cima = lambda t: curva([(0, .2280), (.040, .2255), (.070, .2170), (.090, .2060), (.110, .1890), (.128, .1690), (.143, .1500), (.148, .1430)], abs(t)) + giu
    largo = lambda t: .0650 if abs(t) < .068 else .0650 - .0330 * (1 - math.sqrt(max(1 - ((abs(t) - .068) / .080) ** 2, 0)))

    def prisma(punti, fx):  # solido tra due contorni uguali: fx(p, lato) -> xyz
        n = len(punti)
        V = [fx(q, 0) for q in punti] + [fx(q, 1) for q in punti]
        F = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        return V, F

    def oggetto_(V, F):
        me = bpy.data.meshes.new('tmp_pinza')
        me.from_pydata([tuple(map(float, v)) for v in V], [], F)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new('tmp_pinza', me)
        bpy.context.scene.collection.objects.link(ob)
        return ob

    V, F, n = [], [], 0
    stazioni = [-.148, -.146, -.142, -.135, -.127, -.118, -.109, -.100, -.091, -.082, -.074, -.066, -.050, -.033, -.016]
    stazioni += [0] + [-s for s in stazioni[::-1]]
    for t in stazioni:
        w, su, k = largo(t), cima(t), largo(t) / .065
        basso = .1335 + giu + .0035 * (1 - gradino(abs(t) / .06))
        tv = lungo(t)
        gola = max(math.sqrt((RD + .0025) ** 2 - tv * tv), basso + .0025)
        su = max(su, gola + .0100)  # in punta il ponte sopra il disco resta spesso
        sp = max(su - .034, basso + .0070)
        meta_ = [(d, basso), (w - .004, basso), (w, basso + .0055), (w, sp), (w - .010 * k, sp + (su - sp) * .55), (.030 * k, su - .0022), (.017 * k, su)]
        P = meta_ + [(-h, u) for h, u in meta_[::-1]] + [(-d, gola), (d, gola)]
        n = len(P)
        V += [(dx(h), tv, u) for h, u in P]
    for i in range(len(stazioni) - 1):
        F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    F += [tuple(range(n)), tuple(range(len(V) - n, len(V)))]
    corpo = oggetto_(V, F)

    tagli = []

    def tondo(Q, raggio=.004):  # contorno con gli angoli arrotondati
        Q, R = [np.array(q, float) for q in Q], []
        for k, b in enumerate(Q):
            a, c = Q[k - 1] - b, Q[(k + 1) % len(Q)] - b
            la, lc = np.linalg.norm(a), np.linalg.norm(c)
            m = min(raggio, la * .45, lc * .45)
            for s in (0, .2, .4, .6, .8, 1):
                p0, p2 = b + a / la * m, b + c / lc * m
                R.append((1 - s) ** 2 * p0 + 2 * s * (1 - s) * (b + (p0 + p2 - 2 * b) * .08) + s * s * p2)
        return R
    def verticale(Q, u0, u1=.30):
        tagli.append(oggetto_(*prisma(Q, lambda q, l: (dx(q[1]), q[0], u1 if l else u0))))

    MP, HP = .0625, SP / 2 + .0205  # mezza lunghezza della pastiglia, fondo del suo vano
    vano = [(-MP, .10), (MP, .10), (MP, .1905 + giu), (MP - .008, .1985 + giu), (-MP + .008, .1985 + giu), (-MP, .1905 + giu)]
    tagli.append(oggetto_(*prisma([(lungo(a), u) for a, u in vano], lambda q, l: (dx(HP if l else -HP), *q))))
    for sh in (1, -1):
        for st in (1, -1):
            giro = lambda Q: [(lungo(st * a), sh * h) for a, h in Q]
            verticale(tondo(giro([(.0095, HP - .0005), (.0150, .0085), (.0560, .0070), (.0640, HP - .0005)]), .0065), .170 + giu)  # finestra
            verticale(tondo(giro([(.0120, HP + .0035), (.0600, HP + .0035), (.0540, .0580), (.0120, .0580)]), .0055), .1900 + giu)  # scarico dietro lo scudo
            verticale(tondo(giro([(.1060, .0255), (.1330, .0250), (.1240, .0430), (.1060, .0500)]), .0045), .10)  # apertura in punta
            for a, h in ((.0765, .0230), (.0850, .0330), (.0935, .0430)):  # tre forellini
                c = (lungo(st * a), sh * h)
                verticale([(c[0] + .0036 * math.sin(g), c[1] + .0036 * math.cos(g)) for g in (math.pi * j / 8 for j in range(16))], cima(a) - .024)
    for ob in tagli:
        m = corpo.modifiers.new('taglio', 'BOOLEAN')
        m.operation, m.solver, m.object = 'DIFFERENCE', 'EXACT', ob
    m = corpo.modifiers.new('unisci', 'WELD')
    m.merge_threshold = .00025
    m = corpo.modifiers.new('smusso', 'BEVEL')
    m.width, m.segments, m.limit_method, m.angle_limit = .0013, 2, 'ANGLE', math.radians(21)
    bpy.context.view_layer.update()
    ev = corpo.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    p = Pezzo()
    ids = p.punti([v.co for v in me.vertices])
    for f in me.polygons:
        p.F.append(tuple(ids[k] for k in f.vertices))
        p.M.append(0)
    ev.to_mesh_clear()
    for ob in [corpo] + tagli:
        m = ob.data
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(m)

    def piastra(Q, h0, h1, mat, sm=.0008):  # lastra coi bordi smussati, contorno (t, u)
        Q = np.array(Q, float)
        c = Q.mean(0)
        dentro_ = c + (Q - c) * (1 - sm / np.abs(Q - c).max(0) * 1.4)
        s = 1 if h1 > h0 else -1
        giri = [p.punti([(dx(h), *q) for q in P]) for P, h in ((dentro_, h0), (Q, h0 + s * sm), (Q, h1 - s * sm), (dentro_, h1))]
        for r0, r1 in zip(giri, giri[1:]):
            p.fascia(r0, r1, mat)
        for r in (giri[0], giri[-1]):
            p.F.append(tuple(r))
            p.M.append(mat)

    def cilindro(c, asse, giri_, mat, lati=16):  # giri_ = (distanza lungo l'asse, raggio)
        asse = Vector(asse).normalized()
        a1 = asse.orthogonal().normalized()
        a2 = asse.cross(a1)
        giri = [p.punti([Vector(c) + asse * s + (a1 * math.sin(g) + a2 * math.cos(g)) * r for g in (2 * math.pi * j / lati for j in range(lati))]) for s, r in giri_]
        for r0, r1 in zip(giri, giri[1:]):
            p.fascia(r0, r1, mat)
        for r in (giri[0], giri[-1]):
            p.F.append(tuple(r))
            p.M.append(mat)

    g = giu
    scudo = contorno([(lungo(a), u + g, 1) for a, u in ((-.064, .1385), (-.040, .1378), (0, .1408), (.040, .1378), (.064, .1385), (.0735, .1470), (.0735, .1640), (.0600, .1835), (-.0600, .1835), (-.0735, .1640), (-.0735, .1470))], True, .0045)[:, :2]
    piastra(scudo, .0635, .0670, 1)
    for sh in (1, -1):
        att = [(lungo(a), u + g) for a, u in ((-.0600, .1410), (.0600, .1410), (.0600, .1880), (.0440, .1965), (-.0440, .1965), (-.0600, .1880))]
        meta_s = [[(max(q[0], .0008) if v > 0 else min(q[0], -.0008), q[1]) for q in att if q[0] * v > 0] for v in (1, -1)]
        for v, Q in zip((1, -1), meta_s):  # pastiglia tagliata in mezzo
            b, a = (Q[0], Q[-1]) if Q[0][1] < Q[-1][1] else (Q[-1], Q[0])
            Q = sorted(Q, key=lambda q: math.atan2(q[1] - .17 - g, q[0] - v * .03))
            Q = [(v * .0009, .1410 + g), (v * .0009, .1965 + g)] + Q
            Q = sorted(Q, key=lambda q: math.atan2(q[1] - .17 - g, q[0] - v * .03))
            piastra(Q, sh * (SP / 2 + .0003), sh * (SP / 2 + .0130), 2, .0006)
        piastra([(lungo(a), u + g) for a, u in ((-.0610, .1400), (.0610, .1400), (.0610, .1910), (.0480, .2010), (.0250, .2030), (.0120, .1975), (-.0120, .1975), (-.0250, .2030), (-.0480, .2010), (-.0610, .1910))],
                sh * (SP / 2 + .0131), sh * (SP / 2 + .0180), 3, .0006)
        for st in (1, -1):  # tappini degli spurghi
            t0 = lungo(st * .0860)
            c = (dx(sh * .0635), t0, .1560 + g)
            verso = (-sh * .10, st, .06)
            cilindro(c, verso, ((-.012, .0074), (.0065, .0074), (.0078, .0064)), 0, 20)
            cilindro(c, verso, ((.0070, .0036), (.0105, .0036), (.0106, .0050), (.0140, .0050), (.0150, .0042), (.0225, .0042), (.0235, .0034)), 4, 12)
    return p

def fai_ruote():
    mr, mf = [GOMMA, CERCHIO, DADO, ACCIAIO, CAMPANA], [PINZA, SCUDO, PASTIGLIA, PIASTRINA, SPURGO]
    esito_ = {}
    for asse, sigla, rientro, fase, gp, freno in ((ASSE_A, 'a', 0, FASE, PINZA_A, FRENO_A), (ASSE_P, 'p', RIENTRO_P, -FASE, PINZA_P, FRENO_P)):
        r, f = ruota(freno), pinza(freno)
        esito_[sigla] = {'ruota': sum(len(q) - 2 for q in r.F), 'pinza': sum(len(q) - 2 for q in f.F)}
        for lato, verso in (('s', 1), ('d', -1)):  # sinistra e destra dell'auto
            for nome, pezzo, mat, gradi in (('gtn_ruota_', r, mr, fase), ('gtn_pinza_', f, mf, gp)):
                ob = bpy.data.objects.new(nome + sigla + lato, pezzo.mesh(nome[4:] + sigla + lato, mat, verso < 0, 32 if pezzo is r else 20))
                raccolta.objects.link(ob)
                ob.location = (verso * (XC - rientro), asse, RAGGIO_R)
                ob.rotation_euler.x = -math.radians(gradi)
    return esito_


RUOTE = fai_ruote()
# --- TAGLI: il davanti diviso in pezzi veri (cofano, paraurti, parafanghi, il resto), lungo le linee misurate sulla guida.
# Fuga di 3 mm coi bordi arrotondati, pareti che scendono e fondo nero. Dove passa la fuga del cofano la pelle si abbassa come sulla
# guida (il parafango risalta) e davanti al cofano il paraurti ha il suo gradino.
FUGA = materiale('gtn_fuga', (0.006, 0.006, 0.007), 0.9)
MEZZA, TONDO_F, PARETE_F = .0016, .0024, .012  # mezza fuga, raggio del bordo, profondita'
# cofano, meta' sinistra: dal centro davanti all'angolo, lungo il parafango, poi dietro fino al centro (x, y, spigolo)
COFANO = [(0, -2.1246, 0), (.061, -2.1240, 0), (.121, -2.1220, 0), (.181, -2.1185, 0), (.241, -2.1135, 0), (.301, -2.1070, 0), (.340, -2.1015, 0),
          (.3640, -2.0955, 0), (.3790, -2.0840, 0), (.3870, -2.0670, 0), (.3950, -2.0400, 0), (.4070, -2.0000, 0), (.4370, -1.9000, 0),
          (.4665, -1.8000, 0), (.4955, -1.7000, 0), (.5235, -1.6000, 0), (.5505, -1.5000, 0), (.5765, -1.4000, 0), (.6010, -1.3000, 0), (.6245, -1.2000, 0),
          (.6470, -1.1000, 0), (.6680, -1.0000, 0), (.6870, -.9000, 0), (.7015, -.8200, 0), (.7177, -.7300, 1),
          (.6510, -.7933, 0), (.6010, -.8380, 0), (.5510, -.8800, 0), (.5010, -.9150, 0), (.4510, -.9420, 0), (.4010, -.9635, 0), (.3510, -.9800, 0),
          (.3010, -.9942, 0), (.2510, -1.0076, 0), (.2010, -1.0187, 0), (.1510, -1.0277, 0), (.1010, -1.0345, 0), (.0510, -1.0393, 0), (0, -1.0412, 0)]
# dove il paraurti incontra il parafango: dall'angolo del cofano passa sotto al faro e arriva al passaruota
GIUNTO_1 = [(.3600, -2.0750), (.3880, -2.0660), (.4600, -2.0430), (.5400, -2.0130), (.6200, -1.9840), (.6900, -1.9625), (.7350, -1.9395)]
GIUNTO_2 = [(-1.9050, .5330), (-1.8700, .5405), (-1.8200, .5495), (-1.7700, .5570), (-1.7300, .5622)]  # visto di lato (y, z)
GIUNTO_3 = [(.940, -1.6695, .5688), (.955, -1.6465, .5686), (.970, -1.6260, .5683), (.985, -1.6060, .5680), (.997, -1.5900, .5678)]
# tra parafango e porta: base del montante (x, y), poi la linea della porta (y, z)
PORTA_1 = [(.7145, -.7450), (.7177, -.7300), (.7222, -.7120), (.7305, -.6850), (.7430, -.6530)]
PORTA_2 = [(-.6430, .790), (-.6742, .760), (-.7036, .730), (-.7245, .700), (-.7355, .670), (-.7408, .640), (-.7438, .610), (-.7453, .580), (-.7455, .550),
           (-.7446, .520), (-.7432, .490), (-.7414, .460), (-.7393, .430), (-.7371, .400), (-.7362, .370), (-.7362, .345), (-.7365, .3195)]
GRADINO_L = [(0, -2.1985), (.0696, -2.1965), (.1413, -2.1890), (.2155, -2.1740), (.2944, -2.1508), (.3400, -2.1330), (.3738, -2.1120), (.4022, -2.0816), (.4240, -2.0440), (.4423, -2.0020), (.4560, -1.9600)]
GRADINO_H = [(-.0240, 0), (-.0210, .0004), (-.0180, .0016), (-.0150, .0036), (-.0120, .0062), (-.0090, .0090), (-.0060, .0105), (-.0030, .0098), (0, .0060), (.0030, .0026), (.0060, .0007), (.0090, 0)]
GRADINO_A = [(0, 1), (.30, 1), (.38, .88), (.42, .72), (.445, .42), (.456, 0)]  # quanto e' alto, secondo x
AVVALLO = [(-1.94, 0), (-1.88, .0040), (-1.80, .0075), (-1.70, .0110), (-1.60, .0115), (-1.50, .0095), (-1.40, .0065), (-1.30, .0050), (-1.20, .0040), (-1.10, .0020), (-1.02, 0)]


def filo(P, spigolo=(), passo=.0015):  # curva morbida nello spazio per i punti dati, a passo costante
    P = [np.array(p, float) for p in P]
    fitta = []
    for i in range(len(P) - 1):
        p1, p2 = P[i], P[i + 1]
        p0 = P[i - 1] if i > 0 and i not in spigolo else 2 * p1 - p2
        p3 = P[i + 2] if i + 2 < len(P) and i + 1 not in spigolo else 2 * p2 - p1
        d = [max(np.linalg.norm(b - a), 1e-6) ** .5 for a, b in ((p0, p1), (p1, p2), (p2, p3))]
        t0, t1, t2, t3 = 0, d[0], d[0] + d[1], sum(d)
        for t in np.linspace(t1, t2, max(int(np.linalg.norm(p2 - p1) / .0005), 2), endpoint=False):
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            fitta.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return ripassa(np.array(fitta + [P[-1]]), passo)


def ripassa(C, passo):
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    u = np.linspace(0, s[-1], int(round(s[-1] / passo)) + 1)
    return np.stack([np.interp(u, s, C[:, k]) for k in range(C.shape[1])], 1)


def liscia(C, volte):
    C = C.copy()
    for _ in range(volte):
        C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    return C


class Cucitura:  # una linea appoggiata sulla pelle: dice quanto un punto le sta di lato
    def __init__(self, P, N, giu=-.02):
        self.P, self.giu = P, giu
        T = np.gradient(P, axis=0)
        self.T = T / np.linalg.norm(T, axis=1)[:, None]
        N = N - (N * self.T).sum(1)[:, None] * self.T
        self.N = N / np.linalg.norm(N, axis=1)[:, None]
        self.B = np.cross(self.T, self.N)
        self.passo = np.linalg.norm(np.diff(P, axis=0), axis=1).mean()

    def __call__(self, Q):  # di lato, sotto/sopra, indice del punto piu' vicino, buono
        Q = np.asarray(Q, float).reshape(-1, 3)
        s, h, ind, ok = (np.zeros(len(Q)) for _ in range(4))
        for a in range(0, len(Q), 3000):
            q = Q[a:a + 3000]
            r = q
            for _ in range(3):
                i = ((r[:, None] - self.P[None]) ** 2).sum(2).argmin(1)
                hh = ((q - self.P[i]) * self.N[i]).sum(1)
                r = q - np.clip(hh, self.giu, .02)[:, None] * self.N[i]
            w = r - self.P[i]
            t = (w * self.T[i]).sum(1)
            # tra un punto e l'altro la linea e' interpolata
            j = np.clip(i + np.where(t > 0, 1, -1), 0, len(self.P) - 1)
            f = np.clip(abs(t) / self.passo, 0, 1)[:, None]
            c = self.P[i] * (1 - f) + self.P[j] * f
            B = self.B[i] * (1 - f) + self.B[j] * f
            s[a:a + 3000] = ((r - c) * B).sum(1)
            h[a:a + 3000], ind[a:a + 3000] = hh, i
            oltre = ((i == 0) & (t < -self.passo * .5)) | ((i == len(self.P) - 1) & (t > self.passo * .5))
            ok[a:a + 3000] = ~oltre & (hh > self.giu) & (hh < .02) & (((r - c) ** 2).sum(1) < .06 ** 2)
        return s, h, ind.astype(int), ok > 0


STIRATO = {}
SOTTO_FARO = {}


def taglia_pezzi(o):
    from mathutils.bvhtree import BVHTree
    from mathutils.interpolate import poly_3d_calc

    me0 = o.data

    # alla base del montante la pelle si accavalla di un millimetro: i punti si ridistribuiscono in pianta, all'altezza della pelle
    # che si vede da sopra, cosi' la forma resta quella e la piega nascosta sparisce
    bm = bmesh.new()
    bm.from_mesh(me0)
    sopra = BVHTree.FromBMesh(bm)
    storte = [f for f in bm.faces if f.normal.z < .06 and .70 < f.calc_center_median().x < .745 and -.80 < f.calc_center_median().y < -.59 and f.calc_center_median().z > .80]
    punti_m = {v for f in storte for v in f.verts}
    for _ in range(3):
        punti_m |= {e.other_vert(v) for v in punti_m for e in v.link_edges}
    punti_m = [v for v in punti_m if v.co.y < -.645]
    prima_m = [v.co.copy() for v in punti_m]
    for _ in range(600):
        nuove = [sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) for v in punti_m]
        for v, c in zip(punti_m, nuove):
            v.co = c
    for v in punti_m:
        v.co.z = sopra.ray_cast(Vector((v.co.x, v.co.y, 2)), Vector((0, 0, -1)))[0].z
    for _ in range(3):
        nuove = [.5 * v.co.z + .5 * sum(e.other_vert(v).co.z for e in v.link_edges) / len(v.link_edges) for v in punti_m]
        for v, c in zip(punti_m, nuove):
            v.co.z = c
    for v, c in zip(punti_m, prima_m):  # verso il montante si torna piano piano alla forma di prima
        v.co = c.lerp(v.co, 1 - gradino((c.y + .700) / .055))
    bm.normal_update()
    STIRATO.update(prima=len(storte), dopo=sum(f.normal.z < .06 for f in {f for v in punti_m for f in v.link_faces}), punti=len(punti_m),
                   forma=round(1000 * max(sopra.find_nearest(v.co)[3] for v in punti_m), 2))
    bm.to_mesh(me0)
    bm.free()
    me0.update()
    V0 = [v.co.copy() for v in me0.vertices]
    F0 = [tuple(p.vertices) for p in me0.polygons]
    NL = [[Vector(me0.corner_normals[k].vector) for k in p.loop_indices] for p in me0.polygons]
    pelle = BVHTree.FromPolygons(V0, F0)
    netti = {frozenset(e.vertices) for e in me0.edges if e.use_edge_sharp}
    materiali = list(me0.materials)

    def normale0(f, p):  # la normale liscia di prima, nel punto p della faccia f
        w = poly_3d_calc([V0[k] for k in F0[f]], p)
        n = sum((a * b for a, b in zip(w, NL[f])), Vector())
        if abs(p[0]) < 1e-5:
            n.x = 0
        return n.normalized()

    def posa(origini, verso, lungo=3):
        P, N = [], []
        for a in origini:
            h = pelle.ray_cast(Vector(a), Vector(verso), lungo)
            P.append(h[0] if h[0] else Vector((np.nan,) * 3))
            N.append(normale0(h[2], h[0]) if h[0] else Vector((np.nan,) * 3))
        return np.array(P), np.array(N)

    giu = (0, 0, -1)
    faro_c = contorno([(x, y, 0) for x, y, _ in FARO], True, .003)

    def fuori_faro(P):  # distanza (vista dall'alto) dal foro del faro, 0 dentro
        d = distanza(P[:, :2], faro_c, True)
        return np.where(dentro(P[:, :2], faro_c), 0, d)

    def allunga(P, N, prima, dopo):
        k = 8
        a, b = P[0] - P[k], P[-1] - P[-1 - k]
        a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
        q = .0015
        A = [P[0] + a * q * i for i in range(int(prima / q), 0, -1)]
        Z = [P[-1] + b * q * i for i in range(1, int(dopo / q) + 1)]
        P2 = np.vstack([np.array(A).reshape(-1, 3), P, np.array(Z).reshape(-1, 3)])
        return P2, np.vstack([np.repeat(N[:1], len(A), 0), N, np.repeat(N[-1:], len(Z), 0)])

    def pulita(P, N, prima=0, dopo=0, giu_=-.02):
        P, N = liscia(P, 6), liscia(N, 40)
        return Cucitura(*allunga(P, N, prima, dopo), giu_)

    # cofano: la linea continua un po' oltre il centro, dall'altra parte
    c2 = filo([p[:2] for p in COFANO], [i for i, p in enumerate(COFANO) if p[2]])
    c2 = np.vstack([[(-x, y) for x, y in c2[20:0:-1]], c2, [(-x, y) for x, y in c2[-2:-22:-1]]])
    c2 = liscia(c2, 5)
    P, N = posa([(abs(x), y, 2) for x, y in c2], giu)
    s = np.sign(np.where(abs(c2[:, 0]) < 1e-6, 1, c2[:, 0]))[:, None] * np.array([1, 0, 0]) + np.array([0, 1, 1])
    S1 = pulita(P * s, N * s)
    P, N = posa([(x, y, 2) for x, y in GIUNTO_1], giu)
    g3 = filo([tuple(p) for p in P] + [tuple(p) for p in posa([(1.3, y, z) for y, z in GIUNTO_2], (-1, 0, 0))[0] if not np.isnan(p).any()] + GIUNTO_3)
    P, N, tiene = [], [], []
    for p in g3:
        c, _, f, d = pelle.find_nearest(Vector(p))
        P.append(c)
        N.append(normale0(f, c))
        tiene.append(d)
    P, N, tiene = np.array(P), np.array(N), np.array(tiene)
    i0 = 0
    SOTTO_FARO['mm'] = round(1000 * float(fuori_faro(P).min()), 1)
    i1 = len(P)
    while (P[i1 - 1] - P[i1 - 2]) @ (P[i1 - 1] - P[i1 - 2]) < (.0015 * .55) ** 2:  # finita la pelle il punto non avanza piu'
        i1 -= 1
    S3 = pulita(P[i0:i1 - 1], N[i0:i1 - 1], 0, .045, -.062)
    SOTTO_FARO['fine'] = [round(float(c), 4) for c in P[i1 - 2]]
    a1 = filo(PORTA_1)
    P1, N1 = posa([(x, y, 2) for x, y in a1], giu)
    a2 = filo([(y, z) for y, z in PORTA_2])
    P2, N2 = posa([(1.3, y, z) for y, z in a2], (-1, 0, 0))
    # le due linee si incontrano in un angolo appena arrotondato, sotto il vetro della porta
    ang = np.array([.7560, -.6240])
    ra = np.vstack([np.linspace(a1[-1], ang, 16)[1:], np.linspace(ang, P2[0][:2], 14)[1:-1]])
    Pa, Na = posa([(x, y, 2) for x, y in ra], giu)
    P, N = np.vstack([P1, Pa, P2]), np.vstack([N1, Na, N2])
    buoni = ~np.isnan(P).any(1)
    P, N = P[buoni], N[buoni]
    u = np.concatenate([[0], np.cumsum(np.maximum(np.linalg.norm(np.diff(P, axis=0), axis=1), 1e-7))])  # solo la distanza vera, non quanto gira la normale
    w = np.linspace(0, u[-1], int(u[-1] / .0015) + 1)
    P, N = (np.stack([np.interp(w, u, q[:, k]) for k in range(3)], 1) for q in (P, N))
    P, N = liscia(P, 8), liscia(N, 40)
    S4 = Cucitura(*allunga(P, N, 0, .02), -.02)
    gr = filo([(x, y) for x, y in GRADINO_L], passo=.002)
    gr = np.vstack([[(-x, y) for x, y in gr[20:0:-1]], gr])
    P, N = posa([(abs(x), y, 2) for x, y in gr], giu)
    s = np.sign(np.where(abs(gr[:, 0]) < 1e-6, 1, gr[:, 0]))[:, None] * np.array([1, 0, 0]) + np.array([0, 1, 1])
    SG = pulita(P * s, N * s)

    bm = bmesh.new()
    bm.from_mesh(me0)
    origine = bm.faces.layers.int.new('origine')
    bm.faces.ensure_lookup_table()
    for i, f in enumerate(bm.faces):
        f[origine] = i

    def riga(cuc, livelli, facce_buone, filtro=None):
        misura = {}

        def valuta(vs):
            vs = [v for v in vs if v not in misura]
            if vs:
                for v, *q in zip(vs, *cuc([v.co for v in vs])):
                    misura[v] = q

        lo, hi = cuc.P.min(0) - .05, cuc.P.max(0) + .05
        valuta([v for v in bm.verts if all(lo[k] < v.co[k] < hi[k] for k in range(3))])
        for L in livelli:
            lati = []
            for e in bm.edges:
                a, b = e.verts
                if a in misura and b in misura:
                    A, B = misura[a], misura[b]
                    if A[3] and B[3] and abs(A[0]) < .045 and abs(B[0]) < .045 and (A[0] - L) * (B[0] - L) < 0 and min(abs(A[0] - L), abs(B[0] - L)) > 1.5e-5:
                        if all(facce_buone(f) for f in e.link_faces) and (not filtro or filtro(a.co)):
                            lati.append(e)
            sul = {v for v, q in misura.items() if v.is_valid and q[3] and abs(q[0] - L) <= 1.5e-5}
            if lati:
                A, B = np.array([e.verts[0].co for e in lati]), np.array([e.verts[1].co for e in lati])
                sa = np.array([misura[e.verts[0]][0] - L for e in lati])
                t0, t1 = np.zeros(len(lati)), np.ones(len(lati))
                for _ in range(18):
                    t = (t0 + t1) / 2
                    sm = cuc(A + (B - A) * t[:, None])[0] - L
                    su = sm * sa > 0
                    t0, t1 = np.where(su, t, t0), np.where(su, t1, t)
                nuovi = []
                for e, t in zip(lati, (t0 + t1) / 2):
                    v = bmesh.utils.edge_split(e, e.verts[0], float(t))[1]
                    nuovi.append(v)
                valuta(nuovi)
                sul |= {v for v in nuovi if misura[v][3]}
            pila = [f for f in {f for v in sul for f in v.link_faces} if facce_buone(f)]
            while pila:
                f = pila.pop()
                giro = list(f.verts)
                n = len(giro)
                # segno di ogni angolo rispetto alla linea: si taglia dove da un lato sono tutti sopra e dall'altro tutti sotto
                sg = [0 if v in sul else (1 if misura[v][0] > L else -1) if v in misura and misura[v][3] else None for v in giro]
                if None in sg or 1 not in sg or -1 not in sg:
                    continue
                z = [k for k in range(n) if sg[k] == 0]
                for x in range(len(z)):
                    for y in range(x + 1, len(z)):
                        i, j = z[x], z[y]
                        A, B = set(sg[i + 1:j]), set(sg[j + 1:] + sg[:i])
                        if A and B and A != {0} and B != {0} and not (1 in A and 1 in B) and not (-1 in A and -1 in B):
                            pila.append(bmesh.utils.face_split(f, giro[i], giro[j])[0])
                            pila.append(f)
                            break
                    else:
                        continue
                    break
        return misura

    def fitta(cuc, misura, buone, ogni=.005):
        # i bordi della fuga seguono la curva vera: punti nuovi ogni 5 mm, rimessi alla distanza giusta
        def lungo(v):
            i = misura[v][2]
            return (i + (np.array(v.co) - cuc.P[i]) @ cuc.T[i] / cuc.passo) * cuc.passo

        nuovi = {}
        for e in list(bm.edges):
            a, b = e.verts
            if a not in misura or b not in misura:
                continue
            A, B = misura[a], misura[b]
            if not (A[3] and B[3]) or abs(A[0] - B[0]) > 1e-4 or abs(A[0]) > MEZZA + TONDO_F + 1e-4 or not all(buone(f) for f in e.link_faces):
                continue
            la, lb = lungo(a), lungo(b)
            if la > lb:
                a, b, la, lb = b, a, lb, la
            if lb - la > .06:
                continue
            L, da, resto_ = A[0], a, e
            for m in range(int(la / ogni) + 1, int(lb / ogni) + 1):
                x = m * ogni
                if x - la < .0008 or lb - x < .0008:
                    continue
                q0 = lungo(da)
                v = bmesh.utils.edge_split(resto_, da, float((x - q0) / (lb - q0)))[1]
                s, _, i, ok = cuc([v.co])
                v.co = v.co + Vector((L - s[0]) * cuc.B[i[0]])
                s, h, i, ok = cuc([v.co])
                misura[v] = (L, h[0], i[0], ok[0])
                nuovi[v] = m
                resto_ = next(k for k in v.link_edges if b in k.verts)
                da = v
        pila = list({f for v in nuovi for f in v.link_faces})
        while pila:
            f = pila.pop()
            gruppi = {}
            for v in f.verts:
                if v in nuovi:
                    gruppi.setdefault(nuovi[v], []).append(v)
            for vs in gruppi.values():
                if len(vs) == 2 and not any(vs[0] in e.verts and vs[1] in e.verts for e in f.edges):
                    pila.append(bmesh.utils.face_split(f, vs[0], vs[1])[0])
                    pila.append(f)
                    break

    def pezzo(seme):  # tutte le facce attaccate a quella piu' vicina al punto
        seme = Vector(seme)
        f0 = min(bm.faces, key=lambda f: (f.calc_center_median() - seme).length)
        visti, pila = {f0}, [f0]
        while pila:
            for e in pila.pop().edges:
                for g in e.link_faces:
                    if g not in visti:
                        visti.add(g)
                        pila.append(g)
        return visti

    BORDO = [MEZZA + TONDO_F * (1 - math.sin(math.radians(a))) for a in (90, 66, 42, 20, 0)]
    ovunque = lambda f: True
    riga(S1, [s * q for q in (.032, .020, .010) for s in (1, -1)], ovunque, lambda p: -1.99 < p.y < -1.05)

    def fuga(cuc, buone):
        misura = riga(cuc, [s * q for q in BORDO[::-1] for s in (1, -1)], buone)
        fitta(cuc, misura, buone)
        via = []
        for f in bm.faces:
            q = [misura.get(v) for v in f.verts]
            if None not in q and all(k[3] and abs(k[0]) < MEZZA + 2e-5 for k in q) and abs(sum(k[0] for k in q) / len(q)) < MEZZA - 1e-5 and buone(f):
                via.append(f)
        bmesh.ops.delete(bm, geom=via, context='FACES')

    fuga(S1, ovunque)
    cof = pezzo((0, -1.6, .72))
    fuori_cofano = lambda f: f not in cof
    for c in (S3, S4):
        fuga(c, fuori_cofano)
    for v in [v for v in bm.verts if not v.link_faces]:
        bm.verts.remove(v)

    # che pezzo e' ogni faccia
    pezzi, resto = {}, set(bm.faces)
    for nome, seme in (('cofano', (0, -1.6, .72)), ('paraurti', (.2, -2.2, .49)), ('parafanghi', (.90, -1.24, .76)), ('carrozzeria', (.88, 0, .5))):
        q = pezzo(seme)
        assert not any(f in resto for f in ()) and q <= resto, nome
        pezzi[nome] = q
        resto -= q
    briciole = len(resto)
    if resto:
        bmesh.ops.delete(bm, geom=list(resto), context='FACES')

    # quanto scende la pelle: avvallamento lungo il cofano e gradino del paraurti
    lato = S1.P[(S1.P[:, 0] > .40) & (S1.P[:, 1] < -1.0)][:, :2]
    grad = SG.P[:, :2]

    def altezza(Q):
        Q = np.abs(np.asarray(Q, float).reshape(-1, 2) * (1, 1)) * (1, -1)
        d = Q[:, None] - lato[None]
        i = (d ** 2).sum(2).argmin(1)
        t = np.gradient(lato, axis=0)[i]
        w = Q - lato[i]
        dist, segno = np.linalg.norm(w, axis=1), np.sign(w[:, 0] * t[:, 1] - w[:, 1] * t[:, 0])
        larga = np.where(segno < 0, .13, .055)
        q = np.array([curva(AVVALLO, min(max(y, AVVALLO[0][0]), AVVALLO[-1][0])) for y in lato[i][:, 1]])
        m = np.array([gradino(k / .032) for k in fuori_faro(Q) - .003])
        h = -q * np.clip(1 - dist / larga, 0, 1) ** 2 * m
        d = Q[:, None] - grad[None]
        i = (d ** 2).sum(2).argmin(1)
        t = np.gradient(grad, axis=0)[i]
        t = t / np.linalg.norm(t, axis=1)[:, None]
        w = Q - grad[i]
        lat = w[:, 0] * t[:, 1] - w[:, 1] * t[:, 0]  # positivo verso il muso
        lung = np.abs((w * t).sum(1))
        amp = np.zeros(len(Q))  # nelle foto vere davanti al cofano non c'e' lo scalino
        for k in np.where((lat > -.024) & (lat < .009) & (amp > 0))[0]:
            h[k] += amp[k] * curva(GRADINO_H, lat[k])
        return h

    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    pos = np.array([v.co for v in bm.verts])
    zona = np.where((pos[:, 1] < -.98) & (pos[:, 2] > .47) & (pos[:, 1] > -2.26))[0]
    alza, pend = np.zeros(len(pos)), np.zeros((len(pos), 2))
    for a in range(0, len(zona), 2500):
        z = zona[a:a + 2500]
        q = pos[z][:, :2]
        alza[z] = altezza(q)
        e = .0008
        pend[z, 0] = (altezza(q + (e, 0)) - altezza(q - (e, 0))) / (2 * e)
        pend[z, 1] = (altezza(q + (0, e)) - altezza(q - (0, e))) / (2 * e)
    pend[abs(pos[:, 0]) < 1e-5, 0] = 0

    def piega(n, k):  # la normale dopo aver alzato la pelle
        if not pend[k].any():
            return n
        a = n.orthogonal().normalized()
        b = n.cross(a)
        a2 = a + Vector((0, 0, pend[k] @ np.array(a[:2])))
        b2 = b + Vector((0, 0, pend[k] @ np.array(b[:2])))
        return a2.cross(b2).normalized()

    # bordi arrotondati
    scende, verso, quale, dritto = np.zeros(len(pos)), {}, {}, {}
    di_cofano = {v.index for f in pezzi['cofano'] for v in f.verts}
    for nc, c in enumerate((S1, S3, S4)):
        vic = [k for k in range(len(pos)) if (nc == 0 or k not in di_cofano) and (abs(c.P[::10] - pos[k]).max(1).min() < .03)]
        s, h, i, ok = c(pos[vic])
        for k, a, hh, ii, b in zip(vic, s, h, i, ok):
            d = abs(a) - MEZZA
            if not b or d > TONDO_F - 1e-6 or d < -1e-4:
                continue
            d = max(d, 0)
            dr = Vector(-np.sign(a) * c.B[ii])
            if abs(pos[k][0]) < 1e-5:
                dr.x = 0
            dr.normalize()
            if d < 5e-5:
                quale.setdefault(k, {})[nc] = dr
                if abs(hh) < .003:
                    dritto[k] = Vector(c.N[ii])
            if hh < -.004:
                continue
            g = TONDO_F - math.sqrt(max(TONDO_F ** 2 - (TONDO_F - d) ** 2, 0))
            if g > scende[k]:
                scende[k] = g
                verso[k] = (dr, (TONDO_F - d) / TONDO_F)

    # tutto pronto: posizioni e normali finali
    norma = {}
    media = [Vector() for _ in range(len(pos))]
    for f in bm.faces:
        for v in f.verts:
            n = piega(normale0(f[origine], v.co), v.index)
            media[v.index] += n
            if v.index in verso and media[v.index].length > 0:
                dr, s = verso[v.index]
                dr = (dr - n * dr.dot(n))
                if dr.length > .3:
                    dr.normalize()
                    n = (n * math.sqrt(max(1 - s * s, 0)) + dr * s).normalized()
            norma[(f, v.index)] = n
    media = [n.normalized() if n.length > 1e-9 else Vector((0, 0, 1)) for n in media]
    fine = [Vector(p) + Vector((0, 0, a)) - n * s for p, a, n, s in zip(pos, alza, media, scende)]

    esito_ = {'briciole': briciole, 'sotto_faro_mm': SOTTO_FARO['mm'], 'stirato': STIRATO}
    for nome, facce_ in pezzi.items():
        GV, GF, GM, GN, mappa = [], [], [], [], {}

        def vert(k):
            if k not in mappa:
                mappa[k] = len(GV)
                GV.append(fine[k])
            return mappa[k]

        muri = {}

        def muro(k):
            if k not in muri:
                n = dritto.get(k, media[k])
                muri[k] = [vert(k)]
                for q in (.004, PARETE_F):
                    muri[k].append(len(GV))
                    GV.append(fine[k] - n * (q - scende[k]))
            return muri[k]

        for f in facce_:
            if f.calc_area() < 2e-11:
                continue  # schegge senza superficie
            GF.append(tuple(vert(v.index) for v in f.verts))
            GM.append(f.material_index)
            GN.extend(norma[(f, v.index)] for v in f.verts)
        for f in facce_:
            for l in f.loops:
                a, b = l.vert.index, l.link_loop_next.vert.index
                if len(l.edge.link_faces) != 1 or a not in quale or b not in quale:
                    continue
                for nc in set(quale[a]) & set(quale[b]):
                    if quale[a][nc].dot(quale[b][nc]) < 0:
                        continue  # attraversa la fuga
                    A, B = muro(a), muro(b)
                    for j in range(2):
                        GF.append((B[j], A[j], A[j + 1], B[j + 1]))
                        GM.append(0)
                        GN.extend((quale[b][nc], quale[a][nc], quale[a][nc], quale[b][nc]))
                    break
        me = bpy.data.meshes.new(nome)
        me.from_pydata(GV, [], GF)
        for m in materiali:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', GM)
        me.polygons.foreach_set('use_smooth', [True] * len(GF))
        inv = {v: k for k, v in mappa.items()}
        me.update()
        me.normals_split_custom_set([tuple(n) for n in GN])
        if nome == 'carrozzeria':
            o.data = me
        else:
            ob = bpy.data.objects.new('gtn_' + nome, me)
            raccolta.objects.link(ob)
            m = ob.modifiers.new('specchio', 'MIRROR')
            m.use_mirror_merge = nome != 'parafanghi'
            m.merge_threshold = .0005
        esito_[nome] = 2 * sum(len(f) - 2 for f in GF)
    bm.free()
    bpy.data.meshes.remove(me0)

    # fondo nero delle fughe: un nastro appena sotto alle pareti
    GV, GF = [], []
    for nc, c in enumerate((S1, S3, S4)):
        P, N, B = c.P, c.N, c.B
        si = P[:, 0] > -1e-6
        if nc == 1:
            si &= np.arange(len(P)) < len(P) - 34
        if nc == 2:
            si &= np.arange(len(P)) < len(P) - 14
        ind = np.where(si)[0]
        ind = np.unique(np.append(ind[::4], ind[-1]))
        z = np.zeros(len(P))
        z[ind] = altezza(P[ind][:, :2]) * ((P[ind][:, 1] < -.98) & (P[ind][:, 2] > .47))
        b0 = len(GV)
        for k in ind:
            for l in (-.0042, .0042):
                GV.append(P[k] - N[k] * (PARETE_F + .0008) + B[k] * l + (0, 0, z[k]))
        for k in range(len(ind) - 1):
            GF.append((b0 + 2 * k, b0 + 2 * k + 1, b0 + 2 * k + 3, b0 + 2 * k + 2))
    # dove le fughe del cofano e della porta si incontrano ci vuole un fondo piu' largo
    k = ((S1.P[:, :2] - (.7177, -.7300)) ** 2).sum(1).argmin()
    b0 = len(GV)
    for a, b in ((-.030, -.012), (.012, -.012), (.012, .028), (-.030, .028)):
        GV.append(S1.P[k] - S1.N[k] * (PARETE_F + .0014) + (a, b, -.05 * a))
    GF.append((b0, b0 + 1, b0 + 2, b0 + 3))
    me = bpy.data.meshes.new('fughe')
    me.from_pydata([tuple(map(float, v)) for v in GV], [], GF)
    me.materials.append(FUGA)
    me.polygons.foreach_set('use_smooth', [True] * len(GF))
    ob = bpy.data.objects.new('gtn_fughe', me)
    raccolta.objects.link(ob)
    ob.modifiers.new('specchio', 'MIRROR').use_mirror_merge = False
    return esito_


PEZZI = taglia_pezzi(o)


# --- ALETTE ai lati del paraurti: lama quasi piatta col bordo esterno che si alza, e sotto la piastra avvitata alla pelle.
# Misure lungo la lama: radice (y, z) sulla pelle, bordo esterno (x, y, z sotto), altezza del bordo.
ALETTA = [((-1.9438, .2700), (.9251, -1.9745, .2705), .0052), ((-1.9270, .2722), (.9335, -1.9600, .2733), .0058), ((-1.9045, .2772), (.9447, -1.9400, .2774), .0066),
          ((-1.8850, .2822), (.9540, -1.9200, .2817), .0068), ((-1.8665, .2882), (.9615, -1.9000, .2865), .0068), ((-1.8490, .2942), (.9681, -1.8800, .2925), .0070),
          ((-1.8315, .3006), (.9741, -1.8600, .2997), .0084), ((-1.8145, .3078), (.9793, -1.8400, .3079), .0138), ((-1.7975, .3154), (.9837, -1.8200, .3172), .0240),
          ((-1.7805, .3236), (.9878, -1.8000, .3272), .0331), ((-1.7640, .3318), (.9910, -1.7800, .3375), .0331), ((-1.7475, .3406), (.9931, -1.7600, .3470), .0279),
          ((-1.7310, .3496), (.9946, -1.7400, .3557), .0219), ((-1.7150, .3586), (.9954, -1.7200, .3645), .0153), ((-1.6990, .3682), (.9960, -1.7010, .3732), .0082),
          ((-1.6905, .3736), (.9963, -1.6912, .3762), .0056)]


def fai_alette(nome='gtn_alette', giu=0.0):
    from mathutils.bvhtree import BVHTree
    me = bpy.data.objects['gtn_paraurti'].data
    pelle = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])

    def tocca(y, z):
        h = pelle.ray_cast(Vector((1.3, y, z)), Vector((-1, 0, 0)))
        return h[0], h[1]

    righe_ = []
    for (y, z), b, c in ALETTA:  # la seconda e' uguale, piu' in basso: sporge quanto la prima dalla sua pelle
        q0, q1 = tocca(y, z)[0], tocca(y, z - giu)[0]
        righe_.append((y, z - giu, b[0] + q1.x - q0.x, b[1], b[2] - giu, c))
    G = filo(righe_, passo=.0058)
    SP, FL = .0030, .021  # spessore della lama, altezza della piastra
    p = Pezzo()
    anelli, basi = [], []
    for g in G:
        R, n = tocca(g[0], g[1])
        E = Vector(g[2:5])
        alto = g[5]
        e = Vector((E.x - R.x, E.y - R.y, 0)).normalized()  # in fuori, lungo la lama
        u = (E - R).length
        z = lambda s: R.z + (E.z - R.z) * s / u
        fuori_ = lambda s, dz: R + e * s + Vector((0, 0, z(s) - R.z + dz))
        r = min(.0045, alto * .45, u * .3)
        pend_ = .10  # il bordo si apre un poco verso fuori
        L = []
        for q, k in ((FL, -.0010), (FL, .0012), (FL - .0008, .0020), (.012, .0020), (.0062, .0020)):  # piastra, dal basso
            c, nn = tocca(g[0], g[1] - q)
            L.append(c + nn * k)
        nn = n
        L.append(fuori_(.0032, -.0022))
        L.append(fuori_(.0062, 0))
        for s in (.35, .7):
            L.append(fuori_(.0062 + (u - r - .0062) * s, 0))
        for a in (0, 22, 45, 68, 90):  # sotto, girando verso l'alto
            a = math.radians(a)
            L.append(fuori_(u - r + r * math.sin(a), r * (1 - math.cos(a))))
        su = max(alto - r, .0002)
        for s in (.5, .92):
            L.append(fuori_(u + pend_ * su * s, r + (su - .0008) * s))
        L.append(fuori_(u + pend_ * su - .0007, alto))
        L.append(fuori_(u + pend_ * su - SP + .0009, alto))
        L.append(fuori_(u + pend_ * su - SP + .0001, max(alto - .0008, SP + .0004)))
        r2 = max(min(r, alto - SP) * .7, .0002)
        L.append(fuori_(u + pend_ * su * .4 - SP, max(r2 + (alto - r2 - .0008) * .4, SP + .0003)))
        for a in (68, 45, 22, 0):
            a = math.radians(a)
            L.append(fuori_(u - SP - r2 + r2 * math.sin(a), SP + r2 * (1 - math.cos(a)) * .9))
        for s in (.66, .33):
            L.append(fuori_(.001 + (u - SP - r2) * s, SP))
        L.append(fuori_(-.0012, SP))
        anelli.append(p.punti(L))
    for a, b in zip(anelli, anelli[1:]):
        p.fascia(a, b, 0)
    # capi chiusi: la striscia che segue la lama, fatta a triangoli che non escono dal contorno
    from mathutils.geometry import delaunay_2d_cdt
    for a in (anelli[0], anelli[-1]):
        Q = [Vector(p.V[k]) for k in a]
        e = (Q[13] - Q[5])
        e = Vector((e.x, e.y, 0)).normalized()
        D2 = [Vector(((q - Q[5]).dot(e), q.z)) for q in Q]
        nq = len(Q)
        vv, _, ff, orig, _, _ = delaunay_2d_cdt(D2, [(i, (i + 1) % nq) for i in range(nq)], [], 1, 1e-7)
        for f in ff:
            t = tuple(a[orig[k][0]] for k in f)
            if len(set(t)) == 3:
                p.F.append(t)
                p.M.append(0)
    # quattro viti sulla piastra
    for t in (.07, .36, .66, .955):
        g = G[int(t * (len(G) - 1))]
        c, n = tocca(g[0], g[1] - .0125)
        c = c + n * .0019
        a1 = n.orthogonal().normalized()
        a2 = n.cross(a1)
        giri = [p.punti([c + n * h + (a1 * math.sin(q) + a2 * math.cos(q)) * r for q in (2 * math.pi * j / 18 for j in range(18))])
                for h, r in ((-.0004, .0050), (.0012, .0050), (.0022, .0043), (.0025, .0034), (.0025, .0021), (.0012, .0019))]
        for a, b in zip(giri, giri[1:]):
            p.fascia(a, b, 1)
        for r in (giri[0], giri[-1]):
            p.F.append(tuple(r))
            p.M.append(1)
    ob = bpy.data.objects.new(nome, p.mesh(nome[4:], [CARBONIO, ACCIAIO], False, 33))
    raccolta.objects.link(ob)
    ob.modifiers.new('specchio', 'MIRROR').use_mirror_merge = False
    return {'triangoli': 2 * sum(len(f) - 2 for f in p.F)}


ALETTE = [fai_alette(), fai_alette('gtn_alette_sotto', .112)]


# --- APERTURE del cofano e dei parafanghi, chiusure e gancio traino.
# La zona toccata viene rifatta con una maglia piu' fitta appoggiata sulla stessa pelle, poi si alza o si abbassa dove serve.
def a_pezzi(fn, Q, quanti=4000):
    Q = np.asarray(Q, float).reshape(-1, 2)
    return np.concatenate([fn(Q[a:a + quanti]) for a in range(0, len(Q), quanti)]) if len(Q) else np.zeros(0)


def lontano_da(Q, C, chiuso):
    C = np.asarray(C, float)[:, :2]
    tieni = np.linalg.norm(C - np.roll(C, 1, 0), axis=1) > 1e-7  # niente punti doppi
    tieni[0] = tieni[0] or not chiuso
    C = C[tieni]
    return a_pezzi(lambda q: distanza(q, C, chiuso), Q)


def sta_dentro(Q, C):
    return a_pezzi(lambda q: dentro(q, C), Q)


def col_segno(Q, C):  # distanza dal contorno, negativa dentro
    d = lontano_da(Q, C, True)
    return np.where(sta_dentro(Q, C), -d, d)


def morbido(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def tabella(T, y):
    # curva morbida che non fa onde tra un punto e l'altro
    X, V = np.array([a for a, _ in T], float), np.array([b for _, b in T], float)
    if len(X) < 3:
        return np.interp(y, X, V)
    h, d = np.diff(X), np.diff(V) / np.diff(X)
    m = np.zeros(len(X))
    w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
    si = d[:-1] * d[1:] > 0
    m[1:-1][si] = ((w1 + w2)[si]) / (w1[si] / d[:-1][si] + w2[si] / d[1:][si])
    m[0], m[-1] = d[0], d[-1]
    y = np.clip(np.asarray(y, float), X[0], X[-1])
    i = np.clip(np.searchsorted(X, y) - 1, 0, len(h) - 1)
    t = (y - X[i]) / h[i]
    return ((1 + 2 * t) * (1 - t) ** 2 * V[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * V[i + 1] + t * t * (t - 1) * h[i] * m[i + 1])


def giro_orario(C):  # sempre antiorario
    C = np.asarray(C, float)[:, :2]
    a = (C[:, 0] * np.roll(C[:, 1], -1) - np.roll(C[:, 0], -1) * C[:, 1]).sum()
    return C if a > 0 else C[::-1]


def scosta(C, d, chiuso=True):  # contorno spostato di d (verso fuori se antiorario)
    T = np.roll(C, -1, 0) - np.roll(C, 1, 0) if chiuso else np.gradient(C, axis=0)
    N = np.stack([T[:, 1], -T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None]
    return C + N * d


def cerchio(cx, cy, a, b, n):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.stack([cx + a * np.cos(t), cy + b * np.sin(t)], 1)


def smussato(d, r):  # quanto scende il bordo tondo a distanza d dallo spigolo
    d = np.clip(d, 0, r) if np.isscalar(r) else np.minimum(np.maximum(d, 0), r)
    return r - np.sqrt(np.maximum(r * r - (r - d) ** 2, 0))


def intero(ob):  # tutto il pezzo, non solo meta'
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev)
    norme = [tuple(n.vector) for n in ev.data.corner_normals]
    me.normals_split_custom_set(norme)
    vecchia = ob.data
    ob.modifiers.clear()
    ob.data = me
    bpy.data.meshes.remove(vecchia)


def vista(a):  # come si guarda il fianco: a = 0 dritto di lato, piu' grande = da piu' in alto. Da' piano (u, v), distanza e ritorno
    c, s = math.cos(a), math.sin(a)
    return (lambda p: (p[1], p[2] * c - p[0] * s)), (lambda p: p[0] * c + p[2] * s), (lambda u, v, h: Vector((h * c - v * s, u, v * c + h * s)))


def rifai(ob, da_rifare, quota, linee, buchi=(), passo=None, colore=None, materiali=(), pareti=(), asse='z', campo=.010, soglia=None, solo=(), via=None):
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import delaunay_2d_cdt
    from mathutils.interpolate import poly_3d_calc
    from mathutils.kdtree import KDTree

    if asse == 'z':
        piano, alto, spazio = (lambda c: (c[0], c[1])), (lambda c: c[2]), (lambda u, v, h: Vector((u, v, h)))
    elif asse != 'y':  # di lato, guardando da un po' piu' in alto: asse = inclinazione in radianti
        piano, alto, spazio = vista(asse)
    else:
        piano, alto, spazio = (lambda c: (c[0], c[2])), (lambda c: -c[1]), (lambda u, v, h: Vector((u, -h, v)))
    su = spazio(0, 0, 1)
    me0 = ob.data
    V = [v.co.copy() for v in me0.vertices]
    F = [tuple(p.vertices) for p in me0.polygons]
    NC = [[Vector(me0.corner_normals[k].vector) for k in p.loop_indices] for p in me0.polygons]
    MA = [p.material_index for p in me0.polygons]
    U = np.array([piano(v) for v in V])
    si = da_rifare(U)
    togli = {i for i, f in enumerate(F) if (all if asse in ('z', 'y') else any)(si[k] for k in f) and (me0.polygons[i].normal.dot(su) > .15 or me0.polygons[i].area < 1.5e-6)}
    orig = sorted(i for i in togli if me0.polygons[i].area > 1e-9 and me0.polygons[i].normal.dot(su) > .15)
    sotto = BVHTree.FromPolygons(V, [F[i] for i in orig])
    tutta = BVHTree.FromPolygons(V, F)

    def pelle(Q, albero=sotto, indici=orig):  # altezza e normale della pelle liscia sotto ai punti
        H, N = np.full(len(Q), np.nan), np.zeros((len(Q), 3))
        for i, (u, v) in enumerate(Q):
            c, _, f, _ = albero.ray_cast(spazio(u, v, 6), -su)
            if c is None:
                continue
            f = indici[f] if indici is not None else f
            K = [V[k] for k in F[f]]
            w = poly_3d_calc(K, c)
            n = sum((a * q for q, a in zip(NC[f], w)), Vector()).normalized()
            q = sum((a * (c - (c - k).dot(m) * m) for k, m, a in zip(K, NC[f], w)), Vector())
            m = .75 * min(max((n.dot(su) - .45) / .35, 0), 1) if asse == 0 else 0 if asse not in ('z', 'y') else .75  # di lato si resta di piu' sulle facce di partenza
            c = c * (1 - m) + q * m
            # la correzione sposta un filo anche in pianta: si torna sulla verticale
            du, dv = u - piano(c)[0], v - piano(c)[1]
            a, b = piano(n)
            H[i], N[i] = alto(c) - (a * du + b * dv) / max(n.dot(su), .05), n
        return H, N

    # bordo della zona tolta
    lati = {}
    for i in togli:
        f = F[i]
        for a, b in zip(f, f[1:] + f[:1]):
            lati[frozenset((a, b))] = lati.get(frozenset((a, b)), 0) + 1
    lati = [tuple(e) for e, k in lati.items() if k == 1]
    bordo = sorted({k for e in lati for k in e})
    posto = {k: i for i, k in enumerate(bordo)}
    P2, pieghe = [tuple(U[k]) for k in bordo], {}
    E2 = [(posto[a], posto[b]) for a, b in lati]
    for C, chiuso in linee:
        b = len(P2)
        P2.extend(map(tuple, C))
        E2.extend((b + i, b + (i + 1) % len(C)) for i in range(len(C) if chiuso else len(C) - 1))
    if asse not in ('z', 'y'):  # le pieghe della pelle di partenza restano dove sono
        tolte, spig = set(orig), {}
        for i in orig:
            f = F[i]
            for a, b in zip(f, f[1:] + f[:1]):
                spig.setdefault((min(a, b), max(a, b)), []).append(i)
        for (a, b), fs in spig.items():
            if len(fs) != 2 or me0.polygons[fs[0]].normal.dot(me0.polygons[fs[1]].normal) > math.cos(math.radians(5)):
                continue
            t = np.linspace(0, 1, max(int(np.linalg.norm(U[a] - U[b]) / .006), 1) + 1)[:, None]
            q = U[a] * (1 - t) + U[b] * t
            va = np.min([lontano_da(q, C, k) for C, k in linee], 0) > .0022
            ids = []
            for i, (p, k) in enumerate(zip(q, va)):
                v = a if i == 0 else b if i == len(q) - 1 else None
                if v in posto:
                    ids.append(posto[v])
                elif not k:
                    ids.append(None)
                else:
                    if v is None or v not in pieghe:
                        P2.append(tuple(p))
                        if v is not None:
                            pieghe[v] = len(P2) - 1
                        ids.append(len(P2) - 1)
                    else:
                        ids.append(pieghe[v])
            mezzi_ = np.min([lontano_da((q[1:] + q[:-1]) / 2, C, k) for C, k in linee], 0) > .0022
            E2.extend((i, j) for i, j, k in zip(ids, ids[1:], mezzi_) if i is not None and j is not None and k and i != j)
    lo, hi = U[bordo].min(0), U[bordo].max(0)
    for s in (.005, .0075, .012):
        nx, ny = int((hi[0] - lo[0]) / s) + 2, int((hi[1] - lo[1]) / (s * .866)) + 2
        G = np.array([(lo[0] + s * (i + .5 * (j % 2)), lo[1] + s * .866 * j) for j in range(ny) for i in range(nx)])
        p = passo(G) if passo else np.full(len(G), .012)
        G = G[(p >= s - 1e-6) & (p < {.005: .0075, .0075: .012, .012: 9}[s] - 1e-6)]
        if not len(G):
            continue
        G = np.array([q for q in G if sotto.ray_cast(spazio(q[0], q[1], 6), -su)[0]]).reshape(-1, 2)
        for B in buchi:
            G = G[~sta_dentro(G, B)] if len(G) else G
        for B in solo:
            G = G[sta_dentro(G, B)] if len(G) else G
        kd = KDTree(len(P2))
        for i, q in enumerate(P2):
            kd.insert((q[0], q[1], 0), i)
        kd.balance()
        P2.extend(tuple(q) for q in G if kd.find((q[0], q[1], 0))[2] > s * .62)
    vv, _, ff, ov, _, _ = delaunay_2d_cdt([Vector(p) for p in P2], E2, [], 0, 1e-7)
    Q = np.array([(v.x, v.y) for v in vv])
    cen = np.array([Q[list(f)].mean(0) for f in ff])
    ok = np.array([sotto.ray_cast(spazio(c[0], c[1], 6), -su)[0] is not None for c in cen])
    for B in buchi:
        ok &= ~sta_dentro(cen, B)
    for B in solo:
        ok &= sta_dentro(cen, B)
    ff = [tuple(f) for f, k in zip(ff, ok) if k]
    usati = sorted({k for f in ff for k in f})

    # la pelle di partenza ha triangoli lunghi e sottili: lontano dal bordo la si legge da una superficie liscia
    if campo:
        g_ = campo / 2
        ux, uy = np.arange(lo[0] - .05, hi[0] + .05, g_), np.arange(lo[1] - .05, hi[1] + .05, g_)
        XX, YY = np.meshgrid(ux, uy, indexing='ij')
        GQ = np.stack([XX.ravel(), YY.ravel()], 1)
        gh = np.array([(lambda h: alto(h) if h else np.nan)(sotto.ray_cast(spazio(q[0], q[1], 6), -su)[0]) for q in GQ])
        G2_ = np.pad(gh.reshape(XX.shape), 2, constant_values=np.nan)  # valore di mezzo tra i vicini: via le schegge
        with np.errstate(all='ignore'):
            import warnings
            warnings.simplefilter('ignore')
            fin = np.stack([G2_[2 + i:G2_.shape[0] - 2 + i, 2 + j:G2_.shape[1] - 2 + j] for i in range(-2, 3) for j in range(-2, 3)])
            pieni = np.isfinite(fin).all(0)
            gh = np.where(pieni.ravel(), np.nanmedian(fin, 0).ravel(), gh)
        si_ = np.isfinite(gh)
        med, sc = GQ[si_].mean(0), np.abs(GQ - GQ[si_].mean(0)).max()

        def base_(q):
            x, y = ((q - med) / sc).T
            return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3, x ** 4, x * x * y * y, y ** 4], 1)

        co, *_ = np.linalg.lstsq(base_(GQ[si_]), gh[si_], rcond=None)
        resto_ = np.where(si_, np.nan_to_num(gh) - base_(GQ) @ co, 0).reshape(XX.shape)
        peso_ = si_.astype(float).reshape(XX.shape)
        k_ = np.exp(-.5 * (np.arange(-8, 9) * g_ / campo) ** 2)
        k_ /= k_.sum()

        def sfuma(M):
            M = np.apply_along_axis(lambda r: np.convolve(r, k_, 'same'), 0, M)
            return np.apply_along_axis(lambda r: np.convolve(r, k_, 'same'), 1, M)

        LI = sfuma(resto_) / np.maximum(sfuma(peso_), 1e-6)
        orlo_ = np.array([(U[a], U[b]) for a, b in [(bordo[i], bordo[j]) for i, j in E2[:len(lati)]]])
        cerca = KDTree(3 * len(orlo_))
        for i, (a, b) in enumerate(orlo_):
            for j, q in enumerate((a, (a + b) / 2, b)):
                cerca.insert((q[0], q[1], 0), 3 * i + j)
        cerca.balance()
        grezza = pelle

        def cubica(q):  # spline cubica sulla griglia
            fx, fy = (q[:, 0] - ux[0]) / g_, (q[:, 1] - uy[0]) / g_
            ix, iy = np.clip(np.floor(fx).astype(int), 1, len(ux) - 3), np.clip(np.floor(fy).astype(int), 1, len(uy) - 3)
            tx, ty = fx - ix, fy - iy
            P_ = lambda t: ((1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6)
            wx, wy = P_(tx), P_(ty)
            return sum(wx[a] * wy[b] * LI[ix + a - 1, iy + b - 1] for a in range(4) for b in range(4)) + base_(q) @ co

        def pelle(Q, albero=sotto, indici=orig):
            Q = np.asarray(Q, float).reshape(-1, 2)
            H, N = grezza(Q, albero, indici)
            if indici is None:
                return H, N
            m = morbido((np.array([cerca.find((q[0], q[1], 0))[2] for q in Q]) - .010) / .025)
            e = .0005
            h = cubica(Q)
            gx, gy = (cubica(Q + (e, 0)) - cubica(Q - (e, 0))) / (2 * e), (cubica(Q + (0, e)) - cubica(Q - (0, e))) / (2 * e)
            n = np.stack([-gx, -gy, np.ones(len(Q))], 1) if asse == 'z' else np.stack([-gx, -np.ones(len(Q)), -gy], 1)
            n /= np.linalg.norm(n, axis=1)[:, None]
            H = np.where(np.isfinite(H), H * (1 - m) + h * m, H)
            N = N * (1 - m)[:, None] + n * m[:, None]
            N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
            return H, N

    def pendenza(Q, albero, indici):
        d = .0004
        r = []
        for e in ((d, 0), (0, d)):
            a, b = Q + e, Q - e
            ha, hb = pelle(a, albero, indici)[0], pelle(b, albero, indici)[0]
            q = ((quota(a, ha) - ha) - (quota(b, hb) - hb)) / (2 * d)
            r.append(np.where(np.isfinite(q), q, 0))
        return np.stack(r, 1)

    def inclina(n, g):  # normale della pelle dopo averla alzata con pendenza g
        a, b = piano(n)
        k = max(n.dot(su), .05)
        return spazio(a / k - g[0], b / k - g[1], 1).normalized()

    Qu = Q[usati]
    H, N = pelle(Qu)
    storti = ~np.isfinite(H)
    for i in np.where(storti)[0]:  # sul filo del bordo
        h0 = np.nanmean(H)
        if asse not in ('z', 'y'):  # di lato: si parte dalla profondita' del punto buono piu' vicino
            buoni = np.where(~storti)[0]
            h0 = H[buoni[((Qu[buoni] - Qu[i]) ** 2).sum(1).argmin()]]
        c, n, f, _ = sotto.find_nearest(spazio(Qu[i][0], Qu[i][1], h0))
        H[i], N[i] = alto(c), n
    Z = quota(Qu, H)
    PE = pendenza(Qu, sotto, orig)
    # i vecchi punti attorno seguono la stessa regola
    tenuti = [i for i in range(len(F)) if i not in togli]
    if via:
        butta = via(np.array([p.center for p in me0.polygons]))
        tenuti = [i for i in tenuti if not butta[i]]
    vivi = sorted({k for i in tenuti for k in F[i]})
    hv = np.array([alto(V[k]) for k in vivi])
    dz = quota(U[vivi], hv) - hv
    mossi = {k: d for k, d in zip(vivi, dz) if abs(d) > 1e-6}
    if mossi:
        ks = list(mossi)
        fuori_ = [tutta.ray_cast(spazio(*U[k], 6), -su)[0] for k in ks]
        ks = [k for k, c in zip(ks, fuori_) if c is not None and abs(alto(c) - alto(V[k])) < .0015]
        pm = pendenza(U[ks], tutta, None)
        mossi = {k: (mossi[k], g) for k, g in zip(ks, pm)}
    GV, GF, GM, GN, mappa = [], [], [], [], {}

    def vert(k):
        if k not in mappa:
            mappa[k] = len(GV)
            GV.append(V[k] + su * (mossi[k][0] if k in mossi else 0))
        return mappa[k]

    sul_bordo = {}
    for i in tenuti:
        GF.append(tuple(vert(k) for k in F[i]))
        GM.append(MA[i])
        for k, n in zip(F[i], NC[i]):
            n = inclina(n, mossi[k][1]) if k in mossi else n
            GN.append(n)
            if k in posto:
                sul_bordo[mappa[k]] = n
    nuovo, liscia_ = {}, {}
    for k, h, n, g in zip(usati, Z, N, PE):
        vecchi = [bordo[i] for i in ov[k] if i < len(bordo)]
        if vecchi:
            nuovo[k] = vert(vecchi[0])
            liscia_[k] = sul_bordo.get(nuovo[k], Vector(n))
        else:
            nuovo[k] = len(GV)
            GV.append(spazio(Q[k][0], Q[k][1], h))
            liscia_[k] = inclina(Vector(n), g)
    base = len(me0.materials)
    facce_n, attorno = [], {}
    SO = soglia(Q) if soglia else np.full(len(Q), .93)  # oltre questo scarto tra faccia e pelle lo spigolo resta vivo
    tinte = colore(np.array([Q[list(f)].mean(0) for f in ff])) if colore else np.zeros(len(ff), int)
    for f, t in zip(ff, tinte):
        a, b, c = (GV[nuovo[k]] for k in f)
        n = (b - a).cross(c - a)
        if n.dot(su) < 0:
            f, n = f[::-1], -n
        if n.length < 1e-13:
            n = Vector(su) * 1e-12
        facce_n.append((f, n, base + t - 1 if t else 0))
        for k in f:
            attorno.setdefault(k, []).append(n)
    for f, n, t in facce_n:
        GF.append(tuple(nuovo[k] for k in f))
        GM.append(t)
        d = n.normalized()
        for k in f:
            if liscia_[k].dot(d) > SO[k]:
                GN.append(liscia_[k])
            else:
                m = sum((q for q in attorno[k] if q.normalized().dot(d) > .85), Vector())
                GN.append(m.normalized() if m.length > 1e-15 else d)
    # pareti dei buchi: scendono dritte dal contorno
    for C, fondo, tinta, *segno in pareti:
        segno = segno[0] if segno else 1
        C = np.asarray(C)
        kd = KDTree(len(usati))
        for i, k in enumerate(usati):
            kd.insert((Q[k][0], Q[k][1], 0), i)
        kd.balance()
        ids = []
        for q in C:
            _, i, d = kd.find((q[0], q[1], 0))
            assert d < 2e-5 or asse not in ('z', 'y'), d
            ids.append(nuovo[usati[i]] if d < 2e-5 else None)
        basso = fondo(C)
        no = -(scosta(C, 1) - C) * segno
        file = [ids]
        for t in (.25, .6, 1):
            b = len(GV)
            for q, i, z in zip(C, ids, basso):
                h = alto(GV[i]) if i is not None else z  # fuori dalla pelle: niente parete
                GV.append(spazio(q[0], q[1], h + (z - h) * t))
            file.append(list(range(b, b + len(C))))
        n3 = [spazio(a, b, 0).normalized() for a, b in no]
        for A, B in zip(file, file[1:]):
            for i in range(len(C)):
                j = (i + 1) % len(C)
                if ids[i] is None or ids[j] is None:
                    continue
                q, nn = [A[i], A[j], B[j], B[i]], [n3[i], n3[j], n3[j], n3[i]]
                a, b, c = GV[q[0]], GV[q[1]], GV[q[2]]
                if (b - a).cross(c - a).dot(nn[0]) < 0:
                    q, nn = q[::-1], nn[::-1]
                GF.append(tuple(q))
                GM.append(base + tinta - 1 if tinta else 0)
                GN.extend(nn)
    me = bpy.data.meshes.new(me0.name)
    me.from_pydata(GV, [], GF)
    for m in list(me0.materials) + list(materiali):
        me.materials.append(m)
    me.polygons.foreach_set('material_index', GM)
    me.polygons.foreach_set('use_smooth', [True] * len(GF))
    me.update()
    me.normals_split_custom_set([tuple(n) for n in GN])
    ob.data = me
    bpy.data.meshes.remove(me0)
    return len(ff)


# Bocca presa dalle foto dall'alto della GT3 R vera: davanti quasi dritta, poi si allarga fino al parabrezza.
# bordo, meta' (x, y) e quanto si alza il labbro li' attorno
LABBRO = [(0, -1.805, .0150), (.06, -1.8045, .0150), (.12, -1.802, .0148), (.18, -1.797, .0143), (.235, -1.787, .0135), (.275, -1.7705, .0128), (.303, -1.744, .0122), (.322, -1.710, .0118),
          (.345, -1.655, .0115), (.368, -1.597, .0115), (.395, -1.530, .0115), (.422, -1.460, .0118), (.455, -1.370, .0120), (.489, -1.280, .0120), (.522, -1.190, .0112), (.553, -1.100, .0095),
          (.578, -1.010, .0065), (.596, -.940, .0030), (.606, -.900, .0010), (.6145, -.864, 0), (.6225, -.829, 0)]
LABBRO_D = [(0, 1), (.008, .85), (.025, .66), (.040, .48), (.060, .28), (.080, .12), (.105, 0)]
RAMPA = [(-1.531, .4145), (-1.523, .480), (-1.514, .550), (-1.503, .606), (-1.488, .645), (-1.468, .677), (-1.440, .704), (-1.410, .723), (-1.370, .741), (-1.330, .754),
         (-1.280, .768), (-1.240, .779), (-1.200, .789), (-1.150, .801), (-1.100, .811), (-1.050, .819), (-1.000, .827), (-.80, .85)]
FIANCO = [(-1.81, .30), (-1.77, .52), (-1.73, .635), (-1.70, .662), (-1.65, .684), (-1.60, .697), (-1.54, .713), (-1.48, .730), (-1.40, .752)]
FIANCO_P = [(-1.76, 12), (-1.73, 8), (-1.70, 6.0), (-1.65, 4.3), (-1.60, 3.5), (-1.55, 3.0), (-1.40, 2.6)]
SPALLA_C = [(-1.48, .045), (-1.40, .060), (-1.30, .072), (-1.20, .080), (-1.00, .085)]
RADIATORE = (-1.538, .418, .50)  # y, z, pendenza del pannello in fondo alla bocca
CONDOTTO = [(-.284, -1.9335), (-.378, -1.9085), (-.4400, -1.7110), (-.3420, -1.7245)]  # presa accanto: davanti dentro, davanti fuori, dietro fuori, dietro dentro
CONDOTTO_F = .058
TAPPO_C, TAPPO_N, TAPPO_R = Vector((-.261, -1.332, .716)), Vector((-.385, -.36, 1)).normalized(), .075

def apri_cofano():
    ob = bpy.data.objects['gtn_cofano']
    intero(ob)
    orlo = filo([p[:2] for p in COFANO], [i for i, p in enumerate(COFANO) if p[2]], .004)
    orlo = np.vstack([orlo, (orlo * (-1, 1))[::-1]])
    lab = filo(LABBRO, passo=.005)
    k_ = int(((orlo - (.7177, -.7300)) ** 2).sum(1).argmin())
    meta_ = orlo[:len(orlo) // 2]
    davanti_c, dietro_c = meta_[:k_ + 1], meta_[k_:]
    CL, AL = lab[:, :2], lab[:, 2]
    pol = np.vstack([CL, [(.6252, -.817), (.640, -.75), (.640, -.60), (-.01, -.6), (-.01, -1.805)]])
    rim = cerchio(-.268, -1.3395, .0885, .0835, 120)
    e1 = TAPPO_N.cross(Vector((0, 1, 0))).normalized()
    e2 = TAPPO_N.cross(e1)
    anello = np.array([tuple((TAPPO_C + (e1 * math.cos(t) + e2 * math.sin(t)) * TAPPO_R)[:2]) for t in np.linspace(0, 2 * np.pi, 96, endpoint=False)])
    anello = giro_orario(anello)
    giri_ = []
    for k, p1 in enumerate(CONDOTTO):  # angoli tondi
        p1, p0, p2 = np.array(p1), np.array(CONDOTTO[k - 1]), np.array(CONDOTTO[(k + 1) % 4])
        a, b = p1 + (p0 - p1) / np.linalg.norm(p0 - p1) * .013, p1 + (p2 - p1) / np.linalg.norm(p2 - p1) * .013
        giri_ += [a * (1 - s) ** 2 + p1 * 2 * s * (1 - s) + b * s * s for s in np.linspace(0, 1, 7)]
    giri_ = np.array(giri_)
    tri = giro_orario(ripassa(np.vstack([giri_, giri_[:1]]), .004)[:-1])
    asse_c = np.array(CONDOTTO[2]) + CONDOTTO[3] - CONDOTTO[0] - CONDOTTO[1]
    lungo_c = np.linalg.norm(asse_c) / 2
    asse_c = asse_c / np.linalg.norm(asse_c)
    capo_c = (np.array(CONDOTTO[0]) + CONDOTTO[1]) / 2
    tondo_ = cerchio(.262, -1.338, .102, .102, 130)
    # fondo: rettangolo con gli angoli tondi, davanti finisce sotto al labbro
    rad = contorno([(0, -1.531, 0), (.15, -1.531, 0), (.262, -1.531, 0), (.2880, -1.5385, 0), (.2990, -1.5640, 0), (.3000, -1.62, 0), (.3000, -1.82, 0)], False, .005)
    rad = rad[(CL[:, 0].max() > rad[:, 0])]
    rad2 = np.vstack([(rad * (-1, 1))[::-1], rad[1:]])

    def bocca(Q, b):
        q = np.abs(Q) * (1, -1)
        A = np.zeros(len(q))  # altezza del labbro nel punto piu' vicino del bordo, senza scatti tra un punto e l'altro
        D_ = CL[1:] - CL[:-1]
        for a in range(0, len(q), 4000):
            w = q[a:a + 4000, None] - CL[None, :-1]
            tt = np.clip((w * D_).sum(2) / (D_ * D_).sum(1), 0, 1)
            j = ((w - tt[..., None] * D_[None]) ** 2).sum(2).argmin(1)
            tj = tt[np.arange(len(j)), j]
            A[a:a + 4000] = AL[j] * (1 - tj) + AL[j + 1] * tj
        d = lontano_da(q, CL, False)
        dentro_ = sta_dentro(q, pol)
        y = q[:, 1]
        t = morbido((y + 1.50) / .10)
        r = .003 * (1 - t) + 1e-9
        fuori_ = b + A * tabella(LABBRO_D, d) - smussato(d, r)
        base = np.where(y < -1.531, RADIATORE[1] + (RADIATORE[0] - y) * RADIATORE[2], tabella(RAMPA, y))
        basso_ = b - .009
        base = np.where(y < -1.531, base, np.minimum(base, basso_) - .003 * np.maximum(1 - np.abs(base - basso_) / .012, 0) ** 2)
        lato_ = np.abs(Q[:, 0])
        valle = np.interp(y, CL[:, 1], CL[:, 0]) - .085  # due avvallamenti ai lati, col dorso in mezzo
        base = base - np.where(y < -1.531, 0, .016 * morbido((y + 1.52) / .10) * (1 - morbido((y + 1.30) / .20)) * np.exp(-((lato_ - valle) / .055) ** 2))
        largo_ = .026 + .050 * morbido((-1.06 - y) / .22)
        base = base + .0045 * morbido((y + 1.34) / .16) * (1 - morbido((lato_ - .145) / largo_ + .5))
        u = d
        muro = tabella(FIANCO, y) - tabella(FIANCO_P, y) * u
        k = .07
        m1 = np.maximum(base, muro) + k / 4 * np.maximum(1 - np.abs(base - muro) / k, 0) ** 2
        cresta = b + A
        m1 = np.minimum(m1, cresta - .003)
        m2 = base + (cresta - base) * (1 - morbido(u / tabella(SPALLA_C, y)))
        giu = m1 * (1 - t) + m2 * t
        return np.where(dentro_, np.where(u < .0004, np.maximum(giu, fuori_) * 0 + fuori_, giu), fuori_)

    def quota(Q, b):
        Q = np.asarray(Q, float)
        z = b + (bocca(Q, b) - b) * morbido((lontano_da(Q, orlo, True) - .018) / .045)
        # bocchettone, solo da un lato
        d = col_segno(Q, rim)
        n = np.asarray(TAPPO_N)
        piatto = TAPPO_C.z - ((Q - np.array(TAPPO_C[:2])) @ n[:2]) / n[2]
        da = np.maximum(col_segno(Q, anello), 0)
        k = np.clip(-d / np.maximum(-d + da, 1e-6), 0, 1)
        z = np.where(d < 0, z * (1 - k) + piatto * k, z - smussato(d, .0025) * 0)
        z = z - np.where(d < 0, 0, .0008 * np.clip(1 - d / .0025, 0, 1) ** 2)
        # presa a triangolo
        d = col_segno(Q, tri)
        da_ = []
        for p1, p2 in ((CONDOTTO[0], CONDOTTO[1]), (CONDOTTO[3], CONDOTTO[2])):
            v_ = np.array(p2) - p1
            da_.append(((Q - p1) @ np.array([-v_[1], v_[0]])) / np.linalg.norm(v_))
        s = np.clip(da_[0] / np.where(np.abs(da_[0] - da_[1]) > 1e-9, da_[0] - da_[1], 1), 0, 1)
        fondo = z - CONDOTTO_F * (1 - (1 - s) ** 1.7) * np.where(d < 0, 1, 0)
        fondo = fondo + np.minimum(.006, (z - fondo) * .5) * np.clip(1 + d / .009, 0, 1) ** 2  # piede tondo
        profondo = np.clip(s * 1.4, 0, 1)
        z = np.where(d < -.0004, fondo, z - smussato(d, .0018) * profondo)
        # tappo chiuso dall'altro lato: solo una riga
        d = lontano_da(Q, tondo_, True)
        z = z - .0018 * np.clip(1 - d / .0009, 0, 1)
        return z

    def da_rifare(Q):
        lato_ = np.abs(Q) * (1, -1)
        vicino_vetro = lontano_da(lato_, dietro_c, False)
        return sta_dentro(Q, orlo) & (vicino_vetro > .00385) & (lontano_da(lato_, davanti_c, False) > .014)

    def passo(Q):
        q = np.abs(Q) * (1, -1)
        d = lontano_da(q, CL, False)
        ins = sta_dentro(q, pol)
        p = np.full(len(Q), .012)
        p[(d < .06)] = .0075
        p[ins & (d < .125) & (q[:, 1] < -1.18)] = .005
        p[ins & (d < .055) & (q[:, 1] < -1.25)] = .005
        p[ins & (q[:, 1] < -1.44) & (q[:, 1] > -1.55)] = .005
        p[np.abs(col_segno(Q, rim)) < .012] = .005
        p[sta_dentro(Q, rim)] = .005
        p[np.abs(col_segno(Q, tri)) < .010] = .005
        p[sta_dentro(Q, tri) & (p > .0075)] = .0075
        return p

    linee = []
    tutto = np.vstack([(CL * (-1, 1))[::-1], CL[1:]])
    T = np.gradient(tutto, axis=0)
    NO = np.stack([T[:, 1], -T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None]
    if NO[len(NO) // 2][1] > 0:
        NO = -NO  # verso fuori
    for d in (.0105, .0065, .0040, .0028, .0018, .0010, .0004, 0, -.0008, -.0035):
        q = tutto + NO * d
        linee.append((q, False))
    linee.append((rad2[sta_dentro(np.abs(rad2) * (1, -1), pol) & (lontano_da(np.abs(rad2) * (1, -1), CL, False) > .0045)], False))
    for d in (.0060, .0030, .0016, .0006, 0):
        linee.append((scosta(giro_orario(rim), d), True))
    linee.append((anello, True))
    c_ = np.array(TAPPO_C[:2])
    an = np.arctan2(*(anello - c_).T[::-1])
    od = np.argsort(an)
    for k in (.06, .18, .38, .6, .82):
        q = giro_orario(rim)
        a = np.arctan2(*(q - c_).T[::-1])
        r = np.interp(a, an[od], np.linalg.norm(anello - c_, axis=1)[od], period=2 * np.pi)
        linee.append((q * (1 - k) + (c_ + np.stack([np.cos(a), np.sin(a)], 1) * r[:, None]) * k, True))
    for y in (-1.5270, -1.5230, -1.5190, -1.5145, -1.5095, -1.5040, -1.4975):
        x = np.arange(-.40, .4001, .005)
        q = np.stack([x, np.full(len(x), y) - .10 * np.maximum(np.abs(x) - .25, 0)], 1)
        q = q[lontano_da(np.abs(q) * (1, -1), CL, False) > .014]
        linee.append((q[np.abs(q[:, 0]) < .335], False))
    for d in (.0028, .0014, .0005, 0, -.0007):
        linee.append((scosta(tri, d), True))
    for d in (.0009, 0, -.0009):
        linee.append((scosta(tondo_, d), True))
    rad_pol = np.vstack([rad2, [(.30, -1.9), (-.30, -1.9)]])

    def colore(Q):
        q = np.abs(Q) * (1, -1)
        nero = sta_dentro(Q, rad_pol) & sta_dentro(q, pol) & (lontano_da(q, CL, False) > .0008)
        riga_ = lontano_da(Q, tondo_, True) < .0008
        buco = (col_segno(Q, tri) < -.0006) & ((Q - capo_c) @ asse_c > lungo_c * .62)
        return np.where(nero | buco, 1, np.where(riga_, 2, 0))

    v = np.array([-asse_c[1], asse_c[0]])
    c = capo_c + asse_c * lungo_c * .62
    linee.append((np.array([c + v * s for s in np.linspace(-.0425, .0425, 18)]), False))
    def soglia(Q):  # morbida solo sulle pareti e sul pavimento della bocca
        q = np.abs(Q) * (1, -1)
        larga = sta_dentro(q, pol) & (lontano_da(q, CL, False) > .0006) & (lontano_da(Q, tondo_, True) > .004) & (col_segno(Q, rim) > .008)
        return np.where(larga, .72, .93)

    n = rifai(ob, da_rifare, quota, linee, [anello], passo, colore, [BUIO, FUGA], soglia=soglia)
    # pavimento della bocca in carbonio nero, fino al parabrezza
    me = ob.data
    me.materials.append(CARBONIO)
    cc = np.array([p.center[:2] for p in me.polygons])
    qq = np.abs(cc) * (1, -1)
    for p, ins in zip(me.polygons, sta_dentro(qq, pol)):
        if ins and p.material_index == 0 and p.normal.z > -.3:
            p.material_index = len(me.materials) - 1

    # rete del radiatore, a nido d'ape come le altre griglie, con la sua cornice
    y0, z0, pe = RADIATORE
    v_ = Vector((0, -1, pe)).normalized()
    n_ = Vector((0, pe, 1)).normalized()
    O = Vector((0, y0, z0))
    davanti = CL[(CL[:, 0] < .3005)]
    davanti = np.vstack([(davanti * (-1, 1))[::-1], davanti[1:]]) + (0, .0025)
    lati_ = rad2[rad2[:, 1] > np.interp(np.abs(rad2[:, 0]), CL[:, 0], CL[:, 1]) + .004]
    lati_ = np.stack([lati_[:, 0], np.minimum(lati_[:, 1], -1.5325)], 1)
    giro = np.vstack([lati_, davanti[::-1]])
    giro = giro_orario(ripassa(np.vstack([giro, giro[:1]]), .006)[:-1])
    S = math.sqrt(1 + pe * pe)
    piano = lambda C: np.stack([C[:, 0], (y0 - C[:, 1]) * S], 1)
    G1 = giro_orario(piano(giro))
    p = Pezzo()
    nel = lambda C, h: p.punti([O + Vector((a, 0, 0)) + v_ * b + n_ * h for a, b in C])
    G2 = scosta(liscia(np.vstack([G1, G1[:1]]), 10)[:-1], -.010)
    a_, b_, c_, d_ = nel(scosta(G1, -.0012), .001), nel(scosta(G1, -.0012), .0085), nel(G2, .0085), nel(G2, .001)
    for A, B in ((a_, b_), (b_, c_), (c_, d_)):
        p.fascia(A, B, 0)
    R = .0092
    lo, hi = G2.min(0), G2.max(0)
    for i in range(int(lo[0] / (1.5 * R)) - 1, int(hi[0] / (1.5 * R)) + 2):
        for j in range(int(lo[1] / (R * 3 ** .5)) - 1, int(hi[1] / (R * 3 ** .5)) + 2):
            c = np.array([i * 1.5 * R, (j + (.5 if i % 2 else 0)) * R * 3 ** .5])
            giri = []
            for raggio in (1, .82, .80):
                q = np.array([c + R * raggio * np.array([math.cos(k * math.pi / 3), math.sin(k * math.pi / 3)]) for k in range(6)])
                giri.append(q)
            ins = sta_dentro(giri[0], G2)
            if not ins.any():
                continue
            if not ins.all():
                for g in giri:
                    for k in np.where(~sta_dentro(g, G2))[0]:
                        g[k] = G2[((G2 - g[k]) ** 2).sum(1).argmin()]
            A, B, C_ = nel(giri[0], .0060), nel(giri[1], .0056), nel(giri[2], .0010)
            p.fascia(A, B, 0)
            p.fascia(B, C_, 0)
    g = bpy.data.objects.new('gtn_radiatore', p.mesh('radiatore', [GRIGLIA]))
    raccolta.objects.link(g)

    # bocchettone: anello, pozzetto e tappo, inclinati come sulla guida
    p = Pezzo()
    q = p.tornio
    q([(-.0030, .0765), (.0012, .0757), (.0022, .0745), (.0024, .0700), (.0016, .0680), (-.0020, .0672), (-.0200, .0662), (-.0206, .0650), (-.0206, .0550), (-.0200, .0540)], 72, 0, False)
    q([(-.0200, .0540), (-.0150, .0535), (-.0138, .0520), (-.0134, .0440), (-.0142, .0425), (-.0142, .0300), (-.0134, .0290), (-.0134, 0)], 72, 1, False)
    for k in range(6):
        a = math.radians(60 * k + 20)
        c = (.0596 * math.sin(a), .0596 * math.cos(a))
        giri = [p.punti([(h, c[0] + r * math.sin(w), c[1] + r * math.cos(w)) for w in (2 * math.pi * j / 16 for j in range(16))])
                for h, r in ((-.0208, .0040), (-.0186, .0040), (-.0178, .0034), (-.0176, .0021), (-.0186, .0019))]
        for A, B in zip(giri, giri[1:]):
            p.fascia(A, B, 2)
        p.F.append(tuple(giri[-1]))
        p.M.append(2)
    # maniglia del tappo
    m1 = [p.punti([(h, a, b) for a, b in scosta(cerchio(0, 0, .0275, .0062, 40), -r)]) for h, r in ((-.0140, 0), (-.0075, 0), (-.0062, .0006), (-.0058, .0018))]
    for A, B in zip(m1, m1[1:]):
        p.fascia(A, B, 2)
    p.F.append(tuple(m1[-1]))
    p.M.append(2)
    X, Y = Vector(TAPPO_N), e1
    W = X.cross(Y)
    p.V = [tuple(TAPPO_C + X * a + Y * b + W * c) for a, b, c in p.V]
    ob2 = bpy.data.objects.new('gtn_bocchettone', p.mesh('bocchettone', [SCUDO, CAMPANA, ACCIAIO], False, 33))
    raccolta.objects.link(ob2)
    return {'facce_nuove': n, 'triangoli': sum(len(f.vertices) - 2 for f in ob.data.polygons), 'rete': sum(len(f.vertices) - 2 for f in g.data.polygons)}


BOCCA_COFANO = apri_cofano()

def fai_montanti():  # dentro la bocca del paraurti: due larghi ai lati del radiatore e due sottili in mezzo
    p = Pezzo()
    for x0, m, avanti in ((.395, .0105, .058), (.128, .0045, .040)):
        for s in (1, -1):
            anelli = []
            for z in np.linspace(.104, .3400, 13):
                y0 = curva(FONDO_GRIGLIA, x0)
                a = avanti * (.55 + .45 * gradino((z - .11) / .09))
                x_ = x0 - .010 * gradino((z - .11) / .25)  # un po' inclinati verso il centro
                r = min(m * .9, .005)
                L = [(-m, .012), (-m, -a + r)] + [(-m + r - r * math.cos(math.radians(g)), -a + r - r * math.sin(math.radians(g))) for g in (30, 60, 90)]
                L += [(-u, v) for u, v in L[::-1]]
                pe = -.30 if x0 > .3 else -.08  # girati come il muso
                anelli.append(p.punti([(s * (x_ + u), y0 + v - pe * u, z) for u, v in L]))
            for A, B in zip(anelli, anelli[1:]):
                p.fascia(A, B, 0)
    ob = bpy.data.objects.new('gtn_montanti', p.mesh('montanti', [CARBONIO]))
    raccolta.objects.link(ob)
    return len(p.F)


MONTANTI = fai_montanti()


# --- SFOGHI sui parafanghi, chiusure e gancio traino, dalle foto della GT3 R 2026. Senza scritte ne' marchi.
ROSSO = materiale('gtn_rosso', (0.55, 0.010, 0.012), 0.35)
ROSSO.diffuse_color = (.62, .03, .03, 1)
SFOGO = [(.650, -1.412), (.700, -1.050), (.876, -1.050), (.902, -1.200), (.897, -1.330), (.868, -1.420), (.770, -1.452)]  # contorno in pianta, x > 0
LAMELLE = [-1.352, -1.277, -1.202, -1.127, -1.060]  # dove finisce ognuna


def alberi(*nomi):
    from mathutils.bvhtree import BVHTree
    V, F = [], []
    for n in nomi:
        me = bpy.data.objects[n].data
        b = len(V)
        V += [v.co.copy() for v in me.vertices]
        F += [tuple(b + k for k in p.vertices) for p in me.polygons if p.area > 1e-9]
    return BVHTree.FromPolygons(V, F)


def superficie(albero, P0, a, n, mezzi):  # piano appoggiato: la pelle attorno a P0 descritta da una curva liscia, anche sopra alle fughe
    P0, a, n = Vector(P0), Vector(a), Vector(n).normalized()
    a = (a - n * a.dot(n)).normalized()
    b = n.cross(a)
    R = []
    for u in np.linspace(-mezzi[0], mezzi[0], 25):
        for v in np.linspace(-mezzi[1], mezzi[1], 25):
            h = albero.ray_cast(P0 + a * u + b * v + n * .08, -n, .16)
            if h[0]:
                R.append((u, v, .08 - h[3]))
    R = np.array(R)
    base = lambda u, v: np.stack([np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3], 1)
    ok = np.ones(len(R), bool)
    for _ in range(6):
        c, *_r = np.linalg.lstsq(base(R[ok, 0], R[ok, 1]), R[ok, 2], rcond=None)
        e = R[:, 2] - base(R[:, 0], R[:, 1]) @ c
        ok = np.abs(e) < max(.0006, 2.5 * np.median(np.abs(e)))

    def posa(u, v, h):
        z = float((base(np.array([u]), np.array([v])) @ c)[0])
        return P0 + a * u + b * v + n * (z + h)
    return posa


def piastra(p, posa, C, profilo, mat, passo=.008):  # lastrina sagomata: contorno, gradini (rientro, altezza), faccia sopra
    from mathutils.geometry import delaunay_2d_cdt
    C = giro_orario(C)
    giri = []
    for r, h in profilo:
        q = scosta(C, -r)
        giri.append((q, p.punti([posa(u, v, h) for u, v in q])))
    for (_, A), (_, B) in zip(giri, giri[1:]):
        p.fascia(A, B, mat)
    q, ids = giri[-1]
    h = profilo[-1][1]
    lo, hi = q.min(0), q.max(0)
    G = np.array([(x, y) for x in np.arange(lo[0], hi[0], passo) for y in np.arange(lo[1], hi[1], passo)])
    G = G[sta_dentro(G, q) & (lontano_da(G, q, True) > passo * .45)] if len(G) else G.reshape(-1, 2)
    ids = ids + p.punti([posa(u, v, h) for u, v in G])
    n = len(q)
    vv, _, ff, ov, _, _ = delaunay_2d_cdt([Vector(k) for k in np.vstack([q, G])], [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-8)
    for f in ff:
        t = tuple(ids[ov[k][0]] for k in f)
        if len(set(t)) == 3:
            p.F.append(t)
            p.M.append(mat)


def pillola(lungo, largo, n=40, cx=0, cy=0, giro=0):
    r = largo / 2
    t = np.linspace(-np.pi / 2, np.pi / 2, n // 2)
    q = np.vstack([np.stack([lungo / 2 - r + r * np.cos(t), r * np.sin(t)], 1), np.stack([-lungo / 2 + r - r * np.cos(t), -r * np.sin(t)], 1)])
    c, s = math.cos(giro), math.sin(giro)
    q = q @ np.array([[c, s], [-s, c]]) + (cx, cy)
    return ripassa(np.vstack([q, q[:1]]), .0022)[:-1]


def tondo_ang(P, r=.004, n=5):  # poligono con gli angoli tondi
    out = []
    for k, p1 in enumerate(P):
        p1, p0, p2 = np.array(p1, float), np.array(P[k - 1], float), np.array(P[(k + 1) % len(P)], float)
        d0, d2 = np.linalg.norm(p0 - p1), np.linalg.norm(p2 - p1)
        a, b = p1 + (p0 - p1) / d0 * min(r, d0 * .45), p1 + (p2 - p1) / d2 * min(r, d2 * .45)
        out += [a * (1 - s) ** 2 + p1 * 2 * s * (1 - s) + b * s * s for s in np.linspace(0, 1, n)]
    return np.array(out)


def vite(p, posa, u, v, r, mat, h=0):
    giri = [p.punti([posa(u + q * math.cos(a), v + q * math.sin(a), h + z) for a in np.linspace(0, 2 * np.pi, 16, endpoint=False)])
            for z, q in ((-.0006, r), (.0010, r), (.0017, r * .82), (.0018, r * .52), (.0006, r * .46))]
    for A, B in zip(giri, giri[1:]):
        p.fascia(A, B, mat)
    p.F.append(tuple(giri[-1]))
    p.M.append(mat)


def freccia(p, posa, u, v, lungo, verso, mat, h):  # verso in radianti
    q = np.array([(-.5, -.16), (.08, -.16), (.08, -.42), (.5, 0), (.08, .42), (.08, .16), (-.5, .16)]) * lungo
    c, s = math.cos(verso), math.sin(verso)
    q = q @ np.array([[c, s], [-s, c]]) + (u, v)
    piastra(p, posa, tondo_ang(q, lungo * .03, 3), [(0, h - .0006), (0, h + .0002)], mat, lungo)


def aggiungi_pezzo(nome, p, mats, specchio=False, angolo=33):
    ob = bpy.data.objects.new('gtn_' + nome, p.mesh(nome, mats, False, angolo))
    raccolta.objects.link(ob)
    if specchio:
        ob.modifiers.new('specchio', 'MIRROR').use_mirror_merge = False
    return ob


def fai_sfoghi():
    ob = bpy.data.objects['gtn_parafanghi']
    prima = alberi('gtn_parafanghi')
    C = giro_orario(contorno([(*q, 0) for q in SFOGO], True, .005))
    # spigoli veri ma tondi
    C = giro_orario(ripassa(np.vstack([(q := tondo_ang(SFOGO, .040, 9)), q[:1]]), .005)[:-1])
    zona = scosta(C, .034)
    linee = [(scosta(C, d), True) for d in (.009, .004, 0)]
    n = rifai(ob, lambda Q: sta_dentro(Q, zona), lambda Q, b: b, linee, [C], lambda Q: np.full(len(Q), .012))

    # altezza della pelle com'era prima del foro, liscia
    lo, hi = zona.min(0), zona.max(0)
    ux, uy = np.arange(lo[0], hi[0] + .01, .008), np.arange(lo[1], hi[1] + .01, .008)
    XX, YY = np.meshgrid(ux, uy, indexing='ij')
    Q = np.stack([XX.ravel(), YY.ravel()], 1)
    H = np.array([(lambda h: h.z if h else np.nan)(prima.ray_cast(Vector((*q, 2)), Vector((0, 0, -1)))[0]) for q in Q])
    m0, sc = Q.mean(0), np.abs(Q - Q.mean(0)).max()

    def base(q):
        x, y = ((np.asarray(q, float).reshape(-1, 2) - m0) / sc).T
        return np.stack([x ** i * y ** j for i in range(7) for j in range(7 - i)], 1)

    ok = np.isfinite(H) & (col_segno(Q, C) < .020)
    co, *_ = np.linalg.lstsq(base(Q[ok]), H[ok], rcond=None)
    scarto = np.abs(base(Q[ok]) @ co - H[ok]).max()
    pelle = lambda x, y: float((base([(x, y)]) @ co)[0])
    vano = alberi('gtn_passaruota')
    tetto = {}

    def sopra_vano(x, y, z, aria):  # mai dentro al tetto del passaruota
        k = (round(x, 3), round(y, 3))
        if k not in tetto:
            c = vano.ray_cast(Vector((x, y, z + .20)), Vector((0, 0, -1)))[0]
            tetto[k] = c.z if c else -1
        return max(z, tetto[k] + aria)

    p = Pezzo()
    # cornice in carbonio attorno al foro, con la parete che scende e il fondo nero
    giri = []
    for d, h in ((.0070, -.0012), (.0068, .0012), (.0058, .0024), (.0040, .0028), (-.0050, .0028), (-.0068, .0022), (-.0076, .0008), (-.0078, -.0060), (-.0078, -.0300), (-.0078, -.0500)):
        q = scosta(C, d)
        giri.append(p.punti([(x, y, sopra_vano(x, y, pelle(x, y) + h, .0035)) for x, y in q]))
    for A, B in zip(giri, giri[1:]):
        p.fascia(A, B, 0)
    interno = scosta(C, -.0078)
    piastra(p, lambda x, y, h: Vector((x, y, sopra_vano(x, y, pelle(x, y) + h, .0045 + (h + .049) * 0))), interno, [(-.0004, -.0490), (-.0004, -.0494)], 1, .03)
    # lamelle: ognuna sale verso dietro e lascia aperto sotto il bordo
    bordo = scosta(C, -.0070)

    def limiti(y):
        y = min(max(y, bordo[:, 1].min() + .034), bordo[:, 1].max() - .034)
        xs = []
        for (x0, y0), (x1, y1) in zip(bordo, np.roll(bordo, -1, 0)):
            if (y0 - y) * (y1 - y) <= 0 and y0 != y1:
                xs.append(x0 + (x1 - x0) * (y - y0) / (y1 - y0))
        return min(xs), max(xs)

    SPES = .0028
    for i, fine in enumerate(LAMELLE):
        inizio = C[:, 1].min() - .004 if i == 0 else LAMELLE[i - 1] - .010
        righe = []
        S = np.linspace(0, 1, 17)
        for s in S:
            h = (-.0050 + .0185 * morbido(s) ** 1.0) if i == 0 else (-.0380 + .0515 * math.sin(s * math.pi / 2) ** .9)
            righe.append((s, float(h)))
        sopra, sotto = [], []
        for s, h in righe:
            a, b = [], []
            for u in np.linspace(0, 1, 25):
                y = inizio + (fine - inizio) * s
                xa, xb = limiti(y)
                x = xa + (xb - xa) * u
                y2 = y - .10 * (x - .78) * (1 if i else morbido(s * 1.5)) - .010 * (2 * u - 1) ** 2 * s  # i capi un po' piu' avanti
                hh = h - .0035 * s * (2 * u - 1) ** 4
                z = sopra_vano(x, y2, pelle(x, y2) + hh, .0095)
                a.append((x, y2, z))
                b.append((x, y2 + .0006 * s, z - SPES))
            sopra.append(p.punti(a))
            sotto.append(p.punti(b))
        for A, B in zip(sopra, sopra[1:]):
            p.fascia(A, B, 0, False)
        for A, B in zip(sotto, sotto[1:]):
            p.fascia(A, B, 0, False)
        p.fascia(sopra[-1], sotto[-1], 0, False)
        p.fascia(sopra[0], sotto[0], 0, False)
        for k in (0, -1):
            p.fascia([r[k] for r in sopra], [r[k] for r in sotto], 0, False)
    posa = lambda u, v, h: Vector((u, v, pelle(u, v) + h))
    giro = scosta(C, -.0005)
    for k in range(9):
        q = giro[int((k + .35) / 9 * len(giro))]
        vite(p, posa, q[0], q[1], .0032, 2, .0028)
    ob2 = aggiungi_pezzo('sfoghi', p, [CARBONIO, BUIO, ACCIAIO], True)
    return {'pelle_mm': round(scarto * 1000, 2), 'triangoli': 2 * sum(len(f.vertices) - 2 for f in ob2.data.polygons), 'nuove': n}


def fai_chiusure():
    p = Pezzo()
    cof = alberi('gtn_cofano')
    for s in (1, -1):
        h = cof.ray_cast(Vector((s * .283, -2.047, 2)), Vector((0, 0, -1)))
        posa = superficie(cof, h[0], (s, .13, 0), h[1], (.062, .032))
        piastra(p, posa, pillola(.108, .049), [(0, -.0010), (0, .0011), (.0009, .0019), (.0060, .0019), (.0068, .0008)], 0)
        piastra(p, posa, pillola(.080, .025, cx=-.004), [(0, .0004), (0, .0020), (.0010, .0028)], 0)
        piastra(p, posa, cerchio(.0335, 0, .0088, .0088, 28), [(0, .0004), (0, .0026), (.0008, .0033)], 0)
        freccia(p, posa, -.008, 0, .034, math.pi, 1, .0030)
        for u, v in ((.0445, .0125), (.0445, -.0125), (-.0445, .0125), (-.0445, -.0125)):
            vite(p, posa, u, v, .0027, 2, .0018)
    # di lato, a cavallo tra paraurti e parafango, vicino al passaruota
    fianco = alberi('gtn_paraurti', 'gtn_parafanghi')
    h = fianco.ray_cast(Vector((1.4, -1.690, .5450)), Vector((-1, 0, 0)))
    posa = superficie(fianco, h[0] + Vector((0, 0, .012)), (0, .10, 1), h[1], (.074, .034))
    for s in (1, -1):
        def lato(u, v, q, s=s):
            c = posa(u, v, q)
            return Vector((c.x * s, c.y, c.z))
        C = tondo_ang([(-.064, -.022), (-.060, .021), (.058, .027), (.066, .018), (.064, -.026)], .009, 6)
        C = ripassa(np.vstack([C, C[:1]]), .0025)[:-1]
        piastra(p, lato, C, [(0, -.0012), (0, .0014), (.0010, .0022)], 0)
        piastra(p, lato, pillola(.058, .0165, cx=.019), [(0, .0012), (0, .0040), (.0012, .0050)], 0)
        piastra(p, lato, pillola(.040, .0165, cx=-.036), [(0, .0012), (0, .0034), (.0012, .0042)], 0)
        piastra(p, lato, pillola(.026, .0090, cx=-.036), [(0, .0034), (0, .0050), (.0008, .0056)], 1)
        for u, v in ((-.056, .0140), (-.055, -.0160), (.054, .0185), (.057, -.0190), (-.010, .0170), (-.010, -.0185)):
            vite(p, lato, u, v, .0027, 2, .0022)
    aggiungi_pezzo('chiusure', p, [FARO_NERO, ROSSO, ACCIAIO])
    return len(p.F)


def fai_traino():  # fessura nel paraurti, solo sul lato sinistro dell'auto, col gancio ripiegato dentro
    ob = bpy.data.objects['gtn_paraurti']
    intero(ob)
    prima = alberi('gtn_paraurti')
    X0, X1, Z, R, XG = .206, .448, .4065, .0068, .262
    t = np.linspace(0, np.pi, 26)
    mezza = np.stack([XG - .0190 * np.cos(t), Z - R - .0165 * np.sin(t)], 1)
    a = np.linspace(np.pi / 2, 3 * np.pi / 2, 14)
    q = np.vstack([np.stack([X0 + R + R * np.cos(a), Z + R * np.sin(a)], 1), mezza, np.stack([X1 - R - R * np.cos(a), Z - R * np.sin(a)], 1)])
    C = giro_orario(ripassa(np.vstack([q, q[:1]]), .0035)[:-1])
    zona = tondo_ang([(X0 - .020, .3755), (X1 + .020, .3755), (X1 + .020, .4275), (X0 - .020, .4275)], .006)
    prof = .034

    def fondo(C):
        return np.array([-(prima.ray_cast(Vector((x, -4, z)), Vector((0, 1, 0)))[0].y) - prof for x, z in C])

    linee = [(scosta(C, d), True) for d in (.0052, .0026, .0010, 0)]
    quota = lambda Q, b: b - smussato(np.maximum(col_segno(Q, C), 0), .0018)
    n = rifai(ob, lambda Q: sta_dentro(Q, zona), quota, linee, [C], lambda Q: np.where(np.abs(col_segno(Q, C)) < .010, .005, .0075), None, [BUIO], [(C, fondo, 1)], 'y', 0)
    p = Pezzo()
    h = [prima.ray_cast(Vector((x, -4, Z)), Vector((0, 1, 0)))[0].y for x in (X0, XG, X1)]
    dietro = lambda x: float(np.interp(x, (X0, XG, X1), h))
    piastra(p, lambda u, v, q: Vector((u, dietro(u) + prof - .002 - q, v)), C, [(-.0015, 0), (-.0015, .0004)], 1, .02)
    # gancio: anello piatto rosso, a filo della pelle
    c = Vector((XG, dietro(XG) + .0305, Z - .0004))
    for i in range(1):
        prof_ = []
        for g in np.linspace(0, 2 * np.pi, 16, endpoint=False):
            r, z = .0225 + .0060 * np.sign(np.cos(g)) * abs(np.cos(g)) ** .6, .0040 * np.sign(np.sin(g)) * abs(np.sin(g)) ** .6
            prof_.append(p.punti([c + Vector((r * math.cos(w), r * math.sin(w), z)) for w in np.linspace(0, 2 * np.pi, 56, endpoint=False)]))
        for A, B in zip(prof_, prof_[1:] + prof_[:1]):
            p.fascia(A, B, 0)
    # freccia che indica il gancio
    hh = prima.ray_cast(Vector((XG + .030, -4, .4620)), Vector((0, 1, 0)))
    posa = superficie(prima, hh[0], (1, 0, 0), hh[1], (.025, .014))
    freccia(p, posa, 0, 0, .036, math.radians(218) if posa(0, .01, 0).z > posa(0, 0, 0).z else math.radians(142), 0, .0006)
    aggiungi_pezzo('traino', p, [ROSSO, BUIO])
    return n


SFOGHI = fai_sfoghi()
CHIUSURE = fai_chiusure()
TRAINO = fai_traino()


# --- FIANCO, dalle foto della GT3 R 2026: porta, vetri laterali e sottoporta tagliati in pezzi veri, sfogo a lamelle dietro la ruota
# davanti, presa d'aria con la rete dietro la porta, maniglia e specchietti. Le linee sono (y, z), viste di lato; si lavora sul lato sinistro.
CINTURA = [(-.600, .8225), (-.45, .8235), (-.15, .8235), (.28, .8215), (.485, .8225), (.55, .8240), (.82, .8390), (1.00, .8550), (1.09, .8660), (1.130, .8780)]
TETTO_V = [(1.130, .8780), (1.1480, .8980), (1.1300, .9200), (1.05, .9520), (.95, .9850), (.83, 1.0230), (.70, 1.0570), (.55, 1.0880), (.42, 1.1035), (.28, 1.1130), (.15, 1.1160),
           (.03, 1.1120), (-.06, 1.0990), (-.177, 1.0660), (-.333, .9890), (-.487, .8935), (-.600, .8225)]
DIETRO_P = [(.485, .8225), (.512, .770), (.533, .715), (.540, .665), (.534, .605), (.515, .535), (.485, .470), (.445, .400), (.395, .335), (.355, .2985)]
SOTTO_P = [(.355, .2985), (.320, .2775), (.265, .2540), (.170, .2350), (.05, .2265), (-.2, .2210), (-.5, .2165), (-.70, .2140), (-.95, .2135)]
ANGOLO_P = [(-.95, .7830), (-.70, .7840), (-.655, .7860), (-.634, .7910), (-.618, .8030), (-.600, .8225)]  # davanti: dal vetro all'angolo della fuga del parafango
MONTANTE_B = [(.4700, .8215), (.5560, 1.0880)]  # tra finestrino e vetrino dietro
ZONA_NERA = [(-.405, .858), (-.300, .930), (-.165, 1.018), (-.045, 1.060), (.12, 1.077), (.30, 1.075), (.44, 1.064), (.492, 1.040), (.452, .858)]  # la parte trasparente
SFOGO_L = [(-.60, .7010, 1), (-.72, .6990, 0), (-.80, .6955, 0), (-.848, .6915, 0), (-.873, .6825, 0), (-.888, .6620, 0), (-.8855, .6350, 0), (-.8660, .5830, 0),
           (-.8400, .5240, 0), (-.8235, .4850, 0), (-.8080, .4350, 0), (-.7985, .4000, 0), (-.7880, .3800, 0), (-.7680, .3735, 0), (-.60, .3735, 1)]
ORLO_PANN = [(.36, -.7670), (.40, -.7680), (.495, -.7760), (.52, -.7815), (.57, -.7900), (.628, -.8050), (.692, -.8360), (.71, -.846)]  # dove finisce il pannello incassato (z, y)
PRESA_L = [(.6000, .7190, 1), (.68, .7200, 0), (.745, .7200, 0), (.778, .7130, 0), (.7955, .6920, 0), (.7930, .6480, 0), (.7560, .5766, 0), (.6860, .4750, 0), (.6100, .4180, 0), (.5400, .3930, 0),
           (.4960, .3890, 1), (.5080, .4080, 0), (.5340, .4470, 0), (.5630, .5020, 0), (.5850, .5640, 0), (.5970, .6300, 0)]
MANIGLIA = (.345, .6180)  # centro (y, z)
VETRO_NERO = materiale('gtn_vetro_bordo', (0.012, 0.012, 0.013), 0.55)
VETRO_NERO.diffuse_color = (0.045, 0.045, 0.05, 1)
VETRO_CHIARO = materiale('gtn_vetro_chiaro', (0.30, 0.36, 0.40), 0.03)
VETRO_CHIARO.diffuse_color = (0.42, 0.50, 0.56, 0.13)  # trasparente anche nella vista normale
VETRO_CHIARO.surface_render_method = 'BLENDED'
next(n for n in VETRO_CHIARO.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Alpha'].default_value = 0.13
SPECCHIO = materiale('gtn_specchio', (0.75, 0.78, 0.82), 0.04, 1.0)
SPECCHIO.diffuse_color = (0.50, 0.55, 0.60, 1)
SPECCHIO.metallic = .4
RETE = materiale('gtn_rete', (0.05, 0.05, 0.055), 0.4, 0.5)
RETE.diffuse_color = (0.17, 0.17, 0.18, 1)
BORDO_T = (.0024, .0015, .0007, 0)  # anelli del bordo tondo


def linea_p(*tratti):  # contorno chiuso fatto di tratti di linea, spigoli appena tondi
    P = np.vstack([t if k == 0 else t[1:] for k, t in enumerate(tratti)])
    if np.linalg.norm(P[0] - P[-1]) < 1e-6:
        P = P[:-1]
    P = ripassa(np.vstack([P, P[:1]]), .001)[:-1]
    for _ in range(9):
        P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    return giro_orario(ripassa(np.vstack([P, P[:1]]), .0045)[:-1])


def pelle_x(albero, y, z):
    h = albero.ray_cast(Vector((1.6, y, z)), Vector((-1, 0, 0)))
    return h[0].x if h[0] and h[0].x > .45 else np.nan


def fondo_liscio(albero, Q, grado=6):  # la pelle in quella zona come superficie liscia x(y, z), anche dove poi si fora
    H = np.array([pelle_x(albero, *q) for q in Q])
    ok = np.isfinite(H)
    Q, H = Q[ok], H[ok]
    m, s = Q.mean(0), np.abs(Q - Q.mean(0)).max(0)
    base = lambda q: np.stack([a ** i * b ** j for a, b in [((np.asarray(q, float).reshape(-1, 2) - m) / s).T] for i in range(grado + 1) for j in range(grado + 1 - i)], 1)
    co, *_ = np.linalg.lstsq(base(Q), H, rcond=None)
    return (lambda y, z: float((base([(y, z)]) @ co)[0])), float(np.abs(base(Q) @ co - H).max())


INCL = math.radians(38)  # il fianco si taglia guardandolo da un po' piu' in alto: cosi' anche la base del montante si vede bene


def tocca(albero, q, a=INCL):  # punto e normale della pelle sotto al punto (u, v) della vista
    _, alto, spazio = vista(a)
    h = albero.ray_cast(spazio(q[0], q[1], 3), -spazio(0, 0, 1))
    return (h[0], h[1], alto(h[0])) if h[0] and h[0].x > .45 else None


def nella_vista(albero, P, a=INCL):  # contorno (y, z) visto di lato -> contorno nella vista inclinata, passando per la pelle
    X = np.array([pelle_x(albero, *q) for q in P])
    ok = np.isfinite(X)
    i = np.arange(len(P))
    X = np.interp(i, i[ok], X[ok], period=len(P))
    piano = vista(a)[0]
    Q = np.array([piano((x, y, z)) for x, (y, z) in zip(X, P)])
    for _ in range(6):
        Q = (np.roll(Q, 1, 0) + 2 * Q + np.roll(Q, -1, 0)) / 4
    return giro_orario(ripassa(np.vstack([Q, Q[:1]]), .0045)[:-1])


def strettoia(albero, C):  # dove la pelle e' inclinata la fuga nella vista va stretta, cosi' quella vera resta di 3 mm
    N = scosta(C, 1) - C
    e = .0025
    H = lambda q: (lambda t: t[2] if t else np.nan)(tocca(albero, q))
    g = (np.array([H(q) for q in C + N * e]) - np.array([H(q) for q in C - N * e])) / (2 * e)
    k = np.where(np.isfinite(g), 1 / np.sqrt(1 + np.minimum(np.abs(np.nan_to_num(g)), 4) ** 2), 1)
    for _ in range(12):
        k = (np.roll(k, 1) + 2 * k + np.roll(k, -1)) / 4
    return k[:, None]


def intaglia(ob, P, albero, tieni, giu=0, colore=None, materiali=(), altre=(), banda=.022):
    # taglia la pelle lungo il contorno P: tieni=True lascia solo il pezzo dentro, False lascia il foro. Bordi tondi e pareti di 12 mm
    v = -1 if tieni else 1
    P = nella_vista(albero, P)
    k = strettoia(albero, P)
    C = scosta(P, v * MEZZA * k)
    vivi = np.array([q for q in C if tocca(albero, q)])
    piano = vista(INCL)[0]
    vicino = lambda Q: a_pezzi(lambda q: np.sqrt(((q[:, None] - vivi[None]) ** 2).sum(2).min(1)), Q, 2000) < banda
    da = lambda Q: vicino(Q) | (sta_dentro(Q, C) != tieni)

    def via(c):
        q = np.stack(piano(c.T), 1)
        return (sta_dentro(q, C) != tieni) & (c[:, 0] > .45) | (c[:, 0] <= .45) & tieni

    tondi, sfuma_ = anelli(C, [v * d * k for d in BORDO_T], albero, INCL)
    quota = lambda Q, b: b - giu - smussato(np.maximum(v * col_segno(Q, C), 0), TONDO_F) * sfuma_(Q)
    pav = lambda q: np.array([(lambda t: t[2] - giu - PARETE_F if t else 0)(tocca(albero, p)) for p in q])
    linee = tondi + list(altre)
    n = rifai(ob, da, quota, linee, () if tieni else (C,), None, colore, materiali, [(C, pav, 0, v)], INCL, 0, None, (C,) if tieni else (), via)
    return C, n


def nastro(p, albero, L, largo=.0055, giu=PARETE_F + .001):  # fondo nero sotto a una fuga
    P, N = [], []
    for y, z in ripassa(np.asarray(L, float), .010):
        x = pelle_x(albero, y, z)
        if np.isfinite(x):
            h = albero.find_nearest(Vector((x, y, z)))
            P.append(np.array(h[0]))
            N.append(np.array(h[1]))
    P, N = np.array(P), liscia(np.array(N), 12)
    T = np.gradient(P, axis=0)
    B = np.cross(T, N)
    B /= np.linalg.norm(B, axis=1)[:, None]
    p.fascia(p.punti(P - N * giu + B * largo), p.punti(P - N * giu - B * largo), 0, False)


def anelli(C, passi, albero, a, aria=.006):  # le linee del bordo tondo: si fermano un po' prima di dove il contorno esce dalla pelle, e li' il tondo sfuma
    ok = np.array([tocca(albero, q, a) is not None for q in C])
    fine = C[ok & (~np.roll(ok, 1) | ~np.roll(ok, -1))]
    if not len(fine):
        return [(scosta(C, d), True) for d in passi], lambda Q: 1
    lonta = lambda Q: a_pezzi(lambda q: np.sqrt(((q[:, None] - fine[None]) ** 2).sum(2).min(1)), Q, 2000)
    si = ok & (lonta(C) > aria)
    linee = [(C, True)]
    giro = int(np.where(~si)[0][0])
    si_ = np.roll(si, -giro)
    inizi = np.where(si_ & ~np.roll(si_, 1))[0]
    fini = np.where(si_ & ~np.roll(si_, -1))[0]
    for d in passi:
        if np.max(np.abs(d)) < 1e-9:
            continue
        R = np.roll(scosta(C, d), -giro, 0)
        linee += [(R[p:q + 1], False) for p, q in zip(inizi, fini) if q - p > 1]
    return linee, lambda Q: morbido((lonta(Q) - aria) / .009)


def gemello(nome, me, dal):  # pezzo nuovo che parte dalla stessa pelle
    ob = bpy.data.objects.new('gtn_' + nome, me.copy())
    ob.data.name = nome
    raccolta.objects.link(ob)
    ob.modifiers.new('specchio', 'MIRROR').use_mirror_merge = False
    return ob


def avvita(p, albero, punti_, r=.0062, mat=(0, 1), h=0):  # vite con la sua rondella, dritta sulla pelle
    for y, z in punti_:
        q = albero.ray_cast(Vector((1.6, y, z)), Vector((-1, 0, 0)))
        n = q[1]
        a = n.orthogonal().normalized()
        b = n.cross(a)
        posa = lambda u, v, w, c=q[0], a=a, b=b, n=n: c + a * u + b * v + n * (w + h)
        giri = [p.punti([posa(s * math.cos(t), s * math.sin(t), w) for t in np.linspace(0, 2 * np.pi, 24, endpoint=False)]) for w, s in ((-.0012, r * 1.6), (.0008, r * 1.6), (.0013, r * 1.45), (.0013, r * .9))]
        for A, B in zip(giri, giri[1:]):
            p.fascia(A, B, mat[0])
        vite(p, posa, 0, 0, r, mat[1], .0012)


def spiana_montante(me):  # la piega sotto al montante davanti non c'e' sull'auto vera: si spiana prima di tagliare il vetro
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    zona = lambda c: c.x > .6 and -.70 < c.y < -.30 and c.z > .795
    piega = [(e.verts[0].co + e.verts[1].co) / 2 for e in bm.edges if len(e.link_faces) == 2 and zona(e.verts[0].co) and zona(e.verts[1].co) and e.verts[0].co.z > .80 + .0
             and e.calc_face_angle(0) > math.radians(14)]
    piega = [c for c in piega if c.z > .8225 + .62 * (c.y + .640) - .014]  # solo quella del montante, non la cintura
    peso = {}
    for v in bm.verts:
        if zona(v.co) and piega:
            d = min((v.co - c).length for c in piega)
            k = float(morbido(1.6 * (1 - d / .034)) * morbido((v.co.y + .690) / .05) * morbido((-.360 - v.co.y) / .09))
            if k > .001 and not any(e.is_boundary for e in v.link_edges):
                peso[v] = k
    for _ in range(140):
        nuovi = {v: v.co.lerp(sum((e.other_vert(v).co / max(e.calc_length(), 1e-4) for e in v.link_edges), Vector()) / sum(1 / max(e.calc_length(), 1e-4) for e in v.link_edges), .5 * k) for v, k in peso.items()}
        for v, c in nuovi.items():
            v.co = c
    bm.normal_update()
    dove = {v.index: v.co.copy() for v in peso}
    norme = {v.index: v.normal.copy() for v in peso}
    pesi = {v.index: k for v, k in peso.items()}
    bm.free()
    NC = [Vector(c.vector) for c in me.corner_normals]
    for l, lo_ in enumerate(me.loops):
        if lo_.vertex_index in norme:
            k = min(pesi[lo_.vertex_index] * 4, 1)
            NC[l] = (NC[l] * (1 - k) + norme[lo_.vertex_index] * k).normalized()
    for i, c in dove.items():
        me.vertices[i].co = c
    me.normals_split_custom_set([tuple(n) for n in NC])
    me.update()
    return len(dove)


def taglia_fianco():
    ob = bpy.data.objects['gtn_carrozzeria']
    me = ob.data
    # il vetro laterale di prima era solo un colore: torna vernice, poi i vetri diventano pezzi
    bm = bmesh.new()
    bm.from_mesh(me)
    f0 = min((f for f in bm.faces if f.material_index == 1), key=lambda f: (f.calc_center_median() - Vector((.73, 0, .93))).length)
    visti, pila = {f0}, [f0]
    while pila:
        for e in pila.pop().edges:
            for g in e.link_faces:
                if g.material_index == 1 and g not in visti:
                    visti.add(g)
                    pila.append(g)
    lato_v = [f.index for f in visti]
    bm.free()
    for i in lato_v:
        me.polygons[i].material_index = 0
    spiana_montante(me)
    bpy.context.view_layer.update()
    pelle = alberi('gtn_carrozzeria')
    # la linea del sottoporta finisce su un punto vero del bordo del passaruota
    fine = min((v.co for v in me.vertices if .825 < v.co.y < .86 and v.co.x > .98), key=lambda c: abs(c.z - .300))
    CI, TE, DI, SO, AN, MB = (filo(q, passo=.003) for q in (CINTURA, TETTO_V, DIETRO_P, SOTTO_P, ANGOLO_P, MONTANTE_B))
    SE = filo([(.355, .2985), (.45, .2990), (.62, .2995), (fine.y, fine.z), (.95, fine.z)], passo=.003)
    j = int(((CI - DI[0]) ** 2).sum(1).argmin())
    fuori_d = np.array([(-.95, .2135), (-.95, .7830)])
    basso = np.array([(.95, fine.z), (.95, -.10), (-.95, -.10), (-.95, .2135)])
    porta_c = linea_p(CI[:j + 1], DI, SO, fuori_d, AN)
    sotto_c = linea_p(SO[::-1], SE, basso)
    tutto_c = linea_p(CI[j:], TE, AN[::-1], np.array([(-.95, .7830), (-.95, -.10), (.95, -.10), (.95, fine.z)]), SE[::-1], DI[::-1])
    a, b = int(((CI - MB[0]) ** 2).sum(1).argmin()), int(((TE - MB[-1]) ** 2).sum(1).argmin())
    MB = np.vstack([CI[a:a + 1], MB[1:-1], TE[b:b + 1]])
    vetro1_c = linea_p(CI[:a + 1], MB, TE[b:])
    vetro2_c = linea_p(CI[a:], TE[:b + 1], MB[::-1])
    piano = vista(INCL)[0]

    porta, sotto, v1, v2 = (gemello(n, me, ob) for n in ('porte', 'sottoporta', 'finestrini', 'vetrini'))
    esito_ = {}

    # porta, con la conchetta della maniglia
    my, mz = MANIGLIA
    conca = giro_orario(ripassa(np.vstack([(q := np.array([(.1240 * math.copysign(abs(math.cos(t)) ** .80, math.cos(t)), .0350 * math.copysign(abs(math.sin(t)) ** .80, math.sin(t))) for t in np.linspace(0, 2 * np.pi, 160, endpoint=False)])), q[:1]]), .004)[:-1])
    conca = np.stack([my + conca[:, 0], mz + conca[:, 1] * (1 - .10 * np.sign(conca[:, 0]) * np.abs(conca[:, 0] / .123))], 1)

    def scava(Q, b):
        d = np.maximum(-col_segno(Q, conca), 0)
        return b - .0190 * morbido(d / .0185)

    esito_['porta'] = intaglia(porta, porta_c, pelle, True)[1]
    rifai(porta, lambda Q: col_segno(Q, conca) < .016, scava, [(scosta(conca, -d), True) for d in (0, .0025, .006, .0105, .0155, .0205)], (), lambda Q: np.full(len(Q), .005), asse=0, campo=0, soglia=lambda Q: np.full(len(Q), .3))
    esito_['sottoporta'] = intaglia(sotto, sotto_c, pelle, True)[1]
    chiaro = linea_p(*[np.array([a_, b_]) for a_, b_ in zip(ZONA_NERA, ZONA_NERA[1:] + ZONA_NERA[:1])])
    for _ in range(14):
        chiaro = (np.roll(chiaro, 1, 0) + 2 * chiaro + np.roll(chiaro, -1, 0)) / 4
    chiaro = nella_vista(pelle, chiaro)
    esito_['finestrino'] = intaglia(v1, vetro1_c, pelle, True, .0016, altre=[(chiaro, True)], banda=.075, colore=lambda Q: np.where(sta_dentro(Q, chiaro), 0, 1), materiali=(VETRO_NERO,))[1]
    # vetrino dietro: davanti nero con le bocchette, dietro trasparente col suo bordo nero, come nelle foto
    sopra_, sotto_ = TE[np.argsort(TE[:, 0])], CI[np.argsort(CI[:, 0])]
    yy = np.linspace(.728, 1.18, 150)
    za, zb = np.interp(yy, sotto_[:, 0], sotto_[:, 1]) + .031, np.interp(yy, sopra_[:, 0], sopra_[:, 1]) - .034
    k = zb - za > .030
    chiaro2 = linea_p(np.stack([yy[k], za[k]], 1), np.stack([yy[k], zb[k]], 1)[::-1])
    for _ in range(22):
        chiaro2 = (np.roll(chiaro2, 1, 0) + 2 * chiaro2 + np.roll(chiaro2, -1, 0)) / 4
    chiaro2 = nella_vista(pelle, chiaro2)
    esito_['vetrino'] = intaglia(v2, vetro2_c, pelle, True, .0016, altre=[(chiaro2, True)], banda=.16, colore=lambda Q: np.where(sta_dentro(Q, chiaro2), 0, 1), materiali=(VETRO_NERO,))[1]
    for q, zona_ in ((v1, chiaro), (v2, chiaro2)):
        m = q.data
        m.materials[1] = VETRO_CHIARO  # il chiaro in mezzo e' vetro trasparente, il resto bordo nero
        cen = np.array([piano(f.center) for f in m.polygons])
        for f, k in zip(m.polygons, sta_dentro(cen, zona_)):
            f.material_index = 1 if k else len(m.materials) - 1
    # il resto della carrozzeria, col foro
    esito_['carrozzeria'] = intaglia(ob, tutto_c, pelle, False, banda=.005)[1]

    p = Pezzo()
    for L in (CI, TE, np.vstack([DI, SO[1:]]), AN[int(len(AN) * .5):], SE, MB):
        nastro(p, pelle, L)
    aggiungi_pezzo('fughe_lato', p, [FUGA], True)

    # viti dei vetri e del sottoporta
    p = Pezzo()
    TV = lambda y, giu_: (y, float(np.interp(y, TE[::-1][:, 0][TE[::-1][:, 0] < 1.12], TE[::-1][:, 1][TE[::-1][:, 0] < 1.12])) - giu_)
    avvita(p, pelle, [TV(.525, .024), TV(.24, .0195), TV(-.03, .0215), TV(-.255, .030), (-.475, .8420), (-.27, .8405), (.0, .8405), (.24, .8390), (.448, .8400)], .0052, (0, 1), -.0016)
    avvita(p, pelle, [TV(.590, .024), (.512, .8420), (.80, .8570), (1.090, .8950)], .0045, (0, 1), -.0016)
    avvita(p, pelle, [(.405, .2800), (.0, .1860), (-.44, .1820)], .0055, (0, 1))
    aggiungi_pezzo('viti_lato', p, [SCUDO, ACCIAIO], True)
    ducts(pelle)
    return esito_


def ducts(pelle):  # sul vetrino: due bocchette per l'aria e il comando rosso
    p = Pezzo()
    for (y, z), r, quale in (((.655, 1.0050), .0290, 'aria'), ((.640, .9520), .0195, 'aria'), ((.645, .8900), .0285, 'rosso')):
        q = pelle.ray_cast(Vector((1.6, y, z)), Vector((-1, 0, 0)))
        posa = superficie(pelle, q[0], (0, 1, 0), q[1], (.034, .030))
        giro_ = lambda s, h: p.punti([posa(s * math.cos(t), s * math.sin(t), h) for t in np.linspace(0, 2 * np.pi, 48, endpoint=False)])
        if quale == 'aria':
            prof_ = ((1.0, -.003, 0), (1.0, .0050, 0), (.97, .0066, 0), (.90, .0072, 0), (.85, .0064, 0), (.83, .0040, 0), (.80, -.0004, 1), (.30, -.0004, 1), (.29, .0030, 0), (.24, .0038, 0), (.02, .0040, 0))
        else:
            prof_ = ((1.0, -.003, 2), (1.0, .0014, 2), (.96, .0028, 2), (.88, .0032, 2), (.84, .0020, 2), (.80, .0018, 2), (.02, .0030, 2))
        giri = [(giro_(r * s, h), m) for s, h, m in prof_]
        for (A, _), (B, m) in zip(giri, giri[1:]):
            p.fascia(A, B, m)
        p.F.append(tuple(giri[-1][0]))
        p.M.append(giri[-1][1])
        if quale == 'aria':  # tre razze sottili
            for g in range(3):
                a = math.radians(120 * g + 30)
                u, w = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]) * .0011
                A, B = u * r * .26, u * r * .82
                t = [p.punti([posa(*(c + s * w), h) for c, h, s in ((A, .0036, -1), (A, .0036, 1), (A, .0008, 1), (A, .0008, -1))]),
                     p.punti([posa(*(c + s * w), h) for c, h, s in ((B, .0036, -1), (B, .0036, 1), (B, .0008, 1), (B, .0008, -1))])]
                p.fascia(t[0], t[1], 0)
        else:  # tirante
            piastra(p, posa, pillola(.026, .0095, cx=.002, cy=-.008, giro=math.radians(70)), [(0, .0020), (0, .0062), (.0014, .0076)], 3)
            vite(p, posa, .0055, .0005, .0026, 4, .0072)
    aggiungi_pezzo('bocchette_lato', p, [CARBONIO, BUIO, ROSSO, FARO_NERO, ACCIAIO], True)


def fai_sfogo_lato():  # dietro la ruota davanti: apertura nel parafango, quattro lamelle rosse e il pannello incassato fino alla porta
    ob = bpy.data.objects['gtn_parafanghi']
    prima, vano = alberi('gtn_parafanghi'), alberi('gtn_passaruota')
    C = giro_orario(contorno(SFOGO_L, True, .004))
    G = np.array([(y, z) for y in np.arange(-.93, -.735, .008) for z in np.arange(.35, .73, .009)])
    G = G[[(y - ASSE_A) ** 2 + (z - Z_ARCO) ** 2 > .412 ** 2 for y, z in G]]
    pelle, err_ = fondo_liscio(prima, G, 5)
    avanti = np.array([q for q in C if q[0] < -.79 and q[1] < .69])
    avanti = avanti[np.argsort(avanti[:, 1])]

    def quota(Q, b):  # il labbro davanti sporge un filo, poi gira dentro
        d = lontano_da(Q, avanti, False)
        return b + .0190 * (1 - morbido(d / .062)) * morbido((.700 - Q[:, 1]) / .13) * morbido((Q[:, 1] - .325) / .09) - smussato(np.maximum(col_segno(Q, C), 0), .0040) * sfuma_(Q)

    tondi, sfuma_ = anelli(C, (.0062, .0040, .0026, .0014, .0005, 0), prima, 0, .008)

    def dentro_vano(y, z, x, aria):  # mai dentro al passaruota
        h = vano.ray_cast(Vector((x + .25, y, z)), Vector((-1, 0, 0)))[0]
        return max(x, h.x + aria) if h and h.x < x + .06 else x

    pav = lambda q: np.array([dentro_vano(y, z, pelle(min(y, -.742), z) - .030, .004) for y, z in q])
    n = rifai(ob, lambda Q: col_segno(Q, C) < .003 + .049 * morbido((-.755 - Q[:, 0]) / .03), quota, tondi, (C,), lambda Q: np.where(col_segno(Q, C) < .012, .005, .0075),
              None, (), [(C, pav, 0, 1)], 0, 0, via=lambda c: (c[:, 0] > .45) & sta_dentro(c[:, 1:], scosta(C, .0004)))
    p = Pezzo()
    taglio = lambda z: float(tabella([(b, a) for a, b in PORTA_2[::-1] if b < .761], z)) - MEZZA
    orlo_p = lambda z: float(tabella(ORLO_PANN, z))
    labbro_ = lambda z: float(np.interp(z, avanti[:, 1], avanti[:, 0]))
    # pannello incassato
    ZP = np.unique(np.concatenate([np.linspace(.3690, .7060, 37), [.3715, .3735, .3750, .6990, .7005, .7020, .7040]]))
    sotto_pelle = lambda z: .0085 * float(max(morbido((z - .6995) / .0035), morbido((.3750 - z) / .0045)))  # in cima e in fondo s'infila sotto al parafango
    colonne_ = []
    for u in np.linspace(0, 1, 13):
        colonne_.append(p.punti([(dentro_vano(y, z, pelle(min(y, -.742), z) - .0035 - .0115 * morbido(u) - sotto_pelle(z), .0045), y, z) for z in ZP for y in [taglio(z) + (orlo_p(z) - taglio(z)) * u]]))
    for a_ in (30, 60, 90):  # bordo davanti che gira verso dentro
        a_ = math.radians(a_)
        colonne_.append(p.punti([(dentro_vano(y, z, pelle(y, z) - .0150 - .005 * (1 - math.cos(a_)) - sotto_pelle(z), .0045), y - .005 * math.sin(a_), z) for z in ZP for y in [orlo_p(z)]]))
    colonne_.append(p.punti([(dentro_vano(y, z, pelle(y, z) - .038, .0045), y - .005, z) for z in ZP for y in [orlo_p(z)]]))
    for A, B in zip(colonne_, colonne_[1:]):
        p.fascia(A, B, 0, False)
    # fondo nero
    ZF, righe = np.linspace(.366, .706, 24), []
    for z in ZF:
        a, b = labbro_(z) - .010, orlo_p(z) + .012
        righe.append(p.punti([(dentro_vano(y, z, pelle(y, z) - .050 * min(1, .35 + 2 * s * (1 - s) * 1.3), .0040), y, z) for s in np.linspace(0, 1, 14) for y in [a + (b - a) * s]]))
    for A, B in zip(righe, righe[1:]):
        p.fascia(A, B, 1, False)
    # lamelle: partono dal labbro e vanno verso dietro e dentro, ognuna col bordo sotto in fuori
    for i in range(4):
        zt, zb = .6870 - .0485 * i, .6870 - .0485 * i - .0410
        sopra, sotto = [], []
        for t in np.linspace(0, 1, 9):  # dal basso all'alto
            z = zb + (zt - zb) * t
            y0, y1 = labbro_(z) + .0015, orlo_p(z) - .0085 - .0230 * t
            a, b = [], []
            for s in np.linspace(0, 1, 15):
                y = y0 + (y1 - y0) * s
                x = pelle(y, z) - (.0095 + .0155 * s ** 1.4) + .0055 * (1 - t) ** 1.6 - .0090 * t
                a.append((x, y, z - .0030 * s))
                b.append((x - .0026, y, z - .0030 * s))
            sopra.append(p.punti(a))
            sotto.append(p.punti(b))
        for L in (sopra, sotto):
            for A, B in zip(L, L[1:]):
                p.fascia(A, B, 2, False)
        giro_s = sopra[0] + [r[-1] for r in sopra[1:]] + sopra[-1][-2::-1] + [r[0] for r in sopra[-2:0:-1]]
        giro_t = sotto[0] + [r[-1] for r in sotto[1:]] + sotto[-1][-2::-1] + [r[0] for r in sotto[-2:0:-1]]
        p.fascia(giro_s, giro_t, 2)
    # tre viti sul pannello
    for z in (.655, .515, .400):
        y = orlo_p(z) + .0125
        posa = lambda u, v, h, y=y, z=z: Vector((pelle(y + u, z + v) - .0100 + h, y + u, z + v))
        vite(p, posa, 0, 0, .0045, 3, .0012)
    aggiungi_pezzo('sfogo_lato', p, [VERNICE, BUIO, ROSSO, SCUDO], True)
    return {'nuove': n, 'pelle_mm': round(err_ * 1000, 2)}


def fai_presa_lato():  # dietro la porta: la fiancata rientra, poi l'apertura con la rete e i due ripiani dietro
    ob = bpy.data.objects['gtn_carrozzeria']
    prima = alberi('gtn_carrozzeria')
    C = giro_orario(contorno(PRESA_L, True, .004))
    G = np.array([(y, z) for y in np.arange(.50, .83, .010) for z in np.arange(.37, .75, .010)])
    pelle, err_ = fondo_liscio(prima, G, 6)
    n_ = len(PRESA_L)
    davanti = contorno([(*PRESA_L[k % n_][:2], 0) for k in range(10, n_ + 1)], False, .004)
    dietro = contorno([(*PRESA_L[k][:2], 0) for k in range(2, 9)], False, .004)

    def quota(Q, b):
        d1, d2 = lontano_da(Q, davanti, False), lontano_da(Q, dietro, False)
        sfuma = morbido((Q[:, 1] - .385) / .07) * morbido((.732 - Q[:, 1]) / .03)
        k = np.clip(1 - d1 / .046, 0, 1)
        return b - .0170 * k * k * (3 - 2 * k) * sfuma + .0045 * (1 - morbido(d2 / .05)) - smussato(np.maximum(col_segno(Q, C), 0), .0040)

    piano_r = lambda y, z: pelle(y, z) - .0300
    pav = lambda q: np.array([piano_r(y, z) - .004 for y, z in q])
    n = rifai(ob, lambda Q: col_segno(Q, C) < .056, quota, [(scosta(C, d), True) for d in (.012, .0062, .0040, .0026, .0014, .0005, 0)], (C,), lambda Q: np.where(col_segno(Q, C) < .012, .005, .0075),
              None, (), [(C, pav, 0, 1)], 0, 0)
    p = Pezzo()
    # condotto nero dietro la rete
    c = C.mean(0)
    giri = []
    for s, h in ((1.004, .003), (.998, .012), (.985, .040), (.970, .066)):
        q = c + (C - c) * s
        giri.append(p.punti([(piano_r(y, z) - h, y, z) for y, z in q]))
    for A, B in zip(giri, giri[1:]):
        p.fascia(A, B, 1)
    piastra(p, lambda y, z, h: Vector((piano_r(y, z) - .066 + h, y, z)), c + (C - c) * .97, [(0, .0003), (0, 0)], 1, .03)
    # ripiani
    bordo = scosta(C, -.0015)

    def limiti(z):
        xs = [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(bordo, np.roll(bordo, -1, 0)) if (a[1] - z) * (b[1] - z) <= 0 and a[1] != b[1]]
        return min(xs), max(xs)

    for z0 in (.592, .497):
        a, b = limiti(z0)
        giri = []
        for y in np.linspace(a, b, 14):
            z = z0 + .010 * (y - a) / (b - a)
            giri.append(p.punti([(piano_r(y, z) - h, y, z + w) for h, w in ((.0035, -.0012), (.0035, .0012), (.062, .0052), (.062, .0020))]))
        for A, B in zip(giri, giri[1:]):
            p.fascia(A, B, 2)
        for g in (giri[0], giri[-1]):
            p.F.append(tuple(g))
            p.M.append(2)
    # rete a rombi
    PAS, LR, SR = .0125, .00085, .0014
    for g in (math.radians(52), math.radians(-52)):
        u, v = np.array([math.cos(g), math.sin(g)]), np.array([-math.sin(g), math.cos(g)])
        rr = (C - c) @ v
        for k in range(int(rr.min() / PAS) - 1, int(rr.max() / PAS) + 2):
            o_ = c + v * k * PAS
            t = np.arange(-.30, .30, .001)
            ins = sta_dentro(o_ + t[:, None] * u, bordo)
            ini = np.where(ins & ~np.roll(ins, 1))[0]
            fin = np.where(ins & ~np.roll(ins, -1))[0]
            for i, j in zip(ini, fin):
                if j - i < 4:
                    continue
                tt = np.linspace(t[i] - .001, t[j] + .001, max(int((t[j] - t[i]) / .022), 1) + 1)
                giri = []
                for s in tt:
                    q = o_ + s * u
                    a, b = q - v * LR, q + v * LR
                    giri.append(p.punti([(piano_r(*a) - SR, *a), (piano_r(*a), *a), (piano_r(*b), *b), (piano_r(*b) - SR, *b)]))
                for A, B in zip(giri, giri[1:]):
                    p.fascia(A, B, 0, False)
    aggiungi_pezzo('presa_lato', p, [RETE, BUIO, VERNICE], True)
    # gancio nero a cavallo tra parafango dietro e sottoporta
    p = Pezzo()
    fianco = alberi('gtn_carrozzeria', 'gtn_sottoporta')
    h = fianco.ray_cast(Vector((1.6, .748, .315)), Vector((-1, 0, 0)))
    posa = superficie(fianco, h[0] - Vector((0, 0, .008)), (0, 0, 1), h[1], (.066, .020))
    piastra(p, posa, tondo_ang([(-.058, -.0165), (.058, -.0140), (.058, .0140), (-.058, .0165)], .005, 5), [(0, -.0012), (0, .0014), (.0010, .0022)], 0)
    piastra(p, posa, pillola(.080, .0115, cx=.002), [(0, .0012), (0, .0046), (.0012, .0056)], 0)
    for a, b in ((-.050, .009), (-.050, -.009), (.051, .0085), (.051, -.0085)):
        vite(p, posa, a, b, .0025, 1, .0022)
    aggiungi_pezzo('ganci_lato', p, [FARO_NERO, ACCIAIO], True)
    return {'nuove': n, 'pelle_mm': round(err_ * 1000, 2)}


def fai_maniglie(pelle):
    p = Pezzo()
    my, mz = MANIGLIA
    c = pelle.ray_cast(Vector((1.6, my, mz)), Vector((-1, 0, 0)))
    # la porta com'era senza conchetta: retta tra sopra e sotto
    alto_x = {}

    def x0(y, z):
        k = round(y, 4)
        if k not in alto_x:
            alto_x[k] = [pelle_x(pelle, y, mz + d) for d in (-.050, -.042, .042, .050)]
        return float(np.polyval(np.polyfit([-.050, -.042, .042, .050], alto_x[k], 2), z - mz)) + .0008

    SPORGE = lambda y: 0
    giri = []
    U = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 49))
    for u in U:
        y = my + .1020 * u
        s = max(1 - abs(u) ** 7, 0) ** .5
        alto_, zc = .0012 + .0168 * s * (1 - .28 * abs(u) ** 2.5), mz + .0070 - .0030 * u * u
        fuori_ = SPORGE(y) + .0065 * (1 - abs(u) ** 3) - .0010
        spes = .0055 + .0055 * s
        x = x0(y, zc) + fuori_
        L = []
        for a in np.linspace(0, 2 * np.pi, 24, endpoint=False):
            ca, sa = math.cos(a), math.sin(a)
            e = .62
            L.append((x - spes / 2 + spes / 2 * math.copysign(abs(ca) ** e, ca), y, zc + alto_ * math.copysign(abs(sa) ** e, sa)))
        giri.append(p.punti(L))
    for A, B in zip(giri, giri[1:]):
        p.fascia(A, B, 0)
    for g in (giri[0], giri[-1]):
        p.F.append(tuple(g))
        p.M.append(0)
    for u in (-.80, .80):  # attacchi dentro la conca
        y = my + .1020 * u
        x = x0(y, mz)
        g = [p.punti([(x + h, y + .0085 * math.cos(a), mz + .006 + .0085 * math.sin(a)) for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)]) for h in (-.020, .000)]
        p.fascia(g[0], g[1], 1)
    aggiungi_pezzo('maniglie', p, [ROSSO, FARO_NERO], True)


# specchietto: dal bordo dietro (dove c'e' il vetro) alla punta davanti: y, centro (x, z), mezze misure
GUSCIO = [(-.2300, .9110, .8500, .0885, .0590), (-.2450, .9110, .8500, .0890, .0595), (-.2700, .9105, .8495, .0888, .0592), (-.3000, .9090, .8480, .0868, .0575), (-.3300, .9065, .8460, .0830, .0542),
          (-.3600, .9030, .8435, .0770, .0494), (-.3900, .8985, .8405, .0686, .0430), (-.4150, .8935, .8375, .0590, .0362), (-.4350, .8890, .8345, .0490, .0294), (-.4520, .8840, .8315, .0370, .0220),
          (-.4640, .8800, .8290, .0245, .0145), (-.4700, .8780, .8278, .0120, .0072), (-.4720, .8776, .8275, .0050, .0030)]


def fai_specchietti(pelle):
    N_ = 72

    def sezione(y, dx=0.0, dy=None):  # contorno alla quota y, rientrato di dx
        T = [np.array([[r[0], r[k]] for r in GUSCIO[::-1]]) for k in (1, 2, 3, 4)]
        cx, cz, a, b = (float(tabella([tuple(q) for q in t], y)) for t in T)
        a, b = max(a - dx, .001), max(b - dx, .001)
        L = []
        for t in np.linspace(0, 2 * np.pi, N_, endpoint=False):
            c, s = math.cos(t), math.sin(t)
            e = 2 / 2.7
            u, v = math.copysign(abs(c) ** e, c), math.copysign(abs(s) ** e, s)
            # verso fuori e' un po' piu' basso, sotto piu' stretto
            L.append((cx + a * u * (1 + .055 * v) , y if dy is None else dy, cz + b * v * (1 - .10 * u) + .004 * u))
        return L

    def in_mesh(p, nome):
        return p.mesh(nome, [VERNICE], False, 33)

    tutto = Pezzo()  # 0 vernice, 1 nero, 2 specchio, 3 acciaio
    # cornice dietro, col vetro incassato
    giri = [tutto.punti(L) for L in (sezione(-.2475, .0030), sezione(-.2475, .0004), sezione(-.2460, 0), sezione(-.2320, 0), sezione(-.2320, .0007, -.2296), sezione(-.2320, .0024, -.2283),
                                     sezione(-.2320, .0050, -.2280), sezione(-.2320, .0072, -.2288), sezione(-.2320, .0084, -.2310))]
    for A, B in zip(giri, giri[1:]):
        tutto.fascia(A, B, 0)
    g1, g2, g3 = tutto.punti(sezione(-.2320, .0098, -.2400)), tutto.punti(sezione(-.2320, .0112, -.2400)), tutto.punti(sezione(-.2320, .0116, -.2392))
    tutto.fascia(giri[-1], g1, 1)
    tutto.fascia(g1, g2, 1)
    tutto.fascia(g2, g3, 2)
    piani = [g3]
    for k in (.75, .5, .25):
        S = np.array(sezione(-.2320, .0116, -.2392))
        m = S.mean(0)
        piani.append(tutto.punti(m + (S - m) * k + np.array([0, .0016 * (1 - k * k), 0])))
        tutto.fascia(piani[-2], piani[-1], 2)
    tutto.F.append(tuple(piani[-1]))
    tutto.M.append(2)

    # guscio: calotta sopra e vasca sotto, divise da una fessura che si allarga verso l'auto
    Y = list(np.linspace(-.2495, -.43, 26)) + list(np.linspace(-.435, -.466, 11)) + [-.4685, -.4700, -.4707]
    ZS = .8245
    for sopra in (True, False):
        q = Pezzo()
        gg = [q.punti(sezione(-.2495, .0030)), q.punti(sezione(-.2495, .0004))] + [q.punti(sezione(y - .0012)) for y in Y]
        for A, B in zip(gg, gg[1:]):
            q.fascia(A, B, 0)
        q.F.append(tuple(gg[-1]))
        q.M.append(0)
        me = in_mesh(q, 'tmp_guscio')
        bm = bmesh.new()
        bm.from_mesh(me)
        co = Vector((.990, 0, ZS)) if sopra else Vector((.990, 0, ZS - .0010))
        no = Vector((0, 0, 1)) if sopra else Vector((-.085, -.02, -1)).normalized()
        no = no if sopra else Vector((.095, 0, -1)).normalized()
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=co, plane_no=no, clear_inner=True)
        bordo_ = [e for e in bm.edges if e.is_boundary and all(abs((v.co - co).dot(no)) < 1e-5 for v in e.verts)]
        r = bmesh.ops.extrude_edge_only(bm, edges=bordo_)
        for v in (v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)):
            v.co.x += (.905 - v.co.x) * .07
            v.co.y += (-.33 - v.co.y) * .05
        bm.verts.index_update()
        ids = tutto.punti([v.co for v in bm.verts])
        for f in bm.faces:
            tutto.F.append(tuple(ids[v.index] for v in f.verts))
            tutto.M.append(0)
        bm.free()
        bpy.data.meshes.remove(me)
    nucleo = [tutto.punti(sezione(y, .0045)) for y in Y[:-2]]  # il nero dentro la fessura
    for A, B in zip(nucleo, nucleo[1:]):
        tutto.fascia(A, B, 1)
    tutto.F.append(tuple(nucleo[-1]))
    tutto.M.append(1)

    # braccetto: esce da sotto il guscio e scende sulla spalla della porta
    q = pelle.ray_cast(Vector((1.6, -.3950, .7560)), Vector((-1, 0, 0)))
    piede, n = q[0], q[1]
    asse_ = filo([(.9000, -.3600, .8250), (.8880, -.3690, .8080), (.8700, -.3800, .7930), (.8500, -.3890, .7760), tuple(piede + n * .004), tuple(piede - n * .008)], passo=.0045)
    T = np.gradient(asse_, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    giri = []
    for k, (c, t) in enumerate(zip(asse_, T)):
        s = k / (len(asse_) - 1)
        lungo_, grosso = .0400 + .0100 * morbido((s - .5) / .5) + .0050 * (1 - s), .0105 + .0030 * morbido((s - .7) / .3)
        ay = np.array([0, 1, 0]) - t * t[1]
        ay /= np.linalg.norm(ay)
        ax = np.cross(ay, t)
        L = []
        for a in np.linspace(0, 2 * np.pi, 36, endpoint=False):  # profilo a goccia, tondo davanti
            u, v = math.cos(a), math.sin(a)
            L.append(c + ay * lungo_ * u + ax * grosso * v * (1 - .45 * morbido((u + .2) / 1.2)))
        giri.append(tutto.punti(L))
    for A, B in zip(giri, giri[1:]):
        tutto.fascia(A, B, 1)
    for g in (giri[0], giri[-1]):
        tutto.F.append(tuple(g))
        tutto.M.append(1)
    posa = superficie(pelle, piede, (0, 1, 0), n, (.080, .024))
    piastra(tutto, posa, pillola(.146, .042, 60), [(0, -.0010), (0, .0016), (.0010, .0026)], 1)
    for u in (-.0625, .0625):
        vite(tutto, posa, u, 0, .0042, 3, .0024)
    aggiungi_pezzo('specchietti', tutto, [VERNICE, FARO_NERO, SPECCHIO, ACCIAIO], True)


SFOGO_LATO = fai_sfogo_lato()
FIANCO_ = taglia_fianco()
PRESA_LATO = fai_presa_lato()
_porta = alberi('gtn_porte')
fai_maniglie(_porta)
fai_specchietti(_porta)


# --- VETRI: parabrezza e lunotto trasparenti, tagliati dalla carrozzeria come lastre a parte. Contorni: guida + foto della GT3 R vera.
# Si taglia guardando dall'alto; i contorni sono (x, y) e passano oltre la mezzeria, cosi' le due meta' si uniscono pulite.
PARA_ALTO = [(-.10, -.2060), (0, -.2070), (.10, -.2060), (.20, -.2020), (.30, -.1955), (.40, -.1865), (.46, -.1808), (.500, -.1775), (.529, -.1785), (.550, -.1860), (.5650, -.2020), (.5750, -.2255),
             (.5853, -.2560), (.5958, -.2870), (.6085, -.3250), (.6210, -.3620), (.6335, -.3990), (.6465, -.4390), (.6590, -.4800), (.6700, -.5230), (.6790, -.5690), (.6850, -.6160), (.6885, -.6600), (.6900, -.6810)]
PARA_PIEDE = [(.6900, -.6810), (.6910, -.7050), (.6918, -.7300), (.6920, -.7600), (.6920, -.8000)]  # il montante scende fino alla fuga del cofano
PARA_BASSO = [(.6900, -.6810), (.6640, -.6990), (.6340, -.7215), (.5990, -.7480), (.5600, -.7745), (.5200, -.8010), (.4790, -.8265), (.4400, -.8500), (.4020, -.8705), (.3690, -.8875), (.3390, -.9025), (.3120, -.9135),
              (.2870, -.9230), (.2420, -.9365), (.1980, -.9465), (.1520, -.9545), (.1030, -.9605), (.0520, -.9640), (0, -.9655), (-.10, -.9605)]
FASCIA_P = [(x, -.357 + .05 * x ** 2 + .09 * x ** 4) for x in np.linspace(-.10, .68, 27)]  # bordo basso della fascia parasole
LUNOTTO_C = [(-.10, .8460), (0, .8455), (.10, .8460), (.20, .8475), (.30, .8500), (.38, .8540), (.430, .8590), (.467, .8690), (.4940, .8880), (.5100, .9160), (.5175, .9540), (.5190, 1.0000), (.5165, 1.0800),
             (.5130, 1.1800), (.5085, 1.2900), (.5030, 1.4000), (.4980, 1.5000), (.4955, 1.5500)]
LUNOTTO_D = [(.4955, 1.5500), (.4700, 1.5660), (.4350, 1.5790), (.3800, 1.5950), (.3000, 1.6120), (.2000, 1.6250), (.1000, 1.6320), (0, 1.6340), (-.10, 1.6320)]
TETTO_L = [(.5270, -.1785), (.5145, -.0850), (.5030, .0870), (.4955, .2680), (.4895, .4740), (.4815, .7000), (.4740, .8725)]  # fuga tra tetto e fiancata, dal parabrezza al lunotto
TETTO_DX = (.0021, .0012)  # quanto si allarga la fuga di lato, verso il tetto e verso la fiancata
FONDO_A = materiale('gtn_fondo_abitacolo', (0.05, 0.05, 0.055), 0.8)
FONDO_A.diffuse_color = (0.16, 0.165, 0.175, 1)
SU = math.pi / 2


def da_su(C):  # (x, y) -> vista dall'alto usata da rifai
    C = np.asarray(C, float)
    return np.stack([C[:, 1], -C[:, 0]], 1)


def tocca_su(albero, q):  # la meta' di la' e' uguale: conta la distanza dalla mezzeria
    h = albero.ray_cast(Vector((max(abs(q[1]), 2e-4), q[0], 3)), Vector((0, 0, -1)))
    return (h[0], h[1], h[0].z) if h[0] and h[0].z > .72 else None


def intaglia_su(ob, P, albero, tieni, giu=0, colore=None, materiali=(), altre=(), banda=.022, tinta_p=0, chiudi=MEZZA):
    v = -1 if tieni else 1
    P = giro_orario(da_su(P))
    N = scosta(P, 1) - P
    e = .0025
    H = lambda q: (lambda t: t[2] if t else np.nan)(tocca_su(albero, q))
    g = (np.array([H(q) for q in P + N * e]) - np.array([H(q) for q in P - N * e])) / (2 * e)
    k = np.where(np.isfinite(g), 1 / np.sqrt(1 + np.minimum(np.abs(np.nan_to_num(g)), 4) ** 2), 1)
    for _ in range(12):
        k = (np.roll(k, 1) + 2 * k + np.roll(k, -1)) / 4
    k = k[:, None]
    C = scosta(P, v * chiudi * k)
    for i in range(len(C)):  # un punto esatto sulla mezzeria
        a, b = C[i], C[(i + 1) % len(C)]
        if a[1] * b[1] < 0:
            t = a[1] / (a[1] - b[1])
            C[i if t < .5 else (i + 1) % len(C)] = (a[0] + (b[0] - a[0]) * t, 0)
    ok = np.array([tocca_su(albero, q) is not None for q in C])
    vivi = C[ok]
    vicino = lambda Q: a_pezzi(lambda q: np.sqrt(((q[:, None] - vivi[None]) ** 2).sum(2).min(1)), Q, 2000) < banda
    da = lambda Q: vicino(Q) | (sta_dentro(Q, C) != tieni)

    def via(c):
        q = np.stack([c[:, 1], -c[:, 0]], 1)
        return (sta_dentro(q, C) != tieni) & (c[:, 2] > .72) | (c[:, 2] <= .72) & tieni

    fine = C[ok & (~np.roll(ok, 1) | ~np.roll(ok, -1))]
    linee = [(C, True)]
    if len(fine):  # dove il contorno esce dalla pelle il bordo tondo sfuma
        lonta = lambda Q: a_pezzi(lambda q: np.sqrt(((q[:, None] - fine[None]) ** 2).sum(2).min(1)), Q, 2000)
        si = ok & (lonta(C) > .006)
        sfuma_ = lambda Q: morbido((lonta(Q) - .006) / .009)
        giro = int(np.where(~si)[0][0])
        s2 = np.roll(si, -giro)
        inizi, fini = np.where(s2 & ~np.roll(s2, 1))[0], np.where(s2 & ~np.roll(s2, -1))[0]
        for d in BORDO_T[:-1]:
            R = np.roll(scosta(C, v * d * k), -giro, 0)
            linee += [(R[a:b + 1], False) for a, b in zip(inizi, fini) if b - a > 1]
    else:
        sfuma_ = lambda Q: 1
        linee += [(scosta(C, v * d * k), True) for d in BORDO_T[:-1]]
    quota = lambda Q, b: b - giu - smussato(np.maximum(v * col_segno(Q, C), 0), TONDO_F) * sfuma_(Q)
    pav = lambda q: np.array([(lambda t: t[2] - giu - PARETE_F if t else 0)(tocca_su(albero, p)) for p in q])
    n = rifai(ob, da, quota, linee + list(altre), () if tieni else (C,), None, colore, materiali, [(C, pav, tinta_p, v)], SU, 0, None, (C,) if tieni else (), via)
    for q in ob.data.vertices:
        if abs(q.co.x) < 2e-5:
            q.co.x = 0
    return C, n


def solo_materiali(ob):  # via le voci di materiale che il pezzo non usa
    me = ob.data
    usati = sorted({f.material_index for f in me.polygons})
    mats = [me.materials[i] for i in usati]
    nuovi = np.array([usati.index(f.material_index) for f in me.polygons])
    me.materials.clear()
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set('material_index', nuovi)
    me.update()


def tondo_dentro(C, d, volte):  # contorno rientrato, con gli angoli ammorbiditi
    C = ripassa(np.vstack([C, C[:1]]), .004)[:-1]
    Q = scosta(C, -d)
    Q = Q[(lontano_da(Q, C, True) > d - .0012)]  # via i riccioli negli angoli
    Q = ripassa(np.vstack([Q, Q[:1]]), .004)[:-1]
    for _ in range(volte):
        Q = (np.roll(Q, 1, 0) + 2 * Q + np.roll(Q, -1, 0)) / 4
    return ripassa(np.vstack([Q, Q[:1]]), .006)[:-1]


def nastro_su(p, albero, L, largo=.0055, giu=PARETE_F + .001):
    P, N = [], []
    for x, y in ripassa(np.asarray(L, float), .010):
        t = tocca_su(albero, (y, -x))
        if t:
            P.append((x, y, t[2]))
            N.append(tuple(t[1]))
    P, N = np.array(P), liscia(np.array(N), 8)
    B = np.cross(np.gradient(P, axis=0), N)
    B /= np.linalg.norm(B, axis=1)[:, None]
    p.fascia(p.punti(P - N * giu + B * largo), p.punti(P - N * giu - B * largo), 0, False)


def taglia_vetri():
    ob = bpy.data.objects['gtn_carrozzeria']
    me = ob.data
    for f in me.polygons:  # il vetro di prima era solo un colore
        f.material_index = 0
    pelle = alberi('gtn_carrozzeria')
    alto_, piede, basso, fascia_, lu_a, lu_d = (filo(q, passo=.003) for q in (PARA_ALTO, PARA_PIEDE, PARA_BASSO, FASCIA_P, LUNOTTO_C, LUNOTTO_D))
    giro_b = np.array([piede[-1], (.6920, -1.20), (-.10, -1.20)])
    para_c = linea_p(alto_, basso, np.array([basso[-1], alto_[0]]))
    # il tetto e' un pannello a parte: ai lati la fuga e' piu' larga e tiene la guarnizione
    lato_t = filo(TETTO_L, passo=.003)
    fini_a, fini_l = ripassa(alto_, .0004), ripassa(lu_a, .0004)

    def tratto(dx):  # la fuga di lato spostata di dx, con le punte esatte sul parabrezza e sul lunotto
        L = lato_t + (dx, 0)
        i, j = (int(((Q - q) ** 2).sum(1).argmin()) for Q, q in ((fini_a, L[0]), (fini_l, L[-1])))
        return i, np.vstack([fini_a[i], L[1:-1], fini_l[j]]), j

    i, L, j = tratto(-TETTO_DX[0])
    M = np.vstack([fini_a[:i + 1], L[1:-1], fini_l[:j + 1][::-1]])
    M = M[M[:, 0] > 0]
    tetto_c = linea_p(np.vstack([M, (M * (-1, 1))[::-1], M[:1]]))  # tutto intero, non a meta': cosi' in mezzo non resta nessun segno
    i, L, j = tratto(TETTO_DX[1])
    foro_c = linea_p(giro_b[::-1], piede[::-1], fini_a[i:][::-1], L, fini_l[j:], lu_d, np.array([lu_d[-1], giro_b[-1]]))  # parabrezza, tetto e lunotto: un foro solo
    base_c = linea_p(piede, giro_b, np.array([(-.10, -1.20), basso[-1]]), basso[::-1])
    lun_c = linea_p(lu_a, lu_d, np.array([lu_d[-1], lu_a[0]]))
    para, base_, lun, tetto = (gemello(n, me, ob) for n in ('parabrezza', 'base_parabrezza', 'lunotto', 'tetto'))
    for q in (para, base_, lun, tetto):
        q.modifiers['specchio'].use_mirror_merge = True
    esito_ = {}

    def specchiato(L):  # linea da x = 0 in poi, piu' la sua meta' di la'
        L = L[L[:, 0] >= 0]
        return np.vstack([L, (L * (-1, 1))[::-1]])

    # zona chiara: dentro il bordo nero, con gli angoli tondi
    para_i = linea_p(specchiato(np.vstack([alto_, basso[1:]])))
    lun_i = linea_p(specchiato(np.vstack([lu_a, lu_d[1:]])))
    chiaro_p = tondo_dentro(giro_orario(da_su(para_i)), .044, 60)
    chiaro_l = tondo_dentro(giro_orario(da_su(lun_i)), .047, 60)
    fa = da_su(fascia_)
    sopra_fascia = lambda Q: Q[:, 0] > np.interp(-Q[:, 1], fascia_[:, 0], fascia_[:, 1])
    taglio_ch = chiaro_p[~sopra_fascia(chiaro_p)]
    k = int(np.linalg.norm(np.roll(taglio_ch, -1, 0) - taglio_ch, axis=1).argmax())  # la linea chiara si ferma sotto la fascia
    taglio_ch = np.roll(taglio_ch, -(k + 1), 0)
    for i, q in ((0, taglio_ch[0]), (-1, taglio_ch[-1])):
        x = -q[1]
        taglio_ch[i] = (float(np.interp(x, fascia_[:, 0], fascia_[:, 1])) if x > -.1 else q[0], q[1])
    col_p = lambda Q: np.where(sopra_fascia(Q), 0, np.where(sta_dentro(Q, chiaro_p), 1, 2))
    col_l = lambda Q: np.where(sta_dentro(Q, chiaro_l), 1, 2)
    mats = (VETRO_CHIARO, VETRO_NERO)
    esito_['parabrezza'] = intaglia_su(para, para_c, pelle, True, 0, col_p, mats, [(fa, False), (taglio_ch, False)], 2, 2)[1]
    esito_['lunotto'] = intaglia_su(lun, lun_c, pelle, True, 0, col_l, mats, [(chiaro_l, True)], 2, 2)[1]
    esito_['base'] = intaglia_su(base_, base_c, pelle, True, 0, lambda Q: np.full(len(Q), 1), (VETRO_NERO,), (), .012, 1)[1]
    n_ = len(base_.data.materials) - 1
    for f in base_.data.polygons:
        f.material_index = n_
    bpy.context.view_layer.update()
    intero(tetto)
    esito_['tetto'] = intaglia_su(tetto, tetto_c, pelle, True)[1]
    esito_['carrozzeria'] = intaglia_su(ob, foro_c, pelle, False, banda=.012)[1]
    for q in (para, base_, lun, tetto, ob):
        solo_materiali(q)

    p = Pezzo()
    for L in (np.vstack([alto_, piede[1:]]), basso, np.vstack([lu_a, lu_d[1:]])):
        nastro_su(p, pelle, L[L[:, 0] >= 0])
    aggiungi_pezzo('fughe_vetri', p, [FUGA], True).modifiers['specchio'].use_mirror_merge = True

    # viti del lunotto, nel bordo nero
    p = Pezzo()
    for x, y in ((0, .8640), (.205, .8660), (.400, .8745), (.4985, 1.0350), (.4890, 1.3500), (.4680, 1.5480), (.245, 1.6010), (0, 1.6160)):
        for s in ((1,) if x == 0 else (1, -1)):
            t = tocca_su(pelle, (y, -x))
            n = Vector((t[1].x * s if x else 0, t[1].y, t[1].z)).normalized()
            c = Vector((x * s, y, t[2]))
            a = n.orthogonal().normalized()
            b = n.cross(a)
            posa = lambda u, v, w, c=c, a=a, b=b, n=n: c + a * u + b * v + n * w
            r = .0060
            giri = [p.punti([posa(q * math.cos(g), q * math.sin(g), w) for g in np.linspace(0, 2 * np.pi, 24, endpoint=False)]) for w, q in ((-.0012, r * 1.6), (.0008, r * 1.6), (.0013, r * 1.45), (.0013, r * .9))]
            for A, B in zip(giri, giri[1:]):
                p.fascia(A, B, 0)
            vite(p, posa, 0, 0, r, 1, .0012)
    aggiungi_pezzo('viti_lunotto', p, [SCUDO, ACCIAIO])
    fai_tergicristallo(pelle)
    fai_tetto(pelle, lato_t)
    return esito_


def fai_tergicristallo(pelle):  # uno solo, quasi in mezzo, fermo in verticale: perno sulla base nera, braccio e spazzola fin dentro la fascia
    p = Pezzo()  # 0 nero opaco, 1 gomma, 2 acciaio

    def sul_vetro(x, y):
        t = tocca_su(pelle, (y, -x))
        return np.array([x, y, t[2]]), np.array([t[1].x * (1 if x >= 0 else -1), t[1].y, t[1].z])

    def barra(P, N, sezioni, mat):  # sezioni: per ogni punto un contorno (di lato, in alto)
        P, N = np.asarray(P), np.asarray(N)
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        N = N - T * (N * T).sum(1)[:, None]
        N /= np.linalg.norm(N, axis=1)[:, None]
        B = np.cross(T, N)
        giri = [p.punti([c + b * u + n * w for u, w in S]) for c, b, n, S in zip(P, B, N, sezioni)]
        for a, b in zip(giri, giri[1:]):
            p.fascia(a, b, mat)
        for g in (giri[0], giri[-1]):
            p.F.append(tuple(g))
            p.M.append(mat)

    def scatola_(l, h, z, r=.30):  # rettangolo coi lati smussati
        a, b, s = l / 2, h, min(l, h) * r
        return [(-a, z + s), (-a, z + b - s), (-a + s, z + b), (a - s, z + b), (a, z + b - s), (a, z + s), (a - s, z), (-a + s, z)]

    # spazzola: dalla parte bassa del vetro fin dentro la fascia
    s_ = np.linspace(0, 1, 60)
    SP = [sul_vetro(-.034 + .020 * s, -.862 + .610 * s) for s in s_]
    c, n = np.array([a for a, _ in SP]), liscia(np.array([b for _, b in SP]), 10)
    c = liscia(c, 6)
    fine_ = lambda s: .55 + .45 * morbido(min(s, 1 - s) / .05)
    barra(c, n, [[(-.0011, .0004), (-.0016, .0075), (.0016, .0075), (.0011, .0004)] for s in s_], 1)
    barra(c, n, [[(u * fine_(s), .0070 + (w - .0070) * fine_(s)) for u, w in ((-.0062, .0070), (-.0062, .0095), (-.0030, .0125), (.0010, .0165), (.0030, .0165), (.0052, .0100), (.0062, .0070))] for s in s_], 0)
    # braccio: esce dal perno e arriva a meta' spazzola
    perno, np_ = sul_vetro(-.012, -.993)
    k0 = int(np.argmin(np.abs(s_ - .50)))
    fine_b = c[k0] + n[k0] * .0165
    punti_, norme_ = [], []
    for s in np.linspace(0, 1, 40):
        y = perno[1] + (fine_b[1] - perno[1]) * s
        x = perno[0] + (fine_b[0] + .0 - perno[0]) * morbido(s)
        q, m = sul_vetro(x, y)
        punti_.append(q)
        norme_.append(m)
    q, m = np.array(punti_), liscia(np.array(norme_), 30)
    q = liscia(q, 30)
    s2 = np.linspace(0, 1, 40)
    alt = np.array([.0200 + .0080 * morbido(s / .25) - .0100 * morbido((s - .55) / .45) for s in s2])
    q = q + m * alt[:, None]
    barra(q, m, [scatola_(.0240 - .0060 * morbido((s - .16) / .06) - .0070 * s, .0130 - .0055 * morbido((s - .16) / .06), 0) for s in s2], 0)
    # attacco sulla spazzola
    k1 = [k0 - 3, k0 - 2, k0, k0 + 2, k0 + 3]
    barra(c[k1], n[k1], [scatola_(l, h, .0080, .25) for l, h in ((.0130, .0100), (.0160, .0150), (.0170, .0175), (.0160, .0150), (.0130, .0100))], 0)
    # perno con dado
    a_ = np.array([1., 0, 0]) - np_ * np_[0]
    a_ /= np.linalg.norm(a_)
    b_ = np.cross(np_, a_)
    centro_ = np.array(q[0]) - m[0] * alt[0]
    posa = lambda u, v, w: Vector(centro_ + a_ * u + b_ * v + np_ * w)
    giri = [p.punti([posa(r * math.cos(g), r * math.sin(g), w) for g in np.linspace(0, 2 * np.pi, 32, endpoint=False)]) for w, r in ((-.010, .0190), (.0030, .0190), (.0045, .0175), (.0050, .0130), (.0330, .0130), (.0345, .0118), (.0350, .0075))]
    for A, B in zip(giri, giri[1:]):
        p.fascia(A, B, 0)
    p.F.append(tuple(giri[-1]))
    p.M.append(0)
    giri = [p.punti([posa(r * math.cos(g), r * math.sin(g), w) for g in np.linspace(0, 2 * np.pi, 6, endpoint=False)]) for w, r in ((.0345, .0070), (.0395, .0070), (.0402, .0060))]
    for A, B in zip(giri, giri[1:]):
        p.fascia(A, B, 2)
    p.F.append(tuple(giri[-1]))
    p.M.append(2)
    aggiungi_pezzo('tergicristallo', p, [FARO_NERO, VETRO_NERO, ACCIAIO])


# --- TETTO, dalle foto della GT3 R 2026: pannello liscio tra parabrezza e lunotto, guarnizione nera ai lati e, dal lato di chi guida,
# lo sportello di soccorso con sette viti a filo e il foro nero. Misure (x, y) ricavate dalla foto dall'alto.
SPORT_T = [(-.0220, .0480), (.4660, .0480), (.4500, .6550), (-.0220, .6550)]
SPORT_R = .032
VITI_T = [(.0060, .0740), (.2210, .0740), (.4360, .0740), (.0060, .3520), (.0060, .6290), (.2140, .6290), (.4220, .6290)]
FORO_T = (.4240, .1470, .0165)  # centro e raggio
GUARN = materiale('gtn_guarnizione', (0.010, 0.010, 0.011), 0.6)
GUARN.diffuse_color = (0.04, 0.04, 0.045, 1)


def su_pelle(pelle, x, y):  # punto e normale, buoni anche dall'altra parte della mezzeria
    t = tocca_su(pelle, (y, -x))
    if not t:
        return None
    return Vector((x, y, t[2])), Vector((t[1].x * (1 if x > 0 else -1), t[1].y, t[1].z)).normalized()


def fai_tetto(pelle, lato_t):
    tetto = bpy.data.objects['gtn_tetto']
    porta = bpy.data.objects.new('gtn_sportello_tetto', tetto.data.copy())
    porta.data.name = 'sportello_tetto'
    raccolta.objects.link(porta)
    C = tondo_ang(SPORT_T, SPORT_R / .5523 * .72, 14)
    C = ripassa(np.vstack([C, C[:1]]), .0045)[:-1]
    intaglia_su(tetto, C, pelle, False)
    intaglia_su(porta, C, pelle, True)
    cx, cy, r = FORO_T
    foro = cerchio(cx, cy, r, r, 48)
    intaglia_su(porta, foro, pelle, False, banda=.012, chiudi=0)

    # fondo nero sotto alle fughe
    p = Pezzo()
    nastro_su(p, pelle, lato_t, .0085)
    aggiungi_pezzo('fughe_tetto', p, [FUGA], True)
    p = Pezzo()
    T = [su_pelle(pelle, *q) for q in ripassa(np.vstack([C, C[:1]]), .008)[:-1]]
    P, N = np.array([a for a, _ in T]), np.array([b for _, b in T])
    B = np.cross(np.roll(P, -1, 0) - np.roll(P, 1, 0), N)
    B /= np.linalg.norm(B, axis=1)[:, None]
    p.fascia(p.punti(P - N * .013 + B * .010), p.punti(P - N * .013 - B * .010), 0)
    aggiungi_pezzo('fuga_sportello', p, [FUGA])

    # guarnizione di gomma nella fuga di lato
    p = Pezzo()
    L = ripassa(lato_t - ((TETTO_DX[0] - TETTO_DX[1]) / 2, 0), .010)
    lu = np.cumsum(np.r_[0, np.linalg.norm(np.diff(L, axis=0), axis=1)])
    s = np.concatenate([[.0035], np.linspace(.0050, lu[-1] - .0050, 100), [lu[-1] - .0035]])
    L = np.stack([np.interp(s, lu, L[:, k]) for k in (0, 1)], 1)
    B = np.gradient(L, axis=0)
    B = np.stack([B[:, 1], -B[:, 0]], 1) / np.linalg.norm(B, axis=1)[:, None]
    PR = [(-.0029, -.0095), (-.0029, -.0032), (-.0025, -.0020), (-.0015, -.0012), (0, -.0009), (.0015, -.0012), (.0025, -.0020), (.0029, -.0032), (.0029, -.0095)]
    giri = []
    for k, (q, b) in enumerate(zip(L, B)):  # scende dritta come le pareti della fuga, e sopra segue la pelle
        giu = .0015 if k in (0, len(L) - 1) else 0
        giri.append(p.punti([su_pelle(pelle, *(q + b * u))[0] + Vector((0, 0, w - giu)) for u, w in PR]))
    for a, b in zip(giri, giri[1:]):
        p.fascia(a, b, 0)
    for g in (giri[0], giri[-1]):
        p.F.append(tuple(g))
        p.M.append(0)
    aggiungi_pezzo('guarnizioni_tetto', p, [GUARN], True)

    # viti a filo dello sportello e anello nero del foro
    def posa_in(x, y):
        c, n = su_pelle(pelle, x, y)
        a = (Vector((1, 0, 0)) - n * n.x).normalized()
        b = n.cross(a)
        return lambda u, v, w: c + a * u + b * v + n * w

    p = Pezzo()
    for x, y in VITI_T:
        posa = posa_in(x, y)
        giri = [p.punti([posa(q * math.cos(g), q * math.sin(g), w) for g in np.linspace(0, 2 * np.pi, 32, endpoint=False)]) for w, q in ((-.0010, .0088), (.0005, .0088), (.0009, .0084), (.0009, .0066), (.0003, .0062))]
        for a, b in zip(giri, giri[1:]):
            p.fascia(a, b, 0)
        vite(p, posa, 0, 0, .0058, 1, .0004)
    posa = posa_in(cx, cy)
    prof_ = ((.0010, r + .0026, 2), (.0014, r + .0018, 2), (.0014, r - .0006, 2), (.0008, r - .0016, 2), (-.0100, r - .0022, 2), (-.0104, r * .5, 3))
    giri = [(p.punti([posa(q * math.cos(g), q * math.sin(g), w) for g in np.linspace(0, 2 * np.pi, 48, endpoint=False)]), m) for w, q, m in ((-.0008, r + .0027, 2),) + prof_]
    for (a, _), (b, m) in zip(giri, giri[1:]):
        p.fascia(a, b, m)
    p.F.append(tuple(giri[-1][0]))
    p.M.append(3)
    aggiungi_pezzo('viti_tetto', p, [VERNICE, ACCIAIO, GUARN, FUGA])


def fai_fondo_abitacolo():  # vasca nera e liscia: coi vetri trasparenti non si deve vedere l'auto vuota. L'abitacolo vero si fara' a parte
    lati_ = alberi(*('gtn_' + n for n in ('carrozzeria', 'parafanghi', 'porte', 'sottoporta', 'finestrini', 'vetrini', 'sfogo_lato', 'presa_lato', 'passaruota')))
    ALTO_V = .806
    PROF = filo([(-.935, .768), (-.88, .774), (-.72, .776), (-.62, .768), (-.575, .725), (-.560, .60), (-.545, .34), (-.50, .235), (-.40, .215), (0, .210), (.45, .215), (.56, .240), (.61, .34), (.645, .60), (.69, .715), (.78, .745), (1.10, .750), (1.40, .765), (1.56, .795), (1.615, .835), (1.632, .888)], passo=.02)

    def largo(y, z):
        d = []
        for dy, dz in ((0, 0), (.02, 0), (-.02, 0), (0, .02), (0, -.02)):
            h = lati_.ray_cast(Vector((.05, y + dy, z + dz)), Vector((1, 0, 0)))
            if h[0]:
                d.append(h[0].x)
        return min(min(d) if d else .80, .80) - .016

    righe = []
    for y, z in PROF:
        zz = [z + (max(ALTO_V, z) - z) * float(morbido((y + .74) / .10)) * t for t in np.linspace(0, 1, 10)]
        righe.append([largo(y, q) for q in zz])
    W = np.array(righe)
    for _ in range(5):  # il piu' stretto tra i vicini, poi disteso: niente grinze e mai fuori dalle fiancate
        W = np.min([np.vstack([W[:1], W[:-1]]), W, np.vstack([W[1:], W[-1:]])], 0)
    for _ in range(5):
        W = (np.vstack([W[:1], W[:-1]]) + 2 * W + np.vstack([W[1:], W[-1:]])) / 4
        W[:, 1:-1] = (W[:, :-2] + 2 * W[:, 1:-1] + W[:, 2:]) / 4
    p = Pezzo()
    prima = None
    for (y, z), w in zip(PROF, W):
        zz = [z + (max(ALTO_V, z) - z) * float(morbido((y + .74) / .10)) * t for t in np.linspace(0, 1, 10)]
        g = p.punti([(w[0] * t, y, z) for t in np.linspace(0, 1, 9)] + [(a, y, q) for a, q in list(zip(w, zz))[1:]])
        if prima:
            p.fascia(prima, g, 0, False)
        prima = g
    aggiungi_pezzo('fondo_abitacolo', p, [FONDO_A], True, 40).modifiers['specchio'].use_mirror_merge = True


VETRI_ = taglia_vetri()
for _n in ('finestrini', 'vetrini'):
    solo_materiali(bpy.data.objects['gtn_' + _n])
fai_fondo_abitacolo()


result = {'prese': PRESE, 'fari': FARI, 'passaruota': VANI, 'ruote': RUOTE, 'pezzi': PEZZI, 'alette': ALETTE, 'splitter_mm': SCARTO_SPLITTER, 'punti': len(chiavi), 'facce': len(facce), 'errore_max_mm': round(err * 1000, 2), 'disteso_mm': DISTESO, 'bocca_cofano': BOCCA_COFANO, 'montanti': MONTANTI, 'sfoghi': SFOGHI, 'chiusure': CHIUSURE, 'traino': TRAINO, 'sfogo_lato': SFOGO_LATO, 'fianco': FIANCO_, 'presa_lato': PRESA_LATO, 'vetri': VETRI_}
