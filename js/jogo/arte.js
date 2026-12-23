// Firefly.ino: as figuras das lições, desenhadas na hora em SVG, no mesmo papel recortado da cena.
// Cada figura é um palco 640x300: fundo do ato (img/palco-N.webp) e, por cima, o chão de placa de circuito
// onde ficam as peças. Regras de eletrônica que o desenho respeita: todo fio termina numa ilha de solda,
// o LED mostra anodo (+, perna dobrada) e catodo (lado chato), as pilhas em série mostram + e −.
import { s } from './ui.js';
import { L, num } from './i18n.js';
import * as S from './sim.js';

const COBRE = '#c47a3e', COBRE_E = '#6b3a17', LUZ = '#e8f060', CREME = '#efe4c2', CARVAO = '#2e2a22', PLACA_E = '#0b3a24';
const Y = 226;          // fila de ilhas onde as peças se apoiam
const YR = 282;         // trilha de retorno, na frente da placa

const papel = (...f) => s('g', { filter: 'url(#pf-papel)' }, ...f);
const fino = (...f) => s('g', { filter: 'url(#pf-fino)' }, ...f);
const silk = (x, y, t, a = 'middle', cls = 'silk') => s('text', { x, y, 'text-anchor': a, class: cls }, t);
const ilha = (x, y) => s('g', {}, s('circle', { cx: x, cy: y, r: 6.5, fill: '#d08a4a', stroke: COBRE_E, 'stroke-width': 1 }), s('circle', { cx: x, cy: y, r: 2.4, fill: PLACA_E }));
const HALO = { '#e8f060': 'luz', '#ff6a4a': 'verm', '#ffd23a': 'amar', '#7ad8ff': 'azul', '#fbffe6': 'bran', '#f3ecc0': 'lua', '#ffb03a': 'lar', '#b8f070': 'fungo' };
// Halo de luz: gradiente radial (mais leve que desfoque e sem borda de disco)
export function brilho(x, y, r, cor = LUZ, op = .85) {
  return s('circle', { class: 'brilho', cx: x, cy: y, r: r * 1.5, fill: `url(#h-${HALO[cor] || 'luz'})`, opacity: Math.min(1, op * 1.05), 'pointer-events': 'none' });
}
// Trilha de cobre na placa; "viva" = corrente passando (brilho e pontos andando no sentido da corrente)
function trilha(d, viva) {
  return s('g', { class: viva ? 'trilha viva' : 'trilha' },
    viva ? s('path', { d, fill: 'none', stroke: LUZ, 'stroke-width': 9, opacity: .45, filter: 'url(#pf-brilho2)', 'stroke-linejoin': 'round' }) : null,
    s('path', { d, fill: 'none', stroke: COBRE_E, 'stroke-width': 7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    s('path', { d, fill: 'none', stroke: viva ? '#e9b26e' : COBRE, 'stroke-width': 4.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    viva ? s('path', { d, fill: 'none', stroke: '#fbffd0', 'stroke-width': 2.4, 'stroke-dasharray': '2 16', 'stroke-linecap': 'round', class: 'fluxo' }) : null);
}
// Fio de cobre solto (jumper), com reflexo
function fio(d, cor = COBRE, w = 3.4) {
  return fino(s('path', { d, fill: 'none', stroke: COBRE_E, 'stroke-width': w + 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    s('path', { d, fill: 'none', stroke: cor, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    s('path', { d, fill: 'none', stroke: '#f2c08a', 'stroke-width': 1, 'stroke-linecap': 'round', opacity: .8, transform: 'translate(-.5 -.7)' }));
}

// ---------------- peças (vistas de frente, em pé na placa) ----------------
// Cada peça devolve { g, a:[x,y], b:[x,y] }: os dois terminais (ilhas) onde chegam as trilhas.

export function resistor(cx, r, { y = Y, rotulo = 'R1', valor = true, largura = 40 } = {}) {
  const [d1, d2, m] = S.faixas(r);
  const cores = [S.HEX_FAIXA[d1], S.HEX_FAIXA[d2], m >= 0 ? S.HEX_FAIXA[m] : (m === -1 ? '#d4af37' : '#c0c0c0'), '#d8b04a'];
  const by = y - 22;
  const g = s('g', { class: 'peca resistor' },
    fino(s('path', { d: `M${cx - largura} ${y} V${by} H${cx + largura} V${y}`, fill: 'none', stroke: '#c9c9b0', 'stroke-width': 2.6, 'stroke-linejoin': 'round' })),
    papel(s('path', { d: `M${cx - 27} ${by - 7} C${cx - 27} ${by - 11} ${cx - 20} ${by - 11} ${cx - 17} ${by - 9} L${cx + 17} ${by - 9} C${cx + 20} ${by - 11} ${cx + 27} ${by - 11} ${cx + 27} ${by - 7} L${cx + 27} ${by + 7} C${cx + 27} ${by + 11} ${cx + 20} ${by + 11} ${cx + 17} ${by + 9} L${cx - 17} ${by + 9} C${cx - 20} ${by + 11} ${cx - 27} ${by + 11} ${cx - 27} ${by + 7}Z`, fill: '#d9c28e' }),
      ...cores.map((c, i) => s('rect', { x: cx - 18 + i * 9 + (i === 3 ? 5 : 0), y: by - 9, width: 4.5, height: 18, fill: c }))),
    ilha(cx - largura, y), ilha(cx + largura, y),
    rotulo ? silk(cx, y + 20, rotulo) : null,
    valor ? silk(cx, by - 16, ohms(r), 'middle', 'silk valor') : null);
  return { g, a: [cx - largura, y], b: [cx + largura, y] };
}
export function ohms(r) {
  if (r >= 1e6) return `${num(r / 1e6)} MΩ`;
  if (r >= 1000) return `${num(r / 1000)} kΩ`;
  return `${num(r)} Ω`;
}

// LED: anodo (+) com a perna dobrada e mais comprida; catodo do lado chato do corpo.
export function led(cx, { y = Y, cor = 'vermelho', estado = 'apagado', invertido = false, rotulo = 'D1', brilhoFrac = null } = {}) {
  const corOn = S.COR_LED[cor] || LUZ;
  const aceso = estado === 'aceso' || estado === 'fraco' || (brilhoFrac != null && brilhoFrac > 0);
  const queimado = estado === 'queimado';
  const frac = brilhoFrac != null ? brilhoFrac : estado === 'fraco' ? .3 : 1;
  const xa = invertido ? cx + 9 : cx - 9, xk = invertido ? cx - 9 : cx + 9; // anodo e catodo
  const corpo = queimado ? '#4a4038' : aceso ? corOn : mistura(corOn);
  const topo = y - 58;
  const g = s('g', { class: `peca led ${aceso ? 'aceso' : ''} ${queimado ? 'queimado' : ''}` },
    aceso ? s('g', { opacity: .25 + .75 * frac }, brilho(cx, topo + 12, 46, corOn, .95)) : null,
    // pernas: o anodo dobra (é a mais comprida)
    fino(s('path', { d: `M${xa} ${y} V${y - 18} L${xa + (invertido ? -3 : 3)} ${y - 26} V${topo + 30}`, fill: 'none', stroke: '#c9c9b0', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
      s('path', { d: `M${xk} ${y} V${topo + 30}`, fill: 'none', stroke: '#c9c9b0', 'stroke-width': 2.6 })),
    papel(s('path', { d: `M${cx - 14} ${topo + 30} V${topo + 12} A14 14 0 0 1 ${cx + 14} ${topo + 12} V${topo + 30}Z`, fill: corpo }),
      // aba com o lado chato no catodo
      s('path', { d: invertido ? `M${cx - 14} ${topo + 28} H${cx + 17} V${topo + 34} H${cx - 14}Z` : `M${cx - 17} ${topo + 28} H${cx + 14} V${topo + 34} H${cx - 17}Z`, fill: corpo }),
      s('path', { d: `M${cx - 7} ${topo + 8} q4 -7 11 -7`, stroke: '#fff', 'stroke-width': 2, fill: 'none', opacity: aceso ? .8 : .35 })),
    queimado ? s('g', { class: 'fumaca' }, s('path', { d: `M${cx} ${topo - 4} c-10 -10 8 -16 -2 -28 c-8 -10 10 -14 4 -24`, stroke: '#cfc8b8', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', opacity: .7 }),
      s('path', { d: `M${cx - 6} ${topo + 14} l6 6 l-4 5 l7 6`, stroke: '#1b1712', 'stroke-width': 1.6, fill: 'none' })) : null,
    ilha(xa, y), ilha(xk, y),
    silk(xa + (invertido ? 12 : -12), y + 4, '+', 'middle', 'silk mais'),
    rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [xa, y], b: [xk, y], anodo: [xa, y], catodo: [xk, y] };
}
// cor apagada: a mesma cor, escurecida e acinzentada
function mistura(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = c => Math.round(c * .45 + 0x55 * .35);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

export function chave(cx, { y = Y, aberta = false, rotulo = 'S1' } = {}) {
  const ang = aberta ? -34 : -4;
  const g = s('g', { class: 'peca chave' },
    papel(s('rect', { x: cx - 32, y: y - 9, width: 64, height: 15, rx: 4, fill: CARVAO })),
    ilha(cx - 24, y), ilha(cx + 24, y),
    fino(s('g', { transform: `rotate(${ang} ${cx - 24} ${y - 2})` }, s('path', { d: `M${cx - 24} ${y - 2} L${cx + 28} ${y - 4}`, stroke: '#e0c08a', 'stroke-width': 6, 'stroke-linecap': 'round' }))),
    rotulo ? silk(cx, y + 22, rotulo) : null);
  return { g, a: [cx - 24, y], b: [cx + 24, y] };
}

export function botao(cx, { y = Y, apertado = false, rotulo = 'S1' } = {}) {
  const h = apertado ? 4 : 9;
  const g = s('g', { class: 'peca botao' },
    fino(s('path', { d: `M${cx - 16} ${y} V${y - 8} M${cx + 16} ${y} V${y - 8}`, stroke: '#c9c9b0', 'stroke-width': 2.6 })),
    papel(s('rect', { x: cx - 20, y: y - 22, width: 40, height: 16, rx: 2, fill: '#26231d' }),
      s('rect', { x: cx - 10, y: y - 22 - h, width: 20, height: h + 2, rx: 3, fill: apertado ? '#a8a089' : '#cfc6a6' })),
    ilha(cx - 16, y), ilha(cx + 16, y),
    rotulo ? silk(cx, y + 22, rotulo) : null);
  return { g, a: [cx - 16, y], b: [cx + 16, y] };
}

export function ldr(cx, { y = Y, rotulo = 'LDR', luz = .5 } = {}) {
  const g = s('g', { class: 'peca ldr' },
    fino(s('path', { d: `M${cx - 8} ${y} V${y - 26} M${cx + 8} ${y} V${y - 26}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('circle', { cx, cy: y - 38, r: 15, fill: '#d9b56a' }),
      s('path', { d: `M${cx - 9} ${y - 44} h12 v4 h-12 v4 h12 v4 h-12`, stroke: '#8a3b1c', 'stroke-width': 2, fill: 'none' })),
    luz > .6 ? brilho(cx + 20, y - 70, 18, '#f3ecc0', .5) : null,
    ilha(cx - 8, y), ilha(cx + 8, y), rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [cx - 8, y], b: [cx + 8, y] };
}

export function pot(cx, { y = Y, rotulo = 'P1', giro = .5 } = {}) {
  const ang = -135 + 270 * giro;
  const g = s('g', { class: 'peca pot' },
    fino(s('path', { d: `M${cx - 14} ${y} V${y - 12} M${cx} ${y} V${y - 12} M${cx + 14} ${y} V${y - 12}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('rect', { x: cx - 22, y: y - 40, width: 44, height: 30, rx: 4, fill: '#2f5f88' }),
      s('circle', { cx, cy: y - 48, r: 13, fill: '#d9cfa6' })),
    fino(s('path', { d: `M${cx} ${y - 48} l${(9 * Math.sin(ang * Math.PI / 180)).toFixed(1)} ${(-9 * Math.cos(ang * Math.PI / 180)).toFixed(1)}`, stroke: CARVAO, 'stroke-width': 3, 'stroke-linecap': 'round' })),
    ilha(cx - 14, y), ilha(cx, y), ilha(cx + 14, y), rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [cx - 14, y], b: [cx + 14, y], meio: [cx, y] };
}

export function buzzer(cx, { y = Y, tocando = false, rotulo = 'BZ1' } = {}) {
  const g = s('g', { class: `peca buzzer ${tocando ? 'tocando' : ''}` },
    fino(s('path', { d: `M${cx - 8} ${y} V${y - 10} M${cx + 8} ${y} V${y - 10}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('rect', { x: cx - 20, y: y - 40, width: 40, height: 30, rx: 6, fill: '#1e1c18' }), s('ellipse', { cx, cy: y - 40, rx: 20, ry: 5, fill: '#3a362e' }), s('circle', { cx, cy: y - 40, r: 3, fill: '#0b0a08' })),
    tocando ? s('g', { class: 'ondas' }, [14, 24, 34].map(r => s('path', { d: `M${cx + r * .7} ${y - 40 - r * .7} a${r} ${r} 0 0 1 ${r * .5} ${r * .6}`, stroke: LUZ, 'stroke-width': 2.4, fill: 'none', opacity: .8 }))) : null,
    silk(cx - 16, y + 4, '+', 'middle', 'silk mais'),
    ilha(cx - 8, y), ilha(cx + 8, y), rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [cx - 8, y], b: [cx + 8, y] };
}

export function motor(cx, { y = Y, girando = false, rotulo = 'M1' } = {}) {
  const g = s('g', { class: `peca motor ${girando ? 'girando' : ''}` },
    fino(s('path', { d: `M${cx - 10} ${y} V${y - 12} M${cx + 10} ${y} V${y - 12}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('rect', { x: cx - 24, y: y - 50, width: 48, height: 38, rx: 10, fill: '#b9b4a2' }), s('rect', { x: cx - 24, y: y - 22, width: 48, height: 10, fill: '#8a8576' })),
    s('g', { class: 'helice', style: { 'transform-origin': `${cx}px ${y - 62}px` } },
      papel(s('path', { d: `M${cx} ${y - 62} l-26 -6 q-4 6 0 12Z M${cx} ${y - 62} l26 6 q4 -6 0 -12Z`, fill: '#d9a066' }), s('circle', { cx, cy: y - 62, r: 4, fill: CARVAO }))),
    fino(s('path', { d: `M${cx} ${y - 50} V${y - 60}`, stroke: '#ddd', 'stroke-width': 3 })),
    ilha(cx - 10, y), ilha(cx + 10, y), rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [cx - 10, y], b: [cx + 10, y] };
}

export function diodo(cx, { y = Y, rotulo = 'D2' } = {}) {
  const g = s('g', { class: 'peca diodo' },
    fino(s('path', { d: `M${cx - 32} ${y} V${y - 18} H${cx + 32} V${y}`, fill: 'none', stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('rect', { x: cx - 16, y: y - 25, width: 32, height: 14, rx: 4, fill: '#1e1c18' }), s('rect', { x: cx + 7, y: y - 25, width: 5, height: 14, fill: '#cfcfc0' })),
    ilha(cx - 32, y), ilha(cx + 32, y), rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [cx - 32, y], b: [cx + 32, y] };
}

export function capacitor(cx, { y = Y, rotulo = 'C1' } = {}) {
  const g = s('g', { class: 'peca capacitor' },
    fino(s('path', { d: `M${cx - 6} ${y} V${y - 10} M${cx + 6} ${y} V${y - 10}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('rect', { x: cx - 15, y: y - 52, width: 30, height: 42, rx: 5, fill: '#2e4a6a' }), s('rect', { x: cx + 6, y: y - 52, width: 6, height: 42, fill: '#8aa6c4' })),
    silk(cx - 16, y + 4, '+', 'middle', 'silk mais'),
    ilha(cx - 6, y), ilha(cx + 6, y), rotulo ? silk(cx, y + 20, rotulo) : null);
  return { g, a: [cx - 6, y], b: [cx + 6, y] };
}

// Lugar vazio do exercício: a peça que falta (nada de sobrepor o suporte das pilhas)
export function vaga(cx, { y = Y, largura = 40, ativo = true } = {}) {
  const g = s('g', { class: `peca vaga ${ativo ? 'ativa' : ''}` },
    s('rect', { x: cx - largura + 10, y: y - 40, width: 2 * largura - 20, height: 30, rx: 5, fill: '#0b3a24', stroke: LUZ, 'stroke-width': 2.4, 'stroke-dasharray': '6 5' }),
    silk(cx, y - 19, '?', 'middle', 'silk vaga-t'),
    ilha(cx - largura, y), ilha(cx + largura, y));
  return { g, a: [cx - largura, y], b: [cx + largura, y] };
}

// Suporte de pilhas AA em série, com + e − em cada uma e a tensão total serigrafada
export function pilhas(n = 2, { x = 22, y = Y } = {}) {
  const ch = 26, gap = 3, w = 112;
  const y0 = y - (n >= 3 ? (n - 2) * (ch + gap) : 0) - 2;
  const cel = [];
  for (let i = 0; i < n; i++) {
    const cy = y0 + i * (ch + gap), maisDireita = i % 2 === 0;
    cel.push(s('rect', { x: x + 6, y: cy - ch / 2, width: w - 12, height: ch, rx: 4, fill: COBRE }),
      s('rect', { x: maisDireita ? x + 6 : x + w - 18, y: cy - ch / 2, width: 12, height: ch, rx: 3, fill: '#2b2620' }),
      s('rect', { x: maisDireita ? x + w - 8 : x + 2, y: cy - 5, width: 6, height: 10, rx: 1, fill: '#d9d4c4' }));
  }
  const yMais = y0, yMenos = y0 + (n - 1) * (ch + gap);
  const xs = x + w + 14;
  const rotulos = [];
  for (let i = 0; i < n; i++) {
    const cy = y0 + i * (ch + gap), maisDireita = i % 2 === 0;
    rotulos.push(silk(x + w / 2, cy + 4, '1,5 V'.replace(',', L(',', '.')), 'middle', 'silk cel'),
      silk(maisDireita ? x + w - 22 : x + 22, cy + 5, '+', 'middle', 'silk cel-s'), silk(maisDireita ? x + 22 : x + w - 22, cy + 5, '−', 'middle', 'silk cel-s'));
  }
  const ultimoMenosDireita = (n - 1) % 2 === 0 ? false : true; // célula par: − à esquerda
  const g = s('g', { class: 'peca pilhas' },
    papel(s('rect', { x, y: y0 - ch / 2 - 6, width: w, height: n * (ch + gap) + 9, rx: 7, fill: '#1e1c18' }), ...cel),
    ...rotulos,
    // ponte de cobre entre as células e saída para as ilhas da direita
    fio(`M${x + w - 3} ${yMais} H${xs}`),
    ultimoMenosDireita ? fio(`M${x + w - 3} ${yMenos} H${xs}`) : fio(`M${x + 3} ${yMenos} V${yMenos + ch / 2 + 9} H${xs - 6} V${yMenos} H${xs}`),
    ilha(xs, yMais), ilha(xs, yMenos),
    silk(x + w / 2, y + 66 - (n >= 3 ? 0 : 0), L(`${num(1.5 * n)} V no total`, `${num(1.5 * n)} V in total`), 'middle', 'silk total'));
  return { g, a: [xs, yMais], b: [xs, yMenos], v: 1.5 * n };
}

// ---------------- palco ----------------
function palco(fig, ato, ...conteudo) {
  const svg = s('svg', { viewBox: '0 0 640 300', class: 'fig', role: 'img', 'aria-label': fig.altTexto || descrever(fig) },
    s('image', { href: `img/palco-${ato || 1}.webp`, x: 0, y: 0, width: 640, height: 300, preserveAspectRatio: 'xMidYMid slice' }),
    ...conteudo);
  return svg;
}

// ---------------- circuito em série na placa ----------------
export function simularCircuito(fig) {
  const pecas = fig.pecas || [];
  const v = fig.fonte === 'usb' ? 5 : fig.v ?? 1.5 * (fig.pilhas ?? 2);
  let aberto = false, r = 0, temLed = null, cargas = 0;
  for (const p of pecas) {
    if (p.p === 'vaga') aberto = true;
    if (p.p === 'chave' && p.aberta) aberto = true;
    if (p.p === 'botao' && !p.apertado) aberto = true;
    if (p.p === 'resistor') r += p.r;
    if (p.p === 'pot') r += p.r ?? 5000;
    if (p.p === 'ldr') r += p.r ?? 5000;
    if (p.p === 'led' && !temLed) temLed = p;
    if (p.p === 'motor' || p.p === 'buzzer') cargas++;
  }
  if (temLed) return { ...S.circuitoLed({ v, r, cor: temLed.cor || 'vermelho', aberto, invertido: !!temLed.invertido }), v };
  const fechado = !aberto && (cargas > 0 || r > 0);
  return { i: fechado ? (r > 0 ? v / r * 1000 : 100) : 0, estado: fechado ? 'aceso' : 'apagado', v, motivo: aberto ? 'aberto' : 'ok' };
}

function circuito(fig, ato) {
  const sim = simularCircuito(fig);
  const viva = sim.i > 0 && sim.estado !== 'queimado' && sim.estado !== 'apagado' || (sim.estado === 'queimado' && fig.mostrarQueima);
  const n = fig.pilhas ?? 2;
  const fonte = fig.fonte === 'usb' ? usb5v() : pilhas(n);
  const pecas = fig.pecas || [];
  const x0 = 200, x1 = 612, larg = (x1 - x0) / Math.max(1, pecas.length);
  const conta = {};
  const PREF = { resistor: 'R', led: 'D', chave: 'S', botao: 'S', ldr: 'LDR', pot: 'P', buzzer: 'BZ', motor: 'M', diodo: 'D', capacitor: 'C' };
  const desenhadas = pecas.map((p, i) => {
    const cx = x0 + larg * (i + .5);
    const pref = PREF[p.p] === 'D' ? 'D' : PREF[p.p];
    conta[pref] = (conta[pref] || 0) + 1;
    const ro = p.rotulo ?? (pref ? (pref === 'LDR' ? 'LDR' : pref + conta[pref]) : null);
    switch (p.p) {
      case 'resistor': return resistor(cx, p.r, { rotulo: ro, valor: p.valor !== false, largura: Math.min(42, larg * .38) });
      case 'led': return led(cx, { cor: p.cor, invertido: p.invertido, estado: sim.estado === 'queimado' ? 'queimado' : sim.estado, rotulo: ro });
      case 'chave': return chave(cx, { aberta: p.aberta, rotulo: ro });
      case 'botao': return botao(cx, { apertado: p.apertado, rotulo: ro });
      case 'ldr': return ldr(cx, { rotulo: ro, luz: p.luz ?? .5 });
      case 'pot': return pot(cx, { rotulo: ro, giro: p.giro ?? .5 });
      case 'buzzer': return buzzer(cx, { tocando: viva, rotulo: ro });
      case 'motor': return motor(cx, { girando: viva, rotulo: ro });
      case 'diodo': return diodo(cx, { rotulo: ro });
      case 'capacitor': return capacitor(cx, { rotulo: ro });
      default: return vaga(cx, { largura: Math.min(42, larg * .38) });
    }
  });
  // trilhas: + da fonte → peças em série → retorno ao −
  const trilhas = [];
  let ant = fonte.a;
  const xs = fonte.a[0] + 14;
  desenhadas.forEach((d, i) => {
    const [ax, ay] = ant, [bx, by] = d.a;
    trilhas.push(i === 0 ? `M${ax} ${ay} H${xs} V${by} H${bx}` : `M${ax} ${ay} H${bx}`);
    ant = d.b;
  });
  if (desenhadas.length) {
    const [lx, ly] = ant;
    trilhas.push(`M${lx} ${ly} H${lx + 10} V${YR} H${xs} V${fonte.b[1]} H${fonte.b[0]}`);
  }
  const conteudo = [
    ...trilhas.map(d => trilha(d, viva)),
    fonte.g,
    ...desenhadas.map(d => d.g),
  ];
  if (fig.medidor) conteudo.push(multimetro(560, 34, fig.medidor.valor ?? medida(sim, fig.medidor), fig.medidor.unidade ?? (fig.medidor.tipo === 'tensao' ? 'V' : 'mA'), .58));
  return palco(fig, ato, ...conteudo);
}
function medida(sim, m) {
  if (m.tipo === 'tensao') return num(sim.v, 2);
  return isFinite(sim.i) ? num(sim.i, 1) : '!!';
}

function usb5v() {
  const x = 26, y = Y;
  const g = s('g', { class: 'peca usb' },
    papel(s('rect', { x, y: y - 30, width: 100, height: 64, rx: 6, fill: '#26231d' }), s('rect', { x: x - 12, y: y - 10, width: 24, height: 22, rx: 2, fill: '#b9b4a2' })),
    silk(x + 56, y - 8, '5 V', 'middle', 'silk cel'), silk(x + 56, y + 14, 'USB', 'middle', 'silk cel-s'),
    fio(`M${x + 100} ${y - 14} H${x + 118}`), fio(`M${x + 100} ${y + 22} H${x + 118}`),
    ilha(x + 118, y - 14), ilha(x + 118, y + 22), silk(x + 132, y - 18, '+', 'middle', 'silk mais'), silk(x + 132, y + 36, '−', 'middle', 'silk mais'));
  return { g, a: [x + 118, y - 14], b: [x + 118, y + 22] };
}

// Multímetro de papel em pé, com o mostrador
export function multimetro(x, y, valor, unidade, esc = 1) {
  return s('g', { class: 'peca multimetro', transform: `translate(${x} ${y}) scale(${esc})` },
    papel(s('rect', { x: 0, y: 0, width: 120, height: 170, rx: 12, fill: '#d9a03a' }), s('rect', { x: 10, y: 12, width: 100, height: 46, rx: 4, fill: '#c9d4a8' }),
      s('circle', { cx: 60, cy: 110, r: 26, fill: '#26231d' }), s('circle', { cx: 32, cy: 155, r: 6, fill: '#c0392b' }), s('circle', { cx: 88, cy: 155, r: 6, fill: '#1e1c18' })),
    s('text', { x: 104, y: 46, 'text-anchor': 'end', class: 'lcd-txt' }, `${valor} ${unidade}`),
    fino(s('path', { d: 'M60 110 l14 -16', stroke: CREME, 'stroke-width': 4, 'stroke-linecap': 'round' })));
}

// ---------------- placa de desenvolvimento (Arduino Uno ou ESP32) em pé, com o que está ligado nela ----------------
const PINOS_UNO = ['GND2', '13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2'];
const PINOS_UNO_B = ['5V', 'GND', 'A0', 'A1', 'A2', 'A3'];
const PINOS_ESP = ['23', '22', '21', '19', '18', '5', '4', '2'];
const PINOS_ESP_B = ['3V3', 'GND', '34', '35', '32', '33'];

function placaDev(tipo, estado = {}) {
  const esp = tipo === 'esp32';
  const x = 18, y = 52, w = esp ? 196 : 262, hgt = 196;
  const cima = esp ? PINOS_ESP : PINOS_UNO, baixo = esp ? PINOS_ESP_B : PINOS_UNO_B;
  const pos = {};
  const passo = (w - 40) / (cima.length - 1);
  cima.forEach((p, i) => { pos[p] = [x + 20 + i * passo, y + 18]; });
  // embaixo: barra de alimentação (5V, GND) separada da barra analógica (A0...), como na placa real
  const passoB = (w - 96) / (baixo.length - 1);
  baixo.forEach((p, i) => { pos[p] = [x + 34 + i * passoB + (i >= 2 ? 16 : 0), y + hgt - 18]; });
  const nome = p => p === 'GND2' ? 'GND' : p;
  const ledL = !!(estado.L ?? estado[esp ? '2' : '13']);
  const g = s('g', { class: 'placa-dev' },
    papel(s('rect', { x, y, width: w, height: hgt, rx: 8, fill: esp ? '#1d3b44' : '#176170' }),
      s('rect', { x: x + 10, y: y + 8, width: w - 20, height: 20, rx: 2, fill: '#1e1c18' }),
      s('rect', { x: pos[baixo[0]][0] - 12, y: y + hgt - 28, width: pos[baixo[1]][0] - pos[baixo[0]][0] + 24, height: 20, rx: 2, fill: '#1e1c18' }),
      s('rect', { x: pos[baixo[2]][0] - 12, y: y + hgt - 28, width: pos[baixo.at(-1)][0] - pos[baixo[2]][0] + 24, height: 20, rx: 2, fill: '#1e1c18' }),
      esp ? s('rect', { x: x + 40, y: y + 52, width: w - 80, height: 84, rx: 3, fill: '#b9b4a2' }) : s('rect', { x: x + 86, y: y + 92, width: 110, height: 34, rx: 3, fill: '#1e1c18' }),
      esp ? null : s('rect', { x: x - 10, y: y + 48, width: 40, height: 34, rx: 3, fill: '#b9b4a2' }),
      esp ? null : s('rect', { x: x - 8, y: y + 120, width: 34, height: 40, rx: 4, fill: '#26231d' })),
    esp ? s('path', { d: `M${x + 62} ${y + 40} h12 v8 h12 v-8 h12 v8 h12 v-8 h12 v8 h12`, stroke: '#d6b25e', 'stroke-width': 2.6, fill: 'none' }) : null,
    silk(esp ? x + w / 2 : x + 141, esp ? y + 124 : y + 113, esp ? 'ESP32' : 'ATmega328P', 'middle', esp ? 'silk chip escuro' : 'silk chip'),
    ...cima.map(p => s('g', {}, s('rect', { x: pos[p][0] - 4.5, y: pos[p][1] - 4.5, width: 9, height: 9, fill: '#d6b25e' }), silk(pos[p][0], pos[p][1] + 22, nome(p), 'middle', 'silk pino'))),
    ...baixo.map(p => s('g', {}, s('rect', { x: pos[p][0] - 4.5, y: pos[p][1] - 4.5, width: 9, height: 9, fill: '#d6b25e' }), silk(pos[p][0], pos[p][1] - 12, p, 'middle', 'silk pino'))),
    // LED da placa (L / GPIO 2)
    ledL ? brilho(x + w - 40, y + 62, 14, '#ffb03a', .9) : null,
    s('rect', { x: x + w - 46, y: y + 56, width: 12, height: 8, rx: 2, fill: ledL ? '#ffd27a' : '#6a5a3a' }),
    silk(x + w - 26, y + 64, 'L', 'start', 'silk'));
  return { g, pos, x, w };
}

function arduino(fig, ato) {
  const estado = fig.estado || {};
  const P = placaDev(fig.placa, estado);
  const lig = fig.ligacoes || [];
  const x0 = P.x + P.w + 50, x1 = 622, larg = (x1 - x0) / Math.max(1, lig.length);
  const fios = [], pecas = [], retornos = [];
  const gnd = P.pos.GND, vcc = P.pos[fig.placa === 'esp32' ? '3V3' : '5V'];
  lig.forEach((l, i) => {
    const cx = x0 + larg * (i + .5);
    const pino = P.pos[l.pino];
    const ativo = estado[l.pino];
    const alto = pino && pino[1] < 150;
    const ponte = (px, py, ex, ey) => fios.push(fio(alto ? `M${px} ${py} C${px} ${py - 64} ${ex} ${py - 64} ${ex} ${py + 30} S${ex} ${ey - 20} ${ex} ${ey}` : `M${px} ${py} C${px} ${py + 30} ${ex} ${ey - 60} ${ex} ${ey}`, '#d08a4a', 3), s('circle', { cx: px, cy: py, r: 6, fill: '#d08a4a', stroke: '#1e1c18', 'stroke-width': 1.5 }), s('circle', { cx: px, cy: py, r: 2.2, fill: '#1e1c18' })); // o jumper encaixa no furo do pino
    switch (l.peca) {
      case 'led': {
        const comR = l.r !== 0;
        const r = comR ? resistor(cx - 34, l.r || 220, { rotulo: null, valor: false, largura: 14 }) : null;
        const frac = typeof ativo === 'number' ? ativo / 255 : ativo ? 1 : 0;
        const d = led(cx + (comR ? 28 : 0), { cor: l.cor || 'vermelho', brilhoFrac: frac, estado: frac > 0 ? 'aceso' : 'apagado', rotulo: l.rotulo ?? null });
        if (pino) ponte(pino[0], pino[1], comR ? r.a[0] : d.a[0], Y);
        if (r) pecas.push(r.g, trilha(`M${r.b[0]} ${Y} H${d.a[0]}`, frac > 0));
        pecas.push(d.g);
        retornos.push(d.b);
        break;
      }
      case 'botao': {
        const b = botao(cx, { apertado: !!l.apertado, rotulo: l.rotulo ?? null });
        if (pino) ponte(pino[0], pino[1], b.a[0], Y);
        pecas.push(b.g); retornos.push(b.b);
        break;
      }
      case 'buzzer': case 'motor': {
        const b = l.peca === 'buzzer' ? buzzer(cx, { tocando: !!ativo, rotulo: null }) : motor(cx, { girando: !!ativo, rotulo: null });
        if (pino) ponte(pino[0], pino[1], b.a[0], Y);
        pecas.push(b.g); retornos.push(b.b);
        break;
      }
      case 'pot': {
        const p = pot(cx, { giro: l.giro ?? .5, rotulo: l.rotulo ?? null });
        if (vcc) fios.push(fio(`M${vcc[0]} ${vcc[1]} C${vcc[0]} ${vcc[1] + 50} ${p.a[0]} ${Y + 50} ${p.a[0]} ${Y}`, '#c0583e', 3));
        if (pino) fios.push(fio(`M${pino[0]} ${pino[1]} C${pino[0]} ${pino[1] + 70} ${p.meio[0]} ${Y + 60} ${p.meio[0]} ${Y}`, '#d6b25e', 3));
        pecas.push(p.g); retornos.push(p.b);
        break;
      }
      case 'ldr': {
        const d = ldr(cx - 18, { luz: l.luz ?? .5, rotulo: null });
        const r = resistor(cx + 26, l.r || 10000, { rotulo: null, valor: false, largura: 14 });
        if (vcc) fios.push(fio(`M${vcc[0]} ${vcc[1]} C${vcc[0]} ${vcc[1] + 50} ${d.a[0]} ${Y + 50} ${d.a[0]} ${Y}`, '#c0583e', 3));
        pecas.push(trilha(`M${d.b[0]} ${Y} H${r.a[0]}`, false), d.g, r.g);
        if (pino) fios.push(fio(`M${pino[0]} ${pino[1]} C${pino[0]} ${pino[1] + 70} ${(d.b[0] + r.a[0]) / 2} ${Y + 60} ${(d.b[0] + r.a[0]) / 2} ${Y}`, '#d6b25e', 3));
        retornos.push(r.b);
        break;
      }
      default: { // módulo genérico: sensor, driver, tela, cartão SD...
        const m = modulo(cx, l, ativo);
        if (vcc) fios.push(fio(`M${vcc[0]} ${vcc[1]} C${vcc[0]} ${vcc[1] + 50} ${m.vcc[0]} ${Y + 50} ${m.vcc[0]} ${Y}`, '#c0583e', 3));
        for (const [pn, ponto] of m.sinais) {
          const pp = P.pos[pn === 'pino' ? l.pino : pn] || P.pos[l.pino];
          if (pp) fios.push(fio(pp[1] < 150 ? `M${pp[0]} ${pp[1]} C${pp[0]} ${pp[1] - 64} ${ponto[0]} ${pp[1] - 64} ${ponto[0]} ${pp[1] + 30} S${ponto[0]} ${Y - 20} ${ponto[0]} ${Y}` : `M${pp[0]} ${pp[1]} C${pp[0]} ${pp[1] + 70} ${ponto[0]} ${Y - 70} ${ponto[0]} ${Y}`, '#d6b25e', 3));
        }
        pecas.push(m.g); retornos.push(m.gnd);
      }
    }
  });
  // retorno comum ao GND, pela trilha da frente
  const trilhasGnd = gnd && retornos.length ? [trilha(`M${gnd[0]} ${gnd[1]} V${YR} H${Math.max(...retornos.map(r => r[0])) + 8}`, false),
    ...retornos.map(([rx, ry]) => trilha(`M${rx} ${ry} V${YR}`, false))] : [];
  return palco(fig, ato, ...trilhasGnd, P.g, ...fios, ...pecas, fig.gndRotulo !== false && gnd ? silk(gnd[0] + 30, YR + 14, 'GND', 'middle', 'silk') : null);
}

// Módulo de papel em pé com nome e pinos (sensor, driver, cartão SD, relógio, servo, telas)
function modulo(cx, l, ativo) {
  const tipo = l.peca;
  const tela = tipo === 'lcd' || tipo === 'oled';
  const w = tela ? 120 : 72, hgt = tela ? 70 : 52;
  const x = cx - w / 2, y = Y - hgt - 12;
  const cor = { servo: '#2f5f88', driver: '#8a2a2a', sd: '#26231d', rtc: '#14573a', dht: '#e6e2d6', ultrassom: '#2f5f88', pir: '#14573a', lcd: '#14573a', oled: '#1e1c18', imu: '#5a2a6a', gps: '#26231d', modulo: '#14573a' }[tipo] || '#14573a';
  const det = [];
  if (tipo === 'ultrassom') det.push(s('circle', { cx: cx - 18, cy: y + 26, r: 14, fill: '#cfcfc0' }), s('circle', { cx: cx + 18, cy: y + 26, r: 14, fill: '#cfcfc0' }), s('circle', { cx: cx - 18, cy: y + 26, r: 7, fill: '#3a362e' }), s('circle', { cx: cx + 18, cy: y + 26, r: 7, fill: '#3a362e' }));
  if (tipo === 'pir') det.push(s('path', { d: `M${cx - 22} ${y + 8} a22 22 0 0 1 44 0Z`, fill: '#f4f0e2' }));
  if (tipo === 'dht') det.push(...[0, 1, 2, 3].map(i => s('rect', { x: x + 12, y: y + 10 + i * 9, width: w - 24, height: 4, fill: '#b9b4a2' })));
  if (tipo === 'servo') det.push(s('rect', { x: cx - 6, y: y - 14, width: 12, height: 14, fill: '#2f5f88' }), s('g', { transform: `rotate(${(l.angulo ?? 90) - 90} ${cx} ${y - 12})` }, s('path', { d: `M${cx} ${y - 12} h34`, stroke: CREME, 'stroke-width': 7, 'stroke-linecap': 'round' })));
  if (tela) det.push(s('rect', { x: x + 8, y: y + 8, width: w - 16, height: hgt - 26, rx: 2, fill: tipo === 'oled' ? '#05080a' : '#a9c44a' }),
    ...(l.texto || []).slice(0, tipo === 'lcd' ? 2 : 3).map((t, i) => s('text', { x: x + 13, y: y + 22 + i * (tipo === 'lcd' ? 16 : 12), class: tipo === 'oled' ? 'oled-txt' : 'lcd-mini' }, t)));
  const g = s('g', { class: `peca modulo modulo-${tipo} ${ativo ? 'ativo' : ''}` },
    fino(s('path', { d: `M${cx - 16} ${Y} V${y + hgt} M${cx} ${Y} V${y + hgt} M${cx + 16} ${Y} V${y + hgt}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })),
    papel(s('rect', { x, y, width: w, height: hgt, rx: 4, fill: cor }), ...det),
    ativo && !tela ? brilho(cx + w / 2 - 8, y + 8, 8, '#ff6a4a', .9) : null,
    silk(cx, Y + 22, l.nome || tipo.toUpperCase(), 'middle', 'silk'),
    ilha(cx - 16, Y), ilha(cx, Y), ilha(cx + 16, Y));
  const sinais = [['pino', [cx, Y]]];
  if (l.pino2) sinais.push([l.pino2, [cx + 16, Y]]);
  return { g, vcc: [cx - 16, Y], gnd: [cx + 16, Y], sinais };
}

// Nada flutua: cartões em pé têm palitos fincados na placa; o que fica no alto pende de linha da tampa da caixa
const pes = (x1, x2, yTopo, yChao = Y + 18) => fino(s('path', { d: `M${x1} ${yTopo} V${yChao} M${x2} ${yTopo} V${yChao}`, stroke: '#6b4a2a', 'stroke-width': 5, 'stroke-linecap': 'round' }));
const linha = (x, y) => s('path', { d: `M${x} 0 V${y}`, stroke: '#d9cfa6', 'stroke-width': 1.4, opacity: .8 });

// ---------------- instrumentos e diagramas ----------------
// Osciloscópio de papel: forma de onda digital, PWM ou analógica
function sinal(fig, ato) {
  const x = 60, y = 22, w = 520, hgt = 196;
  const gx = x + 30, gy = y + 22, gw = w - 60, gh = hgt - 64;
  const grade = [];
  for (let i = 0; i <= 10; i++) grade.push(s('path', { d: `M${gx + gw * i / 10} ${gy} V${gy + gh}`, stroke: '#2e5a47', 'stroke-width': 1 }));
  for (let j = 0; j <= 4; j++) grade.push(s('path', { d: `M${gx} ${gy + gh * j / 4} H${gx + gw}`, stroke: '#2e5a47', 'stroke-width': 1 }));
  const curvas = (fig.ondas || [fig]).map((o, k) => {
    const alto = gy + 14 + k * 8, baixo = gy + gh - 14 - k * 8;
    let d = '';
    if (o.forma === 'pwm') {
      const per = gw / (o.periodos || 5), duty = o.duty ?? .5;
      d = `M${gx} ${baixo}`;
      for (let p = 0; p < (o.periodos || 5); p++) { const a = gx + p * per; d += ` V${alto} H${a + per * duty} V${baixo} H${a + per}`; }
      d = d.replace(`M${gx} ${baixo} V${alto}`, `M${gx} ${duty > 0 ? alto : baixo}`);
    } else if (o.forma === 'digital') {
      const bits = String(o.bits || '0101'); const passo = gw / bits.length;
      d = `M${gx} ${bits[0] === '1' ? alto : baixo}`;
      [...bits].forEach((b, i) => { const yy = b === '1' ? alto : baixo; d += ` V${yy} H${gx + (i + 1) * passo}`; });
    } else {
      const pts = o.pontos || Array.from({ length: 41 }, (_, i) => .5 + .4 * Math.sin(i / 40 * Math.PI * 4));
      d = pts.map((v, i) => `${i ? 'L' : 'M'}${(gx + gw * i / (pts.length - 1)).toFixed(1)} ${(baixo - (baixo - alto) * v).toFixed(1)}`).join(' ');
    }
    const cor = k ? '#7ad8ff' : LUZ;
    return s('g', {}, s('path', { d, fill: 'none', stroke: cor, 'stroke-width': 6, opacity: .35, filter: 'url(#pf-brilho2)' }), s('path', { d, fill: 'none', stroke: cor, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
      o.rotulo ? silk(gx + gw - 4, (k ? baixo + 2 : alto) - 6, o.rotulo, 'end', 'silk tela-rot') : null);
  });
  return palco(fig, ato,
    papel(s('rect', { x, y, width: w, height: hgt + 52, rx: 12, fill: '#26231d' }), s('rect', { x: x + 16, y: y + 12, width: w - 32, height: hgt - 40, rx: 6, fill: '#0b1712' }),
      ...[0, 1, 2].map(i => s('circle', { cx: x + 120 + i * 60, cy: y + hgt + 16, r: 11, fill: '#b9b4a2' }))),
    fino(s('path', { d: `M${x + 40} ${y + hgt + 52} v14 M${x + w - 40} ${y + hgt + 52} v14`, stroke: '#1e1c18', 'stroke-width': 8 })),
    ...grade, ...curvas,
    silk(gx - 6, gy + 18, fig.vmax || '5 V', 'end', 'silk tela-rot'), silk(gx - 6, gy + gh - 10, '0 V', 'end', 'silk tela-rot'),
    fig.legenda ? silk(x + w - 24, y + hgt + 20, fig.legenda, 'end', 'silk') : null);
}

// Monitor serial: uma folha de papel com o que a placa escreveu
function serial(fig, ato) {
  const linhas = fig.linhas || [];
  const x = 150, y = 20, w = 460, hgt = 22 + 22 * Math.min(8, linhas.length) + 28;
  const mini = placaDevMini(30, Y - 52, fig.placa);
  return palco(fig, ato,
    pes(x + 60, x + w - 60, y + hgt - 4),
    mini,
    fio(`M110 ${Y - 30} C140 ${Y - 30} 130 ${y + 40} ${x} ${y + 40}`, '#2e2a22', 5),
    papel(s('rect', { x, y, width: w, height: hgt, rx: 6, fill: '#f6efcf' }), s('rect', { x, y, width: w, height: 24, rx: 6, fill: '#26231d' })),
    silk(x + 12, y + 17, L(`Monitor serial · ${fig.baud || 9600} baud`, `Serial monitor · ${fig.baud || 9600} baud`), 'start', 'silk'),
    ...linhas.slice(-8).map((t, i) => s('text', { x: x + 14, y: y + 46 + i * 22, class: 'serial-txt' }, t)));
}
function placaDevMini(x, y, tipo) {
  const esp = tipo === 'esp32';
  return s('g', {}, fino(s('path', { d: `M${x + 14} ${y + 64} V${Y + 6} M${x + 66} ${y + 64} V${Y + 6}`, stroke: '#c9c9b0', 'stroke-width': 3 })), papel(s('rect', { x, y, width: 80, height: 64, rx: 5, fill: esp ? '#1d3b44' : '#176170' }),
    s('rect', { x: x + 18, y: y + 22, width: 44, height: 18, rx: 2, fill: esp ? '#b9b4a2' : '#1e1c18' }),
    s('rect', { x: x + 4, y: y + 4, width: 72, height: 8, fill: '#1e1c18' })));
}

// Tela de caracteres (LCD 16x2) ou OLED, de perto
function tela(fig, ato) {
  const oled = fig.modelo === 'oled';
  const linhas = fig.linhas || [];
  const x = 120, y = 30, w = 400, hgt = oled ? 200 : 150;
  const fundo = oled ? '#05080a' : '#a9c44a';
  const cel = [];
  if (!oled) {
    for (let l = 0; l < 2; l++) for (let c = 0; c < 16; c++) {
      cel.push(s('rect', { x: x + 34 + c * 21, y: y + 40 + l * 40, width: 18, height: 32, fill: '#9ab43e' }));
      const ch = (linhas[l] || '').padEnd(16)[c];
      if (ch && ch !== ' ') cel.push(s('text', { x: x + 43 + c * 21, y: y + 64 + l * 40, 'text-anchor': 'middle', class: 'lcd-txt' }, ch));
    }
  }
  return palco(fig, ato,
    papel(s('rect', { x, y, width: w, height: hgt + 20, rx: 8, fill: '#14573a' }), s('rect', { x: x + 20, y: y + 24, width: w - 40, height: hgt - 24, rx: 4, fill: fundo })),
    ...cel,
    ...(oled ? linhas.slice(0, 5).map((t, i) => s('text', { x: x + 40, y: y + 60 + i * 26, class: 'oled-txt grande' }, t)) : []),
    fino(s('path', { d: `M${x + 60} ${y + hgt + 20} V${Y + 10} M${x + w - 60} ${y + hgt + 20} V${Y + 10}`, stroke: '#c9c9b0', 'stroke-width': 3 })),
    silk(x + w / 2, y + hgt + 12, oled ? 'OLED 128×64 · I2C' : 'LCD 16×2 · I2C', 'middle', 'silk'));
}

// Máquina de estados: discos de papel ligados por setas de cobre; o estado atual acende
function estados(fig, ato) {
  const nos = fig.nos || [];
  const n = nos.length;
  const cx = 320, cy = 120, rx = n > 3 ? 220 : 180, ry = n > 3 ? 78 : 60;
  const pos = fig.pos || nos.map((_, i) => n === 2 ? [cx + (i ? 140 : -140), cy] : [cx + rx * Math.cos(Math.PI + i * 2 * Math.PI / n), cy + ry * Math.sin(Math.PI + i * 2 * Math.PI / n)]);
  const setas = (fig.setas || []).map(([a, b, rot, curvaFig], k) => {
    const [x1, y1] = pos[a], [x2, y2] = pos[b];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const curva = curvaFig ?? 34;
    const qx = mx - dy / len * curva, qy = my + dx / len * curva;
    const ex = x2 - (x2 - qx) / Math.hypot(x2 - qx, y2 - qy) * 52, ey = y2 - (y2 - qy) / Math.hypot(x2 - qx, y2 - qy) * 34;
    const sx = x1 + (qx - x1) / Math.hypot(qx - x1, qy - y1) * 52, sy = y1 + (qy - y1) / Math.hypot(qx - x1, qy - y1) * 34;
    const ang = Math.atan2(ey - qy, ex - qx);
    const lx = (sx + 2 * qx + ex) / 4, ly = (sy + 2 * qy + ey) / 4; // meio da curva
    const ponta = `M${ex} ${ey} l${(-12 * Math.cos(ang - .45)).toFixed(1)} ${(-12 * Math.sin(ang - .45)).toFixed(1)} M${ex} ${ey} l${(-12 * Math.cos(ang + .45)).toFixed(1)} ${(-12 * Math.sin(ang + .45)).toFixed(1)}`;
    return s('g', {}, fio(`M${sx.toFixed(1)} ${sy.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} ${ponta}`, COBRE, 3),
      rot ? s('g', {}, s('rect', { x: lx - rot.length * 3.6 - 6, y: ly - 11, width: rot.length * 7.2 + 12, height: 20, rx: 4, fill: CREME }), s('text', { x: lx, y: ly + 4, 'text-anchor': 'middle', class: 'rot-seta' }, rot)) : null);
  });
  const discos = nos.map((nome, i) => {
    const [x, y] = pos[i], atual = fig.atual === i;
    return s('g', { class: atual ? 'estado atual' : 'estado' }, linha(x, y - 30), atual ? brilho(x, y, 54, LUZ, .7) : null,
      papel(s('ellipse', { cx: x, cy: y, rx: 52, ry: 32, fill: atual ? '#f8f1c4' : CREME })),
      s('text', { x, y: y + 5, 'text-anchor': 'middle', class: 'estado-t' }, nome));
  });
  return palco(fig, ato, ...setas, ...discos);
}

// Barramento I2C/SPI/UART: a placa à esquerda, os módulos pendurados nos fios de dados
function barramento(fig, ato) {
  const prot = fig.protocolo || 'i2c';
  const disp = fig.disp || [];
  const fios = prot === 'i2c' ? ['SDA', 'SCL'] : prot === 'spi' ? ['MOSI', 'MISO', 'SCK'] : ['TX → RX', 'RX ← TX'];
  const ys = fios.map((_, i) => 150 + i * 22);
  const x0 = 120, x1 = 620;
  const el = [placaDevMini(24, 118, fig.placa)];
  fios.forEach((f, i) => { el.push(trilha(`M104 ${ys[i]} H${x1}`, !!fig.ativo), silk(110, ys[i] - 6, f, 'start', 'silk')); });
  const larg = (x1 - x0 - 40) / Math.max(1, disp.length);
  disp.forEach((d, i) => {
    const cx = x0 + 60 + larg * (i + .5);
    el.push(fino(s('path', { d: ys.map(y => `M${cx - 12 + ys.indexOf(y) * 12} ${y} V${Y - 10}`).join(' '), stroke: '#c9c9b0', 'stroke-width': 2.4 })),
      ...ys.map((y, k) => ilha(cx - 12 + k * 12, y)),
      papel(s('rect', { x: cx - 50, y: Y - 10, width: 100, height: 46, rx: 4, fill: d.cor || '#26231d' })),
      s('text', { x: cx, y: Y + 10, 'text-anchor': 'middle', class: 'mod-t' }, d.nome),
      d.end ? s('text', { x: cx, y: Y + 28, 'text-anchor': 'middle', class: 'mod-end' }, d.end) : null);
    if (prot === 'spi') el.push(fio(`M64 128 C64 60 ${cx} 70 ${cx} ${ys[0] - 10}`, '#c0583e', 2.4), silk(cx + 8, 100, `CS${i + 1}`, 'start', 'silk'));
  });
  if (prot === 'i2c') el.push(silk(x1 - 6, 130, L('2 fios para todos', '2 wires for all'), 'end', 'silk'));
  return palco(fig, ato, ...el);
}

// Rede: placa com Wi-Fi → roteador → broker (nuvem de papel) → painel/celular
function rede(fig, ato) {
  const nos = fig.nos || ['ESP32', L('roteador', 'router'), 'broker', L('painel', 'dashboard')];
  const xs = nos.map((_, i) => 80 + i * (480 / Math.max(1, nos.length - 1)));
  const y = Y - 34;
  const el = [];
  xs.slice(0, -1).forEach((x, i) => el.push(s('path', { d: `M${x + 46} ${y} H${xs[i + 1] - 46}`, stroke: LUZ, 'stroke-width': 3, 'stroke-dasharray': '4 8', class: fig.ativo ? 'pacote' : '', fill: 'none' })));
  nos.forEach((n, i) => {
    const x = xs[i];
    let forma;
    if (/broker|nuvem|cloud/i.test(n)) forma = s('path', { d: `M${x - 44} ${y + 18} a18 18 0 0 1 8 -34 a24 24 0 0 1 44 -6 a18 18 0 0 1 28 22 a16 16 0 0 1 -6 18Z`, fill: CREME });
    else if (/rot|router/i.test(n)) forma = s('g', {}, s('rect', { x: x - 38, y: y - 14, width: 76, height: 30, rx: 6, fill: '#26231d' }), s('path', { d: `M${x - 24} ${y - 14} v-24 M${x + 24} ${y - 14} v-24`, stroke: '#26231d', 'stroke-width': 5 }));
    else if (/ESP|placa|board/i.test(n)) forma = s('g', {}, s('rect', { x: x - 34, y: y - 26, width: 68, height: 52, rx: 4, fill: '#1d3b44' }), s('rect', { x: x - 20, y: y - 14, width: 40, height: 28, fill: '#b9b4a2' }));
    else forma = s('g', {}, s('rect', { x: x - 26, y: y - 40, width: 52, height: 80, rx: 8, fill: '#26231d' }), s('rect', { x: x - 20, y: y - 32, width: 40, height: 60, rx: 3, fill: '#0b1712' }), s('path', { d: `M${x - 14} ${y + 10} l8 -12 l8 6 l10 -16`, stroke: LUZ, 'stroke-width': 2.4, fill: 'none' }));
    const nuvem = /broker|nuvem|cloud/i.test(n);
    if (nuvem) el.push(linha(x - 20, y - 26), linha(x + 24, y - 30));
    else el.push(fino(s('path', { d: `M${x - 16} ${y + 26} V${Y + 16} M${x + 16} ${y + 26} V${Y + 16}`, stroke: '#6b4a2a', 'stroke-width': 4 })));
    el.push(papel(forma), s('text', { x, y: Y + 40, 'text-anchor': 'middle', class: 'rot-no' }, n));
  });
  if (fig.topico) el.push(s('g', {}, linha(200, 40), linha(440, 40), papel(s('rect', { x: 170, y: 40, width: 300, height: 34, rx: 6, fill: CREME })), s('text', { x: 320, y: 62, 'text-anchor': 'middle', class: 'topico' }, fig.topico)));
  return palco(fig, ato, ...el);
}

// Gráfico em papel milimetrado (registro de dados)
function grafico(fig, ato) {
  const pts = fig.pontos || [];
  const x = 70, y = 24, w = 500, hgt = 196;
  const gx = x + 44, gy = y + 18, gw = w - 64, gh = hgt - 50;
  const min = fig.min ?? Math.min(...pts), max = fig.max ?? Math.max(...pts);
  const py = v => gy + gh - (v - min) / ((max - min) || 1) * gh;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${(gx + gw * i / Math.max(1, pts.length - 1)).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
  const grade = [];
  for (let i = 0; i <= 10; i++) grade.push(s('path', { d: `M${gx + gw * i / 10} ${gy} V${gy + gh}`, stroke: '#c9bf98', 'stroke-width': 1 }));
  for (let j = 0; j <= 5; j++) grade.push(s('path', { d: `M${gx} ${gy + gh * j / 5} H${gx + gw}`, stroke: '#c9bf98', 'stroke-width': 1 }));
  const destaques = (fig.destaque || []).map(i => s('circle', { cx: gx + gw * i / Math.max(1, pts.length - 1), cy: py(pts[i]), r: 8, fill: 'none', stroke: '#c0583e', 'stroke-width': 3 }));
  return palco(fig, ato,
    papel(s('rect', { x, y, width: w, height: hgt + 14, rx: 3, fill: '#f6efcf' })),
    fino(s('path', { d: `M${x + 60} ${y + hgt + 14} V${Y + 30} M${x + w - 60} ${y + hgt + 14} V${Y + 30}`, stroke: '#6b4a2a', 'stroke-width': 5 })),
    ...grade, s('path', { d, fill: 'none', stroke: '#14573a', 'stroke-width': 3, 'stroke-linejoin': 'round' }), ...destaques,
    s('text', { x: gx - 6, y: gy + 6, 'text-anchor': 'end', class: 'graf-t' }, fig.rotMax ?? num(max)),
    s('text', { x: gx - 6, y: gy + gh, 'text-anchor': 'end', class: 'graf-t' }, fig.rotMin ?? num(min)),
    fig.titulo ? s('text', { x: gx + gw, y: gy + gh + 22, 'text-anchor': 'end', class: 'graf-t' }, fig.titulo) : null);
}

// Linha do tempo em milissegundos: o que a placa faz em cada instante (para comparar delay e millis)
function tempo(fig, ato) {
  const x = 40, w = 560, y = 40;
  const total = fig.total || 2000;
  const px = t => x + 64 + (w - 110) * t / total;
  const alt = 64 + 40 * (fig.faixas || []).length;
  const el = [pes(x + 50, x + w - 50, y - 16 + alt - 4), papel(s('rect', { x, y: y - 16, width: w, height: alt, rx: 4, fill: '#f6efcf' }))];
  (fig.faixas || []).forEach((f, k) => {
    const yy = y + 14 + k * 40;
    el.push(s('text', { x: x + 10, y: yy + 18, class: 'graf-t' }, f.nome));
    for (const [a, b, rot, tipo] of f.blocos || []) {
      el.push(s('rect', { x: px(a), y: yy, width: Math.max(4, px(b) - px(a)), height: 26, rx: 3, fill: tipo === 'trava' ? '#c0583e' : tipo === 'luz' ? '#e8d040' : '#14573a' }));
      if (rot) el.push(s('text', { x: px(a) + 6, y: yy + 18, class: tipo === 'luz' ? 'bloco-t escuro' : 'bloco-t' }, rot));
    }
  });
  const yRegua = y + 14 + (fig.faixas || []).length * 40;
  for (let t = 0; t <= total; t += total / 4) el.push(s('path', { d: `M${px(t)} ${yRegua} v8`, stroke: '#1b2a1e', 'stroke-width': 2 }), s('text', { x: px(t), y: yRegua + 22, 'text-anchor': 'middle', class: 'graf-t' }, `${t} ms`));
  return palco(fig, ato, ...el);
}

// Robô de duas rodas visto de lado, sobre a linha preta
function robo(fig, ato) {
  const x = 210, chao = 262;
  const vel = fig.motores || [0, 0];
  const cy = chao - 32; // centro da roda: encosta na fita
  return palco(fig, ato,
    s('path', { d: `M40 ${chao + 4} H600`, stroke: '#0b1712', 'stroke-width': 10 }),
    papel(s('rect', { x, y: cy - 58, width: 210, height: 44, rx: 8, fill: '#26231d' }), s('rect', { x: x + 34, y: cy - 92, width: 110, height: 36, rx: 4, fill: '#176170' }),
      s('rect', { x: x + 196, y: cy - 66, width: 18, height: 40, rx: 3, fill: '#2f5f88' }),
      s('circle', { cx: x + 222, cy: cy - 56, r: 11, fill: '#cfcfc0' }), s('circle', { cx: x + 222, cy: cy - 34, r: 11, fill: '#cfcfc0' })),
    fino(s('path', { d: `M${x + 176} ${cy - 14} V${chao - 26}`, stroke: '#6b6656', 'stroke-width': 5 })),
    papel(s('circle', { cx: x + 176, cy: chao - 13, r: 13, fill: '#b9b4a2' })),
    s('g', { class: vel[0] || vel[1] ? 'roda girando' : 'roda', style: { 'transform-origin': `${x + 56}px ${cy}px` } }, papel(s('circle', { cx: x + 56, cy, r: 32, fill: '#1e1c18' }), s('circle', { cx: x + 56, cy, r: 9, fill: '#d9a066' }), s('path', { d: `M${x + 56} ${cy - 28} V${cy + 28} M${x + 28} ${cy} H${x + 84}`, stroke: '#6b6656', 'stroke-width': 4 }))),
    fig.sensorLinha ? s('g', {}, s('rect', { x: x + 120, y: cy - 14, width: 34, height: 10, fill: '#14573a' }), s('path', { d: `M${x + 128} ${cy - 4} V${chao} M${x + 146} ${cy - 4} V${chao}`, stroke: '#ff6a4a', 'stroke-width': 2, 'stroke-dasharray': '3 4' })) : null,
    fig.obstaculo ? papel(s('rect', { x: 530, y: 140, width: 56, height: chao - 140, rx: 4, fill: '#a27a4a' })) : null,
    fig.obstaculo ? s('path', { d: `M${x + 234} ${cy - 45} H524`, stroke: LUZ, 'stroke-width': 2.4, 'stroke-dasharray': '6 6', class: 'pacote' }) : null,
    fig.distancia ? silk(480, cy - 56, fig.distancia, 'middle', 'silk valor') : null);
}

// Resistor de perto, para ler as faixas
function resistorGrande(fig, ato) {
  const g = s('g', { transform: 'translate(320 150) scale(3.2) translate(-320 -150)' }, resistor(320, fig.r, { y: 172, rotulo: null, valor: false, largura: 42 }).g);
  return palco(fig, ato, g, fig.mostrarValor ? silk(320, 280, ohms(fig.r), 'middle', 'silk valor grande') : null);
}

// Protoboard em pé, vista de frente: furos, tiras ligadas por dentro e as peças espetadas
function protoboard(fig, ato) {
  const x = 40, y = 30, cols = 20, passo = 26;
  const el = [pes(x + 50, x + cols * passo - 10, y + 226, 296), papel(s('rect', { x, y, width: cols * passo + 40, height: 230, rx: 6, fill: '#efe9da' }))];
  const furo = (c, r) => [x + 32 + c * passo, y + 56 + r * 16 + (r >= 5 ? 26 : 0)];
  // trilhos de alimentação
  el.push(s('path', { d: `M${x + 20} ${y + 16} H${x + cols * passo + 20}`, stroke: '#c0392b', 'stroke-width': 2 }), s('path', { d: `M${x + 20} ${y + 36} H${x + cols * passo + 20}`, stroke: '#2c5aa0', 'stroke-width': 2 }));
  for (const t of fig.tiras || []) {
    const [c, metade] = t;
    const [fx, fy] = furo(c, metade ? 5 : 0);
    el.push(s('rect', { x: fx - 8, y: fy - 8, width: 16, height: 80, rx: 6, fill: LUZ, opacity: .55 }));
  }
  for (let c = 0; c < cols; c++) for (let r = 0; r < 10; r++) {
    const [fx, fy] = furo(c, r);
    el.push(s('rect', { x: fx - 3, y: fy - 3, width: 6, height: 6, fill: '#5a5448' }));
  }
  ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].forEach((l, r) => el.push(s('text', { x: x + 14, y: furo(0, r)[1] + 4, class: 'pb-t' }, l)));
  for (let c = 0; c < cols; c += 5) el.push(s('text', { x: furo(c, 0)[0], y: y + 50, 'text-anchor': 'middle', class: 'pb-t' }, String(c + 1)));
  for (const p of fig.pecas || []) {
    const [ax, ay] = furo(p.de[0], p.de[1]), [bx, by] = furo(p.ate[0], p.ate[1]);
    if (p.p === 'fio') el.push(fio(`M${ax} ${ay} C${ax} ${ay - 30} ${bx} ${by - 30} ${bx} ${by}`, p.cor || '#c0583e', 3.4));
    else if (p.p === 'resistor') el.push(fino(s('path', { d: `M${ax} ${ay} L${bx} ${by}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })), papel(s('rect', { x: (ax + bx) / 2 - 16, y: (ay + by) / 2 - 7, width: 32, height: 14, rx: 6, fill: '#d9c28e' })));
    else if (p.p === 'led') el.push(fino(s('path', { d: `M${ax} ${ay} V${ay - 16} M${bx} ${by} V${by - 16}`, stroke: '#c9c9b0', 'stroke-width': 2.4 })), papel(s('path', { d: `M${ax - 4} ${ay - 16} v-12 a${(bx - ax) / 2 + 4} ${(bx - ax) / 2 + 4} 0 0 1 ${bx - ax + 8} 0 v12Z`, fill: p.aceso ? LUZ : '#c06a5a' })), p.aceso ? brilho((ax + bx) / 2, ay - 30, 26) : null);
  }
  if (fig.marca) for (const [c, r] of fig.marca) { const [fx, fy] = furo(c, r); el.push(s('circle', { cx: fx, cy: fy, r: 7, fill: 'none', stroke: '#c0583e', 'stroke-width': 2.6 })); }
  return palco(fig, ato, ...el);
}

// Esquemático serigrafado na placa (símbolos), para aprender a ler esquemas
function esquema(fig, ato) {
  const el = [pes(110, 530, 256, 290), papel(s('rect', { x: 60, y: 24, width: 520, height: 236, rx: 6, fill: '#1a6646' }))];
  const T = (d) => s('path', { d, fill: 'none', stroke: '#e9efe0', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const bat = (x, y) => [T(`M${x} ${y - 40} V${y - 8} M${x - 18} ${y - 8} H${x + 18} M${x - 9} ${y + 2} H${x + 9} M${x} ${y + 2} V${y + 40}`), silk(x - 26, y - 12, '+', 'middle', 'silk mais')];
  const res = (x, y, vert, rot) => vert ? [T(`M${x} ${y - 30} v6 l8 4 l-16 6 l16 6 l-16 6 l16 6 l-8 4 v6`), silk(x + 30, y + 4, rot, 'middle', 'silk')] : [T(`M${x - 30} ${y} h6 l4 -8 l6 16 l6 -16 l6 16 l6 -16 l4 8 h6`), silk(x, y - 16, rot, 'middle', 'silk')];
  const ledS = (x, y, rot, aceso) => [T(`M${x} ${y - 26} V${y - 10} M${x - 12} ${y - 10} H${x + 12} L${x} ${y + 8} Z M${x - 12} ${y + 8} H${x + 12} M${x} ${y + 8} V${y + 26} M${x + 16} ${y - 6} l10 -10 M${x + 20} ${y + 2} l10 -10`), silk(x - 30, y + 4, rot, 'middle', 'silk'), aceso ? brilho(x, y, 30) : null];
  const t = fig.modelo || 'serie';
  if (t === 'serie') el.push(...bat(130, 142), T('M130 102 V60 H300'), ...res(330, 60, false, fig.r || 'R1'), T('M360 60 H500 V116'), ...ledS(500, 142, 'D1', fig.aceso), T('M500 168 V224 H130 V182'));
  if (t === 'paralelo') el.push(...bat(120, 142), T('M120 102 V60 H520 M120 182 V224 H520'), T('M300 60 V84'), ...res(300, 114, true, 'R1'), T('M300 144 V150'), ...ledS(300, 176, 'D1', fig.aceso), T('M300 202 V224'),
    T('M480 60 V84'), ...res(480, 114, true, 'R2'), T('M480 144 V150'), ...ledS(480, 176, 'D2', fig.aceso));
  if (t === 'divisor') el.push(silk(200, 52, 'Vin = 5 V', 'middle', 'silk'), T('M200 60 V84'), ...res(200, 114, true, fig.r1 || 'R1'), T('M200 144 V164'), ...res(200, 194, true, fig.r2 || 'R2'), T('M200 224 V236 M184 236 H216'), silk(200, 254, 'GND', 'middle', 'silk'),
    T('M200 154 H400'), s('circle', { cx: 200, cy: 154, r: 4, fill: '#e9efe0' }), silk(470, 158, fig.saida || 'Vout → A0', 'middle', 'silk valor'));
  if (t === 'pullup') el.push(silk(240, 52, '5 V', 'middle', 'silk'), T('M240 60 V84'), ...res(240, 114, true, fig.r || '10 kΩ'), T('M240 144 V160 H420'), s('circle', { cx: 240, cy: 160, r: 4, fill: '#e9efe0' }), silk(470, 164, L('pino 2', 'pin 2'), 'middle', 'silk valor'),
    T('M240 160 V176 M228 176 l24 -10 M240 186 V224 M224 224 H256'), silk(270, 186, 'S1', 'start', 'silk'), silk(240, 246, 'GND', 'middle', 'silk'));
  // motor com transistor: o pino só comanda a porta; a corrente vem da fonte e o diodo fica em paralelo com o motor
  if (t === 'motor') el.push(silk(330, 48, L('fonte 6 V', '6 V supply'), 'middle', 'silk'), T('M330 54 V80 M330 120 V160'), T('M350 100 a20 20 0 1 1 -40 0 a20 20 0 1 1 40 0'), silk(330, 105, 'M', 'middle', 'silk'), silk(286, 104, L('motor', 'motor'), 'middle', 'silk'),
    fig.destaque === 'diodo' ? brilho(420, 100, 34) : null,
    s('circle', { cx: 330, cy: 66, r: 4, fill: '#e9efe0' }), s('circle', { cx: 330, cy: 138, r: 4, fill: '#e9efe0' }), T('M330 66 H420 V90 M408 90 H432 M420 90 L408 112 H432 Z M420 112 V138 H330'), silk(480, 105, L('diodo', 'diode'), 'middle', 'silk'),
    T('M330 160 H312 M312 154 V166 M312 174 V186 M312 194 V206 M312 200 H330 V180 H314 M320 175 L314 180 L320 185 M330 200 V222 M314 222 H346 M320 228 H340 M326 234 H334 M304 156 V204 M304 180 H190'), silk(400, 184, 'MOSFET', 'middle', 'silk'), silk(140, 184, L('pino 9', 'pin 9'), 'middle', 'silk valor'),
    silk(440, 232, L('GND comum à placa', 'GND shared with the board'), 'middle', 'silk'));
  return palco(fig, ato, ...el);
}

// Cena: só o palco do ato e a Firefly (para as ideias sem peça)
function cenaSo(fig, ato) {
  const el = [];
  // três LEDs acesos em série numa bateria de 9 V, com um resistor: 9 V − (2,1 + 2,2 + 2,0) V = 2,7 V; 2,7 V ÷ 180 Ω = 15 mA.
  // Cada LED tem as duas pernas em ilhas separadas; a trilha desce entre um LED e o seguinte, para não parecer curto.
  if (fig.objetos?.includes('leds')) {
    const xs = [290, 410, 530], cores = ['#e8f060', '#9fe870', '#f2c14e'], yt = Y + 4, yb = Y + 18, yr = Y + 30;
    // bateria de 9 V deitada, com + e − impressos nela
    el.push(papel(s('rect', { x: 40, y: Y - 34, width: 90, height: 36, rx: 5, fill: '#26231d' }), s('rect', { x: 40, y: Y - 34, width: 30, height: 36, rx: 5, fill: '#c47a3e' })),
      s('text', { x: 100, y: Y - 11, 'text-anchor': 'middle', class: 'silk' }, '9 V'), s('text', { x: 55, y: Y - 10, 'text-anchor': 'middle', class: 'silk' }, '−'), s('text', { x: 122, y: Y - 22, 'text-anchor': 'middle', class: 'silk' }, '+'),
      fino(s('path', { d: `M52 ${Y + 2} V${yt} M118 ${Y + 2} V${yt}`, stroke: '#d6d6c4', 'stroke-width': 3 })), ilha(52, yt), ilha(118, yt));
    const r = resistor(196, 180, { y: yt, rotulo: null, valor: false, largura: 22 });
    el.push(trilha(`M118 ${yt} H${r.a[0]}`, true), r.g, silk(196, yt - 30, 'R1', 'middle', 'silk'), trilha(`M${r.b[0]} ${yt} H${xs[0] - 8}`, true));
    xs.forEach((x, i) => {
      if (i) el.push(trilha(`M${xs[i - 1] + 8} ${yt} V${yb} H${x - 8} V${yt}`, true));
      el.push(s('g', {}, brilho(x, Y - 58, 46, cores[i], .85),
        fino(s('path', { d: `M${x + 8} ${Y - 30} V${yt} M${x - 8} ${Y - 30} v10 l-4 6 v4 l4 0 V${yt}`, stroke: '#d6d6c4', 'stroke-width': 3, fill: 'none' })),
        papel(s('path', { d: `M${x - 15} ${Y - 34} V${Y - 66} a15 15 0 0 1 30 0 V${Y - 34} Z`, fill: cores[i] }), s('rect', { x: x - 18, y: Y - 36, width: 36, height: 7, rx: 2, fill: cores[i] })),
        s('path', { d: `M${x - 8} ${Y - 62} a8 8 0 0 1 6 -8`, stroke: '#ffffffaa', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
        ilha(x - 8, yt), ilha(x + 8, yt), silk(x - 22, Y - 4, '+', 'middle', 'silk mais'), silk(x + 30, Y - 4, `D${i + 1}`, 'middle', 'silk')));
    });
    el.push(trilha(`M${xs[2] + 8} ${yt} V${yr} H52 V${yt}`, true));
  }
  // cogumelos bioluminescentes (flor-de-coco) no chão da mata: só natureza, sem peça elétrica
  if (fig.objetos?.includes('fungos')) {
    [[150, 1], [205, .7], [470, .9], [520, .6]].forEach(([x, k]) => el.push(s('g', {}, brilho(x, Y - 26 * k, 34 * k, '#c8f07a', .6),
      papel(s('path', { d: `M${x - 4 * k} ${Y + 2} C${x - 5 * k} ${Y - 14 * k} ${x - 2 * k} ${Y - 20 * k} ${x} ${Y - 22 * k} C${x + 2 * k} ${Y - 20 * k} ${x + 5 * k} ${Y - 14 * k} ${x + 4 * k} ${Y + 2}Z`, fill: '#d8e8b0' }),
        s('path', { d: `M${x - 24 * k} ${Y - 18 * k} C${x - 22 * k} ${Y - 40 * k} ${x + 22 * k} ${Y - 40 * k} ${x + 24 * k} ${Y - 18 * k} Q${x} ${Y - 24 * k} ${x - 24 * k} ${Y - 18 * k}Z`, fill: '#cdf08a' })))));
  }
  return palco(fig, ato, ...el);
}

// ---------------- entrada ----------------
const TIPOS = { circuito, arduino, sinal, serial, tela, estados, barramento, rede, grafico, tempo, robo, resistor: resistorGrande, protoboard, esquema, cena: cenaSo };
export function figura(fig, ato) {
  const f = TIPOS[fig?.tipo];
  return f ? f(fig, ato) : null;
}

// Descrição em texto da figura, para leitores de tela (o conteúdo pode trazer a sua em fig.alt)
export function descrever(fig) {
  if (!fig) return '';
  if (fig.alt) return typeof fig.alt === 'string' ? fig.alt : (L(fig.alt.pt, fig.alt.en));
  const nomes = { resistor: p => L(`resistor de ${ohms(p.r)}`, `${ohms(p.r)} resistor`), led: p => L(`LED ${p.cor || 'vermelho'}`, `${({ vermelho: 'red', verde: 'green', amarelo: 'yellow', azul: 'blue', branco: 'white' })[p.cor || 'vermelho']} LED`),
    chave: p => p.aberta ? L('chave aberta', 'open switch') : L('chave fechada', 'closed switch'), botao: p => p.apertado ? L('botão apertado', 'pressed button') : L('botão solto', 'released button'),
    vaga: () => L('um lugar vazio com ponto de interrogação', 'an empty slot with a question mark'), ldr: () => 'LDR', pot: () => L('potenciômetro', 'potentiometer'), buzzer: () => 'buzzer', motor: () => L('motor', 'motor'), diodo: () => L('diodo', 'diode'), capacitor: () => L('capacitor', 'capacitor') };
  switch (fig.tipo) {
    case 'circuito': {
      const sim = simularCircuito(fig);
      const fonte = fig.fonte === 'usb' ? L('fonte USB de 5 V', '5 V USB supply') : L(`${fig.pilhas ?? 2} pilha(s) AA em série (${num(1.5 * (fig.pilhas ?? 2))} V)`, `${fig.pilhas ?? 2} AA cell(s) in series (${num(1.5 * (fig.pilhas ?? 2))} V)`);
      const est = { aceso: L('O LED está aceso.', 'The LED is lit.'), fraco: L('O LED brilha fraquinho.', 'The LED glows faintly.'), apagado: L('O LED está apagado.', 'The LED is off.'), queimado: L('O LED queimou.', 'The LED burned out.') }[sim.estado];
      const temLed = (fig.pecas || []).some(p => p.p === 'led');
      return L('Circuito simulado na placa: ', 'Simulated circuit on the board: ') + fonte + ', ' + (fig.pecas || []).map(p => (nomes[p.p] || (() => p.p))(p)).join(', ') + '. ' + (temLed ? est : '');
    }
    case 'arduino': return L(`Placa ${fig.placa === 'esp32' ? 'ESP32' : 'Arduino Uno'} com `, `${fig.placa === 'esp32' ? 'ESP32' : 'Arduino Uno'} board with `) + (fig.ligacoes || []).map(l => `${l.nome || l.peca} ${L('no pino', 'on pin')} ${l.pino}`).join(', ') + '.';
    case 'sinal': return L('Osciloscópio mostrando um sinal ', 'Oscilloscope showing a ') + ({ pwm: L(`PWM com ${Math.round((fig.duty ?? .5) * 100)}% do tempo ligado`, `PWM signal on ${Math.round((fig.duty ?? .5) * 100)}% of the time`), digital: L(`digital: ${fig.bits}`, `digital signal: ${fig.bits}`) }[fig.forma] || L('analógico', 'analog signal')) + '.';
    case 'serial': return L('Monitor serial com as linhas: ', 'Serial monitor with the lines: ') + (fig.linhas || []).join(' / ');
    case 'tela': return L(`Tela ${fig.modelo === 'oled' ? 'OLED' : 'LCD 16x2'} mostrando: `, `${fig.modelo === 'oled' ? 'OLED' : '16x2 LCD'} screen showing: `) + (fig.linhas || []).join(' / ');
    case 'estados': return L('Máquina de estados: ', 'State machine: ') + (fig.nos || []).join(', ') + '. ' + (fig.setas || []).map(([a, b, r]) => `${fig.nos[a]} → ${fig.nos[b]}${r ? ` (${r})` : ''}`).join('; ') + '.';
    case 'barramento': return L(`Barramento ${(fig.protocolo || 'i2c').toUpperCase()} com `, `${(fig.protocolo || 'i2c').toUpperCase()} bus with `) + (fig.disp || []).map(d => `${d.nome}${d.end ? ` (${d.end})` : ''}`).join(', ') + '.';
    case 'rede': return L('Caminho da mensagem: ', 'Message path: ') + (fig.nos || []).join(' → ') + (fig.topico ? L(`; tópico ${fig.topico}`, `; topic ${fig.topico}`) : '') + '.';
    case 'grafico': return L('Gráfico: ', 'Chart: ') + (fig.titulo || '') + ' ' + (fig.pontos || []).join(', ');
    case 'tempo': return L('Linha do tempo: ', 'Timeline: ') + (fig.faixas || []).map(f => `${f.nome}: ` + (f.blocos || []).map(b => `${b[2] || ''} ${b[0]}–${b[1]} ms`).join(', ')).join('; ');
    case 'robo': return L('Robô de duas rodas', 'Two-wheeled robot') + (fig.sensorLinha ? L(' com sensor de linha', ' with a line sensor') : '') + (fig.obstaculo ? L(' diante de um obstáculo', ' facing an obstacle') : '') + '.';
    case 'resistor': return L('Resistor de perto, com as faixas: ', 'Close-up resistor with bands: ') + S.faixas(fig.r).slice(0, 3).map((c, i) => i === 2 && c < 0 ? (c === -1 ? L('dourado', 'gold') : L('prateado', 'silver')) : L(S.CORES[c], ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'][c])).join(', ') + L(', dourado.', ', gold.');
    case 'protoboard': return L('Protoboard com furos em colunas ligadas por dentro.', 'Breadboard with holes in internally connected columns.');
    case 'esquema': return L('Esquema elétrico ', 'Schematic ') + ({ serie: L('em série: pilha, resistor e LED', 'in series: battery, resistor and LED'), paralelo: L('em paralelo: dois ramos com resistor e LED', 'in parallel: two branches with resistor and LED'), divisor: L('de divisor de tensão', 'of a voltage divider'), motor: L('de motor com fonte própria: o pino 9 comanda um MOSFET, o MOSFET liga o motor ao GND, e um diodo invertido fica em paralelo com o motor', 'of a motor with its own supply: pin 9 drives a MOSFET, the MOSFET connects the motor to GND, and a reversed diode sits in parallel with the motor'), pullup: L('de botão com resistor de pull-up', 'of a button with a pull-up resistor') }[fig.modelo || 'serie']) + '.';
    default: return L('Cena da mata de placa de circuito.', 'Scene of the circuit-board forest.');
  }
}

// Desenho pequeno da peça, para as etiquetas do laboratório (decorativo: o texto da etiqueta diz o mesmo)
export function iconePeca(p) {
  const el = [];
  if (p.p === 'resistor') {
    const cores = S.faixas(p.r).map(k => S.HEX_FAIXA[k] ?? '#c9a227');
    el.push(s('path', { d: 'M4 15 H76', stroke: '#8a8a7a', 'stroke-width': 2.4 }), s('rect', { x: 20, y: 7, width: 40, height: 16, rx: 7, fill: '#e3c99a', stroke: '#6b4a2a', 'stroke-width': 1.2 }),
      ...cores.slice(0, 3).map((c, i) => s('rect', { x: 26 + i * 8, y: 7, width: 4, height: 16, fill: c })), s('rect', { x: 52, y: 7, width: 3, height: 16, fill: '#c9a227' }));
  } else if (p.p === 'chave') {
    el.push(s('path', { d: 'M4 22 H24 M56 22 H76', stroke: '#8a8a7a', 'stroke-width': 2.4 }), s('circle', { cx: 26, cy: 22, r: 3.5, fill: '#c47a3e' }), s('circle', { cx: 54, cy: 22, r: 3.5, fill: '#c47a3e' }),
      s('path', { d: p.aberta ? 'M26 22 L52 6' : 'M26 22 L54 20', stroke: '#3a3226', 'stroke-width': 3.4, 'stroke-linecap': 'round' }));
  } else if (p.p === 'botao') {
    el.push(s('path', { d: 'M4 24 H76', stroke: '#8a8a7a', 'stroke-width': 2.4 }), s('rect', { x: 26, y: 12, width: 28, height: 14, rx: 2, fill: '#2a2a26' }), s('circle', { cx: 40, cy: 12, r: 7, fill: '#c0583e' }));
  } else if (p.p === 'led') {
    el.push(s('path', { d: 'M36 18 V28 M44 18 v4 l3 3 V28', stroke: '#8a8a7a', 'stroke-width': 2 }), s('path', { d: 'M32 19 V8 a8 8 0 0 1 16 0 V19 Z', fill: { vermelho: '#d0473a', verde: '#4caf50', azul: '#4a7fd0', amarelo: '#e8c040', branco: '#eeeeea' }[p.cor || 'vermelho'] }));
  } else return null;
  return s('svg', { class: 'icone-peca', viewBox: '0 0 80 30', width: 80, height: 30, 'aria-hidden': 'true', focusable: 'false' }, ...el);
}
