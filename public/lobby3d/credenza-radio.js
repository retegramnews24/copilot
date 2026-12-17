// Il mobile della radio nell'atrio (credenza di noce) con la radio sopra e il punto «Radio del bancone».
// Prima in lobby3d.js: staccato il 17 dicembre 2026 con scripts/stacca-pezzo.mjs, perché lobby3d.js aveva passato il
// suo tetto di 65 KB (tests/file-sizes.test.mjs, docs/pulizia-codice.md).
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import * as THREE from 'three';

export function buildRadioCounter(kit) {
  const { app, box, brassTrim, scene, solid, spots, walnut } = kit;
  // mobile della radio sulla parete della sala tavoli (spostato dal proprietario il 9 dicembre 2026, sala-giochi.blend)
  const counterX=2.576,counterZ=-5.443;
  // il mobile della radio: credenza di noce anni '60 con ante a doghe, gambe affusolate e filo d'ottone
  // (blender/credenza_radio.blend → models/credenza_radio.glb, stile «Circolo»); finché non arriva, la scatola di prima
  const counterStandIn=[box(2.15,.9,1.14,walnut,counterX,.45,counterZ),box(2.29,.09,1.25,brassTrim,counterX,.94,counterZ)];
  nuovoCaricatore().load(new URL('models/credenza_radio.glb',import.meta.url).href,gltf=>{
    const credenza=gltf.scene;credenza.position.set(counterX,0,counterZ);credenza.rotation.y=0; // ante verso la stanza
    credenza.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
    scene.add(credenza);for(const o of counterStandIn)scene.remove(o);
  });
  solid(counterX-1.15,counterX+1.15,counterZ-.63,counterZ+.63);
  // la radio sul mobile, girata di 9 gradi, dove l'ha messa il proprietario; la macchinetta dei gettoni a sinistra
  const receiver=new THREE.Group();receiver.name='radio_bancone';receiver.position.set(3.062,1.00,-5.405);receiver.rotation.y=-.157;scene.add(receiver);
  // radio vintage fatta in Blender (blender/radio.blend → models/radio.glb): cupola in legno, griglia in stoffa,
  // quadrante illuminato, manopole godronate e antenna; finché non arriva, una sagoma semplice
  const radioStandIn=box(.89,.44,.25,walnut,0,.22,0,receiver);
  nuovoCaricatore().load(new URL('models/radio.glb',import.meta.url).href,gltf=>{
    gltf.scene.traverse(o=>{if(o.isMesh&&o.material.name==='rd_dial'){o.material.emissive=new THREE.Color('#ffa040');o.material.emissiveIntensity=1.4;o.material.toneMapped=false}});
    receiver.remove(radioStandIn);receiver.add(gltf.scene);
  });
  spots.push({x:3.062,z:counterZ+.64,hx:.5,hz:.05,pad:.88,label:'Radio del bancone',radio:true,act:()=>app.tune?.()});
}
