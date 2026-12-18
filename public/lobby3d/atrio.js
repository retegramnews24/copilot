import * as THREE from 'three';
import { parquet, tiles, neonGrid, canvasTex, blackboard, gamesPoster } from './textures.js?v=0545bdbd8d';
import { H } from './costanti.js?v=ad27530f7e';
import { buildPannello } from './pannello-led.js?v=4870421f9d';
import { scrittaVersione } from '../page-version.js?v=c4ea7ab270';
import { ARCO, MURO_BOWLING } from './bowling-misure.js?v=7b46a3a3d0';

export function buildAtrium(kit) {
  const {
    app,
    box,
    doorWall,
    finishPiece,
    glow,
    plane,
    point,
    rbox,
    room,
    scene,
    spots,
    std,
    wallZ,
    wallZ2
  } = kit;

  // ========== ATRIO (x -7…7) ==========
  // colori dello stile «Circolo»: atrio crema, biliardo rosso pompeiano, giochi blu notte (la boiserie è in trimWall)
  const atriumWall = new THREE.MeshStandardMaterial({ color: '#e6d7bc', roughness: 0.9 });
  const billiardWall = new THREE.MeshStandardMaterial({ color: '#6e2a26', roughness: 0.85 });
  const arcadeWall = new THREE.MeshStandardMaterial({ color: '#141634', roughness: 0.85 });
  room(-7, 7, parquet(), [3.5, 3], atriumWall, '#efe6d6');
  room(7, 19, tiles(158, 19, 21), [3, 3], billiardWall, '#0b070d');
  room(-19, -7, neonGrid(), [3, 3], arcadeWall, '#07050c');
  // muro di fondo del biliardo, con la porta ad arco della sala bowling (il pezzo sopra l'arco: sala-bowling.js)
  // due mezzi muri: verso il biliardo col suo rosso e le sue luci calcolate, verso il bowling col rosso di quella sala
  const bowlingWall = new THREE.MeshStandardMaterial({ color: MURO_BOWLING, roughness: 0.85 });
  wallZ2(-6.3, ARCO.z - ARCO.mezza, ARCO.x, billiardWall, bowlingWall);
  wallZ2(ARCO.z + ARCO.mezza, 6.3, ARCO.x, billiardWall, bowlingWall);
  wallZ(-6.3, 6.3, -19.15, arcadeWall);
  doorWall(7, atriumWall, billiardWall);
  doorWall(-7, arcadeWall, atriumWall);
  point('#ffe0b3', 7, -3.5, 2.85, 0, 12);
  point('#ffe1ba', 7, 3.5, 2.85, 0, 12);
  // luce di riempimento senza lampada: fuori dal calcolo di Blender (sale-luci.mjs), dove lasciava sul soffitto sopra la
  // porta della sala tavoli una chiazza chiara che non veniva da nessuna lampada (17 dicembre 2026, il proprietario:
  // «toglilo il riflesso che non corrisponde ad una luce presente e reale»). Resta per la grafica Bassa e i pezzi mobili.
  point('#ffd39b', 4, 0, 2.85, -4, 9).userData.fuoriCalcolo = true;
  // applique d'ottone a tulipano di Blender (finishPiece), mai sopra quadri o lavagna: a nord tra la cassa e la
  // lavagna e a destra del cartellone, a sud a destra dei divani, e sulla parete della sala giochi (al posto di quella
  // che cadeva sul quadro sopra il divano, oggi il pannello a tessere)
  for (const [x, z, angle] of [
    [-5.6, -6.0, 0],
    [2.667, -6.0, 0], // sopra il mobile della radio (9 dicembre 2026, prima x 4,9, ora c'è il cartellone)
    [4.9, 6.0, Math.PI],
    [-6.84, 3.3, Math.PI / 2]
  ])
    finishPiece('applique', x, 2.05, z, angle);
  const shadeMap = canvasTex(128, 128, g => {
    const shade = g.createRadialGradient(64, 64, 7, 64, 64, 62);
    shade.addColorStop(0, 'rgba(255,255,255,.85)');
    shade.addColorStop(0.58, 'rgba(255,255,255,.38)');
    shade.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 128, 128);
  });
  const contact = new THREE.MeshBasicMaterial({
    map: shadeMap,
    color: 0x211b18,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  });
  const groundTint = (x, z, w, d, material) => plane(w, d, material, x, 0.003, z, 0, -Math.PI / 2);
  for (const x of [-3.6, 3.285]) groundTint(x, 5.22, 3.15, 1.75, contact);
  // sopra il divano: il pannello a tessere che si muovono (pannello-led.js; prima c'era il panorama di montagne)
  buildPannello({ app, scene });
  // lampadari
  for (const x of [-3.5, 3.5]) {
    box(0.02, 0.5, 0.02, std('#222', 0.4, 0.8), x, H - 0.25, 0);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.42, 0.32, 24, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#f3e3c6',
        roughness: 0.8,
        side: THREE.DoubleSide,
        emissive: '#ffcf8a',
        emissiveIntensity: 0.5
      })
    );
    shade.position.set(x, H - 0.62, 0);
    scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), glow('#fff2d0', 3));
    bulb.position.set(x, H - 0.68, 0);
    scene.add(bulb);
  }
  // lavagna = Settings
  const bbX = -3.6;
  // sopra la lavagna: logo tondo di Binottoland e la scritta "Binottoland Playground" (la porta centrale resta libera)
  {
    // lo SVG non ha misure fisse: si disegna su una tela quadrata, ritagliato tondo
    const logo = canvasTex(512, 512, g => {
      g.fillStyle = '#f4ead8';
      g.fillRect(0, 0, 512, 512);
    });
    const logoImg = new Image();
    logoImg.onload = () => {
      const g = logo.image.getContext('2d');
      g.save();
      g.beginPath();
      g.arc(256, 256, 256, 0, 7);
      g.clip();
      g.drawImage(logoImg, 0, 0, 512, 512);
      g.restore();
      logo.needsUpdate = true;
    };
    logoImg.src = new URL('../binottoland-avatar.svg', import.meta.url).href;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.25, 48),
      new THREE.MeshBasicMaterial({ map: logo, toneMapped: false })
    );
    disc.position.set(bbX - 1.08, 2.93, -5.965);
    scene.add(disc);
    const rimLogo = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.275, 48), std('#ba935e', 0.36, 0.6));
    rimLogo.position.set(bbX - 1.08, 2.93, -5.966);
    scene.add(rimLogo);
    plane(
      2.05,
      0.5,
      new THREE.MeshBasicMaterial({
        map: canvasTex(1024, 250, (g, w) => {
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillStyle = '#2b2140';
          g.font = 'bold 132px "Arial Black", Arial, sans-serif';
          g.fillText('BINOTTOLAND', 8, 90, w - 16);
          g.fillStyle = '#c07a2c';
          g.font = 'bold 66px Arial, sans-serif';
          g.fillText('P L A Y G R O U N D', 12, 200, w - 24);
          // dopo «Playground», più piccolo, il numero di versione (15 dicembre 2026, il proprietario); preso da quello
          // della pagina (#app-version, page-version.js): nelle pagine di prova senza l'app non c'è
          const versione = scrittaVersione(); // «v1.1.19», o «v1.1.19 dev» su staging
          if (versione) {
            const dopo = Math.min(g.measureText('P L A Y G R O U N D').width, w - 24) + 12 + 26;
            g.fillStyle = '#8a6a4a';
            g.font = 'bold 40px Arial, sans-serif';
            g.fillText(versione, dopo, 206, Math.max(60, w - dopo - 8));
          }
        }),
        transparent: true
      }),
      bbX + 0.27,
      2.93,
      -5.975
    );
  }
  rbox(2.7, 1.75, 0.08, 0.03, std('#5a3a22', 0.55), bbX, 1.55, -5.95);
  plane(2.5, 1.56, new THREE.MeshStandardMaterial({ map: blackboard(), roughness: 0.95 }), bbX, 1.55, -5.9);
  rbox(2.6, 0.05, 0.12, 0.015, std('#5a3a22', 0.55), bbX, 0.68, -5.86);
  for (let i = 0; i < 3; i++)
    box(
      0.07,
      0.016,
      0.016,
      std(['#f5f5f0', '#f7d36b', '#9ad0f5'][i], 0.9),
      bbX - 0.9 + i * 0.12,
      0.712,
      -5.86
    );
  spots.push({
    x: bbX,
    z: -5.6,
    hx: 1.35,
    hz: 0.3,
    pad: 1.1,
    label: 'Impostazioni',
    where: 'Lobby',
    act: () => app.openSettings()
  });
  // cartellone = Giochi (spostato dal proprietario il 9 dicembre 2026: prima x 3,4, ora c'è il mobile della radio)
  const gpX = 4.837;
  rbox(1.5, 2.05, 0.06, 0.025, std('#3b2416', 0.5), gpX, 1.45, -5.96);
  plane(1.36, 1.92, new THREE.MeshStandardMaterial({ map: gamesPoster(), roughness: 0.7 }), gpX, 1.45, -5.92);
  return { contact, gpX, groundTint, shadeMap };
}
