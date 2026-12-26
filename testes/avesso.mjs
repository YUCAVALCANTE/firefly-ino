// O avesso da placa (nível avançado) sem navegador: confere o conteúdo e a correção de verdade.
// 1) toda solução oficial e toda alternativa passa, em PT e EN, em vários sorteios;
// 2) todo erro típico falha com o SEU retorno; o começo entregue ao aluno ainda não passa;
// 3) textos nas duas línguas, dicas em degraus, etapa final de construir, prática como maioria;
// 4) posição e tamanho da opção certa sem padrão.
// Uso: node testes/avesso.mjs [a01 a07 ...]
import assert from 'node:assert/strict';
import { MISSOES } from '../conteudo/avesso/indice.js';
import { TOCAS } from '../conteudo/avesso/mapa.js';
import { PC, CEL } from '../js/avesso/tocas.js';
import { corrigirSketch, corrigirCircuito, corrigirNumeros, noIdioma } from '../js/avesso/corretor.js';
const so = process.argv.slice(2).filter(x => /^a\d\d$/.test(x)), missoes = MISSOES.filter(m => !so.length || so.includes(m.id));
let falhas = 0, ok = 0;
const ve = (c, msg) => { if (c) ok++; else { falhas++; console.log('  ✗', msg); } };
const par = (x, o) => ve(Array.isArray(x) && x.length === 2 && x.every(y => typeof y === 'string' && y.trim()), `falta uma língua em ${o}`);
export const codigoTipico = (e, t) => t.codigo ?? (t.troca || []).reduce((c, [a, b]) => { assert.ok(c.includes(a), `trecho não achado em ${e.id}: ${a}`); return c.replace(a, b); }, e.solucao);
const res = r => JSON.stringify({ tipo: r.tipo, linha: r.linha, msg: r.msg?.[0], provas: r.provas?.filter(p => !p.ok).map(p => p.nome[0]) });
const pos = [], maior = [];
ve(new Set(MISSOES.map(m => m.id)).size === MISSOES.length, 'ids repetidos'); ve(MISSOES.every((m, i) => m.n === i + 1), 'numeração');
for (const m of missoes) {
  const t0 = performance.now(), antes = falhas;
  par(m.titulo, m.id); par(m.resumo, m.id); m.caso.forEach((p, i) => par(p, `${m.id} caso ${i}`)); for (const k of ['limites', 'trabalho', 'ponte']) par(m.fim[k], `${m.id} fim.${k}`);
  for (const b of m.licao) { par(b.h, `${m.id} lição`); b.p.forEach(p => par(p, `${m.id} lição ${b.h[0]}`)); }
  ve(m.licao.some(b => b.lado?.codigo || b.lado?.fig), `${m.id}: falta exemplo`);
  ve(m.etapas.length >= 4 && m.etapas.length <= 6, `${m.id}: ${m.etapas.length} etapas`);
  ve(m.etapas.filter(e => ['sketch', 'circuito'].includes(e.tipo)).length > m.etapas.length / 2, `${m.id}: a prática precisa ser a maioria`);
  const ult = m.etapas.at(-1); ve(ult.final && ['sketch', 'circuito'].includes(ult.tipo), `${m.id}: a última etapa é construir ou consertar`);
  for (const e of m.etapas) {
    const o = `${m.id}.${e.id}`; par(e.titulo, o); e.texto.forEach(x => par(x, o)); ve(e.dicas.length >= 2, `${o}: 2 dicas`); e.dicas.forEach(d => par(d, o)); if (e.tipo !== 'escolha') par(e.certo, `${o} certo`);
    if (e.provas) e.provas.forEach(p => par(p.nome, `${o} prova`));
    if (e.tipo === 'escolha') {
      ve(e.opcoes.filter(x => x[2]).length === 1, `${o}: uma certa`); e.opcoes.forEach(x => { par(x[0], o); par(x[1], o); });
      const k = e.opcoes.findIndex(x => x[2]), tam = e.opcoes.map(x => x[0][0].length); pos.push(k); maior.push(tam[k] > Math.max(...tam.filter((_, i) => i !== k)) + 3);
    }
    if (e.tipo === 'numeros') {
      e.campos.forEach(c => { par(c.rotulo, o); (c.erros || []).forEach(([v, msg]) => { par(msg, o); ve(Math.abs(v - c.r) > (c.tol ?? 0), `${o}: erro previsto igual à certa`); }); });
      ve(corrigirNumeros(e, e.campos.map(c => String(c.r).replace('.', ','))).ok, `${o}: as respostas certas não passam`);
    }
    if (e.tipo === 'circuito') {
      for (const [i, s] of [e.solucao, ...(e.outras || [])].entries()) for (const sm of [3, 44, 505]) { const r = corrigirCircuito(e, s, 'pt', sm); ve(r.ok, `${o} solução ${i}: ${res(r)}`); if (!r.ok) break; }
      ve(!corrigirCircuito(e, {}, 'pt', 5).ok, `${o}: a montagem inicial já passa`);
      ve((e.tipicos || []).length >= 2, `${o}: faltam erros típicos`);
      (e.tipicos || []).forEach((t, i) => { const r = corrigirCircuito(e, t.m, 'pt', 5); ve(!r.ok && r.msg[0].includes(t.diz), `${o} típico ${i + 1} (${t.diz}): ${res(r)}`); if (!r.ok) par(r.msg, o); });
    }
    if (e.tipo === 'sketch') {
      for (const lang of ['pt', 'en']) {
        for (const [i, s] of [e.solucao, ...(e.outras || [])].entries()) { for (const sm of [3, 44, 505, 6066]) { const r = corrigirSketch(e, noIdioma(s, lang), lang, sm); ve(r.ok, `${o} solução ${i} [${lang}] sorteio ${sm}: ${res(r)}`); if (r.avisos.length && r.ok) ve(false, `${o} solução ${i}: aviso ${r.avisos[0].msg[0]}`); if (!r.ok) break; } }
        ve(!corrigirSketch(e, noIdioma(e.inicio, lang), lang, 9).ok, `${o}: o começo já passa`);
      }
      ve(!/[«»]/.test(noIdioma(e.solucao, 'en') + noIdioma(e.inicio, 'pt')), `${o}: marca de idioma sobrando`);
      ve((e.tipicos || []).length >= 1, `${o}: faltam erros típicos`);
      (e.tipicos || []).forEach((t, i) => { const r = corrigirSketch(e, noIdioma(codigoTipico(e, t), 'pt'), 'pt', 9); ve(!r.ok && r.msg[0].includes(t.diz), `${o} típico ${i + 1} (${t.diz}): ${res(r)}`); if (!r.ok) par(r.msg, o); });
    }
  }
  console.log(`${falhas === antes ? '✓' : '✗'} ${m.id} ${m.titulo[0]} (${m.etapas.length} etapas, ${Math.round(performance.now() - t0)} ms)`);
}
if (!so.length) {
  // a lista leve usada no início e no mapa diz o mesmo que cada missão
  const leve = m => JSON.stringify([m.id, m.n, m.mundo, m.min, m.titulo, m.resumo, m.etapas.map(e => e.id ?? e)]);
  ve(MISSOES.map(leve).join() === TOCAS.map(leve).join() && PC.tocas.length === 15 && CEL.tocas.length === 15, 'conteudo/avesso/mapa.js ou js/avesso/tocas.js desatualizado');
  for (const k of [0, 1, 2, 3]) ve(pos.filter(x => x === k).length <= Math.ceil(pos.length * .4), `a certa cai demais na posição ${k + 1}: ${pos}`);
  ve(maior.filter(Boolean).length <= pos.length * .4, `a certa é a mais longa em ${maior.filter(Boolean).length} de ${pos.length}`);
}
console.log(falhas ? `${falhas} problema(s), ${ok} certos` : `avesso: ${ok} verificações certas`);
process.exit(falhas ? 1 : 0);
