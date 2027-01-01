// Firefly.ino: conquistas. Cada selo é um disco de placa com anel de cobre e um símbolo serigrafado.
import { L } from './i18n.js';
import { h, s } from './ui.js';
import * as E from './estado.js';
import * as D from './dados.js';

const LISTA = [
  { id: 'primeira', nome: { pt: 'Primeira luz', en: 'First light' }, desc: { pt: 'Concluir a primeira lição.', en: 'Finish the first lesson.' }, simb: 'M0 -14 a10 10 0 0 1 10 10 v8 h-20 v-8 a10 10 0 0 1 10 -10z M-4 4 v12 M4 4 v14', ok: () => Object.values(E.estado().missoes).some(m => m.concluida) },
  { id: 'mundo', nome: { pt: 'Mundo aceso', en: 'World lit' }, desc: { pt: 'Acender um mundo inteiro.', en: 'Light up a whole world.' }, simb: 'M-14 8 h28 M-10 8 v-8 a10 10 0 0 1 20 0 v8 M0 -16 v-4 M14 -10 l3 -3 M-14 -10 l-3 -3', ok: () => D.mundosAcesos() >= 1 },
  { id: 'semdica', nome: { pt: 'Sem fumaça', en: 'No smoke' }, desc: { pt: 'Concluir uma lição sem pedir dica.', en: 'Finish a lesson without a hint.' }, simb: 'M-12 0 l8 8 l16 -16', ok: () => Object.values(E.estado().missoes).some(m => m.semDica) },
  { id: 'sequencia', nome: { pt: 'Três noites', en: 'Three nights' }, desc: { pt: 'Jogar três dias seguidos.', en: 'Play three days in a row.' }, simb: 'M-14 -6 a6 6 0 1 0 0.1 0 M0 -6 a6 6 0 1 0 0.1 0 M14 -6 a6 6 0 1 0 0.1 0 M-18 10 h36', ok: () => E.sequencia() >= 3 },
  { id: 'revisao', nome: { pt: 'Memória de capacitor', en: 'Capacitor memory' }, desc: { pt: 'Fazer uma revisão espaçada.', en: 'Do a spaced review.' }, simb: 'M-4 -14 v28 M4 -14 v28 M-16 0 h12 M4 0 h12', ok: () => (E.estado().revisoes || []).length >= 1 },
  { id: 'jasei', nome: { pt: 'Já sabia', en: 'Knew it' }, desc: { pt: 'Liberar um mundo no "Já sei um pouco".', en: 'Unlock a world with "I know a bit".' }, simb: 'M-14 -4 l6 -10 h16 l6 10 l-14 16z', ok: () => Object.keys(E.estado().diagnostico || {}).length >= 1 },
  { id: 'ato1', nome: { pt: 'Clareira acesa', en: 'Clearing lit' }, desc: { pt: 'Acender os 3 mundos do Ato I.', en: 'Light the 3 worlds of Act I.' }, simb: 'M-16 12 L0 -14 L16 12z', ok: () => D.mundos().filter(m => m.ato === 1).every(D.mundoFeito) && D.mundos().length > 0 },
  { id: 'meta', nome: { pt: 'Meta cumprida', en: 'Goal met' }, desc: { pt: 'Cumprir a meta da semana.', en: 'Meet the weekly goal.' }, simb: 'M0 -14 a14 14 0 1 0 0.1 0 M0 -6 a6 6 0 1 0 0.1 0', ok: () => E.estado().meta?.porSemana > 0 && E.diasNaSemana() >= E.estado().meta.porSemana },
  { id: 'metade', nome: { pt: 'Meia mata', en: 'Half the forest' }, desc: { pt: 'Acender 9 mundos.', en: 'Light 9 worlds.' }, simb: 'M-14 0 a14 14 0 0 1 28 0z M-14 4 h28', ok: () => D.mundosAcesos() >= 9 },
  { id: 'tudo', nome: { pt: 'Mata acesa', en: 'Forest alight' }, desc: { pt: 'Acender os 18 mundos.', en: 'Light all 18 worlds.' }, simb: 'M0 -16 L4 -4 L16 -4 L6 4 L10 16 L0 8 L-10 16 L-6 4 L-16 -4 L-4 -4z', ok: () => D.mundos().length > 0 && D.mundos().every(D.mundoFeito) },
];
export const conquistas = () => LISTA.map(c => ({ ...c, ganha: !!c.ok() }));

export function selo(c) {
  return s('svg', { viewBox: '-32 -32 64 64', 'aria-hidden': 'true' },
    c.ganha ? s('circle', { r: 30, fill: 'url(#h-luz)' }) : null,
    s('circle', { r: 26, fill: c.ganha ? '#14573a' : '#2e3a30', stroke: c.ganha ? '#d08a4a' : '#6a6a5a', 'stroke-width': 5, filter: 'url(#pf-fino)' }),
    s('path', { d: c.simb, fill: 'none', stroke: c.ganha ? '#e8f060' : '#9a9a8a', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}
export const nomeC = c => L(c.nome.pt, c.nome.en);
export const descC = c => L(c.desc.pt, c.desc.en);

/** O que foi conquistado agora, para a tela de fim da lição. */
export const avisoNovas = novas => novas.length ? h('div', { class: 'conq-nova', role: 'status' }, novas.map(c => h('div', { class: 'conq-nova-item' }, selo({ ...c, ganha: true }),
  h('div', {}, h('p', { class: 'conq-nova-rotulo' }, L('Nova conquista', 'New achievement')), h('b', {}, nomeC(c)), h('p', {}, descC(c)))))) : null;
