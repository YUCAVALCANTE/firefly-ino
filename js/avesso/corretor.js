// Firefly.ino, o avesso da placa: a prova. Roda o sketch ou resolve o circuito em mundos que o aluno não vê,
// com valores sorteados, e olha o COMPORTAMENTO (pinos, tempos, textos, tensões). Nenhum texto do código é comparado.
import { NOMES } from './nomes.js';
import { rodar, prepararFuncao } from './placa.js';
import { resolver, noTempo, falhas as queimas } from './circuito.js';

export function sorteio(semente) {
  let a = (semente * 2654435761) >>> 0 || 1;
  const r = () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = (x, y) => x + Math.floor(r() * (y - x + 1)); r.um = l => l[Math.floor(r() * l.length)]; r.entre = (x, y) => x + r() * (y - x);
  return r;
}
// «português|english» dentro do código: o mesmo sketch com nomes, textos e comentários no idioma da tela
const troca = s => s.replace(/[A-Za-z_]\w*/g, w => Object.hasOwn(NOMES, w) ? NOMES[w] : w);
const marcas = (x, lang) => String(x).replace(/«([^|»]*)\|([^»]*)»/g, (_, p, e) => lang === 'en' ? e : p);
export const noIdioma = (codigo, lang) => { const c = marcas(codigo, lang); return lang === 'en' ? c.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|#include[^\n]*)|([A-Za-z_]\w*)/g, (_, fica, nome) => fica ?? troca(nome)) : c; };
// textos: em inglês, os nomes entre crases seguem os do código (tópicos com barra ficam como estão)
export const tr = (x, lang) => { const y = Array.isArray(x) ? x[lang === 'en' ? 1 : 0] : x; if (typeof y !== 'string') return y; const z = marcas(y, lang); return lang === 'en' ? z.replace(/`[^`]*`/g, m => /["/=]/.test(m) ? m : troca(m)) : z; };
// ruído que se repete igual para a mesma semente: de -1 a 1, muda a cada chamada de instante diferente
export const ruido = (s = 1) => t => { const x = Math.sin((Math.floor(t * 20) + 1) * 12.9898 + s * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

// ---------- leitura do que aconteceu ----------
// trocas de um pino: [[ms, valor]...]
export const trocas = (r, p) => (r.pinos.get(p) || []).map(([t, v]) => [t / 1000, v]);
export const em = (r, p, ms) => { let v = 0; for (const [t, x] of r.pinos.get(p) || []) { if (t / 1000 > ms) break; v = x; } return v; };
export const subidas = (r, p) => { const o = []; let a = 0; for (const [t, v] of r.pinos.get(p) || []) { if (v > 0 && a === 0) o.push(t / 1000); a = v; } return o; };
export const descidas = (r, p) => { const o = []; let a = 0; for (const [t, v] of r.pinos.get(p) || []) { if (v === 0 && a > 0) o.push(t / 1000); a = v; } return o; };
export const ligado = (r, p, a, b) => { let s = 0, v = 0, t0 = a; for (const [tu, x] of r.pinos.get(p) || []) { const t = tu / 1000; if (t <= a) { v = x; continue; } if (t >= b) break; s += v * (t - t0); t0 = t; v = x; } return s + v * (b - t0); };
// vários pinos juntos: [{ a, b, v:'010' }] em ms; os instantes entre um digitalWrite e o seguinte (menos de 2 ms) somem
export const fases = (r, pinos, dur = r.t) => {
  const ts = [...new Set(pinos.flatMap(p => (r.pinos.get(p) || []).map(([t]) => t / 1000)))].sort((x, y) => x - y).concat(dur), o = []; let a = 0;
  for (const t of ts) { const v = pinos.map(p => em(r, p, a) > 0 ? 1 : 0).join(''); if (t - a >= 2) { const u = o[o.length - 1]; if (u && u.v === v) u.b = t; else o.push({ a: u ? u.b : a, b: t, v }); } a = t; }
  return o;
};
export const n1 = (x, lang, d = 1) => { const s = (Math.round(x * 10 ** d) / 10 ** d).toString(); return lang === 'en' ? s : s.replace('.', ','); };

const TOLERA_SEMPRE = new Set([]);

function rodaProva(etapa, prova, codigo, S) {
  const base = { placa: etapa.placa, ...(etapa.mundo ? etapa.mundo(S) : {}) };
  const cfg = { ...base, ...(typeof prova.cfg === 'function' ? prova.cfg(S, base) : prova.cfg || {}) };
  const r = rodar(codigo, cfg); r.S = S;
  if (r.erro) return { ok: false, r, tipo: r.erro.tipo, linha: r.erro.linha, msg: r.erro.msg };
  const grave = r.falhas.find(f => !f.leve); if (grave) return { ok: false, r, tipo: 'queimou', linha: grave.linha, msg: grave.msg };
  const tol = etapa.tolera || []; const leve = r.falhas.find(f => f.leve && !tol.includes(f.cod) && !TOLERA_SEMPRE.has(f.cod));
  if (leve) return { ok: false, r, tipo: 'falha', linha: leve.linha, msg: leve.msg };
  const vol = r.avisos.find(a => a.cod === 'volatile'); if (vol) return { ok: false, r, tipo: 'falha', linha: vol.linha, msg: vol.msg };
  if (r.preso && !tol.includes('preso')) return { ok: false, r, tipo: 'falha', linha: r.preso, msg: [`O programa ficou preso na linha ${r.preso} e o loop parou de girar.`, `The program got stuck on line ${r.preso} and loop stopped turning.`] };
  const m = prova.confere(r, S); if (m) return { ok: false, r, tipo: 'comportamento', msg: m };
  return { ok: true, r };
}

export function corrigirSketch(etapa, codigo, lang = 'pt', semente = Date.now() % 1e6) {
  const provas = [];
  if (etapa.funcao) {
    const h = prepararFuncao(codigo, { placa: etapa.placa });
    if (h.erro) return { ok: false, tipo: h.erro.tipo, linha: h.erro.linha, msg: h.erro.msg, provas: etapa.provas.map(p => ({ nome: p.nome, ok: false })), avisos: [] };
    const nome = noIdioma(tr(etapa.funcao.nome, lang), lang), as = h.P.assinatura(nome);
    if (!as) return { ok: false, tipo: 'compila', msg: [`Não achei a função \`${nome}\`. Mantenha o nome dela.`, `I couldn't find the function \`${nome}\`. Keep its name.`], provas: etapa.provas.map(p => ({ nome: p.nome, ok: false })), avisos: h.avisos };
    if (as.ps.length !== etapa.funcao.n) return { ok: false, tipo: 'compila', msg: [`\`${nome}\` precisa de ${etapa.funcao.n} parâmetro(s), como no começo.`, `\`${nome}\` needs ${etapa.funcao.n} parameter(s), as at the start.`], provas: etapa.provas.map(p => ({ nome: p.nome, ok: false })), avisos: h.avisos };
    let primeira = null;
    etapa.provas.forEach((p, i) => {
      const S = sorteio(semente + i * 101); let falhou = null; h.P.inicia(true);
      const f = (...a) => { const x = h.chama(nome, ...a); if (x.erro) { falhou = { ok: false, tipo: 'roda', linha: x.erro.linha, msg: x.erro.msg }; throw falhou; } return x.valor; };
      f.zera = () => h.P.inicia(true); f.outra = (nm, ...a) => { const x = h.chama(noIdioma(nm, lang), ...a); if (x.erro) { falhou = { ok: false, tipo: 'roda', linha: x.erro.linha, msg: x.erro.msg }; throw falhou; } return x.valor; };
      let res; try { const m = p.confere(f, S, h.M); res = m ? { ok: false, tipo: 'comportamento', msg: m } : { ok: true }; } catch (e) { if (!falhou) throw e; res = falhou; }
      provas.push({ nome: p.nome, ok: res.ok, msg: res.msg }); if (!res.ok && !primeira) primeira = res;
    });
    return { ok: !primeira, ...(primeira || {}), provas, avisos: h.avisos };
  }
  let primeira = null, vista = null;
  etapa.provas.forEach((p, i) => {
    if (primeira && ['compila', 'roda'].includes(primeira.tipo)) { provas.push({ nome: p.nome, ok: false, opc: p.opc }); return; }
    const x = rodaProva(etapa, p, codigo, sorteio(semente + i * 101));
    provas.push({ nome: p.nome, ok: x.ok, msg: x.msg, r: x.r, opc: p.opc }); if (!vista) vista = x; if (!x.ok && !p.opc && !primeira) { primeira = x; vista = x; }
  });
  // projeto aberto: as provas opcionais (opc) contam a partir de um mínimo; o aluno escolhe quais faz
  if (!primeira && etapa.minOpc) { const ops = provas.filter(p => p.opc), tem = ops.filter(p => p.ok).length; if (tem < etapa.minOpc) { const q = ops.find(p => !p.ok); primeira = { ok: false, tipo: 'comportamento', msg: [`O essencial está pronto. Faltam ${etapa.minOpc - tem} melhoria(s) à sua escolha. Por exemplo, em "${q.nome[0]}": ${q.msg?.[0] || ''}`, `The essentials are done. ${etapa.minOpc - tem} improvement(s) of your choice are missing. For example, in "${q.nome[1]}": ${q.msg?.[1] || ''}`] }; vista = { r: q.r }; } }
  return { ok: !primeira, ...(primeira || {}), provas, r: vista?.r, avisos: vista?.r?.avisos || [] };
}
// Roda sem corrigir: o mundo da primeira prova
export function experimentar(etapa, codigo, semente = 7) {
  const S = sorteio(semente), p = etapa.provas[0]; const base = { placa: etapa.placa, ...(etapa.mundo ? etapa.mundo(S) : {}) };
  return rodar(codigo, { ...base, ...(typeof p.cfg === 'function' ? p.cfg(S, base) : p.cfg || {}) });
}

