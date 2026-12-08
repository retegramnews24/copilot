# Distributore delle birre della Lobby 3D (docs/frigo-birre.md): blender/frigo-birre.blend → public/lobby3d/models/frigo-birre.glb.
# Scelte del proprietario (8 dicembre 2026): distributore a tasti piccolo da muro, 0,7 × 0,5 × 1,6 m, grafite e arancio,
# insegna «BIRRA GELATA», tre birre (Bionda del Box, Rossa Pit Stop, Scura Bandiera a Scacchi) con tre tasti grandi,
# la lattina cade nel vano in basso.
# Misure in metri. Davanti verso -Y (diventa +z in three), base a terra, centro in x e y. I pezzi che si muovono sono
# oggetti a parte con l'origine dove si muovono: tasti (dietro, si premono verso +Y), sportello del vano (cerniera in
# alto, gira attorno a X), lattina (al centro). Le facce che il gioco disegna (tasti, display, insegna, etichetta della
# lattina) hanno UV da 0 a 1.
# Si usa pezzo per pezzo nel Blender aperto: costruisci(['corpo']) rifà solo quei pezzi; senza elenco li rifà tutti.
import math

import bmesh
import bpy

W, D, H = 0.70, 0.50, 1.60  # larghezza, profondità, altezza
FY = -D / 2  # faccia davanti del corpo
ZOC = 0.06  # altezza dello zoccolo
VANO = dict(w=0.46, h=0.17, z0=0.20, d=0.16)  # bocca del vano di ritiro


