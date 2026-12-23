// Firefly.ino: a Firefly (vaga-lume Aspisoma, recortado em papel) e os ajudantes Zeca (grilo) e Vó Dita (mariposa).
// A figura é um SVG estático (img); a lanterna é um halo por cima, que pisca, acende no acerto e esmorece no erro.
import { h } from './ui.js';
import { t } from './i18n.js';

export function firefly({ voo = true, classe = '' } = {}) {
  const el = h('div', { class: `ff ${classe}`, 'aria-hidden': 'true' },
    h('img', { src: voo ? 'img/firefly-voo.svg' : 'img/firefly-pousada.svg', alt: '', width: voo ? 560 : 520, height: voo ? 340 : 260, decoding: 'async' }),
    h('span', { class: 'halo' }));
  return {
    el,
    reagir(tipo) {
      el.classList.remove('feliz', 'pensa');
      void el.offsetWidth;
      el.classList.add(tipo);
      setTimeout(() => el.classList.remove(tipo), 1300);
    },
  };
}

const AJUDANTE = { zeca: 'img/zeca.svg', dita: 'img/dita.svg', firefly: 'img/firefly-pousada.svg' };
export function retrato(quem = 'firefly') {
  return h('img', { src: AJUDANTE[quem] || AJUDANTE.firefly, alt: '', width: 120, height: 80, class: `retrato retrato-${quem}`, decoding: 'async' });
}
export const nomeQuem = q => t({ zeca: 'quemZeca', dita: 'quemDita' }[q] || 'quemFirefly');

// A Firefly segue o ponteiro de leve (só com animações ligadas)
export function seguirPonteiro(el) {
  if (!document.documentElement.classList.contains('anim')) return;
  const alvo = el.querySelector('img');
  if (!alvo) return;
  el.parentElement?.addEventListener('pointermove', e => {
    const r = el.parentElement.getBoundingClientRect();
    const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
    alvo.style.transform = `translate(${(dx * 10).toFixed(1)}px, ${(dy * 8).toFixed(1)}px) rotate(${(dx * 6).toFixed(1)}deg)`;
  });
}
