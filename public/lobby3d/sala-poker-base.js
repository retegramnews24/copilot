// Pannello dei valori base della sala poker (docs/poker.md, «Impostazioni salvate e valori base»; richiesta del
// proprietario, 8 dicembre 2026): cursori numerati con tutti i valori (luci, caminetto, musica, tende, volumi, luci
// della città, aspetto del fuoco) e il loro numero accanto. Muovendoli si vede subito l'effetto (come dal tablet);
// «Salva come base» li manda al server (server/club/sala-poker.js, salaPokerBase) e da lì il tasto «Impostazioni
// base» del tablet li rimette. Lo vede solo l'amministratore, che lo usa quando vuole (resta, non è provvisorio).
import { FUOCO } from './fuoco.js?v=ec5c1b1d36';

// [chiave, nome, minimo, massimo, passo]
const FUOCO_CURSORI = [
  ['modo', 'Fuoco · modo (0 disegno, 1 rumore)', 0, 1, 1],
  ['altezza', 'Fuoco · altezza', 0.2, 3, 0.05],
  ['larghezza', 'Fuoco · larghezza', 0.1, 2, 0.05],
  ['velocita', 'Fuoco · velocità', 0, 6, 0.05],
  ['turbolenza', 'Fuoco · turbolenza', 0, 2, 0.05],
  ['luminosita', 'Fuoco · luminosità', 0, 6, 0.05],
  ['braci', 'Fuoco · braci', 0, 4, 0.05],
  ['pulsoBraci', 'Fuoco · pulsare delle braci', 0, 1, 0.05],
  ['luce', 'Fuoco · forza della luce', 0, 20, 0.1],
  ['tremolio', 'Fuoco · tremolio della luce', 0, 1, 0.01],
  ['scintille', 'Fuoco · scintille', 0, 200, 1],
  ['velScintille', 'Fuoco · velocità delle scintille', 0, 3, 0.05]
];

