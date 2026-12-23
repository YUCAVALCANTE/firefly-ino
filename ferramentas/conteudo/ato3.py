"""Ato III · Investigação de falhas (mata): 09 Sensores, 10 Movimento, 11 Tela, 12 Comunicação, 13 Memória."""
from base import *

ARD = lambda lig, estado=None, placa=None: {"tipo": "arduino", "placa": placa, "ligacoes": lig, "estado": estado or {}}
SER = lambda linhas, baud=9600, placa=None: {"tipo": "serial", "linhas": linhas, "baud": baud, "placa": placa}

# ---------------- Mundo 09 · Sensores ----------------
m09l1 = licao("09-1", ("Sensores de ambiente", "Environment sensors"),
  ("Do fenômeno ao número: faixa, precisão e leituras suspeitas.", "From phenomenon to number: range, accuracy and suspicious readings."),
  [
    ideia(("Sensor traduz o mundo em sinal", "A sensor translates the world into a signal"), [
      ("Um **sensor** transforma algo físico (calor, luz, umidade) em sinal elétrico. Uns dão **tensão analógica**, como o **LM35**: 10 mV por °C. Outros mandam o número pronto por um **protocolo digital**, como o **DHT22**, que mede temperatura e umidade num fio só.",
       "A **sensor** turns something physical (heat, light, humidity) into an electrical signal. Some give an **analog voltage**, like the **LM35**: 10 mV per °C. Others send the number ready-made over a **digital protocol**, like the **DHT22**, which measures temperature and humidity over a single wire."),
      ("Antes de confiar, leia a **folha de dados** (datasheet): **faixa** (o DHT22 vai de −40 a 80 °C) e **precisão** (±0,5 °C). Fora disso, o número não vale.",
       "Before trusting it, read the **datasheet**: **range** (the DHT22 goes from −40 to 80 °C) and **accuracy** (±0.5 °C). Outside that, the number isn't worth much."),
    ], fig=ARD([{"pino": "4", "peca": "dht", "nome": "DHT22"}], {"4": 1})),
    ideia(("Leitura estranha é pista", "A strange reading is a clue"), [
      ("Valores impossíveis contam histórias: **0** sempre ou **NaN** (não é número), como no DHT22, e **85 °C** fixo ou **−127**, típicos do **DS18B20** (outro sensor digital de temperatura), costumam ser fio solto, sensor sem alimentação, biblioteca errada ou leitura rápida demais. O DHT22 só aguenta **uma leitura a cada 2 s**.",
       "Impossible values tell stories: always **0** or **NaN** (not a number), as with the DHT22, and a fixed **85 °C** or **−127**, typical of the **DS18B20** (another digital temperature sensor), usually mean a loose wire, an unpowered sensor, the wrong library or reading too fast. The DHT22 only handles **one reading every 2 s**."),
    ], fig=SER(["Temperatura: 24.5 C", "Temperatura: 24.6 C", "Temperatura: nan", "Temperatura: nan"]), quem="dita"),
    numero(("O LM35 dá 10 mV por °C. Com 0,25 V na saída, qual a temperatura?", "The LM35 gives 10 mV per °C. With 0.25 V at the output, what's the temperature?"), 25,
      ("0,25 V = 250 mV; 250 ÷ 10 = 25 °C.", "0.25 V = 250 mV; 250 ÷ 10 = 25 °C."),
      [("Passe volts para milivolts.", "Convert volts to millivolts."), ("Cada 10 mV é 1 °C.", "Each 10 mV is 1 °C.")], unidade="°C",
      erros=[(2.5, .01, ("Faltou passar para milivolts: 0,25 V = 250 mV.", "You forgot to convert to millivolts: 0.25 V = 250 mV."))]),
    escolha(("O monitor serial mostra nan depois de algumas leituras boas. O código lê o DHT22 a cada 200 ms. Qual a suspeita principal?", "The serial monitor shows nan after a few good readings. The code reads the DHT22 every 200 ms. What's the main suspect?"), [
      op(("Leitura rápida demais: o DHT22 precisa de 2 s entre leituras.", "Reading too fast: the DHT22 needs 2 s between readings.")), op(("A temperatura caiu muito e saiu da faixa.", "The temperature dropped a lot and left the range."), ("Frio daria um número, não nan.", "Cold would give a number, not nan.")), op(("O monitor serial está com defeito na leitura.", "The serial monitor is faulty at reading."), ("O monitor só mostra o que a placa manda.", "The monitor only shows what the board sends."))],
      0, ("Respeitar o tempo mínimo do sensor (com millis, sem delay!) resolve.", "Respecting the sensor's minimum interval (with millis, not delay!) fixes it."),
      [("O que a folha de dados diz sobre o intervalo?", "What does the datasheet say about the interval?"), ("200 ms é bem menos que 2 s.", "200 ms is much less than 2 s.")],
      fig=SER(["Temperatura: 24.5 C", "Temperatura: 24.6 C", "Temperatura: nan", "Temperatura: nan"])),
    escolha(("Dois sensores iguais, lado a lado, marcam 24,1 °C e 25,3 °C. A folha diz ±0,5 °C. O que fazer?", "Two identical sensors side by side read 24.1 °C and 25.3 °C. The datasheet says ±0.5 °C. What do you do?"), [
      op(("Calibrar cada um contra uma referência.", "Calibrate each one against a reference.")), op(("Tirar a média dos dois e usar essa.", "Average the two and use that."), ("A média esconde que um dos dois, ou ambos, está fora da precisão.", "The average hides that one, or both, are outside the accuracy.")), op(("Jogar os dois fora e comprar outros.", "Throw both away and buy new ones."), ("Um ajuste simples costuma resolver.", "A simple offset usually fixes it."))],
      0, ("A diferença de 1,2 °C passa da precisão somada. Calibração com referência corrige o desvio.", "The 1.2 °C gap is more than the combined accuracy. Calibrating against a reference corrects the offset."),
      [("±0,5 °C cada: até onde pode ir a diferença?", "±0.5 °C each: how big can the gap be?"), ("Como se corrige um desvio fixo?", "How do you correct a fixed offset?")]),
    ordenar(("Ordene a investigação de uma leitura impossível.", "Order the investigation of an impossible reading."), [
      ("Conferir alimentação e GND do sensor", "Check the sensor's power and GND"),
      ("Conferir o fio de dados e o pino no código", "Check the data wire and the pin in the code"),
      ("Conferir a biblioteca e o modelo (DHT11 ou DHT22)", "Check the library and the model (DHT11 or DHT22)"),
      ("Conferir o intervalo entre leituras", "Check the interval between readings"),
      ("Comparar com uma referência", "Compare with a reference")],
      ("Do mais físico ao mais sutil: energia, fio, software, tempo, calibração.", "From the most physical to the most subtle: power, wire, software, timing, calibration."),
      [("Sem energia, nada mais importa.", "Without power, nothing else matters."), ("A referência é o último teste.", "The reference is the last test.")]),
  ],
  escolha(("Uma balança de cozinha com célula de carga mostra 3 g sem nada em cima. O que é isso?", "A kitchen scale with a load cell shows 3 g with nothing on it. What is that?"), [
    op(("Um desvio de zero, que se corrige com a tara.", "A zero offset, fixed with a tare.")), op(("Ruído aleatório que não tem como corrigir.", "Random noise there's no way to fix."), ("Um valor parado em 3 g é desvio fixo, não ruído.", "A value stuck at 3 g is a fixed offset, not noise.")), op(("A balança está medindo o peso do ar.", "The scale is weighing the air above it."), ("O ar não pesa 3 g em cima do prato.", "Air doesn't weigh 3 g on the pan."))],
    0, ("É a mesma calibração do termômetro: um ajuste fixo, aqui chamado tara.", "It's the same calibration as the thermometer: a fixed offset, here called tare."),
    [("O erro é fixo ou varia?", "Is the error fixed or does it vary?"), ("Como se corrige um desvio fixo?", "How do you correct a fixed offset?")]),
  [(("Folha de dados", "Datasheet"), ("Documento do fabricante com faixa, precisão e ligações.", "Maker's document with range, accuracy and wiring.")),
   (("Precisão", "Accuracy"), ("Quanto a leitura pode errar, como ±0,5 °C.", "How far the reading can be off, like ±0.5 °C.")),
   (("Calibração", "Calibration"), ("Comparar com referência e ajustar o desvio.", "Comparing with a reference and adjusting the offset."))],
  ("Leitura impossível é pista: confira energia, fio, biblioteca, intervalo e referência, nessa ordem.", "An impossible reading is a clue: check power, wire, library, interval and reference, in that order."),
  [rev(("O DHT22 aceita ler no máximo:", "The DHT22 can be read at most:"), [("uma vez a cada 2 s", "once every 2 s"), ("mil vezes por segundo", "a thousand times a second"), ("uma vez por hora", "once an hour")], 0, ("Mais rápido que isso, ele devolve erro (nan).", "Faster than that, it returns an error (nan).")),
   rev(("LM35 com 0,30 V marca:", "An LM35 at 0.30 V reads:"), [("30 °C", "30 °C"), ("3 °C", "3 °C"), ("300 °C", "300 °C")], 0, ("300 mV ÷ 10 mV/°C.", "300 mV ÷ 10 mV/°C."))])