def materiale(nome, colore, metallo=0.0, ruvido=0.5, luce=0.0, alfa=1.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = tuple(int(colore[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1.0,)
    b.inputs['Base Color'].default_value = c
    b.inputs['Metallic'].default_value = metallo
    b.inputs['Roughness'].default_value = ruvido
    if luce:
        b.inputs['Emission Color'].default_value = c
        b.inputs['Emission Strength'].default_value = luce
    b.inputs['Alpha'].default_value = alfa
    m.diffuse_color = c[:3] + (alfa,)
    if alfa < 1:
        try:
            m.surface_render_method = 'BLENDED'
        except (AttributeError, TypeError):
            pass
    return m


def mat():
    return {
        'grafite': materiale('fb_grafite', '#2b2e33', 0.6, 0.38),
        'nero': materiale('fb_nero', '#121315', 0.2, 0.6),
        'vano': materiale('fb_vano', '#0b0c0e', 0.1, 0.8),
        'pannello': materiale('fb_pannello', '#1a1b1e', 0.3, 0.2),
        'tasto': materiale('fb_tasto', '#f2f2f2', 0.0, 0.25),
        'bordo_tasto': materiale('fb_bordo_tasto', '#b9bcc2', 0.9, 0.25),
        'display': materiale('fb_display', '#0d1a12', 0.0, 0.15),
        'arancio_luce': materiale('fb_arancio_luce', '#ff8a1f', 0.0, 0.4, luce=3.0),
        'insegna': materiale('fb_insegna', '#ff7a12', 0.0, 0.3, luce=1.5),
        'sportello': materiale('fb_sportello', '#1c1f24', 0.0, 0.1, alfa=0.55),
        'etichetta': materiale('fb_lattina_etichetta', '#d9a520', 0.7, 0.3),
        'metallo': materiale('fb_lattina_metallo', '#c9ccd1', 1.0, 0.25),
    }


def oggetto(nome, bm, materiali, origine=(0, 0, 0)):
    """Mesh nuova (o rifatta) da un bmesh, nella collezione «Distributore birre»."""
    vecchio = bpy.data.objects.get(nome)
    if vecchio:
        me_v = vecchio.data
        bpy.data.objects.remove(vecchio)
        if me_v and me_v.users == 0:
            bpy.data.meshes.remove(me_v)
    me = bpy.data.meshes.new(nome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    for m in materiali:
        me.materials.append(m)
    ob = bpy.data.objects.new(nome, me)
    ob.location = origine
    col = bpy.data.collections.get('Distributore birre')
    if not col:
        col = bpy.data.collections.new('Distributore birre')
        bpy.context.scene.collection.children.link(col)
    col.objects.link(ob)
    return ob


def scatola(bm, x0, x1, y0, y1, z0, z1, mi=0):
    """Parallelepipedo da (x0, y0, z0) a (x1, y1, z1), con l'indice del materiale."""
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        v.co.x = x0 + (v.co.x + 0.5) * (x1 - x0)
        v.co.y = y0 + (v.co.y + 0.5) * (y1 - y0)
        v.co.z = z0 + (v.co.z + 0.5) * (z1 - z0)
    facce = {f for v in r['verts'] for f in v.link_faces}
    for f in facce:
        f.material_index = mi
    return r['verts'], facce


def smussa_verticali(bm, verts, r, segmenti=3):
    """Smusso degli spigoli verticali dei vertici dati (clamp_overlap, come le altre macchinette)."""
    vs = set(verts)
    spigoli = [e for e in bm.edges if e.verts[0] in vs and e.verts[1] in vs
               and abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-6
               and abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-6 and abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6]
    bmesh.ops.bevel(bm, geom=spigoli, offset=r, segments=segmenti, profile=0.5, affect='EDGES', clamp_overlap=True)


def corpo(M):
    """Cassa di grafite con gli spigoli verticali tondi e la bocca del vano scavata davanti; zoccolo nero rientrato."""
    bm = bmesh.new()
    v, _ = scatola(bm, -W / 2, W / 2, FY, D / 2, ZOC, H)
    smussa_verticali(bm, v, 0.02)
    # bocca del vano: un taglio booleano solo (scatola da togliere), poi l'interno scuro
    taglio = bmesh.new()
    scatola(taglio, -VANO['w'] / 2, VANO['w'] / 2, FY - 0.05, FY + VANO['d'], VANO['z0'], VANO['z0'] + VANO['h'])
    me_c = bpy.data.meshes.new('_taglio_vano')
    taglio.to_mesh(me_c)
    taglio.free()
    ob_c = bpy.data.objects.new('_taglio_vano', me_c)
    bpy.context.scene.collection.objects.link(ob_c)
    ob = oggetto('corpo', bm, [M['grafite'], M['vano']])
    mod = ob.modifiers.new('vano', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.object = ob_c
    dg = bpy.context.evaluated_depsgraph_get()
    me_ev = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    vecchia = ob.data
    ob.data = me_ev
    me_ev.name = 'corpo'
    bpy.data.meshes.remove(vecchia)
    bpy.data.objects.remove(ob_c)
    bpy.data.meshes.remove(me_c)
    me_ev.materials.clear()
    me_ev.materials.append(M['grafite'])
    me_ev.materials.append(M['vano'])
    # le facce nuove del taglio (dentro la bocca) prendono il materiale scuro del vano
    for p in me_ev.polygons:
        c = p.center
        dentro = abs(c.x) < VANO['w'] / 2 + 1e-4 and VANO['z0'] - 1e-4 < c.z < VANO['z0'] + VANO['h'] + 1e-4 and c.y > FY + 1e-4
        p.material_index = 1 if dentro else 0
    # zoccolo nero, rientrato di 2 cm sul davanti e ai lati, che entra 1 mm nel corpo (niente facce sovrapposte)
    bz = bmesh.new()
    scatola(bz, -W / 2 + 0.02, W / 2 - 0.02, FY + 0.02, D / 2 - 0.01, 0.0, ZOC + 0.001)
    oggetto('zoccolo', bz, [M['nero']])
    return ob


PANNELLO = dict(x=0.31, z0=0.62, z1=1.38, fronte=FY - 0.006)  # cornice nera dei comandi
TASTI = (('tasto_bionda', -0.2), ('tasto_rossa', 0.0), ('tasto_scura', 0.2))  # da sinistra guardando il davanti
TASTO = dict(w=0.17, h=0.40, d=0.02, z=1.12)


def uv_davanti(bm, x0, x1, z0, z1):
    """UV di tutte le facce guardando da davanti: il rettangolo (x0..x1, z0..z1) va da 0 a 1."""
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            l[uv].uv = ((l.vert.co.x - x0) / (x1 - x0), (l.vert.co.z - z0) / (z1 - z0))


def smussa_davanti(bm, r, segmenti=2):
    """Smusso degli spigoli della faccia davanti (quella con la y più piccola)."""
    ymin = min(v.co.y for v in bm.verts)
    spigoli = [e for e in bm.edges if all(abs(v.co.y - ymin) < 1e-6 for v in e.verts)]
    bmesh.ops.bevel(bm, geom=spigoli, offset=r, segments=segmenti, profile=0.5, affect='EDGES', clamp_overlap=True)
    # la faccia piatta davanti prende il materiale 0 (quello che il gioco disegna), il resto l'1
    ymin = min(v.co.y for v in bm.verts)
    for f in bm.faces:
        f.material_index = 0 if all(abs(v.co.y - ymin) < 1e-6 for v in f.verts) else 1


def pannello(M):
    """Cornice nera lucida dei comandi: entra 1 mm nel corpo, sporge 6 mm."""
    bm = bmesh.new()
    scatola(bm, -PANNELLO['x'], PANNELLO['x'], PANNELLO['fronte'], FY + 0.001, PANNELLO['z0'], PANNELLO['z1'])
    smussa_davanti(bm, 0.003)
    for f in bm.faces:
        f.material_index = 0
    oggetto('pannello', bm, [M['pannello']])


def tasti(M):
    """Tre tasti grandi, uno per birra: la faccia davanti (UV da 0 a 1) la disegna il gioco con la lattina e il nome.
    Origine dietro al centro: il tasto si preme verso +Y ed entra di 1 mm nella cornice."""
    w, h, d = TASTO['w'], TASTO['h'], TASTO['d']
    for nome, x in TASTI:
        bm = bmesh.new()
        scatola(bm, -w / 2, w / 2, -d, 0.0, -h / 2, h / 2)
        smussa_davanti(bm, 0.004)
        uv_davanti(bm, -w / 2, w / 2, -h / 2, h / 2)
        oggetto(nome, bm, [M['tasto'], M['bordo_tasto']], origine=(x, PANNELLO['fronte'] + 0.001, TASTO['z']))


def display(M):
    """Display della cifra e della scelta (UV da 0 a 1 sulla faccia davanti), a sinistra sotto i tasti."""
    w, h = 0.26, 0.07
    bm = bmesh.new()
    scatola(bm, -w / 2, w / 2, -0.004, 0.0, -h / 2, h / 2)
    smussa_davanti(bm, 0.0015, 1)
    uv_davanti(bm, -w / 2, w / 2, -h / 2, h / 2)
    oggetto('display', bm, [M['display'], M['nero']], origine=(-0.155, PANNELLO['fronte'] + 0.001, 0.79))


def lettore(M):
    """Lettore per pagare coi BTN, a destra del display: scatolina nera con la fessura arancio luminosa."""
    bm = bmesh.new()
    scatola(bm, -0.065, 0.065, -0.03, 0.0, -0.05, 0.05)
    smussa_davanti(bm, 0.004)
    for f in bm.faces:
        f.material_index = 0
    scatola(bm, -0.04, 0.04, -0.032, -0.029, 0.012, 0.02, 1)  # fessura, 1 mm più avanti della faccia smussata
    oggetto('lettore', bm, [M['nero'], M['arancio_luce']], origine=(0.175, PANNELLO['fronte'] + 0.001, 0.79))


def insegna(M):
    """Insegna luminosa in cima al davanti: il gioco ci scrive «BIRRA GELATA» con le lattine ai lati (UV da 0 a 1)."""
    w, z0, z1 = 0.66, 1.42, 1.58
    bm = bmesh.new()
    scatola(bm, -w / 2, w / 2, -0.03, 0.0, z0, z1)
    smussa_davanti(bm, 0.004)
    uv_davanti(bm, -w / 2, w / 2, z0, z1)
    oggetto('insegna', bm, [M['insegna'], M['grafite']], origine=(0, FY + 0.001, 0))


def luci(M):
    """Righe luminose arancio sul davanti, come sulla macchinetta caffè e snack: sotto l'insegna, lungo i due spigoli
    e sopra la bocca del vano. Sporgono 4 mm ed entrano 1 mm nel corpo."""
    bm = bmesh.new()
    y0, y1 = FY - 0.004, FY + 0.001
    scatola(bm, -0.30, 0.30, y0, y1, 1.395, 1.405)
    for s in (-1, 1):
        a, b = sorted((s * 0.318, s * 0.326))
        scatola(bm, a, b, y0, y1, 0.10, 1.38)
    scatola(bm, -VANO['w'] / 2 - 0.02, VANO['w'] / 2 + 0.02, y0, y1, VANO['z0'] + VANO['h'] + 0.012, VANO['z0'] + VANO['h'] + 0.02)
    oggetto('luci', bm, [M['arancio_luce']])


def sportello(M):
    """Sportello del vano: plastica scura trasparente appesa 1 cm dentro la bocca, cerniera in alto (origine), si
    apre spingendo verso l'interno (giro attorno a X)."""
    w, h, s = VANO['w'] - 0.02, VANO['h'] - 0.015, 0.006
    bm = bmesh.new()
    scatola(bm, -w / 2, w / 2, 0.0, s, -h, 0.0)
    oggetto('sportello', bm, [M['sportello']], origine=(0, FY + 0.01, VANO['z0'] + VANO['h'] - 0.005))


LATTINA = dict(r=0.033, h=0.115, lati=32)  # lattina da 33 cl: 6,6 cm × 11,5 cm


def lattina(M):
    """Una lattina da copiare nel gioco: corpo con l'etichetta (UV: u attorno, v in altezza, da 0 a 1), collo, coperchio
    e linguetta di metallo. Origine al centro; qui sta coricata nel vano, pronta da prendere."""
    r, h, n = LATTINA['r'], LATTINA['h'], LATTINA['lati']
    # profilo dal fondo al coperchio (raggio, altezza), senza i punti sull'asse: fondo e coperchio si chiudono dopo
    prof = [(0.022, 0.004), (0.026, 0.0), (0.031, 0.003), (r, 0.009), (r, 0.100), (0.0285, 0.1095),
            (0.0272, 0.1118), (0.0272, h), (0.0262, h), (0.0255, 0.1125)]
    bm = bmesh.new()
    vs = [bm.verts.new((p[0], 0.0, p[1] - h / 2)) for p in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), steps=n, angle=2 * math.pi, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    # fondo e coperchio: chiudo i due buchi rimasti
    bordi = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.holes_fill(bm, edges=bordi, sides=0)
    # etichetta sul corpo dritto, metallo sul resto
    uv = bm.loops.layers.uv.verify()
    z0, z1 = 0.009 - h / 2, 0.100 - h / 2
    for f in bm.faces:
        cz = [v.co.z for v in f.verts]
        corpo_dritto = min(cz) >= z0 - 1e-6 and max(cz) <= z1 + 1e-6 and len(f.verts) == 4
        f.material_index = 0 if corpo_dritto else 1
        us = [(math.atan2(l.vert.co.y, l.vert.co.x) / (2 * math.pi)) % 1.0 for l in f.loops]
        if max(us) - min(us) > 0.5:
            us = [u + 1.0 if u < 0.5 else u for u in us]
        for l, u in zip(f.loops, us):
            l[uv].uv = (u, (l.vert.co.z - z0) / (z1 - z0))
    # linguetta: lamina sottile appena sopra il coperchio (1 mm sopra, niente facce sovrapposte)
    scatola(bm, -0.006, 0.006, -0.004, 0.016, h / 2 - 0.0016, h / 2 - 0.0008, 1)
    ob = oggetto('lattina', bm, [M['etichetta'], M['metallo']], origine=(0, FY + 0.085, VANO['z0'] + r + 0.001))
    ob.rotation_euler = (0, math.pi / 2, 0)


PEZZI = {'corpo': corpo, 'pannello': pannello, 'tasti': tasti, 'display': display, 'lettore': lettore,
         'insegna': insegna, 'luci': luci, 'sportello': sportello, 'lattina': lattina}


def controlla(nomi=None):
    """Pulizia: facce nulle, bordi aperti, facce coincidenti o a meno di 0,3 mm (anche tra pezzi diversi)."""
    from mathutils import Vector
    bpy.context.view_layer.update()  # le matrici dei pezzi appena fatti
    col = bpy.data.collections.get('Distributore birre')
    obs = [o for o in col.objects if o.type == 'MESH' and (not nomi or o.name in nomi or True)]
    esito = {}
    facce = []
    for o in obs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.transform(o.matrix_world)
        nulle = sum(1 for f in bm.faces if f.calc_area() < 1e-8)
        aperti = sum(1 for e in bm.edges if not e.is_manifold)
        esito[o.name] = {'facce': len(bm.faces), 'triangoli': sum(len(f.verts) - 2 for f in bm.faces), 'nulle': nulle, 'bordi aperti': aperti}
        for f in bm.faces:
            if f.calc_area() > 1e-6:
                vs = [v.co.copy() for v in f.verts]
                facce.append((o.name, f.normal.copy(), f.calc_center_median(), vs))
        bm.free()
    # facce quasi complanari e sovrapposte tra pezzi diversi (o nello stesso pezzo, con verso opposto)
    vicine = []
    for i in range(len(facce)):
        n1, no1, c1, v1 = facce[i]
        mn1 = Vector([min(v[k] for v in v1) for k in range(3)])
        mx1 = Vector([max(v[k] for v in v1) for k in range(3)])
        for j in range(i + 1, len(facce)):
            n2, no2, c2, v2 = facce[j]
            if abs(abs(no1.dot(no2)) - 1) > 1e-4:
                continue
            if abs((c2 - c1).dot(no1)) > 0.0003:
                continue
            mn2 = Vector([min(v[k] for v in v2) for k in range(3)])
            mx2 = Vector([max(v[k] for v in v2) for k in range(3)])
            if all(mn1[k] < mx2[k] - 1e-5 and mn2[k] < mx1[k] - 1e-5 for k in range(3) if abs(no1[k]) < 0.9):
                if n1 != n2 or no1.dot(no2) < 0:
                    vicine.append((n1, tuple(round(x, 3) for x in c1), n2, tuple(round(x, 3) for x in c2)))
    return esito, vicine


def costruisci(pezzi=None):
    M = mat()
    for nome in pezzi or PEZZI:
        PEZZI[nome](M)
    return controlla()


if __name__ == '__main__':
    print(costruisci())
