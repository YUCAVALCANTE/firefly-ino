// Joga as 36 lições do Firefly.ino de ponta a ponta, em ordem, como um aluno que acerta tudo:
// lê cada ideia, responde cada exercício (escolha, peça no laboratório, número, lacunas e ordenar),
// confere o retorno de acerto e chega à tela de fim de cada lição. No fim confere mapa, XP e certificado liberado.
// Falha se aparecer qualquer erro de JavaScript na página.
//
// Uso, com o repositório servido localmente (python3 -m http.server 8765):
//   npm i --no-save playwright
//   node testes/jogo.mjs [http://localhost:8765/]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const RAIZ = new URL('..', import.meta.url);
const ler = c => JSON.parse(readFileSync(new URL(c, RAIZ), 'utf8'));
const MUNDOS = ler('conteudo/mundos.json');
const IDS = MUNDOS.flatMap(m => m.licoes.map(l => typeof l === 'string' ? l : l.id));

const navegador = await chromium.launch();
const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
const erros = [];
p.on('pageerror', e => erros.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/goatcounter|medicao|supabase|Failed to load resource/i.test(m.text())) erros.push(m.text()); });
await p.addInitScript(() => { if (!localStorage.getItem('firefly-ino:v1')) localStorage.setItem('firefly-ino:v1', JSON.stringify({ v: 1, ajustes: { idioma: 'pt', textoMaior: false, animacoes: false, sons: false, metricas: false } })); });

const rodape = () => p.locator('.foco-rodape .btn').first();
async function responder(passo) {
  const tipo = passo.tipo;
  if (tipo === 'escolha') await p.locator('.opcao').nth(passo.certa).click();
  else if (tipo === 'numero') await p.locator('.numero-campo input').fill(String(passo.resposta).replace('.', ','));
  else if (tipo === 'lacunas') { const s = p.locator('.lacunas select'); for (let k = 0; k < passo.lacunas.length; k++) await s.nth(k).selectOption({ value: String(passo.lacunas[k].certa) }); }
  else if (tipo === 'ordenar') {
    const alvo = passo.itens.map(i => i.pt);
    for (let k = 0; k < alvo.length; k++) {
      for (;;) {
        const textos = await p.locator('.ordem li > span:first-child').allTextContents();
        const j = textos.indexOf(alvo[k]);
        if (j === k) break;
        await p.locator('.ordem li').nth(j).locator('button').first().click();
      }
    }
  }
  if (tipo === 'peca') {
    for (let k = 0; k < passo.opcoes.length; k++) {
      await p.locator('.opcao').nth(k).click();
      await rodape().click();
      if (await p.locator('.retorno.ok').count()) return;
    }
    throw new Error('nenhuma peça acendeu o circuito');
  }
  await rodape().click();
  if (!(await p.locator('.retorno.ok').count())) throw new Error(`resposta certa não foi aceita (${tipo})`);
}

let falhas = 0;
for (const id of IDS) {
  const L = ler(`conteudo/licoes/${id}.json`);
  try {
    await p.goto(`${BASE}#/licao/${id}`);
    await p.waitForSelector('.foco-rodape .btn');
    for (const passo of [...L.passos, L.transf]) {
      if (passo.tipo === 'ideia') { await rodape().click(); continue; }
      await responder(passo);
      await rodape().click();
    }
    await p.waitForSelector('.fim-licao', { timeout: 3000 });
    console.log(`✓ ${id} ${L.titulo.pt}`);
  } catch (e) { falhas++; console.log(`✗ ${id}: ${e.message.split('\n')[0]}`); }
}

await p.goto(`${BASE}#/`);
await p.waitForTimeout(600);
const progresso = await p.evaluate(() => JSON.parse(localStorage.getItem('firefly-ino:v1')));
const feitas = Object.values(progresso.missoes || {}).filter(m => m.concluida).length;
if (feitas !== IDS.length) { falhas++; console.log(`✗ progresso: ${feitas} de ${IDS.length} lições concluídas`); }
else console.log(`✓ progresso: ${feitas} lições concluídas, ${Object.values(progresso.missoes).reduce((a, m) => a + (m.xp || 0), 0)} XP`);
await p.goto(`${BASE}#/certificado`);
await p.waitForTimeout(500);
if (!(await p.locator('h1').count())) { falhas++; console.log('✗ tela do certificado não abriu'); }

if (erros.length) { falhas += erros.length; console.log('Erros de JavaScript:\n  ' + [...new Set(erros)].join('\n  ')); }
await navegador.close();
console.log(falhas ? `${falhas} problema(s)` : 'Jogo inteiro jogado sem problemas.');
process.exit(falhas ? 1 : 0);
