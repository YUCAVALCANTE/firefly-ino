# Firefly.ino

**Code the physical world.**

Curso de eletrônica e Arduino jogável, grátis, em português e inglês. A mata é uma placa de circuito e as luzes se apagaram: com a vaga-lume Firefly, o grilo Zeca e a mariposa Vó Dita, você acende o primeiro LED, monta circuitos simulados, lê sensores, move motores, faz placas conversarem e termina com um observatório ambiental.

Jogar: https://yucavalcante.com/firefly-ino/ · Ementa: https://yucavalcante.com/firefly-ino/ementa/ · Aulas em texto: https://yucavalcante.com/firefly-ino/aulas/

Faz parte da [Code Fauna](https://yucavalcante.com/code-fauna/). O currículo segue o [GDD do Firefly.ino](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/firefly-ino.md).

## O que tem no jogo

- **18 mundos em 4 atos** (Clareira, Riacho, Mata, Torre), 36 lições e 160 exercícios: Faísca, Circuito, Primeira Luz, Sinais, Analógico, Pulso, Lógica, Tempo, Sensores, Movimento, Tela, Comunicação, Memória, Robótica, Conectado, Embarcado, Dispositivos Inteligentes e Maker (projeto final).
- **Laboratório de circuitos**: em vários exercícios você escolhe a peça e ela entra no circuito desenhado; um simulador (lei de Ohm, tensão de cada cor de LED, corrente máxima) decide se o LED acende, fica fraco ou queima.
- Exercícios de escolha, número, código com lacunas, ordenar passos e um **caso novo** no fim de cada lição; dicas em degraus.
- XP, níveis, sequência de dias, meta semanal, 10 conquistas, **revisão espaçada**, caderno de campo e o teste **"Já sei um pouco"** para pular mundos.
- **Certificado** com código de validação e QR (conta Code Fauna), sons desligáveis, reduzir movimento, texto maior.

## Como funciona o código

Site estático, sem build: HTML, CSS e módulos JavaScript (`js/jogo/`).

| Parte | Onde |
| --- | --- |
| Conteúdo das lições (PT e EN) | `ferramentas/conteudo/ato1.py` a `ato4.py` → `python3 ferramentas/gerar_conteudo.py` escreve `conteudo/` |
| Páginas de aula, texto para buscadores e sitemap | `python3 ferramentas/gerar_paginas.py` escreve `aulas/` e partes do `index.html` |
| Simulador de circuitos | `js/jogo/sim.js` (testado em `testes/sim.mjs`) |
| Figuras de papel recortado (circuitos, placas, gráficos) | `js/jogo/arte.js` |
| Telas, lição, mapa e progresso | `js/jogo/telas.js`, `licao.js`, `estado.js` |
| Conta, métricas e certificado | `js/jogo/conta.js`, `metricas.js`, `certificado.js`; banco em `supabase/esquema.sql` |
| Ementa | `ementa/` (gerada por `python3 ementa/scripts/gerar.py`) |

Não edite `conteudo/*.json`, `aulas/` nem os trechos marcados do `index.html` à mão: rode os geradores. O gerador de conteúdo confere cada texto nos dois idiomas, as dicas, e roda cada laboratório no simulador para garantir que só uma peça é a certa.

## Testar

```sh
python3 -m http.server 8765
npm i --no-save playwright axe-core
node testes/sim.mjs
node testes/conta.mjs http://localhost:8765/
node testes/jogo.mjs http://localhost:8765/            # joga as 36 lições
node testes/acessibilidade.mjs http://localhost:8765/  # axe WCAG 2.2 AA, computador, celular e 320 px
```

O CI (`.github/workflows/testes.yml`, job `conteudo`) roda tudo isso em cada pull request. Detalhes de acessibilidade em [ACESSIBILIDADE.md](ACESSIBILIDADE.md) e a revisão das telas em [AUDITORIA-UIUX.md](AUDITORIA-UIUX.md).

## Segurança e privacidade

Só baixa tensão: o curso nunca pede para ligar nada na tomada. O jogo guarda o progresso no navegador; com conta, sincroniza no Supabase da Code Fauna. Veja [SECURITY.md](SECURITY.md), a [privacidade](https://yucavalcante.com/code-fauna/privacidade/) e os [termos](https://yucavalcante.com/code-fauna/termos/).

## Licenças

Código sob AGPL-3.0 (`LICENSE`); conteúdo educacional e arte sob CC BY-NC-SA 4.0 (`LICENSE-CONTEUDO`). Fontes Nunito e Source Code Pro sob a SIL Open Font License (`fontes/`). Nome e logo seguem a política de marca da Code Fauna.
