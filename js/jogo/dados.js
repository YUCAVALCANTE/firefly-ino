// Firefly.ino: carrega o conteúdo (gerado por ferramentas/gerar_conteudo.py) e responde perguntas sobre o progresso.
import * as E from './estado.js';

let MUNDOS = null;
const cache = new Map();
const V = '2';
export async function carregarMundos() {
  if (MUNDOS) return MUNDOS;
  const r = await fetch(`conteudo/mundos.json?v=${V}`);
  if (!r.ok) throw new Error('mundos');
  MUNDOS = await r.json();
  return MUNDOS;
}
export const mundos = () => MUNDOS || [];
export async function licao(id) {
  if (cache.has(id)) return cache.get(id);
  const p = fetch(`conteudo/licoes/${id}.json?v=${V}`).then(r => { if (!r.ok) throw new Error(id); return r.json(); });
  cache.set(id, p);
  p.catch(() => cache.delete(id));
  return p;
}
export const todasLicoes = () => mundos().flatMap(m => m.licoes.map(l => ({ ...l, mundo: m })));
export const totalLicoes = () => todasLicoes().length;
export const mundoDe = id => mundos().find(m => m.licoes.some(l => l.id === id));
export const feita = id => !!E.estado().missoes[id]?.concluida;
export const mundoFeito = m => m.licoes.every(l => feita(l.id));
// Mundo aberto: o primeiro sempre; os outros quando o anterior está aceso ou foi vencido no "Já sei um pouco"
export function mundoAberto(m) {
  const i = mundos().indexOf(m);
  if (i <= 0) return true;
  const ant = mundos()[i - 1];
  return mundoFeito(ant) || !!E.estado().diagnostico[ant.n];
}
export function licaoAberta(id) {
  const m = mundoDe(id);
  if (!m || !mundoAberto(m)) return false;
  const i = m.licoes.findIndex(l => l.id === id);
  return i === 0 || feita(m.licoes[i - 1].id) || !!E.estado().diagnostico[m.n];
}
// A próxima lição a fazer (a primeira aberta e não concluída)
export function proxima() {
  return todasLicoes().find(l => !feita(l.id) && licaoAberta(l.id)) || null;
}
export const mundosAcesos = () => mundos().filter(mundoFeito).length;
