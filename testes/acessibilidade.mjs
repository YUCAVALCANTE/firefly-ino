// Auditoria automática de acessibilidade do Firefly.ino, no mesmo molde dos outros jogos da Code Fauna:
// axe-core com as regras WCAG 2.0, 2.1 e 2.2 A/AA e as boas práticas, em todas as telas do jogo e nas páginas
// de texto, no computador, num iPhone 13 emulado e numa tela de 320 px. Confere também rolagem horizontal (reflow),
// alvos menores que 24 px (links no meio do texto são exceção da WCAG 2.5.8), um só h1 por tela, foco visível
// no teclado e a Firefly parada com "reduzir movimento". Não substitui teste com leitor de tela nem com pessoas.
//
// Uso, com o repositório servido localmente (python3 -m http.server 8765):
//   npm i --no-save playwright axe-core
//   node testes/acessibilidade.mjs [http://localhost:8765/]
// PRINTS=pasta guarda uma imagem de cada tela auditada.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const RAIZ = new URL('..', import.meta.url);
const ler = c => JSON.parse(readFileSync(new URL(c, RAIZ), 'utf8'));
const MUNDOS = ler('conteudo/mundos.json');
const IDS = MUNDOS.flatMap(m => m.licoes.map(l => l.id));
const DEF = Object.fromEntries(IDS.map(id => [id, ler(`conteudo/licoes/${id}.json`)]));
const CHAVE = 'firefly-ino:v1';

// Progresso de teste: mundos 01 a 05 concluídos há 3 dias (o mapa mostra feito, atual e travado; a revisão tem perguntas)
const dia = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const AJ = { idioma: 'pt', textoMaior: false, animacoes: null, sons: false, metricas: false };
const S = { v: 1, ajustes: AJ, missoes: {}, dias: [dia - 2, dia - 1, dia], meta: { porSemana: 3 }, revisao: {}, revisoes: [], visto: true, diagnostico: {} };
IDS.slice(0, 10).forEach(id => { S.missoes[id] = { concluida: true, passo: 0, xp: 35, semDica: true, em: Date.now() - 3 * 864e5 }; });
const TUDO = JSON.parse(JSON.stringify(S));
IDS.forEach(id => { TUDO.missoes[id] = { concluida: true, passo: 0, xp: 35, semDica: true, em: Date.now() }; });
const VAZIO = { v: 1, ajustes: AJ };

let problemas = 0, modoAtual = '';
async function auditar(p, nome) {
  await p.waitForTimeout(350);
  await p.addScriptTag({ content: AXE });
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }))
    .violations.map(x => `${x.impact} ${x.id}: ${x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`));
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const pequenos = await p.evaluate(() => [...document.querySelectorAll('button,a,summary,input,select,[role="radio"]')]
    .filter(e => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 0 && st.visibility !== 'hidden' && !e.closest('.visualmente-oculto') && (r.width < 24 || r.height < 24) && !e.closest('p, li, td, dd'); })
    .map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)));
  const h1s = await p.evaluate(() => [...document.querySelectorAll('h1')].filter(e => e.getClientRects().length).length);
  const erros = [...v, ...(sobra > 0 ? [`rolagem horizontal de ${sobra}px`] : []), ...pequenos.map(x => `alvo menor que 24px: ${x}`), ...(h1s !== 1 ? [`${h1s} h1 na tela (deve ser 1)`] : [])];
  problemas += erros.length;
  console.log(`${erros.length ? '✗' : '✓'} ${nome}`);
  if (process.env.PRINTS) await p.screenshot({ path: `${process.env.PRINTS}/${modoAtual}-${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}.png` });
  erros.forEach(e => console.log('    ' + e));
}

