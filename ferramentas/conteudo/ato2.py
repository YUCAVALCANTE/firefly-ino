"""Ato II · Fundamentos (riacho): 04 Sinais, 05 Analógico, 06 Pulso, 07 Lógica, 08 Tempo."""
from base import *

ARD = lambda lig, estado=None, placa=None: {"tipo": "arduino", "placa": placa, "ligacoes": lig, "estado": estado or {}}
BOT = {"pino": "2", "peca": "botao"}
LED13 = {"pino": "13", "peca": "led", "r": 220}

# ---------------- Mundo 04 · Sinais ----------------
m04l1 = licao("04-1", ("Ler um botão", "Reading a button"),
  ("digitalRead, pino flutuante e INPUT_PULLUP.", "digitalRead, floating pins and INPUT_PULLUP."),
  [
    ideia(("O pino também escuta", "The pin also listens"), [
      ("Um pino em **INPUT** mede a tensão e responde com **digitalRead()**: perto de 5 V vira **HIGH**, perto de 0 V vira **LOW**. Num ESP32, o alto é 3,3 V.",
       "A pin set to **INPUT** measures the voltage and answers with **digitalRead()**: near 5 V reads **HIGH**, near 0 V reads **LOW**. On an ESP32, high is 3.3 V."),
      ("Ligando um botão entre o pino e o GND, apertar puxa o pino para 0 V. Mas e solto? O pino fica **flutuando**, sem ninguém dizendo a tensão dele, e lê HIGH e LOW ao acaso.",
       "Wiring a button between the pin and GND, pressing pulls the pin to 0 V. But released? The pin is **floating**, with nothing setting its voltage, and reads HIGH and LOW at random."),
    ], fig=ARD([BOT, LED13], {"13": 0})),
    ideia(("O resistor de pull-up", "The pull-up resistor"), [
      ("A solução é um resistor que puxa o pino para 5 V quando o botão está solto: o **pull-up**. Apertar liga o pino direto ao GND e ele lê LOW.",
       "The fix is a resistor that pulls the pin up to 5 V when the button is released: the **pull-up**. Pressing connects the pin straight to GND and it reads LOW."),
      ("O Arduino tem esse resistor dentro do chip. Basta **pinMode(2, INPUT_PULLUP)**. Só lembre que a lógica fica invertida: **apertado = LOW**.",
       "The Arduino has that resistor inside the chip. Just use **pinMode(2, INPUT_PULLUP)**. Just remember the logic is inverted: **pressed = LOW**."),
    ], fig={"tipo": "esquema", "modelo": "pullup"}, quem="dita"),
    escolha(("Com o pull-up do esquema, o que digitalRead(2) devolve com o botão apertado?", "With the pull-up in the schematic, what does digitalRead(2) return with the button pressed?"), [
      op(("LOW", "LOW"), mono=True), op(("HIGH", "HIGH"), ("HIGH é o estado solto: o resistor puxa para 5 V.", "HIGH is the released state: the resistor pulls to 5 V."), mono=True), op(("Um valor de 0 a 1023", "A value from 0 to 1023"), ("Esse é o analogRead. digitalRead só devolve HIGH ou LOW.", "That's analogRead. digitalRead only returns HIGH or LOW."))],
      0, ("Apertado, o botão liga o pino ao GND: 0 V, LOW.", "Pressed, the button connects the pin to GND: 0 V, LOW."),
      [("Siga o caminho do pino quando o botão fecha.", "Follow the pin's path when the button closes."), ("O botão está ligado a 5 V ou ao GND?", "Is the button connected to 5 V or to GND?")],
      fig={"tipo": "esquema", "modelo": "pullup"}),
    lacunas(("Complete: o LED acende enquanto o botão (com pull-up interno) está apertado.", "Fill in: the LED lights while the button (with internal pull-up) is pressed."),
      "void setup() {\n  pinMode(2, {{0}});\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  if (digitalRead(2) == {{1}}) {\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n}",
      [(["INPUT_PULLUP", "OUTPUT", "INPUT"], 0, ("Sem o pull-up, o pino flutua quando o botão está solto.", "Without the pull-up, the pin floats when the button is released.")), (["LOW", "HIGH"], 0, ("Com pull-up, apertado é LOW.", "With pull-up, pressed is LOW."))],
      ("INPUT_PULLUP liga o resistor interno; apertado o pino lê LOW.", "INPUT_PULLUP turns on the internal resistor; pressed, the pin reads LOW."),
      [("Qual modo evita o pino flutuando?", "Which mode avoids a floating pin?"), ("Com pull-up, apertar leva o pino a 0 V.", "With pull-up, pressing takes the pin to 0 V.")],
      fig=ARD([BOT, LED13]), figOk=ARD([{**BOT, "apertado": True}, LED13], {"13": 1})),
    escolha(("Um pino em INPUT, sem resistor, com o botão solto, lê HIGH e LOW sem parar. Por quê?", "A pin in INPUT, with no resistor and the button released, keeps reading HIGH and LOW. Why?"), [
      op(("Está flutuando e capta ruído.", "It's floating and picking up noise.")), op(("O botão está quebrado.", "The button is broken."), ("Um botão quebrado ficaria sempre num estado. A alternância é sinal de pino solto.", "A broken button would stay in one state. Flipping is the sign of a loose pin.")), op(("A placa está com pouca bateria.", "The board is low on battery."), ("Falta de energia não faz um pino alternar assim.", "Low power doesn't make one pin flip like that."))],
      0, ("Sem nada definindo a tensão, a entrada capta interferência. Pull-up ou pull-down resolvem.", "With nothing setting its voltage, the input picks up interference. A pull-up or pull-down fixes it."),
      [("O que define a tensão do pino quando o botão está solto?", "What sets the pin's voltage when the button is released?"), ("Lembre da palavra flutuando.", "Remember the word floating.")]),
  ],
  escolha(("Um sensor de porta (contato magnético) fecha quando a porta está fechada e liga o pino ao GND. Com INPUT_PULLUP, porta aberta lê:", "A door sensor (magnetic contact) closes when the door is shut and connects the pin to GND. With INPUT_PULLUP, an open door reads:"), [
    op(("HIGH", "HIGH"), mono=True), op(("LOW", "LOW"), ("LOW seria com o contato fechado, porta fechada.", "LOW would be with the contact closed, door shut."), mono=True), op(("Nada, fica flutuando", "Nothing, it floats"), ("Com INPUT_PULLUP o pino nunca flutua.", "With INPUT_PULLUP the pin never floats."))],
    0, ("É o mesmo botão: contato aberto, o pull-up leva o pino a HIGH.", "It's the same as a button: contact open, the pull-up takes the pin HIGH."),
    [("Porta aberta: o contato está aberto ou fechado?", "Door open: is the contact open or closed?"), ("Contato aberto com pull-up dá...", "An open contact with pull-up gives...")]),
  [(("digitalRead()", "digitalRead()"), ("Lê HIGH ou LOW num pino de entrada.", "Reads HIGH or LOW on an input pin.")),
   (("Pino flutuante", "Floating pin"), ("Entrada sem tensão definida: lê ao acaso.", "Input with no defined voltage: reads at random.")),
   (("Pull-up", "Pull-up"), ("Resistor que puxa a entrada para o alto; com ele, apertado = LOW.", "Resistor that pulls the input high; with it, pressed = LOW."))],
  ("Toda entrada precisa de um estado definido: use INPUT_PULLUP e trate apertado como LOW.", "Every input needs a defined state: use INPUT_PULLUP and treat pressed as LOW."),
  [rev(("Com INPUT_PULLUP, o botão apertado lê:", "With INPUT_PULLUP, a pressed button reads:"), [("LOW", "LOW"), ("HIGH", "HIGH"), ("512", "512")], 0, ("O botão liga o pino ao GND.", "The button connects the pin to GND.")),
   rev(("Um pino de entrada sem resistor e sem nada ligado:", "An input pin with no resistor and nothing connected:"), [("lê sempre LOW", "always reads LOW"), ("flutua e lê ao acaso", "floats and reads at random"), ("queima", "burns out")], 1, ("Sem tensão definida, ele flutua.", "With no defined voltage, it floats."))])

