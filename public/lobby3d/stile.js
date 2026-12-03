// Lo stile della Lobby 3D: tasti, joystick, dock del telefono (prima in lobby3d.js, tappa 14.14).
export const CSS = `
.l3d{position:fixed;inset:0;z-index:60;background:#0b0810;color:#fff;font:15px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
.l3d[hidden]{display:none}
.l3d-gl,.l3d-gl canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.l3d-top{position:absolute;left:calc(var(--ui-safe-left,0px) + 10px);right:calc(var(--ui-safe-right,0px) + 10px);top:calc(var(--ui-safe-top,0px) + 10px);display:flex;gap:8px;align-items:center;pointer-events:none}
.l3d-top>*{pointer-events:auto;flex:none;width:auto;margin:0}
@media (max-width:520px){.l3d-top{gap:5px}.l3d-top>*{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(12px,3.3vw,14px)!important;padding:7px 9px!important}.l3d-where{padding:6px 8px!important}}
.l3d button{width:auto;max-width:90vw;font:inherit;color:#fff;background:rgba(18,14,28,.72);border:1px solid rgba(255,255,255,.22);border-radius:12px;padding:9px 13px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer}
/* telefono: tutti i tasti uguali, gialli trasparenti al 50% e a pillola o tondi, il più piccoli possibile; al tocco
   diventano gialli pieni. Niente sfocatura dietro (con la scena che cambia andrebbe rifatta a ogni fotogramma) */
.l3d-touch button{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(255,200,40,.5);border:1px solid rgba(255,200,40,.75);color:#2a1600;font-weight:600;text-shadow:0 0 2px rgba(255,230,150,.8);border-radius:999px;min-width:38px;min-height:38px;width:auto;margin:0;padding:0 12px;font-size:13px;display:inline-flex;align-items:center;justify-content:center;transition:background .2s,color .2s}
.l3d-touch button[hidden]{display:none}
.l3d-touch button:active,.l3d-touch button.on{background:rgba(255,200,40,.95)!important;color:#2a1600!important;text-shadow:none}
.l3d-dock{position:absolute;left:calc(var(--ui-safe-left,0px) + 12px);bottom:calc(var(--ui-safe-bottom,0px) + 158px);display:flex;flex-direction:column;align-items:flex-start;gap:6px;max-width:70vw;pointer-events:none;z-index:2}
.l3d-dock>*{pointer-events:auto}
.l3d-where{margin-left:auto;padding:7px 12px;border-radius:999px;background:rgba(18,14,28,.6);font-weight:600;font-size:14px}
.l3d-act{position:absolute;left:50%;bottom:calc(var(--ui-safe-bottom,0px) + 34px);transform:translateX(-50%);width:auto!important;max-width:90vw;margin:0;font-weight:700!important;font-size:17px!important;padding:13px 24px!important;background:linear-gradient(180deg,#ffcf4a,#f29d1c)!important;color:#2a1600!important;border:0!important;box-shadow:0 6px 24px rgba(255,180,40,.45);white-space:nowrap}
/* telefono: il tasto d'azione sta nella colonna in basso a sinistra, sopra il joystick (con volumi e sgabello),
   come gli altri tasti; in alto restano solo le informazioni */
.l3d-touch .l3d-act{position:static;order:4;transform:none;max-width:60vw;font-size:14px!important;font-weight:600!important;padding:0 14px!important;min-height:38px;background:rgba(255,200,40,.5)!important;color:#2a1600!important;border:1px solid rgba(255,200,40,.75)!important;box-shadow:none;white-space:normal;text-align:left}
.l3d-act[hidden]{display:none}
.l3d-stick{position:absolute;left:calc(var(--ui-safe-left,0px) + 26px);bottom:calc(var(--ui-safe-bottom,0px) + 26px);width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.25);pointer-events:none}
.l3d-stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.6)}
.l3d-stick[hidden]{display:none}
.l3d-stick.l3d-look{left:auto;right:calc(var(--ui-safe-right,0px) + 26px)}
.l3d-load[hidden]{display:none}
.l3d-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:16px;color:#cfc6e6;pointer-events:none}
`;
