// A conta termina de carregar enquanto a pessoa responde uma lição: a tela não pode se redesenhar e apagar a resposta marcada.
// Supabase simulado, com a leitura do progresso 3 segundos atrasada (nenhuma requisição real sai daqui).
// Uso: node testes/conta-na-licao.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const SB = 'https://mssudkzjvzbbdnlwnxso.supabase.co';
let falhas = 0, oks = 0;
const ok = (cond, msg) => { if (cond) oks++; else { falhas++; console.log('  FALHOU:', msg); } };

const agora = Math.floor(Date.now() / 1000), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'teste@example.com', user_metadata: { full_name: 'Pessoa Teste' }, app_metadata: { provider: 'github' } };
const sessao = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, role: 'authenticated', exp: agora + 3600 })}.teste`, refresh_token: 'teste', token_type: 'bearer', expires_in: 3600, expires_at: agora + 3600, user };
let gravou = 0;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', serviceWorkers: 'block' });
await ctx.route(SB + '/**', async r => {
  const q = r.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
  if (!q.url().includes('/rest/v1/progresso_')) return r.fulfill({ headers, json: {} });
  if (q.method() !== 'GET') { gravou++; return r.fulfill({ status: 201, headers }); }
  await new Promise(k => setTimeout(k, 3000));
  return r.fulfill({ headers, json: [] });
});
const p = await ctx.newPage();
p.on('pageerror', e => ok(false, `erro na página: ${e.message}`));
await p.addInitScript(s => localStorage.setItem('sb-mssudkzjvzbbdnlwnxso-auth-token', s), JSON.stringify(sessao));
await p.goto(`${BASE}#/licao/01-1`);
const opcao = p.locator('.opcao').first();
for (let i = 0; i < 6 && !(await opcao.count()); i++) { await p.locator('.foco-rodape .btn').first().click(); await p.waitForTimeout(100); }
await opcao.click();
const marcada = () => opcao.evaluate(e => e.getAttribute('aria-checked') ?? String(!!e.querySelector('input')?.checked));
ok(gravou === 0, 'a resposta foi marcada antes de a conta responder');
ok(await marcada() === 'true', 'a opção fica marcada ao clicar');
for (let i = 0; i < 100 && !gravou; i++) await p.waitForTimeout(100);
ok(gravou > 0, 'a conta terminou de carregar');
await p.waitForTimeout(500);
ok(await marcada() === 'true', 'depois que a conta carrega, a opção continua marcada');
await p.locator('.foco-fechar').click();
await p.locator('#topo .botao-conta, #topo [class*="conta"]').first().waitFor({ timeout: 5000 });
ok(await p.locator('#topo').innerText().then(t => !/Entrar/.test(t)), 'ao sair da lição, o topo mostra que a pessoa entrou');
await b.close();
console.log(`${oks} conferências ok, ${falhas} falharam`);
process.exit(falhas ? 1 : 0);
