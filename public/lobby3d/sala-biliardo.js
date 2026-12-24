import { CLOTHS, Table3D } from '../biliardo/scene3d.js?v=e437a05d73';
import * as THREE from 'three';
import { neonText } from './textures.js?v=0545bdbd8d';
import { H } from './costanti.js?v=ad27530f7e';
import { creaLuciCalcolate } from './luci-calcolate.js?v=865c4c5040';
import * as E from '../biliardo/engine.js?v=d0a5b07be1';
import { buildCascoKart } from './casco-kart.js?v=c38f714b3a';
import { buildFreccette } from './sala-freccette.js?v=53e30c21a4';

export function buildBilliardRoom(kit) {
  const { app, box, contact, finishPiece, glow, groundTint, plane, point, scene, solid, spots, std } = kit;
  // ========== SALA BILIARDO (x 7…19): i tavoli veri del gioco ==========
  const pools = [];
  const addTable = (variant, cloth, x, z) => {
    const game = E.newGame(variant, [{ name: 'A' }, { name: 'B' }]);
    const T = E.tableOf(game);
    const holder = new THREE.Group();
    holder.position.set(x, 0.78, z);
    scene.add(holder);
    // il disegno del tavolo è quello di public/biliardo/scene3d.js, messo in questa stanza
    const view = {
      tableGroup: new THREE.Group(),
      ballGroup: new THREE.Group(),
      scene: holder,
      lamp: { scale: {} }
    };
    holder.add(view.tableGroup, view.ballGroup);
    Table3D.prototype.setTable.call(view, T, cloth);
    Table3D.prototype.setBalls.call(
      view,
      game.balls.map(b => ({ id: b.id, r: b.r, look: E.ballLook(game, b) }))
    );
    Table3D.prototype.syncBalls.call(view, game.balls, 0, new Map());
    if (game.pins) Table3D.prototype.setPins.call(view, game.pins);
    // bilie e birilli si muovono: niente luci calcolate (luci-calcolate.js)
    view.ballGroup.userData.luciNo = true;
    if (view.pinGroup) view.pinGroup.userData.luciNo = true;
    const hx = T.L + T.cush + T.rail,
      hz = T.W + T.cush + T.rail;
    solid(x - hx, x + hx, z - hz, z + hz);
    spots.push({
      x,
      z,
      hx,
      hz,
      pad: 0.85,
      label: 'Biliardo',
      key: 'biliardo',
      where: 'Sala biliardo',
      act: () => app.open('biliardo')
    });
    // lampada sopra il tavolo
    const lampW = hx * 1.6;
    box(lampW, 0.065, 0.095, std('#1d2a22', 0.35, 0.7), x, 2.25, z);
    for (const sx of [-1, 1])
      box(0.01, H - 2.25, 0.01, std('#b08d57', 0.3, 1), x + sx * lampW * 0.4, (H + 2.25) / 2, z);
    // un faretto per tavolo, più aperto (prima due: ogni luce in più pesa su tutto quello che si disegna)
    {
      const sp = new THREE.SpotLight('#fff2df', 14, 4.4, Math.PI / 2.9, 0.75, 1.3);
      sp.position.set(x, 2.15, z);
      sp.target.position.set(x, 0.78, z);
      scene.add(sp, sp.target);
    }
    const enamel = new THREE.MeshStandardMaterial({
      color: '#1b5647',
      metalness: 0.35,
      roughness: 0.32,
      side: THREE.DoubleSide
    });
    const shadeGeometry = new THREE.CylinderGeometry(0.13, 0.35, 0.23, 24, 1, true);
    const lipGeometry = new THREE.TorusGeometry(0.35, 0.014, 6, 32);
    const brass = std('#c19855', 0.32, 0.63);
    for (const offset of [-0.32, 0.32]) {
      const shade = new THREE.Mesh(shadeGeometry, enamel);
      shade.position.set(x + offset * lampW, 2.14, z);
      scene.add(shade);
      const lip = new THREE.Mesh(lipGeometry, brass);
      lip.rotation.x = Math.PI / 2;
      lip.position.set(shade.position.x, 2.025, z);
      scene.add(lip);
      plane(0.39, 0.25, glow('#fff1c9', 2), shade.position.x, 2.06, z, 0, Math.PI / 2);
    }
    groundTint(x, z, 2.9 * hx, 3.1 * hz, contact);
    pools.push(view);
  };
  addTable('otto', CLOTHS.verde.c, 13, -2.6);
  addTable('italiana', CLOTHS.blu.c, 13, 2.7);
  point('#ffd598', 10, 9, 2.6, -5.2, 10);
  point('#c4efdc', 9, 18, 2.6, 0, 10);
  point('#ffc992', 9, 9, 2.6, 5.2, 10);
  plane(
    3.2,
    0.8,
    new THREE.MeshBasicMaterial({
      map: neonText(
        'Biliardo',
        '#ffe1a5',
        1024,
        256,
        'bold 150px "Brush Script MT", "Segoe Script", cursive'
      ),
      transparent: true,
      depthWrite: false,
      color: new THREE.Color(2, 2, 2)
    }),
    13,
    2.6,
    -5.99
  );
  plane(
    0.7,
    0.7,
    new THREE.MeshBasicMaterial({
      map: neonText('8', '#ffd23f', 256, 256, 'bold 190px Arial, sans-serif'),
      transparent: true,
      depthWrite: false,
      color: new THREE.Color(2, 2, 2)
    }),
    14.05, // subito dopo «Biliardo»: a 15,8 ora ci sono il casco e l'insegna di Sbinno Kart (casco-kart.js)
    2.6,
    -5.99
  );
  // strisce LED, rastrelliera delle stecche, jukebox
  for (const [c, z] of [
    ['#ffc880', -5.96],
    ['#cca272', 5.96]
  ])
    box(11.8, 0.03, 0.03, glow(c, 3), 13, H - 0.12, z);
  box(0.03, 0.03, 11.8, glow('#eac481', 2), 18.96, H - 0.12, 0);
  const rack = new THREE.Group();
  box(0.05, 1.3, 1.3, std('#3b1608', 0.5), 0, 1.4, 0, rack);
  const cueM = std('#d8b77f', 0.4);
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 1.45, 8), cueM);
    c.position.set(-0.05, 0.98, -0.55 + i * 0.18);
    rack.add(c);
  }
  rack.position.set(18.95, 0, 0);
  scene.add(rack);
  // rastrelliera vera di Blender: noce, mensola a coppette, otto stecche con il manico scuro e l'anello d'ottone
  finishPiece('rastrelliera', 19.0, 0, 0, -Math.PI / 2, [rack]);
  // applique anche qui, ai lati della porta (pareti nord e sud)
  finishPiece('applique', 9.5, 2.05, -6.0, 0);
  finishPiece('applique', 9.5, 2.05, 6.0, Math.PI);
  // Quadri delle corse (richiesta del proprietario, 17 dicembre 2026): quattro sue foto nei posti che ha segnato lui
  // sullo schermo, attorno alla porta dell'atrio: una sulla parete sud e una sulla nord, subito dopo le applique, e
  // due ai lati della porta. Foto di 1,5 × 1 m (models/quadro-corse-N.jpg, 1280 × 854 punti), listello d'oro brunito
  // di 4 cm come il battisedia, centro a 2 m («abbassale un po'»); sotto ognuna la targhetta d'ottone col circuito.
  // Foto e targhetta si vedono sempre uguali, come i poster.
  {
    const FW = 1.5,
      FH = (FW * 854) / 1280,
      L = 0.04,
      Y = 2.0;
    const forma = new THREE.Shape();
    forma.moveTo(-FW / 2 - L, -FH / 2 - L);
    forma.lineTo(FW / 2 + L, -FH / 2 - L);
    forma.lineTo(FW / 2 + L, FH / 2 + L);
    forma.lineTo(-FW / 2 - L, FH / 2 + L);
    forma.closePath();
    const buco = new THREE.Path();
    buco.moveTo(-FW / 2, -FH / 2);
    buco.lineTo(-FW / 2, FH / 2);
    buco.lineTo(FW / 2, FH / 2);
    buco.lineTo(FW / 2, -FH / 2);
    buco.closePath();
    forma.holes.push(buco);
    // listello smussato, spesso 3,6 cm; la foto sta un centimetro dentro
    const listello = new THREE.ExtrudeGeometry(forma, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2
    });
    const oro = std('#8a6a3a', 0.35, 0.6);
    // la targhetta: ottone satinato col bordo, due viti e la scritta incisa, 40 × 9 cm; una per scritta
    const targhette = new Map();
    function targhettaDi(testo) {
      if (targhette.has(testo)) return targhette.get(testo);
      const tela = document.createElement('canvas');
      tela.width = 512;
      tela.height = 112;
      const g = tela.getContext('2d');
      const ottone = g.createLinearGradient(0, 0, 0, 112);
      ottone.addColorStop(0, '#e2c486');
      ottone.addColorStop(0.5, '#c9a45e');
      ottone.addColorStop(1, '#a37d3c');
      g.fillStyle = ottone;
      g.fillRect(0, 0, 512, 112);
      g.strokeStyle = '#5d4520';
      g.lineWidth = 6;
      g.strokeRect(3, 3, 506, 106);
      g.fillStyle = '#6b5026';
      for (const vx of [30, 482]) {
        g.beginPath();
        g.arc(vx, 56, 7, 0, 7);
        g.fill();
      }
      g.fillStyle = '#2a1c0c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'italic bold 66px Georgia, serif';
      g.fillText(testo, 256, 60);
      const scritta = new THREE.CanvasTexture(tela);
      scritta.colorSpace = THREE.SRGBColorSpace;
      scritta.anisotropy = 8;
      targhette.set(testo, new THREE.MeshBasicMaterial({ map: scritta }));
      return targhette.get(testo);
    }
    // foto, x, z, verso della parete e scritta: da sinistra a destra per chi guarda la porta dell'atrio da dentro la
    // sala. 19 dicembre 2026, il proprietario: la prima e la terza sono di Monza, e la seconda è la sua foto della
    // Ferrari hypercar da vicino (prima un gruppo di auto in curva)
    const posti = [
      [new URL('models/quadro-corse-1.jpg', import.meta.url).href, 10.6, 6.0, Math.PI, 'Monza ’26'],
      [new URL('models/quadro-corse-2.jpg', import.meta.url).href, 7.16, 3.35, Math.PI / 2, 'Imola ’26'],
      [new URL('models/quadro-corse-3.jpg', import.meta.url).href, 7.16, -3.35, Math.PI / 2, 'Monza ’26'],
      [new URL('models/quadro-corse-4.jpg', import.meta.url).href, 10.6, -6.0, 0, 'Imola ’26']
    ];
    for (const [url, x, z, verso, testo] of posti) {
      const targhetta = targhettaDi(testo);
      // quanto staccato dal muro, verso la stanza
      const fuori = d => [x + d * Math.sin(verso), z + d * Math.cos(verso)];
      const cornice = new THREE.Mesh(listello, oro);
      cornice.name = 'cornice_corse';
      const [cx, cz] = fuori(0.001);
      cornice.position.set(cx, Y, cz);
      cornice.rotation.y = verso;
      scene.add(cornice);
      const map = new THREE.TextureLoader().load(url);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8; // viste di sbieco camminando lungo la parete
      const [fx, fz] = fuori(0.012);
      plane(FW, FH, new THREE.MeshBasicMaterial({ map }), fx, Y, fz, verso).name = 'quadro_corse';
      const [tx, tz] = fuori(0.004);
      plane(0.4, 0.0875, targhetta, tx, Y - FH / 2 - L - 0.08, tz, verso).name = 'targhetta_corse';
    }
  }
  const jb = new THREE.Group();
  box(0.9, 1.4, 0.55, std('#3a0d22', 0.4, 0.3), 0, 0.7, 0, jb);
  ['#ff2bd6', '#ffd23f', '#22d3ee'].forEach((c, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.4 - i * 0.06, 0.014, 8, 32, Math.PI), glow(c, 3));
    t.position.set(0, 1.4, 0.28);
    jb.add(t);
  });
  jb.position.set(17.9, 0, -5.55);
  scene.add(jb);
  solid(17.4, 18.4, -6, -5.2);
  // l'angolo delle freccette sul muro sud (sala-freccette.js; il gioco è freccette.js)
  buildFreccette({ scene, solid });
  // di fronte: il casco e l'insegna di Sbinno Kart (casco-kart.js)
  buildCascoKart({ app, plane, scene, solid, spots });
  // luci calcolate in Blender con Media e Alta (luci-calcolate.js); con la Bassa la sala resta com'era
  creaLuciCalcolate(scene, 'biliardo');
}
