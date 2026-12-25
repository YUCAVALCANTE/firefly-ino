// Firefly.ino, o avesso da placa: as peças da tela. Editor de sketch, placa de trilhas (circuito), analisador de
// pinos, osciloscópio e diário (monitor serial, rede, sono e reinícios).
import { L, getLang } from '../jogo/i18n.js';
import { h, s, codigo } from '../jogo/ui.js';
import { iconePeca } from '../jogo/arte.js';
import { tr, n1 } from './corretor.js';

const lg = () => getLang();
const T = x => tr(x, lg());
const casas = x => { const a = Math.abs(x); return a >= 100 ? 0 : a >= 10 ? 1 : 2; };
export function comUnidade(x, un) {
  const a = Math.abs(x); if (a < 1e-12) return `0 ${un}`;
  for (const [f, p] of [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']]) if (a >= f * .9995) return `${n1(x / f, lg(), casas(x / f))} ${p}${un}`;
  return `0 ${un}`;
}
export function tempo(ms, d = 2) {
  const a = Math.abs(ms);
  if (a < 1) return `${n1(ms * 1000, lg(), 0)} µs`;
  if (a < 1000) return `${n1(ms, lg(), a < 100 ? 1 : 0)} ms`;
  if (a < 6e5) return `${n1(ms / 1000, lg(), d)} s`;
  if (a < 7.2e6) return `${n1(ms / 6e4, lg(), 1)} min`;
  return `${n1(ms / 3.6e6, lg(), 2)} h`;
}

// ---------- editor ----------
// O realce fica num <pre> do mesmo tamanho, por baixo do <textarea>; é ele que dá a altura e a largura.
export function editor({ valor, rotulo, aoMudar }) {
  const num = h('div', { class: 'ed-num', 'aria-hidden': 'true' }), fundo = h('div', { class: 'ed-fundo', 'aria-hidden': 'true' });
  const ta = h('textarea', { 'aria-label': rotulo, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', translate: 'no', class: 'ed-txt' });
  let erro = 0;
  const pinta = () => {
    fundo.replaceChildren(codigo(ta.value));
    const n = ta.value.split('\n').length;
    if (num.childElementCount !== n || num.dataset.erro !== String(erro)) { num.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', { class: i + 1 === erro ? 'erro' : '' }, String(i + 1)))); num.dataset.erro = String(erro); }
  };
  ta.value = valor;
  ta.addEventListener('input', () => { erro = 0; pinta(); aoMudar?.(ta.value); });
  // Enter mantém o recuo; "}" no começo da linha recua. O Tab continua mudando de campo, para ninguém ficar preso aqui.
  ta.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = ta.selectionStart, ini = ta.value.lastIndexOf('\n', a - 1) + 1, linha = ta.value.slice(ini, a);
    if (e.key === 'Enter') { e.preventDefault(); const rec = linha.match(/^\s*/)[0] + (/\{\s*(\/\/.*)?$/.test(linha) ? '  ' : ''); ta.setRangeText('\n' + rec, a, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    else if (e.key === '}' && a === ta.selectionEnd && /^\s{2,}$/.test(linha)) { e.preventDefault(); ta.setRangeText('}', a - 2, a, 'end'); ta.dispatchEvent(new Event('input')); }
  });
  pinta();
  return {
    el: h('div', { class: 'ed' }, h('div', { class: 'ed-rola' }, num, h('div', { class: 'ed-pilha' }, fundo, ta))), ta,
    valor: () => ta.value, por(v) { ta.value = v; erro = 0; pinta(); aoMudar?.(v); }, marcar(l) { erro = l || 0; pinta(); },
  };
}

// ---------- placa de trilhas ----------
const PERNAS = { led: ['A', 'K'], diodo: ['A', 'K'], npn: ['B', 'C', 'E'], nmos: ['G', 'D', 'S'] };
const NOME = {
  resistor: ['resistor', 'resistor'], capacitor: ['capacitor', 'capacitor'], led: ['LED', 'LED'], diodo: ['diodo', 'diode'], npn: ['transistor', 'transistor'], nmos: ['MOSFET', 'MOSFET'],
  fonte: ['fonte', 'supply'], pino: ['pino', 'pin'], rele: ['relé', 'relay'], motor: ['motor', 'motor'], corrente: ['corrente', 'current'],
};
function icone(p) {
  if (p.t === 'resistor') return iconePeca({ p: 'resistor', r: p.r ?? 1000 });
  if (p.t === 'led') return iconePeca({ p: 'led', cor: p.cor });
  const fio = d => s('path', { d, stroke: '#b9b9a0', 'stroke-width': 2.4, fill: 'none', 'stroke-linejoin': 'round' }), cx = (x, y, w, a, f, r = 2) => s('rect', { x, y, width: w, height: a, rx: r, fill: f });
  const t = (x, y, z) => s('text', { x, y, class: 'ic-t', 'text-anchor': 'middle' }, z);
  const d = {
    capacitor: () => [fio('M4 15 H30 M50 15 H76'), cx(28, 4, 24, 22, '#3f6fa0', 4), cx(45, 4, 4, 22, '#cfdbe6', 0)],
    diodo: () => [fio('M4 15 H76'), cx(24, 7, 32, 16, '#23201a', 3), cx(48, 7, 4, 16, '#dcdccb', 0)],
    npn: () => [fio('M32 20 V29 M40 20 V29 M48 20 V29'), s('path', { d: 'M26 21 V11 a14 10 0 0 1 28 0 V21Z', fill: '#23201a' }), t(40, 17, 'BC')],
    nmos: () => [fio('M32 20 V29 M40 20 V29 M48 20 V29'), cx(26, 1, 28, 6, '#aeb8b0', 1), cx(26, 6, 28, 15, '#23201a', 1), t(40, 17, 'FET')],
    fonte: () => [cx(18, 5, 44, 20, '#4a4436', 3), t(29, 19, '−'), t(51, 19, '+')],
    pino: () => [cx(20, 5, 40, 20, '#14573a', 2), s('circle', { cx: 40, cy: 15, r: 6, fill: '#d9a066' }), s('circle', { cx: 40, cy: 15, r: 2.4, fill: '#0b3a24' })],
    rele: () => [cx(20, 3, 40, 22, '#3f6fa0', 3), t(40, 18, 'K')],
    motor: () => [s('circle', { cx: 40, cy: 15, r: 13, fill: '#aeb8b0' }), t(40, 20, 'M')],
  }[p.t];
  return s('svg', { class: 'icone-peca', viewBox: '0 0 80 30', width: 80, height: 30, 'aria-hidden': 'true', focusable: 'false' }, ...(d ? d() : [fio('M4 15 H76')]));
}
const valorDe = (p, v) => p.t === 'resistor' ? comUnidade(v, 'Ω') : p.t === 'capacitor' ? comUnidade(v, 'F') : String(v);

// Vista pelo lado da solda: trilhas verticais de cobre; cada perna é uma linha que se solda numa das trilhas.
export function placaDeTrilhas(etapa, { inicio, aoMudar }) {
  const cols = etapa.trilhas, nomeT = t => T(etapa.nomes?.[t]) || t;
  const monta = {}; let fixo = false;
  for (const p of etapa.pecas) { const m = inicio?.[p.id]; monta[p.id] = { n: p.n.map((x, i) => cols.includes(m?.n?.[i]) ? m.n[i] : x), v: m?.v ?? p.v }; }
  const celulas = new Map(), leituras = new Map(), correntes = new Map(), icones = new Map();
  const pinta = (id, i) => { const v = monta[id].n[i], k = cols.indexOf(v);
    celulas.get(`${id}.${i}`).forEach((b, j) => { const on = j - 1 === k; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle('passa', j > 0 && j - 1 <= k); }); };
  const mudou = () => { limpaLeitura(); aoMudar?.(copia()); };
  const poe = (id, i, j, foca) => { monta[id].n[i] = j < 0 ? null : cols[j]; pinta(id, i); if (foca) celulas.get(`${id}.${i}`)[j + 1].focus(); mudou(); };
  const copia = () => JSON.parse(JSON.stringify(monta));
  const tabela = h('div', { class: 'pt-placa', 'data-n': cols.length });
  const topo = h('div', { class: 'pt-linha pt-topo' }, h('span', { class: 'pt-canto' }, cols.length > 6 ? L('trilhas (V)', 'strips (V)') : L('trilhas', 'strips')), cols.map(t => { const v = h('output', { class: 'pt-v' }); leituras.set(t, v); return h('span', { class: 'pt-nome' }, h('b', {}, nomeT(t)), v); }));
  tabela.append(topo);
  const cab = (p, valor, extra) => { const ic = h('span', { class: 'pt-ic' }, icone(p)), c = h('output', { class: 'pt-i' }); icones.set(p.id, ic); correntes.set(p.id, c);
    return h('div', { class: `pt-cab ${extra ? 'escolhe' : ''}` }, ic, h('b', {}, p.nomeTela || p.id), h('span', { class: 'pt-tipo' }, valor), extra, c); };
  // o que já está soldado
  const fixas = etapa.fixas({}).filter(p => p.t !== 'corrente');
  if (fixas.length) tabela.append(h('p', { class: 'pt-secao' }, L('Já soldado', 'Already soldered')));
  for (const p of fixas) {
    const nm = p.nome ? T(p.nome) : p.id, pn = p.n.map(x => cols.indexOf(x)), a = Math.min(...pn), b = Math.max(...pn);
    const val = p.t === 'fonte' && typeof p.v === 'number' ? comUnidade(p.v, 'V') : p.t === 'resistor' && typeof p.r === 'number' ? comUnidade(p.r, 'Ω') : '';
    tabela.append(h('div', { class: 'pt-peca fixa' }, cab({ ...p, nomeTela: nm }, `${T(NOME[p.t] || p.t)} ${val}`),
      h('div', { class: 'pt-linha', role: 'img', 'aria-label': L(`${nm} ligado em `, `${nm} connected to `) + p.n.map(nomeT).join(L(' e ', ' and ')) }, h('span', { class: 'pt-perna' }),
        cols.map((_, j) => h('span', { class: `pt-cel ${pn.includes(j) ? 'solda' : ''} ${pn.length > 1 && j >= a && j < b ? 'dir' : ''} ${pn.length > 1 && j > a && j <= b ? 'esq' : ''}` })))));
  }
  tabela.append(h('p', { class: 'pt-secao' }, L('Para soldar: toque numa trilha em cada linha', 'To solder: tap a strip on each row')));
  for (const p of etapa.pecas) {
    const nomes = PERNAS[p.t] || ['1', '2'];
    let sel = null;
    const val = v => p.t === 'resistor' ? { ...p, r: v } : p;
    if (p.valores) sel = h('select', { 'aria-label': L(`Valor de ${p.id}`, `Value of ${p.id}`), onchange: () => { monta[p.id].v = p.valores[+sel.value]; icones.get(p.id).replaceChildren(icone(val(monta[p.id].v))); mudou(); } },
      p.valores.map((v, i) => { const o = h('option', { value: String(i) }, valorDe(p, v)); if (v === monta[p.id].v) o.selected = true; return o; }));
    tabela.append(h('div', { class: `pt-peca t-${p.t}` }, cab(val(monta[p.id].v), T(NOME[p.t]) + (!sel && p.v ? ` ${p.v}` : ''), sel),
      p.n.map((_, i) => {
        const ks = [h('button', { type: 'button', role: 'radio', class: 'pt-perna', 'aria-label': L('solta', 'loose'), title: L('Soltar a perna', 'Lift the leg'), onclick: () => poe(p.id, i, -1) }, nomes[i]),
          ...cols.map((t, j) => h('button', { type: 'button', role: 'radio', class: 'pt-cel', 'aria-label': nomeT(t), onclick: () => poe(p.id, i, j) }))];
        celulas.set(`${p.id}.${i}`, ks);
        const gr = h('div', { class: 'pt-linha', role: 'radiogroup', 'aria-label': L(`${p.id}, perna ${nomes[i]}`, `${p.id}, leg ${nomes[i]}`) }, ks);
        gr.addEventListener('keydown', e => { const k = ks.indexOf(document.activeElement); if (k < 0) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); poe(p.id, i, (k + d + ks.length) % ks.length - 1, true); });
        pinta(p.id, i); return gr;
      })));
    pintaTudo(p);
  }
  function pintaTudo(p) { p.n.forEach((_, i) => pinta(p.id, i)); }
  function limpaLeitura() { if (!fixo) return; fixo = false; leituras.forEach(o => { o.textContent = ''; }); correntes.forEach(o => { o.textContent = ''; }); icones.forEach(o => o.classList.remove('queimou')); tabela.classList.remove('ligada'); }
  return {
    el: h('div', { class: 'pt-rola' }, tabela), monta: copia,
    por(m) { for (const p of etapa.pecas) { const x = m[p.id]; monta[p.id] = { n: p.n.map((q, i) => x?.n?.[i] ?? q), v: x?.v ?? p.v }; pintaTudo(p); const sl = icones.get(p.id).parentElement.querySelector('select'); if (sl) { sl.value = String(p.valores.indexOf(monta[p.id].v)); icones.get(p.id).replaceChildren(icone(p.t === 'resistor' ? { ...p, r: monta[p.id].v } : p)); } } mudou(); },
    // tensões nas trilhas e corrente em cada peça, com a placa ligada
    ler(r) { fixo = true; tabela.classList.add('ligada');
      leituras.forEach((o, t) => { const v = t === 'GND' ? 0 : r.V[t]; o.textContent = v == null ? '–' : cols.length > 6 ? n1(v, lg(), Math.abs(v) >= 10 ? 1 : 2) : `${n1(v, lg(), 2)} V`; });
      correntes.forEach((o, id) => { const i = r.I[id]; o.textContent = i == null ? '' : comUnidade(Math.abs(i) < 1e-8 ? 0 : Math.abs(i), 'A'); });
      for (const f of r.f || []) icones.get(f.id)?.classList.add('queimou'); },
  };
}

// ---------- telas de medida ----------
// Redesenha com a largura real, para o texto ter sempre o mesmo tamanho no celular e no computador
function telaMedida(classe, desenha) {
  const el = h('div', { class: classe }); let larg = 0;
  const faz = () => { const w = Math.floor(el.clientWidth); if (!w || w === larg) return; larg = w; el.replaceChildren(desenha(w)); };
  new ResizeObserver(faz).observe(el);
  return { el, refaz() { larg = 0; faz(); } };
}

const lista = (run, k) => typeof k === 'number' ? run.pinos.get(k) : k[0] === 'd' ? (run.leituras.get(+k.slice(1)) ?? run.leituras.get(k.slice(1))) : run.leituras.get(k);
const noTempo = (l, us) => { let a = 0, b = l.length - 1, v = l[0]?.[1] ?? 0; while (a <= b) { const m = a + b >> 1; if (l[m][0] <= us) { v = l[m][1]; a = m + 1; } else b = m - 1; } return v; };

export function analisador(run, sinais) {
  const S = sinais.map(([k, nome]) => ({ k, nome: T(nome), an: typeof k === 'string' && k[0] === 'a', l: lista(run, k) || [] })).map(x => typeof x.k === 'number' && x.l.length ? { ...x, l: [[0, 0], ...x.l] } : x), dur = Math.max(run.t, 1e-3);
  let zoom = 1, cur = 0;
  const janela = () => { const w = dur / zoom, a = Math.max(0, Math.min(dur - w, cur - w / 2)); return [a, a + w]; };
  const leitura = x => { const v = noTempo(x.l, cur * 1000); return x.an ? `${n1(v * 100, lg(), 0)}%` : v === 0 ? L('baixo', 'low') : v === 1 ? L('alto', 'high') : `PWM ${n1(v * 100, lg(), 0)}%`; };
  const tela = telaMedida('md-tela', W => {
    const [a, b] = janela(), X = ms => (ms - a) / (b - a) * W, alt = x => x.an ? 66 : 52; let y = 4; const g = [];
    for (let i = 1; i < 5; i++) g.push(s('path', { d: `M${W * i / 5} 0 V${S.reduce((q, x) => q + alt(x), 8)}`, class: 'md-grade' }));
    for (const z of run.sonos || []) { const x1 = Math.max(0, X(z.t / 1000)), x2 = Math.min(W, X((z.t + z.us) / 1000)); if (x2 > x1) g.push(s('rect', { x: x1, y: 0, width: x2 - x1, height: S.reduce((q, x) => q + alt(x), 8), class: 'md-sono' })); }
    for (const x of S) {
      const H = alt(x), base = y + H - 7, topo = y + 22, Y = v => base - Math.max(0, Math.min(1, v)) * (base - topo); let d = '', v = noTempo(x.l, a * 1000);
      if (!x.l.length) v = 0; d = `M0 ${Y(v)}`; let ux = 0;
      for (const [us, nv] of x.l) { const ms = us / 1000; if (ms <= a) continue; if (ms > b) break; const px = X(ms); if (x.an) { if (px - ux < .7) continue; d += ` L${px.toFixed(1)} ${Y(nv).toFixed(1)}`; ux = px; } else d += ` H${px.toFixed(1)} V${Y(nv).toFixed(1)}`; v = nv; }
      d += ` H${W}`;
      g.push(s('path', { d: `M0 ${base + 5} H${W}`, class: 'md-sep' }), s('path', { d, class: x.an ? 'md-an' : 'md-dig' }), s('text', { x: 4, y: y + 12, class: 'md-t' }, `${x.nome}`)); y += H;
    }
    for (const r of run.resets || []) { const px = X(r.t / 1000); if (px >= 0 && px <= W) g.push(s('path', { d: `M${px} 0 V${y + 4}`, class: 'md-reset' })); }
    const cx = X(cur); g.push(s('path', { d: `M${cx} 0 V${y + 4}`, class: 'md-cur' }));
    const eixo = [0, 1, 2, 3, 4, 5].filter(i => W > 420 || i % 5 === 0).map(i => s('text', { x: W * i / 5, y: y + 20, class: 'md-t eixo', 'text-anchor': i === 0 ? 'start' : i === 5 ? 'end' : 'middle' }, tempo(a + (b - a) * i / 5)));
    return s('svg', { viewBox: `0 0 ${W} ${y + 26}`, width: W, height: y + 26, 'aria-hidden': 'true', focusable: 'false' }, g, eixo);
  });
  const ler = h('ul', { class: 'md-ler' }), faixa = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': L('Cursor no tempo', 'Time cursor') });
  const diz = () => { const v = S.map(x => `${x.nome}: ${leitura(x)}`); ler.replaceChildren(h('li', {}, h('b', {}, tempo(cur))), ...v.map(x => h('li', {}, x))); faixa.setAttribute('aria-valuetext', [tempo(cur), ...v].join(', ')); nz.textContent = `${zoom}×`; faixa.step = String(Math.max(1 / 1000, 5 / zoom)); };
  faixa.addEventListener('input', () => { cur = +faixa.value / 1000 * dur; diz(); tela.refaz(); });
  const nz = h('span', { class: 'md-zoom' }), Z = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000];
  const mz = d => { zoom = Z[Math.max(0, Math.min(Z.length - 1, Z.indexOf(zoom) + d))]; diz(); tela.refaz(); };
  diz();
  return h('div', { class: 'md' }, tela.el, h('div', { class: 'md-ctl' }, faixa,
    h('button', { type: 'button', class: 'md-bt', 'aria-label': L('Afastar o tempo', 'Zoom out in time'), onclick: () => mz(-1) }, '−'), nz, h('button', { type: 'button', class: 'md-bt', 'aria-label': L('Aproximar o tempo', 'Zoom in on time'), onclick: () => mz(1) }, '+')), ler);
}

export function osciloscopio(etapa, r) {
  const { no, junto, dur } = etapa.escopo, nm = t => T(etapa.nomes?.[t]) || t, cn = [no, junto].filter(Boolean).map(k => ({ k, p: r.s[k] || [] }));
  const vs = cn.flatMap(c => c.p.map(q => q[1])), top = Math.max(1, ...vs), bot = Math.min(0, ...vs);
  const tela = telaMedida('md-tela osc', W => {
    const H = 190, X = t => t / dur * W, Y = v => 20 + (top - v) / (top - bot || 1) * (H - 32), g = [];
    for (let i = 1; i < 10; i++) g.push(s('path', { d: `M${W * i / 10} 0 V${H}`, class: 'md-grade' })); for (let i = 1; i < 5; i++) g.push(s('path', { d: `M0 ${H * i / 5} H${W}`, class: 'md-grade' }));
    [...cn].reverse().forEach(c => { let d = '', ux = -9, uy = 0; c.p.forEach(([t, v], i) => { const x = X(t), y = Y(v); if (i && x - ux < .5 && Math.abs(y - uy) < 2) return; d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `; ux = x; uy = y; }); if (d) g.push(s('path', { d, class: c.k === no ? 'osc-a' : 'osc-b' })); });
    g.push(s('text', { x: 4, y: 14, class: 'md-t' }, `${n1(top, lg(), 1)} V`), s('text', { x: 4, y: H - 4, class: 'md-t' }, `${n1(bot, lg(), 1)} V`), s('text', { x: W - 4, y: H + 16, class: 'md-t eixo', 'text-anchor': 'end' }, tempo(dur * 1000)), s('text', { x: 0, y: H + 16, class: 'md-t eixo' }, '0'));
    return s('svg', { viewBox: `0 0 ${W} ${H + 20}`, width: W, height: H + 20, 'aria-hidden': 'true', focusable: 'false' }, g);
  });
  return h('figure', { class: 'md' }, tela.el, h('figcaption', { class: 'md-leg' }, cn.map(c => h('span', { class: c.k === no ? 'a' : 'b' }, L(`trilha ${nm(c.k)}: de `, `strip ${nm(c.k)}: from `) + `${n1(Math.min(...c.p.map(q => q[1])), lg(), 2)} ` + L('a', 'to') + ` ${n1(Math.max(...c.p.map(q => q[1])), lg(), 2)} V`))));
}

// Tudo o que a placa disse ou sofreu, em ordem de tempo
export function diario(run) {
  const por = { wdt: L('o cão de guarda reiniciou a placa', 'the watchdog restarted the board'), energia: L('a energia caiu e voltou', 'power went out and came back') };
  const ev = [...run.linhas.map(l => [l.t, 'serial', l.txt]), ...run.mqtt.map(m => [m.t, 'mqtt', `${m.topico} ← ${m.carga}${m.retida ? L(' (retida)', ' (retained)') : ''}${m.testamento ? L(' (testamento)', ' (last will)') : ''}`]),
    ...run.resets.map(r => [r.t, 'reset', por[r.por] || L('reiniciou', 'restarted')]), ...run.sonos.map(z => [z.t, 'sono', L('dormiu ', 'slept ') + tempo(z.us / 1000)]), ...run.conexoes.map(c => [c.t, 'rede', c.ok ? L('conectou ao servidor MQTT', 'connected to the MQTT broker') : L('tentou conectar e falhou', 'tried to connect and failed')])]
    .map((x, i) => [...x, i]).sort((a, b) => a[0] - b[0] || a[3] - b[3]);
  if (!ev.length) return null;
  return h('ol', { class: 'dr', tabindex: '0', 'aria-label': L('Diário da placa', 'Board log'), translate: 'no' }, ev.slice(0, 400).map(([t, k, txt]) => h('li', { class: `dr-${k}` }, h('span', { class: 'dr-t' }, tempo(t / 1000, 3)), h('span', {}, txt || ' '))));
}