QUIQUE = {"tipo": "sinal", "forma": "digital", "bits": "11111010100000000001111111", "vmax": "5 V", "legenda": "digitalRead(2)"}
m04l2 = licao("04-2", ("Quique e bordas", "Bounce and edges"),
  ("O botão que quica e como contar um aperto uma vez só.", "The bouncing button and how to count a press only once."),
  [
    ideia(("O contato quica", "The contact bounces"), [
      ("Os contatos de metal do botão **quicam** por alguns milissegundos ao fechar e abrir. Para a placa, que lê milhares de vezes por segundo, um aperto parece vários.",
       "A button's metal contacts **bounce** for a few milliseconds as they close and open. To the board, which reads thousands of times a second, one press looks like several."),
      ("No osciloscópio dá para ver: o sinal pula entre HIGH e LOW antes de assentar.", "On the oscilloscope you can see it: the signal jumps between HIGH and LOW before it settles."),
    ], fig=QUIQUE, quem="zeca"),
    ideia(("Contar a borda, não o nível", "Count the edge, not the level"), [
      ("Para contar apertos, compare a leitura de agora com a anterior: o aperto é a **borda** em que muda de HIGH para LOW. Depois, ignore mudanças pelos próximos ~30 ms: isso é o **debounce**.",
       "To count presses, compare the current reading with the previous one: the press is the **edge** where it changes from HIGH to LOW. Then ignore changes for the next ~30 ms: that's **debounce**."),
    ], codigo="int anterior = HIGH;\n\nvoid loop() {\n  int agora = digitalRead(2);\n  if (anterior == HIGH && agora == LOW) {\n    apertos++;          // borda de descida\n    delay(30);          // espera o quique passar\n  }\n  anterior = agora;\n}"),
    escolha(("Contando cada mudança para LOW, quantos apertos o código ingênuo contaria neste sinal?", "Counting every change to LOW, how many presses would the naive code count in this signal?"), [
      op(("3", "3"), mono=True), op(("1", "1"), ("1 é o certo para a pessoa, mas o código ingênuo vê cada quique.", "1 is right for the person, but the naive code sees each bounce."), mono=True), op(("8", "8"), ("Conte só as passagens de HIGH para LOW.", "Count only the HIGH-to-LOW transitions."), mono=True)],
      0, ("O sinal desce três vezes antes de assentar. Um aperto virou três: é o quique. Aqui, ao soltar, ele subiu limpo; às vezes quica também.", "The signal drops three times before settling. One press became three: that's bounce. Here it rose cleanly on release; sometimes it bounces there too."),
      [("Procure cada degrau que desce.", "Look for each step that goes down."), ("Ignore as subidas.", "Ignore the rises.")], fig=QUIQUE),
    ordenar(("Ordene a lógica de debounce dentro do loop().", "Order the debounce logic inside loop()."), [
      ("Ler o pino agora", "Read the pin now"),
      ("Comparar com a leitura anterior", "Compare with the previous reading"),
      ("Se desceu de HIGH para LOW, contar um aperto", "If it went from HIGH to LOW, count a press"),
      ("Ignorar mudanças por uns 30 ms", "Ignore changes for about 30 ms"),
      ("Guardar a leitura como anterior", "Store the reading as the previous one")],
      ("Ler, comparar, contar a borda, esperar o quique e guardar para a próxima volta.", "Read, compare, count the edge, wait out the bounce and store it for the next pass."),
      [("Não dá para comparar sem ler primeiro.", "You can't compare without reading first."), ("Guardar a anterior é o último passo da volta.", "Storing the previous one is the last step of the pass.")]),
    lacunas(("Complete a detecção da borda de descida.", "Complete the falling-edge detection."),
      "int agora = digitalRead(2);\nif (anterior == {{0}} && agora == {{1}}) {\n  apertos++;\n}\nanterior = {{2}};",
      [(["HIGH", "LOW"], 0), (["LOW", "HIGH"], 0), (["agora", "HIGH", "apertos"], 0, ("Guarde a leitura de agora para comparar na próxima volta.", "Store the current reading to compare on the next pass."))],
      ("Borda de descida: antes HIGH, agora LOW. No fim, a leitura de agora vira a anterior.", "Falling edge: was HIGH, now LOW. At the end, the current reading becomes the previous one."),
      [("Com pull-up, apertar é ir de HIGH para LOW.", "With pull-up, pressing goes from HIGH to LOW."), ("O que precisa ser lembrado na próxima volta?", "What must be remembered on the next pass?")]),
  ],
  escolha(("Um contador de visitantes na trilha usa um sensor de passagem e conta 4 pessoas quando passa uma. O que você ajusta primeiro?", "A trail visitor counter uses a pass sensor and counts 4 people when one walks by. What do you fix first?"), [
    op(("Contar só a borda e ignorar mudanças por um tempo curto.", "Count only the edge and ignore changes for a short time.")), op(("Trocar a placa por uma mais rápida, que conte melhor.", "Swap the board for a faster one that counts better."), ("Mais rápida veria ainda mais quiques.", "A faster board would see even more bounces.")), op(("Dividir o total por 4 no fim de cada dia de contagem.", "Divide the total by 4 at the end of each counting day."), ("O número de quiques varia; dividir não corrige.", "The number of bounces varies; dividing doesn't fix it."))],
    0, ("É o mesmo quique do botão: borda + debounce.", "It's the same bounce as the button: edge + debounce."),
    [("Uma passagem virando várias lembra o quê?", "One pass turning into several reminds you of what?"), ("Qual a solução para o botão?", "What's the fix for the button?")]),
  [(("Quique (bounce)", "Bounce"), ("Contato que pula entre aberto e fechado por alguns ms.", "Contact jumping between open and closed for a few ms.")),
   (("Borda", "Edge"), ("O instante em que o sinal muda de nível.", "The moment the signal changes level.")),
   (("Debounce", "Debounce"), ("Ignorar mudanças logo depois de uma borda.", "Ignoring changes right after an edge."))],
  ("Para contar apertos: detecte a borda (HIGH → LOW) e ignore o quique por uns 30 ms.", "To count presses: detect the edge (HIGH → LOW) and ignore the bounce for about 30 ms."),
  [rev(("Um aperto que vira três contagens é causado por:", "One press counted three times is caused by:"), [("quique do contato", "contact bounce"), ("pull-up queimado", "a burned pull-up"), ("delay longo", "a long delay")], 0, ("Os contatos quicam alguns ms.", "Contacts bounce for a few ms.")),
   rev(("Borda de descida com pull-up é:", "A falling edge with pull-up is:"), [("HIGH para LOW", "HIGH to LOW"), ("LOW para HIGH", "LOW to HIGH"), ("LOW para LOW", "LOW to LOW")], 0, ("Apertar leva de HIGH a LOW.", "Pressing goes from HIGH to LOW."))])

M04 = mundo(4, ("Sinais", "Signals"), ("Entradas e saídas digitais: ler botões sem flutuar e contar cada aperto uma vez.", "Digital inputs and outputs: reading buttons without floating and counting each press once."), [m04l1, m04l2], "sinais")