RUIDO = {"tipo": "grafico", "pontos": [32, 31, 33, 32, 31, 180, 32, 33, 31, 32, 33, 32], "titulo": "distância (cm)", "destaque": [5], "min": 0, "max": 200}
m09l2 = licao("09-2", ("Distância e presença", "Distance and presence"),
  ("Ultrassom, eco, ruído e filtro.", "Ultrasound, echo, noise and filtering."),
  [
    ideia(("O eco mede a distância", "The echo measures distance"), [
      ("O **HC-SR04** solta um apito de ultrassom e mede quanto tempo o **eco** leva para voltar. O som anda uns **343 m/s** (0,0343 cm por microssegundo) e faz ida e volta, então: **distância = tempo × 0,0343 ÷ 2**.",
       "The **HC-SR04** sends an ultrasonic chirp and measures how long the **echo** takes to return. Sound travels about **343 m/s** (0.0343 cm per microsecond) and goes there and back, so: **distance = time × 0.0343 ÷ 2**."),
    ], fig={"tipo": "robo", "obstaculo": True, "distancia": "20 cm"}),
    ideia(("Um ponto fora da curva", "An outlier"), [
      ("Sensores erram de vez em quando: um eco perdido, um reflexo torto. No gráfico, um pico de 180 cm no meio de leituras de 32 cm. Em vez de confiar em uma leitura, use a **mediana** das últimas 5: o pico some.",
       "Sensors slip now and then: a lost echo, a skewed reflection. On the chart, a 180 cm spike in the middle of 32 cm readings. Instead of trusting one reading, use the **median** of the last 5: the spike disappears."),
    ], fig=RUIDO, quem="zeca"),
    numero(("O eco voltou em 1166 µs. Qual a distância, em cm?", "The echo came back in 1166 µs. What's the distance, in cm?"), 20,
      ("1166 × 0,0343 ÷ 2 ≈ 20 cm.", "1166 × 0.0343 ÷ 2 ≈ 20 cm."),
      [("Multiplique o tempo por 0,0343.", "Multiply the time by 0.0343."), ("Não esqueça de dividir por 2: ida e volta.", "Don't forget to divide by 2: there and back.")], unidade="cm", tolerancia=.3,
      erros=[(40, .3, ("Esse é o caminho de ida e volta. Divida por 2.", "That's the round trip. Divide by 2."))]),
    escolha(("Qual filtro tira o pico de 180 cm sem atrasar muito a leitura?", "Which filter removes the 180 cm spike without delaying the reading much?"), [
      op(("Mediana das últimas 5 leituras", "Median of the last 5 readings")), op(("Média das últimas 5 leituras", "Average of the last 5 readings"), ("Na média, o 180 puxa tudo para cima: dá uns 61 cm.", "In the average, the 180 drags everything up: about 61 cm.")), op(("Usar só a leitura mais alta", "Use only the highest reading"), ("Isso escolheria justamente o pico.", "That would pick exactly the spike."))],
      0, ("A mediana ordena e pega o do meio: um pico isolado nunca fica no meio.", "The median sorts and takes the middle one: an isolated spike is never in the middle."),
      [("Qual medida resiste a um valor extremo?", "Which measure resists an extreme value?"), ("Ordene 31, 32, 180, 32, 33 e pegue o do meio.", "Sort 31, 32, 180, 32, 33 and take the middle one.")], fig=RUIDO),
    escolha(("O sensor PIR, de presença, mostra HIGH por alguns segundos e volta a LOW. O que ele detectou?", "The PIR presence sensor shows HIGH for a few seconds and goes back to LOW. What did it detect?"), [
      op(("Movimento de algo quente, como um bicho ou uma pessoa.", "Movement of something warm, like an animal or a person.")), op(("A distância até a parede mais próxima.", "The distance to the nearest wall."), ("Isso é o ultrassom; o PIR só diz se houve movimento.", "That's ultrasound; the PIR only says whether there was movement.")), op(("A luz do dia entrando pela janela.", "Daylight coming through the window."), ("O PIR enxerga infravermelho do calor, não a luz do dia.", "The PIR sees infrared from heat, not daylight."))],
      0, ("O PIR percebe a mudança de calor no campo de visão e responde com um pulso digital.", "The PIR senses changing heat in its field of view and answers with a digital pulse."),
      [("PIR = infravermelho passivo.", "PIR = passive infrared."), ("O que emite infravermelho e se move?", "What gives off infrared and moves?")],
      fig=ARD([{"pino": "7", "peca": "pir", "nome": "PIR"}], {"7": 1})),
    lacunas(("Complete o cálculo de distância do HC-SR04.", "Complete the HC-SR04 distance calculation."),
      "long tempo = pulseIn(ECO, HIGH);      // em microssegundos\nfloat cm = tempo * {{0}} / {{1}};",
      [(["0.0343", "343", "1166"], 0, ("343 é em m/s; o tempo está em µs e queremos cm: 0,0343.", "343 is in m/s; time is in µs and we want cm: 0.0343.")), (["2", "1", "10"], 0, ("O som vai e volta: divida por 2.", "Sound goes there and back: divide by 2."))],
      ("cm = µs × 0,0343 ÷ 2.", "cm = µs × 0.0343 ÷ 2."),
      [("Velocidade do som em cm por µs.", "Speed of sound in cm per µs."), ("Ida e volta.", "There and back.")]),
  ],
  escolha(("Um sensor de nível de caixa d'água às vezes mostra a caixa vazia por um instante, com a caixa cheia. A boia não mexeu. O que você aplica?", "A water-tank level sensor sometimes shows the tank empty for an instant, while it's full. The float didn't move. What do you apply?"), [
    op(("Mediana de várias leituras antes de decidir.", "A median of several readings before deciding.")), op(("Um alarme a cada leitura vazia.", "An alarm on every empty reading."), ("Daria alarme falso a cada pico.", "It would raise a false alarm at every spike.")), op(("Média só com os valores mais altos.", "An average of only the highest values."), ("Não existe essa média; e o pico ainda puxaria o resultado.", "That's not a real average; and the spike would still drag the result."))],
    0, ("Mesmo caso do ultrassom: leitura isolada estranha → filtro de mediana.", "Same case as the ultrasound: an odd isolated reading → median filter."),
    [("Lembre do pico de 180 cm.", "Remember the 180 cm spike."), ("Qual filtro ignora um valor isolado?", "Which filter ignores an isolated value?")]),
  [(("Eco", "Echo"), ("O som que volta depois de bater no obstáculo.", "The sound that returns after hitting the obstacle.")),
   (("Mediana", "Median"), ("O valor do meio depois de ordenar; resiste a picos.", "The middle value after sorting; resists spikes.")),
   (("PIR", "PIR"), ("Sensor de movimento por infravermelho do calor.", "Motion sensor using infrared from heat."))],
  ("Distância por eco: µs × 0,0343 ÷ 2. Leitura com picos: use a mediana de várias.", "Distance by echo: µs × 0.0343 ÷ 2. Spiky readings: use the median of several."),
  [rev(("Para tirar um pico isolado, é melhor:", "To remove an isolated spike, it's better to use:"), [("a mediana", "the median"), ("a média", "the average"), ("o máximo", "the maximum")], 0, ("O pico nunca fica no meio.", "The spike is never in the middle.")),
   rev(("No ultrassom, a divisão por 2 é porque:", "In ultrasound, dividing by 2 is because:"), [("o som vai e volta", "sound goes there and back"), ("o sensor tem 2 olhos", "the sensor has 2 eyes"), ("a placa é de 2 núcleos", "the board has 2 cores")], 0, ("O tempo medido é ida e volta.", "The measured time is the round trip."))])

M09 = mundo(9, ("Sensores", "Sensors"), ("Temperatura, umidade, distância e presença: ler o mundo e desconfiar do número estranho.", "Temperature, humidity, distance and presence: reading the world and doubting the odd number."), [m09l1, m09l2], "sensores")

