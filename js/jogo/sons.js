// Firefly.ino: sons sintetizados na hora (Web Audio), nada de arquivo. Desligáveis nos ajustes.
import * as E from './estado.js';
let ctx = null;
function tocar(notas, tipo = 'triangle', vol = .08) {
  if (E.estado().ajustes.sons === false) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    let t0 = ctx.currentTime;
    for (const [f, dur] of notas) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0); o.stop(t0 + dur + .02);
      t0 += dur * .8;
    }
  } catch { /* sem áudio, sem problema */ }
}
export const somAcerto = () => tocar([[784, .12], [1175, .22]]);
export const somErro = () => tocar([[220, .18], [185, .26]], 'sine', .07);
export const somClique = () => tocar([[1400, .04]], 'square', .025);
export const somFim = () => tocar([[523, .12], [659, .12], [784, .12], [1047, .35]]);
export const somMundo = () => tocar([[523, .1], [659, .1], [784, .1], [1047, .14], [1319, .4]], 'triangle', .09);