# ---------------- Mundo 05 · Analógico ----------------
POT = lambda giro=.5: ARD([{"pino": "A0", "peca": "pot", "giro": giro}])
m05l1 = licao("05-1", ("De tensão a número", "From voltage to number"),
  ("analogRead, 10 bits e o map().", "analogRead, 10 bits and map()."),
  [
    ideia(("Uma régua de 1024 degraus", "A ruler with 1024 steps"), [
      ("Os pinos **A0 a A5** do Uno medem tensão com um **conversor analógico-digital** de **10 bits**: 0 V vira **0** e 5 V vira **1023**. São 1024 degraus de uns 4,9 mV.",
       "Pins **A0 to A5** on the Uno measure voltage with a **10-bit analog-to-digital converter**: 0 V becomes **0** and 5 V becomes **1023**. That's 1024 steps of about 4.9 mV."),
      ("O **potenciômetro** é um resistor com um cursor: as pontas vão a 5 V e GND, e o pino do meio entrega qualquer tensão entre os dois.", "The **potentiometer** is a resistor with a wiper: its ends go to 5 V and GND, and the middle pin delivers any voltage in between."),
    ], fig=POT(.5)),
    ideia(("Converter a leitura com map()", "Converting the reading with map()"), [
      ("**map(valor, 0, 1023, 0, 100)** leva a leitura para outra escala, aqui de 0 a 100 %. Atenção: map() faz conta **inteira** e corta as casas decimais.",
       "**map(value, 0, 1023, 0, 100)** moves the reading to another scale, here 0 to 100 %. Careful: map() does **integer** maths and drops the decimals."),
    ], codigo="int leitura = analogRead(A0);          // 0 a 1023\nint porcento = map(leitura, 0, 1023, 0, 100);\nfloat volts = leitura * 5.0 / 1023;", quem="dita"),
    numero(("Com 2,5 V no pino A0, que número analogRead(A0) devolve, aproximadamente?", "With 2.5 V on pin A0, what number does analogRead(A0) return, roughly?"), 512,
      ("2,5 V é metade de 5 V: metade de 1023 é 511,5, que o conversor arredonda para 511 ou 512.", "2.5 V is half of 5 V: half of 1023 is 511.5, which the converter rounds to 511 or 512."),
      [("0 V → 0 e 5 V → 1023.", "0 V → 0 and 5 V → 1023."), ("2,5 V está bem no meio.", "2.5 V is right in the middle.")], tolerancia=1, fig=POT(.5),
      erros=[(2.5, .01, ("analogRead não devolve volts, devolve o degrau de 0 a 1023.", "analogRead doesn't return volts; it returns the step from 0 to 1023."))]),
    numero(("A leitura deu 307. Quantos volts há no pino?", "The reading is 307. How many volts are on the pin?"), 1.5,
      ("V = 307 × 5 ÷ 1023 ≈ 1,50 V.", "V = 307 × 5 ÷ 1023 ≈ 1.50 V."),
      [("Faça a conta inversa: leitura × 5 ÷ 1023.", "Do the reverse: reading × 5 ÷ 1023."), ("307 é perto de 30 % de 1023.", "307 is about 30 % of 1023.")], unidade="V", tolerancia=.02),
    escolha(("O que map(1023, 0, 1023, 0, 255) devolve?", "What does map(1023, 0, 1023, 0, 255) return?"), [
      op(("255", "255"), mono=True), op(("1023", "1023"), ("map muda a escala: o topo de uma vira o topo da outra.", "map changes the scale: the top of one becomes the top of the other."), mono=True), op(("4", "4"), ("Isso seria dividir 1023 por 255.", "That would be dividing 1023 by 255."), mono=True)],
      0, ("O máximo de entrada (1023) vira o máximo de saída (255).", "The input maximum (1023) becomes the output maximum (255)."),
      [("map leva uma escala para outra.", "map moves one scale to another."), ("Onde fica o topo da nova escala?", "Where is the top of the new scale?")]),
  ],
  numero(("Um sensor de umidade do solo entrega de 0 a 5 V. A leitura é 818. Usando map(leitura, 0, 1023, 0, 100), que porcentagem sai?", "A soil-moisture sensor outputs 0 to 5 V. The reading is 818. Using map(reading, 0, 1023, 0, 100), what percentage comes out?"), 79,
    ("818 × 100 ÷ 1023 = 79,96; map() corta as casas e devolve 79.", "818 × 100 ÷ 1023 = 79.96; map() drops the decimals and returns 79."),
    [("Faça 818 × 100 ÷ 1023.", "Compute 818 × 100 ÷ 1023."), ("map() trabalha com inteiros e não arredonda: corta.", "map() works with integers and doesn't round: it truncates.")], unidade="%",
    erros=[(80, 0, ("80 seria arredondando. map() corta as casas decimais.", "80 would be rounding. map() drops the decimals."))]),
  [(("analogRead()", "analogRead()"), ("Lê a tensão do pino como número de 0 a 1023 (10 bits).", "Reads the pin's voltage as a number from 0 to 1023 (10 bits).")),
   (("Conversor AD", "AD converter"), ("Transforma tensão em número.", "Turns voltage into a number.")),
   (("map()", "map()"), ("Muda a escala de um valor, com conta inteira.", "Changes a value's scale, with integer maths."))],
  ("No Uno, analogRead vai de 0 (0 V) a 1023 (5 V). Volts = leitura × 5 ÷ 1023.", "On the Uno, analogRead goes from 0 (0 V) to 1023 (5 V). Volts = reading × 5 ÷ 1023."),
  [rev(("No Uno, 5 V no pino analógico lê:", "On the Uno, 5 V on an analog pin reads:"), [("1023", "1023"), ("255", "255"), ("5", "5")], 0, ("10 bits: 0 a 1023.", "10 bits: 0 to 1023.")),
   rev(("map(512, 0, 1023, 0, 100) dá:", "map(512, 0, 1023, 0, 100) gives:"), [("50", "50"), ("51", "51"), ("512", "512")], 0, ("512 × 100 ÷ 1023 = 50,04 → 50.", "512 × 100 ÷ 1023 = 50.04 → 50."))])

m05l2 = licao("05-2", ("Divisor de tensão e LDR", "Voltage divider and LDR"),
  ("Transformar resistência em tensão para o Arduino ler.", "Turning resistance into voltage for the Arduino to read."),
  [
    ideia(("Dois resistores dividem a tensão", "Two resistors split the voltage"), [
      ("Dois resistores em série entre 5 V e GND formam um **divisor de tensão**. No ponto do meio: **Vout = Vin × R2 ÷ (R1 + R2)**. Com dois iguais, sai metade.",
       "Two resistors in series between 5 V and GND make a **voltage divider**. At the middle point: **Vout = Vin × R2 ÷ (R1 + R2)**. With two equal ones, you get half."),
    ], fig={"tipo": "esquema", "modelo": "divisor", "r1": "R1 10 kΩ", "r2": "R2 10 kΩ"}),
    ideia(("O LDR muda com a luz", "The LDR changes with light"), [
      ("O **LDR** é um resistor que muda com a luz: no escuro passa de centenas de kΩ, no claro cai para poucos kΩ. Ele não gera tensão: precisa de um divisor para virar algo que o pino leia.",
       "The **LDR** is a resistor that changes with light: in the dark it goes to hundreds of kΩ, in bright light it drops to a few kΩ. It doesn't make a voltage: it needs a divider to become something the pin can read."),
      ("Com o LDR em cima (no 5 V) e 10 kΩ embaixo, mais luz → LDR menor → **mais tensão** em A0.", "With the LDR on top (at 5 V) and 10 kΩ below, more light → smaller LDR → **more voltage** on A0."),
    ], fig=ARD([{"pino": "A0", "peca": "ldr", "luz": .9}]), quem="zeca"),
    numero(("Divisor com R1 = 10 kΩ e R2 = 10 kΩ, Vin = 5 V. Quanto dá Vout?", "Divider with R1 = 10 kΩ and R2 = 10 kΩ, Vin = 5 V. What is Vout?"), 2.5,
      ("5 × 10 ÷ (10 + 10) = 2,5 V.", "5 × 10 ÷ (10 + 10) = 2.5 V."),
      [("Use Vout = Vin × R2 ÷ (R1 + R2).", "Use Vout = Vin × R2 ÷ (R1 + R2)."), ("Resistores iguais dividem ao meio.", "Equal resistors split in half.")], unidade="V", tolerancia=.01,
      fig={"tipo": "esquema", "modelo": "divisor", "r1": "R1 10 kΩ", "r2": "R2 10 kΩ"}),
    numero(("E com R1 = 10 kΩ e R2 = 20 kΩ?", "And with R1 = 10 kΩ and R2 = 20 kΩ?"), 3.33,
      ("5 × 20 ÷ 30 ≈ 3,33 V. Guarde este: é o jeito de baixar 5 V para 3,3 V.", "5 × 20 ÷ 30 ≈ 3.33 V. Keep this one: it's the way to bring 5 V down to 3.3 V."),
      [("R2 é o de baixo, entre Vout e GND.", "R2 is the bottom one, between Vout and GND."), ("5 × 20 ÷ (10 + 20).", "5 × 20 ÷ (10 + 20).")], unidade="V", tolerancia=.02,
      fig={"tipo": "esquema", "modelo": "divisor", "r1": "R1 10 kΩ", "r2": "R2 20 kΩ"}, erros=[(1.67, .02, ("Você usou R1 no lugar de R2. A fórmula leva o resistor de baixo.", "You used R1 instead of R2. The formula uses the bottom resistor."))]),
    lacunas(("Complete: a luz do pino 13 acende quando escurece.", "Fill in: the pin 13 light turns on when it gets dark."),
      "void loop() {\n  int luz = {{0}}(A0);\n  if (luz {{1}} 300) {\n    digitalWrite(13, HIGH);   // escuro: acende\n  } else {\n    digitalWrite(13, LOW);\n  }\n}",
      [(["analogRead", "digitalRead"], 0, ("digitalRead só diria HIGH ou LOW; a luz é um valor contínuo.", "digitalRead would only say HIGH or LOW; light is a continuous value.")), (["<", ">"], 0, ("Com o LDR em cima, escuro dá leitura BAIXA.", "With the LDR on top, darkness gives a LOW reading."))],
      ("No escuro o LDR sobe muito, a tensão em A0 cai e a leitura fica abaixo de 300.", "In the dark the LDR goes way up, the voltage on A0 drops and the reading falls below 300."),
      [("Ler um valor de 0 a 1023 é com qual função?", "Reading a value from 0 to 1023 uses which function?"), ("Escuro → LDR grande → tensão em A0 sobe ou desce?", "Dark → big LDR → does the voltage on A0 go up or down?")],
      fig=ARD([{"pino": "A0", "peca": "ldr", "luz": .1}, LED13]), figOk=ARD([{"pino": "A0", "peca": "ldr", "luz": .1}, LED13], {"13": 1})),
  ],
  escolha(("Um termistor NTC diminui a resistência quando esquenta. Ele está em cima do divisor (no 5 V), com 10 kΩ embaixo. Esquentando, a leitura em A0:", "An NTC thermistor lowers its resistance as it heats up. It's on top of the divider (at 5 V), with 10 kΩ below. As it warms, the reading on A0:"), [
    op(("sobe", "goes up")), op(("desce", "goes down"), ("Desceria se o NTC estivesse embaixo.", "It would go down if the NTC were at the bottom.")), op(("não muda", "doesn't change"), ("A resistência mudou, então o divisor muda.", "The resistance changed, so the divider changes."))],
    0, ("É o mesmo raciocínio do LDR: resistência de cima menor → mais tensão no meio.", "Same reasoning as the LDR: smaller top resistance → more voltage in the middle."),
    [("Trate o NTC como o LDR.", "Treat the NTC like the LDR."), ("R1 diminui: Vout = 5 × R2 ÷ (R1 + R2) aumenta ou diminui?", "R1 drops: does Vout = 5 × R2 ÷ (R1 + R2) go up or down?")]),
  [(("Divisor de tensão", "Voltage divider"), ("Dois resistores em série; no meio, Vout = Vin × R2 ÷ (R1 + R2).", "Two series resistors; in the middle, Vout = Vin × R2 ÷ (R1 + R2).")),
   (("LDR", "LDR"), ("Resistor que diminui com a luz.", "Resistor that drops with light.")),
   (("NTC", "NTC"), ("Termistor que diminui com o calor.", "Thermistor that drops with heat."))],
  ("Sensor que muda de resistência entra num divisor para virar tensão; a posição dele define se a leitura sobe ou desce.", "A sensor that changes resistance goes into a divider to become a voltage; its position decides whether the reading goes up or down."),
  [rev(("Divisor 10 kΩ em cima e 10 kΩ embaixo, com 5 V, dá no meio:", "Divider with 10 kΩ on top and 10 kΩ below, at 5 V, gives in the middle:"), [("2,5 V", "2.5 V"), ("5 V", "5 V"), ("1,25 V", "1.25 V")], 0, ("Iguais dividem ao meio.", "Equal ones split in half.")),
   rev(("O LDR, com mais luz:", "The LDR, with more light:"), [("diminui a resistência", "lowers its resistance"), ("aumenta a resistência", "raises its resistance"), ("gera tensão", "makes a voltage")], 0, ("Luz faz o LDR conduzir mais.", "Light makes the LDR conduct more."))])

