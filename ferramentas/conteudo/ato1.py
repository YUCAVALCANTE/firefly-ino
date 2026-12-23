"""Ato I · Descoberta (clareira): mundos 01 Faísca, 02 Circuito, 03 Primeira Luz."""
from base import *

R = lambda r: {"p": "resistor", "r": r}
LED = lambda cor="vermelho", **k: {"p": "led", "cor": cor, **k}
VAGA = {"p": "vaga"}

# ---------------- Mundo 01 · Faísca ----------------
m01l1 = licao("01-1", ("Pressão, fluxo e freio", "Pressure, flow and brake"),
  ("Tensão, corrente, resistência e o circuito fechado.", "Voltage, current, resistance and the closed circuit."),
  [
    ideia(("A luz precisa de um caminho", "Light needs a path"), [
      ("A mata apagou. Para um LED acender, a eletricidade precisa sair da pilha, passar por ele e **voltar para a pilha**. Esse caminho completo se chama **circuito fechado**.",
       "The forest went dark. For an LED to light, electricity has to leave the battery, pass through it and **return to the battery**. That complete path is a **closed circuit**."),
      ("Veja os dois circuitos: são iguais, menos a **chave**. Com a chave fechada, o caminho existe e o LED acende. Com a chave aberta, o caminho se rompe e nada passa.",
       "Look at both circuits: they are the same except for the **switch**. With the switch closed, the path exists and the LED lights. With it open, the path breaks and nothing flows."),
    ], fig={"tipo": "circuito", "pilhas": 2, "pecas": [{"p": "chave"}, R(68), LED()]}),
    ideia(("Três palavras para o resto da jornada", "Three words for the rest of the journey"), [
      ("Pense num riacho descendo a encosta. A **tensão** (volts, V) é o desnível: o empurrão. A **corrente** (ampères, A) é quanta água passa por segundo. A **resistência** (ohms, Ω) é um estreitamento que freia o fluxo.",
       "Think of a stream running downhill. **Voltage** (volts, V) is the drop: the push. **Current** (amperes, A) is how much water passes per second. **Resistance** (ohms, Ω) is a narrowing that slows the flow."),
      ("Uma pilha AA dá **1,5 V**. Duas pilhas em série, com o + de uma encostado no − da outra, somam: **3 V**. Num LED, a corrente costuma ser pequena, medida em **miliampères** (mA): 1 A = 1000 mA.",
       "An AA cell gives **1.5 V**. Two cells in series, with the + of one against the − of the other, add up: **3 V**. In an LED the current is usually small, measured in **milliamps** (mA): 1 A = 1000 mA."),
    ], quem="zeca", fig={"tipo": "circuito", "pilhas": 2, "pecas": [R(100), LED("verde")], "medidor": {"tipo": "corrente"}}),
    escolha(("Por que este LED está apagado?", "Why is this LED off?"), [
      op(("A chave está aberta: o caminho não fecha.", "The switch is open: the path is not closed.")),
      op(("As pilhas estão fracas e não empurram a corrente.", "The cells are too weak to push the current."), ("Duas pilhas dão 3 V, o bastante para um LED vermelho. Olhe a chave.", "Two cells give 3 V, enough for a red LED. Look at the switch.")),
      op(("O resistor está segurando toda a corrente.", "The resistor is holding back all the current."), ("O resistor só freia a corrente; ele não impede o LED de acender. Siga o caminho da corrente.", "The resistor only slows the current; it does not stop the LED from lighting. Follow the current's path.")),
    ], 0, ("Com a alavanca levantada, a chave interrompe o caminho: sem circuito fechado, não há corrente.", "With the lever up, the switch breaks the path: no closed circuit, no current."),
      [("Siga a trilha de cobre a partir do + da pilha. Ela chega de volta ao −?", "Follow the copper trace from the battery's +. Does it get back to −?"),
       ("Uma das peças tem uma alavanca. Ela está encostada nos dois contatos?", "One part has a lever. Is it touching both contacts?")],
      fig={"tipo": "circuito", "pilhas": 2, "pecas": [{"p": "chave", "aberta": True}, R(68), LED()]}),
    peca(("Qual peça fecha o circuito e acende o LED?", "Which part closes the circuit and lights the LED?"),
      {"tipo": "circuito", "pilhas": 2, "pecas": [VAGA, R(68), LED()]},
      [({"p": "chave", "aberta": True}, ("A chave aberta deixa o caminho rompido.", "An open switch leaves the path broken."), ("Chave aberta", "Open switch")),
       ({"p": "chave"}, None, ("Chave fechada", "Closed switch")),
       ({"p": "botao"}, ("Um botão solto não encosta os contatos: só fecha enquanto alguém aperta.", "A released button doesn't join its contacts: it only closes while someone presses it."), ("Botão solto", "Released button"))],
      ("A chave fechada completa o caminho: a corrente sai do +, passa pelo resistor e pelo LED e volta ao −.", "The closed switch completes the path: current leaves +, goes through the resistor and the LED and returns to −."),
      [("O que falta é um pedaço de caminho que deixe a corrente passar o tempo todo.", "What's missing is a piece of path that lets current through all the time."),
       ("Das três, só uma fica com os dois contatos encostados sem ninguém mexer.", "Of the three, only one keeps both contacts joined without anyone touching it.")]),
    numero(("Quantos volts dão três pilhas AA em série?", "How many volts do three AA cells in series give?"), 4.5,
      ("Em série as tensões somam: 1,5 + 1,5 + 1,5 = 4,5 V.", "In series the voltages add: 1.5 + 1.5 + 1.5 = 4.5 V."),
      [("Cada pilha AA dá 1,5 V.", "Each AA cell gives 1.5 V."), ("Em série, some a tensão de cada uma.", "In series, add each cell's voltage.")],
      unidade="V", tolerancia=0.01, erros=[(1.5, 0, ("Isso é uma pilha só. Em série, as tensões somam.", "That's a single cell. In series, voltages add."))]),
    escolha(("Num LED, a corrente costuma ser de 10 a 20 mA. Quanto é 20 mA em ampères?", "In an LED, current is usually 10 to 20 mA. How much is 20 mA in amperes?"), [
      op(("0,02 A", "0.02 A"), mono=True), op(("0,2 A", "0.2 A"), ("0,2 A seriam 200 mA, dez vezes mais.", "0.2 A would be 200 mA, ten times more."), mono=True), op(("20 A", "20 A"), ("20 A é a corrente de um chuveiro elétrico, não de um LED.", "20 A is the current of an electric shower, not an LED."), mono=True)],
      0, ("1 A = 1000 mA, então 20 mA = 20 ÷ 1000 = 0,02 A.", "1 A = 1000 mA, so 20 mA = 20 ÷ 1000 = 0.02 A."),
      [("Mili quer dizer milésimo.", "Milli means thousandth."), ("Divida 20 por 1000.", "Divide 20 by 1000.")]),
  ],
  escolha(("Uma lanterna de duas pilhas não acende. As pilhas são novas. O que você confere primeiro?", "A two-cell flashlight won't light. The batteries are new. What do you check first?"), [
    op(("Se uma pilha está ao contrário, com + encostado em +.", "Whether a cell is reversed, with + against +.")),
    op(("Se a lâmpada é da cor certa para essas pilhas.", "Whether the bulb is the right colour for those cells."), ("A cor não fecha nem abre o caminho.", "Colour doesn't open or close the path.")),
    op(("Se a lanterna ficou fria demais e perdeu a carga.", "Whether the flashlight got too cold and lost charge."), ("Frio não impede a corrente de passar num circuito tão simples.", "Cold doesn't stop current in such a simple circuit."))],
    0, ("Com uma pilha invertida, as tensões se cancelam: 1,5 − 1,5 = 0 V. É o mesmo raciocínio do circuito: caminho e empurrão no sentido certo.", "With one cell reversed, the voltages cancel: 1.5 − 1.5 = 0 V. Same reasoning as the circuit: a path and a push in the right direction."),
    [("Pilhas em série somam quando o + de uma encosta no − da outra.", "Cells in series add when the + of one touches the − of the other."), ("E se uma estiver virada?", "And if one is flipped?")]),
  [(("Tensão (V)", "Voltage (V)"), ("O empurrão que faz a corrente andar; o desnível do riacho.", "The push that makes current flow; the drop of the stream.")),
   (("Corrente (A, mA)", "Current (A, mA)"), ("Quanta carga passa por segundo; 1 A = 1000 mA.", "How much charge passes per second; 1 A = 1000 mA.")),
   (("Resistência (Ω)", "Resistance (Ω)"), ("O quanto uma peça freia a corrente.", "How much a part slows the current.")),
   (("Circuito fechado", "Closed circuit"), ("Caminho completo do + ao −, passando pelas peças.", "Complete path from + to −, through the parts."))],
  ("Sem caminho fechado do + ao −, não há corrente. Pilhas em série somam as tensões.", "Without a closed path from + to −, there is no current. Cells in series add their voltages."),
  [rev(("Duas pilhas AA em série dão:", "Two AA cells in series give:"), [("1,5 V", "1.5 V"), ("3 V", "3 V"), ("6 V", "6 V")], 1, ("Em série as tensões somam: 1,5 + 1,5 = 3 V.", "In series the voltages add: 1.5 + 1.5 = 3 V.")),
   rev(("Com a chave aberta, a corrente no LED é:", "With the switch open, the LED current is:"), [("zero", "zero"), ("a máxima", "the maximum"), ("a metade", "half")], 0, ("Chave aberta rompe o caminho: não passa corrente.", "An open switch breaks the path: no current flows."))])

