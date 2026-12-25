// Firefly.ino, o avesso da placa: a oficina roda os sketches numa linha separada (Web Worker), para a página não
// travar com um programa pesado. Aqui também se corta o resultado para só o que a tela mostra.
import { MISSOES } from '../../conteudo/avesso/indice.js';
import { corrigirSketch } from './corretor.js';

const corte = (l, n = 4000) => l.length > n ? l.slice(0, n) : l;
function enxuga(r) {
  if (!r?.pinos) return null;
  const g = r.log || {};
  return {
    t: r.t, pinos: new Map([...r.pinos].map(([p, l]) => [p, corte(l)])), leituras: new Map([...(g.leituras || [])].map(([p, l]) => [p, corte(l)])),
    linhas: (r.linhas || []).slice(-300), mqtt: (r.broker?.recebidas || []).slice(0, 200), sonos: (g.sonos || []).slice(0, 300), resets: (g.resets || []).slice(0, 100),
    conexoes: (g.conexoes || []).slice(0, 100), voltas: r.voltas, maiorVolta: r.maiorVolta,
  };
}
export function conferir({ missao, etapa, codigo, lang, semente }) {
  const e = MISSOES.find(m => m.id === missao).etapas.find(x => x.id === etapa);
  const r = corrigirSketch(e, codigo, lang, semente);
  return { ok: r.ok, tipo: r.tipo, linha: r.linha, msg: r.msg, avisos: r.avisos || [], provas: r.provas.map(p => ({ nome: p.nome, ok: p.ok, msg: p.msg, opc: p.opc, run: enxuga(p.r) })) };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ev => { try { self.postMessage({ res: conferir(ev.data) }); } catch (e) { self.postMessage({ falhou: String(e?.stack || e) }); } };
}