M05 = mundo(5, ("Analógico", "Analog"), ("Do mundo contínuo ao número: analogRead, divisores de tensão e sensores resistivos.", "From the continuous world to a number: analogRead, voltage dividers and resistive sensors."), [m05l1, m05l2], "analogico")

# ---------------- Mundo 06 · Pulso ----------------
PWM = lambda duty, leg: {"tipo": "sinal", "forma": "pwm", "duty": duty, "periodos": 5, "legenda": leg}
m06l1 = licao("06-1", ("Meio aceso", "Half lit"),
  ("PWM: ligar e desligar rápido para parecer meio termo.", "PWM: switching on and off fast to look like something in between."),
  [
    ideia(("Liga, desliga, liga, desliga", "On, off, on, off"), [
      ("Um pino digital só dá 0 V ou 5 V. Para o LED brilhar pela metade, a placa liga e desliga **centenas de vezes por segundo**. O olho vê a média: é o **PWM**.",
       "A digital pin only gives 0 V or 5 V. To make the LED glow at half, the board switches it on and off **hundreds of times a second**. The eye sees the average: that's **PWM**."),
      ("O **ciclo de trabalho** (duty cycle) é a fração do tempo ligado. **analogWrite(pino, valor)** vai de 0 (sempre desligado) a 255 (sempre ligado), e só funciona nos pinos com **~** (no Uno: 3, 5, 6, 9, 10 e 11).",
       "The **duty cycle** is the fraction of time on. **analogWrite(pin, value)** goes from 0 (always off) to 255 (always on), and only works on pins marked **~** (on the Uno: 3, 5, 6, 9, 10 and 11)."),
    ], fig=PWM(.5, "analogWrite(9, 128)")),
    ideia(("A média é que importa", "The average is what counts"), [
      ("Com 25 % do tempo ligado a 5 V, a tensão **média** é 5 × 0,25 = 1,25 V. Um LED, um motor ou um alto-falante respondem a essa média.",
       "With 25 % of the time on at 5 V, the **average** voltage is 5 × 0.25 = 1.25 V. An LED, a motor or a speaker responds to that average."),
    ], fig=ARD([{"pino": "9", "peca": "led", "r": 220, "cor": "amarelo"}], {"9": 64}), quem="dita"),
    escolha(("O osciloscópio mostra o pino ligado 1/4 do tempo. Qual comando gerou isso?", "The oscilloscope shows the pin on 1/4 of the time. Which command made it?"), [
      op(("analogWrite(9, 64)", "analogWrite(9, 64)"), mono=True), op(("analogWrite(9, 25)", "analogWrite(9, 25)"), ("25 de 255 é só 10 %.", "25 out of 255 is only 10 %."), mono=True), op(("digitalWrite(9, 64)", "digitalWrite(9, 64)"), ("digitalWrite só liga ou desliga.", "digitalWrite only switches on or off."), mono=True)],
      0, ("Um quarto de 255 é 63,75, ou seja, 64.", "A quarter of 255 is 63.75, so 64."),
      [("O máximo do analogWrite é 255.", "analogWrite's maximum is 255."), ("Quanto é 1/4 de 255?", "What is 1/4 of 255?")], fig=PWM(.25, "?")),
    numero(("Com analogWrite(9, 64) num pino de 5 V, qual a tensão média?", "With analogWrite(9, 64) on a 5 V pin, what is the average voltage?"), 1.25,
      ("64 ÷ 255 ≈ 0,25; 5 × 0,25 ≈ 1,25 V.", "64 ÷ 255 ≈ 0.25; 5 × 0.25 ≈ 1.25 V."),
      [("Fração ligada = 64 ÷ 255.", "Fraction on = 64 ÷ 255."), ("Multiplique por 5 V.", "Multiply by 5 V.")], unidade="V", tolerancia=.02),
    escolha(("Você liga um LED no pino 7 e usa analogWrite(7, 128). O que acontece no Uno?", "You wire an LED to pin 7 and use analogWrite(7, 128). What happens on the Uno?"), [
      op(("O pino 7 não tem PWM: fica todo aceso ou apagado.", "Pin 7 has no PWM: the LED is fully on or off.")), op(("Brilha pela metade, como em qualquer pino.", "It glows at half, as on any pin."), ("Só nos pinos com ~ o brilho fica pela metade.", "Only on ~ pins does it glow at half.")), op(("A placa reinicia por causa do valor alto.", "The board resets because the value is high."), ("Nada quebra; o pino só não faz PWM.", "Nothing breaks; the pin just doesn't do PWM."))],
      0, ("No Uno, PWM só nos pinos 3, 5, 6, 9, 10 e 11. Nos outros, analogWrite vira liga ou desliga.", "On the Uno, PWM is only on pins 3, 5, 6, 9, 10 and 11. On others, analogWrite becomes on or off."),
      [("Procure o ~ ao lado do número do pino.", "Look for the ~ next to the pin number."), ("O 7 está na lista 3, 5, 6, 9, 10, 11?", "Is 7 in the list 3, 5, 6, 9, 10, 11?")]),
  ],
  numero(("Uma ventoinha de 5 V deve girar com uns 60 % da força. Que valor vai no analogWrite?", "A 5 V fan should spin at about 60 % strength. What value goes in analogWrite?"), 153,
    ("0,6 × 255 = 153.", "0.6 × 255 = 153."), [("O máximo é 255.", "The maximum is 255."), ("Calcule 60 % de 255.", "Compute 60 % of 255.")], tolerancia=2,
    erros=[(60, 0, ("analogWrite não recebe porcentagem: a escala vai até 255.", "analogWrite doesn't take a percentage: the scale goes to 255."))]),
  [(("PWM", "PWM"), ("Liga e desliga rápido; a média define o efeito.", "Switches on and off fast; the average sets the effect.")),
   (("Ciclo de trabalho", "Duty cycle"), ("Fração do tempo em que o pino fica ligado.", "Fraction of the time the pin is on.")),
   (("analogWrite()", "analogWrite()"), ("PWM de 0 a 255 nos pinos ~.", "PWM from 0 to 255 on ~ pins."))],
  ("PWM: valor ÷ 255 é a fração ligada; tensão média = 5 V × fração. Só nos pinos ~.", "PWM: value ÷ 255 is the fraction on; average voltage = 5 V × fraction. Only on ~ pins."),
  [rev(("analogWrite(pino, 255) deixa o pino:", "analogWrite(pin, 255) leaves the pin:"), [("sempre ligado", "always on"), ("pela metade", "at half"), ("desligado", "off")], 0, ("255 é 100 % do tempo.", "255 is 100 % of the time.")),
   rev(("Média de um PWM a 50 % em 5 V:", "Average of a 50 % PWM at 5 V:"), [("2,5 V", "2.5 V"), ("5 V", "5 V"), ("0,5 V", "0.5 V")], 0, ("5 × 0,5 = 2,5 V.", "5 × 0.5 = 2.5 V."))])

