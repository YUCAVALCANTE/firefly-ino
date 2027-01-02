// Firefly.ino: certificado do curso (todas as lições), com código de validação e QR pela base comum do hub
// (docs/certificados.md da Code Fauna: sigla INO, emissão só para quem entrou e concluiu, conferida no banco).
// Sem conta, o certificado aparece sem código, com o aviso de que só o emitido pela conta é validável.
import { t, tx, L, getLang } from './i18n.js';
import { h, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import * as D from './dados.js';
import { usuario, nomeUsuario, abrirConta, emitirCertificado, carregarAjudanteCert } from './conta.js';

const dataLonga = ms => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));
const MOTIVOS = {
  precisa_entrar: () => L('Entre com a sua conta Code Fauna para emitir o certificado com código de validação.', 'Sign in with your Code Fauna account to issue the certificate with a verification code.'),
  curso_incompleto: e => { const n = Math.max(1, (e.minimo || 0) - (e.feitos || 0)); return L(`A conta ainda mostra ${n} ${n === 1 ? 'lição' : 'lições'} por concluir. Se você acabou de terminar, espere alguns segundos e tente de novo.`, `Your account still shows ${n} ${n === 1 ? 'lesson' : 'lessons'} left. If you just finished, wait a few seconds and try again.`); },
  nome_invalido: () => L('O nome precisa ter de 2 a 80 caracteres.', 'The name must be 2 to 80 characters long.'),
  rede: () => L('Não deu para emitir agora. Tente de novo em instantes.', 'Could not issue it right now. Try again in a moment.'),
};

