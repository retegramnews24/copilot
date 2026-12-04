// Suono breve sintetizzato, comune a Lobby 3D, Lunapark, Zona, Biliardo e Ruggine 89 (docs/pulizia-codice.md,
// 15.9 D): un oscillatore che parte a «hz» (e scende o sale fino a «to»), con il volume che si spegne in «decay»
// secondi. Con «attack» il volume sale da zero in quel tempo (un «clic» più morbido); senza, parte subito pieno.
// «tail»: quanto resta acceso l'oscillatore dopo lo spegnimento. Prova: tests/suoni-brevi.test.mjs.
export function blip(
  ac,
  out,
  { at = ac.currentTime, hz, to = hz, decay, level, type = 'sine', attack = 0, tail = 0.02 }
) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, at);
  if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + decay);
  if (attack) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + attack);
  } else g.gain.setValueAtTime(Math.max(0.0002, level), at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  o.connect(g).connect(out);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
  o.start(at);
  o.stop(at + decay + tail);
}
