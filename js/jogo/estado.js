// Firefly.ino: progresso e ajustes no localStorage, com versão. Junta o progresso local com o da conta.
const CHAVE = 'firefly-ino:v1';
const VERSAO = 1;

const novo = () => ({
  v: VERSAO,
  ajustes: { idioma: null, textoMaior: false, animacoes: null, sons: true, metricas: true },
  missoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], visto: false, diagnostico: {},
  avesso: {}, // nível avançado (O Avesso da Placa): fora da ordem, do XP, da porcentagem e do certificado
});

let E = novo(), disponivel = true, aoSalvar = () => {};
export function quandoSalvar(fn) { aoSalvar = fn; }

// ---------- o progresso não se perde por causa de outra aba, de outro aparelho ou de outra pessoa ----------
// O que vem do aparelho ou da conta pode estar estragado por dentro: cada campo volta ao tipo certo em vez de travar o jogo.
const GAVETAS = ['missoes', 'avesso']; // onde ficam as fichas do que a pessoa fez
const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const fichas = o => Object.fromEntries(Object.entries(objeto(o)).filter(([, f]) => f && typeof f === 'object'));
function arrumar(j) {
  const n = novo(), r = { ...n, ...j, ajustes: { ...n.ajustes, ...objeto(j.ajustes) } };
  for (const [k, p] of Object.entries(n)) {
    if (Array.isArray(p)) r[k] = Array.isArray(r[k]) ? r[k] : [];
    else if (p && typeof p === 'object') r[k] = objeto(r[k]);
    else if (typeof p === 'number') r[k] = Number(r[k]) || 0;
  }
  for (const g of [...GAVETAS, 'revisao']) r[g] = fichas(r[g]);
  r.dias = r.dias.filter(Number.isFinite);
  return r;
}

// Duas abas gravam no mesmo lugar: antes de gravar, o que a outra aba escreveu é lido e juntado.
let gravado = null, aoVirDeFora = () => {};
export function quandoVierDeFora(fn) { aoVirDeFora = fn; }
function doAparelho() {
  const bruto = localStorage.getItem(CHAVE);
  if (!bruto || bruto === gravado) return null;
  gravado = bruto;
  try { const j = JSON.parse(bruto); return j && j.v === VERSAO ? arrumar(j) : null; } catch { return null; }
}
function juntarAparelho(ajustes) {
  const d = doAparelho();
  if (!d) return false;
  if ((d.limpo || 0) > (E.limpo || 0)) { const aj = E.ajustes; E = d; if (!ajustes) E.ajustes = aj; return true; } // a outra aba apagou tudo
  if ((d.limpo || 0) < (E.limpo || 0)) return false; // quem apagou foi esta aba
  juntar(d);
  E.zero = Math.max(E.zero || 0, d.zero || 0);
  for (const k of Object.keys(d)) E[k] ??= d[k];
  if (ajustes) E.ajustes = d.ajustes;
  return true;
}

export function carregar() {
  try { const d = doAparelho(); if (d) E = d; } catch { disponivel = false; }
  globalThis.addEventListener?.('storage', ev => { if (ev.key !== CHAVE || !ev.newValue) return; try { if (juntarAparelho(true)) aoVirDeFora(); } catch { /* sem armazenamento */ } });
  return E;
}
function gravar() {
  try { juntarAparelho(); const x = JSON.stringify(E); localStorage.setItem(CHAVE, x); gravado = x; disponivel = true; } catch { disponivel = false; globalThis.dispatchEvent?.(new Event('sem-guardar')); }
}
export function salvar() { gravar(); aoSalvar(); }
export const armazenamentoOk = () => disponivel;
export const estado = () => E;
export const hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

// Só o que vai para a nuvem (ajustes ficam no aparelho)
export function progresso() {
  const { missoes, dias, meta, revisao, revisoes, visto, diagnostico, avesso, zero } = E;
  return { v: VERSAO, missoes, dias, meta, revisao, revisoes, visto, diagnostico, avesso, ...(zero ? { zero } : {}) };
}

function juntar(nuvem) {
  for (const [id, m] of Object.entries(nuvem.missoes || {})) {
    const l = E.missoes[id];
    if (!l) { E.missoes[id] = m; continue; }
    l.concluida = l.concluida || m.concluida;
    l.concluidaEm = Math.min(l.concluidaEm || Infinity, m.concluidaEm || Infinity);
    if (!isFinite(l.concluidaEm)) delete l.concluidaEm;
    l.xp = Math.max(l.xp || 0, m.xp || 0);
    l.semDica = l.semDica || m.semDica || false;
    juntarPasso(l, m);
  }
  E.dias = [...new Set([...(nuvem.dias || []), ...E.dias])].sort((a, b) => a - b).slice(-400);
  if ((nuvem.meta?.em || 0) > (E.meta?.em || 0) || (!E.meta?.em && !E.meta?.porSemana && nuvem.meta?.porSemana)) E.meta = nuvem.meta;
  for (const [id, r] of Object.entries(nuvem.revisao || {})) {
    const l = E.revisao[id];
    if (!l || r.t > l.t) E.revisao[id] = r;
  }
  E.revisoes = [...new Set([...(nuvem.revisoes || []), ...(E.revisoes || [])])].sort((a, b) => a - b).slice(-400);
  E.visto = E.visto || nuvem.visto;
  E.diagnostico = { ...(nuvem.diagnostico || {}), ...E.diagnostico };
  juntarAvesso(nuvem.avesso);
}