m01l2 = licao("01-2", ("A lei de Ohm e o resistor do LED", "Ohm's law and the LED resistor"),
  ("V = R × I na prática: o resistor certo para o LED não queimar.", "V = R × I in practice: the right resistor so the LED doesn't burn."),
  [
    ideia(("V = R × I", "V = R × I"), [
      ("A **lei de Ohm** liga as três palavras: **tensão = resistência × corrente**. Mantendo a tensão, mais resistência quer dizer menos corrente.",
       "**Ohm's law** links the three words: **voltage = resistance × current**. With the same voltage, more resistance means less current."),
      ("Exemplo: 3 V sobre um resistor de 150 Ω dão I = V ÷ R = 3 ÷ 150 = 0,02 A, ou seja, **20 mA**.",
       "Example: 3 V across a 150 Ω resistor give I = V ÷ R = 3 ÷ 150 = 0.02 A, that is, **20 mA**."),
    ], fig={"tipo": "circuito", "pilhas": 2, "pecas": [R(150), {"p": "buzzer"}], "medidor": {"tipo": "corrente", "valor": "20", "unidade": "mA"}}, quem="dita"),
    ideia(("O LED gasta uma parte da tensão", "The LED uses up part of the voltage"), [
      ("O LED tem **polaridade**: a perna comprida (dobrada) é o **anodo (+)**; o lado chato do corpo marca o **catodo (−)**. Ao contrário, ele não acende.",
       "An LED has **polarity**: the long (bent) leg is the **anode (+)**; the flat side of the body marks the **cathode (−)**. Reversed, it won't light."),
      ("Aceso, um LED vermelho segura cerca de **2 V** para ele. O resto da tensão fica no resistor, que limita a corrente. Sem resistor, a corrente dispara e o LED **queima**.",
       "When lit, a red LED takes about **2 V** for itself. The rest of the voltage sits on the resistor, which limits the current. Without a resistor, current shoots up and the LED **burns out**."),
      ("Para 3 V e um LED vermelho a 20 mA: R = (3 − 2) ÷ 0,02 = **50 Ω**. Como resistor vem em valores comerciais, escolhemos o próximo acima: **68 Ω**.",
       "For 3 V and a red LED at 20 mA: R = (3 − 2) ÷ 0.02 = **50 Ω**. Resistors come in standard values, so we pick the next one up: **68 Ω**."),
    ], fig={"tipo": "circuito", "pilhas": 2, "pecas": [LED()], "mostrarQueima": True}),
    peca(("Qual resistor deixa o LED aceso sem queimar?", "Which resistor keeps the LED lit without burning it?"),
      {"tipo": "circuito", "pilhas": 2, "pecas": [VAGA, LED()]},
      [(R(10), ("10 Ω deixa passar 100 mA: o LED queima.", "10 Ω lets 100 mA through: the LED burns out.")), R(68), (R(100000), ("100 kΩ deixa passar só 0,01 mA: o LED nem acende.", "100 kΩ lets only 0.01 mA through: the LED doesn't even light."))],
      ("Com 68 Ω passam (3 − 2) ÷ 68 ≈ 14,7 mA: aceso e seguro.", "With 68 Ω, (3 − 2) ÷ 68 ≈ 14.7 mA flows: lit and safe."),
      [("O LED usa 2 V; sobra 1 V para o resistor.", "The LED uses 2 V; 1 V is left for the resistor."), ("Teste cada um: I = 1 V ÷ R. O LED aguenta até uns 20 mA.", "Try each one: I = 1 V ÷ R. The LED handles up to about 20 mA.")],
      contexto=("Duas pilhas dão 3 V. O LED vermelho usa 2 V e aguenta no máximo 20 mA.", "Two cells give 3 V. The red LED uses 2 V and handles at most 20 mA.")),
    numero(("Com 5 V, LED vermelho (2 V) e corrente de 15 mA, qual resistor a conta pede?", "With 5 V, a red LED (2 V) and 15 mA current, what resistor does the maths call for?"), 200,
      ("R = (5 − 2) ÷ 0,015 = 3 ÷ 0,015 = 200 Ω. Na prática, usamos 220 Ω, o valor comercial logo acima.", "R = (5 − 2) ÷ 0.015 = 3 ÷ 0.015 = 200 Ω. In practice we use 220 Ω, the next standard value up."),
      [("Primeiro desconte a tensão do LED: 5 − 2.", "First subtract the LED voltage: 5 − 2."), ("Depois divida pela corrente em ampères: 15 mA = 0,015 A.", "Then divide by the current in amperes: 15 mA = 0.015 A.")],
      unidade="Ω", tolerancia=1, erros=[(333, 1, ("Você usou os 5 V inteiros. O LED fica com 2 V: sobram 3 V para o resistor.", "You used the full 5 V. The LED keeps 2 V: 3 V is left for the resistor.")), (0.2, 0.01, ("Corrente em mA vira A antes da conta: 15 mA = 0,015 A.", "Convert mA to A before dividing: 15 mA = 0.015 A."))]),
    escolha(("Você dobra a resistência e mantém as pilhas. O que acontece com a corrente?", "You double the resistance and keep the batteries. What happens to the current?"), [
      op(("Cai pela metade.", "It halves.")), op(("Dobra.", "It doubles."), ("Mais resistência freia mais: a corrente diminui.", "More resistance slows more: current goes down.")), op(("Fica igual.", "It stays the same."), ("Pela lei de Ohm, com a mesma tensão, I = V ÷ R muda quando R muda.", "By Ohm's law, with the same voltage, I = V ÷ R changes when R changes."))],
      0, ("I = V ÷ R: com o dobro de R, a mesma tensão empurra metade da corrente.", "I = V ÷ R: with twice R, the same voltage pushes half the current."),
      [("Escreva I = V ÷ R.", "Write I = V ÷ R."), ("V fica igual e R vira 2R.", "V stays the same and R becomes 2R.")]),
  ],
  peca(("Agora com 4 pilhas (6 V) e um LED azul, que usa 3 V. Qual resistor?", "Now with 4 cells (6 V) and a blue LED that uses 3 V. Which resistor?"),
    {"tipo": "circuito", "pilhas": 4, "pecas": [VAGA, LED("azul")]},
    [(R(47), ("Com 47 Ω passam 64 mA: o LED queima.", "With 47 Ω, 64 mA flows: the LED burns out.")), R(220), (R(47000), ("Com 47 kΩ passam 0,06 mA: brilho quase nenhum.", "With 47 kΩ, 0.06 mA flows: almost no glow."))],
    ("(6 − 3) ÷ 220 ≈ 13,6 mA: aceso e seguro.", "(6 − 3) ÷ 220 ≈ 13.6 mA: lit and safe."),
    [("Sobram 6 − 3 = 3 V para o resistor.", "There are 6 − 3 = 3 V left for the resistor."), ("Para uns 15 mA: 3 ÷ 0,015 = 200 Ω. Qual opção fica perto e acima?", "For about 15 mA: 3 ÷ 0.015 = 200 Ω. Which option is close and above?")]),
  [(("Lei de Ohm", "Ohm's law"), ("V = R × I; também I = V ÷ R e R = V ÷ I.", "V = R × I; also I = V ÷ R and R = V ÷ I.")),
   (("Anodo e catodo", "Anode and cathode"), ("Perna + (comprida, dobrada) e perna − (lado chato) do LED.", "The LED's + leg (long, bent) and − leg (flat side).")),
   (("Resistor limitador", "Current-limiting resistor"), ("Resistor em série que segura a corrente do LED.", "Series resistor that holds the LED's current down."))],
  ("Resistor do LED: R = (tensão da fonte − tensão do LED) ÷ corrente. Arredonde para o valor comercial acima.", "LED resistor: R = (supply voltage − LED voltage) ÷ current. Round up to the next standard value."),
  [rev(("Sem resistor, ligado direto às pilhas, o LED:", "With no resistor, wired straight to the batteries, the LED:"), [("acende mais bonito", "glows nicer"), ("queima", "burns out"), ("não acende", "doesn't light")], 1, ("Sem nada limitando, a corrente dispara e queima o LED.", "With nothing limiting it, current shoots up and burns the LED.")),
   rev(("3 V sobre 150 Ω dão:", "3 V across 150 Ω give:"), [("20 mA", "20 mA"), ("450 mA", "450 mA"), ("2 mA", "2 mA")], 0, ("I = 3 ÷ 150 = 0,02 A = 20 mA.", "I = 3 ÷ 150 = 0.02 A = 20 mA."))])

