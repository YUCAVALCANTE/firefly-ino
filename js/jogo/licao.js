// Firefly.ino: a lição em tela focada. Passos: ideia (explicação com figura), escolha, numero, peca (laboratório:
// a peça escolhida entra no circuito simulado e a figura mostra o que acontece), lacunas (código com espaços),
// ordenar. O último passo é um caso novo (transferência). Dicas em degraus em cada exercício.
import { aindaFechada } from './cuidados.js';
import { t, tx, L, num } from './i18n.js';
import { h, rico, codigo, anunciar } from './ui.js';
import * as E from './estado.js';
import * as D from './dados.js';
import { figura, simularCircuito, ohms, descrever, iconePeca } from './arte.js';
import { firefly, retrato, nomeQuem } from './mascote.js';
import { abrirFoco, fecharFoco } from './foco.js';
import { somAcerto, somErro, somClique, somFim, somMundo } from './sons.js';
import { vozDoBicho } from './voz.js';
import { ev } from './metricas.js';
import { conquistas, avisoNovas } from './conquistas.js';

const kicker = (m, extra) => h('p', { class: 'etiqueta-kicker' }, `${t('mundoN', { n: String(m.n).padStart(2, '0') })} · ${tx(m.nome)}${extra ? ` · ${extra}` : ''}`);

function palcoDe(fig, ato, classe = '') {
  // passo sem figura: o palco do ato com a Firefly pairando, para a tela nunca virar só formulário
  if (!fig) return h('figure', { class: `palco palco-so ${classe}` }, figura({ tipo: 'cena', objetos: ['fungos'], alt: L('A Firefly sobre os cogumelos que brilham no chão da mata.', 'Firefly over the glowing mushrooms on the forest floor.') }, ato), firefly({ voo: false }).el);
  const el = figura(fig, ato);
  if (!el) return null;
  // tela estreita: o circuito fica legível em tamanho maior e a moldura rola de lado (rolável também pelo teclado)
  const estreita = fig.tipo !== 'cena' && matchMedia('(max-width: 440px)').matches;
  // no circuito em série o céu não conta nada: recorta a faixa da placa para sobrar espaço às respostas
  if (estreita && fig.tipo === 'circuito' && !fig.medidor) el.setAttribute('viewBox', '0 112 640 188');
  const fg = h('figure', { class: `palco ${classe}${estreita ? ' zoom' : ''}`, ...(estreita ? { tabindex: '0' } : {}) }, el);
  return estreita ? h('div', { class: 'zoom-env' }, fg, h('p', { class: 'zoom-dica', 'aria-hidden': 'true' }, L('↔ deslize', '↔ swipe'))) : fg;
}