# ---------------- Mundo 10 · Movimento ----------------
MOTOR_DRV = {"tipo": "esquema", "modelo": "motor"}
m10l1 = licao("10-1", ("Nunca direto no pino", "Never straight to the pin"),
  ("Corrente de motor, transistor como chave e o diodo de proteção.", "Motor current, the transistor as a switch and the protection diode."),
  [
    ideia(("O pino é um fio fino", "The pin is a thin wire"), [
      ("Um pino do Uno fornece uns **20 mA**. Um motorzinho DC puxa **centenas de mA** ao partir. Ligado direto no pino, ele não gira direito e ainda pode danificar a placa.",
       "An Uno pin supplies about **20 mA**. A small DC motor draws **hundreds of mA** when starting. Wired straight to the pin, it won't spin properly and can damage the board."),
      ("A solução é um **transistor** (ou um **driver**) como chave: o pino só dá o sinal; a corrente forte vem de outra fonte e passa pelo transistor.",
       "The fix is a **transistor** (or a **driver**) as a switch: the pin only gives the signal; the strong current comes from another supply and flows through the transistor."),
    ], fig=MOTOR_DRV),
    ideia(("O motor devolve um tranco", "The motor kicks back"), [
      ("Ao desligar, a bobina do motor solta um pico de tensão ao contrário. O **diodo de roda livre**, ligado em paralelo com o motor e ao contrário, dá um caminho para esse pico e protege o transistor.",
       "When switched off, the motor's coil releases a reverse voltage spike. The **flyback diode**, wired in parallel with the motor and reversed, gives that spike a path and protects the transistor."),
      ("Regra de ouro: as fontes podem ser separadas, mas o **GND é comum** a todas.", "Golden rule: supplies can be separate, but **GND is shared** by all."),
    ], fig={"tipo": "esquema", "modelo": "motor", "destaque": "diodo"}, quem="dita"),
    numero(("O motor puxa 200 mA e o pino fornece uns 20 mA. Quantas vezes o motor pede mais?", "The motor draws 200 mA and the pin supplies about 20 mA. How many times more does the motor ask for?"), 10,
      ("200 ÷ 20 = 10 vezes.", "200 ÷ 20 = 10 times."), [("Divida a corrente do motor pela do pino.", "Divide the motor current by the pin current."), ("200 ÷ 20.", "200 ÷ 20.")]),
    escolha(("Para que serve o diodo ligado ao contrário, junto do motor?", "What's the reversed diode next to the motor for?"), [
      op(("Dar caminho ao pico de tensão quando o motor desliga.", "To give the voltage spike a path when the motor turns off.")), op(("Fazer o motor girar mais rápido na partida.", "To make the motor spin faster when starting."), ("O diodo não muda a velocidade.", "The diode doesn't change the speed.")), op(("Acender como aviso quando o motor liga.", "To light up as a warning when the motor turns on."), ("Esse não é um LED; é um diodo de proteção.", "That's not an LED; it's a protection diode."))],
      0, ("A bobina devolve energia ao ser cortada; o diodo de roda livre descarrega isso com segurança.", "The coil returns energy when cut off; the flyback diode drains it safely."),
      [("O que uma bobina faz quando a corrente some de repente?", "What does a coil do when current suddenly disappears?"), ("O diodo protege quem?", "Who does the diode protect?")]),
    escolha(("Motor numa fonte de 6 V, placa na USB. O motor não liga, mesmo com o sinal certo no driver. O que falta?", "Motor on a 6 V supply, board on USB. The motor won't run, even with the right signal at the driver. What's missing?"), [
      op(("Ligar o GND da fonte ao GND da placa.", "Connecting the supply's GND to the board's GND.")), op(("Ligar o + da fonte ao 5 V da placa.", "Connecting the supply's + to the board's 5 V."), ("Isso misturaria as fontes e pode danificar a placa.", "That would mix the supplies and could damage the board.")), op(("Um resistor maior no motor.", "A bigger resistor on the motor."), ("O motor não precisa de resistor em série; precisa de referência comum.", "The motor doesn't need a series resistor; it needs a common reference."))],
      0, ("Sem GND comum, o sinal da placa não tem referência para o driver. Os + ficam separados; os GND se juntam.", "Without a shared GND, the board's signal has no reference for the driver. The + stay separate; the GNDs are joined."),
      [("Tensão é sempre medida entre dois pontos.", "Voltage is always measured between two points."), ("Qual é o ponto de referência comum?", "What's the common reference point?")]),
  ],
  escolha(("Uma fita de LEDs de 12 V, 1 A, vai ser controlada pelo Arduino. Como ligar?", "A 12 V, 1 A LED strip will be controlled by the Arduino. How do you wire it?"), [
    op(("Fonte de 12 V, MOSFET como chave e GND comum.", "A 12 V supply, a MOSFET switch and a shared GND.")), op(("Direto no pino 9, controlando com analogWrite.", "Straight to pin 9, controlled with analogWrite."), ("1 A é cinquenta vezes o que o pino aguenta.", "1 A is fifty times what the pin can take.")), op(("No 5 V da placa, que aguenta a fita.", "On the board's 5 V, which can take the strip."), ("A fita pede 12 V e 1 A; a USB não dá conta.", "The strip needs 12 V and 1 A; USB can't supply that."))],
    0, ("Mesma regra do motor: o pino dá o sinal, a fonte dá a força, o GND é comum.", "Same rule as the motor: the pin gives the signal, the supply gives the power, GND is shared."),
    [("Compare 1 A com o limite do pino.", "Compare 1 A with the pin's limit."), ("Quem fornece a corrente forte?", "Who supplies the strong current?")]),
  [(("Transistor como chave", "Transistor as a switch"), ("Pino comanda; a corrente forte passa pelo transistor.", "The pin commands; the strong current flows through the transistor.")),
   (("Diodo de roda livre", "Flyback diode"), ("Diodo invertido junto da bobina para absorver o pico ao desligar.", "Reversed diode beside the coil to absorb the spike at switch-off.")),
   (("GND comum", "Shared GND"), ("Todas as fontes ligadas pelo mesmo terra.", "All supplies tied together by the same ground."))],
  ("Carga forte nunca no pino: transistor ou driver, fonte própria, diodo na bobina e GND comum.", "Heavy loads never on the pin: transistor or driver, its own supply, a diode on the coil and a shared GND."),
  [rev(("Um pino do Uno fornece com folga cerca de:", "An Uno pin comfortably supplies about:"), [("20 mA", "20 mA"), ("2 A", "2 A"), ("200 mA", "200 mA")], 0, ("40 mA é o limite absoluto.", "40 mA is the absolute limit.")),
   rev(("Com duas fontes, o que se liga em comum?", "With two supplies, what's tied together?"), [("os GND", "the GNDs"), ("os +", "the +"), ("nada", "nothing")], 0, ("GND comum é a referência.", "Shared GND is the reference."))])

