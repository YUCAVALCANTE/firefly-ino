// Firefly.ino: progresso e ajustes no localStorage, com versão. Junta o progresso local com o da conta.
const CHAVE = 'firefly-ino:v1';
const VERSAO = 1;

const novo = () => ({
  v: VERSAO,
  ajustes: { idioma: null, textoMaior: false, animacoes: null, sons: true, metricas: true },
  missoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], visto: false, diagnostico: {},
});

let E = novo(), disponivel = true, aoSalvar = () => {};
export function quandoSalvar(fn) { aoSalvar = fn; }

export function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      const j = JSON.parse(bruto);
      if (j && j.v === VERSAO) E = { ...novo(), ...j, ajustes: { ...novo().ajustes, ...j.ajustes } };
    }
  } catch { disponivel = false; }
  return E;
}
export function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch { disponivel = false; }
  aoSalvar();
}
export const armazenamentoOk = () => disponivel;
export const estado = () => E;
export const hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

// Só o que vai para a nuvem (ajustes ficam no aparelho)
export function progresso() {
  const { missoes, dias, meta, revisao, revisoes, visto, diagnostico } = E;
  return { v: VERSAO, missoes, dias, meta, revisao, revisoes, visto, diagnostico };
}

export function juntarProgresso(nuvem) {
  if (!nuvem || nuvem.v !== VERSAO) return;
  for (const [id, m] of Object.entries(nuvem.missoes || {})) {
    const l = E.missoes[id];
    if (!l) { E.missoes[id] = m; continue; }
    l.concluida = l.concluida || m.concluida;
    l.concluidaEm = Math.min(l.concluidaEm || Infinity, m.concluidaEm || Infinity);
    if (!isFinite(l.concluidaEm)) delete l.concluidaEm;
    l.xp = Math.max(l.xp || 0, m.xp || 0);
    l.semDica = l.semDica || m.semDica || false;
    l.passo = Math.max(l.passo || 0, m.passo || 0);
  }
  E.dias = [...new Set([...(nuvem.dias || []), ...E.dias])].sort((a, b) => a - b).slice(-400);
  if (!E.meta?.porSemana && nuvem.meta?.porSemana) E.meta = nuvem.meta;
  for (const [id, r] of Object.entries(nuvem.revisao || {})) {
    const l = E.revisao[id];
    if (!l || r.t > l.t) E.revisao[id] = r;
  }
  E.revisoes = [...new Set([...(nuvem.revisoes || []), ...(E.revisoes || [])])].sort((a, b) => a - b).slice(-400);
  E.visto = E.visto || nuvem.visto;
  E.diagnostico = { ...(nuvem.diagnostico || {}), ...E.diagnostico };
  salvar();
}

export function limparProgresso() { const aj = E.ajustes; E = novo(); E.ajustes = aj; salvar(); }

export function missao(id) {
  return E.missoes[id] || (E.missoes[id] = { concluida: false, passo: 0, xp: 0, semDica: false });
}
export function registrarAtividade() {
  const d = hoje();
  if (E.dias[E.dias.length - 1] !== d) E.dias.push(d);
}
export function salvarPasso(id, passo) { missao(id).passo = passo; E.ultima = id; salvar(); }
// Conclui a lição. Devolve o XP novo (jogar de novo só soma a diferença, se melhorou).
export function concluirMissao(id, xp, semDica) {
  const m = missao(id);
  const ganho = Math.max(0, xp - (m.xp || 0));
  if (!m.concluida) { m.concluida = true; m.concluidaEm = Date.now(); }
  m.xp = Math.max(m.xp || 0, xp);
  m.semDica = m.semDica || semDica;
  m.passo = 0;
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
export function definirMeta(n) { E.meta = { ...(E.meta || {}), porSemana: n }; salvar(); }
export function inicioDaSemana(d = hoje()) { return d - ((d + 3) % 7); }
export function diasNaSemana(d = hoje()) {
  const ini = inicioDaSemana(d);
  return E.dias.filter(x => x >= ini && x <= d).length;
}