export async function abrirLicao(raiz, id, { aoSair } = {}) {
  const m = D.mundoDe(id);
  const meta = m?.licoes.find(l => l.id === id);
  if (!m || !meta) { location.hash = '#/'; return; }
  if (!D.licaoAberta(id)) { aindaFechada(); location.replace(`#/mundo/${m.n}`); return; }
  const L0 = await D.licao(id);
  const passos = [...L0.passos, ...(L0.transf ? [{ ...L0.transf, transf: true }] : [])];
  const total = passos.length;
  const F = abrirFoco(raiz, { fechar: `#/mundo/${m.n}` });
  const reg = E.missao(id);
  let i = Math.min(reg.passo || 0, total - 1);
  let dicasUsadas = 0, primeiraCerta = 0, exercicios = 0;
  ev('licao_inicio', { licao: id });

  function mostrar() {
    F.progresso(i, total);
    E.salvarPasso(id, i);
    const p = passos[i];
    F.corpo.replaceChildren();
    F.rodape.replaceChildren();
    window.scrollTo(0, 0);
    if (p.tipo === 'ideia') return ideia(p);
    return exercicio(p);
  }

  function botao(rotulo, acao, { desab = false } = {}) {
    const b = h('button', { class: 'btn btn-luz btn-largo', type: 'button', onclick: acao }, rotulo);
    if (desab) b.disabled = true;
    F.rodape.replaceChildren(b);
    return b;
  }
  const avancar = () => { somClique(); if (++i >= total) fim(); else mostrar(); };

  function ideia(p) {
    const quem = p.quem || 'firefly';
    F.corpo.append(
      palcoDe(p.fig, m.ato, 'alto'),
      h('section', { class: 'folha papel', 'aria-labelledby': 'tit-passo' },
        kicker(m),
        h('div', { class: 'quem' }, retrato(quem), h('span', { class: 'etiqueta-kicker' }, nomeQuem(quem))),
        h('h1', { id: 'tit-passo', tabindex: '-1' }, tx(p.titulo)),
        ...(p.texto || []).map(par => rico(par)),
        p.lista ? h('ul', {}, p.lista.map(x => rico(x, 'li'))) : null,
        p.codigo ? codigo(p.codigo) : null));
    botao(t('continuarBtn'), avancar);
    focarTitulo();
  }

  function exercicio(p) {
    exercicios++;
    let tentativas = 0, dicaN = 0, resolvido = false;
    const caixaFig = h('div');
    const desenhar = f => caixaFig.replaceChildren(palcoDe(f, m.ato) || '');
    desenhar(p.fig);
    const retornoEl = h('div', { 'aria-live': 'polite' });
    const dicasEl = h('div', { class: 'dicas' });
    const dicas = p.dicas || [];
    const btnDica = dicas.length ? h('button', { class: 'dica-btn', type: 'button', onclick: () => {
      if (dicaN >= dicas.length) return;
      dicasUsadas++;
      dicasEl.append(h('div', { class: 'dica' }, retrato('firefly'), h('div', { class: 'papel' }, h('p', { class: 'etiqueta-kicker' }, t('dicaN', { n: dicaN + 1 })), rico(dicas[dicaN]))));
      dicaN++;
      rotDica();
      anunciar(tx(dicas[dicaN - 1]));
      dicasEl.lastChild.scrollIntoView({ block: 'nearest', behavior: document.documentElement.classList.contains('anim') ? 'smooth' : 'auto' });
    } }, h('i', { 'aria-hidden': 'true' }), h('span')) : null;
    const rotDica = () => { if (!btnDica) return; btnDica.lastChild.textContent = dicaN >= dicas.length ? t('semDicas') : dicaN === 0 ? t('dica') : t('dicaMais', { n: dicas.length - dicaN }); btnDica.disabled = dicaN >= dicas.length; };
    rotDica();

    const ctl = controles(p, { aoMudar: pronto => { if (!resolvido) bVer.disabled = !pronto; }, desenhar });
    F.corpo.append(caixaFig,
      h('section', { class: 'folha papel', 'aria-labelledby': 'tit-passo' },
        kicker(m, p.transf ? t('casoNovo') : null),
        h('h1', { id: 'tit-passo', tabindex: '-1' }, tx(p.pergunta)),
        ...(p.contexto ? [rico(p.contexto)] : []),
        p.codigo && p.tipo !== 'lacunas' ? codigo(p.codigo) : null,
        p.transf ? h('p', { class: 'small' }, t('casoNovoTx')) : null),
      ctl.el, retornoEl, btnDica, dicasEl);

    const bVer = botao(t('verificar'), () => {
      if (resolvido) return avancar();
      const r = ctl.conferir();
      if (r == null) return;
      tentativas++;
      ev('resposta', { licao: id, exercicio: `${id}.${p.transf ? 'T' : i}`, acertou: r.ok, detalhe: r.ok ? null : r.motivo });
      const ff = firefly({ voo: false });
      if (r.ok) {
        resolvido = true;
        if (tentativas === 1) primeiraCerta++;
        somAcerto();
        ctl.travar?.();
        if (btnDica) btnDica.hidden = true; // depois do acerto não faz sentido pedir dica
        if (p.figOk) desenhar(p.figOk);
        retornoEl.replaceChildren(h('div', { class: 'retorno ok', role: 'status' }, ff.el, h('div', { class: 'papel' }, h('p', { class: 'retorno-titulo' }, r.titulo || t('certo')), r.texto ? rico(r.texto) : null, rico(p.explica))));
        requestAnimationFrame(() => ff.reagir('feliz'));
        bVer.textContent = t('continuarBtn');
        if (p.transf) ev('desafio_ok', { licao: id });
      } else {
        somErro();
        retornoEl.replaceChildren(h('div', { class: 'retorno nao', role: 'alert' }, ff.el, h('div', { class: 'papel' }, h('p', { class: 'retorno-titulo' }, r.titulo || t('quase')), r.texto ? rico(r.texto) : null)));
        requestAnimationFrame(() => ff.reagir('pensa'));
        // depois de dois erros a dica vem sozinha
        if (tentativas >= 2 && btnDica && dicaN < dicas.length) btnDica.click();
      }
      retornoEl.scrollIntoView({ block: 'nearest', behavior: document.documentElement.classList.contains('anim') ? 'smooth' : 'auto' });
    }, { desab: true });
    focarTitulo();
  }

  function fim() {
    const xp = 20 + 5 * primeiraCerta + (dicasUsadas === 0 ? 10 : 0);
    const mundoAntes = D.mundoFeito(m), antes = new Set(conquistas().filter(c => c.ganha).map(c => c.id));
    const ganho = E.concluirMissao(id, xp, dicasUsadas === 0);
    const acendeu = !mundoAntes && D.mundoFeito(m);
    ev('licao_fim', { licao: id });
    F.progresso(total, total);
    if (acendeu) somMundo(); else somFim();
    const ff = firefly({ voo: true });
    setTimeout(() => { if (ff.el.isConnected) vozDoBicho(); }, 1700); // depois da música, o bicho comemora
    const prox = D.proxima();
    F.corpo.replaceChildren(h('section', { class: 'fim-licao', 'aria-labelledby': 'tit-passo' },
      h('figure', { class: 'palco cena-fim' }, figura({ tipo: 'cena', objetos: ['leds'], alt: L('Três LEDs acesos em série numa bateria de 9 V, com um resistor de 180 Ω.', 'Three LEDs lit in series on a 9 V battery, with a 180 Ω resistor.') }, m.ato), ff.el),
      h('h1', { id: 'tit-passo', tabindex: '-1' }, acendeu ? t('mundoAceso', { n: m.n }) : t('fimTitulo')),
      acendeu ? h('p', {}, t('mundoAcesoTx')) : null,
      h('p', { class: 'xp', 'aria-label': `${ganho} XP` }, t('fimXp', { n: ganho })),
      avisoNovas(conquistas().filter(c => c.ganha && !antes.has(c.id))),
      h('div', { class: 'papel resumo' }, h('p', { class: 'etiqueta-kicker' }, t('fimRegra')), rico(L0.regra),
        L0.termos?.length ? h('ul', {}, L0.termos.map(x => h('li', {}, h('strong', {}, tx(x.t)), ': ', tx(x.d)))) : null)));
    requestAnimationFrame(() => ff.reagir('feliz'));
    const b1 = h('a', { class: 'btn btn-papel', href: `#/mundo/${m.n}` }, t('fimMapa'));
    const b2 = prox ? h('a', { class: 'btn btn-luz', href: `#/licao/${prox.id}` }, t('fimProxima')) : null;
    F.rodape.replaceChildren(b1, ...(b2 ? [b2] : []));
    focarTitulo();
    anunciar(`${t('fimTitulo')}. ${t('fimXp', { n: ganho })}`);
  }

  mostrar();
  return () => { fecharFoco(); aoSair?.(); };
}