SERVO = lambda ang: ARD([{"pino": "9", "peca": "servo", "angulo": ang, "nome": "SERVO"}])
m06l2 = licao("06-2", ("Fade e servo", "Fade and servo"),
  ("Um laço que acende devagar e um motor que vai ao ângulo pedido.", "A loop that fades in and a motor that goes to the requested angle."),
  [
    ideia(("Acender devagar", "Fading in"), [
      ("Um **for** que sobe o valor do PWM aos pouquinhos faz o LED acender suave. O delay curto em cada passo define a velocidade do fade.",
       "A **for** that raises the PWM value bit by bit makes the LED fade in smoothly. The short delay at each step sets the fade's speed."),
    ], codigo="for (int brilho = 0; brilho <= 255; brilho++) {\n  analogWrite(9, brilho);\n  delay(4);   // 256 passos x 4 ms ≈ 1 s\n}", fig=ARD([{"pino": "9", "peca": "led", "r": 220, "cor": "amarelo"}], {"9": 140})),
    ideia(("O servo entende pulsos", "The servo understands pulses"), [
      ("O **servo** é um motor com engrenagem e sensor de posição. Ele recebe um pulso a cada 20 ms (50 Hz): pulso de ~1 ms vai para um lado, ~2 ms para o outro, 1,5 ms fica no meio.",
       "The **servo** is a motor with gears and a position sensor. It gets a pulse every 20 ms (50 Hz): a ~1 ms pulse goes one way, ~2 ms the other, 1.5 ms stays in the middle."),
      ("A biblioteca **Servo** cuida dos pulsos: **servo.write(90)** manda para 90°.", "The **Servo** library handles the pulses: **servo.write(90)** sends it to 90°."),
    ], fig=SERVO(90), quem="zeca"),
    lacunas(("Complete o fade que apaga o LED aos poucos.", "Complete the fade that dims the LED gradually."),
      "for (int brilho = {{0}}; brilho >= 0; brilho{{1}}) {\n  analogWrite(9, brilho);\n  delay(4);\n}",
      [(["255", "0", "1023"], 0, ("Para apagar, comece do máximo do PWM.", "To dim, start at the PWM maximum.")), (["--", "++"], 0, ("Para descer, o valor diminui a cada volta.", "To go down, the value decreases each pass."))],
      ("Começa em 255 e desce de 1 em 1 até 0.", "Starts at 255 and goes down 1 at a time to 0."),
      [("O máximo do analogWrite é...", "analogWrite's maximum is..."), ("Subir é ++; descer é...", "Going up is ++; going down is...")]),
    escolha(("servo.write(90) deixa o braço do servo:", "servo.write(90) leaves the servo arm:"), [
      op(("No meio do curso", "In the middle of its travel")), op(("Girando sem parar", "Spinning nonstop"), ("Servo comum vai a um ângulo e para; quem gira sem parar é o de rotação contínua.", "A standard servo goes to an angle and stops; nonstop spinning is the continuous-rotation kind.")), op(("No fim do curso", "At the end of its travel"), ("O fim seria 0° ou 180°.", "The end would be 0° or 180°."))],
      0, ("O servo comum vai de 0° a 180°; 90° é o meio.", "A standard servo goes from 0° to 180°; 90° is the middle."),
      [("Qual o curso de um servo comum?", "What's a standard servo's travel?"), ("90 é que fração de 180?", "What fraction of 180 is 90?")], fig=SERVO(90)),
    numero(("O potenciômetro lê 512. Com map(leitura, 0, 1023, 0, 180), qual ângulo vai ao servo?", "The potentiometer reads 512. With map(reading, 0, 1023, 0, 180), what angle goes to the servo?"), 90,
      ("512 × 180 ÷ 1023 = 90,08; map() corta para 90.", "512 × 180 ÷ 1023 = 90.08; map() truncates to 90."),
      [("512 é metade de 1023.", "512 is half of 1023."), ("Metade de 180 é...", "Half of 180 is...")], unidade="°"),
  ],
  escolha(("Uma cancela de estacionamento de maquete usa um servo. Fechada é 0°, aberta é 90°. Ela abre de uma vez e assusta. O que deixa o movimento suave?", "A model parking barrier uses a servo. Closed is 0°, open is 90°. It snaps open and startles people. What makes the motion smooth?"), [
    op(("Um for de 0 a 90 com servo.write e um delay curto em cada passo.", "A for from 0 to 90 with servo.write and a short delay at each step.")), op(("servo.write(90) com um delay bem maior depois dele.", "servo.write(90) with a much longer delay after it."), ("O delay depois não muda a velocidade do movimento.", "A delay afterwards doesn't change the motion's speed.")), op(("analogWrite(9, 90) no pino do servo, devagar.", "analogWrite(9, 90) no pino do servo, devagar."), ("O servo precisa dos pulsos da biblioteca Servo, não de PWM comum.", "The servo needs the Servo library's pulses, not plain PWM."))],
    0, ("É o mesmo fade, agora em ângulos: passos pequenos com pausa curta.", "It's the same fade, now in angles: small steps with a short pause."),
    [("Lembre do fade do LED.", "Remember the LED fade."), ("Troque o brilho pelo ângulo.", "Swap the brightness for the angle.")]),
  [(("Fade", "Fade"), ("Mudar o PWM aos poucos num laço.", "Changing the PWM gradually in a loop.")),
   (("Servo", "Servo"), ("Motor que vai a um ângulo (0° a 180°) comandado por pulsos.", "Motor that goes to an angle (0° to 180°) commanded by pulses.")),
   (("Laço for", "for loop"), ("Repete com um contador: início, condição, passo.", "Repeats with a counter: start, condition, step."))],
  ("Movimento suave = passos pequenos com pausa curta. Servo: servo.write(ângulo) de 0 a 180.", "Smooth motion = small steps with a short pause. Servo: servo.write(angle) from 0 to 180."),
  [rev(("Para apagar um LED aos poucos, o for começa em:", "To dim an LED gradually, the for starts at:"), [("255", "255"), ("0", "0"), ("90", "90")], 0, ("Começa no máximo e desce.", "Start at the maximum and go down.")),
   rev(("servo.write(0) leva o braço:", "servo.write(0) takes the arm:"), [("a um extremo do curso", "to one end of its travel"), ("ao meio do curso", "to the middle of its travel"), ("a girar sem parar", "spinning nonstop")], 0, ("0° é um extremo.", "0° is one end."))])

M06 = mundo(6, ("Pulso", "Pulse"), ("PWM, brilho, fade e servo: o pino que liga e desliga rápido para parecer meio termo.", "PWM, brightness, fade and servo: the pin that switches fast to look like something in between."), [m06l1, m06l2], "pulso")