// ---------- circuito ----------
// monta: { id: { n:[trilha|null...], v: valor } } por cima das peças da etapa
export function pecasDe(etapa, monta = {}) {
  return etapa.pecas.map(p => {
    const m = monta[p.id] || {}, q = { ...p, n: m.n || p.n }; const val = m.v ?? p.v;
    if (p.t === 'resistor') q.r = val; else if (p.t === 'capacitor') q.c = val; else if (p.t === 'npn' || p.t === 'nmos') q.m = val; else if (p.t === 'diodo' && val) q.m = val; else if (p.t === 'fonte') q.v = val;
    return q;
  });
}
export function bancada(etapa, monta) {
  const ps = pecasDe(etapa, monta), usa = ps.filter(p => p.n.every(x => x != null)); const curtas = ps.filter(p => p.n.length === 2 && p.n[0] != null && p.n[0] === p.n[1]);
  const par = c => c?.par ? etapa.trilhas.filter(t => !etapa.fixas({}).some(p => p.t === 'fonte' || p.t === 'pino' ? p.n[0] === t : false) && t !== 'GND').map(t => ({ id: `cp_${t}`, t: 'capacitor', n: [t, 'GND'], c: 1e-9 })) : []; // capacitância das trilhas: segura o pico num valor finito
  const fixas = c => [...etapa.fixas(c || {}).map(p => ({ ...p })), ...par(c)];
  const lim = { iPino: etapa.placa === 'esp32' ? .04 : .04, vPino: etapa.entradas };
  return {
    pecas: ps, curtas, usa, val: id => { const p = ps.find(x => x.id === id); return p.r ?? p.c ?? p.m ?? p.v; }, solta: id => ps.find(x => x.id === id).n.some(x => x == null),
    dc(caso) { const t = [...fixas(caso), ...usa], r = resolver(t); return { ...r, f: queimas(t, r, lim) }; },
    fraco(id, beta, caso) { return resolver([...fixas(caso), ...usa.map(p => p.id === id ? { ...p, beta } : p)]); }, // o mesmo transistor, com o pior ganho da folha
    sem(id, caso) { return resolver([...fixas(caso), ...usa.filter(p => p.id !== id)]); }, // tira uma peça da placa e mede de novo
    tempo(caso, op) { const t = [...fixas(caso), ...usa]; const r = noTempo(t, op); return { ...r, f: queimas(t, { V: r.max, I: r.imax }, lim) }; },
  };
}
export function corrigirCircuito(etapa, monta, lang = 'pt', semente = Date.now() % 1e6) {
  const b = bancada(etapa, monta), provas = []; let primeira = null;
  etapa.provas.forEach((p, i) => { const m = p.confere(b, sorteio(semente + i * 101)); provas.push({ nome: p.nome, ok: !m, msg: m || undefined }); if (m && !primeira) primeira = m; });
  return { ok: !primeira, tipo: primeira?.tipo || (primeira ? 'comportamento' : null), msg: primeira || undefined, provas, avisos: [] };
}