function focarTitulo() {
  requestAnimationFrame(() => document.getElementById('tit-passo')?.focus({ preventScroll: true }));
}

// ---------------- controles de cada tipo de exercício ----------------
function controles(p, ctx) {
  switch (p.tipo) {
    case 'escolha': return escolha(p, ctx);
    case 'peca': return peca(p, ctx);
    case 'numero': return numero(p, ctx);
    case 'lacunas': return lacunas(p, ctx);
    case 'ordenar': return ordenar(p, ctx);
    default: return { el: h('div'), conferir: () => ({ ok: true }) };
  }
}

// Opções como etiquetas penduradas na vareta de cobre (radiogroup acessível)
function grupoOpcoes(opcoes, rotulo, aoEscolher, { lista = false } = {}) {
  let sel = -1;
  const botoes = opcoes.map((o, k) => h('button', { type: 'button', class: 'opcao', role: 'radio', 'aria-checked': 'false', tabindex: k ? '-1' : '0',
    onclick: () => marcar(k), onkeydown: e => {
      const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (dir) { e.preventDefault(); const n = (k + dir + opcoes.length) % opcoes.length; botoes[n].focus(); marcar(n); }
    } }, o));
  function marcar(k) {
    if (grupo.dataset.travado) return;
    sel = k;
    botoes.forEach((b, j) => { b.setAttribute('aria-checked', String(j === k)); b.tabIndex = j === k ? 0 : -1; b.classList.remove('certa', 'errada'); });
    somClique();
    aoEscolher(k);
  }
  const grupo = h('div', { class: `opcoes ${lista ? 'lista' : opcoes.length === 2 || opcoes.length === 4 ? 'duas' : ''}`, role: 'radiogroup', 'aria-label': rotulo }, botoes);
  return { el: h('div', { class: 'varal' }, lista ? null : h('div', { class: 'vareta', 'aria-hidden': 'true' }), grupo), sel: () => sel, botoes,
    travar() { grupo.dataset.travado = '1'; botoes.forEach(b => b.setAttribute('aria-disabled', 'true')); },
    pintar(k, ok) { botoes[k]?.classList.add(ok ? 'certa' : 'errada'); } };
}

