// Firefly.ino: tela focada das lições (como no Coral.py e no Silk.web): fechar, barra de progresso e contador no topo;
// um passo por vez no meio; botão principal fixo embaixo, acima da área segura do celular.
import { oiDaTela } from './espera.js';
import { t, L } from './i18n.js';
import { h, limpar } from './ui.js';

export function abrirFoco(raiz, { fechar = '#/' } = {}) {
  document.body.classList.add('em-foco');
  const barra = h('i');
  const trilha = h('div', { class: 'foco-trilha', role: 'progressbar', 'aria-label': L('Progresso da lição', 'Lesson progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, barra);
  const cont = h('p', { class: 'foco-contador', 'aria-hidden': 'true' });
  const corpo = h('div', { class: 'foco-conteudo' });
  const rodape = h('div', { class: 'foco-rodape-int' });
  limpar(raiz).append(h('div', { class: 'foco' },
    h('header', { class: 'foco-topo' },
      h('a', { class: 'foco-fechar', href: fechar, 'aria-label': t('fecharLicao') }, h('span', { 'aria-hidden': 'true' }, '✕')),
      trilha, cont),
    corpo,
    h('footer', { class: 'foco-rodape' }, rodape)));
  oiDaTela(raiz.firstChild, () => [...corpo.querySelectorAll('.quem .retrato, .retrato')], () => {});
  return {
    corpo, rodape,
    progresso(a, b) {
      const p = Math.max(0, Math.min(1, a >= b ? 1 : (a + .5) / b)); // meio passo: a barra já mostra o passo atual
      barra.style.setProperty('--p', `${(p * 100).toFixed(1)}%`);
      trilha.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      cont.textContent = t('passoDe', { a: Math.min(a + 1, b), b });
    },
  };
}
export function fecharFoco() { document.body.classList.remove('em-foco'); }
