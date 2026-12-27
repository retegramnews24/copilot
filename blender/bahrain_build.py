# Oggetti tipici delle piste (docs/oggetti-piste.md): Bahrain, la tribuna centrale con le tende bianche e la torre rotonda di Sakhir.
#   python blender/bahrain_build.py [--prova] [--vedi cartella]   (bpy; oppure blender -b --factory-startup --python …)
# Scrive blender/tribuna-bahrain.blend e blender/torre-bahrain.blend. Metri, Z da terra, davanti verso -Y. Niente marchi veri.
# Misurato sulle due foto dal satellite a 1 m del 30 novembre 2022 (Satellogic EarthView, CC BY 4.0), con le ombre e l'inclinazione
# della vista per le altezze (circa 2 m di scarto). Tribuna: lunga 358 m e larga 32, bordo del tetto a 19 m, otto torrette a traliccio
# di 8 m di lato alte 37, una ogni 45,5 m, tre onde sul bordo per ogni tenda. Torre: corona larga 38 m, a 32 m da terra, con 12 punte
# e un cortile in mezzo largo 22. A occhio, dalle descrizioni (la foto dall'alto non lo fa vedere): gradinata, colonne e forma delle
# tende; nella torre i nove piani, i balconi che si allargano salendo, vetri, costole e strisce di luce.
import math
import os
import sys

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from fuji_build import salva  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

PASSO, TENDE, FONDO, BORDO, CIMA = 45.5, 8, 32.2, 19.0, 37.0
TORRETTA = (26.6, 4.1)  # a che distanza dal bordo davanti, mezzo lato


