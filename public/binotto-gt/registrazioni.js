// Registrazioni vere per gli urti e i cordoli di Binotto GT (docs/binotto-gt.md, «Fisica da pista»), nella cartella suoni/.
// Tutte CC0 (libere, senza obbligo di citare): `scontro` da OpenGameArt (car_crash-1 e -2), le altre da «Impact Sounds» di
// Kenney (kenney.nl). Prese dal pacchetto npm game-sound-effects.
export const QUANTE = { scontro: 2, pannello: 5, lamiera: 5, ferro: 4, sordo: 4, pieno: 4 };

let lette = null;
// { nome: [AudioBuffer, …] }, scaricate e aperte una volta sola
export function registrazioni(ctx) {
  lette ??= Promise.all(
    Object.entries(QUANTE).map(async ([nome, quante]) => [
      nome,
      await Promise.all(
        Array.from({ length: quante }, async (_, i) => {
          const r = await fetch(new URL(`suoni/${nome}-${i + 1}.mp3`, import.meta.url).href);
          if (!r.ok) throw new Error(`suoni/${nome}-${i + 1}.mp3: ${r.status}`);
          return ctx.decodeAudioData(await r.arrayBuffer());
        })
      )
    ])
  ).then(Object.fromEntries);
  return lette;
}
