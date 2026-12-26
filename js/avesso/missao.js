// Firefly.ino, O Avesso da Placa: uma missão. Caso e lição, etapas de bancada (circuito, sketch, contas e uma
// decisão) e o fechamento. A prática fica à esquerda e o resultado ao lado; no celular, logo abaixo.
import { L, getLang } from '../jogo/i18n.js';
import { h, rico, codigo, limpar, anunciar } from '../jogo/ui.js';
import * as E from '../jogo/estado.js';
import { figura } from '../jogo/arte.js';
import { firefly } from '../jogo/mascote.js';
import { somAcerto, somErro, somClique, somFim } from '../jogo/sons.js';
import { TOCAS } from '../../conteudo/avesso/mapa.js';
import { tr, noIdioma, corrigirCircuito, corrigirNumeros, corrigirEscolha, bancada } from './corretor.js';
import { aberta, feitas, total, seloAvancado } from './lugar.js';
import { editor, placaDeTrilhas, analisador, osciloscopio, diario } from './pecas.js';

const dois = n => String(n).padStart(2, '0');
const lg = () => getLang();
const T = x => tr(x, lg());
const R = (x, tag, a) => rico(T(x), tag, a);
const suave = () => document.documentElement.classList.contains('anim') ? 'smooth' : 'auto';
// As figuras trazem os rótulos como [português, inglês]
const figNoIdioma = f => Array.isArray(f) ? (f.length === 2 && f.every(x => typeof x === 'string') ? T(f) : f.map(figNoIdioma)) : f && typeof f === 'object' ? Object.fromEntries(Object.entries(f).map(([k, v]) => [k, figNoIdioma(v)])) : f;
const desenho = (f, cls = '') => h('figure', { class: `palco av-fig ${cls}` }, figura(figNoIdioma(f), 3));

// As ligações por escrito: no celular os números dos pinos do desenho ficam miúdos
const PECA = { botao: ['botão', 'button'], led: ['LED', 'LED'], buzzer: ['buzzer', 'buzzer'], chip: ['chip', 'chip'], rele: ['relé', 'relay'] };
const CORES = { verde: ['verde', 'green'], amarelo: ['amarelo', 'yellow'], azul: ['azul', 'blue'], vermelho: ['vermelho', 'red'] };
const fios = f => f.ligacoes?.length ? h('ul', { class: 'av-fios', 'aria-label': L('Ligações', 'Connections') }, f.ligacoes.map(x => h('li', {}, h('b', {}, f.placa === 'esp32' && /^\d/.test(x.pino) ? `GPIO ${x.pino}` : /^\d/.test(x.pino) ? L(`pino ${x.pino}`, `pin ${x.pino}`) : x.pino), ' → ', x.nome ? T(x.nome) : T(PECA[x.peca] || [x.peca, x.peca]) + (x.cor && CORES[x.cor] ? ` ${T(CORES[x.cor])}` : '')))) : null;

// ---------- oficina em outra linha de execução ----------
let trab = null, espera = null;
function fechaOficina() { trab?.terminate(); trab = null; espera?.(null); espera = null; }
function provar(missao, etapa, cod, lang) {
  const pedido = { missao: missao.id, etapa: etapa.id, codigo: cod, lang, semente: Math.floor(Math.random() * 1e6) };
  const direto = async () => (await import('./oficina.js')).conferir(pedido);
  if (typeof Worker === 'undefined') return direto();
  return new Promise((ok, nao) => {
    try { trab ||= new Worker(new URL('./oficina.js', import.meta.url), { type: 'module' }); } catch { direto().then(ok, nao); return; }
    const w = trab, fim = v => { clearTimeout(rel); espera = null; w.onmessage = w.onerror = null; ok(v); };
    const rel = setTimeout(() => { trab = null; w.terminate(); fim({ ok: false, tipo: 'falha', provas: [], avisos: [], msg: ['A simulação passou de 30 segundos e foi interrompida. Procure uma repetição que nunca acaba.', 'The simulation went past 30 seconds and was stopped. Look for a loop that never ends.'] }); }, 30000);
    espera = fim;
    w.onmessage = ev => { if (ev.data.falhou) { console.error(ev.data.falhou); clearTimeout(rel); espera = null; nao(new Error('oficina')); } else fim(ev.data.res); };
    w.onerror = e => { e.preventDefault?.(); trab = null; w.terminate(); clearTimeout(rel); espera = null; direto().then(ok, nao); };
    w.postMessage(pedido);
  });
}

