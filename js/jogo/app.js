// Firefly.ino: ponto de entrada. Rotas por hash: #/ (início e mapa), #/mundo/N, #/licao/ID, #/revisao, #/caderno,
// #/ja-sei, #/certificado, #/avesso (nível avançado) e #/avesso/ID.
import { setLang, t, getLang } from './i18n.js';
import { h, limpar } from './ui.js';
import * as E from './estado.js';
import * as D from './dados.js';
import { topo, aplicarAjustes, telaInicio, telaMundo, telaRevisao, telaCaderno, telaJaSei } from './telas.js';
import { abrirLicao } from './licao.js';
import { telaLugar } from '../avesso/lugar.js';
import { fecharFoco } from './foco.js';
import { telaCertificado } from './certificado.js';
import { iniciarConta } from './conta.js';
import { iniciarMetricas } from './metricas.js';

const raiz = document.getElementById('app');
const CHAVE_IDIOMA = 'code-fauna-idioma';

function idiomaInicial() {
  const salvo = E.estado().ajustes.idioma || (() => { try { return localStorage.getItem(CHAVE_IDIOMA); } catch { return null; } })();
  if (salvo) return salvo;
  if (location.hash === '#en') return 'en';
  return (navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
}
function trocarIdioma(l) {
  setLang(l);
  E.ajustar('idioma', l);
  try { localStorage.setItem(CHAVE_IDIOMA, l); } catch { /* sem armazenamento */ }
  document.title = t('titulo');
  rota();
}

let sair = null;
async function rota() {
  sair?.(); sair = null;
  fecharFoco();
  const hs = location.hash.replace(/^#\/?/, '');
  const [nome, arg] = hs.split('/');
  topo({ '': 'inicio', en: 'inicio', revisao: 'revisao', caderno: 'caderno', avesso: 'avesso' }[nome] || '', trocarIdioma);
  try {
    if (nome === 'licao' && arg) sair = await abrirLicao(raiz, arg);
    else if (nome === 'mundo' && arg) await telaMundo(raiz, arg);
    else if (nome === 'revisao') await telaRevisao(raiz);
    else if (nome === 'caderno') await telaCaderno(raiz);
    else if (nome === 'ja-sei') await telaJaSei(raiz);
    else if (nome === 'avesso' && arg) sair = await (await import('../avesso/missao.js')).abrirMissao(raiz, arg);
    else if (nome === 'avesso') telaLugar(raiz);
    else if (nome === 'certificado') telaCertificado(raiz);
    else telaInicio(raiz);
  } catch (e) {
    console.error(e);
    limpar(raiz).append(h('div', { class: 'envelope pagina' }, h('h1', {}, t('erroCarregar')), h('a', { class: 'btn btn-luz', href: '#/' }, t('inicio'))));
  }
  if (!document.body.classList.contains('em-foco')) {
    const h1 = raiz.querySelector('h1');
    if (h1 && document.activeElement !== h1 && nome) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  }
}

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial());
  document.title = t('titulo');
  aplicarAjustes();
  try { await D.carregarMundos(); } catch {
    limpar(raiz).append(h('div', { class: 'envelope pagina' }, h('h1', {}, t('erroCarregar'))));
    return;
  }
  iniciarMetricas();
  addEventListener('hashchange', rota);
  await rota();
  // no meio de uma lição a tela não se redesenha: a resposta que a pessoa acabou de marcar sumiria
  iniciarConta(() => { if (!document.body.classList.contains('em-foco')) rota(); });
}
iniciar();