function escolha(p, { aoMudar }) {
  const longas = p.opcoes.some(o => tx(o.t).length > 34);
  const g = grupoOpcoes(p.opcoes.map(o => h('span', { class: o.mono ? 'val marca-r' : 'marca-r' }, tx(o.t))), tx(p.pergunta), () => aoMudar(true), { lista: longas || p.lista });
  return {
    el: g.el, travar: g.travar,
    conferir() {
      const k = g.sel();
      if (k < 0) { anunciar(t('escolhaUma')); return null; }
      const ok = k === p.certa;
      g.pintar(k, ok);
      return { ok, texto: ok ? null : (p.opcoes[k].porque || p.errado), motivo: `opcao-${k}` };
    },
  };
}

// Laboratório: cada opção é uma peça; escolhida, ela entra na vaga do circuito e a figura mostra o resultado.
function peca(p, { aoMudar, desenhar }) {
  const figCom = k => {
    const f = structuredClone(p.fig);
    const v = f.pecas.findIndex(x => x.p === 'vaga');
    f.pecas[v] = { ...p.opcoes[k].peca };
    f.mostrarQueima = true;
    return f;
  };
  const rot = o => o.peca.p === 'resistor' ? ohms(o.peca.r) : tx(o.t);
  const g = grupoOpcoes(p.opcoes.map(o => h('span', { class: 'val marca-r com-icone' }, iconePeca(o.peca), h('span', {}, rot(o)))), tx(p.pergunta), k => { desenhar(figCom(k)); aoMudar(true); });
  return {
    el: g.el, travar: g.travar,
    conferir() {
      const k = g.sel();
      if (k < 0) { anunciar(t('escolhaUma')); return null; }
      const sim = simularCircuito(figCom(k));
      const alvo = p.alvo || 'aceso';
      const [imin, imax] = p.faixa || [0, Infinity];
      const ok = sim.estado === alvo && sim.i >= imin && sim.i <= imax;
      g.pintar(k, ok);
      const corrente = isFinite(sim.i) ? `${num(sim.i, 1)} mA` : L('corrente sem limite', 'unlimited current');
      const motivo = { queimado: L(`Passaram ${corrente}: o LED queimou. Falta resistência.`, `${corrente} flowed: the LED burned out. Not enough resistance.`),
        fraco: L(`Só ${corrente}: o LED mal acende. Resistência demais.`, `Only ${corrente}: the LED barely glows. Too much resistance.`),
        apagado: L('Não passa corrente: o LED fica apagado.', 'No current flows: the LED stays off.'),
        aceso: L(`Passam ${corrente}.`, `${corrente} flows.`) }[sim.estado];
      return { ok, texto: ok ? motivo : (p.opcoes[k].porque || motivo), motivo: `peca-${k}-${sim.estado}` };
    },
  };
}