m10l2 = licao("10-2", ("Ponte H e direção", "H-bridge and direction"),
  ("Girar para os dois lados e controlar a velocidade.", "Spinning both ways and controlling the speed."),
  [
    ideia(("A ponte H inverte o motor", "The H-bridge reverses the motor"), [
      ("A **ponte H** tem quatro chaves em volta do motor. Fechando um par, a corrente passa num sentido; fechando o outro, passa ao contrário e o motor **gira para o outro lado**. Drivers como o L298N ou o TB6612 já trazem a ponte pronta.",
       "The **H-bridge** has four switches around the motor. Closing one pair, current flows one way; closing the other, it flows the opposite way and the motor **spins the other way**. Drivers like the L298N or TB6612 come with the bridge built in."),
      ("Dois pinos (**IN1** e **IN2**) dizem a direção; um pino PWM (**EN**) diz a velocidade.", "Two pins (**IN1** and **IN2**) set the direction; a PWM pin (**EN**) sets the speed."),
    ], fig={"tipo": "robo", "motores": [1, 1]}),
    ideia(("Tabela do driver", "The driver's table"), [
      ("IN1 HIGH e IN2 LOW: frente. IN1 LOW e IN2 HIGH: ré. Os dois iguais: o motor para. E **analogWrite(EN, valor)** regula a força de 0 a 255.",
       "IN1 HIGH and IN2 LOW: forward. IN1 LOW and IN2 HIGH: reverse. Both equal: the motor stops. And **analogWrite(EN, value)** sets the strength from 0 to 255."),
    ], codigo="void frente(int velocidade) {\n  digitalWrite(IN1, HIGH);\n  digitalWrite(IN2, LOW);\n  analogWrite(EN, velocidade);\n}", quem="zeca"),
    escolha(("IN1 = LOW e IN2 = HIGH. O motor:", "IN1 = LOW and IN2 = HIGH. The motor:"), [
      op(("gira para trás", "spins backwards")), op(("gira para frente", "spins forwards"), ("Frente é IN1 HIGH e IN2 LOW.", "Forward is IN1 HIGH and IN2 LOW.")), op(("para", "stops"), ("Para quando os dois são iguais.", "It stops when both are equal."))],
      0, ("Invertendo os níveis, a corrente inverte e o motor gira ao contrário.", "Swapping the levels reverses the current and the motor spins the other way."),
      [("Compare com a função frente().", "Compare with the forward() function."), ("O que acontece quando a corrente inverte?", "What happens when current reverses?")]),
    lacunas(("Complete a função ré, com metade da força.", "Complete the reverse function, at half strength."),
      "void re() {\n  digitalWrite(IN1, {{0}});\n  digitalWrite(IN2, {{1}});\n  analogWrite(EN, {{2}});\n}",
      [(["LOW", "HIGH"], 0), (["HIGH", "LOW"], 0), (["128", "50", "1023"], 0, ("PWM vai até 255: metade é 128.", "PWM goes up to 255: half is 128."))],
      ("Ré: IN1 LOW, IN2 HIGH; metade de 255 é 128.", "Reverse: IN1 LOW, IN2 HIGH; half of 255 is 128."),
      [("Ré é o contrário da frente.", "Reverse is the opposite of forward."), ("Qual é o topo do analogWrite?", "What's the top of analogWrite?")]),
    escolha(("O servo treme e a placa reinicia quando ele se mexe, tudo na USB. Qual a causa provável?", "The servo jitters and the board resets when it moves, all on USB. What's the likely cause?"), [
      op(("O servo puxa corrente demais da USB.", "The servo draws too much current from USB.")), op(("O código tem delay demais no loop.", "The code has too much delay in the loop."), ("delay não faz a placa reiniciar.", "delay doesn't make the board reset.")), op(("O servo está no pino errado.", "The servo is on the wrong pin."), ("Pino errado faria o servo parar, não reiniciar a placa.", "A wrong pin would make the servo stop, not reset the board."))],
      0, ("O pico de corrente derruba a tensão da USB e a placa reinicia. Fonte separada resolve.", "The current spike drags down the USB voltage and the board resets. A separate supply fixes it."),
      [("O que faz uma placa reiniciar sozinha?", "What makes a board reset on its own?"), ("Quem puxa corrente forte de repente?", "Who suddenly draws a strong current?")]),
  ],
  escolha(("Um portão de maquete precisa abrir, parar e fechar. Quantos estados de IN1/IN2 você usa?", "A model gate must open, stop and close. How many IN1/IN2 states do you use?"), [
    op(("Três: frente, parado e ré.", "Three: forward, stopped and reverse.")), op(("Um só, com PWM.", "Just one, with PWM."), ("PWM muda a força, não a direção.", "PWM changes the strength, not the direction.")), op(("Quatro, todos diferentes.", "Four, all different."), ("Os dois iguais (HIGH/HIGH ou LOW/LOW) fazem a mesma coisa: parar.", "Both equal (HIGH/HIGH or LOW/LOW) do the same thing: stop."))],
    0, ("É a tabela da ponte H: frente, ré e parado.", "It's the H-bridge table: forward, reverse and stopped."),
    [("Abrir e fechar são direções opostas.", "Opening and closing are opposite directions."), ("E para parar?", "And to stop?")]),
  [(("Ponte H", "H-bridge"), ("Quatro chaves que invertem a corrente no motor.", "Four switches that reverse the current in the motor.")),
   (("IN1/IN2 e EN", "IN1/IN2 and EN"), ("Direção pelos dois pinos; velocidade pelo PWM no EN.", "Direction from the two pins; speed from PWM on EN."))],
  ("Direção = IN1/IN2 opostos; velocidade = PWM no EN; motor e servo com fonte própria e GND comum.", "Direction = opposite IN1/IN2; speed = PWM on EN; motors and servos on their own supply with a shared GND."),
  [rev(("IN1 HIGH e IN2 LOW fazem o motor:", "IN1 HIGH and IN2 LOW make the motor:"), [("ir para frente", "go forward"), ("ir para trás", "go backward"), ("parar", "stop")], 0, ("É a combinação da frente.", "That's the forward combination.")),
   rev(("A velocidade do motor na ponte H vem de:", "The motor's speed on the H-bridge comes from:"), [("PWM no pino EN", "PWM on the EN pin"), ("IN1 e IN2", "IN1 and IN2"), ("o diodo", "the diode")], 0, ("analogWrite(EN, valor).", "analogWrite(EN, value)."))])

M10 = mundo(10, ("Movimento", "Motion"), ("Motores, drivers, ponte H e servos: dar força sem queimar o pino.", "Motors, drivers, H-bridges and servos: giving power without burning the pin."), [m10l1, m10l2], "movimento")

# ---------------- Mundo 11 · Tela ----------------
LCD = lambda a, b="": {"tipo": "tela", "modelo": "lcd", "linhas": [a, b]}
m11l1 = licao("11-1", ("LCD de caracteres", "Character LCD"),
  ("16 colunas, 2 linhas e o cursor.", "16 columns, 2 rows and the cursor."),
  [
    ideia(("Uma grade de letras", "A grid of letters"), [
      ("O **LCD 16×2** mostra 2 linhas de 16 caracteres. Com um módulo **I2C** atrás, bastam 4 fios: 5 V, GND, SDA e SCL.",
       "The **16×2 LCD** shows 2 rows of 16 characters. With an **I2C** backpack, it only takes 4 wires: 5 V, GND, SDA and SCL."),
      ("**lcd.setCursor(coluna, linha)** escolhe onde escrever, contando **a partir de 0**. **lcd.print()** escreve dali para a direita.",
       "**lcd.setCursor(column, row)** picks where to write, counting **from 0**. **lcd.print()** writes from there to the right."),
    ], fig=LCD("Temp: 24.5 C", "Umid: 61 %")),
    ideia(("Sobrou letra da conta anterior", "Leftover letters from before"), [
      ("O LCD só troca o que você escreve por cima. Se antes estava **1023** e agora é **87**, a tela mostra **8723**: os dois últimos dígitos ficaram. Escreva espaços no fim, ou limpe a linha.",
       "The LCD only replaces what you write over. If it showed **1023** and now it's **87**, the screen shows **8723**: the last two digits remained. Write trailing spaces, or clear the line."),
    ], fig=LCD("Luz: 8723"), quem="dita"),
    escolha(("lcd.setCursor(0, 1) leva o cursor para:", "lcd.setCursor(0, 1) moves the cursor to:"), [
      op(("o começo da segunda linha, 5ª coluna", "the start of the second row")), op(("o começo da primeira linha", "the start of the first row"), ("A linha conta de 0: 1 é a segunda.", "Rows count from 0: 1 is the second.")), op(("a segunda coluna da primeira linha", "the second column of the first row"), ("A ordem é (coluna, linha).", "The order is (column, row)."))],
      0, ("Coluna 0, linha 1: começo da linha de baixo.", "Column 0, row 1: start of the bottom row."),
      [("A ordem é coluna, depois linha.", "The order is column, then row."), ("Contando de zero, a linha 1 é...", "Counting from zero, row 1 is...")]),
    numero(("Quantos caracteres cabem, ao todo, num LCD 16×2?", "How many characters fit in total on a 16×2 LCD?"), 32,
      ("16 × 2 = 32.", "16 × 2 = 32."), [("16 por linha.", "16 per row."), ("Duas linhas.", "Two rows.")]),
    escolha(("A tela mostra \"Luz: 8723\", mas o valor é 87. O que corrige?", "The screen shows \"Light: 8723\", but the value is 87. What fixes it?"), [
      op(("Escrever espaços depois do número.", "Write spaces after the number.")), op(("Trocar o LCD por um maior.", "Replace the LCD with a bigger one."), ("A tela está certa: só mostra o que sobrou.", "The screen is fine: it just shows what was left.")), op(("Dividir o valor por 100 antes de mostrar.", "Divide the value by 100 before showing it."), ("O número já está certo; o problema é o que sobrou na tela.", "The number is already right; the problem is what's left on screen."))],
      0, ("Escreva por cima com espaços (ou limpe a linha) antes de imprimir um número mais curto.", "Overwrite with spaces (or clear the line) before printing a shorter number."),
      [("De onde vieram o 2 e o 3?", "Where did the 2 and 3 come from?"), ("O LCD apaga sozinho o que não foi reescrito?", "Does the LCD erase what wasn't rewritten?")], fig=LCD("Luz: 8723")),
    lacunas(("Complete para mostrar a umidade no começo da linha de baixo.", "Fill in to show the humidity at the start of the bottom row."),
      "lcd.setCursor({{0}}, {{1}});\nlcd.{{2}}(\"Umid: 61 %\");",
      [(["0", "1", "16"], 0), (["1", "0", "2"], 0, ("Linha de baixo, contando de 0, é a 1.", "Bottom row, counting from 0, is 1.")), (["print", "clear", "setCursor"], 0)],
      ("setCursor(0, 1) e depois print.", "setCursor(0, 1) and then print."),
      [("Começo da linha = coluna 0.", "Start of the row = column 0."), ("Qual função escreve o texto?", "Which function writes the text?")], fig=LCD("Temp: 24.5 C"), figOk=LCD("Temp: 24.5 C", "Umid: 61 %")),
  ],
  escolha(("Uma mensagem tem 20 letras e vai num LCD 16×2, numa linha só. O que acontece?", "A message has 20 letters and goes on a 16×2 LCD, on a single row. What happens?"), [
    op(("As 4 últimas não aparecem na linha.", "The last 4 don't show on the row.")), op(("O texto encolhe sozinho para caber.", "The text shrinks by itself to fit."), ("O LCD de caracteres não muda o tamanho da letra.", "A character LCD can't change the font size.")), op(("A tela apaga até a mensagem caber.", "The screen goes blank until it fits."), ("Nada apaga; só falta espaço.", "Nothing goes blank; there's just no room."))],
    0, ("Com 16 colunas, sobram 4 letras: encurte o texto ou role a mensagem.", "With 16 columns, 4 letters are left over: shorten the text or scroll the message."),
    [("Quantas colunas tem uma linha?", "How many columns does a row have?"), ("20 − 16 = ...", "20 − 16 = ...")]),
  [(("LCD 16×2", "16×2 LCD"), ("Tela de 2 linhas com 16 caracteres cada.", "Screen with 2 rows of 16 characters each.")),
   (("setCursor(col, lin)", "setCursor(col, row)"), ("Posição de escrita, contando de 0.", "Writing position, counting from 0."))],
  ("No LCD, posicione com setCursor(coluna, linha) contando de 0 e apague com espaços o que sobrar.", "On the LCD, position with setCursor(column, row) counting from 0 and blank out leftovers with spaces."),
  [rev(("setCursor(5, 0) escreve na:", "setCursor(5, 0) writes on:"), [("primeira linha, 6ª coluna", "first row, 6th column"), ("quinta linha, 1ª coluna", "fifth row, 1st column"), ("segunda linha, 5ª coluna", "second row, 5th column")], 0, ("(coluna 5, linha 0), contando de 0.", "(column 5, row 0), counting from 0.")),
   rev(("Escrever 87 onde havia 1023 mostra:", "Writing 87 where 1023 was shows:"), [("8723", "8723"), ("87", "87"), ("1087", "1087")], 0, ("O resto antigo continua lá.", "The old leftovers stay there."))])

