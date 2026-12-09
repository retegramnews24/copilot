// Lo stile della Lobby 3D: tasti, joystick, Plancia (prima in lobby3d.js, tappa 14.14).
// Tasti: stile «Scuro e oro» (docs/tasti.md, punto 3.5, scelta del proprietario l'8 dicembre 2026), alti 48 px sul
// telefono e 40 sul computer, pillola per le parole, tondo per un simbolo solo, oro solo il tasto d'azione.
// Posti: la Plancia (docs/tasti.md, punto 3.2; plancia.js). «Cammini» sul telefono = l'arco delle mosse è in vista.
export const HTML = `<div class="l3d-gl"></div><div class="l3d-load">Carico la Lobby 3D…</div>
<div class="l3d-top"><button class="l3d-exit">✕ Esci</button><span class="l3d-where">Lobby</span></div>
<button class="l3d-act" hidden></button><div class="l3d-stick" hidden><i></i></div><div class="l3d-stick l3d-look" hidden><i></i></div>`;
export const CSS = `
.l3d{--h:40px;--sl:var(--ui-safe-left,0px);--sr:var(--ui-safe-right,0px);--st:var(--ui-safe-top,0px);--sb:var(--ui-safe-bottom,0px);--mezzo:calc(var(--sl) + (100% - var(--sl) - var(--sr)) / 2);position:fixed;inset:0;z-index:60;background:#0b0810;color:#fff;font:15px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
.l3d-touch{--h:48px}
.l3d[hidden]{display:none}
.l3d-gl,.l3d-gl canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
/* tasti: scuri col bordo chiaro, una sola azione oro per schermata */
.l3d button{width:auto;max-width:90vw;min-height:var(--h);margin:0;padding:0 16px;border-radius:999px;background:rgba(18,14,28,.84);border:1px solid rgba(255,255,255,.3);color:#fff;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35);display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;transition:transform .1s,background .15s}
.l3d button[hidden]{display:none}
.l3d button:active,.l3d button.on{background:rgba(60,50,84,.95);transform:scale(.96)}
.l3d button:disabled{opacity:.4}
.l3d button.tondo{width:var(--h);min-width:var(--h);padding:0;font-size:20px;border-radius:50%}
.l3d:not(.l3d-touch) button.tondo:has(kbd){width:auto;padding:0 12px}
.l3d kbd{font:700 12px ui-monospace,Consolas,monospace;background:rgba(255,255,255,.18);border-radius:6px;padding:2px 6px}
.l3d-act{background:linear-gradient(180deg,#ffd257,#f2a41c)!important;color:#2a1600!important;border-color:transparent!important;font-weight:700!important;white-space:nowrap}
.l3d-act kbd{background:rgba(0,0,0,.16)}
.l3d-act[hidden]{display:none}
/* in alto: una scritta sola, dove sei e il saldo; gli avvisi compaiono al suo posto */
.l3d-top{position:absolute;left:var(--mezzo);top:calc(var(--st) + 8px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:var(--h);box-sizing:border-box;max-width:calc(100% - var(--sl) - var(--sr) - 16px);padding:2px 16px;border-radius:999px;background:rgba(18,14,28,.6);pointer-events:none;text-align:center;line-height:1.2;z-index:2}
.l3d-where{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.l3d-top .club-wallet{font:600 12px system-ui,sans-serif;color:#ffd27a;white-space:nowrap}
.l3d:has([role=alert]>div:not([hidden])) .l3d-top{visibility:hidden}
/* telefono al flipper e al calcio balilla: in vista solo «✕» e «?» in basso ai lati, fuori dalle zone di gioco; il
   resto dietro il «?» (scelta del proprietario, docs/tasti.md 5.1) */
.l3d-gioca .l3d-top{visibility:hidden}
.l3d-gioca .l3d-psx>:not(.l3d-exit),.l3d-gioca .l3d-pdx>:not([aria-label="Comandi"]){display:none!important}
.l3d-gioca .l3d-psx,.l3d-gioca .l3d-pdx{bottom:calc(var(--sb) + 18px);z-index:5}
.l3d:not(.l3d-gioca) .l3d-extra{display:none}
.l3d-extra{margin-bottom:10px;justify-content:flex-start}
/* la fascia in basso: a sinistra l'uscita, a destra vista, volumi e aiuto, al centro sopra la fascia il gioco */
.l3d-psx,.l3d-pdx{position:absolute;bottom:calc(var(--sb) + 12px);display:flex;gap:8px;align-items:center;pointer-events:none;z-index:2}
.l3d-psx{left:calc(var(--sl) + 8px)}
.l3d-pdx{right:calc(var(--sr) + 8px)}
.l3d-psx>*,.l3d-pdx>*{pointer-events:auto}
.l3d-dock{position:absolute;left:var(--sl);right:var(--sr);margin:0 auto;bottom:calc(var(--sb) + 12px);display:flex;flex-direction:column;align-items:center;gap:8px;width:max-content;max-width:calc(100% - var(--sl) - var(--sr) - 460px);pointer-events:none;z-index:2}
.l3d-dock>*{pointer-events:auto;max-width:100%}
/* la pila del gioco, dall'alto: stato (una riga di testo), scelte (fiches, puntate), mosse, azione */
.l3d-stato{order:1;box-sizing:border-box;text-align:center;color:#ffe9a8;font:600 14px system-ui,sans-serif;background:rgba(0,0,0,.5);border-radius:10px;padding:4px 10px;pointer-events:none!important}
.l3d-stato[hidden],.l3d-scelte[hidden],.l3d-mosse[hidden]{display:none!important}
.l3d-scelte{order:2;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.l3d-mosse{order:3;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.poker-tasti{display:contents}
.poker-tasti[hidden]{display:none}
.l3d button.l3d-oro{background:linear-gradient(180deg,#ffd257,#f2a41c);color:#2a1600;border-color:transparent;font-weight:700}
.l3d-compra{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;font:600 14px system-ui,sans-serif}
.l3d-riga{order:4;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;pointer-events:none}
.l3d-riga>*{pointer-events:auto}
.l3d-riga:not(:has(>:not([hidden]))){display:none}
.l3d .l3d-via{display:none!important}
.l3d button.scelto{border:2px solid #ffd257;background:rgba(255,210,87,.24)}
.l3d button.pericolo{background:rgba(150,28,40,.94)}
/* telefono seduto o a un gioco (niente cerchi): il gioco sopra la fascia, largo tutto lo schermo */
.l3d-touch .l3d-dock{bottom:calc(var(--sb) + 20px + var(--h));max-width:calc(100% - var(--sl) - var(--sr) - 16px)}
/* telefono, mentre cammini: uscita sopra il cerchio di sinistra, tondi sopra l'arco di destra, azione tra i cerchi */
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-psx{bottom:calc(var(--sb) + 156px)}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-pdx{bottom:calc(var(--sb) + 230px)}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-dock{bottom:calc(var(--sb) + 12px);max-width:calc(100% - var(--sl) - var(--sr) - 460px)}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-riga>button{white-space:normal;line-height:1.15;padding:4px 14px}
/* telefono in verticale mentre cammini: il personaggio arriva quasi al 74% dell'altezza, quindi tutto ai lati in
   colonna: azione (anche su due righe) e uscita sopra il cerchio di sinistra, i tondi sopra l'arco di destra */
@media (orientation:portrait){
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-dock{left:calc(var(--sl) + 8px);right:auto;margin:0;bottom:calc(var(--sb) + 158px);align-items:flex-start;max-width:32vw}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-riga{flex-direction:column;align-items:flex-start}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-riga>button{white-space:normal;text-align:left;line-height:1.15;padding:4px 14px}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-psx{bottom:calc(var(--sb) + 166px + var(--l3d-dock-h,0px))}
.l3d-touch:has(.l3d-moves:not([hidden])) .l3d-pdx{flex-direction:column-reverse}
}
/* telefono in orizzontale: la riga dello stato del gioco va al posto della scritta in alto, così la pila dei tasti è
   più bassa e non arriva in cima (blackjack e poker quando tocca a te; docs/tasti.md, 5.1) */
@media (orientation:landscape){
.l3d-touch .l3d-dock .l3d-stato{position:fixed;top:calc(var(--st) + 8px);left:var(--sl);right:var(--sr);margin:0 auto;width:max-content;max-width:calc(100% - var(--sl) - var(--sr) - 16px);min-height:var(--h);display:flex;align-items:center;justify-content:center;border-radius:999px;padding:2px 16px;background:rgba(18,14,28,.75);z-index:3}
.l3d-touch:has(.l3d-dock>.l3d-stato:not([hidden]),.l3d-dock>:not([hidden])>.l3d-stato:not([hidden])) .l3d-top{visibility:hidden}
}
/* foglietti (comandi, volumi, «Compra fiches»): sotto la scritta in alto, uno alla volta, si chiudono toccando fuori */
.l3d-foglio{position:absolute;left:var(--mezzo);transform:translateX(-50%);top:calc(var(--st) + var(--h) + 16px);z-index:6;width:min(340px,calc(100% - var(--sl) - var(--sr) - 24px));box-sizing:border-box;max-height:60%;overflow:auto;padding:10px 14px;border-radius:16px;background:rgba(18,14,28,.96);border:1px solid rgba(255,255,255,.3);box-shadow:0 8px 30px rgba(0,0,0,.5);color:#fff;font:13px/1.45 system-ui,sans-serif;touch-action:pan-y;user-select:text}
.l3d-foglio[hidden]{display:none}
.l3d-volumi{display:grid;gap:10px;font:600 14px system-ui,sans-serif}
.l3d-volumi label{display:flex;align-items:center;gap:8px}
.l3d-volumi input{flex:1;min-width:80px;accent-color:#ffd257}
/* cerchi e mosse del telefono */
.l3d-stick{position:absolute;left:calc(var(--sl) + 26px);bottom:calc(var(--sb) + 26px);width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.25);pointer-events:none}
.l3d-stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.6)}
.l3d-stick[hidden]{display:none}
.l3d-stick.l3d-look{left:auto;right:calc(var(--sr) + 26px)}
.l3d-load[hidden]{display:none}
.l3d-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:16px;color:#cfc6e6;pointer-events:none}
`;
