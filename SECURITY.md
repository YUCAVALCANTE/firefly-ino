# Segurança

Encontrou uma falha? Não abra uma issue pública. Use **Security → Report a vulnerability** neste repositório no GitHub (aviso privado).

## O que o jogo faz para se proteger

- **Progresso no navegador** (localStorage, chave `firefly-ino:v1`). Login é opcional: com a conta Code Fauna (Google, GitHub ou Microsoft pelo Supabase), o progresso sincroniza numa tabela em que cada pessoa só lê e grava a própria linha (RLS em `supabase/esquema.sql`). A chave usada na página é a publicável; nenhuma chave secreta fica no repositório.
- **Apagar tudo**: em Ajustes apaga o progresso do aparelho; com conta, "Apagar minha conta" remove a conta, o progresso e os certificados.
- **Métricas anônimas** e desligáveis: só eventos do jogo (lição aberta, exercício certo ou errado), nunca o que a pessoa digita.
- **Content Security Policy** em todas as páginas: nenhum script ou estilo inline, conexões só com o próprio site, o Supabase da Code Fauna e o contador de visitas.
- **Fontes e bibliotecas locais**: `js/vendor/supabase.js` com hash conferido no CI (`testes/conta.mjs`).
- **CI só de leitura** (`permissions: contents: read`), com a action de checkout fixada por hash e sem credenciais persistidas; teste de segurança comum da Code Fauna em `.github/workflows/seguranca.yml`.
- **Branch main protegida** por ruleset (`docs/github/ruleset-firefly-ino.json`): PR obrigatório, check `conteudo` verde, sem force push e sem exclusão.

## Segurança elétrica

O curso só usa baixa tensão (pilhas, USB, até 12 V) e diz isso nas lições. Nunca ligue projetos de protoboard na tomada.
