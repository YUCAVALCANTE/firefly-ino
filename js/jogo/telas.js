// Firefly.ino: telas fora da lição: início (cena viva + placar + mapa da placa), mundo, revisão, caderno,
// "Já sei um pouco", conquistas e o topo com os ajustes.
import { aindaFechada } from './cuidados.js';
import { t, tx, L, getLang } from './i18n.js';
import { h, s, rico, limpar, anunciar, cliqueSeparado } from './ui.js';
import * as E from './estado.js';
import * as D from './dados.js';
import { firefly, retrato, seguirPonteiro } from './mascote.js';
import { figura } from './arte.js';
import { conquistas, selo, nomeC, descC } from './conquistas.js';
import { abrirFoco, fecharFoco } from './foco.js';
import { somAcerto, somErro, somClique, somFim } from './sons.js';
import { vozDoBicho, ligarVoz, vozLigada } from './voz.js';
import { andarNoMapa } from './caminho.js';
import { botaoConta, usuario } from './conta.js';
import { ev } from './metricas.js';
import { porta, contagem } from '../avesso/lugar.js';

const dois = n => String(n).padStart(2, '0');
// Palco pequeno com os cogumelos de LED e a Firefly voando (revisão e "Já sei um pouco")
const cenaPagina = (ato = 1) => h('figure', { class: 'palco cena-fim cena-pagina' },
  figura({ tipo: 'cena', objetos: ['fungos'], alt: L('A Firefly sobre os cogumelos que brilham no chão da mata.', 'Firefly over the glowing mushrooms on the forest floor.') }, ato), firefly({ voo: true }).el);

// ---------------- topo ----------------
export function topo(rota, aoIdioma) {
  const el = document.getElementById('topo');
  const ativo = r => rota === r ? 'page' : null;
  limpar(el).append(h('div', { class: 'envelope topo-linha' },
    h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': t('voltarCF') }, h('span', { 'aria-hidden': 'true' }, '<'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
    h('a', { class: 'marca', href: '#/' }, h('img', { src: 'img/icone.svg', alt: '', width: 40, height: 40 }), h('span', {}, 'Firefly', h('b', {}, '.ino'))),
    h('nav', { class: 'menu', 'aria-label': L('Principal', 'Main') },
      h('a', { href: '#/', 'aria-current': ativo('inicio') }, t('inicio')),
      h('a', { href: '#/revisao', 'aria-current': ativo('revisao') }, t('revisao')),
      h('a', { href: '#/caderno', 'aria-current': ativo('caderno') }, t('caderno')),
      h('a', { href: '#/avesso', 'aria-current': ativo('avesso') }, L('Avançado', 'Advanced'))),
    h('div', { class: 'controles' },
      h('div', { class: 'idioma', role: 'group', 'aria-label': t('idioma') },
        h('button', { type: 'button', 'aria-pressed': String(getLang() === 'pt'), lang: 'pt-BR', onclick: () => aoIdioma('pt') }, 'PT'),
        h('button', { type: 'button', 'aria-pressed': String(getLang() === 'en'), lang: 'en', onclick: () => aoIdioma('en') }, 'EN')),
      h('button', { class: 'botao-icone', type: 'button', 'aria-label': t('ajustes'), title: t('ajustes'), onclick: abrirAjustes }, h('span', { 'aria-hidden': 'true' }, '⚙')),
      botaoConta())));
}

export function rodape() {
  const en = getLang() === 'en' ? '#en' : '';
  return h('footer', { class: 'rodape-jogo' }, h('div', { class: 'envelope' },
    h('p', {}, t('rodape'), ' ',
      h('a', { href: 'ementa/' }, t('ementa')), ' · ',
      h('a', { href: `/code-fauna/privacidade/${en}` }, t('privacidade')), ' · ',
      h('a', { href: `/code-fauna/termos/${en}` }, t('termos')), ' · ',
      h('a', { href: 'https://github.com/YUCAVALCANTE/firefly-ino' }, t('codigo')))));
}