// ---------- contas e julgamento ----------
export const lerNumero = s => { const x = String(s).trim().replace(/\s/g, ''); const y = /,/.test(x) && /\./.test(x) ? (x.lastIndexOf(',') > x.lastIndexOf('.') ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, '')) : x.replace(',', '.'); return /^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(y) ? parseFloat(y) : NaN; };
export function corrigirNumeros(etapa, vals) {
  let primeira = null;
  const provas = etapa.campos.map((c, i) => {
    const v = lerNumero(vals[i] ?? ''), tol = c.tol ?? 0; let msg = null;
    if (!Number.isFinite(v)) msg = ['Escreva um número neste campo, como 220 ou 2,5.', 'Write a number in this field, like 220 or 2.5.'];
    else if (Math.abs(v - c.r) > tol + 1e-9) { msg = (c.erros || []).find(([e]) => Math.abs(v - e) <= Math.max(tol, Math.abs(e) * .01) + 1e-9)?.[1] || c.errado || (Math.abs(v - c.r) < Math.abs(c.r) * .1 ? ['Está perto: confira o arredondamento.', 'Close: check the rounding.'] : ['Este valor não bate. Refaça a conta com as unidades escritas.', 'This value does not match. Redo the calculation writing the units.']); }
    if (msg && !primeira) primeira = msg; return { nome: c.rotulo, ok: !msg, msg };
  });
  return { ok: !primeira, msg: primeira || undefined, provas };
}
export const corrigirEscolha = (etapa, k) => { const o = etapa.opcoes[k]; return { ok: !!o[2], msg: o[1], provas: [] }; };