M01 = mundo(1, ("Faísca", "Spark"), ("Tensão, corrente e resistência: o que faz um LED acender e o que o faz queimar.", "Voltage, current and resistance: what makes an LED light and what burns it out."), [m01l1, m01l2], "faisca")

# ---------------- Mundo 02 · Circuito ----------------
PB = lambda **k: {"tipo": "protoboard", **k}
m02l1 = licao("02-1", ("A protoboard por dentro", "Inside the breadboard"),
  ("Montar sem solda: o que está ligado com o quê.", "Building without solder: what connects to what."),
  [
    ideia(("Furos que conversam em grupos", "Holes that talk in groups"), [
      ("A **protoboard** deixa montar circuitos sem solda. Por dentro, cada **coluna de 5 furos** (a até e) é uma tira de metal: tudo espetado nela fica ligado. A metade de baixo (f até j) tem as próprias tiras.",
       "A **breadboard** lets you build circuits without solder. Inside, each **column of 5 holes** (a to e) is a metal strip: everything plugged into it is connected. The bottom half (f to j) has its own strips."),
      ("As faixas de cima, vermelha e azul, são os **trilhos de alimentação**: correm na horizontal e levam + e − para a placa toda.",
       "The red and blue lines at the top are the **power rails**: they run horizontally and carry + and − across the whole board."),
    ], fig=PB(tiras=[[4, 0], [8, 0]], pecas=[{"p": "resistor", "de": [4, 1], "ate": [8, 1]}, {"p": "led", "de": [8, 2], "ate": [9, 2], "aceso": True}])),
    ideia(("Esquema: o mapa do circuito", "Schematic: the circuit's map"), [
      ("Um **esquema** desenha o circuito com símbolos, sem se preocupar com a posição real das peças. A pilha são traços de tamanhos diferentes (o maior é o +), o resistor é um zigue-zague e o LED é um triângulo com uma barra e duas setinhas de luz.",
       "A **schematic** draws the circuit with symbols, without caring about where the parts really sit. The battery is lines of different lengths (the longer one is +), the resistor is a zigzag and the LED is a triangle with a bar and two little light arrows."),
      ("A ponta do triângulo aponta para o **catodo**: é o sentido em que a corrente passa.", "The triangle points to the **cathode**: the direction current flows through it."),
    ], fig={"tipo": "esquema", "modelo": "serie", "aceso": True}, quem="dita"),
    escolha(("O LED foi espetado com as duas pernas na mesma coluna. Por que ele não acende?", "The LED was plugged with both legs in the same column. Why doesn't it light?"), [
      op(("As duas pernas ficam ligadas entre si e a corrente desvia.", "Both legs are joined, so the current goes around it.")),
      op(("A protoboard não conduz no meio, só nas bordas.", "The breadboard doesn't conduct in the middle, only at the edges."), ("A coluna conduz, sim. O problema é justamente que ela liga as duas pernas.", "The column does conduct. The problem is exactly that it joins both legs.")),
      op(("Falta apertar mais o LED até o fundo do furo.", "The LED needs pushing in to the bottom of the hole."), ("Mesmo bem apertado, ele continuaria em curto.", "Even pushed in firmly, it would still be shorted."))],
      0, ("Na mesma tira, anodo e catodo ficam no mesmo ponto: é um **curto** no LED. Cada perna vai numa coluna diferente.", "In the same strip, anode and cathode sit at the same point: that's a **short** across the LED. Each leg goes in a different column."),
      [("Lembre: os 5 furos de uma coluna estão ligados por dentro.", "Remember: the 5 holes in a column are connected inside."), ("Se as duas pernas estão no mesmo metal, existe diferença de tensão entre elas?", "If both legs are on the same metal, is there any voltage between them?")],
      fig=PB(tiras=[[6, 0]], marca=[[6, 1], [6, 3]], pecas=[{"p": "led", "de": [6, 1], "ate": [6, 3]}])),
    escolha(("O furo b5 está ligado por dentro a qual destes?", "Hole b5 is connected inside to which of these?"), [
      op(("e5", "e5"), mono=True), op(("b6", "b6"), ("b6 é a coluna vizinha: outra tira.", "b6 is the next column: a different strip."), mono=True), op(("g5", "g5"), ("g5 está na metade de baixo, depois do vão do meio.", "g5 is in the bottom half, past the middle gap."), mono=True)],
      0, ("a5, b5, c5, d5 e e5 formam uma tira. A metade de baixo (f a j) é separada pelo vão.", "a5, b5, c5, d5 and e5 form one strip. The bottom half (f to j) is separated by the gap."),
      [("As tiras correm na vertical, em cada metade.", "Strips run vertically, in each half."), ("Mesmo número, letras de a até e.", "Same number, letters a to e.")],
      fig=PB(tiras=[[4, 0]], marca=[[4, 1]])),
    ordenar(("Coloque em ordem a montagem do LED na protoboard.", "Put the LED build on the breadboard in order."), [
      ("Ligar o fio do + do suporte de pilhas ao trilho vermelho", "Wire the battery holder's + to the red rail"),
      ("Ligar o resistor do trilho vermelho a uma coluna livre", "Connect the resistor from the red rail to a free column"),
      ("Espetar o anodo do LED nessa coluna e o catodo na seguinte", "Plug the LED's anode in that column and the cathode in the next"),
      ("Ligar a coluna do catodo ao trilho azul (−)", "Connect the cathode's column to the blue rail (−)"),
      ("Só então ligar a alimentação e conferir", "Only then turn on the power and check")],
      ("Montar com a alimentação desligada e fechar o caminho por último evita curtos e LEDs queimados.", "Building with the power off and closing the path last avoids shorts and burned LEDs."),
      [("Comece pela fonte e siga o caminho da corrente.", "Start at the supply and follow the current's path."), ("Ligar a energia é sempre o último passo.", "Turning the power on is always the last step.")]),
  ],
  escolha(("Num esquema, você vê dois traços paralelos, um longo e um curto. O que é?", "In a schematic you see two parallel lines, one long and one short. What is it?"), [
    op(("Uma pilha: o traço longo é o +.", "A battery: the long line is +.")), op(("Um resistor visto de lado.", "A resistor seen side-on."), ("O resistor é o zigue-zague (ou um retângulo).", "The resistor is the zigzag (or a rectangle).")), op(("Um LED apagado, sem corrente.", "An unlit LED, with no current."), ("O LED é o triângulo com barra.", "The LED is the triangle with a bar."))],
    0, ("O símbolo de pilha tem um traço longo (+) e um curto (−). Vários pares seguidos indicam várias células em série.", "The cell symbol has a long line (+) and a short one (−). Several pairs in a row mean several cells in series."),
    [("Volte ao esquema da segunda explicação.", "Go back to the schematic in the second explanation."), ("Qual peça dá o empurrão do circuito?", "Which part gives the circuit its push?")]),
  [(("Protoboard", "Breadboard"), ("Placa de montagem sem solda, com tiras de 5 furos ligados.", "Solderless board with strips of 5 connected holes.")),
   (("Trilho de alimentação", "Power rail"), ("Linhas horizontais de + e − ao longo da protoboard.", "Horizontal + and − lines along the breadboard.")),
   (("Curto-circuito", "Short circuit"), ("Caminho sem resistência que desvia a corrente da peça.", "Resistance-free path that sends current around a part.")),
   (("Esquema", "Schematic"), ("Desenho do circuito com símbolos.", "Drawing of the circuit with symbols."))],
  ("Na protoboard, cada coluna de 5 furos é um ponto só. Cada perna de uma peça vai num ponto diferente.", "On a breadboard, each column of 5 holes is a single point. Each leg of a part goes in a different point."),
  [rev(("Duas pernas do LED na mesma coluna da protoboard fazem:", "Both LED legs in the same breadboard column cause:"), [("um curto no LED", "a short across the LED"), ("mais brilho", "more brightness"), ("nada de diferente", "nothing different")], 0, ("A tira liga as pernas e a corrente desvia do LED.", "The strip joins the legs and current bypasses the LED.")),
   rev(("No esquema, o traço longo da pilha é:", "In a schematic, the battery's long line is:"), [("o −", "−"), ("o +", "+"), ("o terra", "ground")], 1, ("Traço longo = +.", "Long line = +."))])