const TIT = {
  compila: ['Não compilou', 'It did not compile'], roda: ['O programa parou no meio', 'The program stopped midway'], queimou: ['Isso queimaria uma peça', 'This would burn a part'],
  falha: ['Risco na placa', 'Risk on the board'], comportamento: ['Ainda não', 'Not yet'],
};

export async function abrirMissao(raiz, id) {
  const t = TOCAS.find(x => x.id === id);
  if (!t || !aberta(t)) { location.hash = '#/avesso'; return; }
  const m = (await import(`../../conteudo/avesso/${id}.js`)).default, reg = () => E.avancada(id), feita = e => reg().feitas.includes(e.id);
  document.body.classList.add('em-foco');
  const nav = h('nav', { class: 'av-nav', 'aria-label': L('Etapas da missão', 'Mission steps') }), corpo = h('div', { class: 'av-corpo' });
  limpar(raiz).append(h('div', { class: 'av-oficina' },
    h('header', { class: 'av-topo' },
      h('a', { class: 'foco-fechar', href: '#/avesso', 'aria-label': L('Fechar e voltar às tocas', 'Close and go back to the burrows') }, h('span', { 'aria-hidden': 'true' }, '✕')),
      h('p', { class: 'av-tit' }, h('small', {}, 'Firefly.ino', h('span', {}, L(` · Toca ${dois(m.n)}`, ` · Burrow ${dois(m.n)}`))), h('b', {}, T(m.titulo))), nav),
    corpo));
  const paginas = ['caso', ...m.etapas.map(e => e.id), 'fim'];
  const chaveL = 'pagina.' + id;
  let atual = null;

  function pintaNav() {
    nav.replaceChildren(h('ol', {}, paginas.map((p, i) => {
      const e = m.etapas.find(x => x.id === p), ok = e ? feita(e) : p === 'fim' ? reg().concluida : false;
      const nome = e ? `${i}. ${T(e.titulo)}` : p === 'caso' ? L('O caso e a lição', 'The case and the lesson') : L('Fim: limites e trabalho', 'End: limits and work');
      return h('li', {}, h('button', { type: 'button', class: `av-ilha ${ok ? 'feita' : ''} ${e ? '' : 'larga'}`, 'aria-current': p === atual ? 'step' : null, 'aria-label': nome + (ok ? L(' (feita)', ' (done)') : ''), title: nome, onclick: () => { somClique(); ir(p); } },
        e ? String(i) : p === 'caso' ? L('Caso', 'Case') : L('Fim', 'End')));
    })));
  }
  function ir(p, foca = true) {
    atual = p; E.guardarRascunho(chaveL, p); pintaNav(); fechaOficina(); corpo.className = `av-corpo pag-${p === 'caso' || p === 'fim' ? p : 'etapa'}`;
    const e = m.etapas.find(x => x.id === p);
    limpar(corpo).append(e ? etapa(e) : p === 'caso' ? caso() : fim());
    scrollTo(0, 0);
    if (foca) corpo.querySelector('h1')?.focus({ preventScroll: true });
  }
  const seguinte = p => paginas[paginas.indexOf(p) + 1];
  const lado = l => l.fig ? desenho(l.fig) : l.codigo ? codigo(noIdioma(lg() === 'en' && l.codigoEn ? l.codigoEn : T(l.codigo), lg()), { tabindex: '0', role: 'region', 'aria-label': L('Exemplo de código', 'Code example') })
    : h('div', { class: 'av-tab', tabindex: '0', role: 'region', 'aria-label': L('Tabela', 'Table') }, h('table', {}, h('thead', {}, h('tr', {}, l.tabela[0].map(c => h('th', { scope: 'col' }, T(c))))), h('tbody', {}, l.tabela.slice(1).map(li => h('tr', {}, li.map((c, i) => i ? R(c, 'td') : R(c, 'th', { scope: 'row' })))))));

  function caso() {
    return [h('div', { class: 'av-banner' }, h('img', { src: `img/avesso/${id}.webp`, alt: '', width: 1200, height: 460 })),
      h('section', { class: 'papel av-caso' }, h('p', { class: 'etiqueta-kicker' }, L(`Toca ${dois(m.n)} · cerca de ${m.min} min`, `Burrow ${dois(m.n)} · about ${m.min} min`)), h('h1', { tabindex: '-1' }, T(m.titulo)), m.caso.map(x => R(x))),
      ...m.licao.map(l => h('section', { class: 'av-licao' }, h('div', { class: 'papel' }, h('h2', {}, T(l.h)), l.p.map(x => R(x))), l.lado ? h('div', { class: 'av-lado' }, lado(l.lado)) : null)),
      h('p', { class: 'av-segue' }, h('button', { type: 'button', class: 'btn btn-luz', onclick: () => ir('e1') }, L('Ir para a bancada', 'Go to the bench')))];
  }

  function fim() {
    const falta = m.etapas.filter(e => !feita(e)), prox = TOCAS.find(x => x.id !== id && aberta(x) && !E.avancadaFeita(x.id));
    const ff = firefly({ voo: true });
    if (!falta.length) setTimeout(() => ff.reagir('feliz'), 200);
    return [h('div', { class: `av-banner ${falta.length ? 'apagada' : 'acesa'}` }, h('img', { src: `img/avesso/${id}.webp`, alt: '', width: 1200, height: 460 }), falta.length ? null : ff.el),
      h('section', { class: 'papel av-caso' }, h('p', { class: 'etiqueta-kicker' }, L(`${feitas()} de ${total()} tocas acesas`, `${feitas()} of ${total()} burrows lit`)),
        h('h1', { tabindex: '-1' }, falta.length ? L('A toca ainda está no escuro', 'The burrow is still dark') : L('Toca acesa', 'Burrow lit')),
        falta.length ? [h('p', {}, L('Faltam estas etapas:', 'These steps are left:')), h('ul', {}, falta.map(e => h('li', {}, h('button', { type: 'button', class: 'av-link', onclick: () => ir(e.id) }, `${m.etapas.indexOf(e) + 1}. ${T(e.titulo)}`))))] : null,
        h('h2', {}, L('Onde esta solução para de valer', 'Where this solution stops working')), R(m.fim.limites),
        h('h2', {}, L('No trabalho', 'At work')), R(m.fim.trabalho),
        m.fim.ponte ? [h('h2', {}, L('Para continuar', 'To go on')), R(m.fim.ponte)] : null,
        !falta.length && feitas() === total() ? h('div', { class: 'av-selo' }, seloAvancado(true), h('p', {}, h('b', {}, L('Selo Nível avançado', 'Advanced level badge')), h('br'), L('As quinze tocas estão acesas.', 'All fifteen burrows are lit.'))) : null),
      h('p', { class: 'av-segue' }, h('a', { class: 'btn btn-placa', href: '#/avesso' }, L('Ver as tocas', 'See the burrows')), !falta.length && prox ? h('a', { class: 'btn btn-luz', href: `#/avesso/${prox.id}` }, `${dois(prox.n)} · ${T(prox.titulo)}`) : null)];
  }

  // ---------- etapa ----------
  function etapa(e) {
    const n = m.etapas.indexOf(e) + 1, ch = `${id}.${e.id}`, chL = `${ch}.${lg()}`;
    let erros = 0, dicaN = 0, solto = true;
    const res = h('section', { class: 'av-res', tabindex: '-1', 'aria-label': L('Resultado', 'Result') });
    const nomes = { circuito: L('Bancada de solda', 'Soldering bench'), sketch: L('Bancada de código', 'Code bench'), numeros: L('Contas de projeto', 'Design numbers'), escolha: L('Decisão de projeto', 'Design decision') };
    const enun = h('section', { class: 'papel av-enun' }, h('p', { class: 'etiqueta-kicker' }, `${n}/${m.etapas.length} · ${nomes[e.tipo]}${e.placa && e.tipo === 'sketch' ? ` · ${e.placa === 'esp32' ? 'ESP32' : 'Arduino Uno'}` : ''}${e.final ? L(' · desafio final', ' · final challenge') : ''}`),
      h('h1', { tabindex: '-1' }, T(e.titulo)), e.texto.map(x => { const [p1, ...li] = T(x).split('\n'); return [rico(p1), li.length ? h('ol', {}, li.map(y => rico(y, 'li'))) : null]; }));
    const prat = h('div', { class: 'av-prat' });
    const espelho = provas => h('ul', { class: 'av-provas' }, provas.map(p => h('li', { class: p.ok == null ? '' : p.ok ? 'ok' : 'nao' }, h('span', { class: 'mk', 'aria-hidden': 'true' }, p.ok == null ? '·' : p.ok ? '✓' : '✗'), h('span', {}, T(p.nome), p.ok == null ? null : h('span', { class: 'visualmente-oculto' }, p.ok ? L(': passou', ': passed') : L(': não passou', ': failed'))))));
    const foto = () => h('div', { class: 'av-banner av-espera' }, h('img', { src: `img/avesso/${id}.webp`, alt: '', width: 1200, height: 460 }));
    const antes = () => e.provas ? [h('h2', { class: 'av-h' }, L('O que a prova confere', 'What the test checks')), espelho(e.provas),
      h('p', { class: 'av-nota' }, e.minOpc ? L(`As melhorias são de livre escolha: ${e.minOpc} bastam.`, `The improvements are your choice: ${e.minOpc} are enough.`) : L('Os valores de teste mudam a cada vez.', 'The test values change every time.'))]
      : [foto(), h('p', { class: 'av-nota' }, e.tipo === 'numeros' ? L('Faça a conta no papel ou na calculadora e anote o resultado. Cada linha tem retorno próprio.', 'Work it out on paper or with a calculator and write the result down. Each line gets its own feedback.') : L('Escolha uma opção: o retorno explica o porquê.', 'Pick an option: the feedback explains why.'))];
    limpar(res).append(antes());

    // dicas em degraus e, depois de insistir, uma solução para comparar
    const dicas = h('div', { class: 'dicas', 'aria-live': 'polite' }), ajuda = h('div', { class: 'av-ajuda' });
    const bDica = h('button', { type: 'button', class: 'dica-btn', onclick: () => { if (dicaN >= e.dicas.length) return; dicas.append(h('div', { class: 'papel av-dica' }, h('p', { class: 'etiqueta-kicker' }, L(`Dica ${dicaN + 1}`, `Hint ${dicaN + 1}`)), R(e.dicas[dicaN]))); dicaN++; ajudas(); } }, h('i', { 'aria-hidden': 'true' }), h('span'));
    let mostrou = false;
    const bSol = e.solucao ? h('button', { type: 'button', class: 'btn btn-placa mini', onclick: () => { mostrou = !mostrou; verSolucao(); } }) : null, solEl = h('div', { class: 'av-sol' });
    function verSolucao() {
      if (e.tipo === 'circuito') { trilhas.por(e.solucao); mostrou = false; anunciar(L('Montagem colocada na placa.', 'Assembly placed on the board.')); return; }
      bSol.textContent = mostrou ? L('Esconder a solução', 'Hide the solution') : L('Ver uma solução', 'See one solution');
      solEl.replaceChildren(...(mostrou ? [h('p', { class: 'av-nota' }, L('Uma de várias que passam. Compare com a sua.', 'One of several that pass. Compare it with yours.')), codigo(noIdioma(T(e.solucao), lg()), { tabindex: '0', role: 'region', 'aria-label': L('Uma solução', 'One solution') })] : []));
    }
    function ajudas() {
      const resta = (e.dicas?.length || 0) - dicaN;
      bDica.hidden = !e.dicas?.length; bDica.disabled = resta <= 0; bDica.lastChild.textContent = resta <= 0 ? L('Sem mais dicas', 'No more hints') : dicaN ? L(`Mais uma dica (${resta})`, `One more hint (${resta})`) : L('Preciso de uma dica', 'I need a hint');
      if (bSol) { bSol.hidden = !(feita(e) || (erros >= 3 && resta <= 0)); if (!mostrou) bSol.textContent = e.tipo === 'circuito' ? L('Montar uma solução', 'Build one solution') : L('Ver uma solução', 'See one solution'); }
    }
    ajuda.append(bDica, ...(bSol ? [bSol] : []), dicas, solEl); ajudas();

    const sujo = () => { if (!solto) { solto = true; res.classList.add('velho'); } };
    // cartão com o veredito + o que foi medido
    function mostra(r, extra = [], foca = true) {
      solto = false; res.classList.remove('velho');
      const ff = firefly({ voo: false }), avisos = (r.avisos || []).filter(a => a.msg);
      if (r.ok) { somAcerto(); const fechou = E.fazerEtapa(id, e.id, m.etapas.map(x => x.id)); if (fechou) somFim(); } else { erros++; somErro(); }
      const ps = paginas.indexOf(e.id), seg = m.etapas.slice(n).find(x => !feita(x))?.id || (m.etapas.every(feita) ? 'fim' : seguinte(e.id));
      const tit = r.ok ? L('Funciona', 'It works') : T(TIT[r.tipo] || TIT.comportamento), txt = r.ok ? (r.msg && e.tipo === 'escolha' ? r.msg : e.certo || r.msg) : r.msg;
      limpar(res).append(h('div', { class: `retorno ${r.ok ? 'ok' : 'nao'} ${r.tipo === 'queimou' ? 'fumaca' : ''}` }, ff.el, h('div', { class: 'papel' },
        h('p', { class: 'retorno-titulo' }, tit, r.linha ? h('span', { class: 'av-lin' }, L(` · linha ${r.linha}`, ` · line ${r.linha}`)) : null), txt ? R(txt) : null,
        avisos.length ? h('ul', { class: 'av-avisos' }, avisos.slice(0, 4).map(a => h('li', {}, h('b', {}, L(`Aviso, linha ${a.linha}: `, `Warning, line ${a.linha}: `)), R(a.msg, 'span')))) : null,
        r.ok ? h('button', { type: 'button', class: 'btn btn-luz', onclick: () => { somClique(); ir(seg); } }, seg === 'fim' ? L('Acender a toca', 'Light the burrow') : ps + 1 && seg === seguinte(e.id) ? L('Próxima etapa', 'Next step') : L('Ir para a etapa que falta', 'Go to the missing step')) : null)), extra);
      setTimeout(() => ff.reagir(r.ok ? 'feliz' : 'pensa'), 60);
      pintaNav(); ajudas(); anunciar(`${tit}. ${txt ? T(txt).replace(/[*`]/g, '') : ''}`);
      // no celular o resultado fica abaixo; no computador, ele pode ter ficado para cima de quem rolou o código
      if (foca && (matchMedia('(max-width: 959px)').matches || res.getBoundingClientRect().top < 0)) res.scrollIntoView({ block: 'start', behavior: suave() });
    }
    const barra = (bt, ...mais) => h('div', { class: 'av-barra' }, bt, mais);
    const recomeca = (faz) => { let conf = false; const b = h('button', { type: 'button', class: 'btn btn-placa mini', onclick: () => { if (!conf) { conf = true; b.textContent = L('Apagar e recomeçar?', 'Erase and restart?'); setTimeout(() => { conf = false; b.textContent = rot; }, 4000); return; } conf = false; b.textContent = rot; faz(); } }); const rot = L('Recomeçar', 'Restart'); b.textContent = rot; return b; };
    let trilhas = null;

    if (e.tipo === 'sketch') {
      const ini = noIdioma(T(e.inicio), lg());
      const ed = editor({ valor: E.rascunho(chL) ?? ini, rotulo: L('Seu sketch', 'Your sketch'), aoMudar: v => { sujo(); clearTimeout(grava); grava = setTimeout(() => E.guardarRascunho(chL, v === ini ? null : v), 400); } });
      let grava = 0, rodando = false;
      const bt = h('button', { type: 'button', class: 'btn btn-luz', onclick: async () => {
        if (rodando) return; rodando = true; bt.setAttribute('aria-disabled', 'true'); bt.textContent = L('Rodando…', 'Running…'); clearTimeout(grava); E.guardarRascunho(chL, ed.valor() === ini ? null : ed.valor());
        let r = null; try { r = await provar(m, e, ed.valor(), lg()); } catch (x) { console.error(x); r = { ok: false, tipo: 'falha', provas: [], msg: ['A oficina não abriu. Atualize a página e tente de novo; seu código está guardado.', 'The workshop did not open. Reload the page and try again; your code is saved.'] }; }
        rodando = false; bt.removeAttribute('aria-disabled'); bt.textContent = L('Gravar na placa', 'Upload to the board');
        if (r && atual === e.id) { ed.marcar(r.ok ? 0 : r.linha); mostra(r, medidas(r)); }
      } }, L('Gravar na placa', 'Upload to the board'));
      prat.append(h('div', { class: 'av-banca' }, barra(bt, recomeca(() => ed.por(ini))), ed.el));
    } else if (e.tipo === 'circuito') {
      trilhas = placaDeTrilhas(e, { inicio: E.rascunho(ch), aoMudar: v => { sujo(); E.guardarRascunho(ch, v); } });
      const bt = h('button', { type: 'button', class: 'btn btn-luz', onclick: () => {
        const mt = trilhas.monta(), r = corrigirCircuito(e, mt, lg()), b = bancada(e, mt), dc = b.dc(e.mostra); if (dc.f?.length && !r.ok) r.tipo = 'queimou';
        trilhas.ler(dc);
        mostra(r, [e.escopo ? [h('h2', { class: 'av-h' }, L('Osciloscópio', 'Oscilloscope')), osciloscopio(e, b.tempo(e.escopo.caso, { dur: e.escopo.dur, dt: e.escopo.dt, zera: e.escopo.zera, sondas: [e.escopo.no, e.escopo.junto].filter(Boolean) }))] : null, h('h2', { class: 'av-h' }, L('Medidas', 'Measurements')), espelho(r.provas)]);
      } }, L('Ligar a bancada', 'Power the bench'));
      prat.append(h('div', { class: 'av-banca' }, barra(bt, recomeca(() => trilhas.por({}))), trilhas.el));
    } else if (e.tipo === 'numeros') {
      const g = E.rascunho(ch) || [], ins = e.campos.map((c, i) => h('input', { id: `av-c${i}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: g[i] ?? '', 'aria-describedby': `av-r${i}`, oninput: () => { sujo(); E.guardarRascunho(ch, ins.map(x => x.value)); } })), rs = e.campos.map((_, i) => h('p', { id: `av-r${i}`, class: 'av-campo-r' }));
      const f = h('form', { class: 'av-contas', novalidate: true, onsubmit: ev => { ev.preventDefault();
        const r = corrigirNumeros(e, ins.map(x => x.value));
        r.provas.forEach((p, i) => { ins[i].className = p.ok ? 'certa' : 'errada'; ins[i].setAttribute('aria-invalid', String(!p.ok)); limpar(rs[i]).append(p.ok ? '✓' : R(p.msg, 'span')); });
        const nOk = r.provas.filter(p => p.ok).length; mostra({ ...r, msg: r.ok ? e.certo : [`${nOk} de ${r.provas.length} campos certos. O retorno está em cada campo.`, `${nOk} of ${r.provas.length} fields right. The feedback is on each field.`] }, foto(), r.ok);
        if (!r.ok) ins[r.provas.findIndex(p => !p.ok)].focus();
      } }, h('p', { class: 'cad-tit', 'aria-hidden': 'true' }, L('Caderno de bancada', 'Bench notebook'), h('span', {}, `${dois(m.n)}.${n}`)), e.campos.map((c, i) => h('div', { class: 'av-campo' }, h('label', { for: `av-c${i}` }, T(c.rotulo)), h('div', { class: 'av-campo-i' }, h('i', { 'aria-hidden': 'true' }, '='), ins[i], c.un ? h('span', {}, T(c.un)) : null), rs[i])), h('button', { class: 'btn btn-luz', type: 'submit' }, L('Conferir as contas', 'Check the numbers')));
      prat.append(f);
    } else {
      const ks = e.opcoes.map((o, k) => h('button', { type: 'button', role: 'radio', class: 'opcao', 'aria-checked': 'false', tabindex: k ? '-1' : '0', onclick: () => { ks.forEach((b, j) => { b.setAttribute('aria-checked', String(j === k)); b.tabIndex = j === k ? 0 : -1; b.classList.remove('certa', 'errada'); }); sel = k; sujo(); bt.disabled = false; } }, R(o[0], 'span')));
      let sel = -1; const gr = h('div', { class: 'opcoes lista', role: 'radiogroup', 'aria-label': T(e.titulo) }, ks);
      gr.addEventListener('keydown', ev => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key]; if (!d) return; ev.preventDefault(); const k = (ks.indexOf(document.activeElement) + d + ks.length) % ks.length; ks[k].focus(); ks[k].click(); });
      const bt = h('button', { type: 'button', class: 'btn btn-luz', onclick: () => { const r = corrigirEscolha(e, sel); ks[sel].classList.add(r.ok ? 'certa' : 'errada'); mostra(r, foto()); } }, L('Conferir', 'Check')); bt.disabled = true;
      const bb = barra(bt); bb.classList.add('solta'); prat.append(gr, bb);
    }
    prat.append(ajuda);

    // o que cada prova viu: pinos no tempo e diário da placa
    function medidas(r) {
      const com = r.provas.filter(p => p.run); if (!r.provas.length) return [];
      if (!com.length) return [h('h2', { class: 'av-h' }, L('Provas', 'Tests')), espelho(r.provas)];
      const quadro = h('div', { class: 'av-quadro' }); let sel = r.provas.find(p => p.run && !p.ok && !p.opc) || com[0];
      const ver = () => {
        const d = diario(sel.run), sin = e.sinais || [];
        limpar(quadro).append(!sel.ok && sel.msg && T(sel.msg) !== T(r.msg || '') ? R(sel.msg, 'p', { class: 'av-nota forte' }) : null,
          sin.length ? [h('h2', { class: 'av-h' }, L('Pinos no tempo', 'Pins over time')), analisador(sel.run, sin)] : null, d ? [h('h2', { class: 'av-h' }, L('Diário da placa', 'Board log')), d] : sin.length ? null : h('p', { class: 'av-nota' }, L('A placa não disse nada nesta prova.', 'The board said nothing in this test.')));
        bs.forEach((b, i) => b.setAttribute('aria-pressed', String(r.provas[i] === sel)));
      };
      const bs = r.provas.map(p => h('button', { type: 'button', class: `av-prova ${p.ok ? 'ok' : 'nao'}`, 'aria-pressed': 'false', disabled: !p.run, onclick: () => { sel = p; ver(); } }, h('span', { class: 'mk', 'aria-hidden': 'true' }, p.ok ? '✓' : p.run ? '✗' : '·'), h('span', {}, T(p.nome), h('span', { class: 'visualmente-oculto' }, p.ok ? L(': passou', ': passed') : L(': não passou', ': failed')))));
      ver();
      return [h('h2', { class: 'av-h' }, L('Provas', 'Tests'), h('small', {}, L(' toque para ver o que aconteceu', ' tap to see what happened'))), h('div', { class: 'av-provas bot' }, bs), quadro];
    }
    return h('div', { class: `av-etapa t-${e.tipo} ${e.fig ? 'comfig' : ''}` }, enun, e.fig ? h('div', { class: 'av-ligacao' }, desenho(e.fig), fios(e.fig)) : null, prat, res);
  }

  const salva = E.rascunho(chaveL); ir(paginas.includes(salva) ? salva : 'caso', false);
  return () => fechaOficina();
}
