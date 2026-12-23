# Auditoria de UI/UX do Firefly.ino

Este documento registra como o jogo montado foi revisado antes de ir ao ar: o que um olhar crítico de fora apontou, o que mudou por causa disso e como conferir de novo. A parte de acessibilidade (WCAG 2.2 AA, axe, teclado, 320 px) está em [ACESSIBILIDADE.md](ACESSIBILIDADE.md).

## Como foi feita

- **Capturas de todas as telas** em três larguras: computador (1280 px), celular (iPhone 13) e 320 px. Elas são geradas pelo próprio `testes/acessibilidade.mjs` com a variável `PRINTS=<pasta>`.
- **Crítico de fora.** Uma pessoa revisora que não participou do desenho olhou só as capturas, sem explicação, e respondeu três coisas: se está feio ou estranho, se a eletrônica desenhada está certa e o que impede publicar.
- **Cinco rodadas.** Cada rodada terminou com "aprovado com correções". As correções obrigatórias foram feitas e conferidas em captura antes da rodada seguinte.
- **Critério de arte:** diorama de papel recortado numa caixa de papelão, chão de placa de circuito e mata atlântica à noite. Toda peça desenhada precisa fazer sentido elétrico: fio termina em ilha, o LED mostra o anodo (+), as pilhas ficam em série com + e −, e não há circuito sem fonte nem peça flutuando.

## O que mudou por causa da revisão

| Rodada | Problema apontado | Correção |
|---|---|---|
| 1 | A palavra "null" aparecia em passos sem figura | Esses passos ganharam o palco do ato com a Firefly |
| 1 | O retorno da resposta ficava escondido atrás do botão fixo | Rolagem até o retorno e margem inferior no conteúdo |
| 1 | No celular, os nomes dos mundos do mapa ficavam cortados | Etiquetas menores, com o número sempre visível |
| 1 | Pilha e engrenagem soltas no ar no mapa | Mapa redesenhado sem peças flutuando |
| 1 | LEDs pareciam cogumelos | Os LEDs passaram a ser de 5 mm, com aba, perna dobrada no anodo e "+" |
| 1 | Laboratório só com texto | Cada peça mostra o próprio ícone desenhado (resistor com faixas, chave, botão, LED) |
| 1 | Seletor com seta dupla e barra de progresso vazia | Ajustados |
| 1 | Conquistas em grade de cartões | Viraram uma placa de circuito com etiquetas |
| 2 | Cena de três LEDs sem bateria nem resistor | Os três LEDs ficaram em série numa bateria de 9 V com resistor (9 − 6,3 = 2,7 V; 2,7 V ÷ 180 Ω ≈ 15 mA) |
| 2 | Status "Fechada" no mapa | Agora é "Fechado" |
| 2 | Mundo 17 saía da moldura no celular | A etiqueta muda de lado conforme o espaço |
| 2 | Título da aula com dois-pontos duplos e sem menu | Título "Mundo NN · Nome" e menu Jogar/Aulas/Ementa |
| 3 | O brilho da vaga-lume era cortado num retângulo | A área de desenho do SVG foi ampliada para caber o halo |
| 3 | Arduino com a barra de alimentação misturada à analógica, fio sobre o número do pino e sem GND ao lado do 13 | A placa foi redesenhada: barras separadas, GND junto ao 13 e fios que passam por cima da placa |
| 3 | Botão "Dica (2 de 2)" confuso e dica oferecida depois do acerto | Agora mostra "Preciso de uma dica" e depois "Mais uma dica (falta N)". O botão some após o acerto |
| 3 | Seletores cinza do navegador sobre o papel | Os seletores viraram etiquetas creme com seta de cobre |
| 3 | LEDs do certificado sem pernas | Cada LED ganhou duas pernas, com a do anodo mais longa |
| 3 | A ementa usava outra mascote e outra marca | A ementa passou a usar a arte do jogo (vaga-lume, Zeca e Vó Dita) e o ícone do jogo |
| 4 | Rótulos sobrepostos no mapa da ementa | Mapa em zigue-zague por ato, e o Mundo 13 passou para o Ato III, como no jogo |
| 4 | Circuito ilegível em 320 px | Até 440 px o circuito aparece ampliado numa moldura que desliza de lado (também pelo teclado), e a faixa do céu é recortada |
| 5 | Dica aberta e opções do laboratório escondidas atrás do "Verificar" | A dica rola para a área visível; o recorte do circuito deixa as opções à vista |

## Viés nas respostas

Uma conferência das perguntas de múltipla escolha mostrou que a resposta certa estava na primeira posição em 158 de 165 perguntas e era a opção mais longa em 103. Dava para acertar sem ler. Duas mudanças corrigem isso:

- **Posição.** O gerador (`ferramentas/gerar_conteudo.py`) gira as opções de cada pergunta, inclusive as do laboratório e das lacunas, para que a certa caia em cada posição com a mesma frequência. Hoje a distribuição é 56, 55 e 54.
- **Tamanho.** As opções erradas foram reescritas para ficarem plausíveis e do mesmo tamanho, e algumas certas foram encurtadas, com a explicação indo para o retorno. Hoje a certa é claramente a mais longa em 44 de 165 perguntas, perto do acaso.

O `gerar_conteudo.py --conferir`, que roda no CI, falha se a certa cair em mais de 45% das vezes na mesma posição ou se for a mais longa em mais de 40% das perguntas.

## Como ficou

| Computador | Celular | 320 px |
|---|---|---|
| ![Início com a cena viva da Firefly](docs/auditoria/computador-inicio-primeira-visita.jpg) | ![Laboratório no celular](docs/auditoria/celular-licao-peca.jpg) | ![Laboratório em 320 px com o circuito ampliado](docs/auditoria/320px-licao-peca.jpg) |
| ![Laboratório: a peça entra no circuito simulado](docs/auditoria/computador-licao-peca.jpg) | ![Certificado travado com um LED por mundo](docs/auditoria/celular-certificado-travado.jpg) | |
| ![Lacunas com o Arduino](docs/auditoria/computador-licao-lacunas.jpg) | | |
| ![Fim de lição: três LEDs em série numa bateria de 9 V](docs/auditoria/computador-fim-de-licao.jpg) | | |
| ![Ementa com a arte do jogo](docs/auditoria/computador-ementa.jpg) | | |

## Pontos para uma próxima versão

Estes itens foram sugeridos pelo crítico mas não bloqueiam a publicação:

- variar o fundo por mundo, além dos quatro palcos por ato;
- animar o circuito depois do acerto (a chave fechar e o LED acender) em mais exercícios;
- trazer a moldura de papelão e o papel rasgado para a ementa;
- alinhar a altura das descrições das conquistas no computador.

## Como conferir de novo

```bash
python3 -m http.server 8765            # na raiz do repositório
mkdir -p /tmp/capturas
PRINTS=/tmp/capturas node testes/acessibilidade.mjs http://localhost:8765/
node testes/jogo.mjs http://localhost:8765/   # joga as 36 lições do começo ao fim
```
