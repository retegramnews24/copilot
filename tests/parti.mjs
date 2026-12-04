// Prove lunghe divise in parti (analisi 7.10): una parte che fallisce lo dice e le altre girano lo stesso, così un
// errore all'inizio non nasconde tutto il resto. Le parti girano in ordine; alla fine finish() fa fallire la prova se
// almeno una parte è fallita. Usato da multiplayer-runtime.test.js e ui-scopa.test.mjs.
export function createParts() {
  const failed = [];
  return {
    async part(name, fn) {
      try {
        await fn();
      } catch (error) {
        failed.push(name);
        console.error('FAIL ' + name + '\n', error);
      }
    },
    finish() {
      if (!failed.length) return;
      console.error(
        failed.length + (failed.length === 1 ? ' parte fallita: ' : ' parti fallite: ') + failed.join(', ')
      );
      // una parte fallita a metà può lasciare aperte pagine o collegamenti finti: senza uscire la prova non finirebbe
      process.exit(1);
    }
  };
}
