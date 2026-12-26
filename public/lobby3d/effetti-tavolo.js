// Effetti dei giochi al tavolo (air hockey e calcio balilla): scia, cerchi dei colpi e coriandoli del gol sul tavolo,
// punteggio grande e scritta «GOL!» sullo schermo di chi gioca, vibrazione, sensibilità. I pezzi 3D nascono al primo
// colpo: finché nessuno gioca il tavolo non costa niente in più. Niente luci nuove (rifarebbero i programmi grafici).
import * as THREE from 'three';
import { telegramHaptic } from '../haptic.js?v=c280753040';

const SCIA = 16, // punti della scia
  DURA = 0.17, // s
  CERCHI = 6,
  PEZZI = 90;
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// gruppo: il tavolo (y in su); y: altezza del campo; largo: mezza larghezza della scia
export function creaEffetti(gruppo, { y, largo, colore = '#ffffff' }) {
  let pronti = null,
    tempo = 0;
  const punti = [];
  const piatto = opacity =>
    new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  function prepara() {
    if (pronti) return pronti;
    const radice = new THREE.Group();
    radice.name = 'effetti_tavolo';
    radice.userData.nonUnire = true;
    // scia: un nastro che si stringe e svanisce
    const forma = new THREE.BufferGeometry();
    forma.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SCIA * 6), 3));
    const tinte = new Float32Array(SCIA * 8),
      c = new THREE.Color(colore),
      indici = [];
    for (let i = 0; i < SCIA; i++) {
      for (const j of [0, 1]) tinte.set([c.r, c.g, c.b, 0.55 * (1 - i / (SCIA - 1)) ** 1.5], (i * 2 + j) * 4);
      if (i) indici.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    forma.setAttribute('color', new THREE.BufferAttribute(tinte, 4));
    forma.setIndex(indici);
    const mScia = piatto(1);
    mScia.vertexColors = true;
    const scia = new THREE.Mesh(forma, mScia);
    // cerchi dei colpi
    const anello = new THREE.RingGeometry(0.72, 1, 36).rotateX(-Math.PI / 2);
    const cerchi = Array.from({ length: CERCHI }, () => ({ o: new THREE.Mesh(anello, piatto(0)), t: 9, r: 0.05 }));
    // coriandoli
    const mCor = piatto(1);
    const cor = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.016, 0.01), mCor, PEZZI);
    cor.setColorAt(0, c);
    const dati = Array.from({ length: PEZZI }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: 0, g: 0 }));
    for (const o of [scia, ...cerchi.map(k => k.o), cor]) {
      o.frustumCulled = false;
      o.visible = false;
      radice.add(o);
    }
    gruppo.add(radice);
    return (pronti = { scia, cerchi, cor, dati, tCor: 9 });
  }
  const q = new THREE.Object3D(),
    tinta = new THREE.Color();
  return {
    // dove sta adesso il disco o la pallina (coordinate del tavolo); null: niente scia
    segui(x, z) {
      if (x == null) return void (punti.length = 0);
      const u = punti[0];
      if (u && Math.hypot(x - u.x, z - u.z) > 0.6) punti.length = 0; // rimesso in gioco: non è un tiro
      punti.unshift({ x, z, t: tempo });
      if (punti.length > 40) punti.pop();
    },
    colpo(x, z, forza = 0.5, col = colore) {
      const { cerchi } = prepara(),
        k = cerchi.reduce((a, b) => (b.t > a.t ? b : a));
      k.t = 0;
      k.r = 0.03 + 0.07 * forza;
      k.forza = 0.35 + 0.6 * forza;
      k.o.material.color.set(col);
      k.o.position.set(x, y + 0.003, z);
    },
    gol(x, z, col) {
      if (calmo()) return;
      const p = prepara();
      p.tCor = 0;
      p.dati.forEach((d, i) => {
        d.p.set(x, y + 0.03, z);
        const a = Math.random() * Math.PI * 2,
          f = 0.25 + Math.random() * 0.8;
        d.v.set(Math.cos(a) * f - Math.sign(x) * 0.45, 1.1 + Math.random() * 1.5, Math.sin(a) * f);
        d.a = Math.random() * 6;
        d.g = (Math.random() - 0.5) * 22;
        p.cor.setColorAt(i, tinta.set(i % 3 ? col : i % 2 ? '#ffffff' : '#ffd257'));
      });
      p.cor.instanceColor.needsUpdate = true;
    },
    update(dt) {
      tempo += dt;
      while (punti.length && tempo - punti.at(-1).t > DURA) punti.pop();
      const lunga = punti.length > 2 && Math.hypot(punti[0].x - punti.at(-1).x, punti[0].z - punti.at(-1).z);
      const veloce = lunga > 0.12; // si vede solo nei tiri
      if (!pronti && !veloce) return;
      const p = prepara();
      p.scia.visible = !!veloce;
      if (veloce) {
        const pos = p.scia.geometry.attributes.position;
        for (let i = 0; i < SCIA; i++) {
          const f = (i / (SCIA - 1)) * (punti.length - 1),
            j = Math.min(punti.length - 2, Math.floor(f)),
            a = punti[j],
            b = punti[j + 1],
            u = f - j;
          const dx = a.x - b.x,
            dz = a.z - b.z,
            l = Math.hypot(dx, dz) || 1,
            w = largo * (1 - (0.75 * i) / (SCIA - 1)),
            x = a.x + (b.x - a.x) * u,
            z = a.z + (b.z - a.z) * u;
          pos.setXYZ(i * 2, x - (dz / l) * w, y + 0.002, z + (dx / l) * w);
          pos.setXYZ(i * 2 + 1, x + (dz / l) * w, y + 0.002, z - (dx / l) * w);
        }
        pos.needsUpdate = true;
      }
      for (const k of p.cerchi) {
        k.t += dt;
        const u = k.t / 0.28;
        k.o.visible = u < 1;
        if (u >= 1) continue;
        k.o.scale.setScalar(k.r * (0.5 + u * 1.3));
        k.o.material.opacity = k.forza * (1 - u) ** 1.5;
      }
      p.tCor += dt;
      p.cor.visible = p.tCor < 1.5;
      if (p.cor.visible) {
        p.dati.forEach((d, i) => {
          d.v.y -= 4.2 * dt;
          d.v.multiplyScalar(1 - 1.1 * dt);
          d.p.addScaledVector(d.v, dt);
          d.a += d.g * dt;
          q.position.copy(d.p);
          q.rotation.set(d.a, d.a * 0.7, d.a * 0.3);
          q.scale.setScalar(Math.min(1, (1.5 - p.tCor) * 3));
          q.updateMatrix();
          p.cor.setMatrixAt(i, q.matrix);
        });
        p.cor.instanceMatrix.needsUpdate = true;
      }
    }
  };
}