m02l2 = licao("02-2", ("Série e paralelo", "Series and parallel"),
  ("Como a corrente e a tensão se dividem quando há mais de um caminho.", "How current and voltage split when there's more than one path."),
  [
    ideia(("Em série: um caminho só", "In series: a single path"), [
      ("Em **série**, as peças ficam uma depois da outra. A **mesma corrente** passa por todas, e as resistências **somam**: 100 Ω + 220 Ω = 320 Ω.",
       "In **series**, parts sit one after another. The **same current** goes through all of them, and resistances **add up**: 100 Ω + 220 Ω = 320 Ω."),
      ("Se uma peça em série abre, o caminho inteiro para. É o pisca-pisca antigo que apagava todo quando uma lâmpada queimava.",
       "If one part in series opens, the whole path stops. That's the old string of lights that went fully dark when one bulb burned out."),
    ], fig={"tipo": "circuito", "pilhas": 4, "pecas": [R(100), R(220), LED("amarelo")]}),
    ideia(("Em paralelo: caminhos lado a lado", "In parallel: side-by-side paths"), [
      ("Em **paralelo**, cada ramo liga direto na fonte. Todos recebem a **mesma tensão**, e as correntes dos ramos **somam** na pilha.",
       "In **parallel**, each branch connects straight to the supply. All get the **same voltage**, and branch currents **add up** at the battery."),
      ("Cada LED em paralelo precisa do **próprio resistor**. Se um ramo abre, os outros continuam acesos.",
       "Each LED in parallel needs **its own resistor**. If one branch opens, the others stay lit."),
    ], fig={"tipo": "esquema", "modelo": "paralelo", "aceso": True}, quem="zeca"),
    numero(("Um resistor de 100 Ω em série com um de 220 Ω equivale a quantos ohms?", "A 100 Ω resistor in series with a 220 Ω one equals how many ohms?"), 320,
      ("Em série, as resistências somam: 100 + 220 = 320 Ω.", "In series, resistances add: 100 + 220 = 320 Ω."),
      [("A corrente passa pelos dois, um depois do outro.", "Current goes through both, one after the other."), ("Some os dois valores.", "Add the two values.")], unidade="Ω",
      erros=[(68.75, 1, ("Essa é a conta de paralelo. Aqui eles estão em série.", "That's the parallel formula. Here they are in series."))]),
    numero(("Dois LEDs em paralelo, cada ramo com 15 mA. Quanta corrente sai da pilha?", "Two LEDs in parallel, each branch at 15 mA. How much current leaves the battery?"), 30,
      ("Em paralelo, as correntes dos ramos somam na fonte: 15 + 15 = 30 mA.", "In parallel, branch currents add at the supply: 15 + 15 = 30 mA."),
      [("Cada ramo puxa a sua corrente da mesma pilha.", "Each branch draws its own current from the same battery."), ("Some as correntes.", "Add the currents.")], unidade="mA",
      fig={"tipo": "esquema", "modelo": "paralelo", "aceso": True}),
    escolha(("Num cordão de luzes, uma lâmpada queima e todas apagam. Como elas estão ligadas?", "In a string of lights, one bulb burns out and they all go dark. How are they wired?"), [
      op(("Em série.", "In series.")), op(("Em paralelo.", "In parallel."), ("Em paralelo, os outros ramos continuariam acesos.", "In parallel, the other branches would stay lit.")), op(("Não dá para saber.", "You can't tell."), ("Dá, sim: o comportamento entrega o tipo de ligação.", "You can: the behaviour gives the wiring away."))],
      0, ("Em série há um caminho só: uma lâmpada aberta interrompe todas.", "In series there's a single path: one open bulb breaks them all."),
      [("Pense em quantos caminhos a corrente tem.", "Think about how many paths current has."), ("Se um caminho único se rompe, o que sobra?", "If a single path breaks, what's left?")]),
    peca(("Com 6 V, um LED amarelo e um resistor de 100 Ω já na placa, qual segundo resistor em série deixa o LED aceso com segurança?", "With 6 V, a yellow LED and a 100 Ω resistor already on the board, which second series resistor keeps the LED safely lit?"),
      {"tipo": "circuito", "pilhas": 4, "pecas": [R(100), VAGA, LED("amarelo")]},
      [(R(10), ("Total 110 Ω: (6 − 2,1) ÷ 110 ≈ 35 mA, acima do que o LED aguenta.", "Total 110 Ω: (6 − 2.1) ÷ 110 ≈ 35 mA, more than the LED can take.")), R(150), (R(10000), ("Total 10,1 kΩ: só 0,4 mA, quase apagado.", "Total 10.1 kΩ: only 0.4 mA, nearly off."))],
      ("Total 250 Ω: (6 − 2,1) ÷ 250 ≈ 15,6 mA.", "Total 250 Ω: (6 − 2.1) ÷ 250 ≈ 15.6 mA."),
      [("Em série, some os dois resistores antes da conta.", "In series, add both resistors before the maths."), ("Sobram 6 − 2,1 = 3,9 V. Para uns 15 mA, o total fica perto de 260 Ω.", "That leaves 6 − 2.1 = 3.9 V. For about 15 mA, the total is near 260 Ω.")]),
  ],
  escolha(("Na sua casa, desligar a luz da sala não apaga a da cozinha. As tomadas e lâmpadas estão:", "At home, switching off the living-room light doesn't turn off the kitchen one. Outlets and lamps are:"), [
    op(("em paralelo, cada uma com a rede", "in parallel, each on the mains")), op(("em série, uma depois da outra", "in series, one after another"), ("Em série, apagar uma apagaria todas.", "In series, turning one off would turn them all off.")), op(("sem nenhuma ligação entre si", "with no connection between them"), ("Todas saem do mesmo quadro de energia.", "They all come from the same breaker panel."))],
    0, ("A instalação de casa é em paralelo: cada aparelho recebe a mesma tensão e funciona sozinho. Atenção: a rede da casa é perigosa; aqui só mexemos com pilhas e 5 V.", "Home wiring is parallel: each appliance gets the same voltage and works on its own. Careful: mains power is dangerous; here we only touch batteries and 5 V."),
    [("Uma lâmpada apagada interrompe as outras?", "Does one lamp off interrupt the others?"), ("Isso é série ou paralelo?", "Is that series or parallel?")]),
  [(("Série", "Series"), ("Peças uma depois da outra: mesma corrente, resistências somam.", "Parts one after another: same current, resistances add.")),
   (("Paralelo", "Parallel"), ("Ramos lado a lado: mesma tensão, correntes somam.", "Side-by-side branches: same voltage, currents add."))],
  ("Série: mesma corrente, resistências somam. Paralelo: mesma tensão, correntes somam; cada LED com o seu resistor.", "Series: same current, resistances add. Parallel: same voltage, currents add; each LED with its own resistor."),
  [rev(("Dois ramos em paralelo, com 10 mA e 20 mA, puxam da pilha:", "Two parallel branches, at 10 mA and 20 mA, draw from the battery:"), [("30 mA", "30 mA"), ("10 mA", "10 mA"), ("20 mA", "20 mA")], 0, ("Em paralelo, as correntes somam.", "In parallel, currents add.")),
   rev(("Em série, a corrente é:", "In series, the current is:"), [("a mesma em todas as peças", "the same in every part"), ("maior na primeira peça", "larger in the first part"), ("dividida entre as peças", "split between the parts")], 0, ("Num caminho único, a mesma corrente passa por tudo.", "On a single path, the same current goes through everything."))])