function numero(p, { aoMudar }) {
  const idc = `num-${Math.random().toString(36).slice(2, 7)}`;
  const inp = h('input', { id: idc, type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', oninput: () => aoMudar(inp.value.trim() !== '') });
  return {
    el: h('div', { class: 'numero-campo' }, h('label', { for: idc }, tx(p.rotulo) || L('Sua resposta', 'Your answer')), inp, p.unidade ? h('span', { class: 'unid', 'aria-hidden': 'true' }, tx(p.unidade)) : null),
    travar() { inp.readOnly = true; },
    conferir() {
      const v = parseFloat(inp.value.replace(/\s/g, '').replace(',', '.'));
      if (!isFinite(v)) { anunciar(t('digiteNumero')); return { ok: false, texto: t('digiteNumero'), motivo: 'nan' }; }
      const ok = Math.abs(v - p.resposta) <= (p.tolerancia ?? 0) + 1e-9;
      let texto = null;
      if (!ok && p.erros) for (const e of p.erros) if (Math.abs(v - e.valor) <= (e.tol ?? 0) + 1e-9) texto = e.porque;
      return { ok, texto: ok ? null : texto || p.errado, motivo: ok ? null : `num-${v}` };
    },
  };
}

// Código com lacunas: cada lacuna é um <select> dentro do código
function lacunas(p, { aoMudar, desenhar }) {
  const sels = [];
  const pre = h('pre', { class: 'codigo', translate: 'no' });
  const code = h('code');
  String(p.codigo).split(/(\{\{\d+\}\})/).forEach(parte => {
    const mm = parte.match(/^\{\{(\d+)\}\}$/);
    if (!mm) { const c = codigo(parte).querySelector('code'); code.append(...[...c.childNodes].slice(0, -1)); return; }
    const lac = p.lacunas[+mm[1]];
    const sel = h('select', { 'aria-label': tx(lac.rotulo) || L(`Lacuna ${+mm[1] + 1}`, `Blank ${+mm[1] + 1}`), onchange: () => { sel.classList.remove('certa', 'errada'); aoMudar(sels.every(x => x.value !== '')); } },
      h('option', { value: '' }, '?'), lac.opcoes.map((o, k) => h('option', { value: String(k) }, o)));
    sels.push(sel);
    code.append(h('span', { class: 'lacuna' }, sel));
  });
  pre.append(code);
  return {
    el: h('div', { class: 'lacunas' }, pre),
    travar() { sels.forEach(x => { x.disabled = true; }); },
    conferir() {
      if (sels.some(x => x.value === '')) { anunciar(t('preencha')); return null; }
      let ok = true, primeira = -1;
      sels.forEach((x, k) => { const c = +x.value === p.lacunas[k].certa; x.classList.add(c ? 'certa' : 'errada'); if (!c) { ok = false; if (primeira < 0) primeira = k; } });
      const lac = p.lacunas[primeira];
      return { ok, texto: ok ? null : (lac?.porque?.[sels[primeira].value] || lac?.errado || p.errado), motivo: ok ? null : `lacuna-${primeira}` };
    },
  };
}

// Ordenar: lista com botões de subir e descer (funciona no teclado e no toque)
function ordenar(p, { aoMudar }) {
  const n = p.itens.length;
  // embaralha de um jeito fixo (nunca já na ordem certa)
  let ordem = [...Array(n).keys()];
  for (let k = 0; k < n; k++) { const j = (k * 7 + 3) % n; [ordem[k], ordem[j]] = [ordem[j], ordem[k]]; }
  if (ordem.every((x, k) => x === k)) ordem.reverse();
  const ol = h('ol', { class: 'ordem' });
  const desenhar = (foco) => {
    ol.replaceChildren(...ordem.map((idx, pos) => h('li', {}, h('span', {}, tx(p.itens[idx])),
      h('span', { class: 'setas' },
        h('button', { type: 'button', 'aria-label': L(`Subir: ${tx(p.itens[idx])}`, `Move up: ${tx(p.itens[idx])}`), disabled: pos === 0 || ol.dataset.travado ? true : null, onclick: () => mover(pos, -1) }, '▲'),
        h('button', { type: 'button', 'aria-label': L(`Descer: ${tx(p.itens[idx])}`, `Move down: ${tx(p.itens[idx])}`), disabled: pos === n - 1 || ol.dataset.travado ? true : null, onclick: () => mover(pos, 1) }, '▼')))));
    if (foco) ol.children[foco[0]]?.querySelectorAll('button')[foco[1]]?.focus();
  };
  const mover = (pos, d) => {
    const q = pos + d;
    [ordem[pos], ordem[q]] = [ordem[q], ordem[pos]];
    ol.classList.remove('certa', 'errada');
    somClique();
    desenhar([q, d < 0 ? 0 : 1]);
    anunciar(L(`${tx(p.itens[ordem[q]])}: posição ${q + 1}`, `${tx(p.itens[ordem[q]])}: position ${q + 1}`));
    aoMudar(true);
  };
  desenhar();
  setTimeout(() => aoMudar(true), 0);
  return {
    el: ol,
    travar() { ol.dataset.travado = '1'; desenhar(); },
    conferir() {
      const ok = ordem.every((x, k) => x === k);
      ol.classList.add(ok ? 'certa' : 'errada');
      const k = ordem.findIndex((x, j) => x !== j);
      return { ok, texto: ok ? null : L(`O passo ${k + 1} ainda não está no lugar.`, `Step ${k + 1} is not in place yet.`), motivo: ok ? null : `ordem-${k}` };
    },
  };
}