// ---------- sullo schermo di chi gioca ----------
const STILE = `
.tav-punti{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--ui-safe-top,0px) + 58px);z-index:4;pointer-events:none;text-align:center;color:#fff;font:600 13px/1.35 system-ui,sans-serif;max-width:92vw}
.tav-punti[hidden]{display:none}
.tav-riga{display:inline-flex;align-items:stretch;border-radius:12px;overflow:hidden;background:rgba(10,8,16,.82);border:1px solid rgba(255,255,255,.22);box-shadow:0 4px 18px rgba(0,0,0,.45)}
.tav-nome{display:flex;align-items:center;justify-content:center;min-width:92px;padding:0 14px;font-weight:700;font-size:14px;letter-spacing:.04em;text-transform:uppercase}
.tav-riga b{min-width:44px;padding:3px 8px;font-size:30px;line-height:1.1;font-variant-numeric:tabular-nums;background:rgba(0,0,0,.45)}
.tav-riga b+b{border-left:1px solid rgba(255,255,255,.18)}
.tav-sotto{margin:5px auto 0;width:fit-content;max-width:100%;padding:3px 10px;border-radius:9px;background:rgba(10,8,16,.66);white-space:pre-line}
.tav-sotto:empty{display:none}
.tav-grande{position:absolute;left:0;right:0;top:34%;z-index:4;pointer-events:none;text-align:center;font:900 clamp(56px,11vw,150px)/1 system-ui,sans-serif;letter-spacing:.02em;color:#fff;-webkit-text-stroke:2px rgba(0,0,0,.35);opacity:0}
.tav-grande small{display:block;margin-top:8px;font:700 clamp(16px,2vw,26px)/1.2 system-ui,sans-serif;letter-spacing:0;-webkit-text-stroke:0;text-shadow:0 2px 8px #000}
.l3d-touch .tav-punti{top:calc(var(--ui-safe-top,0px) + 8px)}
.l3d-touch:has(.tav-punti:not([hidden])) .l3d-top{visibility:hidden}
.tav-sens{display:grid;grid-template-columns:44px 1fr 44px;gap:8px;align-items:center;text-align:center;font:600 14px system-ui,sans-serif}
`;
function stile() {
  if (document.getElementById('tav-stile')) return;
  const s = document.createElement('style');
  s.id = 'tav-stile';
  s.textContent = STILE;
  document.head.append(s);
}
export const TINTE = ['#ff4b3e', '#3b8bff'];