// Junta o progresso da conta com o deste aparelho sem perder nada dos dois lados. Só um "apagar" pedido na própria conta,
// mais novo que o outro lado, vale por cima. Grava no aparelho sem pedir outro envio.
export function juntarProgresso(nuvem, dono) {
  if (dono && E.dono && E.dono !== dono) trocarDeDono();
  if (nuvem && nuvem.v === VERSAO) {
    const n = arrumar(nuvem), mesma = !!dono && E.dono === dono, zn = n.zero || 0, zl = E.zero || 0;
    if (mesma && zn > zl) { const { ajustes, limpo } = E, depois = feitasDepois(zn); E = { ...n, ajustes, limpo }; juntar(depois); }
    else juntar(mesma && zl > zn ? feitasDepois(zl, n) : n); // apagado aqui: da conta, só vale o que veio depois
    E.zero = mesma ? Math.max(zn, zl) : zn;
  }
  if (dono) { E.dono = dono; retomarGuardado(dono); }
  gravar();
}
// Aparelho dividido: quem saiu sem conseguir subir deixou o progresso aqui. Se entra outra pessoa, ele não se mistura com o dela:
// fica guardado à parte e volta quando o dono entrar de novo.
const lugarDe = dono => `${CHAVE}:guardado:${dono}`;
function trocarDeDono() {
  try { localStorage.setItem(lugarDe(E.dono), JSON.stringify(progresso())); } catch { /* sem espaço */ }
  try { localStorage.removeItem(RASCUNHO); } catch { /* sem armazenamento */ }
  E = { ...novo(), ajustes: { ...E.ajustes, nome: '' }, limpo: Math.max(Date.now(), (E.limpo || 0) + 1) };
}
function retomarGuardado(dono) {
  try {
    const g = JSON.parse(localStorage.getItem(lugarDe(dono)) || 'null');
    if (!g) return;
    const n = arrumar(g), z = E.zero || 0;
    juntar(z > (n.zero || 0) ? feitasDepois(z, n) : n); localStorage.removeItem(lugarDe(dono));
  } catch { /* estragado ou sem armazenamento */ }
}
// O progresso foi apagado em outro aparelho. O que é de antes some junto; o que foi feito depois fica.
function feitasDepois(t, de = E) {
  const r = novo();
  for (const g of GAVETAS) for (const [id, m] of Object.entries(de[g] || {})) {
    if (m.concluida && (m.concluidaEm || m.em || 0) > t) { r[g][id] = m; continue; }
    const etapas = Object.fromEntries(Object.entries(objeto(m.etapas)).filter(([, e]) => (e?.em || 0) > t));
    if (Object.keys(etapas).length || (m.passoEm || 0) > t) r[g][id] = { ...m, ...(m.etapas ? { etapas } : {}), concluida: false, concluidaEm: undefined, nota: undefined, xp: 0 };
  }
  return r;
}
// O passo em que a pessoa parou: vale o mais recente, para uma missão terminada não voltar ao meio.
function juntarPasso(l, m) {
  const tl = l.passoEm || 0, tm = m.passoEm || 0;
  if (tm > tl) { l.passo = m.passo || 0; l.passoEm = tm; return true; }
  if (tm === tl && (m.passo || 0) > (l.passo || 0)) { l.passo = m.passo; return true; }
  return false;
}

// Esvazia o aparelho. Com dono (quem está na conta), marca também a conta, e o vazio vale por cima do que está lá.
export function limparProgresso(dono) {
  const aj = E.ajustes, agora = Math.max(Date.now(), (E.limpo || 0) + 1);
  E = { ...novo(), ajustes: aj, limpo: agora };
  if (dono) { E.zero = agora; E.dono = dono; }
  try { localStorage.removeItem(RASCUNHO); } catch { /* sem armazenamento */ }
  salvar();
}