export function telaCertificado(raiz) {
  const st = E.estado();
  const ids = D.todasLicoes().map(l => l.id);
  const total = ids.length;
  const feitas = ids.filter(D.feita).length;
  const voltar = h('a', { class: 'voltar', href: '#/' }, '← ', t('inicio'));
  if (feitas < total) {
    limpar(raiz).append(h('article', { class: 'pagina envelope' }, voltar,
      h('h1', { tabindex: '-1' }, t('certificado')),
      h('p', { class: 'lead' }, L(`Você concluiu ${feitas} de ${total} lições. O certificado sai quando as ${total} estiverem concluídas, incluindo o projeto final do Mundo 18.`, `You have finished ${feitas} of ${total} lessons. The certificate is available once all ${total} are done, including the World 18 final project.`)),
      h('div', { class: 'cert-leds papel', role: 'img', 'aria-label': L(`${D.mundos().filter(D.mundoFeito).length} de ${D.mundos().length} mundos acesos`, `${D.mundos().filter(D.mundoFeito).length} of ${D.mundos().length} worlds lit`) },
        D.mundos().map(m => h('span', { class: D.mundoFeito(m) ? 'aceso' : '' }, h('i'), String(m.n).padStart(2, '0')))),
      h('p', {}, L('Com a conta Code Fauna, ele vem com um código e um QR code que qualquer pessoa pode conferir.', 'With a Code Fauna account, it comes with a code and a QR code anyone can verify.')),
      h('div', { class: 'acoes' }, h('a', { class: 'btn btn-luz', href: '#/' }, L('Seguir a jornada', 'Continue the journey')))));
    return;
  }
  const quando = Math.max(...ids.map(id => st.missoes[id].concluidaEm || Date.now()));
  const nomeTxt = h('span', { class: 'cert-nome' });
  const nomeAtual = () => (st.ajustes.nome?.trim() || nomeUsuario() || '').slice(0, 80);
  const pintarNome = () => { nomeTxt.textContent = st.certificado?.nome || nomeAtual() || L('(seu nome)', '(your name)'); };
  const campo = h('input', { id: 'cert-nome', type: 'text', maxlength: '80', autocomplete: 'name', value: nomeAtual() });
  campo.addEventListener('input', () => { E.ajustar('nome', campo.value.slice(0, 80)); if (!st.certificado) pintarNome(); });
  const validacao = h('div', { class: 'cert-validacao', hidden: true });
  const status = h('div', { 'aria-live': 'polite' });
  const carga = h('p', { hidden: true });

  function mostrarCodigo(cert) {
    limpar(validacao);
    const qr = h('div', { class: 'cert-qr' });
    if (cert.qr) {
      const doc = new DOMParser().parseFromString(cert.qr, 'image/svg+xml');
      if (doc.documentElement?.nodeName === 'svg') qr.append(document.importNode(doc.documentElement, true));
    }
    const url = cert.url || `https://yucavalcante.com/code-fauna/validar/?c=${encodeURIComponent(cert.codigo)}`;
    validacao.append(qr, h('div', {}, h('p', {}, L('Código de validação', 'Verification code')), h('p', { class: 'cert-codigo' }, cert.codigo),
      h('p', {}, L('Confira a autenticidade em', 'Verify at'), ' ', h('a', { href: url }, 'yucavalcante.com/code-fauna/validar/'))));
    validacao.hidden = false;
    pintarNome();
  }

  const emitir = h('button', { class: 'btn btn-luz', type: 'button', onclick: async () => {
    emitir.disabled = true;
    limpar(status).append(h('p', {}, L('Emitindo…', 'Issuing…')));
    try {
      const cert = await emitirCertificado(campo.value.trim() || nomeAtual());
      st.certificado = { codigo: cert.codigo, nome: cert.nome, url: cert.url, qr: cert.qr, em: cert.emitido_em };
      E.salvar();
      mostrarCodigo(st.certificado);
      const ok = L('Certificado emitido.', 'Certificate issued.');
      limpar(status).append(h('p', { class: 'ok' }, ok));
      anunciar(`${ok} ${cert.codigo}`);
    } catch (e) {
      limpar(status).append(h('p', { class: 'erro' }, e.texto || (MOTIVOS[e.motivo] || MOTIVOS.rede)(e)),
        e.motivo === 'precisa_entrar' ? h('button', { class: 'btn btn-papel mini', type: 'button', onclick: () => abrirConta() }, t('entrar')) : null);
    } finally { emitir.disabled = false; }
  } }, st.certificado?.codigo ? L('Emitir de novo (o código continua o mesmo)', 'Issue again (same code)') : L('Emitir com código', 'Issue with code'));

  const blocoEmitir = h('section', { class: 'papel cert-emitir' },
    h('h2', {}, L('Certificado com código de validação', 'Certificate with verification code')),
    usuario() ? h('p', {}, L(`O banco confere no progresso salvo na sua conta se as ${total} lições foram concluídas e gera um código único, com QR code.`, `The database checks the progress saved in your account for all ${total} lessons and generates a unique code, with a QR code.`)) : h('p', {}, MOTIVOS.precisa_entrar()),
    h('p', { class: 'cert-campo' }, h('label', { for: 'cert-nome' }, L('Nome no certificado', 'Name on the certificate')), campo),
    h('div', { class: 'acoes' }, usuario() ? emitir : h('button', { class: 'btn btn-luz', type: 'button', onclick: () => abrirConta() }, L('Entrar na conta para emitir', 'Sign in to issue it'))),
    usuario() ? status : h('p', { class: 'small' }, L('Sem conta, o certificado abaixo pode ser impresso, mas não tem código: só o emitido pela conta pode ser validado.', 'Without an account, the certificate below can be printed but has no code: only one issued by the account can be verified.')));

  const certificado = h('section', { class: 'certificado papel', 'aria-labelledby': 'cert-h' },
    h('img', { class: 'cert-ff', src: 'img/firefly-pousada.svg', alt: '', width: 520, height: 260 }),
    h('p', { class: 'cert-marca' }, 'Code Fauna · Firefly.ino'),
    h('h2', { id: 'cert-h' }, L('Certificado de conclusão', 'Certificate of completion')),
    h('p', {}, L('Certificamos que', 'This certifies that'), ' ', nomeTxt, ' ',
      L(`concluiu as ${total} lições dos ${D.mundos().length} mundos de Firefly.ino · Eletrônica e Arduino, da lei de Ohm e do primeiro LED a sensores, motores, comunicação, IoT e um projeto integrado, montando cada circuito no simulador e resolvendo cada caso novo.`,
        `completed all ${total} lessons across the ${D.mundos().length} worlds of Firefly.ino · Electronics and Arduino, from Ohm's law and the first LED to sensors, motors, communication, IoT and an integrated project, building each circuit in the simulator and solving each new case.`)),
    h('ul', { class: 'cert-mundos' }, D.mundos().map(m => h('li', {}, `${String(m.n).padStart(2, '0')} · ${tx(m.nome)}`))),
    carga,
    h('p', {}, dataLonga(quando)),
    validacao,
    h('p', { class: 'small' }, L('Firefly.ino é um jogo gratuito e open source da Code Fauna. Este certificado registra a conclusão das atividades; não é um diploma nem acreditação profissional.', 'Firefly.ino is a free, open-source Code Fauna game. This certificate records completion of the activities; it is not a diploma or professional accreditation.')));
  pintarNome();
  if (st.certificado?.codigo) mostrarCodigo(st.certificado);
  carregarAjudanteCert().then(CF => {
    const hrs = CF?.cargaHoraria?.('ino');
    if (hrs) { carga.textContent = L(`Carga horária: ${hrs} h`, `Workload: ${hrs} h`); carga.hidden = false; }
  }).catch(() => {});
  limpar(raiz).append(h('article', { class: 'pagina envelope' }, voltar, h('h1', { tabindex: '-1' }, t('certificado')), blocoEmitir, certificado,
    h('div', { class: 'acoes' }, h('button', { class: 'btn btn-papel', type: 'button', onclick: () => print() }, L('Imprimir ou salvar em PDF', 'Print or save as PDF')))));
}