function abrirAjustes() {
  const st = E.estado().ajustes;
  const volta = document.activeElement;
  const fechar = () => { dlg.close(); dlg.remove(); volta?.focus?.(); };
  const caixa = (chave, rot, padrao, aplicar) => {
    const id = `aj-${chave}`;
    const inp = h('input', { id, type: 'checkbox', onchange: () => { if (chave === 'sons') E.ajustar('somBicho', vozLigada()); E.ajustar(chave, inp.checked); aplicar?.(); } });
    inp.checked = st[chave] ?? padrao;
    return h('label', { class: 'ajuste', for: id }, inp, rot);
  };
  let conf = false; const separado = cliqueSeparado();
  const apagar = h('button', { class: 'btn perigo mini', type: 'button', onclick: e => {
    if (!separado(e)) return;
    if (!conf) { conf = true; apagar.textContent = t('apagarQ'); return; }
    E.limparProgresso(usuario()?.id); anunciar(t('apagado')); fechar(); location.hash = '#/'; dispatchEvent(new HashChangeEvent('hashchange'));
  } }, usuario() ? L('Apagar meu progresso neste aparelho e na conta', 'Delete my progress on this device and in the account') : t('apagar'));
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, t('ajustes')), h('button', { class: 'botao-icone', type: 'button', 'aria-label': t('fechar'), onclick: fechar }, '✕')),
    caixa('textoMaior', t('textoMaior'), false, aplicarAjustes),
    caixa('animacoes', t('animacoes'), !matchMedia('(prefers-reduced-motion: reduce)').matches, aplicarAjustes),
    caixa('sons', L('Sons do jogo', 'Game sounds'), true),
    caixa('somBicho', L('Som do bicho', 'Animal sounds'), vozLigada(), () => { aplicarAjustes(); vozDoBicho(); }),
    caixa('metricas', t('metricas'), true),
    h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();
}

export function aplicarAjustes() {
  const a = E.estado().ajustes, raiz = document.documentElement;
  raiz.classList.toggle('texto-maior', !!a.textoMaior);
  ligarVoz(a.somBicho ?? a.sons !== false); // quem já jogava sem som continua sem som
  const mov = a.animacoes ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
  raiz.classList.toggle('anim', mov);
  document.body.classList.toggle('sem-movimento', !mov);
}