export function creaTabellone(el) {
  stile();
  const box = document.createElement('div');
  box.className = 'tav-punti';
  box.hidden = true;
  box.setAttribute('role', 'status');
  const riga = document.createElement('div');
  riga.className = 'tav-riga';
  const nomi = TINTE.map(c => {
    const s = document.createElement('span');
    s.className = 'tav-nome';
    s.style.background = `linear-gradient(180deg,${c},color-mix(in srgb,${c} 68%,#000))`;
    return s;
  });
  const punti = [0, 1].map(() => document.createElement('b'));
  const sotto = document.createElement('div');
  sotto.className = 'tav-sotto';
  riga.append(nomi[0], punti[0], punti[1], nomi[1]);
  box.append(riga, sotto);
  const grande = document.createElement('div');
  grande.className = 'tav-grande';
  grande.setAttribute('aria-hidden', 'true');
  el.append(box, grande);
  return {
    mostra(si) {
      box.hidden = !si;
      if (!si) grande.getAnimations?.().forEach(a => a.cancel());
    },
    scrivi(nome, score, testo) {
      [0, 1].forEach(i => {
        if (nomi[i].textContent !== nome[i]) nomi[i].textContent = nome[i];
        const t = String(score[i]);
        if (punti[i].textContent === t) return;
        if (punti[i].textContent && !calmo())
          punti[i].animate?.([{ transform: 'scale(1.5)', color: '#ffd257' }, { transform: 'none', color: '#fff' }], 500);
        punti[i].textContent = t;
      });
      if (sotto.textContent !== testo) sotto.textContent = testo;
    },
    grida(testo, sottotesto, colore, ms = 1300) {
      grande.textContent = testo;
      if (sottotesto) grande.append(Object.assign(document.createElement('small'), { textContent: sottotesto }));
      grande.style.textShadow = `0 0 34px ${colore},0 6px 18px rgba(0,0,0,.6)`;
      grande.getAnimations?.().forEach(a => a.cancel());
      const da = calmo() ? 'none' : 'scale(.55)';
      grande.animate?.(
        [
          { opacity: 0, transform: da },
          { opacity: 1, transform: calmo() ? 'none' : 'scale(1.08)', offset: 0.14 },
          { opacity: 1, transform: 'none', offset: 0.24 },
          { opacity: 1, transform: 'none', offset: 0.78 },
          { opacity: 0, transform: 'none' }
        ],
        ms
      );
    }
  };
}

// vibrazione del telefono, non più di una ogni 80 ms
let ultima = 0;
export function vibra(tipo, stile) {
  const ora = performance.now();
  if (tipo === 'impact' && ora - ultima < 80) return;
  ultima = ora;
  telegramHaptic(window.Telegram?.WebApp, tipo, stile);
}

// Sensibilità (richiesta del proprietario, 26 dicembre 2026): il tondo «🎚» in basso a destra apre un foglietto con − e +
// per ogni voce; dalla tastiera pensano i giochi (passo). Restano salvate su questo dispositivo.
// voci: [{ id, nome, chiave }]. Restituisce { valore(id), passo(id, d), mostra(sì/no), righe() }
export function creaSensibilita(el, { voci, min = 0.3, max = 3, avviso = () => {} }) {
  stile();
  const valori = {},
    scritte = {};
  for (const v of voci) {
    valori[v.id] = 1;
    scritte[v.id] = [];
    try {
      valori[v.id] = Math.max(min, Math.min(max, Number(localStorage.getItem(v.chiave)) || 1));
    } catch {}
  }
  const bottone = document.createElement('button');
  bottone.type = 'button';
  bottone.className = 'tondo';
  bottone.textContent = '🎚';
  bottone.dataset.zona = 'sistema';
  bottone.setAttribute('aria-label', 'Sensibilità');
  bottone.hidden = true;
  const foglio = document.createElement('div');
  foglio.className = 'l3d-foglio';
  foglio.hidden = true;
  const scrivi = () => {
    for (const v of voci) for (const s of scritte[v.id]) s.textContent = v.nome + ' ' + Math.round(valori[v.id] * 100) + '%';
  };
  function passo(id, d) {
    const v = voci.find(x => x.id === id);
    valori[id] = Math.round(Math.max(min, Math.min(max, valori[id] + d)) * 10) / 10;
    try {
      localStorage.setItem(v.chiave, String(valori[id]));
    } catch {}
    scrivi();
    if (foglio.hidden) avviso(v.nome + ' ' + Math.round(valori[id] * 100) + '%');
  }
  function righe() {
    const griglia = document.createElement('div');
    griglia.className = 'tav-sens';
    for (const v of voci) {
      const tasto = (t, come, d) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t });
        b.setAttribute('aria-label', v.nome + ': ' + come);
        b.onclick = () => passo(v.id, d);
        return b;
      };
      const testo = document.createElement('span');
      testo.setAttribute('role', 'status');
      scritte[v.id].push(testo);
      griglia.append(tasto('−', 'meno', -0.1), testo, tasto('+', 'più', 0.1));
    }
    scrivi();
    return griglia;
  }
  foglio.append(righe());
  const apri = si => {
    foglio.hidden = !si;
    bottone.setAttribute('aria-expanded', String(si));
  };
  foglio.apriCon = bottone;
  foglio.chiudi = () => apri(false);
  bottone.onclick = () => apri(foglio.hidden);
  el.append(bottone, foglio);
  return {
    valore: id => valori[id],
    passo,
    righe,
    mostra(si) {
      bottone.hidden = !si;
      if (!si) apri(false);
    }
  };
}
