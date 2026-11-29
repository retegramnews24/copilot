# Esporta il Lunapark dal .blend aperto (blender/lunapark.blend) nei due GLB del gioco (docs/lunapark.md):
# - public/lunapark/models/lunapark.glb: tutto quello che si vede, Draco e texture WEBP;
# - public/lunapark/models/lunapark_lontano.glb: i pezzi pesanti alleggeriti al 22% (nome + "_lontano"), che il gioco
#   scambia oltre 45 m (main.js, a coppie per materiale).
# Si esporta al fotogramma 0 e senza animazioni (l'animazione del calcinculo resta nel .blend). Le catene a riposo
# del calcinculo, il banco e le foto delle macchinine, il percorso e le copie «_vecchio» non si esportano.
# Uso in Blender: exec(open(r"...\blender\esporta_lunapark.py").read())
import bpy
import os

RADICE = os.path.join(os.path.dirname(bpy.data.filepath), '..', 'public', 'lunapark', 'models')

VICINO = """autoscontri_anta_dx autoscontri_anta_sx autoscontri_auto_1 autoscontri_auto_2 autoscontri_auto_3
autoscontri_auto_4 autoscontri_auto_5 autoscontri_auto_6 autoscontri_auto_7 autoscontri_auto_8 autoscontri_gettoniera
autoscontri_ingresso autoscontri_lucine autoscontri_pista autoscontri_tetto bandiere_pali bandiere_teli cabina_01
cabina_02 cabina_03 cabina_04 cabina_05 cabina_06 cabina_07 cabina_08 cabina_09 cabina_10 cabina_11 cabina_12 cabina_13
cabina_14 cabina_15 cabina_16 calcinculo_anta_dx calcinculo_anta_sx calcinculo_base calcinculo_coda
calcinculo_gettoniera calcinculo_ingresso calcinculo_lucine calcinculo_ombrello calcinculo_palo
calcinculo_seggiolino_01 calcinculo_seggiolino_02 calcinculo_seggiolino_03 calcinculo_seggiolino_04
calcinculo_seggiolino_05 calcinculo_seggiolino_06 calcinculo_seggiolino_07 calcinculo_seggiolino_08
calcinculo_seggiolino_09 calcinculo_seggiolino_10 calcinculo_seggiolino_11 calcinculo_seggiolino_12
calcinculo_seggiolino_13 calcinculo_seggiolino_14 calcinculo_seggiolino_15 calcinculo_seggiolino_16
calcinculo_seggiolino_17 calcinculo_seggiolino_18 calcinculo_seggiolino_19 calcinculo_seggiolino_20
calcinculo_seggiolino_21 calcinculo_seggiolino_22 calcinculo_seggiolino_23 calcinculo_seggiolino_24 chiosco_crepes
chiosco_gelati chiosco_granite chiosco_zucchero citta_balconi citta_cancellata citta_colline citta_insegne citta_lampioni
citta_palazzi citta_palazzi_dietro citta_terreno gioco_lancio_anelli gioco_pesca_paperelle gioco_pugno_forte
gioco_tiro_a_segno ingresso_arco ingresso_giardini ingresso_lucine insegne_attrazioni ingresso_piazzale ingresso_scritta lungomare_arredo
lungomare_passeggiata lungomare_ringhiera mare mare_schiuma montagne_anta_dx montagne_anta_sx montagne_binario
montagne_gettoniera montagne_ingresso montagne_lucine montagne_piloni montagne_stazione montagne_vagone_1
montagne_vagone_2 prato_ciuffi recinti_giostre ruota_anta_dx ruota_anta_sx ruota_ferma
ruota_gettoniera ruota_ingresso ruota_lucine ruota_rotore spiaggia spiaggia_ombrelloni terreno vialetto viali_aiuole
viali_alberi viali_alberi_2 viali_cespugli viali_festoni viali_fontana viali_lampioni viali_panchine
viali_pavimento""".split()

LONTANO = """autoscontri_auto_1 autoscontri_auto_2 autoscontri_auto_3 autoscontri_auto_4 autoscontri_auto_5
autoscontri_auto_6 autoscontri_auto_7 autoscontri_auto_8 autoscontri_ingresso autoscontri_tetto cabina_01 cabina_02
cabina_03 cabina_04 cabina_05 cabina_06 cabina_07 cabina_08 cabina_09 cabina_10 cabina_11 cabina_12 cabina_13
cabina_14 cabina_15 cabina_16 calcinculo_base calcinculo_ingresso calcinculo_ombrello calcinculo_seggiolino_01
calcinculo_seggiolino_02 calcinculo_seggiolino_03 calcinculo_seggiolino_04 calcinculo_seggiolino_05
calcinculo_seggiolino_06 calcinculo_seggiolino_07 calcinculo_seggiolino_08 calcinculo_seggiolino_09
calcinculo_seggiolino_10 calcinculo_seggiolino_11 calcinculo_seggiolino_12 calcinculo_seggiolino_13
calcinculo_seggiolino_14 calcinculo_seggiolino_15 calcinculo_seggiolino_16 calcinculo_seggiolino_17
calcinculo_seggiolino_18 calcinculo_seggiolino_19 calcinculo_seggiolino_20 calcinculo_seggiolino_21
calcinculo_seggiolino_22 calcinculo_seggiolino_23 calcinculo_seggiolino_24 chiosco_crepes chiosco_gelati
chiosco_granite chiosco_zucchero citta_cancellata gioco_lancio_anelli gioco_pesca_paperelle
gioco_pugno_forte gioco_tiro_a_segno ingresso_arco ingresso_giardini montagne_binario montagne_ingresso montagne_piloni ruota_ingresso
ruota_rotore vialetto viali_lampioni viali_panchine recinti_giostre""".split()

OPZIONI = dict(export_format='GLB', use_selection=True, export_yup=True, export_animations=False,
               export_draco_mesh_compression_enable=True, export_image_format='WEBP', export_apply=True)


def nessuno():
    for o in bpy.context.view_layer.objects:
        o.select_set(False)


def scegli(o):
    o.hide_set(False)
    o.select_set(True)
    for c in o.children:
        if not c.name.startswith('calcinculo_catene'):
            scegli(c)


def esporta():
    scn = bpy.context.scene
    f0 = scn.frame_current
    scn.frame_set(0)
    try:
        nessuno()
        for n in VICINO:
            scegli(bpy.data.objects[n])
        bpy.ops.export_scene.gltf(filepath=os.path.join(RADICE, 'lunapark.glb'), **OPZIONI)
        # copie alleggerite, solo per l'esportazione
        coll = bpy.data.collections.new('tmp_lontano')
        scn.collection.children.link(coll)
        copie = []
        for n in LONTANO:
            o = bpy.data.objects[n]
            d = o.copy()
            d.data = o.data.copy()
            d.animation_data_clear()
            d.parent = None
            d.matrix_world = o.matrix_world.copy()
            d.name = n + '_lontano'
            coll.objects.link(d)
            for m in list(d.modifiers):
                d.modifiers.remove(m)
            d.modifiers.new('alleggerisci', 'DECIMATE').ratio = 0.22
            copie.append(d)
        nessuno()
        for d in copie:
            d.select_set(True)
        bpy.ops.export_scene.gltf(filepath=os.path.join(RADICE, 'lunapark_lontano.glb'), **OPZIONI)
        for d in copie:
            me = d.data
            bpy.data.objects.remove(d)
            bpy.data.meshes.remove(me)
        bpy.data.collections.remove(coll)
    finally:
        scn.frame_set(f0)


esporta()
