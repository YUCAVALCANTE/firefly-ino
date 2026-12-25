// Firefly.ino, O Avesso da Placa: o lugar do nível avançado. Um corte na terra embaixo da mata, com quinze tocas
// ligadas por raízes de cobre. Cada toca abre quando o mundo ligado a ela está aceso; a ordem é livre e nada aqui
// mexe no XP, na porcentagem, nas conquistas do curso ou no certificado.
import { L, tx, getLang } from '../jogo/i18n.js';
import { h, s, limpar } from '../jogo/ui.js';
import * as E from '../jogo/estado.js';
import * as D from '../jogo/dados.js';
import { firefly, seguirPonteiro } from '../jogo/mascote.js';
import { TOCAS } from '../../conteudo/avesso/mapa.js';
import { PC, CEL } from './tocas.js';

const tr = (x, lang) => x[lang === 'en' ? 1 : 0];
const dois = n => String(n).padStart(2, '0');
export const total = () => TOCAS.length;
export const feitas = () => TOCAS.filter(t => E.avancadaFeita(t.id)).length;
const cursoFeito = () => D.mundos().length > 0 && D.mundos().every(D.mundoFeito);
export function aberta(t) {
  const m = D.mundos().find(x => x.n === t.mundo);
  return cursoFeito() || !!m && (D.mundoFeito(m) || !!E.estado().diagnostico?.[m.n]) || E.avancadaFeita(t.id);
}
export const abertas = () => TOCAS.filter(aberta).length;
const nomeMundo = n => { const m = D.mundos().find(x => x.n === n); return `${dois(n)} · ${m ? tx(m.nome) : ''}`; };