// ---------------- início ----------------
export function telaInicio(raiz) {
  const st = E.estado();
  const prox = D.proxima();
  const novo = !st.visto && !Object.keys(st.missoes).length;
  const ff = firefly({ voo: true });
  const cena = h('figure', { class: 'cena' },
    h('img', { class: 'fundo', src: 'img/cena.webp', alt: L('Diorama de papel recortado: uma mata atlântica à noite, com araucárias e palmitos, onde o chão é uma placa de circuito. À esquerda, um circuito fechado com pilhas, chave, resistor e um LED aceso; à direita, o mesmo circuito com a chave aberta e o LED apagado.', 'Paper-cut diorama: an Atlantic forest at night, with araucaria and palm trees, where the ground is a circuit board. On the left, a closed circuit with batteries, switch, resistor and a lit LED; on the right, the same circuit with the switch open and the LED off.'), width: 1440, height: 780 }),
    ff.el, h('figcaption', {}, L('Mata da Placa · noite', 'Board Forest · night')));
  cena.addEventListener('click', () => { ff.reagir('feliz'); vozDoBicho(); });
  const nv = E.nivel();
  const falas = novo ? [t('oi1'), t('oi2'), t('oi3')] : prox ? [t('voltaDe', { m: tx(D.mundoDe(prox.id).nome) })] : [t('tudoFeito')];
  const meta = st.meta?.porSemana || 0;
  const feitosSemana = E.diasNaSemana();
  const painel = h('section', { class: 'painel papel', 'aria-labelledby': 'tit-inicio' },
    h('div', { class: 'col' },
      h('div', { class: 'ficha' }, h('p', { class: 'etiqueta-kicker' }, L('Eletrônica e Arduino · do zero', 'Electronics and Arduino · from scratch')), h('p', { class: 'etiqueta-kicker' }, t('nivel', { n: nv.n }))),
      h('h1', { id: 'tit-inicio', tabindex: '-1' }, L('Acenda a mata, um circuito por vez', 'Light up the forest, one circuit at a time')),
      h('div', { class: 'fala-firefly' }, h('div', { class: 'ff-mini' }, retrato('firefly')), h('div', {}, falas.map(f => h('p', {}, f)))),
      h('div', { class: 'atalhos' },
        prox ? h('a', { class: 'btn btn-luz btn-largo', href: `#/licao/${prox.id}`, onclick: () => E.marcarVisto() }, novo ? t('comecar') : t('continuar', { l: tx(prox.titulo) })) : h('a', { class: 'btn btn-luz btn-largo', href: '#/certificado' }, t('certificado')),
        h('a', { class: 'btn btn-placa', href: '#/ja-sei' }, t('jaSei')),
        h('a', { class: 'btn btn-placa', href: '#/revisao' }, t('revisao')))));
  // o placar vem embaixo: a primeira tela é a cena, a Firefly e o botão de começar
  const conta = h('section', { class: 'conta-inicio papel', 'aria-label': L('Seu progresso', 'Your progress') },
    h('div', { class: 'col' },
      h('ul', { class: 'placar', 'aria-label': L('Seu placar', 'Your score') },
        h('li', {}, h('b', {}, String(E.xpTotal())), h('small', {}, t('xpTotal'))),
        h('li', {}, h('b', {}, String(E.sequencia())), h('small', {}, t('sequencia'))),
        h('li', {}, h('b', {}, `${D.todasLicoes().filter(l => D.feita(l.id)).length}/${D.totalLicoes()}`), h('small', {}, t('licoesFeitas')))),
      h('p', { class: 'av-linha' }, h('a', { href: '#/avesso' }, contagem()), L(', à parte da conta do curso', ', counted apart from the course')),
      h('div', { class: 'nivel' }, h('div', { class: 'nivel-barra', role: 'img', 'aria-label': t('xpFalta', { a: nv.dentro, b: nv.precisa, n: nv.n + 1 }), style: { '--frac': `${(nv.dentro / nv.precisa * 100).toFixed(0)}%` } }, h('span')), h('p', { 'aria-hidden': 'true' }, t('xpFalta', { a: nv.dentro, b: nv.precisa, n: nv.n + 1 }))),
      h('div', { class: 'meta-semana' }, h('label', { for: 'meta-sel' }, `${t('metaSemana')}:`),
        meta ? [h('span', { 'aria-hidden': 'true' }, Array.from({ length: meta }, (_, k) => h('i', { class: k < feitosSemana ? 'on' : '' }))), h('span', {}, t('metaDias', { a: Math.min(feitosSemana, meta), b: meta }))] : null,
        h('select', { id: 'meta-sel', onchange: e => { E.definirMeta(+e.target.value); telaInicio(raiz); } },
          [0, 2, 3, 5, 7].map(n => { const o = h('option', { value: String(n) }, n ? t('metaN', { n }) : t('metaDefinir')); if (n === meta) o.selected = true; return o; })))));


  limpar(raiz).append(h('div', { class: 'envelope inicio' },
    h('div', { class: 'inicio-topo' }, cena, painel),
    conta,
    mapa(),
    porta(),
    h('section', { class: 'secao', 'aria-labelledby': 'tit-conq' }, h('h2', { id: 'tit-conq' }, t('conquistas')),
      h('ul', { class: 'conquistas' }, conquistas().map(c => h('li', { class: c.ganha ? 'sim' : 'nao' }, selo(c), h('b', {}, nomeC(c)), h('small', {}, descC(c)), h('span', { class: 'visualmente-oculto' }, c.ganha ? L('Conquistada', 'Earned') : L('Ainda não', 'Not yet')))))),
    h('section', { class: 'secao papel', 'aria-labelledby': 'tit-cert' }, h('h2', { id: 'tit-cert' }, t('certificado')), h('p', {}, t('certLead', { n: D.totalLicoes() })), h('a', { class: 'btn btn-placa', href: '#/certificado' }, t('certificado')))),
    rodape());
  seguirPonteiro(ff.el);
  andarNoMapa(raiz.querySelector('.marco-anda'), [...raiz.querySelectorAll('.lugar[data-mundo]')].map(el => ({ id: el.dataset.mundo, el })), String(prox?.mundo?.n ?? ''), { olha: 1 });
}

