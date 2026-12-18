# Fisica del bowling in Blender (corpi rigidi, Bullet), per provare i tiri prima di scrivere il gioco.
# Si lancia nel Blender aperto su blender/sala-biliardo-bowling.blend dopo bowling_build.py:
#   exec(open(r"...\blender\bowling_fisica.py", encoding="utf-8").read())
#   prepara()                               # corpi rigidi su piste, canaline, sponde, fossa e birilli
#   tiro(pista=5, y=-0.30, mira=-0.065, v=8.0, giri=0, lato=0)   # anima il lancio della palla
#   esito = simula()                        # fa andare la simulazione e conta i birilli caduti
# I pezzi fermi hanno la forma CONVEX_HULL: la BOX di Blender sta sull'origine dell'oggetto, e qui i pezzi hanno
# l'origine nel centro del mondo (la palla ci passava attraverso).
# Valori (misure vere, docs/bowling.md, «Fisica»): palla 6,8 kg (15 libbre), birillo 1,53 kg; Bullet moltiplica
# attriti e rimbalzi dei due corpi che si toccano, quindi i numeri qui sotto sono scelti perché i prodotti diano:
#   palla-legno con l'olio 0,04 · palla-legno asciutto 0,20 · palla-birillo 0,12 · birillo-legno 0,40 ·
#   birillo-birillo 0,30 · rimbalzo palla-birillo 0,65 · birillo-birillo 0,56 · birillo-legno 0,40.
import math

import bpy
from mathutils import Euler, Matrix, Vector

SC = bpy.context.scene
FPS = 60
OLIO = 12.19  # metri d'olio dalla linea di fallo (40 piedi)
ATTR = {"palla": 0.2, "birillo": 0.6, "legno_olio": 0.2, "legno": 1.0, "legno_birilli": 0.667, "sponda": 0.5,
        "canalina": 0.4, "fossa": 0.9, "tenda": 1.0}
RIMB = {"palla": 0.81, "birillo": 0.75, "legno_olio": 0.5, "legno": 0.5, "legno_birilli": 0.53, "sponda": 0.8,
        "canalina": 0.3, "fossa": 0.1, "tenda": 0.05}
MASSA_PALLA, MASSA_BIRILLO = 6.8, 1.53
R_PALLA = 0.109


def _con(ob):
    return bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob], selected_editable_objects=[ob])


def _corpo(ob, tipo, forma, chi, massa=1.0):
    if ob.rigid_body is None:
        with _con(ob):
            bpy.ops.rigidbody.object_add(type=tipo)
    rb = ob.rigid_body
    rb.type = tipo
    rb.collision_shape = forma
    rb.friction = ATTR[chi]
    rb.restitution = RIMB[chi]
    rb.use_margin = True
    rb.collision_margin = 0.001 if forma != "MESH" else 0.0005
    if tipo == "ACTIVE":
        rb.mass = massa
    return rb


def _mondo():
    if SC.rigidbody_world is None:
        bpy.ops.rigidbody.world_add()
    w = SC.rigidbody_world
    w.enabled = True
    w.substeps_per_frame = 20  # 1200 passi al secondo: la palla a 8 m/s fa 7 mm per passo
    w.solver_iterations = 30
    w.use_split_impulse = True
    SC.render.fps = FPS
    SC.frame_start = 1
    SC.frame_end = 420
    w.point_cache.frame_start = 1
    w.point_cache.frame_end = 420
    return w


def _x_linea_fallo():
    lane = bpy.data.objects["Pista 1"]
    return min((lane.matrix_world @ Vector(c)).x for c in lane.bound_box)