// ---------- nível avançado ----------
// Guarda só etapas feitas e missões concluídas ({ a05: { feitas: ['e1'], concluida, em } }). Nada daqui entra em
// missoes, dias, XP, conquistas ou certificado. Os rascunhos (código, circuito) ficam numa chave só do aparelho.
const RASCUNHO = 'firefly-ino:avesso';
const ehObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
function juntarAvesso(nuvem) {
  if (!ehObj(E.avesso)) E.avesso = {};
  if (!ehObj(nuvem)) return;
  for (const [id, n] of Object.entries(nuvem)) {
    if (!ehObj(n)) continue;
    const l = avancada(id);
    l.feitas = [...new Set([...l.feitas, ...(Array.isArray(n.feitas) ? n.feitas : [])])].sort();
    if (n.concluida) { l.concluida = true; l.em = Math.min(l.em || Infinity, n.em || Date.now()); }
  }
}
export function avancada(id) {
  if (!ehObj(E.avesso)) E.avesso = {};
  const m = E.avesso[id];
  if (!ehObj(m)) return E.avesso[id] = { feitas: [], concluida: false };
  if (!Array.isArray(m.feitas)) m.feitas = [];
  return m;
}
export const avancadaFeita = id => !!E.avesso?.[id]?.concluida;
// Marca a etapa; devolve true quando ela completa a missão pela primeira vez
export function fazerEtapa(id, etapa, todas) {
  const m = avancada(id);
  if (!m.feitas.includes(etapa)) m.feitas = [...m.feitas, etapa].sort();
  const agora = !m.concluida && todas.every(e => m.feitas.includes(e));
  if (agora) { m.concluida = true; m.em = Date.now(); }
  salvar();
  return agora;
}
const rascunhos = () => { try { const j = JSON.parse(localStorage.getItem(RASCUNHO)); return ehObj(j) ? j : {}; } catch { return {}; } };
export const rascunho = chave => rascunhos()[chave];
export function guardarRascunho(chave, valor) {
  try { const r = rascunhos(); if (valor == null) delete r[chave]; else r[chave] = valor; localStorage.setItem(RASCUNHO, JSON.stringify(r)); } catch { /* sem armazenamento */ }
}

export function missao(id) {
  return E.missoes[id] || (E.missoes[id] = { concluida: false, passo: 0, xp: 0, semDica: false });
}
export function registrarAtividade() {
  const d = hoje();
  if (E.dias[E.dias.length - 1] !== d) E.dias.push(d);
}
export function salvarPasso(id, passo) { const f = missao(id); f.passo = passo; f.passoEm = Date.now(); E.ultima = id; salvar(); }
// Conclui a lição. Devolve o XP novo (jogar de novo só soma a diferença, se melhorou).
export function concluirMissao(id, xp, semDica) {
  const m = missao(id);
  const ganho = Math.max(0, xp - (m.xp || 0));
  if (!m.concluida) { m.concluida = true; m.concluidaEm = Date.now(); }
  m.xp = Math.max(m.xp || 0, xp);
  m.semDica = m.semDica || semDica;
  m.passo = 0; m.passoEm = Date.now();
  registrarAtividade();
  salvar();
  return ganho;
}
export function marcarVisto() { E.visto = true; salvar(); }
// "Já sei um pouco": mundo testado e dominado fica liberado (não conta como concluído para o certificado)
export function marcarDiagnostico(mundo) { E.diagnostico[mundo] = true; registrarAtividade(); salvar(); }
export function ajustar(chave, valor) { E.ajustes[chave] = valor; salvar(); }

export const xpTotal = () => Object.values(E.missoes).reduce((a, m) => a + (m.xp || 0), 0) + (E.revisoes?.length || 0) * 5;
// Nível: cada nível pede 60 XP a mais que o anterior (60, 120, 180...)
export function nivel(xp = xpTotal()) {
  let n = 1, falta = 60, base = 0;
  while (xp >= base + falta) { base += falta; n++; falta = 60 * n; }
  return { n, dentro: xp - base, precisa: falta };
}
export function sequencia() {
  const d = hoje(), dias = new Set(E.dias);
  let n = 0, x = dias.has(d) ? d : d - 1;
  while (dias.has(x)) { n++; x--; }
  return n;
}

// ---------- revisão espaçada (caixas de Leitner) e meta semanal ----------
export function responderRevisao(item, acertou) {
  const r = E.revisao[item];
  const b = acertou ? Math.min((r?.b ?? 0) + 1, 5) : 0;
  E.revisao[item] = { b, t: hoje() };
  salvar();
}
export function concluirRevisao() {
  const d = hoje();
  if (!E.revisoes.includes(d)) E.revisoes.push(d);
  registrarAtividade();
  salvar();
}
export function definirMeta(n) { E.meta = { ...(E.meta || {}), porSemana: n, em: Date.now() }; salvar(); }
export function inicioDaSemana(d = hoje()) { return d - ((d + 3) % 7); }
export function diasNaSemana(d = hoje()) {
  const ini = inicioDaSemana(d);
  return E.dias.filter(x => x >= ini && x <= d).length;
}
