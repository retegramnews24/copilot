# Binotto GT, livree delle gare vere del 2026 (IMSA e GT World Challenge Europe), disegnate guardando le foto. Lo chiama gt_livree.py e usa
# i suoi attrezzi: Lavagna, nastro, curva, parola... Solo lettere nostre (parola), cosi' il disegno si rifa' uguale su ogni computer: i disegni
# grandi in textures/ non servono nel repo. Niente marchi veri.
#   misure utili: muso y -2.3, ruote y -1.31 e +1.15, porte y -.72..+.53, sotto porta z < .21, tetto z > .93, coda y > 1.6
NERO_C, CHIARO_L = (.060, .062, .068), (.97, .97, .97)


def tinte_gara(faro=(.86, .93, 1.0), cerchio=(.022, .022, .025), lucido=.6):
    return {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
            'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': (cerchio, .28, lucido),
            'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': (faro, .08, 0)}


def fianchi(q):  # i due lati: come si legge, come si disegna (y, altezza lungo la pelle), segno, dove vale
    for come, pelle, v in (('sin', 'fianco_s', 1), ('des', 'fianco_d', -1)):
        yield come, pelle, v, q.x * v > .6


def zone(q):  # le parti viste dall'alto
    y, z = q.y, q.z
    return (y < -.62) & (z > .42), (z > .90) & (y > -.45) & (y < 1.62), (z > .70) & (y > 1.55)  # cofano, tetto, coda


def sotto_porta(q):
    return (q.z < .2125) & (abs(q.x) > .75) & (q.y > -.96) & (q.y < .98)


def gara(q, numero, fondo, cifra, scritte, vetro=(BIANCO_L, NERO_L), angoli=None, bocca=True, presa=True, adesivo=(GIALLO_L, ROSSO_L), striscia=None, dietro=True, cofano=None):
    # quello che hanno tutte: bocca, presa del cofano, fascia del parabrezza (angoli: colore ai due lati), tabelle sulle porte, adesivi, dietro
    # fondo e cifra: colori della tabella; striscia: colore della riga in cima alla tabella; cofano: colore del fondo del numero sul cofano
    x, y, z = q.x, q.y, q.z
    muso = (y < -1.9) & (z > .05)
    if bocca:
        q.dipingi(NERO_C, 'dav', lati(BOCCA_NERA), solo=muso)
        for v in (-1, 1):
            q.scrivi(BIANCO_L, 'dav', parola('SBINNO'), (v * .715, .185), .020, .105, solo=muso)
            strisce3(q, 'dav', (v * .715, .222), .024, solo=muso)
    scudo(q, 'su_dav', (0, -2.165), .062)
    if presa:
        presa_netta(q)
    q.C[(z < .098) & (abs(x) > .75) & (y > -.96) & (y < 1.0)] = (.10, .10, .105)
    fascia = (y > -.40) & (y < -.17) & (z > 1.02) & (abs(x) < .66)
    q.dipingi(vetro[0], 'su_dav', bordo_fascia(), solo=fascia)
    if angoli is not None:
        q.dipingi(angoli, 'su_dav', bordo_fascia(), solo=fascia & (abs(x) > .50))
    q.scrivi(vetro[1], 'su_dav', parola('BINOTTO GT', .11, .25), (0, -.276), .070, .90, solo=fascia)
    if cofano is not None:  # numero sul cofano, sotto al parabrezza
        alto_ = (z > .55) & (y < -.7)
        q.dipingi(cofano, 'su_dav', rett(.30, .135, .008), dove=(0, -1.135), solo=alto_)
        q.scrivi(cifra, 'su_dav', parola(numero), (0, -1.135), .100, .25, solo=alto_)
    for come, pelle, v, lato_ in fianchi(q):
        c = v * -.515
        q.dipingi(striscia or BIANCO_L, come, rett(.279, .289, .012), dove=(c, .520), solo=lato_)
        q.dipingi(fondo, come, rett(.271, .281, .010), dove=(c, .520), solo=lato_)
        q.dipingi(striscia or BIANCO_L, come, rett(.271, .052, .004), dove=(c, .634), solo=lato_)
        q.scrivi(NERO_L if striscia is None else BIANCO_L, come, parola('BINOTTO GT', .13), (c, .634), .024, .22, solo=lato_)
        q.scrivi(cifra, come, parola(numero), (c, .492), .130, .235, solo=lato_)
        davanti = lato_ & (y < -1.60)
        if adesivo:
            q.dipingi(adesivo[0], come, rett(.150, .044, .003), dove=(v * -1.700, .462), solo=davanti)
            q.scrivi(adesivo[1], come, parola('SBINNO', .11, .15), (v * -1.700, .462), .023, .125, solo=davanti)
    if dietro:
        basso = y > 1.9
        q.dipingi(CHIARO_L, 'die', rett(.44, .054, .003), dove=(0, .545), solo=basso)
        strisce3(q, 'die', (-.180, .545), .030, solo=basso)
        q.scrivi(NERO_L, 'die', parola('BINOTTO GT', .13), (-.040, .545), .022, .19, solo=basso)
        q.scrivi(ROSSO_L, 'die', parola(numero), (.155, .545), .038, .11, solo=basso)
        for v in (-1, 1):
            q.dipingi(GIALLO_L, 'die', rett(.150, .046, .003), dove=(v * .735, .560), solo=basso)
            q.scrivi(ROSSO_L, 'die', parola('SBINNO', .11, .15), (v * .735, .560), .024, .125, solo=basso)


def macchia(u, v, r, seme):  # chiazza irregolare
    g = np.random.default_rng(seme)
    t = np.linspace(0, 2 * np.pi, 9, endpoint=False)
    k = r * (1 + .28 * (g.random(9) - .5))
    return lati(curva(np.stack([u + k * np.cos(t), v + k * np.sin(t) * (.8 + .3 * g.random())], 1), 8, True))


def denti(P, da, a, n, lungo, largo=.92, giu=-1):  # una fila di denti lungo una curva, da un posto all'altro (0..1); giu=-1: a destra di chi cammina
    C = curva(P, 30)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    p = lambda k: np.array([np.interp(k * s[-1], s, C[:, j]) for j in (0, 1)])
    for i in range(n):
        A, B = p(da + (a - da) * (i + .5 - largo / 2) / n), p(da + (a - da) * (i + .5 + largo / 2) / n)
        T = B - A
        N = np.array((-T[1], T[0])) / max(np.linalg.norm(T), 1e-6) * giu
        l = (lungo[i % len(lungo)] if isinstance(lungo, (list, tuple)) else lungo)
        t = np.linspace(0, 1, 9)[:, None]
        M = (A + B) / 2 + N * l
        u, v = A * (1 - t) ** 2 + 2 * t * (1 - t) * (A * .86 + B * .14 + N * l * .62) + M * t * t, B * (1 - t) ** 2 + 2 * t * (1 - t) * (B * .86 + A * .14 + N * l * .62) + M * t * t
        yield lati(np.vstack([u, v[::-1]]))