// Foco visível: cada elemento que o Tab alcança tem contorno de pelo menos 2 px ou sombra de foco
async function focoVisivel(p, nome, passos = 14) {
  const sem = [];
  for (let i = 0; i < passos; i++) {
    await p.keyboard.press('Tab');
    const r = await p.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const st = getComputedStyle(e);
      const visivel = (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2) || (st.boxShadow && st.boxShadow !== 'none');
      return visivel ? null : (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30);
    });
    if (r) sem.push(r);
  }
  problemas += sem.length;
  console.log(`${sem.length ? '✗' : '✓'} teclado: foco visível em ${nome}`);
  sem.forEach(x => console.log(`    sem foco visível: ${x}`));
}

const achar = tipo => { for (const id of IDS) { const i = DEF[id].passos.findIndex(x => x.tipo === tipo); if (i >= 0) return [id, i]; } return null; };
async function irPara(p, estado, hash) {
  await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [CHAVE, estado]);
  await p.goto(`${BASE}?t=${Date.now()}${hash}`);
  await p.reload();
}
// abre a lição e avança até o passo i (ideias com "Continuar"; exercícios anteriores pulados pelo progresso salvo)
async function passoDaLicao(p, id, i) {
  const est = JSON.parse(JSON.stringify(S));
  IDS.slice(0, IDS.indexOf(id)).forEach(x => { est.missoes[x] = { concluida: true, passo: 0, xp: 20 }; });
  est.missoes[id] = { concluida: false, passo: i, xp: 0 };
  await irPara(p, est, `#/licao/${id}`);
  await p.waitForSelector('.foco-rodape .btn');
}