// O mapa é a mesma placa da cena, vista de cima, com a trilha de cobre e um LED por mundo
function mapa() {
  return h('section', { class: 'mapa-sec', 'aria-labelledby': 'tit-mapa' },
    h('h2', { id: 'tit-mapa' }, t('mapaTitulo')), h('p', { class: 'mapa-lead' }, t('mapaLead')),
    h('div', { class: 'mapa' },
      h('img', { src: 'img/mapa.webp', alt: '', width: 1000, height: 2700, loading: 'lazy' }),
      ...[1, 2, 3, 4].map(a => { const m = D.mundos().find(x => x.ato === a); return m ? h('p', { class: 'zona-rotulo', 'aria-hidden': 'true', style: { top: `${(m.mapa[1] / 27 - 3.2).toFixed(2)}%` } }, t(`ato${a}`)) : null; }),
      h('ol', { 'aria-label': t('mapaTitulo') }, D.mundos().map(m => {
        const aberto = D.mundoAberto(m), feito = D.mundoFeito(m), atual = aberto && !feito && D.proxima()?.mundo?.n === m.n;
        const dir = m.mapa[0] > 560; // etiqueta do lado com mais espaço, para não sair da moldura
        const conteudo = [h('span', { class: 'led', 'aria-hidden': 'true' }, ledMapa(feito, aberto)), h('span', { class: 'tag' }, h('span', { class: 'num-m', 'aria-hidden': 'true' }, `${dois(m.n)} `), h('small', {}, h('span', { class: 'visualmente-oculto' }, L('Mundo ', 'World ')), `${dois(m.n)} · ${aberto ? (feito ? t('feito') : t('aberto')) : t('fechado')}`), ' ', tx(m.nome), aberto ? null : h('span', { class: 'visualmente-oculto' }, `. ${t('travado')}`))];
        const est = { left: `${m.mapa[0] / 10}%`, top: `${m.mapa[1] / 27}%` };
        return h('li', {}, aberto
          ? h('a', { class: `lugar ${dir ? 'dir' : ''} ${feito ? 'feito' : ''} ${atual ? 'atual' : ''}`, href: `#/mundo/${m.n}`, 'data-mundo': m.n, style: est }, conteudo, atual ? h('span', { class: 'marco-anda', 'aria-hidden': 'true' }, h('img', { src: 'img/firefly-voo.svg', alt: '', width: 560, height: 340 })) : null)
          : h('span', { class: `lugar travado ${dir ? 'dir' : ''}`, style: est }, conteudo));
      }))));
}
function ledMapa(feito, aberto) {
  return s('svg', { viewBox: '-15 -15 30 30' },
    s('path', { d: 'M-7 6 V-3 a7 7 0 0 1 14 0 V6Z', fill: feito ? '#e8f060' : aberto ? '#a8b45a' : '#5a6a52' }),
    s('path', { d: 'M-9 6 H9', stroke: feito ? '#e8f060' : '#5a6a52', 'stroke-width': 3 }),
    s('path', { d: 'M-3 6 V12 M3 6 V13', stroke: '#c9c9b0', 'stroke-width': 1.6 }));
}

