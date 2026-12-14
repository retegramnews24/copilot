// Pannello delle luci (13 dicembre 2026, il proprietario: «un tasto che mi porta a un'interfaccia coi controlli luce di
// quella sala, cursori da 0 a 100 che si muovono anche di 1 alla volta, tutte le cose che brillano»). Solo per
// l'amministratore (anche sull'app vera dalla sera del 13 dicembre 2026) e per le pagine di prova dell'anteprima: serve
// a fare le prove delle luci, poi i valori scelti si incollano in luci-base.js («Copia i valori») e valgono per tutti,
// con la grafica Media e Alta. Un tondo «💡» a destra apre il foglio della sala dove sei (o di un'altra).
// Per ogni sala:
// - luce calcolata (le sale fatte in Blender, luci-calcolate.js): faretti, luci della sala, LED e lumini, schermo;
// - sala poker: lampadario e applique (uguali per tutti, come prima nel tablet) e le luci della città;
// - luci del gioco (three.js) della sala, raggruppate per tipo, colore e forza;
// - cose che brillano (materiali che fanno luce da soli: colore pieno o «emissive»);
// - immagini piatte (quadri e schermi disegnati senza luce: si vedono accesi anche al buio).
// Ogni cursore va da 0 a 100: 50 è com'è nel codice, 0 spento, 100 quattro volte (la forza va col quadrato, così i
// passi piccoli contano di più vicino allo spento). I valori base del club stanno in luci-base.js e si applicano a
// tutti; quello che l'amministratore cambia resta sul suo telefono (localStorage) finché non lo rimette al valore
// base; «Copia i valori» dà il tutto (base più cambiamenti) in un testo da incollare in luci-base.js.
import * as THREE from 'three';
import { regoleSale } from './luci-calcolate.js?v=c84c6c7fd3';
import { LUCI_BASE } from './luci-base.js?v=d72f2cca53';

const CHIAVE = 'binottoland-pannello-luci';
const CALCOLATE = {
  Lobby: 'atrio',
  'Sala biliardo': 'biliardo',
  'Sala tavoli': 'tavoli',
  'Sala cinema': 'cinema',
  'Sala giochi': 'giochi'
};
const GRUPPI = [
  'Faretti dei tavoli',
  'Luci della sala',
  'Strisce LED, lumini e cose che brillano',
  'Luce dello schermo'
];
const STANZE = ['Lobby', 'Sala giochi', 'Sala biliardo', 'Sala tavoli', 'Sala cinema', 'Sala poker'];
const forza = v => (v / 50) ** 2;