const b = await chromium.launch();
for (const [modo, opts] of [
  ['computador', { viewport: { width: 1280, height: 900 }, locale: 'pt-BR', bypassCSP: true }],
  ['celular', { ...devices['iPhone 13'], locale: 'pt-BR', bypassCSP: true }],
  ['320 px', { viewport: { width: 320, height: 640 }, locale: 'pt-BR', bypassCSP: true }],
]) {
  console.log(`\n== ${modo}`); modoAtual = modo.replace(/\s+/g, '');
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  p.on('pageerror', e => { problemas++; console.log(`    erro de JavaScript: ${e.message}`); });
  await p.goto(BASE); await irPara(p, VAZIO, '#/'); await p.waitForSelector('.mapa'); await auditar(p, 'início, primeira visita');
  if (modo === 'computador') await focoVisivel(p, 'início');
  await irPara(p, S, '#/'); await p.waitForSelector('.lugar.feito'); await auditar(p, 'início com progresso e mapa');
  await irPara(p, S, '#/mundo/6'); await p.waitForSelector('.lista-licoes'); await auditar(p, 'página do mundo');

  // lição em tela focada: ideia, dica, cada tipo de exercício, erro e acerto
  await passoDaLicao(p, IDS[10], 0); await auditar(p, 'lição: ideia');
  if (modo === 'computador') await focoVisivel(p, 'lição', 6);
  for (const tipo of ['escolha', 'peca', 'numero', 'lacunas', 'ordenar']) {
    const [id, i] = achar(tipo); const passo = DEF[id].passos[i];
    await passoDaLicao(p, id, i);
    await p.waitForSelector('.folha'); await auditar(p, `lição: ${tipo}`);
    if (tipo === 'escolha') {
      await p.locator('.dica-btn').click(); await auditar(p, 'lição: dica aberta');
      await p.locator('.opcao').nth(passo.certa === 0 ? 1 : 0).click(); await p.locator('.foco-rodape .btn').click(); await p.waitForSelector('.retorno.nao'); await auditar(p, 'lição: retorno de erro');
      await p.locator('.opcao').nth(passo.certa).click(); await p.locator('.foco-rodape .btn').click(); await p.waitForSelector('.retorno.ok'); await auditar(p, 'lição: acerto');
    }
    if (tipo === 'peca') { await p.locator('.opcao').first().click(); await auditar(p, 'lição: peça encaixada no circuito'); }
  }
  // fim de lição: joga a primeira lição inteira
  { const est = JSON.parse(JSON.stringify(S)); est.missoes[IDS[10]] = { concluida: false, passo: DEF[IDS[10]].passos.length, xp: 0 };
    await irPara(p, est, `#/licao/${IDS[10]}`); await p.waitForSelector('.foco-rodape .btn');
    const tr = DEF[IDS[10]].transf;
    if (tr.tipo === 'escolha') await p.locator('.opcao').nth(tr.certa).click();
    else if (tr.tipo === 'numero') await p.locator('.numero-campo input').fill(String(tr.resposta).replace('.', ','));
    else throw new Error('ajuste o teste: caso novo de 06-1 mudou de tipo');
    await p.locator('.foco-rodape .btn').click(); await p.locator('.foco-rodape .btn').click(); await p.waitForSelector('.fim-licao'); await auditar(p, 'fim de lição'); }

  // revisão, já sei, caderno, certificado, ajustes
  await irPara(p, S, '#/revisao'); await p.waitForSelector('h1'); await auditar(p, 'revisão: começo');
  await p.locator('.envelope .btn-luz').click(); await p.waitForSelector('.foco .opcao'); await auditar(p, 'revisão: pergunta');
  await irPara(p, VAZIO, '#/ja-sei'); await p.waitForSelector('#ate'); await auditar(p, 'já sei um pouco');
  await p.locator('.envelope .btn-luz').click(); await p.waitForSelector('.foco .opcao'); await auditar(p, 'já sei um pouco: pergunta');
  await p.locator('.foco .opcao').first().click(); await p.locator('.foco-rodape .btn').click(); await auditar(p, 'já sei um pouco: retorno');
  await irPara(p, S, '#/caderno'); await p.waitForSelector('h1'); await auditar(p, 'caderno');
  await irPara(p, S, '#/certificado'); await p.waitForSelector('h1'); await auditar(p, 'certificado travado');
  await irPara(p, TUDO, '#/certificado'); await p.waitForSelector('h1'); await auditar(p, 'certificado liberado');
  await irPara(p, S, '#/'); await p.waitForSelector('.mapa');
  await p.locator('.topo .botao-icone').first().click(); await p.waitForSelector('dialog[open]'); await auditar(p, 'ajustes');
  await p.keyboard.press('Escape');
  if (modo !== '320 px') { await irPara(p, { v: 1, ajustes: { ...AJ, idioma: 'en' } }, '#/'); await p.waitForSelector('.mapa'); await auditar(p, 'início em inglês'); }

  // páginas de texto (a 404 e as aulas usam /firefly-ino/...; o servidor local serve a raiz do repositório)
  if (!new URL(BASE).pathname.startsWith('/firefly-ino/'))
    await p.route(u => u.pathname.startsWith('/firefly-ino/'), rt => rt.continue({ url: BASE + new URL(rt.request().url()).pathname.slice('/firefly-ino/'.length) }));
  const paginas = ['ementa/', '404.html', ...(process.env.SEM_AULAS ? [] : ['aulas/', `aulas/${MUNDOS[0].slug}/`, `aulas/${MUNDOS[17].slug}/`])];
  for (const pg of paginas) { await p.goto(BASE + pg); await p.waitForTimeout(500); await auditar(p, pg); }
  await ctx.close();
}

// Movimento reduzido: a Firefly, os LEDs do mapa e as figuras ficam parados
const rm = await (await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', reducedMotion: 'reduce' })).newPage();
await rm.addInitScript(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [CHAVE, S]);
await rm.goto(BASE); await rm.waitForSelector('.mapa');
let anima = await rm.evaluate(() => [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).animationName !== 'none').length);
await rm.goto(`${BASE}#/licao/${IDS[10]}`); await rm.waitForSelector('.foco-rodape .btn');
anima += await rm.evaluate(() => [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).animationName !== 'none').length);
problemas += anima ? 1 : 0;
console.log(`\n${anima ? '✗' : '✓'} reduzir movimento: animações paradas (${anima} animando)`);

await b.close();
console.log(`\n${problemas} problema(s).`);
process.exit(problemas ? 1 : 0);