// ---------------- página de um mundo ----------------
export async function telaMundo(raiz, n) {
  const m = D.mundos().find(x => x.n === +n);
  if (!m) { location.hash = '#/'; return; }
  if (!D.mundoAberto(m)) { aindaFechada(); location.replace('#/'); return; }
  const primeira = await D.licao(m.licoes[0].id).catch(() => null);
  const fig = m.capa || primeira?.passos?.find(p => p.fig)?.fig;
  limpar(raiz).append(h('div', { class: 'envelope pagina' },
    h('a', { class: 'voltar', href: '#/' }, '← ', t('verMapa')),
    h('div', { class: 'inicio-topo' },
      fig ? h('figure', { class: 'palco' }, figura(fig, m.ato)) : h('div'),
      h('section', { class: 'painel papel', 'aria-labelledby': 'tit-mundo' },
        h('p', { class: 'etiqueta-kicker' }, `${t('mundoN', { n: dois(m.n) })} · ${t(`ato${m.ato}`)}`),
        h('h1', { id: 'tit-mundo', tabindex: '-1' }, tx(m.nome)),
        rico(m.resumo),
        h('ol', { class: 'lista-licoes' }, m.licoes.map((l, k) => {
          const aberta = D.licaoAberta(l.id), feita = D.feita(l.id);
          const corpo = [h('span', { class: 'estado', 'aria-hidden': 'true' }, feita ? '✓' : String(k + 1)), h('span', {}, h('b', {}, tx(l.titulo)), h('small', {}, `${t('licaoN', { n: k + 1 })} · ${feita ? t('concluida') : aberta ? t('nova') : t('fechada')} · ${tx(l.resumo)}`))];
          return h('li', {}, aberta ? h('a', { class: `licao-link ${feita ? 'feita' : ''}`, href: `#/licao/${l.id}` }, corpo, h('span', { class: 'jogar', 'aria-hidden': 'true' }, feita ? L('Refazer', 'Replay') : L('Jogar', 'Play'))) : h('span', { class: 'licao-link travada' }, corpo));
        }))))),
    rodape());
}

// ---------------- revisão espaçada ----------------
const INTERVALO = [0, 1, 3, 7, 14, 30];
export async function telaRevisao(raiz) {
  const st = E.estado();
  const feitas = D.todasLicoes().filter(l => D.feita(l.id));
  const lic = await Promise.all(feitas.map(l => D.licao(l.id).catch(() => null)));
  const itens = [];
  lic.forEach((L0, k) => (L0?.revisao || []).forEach((q, j) => {
    const chave = `${feitas[k].id}.${j}`, r = st.revisao[chave];
    if (!r || E.hoje() - r.t >= INTERVALO[r.b]) itens.push({ chave, q, m: feitas[k].mundo });
  }));
  const sessao = itens.slice(0, 8);
  if (!sessao.length) {
    limpar(raiz).append(h('div', { class: 'envelope pagina' }, h('a', { class: 'voltar', href: '#/' }, '← ', t('inicio')),
      h('h1', { tabindex: '-1' }, t('revTitulo')), h('p', { class: 'lead' }, t('revLead')), cenaPagina(2),
      h('div', { class: 'papel fala-firefly' }, retrato('firefly'), h('p', {}, t('revVazia')))), rodape());
    return;
  }
  limpar(raiz).append(h('div', { class: 'envelope pagina' }, h('a', { class: 'voltar', href: '#/' }, '← ', t('inicio')),
    h('h1', { tabindex: '-1' }, t('revTitulo')), h('p', { class: 'lead' }, t('revLead')), cenaPagina(2),
    h('button', { class: 'btn btn-luz', type: 'button', onclick: () => rodada(raiz, sessao, { titulo: t('revTitulo'), fim: acertos => { E.concluirRevisao(); return t('revAcertos', { a: acertos, b: sessao.length }); }, aoResponder: (it, ok) => E.responderRevisao(it.chave, ok) }) }, t('revComecar', { n: sessao.length }))), rodape());
}

