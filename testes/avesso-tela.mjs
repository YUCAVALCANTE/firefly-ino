// O nível avançado no navegador (O Avesso da Placa):
// 1) progresso antigo, sem a chave "avesso", abre igual: mesmo XP, porcentagem, conquistas, próxima lição e certificado;
// 2) cada toca abre com o mundo ligado a ela, e o lugar aparece mesmo com tudo fechado;
// 3) joga todas as etapas das quinze missões pela tela (em português; uma parte também em inglês);
// 4) a chave do avançado vai e volta da conta sem mexer nas lições;
// 5) axe (WCAG 2.2 AA), sem rolagem lateral, no computador, no celular e em 320 px; teclado e movimento reduzido.
// Uso: node testes/avesso-tela.mjs http://localhost:8765/ [jogar|resto]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { MISSOES } from '../conteudo/avesso/indice.js';
import { tr, noIdioma } from '../js/avesso/corretor.js';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/'), PARTE = process.argv[3] || 'tudo';
const MUNDOS = JSON.parse(readFileSync(new URL('../conteudo/mundos.json', import.meta.url), 'utf8'));
let oks = 0, falhas = 0;
const ok = (c, m) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', m); } };
const base = (n, lang = 'pt') => { const s = { v: 1, ajustes: { idioma: lang, textoMaior: false, animacoes: false, sons: false, metricas: false }, missoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], visto: true, diagnostico: {} };
  MUNDOS.slice(0, n).flatMap(m => m.licoes).forEach(l => { s.missoes[l.id] = { concluida: true, concluidaEm: 1, passo: 0, xp: 35, semDica: true }; }); return s; };
const b = await chromium.launch();
async function pagina(estado, op = {}) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', ...op }), p = await c.newPage();
  p.on('pageerror', e => ok(false, `erro de JavaScript: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/goatcounter|medicao|supabase|Failed to load resource/i.test(m.text())) ok(false, `console: ${m.text()}`); });
  await p.addInitScript(s => { if (!localStorage.getItem('firefly-ino:v1')) localStorage.setItem('firefly-ino:v1', s); }, JSON.stringify(estado));
  await p.goto(BASE); await p.waitForSelector('.mapa'); return p;
}
const vai = async (p, hash, espera) => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForSelector(espera); await p.waitForTimeout(80); };
const etapa = async (p, i) => { await p.locator('.av-nav li button').nth(i + 1).click(); await p.waitForSelector('.av-etapa'); };
async function solda(p, e, m) {
  for (const q of e.pecas) { const x = m[q.id]; if (!x) continue; const pc = p.locator(`.pt-peca:not(.fixa):has(.pt-cab b:text-is("${q.id}"))`);
    for (const [k, t] of (x.n || []).entries()) if (t) await pc.locator('.pt-linha').nth(k).locator('.pt-cel').nth(e.trilhas.indexOf(t)).click();
    if (x.v != null && q.valores) await pc.locator('select').selectOption(String(q.valores.indexOf(x.v))); }
}
async function resolve(p, e, lang) {
  if (e.tipo === 'sketch') await p.fill('.ed-txt', noIdioma(tr(e.solucao, lang), lang));
  else if (e.tipo === 'circuito') await solda(p, e, e.solucao);
  else if (e.tipo === 'numeros') { for (const [i, c] of e.campos.entries()) await p.fill(`#av-c${i}`, lang === 'en' ? String(c.r) : String(c.r).replace('.', ',')); await p.click('.av-contas .btn-luz'); }
  else await p.locator('.t-escolha .opcao').nth(e.opcoes.findIndex(o => o[2])).click();
  if (e.tipo !== 'numeros') await p.click('.av-barra .btn-luz');
  await p.waitForSelector('.av-res .retorno', { timeout: 40000 });
  return p.locator('.av-res .retorno').evaluate(x => [x.classList.contains('ok'), x.textContent]);
}

if (PARTE !== 'resto') for (const [lang, quais] of [['pt', MISSOES], ['en', MISSOES.filter(m => ['a01', 'a05', 'a08', 'a13'].includes(m.id))]]) {
  const p = await pagina(base(18, lang));
  for (const m of quais) {
    await vai(p, `#/avesso/${m.id}`, '.av-caso h1');
    ok((await p.locator('.av-licao').count()) === m.licao.length, `${m.id}: lição incompleta`);
    for (const [i, e] of m.etapas.entries()) { await etapa(p, i); const [certo, txt] = await resolve(p, e, lang); ok(certo, `${lang} ${m.id}.${e.id}: a solução não passou na tela: ${txt.slice(0, 160)}`); }
    await p.locator('.av-res .retorno .btn-luz').click(); await p.waitForSelector('.pag-fim .av-caso h1');
    ok(/Toca acesa|Burrow lit/.test(await p.locator('h1').textContent()), `${lang} ${m.id}: não terminou`);
    ok(!/\[object|undefined|NaN|«|»/.test(await p.locator('#app').textContent()), `${lang} ${m.id}: texto quebrado na tela`);
    console.log(`✓ ${lang} ${m.id} ${m.titulo[0]}`);
  }
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('firefly-ino:v1')));
  ok(quais.every(m => st.avesso[m.id]?.concluida), `${lang}: missões concluídas não ficaram guardadas`);
  ok(JSON.stringify(st.missoes) === JSON.stringify(base(18).missoes) && !st.dias.length, 'o avançado mexeu nas lições ou nos dias');
  await vai(p, '#/avesso', '.av-tocas'); ok((await p.locator('.av-toca.feita').count()) === quais.length, 'tocas acesas no lugar');
  if (lang === 'pt') ok(await p.locator('.selo-av.sim').count() === 1, 'o selo não acendeu com as quinze');
  await p.context().close();
}