// stato(): lo stato comune adesso; cambia(diff): come dal tablet; personali: { leggi(), metti(p) }; fuoco(): il fuoco
// (fuoco.js); colori: i nomi degli 8 colori; salva(base): manda i valori base al server
export function creaPannelloBase({ stato, cambia, personali, fuoco, colori, salva }) {
  let d = null;
  function apri() {
    d?.remove();
    d = document.createElement('dialog');
    d.style.cssText =
      'background:#111014;color:#eee3cc;border:1px solid #c0392b;border-radius:14px;padding:14px 16px;width:min(94vw,460px);max-height:88vh;overflow:auto;font:14px system-ui,sans-serif';
    const h = document.createElement('h3');
    h.textContent = '🛠 Valori base della sala';
    h.style.cssText = 'margin:0 0 4px;color:#ff8a7a;font-weight:600';
    const nota = document.createElement('div');
    nota.textContent =
      'Muovi i cursori: l’effetto si vede subito. «Salva come base» li mette come valori di partenza (tasto «Impostazioni base» del tablet); i volumi valgono per chi non ha ancora scelto i suoi, le luci della città per tutti.';
    nota.style.cssText = 'margin-bottom:10px;color:#bba;font-size:13px';
    d.append(h, nota);
    const s = stato(),
      p = personali.leggi(),
      fx = { ...FUOCO, ...(fuoco()?.valori?.() || {}) };
    const v = {
      lampadarioC: s.lampadario.c,
      lampadarioI: s.lampadario.i,
      appliqueC: s.applique.c,
      appliqueI: s.applique.i,
      fuoco: s.fuoco ? 1 : 0,
      volumeFuoco: s.volumeFuoco,
      musica: s.musica ? 1 : 0,
      tende: s.tende ? 1 : 0,
      musicaVol: p.musica,
      tvVol: p.tv,
      citta: p.citta,
      ...Object.fromEntries(FUOCO_CURSORI.map(([k]) => ['fx_' + k, fx[k]]))
    };
    const nomeColore = c => colori[c]?.[0] || '';
    const cursori = [
      ['lampadarioC', 'Lampadario · colore', 0, 7, 1, nomeColore],
      ['lampadarioI', 'Lampadario · intensità', 0, 100, 1],
      ['appliqueC', 'Applique e bar · colore', 0, 7, 1, nomeColore],
      ['appliqueI', 'Applique e bar · intensità', 0, 100, 1],
      ['fuoco', 'Caminetto acceso (0 no, 1 sì)', 0, 1, 1],
      ['volumeFuoco', 'Volume del caminetto (per tutti)', 0, 100, 1],
      ['musica', 'Musica accesa (0 no, 1 sì)', 0, 1, 1],
      ['tende', 'Tende aperte (0 chiuse, 1 aperte)', 0, 1, 1],
      ['musicaVol', 'Volume della musica (di partenza)', 0, 100, 1],
      ['tvVol', 'Volume del televisore (di partenza)', 0, 100, 1],
      ['citta', 'Luci della città (per tutti)', 0, 300, 1],
      ...FUOCO_CURSORI.map(([k, n, a, b, pa]) => ['fx_' + k, n, a, b, pa])
    ];
    const applica = chiave => {
      if (chiave.startsWith('lampadario')) cambia({ lampadario: { c: v.lampadarioC, i: v.lampadarioI } });
      else if (chiave.startsWith('applique')) cambia({ applique: { c: v.appliqueC, i: v.appliqueI } });
      else if (['fuoco', 'musica', 'tende'].includes(chiave)) cambia({ [chiave]: v[chiave] === 1 });
      else if (chiave === 'volumeFuoco') cambia({ volumeFuoco: v.volumeFuoco });
      else if (['musicaVol', 'tvVol', 'citta'].includes(chiave))
        personali.metti({ musica: v.musicaVol, tv: v.tvVol, citta: v.citta });
      else if (chiave.startsWith('fx_')) fuoco()?.set({ [chiave.slice(3)]: v[chiave] });
    };
    cursori.forEach(([k, nome, min, max, passo, dici], i) => {
      const riga = document.createElement('label');
      riga.style.cssText = 'display:block;margin:6px 0';
      const t = document.createElement('div');
      t.style.cssText = 'display:flex;justify-content:space-between;gap:8px';
      const n = document.createElement('span');
      n.textContent = `${i + 1}. ${nome}`;
      const val = document.createElement('b');
      val.style.color = '#f3d98a';
      const r = document.createElement('input');
      r.type = 'range';
      Object.assign(r, { min, max, step: passo, value: v[k] });
      r.style.cssText = 'width:100%;accent-color:#ff8a7a';
      const scrivi = () => (val.textContent = String(v[k]) + (dici ? ' · ' + dici(v[k]) : ''));
      r.oninput = () => {
        v[k] = Number(r.value);
        scrivi();
        applica(k);
      };
      scrivi();
      t.append(n, val);
      riga.append(t, r);
      d.append(riga);
    });
    const tasti = document.createElement('div');
    tasti.style.cssText = 'display:flex;gap:8px;margin-top:12px';
    const tasto = (testo, fai, colore) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = testo;
      b.style.cssText = `flex:1;padding:10px;border-radius:10px;border:0;background:${colore};color:#111;font-weight:600;cursor:pointer`;
      b.onclick = fai;
      tasti.append(b);
      return b;
    };
    const salvaB = tasto(
      '💾 Salva come base',
      () => {
        salva({
          lampadario: { c: v.lampadarioC, i: v.lampadarioI },
          applique: { c: v.appliqueC, i: v.appliqueI },
          fuoco: v.fuoco === 1,
          musica: v.musica === 1,
          tende: v.tende === 1,
          volumeFuoco: v.volumeFuoco,
          personali: { musica: v.musicaVol, tv: v.tvVol, citta: v.citta },
          fx: Object.fromEntries(FUOCO_CURSORI.map(([k]) => [k, v['fx_' + k]]))
        });
        salvaB.textContent = '✓ Salvati';
        setTimeout(() => (salvaB.textContent = '💾 Salva come base'), 1600);
      },
      '#d9b45a'
    );
    tasto('Chiudi', () => d.close(), '#8a8a8a');
    d.append(tasti);
    document.body.append(d);
    d.showModal();
  }
  return { apri };
}
