# Acessibilidade · Firefly.ino

Meta: WCAG 2.2 nível AA em todas as telas do jogo, nas páginas de aula, na ementa e na 404.

## Teste automático (roda no CI em todo pull request)

`testes/acessibilidade.mjs` usa o axe-core com as regras WCAG 2.0, 2.1 e 2.2 A/AA e as boas práticas, em três tamanhos: computador (1280 × 900), iPhone 13 emulado e tela de 320 px. Telas auditadas:

- início na primeira visita e com progresso (mapa com mundos acesos, atual e fechados), página do mundo, início em inglês;
- lição: ideia, dica aberta, escolha, retorno de erro, acerto, laboratório com a peça encaixada no circuito, número, código com lacunas, ordenar e fim de lição;
- revisão espaçada, "Já sei um pouco" (pergunta e retorno), caderno de campo, certificado travado e liberado, ajustes;
- ementa, aulas (índice e páginas de mundo) e 404.

Além do axe, o teste falha se houver rolagem horizontal, alvo de toque menor que 24 px (fora de links no meio do texto, exceção da WCAG 2.5.8), mais ou menos de um `h1` visível por tela, elemento sem foco visível (contorno de 2 px ou mais) ao navegar com Tab, ou qualquer animação rodando com "reduzir movimento".

`testes/jogo.mjs` joga as 36 lições do começo ao fim e falha com qualquer erro de JavaScript ou de Content Security Policy.

## Decisões de projeto

- Cada passo da lição abre numa tela focada, com o título do passo como `h1` recebendo o foco; barra de progresso com `role="progressbar"`; botão principal fixo embaixo, respeitando a área segura do celular.
- Opções são grupos de rádio (`role="radiogroup"`) com setas do teclado; o estado escolhido, certo e errado aparece em cor, borda e símbolo (✓ ✗), nunca só em cor.
- Ordenar usa botões de subir e descer (sem arrastar), com anúncio da nova posição.
- Lacunas de código são `select` com rótulo próprio; o campo de número aceita vírgula ou ponto.
- Retornos usam `role="status"` (acerto) e `role="alert"` (erro); anúncios gerais vão para uma região `aria-live`.
- Toda figura de circuito tem texto alternativo gerado a partir do próprio circuito (peças, valores e se o LED acende); decorações ficam escondidas dos leitores de tela.
- O mapa é uma lista ordenada de links; mundos fechados dizem por que estão fechados.
- Ajustes: texto maior, animações (segue "reduzir movimento" do sistema), sons e métricas.
- Idioma da página (`lang`) troca junto com PT/EN.

## Limites

## Nível avançado

`testes/avesso-tela.mjs` audita o lugar das tocas, a lição, as etapas de circuito, código, contas e decisão (abertas e com resultado) e o fechamento, nos mesmos três tamanhos. Na placa de trilhas, cada perna é um grupo de opções: Tab chega à perna e as setas trocam a trilha. No editor, Tab sai do campo e Enter mantém o recuo. O analisador de pinos tem um cursor (controle deslizante) cujo valor é lido em texto, e o diário da placa repete em palavras o que aconteceu.

Testes automáticos não substituem testes com leitores de tela (NVDA, VoiceOver, TalkBack) e com pessoas. Contribuições com esses testes são bem-vindas.
