# Como contribuir

1. Abra uma issue contando o que quer mudar (erro de conteúdo, tradução, acessibilidade, ideia de exercício).
2. Faça um fork, crie uma branch com nome descritivo e mande um pull request para a `main`.
3. Textos das lições ficam em `ferramentas/conteudo/ato1.py` a `ato4.py`: edite lá e rode `python3 ferramentas/gerar_conteudo.py` e `python3 ferramentas/gerar_paginas.py`.
4. Rode os testes do README com a página servida localmente. O check `conteudo` do CI precisa passar.

Regras de conteúdo: todo texto em português e inglês; eletrônica correta acima de efeito visual (todo fio termina numa ilha de solda, LED com anodo e catodo, pilhas em série com + e −); só baixa tensão, nunca a tomada; cada laboratório com exatamente uma peça certa, conferida pelo simulador; pelo menos duas dicas por exercício; cor nunca como único sinal; linguagem simples. O currículo segue o GDD do Firefly.ino no hub da Code Fauna: mudanças de currículo começam lá.

Ao contribuir, você concorda em licenciar o código sob AGPL-3.0 e o conteúdo sob CC BY-NC-SA 4.0.
