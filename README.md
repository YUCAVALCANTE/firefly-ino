# Firefly.ino

**Code the physical world.**

A floresta de Lúmen está ficando no escuro: os sensores pararam e as luzes apagaram. Com a vagalume Firefly, você acende o primeiro LED, religa circuito por circuito e chega a dispositivos conectados que cuidam da floresta sozinhos.

Site da ementa: https://yucavalcante.com/firefly-ino/

O jogo ainda está em desenho. Este repositório guarda, por enquanto, o site com a ementa do curso (18 mundos, em português e inglês), montado a partir do [GDD do Firefly.ino](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/firefly-ino.md) no repositório da [Code Fauna](https://yucavalcante.com/code-fauna/).

## Como mexer no site

- Textos (PT e EN), mundos, atos e personagens: `conteudo/site.json`.
- Arte (mascote, fundo, personagens): `conteudo/arte/*.svg`; ícones dos mundos: `conteudo/icones.json`.
- Cores, fontes e animações do jogo: `css/tema.css`. Estrutura comum: `css/estilo.css`.
- Depois de mudar o conteúdo: `python3 scripts/gerar.py` (escreve o `index.html`; não edite o HTML à mão).
- Acessibilidade: `python3 -m http.server 8000` e `node testes/acessibilidade.mjs` (precisa de `playwright` e `axe-core`). O CI roda as duas conferências em todo PR.

## Licenças

Código sob AGPL-3.0 (`LICENSE`); conteúdo educacional e arte sob CC BY-NC-SA 4.0 (`LICENSE-CONTEUDO`). Nome e logo seguem a política de marca da Code Fauna.