# ------------------------------------------------------------------ il dinosauro: verde col 77 («Rexy») e rosa col 177 («Roxy»)
def dinosauro(P, numero, base, chiazze, riga, oro, cifra, tabella_, unghie, occhio):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = base
    cofano, tetto, coda = zone(q)
    avorio = (.975, .955, .890)
    # chiazze
    for i, (u, w, r) in enumerate(((.10, -1.93, .050), (.20, -1.97, .036), (-.13, -1.96, .046), (-.03, -1.99, .030), (.47, -1.45, .042), (.56, -1.30, .030), (-.50, -1.38, .040), (-.44, -1.24, .028),
                                   (.45, -2.02, .040), (-.47, -2.05, .036), (.84, -1.22, .050), (-.86, -1.30, .046), (.58, -2.20, .030), (-.60, -2.18, .034))):
        q.dipingi(chiazze, 'su_dav', macchia(u, w, r, i), solo=cofano)
    for i, (u, w, r) in enumerate(((.62, 1.66, .050), (.50, 1.86, .036), (-.60, 1.74, .046), (-.70, 1.92, .034), (.74, 1.95, .030))):
        q.dipingi(chiazze, 'su_dav', macchia(u, w, r, 40 + i), solo=(y > 1.5) & (z > .55))
    for i, (u, w, r) in enumerate(((.10, .470, .060), (-.33, .455, .070), (.52, .405, .052), (.32, .360, .040), (-.62, .330, .040), (-.10, .340, .036))):
        q.dipingi(chiazze, 'die', macchia(u, w, r, 60 + i), solo=y > 1.9)
    for come, pelle, v, lato_ in fianchi(q):
        for i, (u, w, r) in enumerate(((.16, .385, .062), (.28, .500, .040), (.06, .500, .034), (-.18, .370, .030), (.48, .700, .050), (.60, .640, .034), (-1.05, .690, .046), (-.92, .600, .034), (1.00, .840, .050),
                                       (1.34, .905, .060), (1.52, .820, .036), (1.66, .660, .044), (1.78, .520, .050), (-1.72, .560, .040), (-1.62, .660, .028))):
            q.dipingi(chiazze, pelle, macchia(u, w, r, 80 + i), solo=lato_)
    # schiena: costole che si chiudono verso il centro, la linea della spina e una riga d'oro
    for v in (-1, 1):
        for i, (a, b, l) in enumerate(((-.08, .02, .30), (.04, .17, .34), (.17, .32, .36), (.30, .47, .38), (.43, .61, .38), (.56, .74, .34))):
            q.dipingi(riga, 'su_dav', lati(nastro([(v * .60, a), (v * .46, a + .005), (v * (.60 - l), b)], [.030, .018, .002])), solo=tetto)
        for i, w in enumerate((1.64, 1.73, 1.82)):
            q.dipingi(riga, 'su_dav', lati(nastro([(v * .50, w), (v * .36, w - .010), (v * .18, w + .040)], [.030, .020, .002])), solo=coda)
    spina = [(-.02, -.16), (.05, .02), (.20, .16), (.24, .34), (.12, .52), (.06, .78)]
    q.dipingi(chiazze, 'su_dav', lati(nastro([(a - .07, b + .01) for a, b in spina], [.004, .07, .13, .15, .14, .10])), solo=tetto)
    q.dipingi(riga, 'su_dav', lati(nastro(spina, [.004, .034, .046, .044, .036, .030])), solo=tetto)
    q.dipingi(oro, 'su_dav', lati(nastro(spina, [.002, .020, .030, .028, .022, .018])), solo=tetto)
    # rughe intorno ai fari e sopra agli occhi
    for v in (-1, 1):
        for r, w, a, b in ((.205, .012, 200, 320), (.235, .016, 215, 350), (.266, .010, 235, 335)):
            t = np.radians(np.linspace(a, b, 12))
            q.dipingi(riga, 'su_dav', lati(nastro(np.stack([v * (.690 + r * np.cos(t)), -1.765 + r * 1.06 * np.sin(t)], 1), [.001, w, w, .001])), solo=cofano | (y < -1.6))
        # occhio: il gancio del cofano fa da pupilla
        o = lambda P_: np.array(P_, float) * (v, 1) + (v * .298, -2.082)
        fronte_ = (y < -1.85) & (ax > .1)
        q.dipingi(riga, 'su_dav', lati(curva(o([(-.118, -.020), (-.040, .040), (.050, .042), (.122, .006), (.050, -.036), (-.040, -.040)]), 10, True)), solo=fronte_)
        q.dipingi(avorio, 'su_dav', lati(curva(o([(-.094, -.016), (-.036, .024), (.044, .027), (.098, .005), (.044, -.024), (-.036, -.027)]), 10, True)), solo=fronte_)
        q.dipingi(occhio, 'su_dav', lati(cerchio(*o([(.006, .001)])[0], .034)), solo=fronte_)
        for s, w in ((.078, .020), (.116, .012)):
            q.dipingi(riga, 'su_dav', lati(nastro(o([(-.130, s - .040), (-.030, s + .022), (.080, s + .012), (.160, s - .040)]), [.001, w, w, .001])), solo=fronte_)
        q.dipingi(riga, 'su_dav', lati(nastro(o([(-.090, -.062), (.010, -.078), (.110, -.050)]), [.001, .012, .001])), solo=fronte_)
    # bocca coi denti, che gira sui fianchi
    muso = (y < -1.9) & (z > .03)
    labbro = [(-.90, .285), (-.80, .352), (-.64, .398), (-.34, .424), (0, .432), (.34, .424), (.64, .398), (.80, .352), (.90, .285)]
    q.dipingi(riga, 'dav', lati(np.vstack([curva([(a * 1.01, b + .018) for a, b in labbro]), [(.92, 0), (-.92, 0)]])), solo=muso)
    q.dipingi(NERO_C, 'dav', lati(np.vstack([curva(labbro), [(.90, 0), (-.90, 0)]])), solo=muso)
    for E in denti(labbro, .055, .945, 19, [.082, .098, .088]):
        q.dipingi(avorio, 'dav', E, solo=muso & (ax < .86))
    for v in (-1, 1):
        for E in denti([(v * .88, .055), (v * .80, .085), (v * .70, .060)], .02, .98, 3, [.085, .100, .070], .86, v):
            q.dipingi(avorio, 'dav', E, solo=muso & (ax < .86))
    for come, pelle, v, lato_ in fianchi(q):
        davanti = lato_ & (ax > .80) & (y < -1.60)
        sopra_ = [(-2.38, .375), (-2.16, .345), (-1.98, .290), (-1.84, .205), (-1.77, .110)]
        q.dipingi(riga, pelle, lati(np.vstack([curva([(a + .012, b + .016) for a, b in sopra_]), [(-1.80, .03), (-2.40, .03)]])), solo=davanti)
        q.dipingi(NERO_C, pelle, lati(np.vstack([curva(sopra_), [(-1.83, .03), (-2.40, .03)]])), solo=davanti)
        for E in denti(sopra_, .18, .94, 7, [.078, .066, .056], .88):
            q.dipingi(avorio, pelle, E, solo=davanti)
        for E in denti([(-2.22, .060), (-2.05, .070), (-1.86, .070)], .05, .95, 5, [.085, .070], .84, 1):
            q.dipingi(avorio, pelle, E, solo=davanti)
        for s in (0, .05):
            q.dipingi(riga, pelle, lati(nastro([(-1.71 + s, .100), (-1.690 + s, .220), (-1.740 + s, .330)], [.001, .014, .001])), solo=davanti)
        # zampa dietro: coscia, dita e unghie bianche sulla minigonna
        basso = lato_ & (y > -.96) & (y < .98)
        gamba = curva([(-.02, .05), (.02, .215), (.20, .270), (.42, .300), (.58, .370), (.66, .500), (.80, .640), (1.05, .600), (1.05, .05)], 14)
        q.dipingi(riga, pelle, lati(gamba + (-.013, .010)), solo=basso)
        q.dipingi(chiazze, pelle, lati(gamba), solo=basso)
        for k in range(3):
            c = .140 + .190 * k
            dito = curva([(c - .100, .05), (c - .096, .170), (c - .040, .262), (c + .048, .262), (c + .098, .170), (c + .100, .05)], 10)
            q.dipingi(riga, pelle, lati(dito * (1, 1) + (0, .010)), solo=basso)
            q.dipingi(base, pelle, lati((dito - (c, .05)) * (.90, .985) + (c, .05)), solo=basso)
            unghia = curva([(c - .074, .05), (c - .068, .140), (c - .030, .200), (c + .030, .200), (c + .068, .140), (c + .074, .05)], 10)
            q.dipingi(oro, pelle, lati((unghia - (c, .05)) * (1.12, 1.07) + (c, .05)), solo=basso)
            q.dipingi(avorio, pelle, lati(unghia), solo=basso)
        for s, h in ((.70, .44), (.79, .50)):
            q.dipingi(riga, pelle, lati(nastro([(s, .06), (s - .02, .22), (s + .03, h)], [.002, .018, .001])), solo=basso)
        # braccino sulla porta, con gli artigli
        porta = lato_ & (y > -.72) & (y < .54)
        braccio, avanti_ = [(.440, .735), (.300, .700), (.170, .690), (.060, .705)], [(.085, .712), (-.020, .655), (-.120, .600), (-.190, .580)]
        for g, c_ in ((.026, riga), (0, base)):
            q.dipingi(c_, pelle, lati(nastro(braccio, [.004 + g / 2, .060 + g, .088 + g, .074 + g])), solo=porta)
            q.dipingi(c_, pelle, lati(nastro(avanti_, [.074 + g, .070 + g, .060 + g, .050 + g])), solo=porta)
            for a, b in (((-.175, .590), (-.262, .575)), ((-.170, .575), (-.240, .520)), ((-.150, .572), (-.190, .495))):
                q.dipingi(c_, pelle, lati(nastro([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .008), b], [.036 + g, .036 + g, .030 + g])), solo=porta)
        q.dipingi(oro, pelle, lati(nastro([(.400, .722), (.280, .690), (.160, .678), (.050, .690), (-.060, .625), (-.150, .583)], [.001, .012, .016, .014, .012, .001])), solo=porta)
        for a, b in (((-.256, .580), (-.335, .535)), ((-.234, .526), (-.285, .455)), ((-.186, .502), (-.205, .425))):
            m = ((a[0] + b[0]) / 2 - .012, (a[1] + b[1]) / 2 + .010)
            q.dipingi(riga, pelle, lati(nastro([a, m, (b[0] - .006, b[1] - .008)], [.048, .038, .006])), solo=porta)
            q.dipingi(unghie, pelle, lati(nastro([a, m, b], [.032, .024, .001])), solo=porta)
        # coda: righe scure che scendono, sul parafango e sul paraurti
        for a, b, w in (((1.58, .600), (1.66, .180), .030), ((1.70, .640), (1.80, .160), .026), ((1.34, 1.060), (1.52, .930), .022), ((1.50, 1.040), (1.70, .880), .026), ((1.68, .980), (1.88, .800), .026)):
            m = ((a[0] + b[0]) / 2 + .020, (a[1] + b[1]) / 2)
            q.dipingi(riga, pelle, lati(nastro([a, m, b], [.001, w, .001])), solo=lato_ & (y > 1.3))
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * 1.800, .470), .046, .30, solo=lato_ & (y > 1.55))
        q.scrivi(BIANCO_L, come, parola('SBINNO'), (v * -.400, .305), .030, .20, solo=porta)
    gara(q, numero, tabella_, cifra, BIANCO_L, angoli=tabella_, bocca=False, adesivo=(tabella_, BIANCO_L), dietro=False, cofano=tabella_)
    # dietro: numero grande a sinistra e firma
    basso = y > 1.9
    q.scrivi(BIANCO_L, 'die', parola(numero, .11, .2), (-.420, .560), .110, .34, solo=basso)
    q.dipingi(CHIARO_L, 'die', rett(.30, .050, .003), dove=(.060, .530), solo=basso)
    strisce3(q, 'die', (-.055, .530), .028, solo=basso)
    q.scrivi(NERO_L, 'die', parola('BINOTTO GT', .13), (.085, .530), .022, .19, solo=basso)
    q.scrivi(BIANCO_L, 'die', parola('BINOTTO', .11, .2), (.560, .560), .044, .30, solo=basso)
    q.scrivi(riga, 'su_die', parola('GT RAWR', .11, .2), (0, -1.930), .060, .46, solo=coda)
    return q.C


VERDE_R, ROSA_R = (.085, .720, .190), (.950, .165, .520)


def rexy_corpo(P):
    return dinosauro(P, '77', VERDE_R, (.040, .470, .140), (.300, .060, .035), (.860, .430, .080), BIANCO_L, (.780, .060, .090), (.975, .955, .890), (.780, .080, .050))


def rexy_ala(P, vista):
    return ala_e_specchi(P, vista, VERDE_R, (.780, .060, .090), (.780, .060, .090), BIANCO_L, BIANCO_L, nome='BINOTTO', sopra=True)


def roxy_corpo(P):
    return dinosauro(P, '177', ROSA_R, (.760, .060, .560), (.340, .010, .130), (.970, .560, .060), BIANCO_L, (.050, .560, .250), (.130, .480, .880), (.500, .100, .620))


def roxy_ala(P, vista):
    return ala_e_specchi(P, vista, ROSA_R, (.050, .560, .250), (.050, .560, .250), BIANCO_L, BIANCO_L, nome='BINOTTO', sopra=True)

# ------------------------------------------------------------------ attrezzi per le altre squadre
def forma(q, colore, come, punti, solo=None, morbida=False):  # pezzo di colore col bordo dritto o morbido
    q.dipingi(colore, come, lati(curva(punti, 14, True) if morbida else punti), solo=solo)


def filo(q, colore, come, punti, largo, solo=None, morbido=True):  # riga sottile
    q.dipingi(colore, come, linea(curva(punti, 16) if morbido else punti, largo), solo=solo)


def due(q, colore, come, punti, solo=None, morbida=False):  # lo stesso pezzo a destra e a sinistra, visto dall'alto o da davanti
    for v in (-1, 1):
        forma(q, colore, come, [(v * a, b) for a, b in punti], solo, morbida)


def scritte_gara(q, colore, porta=(.110, .715, .085, .70), basso=BIANCO_L, cofano=(0, -1.955, .080, .40), muso=None, coda=None):  # le nostre scritte, nei posti di sempre
    zc, zt, zk = zone(q)
    if cofano:
        q.scrivi(colore, 'su_dav', parola('BINOTTO'), cofano[:2], *cofano[2:], solo=zc & (q.z > .55) & (q.y < -1.88))
    for v in (-1, 1):
        if muso is not None:
            q.scrivi(muso, 'dav', parola('BINOTTO'), (v * .605, .402), .036, .23, solo=q.y < -1.9)
    if coda is not None:
        q.scrivi(coda, 'su_die', parola('BINOTTO'), (0, -1.705), .075, .62, solo=zk)
    for come, pelle, v, lato_ in fianchi(q):
        if porta:
            q.scrivi(colore, come, parola('BINOTTO'), (v * porta[0], porta[1]), *porta[2:], solo=lato_ & (q.y > -.72) & (q.y < .54))
        if basso is not None:
            q.scrivi(basso, come, parola('BINOTTOLAND'), (v * .02, .155), .034, solo=sotto_porta(q) & lato_)


def coda_scritta(q, colore):
    q.scrivi(colore, 'die', parola('BINOTTO'), (0, .628), .055, .60, solo=q.y > 1.9)