def _spezza_piste():
    """Ogni pista in due corpi: legno con l'olio (primi 12,19 m) e legno asciutto con il mazzo dei birilli."""
    xf = _x_linea_fallo()
    for i in range(1, 9):
        p = bpy.data.objects.get(f"Pista {i}")
        if p is None:
            continue
        olio = bpy.data.objects.get(f"Pista {i} olio (fisica)")
        if olio is None:
            bb = [p.matrix_world @ Vector(c) for c in p.bound_box]
            x0, x1 = min(v.x for v in bb), max(v.x for v in bb)
            y0, y1 = min(v.y for v in bb), max(v.y for v in bb)
            for nome, a, b in ((f"Pista {i} olio (fisica)", x0, xf + OLIO), (f"Pista {i} asciutta (fisica)", xf + OLIO, x1)):
                me = bpy.data.meshes.new(nome)
                me.from_pydata([(a, y0, -0.10), (b, y0, -0.10), (b, y1, -0.10), (a, y1, -0.10),
                                (a, y0, 0.0), (b, y0, 0.0), (b, y1, 0.0), (a, y1, 0.0)], [],
                               [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
                ob = bpy.data.objects.new(nome, me)
                ob.display_type = "WIRE"
                ob.hide_render = True
                ob.visible_camera = False
                bpy.data.collections["Bowling piste"].objects.link(ob)
        _corpo(bpy.data.objects[f"Pista {i} olio (fisica)"], "PASSIVE", "CONVEX_HULL", "legno_olio")
        _corpo(bpy.data.objects[f"Pista {i} asciutta (fisica)"], "PASSIVE", "CONVEX_HULL", "legno_birilli")
        bpy.data.objects[f"Pista {i} olio (fisica)"].hide_set(True)
        bpy.data.objects[f"Pista {i} asciutta (fisica)"].hide_set(True)


def prepara():
    _mondo()
    _spezza_piste()
    for ob in bpy.data.collections["Bowling piste"].objects:
        n = ob.name
        if n.startswith("Canalina"):
            _corpo(ob, "PASSIVE", "MESH", "canalina")
        elif n.startswith(("Divisore", "Ritorno palle", "Bordo esterno")):
            _corpo(ob, "PASSIVE", "CONVEX_HULL", "sponda")
        elif n.startswith(("Sponda", "Sponda esterna")):
            _corpo(ob, "PASSIVE", "CONVEX_HULL", "sponda")
        elif n == "Fossa":
            _corpo(ob, "PASSIVE", "CONVEX_HULL", "fossa")
        elif n == "Tenda della fossa":
            _corpo(ob, "PASSIVE", "CONVEX_HULL", "tenda")
        elif n == "Macchine dei birilli":
            _corpo(ob, "PASSIVE", "CONVEX_HULL", "sponda")
        elif n == "Rincorsa":
            _corpo(ob, "PASSIVE", "CONVEX_HULL", "legno")
    lw = bpy.data.objects.get("Cornice muro LED")
    if lw:
        _corpo(lw, "PASSIVE", "CONVEX_HULL", "sponda")
    for ob in bpy.data.collections["Bowling birilli"].objects:
        rb = _corpo(ob, "ACTIVE", "CONVEX_HULL", "birillo", MASSA_BIRILLO)
        rb.linear_damping = 0.02
        rb.angular_damping = 0.05
        rb.use_deactivation = True
        rb.use_start_deactivated = True  # fermi finché qualcosa non li tocca
        rb.deactivate_linear_velocity = 0.02
        rb.deactivate_angular_velocity = 0.05
        ob["posto"] = list(ob.location)
    palla = bpy.data.objects.get("Palla in gioco")
    if palla is None:
        palla = bpy.data.objects.new("Palla in gioco", bpy.data.meshes["palla"])
        bpy.data.collections["Bowling caricatori e palle"].objects.link(palla)
        palla.material_slots[0].link = "OBJECT"
        palla.material_slots[0].material = bpy.data.materials["palla_blu"]
    rb = _corpo(palla, "ACTIVE", "SPHERE", "palla", MASSA_PALLA)
    rb.linear_damping = 0.0
    rb.angular_damping = 0.0
    rb.use_deactivation = False
    return palla


def tiro(pista=5, y=-0.30, mira=-0.065, v=8.0, giri=0.0, lato=0.0, fotogrammi_mano=4):
    """La palla lasciata subito dopo la linea di fallo, a y (dal centro della pista, + a sinistra) diretta verso
    mira (y al birillo di testa) a v m/s. giri: giri al secondo della palla; lato: quanto l'asse è girato
    (0 = rotola dritta; -0,5 = effetto di chi tira con la destra, la palla curva a sinistra verso +y;
    +0,5 = curva a destra). Provato: 5 giri/s e -0,5 curvano di circa 55 cm in 18 m."""
    lane = bpy.data.objects[f"Pista {pista}"]
    bb = [lane.matrix_world @ Vector(c) for c in lane.bound_box]
    yc = (min(v_.y for v_ in bb) + max(v_.y for v_ in bb)) / 2
    xf = _x_linea_fallo()
    testa = bpy.data.objects[f"Birillo {pista}-1"]["posto"][0]
    p0 = Vector((xf + 0.25, yc + y, R_PALLA + 0.0015))
    p1 = Vector((testa, yc + mira, R_PALLA))
    d = (p1 - p0)
    d.z = 0
    d.normalize()
    palla = bpy.data.objects["Palla in gioco"]
    palla.animation_data_clear()
    rb = palla.rigid_body
    # in mano (cinematica) per qualche fotogramma, poi libera: Bullet tiene la velocità dell'ultimo tratto
    dt = 1 / FPS
    # rotazione: rotolare in avanti (asse a sinistra del moto) mescolato con l'asse lungo il moto (effetto)
    sinistra = Vector((0, 0, 1)).cross(d)
    asse = (sinistra * math.cos(lato * math.pi / 2) + d * math.sin(lato * math.pi / 2)).normalized()
    w = giri * math.tau
    for f in range(1, fotogrammi_mano + 2):
        t = (f - 1) * dt
        palla.location = p0 + d * v * t
        palla.rotation_mode = "QUATERNION"
        palla.rotation_quaternion = Matrix.Rotation(w * t, 4, asse).to_quaternion()  # + attorno all'asse a sinistra = rotola in avanti
        palla.keyframe_insert("location", frame=f)
        palla.keyframe_insert("rotation_quaternion", frame=f)
        rb.kinematic = f <= fotogrammi_mano
        palla.keyframe_insert("rigid_body.kinematic", frame=f)
    for fc in palla.animation_data.action.fcurves if hasattr(palla.animation_data.action, "fcurves") else []:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
    return p0, d


def birilli_caduti(pista):
    giu = []
    for k in range(1, 11):
        b = bpy.data.objects[f"Birillo {pista}-{k}"]
        su = b.matrix_world.to_quaternion() @ Vector((0, 0, 1))
        inclinato = math.degrees(math.acos(max(-1, min(1, su.z))))
        # giù: inclinato più di 30° (appoggiato) o col baricentro basso (steso o nella fossa); in piedi è a 0,145
        if inclinato > 30 or b.matrix_world.translation.z < 0.10:
            giu.append(k)
    return giu


def simula(pista=5, fino=420, ogni=None):
    """Fa andare la simulazione dal fotogramma 1 e dice: birilli giù, velocità della palla, dove è passata."""
    w = SC.rigidbody_world
    w.point_cache.frame_end = fino
    SC.frame_set(1)
    bpy.ops.ptcache.free_bake_all()
    palla = bpy.data.objects["Palla in gioco"]
    traccia = []
    for f in range(1, fino + 1):
        SC.frame_set(f)
        p = palla.matrix_world.translation.copy()
        traccia.append((f, p))
    # velocità dopo il rilascio e all'arrivo al birillo di testa
    def vel(f):
        a, b = traccia[f - 2][1], traccia[f - 1][1]
        return (b - a).length * FPS
    testa_x = bpy.data.objects[f"Birillo {pista}-1"]["posto"][0]
    arrivo = next((f for f, p in traccia if p.x >= testa_x - 0.3), None)
    return {
        "giu": birilli_caduti(pista),
        "v_rilascio": round(vel(10), 2),
        "v_arrivo": round(vel(arrivo), 2) if arrivo else None,
        "secondi_ai_birilli": round(arrivo / FPS, 2) if arrivo else None,
        "y_ai_birilli": round(traccia[arrivo - 1][1].y, 3) if arrivo else None,
        "palla_fine": tuple(round(c, 2) for c in traccia[-1][1]),
    }


def rimetti_birilli():
    SC.frame_set(1)