OLED = lambda *l: {"tipo": "tela", "modelo": "oled", "linhas": list(l)}
m11l2 = licao("11-2", ("OLED e interface", "OLED and interface"),
  ("Pixels, memória de tela e atualizar só quando muda.", "Pixels, screen buffer and updating only on change."),
  [
    ideia(("Desenhar na memória, depois mostrar", "Draw in memory, then show"), [
      ("O **OLED 128×64** acende cada pixel sozinho, sem luz de fundo. A biblioteca desenha numa **memória de tela** (buffer) e só manda para o OLED quando você chama **display()**. Sem display(), nada aparece.",
       "The **128×64 OLED** lights each pixel on its own, with no backlight. The library draws into a **screen buffer** and only sends it to the OLED when you call **display()**. Without display(), nothing shows."),
      ("No barramento I2C, o OLED costuma ter o endereço **0x3C**.", "On the I2C bus, the OLED usually has address **0x3C**."),
    ], fig=OLED("Estacao 1", "24.5 C", "61 %")),
    ideia(("Tela que pisca cansa", "A flickering screen is tiring"), [
      ("Limpar e redesenhar a tela inteira toda volta do loop faz piscar e gasta tempo. Melhor: **atualizar só quando o valor mudar**, ou a cada meio segundo com millis().",
       "Clearing and redrawing the whole screen every loop pass causes flicker and wastes time. Better: **update only when the value changes**, or every half second with millis()."),
    ], quem="zeca", codigo="if (temp != tempMostrada) {\n  tela.clearDisplay();\n  tela.setCursor(0, 0);\n  tela.print(temp);\n  tela.display();\n  tempMostrada = temp;\n}"),
    ordenar(("Ponha em ordem a atualização do OLED.", "Put the OLED update in order."), [
      ("Limpar a memória de tela", "Clear the screen buffer"), ("Posicionar o cursor", "Set the cursor"), ("Escrever o texto", "Write the text"), ("Chamar display() para mostrar", "Call display() to show it")],
      ("Tudo acontece na memória; display() envia de uma vez.", "Everything happens in memory; display() sends it all at once."),
      [("O último passo é o que faz aparecer.", "The last step is what makes it appear."), ("Limpar vem antes de escrever.", "Clearing comes before writing.")]),
    escolha(("O código escreve no OLED, mas a tela fica preta. A fiação está certa. O que falta?", "The code writes to the OLED but the screen stays black. The wiring is right. What's missing?"), [
      op(("Chamar display().", "Calling display().")), op(("Uma luz de fundo.", "A backlight."), ("OLED não tem luz de fundo: cada pixel acende sozinho.", "OLEDs have no backlight: each pixel lights on its own.")), op(("Um resistor no SDA.", "A resistor on SDA."), ("Se o I2C não funcionasse, o código nem acharia a tela.", "If I2C weren't working, the code wouldn't even find the screen."))],
      0, ("Sem display(), o desenho fica só na memória.", "Without display(), the drawing stays in memory only."),
      [("Onde a biblioteca desenha primeiro?", "Where does the library draw first?"), ("Qual comando manda para a tela?", "Which command sends it to the screen?")], fig=OLED()),
    escolha(("A temperatura muda uma vez por minuto. Qual estratégia evita que o OLED pisque?", "The temperature changes once a minute. Which strategy keeps the OLED from flickering?"), [
      op(("Redesenhar só quando o valor muda.", "Redraw only when the value changes.")), op(("Redesenhar em toda volta do loop.", "Redraw on every loop pass."), ("São milhares de redesenhos por minuto à toa.", "That's thousands of pointless redraws a minute.")), op(("Colocar delay(60000) no loop.", "Put delay(60000) in the loop."), ("Travaria a placa por um minuto.", "It would freeze the board for a minute."))],
      0, ("Comparar com o último valor mostrado evita trabalho e pisca-pisca.", "Comparing with the last value shown avoids work and flicker."),
      [("Quantas vezes o valor muda?", "How often does the value change?"), ("Para que redesenhar o mesmo número?", "Why redraw the same number?")]),
  ],
  escolha(("Um relógio no OLED mostra horas e minutos. Quando vale redesenhar?", "An OLED clock shows hours and minutes. When is it worth redrawing?"), [
    op(("Quando o minuto muda.", "When the minute changes.")), op(("A cada milissegundo.", "Every millisecond."), ("O que aparece só muda de minuto em minuto.", "What's shown only changes minute by minute.")), op(("Nunca: basta desenhar ao ligar.", "Never: drawing once at power-up is enough."), ("Aí o relógio ficaria parado.", "Then the clock would stand still."))],
    0, ("É a mesma regra: redesenhar quando o que aparece muda.", "Same rule: redraw when what's shown changes."),
    [("O que está na tela?", "What's on screen?"), ("Quando isso muda?", "When does that change?")]),
  [(("OLED", "OLED"), ("Tela de pixels que acendem sozinhos; 128×64 é comum.", "Screen of self-lit pixels; 128×64 is common.")),
   (("Memória de tela (buffer)", "Screen buffer"), ("Onde a biblioteca desenha antes de display().", "Where the library draws before display()."))],
  ("No OLED: limpar, desenhar, display(). E só redesenhe quando o valor mudar.", "On the OLED: clear, draw, display(). And only redraw when the value changes."),
  [rev(("No OLED, o desenho aparece quando você chama:", "On the OLED, the drawing appears when you call:"), [("display()", "display()"), ("print()", "print()"), ("begin()", "begin()")], 0, ("display() envia a memória.", "display() sends the buffer.")),
   rev(("Endereço I2C comum do OLED 128×64:", "Common I2C address of the 128×64 OLED:"), [("0x3C", "0x3C"), ("0x76", "0x76"), ("0x68", "0x68")], 0, ("0x76 é o BME280; 0x68, o relógio.", "0x76 is the BME280; 0x68, the clock."))])

M11 = mundo(11, ("Tela", "Display"), ("LCD e OLED: mostrar a informação certa, no lugar certo, sem piscar.", "LCD and OLED: showing the right information, in the right place, without flicker."), [m11l1, m11l2], "tela")