export function creaPannelloLuci({ el, scene, roomOf, pos, salaPoker, isAdmin, sempreAccese, grafica }) {
  const consentito = () => location.pathname.includes('/_prova') || isAdmin();
  // i valori base (luci-base.js) valgono con Media e Alta: con la Bassa la Lobby resta quella di prima
  const base = () => (grafica?.() === 'Bassa' ? {} : LUCI_BASE);
  let valori = {};
  try {
    valori = JSON.parse(localStorage.getItem(CHIAVE) || '{}');
  } catch {}
  const salva = () => localStorage.setItem(CHIAVE, JSON.stringify(valori));
  // il valore che vale adesso per una chiave: quello di questo telefono, se no quello base, se no 50
  const val = k => valori[k] ?? base()[k] ?? 50;

  // ---- cosa c'è in ogni sala: luci e materiali che brillano, raggruppati sotto una chiave che resta uguale ----
  const voci = new Map(); // chiave -> { stanza, tipo, nome, colore, bersagli: Set }
  const tracce = new WeakMap(); // luce o materiale -> { base, scritto } per riapplicare la forza
  const centro = new THREE.Vector3(),
    scatola = new THREE.Box3();
  const hex = c => '#' + c.getHexString();
  const mobile = o => {
    for (let p = o; p; p = p.parent) if (p.userData.mobile || p.userData.pannelloNo) return true;
    return false;
  };
  function voce(chiave, dati) {
    if (!voci.has(chiave)) voci.set(chiave, { ...dati, bersagli: new Set() });
    return voci.get(chiave);
  }
  function nomeDi(o, m) {
    if (m?.name) return m.name;
    for (let p = o; p; p = p.parent) if (p.name) return p.name;
    return '';
  }
  function cerca() {
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (mobile(o)) return;
      if (o.isLight && !o.isHemisphereLight && !o.userData.segnaposto && !o.isAmbientLight) {
        o.getWorldPosition(centro);
        const stanza = roomOf(centro.x, centro.z);
        const tipo = o.isSpotLight ? 'Faretto' : o.isPointLight ? 'Luce' : 'Luce diffusa';
        // la forza e il colore della prima volta: chi cambia da solo (le luci del cinema col film) resta una voce sola
        const i = (o.userData.forzaPannello ??= o.intensity);
        const c = (o.userData.colorePannello ??= hex(o.color));
        const k = `luce|${stanza}|${tipo}|${c}|${Math.round(i * 100)}`;
        voce(k, { stanza, tipo: 'luce', nome: `${tipo} (forza ${+i.toFixed(2)})`, colore: c }).bersagli.add(
          o
        );
        return;
      }
      if (o.isHemisphereLight) {
        voce('generale|cielo', {
          stanza: '*',
          tipo: 'generale',
          nome: 'Luce di riempimento (finta)',
          colore: hex(o.color)
        }).bersagli.add(o);
        return;
      }
      if (!(o.isMesh || o.isSprite || o.isPoints)) return;
      const mats = [].concat(o.material);
      // schermi speciali (programmi propri: pannello a tessere, ologramma, città…): solo acceso o spento
      if (mats.some(m => m?.isShaderMaterial || m?.isSpriteMaterial || m?.isPointsMaterial)) {
        scatola.setFromObject(o).getCenter(centro);
        const st = roomOf(centro.x, centro.z);
        const nome = nomeDi(o, mats[0]) || 'senza nome';
        voce(`speciale|${st}|${nome}`, { stanza: st, tipo: 'speciale', nome, colore: '' }).bersagli.add(o);
        return;
      }
      if (!o.isMesh) return;
      let stanza = null;
      for (const m of mats) {
        if (!m) continue;
        const basic = m.isMeshBasicMaterial;
        const emette =
          !basic &&
          m.emissive &&
          (m.emissiveMap || m.emissive.r + m.emissive.g + m.emissive.b > 0.01) &&
          m.emissiveIntensity > 0;
        if (!basic && !emette) continue;
        if (!stanza) {
          scatola.setFromObject(o).getCenter(centro);
          stanza = roomOf(centro.x, centro.z);
        }
        const piatta = basic && m.map; // un'immagine disegnata senza luce (quadro, schermo)
        const col = (m.userData.colorePannello ??= hex(basic ? m.color : m.emissive));
        const nome = nomeDi(o, m) || 'senza nome';
        const k = `${piatta ? 'piatta' : 'brilla'}|${stanza}|${nome}|${col}`;
        voce(k, { stanza, tipo: piatta ? 'piatta' : 'brilla', nome, colore: col }).bersagli.add(m);
      }
    });
  }

  // ---- la forza: si riapplica prima di ogni disegno, così vale anche per le luci che il gioco cambia da solo ----
  const attive = new Set(); // le chiavi con un valore diverso da 50
  function passo() {
    for (const k of attive) {
      const v = voci.get(k);
      if (!v) continue;
      const f = forza(val(k));
      for (const b of v.bersagli) {
        let t = tracce.get(b);
        if (v.tipo === 'speciale') {
          // acceso o spento: a 0 si nasconde, sopra torna com'era
          if (f === 0) {
            if (!t) tracce.set(b, (t = { base: b.visible }));
            b.visible = false;
          } else if (t) {
            b.visible = t.base;
            tracce.delete(b);
          }
        } else if (v.tipo === 'generale') {
          // il cielo: la luce dall'alto e i riflessi d'ambiente di tutta la Lobby
          if (!t)
            tracce.set(b, (t = { base: b.intensity, scritto: b.intensity, env: scene.environmentIntensity }));
          if (b.intensity !== t.scritto) t.base = b.intensity;
          b.intensity = t.scritto = t.base * f;
          scene.environmentIntensity = t.env * f;
        } else if (b.isLight) {
          if (!t) tracce.set(b, (t = { base: b.intensity, scritto: b.intensity }));
          if (b.intensity !== t.scritto) t.base = b.intensity; // il gioco l'ha cambiata: è la nuova base
          b.intensity = t.scritto = t.base * f;
        } else if (b.isMeshBasicMaterial) {
          if (!t) tracce.set(b, (t = { base: b.color.clone(), scritto: b.color.clone() }));
          if (!b.color.equals(t.scritto)) t.base.copy(b.color);
          b.color.copy(t.base).multiplyScalar(f);
          t.scritto.copy(b.color);
        } else {
          if (!t) tracce.set(b, (t = { base: b.emissiveIntensity, scritto: b.emissiveIntensity }));
          if (b.emissiveIntensity !== t.scritto) t.base = b.emissiveIntensity;
          b.emissiveIntensity = t.scritto = t.base * f;
        }
      }
      if (val(k) === 50) attive.delete(k); // rimessa com'era: non serve più
    }
  }
  const prima = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    prima?.apply(this, a);
    if (attive.size) passo();
  };
  function attiva() {
    for (const k of new Set([...Object.keys(base()), ...Object.keys(valori)]))
      if (val(k) !== 50 && /^(luce|brilla|piatta|speciale|generale)\|/.test(k)) attive.add(k);
    for (const [sala, r] of Object.entries(regoleSale))
      r.regola(...[0, 1, 2, 3].map(g => forza(val(`calcolata|${sala}|${g}`))));
  }
  // i valori base e quelli salvati: appena la Lobby ha i suoi pezzi, e ogni tanto (i modelli arrivano dopo); per
  // tutti, non solo per chi vede il pannello
  let giri = 0;
  const ancora = () => {
    cerca();
    attiva();
    if (++giri < 6) setTimeout(ancora, 5000);
  };
  setTimeout(ancora, 4000);
  // cambio di grafica (Bassa ↔ Media e Alta): i valori base entrano o escono. Le chiavi che tornano a 50 restano in
  // «attive» finché passo() non le ha rimesse com'erano
  let graficaVista = grafica?.();
  const seCambiaGrafica = () => {
    const g = grafica?.();
    if (g === graficaVista) return;
    graficaVista = g;
    for (const k of Object.keys(LUCI_BASE)) if (voci.size) attive.add(k);
    attiva();
  };

  // ---- il tondo e il foglio ----
  const tondo = document.createElement('button');
  tondo.type = 'button';
  tondo.className = 'tondo';
  tondo.textContent = '💡';
  tondo.title = 'Pannello delle luci';
  tondo.setAttribute('aria-label', 'Pannello delle luci');
  tondo.hidden = true;
  const pdx = el.querySelector('.l3d-pdx');
  (pdx || el).prepend(tondo);
  // (la porta di prova tra atrio e sala giochi c'era per le prove del buio: tolta, 13 dicembre 2026 sera, il proprietario)
  let accese = false;
  setInterval(() => {
    seCambiaGrafica();
    const s = consentito();
    if (tondo.hidden === s) tondo.hidden = !s;
    // per le prove: tutte le luci accese sempre, passando da una sala all'altra non si accendono e spengono (luci.js)
    if (s && !accese) {
      accese = true;
      sempreAccese?.(true);
    }
  }, 1000);
  // cambiate le luci: le foto dei riflessi delle sale si rifanno (dopo un attimo, non a ogni passo del cursore)
  let fotoT = 0;
  const rifaiFoto = () => {
    clearTimeout(fotoT);
    fotoT = setTimeout(() => Object.values(regoleSale).forEach(r => r.rifaiFoto?.()), 700);
  };

  const d = document.createElement('dialog');
  d.className = 'pannello-luci';
  d.style.cssText =
    'background:#111014;color:#eee3cc;border:1px solid #8a6d32;border-radius:14px;padding:14px 16px;width:min(94vw,460px);max-height:86vh;overflow:auto;font:14px system-ui,sans-serif;user-select:none;-webkit-user-select:none;position:fixed;top:56px;right:10px;left:auto;margin:0;z-index:100';
  document.body.append(d);
  let stanza = 'Lobby';
  tondo.onclick = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    const p = pos();
    stanza = roomOf(p.x, p.z);
    if (!STANZE.includes(stanza)) stanza = 'Lobby';
    window.getSelection?.()?.removeAllRanges();
    cerca();
    disegna();
    // non bloccante: resta aperto di lato e intanto si gira la visuale col mouse (comandi.js non aggancia il mouse)
    d.show();
  };

  function riga(box, { chiave, nome, colore, valore, cambia }) {
    const r = document.createElement('div');
    r.style.cssText =
      'display:grid;grid-template-columns:14px 1fr 28px 1fr 28px 56px;gap:6px;align-items:center;margin:5px 0';
    const pallino = document.createElement('span');
    pallino.style.cssText = `width:12px;height:12px;border-radius:50%;background:${colore || 'transparent'};border:1px solid #555`;
    const lab = document.createElement('span');
    lab.textContent = nome;
    lab.title = chiave;
    lab.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px';
    const meno = document.createElement('button'),
      piu = document.createElement('button');
    for (const [b, t] of [
      [meno, '−'],
      [piu, '+']
    ]) {
      b.type = 'button';
      b.textContent = t;
      b.style.cssText =
        'border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;border-radius:8px;height:28px;cursor:pointer';
    }
    const s = document.createElement('input');
    s.type = 'range';
    s.min = '0';
    s.max = '100';
    s.step = '1';
    s.value = String(valore);
    s.setAttribute('aria-label', nome);
    s.style.cssText = 'width:100%;accent-color:#d9b45a';
    // il numero si può anche scrivere, oltre 100 (fino a 1000): il cursore si ferma a 100 (13 dicembre 2026, il
    // proprietario: «oltre al 100% dai la possibilità di immettere un valore più alto»)
    const num = document.createElement('input');
    num.type = 'number';
    num.min = '0';
    num.max = '1000';
    num.step = '1';
    num.value = String(valore);
    num.setAttribute('aria-label', nome + ': numero');
    num.style.cssText =
      'width:100%;box-sizing:border-box;padding:3px 4px;border-radius:6px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;text-align:right;font-variant-numeric:tabular-nums;user-select:text;-webkit-user-select:text';
    let ora = valore;
    const metti = v => {
      if (!Number.isFinite(v)) return;
      ora = Math.max(0, Math.min(1000, Math.round(v)));
      s.value = String(Math.min(ora, 100));
      if (document.activeElement !== num) num.value = String(ora);
      cambia(ora);
    };
    s.oninput = () => {
      num.value = s.value;
      metti(Number(s.value));
    };
    num.oninput = () => metti(Number(num.value));
    num.onchange = () => (num.value = String(ora));
    meno.onclick = () => {
      metti(ora - 1);
      num.value = String(ora);
    };
    piu.onclick = () => {
      metti(ora + 1);
      num.value = String(ora);
    };
    r.append(pallino, lab, meno, s, piu, num);
    box.append(r);
  }
  function titolo(testo, sotto = '') {
    const h = document.createElement('div');
    h.style.cssText = 'margin:14px 0 4px;color:#d9b45a;font-weight:600';
    h.textContent = testo;
    if (sotto) {
      const s = document.createElement('div');
      s.style.cssText = 'color:#a99a80;font-weight:400;font-size:12px';
      s.textContent = sotto;
      h.append(s);
    }
    d.append(h);
  }
  // sul telefono resta solo quello che è diverso dal valore base
  const mettiValore = (k, v) => {
    if (v === (base()[k] ?? 50)) delete valori[k];
    else valori[k] = v;
    salva();
    rifaiFoto();
  };

  function disegna() {
    d.replaceChildren();
    const testa = document.createElement('div');
    testa.style.cssText = 'display:flex;gap:8px;align-items:center';
    const h = document.createElement('h3');
    h.textContent = '💡 Luci';
    h.style.cssText = 'margin:0;color:#d9b45a;font-weight:600;flex:1';
    const scelta = document.createElement('select');
    scelta.style.cssText =
      'padding:6px;border-radius:8px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc';
    for (const n of STANZE) scelta.append(new Option(n === 'Lobby' ? 'Atrio' : n, n));
    scelta.value = stanza;
    scelta.onchange = () => {
      stanza = scelta.value;
      scelta.blur(); // i tasti tornano alla Lobby (WASD), non alla lista
      disegna();
    };
    testa.append(h, scelta);
    d.append(testa);
    const nota = document.createElement('div');
    nota.style.cssText = 'color:#a99a80;font-size:12px;margin-top:4px';
    nota.textContent =
      "50 = com'è nel codice · 0 spento · 100 quattro volte (nella casella anche di più: 200 = sedici volte). I valori base del club sono già messi; quello che cambi resta su questo telefono finché non lo rimetti al valore base. «Copia i valori» dà il tutto da incollare in luci-base.js.";
    d.append(nota);

    // il cielo: vale per tutta la Lobby
    if (voci.has('generale|cielo')) {
      titolo(
        'Luce generale',
        'il trucco del gioco al posto della luce che rimbalza (in three.js «cielo»): vale per tutta la Lobby; col calcolo in Blender dentro le sale non serve'
      );
      riga(d, {
        chiave: 'generale|cielo',
        nome: 'Luce di riempimento (finta)',
        colore: voci.get('generale|cielo').colore,
        valore: val('generale|cielo'),
        cambia: v => {
          mettiValore('generale|cielo', v);
          attive.add('generale|cielo');
        }
      });
    }

    // luce calcolata
    const sala = CALCOLATE[stanza],
      reg = sala && regoleSale[sala];
    if (reg) {
      titolo('Luce calcolata in Blender', 'vale con la grafica Media e Alta');
      for (const g of reg.gruppi()) {
        const k = `calcolata|${sala}|${g}`;
        riga(d, {
          chiave: k,
          nome: GRUPPI[g],
          valore: val(k),
          cambia: v => {
            mettiValore(k, v);
            reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
          }
        });
      }
    }
    // sala poker: lampadario e applique (uguali per tutti) e la città
    if (stanza === 'Sala poker' && salaPoker?.pannello) {
      const sp = salaPoker.pannello;
      titolo('Sala poker', 'lampadario e applique li vedono tutti; 0-100 come prima nel tablet');
      for (const [chiave, nome] of [
        ['lampadario', 'Lampadario'],
        ['applique', 'Applique e bar']
      ]) {
        const st = sp.stato()[chiave];
        riga(d, {
          chiave,
          nome,
          colore: sp.colori[st.c]?.[1],
          valore: st.i,
          cambia: v => sp.cambia({ [chiave]: { c: sp.stato()[chiave].c, i: v } })
        });
        const col = document.createElement('div');
        col.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px 20px';
        sp.colori.forEach(([n, x], c) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.title = n;
          b.setAttribute('aria-label', nome + ': ' + n);
          b.style.cssText = `width:26px;height:26px;border-radius:50%;background:${x};border:2px solid ${c === st.c ? '#fff' : '#333'};cursor:pointer`;
          b.onclick = () => {
            sp.cambia({ [chiave]: { c, i: sp.stato()[chiave].i } });
            disegna();
          };
          col.append(b);
        });
        d.append(col);
      }
      // la città: 50 = come adesso (100%), 100 = quattro volte
      riga(d, {
        chiave: 'citta',
        nome: 'Luci della città',
        colore: '#7fa8ff',
        valore: Math.round(50 * Math.sqrt(sp.citta() / 100)),
        cambia: v => sp.mettiCitta(Math.round(100 * forza(v)))
      });
    }
    // luci del gioco e cose che brillano di questa sala
    const qui = [...voci.entries()].filter(([, v]) => v.stanza === stanza);
    const conta = t => qui.filter(([, v]) => v.tipo === t).length;
    for (const [tipo, nome, sotto] of [
      ['luce', 'Luci del gioco', 'le luci di three.js: illuminano le persone e quello che non è calcolato'],
      ['brilla', 'Cose che brillano', 'lampadine, insegne, LED, neon: un colore che fa luce da solo'],
      ['piatta', 'Immagini piatte', 'quadri e schermi disegnati senza luce: si vedono accesi anche al buio'],
      ['speciale', 'Schermi speciali', 'pannello a tessere, ologramma, città…: 0 spento, sopra acceso']
    ]) {
      if (!conta(tipo)) continue;
      titolo(`${nome} (${conta(tipo)})`, sotto);
      for (const [k, v] of qui
        .filter(([, v]) => v.tipo === tipo)
        .sort((a, b) => a[1].nome.localeCompare(b[1].nome)))
        riga(d, {
          chiave: k,
          nome: v.nome + (v.bersagli.size > 1 ? ` ×${v.bersagli.size}` : ''),
          colore: v.colore,
          valore: val(k),
          cambia: x => {
            mettiValore(k, x);
            attive.add(k);
          }
        });
    }
    // tasti
    const fila = document.createElement('div');
    fila.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px';
    const tasto = (testo, fai, oro = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = testo;
      b.style.cssText = `flex:1;min-width:120px;padding:10px;border-radius:10px;cursor:pointer;${oro ? 'border:0;background:#d9b45a;color:#111;font-weight:600' : 'border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc'}`;
      b.onclick = fai;
      fila.append(b);
    };
    tasto('📋 Copia i valori', () => {
      // tutto quello che vale adesso (base più cambiamenti), pronto per luci-base.js
      const tutti = {};
      for (const k of Object.keys({ ...LUCI_BASE, ...valori })) if (val(k) !== 50) tutti[k] = val(k);
      const testo = JSON.stringify(tutti, null, 1);
      navigator.clipboard?.writeText(testo).catch(() => {});
      const area = document.createElement('textarea');
      area.value = testo;
      area.readOnly = true;
      area.style.cssText =
        'width:100%;height:120px;margin-top:8px;background:#000;color:#eee;border-radius:8px';
      d.append(area);
      area.select();
    });
    // tutto spento: ogni cursore di questa sala a 0 (13 dicembre 2026, il proprietario)
    tasto('⏻ Tutto spento (0)', () => {
      if (reg) {
        for (const g of reg.gruppi()) valori[`calcolata|${sala}|${g}`] = 0;
        reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
      }
      // anche il cielo (vale per tutta la Lobby): per provare il buio vero
      for (const [k, v] of voci)
        if (v.stanza === stanza || v.tipo === 'generale') {
          valori[k] = 0;
          attive.add(k);
        }
      rifaiFoto();
      if (stanza === 'Sala poker' && salaPoker?.pannello) {
        const sp = salaPoker.pannello;
        sp.cambia({
          lampadario: { c: sp.stato().lampadario.c, i: 0 },
          applique: { c: sp.stato().applique.c, i: 0 }
        });
        sp.mettiCitta(0);
      }
      salva();
      disegna();
    });
    // ai valori base (luci-base.js): si tolgono i cambiamenti di questo telefono per questa sala
    tasto('↺ Questa sala ai valori base', () => {
      for (const k of Object.keys(valori))
        if (k.split('|')[1] === stanza || (sala && k.startsWith(`calcolata|${sala}|`))) {
          delete valori[k];
          attive.add(k);
        }
      if (reg) reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
      passo();
      salva();
      disegna();
    });
    tasto('Chiudi', () => d.close(), true);
    d.append(fila);
  }
  return { tondo, apri: () => tondo.onclick() };
}