def spruzzi(a, b, passo, seme, pieno=.8):  # gocce di vernice: numero a caso della goccia e distanza dal bordo in metri (positiva dentro)
    T = np.random.default_rng(seme).random((5, 64, 64)).astype(np.float32)
    u, v = (a / passo).astype(np.float32), (b / passo).astype(np.float32)
    i, j = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64)
    d, n = np.full(len(u), -9, np.float32), np.zeros(len(u), np.float32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            p, q_ = (i + di) & 63, (j + dj) & 63
            x, y = u - i - di - T[0, p, q_], v - j - dj - T[1, p, q_]
            g = np.arctan2(y, x)
            r = np.where(T[3, p, q_] < pieno, .12 + .52 * T[2, p, q_] ** 2, 0) * (1 + .16 * np.sin(g * 3 + 6 * T[4, p, q_]) + .12 * np.sin(g * 5 + 9 * T[2, p, q_]))
            e = r - np.hypot(x, y)
            n, d = np.where(e > d, T[4, p, q_], n), np.maximum(d, e)
    return n, d * passo


def pantera(q, pelle, dove, alto, giallo, nero, solo):  # testa di pantera che guarda avanti, con la criniera che va indietro
    o = lambda P_: np.array(P_, float) * alto + dove
    sagoma = [(.00, .58), (.05, .68), (.16, .76), (.28, .88), (.37, .93), (.42, 1.05), (.53, .97), (.78, 1.00), (1.10, 1.08), (1.55, 1.10), (2.05, 1.02), (1.60, .96), (1.25, .84), (1.02, .66),
              (.92, .42), (.84, .20), (.70, .04), (.54, -.05), (.36, -.02), (.25, .08), (.21, .20), (.36, .27), (.44, .37), (.30, .40), (.10, .40), (.02, .47)]
    q.dipingi(nero, pelle, lati(o(curva(sagoma, 8, True) * 1.0)), solo=solo)
    centro = np.array((.55, .48))
    q.dipingi(giallo, pelle, lati(o((curva(sagoma, 8, True) - centro) * (.965, .945) + centro)), solo=solo)
    for a, w in (([(.24, .72), (.34, .69), (.45, .72)], .050), ([(.20, .80), (.34, .79), (.50, .84)], .022), ([(.02, .55), (.08, .53), (.13, .56)], .040), ([(.14, .62), (.26, .58), (.40, .48), (.47, .36)], .024),
                 ([(.52, .66), (.64, .52), (.66, .34), (.58, .14)], .032), ([(.66, .84), (.84, .68), (.84, .44)], .030), ([(.84, .94), (1.04, .84), (1.14, .74)], .026), ([(1.06, .99), (1.30, .94), (1.48, .92)], .022), ([(.34, .12), (.48, .09), (.58, .14)], .020)):
        q.dipingi(nero, pelle, lati(o(nastro(a, [.002, w, w, .002]))), solo=solo)
    for a, b, c in (((.17, .40), (.24, .40), (.20, .30)), ((.30, .39), (.36, .38), (.32, .30)), ((.27, .17), (.33, .19), (.29, .28))):
        q.dipingi(BIANCO_L, pelle, lati(o([a, b, c])), solo=solo)


TAB, VERDE_D = (.97, .97, .97), (.050, .860, .330)


# ------------------------------------------------------------------ Dinamic GT, 54 e 55: verde acceso, cofano bianco e nero
def dinamic_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = VERDE_D
    forma(q, BIANCO_L, 'su_dav', [(-.30, -2.14), (.30, -2.14), (.44, -1.93), (.45, -1.40), (.62, -1.05), (.66, -.60), (-.66, -.60), (-.62, -1.05), (-.45, -1.40), (-.44, -1.93)], cofano)
    forma(q, NERO_L, 'su_dav', [(-.22, -1.94), (.22, -1.94), (.33, -1.80), (.52, -1.20), (.70, -.98), (.70, -.60), (-.70, -.60), (-.70, -.98), (-.52, -1.20), (-.33, -1.80)], cofano)
    due(q, NERO_L, 'su_dav', [(.385, -1.96), (.44, -1.96), (.47, -1.52), (.55, -1.28), (.50, -1.28), (.43, -1.50)], cofano)
    q.tinta(NERO_L, tetto.astype(np.float32))
    for k in range(4):  # righe che vanno sul lunotto
        a = .62 + .15 * k
        due(q, BIANCO_L if k % 2 else VERDE_D, 'su_dav', [(.10, a + .10), (.62, a), (.62, a + .07), (.10, a + .17)], tetto)
    forma(q, VERDE_D, 'su_dav', [(-.16, -.02), (.02, -.02), (.16, .30), (-.02, .30)], tetto)
    for come, pelle, v, lato_ in fianchi(q):
        s = lato_ & (y > -1.02)
        forma(q, BIANCO_L, pelle, [(-1.02, .05), (-1.02, .80), (-.72, .90), (.18, .90), (-.10, .05)], s)
        forma(q, NERO_L, pelle, [(.06, .90), (.62, .90), (.86, .76), (1.05, .30), (1.05, .05), (-.22, .05)], s)
        forma(q, VERDE_D, pelle, [(-.02, .90), (.16, .90), (-.06, .05), (-.24, .05)], s)
        forma(q, BIANCO_L, pelle, [(.36, .60), (.56, .78), (.56, .40), (.44, .30)], s)
        forma(q, VERDE_D, pelle, [(.16, .05), (.62, .30), (.70, .22), (.40, .05)], s)
        forma(q, NERO_L, pelle, [(1.55, .05), (1.62, .34), (1.86, .42), (2.40, .42), (2.40, .05)], lato_ & (y > 1.5))
        filo(q, VERDE_D, pelle, [(1.66, .06), (1.72, .28), (1.90, .345), (2.35, .345)], .018, lato_ & (y > 1.5))
        q.tinta(NERO_L, (sotto_porta(q) & lato_).astype(np.float32))
        forma(q, VERDE_D, pelle, [(-.30, .05), (-.10, .2125), (.16, .2125), (-.04, .05)], sotto_porta(q) & lato_)
    gara(q, '54', TAB, NERO_L, NERO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    filo(q, VERDE_D, 'dav', [(-.69, .07), (-.68, .24), (-.60, .315), (0, .335), (.60, .315), (.68, .24), (.69, .07)], .012, (y < -1.9))
    scritte_gara(q, BIANCO_L, porta=(.250, .735, .070, .42), cofano=None, muso=NERO_L)
    coda_scritta(q, NERO_L)
    return q.C


def dinamic_ala(P, vista):
    return ala_e_specchi(P, vista, (.035, .036, .040), VERDE_D, VERDE_D, BIANCO_L, NERO_L, sopra=True)


# ------------------------------------------------------------------ Rutronik Racing, 97: blu con disegni a filo, bianco e rosa
BLU_R, ROSA_F = (.070, .165, .760), (.960, .160, .480)


def rutronik_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = BLU_R
    chiaro = (.330, .560, 1.0)
    g = np.random.default_rng(97)
    for k in range(26):  # riccioli chiari
        c, r, a0 = (g.uniform(-.75, .75), g.uniform(-2.2, 2.1)), g.uniform(.10, .26), g.uniform(0, 6.3)
        t = np.linspace(0, 4.6, 26)
        filo(q, chiaro, 'su_dav', np.stack([c[0] + r * (1 - t / 6.5) * np.cos(t + a0), c[1] + r * (1 - t / 6.5) * np.sin(t + a0)], 1), .0095, (z > .5) & ~((y < .4) & (y > .1)), False)
    for come, pelle, v, lato_ in fianchi(q):
        for k in range(11):
            c, r, a0 = (g.uniform(-1.9, 2.0), g.uniform(.35, .85)), g.uniform(.10, .24), g.uniform(0, 6.3)
            t = np.linspace(0, 4.6, 26)
            filo(q, chiaro, pelle, np.stack([c[0] + r * (1 - t / 6.5) * np.cos(t + a0), c[1] + r * (1 - t / 6.5) * np.sin(t + a0)], 1), .0095, lato_, False)
        b = sotto_porta(q) & lato_
        forma(q, BIANCO_L, pelle, [(-.90, .05), (-.96, .2125), (.60, .2125), (.90, .05)], b)
        for k in range(4):
            forma(q, ROSA_F if k % 2 else BLU_R, pelle, [(-.62 + .30 * k, .05), (-.56 + .30 * k, .2125), (-.50 + .30 * k, .2125), (-.56 + .30 * k, .05)], b)
        forma(q, BIANCO_L, pelle, [(.60, .05), (.66, .30), (.84, .52), (.90, .52), (.76, .30), (.74, .05)], lato_ & (y < 1.0))
        forma(q, ROSA_F, pelle, [(.78, .05), (.80, .30), (.94, .50), (.965, .50), (.85, .30), (.84, .05)], lato_ & (y < 1.0))
        forma(q, BIANCO_L, pelle, [(1.60, .05), (1.64, .24), (1.86, .05)], lato_ & (y > 1.5))
        forma(q, ROSA_F, pelle, [(1.66, .28), (1.70, .31), (2.02, .05), (1.94, .05)], lato_ & (y > 1.5))
        forma(q, BIANCO_L, pelle, [(-.36, .90), (-.20, .90), (-.32, .66), (-.42, .66)], lato_ & (y > -.72))
        forma(q, ROSA_F, pelle, [(-.17, .90), (-.12, .90), (-.24, .66), (-.29, .66)], lato_ & (y > -.72))
    due(q, BIANCO_L, 'su_dav', [(.20, .62), (.34, .62), (.60, .10), (.60, -.14), (.50, -.14), (.50, .06)], tetto)
    due(q, ROSA_F, 'su_dav', [(.37, .62), (.41, .62), (.60, .24), (.60, .16)], tetto)
    due(q, BIANCO_L, 'su_dav', [(.20, 1.62), (.32, 1.62), (.40, 1.95), (.30, 1.95)], coda)
    due(q, ROSA_F, 'su_dav', [(.35, 1.62), (.39, 1.62), (.46, 1.95), (.42, 1.95)], coda)
    for k in range(4):
        due(q, ROSA_F if k % 2 else BIANCO_L, 'su_dav', [(.37 + .045 * k, -1.99), (.40 + .045 * k, -1.99), (.43 + .045 * k, -1.93), (.40 + .045 * k, -1.93)], cofano)
    gara(q, '97', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    due(q, BIANCO_L, 'dav', [(.64, .045), (.66, .300), (.735, .352), (.80, .352), (.86, .045)], (y < -1.85))
    for v in (-1, 1):
        q.scrivi(NERO_L, 'dav', parola('SBINNO'), (v * .745, .185), .022, .105, solo=y < -1.9)
    filo(q, ROSA_F, 'dav', [(-.60, .07), (-.59, .25), (-.50, .318), (.50, .318), (.59, .25), (.60, .07)], .009, (y < -1.9), False)
    q.dipingi(BIANCO_L, 'su_dav', rett(.38, .095, .006), dove=(0, -1.945), solo=cofano & (y < -1.88))
    scritte_gara(q, BLU_R, porta=None, basso=NERO_L, cofano=(0, -1.945, .060, .34))
    for come, pelle, v, lato_ in fianchi(q):
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .120, .715), .085, .62, solo=lato_ & (y > -.72) & (y < .54))
    coda_scritta(q, BIANCO_L)
    return q.C


def rutronik_ala(P, vista):
    return ala_e_specchi(P, vista, None, ROSA_F, ROSA_F, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ Lionspeed GP, 89: rossa e bianca in diagonale con le onde, tetto zebrato
ROSSO_A, VIOLA_L = (.980, .170, .090), (.300, .070, .560)


def onde(q, colore, pelle, centro, raggi, da, a, largo, solo):  # archi che si aprono da un centro, a punta
    for k, r in enumerate(raggi):
        t = np.radians(np.linspace(da + 5 * (k % 3), a - 7 * (k % 2), 26))
        q.dipingi(colore, pelle, lati(nastro(np.stack([centro[0] + r * np.cos(t) * (1 + .05 * np.sin(4 * t)), centro[1] + r * np.sin(t)], 1), [.002, largo, largo * 1.2, largo, .002], 3)), solo=solo)


def lionspeed_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = ROSSO_A
    davanti = y < -.60
    g = np.interp(y, [-2.32, -2.05, -1.80, -1.45, -1.10, -.60], [-.52, -.40, -.31, -.12, .26, .62]) - .30 * np.clip(.42 - z, 0, .4) * (y < -1.6)
    bianco = liscio((g - x) * .8) * davanti
    bianco = np.maximum(bianco, ((x < -.6) & (y >= -.60) & (y < .2)).astype(np.float32) * liscio((.10 - (.80 - z) * .62 - y) * .85))
    bianco = np.maximum(bianco, ((x > .6) & (y > -1.02) & (y < .2)).astype(np.float32) * liscio((-.40 - (.80 - z) * .62 - y) * .85) * liscio(y + 1.02))
    q.tinta(BIANCO_L, bianco)
    q.tinta(BIANCO_L, tetto.astype(np.float32))
    zebra = tetto & (abs(x) < .60)
    for v in (-1, 1):
        for k in range(11):
            a = -.12 + .125 * k
            q.dipingi(NERO_L, 'su_dav', lati(nastro([(v * .62, a + .02), (v * .44, a - .02), (v * .24, a + .05), (v * .03, a + .15)], [.050, .058, .046, .002])), solo=zebra)
    for come, pelle, v, lato_ in fianchi(q):
        dopo = lato_ & (y > .05)
        onde(q, BIANCO_L, pelle, (1.24, .36), (.43, .52, .61, .70), 62, 196, .030, dopo & (y < 1.9))
        onde(q, NERO_L, pelle, (1.95, .10), (.20, .30, .40), 60, 176, .034, lato_ & (y > 1.60) & (z < .6))
        b = sotto_porta(q) & lato_
        forma(q, BIANCO_L, pelle, [(-.96, .05), (-.96, .2125), (-.50, .2125), (-.64, .05)], b)
        for k in range(3):
            filo(q, ROSSO_A if v < 0 else BIANCO_L, pelle, [(-.66 + .07 * k, .66 - .1 * k), (-.40 + .07 * k, .40), (.02, .27 + .035 * k), (.55, .25 + .03 * k)], .012, lato_ & (y > -.70) & (y < .54) & (z > .22))
    gara(q, '89', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    q.scrivi(NERO_L, 'su_dav', parola('89'), (0, -1.140), .125, solo=(z > .55) & (y < -.7))
    scritte_gara(q, BIANCO_L, porta=(.335, .735, .062, .34), cofano=None)
    q.scrivi(NERO_L, 'su_dav', parola('BINOTTO'), (0, -1.955), .085, .44, solo=cofano & (y < -1.88) & (x < np.interp(y, [-2.05, -1.80], [-.40, -.31])))
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO'), (.050, -1.955), .085, .44, solo=cofano & (y < -1.88))
    coda_scritta(q, BIANCO_L)
    return q.C


def lionspeed_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, VIOLA_L, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ Herberth Motorsport, 91: nera con i fili d'oro
ORO_H, AMBRA = (.800, .600, .270), (.900, .430, .050)


def herberth_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    nero = (.030, .033, .036)
    q.C[:] = nero
    i = np.flatnonzero((abs(x) > .36) & (y > .45) & (y < 1.75) & (z > .74))  # fiamme ambra sui montanti dietro
    if len(i):
        n1, n2, d = schegge(y[i] * .45 + x[i] * .2, abs(x[i]) * 2.2 + z[i], .11, 9)
        f = np.clip(1.25 - abs(y[i] - .95) / .55, 0, 1) * np.clip((abs(x[i]) - .36) / .12, 0, 1)
        q.C[i] += (np.array(AMBRA, np.float32) * (.45 + .75 * n2)[:, None] - q.C[i]) * ((n1 < f * .62) * liscio(d - .004))[:, None]
    for v in (-1, 1):
        filo(q, ORO_H, 'su_dav', [(v * .64, -.86), (v * .50, -1.20), (v * .44, -1.58), (v * .36, -1.86), (v * .30, -2.04)], .011, cofano)
        filo(q, ORO_H, 'su_dav', [(v * .52, -.42), (v * .56, 0), (v * .545, .50), (v * .47, 1.20), (v * .43, 1.60)], .010, tetto)
        filo(q, ORO_H, 'su_dav', [(v * .43, 1.56), (v * .40, 1.80), (v * .36, 2.02)], .010, coda)
    filo(q, ORO_H, 'su_dav', [(-.30, -2.04), (.30, -2.04)], .011, y < -1.7, False)
    filo(q, ORO_H, 'dav', [(-.84, .24), (-.79, .345), (-.64, .398), (0, .415), (.64, .398), (.79, .345), (.84, .24)], .009, y < -1.85)
    filo(q, ORO_H, 'die', [(-.94, .30), (-.80, .395), (-.50, .415), (.50, .415), (.80, .395), (.94, .30)], .010, y > 1.85)
    for come, pelle, v, lato_ in fianchi(q):
        filo(q, ORO_H, pelle, [(-.98, .78), (-.60, .845), (0, .868), (.52, .850), (.80, .880), (1.20, .930), (1.60, .880), (2.20, .700)], .010, lato_ & (y > -1.0))
        filo(q, ORO_H, pelle, [(-1.00, .300), (-.40, .262), (.30, .262), (.56, .330), (.70, .470), (.90, .560)], .010, lato_ & (y > -1.02) & (y < 1.0))
        filo(q, ORO_H, pelle, [(1.62, .10), (1.66, .30), (1.84, .395), (2.30, .400)], .010, lato_ & (y > 1.5))
        filo(q, ORO_H, pelle, [(-2.35, .345), (-2.10, .330), (-1.86, .300), (-1.68, .360)], .009, lato_ & (y < -1.6))
        q.scrivi(ORO_H, come, parola('BINOTTO'), (v * .120, .560), .100, .68, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(ORO_H, come, parola('BINOTTOLAND'), (v * .120, .478), .030, .42, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '91', TAB, NERO_L, ORO_H, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    scritte_gara(q, ORO_H, porta=None, basso=ORO_H, cofano=(0, -1.940, .095, .46), coda=ORO_H)
    coda_scritta(q, ORO_H)
    return q.C


def herberth_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, (.030, .033, .036), ORO_H, ORO_H)


# ------------------------------------------------------------------ Ziggo Sport Tempesta, 93: bianca e arancio con righe sabbia
ARANCIO_Z, SABBIA, ROSSO_Z = (.960, .340, .090), (.880, .700, .440), (.890, .190, .090)


def ziggo_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = BIANCO_L
    forma(q, ARANCIO_Z, 'su_dav', [(-.34, -1.84), (.34, -1.84), (.40, -1.50), (.48, -1.10), (.72, -.62), (-.72, -.62), (-.48, -1.10), (-.40, -1.50)], cofano)
    for v in (-1, 1):
        for k in range(6):  # righe sabbia
            filo(q, SABBIA, 'su_dav', [(v * (.36 + .018 * k), -1.50), (v * (.43 + .021 * k), -1.16), (v * (.62 + .020 * k), -.80)], .0085, cofano)
    due(q, ARANCIO_Z, 'su_dav', [(.36, -2.05), (.47, -1.96), (.53, -1.62), (.66, -1.34), (.86, -1.20), (.80, -1.10), (.58, -1.22), (.46, -1.50), (.42, -1.80)], cofano, True)
    due(q, ARANCIO_Z, 'su_dav', [(.88, -1.96), (.96, -1.66), (.90, -1.48), (.855, -1.62)], cofano, True)
    forma(q, BIANCO_L, 'su_dav', [(-.33, -1.47), (.33, -1.47), (.20, -1.30), (-.20, -1.30)], cofano)
    q.tinta(ROSSO_Z, liscio(.345 + .05 * np.clip(abs(x) - .4, 0, 1) - z) * (y < -1.55))
    q.tinta(ARANCIO_Z, tetto.astype(np.float32))
    forma(q, BIANCO_L, 'su_dav', [(-.36, -.20), (.36, -.20), (.28, .30), (.10, .62), (-.10, .62), (-.28, .30)], tetto)
    for k in range(5):
        for v in (-1, 1):
            filo(q, SABBIA, 'su_dav', [(v * (.40 + .018 * k), -.10), (v * (.33 + .018 * k), .34), (v * (.14 + .018 * k), .68)], .0085, tetto)
    due(q, ARANCIO_Z, 'su_dav', [(.34, 1.50), (.60, 1.50), (.90, 1.90), (.74, 2.20), (.52, 1.90)], coda)
    for come, pelle, v, lato_ in fianchi(q):
        q.tinta(ARANCIO_Z, (lato_ & (y > -.46) & (z > .905) & (y < 1.7) & (abs(x) < .80)).astype(np.float32))
        forma(q, ARANCIO_Z, pelle, [(.02, .05), (.28, .26), (.50, .44), (.56, .62), (.62, .84), (.80, .90), (1.20, .965), (1.05, .74), (.90, .48), (.90, .05)], lato_ & (y > 0), True)
        forma(q, BIANCO_L, pelle, [(.40, .05), (.60, .22), (.80, .40), (.92, .62), (.98, .62), (.98, .05)], lato_ & (y < 1.0), True)
        forma(q, ROSSO_Z, pelle, [(-.98, .05), (-.98, .2125), (.30, .2125), (.56, .05)], sotto_porta(q) & lato_)
        forma(q, ARANCIO_Z, pelle, [(-1.00, .76), (-.72, .80), (-.72, .62), (-.86, .30), (-1.00, .30)], lato_ & (y > -1.02) & (y < -.70))
        for k in range(7):
            filo(q, SABBIA, pelle, [(1.06 + .03 * k, 1.03 - .010 * k), (1.34 + .03 * k, .975 - .018 * k), (1.60 + .03 * k, .860 - .018 * k), (1.84 + .02 * k, .640)], .0085, lato_ & (y > 1.0))
        forma(q, ARANCIO_Z, pelle, [(1.58, .05), (1.66, .44), (1.90, .56), (2.40, .52), (2.40, .40), (1.96, .40), (1.80, .05)], lato_ & (y > 1.5))
        q.scrivi(ARANCIO_Z, come, parola('BINOTTO'), (v * .060, .540), .115, .66, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(ROSSO_Z, come, parola('SBINNO'), (v * .020, .770), .050, .30, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '93', TAB, NERO_L, NERO_L, vetro=(NERO_L, BIANCO_L), striscia=ROSSO_Z)
    q.scrivi(ARANCIO_Z, 'su_dav', parola('BINOTTO'), (0, -1.965), .125, .60, solo=(z > .55) & (y < -1.86))
    scritte_gara(q, NERO_L, porta=None, cofano=None, muso=ROSSO_Z)
    coda_scritta(q, NERO_L)
    return q.C


def ziggo_ala(P, vista):
    return ala_e_specchi(P, vista, None, ARANCIO_Z, ARANCIO_Z, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ High Class Racing, 86: rosso scuro sopra, bianca sotto, tre righe bianche
ROSSO_C = (.600, .035, .075)


def highclass_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    cofano, tetto, coda = zone(q)
    q.C[:] = BIANCO_L
    w = np.interp(y, [-2.16, -2.10, -2.02, -1.94, -1.60, -1.20, -.95, -.60], [.0, .30, .42, .47, .485, .56, .74, 1.1])
    q.tinta(ROSSO_C, liscio((w - ax) * .9) * cofano)
    for k in range(3):  # righe che girano davanti e tornano sui parafanghi
        r = .030 + .038 * k
        u = [(.80 - r, -.62), (.63 - r, -1.02), (.50 - r, -1.30), (.455 - r, -1.62), (.435 - r, -1.90), (.36 - r, -2.00 + r * .8), (.20 - r * .5, -2.055 + r)]
        filo(q, BIANCO_L, 'su_dav', [(-a, b) for a, b in u] + [(a, b) for a, b in u[::-1]], .014, cofano)
    q.tinta(ROSSO_C, tetto.astype(np.float32))
    due(q, BIANCO_L, 'su_dav', [(.285, -.20), (.300, -.20), (.300, 1.62), (.285, 1.62)], tetto)
    for k in (1, 2):
        due(q, BIANCO_L, 'su_dav', [(.285 + .038 * k, -.20), (.300 + .038 * k, -.20), (.300 + .038 * k, 1.62), (.285 + .038 * k, 1.62)], tetto)
    q.tinta(ROSSO_C, liscio(np.interp(y, [1.64, 1.9, 2.08], [.84, .66, .58]) - ax) * (coda & (y < 2.09)))
    for k in range(3):
        due(q, BIANCO_L, 'su_dav', [(.44 + .04 * k, 1.5), (.455 + .04 * k, 1.5), (.420 + .04 * k, 2.06), (.405 + .04 * k, 2.06)], coda)
    c0, c1 = (-1.26, .345), (1.24, .345)
    for come, pelle, v, lato_ in fianchi(q):
        h = q.alza()
        s = lato_ & (y > -1.02) & (y < 1.95)
        giu = np.interp(y, [-1.02, -.72, -.30, .30, .62, .86, 1.2, 1.95], [.72, .60, .22, .20, .34, .62, .82, .80])
        q.tinta(ROSSO_C, liscio((h - giu) * .9) * s)
        for k in range(3):
            filo(q, BIANCO_L, pelle, [(-1.00, .800 - .036 * k), (-.50, .838 - .036 * k), (.30, .842 - .036 * k), (.62, .860 - .036 * k), (1.10, .985 - .036 * k), (1.60, .930 - .036 * k), (1.95, .850 - .030 * k)], .014, s)
        for c in (c0, c1):  # archi bianchi intorno alle ruote
            q.tinta(BIANCO_L, liscio(.455 - np.hypot(y - c[0], z - c[1])) * lato_)
        forma(q, BIANCO_L, pelle, [(-.34, .30), (.42, .34), (.36, .66), (-.34, .66)], lato_ & (y > -.72) & (y < .54))
        q.tinta(ROSSO_C, (sotto_porta(q) & lato_).astype(np.float32))
        filo(q, ROSSO_C, pelle, [(-2.35, .300), (-2.05, .290), (-1.75, .310), (-1.60, .36)], .020, lato_ & (y < -1.58))
        for k in range(3):
            filo(q, ROSSO_C, pelle, [(1.66, .46 - .05 * k), (1.90, .50 - .05 * k), (2.30, .50 - .05 * k)], .018, lato_ & (y > 1.6))
        q.scrivi(ROSSO_C, come, parola('BINOTTO'), (v * .050, .520), .110, .60, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(NERO_L, come, parola('SBINNO'), (v * .050, .405), .040, .26, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '86', TAB, NERO_L, NERO_L, vetro=(NERO_L, BIANCO_L), striscia=ROSSO_C)
    q.dipingi(TAB, 'su_dav', rett(.25, .17, .006), dove=(0, -1.135), solo=(z > .55) & (y < -.7))
    q.scrivi(NERO_L, 'su_dav', parola('86'), (0, -1.120), .100, solo=(z > .55) & (y < -.7))
    scritte_gara(q, BIANCO_L, porta=None, cofano=None, muso=ROSSO_C, coda=BIANCO_L)
    coda_scritta(q, ROSSO_C)
    return q.C


def highclass_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, ROSSO_C, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ Tsunami RT, 79: schizzi di vernice e righe giallo fluo
SCHIZZI = [(.060, .120, .620), (.100, .480, .880), (.160, .760, .340), (.420, .160, .640), (.860, .090, .110), (.250, .820, .780), (.620, .860, .160), (.950, .420, .100), (.080, .300, .760), (.120, .620, .300)]
FLUO_T = (.870, .980, .040)


def tsunami_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = (.022, .026, .060)
    a, b = y + .31 * np.sign(x), np.where(abs(x) > .62, z * 1.0 + 3, x)
    a = np.where((y < -2.0) & (z < .5), x + 7, np.where((y > 1.95) & (z < .7), x + 11, a))
    b = np.where(((y < -2.0) & (z < .5)) | ((y > 1.95) & (z < .7)), z + 5, b)
    T = np.array(SCHIZZI, np.float32)
    for passo, seme, pieno in ((.24, 1, .62), (.17, 2, .50), (.11, 3, .50), (.055, 4, .45), (.090, 6, .35)):
        n, d = spruzzi(a + .03 * np.sin(b * 23), b + .03 * np.sin(a * 19), passo, seme, pieno)
        nero = seme == 6
        q.C += ((np.array((.015, .018, .030), np.float32) if nero else T[(n * len(T)).astype(int) % len(T)]) - q.C) * liscio(d)[:, None]
    for v in (-1, 1):
        filo(q, FLUO_T, 'su_dav', [(v * .68, -.92), (v * .55, -1.16), (v * .40, -1.44)], .042, cofano, False)
        due(q, FLUO_T, 'su_dav', [(.37, -1.50), (.43, -1.40), (.36, -1.84), (.30, -1.98)], cofano)
        filo(q, FLUO_T, 'su_dav', [(v * .47, -1.95), (v * .46, -1.66), (v * .56, -1.44), (v * .72, -1.40)], .018, cofano)
    for k in range(7):  # righe sul lunotto e sulla coda
        w = .50 - .018 * k
        a0 = .60 + .060 * k
        forma(q, FLUO_T, 'su_dav', [(-w, a0), (w, a0), (w, a0 + .022), (-w, a0 + .022)], tetto & (y < 1.0))
    for come, pelle, v, lato_ in fianchi(q):
        filo(q, FLUO_T, pelle, [(-.70, .285), (-.20, .300), (.25, .335), (.52, .410), (.72, .520), (.80, .640), (.78, .760), (.64, .845), (.40, .850), (-.30, .852), (-.72, .820)], .026, lato_ & (y > -.72) & (y < 1.0))
        forma(q, FLUO_T, pelle, [(1.60, .05), (1.68, .30), (1.80, .46), (2.02, .52), (1.92, .40), (1.82, .28), (1.76, .05)], lato_ & (y > 1.5), True)
        filo(q, FLUO_T, pelle, [(-1.70, .10), (-1.73, .32), (-1.90, .40), (-2.30, .395)], .016, lato_ & (y < -1.55))
    gara(q, '79', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, FLUO_T), striscia=(.80, .07, .09))
    for v in (-1, 1):
        q.dipingi((.05, .14, .32), 'dav', rett(.25, .070, .034), dove=(v * .60, .402), solo=y < -1.9)
        q.scrivi(BIANCO_L, 'dav', parola('SBINNO'), (v * .60, .402), .032, .19, solo=y < -1.9)
    buio = (.022, .026, .060)  # fondo scuro sotto alle scritte
    q.dipingi(buio, 'su_dav', rett(.52, .105, .05), dove=(0, -2.030), solo=(y < -1.86))
    q.dipingi(buio, 'die', rett(.68, .085, .04), dove=(0, .628), solo=y > 1.9)
    for come, pelle, v, lato_ in fianchi(q):
        q.dipingi(buio, come, rett(.66, .135, .06), dove=(v * .080, .600), solo=lato_ & (y > -.72) & (y < .54))
        q.dipingi(buio, come, rett(.48, .055, .02), dove=(v * .020, .155), solo=sotto_porta(q) & lato_)
    q.scrivi(FLUO_T, 'su_dav', parola('BINOTTO', .11, .2), (0, -2.030), .070, .46, solo=(y < -1.86))
    scritte_gara(q, FLUO_T, porta=(.080, .600, .090, .58), basso=FLUO_T, cofano=None)
    q.tinta(FLUO_T, liscio(.030 - abs(y - 1.93)) * liscio(.56 - abs(x)) * (z > .80))
    coda_scritta(q, FLUO_T)
    return q.C


def tsunami_ala(P, vista):
    return ala_e_specchi(P, vista, (.030, .031, .035), FLUO_T, FLUO_T, FLUO_T if vista[:3] == 'ala' else NERO_L, NERO_L, sopra=True)


# ------------------------------------------------------------------ Boutsen VDS: la 2 argento e bordeaux, la 10 nera e gialla, tutte e due con la pantera
ARGENTO_B, BORDO, GIALLO_B = (.700, .735, .745), (.390, .020, .070), (.990, .800, .050)


def boutsen2_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = ARGENTO_B
    due(q, GIALLO_B, 'su_dav', [(.46, -2.16), (.62, -2.20), (.86, -2.02), (.96, -1.66), (.94, -1.30), (.80, -1.08), (.60, -1.12), (.50, -1.40), (.475, -1.80)], (cofano | (y < -1.9)) & (z > .425), True)
    due(q, NERO_L, 'su_dav', [(.455, -2.05), (.475, -2.05), (.500, -1.44), (.66, -1.06), (.63, -1.06), (.480, -1.44)], cofano)
    q.tinta(BORDO, liscio(.074 - abs(abs(x) - .096)) * (cofano | tetto | coda | ((y < -1.9) & (z > .38)) | ((y > 1.95) & (z > .43))))
    for come, pelle, v, lato_ in fianchi(q):
        h = q.alza()
        alto_ = np.interp(y, [.0, .30, .60, .90, 1.24, 1.7, 2.3], [.05, .20, .50, .80, .90, .84, .68])
        q.tinta(BORDO, liscio((alto_ - h) * .9) * (lato_ & (y > .05)))
        filo(q, NERO_L, pelle, [(0, .05), (.30, .20), (.60, .50), (.90, .80), (1.24, .90), (1.7, .84), (2.3, .68)], .014, lato_ & (y > .05))
        pantera(q, pelle, (.070, .420), .360, GIALLO_B, NERO_L, lato_ & (y > -.1))
        q.tinta(NERO_L, (sotto_porta(q) & lato_).astype(np.float32))
        forma(q, GIALLO_B, pelle, [(-1.02, .60), (-.74, .84), (-.66, .84), (-.80, .58), (-1.02, .40)], lato_ & (y > -1.02) & (y < -.60))
        q.scrivi(BORDO, come, parola('BINOTTO'), (v * -.110, .735), .060, .36, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '2', TAB, NERO_L, NERO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09), angoli=None)
    scritte_gara(q, NERO_L, porta=None, cofano=None, muso=NERO_L)
    coda_scritta(q, BIANCO_L)
    return q.C


def boutsen2_ala(P, vista):
    return ala_e_specchi(P, vista, None, GIALLO_B, ARGENTO_B, NERO_L if vista[:3] != 'ala' else BIANCO_L, NERO_L)


def boutsen10_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    nero = (.045, .047, .052)
    q.C[:] = nero
    due(q, GIALLO_B, 'su_dav', [(.44, -2.16), (.50, -2.14), (.52, -1.44), (.68, -1.12), (.90, -1.02), (.90, -.96), (.62, -1.02), (.46, -1.40)], cofano)
    q.tinta(ARGENTO_B, liscio(np.interp(y, [-1.46, -1.40, -1.0, -.6], [.022, .33, .46, .70]) - abs(x)) * cofano)
    due(q, nero, 'su_dav', [(.022, -2.6), (.150, -2.6), (.150, -.5), (.022, -.5)], cofano)
    q.tinta(ARGENTO_B, tetto.astype(np.float32))
    due(q, nero, 'su_dav', [(.022, -.5), (.150, -.5), (.150, 1.7), (.022, 1.7)], tetto)
    for come, pelle, v, lato_ in fianchi(q):
        h = q.alza()
        sopra_ = np.interp(y, [-1.0, -.60, 0, .55, .9, 1.3, 1.8, 2.3], [.50, .66, .80, .83, .93, 1.02, .93, .78])
        q.tinta(GIALLO_B, liscio((h - sopra_ + .035) * .9) * (lato_ & (y > -1.02)))
        q.tinta(ARGENTO_B, liscio((h - sopra_) * .9) * (lato_ & (y > -1.02)))
        forma(q, GIALLO_B, pelle, [(-1.02, .46), (-.60, .66), (-.30, .74), (-.44, .58), (-.80, .42), (-1.02, .36)], lato_ & (y > -1.02) & (y < 0))
        pantera(q, pelle, (.060, .400), .350, GIALLO_B, nero, lato_ & (y > -.1))
        filo(q, GIALLO_B, pelle, [(1.62, .10), (1.66, .31), (1.84, .405), (2.30, .410)], .018, lato_ & (y > 1.5))
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * 1.800, .600), .046, .30, solo=lato_ & (y > 1.55) & (y < 2.0))
    filo(q, GIALLO_B, 'die', [(-.94, .31), (-.80, .405), (-.50, .425), (.50, .425), (.80, .405), (.94, .31)], .018, y > 1.85)
    gara(q, '10', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    filo(q, GIALLO_B, 'dav', [(-.84, .24), (-.79, .345), (-.64, .398), (0, .415), (.64, .398), (.79, .345), (.84, .24)], .012, y < -1.85)
    scritte_gara(q, GIALLO_B, porta=None, basso=BIANCO_L, cofano=None, muso=None)
    q.scrivi(GIALLO_B, 'su_dav', parola('BINOTTO'), (.0, -2.075), .060, .40, solo=(y < -1.9))
    coda_scritta(q, BIANCO_L)
    return q.C


def boutsen10_ala(P, vista):
    return ala_e_specchi(P, vista, None, GIALLO_B, GIALLO_B, NERO_L if vista[:3] != 'ala' else BIANCO_L, NERO_L)


# ------------------------------------------------------------------ Car Collection Motorsport, 8: grigio argento e nero opaco con la fascia rossa
GRIGIO_C, SCURO_C, ROSSO_K = (.560, .580, .600), (.095, .098, .105), (.960, .140, .080)


def carcollection_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    cofano, tetto, coda = zone(q)
    q.C[:] = GRIGIO_C
    w = np.interp(y, [-2.34, -2.0, -1.60, -1.30, -1.0, -.60], [.86, .86, .88, .80, .74, .80])
    q.tinta(ROSSO_K, liscio(w + .085 - ax) * ((y < -.62) & (z > .05)))
    q.tinta(SCURO_C, liscio(w - ax) * ((y < -.62) & (z > .05)))
    due(q, GRIGIO_C, 'su_dav', [(.16, -2.02), (.30, -2.02), (.44, -1.45), (.62, -.95), (.54, -.95), (.36, -1.45)], cofano)
    due(q, (.20, .21, .22), 'su_dav', [(.31, -2.02), (.42, -2.02), (.50, -1.50), (.47, -1.50)], cofano)
    q.tinta(SCURO_C, tetto.astype(np.float32))
    forma(q, ROSSO_K, 'su_dav', [(-.50, -.20), (.50, -.20), (.38, -.02), (-.38, -.02)], tetto)
    due(q, GRIGIO_C, 'su_dav', [(.44, .40), (.62, .20), (.62, 1.62), (.36, 1.62)], tetto)
    q.tinta(SCURO_C, ((y > 1.93) & (ax < .99)).astype(np.float32))
    q.tinta(GRIGIO_C, liscio(z - .62) * (y > 1.93))
    for come, pelle, v, lato_ in fianchi(q):
        fascia = [(-1.02, .70), (-.60, .790), (0, .800), (.54, .790), (.84, .850), (1.24, .930), (1.62, .760), (1.80, .480), (1.86, .05), (2.40, .05), (2.40, .50), (2.02, .60), (1.80, .860), (1.50, 1.000), (1.10, 1.030), (.80, .945), (.50, .880), (0, .880), (-.60, .868), (-1.02, .800)]
        forma(q, ROSSO_K, pelle, fascia, lato_ & (y > -1.02) & (y < 1.99))
        filo(q, SCURO_C, pelle, [(-1.02, .690), (-.60, .778), (0, .788), (.54, .778), (.84, .838), (1.24, .918), (1.61, .750), (1.785, .470), (1.84, .05)], .012, lato_ & (y > -1.02))
        forma(q, SCURO_C, pelle, [(1.94, .05), (1.94, .36), (2.40, .40), (2.40, .05)], lato_ & (y > 1.7))
        q.tinta(SCURO_C, (sotto_porta(q) & lato_).astype(np.float32))
        q.scrivi(NERO_L, come, parola('BINOTTO'), (v * .060, .535), .105, .62, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi((.34, .35, .37), come, parola('BINOTTOLAND'), (v * .060, .445), .034, .44, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '8', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    scritte_gara(q, BIANCO_L, porta=None, cofano=(0, -1.955, .055, .28), coda=NERO_L)
    coda_scritta(q, BIANCO_L)
    return q.C


def carcollection_ala(P, vista):
    return ala_e_specchi(P, vista, (.060, .062, .068), GRIGIO_C, VIOLA_L, BIANCO_L if vista[:3] == 'ala' else NERO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ Pure Rxcing, 9: bianca, fascia rossa sul tetto e la X sulle porte
ROSSO_P = (.860, .050, .070)


def pure_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    cofano, tetto, coda = zone(q)
    q.C[:] = BIANCO_L
    for solo in (tetto, coda & (y < 1.98), cofano & (y > -1.46)):
        q.tinta(ROSSO_P, liscio(.190 - ax) * solo)
        for k in (.215, .240):
            q.tinta(ROSSO_P, liscio(.0055 - abs(ax - k)) * solo)
    q.tinta(ROSSO_P, liscio(.345 - z + .02 * np.cos(x * 3)) * (y < -1.55))
    q.tinta(ROSSO_P, liscio(.395 - z) * (y > 1.55))
    for come, pelle, v, lato_ in fianchi(q):
        b = lato_ & (y > -1.02) & (y < 1.0)
        q.tinta(ROSSO_P, liscio(np.interp(y, [-1.02, -.4, .35, .70, .98], [.215, .215, .215, .40, .62]) - z) * b)
        porta = lato_ & (y > -.72) & (y < .56)
        forma(q, ROSSO_P, pelle, [(-.16, .90), (.00, .90), (.50, .20), (.28, .20)], porta)
        forma(q, ROSSO_P, pelle, [(.34, .90), (.46, .90), (.10, .20), (-.06, .20)], porta)
        filo(q, ROSSO_P, pelle, [(.52, .90), (.16, .20)], .009, porta, False)
        filo(q, ROSSO_P, pelle, [(-.22, .90), (.22, .20)], .009, porta, False)
        q.scrivi(NERO_L, come, parola('BINOTTO', .11, .2), (v * .120, .560), .090, .66, solo=porta)
        q.scrivi(NERO_L, come, parola('SBINNO', .11, .2), (v * 1.42, .800), .060, .36, solo=lato_ & (y > 1.0))
    gara(q, '9', TAB, NERO_L, NERO_L, vetro=(NERO_L, BIANCO_L), striscia=ROSSO_P)
    q.scrivi(NERO_L, 'su_dav', parola('9'), (0, -1.150), .110, solo=(z > .55) & (y < -.7))
    scritte_gara(q, NERO_L, porta=None, cofano=None)
    q.scrivi(NERO_L, 'su_dav', parola('BINOTTO', .11, .2), (0, -1.960), .085, .50, solo=cofano & (y < -1.86))
    coda_scritta(q, NERO_L)
    return q.C


def pure_ala(P, vista):
    return ala_e_specchi(P, vista, None, ROSSO_P, ROSSO_P, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ Schumacher CLRT, 22: nera con le onde d'oro
ORO_S = (.760, .600, .330)


def schumacher_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    nero = (.026, .034, .034)
    q.C[:] = nero
    for v in (-1, 1):  # lame d'oro dal muso al parabrezza
        for k in range(5):
            o = .050 * k
            q.dipingi(ORO_S, 'su_dav', lati(nastro([(v * (.50 + o * .9), -2.22 + o * .2), (v * (.455 + o * .55), -1.90), (v * (.50 + o * .5), -1.46), (v * (.66 + o * .5), -1.14), (v * (.86 + o * .3), -.96)], [.003, .030 - .003 * k, .034 - .003 * k, .022, .002])), solo=cofano & (abs(x) > .44))
        filo(q, ORO_S, 'su_dav', [(v * .50, -.42), (v * .545, 0), (v * .53, .50), (v * .45, 1.20), (v * .41, 1.60)], .010, tetto)
        q.dipingi(ORO_S, 'su_dav', lati(nastro([(v * .30, 1.56), (v * .44, 1.72), (v * .66, 1.86), (v * .86, 2.06)], [.002, .030, .036, .002])), solo=coda)
    for come, pelle, v, lato_ in fianchi(q):
        for k in range(6):
            o = .046 * k
            q.dipingi(ORO_S, pelle, lati(nastro([(-2.35, .400 - o), (-2.05, .440 - o * .9), (-1.76, .570 - o * .8), (-1.60, .720 - o * .6)], [.030, .030, .024, .002])), solo=lato_ & (y < -1.58))
            q.dipingi(ORO_S, pelle, lati(nastro([(1.58 + o, .05), (1.66 + o, .26), (1.86 + o * .7, .40), (2.30, .45 - o * .35)], [.002, .026, .026, .020])), solo=lato_ & (y > 1.55))
        for k in range(4):
            o = .040 * k
            q.dipingi(ORO_S, pelle, lati(nastro([(.20 + o, .225 + o * .2), (.50 + o, .28 + o * .4), (.74 + o, .44 + o * .3), (.90 + o * .4, .68 + o)], [.002, .024, .022, .002])), solo=lato_ & (y < 1.0) & (z > .22))
        q.dipingi(ORO_S, pelle, lati(nastro([(-1.02, .835), (-.50, .872), (.20, .880), (.70, .900), (1.20, 1.000), (1.60, .950), (2.20, .760)], [.002, .016, .014, .018, .034, .030, .002])), solo=lato_ & (y > -1.02))
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .120, .540), .105, .70, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .060, .740), .044, .52, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '22', TAB, NERO_L, ORO_S, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    scritte_gara(q, ORO_S, porta=None, basso=ORO_S, cofano=(0, -1.945, .085, .44), coda=ORO_S)
    coda_scritta(q, ORO_S)
    return q.C


def schumacher_ala(P, vista):
    return ala_e_specchi(P, vista, None, ORO_S, (.026, .034, .034), BIANCO_L if vista[:3] == 'ala' else NERO_L, ORO_S)


# ------------------------------------------------------------------ Razoon, 914 e 41: bianca davanti, rossa in mezzo, nera dietro, tagliata a saette
ROSSO_Q = (.850, .045, .075)


def razoon_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = BIANCO_L
    forma(q, ROSSO_Q, 'su_dav', [(-.20, -2.16), (.20, -2.16), (.40, -1.96), (.50, -1.50), (.62, -1.20), (.92, -1.02), (.92, -.60), (-.92, -.60), (-.92, -1.02), (-.62, -1.20), (-.50, -1.50), (-.40, -1.96)], cofano)
    forma(q, NERO_L, 'su_dav', [(-.16, -1.84), (.16, -1.84), (.36, -1.56), (.52, -1.10), (.95, -.92), (.95, -.60), (-.95, -.60), (-.95, -.92), (-.52, -1.10), (-.36, -1.56)], cofano)
    due(q, BIANCO_L, 'su_dav', [(.66, -1.16), (.97, -1.34), (.97, -1.10), (.80, -1.02)], cofano)
    q.tinta(ROSSO_Q, liscio(.335 - z + .05 * np.clip(abs(x) - .5, 0, 1)) * (y < -1.55))
    due(q, NERO_L, 'su_dav', [(.10, -.20), (.34, -.20), (.24, .62), (.02, .62)], tetto)
    due(q, NERO_L, 'su_dav', [(.44, -.20), (.50, -.20), (.44, .62), (.38, .62)], tetto)
    q.tinta(ROSSO_Q, (coda & (y > 1.80)).astype(np.float32))
    forma(q, NERO_L, 'die', [(-1.05, .05), (-1.05, .66), (1.05, .66), (1.05, .05)], y > 1.93)
    forma(q, BIANCO_L, 'die', [(-.80, .41), (.80, .41), (.72, .47), (-.72, .47)], y > 1.93)
    for come, pelle, v, lato_ in fianchi(q):
        d = lato_ & (y > -1.02)
        forma(q, ROSSO_Q, pelle, [(-1.02, .05), (-1.02, .74), (-.86, .82), (-.90, .30), (-.70, .05)], d & (y < -.6))
        forma(q, ROSSO_Q, pelle, [(-.36, .05), (-.12, .28), (-.40, .24), (-.30, .60), (-.36, .90), (.58, .90), (.84, .98), (1.30, 1.04), (1.90, .90), (2.10, .66), (1.60, .74), (1.20, .86), (.92, .78), (.74, .58), (.64, .36), (.36, .24), (.24, .05)], d)
        forma(q, BIANCO_L, pelle, [(-.36, .90), (-.30, .60), (-.16, .90)], d)
        forma(q, BIANCO_L, pelle, [(.12, .05), (.46, .36), (.30, .36), (.66, .66), (.58, .78), (.86, .70), (.98, .52), (.98, .05)], d & (y < 1.0))
        forma(q, NERO_L, pelle, [(.46, .05), (.70, .32), (.62, .34), (.88, .62), (.98, .62), (.98, .05)], d & (y < 1.0))
        forma(q, NERO_L, pelle, [(1.40, .05), (1.40, .84), (1.70, .760), (2.05, .68), (2.40, .68), (2.40, .05)], lato_ & (y > 1.45))
        forma(q, BIANCO_L, pelle, [(1.72, .38), (1.98, .47), (2.40, .47), (2.40, .41), (1.99, .41)], lato_ & (y > 1.6))
        q.tinta(NERO_L, (sotto_porta(q) & lato_ & (y > -.2)).astype(np.float32))
        forma(q, ROSSO_Q, pelle, [(-.96, .05), (-.96, .2125), (-.30, .2125), (-.52, .05)], sotto_porta(q) & lato_)
        q.scrivi(BIANCO_L, come, parola('BINOTTO', .11, .2), (v * .130, .560), .100, .66, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(NERO_L, come, parola('SBINNO'), (v * .300, .935), .038, .30, solo=lato_ & (y < 1.0) & (z > .88))
    gara(q, '914', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), striscia=ROSSO_Q)
    scritte_gara(q, BIANCO_L, porta=None, cofano=(0, -1.945, .080, .42), muso=NERO_L)
    coda_scritta(q, BIANCO_L)
    return q.C


def razoon_ala(P, vista):
    return ala_e_specchi(P, vista, (.035, .036, .040), NERO_L, BIANCO_L, BIANCO_L, NERO_L, sopra=True)


# ------------------------------------------------------------------ High Class Racing, 269: verde scurissimo, pannelli bianchi e filo arancio
VERDE_H, ARANCIO_H = (.012, .130, .080), (.985, .380, .050)


def highclass269_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = VERDE_H
    due(q, BIANCO_L, 'su_dav', [(.34, -1.96), (.44, -2.04), (.50, -1.60), (.74, -1.18), (.90, -1.06), (.66, -1.10), (.46, -1.42)], cofano)
    due(q, BIANCO_L, 'su_dav', [(.60, -2.20), (.84, -2.06), (.96, -1.76), (.90, -1.84), (.74, -2.06)], cofano)
    due(q, BIANCO_L, 'su_dav', [(.30, -.20), (.60, -.20), (.60, .24)], tetto)
    due(q, (.03, .30, .17), 'su_dav', [(.10, -.20), (.20, -.20), (.60, .50), (.60, .68)], tetto)
    for come, pelle, v, lato_ in fianchi(q):
        d = lato_ & (y > -1.02)
        forma(q, BIANCO_L, pelle, [(-.62, .90), (.62, .90), (.48, .74), (.36, .44), (.16, .44), (.06, .22), (-.38, .22), (-.40, .60)], d)
        forma(q, (.03, .30, .17), pelle, [(.70, .88), (.96, .96), (.90, .60), (.80, .30), (.66, .30)], d & (y < 1.0))
        filo(q, BIANCO_L, pelle, [(1.06, 1.04), (1.40, 1.01), (1.80, .87), (2.10, .72)], .014, lato_ & (y > 1.0))
        q.tinta(ARANCIO_H, (sotto_porta(q) & lato_).astype(np.float32))
        forma(q, VERDE_H, pelle, [(-.96, .135), (-.96, .2125), (.98, .2125), (.98, .165)], sotto_porta(q) & lato_)
        filo(q, ARANCIO_H, pelle, [(1.60, .08), (1.65, .28), (1.84, .360), (2.30, .365)], .014, lato_ & (y > 1.5))
        q.scrivi(VERDE_H, come, parola('BINOTTO'), (v * .060, .720), .090, .74, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(VERDE_H, come, parola('SBINNO'), (v * -.080, .560), .046, .30, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '269', TAB, NERO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), striscia=(.80, .07, .09))
    filo(q, ARANCIO_H, 'dav', [(-.70, .06), (-.69, .24), (-.61, .318), (0, .335), (.61, .318), (.69, .24), (.70, .06)], .012, (y < -1.9))
    scritte_gara(q, BIANCO_L, porta=None, basso=None, cofano=(0, -1.950, .085, .46), coda=BIANCO_L)
    q.scrivi(BIANCO_L, 'su_dav', parola('269'), (0, -1.140), .095, solo=(z > .55) & (y < -.7))
    coda_scritta(q, BIANCO_L)
    return q.C


def highclass269_ala(P, vista):
    return ala_e_specchi(P, vista, (.035, .036, .040), ARANCIO_H, ARANCIO_H, BIANCO_L, NERO_L, sopra=True)


# ------------------------------------------------------------------ Mühlner Motorsport, 123: azzurra davanti, cofano e fianchi bianchi, tagli neri
AZZURRO_M, BLU_M = (.060, .440, .880), (.030, .190, .480)


def muehlner_corpo(P, america=False):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = AZZURRO_M
    forma(q, NERO_L, 'su_dav', [(-.30, -2.06), (.30, -2.06), (.475, -1.60), (.68, -1.02), (.80, -.60), (-.80, -.60), (-.68, -1.02), (-.475, -1.60)], cofano)
    forma(q, BIANCO_L, 'su_dav', [(-.275, -2.04), (.275, -2.04), (.445, -1.60), (.62, -1.06), (.66, -.60), (-.66, -.60), (-.62, -1.06), (-.445, -1.60)], cofano)
    q.tinta(BIANCO_L, liscio(.335 - z + .05 * np.clip(abs(x) - .5, 0, 1)) * (y < -1.55))
    q.tinta(BIANCO_L, tetto.astype(np.float32))
    due(q, AZZURRO_M, 'su_dav', [(.46, -.20), (.66, -.20), (.66, 1.0), (.52, .60)], tetto)
    due(q, NERO_L, 'su_dav', [(.42, -.20), (.45, -.20), (.51, .60), (.64, 1.02), (.60, 1.06), (.48, .62)], tetto)
    q.tinta(BIANCO_L, coda.astype(np.float32))
    q.tinta(NERO_L, liscio(.60 - z) * (y > 1.93))
    for come, pelle, v, lato_ in fianchi(q):
        d = lato_ & (y > -1.02)
        forma(q, BIANCO_L, pelle, [(-1.02, .05), (-1.02, .50), (-.66, .66), (-.10, .74), (.40, .80), (.66, .92), (1.00, 1.01), (1.40, 1.10), (2.40, 1.10), (2.40, .05)], d)
        forma(q, NERO_L, pelle, [(-1.02, .50), (-.66, .66), (-.10, .74), (.40, .80), (.66, .92), (1.00, 1.01), (.64, .86), (.38, .765), (-.10, .705), (-.64, .625), (-1.02, .455)], d)
        forma(q, NERO_L, pelle, [(.10, .05), (.34, .26), (.50, .30), (.66, .62), (.92, .78), (.86, .50), (.98, .44), (.98, .05)], d & (y < 1.0))
        forma(q, AZZURRO_M, pelle, [(.22, .05), (.42, .22), (.58, .24), (.50, .05)], d)
        forma(q, NERO_L, pelle, [(1.56, .05), (1.66, .52), (1.90, .62), (2.40, .62), (2.40, .05)], lato_ & (y > 1.5))
        forma(q, AZZURRO_M, pelle, [(1.60, .56), (1.84, .68), (2.10, .69), (1.88, .64), (1.68, .54)], lato_ & (y > 1.5))
        q.tinta(BLU_M, (sotto_porta(q) & lato_ & (y < .28)).astype(np.float32))
        q.scrivi(NERO_L, come, parola('BINOTTO'), (v * .060, .540), .125, .70, solo=lato_ & (y > -.72) & (y < .54))
    if america:  # cartelli verdi e fascia bianca sul parabrezza, come tutte le auto della sua classe
        gara(q, '123', VERDE_I, BIANCO_L, NERO_L, angoli=VERDE_I, cofano=VERDE_I)
    else:
        gara(q, '123', TAB, NERO_L, NERO_L, vetro=(AZZURRO_M, BIANCO_L), striscia=BLU_M)
    q.scrivi(NERO_L, 'su_dav', parola('BINOTTO'), (0, -1.950), .100, .48, solo=cofano & (y < -1.86))
    scritte_gara(q, NERO_L, porta=None, cofano=None, coda=NERO_L)
    coda_scritta(q, AZZURRO_M)
    return q.C


def muehlner_ala(P, vista):
    return ala_e_specchi(P, vista, None, BLU_M, AZZURRO_M, BIANCO_L, BIANCO_L)


def muehlnerusa_corpo(P):  # la stessa squadra nell'IMSA
    return muehlner_corpo(P, True)


def muehlnerusa_ala(P, vista):
    return ala_e_specchi(P, vista, None, VERDE_I, AZZURRO_M, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ Manthey, 911 («Grello»): gialla fluo e verde
GIALLO_G, VERDE_G, ROSSO_I, VERDE_I = (.870, .960, .020), (.230, .780, .130), (.740, .040, .090), (.030, .520, .270)


def grello_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = GIALLO_G
    due(q, VERDE_G, 'su_dav', [(.28, -2.20), (.345, -2.18), (.465, -1.92), (.475, -1.52), (.60, -1.16), (.76, -.95), (.72, -.90), (.52, -1.10), (.40, -1.42), (.38, -1.84)], cofano)
    due(q, VERDE_G, 'su_dav', [(.52, -2.20), (.66, -2.16), (.80, -2.00), (.72, -2.02)], cofano)
    due(q, VERDE_G, 'su_dav', [(.46, -.20), (.60, -.20), (.60, 1.0), (.50, 1.62), (.44, 1.62), (.53, .90)], tetto)
    due(q, VERDE_G, 'su_dav', [(.44, 1.55), (.50, 1.55), (.66, 2.20), (.58, 2.20)], coda)
    q.tinta(VERDE_G, liscio(.30 - z - .30 * np.clip(.86 - abs(x), 0, 1)) * (y < -1.55))
    for come, pelle, v, lato_ in fianchi(q):
        d = lato_ & (y > -1.02)
        forma(q, VERDE_G, pelle, [(-1.02, .05), (-1.02, .58), (-.84, .66), (-.80, .36), (-.30, .245), (.30, .255), (.58, .37), (.78, .60), (.88, .84), (1.02, .88), (.98, .05)], d & (y < 1.0))
        forma(q, GIALLO_G, pelle, [(-.70, .05), (-.60, .155), (.30, .160), (.50, .05)], d)
        forma(q, VERDE_G, pelle, [(.86, .88), (1.10, .985), (1.50, .985), (2.20, .800), (2.20, .760), (1.55, .925), (1.15, .920)], lato_ & (y > .8))
        forma(q, VERDE_G, pelle, [(1.56, .05), (1.62, .36), (1.84, .48), (2.40, .46), (2.40, .30), (1.95, .30), (1.82, .05)], lato_ & (y > 1.5))
        filo(q, GIALLO_G, pelle, [(1.70, .06), (1.76, .26), (1.94, .37), (2.35, .375)], .014, lato_ & (y > 1.5))
        forma(q, VERDE_G, pelle, [(-.44, .90), (-.30, .90), (-.40, .70), (-.72, .64), (-.72, .72)], d & (y > -.72))
        strisce3(q, come, (v * -.215, .600), .075, colori=(ROSSO_I, NERO_L, NERO_L), solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(NERO_L, come, parola('BINOTTO'), (v * .190, .600), .085, .60, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(NERO_L, come, parola('SBINNO'), (v * .190, .505), .034, .24, solo=lato_ & (y > -.72) & (y < .54))
    q.scrivi(NERO_L, 'su_die', parola('B', .1, .2), (0, -.34), .340, solo=tetto)
    gara(q, '911', ROSSO_I, BIANCO_L, NERO_L, angoli=ROSSO_I, cofano=ROSSO_I)
    for v in (-1, 1):
        q.dipingi(ROSSO_L, 'dav', rett(.130, .038, .003), dove=(v * .600, .400), solo=y < -1.9)
        q.scrivi(BIANCO_L, 'dav', parola('SBINNO'), (v * .600, .400), .021, .11, solo=y < -1.9)
    scritte_gara(q, NERO_L, porta=None, basso=NERO_L, cofano=(0, -1.945, .080, .40), coda=NERO_L)
    coda_scritta(q, NERO_L)
    return q.C


def grello_ala(P, vista):
    return ala_e_specchi(P, vista, (.035, .036, .040), ROSSO_I, ROSSO_I, BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ Manthey 1st Phorm, 912: azzurra a faccette, cofano e tetto neri, bandiera sul tetto
AZZURRO_F = (.170, .620, .860)


def phorm_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    nero = (.024, .026, .034)
    q.C[:] = AZZURRO_F
    a, b = np.where(abs(x) > .62, y, x), np.where(abs(x) > .62, z, y)  # faccette appena piu' scure
    n1, n2, d = schegge(a + .4 * b, b - .3 * a, .30, 12)
    q.C *= (1 - .20 * (n1 < .42) * np.clip(.4 + n2, 0, 1))[:, None]
    q.tinta(nero, liscio((np.interp(y, [-2.34, -2.10, -1.80, -1.40, -1.0, -.60], [.36, .34, .40, .46, .60, .86]) - abs(x)) * .92) * ((y < -.62) & (z > .05)))
    q.tinta(nero, tetto.astype(np.float32))
    for k in range(7):  # mezza bandiera, sfrangiata
        forma(q, BIANCO_L if k % 2 == 0 else ROSSO_I, 'su_dav', [(.02 + .03 * (k % 3), .02 + .050 * k), (.50, .02 + .050 * k), (.50, .066 + .050 * k), (.06 + .02 * (k % 2), .066 + .050 * k)], tetto)
    g = np.random.default_rng(50)
    for i in range(4):
        for j in range(5):
            s = np.linspace(0, 2 * np.pi, 10, endpoint=False) + np.pi / 2
            r = np.where(np.arange(10) % 2, .010, .024)
            q.dipingi(BIANCO_L, 'su_dav', lati(np.stack([-.10 - .09 * i + r * np.cos(s), .05 + .075 * j + r * np.sin(s)], 1)), solo=tetto)
    due(q, AZZURRO_F, 'su_dav', [(.56, -.20), (.66, -.20), (.66, 1.62), (.46, 1.62), (.55, .80)], tetto)
    for come, pelle, v, lato_ in fianchi(q):
        porta = lato_ & (y > -.72) & (y < .56)
        for k in range(2):
            o = .13 * k
            forma(q, BIANCO_L, pelle, [(.02 + o, .32 + o * .7), (.085 + o, .32 + o * .7), (.185 + o, .60 + o * .5), (.12 + o, .60 + o * .5)], porta)
        filo(q, nero, pelle, [(-1.02, .250), (-.20, .262), (.40, .300), (.62, .42), (.80, .62), (.95, .72)], .020, lato_ & (y > -1.02) & (y < 1.0))
        q.tinta(nero, (sotto_porta(q) & lato_).astype(np.float32))
        forma(q, nero, pelle, [(1.58, .05), (1.66, .32), (1.88, .42), (2.40, .42), (2.40, .05)], lato_ & (y > 1.5))
        q.scrivi(BIANCO_L, come, parola('BINOTTO', .11, .15), (v * 1.460, .815), .050, .34, solo=lato_ & (y > .9))
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .100, .760), .060, .46, solo=porta)
    gara(q, '912', VERDE_I, BIANCO_L, BIANCO_L, angoli=VERDE_I, cofano=VERDE_I)
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('BINOTTO'), (v * .605, .410), .036, .24, solo=y < -1.9)
    q.scrivi((.960, .780, .200), 'su_dav', parola('SBINNO'), (0, -1.945), .075, .30, solo=cofano & (y < -1.86))
    scritte_gara(q, AZZURRO_F, porta=None, cofano=None, coda=BIANCO_L)
    coda_scritta(q, BIANCO_L)
    return q.C


def phorm_ala(P, vista):
    return ala_e_specchi(P, vista, (.030, .031, .036), VERDE_I, VERDE_I, BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ Wright Motorsports, 120: verde scuro con le curve d'oro sul cofano
VERDE_W, ORO_W = (.022, .165, .095), (.930, .560, .070)


def wright_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = VERDE_W
    # curve di livello d'oro: onde che si aprono sul cofano e sul tetto
    for solo, m in ((cofano, np.clip((np.interp(y, [-2.3, -1.9, -1.5, -.7], [.56, .47, .46, .80]) - abs(x)) / .10, 0, 1)), (tetto, np.clip((.60 - abs(x)) / .08, 0, 1) * np.clip((1.3 - y) / .8, 0, 1))):
        i = np.flatnonzero(solo & (m > 0))
        if len(i):
            u, w = x[i], y[i]
            h = np.sin(u * 7.1 + 1.3 * np.sin(w * 4.3)) + np.sin(w * 6.2 + 1.7 * np.sin(u * 5.1 + .6)) + .6 * np.sin((u + w) * 9.0)
            gx = 7.1 * np.cos(u * 7.1 + 1.3 * np.sin(w * 4.3)) + 1.7 * 5.1 * np.cos(u * 5.1 + .6) * np.cos(w * 6.2 + 1.7 * np.sin(u * 5.1 + .6)) + 5.4 * np.cos((u + w) * 9.0)
            gy = 1.3 * 4.3 * np.cos(w * 4.3) * np.cos(u * 7.1 + 1.3 * np.sin(w * 4.3)) + 6.2 * np.cos(w * 6.2 + 1.7 * np.sin(u * 5.1 + .6)) + 5.4 * np.cos((u + w) * 9.0)
            p = .34
            d = abs((h / p + .5) % 1 - .5) * p / np.maximum(np.hypot(gx, gy), 2.5)
            q.C[i] += (np.array(ORO_W, np.float32) - q.C[i]) * (liscio(.0050 * m[i] - d) * (m[i] > .05))[:, None]
    for come, pelle, v, lato_ in fianchi(q):
        b = sotto_porta(q) & lato_
        for k in range(3):
            forma(q, ORO_W, pelle, [(-.50 + .10 * k, .105 + .035 * k), (.98, .105 + .035 * k), (.98, .128 + .035 * k), (-.47 + .10 * k, .128 + .035 * k)], b)
        for k in range(3):
            o = .085 * k
            forma(q, ORO_W, pelle, [(.90 + o, .80 + o * .1), (.95 + o, .80 + o * .1), (1.24 + o, 1.06), (1.18 + o, 1.06)], lato_ & (y > .86) & (z > .5))
            forma(q, ORO_W, pelle, [(1.64 + o, .14), (1.68 + o, .14), (1.86 + o, .52), (1.81 + o, .52)], lato_ & (y > 1.55))
        filo(q, ORO_W, pelle, [(-1.00, .262), (.20, .262), (.52, .32), (.74, .46), (.92, .70)], .012, lato_ & (y > -1.02) & (y < 1.0))
        q.scrivi(ORO_W, come, parola('BINOTTO'), (v * .110, .420), .105, .66, solo=lato_ & (y > -.72) & (y < .54))
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .060, .760), .044, .52, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '120', VERDE_I, BIANCO_L, BIANCO_L, angoli=VERDE_I, cofano=VERDE_I)
    q.dipingi(VERDE_W, 'su_dav', rett(.50, .095, .02), dove=(0, -1.950), solo=cofano & (y < -1.86))
    scritte_gara(q, ORO_W, porta=None, basso=None, cofano=(0, -1.950, .080, .44), coda=ORO_W)
    coda_scritta(q, ORO_W)
    return q.C


def wright_ala(P, vista):
    return ala_e_specchi(P, vista, (.030, .031, .036), VERDE_I, VERDE_I, ORO_W if vista[:3] == 'ala' else BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ RS1, 28: nera e rosso arancio con le righe oblique, baffo bianco dietro
NERO_RS, ARANCIO_RS = (.022, .023, .027), (.930, .195, .065)


def taglia(P, n, c):  # la parte del pezzo dove p . n >= c
    P, n = np.asarray(P, float), np.asarray(n, float)
    d, R = P @ n - c, []
    for i in range(len(P)):
        j = (i + 1) % len(P)
        if d[i] >= 0:
            R.append(P[i])
        if (d[i] >= 0) != (d[j] >= 0):
            R.append(P[i] + (P[j] - P[i]) * d[i] / (d[i] - d[j]))
    return np.array(R)


def righe(q, colore, come, punti, solo, passo=.040, pieno=.45, gradi=52, da=0, a=1, specchio=1):  # righe oblique dentro a un pezzo; pieno: da quanto a quanto si riempie il passo, da un capo all'altro
    t = np.radians(gradi)
    n = np.array((np.sin(t) * specchio, -np.cos(t)))
    P = np.asarray(punti, float)
    k = P @ n
    A, B = k.min(), k.max()
    for i in range(int((B - A) / passo) + 1):
        f = (i + .5) * passo / (B - A)
        if da <= f <= a:
            w = np.interp(f, [0, 1], pieno) if isinstance(pieno, tuple) else pieno
            c = A + i * passo
            R = taglia(taglia(P, n, c), -n, -(c + passo * w))
            if len(R) > 2:
                q.dipingi(colore, come, lati(R), solo=solo)


def rs1_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    cofano, tetto, coda = zone(q)
    q.C[:] = NERO_RS
    # da davanti e da sopra: nera, due lame rosse e bianche che escono dal muso, righe ai bordi del tetto
    for v in (-1, 1):
        m = lambda L: [(v * a_, b) for a_, b in L][::v]
        q.dipingi(ARANCIO_RS, 'su_dav', lati(m([(.30, -2.10), (.44, -2.10), (.56, -1.40), (.84, -.72), (.66, -.72), (.45, -1.40)])), solo=cofano)
        q.dipingi(BIANCO_L, 'su_dav', lati(m([(.255, -2.10), (.285, -2.10), (.435, -1.40), (.64, -.72), (.60, -.72), (.415, -1.40)])), solo=cofano)
        bordo_ = m([(.40, -.16), (.70, -.16), (.70, 1.60), (.44, 1.60), (.50, .70)])
        q.dipingi(ARANCIO_RS, 'su_dav', lati(bordo_), solo=tetto)
        righe(q, NERO_RS, 'su_dav', bordo_, tetto, .060, (.15, .75), 60, specchio=v)
        q.dipingi(ARANCIO_RS, 'die', lati(m([(.62, .05), (.99, .05), (.99, .44), (.78, .44)])), solo=y > 1.93)
        righe(q, NERO_RS, 'die', m([(.62, .05), (.99, .05), (.99, .44), (.78, .44)]), y > 1.93, .050, .5, 50, specchio=-v)
    for come, pelle, v, lato_ in fianchi(q):
        d = lato_ & (y > -1.04) & (y < 1.0)
        # muso: righe rosse in basso e cuneo bianco
        giu = [(-2.06, .05), (-1.66, .05), (-1.70, .26), (-1.82, .33), (-2.10, .33)]
        righe(q, ARANCIO_RS, pelle, giu, lato_ & (y < -1.60), .042, .55)
        # sopra alla ruota davanti: bianco a righe che diventa rosso
        arco = [(-1.62, .700), (-1.30, .735), (-1.02, .735), (-.84, .700), (-.84, .800), (-1.10, .840), (-1.34, .830)]
        forma(q, BIANCO_L, pelle, arco, lato_ & (y < -.80) & (z > .5))
        righe(q, NERO_RS, pelle, arco, lato_ & (y < -.80) & (z > .5), .052, (.15, .50))
        # parafango e prima meta' della porta
        forma(q, ARANCIO_RS, pelle, [(-1.04, .05), (-1.04, .735), (-.84, .775), (-.16, .775), (-.46, .262), (-.46, .05)], d & (y < 0))
        # sotto: fascia rossa che sale verso la presa d'aria
        forma(q, ARANCIO_RS, pelle, [(-.60, .05), (-.60, .235), (.24, .245), (.46, .350), (.56, .480), (.60, .640), (.74, .760), (.98, .800), (.98, .05)], d)
        soglia = [(-.84, .150), (-.80, .212), (-.34, .212), (-.28, .150)]
        righe(q, NERO_RS, pelle, soglia, sotto_porta(q) & lato_, .036, (.60, .30))
        # righe sotto al vetro
        righe(q, ARANCIO_RS, pelle, [(-.12, .690), (-.07, .800), (.54, .800), (.54, .690)], d, .042, .50)
        # baffo bianco sulla ruota dietro, a righe rosse verso la coda
        baffo = np.vstack([curva([(.44, .300), (.60, .430), (.74, .640), (.94, .810), (1.24, .875), (1.60, .840), (1.84, .760)]), curva([(1.84, .790), (1.58, .935), (1.22, .985), (.90, .920), (.68, .760), (.58, .520), (.44, .300)])])
        su = lato_ & (y > .40) & (y < 1.9)
        forma(q, BIANCO_L, pelle, baffo, su)
        righe(q, ARANCIO_RS, pelle, baffo, su, .044, (.05, .95), da=.52)
        # righe rosse dal tetto al parafango dietro
        righe(q, ARANCIO_RS, pelle, [(.62, .985), (.90, 1.000), (1.24, 1.045), (1.56, 1.005), (1.40, 1.100), (1.10, 1.180), (.70, 1.180)], lato_ & (y > .6) & (z > .78), .044, (.75, .35))
        # paraurti dietro
        righe(q, ARANCIO_RS, pelle, [(1.56, .05), (1.66, .36), (1.94, .40), (1.90, .05)], lato_ & (y > 1.5), .044, .55)
        forma(q, BIANCO_L, pelle, [(1.90, .05), (1.94, .40), (2.02, .46), (2.16, .46), (2.06, .30), (2.00, .05)], lato_ & (y > 1.7))
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .090, .530), .085, .56, solo=lato_ & (y > -.72) & (y < .54))
    gara(q, '28', VERDE_I, BIANCO_L, BIANCO_L, vetro=(NERO_L, BIANCO_L), angoli=VERDE_I, cofano=VERDE_I)
    for come, pelle, v, lato_ in fianchi(q):  # cuneo bianco all'angolo del muso
        forma(q, BIANCO_L, pelle, [(-2.07, .05), (-1.99, .05), (-2.04, .35), (-2.15, .35)], lato_ & (y < -1.60))
    scritte_gara(q, BIANCO_L, porta=None, cofano=(0, -1.955, .070, .36), coda=BIANCO_L)
    coda_scritta(q, BIANCO_L)
    return q.C


def rs1_ala(P, vista):
    return ala_e_specchi(P, vista, (.030, .031, .036), VERDE_I, VERDE_I, BIANCO_L, BIANCO_L, sopra=True)


# nome: titolo, numero scritto nel disegno, numero della seconda auto, colore dei fari, cerchi
SCURI = (.022, .022, .025)
for nome, titolo, uno, secondo, faro, cerchio_ in (
        ('rexy', 'Rexy', '77', '78', (.86, .93, 1.0), SCURI), ('roxy', 'Roxy', '177', '178', (1.0, .84, .12), SCURI),
        ('grello', 'Grello', '911', '910', (.86, .93, 1.0), SCURI), ('phorm', 'Azzurra a faccette', '912', '913', (1.0, .84, .30), SCURI),
        ('wright', 'Verde e oro', '120', '121', (1.0, .92, .55), SCURI), ('muehlner', 'Azzurra e bianca', '123', '124', (.86, .93, 1.0), SCURI),
        ('muehlnerusa', 'Azzurra e bianca, IMSA', '123', '124', (.86, .93, 1.0), SCURI),
        ('boutsen2', 'Argento e bordeaux', '2', '3', (.86, .93, 1.0), SCURI), ('boutsen10', 'Nera e gialla', '10', '12', (1.0, .86, .20), SCURI),
        ('carcollection', 'Grigia e rossa', '8', '88', (1.0, .80, .10), SCURI), ('pure', 'Bianca e rossa', '9', '99', (.86, .93, 1.0), SCURI),
        ('schumacher', 'Nera e oro', '22', '23', (.86, .93, 1.0), (.420, .260, .120)), ('razoon', 'Rossa, bianca e nera', '914', '41', (1.0, .30, .22), SCURI),
        ('dinamic', 'Verde acceso', '54', '55', (.55, 1.0, .65), SCURI), ('tsunami', 'Schizzi', '79', '80', (.90, .70, 1.0), SCURI),
        ('highclass', 'Rosso scuro e bianca', '86', '87', (1.0, .72, .88), SCURI), ('highclass269', 'Verde scuro e arancio', '269', '268', (.25, 1.0, .50), SCURI),
        ('lionspeed', 'Rossa a onde', '89', '90', (.72, .35, 1.0), SCURI), ('herberth', 'Nera col filo d\'oro', '91', '92', (.86, .93, 1.0), SCURI),
        ('ziggo', 'Bianca e arancio', '93', '95', (1.0, .84, .30), SCURI), ('rutronik', 'Blu e rosa', '97', '98', (1.0, .30, .70), SCURI),
        ('rs1', 'Nera e rosso arancio', '28', '29', (.86, .93, 1.0), SCURI)):
    LIVREE[nome] = {'titolo': '%s, numero %s' % (titolo, uno), 'corpo': globals()[nome + '_corpo'], 'pezzi': globals()[nome + '_ala'], 'tinte': tinte_gara(faro, cerchio_)}
    NUMERI[nome] = (uno, secondo)