// O selo do nível avançado: um só, separado das conquistas do curso
export function seloAvancado(ok = feitas() === total()) {
  return s('svg', { viewBox: '-40 -40 80 80', class: `selo-av ${ok ? 'sim' : 'nao'}`, 'aria-hidden': 'true' },
    ok ? s('circle', { r: 39, fill: 'url(#h-lar)' }) : null,
    s('circle', { r: 30, fill: ok ? '#4b3018' : '#2b2c22', stroke: ok ? '#d08a4a' : '#7a745f', 'stroke-width': 5, filter: 'url(#pf-fino)' }),
    s('path', { d: 'M-20 -12 H20 M-12 -12 V-2 L-4 6 V16 M12 -12 V-4 L4 4 V8 M0 -12 V-6', fill: 'none', stroke: ok ? '#f2c08a' : '#a8a28a', 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    s('circle', { cx: -4, cy: 18, r: 4.4, fill: ok ? '#e8f060' : '#a8a28a' }), s('circle', { cx: 4, cy: 10, r: 3.4, fill: ok ? '#e8f060' : '#a8a28a' }));
}

export const contagem = () => L(`${feitas()} de ${total()} missões avançadas`, `${feitas()} of ${total()} advanced missions`);
// Quais mundos faltam para abrir a próxima toca
function falta() {
  const n = abertas();
  if (n === total()) return L('Todas as tocas estão abertas. Entre em qualquer uma.', 'Every burrow is open. Walk into any of them.');
  if (n) return L(`${n} ${n === 1 ? 'toca aberta' : 'tocas abertas'}. As outras abrem conforme você acende os mundos ligados a elas.`, `${n} ${n === 1 ? 'burrow' : 'burrows'} open. The others open as you light the worlds linked to them.`);
  const menor = Math.min(...TOCAS.map(t => t.mundo));
  return L(`A primeira toca abre quando você acender o mundo ${nomeMundo(menor)}.`, `The first burrow opens when you light world ${nomeMundo(menor)}.`);
}

// Entrada no início, logo abaixo do mapa: o chão da mata continua para baixo
export function porta() {
  return h('section', { class: 'av-porta', 'aria-labelledby': 'tit-avesso' },
    h('a', { class: 'av-porta-cena', href: '#/avesso', tabindex: '-1', 'aria-hidden': 'true' }, h('img', { src: 'img/avesso/mapa-pc.webp', alt: '', width: PC.w, height: PC.h, loading: 'lazy' })),
    h('div', { class: 'av-porta-texto papel' },
      seloAvancado(),
      h('div', {},
        h('p', { class: 'etiqueta-kicker' }, L('Nível avançado', 'Advanced level')),
        h('h2', { id: 'tit-avesso' }, L('O Avesso da Placa', 'The Underside of the Board')),
        h('p', {}, L('Embaixo da mata, a bancada é sua: solde peças, escreva o sketch inteiro e veja a simulação medir.', 'Under the forest, the bench is yours: solder parts, write the whole sketch and watch the simulation measure it.')),
        h('p', { class: 'av-falta' }, h('b', {}, contagem()), ' · ', falta())),
      h('a', { class: 'btn btn-placa', href: '#/avesso' }, L('Descer ao avesso', 'Go down to the underside'))));
}

export function telaLugar(raiz) {
  const lang = getLang(), ff = firefly({ voo: true });
  const pos = (k, n) => k.tocas[n].map(v => `${v}%`);
  const lugar = h('ol', { class: 'av-tocas', 'aria-label': L('Tocas do avesso', 'Burrows of the underside') }, TOCAS.map((t, i) => {
    const ok = E.avancadaFeita(t.id), ab = aberta(t), m = E.estado().avesso?.[t.id], n = Array.isArray(m?.feitas) ? m.feitas.length : 0;
    const [x, y, l, a] = pos(PC, i), [cx, cy, cl, ca] = pos(CEL, i);
    const est = { '--x': x, '--y': y, '--l': l, '--a': a, '--cx': cx, '--cy': cy, '--cl': cl, '--ca': ca };
    const estado = ok ? L('Acesa', 'Lit') : ab ? (n ? `${n}/${t.etapas.length}` : L('Aberta', 'Open')) : L('Fechada', 'Closed');
    const corpo = [h('span', { class: 'av-luz', 'aria-hidden': 'true' }),
      h('span', { class: 'av-placa' },
        h('small', {}, `${dois(t.n)} · `, h('span', { class: `av-est ${ok ? 'ok' : ''}` }, ok ? '✓ ' : '', estado)), h('b', {}, tr(t.titulo, lang)),
        ab ? null : h('small', { class: 'av-abre' }, L('Abre com o mundo ', 'Opens with world '), nomeMundo(t.mundo)))];
    return h('li', { class: `av-toca ${ok ? 'feita' : ab ? 'aberta' : 'fechada'}`, style: est }, ab
      ? h('a', { href: `#/avesso/${t.id}`, title: tr(t.resumo, lang) }, corpo) : h('span', { class: 'av-nada', title: tr(t.resumo, lang) }, corpo));
  }));
  limpar(raiz).append(h('div', { class: 'av-envelope av-lugar' },
    h('a', { class: 'voltar', href: '#/' }, '← ', L('Subir para a mata', 'Back up to the forest')),
    h('header', { class: 'av-cab papel' },
      h('div', {},
        h('p', { class: 'etiqueta-kicker' }, L('Nível avançado · bancada aberta', 'Advanced level · open bench')),
        h('h1', { tabindex: '-1' }, L('O Avesso da Placa', 'The Underside of the Board')),
        h('p', {}, L('Todo circuito tem o lado das peças e o lado da solda. Aqui embaixo ficam os problemas que aparecem quando o projeto sai da mesa: ruído, bateria, queda de luz, rede que some. Você monta o circuito ou escreve o sketch, e a prova usa entradas que você não vê.', 'Every circuit has a component side and a solder side. Down here live the problems that show up once a project leaves the desk: noise, batteries, power cuts, networks that vanish. You build the circuit or write the sketch, and the test uses inputs you cannot see.')),
        h('p', { class: 'av-falta' }, falta())),
      h('div', { class: 'av-conta' }, seloAvancado(), h('p', {}, h('b', {}, `${feitas()}/${total()}`), ' ', L('tocas acesas', 'burrows lit')),
        h('p', { class: 'small' }, L('Selo próprio, em qualquer ordem. O avançado não dá XP e não muda a porcentagem nem o certificado do curso.', 'Its own badge, in any order. The advanced level gives no XP and does not change the course percentage or certificate.')))),
    h('div', { class: 'av-diorama' },
      h('picture', {}, h('source', { media: '(max-width: 860px)', srcset: 'img/avesso/mapa-cel.webp', width: CEL.w, height: CEL.h }),
        h('img', { class: 'av-fundo', src: 'img/avesso/mapa-pc.webp', width: PC.w, height: PC.h, alt: L('Corte de papel recortado: em cima, a mata à noite sobre uma placa de circuito vista de lado; embaixo, na terra, quinze tocas iluminadas ligadas por raízes de cobre, cada uma com uma peça.', 'Paper-cut cross-section: above, the forest at night on a circuit board seen edge-on; below, in the soil, fifteen lit burrows linked by copper roots, each holding a part.') })),
      ff.el, lugar)));
  seguirPonteiro(ff.el);
}