// Rodada de perguntas de escolha em tela focada (revisão e "Já sei um pouco")
function rodada(raiz, itens, { titulo, fim, aoResponder, aoAcabarCedo }) {
  const F = abrirFoco(raiz, { fechar: '#/' });
  let i = 0, acertos = 0;
  const passo = () => {
    F.progresso(i, itens.length);
    const it = itens[i], q = it.q;
    let sel = -1, feito = false, primeira = true;
    const ret = h('div', { 'aria-live': 'polite' });
    const botoes = q.opcoes.map((o, k) => h('button', { type: 'button', class: 'opcao', role: 'radio', 'aria-checked': 'false', tabindex: k ? '-1' : '0', onclick: () => {
      if (feito) return; sel = k; somClique();
      botoes.forEach((b, j) => { b.setAttribute('aria-checked', String(j === k)); b.tabIndex = j === k ? 0 : -1; b.classList.remove('errada'); });
      bv.disabled = false;
    } }, h('span', { class: 'marca-r' }, tx(o.t))));
    F.corpo.replaceChildren(
      it.q.fig ? h('figure', { class: 'palco' }, figura(it.q.fig, it.m.ato)) : h('figure', { class: 'palco palco-so cena-fim' }, figura({ tipo: 'cena', objetos: ['fungos'], alt: L('A Firefly sobre os cogumelos que brilham no chão da mata.', 'Firefly over the glowing mushrooms on the forest floor.') }, it.m.ato), firefly({ voo: false }).el),
      h('section', { class: 'folha papel' }, h('p', { class: 'etiqueta-kicker' }, `${titulo} · ${t('mundoN', { n: dois(it.m.n) })} · ${tx(it.m.nome)}`), h('h1', { id: 'tit-passo', tabindex: '-1' }, tx(q.pergunta))),
      h('div', { class: 'varal' }, h('div', { class: 'opcoes lista', role: 'radiogroup', 'aria-label': tx(q.pergunta) }, botoes)), ret);
    const bv = h('button', { class: 'btn btn-luz btn-largo', type: 'button', disabled: true, onclick: () => {
      if (feito) { if (++i >= itens.length) return terminar(); return passo(); }
      const ok = sel === q.certa;
      if (ok) {
        feito = true; if (primeira) acertos++; somAcerto();
        botoes[sel].classList.add('certa');
        ret.replaceChildren(h('div', { class: 'retorno ok', role: 'status' }, h('div', { class: 'papel' }, h('p', { class: 'retorno-titulo' }, t('certo')), rico(q.explica))));
        bv.textContent = t('continuarBtn');
        aoResponder?.(it, primeira);
      } else {
        somErro(); botoes[sel].classList.add('errada');
        if (primeira) { aoResponder?.(it, false); if (aoAcabarCedo?.(it)) { feito = true; ret.replaceChildren(h('div', { class: 'retorno nao', role: 'alert' }, h('div', { class: 'papel' }, h('p', { class: 'retorno-titulo' }, t('quase')), rico(q.explica)))); bv.textContent = t('continuarBtn'); bv.onclick = () => terminar(); return; } }
        primeira = false;
        ret.replaceChildren(h('div', { class: 'retorno nao', role: 'alert' }, h('div', { class: 'papel' }, h('p', { class: 'retorno-titulo' }, t('quase')), q.opcoes[sel].porque ? rico(q.opcoes[sel].porque) : rico(L('Releia a pergunta e tente outra opção.', 'Read the question again and try another option.'))))); 
      }
    } }, t('verificar'));
    F.rodape.replaceChildren(bv);
    requestAnimationFrame(() => document.getElementById('tit-passo')?.focus({ preventScroll: true }));
  };
  const terminar = () => {
    somFim(); setTimeout(() => { if (ff.el.isConnected) vozDoBicho(); }, 1700);
    const ff = firefly({ voo: true });
    F.progresso(itens.length, itens.length);
    F.corpo.replaceChildren(h('section', { class: 'fim-licao' }, h('figure', { class: 'palco cena-fim' }, figura({ tipo: 'cena', objetos: ['leds'], alt: L('Três LEDs acesos em série numa bateria de 9 V, com um resistor de 180 Ω.', 'Three LEDs lit in series on a 9 V battery, with a 180 Ω resistor.') }, 1), ff.el),
      h('h1', { id: 'tit-passo', tabindex: '-1' }, titulo), h('p', { class: 'papel' }, fim(acertos))));
    requestAnimationFrame(() => ff.reagir('feliz'));
    F.rodape.replaceChildren(h('a', { class: 'btn btn-luz btn-largo', href: '#/' }, t('fimMapa')));
    requestAnimationFrame(() => document.getElementById('tit-passo')?.focus({ preventScroll: true }));
  };
  passo();
}