# ---------------- Mundo 12 · Comunicação ----------------
BUS = lambda disp, prot="i2c": {"tipo": "barramento", "protocolo": prot, "disp": disp}
m12l1 = licao("12-1", ("Serial (UART)", "Serial (UART)"),
  ("TX, RX, GND comum e a mesma velocidade dos dois lados.", "TX, RX, shared GND and the same speed on both sides."),
  [
    ideia(("Dois fios cruzados", "Two crossed wires"), [
      ("A **UART** manda bytes por um fio, um bit de cada vez. O **TX** (transmite) de um vai no **RX** (recebe) do outro, cruzado, e os **GND** se juntam.",
       "The **UART** sends bytes over a wire, one bit at a time. One side's **TX** (transmit) goes to the other's **RX** (receive), crossed, and the **GNDs** are joined."),
      ("Os dois lados precisam combinar a velocidade, o **baud**. Em 9600 baud, cada byte leva 10 bits (8 de dado + início + fim): **960 bytes por segundo**.",
       "Both sides must agree on the speed, the **baud** rate. At 9600 baud, each byte takes 10 bits (8 data + start + stop): **960 bytes per second**."),
    ], fig=BUS([{"nome": "GPS", "end": "9600"}, {"nome": "PC", "end": "USB"}], "uart")),
    ideia(("Lixo na tela é baud errado", "Garbage on screen means wrong baud"), [
      ("Se o monitor serial mostra símbolos sem sentido, quase sempre a velocidade está diferente: o código pede **Serial.begin(115200)** e o monitor está em 9600.",
       "If the serial monitor shows nonsense symbols, the speed almost always differs: the code asks for **Serial.begin(115200)** and the monitor is set to 9600."),
    ], fig=SER(["ÿ?¤Æ‡Ñ~ø", "Ž¥±?Ç", "°?ÿ¨"], 9600), quem="dita"),
    escolha(("O monitor mostra símbolos estranhos. O que você confere primeiro?", "The monitor shows strange symbols. What do you check first?"), [
      op(("Se o baud do monitor é o mesmo do Serial.begin().", "Whether the monitor's baud matches Serial.begin().")), op(("Se o cabo USB é novo e de boa marca.", "Whether the USB cable is new and a good brand."), ("Cabo ruim costuma não conectar, não gerar símbolos.", "A bad cable usually won't connect at all, rather than producing symbols.")), op(("Se a placa está quente perto do chip.", "Whether the board is hot near the chip."), ("Calor não troca letras por símbolos.", "Heat doesn't swap letters for symbols."))],
      0, ("Velocidades diferentes leem os bits fora do tempo: vira lixo.", "Different speeds read the bits out of time: garbage."),
      [("Os dois lados combinam o quê?", "What do both sides agree on?"), ("Olhe o número no canto do monitor.", "Look at the number in the monitor's corner.")], fig=SER(["ÿ?¤Æ‡Ñ~ø", "Ž¥±?Ç"], 9600)),
    numero(("A 9600 baud, quantos bytes por segundo passam numa UART 8N1?", "At 9600 baud, how many bytes per second go through an 8N1 UART?"), 960,
      ("Cada byte usa 10 bits: 9600 ÷ 10 = 960.", "Each byte uses 10 bits: 9600 ÷ 10 = 960."), [("8 bits de dado + 1 de início + 1 de fim.", "8 data bits + 1 start + 1 stop."), ("Divida 9600 por 10.", "Divide 9600 by 10.")],
      erros=[(1200, 0, ("Assim seriam 8 bits por byte; faltam o de início e o de fim.", "That's 8 bits per byte; you're missing the start and stop bits."))]),
    escolha(("Um módulo GPS (3,3 V) vai falar com um Uno (5 V). O TX do Uno vai no RX do GPS. Que cuidado?", "A GPS module (3.3 V) will talk to an Uno (5 V). The Uno's TX goes to the GPS RX. What care is needed?"), [
      op(("Baixar o sinal de 5 V para 3,3 V.", "Bring the 5 V signal down to 3.3 V.")), op(("Nenhum: serial é igual em qualquer tensão.", "None: serial is the same at any voltage."), ("O nível de tensão muda; 5 V pode danificar uma entrada de 3,3 V.", "Voltage levels differ; 5 V can damage a 3.3 V input.")), op(("Ligar o 5 V do Uno no GND do GPS.", "Connect the Uno's 5 V to the GPS GND."), ("Isso seria um curto.", "That would be a short."))],
      0, ("A entrada do GPS aguenta 3,3 V. O divisor de 10 kΩ e 20 kΩ que você já fez dá 3,3 V.", "The GPS input handles 3.3 V. The 10 kΩ / 20 kΩ divider you already built gives 3.3 V."),
      [("Qual tensão o GPS espera?", "What voltage does the GPS expect?"), ("Lembre do divisor do Mundo 05.", "Remember the divider from World 05.")]),
  ],
  escolha(("Duas placas trocam mensagens pela serial, mas nada chega. TX ligado em TX, RX em RX, GND comum e mesmo baud. O que está errado?", "Two boards exchange serial messages but nothing arrives. TX wired to TX, RX to RX, shared GND and same baud. What's wrong?"), [
    op(("TX e RX precisam ser cruzados.", "TX and RX must be crossed.")), op(("Falta um resistor de 220 Ω.", "A 220 Ω resistor is missing."), ("A serial entre placas não precisa disso.", "Serial between boards doesn't need that.")), op(("O baud precisa ser diferente.", "The baud must differ."), ("Precisa ser igual.", "It must be the same."))],
    0, ("Quem fala (TX) precisa chegar em quem escuta (RX).", "Whoever talks (TX) must reach whoever listens (RX)."),
    [("TX transmite, RX recebe.", "TX transmits, RX receives."), ("Ligando TX em TX, quem escuta?", "Wiring TX to TX, who's listening?")]),
  [(("UART / serial", "UART / serial"), ("Envio bit a bit por TX e RX, cruzados, com GND comum.", "Bit-by-bit sending over crossed TX and RX, with a shared GND.")),
   (("Baud", "Baud"), ("Velocidade combinada; 9600 baud ≈ 960 bytes/s.", "Agreed speed; 9600 baud ≈ 960 bytes/s.")),
   (("Nível lógico", "Logic level"), ("A tensão do HIGH: 5 V no Uno, 3,3 V em muitos módulos.", "The HIGH voltage: 5 V on the Uno, 3.3 V on many modules."))],
  ("Serial: TX no RX (cruzado), GND comum, baud igual e níveis compatíveis.", "Serial: TX to RX (crossed), shared GND, matching baud and compatible levels."),
  [rev(("Lixo no monitor serial costuma ser:", "Garbage on the serial monitor is usually:"), [("baud diferente", "mismatched baud"), ("placa quebrada", "a broken board"), ("falta de resistor", "a missing resistor")], 0, ("Velocidades diferentes.", "Different speeds.")),
   rev(("Na UART, o TX de uma placa liga no:", "On a UART, one board's TX goes to the other's:"), [("RX da outra", "RX"), ("TX da outra", "TX"), ("5 V da outra", "5 V")], 0, ("Cruzado.", "Crossed."))])