if (PARTE !== 'jogar') {
  // 1 e 2: progresso antigo
  for (const [n, abertas] of [[0, 0], [3, 0], [9, 7], [18, 15]]) {
    const p = await pagina(base(n));
    ok((await p.locator('.placar b').allTextContents()).join() === [n * 70, 0, `${n * 2}/36`].join(), `progresso de ${n} mundos mudou`);
    ok((await p.locator('.lugar.feito').count()) === n && (await p.locator('.conquistas li').count()) === 10, 'mapa ou conquistas mudaram');
    ok(await p.locator('.av-porta').isVisible() && /0 de 15/.test(await p.locator('.av-porta').textContent()), 'a entrada não aparece no início');
    await vai(p, '#/avesso', '.av-tocas');
    ok((await p.locator('.av-toca a').count()) === abertas && (await p.locator('.av-toca').count()) === 15, `com ${n} mundos deviam abrir ${abertas} tocas`);
    ok((await p.locator('.av-toca.fechada .av-abre').count()) === 15 - abertas, 'toca fechada sem dizer o que falta');
    if (n === 3) { await p.evaluate(() => { location.hash = '#/avesso/a02'; }); await p.waitForTimeout(400); ok(await p.evaluate(() => location.hash) === '#/avesso', 'toca fechada abriu pelo endereço'); }
    await vai(p, '#/certificado', 'h1'); ok((await p.locator('.cert-emitir, .certificado').count() > 0) === (n === 18), `certificado com ${n} mundos`);
    await p.context().close();
  }
  // 4: a conta
  { const p = await pagina(base(9));
    const r = await p.evaluate(async () => { const E = await import('./js/jogo/estado.js'); const antes = JSON.stringify(E.estado().missoes);
      E.fazerEtapa('a05', 'e1', ['e1', 'e2']); const envio = E.progresso();
      E.juntarProgresso({ v: 1, missoes: {}, avesso: { a05: { feitas: ['e2'], concluida: false }, a01: { feitas: ['e1'], concluida: true, em: 5 } } });
      const junto = JSON.parse(JSON.stringify(E.estado().avesso)); E.juntarProgresso({ v: 1, missoes: {} }); E.juntarProgresso({ v: 1, missoes: {}, avesso: 'x' });
      return { envio: envio.avesso, junto, depois: E.estado().avesso, iguais: antes === JSON.stringify(E.estado().missoes), xp: E.xpTotal() }; });
    ok(r.envio.a05.feitas[0] === 'e1', 'a chave não vai para a conta'); ok(r.junto.a05.feitas.join() === 'e1,e2' && r.junto.a01.concluida && r.junto.a01.em === 5, 'a junção com a conta perdeu etapas');
    ok(JSON.stringify(r.junto) === JSON.stringify(r.depois), 'conta antiga ou estragada apagou o avançado'); ok(r.iguais && r.xp === 630, 'a junção mexeu nas lições ou no XP');
    await p.context().close(); }
  // erro típico, sketch que não compila, laço sem fim e rascunho guardado
  { const p = await pagina(base(18)); await vai(p, '#/avesso/a05', '.av-caso h1'); await etapa(p, 0);
    const roda = async c => { await p.fill('.ed-txt', c); await p.click('.av-barra .btn-luz'); await p.waitForFunction(() => { const r = document.querySelector('.av-res'); return r.querySelector('.retorno') && !r.classList.contains('velho'); }, null, { timeout: 40000 }); return p.locator('.av-res .retorno').textContent(); };
    ok(/Não compilou.*linha 2/.test(await roda('void setup() {\n  int x = 1\n}\nvoid loop() {}')), 'erro de compilação sem a linha'); ok(await p.locator('.ed-num .erro').textContent() !== '', 'linha do erro sem marca');
    ok(/Ainda não|preso|parou|Risco/.test(await roda('void setup() { while (true) { } }\nvoid loop() {}')), 'laço sem fim sem retorno');
    await p.reload(); await p.waitForSelector('.ed-txt'); ok(/while \(true\)/.test(await p.inputValue('.ed-txt')), 'o rascunho não ficou guardado');
    // teclado: a placa de trilhas inteira sem mouse
    await vai(p, '#/avesso/a02', '.av-caso h1'); await etapa(p, 1); await p.locator('.pt-peca:not(.fixa) .pt-perna').first().focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => document.activeElement.getAttribute('aria-label')) === 'D7' && await p.evaluate(() => document.activeElement.getAttribute('aria-checked')) === 'true', 'setas não soldam a perna');
    await p.locator('.ed-txt, .pt-placa button').first().focus(); await p.context().close(); }
  // 5: axe e tela estreita
  for (const [modo, op] of [['computador', {}], ['celular', devices['iPhone 13']], ['320 px', { viewport: { width: 320, height: 640 } }]]) {
    const est = base(9); est.avesso = { a01: { feitas: ['e1', 'e2', 'e3', 'e4', 'e5'], concluida: true, em: 1 } }; const cheio = { ...base(18), avesso: est.avesso };
    let p = await pagina(est, { ...op, bypassCSP: true, reducedMotion: 'reduce' });
    const audita = async nome => { await p.waitForTimeout(200); await p.addScriptTag({ content: AXE });
      const v = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map(x => `${x.id}: ${x.nodes.slice(0, 3).map(n => n.target.join(' ') + ' ' + (n.any[0]?.message || '').slice(0, 120)).join(' | ')}`));
      const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(!v.length, `${modo}, ${nome}: ${v.join(' ;; ')}`); ok(sobra <= 0, `${modo}, ${nome}: rolagem lateral de ${sobra}px`); ok(await p.locator('h1:visible').count() === 1, `${modo}, ${nome}: um h1`); };
    await audita('início'); await vai(p, '#/avesso', '.av-tocas'); await audita('o lugar');
    ok(await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length) === 0, 'animação ligada com movimento reduzido'); await p.context().close();
    p = await pagina(cheio, { ...op, bypassCSP: true, reducedMotion: 'reduce' });
    await vai(p, '#/avesso/a02', '.av-caso h1'); await audita('caso e lição');
    const M = id => MISSOES.find(m => m.id === id);
    for (const [id, i, acerta] of [['a02', 0, 0], ['a02', 4, 1], ['a02', 3, 1], ['a08', 3, 1], ['a10', 0, 0], ['a13', 2, 1], ['a15', 3, 1]]) {
      await vai(p, `#/avesso/${id}`, '.av-corpo h1'); await etapa(p, i); const e = M(id).etapas[i]; await audita(`${id}.${e.id} aberta`);
      if (acerta) { const [c] = await resolve(p, e, 'pt'); ok(c, `${modo} ${id}.${e.id} não passou`); }
      else if (e.tipo === 'numeros') { await p.click('.av-contas .btn-luz'); await p.waitForSelector('.retorno.nao'); }
      else { await p.click('.av-barra .btn-luz'); await p.waitForSelector('.retorno', { timeout: 40000 }); }
      await p.locator('.dica-btn').click(); await audita(`${id}.${e.id} com resultado`);
    }
    await p.locator('.av-nav li button').last().click(); await audita('fechamento'); await p.context().close(); console.log(`✓ ${modo}`);
  }
}
await b.close();
console.log(`avesso na tela: ${oks} verificações certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