// ---------------- "Já sei um pouco" ----------------
export async function telaJaSei(raiz) {
  const ms = D.mundos();
  const sel = h('select', { id: 'ate' }, ms.slice(0, -1).map(m => h('option', { value: String(m.n) }, `${dois(m.n)} · ${tx(m.nome)}`)));
  sel.value = String(Math.min(3, ms.length - 1));
  limpar(raiz).append(h('div', { class: 'envelope pagina' }, h('a', { class: 'voltar', href: '#/' }, '← ', t('inicio')),
    h('h1', { tabindex: '-1' }, t('diagTitulo')), h('p', { class: 'lead' }, t('diagLead')),
    h('div', { class: 'papel' }, h('p', { class: 'cert-campo' }, h('label', { for: 'ate' }, t('diagEscolher')), sel),
      h('button', { class: 'btn btn-luz', type: 'button', onclick: async () => {
        const ate = +sel.value;
        const itens = [];
        for (const m of ms.filter(x => x.n <= ate)) {
          const lic = await Promise.all(m.licoes.map(l => D.licao(l.id)));
          const qs = lic.flatMap(L0 => L0.revisao || []).slice(0, 3);
          qs.forEach((q, k) => itens.push({ q, m, ultimo: k === qs.length - 1 }));
        }
        let falhou = null;
        rodada(raiz, itens, {
          titulo: t('diagTitulo'),
          aoResponder: (it, ok) => { if (ok && it.ultimo && !falhou) { E.marcarDiagnostico(it.m.n); } },
          aoAcabarCedo: it => { falhou = it.m; return true; },
          fim: () => falhou ? t('diagNao', { m: tx(falhou.nome) }) : t('diagOk', { m: tx(ms.find(x => x.n === ate).nome) }),
        });
        ev('treino', { detalhe: `diagnostico-ate-${ate}` });
      } }, t('diagComecar'))), cenaPagina(3)), rodape());
}

// ---------------- caderno ----------------
export async function telaCaderno(raiz) {
  const feitas = D.todasLicoes().filter(l => D.feita(l.id));
  const lic = await Promise.all(feitas.map(l => D.licao(l.id).catch(() => null)));
  limpar(raiz).append(h('div', { class: 'envelope pagina' }, h('a', { class: 'voltar', href: '#/' }, '← ', t('inicio')),
    h('h1', { tabindex: '-1' }, t('cadTitulo')), h('p', { class: 'lead' }, t('cadLead')),
    feitas.length ? h('div', { class: 'caderno-lista' }, feitas.map((l, k) => lic[k] && h('section', { class: 'papel' },
      h('p', { class: 'etiqueta-kicker' }, `${dois(l.mundo.n)} · ${tx(l.mundo.nome)}`), h('h2', {}, tx(l.titulo)),
      h('dl', {}, (lic[k].termos || []).map(x => [h('dt', {}, tx(x.t)), h('dd', {}, tx(x.d))])),
      h('p', {}, h('strong', {}, `${t('regra')}: `), tx(lic[k].regra)))))
      : h('div', { class: 'papel fala-firefly' }, retrato('firefly'), h('p', {}, t('cadVazio')))), rodape());
}
