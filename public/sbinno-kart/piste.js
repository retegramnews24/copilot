// Sbinno Kart: le piste e le regole comuni a gioco e server (docs/kart.md). I punti di ogni pista stanno nel suo file
// (pista-<nome>.js, scritto da blender/kart_esporta.py) e il gioco li scarica solo quando servono.
export const PISTE = [
  { id: 'kartodromo', nome: 'Kartodromo Binotto', giroMinimo: 30000 },
  { id: 'porto', nome: 'Porto Vecchio', giroMinimo: 31000 },
  { id: 'luna-park', nome: 'Notte al Luna Park', giroMinimo: 26000 }
]; // giroMinimo: millesimi sotto i quali un giro non può essere vero (il computer gira tra 34 e 40 secondi)
export const PISTA_BASE = 'kartodromo';
export const GIRI = [3, 5, 10];
export const BRAVURE = [0.86, 0.93, 1]; // piloti del computer: facili, normali, veloci
export const POSTI = 8;
export const NOMI_COMPUTER = ['Bruno', 'Carla', 'Dario', 'Elsa', 'Fausto', 'Gina', 'Ivo'];
export const pistaEsiste = id => PISTE.some(p => p.id === id);
export const nomePista = id => PISTE.find(p => p.id === id)?.nome ?? '';
export const giroMinimo = id => PISTE.find(p => p.id === id)?.giroMinimo ?? Infinity;
