// Firefly.ino: peças de tela (HTML e SVG sem innerHTML).
import { tx } from './i18n.js';

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x); // CSP: nada de atributo style
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

export const limpar = el => {
  el.replaceChildren();
  return { append: (...k) => { el.append(...k.flat(Infinity).filter(x => x != null && x !== false)); return el; } };
};

// Texto do conteúdo com **negrito** e `código` (nada de HTML vindo do JSON)
export function rico(o, tag = 'p', attrs = {}) {
  const el = h(tag, attrs);
  String(tx(o)).split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(p => {
    if (/^\*\*[^*]+\*\*$/.test(p)) el.append(h('strong', {}, p.slice(2, -2)));
    else if (/^`[^`]+`$/.test(p)) el.append(h('code', { class: 'inline' }, p.slice(1, -1)));
    else if (p) el.append(p);
  });
  return el;
}

// Realce simples de código Arduino (C++): palavras-chave, números, funções e comentários.
const KW = /\b(void|int|long|unsigned|float|bool|byte|char|const|if|else|for|while|return|switch|case|break|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|String|uint8_t|uint16_t|enum|static|#include|#define)\b/;
export function codigo(texto, attrs = {}) {
  const pre = h('pre', { class: 'codigo', translate: 'no', ...attrs });
  const code = h('code');
  for (const linha of String(texto).split('\n')) {
    const com = linha.indexOf('//');
    const corpo = com >= 0 ? linha.slice(0, com) : linha;
    corpo.split(/(\b[A-Za-z_#][A-Za-z_0-9]*\b|\b\d+(?:\.\d+)?\b)/).forEach(p => {
      if (!p) return;
      if (KW.test(p) && p.match(KW)[0] === p) code.append(h('span', { class: 'k' }, p));
      else if (/^\d/.test(p)) code.append(h('span', { class: 'n' }, p));
      else if (/^[A-Za-z_]\w*$/.test(p) && /^\s*\(/.test(linha.slice(linha.indexOf(p) + p.length))) code.append(h('span', { class: 'f' }, p));
      else code.append(p);
    });
    if (com >= 0) code.append(h('span', { class: 'c' }, linha.slice(com)));
    code.append('\n');
  }
  pre.append(code);
  return pre;
}