M02 = mundo(2, ("Circuito", "Circuit"), ("Protoboard, esquemas, série e paralelo: montar sem solda e ler o mapa do circuito.", "Breadboard, schematics, series and parallel: building without solder and reading the circuit's map."), [m02l1, m02l2], "circuito")

# ---------------- Mundo 03 · Primeira Luz ----------------
ARD = lambda estado=None, lig=None, placa=None: {"tipo": "arduino", "placa": placa, "ligacoes": lig or [{"pino": "13", "peca": "led", "r": 220}], "estado": estado or {}}
BLINK = "void setup() {\n  pinMode(13, OUTPUT);   // o pino 13 vai mandar energia\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH); // liga: 5 V no pino\n  delay(1000);            // espera 1000 ms\n  digitalWrite(13, LOW);  // desliga: 0 V\n  delay(1000);\n}"
m03l1 = licao("03-1", ("A placa e o sketch", "The board and the sketch"),
  ("Microcontrolador, pinos, setup() e loop().", "Microcontroller, pins, setup() and loop()."),
  [
    ideia(("Um computador pequenino que liga pinos", "A tiny computer that switches pins"), [
      ("O **Arduino Uno** é uma placa com um **microcontrolador** (o chip ATmega328P): um computador pequeno que lê e controla os **pinos**. Cada pino digital pode virar 5 V (**HIGH**) ou 0 V (**LOW**).",
       "The **Arduino Uno** is a board with a **microcontroller** (the ATmega328P chip): a small computer that reads and controls its **pins**. Each digital pin can become 5 V (**HIGH**) or 0 V (**LOW**)."),
      ("Você escreve o programa, chamado **sketch**, no computador e envia pela USB. A placa guarda o sketch e roda sozinha toda vez que liga. O pino 13 já tem um LED na própria placa, marcado **L**.",
       "You write the program, called a **sketch**, on the computer and upload it over USB. The board keeps the sketch and runs it on its own every time it powers up. Pin 13 already has an LED on the board itself, marked **L**."),
    ], fig=ARD({"13": 1})),
    ideia(("setup() uma vez, loop() para sempre", "setup() once, loop() forever"), [
      ("Todo sketch tem duas partes. **setup()** roda **uma vez**, quando a placa liga: é onde se diz o que cada pino faz. **loop()** roda **de novo e de novo**, enquanto houver energia.",
       "Every sketch has two parts. **setup()** runs **once**, when the board powers up: that's where you say what each pin does. **loop()** runs **again and again**, as long as there's power."),
      ("Este é o famoso **Blink**: acende o LED, espera um segundo, apaga, espera, e repete.", "This is the famous **Blink**: turn the LED on, wait a second, turn it off, wait, and repeat."),
    ], codigo=BLINK, quem="dita"),
    escolha(("Em que parte do sketch se escreve pinMode(13, OUTPUT)?", "Which part of the sketch gets pinMode(13, OUTPUT)?"), [
      op(("Em setup(), porque só precisa ser dito uma vez.", "In setup(), because it only needs saying once.")),
      op(("Em loop(), para repetir a cada volta.", "In loop(), to repeat it on every pass."), ("Funcionaria, mas repetir a configuração toda volta é desperdício.", "It would work, but redoing the setup every pass is wasteful.")),
      op(("Fora das duas funções, no topo do sketch.", "Outside both functions, at the top of the sketch."), ("Comandos como pinMode precisam estar dentro de uma função.", "Commands like pinMode have to be inside a function."))],
      0, ("Configurar o pino é preparação: vai em setup(), que roda uma vez ao ligar.", "Configuring the pin is preparation: it goes in setup(), which runs once at power-up."),
      [("Qual das duas funções roda uma vez só?", "Which of the two functions runs only once?"), ("O pino muda de função durante o programa?", "Does the pin change role during the program?")]),
    lacunas(("Complete para acender o LED do pino 13 e deixá-lo aceso.", "Fill in to turn on the pin 13 LED and keep it on."),
      "void setup() {\n  pinMode(13, {{0}});\n  digitalWrite(13, {{1}});\n}\n\nvoid loop() {\n}",
      [(["OUTPUT", "INPUT"], 0, ("INPUT é para ler. Para mandar energia ao LED, o pino é saída.", "INPUT is for reading. To send power to the LED, the pin is an output.")), (["HIGH", "LOW"], 0, ("LOW deixa o pino em 0 V: o LED fica apagado.", "LOW leaves the pin at 0 V: the LED stays off."))],
      ("Pino como OUTPUT e nível HIGH: 5 V no pino 13, LED aceso.", "Pin as OUTPUT and HIGH level: 5 V on pin 13, LED on."),
      [("O pino vai mandar ou ler?", "Will the pin send or read?"), ("HIGH é 5 V, LOW é 0 V.", "HIGH is 5 V, LOW is 0 V.")],
      fig=ARD({}), figOk=ARD({"13": 1})),
    ordenar(("O que acontece, em ordem, quando você liga a placa com o Blink gravado?", "What happens, in order, when you power the board with Blink uploaded?"), [
      ("A placa recebe energia pela USB", "The board gets power over USB"),
      ("setup() roda uma vez e configura o pino 13", "setup() runs once and configures pin 13"),
      ("loop() liga o LED e espera 1 segundo", "loop() turns the LED on and waits 1 second"),
      ("loop() desliga o LED e espera 1 segundo", "loop() turns the LED off and waits 1 second"),
      ("loop() começa de novo", "loop() starts again")],
      ("setup() prepara, loop() repete para sempre.", "setup() prepares, loop() repeats forever."),
      [("Sem energia, nada roda.", "Without power, nothing runs."), ("setup() vem antes de loop() e só uma vez.", "setup() comes before loop(), and only once.")]),
  ],
  escolha(("Uma placa de irrigação precisa ler o calendário ao ligar e depois checar o solo a cada minuto. O que vai em loop()?", "An irrigation board must read the calendar at power-up and then check the soil every minute. What goes in loop()?"), [
    op(("Checar o solo, porque se repete.", "Checking the soil, because it repeats.")),
    op(("Ler o calendário.", "Reading the calendar."), ("Isso é feito uma vez ao ligar: é setup().", "That happens once at power-up: it's setup().")),
    op(("Os dois juntos em setup().", "Both together in setup()."), ("setup() roda uma vez só; a checagem precisa se repetir.", "setup() runs only once; the check must repeat."))],
    0, ("O que acontece uma vez vai em setup(); o que se repete vai em loop().", "What happens once goes in setup(); what repeats goes in loop()."),
    [("Qual tarefa se repete?", "Which task repeats?"), ("loop() é a parte que repete.", "loop() is the part that repeats.")]),
  [(("Microcontrolador", "Microcontroller"), ("Chip que roda o programa e controla os pinos.", "Chip that runs the program and controls the pins.")),
   (("Sketch", "Sketch"), ("O programa do Arduino.", "The Arduino program.")),
   (("setup() e loop()", "setup() and loop()"), ("Uma vez ao ligar; repetido para sempre.", "Once at power-up; repeated forever.")),
   (("HIGH e LOW", "HIGH and LOW"), ("5 V e 0 V num pino digital do Uno.", "5 V and 0 V on an Uno digital pin."))],
  ("Configure os pinos em setup(); o que precisa se repetir vai em loop().", "Configure pins in setup(); whatever must repeat goes in loop()."),
  [rev(("loop() roda:", "loop() runs:"), [("uma vez", "once"), ("de novo e de novo", "again and again"), ("só quando aperta um botão", "only when a button is pressed")], 1, ("loop() repete enquanto houver energia.", "loop() repeats while there's power.")),
   rev(("Para um pino mandar energia a um LED, ele deve ser:", "For a pin to power an LED, it must be:"), [("INPUT", "INPUT"), ("OUTPUT", "OUTPUT"), ("ANALOG", "ANALOG")], 1, ("Saída: pinMode(pino, OUTPUT).", "Output: pinMode(pin, OUTPUT)."))])