# ---------------- Mundo 07 · Lógica ----------------
m07l1 = licao("07-1", ("Variáveis e tipos", "Variables and types"),
  ("int, long, float, bool e os limites de cada um no Uno.", "int, long, float, bool and each one's limits on the Uno."),
  [
    ideia(("Caixinhas com tamanho", "Boxes with a size"), [
      ("Uma **variável** guarda um valor com nome. No Uno, **int** tem 16 bits: vai de **−32768 a 32767**. **long** tem 32 bits. **float** guarda números com vírgula. **bool** guarda true ou false.",
       "A **variable** stores a value with a name. On the Uno, **int** is 16 bits: it goes from **−32768 to 32767**. **long** is 32 bits. **float** holds numbers with decimals. **bool** holds true or false."),
      ("**unsigned** tira o sinal e dobra o topo: **unsigned long** vai de 0 a mais de 4 bilhões. É o tipo de **millis()**.",
       "**unsigned** drops the sign and doubles the top: **unsigned long** goes from 0 to over 4 billion. It's the type of **millis()**."),
    ], codigo="const int LED = 13;          // não muda: const\nint leituras = 0;            // -32768 a 32767\nfloat temperatura = 24.5;    // com vírgula (ponto no código)\nbool alarme = false;\nunsigned long antes = 0;     // para guardar millis()", quem="dita"),
    ideia(("= guarda, == compara", "= stores, == compares"), [
      ("**=** coloca um valor na variável. **==** pergunta se dois valores são iguais. Trocar um pelo outro dentro de um **if** é um dos erros mais comuns: **if (x = 5)** guarda 5 em x e é sempre verdadeiro.",
       "**=** puts a value into a variable. **==** asks whether two values are equal. Mixing them up inside an **if** is one of the most common mistakes: **if (x = 5)** stores 5 in x and is always true."),
    ]),
    escolha(("Que tipo usar para guardar o valor de millis()?", "Which type should hold the value of millis()?"), [
      op(("unsigned long", "unsigned long"), mono=True), op(("int", "int"), ("int estoura em 32767 ms: pouco mais de 30 segundos.", "int overflows at 32767 ms: just over 30 seconds."), mono=True), op(("float", "float"), ("float perde precisão com números grandes e é mais lento.", "float loses precision with large numbers and is slower."), mono=True)],
      0, ("millis() devolve unsigned long, que só volta a zero depois de uns 49,7 dias.", "millis() returns unsigned long, which only wraps to zero after about 49.7 days."),
      [("millis() cresce sem parar, em milissegundos.", "millis() keeps growing, in milliseconds."), ("Qual tipo vai mais longe e não tem negativo?", "Which type goes furthest and has no negatives?")]),
    numero(("Num Uno, int x = 32767; x = x + 1; Quanto vale x?", "On an Uno, int x = 32767; x = x + 1; What is x?"), -32768,
      ("O int de 16 bits passa do topo e dá a volta para o menor valor: −32768. Isso se chama estouro (overflow).", "The 16-bit int goes past the top and wraps to the smallest value: −32768. That's called overflow."),
      [("32767 é o maior int do Uno.", "32767 is the Uno's largest int."), ("Passou do topo, ele dá a volta.", "Past the top, it wraps around.")],
      erros=[(32768, 0, ("32768 não cabe num int de 16 bits.", "32768 doesn't fit in a 16-bit int."))]),
    lacunas(("Complete as declarações com o tipo certo.", "Complete the declarations with the right type."),
      "{{0}} LED = 13;\n{{1}} temperatura = 24.5;\n{{2}} ligado = true;",
      [(["const int", "float", "bool"], 0, ("O pino do LED não muda: const int.", "The LED pin doesn't change: const int.")), (["float", "int", "bool"], 0, ("24.5 tem casa decimal: float.", "24.5 has a decimal: float.")), (["bool", "int", "float"], 0, ("true/false é bool.", "true/false is bool."))],
      ("Pino fixo: const int; com vírgula: float; verdadeiro ou falso: bool.", "Fixed pin: const int; with decimals: float; true or false: bool."),
      [("Algum valor nunca muda?", "Does any value never change?"), ("Qual tipo aceita 24.5?", "Which type accepts 24.5?")]),
  ],
  escolha(("O código if (estado = HIGH) { ... } entra no if sempre, mesmo com o botão solto. Por quê?", "The code if (state = HIGH) { ... } always enters the if, even with the button released. Why?"), [
    op(("= guarda HIGH em estado; deveria ser ==.", "= stores HIGH in state; it should be ==.")), op(("HIGH sempre vale zero dentro de um if.", "HIGH is always zero inside an if."), ("HIGH vale 1; o problema é o sinal de igual.", "HIGH is 1; the problem is the equals sign.")), op(("Falta o else depois do if.", "The else after the if is missing."), ("O else não muda a condição.", "The else doesn't change the condition."))],
    0, ("estado = HIGH guarda 1 e a expressão vale 1, verdadeiro. Para comparar, ==.", "state = HIGH stores 1 and the expression is 1, true. To compare, use ==."),
    [("Olhe o sinal dentro do if.", "Look at the sign inside the if."), ("Um igual guarda, dois iguais...", "One equals stores, two equals...")]),
  [(("Variável", "Variable"), ("Nome que guarda um valor de um tipo.", "Name that stores a value of a type.")),
   (("Estouro (overflow)", "Overflow"), ("Passar do limite do tipo e dar a volta.", "Going past the type's limit and wrapping around.")),
   (("const", "const"), ("Valor que não muda depois de declarado.", "Value that doesn't change after it's declared."))],
  ("Escolha o tipo pelo tamanho do valor: int até 32767 no Uno, unsigned long para millis(). Compare com ==.", "Pick the type by the value's size: int up to 32767 on the Uno, unsigned long for millis(). Compare with ==."),
  [rev(("O maior int de um Arduino Uno é:", "The largest int on an Arduino Uno is:"), [("32767", "32767"), ("255", "255"), ("1023", "1023")], 0, ("int de 16 bits.", "16-bit int.")),
   rev(("Para comparar dentro de um if, usa-se:", "To compare inside an if, you use:"), [("==", "=="), ("=", "="), ("=>", "=>")], 0, ("== compara; = guarda.", "== compares; = stores."))])

m07l2 = licao("07-2", ("Decidir e repetir", "Deciding and repeating"),
  ("if/else, for, funções e switch.", "if/else, for, functions and switch."),
  [
    ideia(("Funções dão nome a um pedaço", "Functions name a chunk"), [
      ("Uma **função** junta passos com um nome. Em vez de repetir quatro linhas, você chama **piscar()**. Ela pode receber **parâmetros**, como quantas vezes piscar.",
       "A **function** groups steps under a name. Instead of repeating four lines, you call **blink()**. It can take **parameters**, like how many times to blink."),
    ], codigo="void piscar(int vezes) {\n  for (int i = 0; i < vezes; i++) {\n    digitalWrite(13, HIGH);\n    delay(200);\n    digitalWrite(13, LOW);\n    delay(200);\n  }\n}\n\nvoid loop() {\n  piscar(3);\n  delay(2000);\n}"),
    ideia(("switch escolhe entre vários casos", "switch picks between several cases"), [
      ("Quando uma variável pode ter vários valores, **switch** fica mais claro que muitos if. Cada **case** termina com **break**, senão a execução cai no próximo.",
       "When a variable can take several values, **switch** reads better than many ifs. Each **case** ends with **break**, or execution falls into the next one."),
    ], codigo="switch (modo) {\n  case 0: digitalWrite(13, LOW);  break;\n  case 1: digitalWrite(13, HIGH); break;\n  case 2: piscar(1);              break;\n}", quem="zeca"),
    numero(("Quantas vezes o corpo de for (int i = 0; i < 5; i++) roda?", "How many times does the body of for (int i = 0; i < 5; i++) run?"), 5,
      ("i vale 0, 1, 2, 3 e 4: cinco voltas. Em 5, a condição i < 5 falha.", "i takes 0, 1, 2, 3 and 4: five passes. At 5, the condition i < 5 fails."),
      [("Liste os valores de i.", "List i's values."), ("O 5 entra?", "Does 5 get in?")],
      erros=[(6, 0, ("O 5 não entra: a condição é i < 5.", "5 doesn't get in: the condition is i < 5.")), (4, 0, ("Conte também o 0.", "Count the 0 too."))]),
    lacunas(("Complete a função que pisca o LED tantas vezes quanto pedido.", "Complete the function that blinks the LED as many times as asked."),
      "void piscar(int vezes) {\n  for (int i = 0; i {{0}} vezes; i++) {\n    digitalWrite(13, HIGH);\n    delay(200);\n    digitalWrite(13, LOW);\n    delay(200);\n  }\n}\n\nvoid loop() {\n  {{1}}(3);\n}",
      [(["<", "<=", ">"], 0, ("Com <=, começando em 0, seriam vezes + 1 piscadas.", "With <=, starting at 0, you'd get times + 1 blinks.")), (["piscar", "loop", "vezes"], 0, ("Chame a função pelo nome dela.", "Call the function by its name."))],
      ("i < vezes, começando em 0, dá exatamente vezes voltas.", "i < times, starting at 0, gives exactly times passes."),
      [("Começando do 0, qual comparação dá o número certo de voltas?", "Starting at 0, which comparison gives the right number of passes?"), ("Como se chama a função?", "What's the function called?")]),
    escolha(("Num switch, o case 1 não tem break. O que acontece quando modo vale 1?", "In a switch, case 1 has no break. What happens when mode is 1?"), [
      op(("Roda o case 1 e continua no case 2.", "It runs case 1 and continues into case 2.")), op(("Roda só o case 1 e sai do switch.", "It runs only case 1 and leaves the switch."), ("Sem break, ele não para no fim do case.", "Without break, it doesn't stop at the end of the case.")), op(("Dá erro e o sketch não compila.", "It errors and the sketch won't compile."), ("Compila; é um comportamento permitido, só costuma ser engano.", "It compiles; it's allowed behaviour, just usually a mistake."))],
      0, ("Sem break, a execução cai no próximo case.", "Without break, execution falls into the next case."),
      [("O que o break faz?", "What does break do?"), ("Sem ele, onde a execução vai parar?", "Without it, where does execution stop?")]),
  ],
  escolha(("Uma estação tem 3 modos (medir, enviar, dormir) guardados num número. Qual estrutura deixa o código mais claro?", "A station has 3 modes (measure, send, sleep) stored in a number. Which structure makes the code clearest?"), [
    op(("switch com um case por modo, cada um com break.", "switch with one case per mode, each with break.")), op(("Três for seguidos, um para cada modo.", "Three fors in a row, one for each mode."), ("for repete; aqui é preciso escolher.", "for repeats; here you need to choose.")), op(("Um único if sem else para os três modos.", "A single if with no else for all three modes."), ("Um if só não cobre três modos.", "A single if doesn't cover three modes."))],
    0, ("switch é feito para escolher entre vários valores de uma variável.", "switch is made for choosing between several values of one variable."),
    [("É repetir ou escolher?", "Is it repeating or choosing?"), ("Qual estrutura escolhe entre muitos casos?", "Which structure picks between many cases?")]),
  [(("Função", "Function"), ("Passos agrupados com nome, que podem receber parâmetros.", "Named group of steps that can take parameters.")),
   (("switch/case", "switch/case"), ("Escolhe um bloco pelo valor de uma variável; break encerra cada caso.", "Picks a block by a variable's value; break ends each case.")),
   (("for", "for"), ("Repete com contador.", "Repeats with a counter."))],
  ("for (i = 0; i < n; i++) roda n vezes. Em switch, termine cada case com break.", "for (i = 0; i < n; i++) runs n times. In switch, end each case with break."),
  [rev(("for (int i = 0; i < 3; i++) roda:", "for (int i = 0; i < 3; i++) runs:"), [("3 vezes", "3 times"), ("4 vezes", "4 times"), ("2 vezes", "2 times")], 0, ("i = 0, 1, 2.", "i = 0, 1, 2.")),
   rev(("Num case sem break, a execução:", "In a case without break, execution:"), [("segue para o próximo case", "carries on into the next case"), ("para ali e sai do switch", "stops there and leaves the switch"), ("volta ao começo do switch", "goes back to the start of the switch")], 0, ("É o fall-through.", "That's fall-through."))])