m12l2 = licao("12-2", ("I2C e SPI", "I2C and SPI"),
  ("Vários dispositivos em poucos fios: endereços e seleção.", "Many devices on few wires: addresses and selection."),
  [
    ideia(("I2C: dois fios, cada um com seu endereço", "I2C: two wires, each with its own address"), [
      ("No **I2C**, todos ficam nos mesmos dois fios: **SDA** (dados) e **SCL** (relógio). Cada dispositivo tem um **endereço**: o sensor BME280 é **0x76** (ou 0x77), o OLED **0x3C**, o relógio DS3231 **0x68**. A placa chama pelo endereço.",
       "On **I2C**, everyone shares the same two wires: **SDA** (data) and **SCL** (clock). Each device has an **address**: the BME280 sensor is **0x76** (or 0x77), the OLED **0x3C**, the DS3231 clock **0x68**. The board calls by address."),
      ("As linhas precisam de **resistores de pull-up** (muitos módulos já trazem). O programa **scanner I2C** lista os endereços encontrados.", "The lines need **pull-up resistors** (many modules include them). The **I2C scanner** sketch lists the addresses it finds."),
    ], fig=BUS([{"nome": "BME280", "end": "0x76"}, {"nome": "OLED", "end": "0x3C"}, {"nome": "RTC", "end": "0x68"}])),
    ideia(("SPI: mais fios, mais rápido", "SPI: more wires, more speed"), [
      ("O **SPI** usa MOSI, MISO e SCK em comum e **um fio CS** (seleção) para cada dispositivo. É mais rápido que o I2C; cartões SD e telas grandes costumam usar SPI.",
       "**SPI** shares MOSI, MISO and SCK and uses **one CS (chip select) wire** per device. It's faster than I2C; SD cards and large screens usually use SPI."),
    ], fig=BUS([{"nome": "SD", "end": "SPI"}, {"nome": "TELA", "end": "SPI"}], "spi"), quem="zeca"),
    escolha(("Você liga dois sensores BME280 iguais no mesmo I2C e só um responde. Por quê?", "You connect two identical BME280 sensors on the same I2C bus and only one answers. Why?"), [
      op(("Os dois têm o mesmo endereço (0x76).", "Both have the same address (0x76).")), op(("O I2C só aceita um dispositivo.", "I2C only accepts one device."), ("Aceita muitos, desde que com endereços diferentes.", "It accepts many, as long as their addresses differ.")), op(("Falta um fio CS.", "A CS wire is missing."), ("CS é do SPI; o I2C escolhe por endereço.", "CS is for SPI; I2C picks by address."))],
      0, ("Endereço repetido gera conflito. O BME280 deixa mudar para 0x77 com um jumper (pino SDO).", "A repeated address causes a conflict. The BME280 lets you switch to 0x77 with a jumper (SDO pin)."),
      [("Como o I2C sabe com quem está falando?", "How does I2C know who it's talking to?"), ("Dois iguais têm endereços...", "Two identical ones have addresses...")],
      fig=BUS([{"nome": "BME280", "end": "0x76"}, {"nome": "BME280", "end": "0x76"}])),
    escolha(("O scanner I2C não encontra nada. O que você confere primeiro?", "The I2C scanner finds nothing. What do you check first?"), [
      op(("Alimentação, GND e se SDA e SCL não estão trocados.", "Power, GND and whether SDA and SCL are swapped.")), op(("O baud do monitor serial.", "The serial monitor's baud."), ("O baud só afeta o texto no monitor, que está aparecendo.", "The baud only affects the monitor text, which is showing fine.")), op(("Se o endereço no código é 0x3C.", "Whether the address in the code is 0x3C."), ("O scanner testa todos os endereços sozinho.", "The scanner tries every address on its own."))],
      0, ("Sem nenhum endereço, o problema é físico: energia, terra, fios trocados ou falta de pull-up.", "With no address at all, the problem is physical: power, ground, swapped wires or missing pull-ups."),
      [("O scanner testa todos os endereços.", "The scanner tries every address."), ("Se nada responde, olhe primeiro o que é físico.", "If nothing answers, look at the physical side first.")]),
    numero(("No SPI, três dispositivos no mesmo barramento precisam de quantos fios CS?", "On SPI, three devices on the same bus need how many CS wires?"), 3,
      ("Um CS para cada dispositivo: 3.", "One CS per device: 3."), [("MOSI, MISO e SCK são compartilhados.", "MOSI, MISO and SCK are shared."), ("CS é individual.", "CS is individual.")],
      fig=BUS([{"nome": "SD", "end": "SPI"}, {"nome": "TELA", "end": "SPI"}, {"nome": "RADIO", "end": "SPI"}], "spi")),
  ],
  escolha(("Uma estação vai ter sensor BME280, OLED e relógio DS3231. Quantos fios de dados no total, usando I2C?", "A station will have a BME280 sensor, an OLED and a DS3231 clock. How many data wires in total, using I2C?"), [
    op(("2, compartilhados por todos.", "2, shared by all.")), op(("6, dois por dispositivo.", "6, two per device."), ("No I2C, todos dividem os mesmos SDA e SCL.", "On I2C, everyone shares the same SDA and SCL.")), op(("3, um por dispositivo.", "3, one per device."), ("Isso lembra o CS do SPI.", "That's like SPI's CS."))],
    0, ("SDA e SCL servem a todos; os endereços 0x76, 0x3C e 0x68 não se repetem.", "SDA and SCL serve everyone; the addresses 0x76, 0x3C and 0x68 don't repeat."),
    [("Lembre do barramento da primeira explicação.", "Remember the bus in the first explanation."), ("Os endereços são diferentes?", "Are the addresses different?")]),
  [(("I2C", "I2C"), ("Dois fios (SDA, SCL); cada dispositivo com um endereço.", "Two wires (SDA, SCL); each device with an address.")),
   (("SPI", "SPI"), ("MOSI, MISO e SCK em comum, um CS por dispositivo; mais rápido.", "Shared MOSI, MISO and SCK, one CS per device; faster.")),
   (("Endereço I2C", "I2C address"), ("Número que identifica o dispositivo no barramento, como 0x76.", "Number identifying the device on the bus, like 0x76."))],
  ("I2C: endereços diferentes nos mesmos 2 fios. SPI: um CS para cada. Nada responde? Comece pelo físico.", "I2C: different addresses on the same 2 wires. SPI: one CS each. Nothing answers? Start with the physical side."),
  [rev(("Dois dispositivos I2C com o mesmo endereço causam:", "Two I2C devices with the same address cause:"), [("conflito", "a conflict"), ("mais velocidade", "more speed"), ("nada", "nothing")], 0, ("Os dois respondem juntos.", "Both answer at once.")),
   rev(("No SPI, cada dispositivo tem o seu:", "On SPI, each device has its own:"), [("CS", "CS"), ("SDA", "SDA"), ("endereço", "address")], 0, ("Chip select.", "Chip select."))])

M12 = mundo(12, ("Comunicação", "Communication"), ("UART, I2C e SPI: fazer placas, sensores e telas conversarem.", "UART, I2C and SPI: getting boards, sensors and screens talking."), [m12l1, m12l2], "comunicacao")

# ---------------- Mundo 13 · Memória ----------------
LOG = {"tipo": "grafico", "pontos": [22.1, 22.0, 21.8, 21.7, 21.5, 21.5, 21.4, 21.3, 23.9, 24.2, 24.6], "titulo": "temperatura (°C) · 1 linha a cada 10 min", "destaque": [7, 8]}
m13l1 = licao("13-1", ("Guardar medições", "Storing measurements"),
  ("RAM, EEPROM e cartão SD: o que fica e o que some.", "RAM, EEPROM and SD card: what stays and what vanishes."),
  [
    ideia(("Três lugares para guardar", "Three places to store things"), [
      ("A **RAM** guarda as variáveis, mas **apaga ao desligar**. A **EEPROM** do Uno (1 KB) **fica** sem energia, mas aguenta cerca de **100 mil gravações** por posição. O **cartão SD** guarda muito e é ótimo para **registros** (logs).",
       "**RAM** holds variables but **clears when powered off**. The Uno's **EEPROM** (1 KB) **keeps** data without power, but handles about **100,000 writes** per location. The **SD card** holds a lot and is great for **logs**."),
      ("Um registro simples é um arquivo **CSV**: uma linha por medição, valores separados por vírgula.", "A simple log is a **CSV** file: one line per measurement, values separated by commas."),
    ], fig=SER(["hora,temp,umid", "08:00,22.1,64", "08:10,22.0,65", "08:20,21.8,65"])),
    ideia(("Abrir, escrever, fechar", "Open, write, close"), [
      ("No SD, o que você escreve fica numa memória intermediária até o arquivo ser **fechado** ou receber **flush()**. Se a energia cair antes, a linha se perde.",
       "On the SD card, what you write sits in an intermediate buffer until the file is **closed** or gets **flush()**. If power drops before that, the line is lost."),
    ], codigo="File arq = SD.open(\"log.csv\", FILE_WRITE);\nif (arq) {\n  arq.print(hora); arq.print(',');\n  arq.println(temp);\n  arq.close();          // grava de verdade\n}", quem="dita"),
    escolha(("Onde guardar o ajuste de calibração do sensor, que muda raramente e precisa sobreviver ao desligar?", "Where do you store the sensor's calibration offset, which rarely changes and must survive power-off?"), [
      op(("Na EEPROM.", "In EEPROM.")), op(("Numa variável comum.", "In a regular variable."), ("Variável fica na RAM e some ao desligar.", "A variable lives in RAM and vanishes at power-off.")), op(("Numa linha do log no SD, a cada minuto.", "In a log line on the SD, every minute."), ("Funciona, mas é complicado para um número só.", "It works, but it's overkill for a single number."))],
      0, ("Valor pequeno, raro e que precisa ficar: EEPROM.", "A small, rarely changed value that must stay: EEPROM."),
      [("Qual memória sobrevive sem energia?", "Which memory survives without power?"), ("E aguenta poucas gravações?", "And handles few writes?")]),
    numero(("Uma medição a cada 10 s. Quantas linhas o log ganha num dia?", "One measurement every 10 s. How many lines does the log get in a day?"), 8640,
      ("Um dia tem 86.400 s; 86.400 ÷ 10 = 8640 linhas.", "A day has 86,400 s; 86,400 ÷ 10 = 8,640 lines."), [("Quantos segundos tem um dia?", "How many seconds in a day?"), ("24 × 60 × 60 = 86.400.", "24 × 60 × 60 = 86,400.")]),
    ordenar(("Ordene a gravação de uma linha no SD.", "Order writing one line to the SD card."), [
      ("Ler o sensor", "Read the sensor"), ("Abrir o arquivo para escrita", "Open the file for writing"), ("Escrever a linha com vírgulas", "Write the line with commas"), ("Fechar o arquivo", "Close the file")],
      ("Medir, abrir, escrever e fechar, para a linha ir de verdade para o cartão.", "Measure, open, write and close, so the line really reaches the card."),
      [("Sem medir, não há o que escrever.", "Without measuring, there's nothing to write."), ("O que garante que a linha foi gravada?", "What makes sure the line was saved?")]),
  ],
  escolha(("Um contador de visitas grava o total na EEPROM a cada passagem: umas 2000 por dia. O que vai acontecer?", "A visit counter writes the total to EEPROM on every pass: about 2,000 a day. What will happen?"), [
    op(("A EEPROM se desgasta em poucos meses.", "The EEPROM wears out within a few months.")), op(("Nada: a EEPROM aguenta gravar para sempre.", "Nothing: EEPROM can be written forever."), ("São cerca de 100 mil gravações por posição.", "It's about 100,000 writes per location.")), op(("A contagem fica mais rápida com o tempo.", "The counting gets faster over time."), ("Gravar na EEPROM é até lento.", "Writing EEPROM is actually slow."))],
    0, ("100.000 ÷ 2.000 = 50 dias. Melhor guardar na RAM e gravar de vez em quando, ou usar o SD.", "100,000 ÷ 2,000 = 50 days. Better keep it in RAM and save now and then, or use the SD."),
    [("Quantas gravações a EEPROM aguenta?", "How many writes can EEPROM take?"), ("Divida pelo uso por dia.", "Divide by the daily use.")]),
  [(("RAM", "RAM"), ("Memória das variáveis; apaga ao desligar.", "Variable memory; cleared at power-off.")),
   (("EEPROM", "EEPROM"), ("Memória que fica sem energia; ~100 mil gravações por posição.", "Memory kept without power; ~100,000 writes per location.")),
   (("CSV", "CSV"), ("Texto com valores separados por vírgula, uma linha por registro.", "Text with comma-separated values, one line per record."))],
  ("RAM some; EEPROM fica mas se gasta; SD para logs (abrir, escrever, fechar).", "RAM vanishes; EEPROM stays but wears out; SD for logs (open, write, close)."),
  [rev(("O que apaga quando a placa desliga?", "What clears when the board powers off?"), [("a RAM", "RAM"), ("a EEPROM", "EEPROM"), ("o cartão SD", "the SD card")], 0, ("Variáveis vivem na RAM.", "Variables live in RAM.")),
   rev(("No SD, a linha só vai de verdade para o cartão depois de:", "On the SD, the line only truly reaches the card after:"), [("close() ou flush()", "close() or flush()"), ("print()", "print()"), ("open()", "open()")], 0, ("Antes disso, está numa memória intermediária.", "Before that, it's in an intermediate buffer."))])