m03l2 = licao("03-2", ("Pisca-pisca no seu LED", "Blinking your own LED"),
  ("delay(), um LED externo e o resistor certo para 5 V.", "delay(), an external LED and the right resistor for 5 V."),
  [
    ideia(("Um LED de verdade no pino 8", "A real LED on pin 8"), [
      ("Para um LED fora da placa, ligue: **pino → resistor → anodo do LED**, e o **catodo ao GND** (o − da placa). O pino dá 5 V quando está em HIGH.",
       "For an LED off the board, wire: **pin → resistor → LED anode**, and the **cathode to GND** (the board's −). The pin gives 5 V when HIGH."),
      ("Um pino do Uno aguenta uns **20 mA** com folga (40 mA é o limite que não se deve encostar). O resistor protege o LED **e** o pino.",
       "An Uno pin comfortably handles about **20 mA** (40 mA is the limit you should never approach). The resistor protects the LED **and** the pin."),
    ], fig=ARD({"8": 1}, [{"pino": "8", "peca": "led", "r": 220, "cor": "verde"}])),
    ideia(("delay() conta em milissegundos", "delay() counts in milliseconds"), [
      ("**delay(500)** faz a placa esperar 500 ms, meio segundo, sem fazer mais nada. Um ciclo de pisca é: liga, espera, desliga, espera.",
       "**delay(500)** makes the board wait 500 ms, half a second, doing nothing else. One blink cycle is: on, wait, off, wait."),
    ], codigo="void loop() {\n  digitalWrite(8, HIGH);\n  delay(250);\n  digitalWrite(8, LOW);\n  delay(250);\n}", quem="zeca"),
    peca(("A placa dá 5 V pela USB. Qual resistor para o LED vermelho, com uns 15 mA?", "The board gives 5 V over USB. Which resistor for the red LED, at about 15 mA?"),
      {"tipo": "circuito", "fonte": "usb", "pecas": [VAGA, LED()]},
      [(R(22), ("Com 22 Ω passam (5 − 2) ÷ 22 ≈ 136 mA: queima o LED e força o pino.", "With 22 Ω, (5 − 2) ÷ 22 ≈ 136 mA flows: it burns the LED and strains the pin.")), R(220), (R(22000), ("Com 22 kΩ, só 0,14 mA: o LED quase não acende.", "With 22 kΩ, only 0.14 mA: the LED barely lights."))],
      ("(5 − 2) ÷ 220 ≈ 13,6 mA: o valor mais usado nos kits.", "(5 − 2) ÷ 220 ≈ 13.6 mA: the most common value in kits."),
      [("Sobram 5 − 2 = 3 V para o resistor.", "There are 5 − 2 = 3 V left for the resistor."), ("3 ÷ 0,015 = 200 Ω. Qual opção fica logo acima?", "3 ÷ 0.015 = 200 Ω. Which option is just above?")]),
    numero(("Com o loop acima, delay(250) duas vezes, quantas vezes o LED pisca por segundo?", "With the loop above, delay(250) twice, how many times per second does the LED blink?"), 2,
      ("Um ciclo leva 250 + 250 = 500 ms. Em 1000 ms cabem 2 ciclos.", "One cycle takes 250 + 250 = 500 ms. Two cycles fit in 1000 ms."),
      [("Some os dois delays: quanto dura um ciclo?", "Add both delays: how long is one cycle?"), ("Quantos ciclos de 500 ms cabem em 1000 ms?", "How many 500 ms cycles fit in 1000 ms?")],
      unidade=None, erros=[(4, 0, ("4 seria se cada delay fosse um pisca inteiro. Um pisca tem as duas esperas.", "4 would be if each delay were a full blink. One blink has both waits."))],
      codigo="digitalWrite(8, HIGH);\ndelay(250);\ndigitalWrite(8, LOW);\ndelay(250);"),
    lacunas(("Complete o pisca no pino 8, meio segundo aceso e meio apagado.", "Complete the blink on pin 8, half a second on and half off."),
      "void setup() {\n  pinMode({{0}}, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(8, HIGH);\n  delay({{1}});\n  digitalWrite(8, {{2}});\n  delay(500);\n}",
      [(["8", "13"], 0, ("O LED externo está no pino 8.", "The external LED is on pin 8.")), (["500", "5"], 0, ("delay conta em milissegundos: 5 ms é rápido demais para ver.", "delay counts in milliseconds: 5 ms is too fast to see.")), (["LOW", "HIGH"], 0, ("Para apagar, o pino vai a LOW.", "To turn off, the pin goes LOW."))],
      ("Meio segundo é delay(500); apagar é LOW.", "Half a second is delay(500); off is LOW."),
      [("Em que pino está o LED da figura?", "Which pin is the LED in the figure on?"), ("Meio segundo = quantos milissegundos?", "Half a second = how many milliseconds?")],
      fig=ARD({}, [{"pino": "8", "peca": "led", "r": 220, "cor": "verde"}]), figOk=ARD({"8": 1}, [{"pino": "8", "peca": "led", "r": 220, "cor": "verde"}])),
  ],
  escolha(("Um sinal de bicicleta deve piscar 4 vezes por segundo. Qual delay vai em cada espera?", "A bike light must blink 4 times per second. Which delay goes in each wait?"), [
    op(("delay(125)", "delay(125)"), mono=True), op(("delay(250)", "delay(250)"), ("Com 250 + 250, o ciclo dura 500 ms: só 2 piscas por segundo.", "With 250 + 250, the cycle lasts 500 ms: only 2 blinks per second."), mono=True), op(("delay(4)", "delay(4)"), ("4 ms por espera daria 125 piscas por segundo, rápido demais para o olho.", "4 ms per wait would be 125 blinks per second, too fast for the eye."), mono=True)],
    0, ("4 ciclos em 1000 ms: 250 ms por ciclo, divididos em duas esperas de 125 ms.", "4 cycles in 1000 ms: 250 ms per cycle, split into two 125 ms waits."),
    [("Quanto dura um ciclo para caber 4 em um segundo?", "How long is one cycle for 4 to fit in a second?"), ("Cada ciclo tem duas esperas iguais.", "Each cycle has two equal waits.")]),
  [(("GND", "GND"), ("O terra da placa: o − comum de tudo.", "The board's ground: the common − of everything.")),
   (("delay(ms)", "delay(ms)"), ("Pausa a placa pelo tempo pedido, em milissegundos.", "Pauses the board for the given time, in milliseconds.")),
   (("Limite do pino", "Pin limit"), ("Uns 20 mA com folga num pino do Uno; nunca encostar em 40 mA.", "About 20 mA comfortably on an Uno pin; never approach 40 mA."))],
  ("LED externo: pino → resistor → anodo; catodo no GND. Com 5 V, 220 Ω dá uns 14 mA.", "External LED: pin → resistor → anode; cathode to GND. At 5 V, 220 Ω gives about 14 mA."),
  [rev(("Com 5 V e LED vermelho, o resistor mais usado é:", "With 5 V and a red LED, the most common resistor is:"), [("22 Ω", "22 Ω"), ("220 Ω", "220 Ω"), ("22 kΩ", "22 kΩ")], 1, ("220 Ω dá cerca de 14 mA.", "220 Ω gives about 14 mA.")),
   rev(("delay(1000) espera:", "delay(1000) waits:"), [("1 segundo", "1 second"), ("1000 segundos", "1000 seconds"), ("1 milissegundo", "1 millisecond")], 0, ("1000 ms = 1 s.", "1000 ms = 1 s."))])

M03 = mundo(3, ("Primeira Luz", "First Light"), ("A placa Arduino, o sketch, setup() e loop(): o primeiro LED que você programa.", "The Arduino board, the sketch, setup() and loop(): the first LED you program."), [m03l1, m03l2], "primeira-luz")

MUNDOS = [M01, M02, M03]