M07 = mundo(7, ("Lógica", "Logic"), ("C/C++ do Arduino: tipos, decisões, repetições e funções.", "Arduino C/C++: types, decisions, repetition and functions."), [m07l1, m07l2], "logica")

# ---------------- Mundo 08 · Tempo ----------------
TEMPO_DELAY = {"tipo": "tempo", "total": 2000, "faixas": [
  {"nome": "delay", "blocos": [[0, 50, "", "luz"], [50, 1050, "delay(1000)", "trava"], [1050, 1100, "", "luz"], [1100, 2000, "delay(1000)", "trava"]]},
  {"nome": "millis", "blocos": [[0, 1000, "LED aceso", "luz"]]},
  {"nome": "botão", "blocos": [[300, 340, "", "luz"]]}]}
SEMAFORO = {"tipo": "estados", "nos": ["VERDE", "AMARELO", "VERMELHO"], "setas": [[0, 1, "5 s"], [1, 2, "2 s"], [2, 0, "5 s"]], "atual": 0}
m08l1 = licao("08-1", ("O problema do delay", "The trouble with delay"),
  ("Por que delay() trava tudo e como millis() resolve.", "Why delay() freezes everything and how millis() fixes it."),
  [
    ideia(("Enquanto espera, a placa não escuta", "While waiting, the board doesn't listen"), [
      ("**delay(1000)** congela a placa por um segundo: ela não lê botão, não atualiza tela, não faz mais nada. Se alguém apertar o botão nesse meio tempo, o aperto se perde.",
       "**delay(1000)** freezes the board for a second: it doesn't read buttons, update screens or do anything else. If someone presses the button meanwhile, the press is lost."),
      ("Na linha do tempo, os blocos vermelhos são a placa travada. O aperto aos 300 ms cai bem no meio de um.", "On the timeline, the red blocks are the frozen board. The press at 300 ms lands right in the middle of one."),
    ], fig=TEMPO_DELAY),
    ideia(("Olhar o relógio em vez de dormir", "Checking the clock instead of sleeping"), [
      ("**millis()** diz há quantos milissegundos a placa ligou. Em vez de esperar, o loop **confere o relógio**: se já passou o intervalo desde a última vez, faz a tarefa e anota a hora. Senão, segue adiante e cuida do resto.",
       "**millis()** says how many milliseconds since the board powered up. Instead of waiting, the loop **checks the clock**: if the interval has passed since last time, it does the task and notes the time. Otherwise it moves on and handles everything else."),
    ], codigo="unsigned long antes = 0;\nbool aceso = false;\n\nvoid loop() {\n  if (millis() - antes >= 500) {   // já deu meio segundo?\n    antes = millis();\n    aceso = !aceso;\n    digitalWrite(13, aceso);\n  }\n  lerBotao();   // roda em toda volta, sem travar\n}", quem="dita"),
    escolha(("Com delay(1000) no loop, alguém aperta o botão aos 300 ms por 40 ms. A placa percebe?", "With delay(1000) in the loop, someone presses the button at 300 ms for 40 ms. Does the board notice?"), [
      op(("Não: ela está presa no delay e o aperto acaba antes.", "No: it's stuck in the delay and the press is over before it's done.")), op(("Sim: o delay guarda o aperto e entrega depois.", "Yes: delay stores the press and hands it over later."), ("delay não guarda nada; ele só espera.", "delay stores nothing; it just waits.")), op(("Sim, mas só percebe com 1 segundo de atraso.", "Yes, but it only notices 1 second late."), ("Quando o delay termina, o botão já foi solto.", "By the time the delay ends, the button was released."))],
      0, ("Travada no delay, a placa só lê o botão de novo aos 1000 ms. O aperto acabou aos 340.", "Stuck in delay, the board only reads the button again at 1000 ms. The press ended at 340."),
      [("Olhe a faixa do botão na linha do tempo.", "Look at the button's lane on the timeline."), ("O que a placa está fazendo aos 300 ms?", "What is the board doing at 300 ms?")], fig=TEMPO_DELAY),
    lacunas(("Complete o pisca sem travar: troca o LED a cada 500 ms.", "Complete the non-blocking blink: toggle the LED every 500 ms."),
      "unsigned long antes = 0;\n\nvoid loop() {\n  if ({{0}} - antes >= {{1}}) {\n    antes = {{2}};\n    aceso = !aceso;\n    digitalWrite(13, aceso);\n  }\n}",
      [(["millis()", "delay(500)", "antes"], 0), (["500", "1000", "0"], 0), (["millis()", "0", "500"], 0, ("Anote a hora atual: a próxima conta parte dela.", "Note the current time: the next count starts from it."))],
      ("Se millis() − antes passou de 500, anota a nova hora em antes e troca o LED.", "If millis() − before is past 500, store the new time in before and toggle the LED."),
      [("Que função dá a hora atual em ms?", "Which function gives the current time in ms?"), ("Depois de agir, a última vez vira agora.", "After acting, last time becomes now.")]),
    numero(("millis() volta a zero depois de quantos dias, aproximadamente?", "millis() wraps back to zero after roughly how many days?"), 49.7,
      ("unsigned long vai até 4.294.967.295 ms ≈ 49,7 dias.", "unsigned long goes up to 4,294,967,295 ms ≈ 49.7 days."),
      [("O topo de unsigned long é cerca de 4,29 bilhões.", "The top of unsigned long is about 4.29 billion."), ("Divida por 1000 × 60 × 60 × 24.", "Divide by 1000 × 60 × 60 × 24.")], tolerancia=.2),
  ],
  escolha(("Depois de 49,7 dias, millis() volta a zero. A conta millis() − antes >= 500 continua funcionando?", "After 49.7 days, millis() wraps to zero. Does millis() − before >= 500 keep working?"), [
    op(("Sim: a subtração sem sinal dá a volta junto.", "Yes: unsigned subtraction wraps around too.")), op(("Não: a conta fica negativa e trava a placa.", "No: the result goes negative and freezes the board."), ("Com unsigned long e subtração, não trava.", "With unsigned long and subtraction, it doesn't freeze.")), op(("Só se a placa for reiniciada no dia certo.", "Only if the board is reset on the right day."), ("Não precisa reiniciar: a conta já é segura.", "No reset needed: the maths is already safe."))],
    0, ("É por isso que se escreve millis() − antes >= intervalo, e não millis() >= antes + intervalo: a subtração entre unsigned long continua certa na virada.", "That's why you write millis() − before >= interval, not millis() >= before + interval: subtraction between unsigned longs stays correct at the wrap."),
    [("Pense nos números de um relógio que dá a volta.", "Think of a clock's numbers wrapping around."), ("A diferença entre 2 e 58 num relógio de 60 é...", "The difference between 2 and 58 on a 60 clock is...")]),
  [(("millis()", "millis()"), ("Milissegundos desde que a placa ligou (unsigned long).", "Milliseconds since the board powered up (unsigned long).")),
   (("Código não bloqueante", "Non-blocking code"), ("Confere o relógio em vez de esperar, e segue cuidando do resto.", "Checks the clock instead of waiting, and keeps handling everything else.")),
   (("delay()", "delay()"), ("Espera parada: a placa não faz mais nada.", "A frozen wait: the board does nothing else."))],
  ("Sem travar: if (millis() − antes >= intervalo) { antes = millis(); tarefa(); }", "Without blocking: if (millis() − before >= interval) { before = millis(); task(); }"),
  [rev(("Durante delay(1000), a placa:", "During delay(1000), the board:"), [("não faz mais nada", "does nothing else"), ("lê os botões", "reads the buttons"), ("dorme e economiza muito", "sleeps and saves a lot")], 0, ("delay só espera.", "delay just waits.")),
   rev(("Para guardar millis(), use:", "To store millis(), use:"), [("unsigned long", "unsigned long"), ("int", "int"), ("bool", "bool")], 0, ("É o tipo que millis() devolve.", "It's the type millis() returns."))])