m13l2 = licao("13-2", ("Registro confiável", "A reliable log"),
  ("Hora certa, falhas visíveis e desgaste da memória.", "Correct time, visible failures and memory wear."),
  [
    ideia(("Cada linha com a hora", "Every line with the time"), [
      ("millis() zera a cada religada. Para saber **quando** algo aconteceu, use um **relógio de tempo real** (RTC), como o DS3231, que tem bateria própria e fala I2C no endereço 0x68.",
       "millis() resets on every power-up. To know **when** something happened, use a **real-time clock** (RTC), like the DS3231, which has its own battery and talks I2C at address 0x68."),
    ], fig=BUS([{"nome": "BME280", "end": "0x76"}, {"nome": "RTC", "end": "0x68"}])),
    ideia(("O buraco no gráfico conta uma história", "The gap in the chart tells a story"), [
      ("No gráfico, entre as 2 linhas marcadas, a temperatura pulou de 21,3 para 23,9 °C. Olhando as horas do log, faltam 3 horas. Foi uma **queda de energia**: o registro mostra o problema em vez de escondê-lo.",
       "On the chart, between the two marked lines, the temperature jumped from 21.3 to 23.9 °C. Looking at the log times, 3 hours are missing. It was a **power cut**: the log shows the problem instead of hiding it."),
    ], fig=LOG, quem="zeca"),
    escolha(("O que explica o salto entre os pontos marcados, com 3 horas faltando no log?", "What explains the jump between the marked points, with 3 hours missing from the log?"), [
      op(("A estação ficou sem energia e não gravou nesse tempo.", "The station lost power and didn't log during that time.")), op(("O sensor esquentou sozinho e parou de medir.", "The sensor heated up by itself and stopped measuring."), ("Aquecimento não apagaria 3 horas de linhas.", "Heating wouldn't erase 3 hours of lines.")), op(("O cartão SD ficou cheio e apagou as linhas.", "The SD card got full and erased the lines."), ("Cartão cheio não voltaria a gravar depois.", "A full card wouldn't start logging again afterwards."))],
      0, ("Linhas faltando + retomada normal = queda de energia. Com o RTC, dá para ver o buraco.", "Missing lines + normal resumption = power cut. With the RTC, you can see the gap."),
      [("Olhe as horas, não só os valores.", "Look at the times, not just the values."), ("O que faz um registro parar e depois voltar?", "What makes a log stop and then resume?")], fig=LOG),
    numero(("Gravando a mesma posição da EEPROM a cada segundo, em quantas horas, aproximadamente, você chega a 100 mil gravações?", "Writing the same EEPROM location every second, in roughly how many hours do you reach 100,000 writes?"), 27.8,
      ("100.000 s ÷ 3600 ≈ 27,8 horas: pouco mais de um dia.", "100,000 s ÷ 3,600 ≈ 27.8 hours: just over a day."),
      [("Uma gravação por segundo: 100.000 gravações são 100.000 s.", "One write per second: 100,000 writes are 100,000 s."), ("Divida por 3600 para ter horas.", "Divide by 3,600 to get hours.")], unidade="h", tolerancia=.5),
    lacunas(("Complete a linha CSV com hora, temperatura e umidade.", "Complete the CSV line with time, temperature and humidity."),
      "arq.print(hora);\narq.print({{0}});\narq.print(temp);\narq.print(',');\narq.{{1}}(umid);   // fim da linha",
      [(["','", "';'", "' '"], 0, ("CSV separa os campos com vírgula.", "CSV separates fields with commas.")), (["println", "print", "write"], 0, ("println termina a linha.", "println ends the line."))],
      ("Campos separados por vírgula; println fecha a linha.", "Fields separated by commas; println ends the line."),
      [("O C de CSV é de comma, vírgula.", "The C in CSV is for comma."), ("Qual função pula para a próxima linha?", "Which function moves to the next line?")]),
  ],
  escolha(("Um registrador de chuva precisa saber se perdeu dados. O que você acrescenta?", "A rain logger needs to know if it lost data. What do you add?"), [
    op(("A hora do RTC em cada linha, para ver buracos.", "The RTC time on every line, to spot gaps.")), op(("Mais casas decimais em cada medida.", "More decimal places on each reading."), ("Mais casas não mostram dados faltando.", "More decimals don't reveal missing data.")), op(("Um LED que pisca sempre que grava.", "An LED that blinks every time it logs."), ("O LED não fica registrado no arquivo.", "The LED doesn't get recorded in the file."))],
    0, ("Com o tempo real em cada linha, o buraco aparece, como no gráfico da temperatura.", "With real time on each line, the gap shows up, like in the temperature chart."),
    [("Como você descobriu o buraco na temperatura?", "How did you spot the gap in the temperature?"), ("O que cada linha precisa ter?", "What does each line need?")]),
  [(("RTC", "RTC"), ("Relógio de tempo real com bateria (DS3231, endereço 0x68).", "Battery-backed real-time clock (DS3231, address 0x68).")),
   (("Desgaste (wear)", "Wear"), ("Limite de gravações de uma memória como a EEPROM.", "Write limit of a memory like EEPROM."))],
  ("Registro confiável: hora real em cada linha, gravar com cuidado e deixar as falhas visíveis.", "A reliable log: real time on every line, write carefully and keep failures visible."),
  [rev(("Para saber a hora certa depois de religar, use:", "To know the right time after a restart, use:"), [("um RTC", "an RTC"), ("millis()", "millis()"), ("delay()", "delay()")], 0, ("millis() zera ao religar.", "millis() resets on restart.")),
   rev(("Linhas faltando no log, com retomada normal, sugerem:", "Missing log lines with normal resumption suggest:"), [("queda de energia", "a power cut"), ("sensor descalibrado", "an uncalibrated sensor"), ("baud errado", "wrong baud")], 0, ("A estação parou e voltou.", "The station stopped and came back."))])

M13 = mundo(13, ("Memória", "Storage"), ("RAM, EEPROM, cartão SD e relógio: registrar dados que dá para confiar.", "RAM, EEPROM, SD card and clock: logging data you can trust."), [m13l1, m13l2], "memoria")

MUNDOS = [M09, M10, M11, M12, M13]