def tribuna():
    pulisci()
    C = raccolta('Tribuna di Bahrain')
    TELO, BIANCO = materiale('telo', '#f6f3ea', .6), materiale('bianco', '#eeeae0', .55)
    SEDUTE, CEMENTO = materiale('sedute', '#c9b48f', .75), materiale('cemento', '#cdbfa5', .9)
    ROSSO, SCURO = materiale('rosso', '#a3262c', .6), materiale('scuro', '#4a4a4c', .7)
    x1 = PASSO * TENDE / 2 - 3
    centri = [(k - (TENDE - 1) / 2) * PASSO for k in range(TENDE)]

    # gradinata: muro, gradoni di 80 cm, ripiano, muro dietro
    g, giro, n = Pezzo(), [(2, 0), (2, 1.8)], 26
    for i in range(n):
        y, z = 3 + 21.5 * i / n, 1.8 + 11.4 * (i + 1) / n
        giro += [(y, z), (y + 21.5 / n, z)]
    giro += [(31, 13.2), (31, 0)]
    for k, ((a, b), (c, d)) in enumerate(zip(giro, giro[1:])):
        g.aggiungi([(-x1, a, b), (x1, a, b), (x1, c, d), (-x1, c, d)], [[0, 1, 2, 3]], SEDUTE if 1 < k < len(giro) - 3 else CEMENTO)
    for x in (-x1, x1):
        g.aggiungi([(x, a, b) for a, b in giro], [list(range(len(giro)))], CEMENTO)
    g.oggetto('gradinata', C)

    s = Pezzo()
    for k in range(TENDE * 3 + 1):
        x = -x1 + 2 * x1 * k / (TENDE * 3)
        s.aggiungi([(x - .7, 3, 2.35), (x + .7, 3, 2.35), (x + .7, 24.5, 13.75), (x - .7, 24.5, 13.75)], [[0, 1, 2, 3]], CEMENTO)
    s.scatola((0, 1.9, 2.4), (2 * x1, .15, 1.2), BIANCO)
    s.oggetto('scalette', C)

    # le tende: scendono dalla torretta ai bordi con la pancia in giù; tre onde sul bordo davanti e una dietro
    t, ny, nx = Pezzo(), 10, 24
    ty, tl = TORRETTA
    for c in centri:
        V = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = -1 + 2 * i / nx, j / ny
                onda = abs(math.cos(math.pi * 1.5 * (u + 1)))  # 1 sulle punte, 0 in mezzo all'onda
                y = v * FONDO + (1 - v) * 1.4 * (1 - onda) - v ** 4 * 3.2 * (1 - u * u)
                dx, dy = max(0, abs(u) * PASSO / 2 - tl), max(0, abs(y - ty) - tl)
                largo = FONDO - ty - tl if y > ty else ty - tl
                d = min(1, math.hypot(dx / (PASSO / 2 - tl), dy / max(.1, largo)))
                z = BORDO + (CIMA - 5 - BORDO) * (1 - d) ** 1.7 + .9 * onda * (1 - v)
                V.append((c + u * PASSO / 2, y, z))
        r = nx + 1
        t.aggiungi(V, [[j * r + i, j * r + i + 1, (j + 1) * r + i + 1, (j + 1) * r + i] for j in range(ny) for i in range(nx)], TELO)
    t.oggetto('tetto', C, liscio=40)

    # le torrette aperte in cima alle tende, colonne e tiranti
    o = Pezzo()
    for c in centri:
        P = [(c + a * tl, ty + b * tl) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for (x, y), (p, q) in zip(P, P[1:] + P[:1]):
            o.tubo([(x, y, 13.2), (x, y, CIMA)], .3, BIANCO, 6)
            for z in (CIMA - 5, CIMA - 2.5, CIMA):
                o.tubo([(x, y, z), (p, q, z)], .2, BIANCO, 4)
            m = ((x + p) / 2, (y + q) / 2)
            o.tubo([(*m, CIMA - 5), (*m, CIMA)], .14, BIANCO, 4)
        o.tubo([(c - tl, ty, CIMA), (c + tl, ty, CIMA)], .14, BIANCO, 4)
        o.tubo([(c, ty - tl, CIMA), (c, ty + tl, CIMA)], .14, BIANCO, 4)
    for k in range(TENDE + 1):
        x = -PASSO * TENDE / 2 + PASSO * k
        x += .5 if k == 0 else -.5 if k == TENDE else 0
        o.tubo([(x, 10, 5.5), (x, 1, BORDO + .5)], .28, BIANCO, 6)
        o.tubo([(x, 30.5, 0), (x, FONDO, BORDO)], .32, BIANCO, 6)
    o.oggetto('colonne', C)

    # la fascia davanti col nome del circolo e la parete dietro
    f = Pezzo()
    f.scatola((0, 1.95, 1), (2 * x1, .16, 1.5), ROSSO)
    f.scatola((0, 28, 15), (2 * x1, 5, 3.4), CEMENTO)
    f.scatola((0, 25.4, 15), (2 * x1 - 4, .2, 1.9), SCURO)
    f.oggetto('fascia', C)
    for x in (-125, 0, 125):
        scritta('scritta', 'BINOTTOLAND', BIANCO, C, (x, 1.8, 1), (math.pi / 2, 0, 0), alto=.95)
    luce_e_camera((-150, -115, 52), (-52, 6, 14), 30, inclina=(50, 0, -40), pavimento=None)
    salva('tribuna-bahrain')


def torre():
    pulisci()
    C = raccolta('Torre di Sakhir')
    BIANCO, TELO = materiale('bianco', '#efece3', .55), materiale('telo', '#faf7ef', .55)
    SABBIA, SCURO = materiale('cemento', '#cdbfa5', .9), materiale('scuro', '#55575a', .7)
    VETRO = materiale('vetro_scuro', '#24353f', .12, .3)
    LUCE = materiale('led_torre', '#8fd0ff', .5, luce=.9)
    raggio = lambda z: 12.6 + 4.4 * max(0, (z - 4.6) / 24.6) ** 1.5  # i balconi, sempre più larghi  # noqa: E731
    piani = [4.6 + 3.1 * k for k in range(9)]
    tetto = piani[-1]
    giri = 48

    b, v, u = Pezzo(), Pezzo(), Pezzo()
    b.tornio([(.0, 15), (.5, 15), (.5, 0)], SABBIA, asse='z', lati=giri, chiuso=False)
    v.tornio([(.4, 10.8), (4.4, 10.8)], VETRO, asse='z', lati=giri, chiuso=False)
    for k, z in enumerate(piani):
        r = raggio(z)
        # soletta e parapetto pieno; sotto, la striscia di luce
        b.tornio([(z - .35, 9), (z - .35, r), (z + 1.0, r + .12), (z + 1.0, r - .15), (z, r - .15), (z, 9)], BIANCO, asse='z', lati=giri, chiuso=False)
        u.tornio([(z - .42, r - .05), (z - .42, r + .16), (z - .02, r + .18), (z - .02, r)], LUCE, asse='z', lati=giri, chiuso=False)
        if k + 1 < len(piani):
            v.tornio([(z, r - 2.2), (piani[k + 1] - .3, raggio(piani[k + 1]) - 2.2)], VETRO, asse='z', lati=giri, chiuso=False)
    b.tornio([(tetto, 11), (tetto, 0)], SCURO, asse='z', lati=giri, chiuso=False)
    b.scatola((-2, 2, tetto + 1.2), (7, 5, 2.4), SABBIA)
    b.scatola((4.5, -3, tetto + .8), (3, 4, 1.6), SCURO)
    b.oggetto('piani', C)
    v.oggetto('vetri', C)
    u.oggetto('strisce', C)

    # dodici costole dal suolo alla corona, e dodici tende a punta
    c, t = Pezzo(), Pezzo()
    for k in range(12):
        a = 2 * math.pi * (k + .5) / 12  # (il davanti sta tra due costole)
        P = lambda r, z, d=0: (math.cos(a + d) * r, math.sin(a + d) * r, z)  # noqa: E731,B023
        c.tubo([P(raggio(z) + .35 if z > 4 else 13.2, z) for z in (0, 4.6, 10.8, 17, 23.2, tetto)] + [P(19, 32)], .3, BIANCO, 6)
        c.tubo([P(11, tetto), P(11, 31.4)], .2, BIANCO, 6)
        m = math.pi / 12
        n = 6
        V = []
        for j in range(5):  # dall'interno (0) alla punta (4)
            w = j / 4
            for i in range(n + 1):
                q = -1 + 2 * i / n
                r = 11 + (5.6 + 2.8 * (1 - abs(q)) ** 1.4) * w
                z = 31.3 + (.9 * (1 - abs(q)) ** 1.2 - 1.9 * abs(q) ** 1.5) * w
                V.append(P(r, z, m * q))
        r = n + 1
        t.aggiungi(V, [[j * r + i, (j + 1) * r + i, (j + 1) * r + i + 1, j * r + i + 1] for j in range(4) for i in range(n)], TELO)
    c.oggetto('costole', C)
    t.oggetto('corona', C, liscio=50)

    # l'ingresso e il nome del circolo, una lettera per volta attorno al penultimo piano
    e = Pezzo()
    e.scatola((0, -14.5, 3.9), (9, 7, .4), BIANCO)
    for x in (-4, 4):
        e.tubo([(x, -17.3, 0), (x, -17.3, 3.8)], .2, BIANCO, 6)
    e.scatola((0, -10.9, 1.9), (5, .4, 3), SCURO)
    e.oggetto('ingresso', C)
    z, nome = piani[7] + .42, 'BINOTTOLAND'
    for k, lettera in enumerate(nome):
        a = (k - (len(nome) - 1) / 2) * .043
        r = raggio(piani[7]) + .3
        scritta('scritta', lettera, SCURO, C, (r * math.sin(a), -r * math.cos(a), z), (math.pi / 2, 0, a), alto=.82)
    luce_e_camera((-48, -84, 30), (0, 0, 16.5), 38, inclina=(50, 0, -40), pavimento=None)
    salva('torre-bahrain')


if __name__ == '__main__':
    tribuna()
    torre()