m08l2 = licao("08-2", ("Semáforo sem travar", "A traffic light that doesn't freeze"),
  ("Estados e tempos com millis(): duas tarefas ao mesmo tempo.", "States and timings with millis(): two tasks at once."),
  [
    ideia(("Um semáforo é uma sequência de estados", "A traffic light is a sequence of states"), [
      ("O semáforo da trilha tem três **estados**: VERDE, AMARELO e VERMELHO. Cada um dura um tempo e passa para o próximo. Guardamos o estado atual numa variável e a hora em que ele começou.",
       "The trail's traffic light has three **states**: GREEN, YELLOW and RED. Each one lasts a while and moves to the next. We store the current state in a variable and the time it started."),
    ], fig=SEMAFORO),
    ideia(("Duas tarefas, um loop", "Two tasks, one loop"), [
      ("Com millis(), o mesmo loop cuida do semáforo **e** do botão de pedestre. Cada tarefa olha o próprio relógio; nenhuma espera parada.",
       "With millis(), the same loop handles the traffic light **and** the pedestrian button. Each task checks its own clock; none waits frozen."),
    ], codigo="void loop() {\n  if (estado == VERDE && millis() - inicio >= 5000) {\n    estado = AMARELO;\n    inicio = millis();\n  }\n  // ... AMARELO → VERMELHO → VERDE\n  if (digitalRead(BOTAO) == LOW) pedido = true;   // sempre atento\n}", quem="zeca"),
    ordenar(("Ponha em ordem o ciclo do semáforo.", "Put the traffic light cycle in order."), [
      ("VERDE por 5 s", "GREEN for 5 s"), ("AMARELO por 2 s", "YELLOW for 2 s"), ("VERMELHO por 5 s", "RED for 5 s"), ("Volta ao VERDE", "Back to GREEN")],
      ("Verde, amarelo, vermelho, e o ciclo recomeça.", "Green, yellow, red, and the cycle starts over."),
      [("O amarelo avisa que vai fechar.", "Yellow warns it's about to close."), ("Depois do vermelho...", "After red...")], fig=SEMAFORO),
    lacunas(("Complete a passagem de AMARELO para VERMELHO depois de 2 s.", "Complete the move from YELLOW to RED after 2 s."),
      "if (estado == AMARELO && millis() - inicio >= {{0}}) {\n  estado = {{1}};\n  inicio = {{2}};\n}",
      [(["2000", "2", "5000"], 0, ("millis conta em milissegundos: 2 s = 2000.", "millis counts in milliseconds: 2 s = 2000.")), (["VERMELHO", "VERDE", "AMARELO"], 0), (["millis()", "0", "2000"], 0, ("O novo estado começa agora: anote millis().", "The new state starts now: store millis()."))],
      ("Depois de 2000 ms em AMARELO, vira VERMELHO e anota a hora do início.", "After 2000 ms in YELLOW, it becomes RED and notes the start time."),
      [("2 segundos em ms.", "2 seconds in ms."), ("Ao trocar de estado, o relógio do estado recomeça.", "When the state changes, the state's clock restarts.")],
      fig={**SEMAFORO, "atual": 1}, figOk={**SEMAFORO, "atual": 2}),
    escolha(("Se o semáforo usasse delay(5000) no verde, o que aconteceria com o botão de pedestre?", "If the traffic light used delay(5000) on green, what would happen to the pedestrian button?"), [
      op(("Ficaria ignorado por até 5 s.", "It would be ignored for up to 5 s.")), op(("Funcionaria igual.", "It would work the same."), ("Durante o delay a placa não lê nada.", "During delay the board reads nothing.")), op(("O verde duraria menos.", "Green would last less."), ("O delay só faria esperar o tempo cheio.", "The delay would just wait the full time."))],
      0, ("Com delay, o botão só seria lido entre uma espera e outra.", "With delay, the button would only be read between one wait and the next."),
      [("Lembre da linha do tempo do delay.", "Remember the delay timeline."), ("O que a placa faz enquanto espera?", "What does the board do while waiting?")]),
  ],
  escolha(("Uma estufa precisa ligar a bomba por 15 s a cada 10 min e, ao mesmo tempo, mostrar a temperatura na tela a cada segundo. Como?", "A greenhouse must run the pump for 15 s every 10 min and, at the same time, show the temperature on screen every second. How?"), [
    op(("Dois relógios com millis(): um para a bomba, outro para a tela.", "Two clocks with millis(): one for the pump, one for the screen.")), op(("delay(600000) para a espera e depois delay(15000).", "delay(600000) for the wait, then delay(15000)."), ("Com delay, a tela ficaria parada por 10 minutos.", "With delay, the screen would be frozen for 10 minutes.")), op(("Duas placas ligadas, uma para cada tarefa.", "Two linked boards, one for each task."), ("Funciona, mas é desperdício: uma placa dá conta com millis().", "It works but it's wasteful: one board handles it with millis()."))],
    0, ("Cada tarefa com seu antes e seu intervalo, no mesmo loop. É o semáforo de novo.", "Each task with its own before and interval, in the same loop. It's the traffic light again."),
    [("Duas tarefas, tempos diferentes, sem travar.", "Two tasks, different timings, no freezing."), ("Quantas variáveis antes você precisa?", "How many before variables do you need?")]),
  [(("Estado", "State"), ("Em que fase o sistema está agora.", "Which phase the system is in now.")),
   (("Transição", "Transition"), ("Mudança de um estado para outro, por tempo ou evento.", "Change from one state to another, by time or event.")),
   (("Multitarefa cooperativa", "Cooperative multitasking"), ("Várias tarefas no mesmo loop, cada uma olhando seu relógio.", "Several tasks in the same loop, each checking its own clock."))],
  ("Guarde o estado e a hora em que ele começou; troque quando millis() − inicio passar do tempo. Nada de delay.", "Store the state and when it started; switch when millis() − start passes the time. No delay."),
  [rev(("Ao trocar de estado, você deve:", "When switching state, you should:"), [("anotar inicio = millis()", "store start = millis()"), ("chamar delay", "call delay"), ("reiniciar a placa", "reset the board")], 0, ("O relógio do novo estado começa agora.", "The new state's clock starts now.")),
   rev(("Duas tarefas com tempos diferentes pedem:", "Two tasks with different timings need:"), [("um relógio (antes) para cada", "one clock (before) each"), ("dois delays seguidos", "two delays in a row"), ("um for que conte os dois", "a for that counts both")], 0, ("Cada tarefa confere o próprio relógio.", "Each task checks its own clock."))])

M08 = mundo(8, ("Tempo", "Time"), ("millis() e código que não trava: semáforo, botão e tela ao mesmo tempo.", "millis() and code that doesn't freeze: traffic light, button and screen at once."), [m08l1, m08l2], "tempo")

MUNDOS = [M04, M05, M06, M07, M08]
