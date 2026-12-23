"""Ato IV · Projetos (torre): 14 Robótica, 15 Conectado, 16 Embarcado, 17 Dispositivos Inteligentes, 18 Maker."""
from base import *

ARD = lambda lig, estado=None, placa=None: {"tipo": "arduino", "placa": placa, "ligacoes": lig, "estado": estado or {}}
SER = lambda linhas, baud=115200, placa=None: {"tipo": "serial", "linhas": linhas, "baud": baud, "placa": placa}
EST = lambda nos, setas, atual=0: {"tipo": "estados", "nos": nos, "setas": setas, "atual": atual}
REDE = lambda topico=None, nos=None: {"tipo": "rede", "topico": topico, "nos": nos, "ativo": True}

# ---------------- Mundo 14 · Robótica ----------------
m14l1 = licao("14-1", ("Sentir, pensar, agir", "Sense, think, act"),
  ("O ciclo de todo robô e o seguidor de linha.", "Every robot's loop and the line follower."),
  [
    ideia(("O ciclo do robô", "The robot loop"), [
      ("Todo robô repete três passos: **sentir** (ler sensores), **pensar** (decidir) e **agir** (mover motores). No Arduino, isso é o loop(): uma volta por ciclo, sem travar.",
       "Every robot repeats three steps: **sense** (read sensors), **think** (decide) and **act** (drive motors). On the Arduino, that's loop(): one pass per cycle, without blocking."),
    ], fig=dict(EST(["sentir", "pensar", "agir"], [[0, 1, "", -30], [1, 2, "", -30], [2, 0, "", -50]], 0), pos=[[160, 150], [320, 66], [480, 150]])),
    ideia(("Seguir a linha preta", "Following the black line"), [
      ("O **seguidor de linha** tem sensores infravermelhos embaixo: a fita preta reflete pouca luz, o chão claro reflete muita. Se o sensor da **esquerda** vê preto, a linha está à esquerda: o robô **vira para a esquerda** (motor esquerdo mais devagar).",
       "The **line follower** has infrared sensors underneath: black tape reflects little light, the light floor reflects a lot. If the **left** sensor sees black, the line is to the left: the robot **turns left** (left motor slower)."),
    ], fig={"tipo": "robo", "sensorLinha": True, "motores": [1, 1]}, quem="zeca"),
    ordenar(("Ordene uma volta do loop do robô.", "Order one pass of the robot's loop."), [
      ("Ler os sensores de linha", "Read the line sensors"), ("Calcular para onde a linha foi", "Work out where the line went"), ("Decidir a velocidade de cada motor", "Decide each motor's speed"), ("Escrever o PWM nos motores", "Write the PWM to the motors")],
      ("Sentir, pensar, agir, e começar de novo.", "Sense, think, act, and start again."),
      [("Primeiro o robô precisa saber onde está.", "First the robot needs to know where it is."), ("Agir é o último passo.", "Acting is the last step.")]),
    escolha(("O sensor da direita vê preto e o da esquerda vê branco. O que o robô faz?", "The right sensor sees black and the left one sees white. What does the robot do?"), [
      op(("Vira para a direita.", "Turns right.")), op(("Vira para a esquerda.", "Turns left."), ("A linha está do lado direito.", "The line is on the right side.")), op(("Para.", "Stops."), ("Ainda dá para achar a linha virando.", "It can still find the line by turning."))],
      0, ("A linha escapou para a direita; o robô vira para lá.", "The line slipped to the right; the robot turns that way."),
      [("Onde está a fita preta?", "Where is the black tape?"), ("Para virar à direita, qual roda vai mais devagar?", "To turn right, which wheel goes slower?")], fig={"tipo": "robo", "sensorLinha": True, "motores": [1, 0]}),
    escolha(("O robô segue a linha devagar, mas sai dela nas curvas quando corre. Por quê?", "The robot follows the line slowly, but leaves it in curves when it goes fast. Why?"), [
      op(("O delay no loop atrasa a nova leitura.", "The delay in the loop slows the next reading.")), op(("Os sensores só funcionam em baixa velocidade.", "The sensors only work at low speed."), ("O sensor lê em microssegundos; o problema é o loop.", "The sensor reads in microseconds; the problem is the loop.")), op(("A fita é larga demais para os sensores.", "The tape is too wide for the sensors."), ("Fita larga até ajuda.", "Wide tape actually helps."))],
      0, ("Loop rápido = sentir mais vezes. Tire os delay e use millis, como no Mundo 08.", "Fast loop = sensing more often. Remove the delays and use millis, as in World 08."),
      [("Quantas vezes por segundo o robô olha a linha?", "How many times a second does the robot look at the line?"), ("O que trava o loop?", "What blocks the loop?")]),
    escolha(("Os dois sensores veem branco. O que é mais seguro?", "Both sensors see white. What's safest?"), [
      op(("Virar para o último lado em que viu a linha.", "Turn toward the last side it saw the line.")), op(("Seguir reto a toda velocidade até achar.", "Go straight at full speed until it finds it."), ("Pode sair da mesa.", "It could drive off the table.")), op(("Desligar a placa e esperar ajuda.", "Turn off the board and wait for help."), ("Aí não volta mais.", "Then it never comes back."))],
      0, ("Guardar o último erro numa variável deixa o robô procurar a linha pelo lado certo.", "Storing the last error in a variable lets the robot search for the line on the right side."),
      [("Onde a linha estava há um instante?", "Where was the line a moment ago?"), ("O robô pode guardar isso numa variável.", "The robot can keep that in a variable.")]),
  ],
  escolha(("Um aspirador-robô bate na parede. No ciclo sentir-pensar-agir, o que acontece?", "A robot vacuum bumps into a wall. In the sense-think-act loop, what happens?"), [
    op(("Sente o batente, decide dar ré e aciona os motores.", "It senses the bumper, decides to back up and drives the motors.")), op(("Continua empurrando a parede até ela ceder.", "It keeps pushing the wall until it gives way."), ("Isso seria agir sem sentir.", "That would be acting without sensing.")), op(("Para para sempre até alguém mexer nele.", "It stops forever until someone moves it."), ("Ele decide outra ação e segue.", "It decides another action and carries on."))],
    0, ("Mesmo ciclo do seguidor de linha, com outro sensor.", "Same loop as the line follower, with a different sensor."),
    [("Qual é o sensor aqui?", "What's the sensor here?"), ("Depois de sentir vem...", "After sensing comes...")]),
  [(("Sentir-pensar-agir", "Sense-think-act"), ("O ciclo que todo robô repete.", "The loop every robot repeats.")),
   (("Seguidor de linha", "Line follower"), ("Robô que lê o chão com infravermelho e corrige a direção.", "Robot that reads the floor with infrared and corrects its heading."))],
  ("Robô = sentir, pensar, agir num loop rápido. Lembrar o último erro ajuda a se recuperar.", "Robot = sense, think, act in a fast loop. Remembering the last error helps it recover."),
  [rev(("Num robô, ler sensores é a etapa:", "In a robot, reading sensors is the step:"), [("sentir", "sense"), ("pensar", "think"), ("agir", "act")], 0, ("Primeiro passo do ciclo.", "First step of the loop.")),
   rev(("Linha à esquerda: o robô vira para a:", "Line on the left: the robot turns:"), [("esquerda", "left"), ("direita", "right"), ("frente", "forward")], 0, ("Na direção da linha.", "Toward the line."))])


m14l2 = licao("14-2", ("Controle proporcional", "Proportional control"),
  ("Corrigir na medida do erro e trocar de comportamento.", "Correcting by the size of the error and switching behaviors."),
  [
    ideia(("Corrigir na medida do erro", "Correct by the size of the error"), [
      ("Virar sempre com força total faz o robô ziguezaguear. No **controle proporcional**, a correção é **Kp × erro**: erro pequeno, correção pequena; erro grande, correção grande. O **Kp** é o quanto você reage.",
       "Always turning at full force makes the robot zigzag. In **proportional control**, the correction is **Kp × error**: small error, small correction; big error, big correction. **Kp** is how strongly you react."),
      ("Kp baixo demais: o robô é lento e sai nas curvas. Kp alto demais: **oscila** de um lado para o outro.", "Kp too low: the robot is sluggish and leaves curves. Kp too high: it **oscillates** from side to side."),
      ("Combine o sinal antes de programar: aqui, erro **positivo** quer dizer linha à **esquerda**, então o motor esquerdo perde velocidade e o robô vira para ela. E o PWM só vai de 0 a 255: o **constrain** segura a conta nesse limite. Sem ele, um valor negativo vira um número alto e o motor dispara.",
       "Agree on the sign before coding: here, a **positive** error means the line is to the **left**, so the left motor slows down and the robot turns towards it. And PWM only goes from 0 to 255: **constrain** keeps the result within that limit. Without it, a negative value becomes a high number and the motor races."),
    ], codigo="int erro = posicaoLinha;     // 0 = centro, + = linha à esquerda\nint correcao = Kp * erro;\nanalogWrite(MOTOR_E, constrain(base - correcao, 0, 255));\nanalogWrite(MOTOR_D, constrain(base + correcao, 0, 255));"),
    ideia(("Comportamentos em estados", "Behaviors as states"), [
      ("Um robô de verdade tem modos: **SEGUIR** a linha, **DESVIAR** de um obstáculo, **PARAR** no fim. Cada modo é um estado, e eventos mudam o estado: obstáculo perto → DESVIAR; linha achada de novo → SEGUIR.",
       "A real robot has modes: **FOLLOW** the line, **AVOID** an obstacle, **STOP** at the end. Each mode is a state, and events change the state: obstacle close → AVOID; line found again → FOLLOW."),
    ], fig=EST(["SEGUIR", "DESVIAR", "PARAR"], [[0, 1, "< 15 cm"], [1, 0, "linha"], [0, 2, "fim"]], 0), quem="dita"),
    numero(("Kp = 2 e o erro é 15. Qual a correção?", "Kp = 2 and the error is 15. What's the correction?"), 30,
      ("2 × 15 = 30.", "2 × 15 = 30."), [("Correção = Kp × erro.", "Correction = Kp × error."), ("Multiplique.", "Multiply.")]),
    escolha(("Com Kp = 10, o robô balança de um lado para o outro sem parar. O que fazer?", "With Kp = 10, the robot sways side to side nonstop. What do you do?"), [
      op(("Diminuir o Kp.", "Lower Kp.")), op(("Aumentar o Kp.", "Raise Kp."), ("Mais Kp, mais exagero na correção: balança mais.", "More Kp, more overcorrection: it sways more.")), op(("Tirar os sensores.", "Remove the sensors."), ("Sem sensor, não há erro para corrigir.", "Without sensors, there's no error to correct."))],
      0, ("Oscilar é sinal de correção exagerada: baixe o Kp aos poucos.", "Oscillating means overcorrection: lower Kp gradually."),
      [("O que o Kp controla?", "What does Kp control?"), ("Exagero se corrige com...", "Overdoing it is fixed with...")]),
    escolha(("No estado SEGUIR, o ultrassom mede 10 cm até um obstáculo. Para qual estado o robô vai?", "In FOLLOW state, the ultrasound measures 10 cm to an obstacle. Which state does the robot go to?"), [
      op(("DESVIAR", "AVOID")), op(("PARAR", "STOP"), ("PARAR é só no fim do percurso.", "STOP is only at the end of the course.")), op(("Continua em SEGUIR", "Stays in FOLLOW"), ("10 cm é menos que 15 cm: a seta dispara.", "10 cm is less than 15 cm: the arrow fires."))],
      0, ("A condição \"< 15 cm\" leva de SEGUIR para DESVIAR.", "The \"< 15 cm\" condition takes FOLLOW to AVOID."),
      [("Olhe a seta que sai de SEGUIR.", "Look at the arrow leaving FOLLOW."), ("10 é menor que 15?", "Is 10 less than 15?")], fig=EST(["SEGUIR", "DESVIAR", "PARAR"], [[0, 1, "< 15 cm"], [1, 0, "linha"], [0, 2, "fim"]], 0)),
    lacunas(("Complete o controle proporcional dos motores. Erro positivo quer dizer linha à esquerda.", "Complete the motors' proportional control. A positive error means the line is to the left."),
      "// erro positivo = linha à esquerda\nint correcao = {{0}} * erro;\nanalogWrite(MOTOR_E, constrain(base {{1}} correcao, 0, 255));\nanalogWrite(MOTOR_D, constrain(base {{2}} correcao, 0, 255));",
      [(["Kp", "base", "erro"], 0), (["-", "+", "*"], 0), (["+", "-", "/"], 0, ("Um motor ganha o que o outro perde.", "One motor gains what the other loses."))],
      ("Correção = Kp × erro. Com a linha à esquerda, o motor esquerdo subtrai e o direito soma: o robô vira para a linha.", "Correction = Kp × error. With the line to the left, the left motor subtracts and the right one adds: the robot turns towards the line."),
      [("Quem multiplica o erro?", "What multiplies the error?"), ("Para virar, as rodas precisam de velocidades diferentes.", "To turn, the wheels need different speeds.")]),
  ],
  escolha(("O aquecedor de um aquário liga com força total sempre que a água está abaixo de 26 °C e passa do ponto. O que melhora?", "An aquarium heater turns on full power whenever the water is below 26 °C and overshoots. What helps?"), [
    op(("Potência proporcional à diferença de temperatura.", "Power proportional to the temperature difference.")), op(("Desligar o termômetro de vez em quando.", "Turn off the thermometer now and then."), ("Sem medir, não há como controlar.", "Without measuring, there's no control.")), op(("Mais potência para chegar logo aos 26 °C.", "More power to reach 26 °C sooner."), ("Passaria ainda mais do ponto.", "It would overshoot even more."))],
    0, ("É o mesmo Kp × erro: perto do alvo, aquece pouco.", "It's the same Kp × error: near the target, it heats gently."),
    [("Qual é o erro aqui?", "What's the error here?"), ("Lembre do robô que ziguezagueava.", "Remember the zigzagging robot.")]),
  [(("Controle proporcional", "Proportional control"), ("Correção = Kp × erro.", "Correction = Kp × error.")),
   (("Kp", "Kp"), ("Ganho: quanto o sistema reage ao erro.", "Gain: how strongly the system reacts to the error.")),
   (("Oscilação", "Oscillation"), ("Vai e volta causado por correção exagerada.", "Back-and-forth caused by overcorrection."))],
  ("Corrija na medida do erro (Kp × erro); se oscilar, baixe o Kp. Modos diferentes viram estados.", "Correct by the size of the error (Kp × error); if it oscillates, lower Kp. Different modes become states."),
  [rev(("Kp alto demais costuma causar:", "Too high a Kp usually causes:"), [("oscilação", "oscillation"), ("lentidão", "sluggishness"), ("nada", "nothing")], 0, ("Correção exagerada.", "Overcorrection.")),
   rev(("Kp = 3, erro = 5. Correção:", "Kp = 3, error = 5. Correction:"), [("15", "15"), ("8", "8"), ("2", "2")], 0, ("3 × 5.", "3 × 5."))])

M14 = mundo(14, ("Robótica", "Robotics"), ("Sentir, pensar e agir: seguidor de linha, controle e comportamentos.", "Sense, think and act: line following, control and behaviors."), [m14l1, m14l2], "robotica")

# ---------------- Mundo 15 · Conectado ----------------
ESP = lambda lig, estado=None: ARD(lig, estado, "esp32")
m15l1 = licao("15-1", ("ESP32 e Wi-Fi", "ESP32 and Wi-Fi"),
  ("3,3 V, segredos fora do código e reconexão.", "3.3 V, secrets out of the code and reconnection."),
  [
    ideia(("Uma placa que fala Wi-Fi", "A board that speaks Wi-Fi"), [
      ("O **ESP32** programa igual ao Arduino, mas tem **Wi-Fi e Bluetooth**, dois núcleos e mais memória. Cuidado: os pinos trabalham em **3,3 V**. Um sensor que manda 5 V precisa de um **divisor** ou conversor de nível.",
       "The **ESP32** is programmed like an Arduino, but it has **Wi-Fi and Bluetooth**, two cores and more memory. Careful: its pins work at **3.3 V**. A sensor that outputs 5 V needs a **divider** or level shifter."),
    ], fig=ESP([{"pino": "4", "peca": "led", "cor": "azul"}], {"4": 1})),
    ideia(("Senha não vai para o GitHub", "Passwords don't go on GitHub"), [
      ("O nome e a senha do Wi-Fi ficam num arquivo separado, como **segredos.h**, que entra no **.gitignore**. Assim você publica o projeto sem publicar a senha de casa.",
       "The Wi-Fi name and password go in a separate file, like **secrets.h**, listed in **.gitignore**. That way you publish the project without publishing your home password."),
      ("E o Wi-Fi cai às vezes: o código precisa **tentar reconectar sem travar** o resto.", "And Wi-Fi drops sometimes: the code must **try to reconnect without blocking** the rest."),
    ], codigo="#include \"segredos.h\"   // REDE e SENHA, fora do Git\n\nvoid loop() {\n  if (WiFi.status() != WL_CONNECTED && millis() - ultimaTentativa > 5000) {\n    WiFi.reconnect();\n    ultimaTentativa = millis();\n  }\n  // o resto continua rodando\n}", quem="dita"),
    escolha(("Um sensor manda 5 V para um pino do ESP32. O que pode acontecer?", "A sensor sends 5 V into an ESP32 pin. What can happen?"), [
      op(("Danificar o pino, que é de 3,3 V.", "Damage the pin, which is 3.3 V.")), op(("Nada: o ESP32 aceita qualquer tensão.", "Nothing: the ESP32 takes any voltage."), ("A entrada é feita para até 3,3 V.", "The input is designed for up to 3.3 V.")), op(("O Wi-Fi fica mais rápido.", "Wi-Fi gets faster."), ("Tensão no pino não muda o Wi-Fi.", "Pin voltage doesn't change Wi-Fi."))],
      0, ("5 V acima do limite pode estragar a entrada. Baixe com divisor.", "5 V above the limit can ruin the input. Bring it down with a divider."),
      [("Qual a tensão dos pinos do ESP32?", "What's the ESP32 pin voltage?"), ("5 é maior que 3,3.", "5 is greater than 3.3.")]),
    numero(("Divisor com R1 = 10 kΩ (em cima) e R2 = 20 kΩ (embaixo), entrada de 5 V. Qual a saída, em volts?", "Divider with R1 = 10 kΩ (top) and R2 = 20 kΩ (bottom), 5 V input. What's the output, in volts?"), 3.33,
      ("5 × 20 ÷ (10 + 20) ≈ 3,33 V: seguro para o ESP32.", "5 × 20 ÷ (10 + 20) ≈ 3.33 V: safe for the ESP32."),
      [("Vsaída = Ventrada × R2 ÷ (R1 + R2).", "Vout = Vin × R2 ÷ (R1 + R2)."), ("5 × 20 ÷ 30.", "5 × 20 ÷ 30.")], unidade="V", tolerancia=.03,
      erros=[(1.67, .03, ("Você usou o R1 em cima da fração; a saída é sobre o R2, o de baixo.", "You used R1 on top of the fraction; the output is across R2, the bottom one."))],
      fig={"tipo": "esquema", "modelo": "divisor", "r1": "10 kΩ", "r2": "20 kΩ", "saida": "Vout → GPIO"}),
    escolha(("Onde guardar a senha do Wi-Fi num projeto que vai para o GitHub?", "Where do you keep the Wi-Fi password in a project going to GitHub?"), [
      op(("Num arquivo segredos.h listado no .gitignore.", "In a secrets.h file listed in .gitignore.")), op(("No começo do sketch, numa linha comentada.", "At the top of the sketch, on a commented line."), ("Comentário também vai para o GitHub.", "Comments go to GitHub too.")), op(("No README, para ninguém esquecer.", "In the README, so nobody forgets."), ("O README é a parte mais lida do repositório.", "The README is the most-read part of the repo."))],
      0, ("Segredo fica fora do Git; publique um segredos.exemplo.h sem a senha real.", "Secrets stay out of Git; publish a secrets.example.h without the real password."),
      [("O que o .gitignore faz?", "What does .gitignore do?"), ("Tudo que está no repositório público é público.", "Everything in a public repo is public.")]),
    escolha(("O Wi-Fi caiu. O código fica num while esperando reconectar, e os sensores param. O que é melhor?", "Wi-Fi dropped. The code sits in a while loop waiting to reconnect, and the sensors stop. What's better?"), [
      op(("Tentar reconectar a cada 5 s e seguir medindo.", "Try reconnecting every 5 s and keep measuring.")), op(("Reiniciar a placa em todo erro de conexão.", "Restart the board on every connection error."), ("Perde os dados e a hora a cada queda.", "It loses data and time on every drop.")), op(("Desligar os sensores enquanto não houver Wi-Fi.", "Turn off the sensors while there's no Wi-Fi."), ("A medição pode ser guardada e enviada depois.", "Measurements can be stored and sent later."))],
      0, ("Mesma ideia do semáforo sem delay: nada pode travar o loop.", "Same idea as the non-blocking traffic light: nothing should block the loop."),
      [("Lembre do Mundo 08.", "Remember World 08."), ("O while trava o quê?", "What does the while block?")]),
  ],
  escolha(("Um projeto usa a chave de uma API de clima. Você vai publicar o código. O que faz com a chave?", "A project uses a weather API key. You're going to publish the code. What do you do with the key?"), [
    op(("Põe num arquivo fora do Git e publica um exemplo sem a chave.", "Put it in a file outside Git and publish an example without the key.")), op(("Deixa no código: ninguém vai procurar lá.", "Leave it in the code: nobody will look there."), ("Robôs varrem o GitHub atrás de chaves.", "Bots scan GitHub looking for keys.")), op(("Troca uma letra da chave para disfarçar.", "Change one letter of the key to disguise it."), ("Disfarce não é proteção.", "Disguise isn't protection."))],
    0, ("Chave é segredo, igual à senha do Wi-Fi.", "A key is a secret, just like the Wi-Fi password."),
    [("Lembre da senha do Wi-Fi.", "Remember the Wi-Fi password."), ("O que o .gitignore protege?", "What does .gitignore protect?")]),
  [(("ESP32", "ESP32"), ("Placa com Wi-Fi e Bluetooth; pinos em 3,3 V.", "Board with Wi-Fi and Bluetooth; pins at 3.3 V.")),
   (("Segredo", "Secret"), ("Senha ou chave que fica fora do repositório (.gitignore).", "Password or key kept out of the repository (.gitignore)."))],
  ("ESP32: 3,3 V nos pinos, segredos fora do Git e reconexão sem travar.", "ESP32: 3.3 V on the pins, secrets out of Git and non-blocking reconnection."),
  [rev(("Os pinos do ESP32 trabalham em:", "ESP32 pins work at:"), [("3,3 V", "3.3 V"), ("5 V", "5 V"), ("12 V", "12 V")], 0, ("Cuidado com sensores de 5 V.", "Watch out for 5 V sensors.")),
   rev(("A senha do Wi-Fi vai num arquivo:", "The Wi-Fi password goes in a file:"), [("listado no .gitignore", "listed in .gitignore"), ("README", "README"), ("comentado no sketch", "commented in the sketch")], 0, ("Fora do repositório.", "Out of the repository."))])

m15l2 = licao("15-2", ("MQTT", "MQTT"),
  ("Publicar, assinar e o broker no meio.", "Publish, subscribe and the broker in the middle."),
  [
    ideia(("Um correio de mensagens", "A message post office"), [
      ("No **MQTT**, a placa **publica** mensagens num **tópico**, como **casa/sala/temperatura**. Um servidor, o **broker**, entrega para quem **assinou** aquele tópico: um painel, um celular, outra placa. Quem publica não precisa conhecer quem lê.",
       "In **MQTT**, the board **publishes** messages to a **topic**, like **home/livingroom/temperature**. A server, the **broker**, delivers them to whoever **subscribed** to that topic: a dashboard, a phone, another board. The publisher doesn't need to know the readers."),
    ], fig=REDE("casa/sala/temperatura  24.5")),
    ideia(("Coringas nos tópicos", "Topic wildcards"), [
      ("Ao assinar, **+** vale um nível: **casa/+/temperatura** pega a sala e o quarto. **#** vale todos os níveis abaixo: **casa/#** pega tudo da casa. Para publicar, o tópico é sempre exato.",
       "When subscribing, **+** matches one level: **home/+/temperature** gets the living room and the bedroom. **#** matches every level below: **home/#** gets everything in the house. When publishing, the topic is always exact."),
    ], quem="zeca", codigo="cliente.subscribe(\"casa/+/temperatura\");\ncliente.publish(\"casa/sala/temperatura\", \"24.5\");"),
    escolha(("Quem entrega a mensagem do ESP32 para o painel no celular?", "Who delivers the ESP32's message to the phone dashboard?"), [
      op(("O broker.", "The broker.")), op(("O roteador, sozinho.", "The router, alone."), ("O roteador só leva os pacotes; quem distribui por tópico é o broker.", "The router only carries packets; the broker distributes by topic.")), op(("O ESP32 manda direto para cada celular.", "The ESP32 sends directly to each phone."), ("No MQTT, a placa não precisa conhecer quem lê.", "In MQTT, the board doesn't need to know the readers."))],
      0, ("Publica → broker → assinantes.", "Publish → broker → subscribers."),
      [("Olhe a figura: o que fica no meio?", "Look at the figure: what's in the middle?"), ("Quem guarda as assinaturas?", "Who keeps the subscriptions?")], fig=REDE("casa/sala/temperatura  24.5")),
    escolha(("Qual assinatura recebe casa/sala/temperatura e casa/quarto/temperatura, mas não casa/sala/umidade?", "Which subscription gets home/livingroom/temperature and home/bedroom/temperature, but not home/livingroom/humidity?"), [
      op(("casa/+/temperatura", "home/+/temperature")), op(("casa/#", "home/#"), ("# pega tudo, inclusive a umidade.", "# gets everything, humidity included.")), op(("casa/sala/#", "home/livingroom/#"), ("Pegaria a umidade da sala e não o quarto.", "It would get the living room humidity and not the bedroom."))],
      0, ("+ troca exatamente um nível: qualquer cômodo, só temperatura.", "+ replaces exactly one level: any room, temperature only."),
      [("+ vale um nível, # vale todos.", "+ is one level, # is all."), ("Que nível muda entre as duas que você quer?", "Which level changes between the two you want?")]),
    ordenar(("Ordene a vida de uma leitura até o painel.", "Order a reading's journey to the dashboard."), [
      ("O sensor mede 24,5 °C", "The sensor measures 24.5 °C"), ("O ESP32 publica em casa/sala/temperatura", "The ESP32 publishes to home/livingroom/temperature"), ("O broker recebe a mensagem", "The broker receives the message"), ("O broker entrega aos assinantes", "The broker delivers to the subscribers"), ("O painel mostra 24,5 °C", "The dashboard shows 24.5 °C")],
      ("Medir, publicar, broker, entregar, mostrar.", "Measure, publish, broker, deliver, show."),
      [("Começa no sensor.", "It starts at the sensor."), ("O broker fica no meio.", "The broker sits in the middle.")]),
    lacunas(("Complete a publicação da umidade do quarto.", "Complete publishing the bedroom humidity."),
      "cliente.{{0}}(\"casa/{{1}}/umidade\", \"61\");",
      [(["publish", "subscribe", "connect"], 0, ("Para mandar, publish; subscribe é para receber.", "To send, publish; subscribe is for receiving.")), (["quarto", "+", "#"], 0, ("Coringas são só para assinar; ao publicar, o tópico é exato.", "Wildcards are only for subscribing; publishing uses an exact topic."))],
      ("publish num tópico exato.", "publish to an exact topic."),
      [("Mandar ou receber?", "Send or receive?"), ("Pode usar + ao publicar?", "Can you use + when publishing?")]),
  ],
  escolha(("Uma horta tem 5 sensores de umidade do solo, cada um publicando em horta/canteiroN/umidade. A bomba d'água deve ouvir todos. Qual assinatura?", "A garden has 5 soil moisture sensors, each publishing to garden/bedN/moisture. The water pump must hear them all. Which subscription?"), [
    op(("horta/+/umidade", "garden/+/moisture")), op(("horta/canteiro1/umidade", "garden/bed1/moisture"), ("Só ouviria o primeiro.", "It would only hear the first one.")), op(("#", "#"), ("Ouviria tudo do broker, até o que não é da horta.", "It would hear everything on the broker, even non-garden topics."))],
    0, ("Mesmo coringa + de um nível, agora para os canteiros.", "Same one-level + wildcard, now for the garden beds."),
    [("O que muda entre os 5 tópicos?", "What changes between the 5 topics?"), ("Qual coringa vale um nível?", "Which wildcard is one level?")]),
  [(("MQTT", "MQTT"), ("Protocolo leve de publicar e assinar por tópicos.", "Lightweight publish/subscribe protocol using topics.")),
   (("Broker", "Broker"), ("Servidor que recebe e entrega as mensagens.", "Server that receives and delivers messages.")),
   (("Tópico", "Topic"), ("Endereço da mensagem, em níveis: casa/sala/temperatura.", "Message address, in levels: home/livingroom/temperature."))],
  ("MQTT: publique em tópico exato; assine com + (um nível) ou # (tudo abaixo); o broker entrega.", "MQTT: publish to an exact topic; subscribe with + (one level) or # (everything below); the broker delivers."),
  [rev(("No MQTT, quem distribui as mensagens é o:", "In MQTT, messages are distributed by the:"), [("broker", "broker"), ("roteador", "router"), ("sensor", "sensor")], 0, ("Fica no meio.", "It sits in the middle.")),
   rev(("casa/# recebe:", "home/# receives:"), [("tudo abaixo de casa", "everything under home"), ("só o tópico casa", "only the home topic"), ("um nível abaixo de casa", "one level under home")], 0, ("# vale todos os níveis.", "# matches every level."))])

M15 = mundo(15, ("Conectado", "Connected"), ("ESP32, Wi-Fi e MQTT: medir aqui e ver no celular, sem vazar senha.", "ESP32, Wi-Fi and MQTT: measure here and see it on the phone, without leaking passwords."), [m15l1, m15l2], "conectado")

# ---------------- Mundo 16 · Embarcado ----------------
TEMPO_ISR = {"tipo": "tempo", "total": 1000, "faixas": [
  {"nome": "loop", "blocos": [[0, 380, "loop", "ok"], [400, 1000, "loop", "ok"]]},
  {"nome": "ISR", "blocos": [[380, 400, "", "luz"]]}]}
m16l1 = licao("16-1", ("Interrupções", "Interrupts"),
  ("Responder na hora, com uma rotina curtinha.", "Responding right away, with a tiny routine."),
  [
    ideia(("A placa para tudo e atende", "The board drops everything and answers"), [
      ("Uma **interrupção** faz a placa pausar o loop no meio, rodar uma função curta, a **ISR**, e voltar de onde parou. Serve para eventos rápidos que não podem ser perdidos: pulsos de um sensor de chuva, um encoder de roda.",
       "An **interrupt** makes the board pause the loop midway, run a short function, the **ISR**, and return where it left off. It's for fast events that can't be missed: pulses from a rain gauge, a wheel encoder."),
      ("No Uno, os pinos 2 e 3 têm interrupção: **attachInterrupt(digitalPinToInterrupt(2), contar, FALLING)**.", "On the Uno, pins 2 and 3 have interrupts: **attachInterrupt(digitalPinToInterrupt(2), count, FALLING)**."),
    ], fig=TEMPO_ISR),
    ideia(("Regras da ISR", "ISR rules"), [
      ("A ISR é **curta**: anota e sai. Nada de **delay**, nada de **Serial**. A variável que a ISR muda e o loop lê é **volatile**, para o compilador sempre buscar o valor atual.",
       "The ISR is **short**: note it and leave. No **delay**, no **Serial**. The variable the ISR changes and the loop reads is **volatile**, so the compiler always fetches the current value."),
      ("**volatile** não basta para números grandes: o Uno lê 1 byte por vez, e um unsigned long tem 4. Se a ISR rodar no meio da leitura, o valor sai misturado. Por isso o loop copia o número entre **noInterrupts()** e **interrupts()**. E o contato do sensor de chuva também quica: a ISR só aceita um pulso novo depois de 10 ms.",
       "**volatile** isn't enough for big numbers: the Uno reads 1 byte at a time, and an unsigned long has 4. If the ISR runs mid-read, the value comes out mixed up. That's why the loop copies the number between **noInterrupts()** and **interrupts()**. And the rain gauge contact bounces too: the ISR only accepts a new pulse after 10 ms."),
    ], quem="dita", codigo="volatile unsigned long pulsos = 0;\nunsigned long ultimoPulso = 0;  // só a ISR usa\n\nvoid contar() {                 // ISR: curtinha\n  unsigned long agora = millis();\n  if (agora - ultimoPulso > 10) { // ignora o quique\n    pulsos++;\n    ultimoPulso = agora;\n  }\n}\n\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), contar, FALLING);\n}\n\nvoid loop() {\n  noInterrupts();\n  unsigned long copia = pulsos; // cópia segura\n  interrupts();\n  // daqui em diante, use só a copia\n}"),
    escolha(("Qual destas pode ficar dentro de uma ISR?", "Which of these can go inside an ISR?"), [
      op(("pulsos++;", "pulses++;")), op(("delay(100);", "delay(100);"), ("delay depende de interrupções, que ficam pausadas dentro da ISR.", "delay depends on interrupts, which are paused inside the ISR.")), op(("Serial.println(pulsos);", "Serial.println(pulses);"), ("Serial é lento e também usa interrupções.", "Serial is slow and also uses interrupts."))],
      0, ("Somar um contador é instantâneo; o resto vai para o loop.", "Incrementing a counter is instant; the rest goes in the loop."),
      [("A ISR precisa ser curta.", "The ISR must be short."), ("O que é instantâneo?", "What's instant?")]),
    escolha(("O contador muda na ISR, mas o loop sempre lê 0. O que falta?", "The counter changes in the ISR, but the loop always reads 0. What's missing?"), [
      op(("Declarar a variável como volatile.", "Declaring the variable volatile.")), op(("Um delay no loop para esperar a ISR.", "A delay in the loop to wait for the ISR."), ("delay não faz o loop ver o valor novo.", "delay doesn't make the loop see the new value.")), op(("Trocar a interrupção para o pino 7.", "Moving the interrupt to pin 7."), ("No Uno, só o 2 e o 3 têm interrupção externa.", "On the Uno, only 2 and 3 have external interrupts."))],
      0, ("Sem volatile, o compilador pode guardar uma cópia velha e nunca reler. Depois, leia o contador entre noInterrupts() e interrupts(), para o valor não sair pela metade.", "Without volatile, the compiler may keep a stale copy and never reread. Then read the counter between noInterrupts() and interrupts(), so the value never comes out half-updated."),
      [("Quem avisa o compilador que a variável muda sozinha?", "What tells the compiler the variable changes on its own?"), ("É uma palavra antes do tipo.", "It's a word before the type.")]),
    lacunas(("Complete para contar quando o pino 2 cai de HIGH para LOW.", "Fill in to count when pin 2 falls from HIGH to LOW."),
      "attachInterrupt(digitalPinToInterrupt({{0}}), contar, {{1}});",
      [(["2", "7", "A0"], 0, ("No Uno, interrupção externa é no 2 ou no 3.", "On the Uno, external interrupts are on 2 or 3.")), (["FALLING", "RISING", "CHANGE"], 0, ("RISING é de LOW para HIGH; queremos a descida.", "RISING is LOW to HIGH; we want the fall."))],
      ("Pino 2, borda de descida: FALLING.", "Pin 2, falling edge: FALLING."),
      [("Quais pinos do Uno têm interrupção?", "Which Uno pins have interrupts?"), ("Cair = ...", "Fall = ...")]),
    numero(("Um pluviômetro dá um pulso a cada 0,2 mm de chuva. A ISR contou 35 pulsos. Quantos mm choveu?", "A rain gauge gives one pulse per 0.2 mm of rain. The ISR counted 35 pulses. How many mm fell?"), 7,
      ("35 × 0,2 = 7 mm.", "35 × 0.2 = 7 mm."), [("Cada pulso vale 0,2 mm.", "Each pulse is 0.2 mm."), ("Multiplique.", "Multiply.")], unidade="mm"),
  ],
  escolha(("Um anemômetro gira e fecha um contato a cada volta. Em ventos fortes, o loop com delay(500) perde voltas. O que resolve?", "An anemometer spins and closes a contact every turn. In strong wind, the loop with delay(500) misses turns. What fixes it?"), [
    op(("Contar as voltas numa interrupção.", "Count the turns in an interrupt.")), op(("Um delay maior entre as leituras.", "A longer delay between readings."), ("Perderia ainda mais voltas.", "It would miss even more turns.")), op(("Ler o pino só uma vez, no setup.", "Read the pin just once, in setup."), ("O setup roda uma vez só.", "setup only runs once."))],
    0, ("Mesmo caso do pluviômetro: pulso rápido → ISR curta com contador volatile e um intervalo mínimo contra o quique.", "Same case as the rain gauge: fast pulse → short ISR with a volatile counter and a minimum interval against bounce."),
    [("O evento é rápido e não pode ser perdido.", "The event is fast and can't be missed."), ("Lembre do pluviômetro.", "Remember the rain gauge.")]),
  [(("Interrupção", "Interrupt"), ("Pausa o loop para atender um evento na hora.", "Pauses the loop to handle an event right away.")),
   (("ISR", "ISR"), ("A função curta que atende a interrupção.", "The short function that handles the interrupt.")),
   (("volatile", "volatile"), ("Avisa que a variável muda fora do fluxo normal.", "Marks a variable that changes outside normal flow."))],
  ("Evento rápido → interrupção. ISR curta, sem delay nem Serial, com variável volatile, copiada no loop com as interrupções pausadas.", "Fast event → interrupt. Short ISR, no delay or Serial, with a volatile variable, copied in the loop with interrupts paused."),
  [rev(("Dentro da ISR, é proibido:", "Inside the ISR, it's forbidden to use:"), [("delay()", "delay()"), ("contador++", "counter++"), ("variáveis", "variables")], 0, ("A ISR tem de ser curta.", "The ISR must be short.")),
   rev(("A variável que a ISR muda deve ser:", "The variable the ISR changes should be:"), [("volatile", "volatile"), ("const", "const"), ("String", "String")], 0, ("Para o loop ver o valor atual.", "So the loop sees the current value."))])

ESTUFA = dict(EST(["ESPERA", "MEDINDO", "REGANDO", "ERRO"], [[0, 1, "10 min", -30], [1, 2, "seco", 30], [2, 0, "30 s", -70], [1, 0, "úmido", -30], [1, 3, "falha", 0]], 1), pos=[[110, 150], [320, 62], [530, 150], [560, 46]])
m16l2 = licao("16-2", ("Máquina de estados", "State machine"),
  ("enum, switch e um modo de cada vez.", "enum, switch and one mode at a time."),
  [
    ideia(("Um modo de cada vez", "One mode at a time"), [
      ("Projeto grande vira bagunça de if. A **máquina de estados** organiza: o sistema está sempre em **um estado** (ESPERA, MEDINDO, REGANDO, ERRO) e **eventos** levam de um estado a outro. Cada seta tem uma condição clara.",
       "Big projects become an if-mess. A **state machine** brings order: the system is always in **one state** (WAITING, MEASURING, WATERING, ERROR) and **events** move it from one state to another. Each arrow has a clear condition."),
    ], fig=ESTUFA),
    ideia(("enum + switch", "enum + switch"), [
      ("Em C++, os estados viram um **enum** e o loop faz um **switch** no estado atual. Cada caso faz seu trabalho e decide se troca de estado. Nada trava: cada volta do loop é rápida. Ao trocar de estado, **anote a hora** que o próximo estado vai usar: sem inicioRega, a bomba desligaria na hora; sem ultima, a placa mediria sem parar.",
       "In C++, the states become an **enum** and the loop does a **switch** on the current state. Each case does its job and decides whether to switch state. Nothing blocks: each loop pass is quick. When you switch state, **note the time** the next state will need: without inicioRega, the pump would turn off right away; without ultima, the board would measure nonstop."),
    ], quem="zeca", codigo="enum Estado { ESPERA, MEDINDO, REGANDO, ERRO };\nEstado estado = ESPERA;\nunsigned long ultima = 0, inicioRega = 0;\n\nvoid loop() {\n  switch (estado) {\n    case ESPERA:\n      if (millis() - ultima > 600000) estado = MEDINDO;\n      break;\n    case MEDINDO:\n      ultima = millis();       // a próxima espera conta daqui\n      if (umidade < 30) {\n        inicioRega = millis(); // a rega conta daqui\n        estado = REGANDO;\n      } else {\n        estado = ESPERA;\n      }\n      break;\n    // ...\n  }\n}"),
    escolha(("A estufa está em MEDINDO e o solo está seco. Qual é o próximo estado?", "The greenhouse is in MEASURING and the soil is dry. What's the next state?"), [
      op(("REGANDO", "WATERING")), op(("ESPERA", "WAITING"), ("Volta para ESPERA quando está úmido.", "It goes back to WAITING when it's moist.")), op(("ERRO", "ERROR"), ("ERRO é só quando o sensor falha.", "ERROR is only when the sensor fails."))],
      0, ("A seta \"seco\" leva de MEDINDO para REGANDO.", "The \"dry\" arrow takes MEASURING to WATERING."),
      [("Olhe as setas que saem de MEDINDO.", "Look at the arrows leaving MEASURING."), ("Qual delas diz seco?", "Which one says dry?")], fig=ESTUFA),
    lacunas(("Complete o caso REGANDO: liga a bomba e volta a esperar depois de 30 s.", "Complete the WATERING case: turn on the pump and go back to waiting after 30 s."),
      "case REGANDO:\n  digitalWrite(BOMBA, HIGH);\n  if (millis() - inicioRega > {{0}}) {\n    digitalWrite(BOMBA, LOW);\n    estado = {{1}};\n  }\n  {{2}};",
      [(["30000", "30", "3000"], 0, ("millis conta em milissegundos: 30 s = 30000.", "millis counts milliseconds: 30 s = 30000.")), (["ESPERA", "MEDINDO", "ERRO"], 0), (["break", "return 0", "delay(30000)"], 0, ("Cada case termina com break; delay travaria tudo.", "Each case ends with break; delay would block everything."))],
      ("30000 ms, volta para ESPERA, break.", "30000 ms, back to WAITING, break."),
      [("30 s em milissegundos.", "30 s in milliseconds."), ("Como termina um case?", "How does a case end?")]),
    escolha(("Por que a máquina de estados é melhor que um monte de if com delay?", "Why is a state machine better than a pile of ifs with delay?"), [
      op(("Cada estado é claro e nada trava o loop.", "Each state is clear and nothing blocks the loop.")), op(("Porque sempre usa menos memória que os if.", "Because it always uses less memory than ifs."), ("Nem sempre; a vantagem é a clareza.", "Not always; the advantage is clarity.")), op(("Porque não precisa de millis para medir tempo.", "Because it doesn't need millis to keep time."), ("Ela usa millis nas condições de tempo.", "It uses millis in timing conditions."))],
      0, ("Clareza e loop sem travar: dá para crescer o projeto sem virar bagunça.", "Clarity and a non-blocking loop: the project can grow without becoming a mess."),
      [("Pense em achar um defeito daqui a um mês.", "Think about finding a bug a month from now."), ("O que acontece com delay?", "What happens with delay?")]),
    ordenar(("Ordene a criação de uma máquina de estados.", "Order building a state machine."), [
      ("Listar os modos do sistema", "List the system's modes"), ("Desenhar as setas com suas condições", "Draw the arrows with their conditions"), ("Criar o enum dos estados", "Create the states enum"), ("Escrever um case para cada estado", "Write one case per state"), ("Testar cada seta", "Test each arrow")],
      ("Primeiro no papel, depois no código, e por fim testar.", "Paper first, then code, then test."),
      [("Comece pelo desenho.", "Start with the drawing."), ("Testar é o fim.", "Testing comes last.")]),
  ],
  escolha(("Uma máquina de café tem: AGUARDANDO, AQUECENDO, PREPARANDO e LIMPEZA. O botão é apertado durante AQUECENDO. O que o código faz?", "A coffee machine has: IDLE, HEATING, BREWING and CLEANING. The button is pressed during HEATING. What does the code do?"), [
    op(("Só o que o case AQUECENDO prevê para o botão.", "Only what the HEATING case defines for the button.")), op(("Pula direto para todos os estados de uma vez.", "Jumps straight into every state at once."), ("Só existe um estado por vez.", "There's only one state at a time.")), op(("Trava esperando o aquecimento terminar.", "Blocks waiting for the heating to finish."), ("Na máquina de estados, nada trava.", "In a state machine, nothing blocks."))],
    0, ("Cada estado decide como reagir ao evento; é a mesma ideia da estufa.", "Each state decides how to react to the event; same idea as the greenhouse."),
    [("Quem decide é o estado atual.", "The current state decides."), ("Lembre do switch.", "Remember the switch.")]),
  [(("Máquina de estados", "State machine"), ("Um estado por vez, eventos levam de um a outro.", "One state at a time; events move between them.")),
   (("enum", "enum"), ("Lista de nomes para os estados.", "List of names for the states.")),
   (("switch/case", "switch/case"), ("Escolhe o trecho do estado atual.", "Picks the code for the current state."))],
  ("Desenhe estados e setas; no código, enum + switch, cada case curto e sem delay.", "Draw states and arrows; in code, enum + switch, each case short and with no delay."),
  [rev(("Numa máquina de estados, o sistema está em:", "In a state machine, the system is in:"), [("um estado por vez", "one state at a time"), ("todos os estados", "every state"), ("nenhum estado", "no state")], 0, ("Um de cada vez.", "One at a time.")),
   rev(("Cada case do switch termina com:", "Each switch case ends with:"), [("break", "break"), ("delay", "delay"), ("setup", "setup")], 0, ("Sem break, cai no próximo.", "Without break, it falls into the next."))])

M16 = mundo(16, ("Embarcado", "Embedded"), ("Interrupções e máquinas de estados: firmware que responde na hora e não vira bagunça.", "Interrupts and state machines: firmware that responds right away and doesn't become a mess."), [m16l1, m16l2], "embarcado")

# ---------------- Mundo 17 · Dispositivos Inteligentes ----------------
SONO = {"tipo": "tempo", "total": 60000, "faixas": [
  {"nome": "ESP32", "blocos": [[0, 2000, "acorda", "luz"], [2000, 60000, "dorme (0,01 mA)", "ok"]]}]}
m17l1 = licao("17-1", ("Energia e sono", "Power and sleep"),
  ("Consumo médio, bateria e dormir quase sempre.", "Average consumption, battery and sleeping most of the time."),
  [
    ideia(("Acordar, medir, dormir", "Wake, measure, sleep"), [
      ("Um ESP32 acordado com Wi-Fi gasta uns **80 mA**. Em **deep sleep** (sono profundo), uns **0,01 mA**. Uma estação que acorda 2 s por minuto, mede, envia e volta a dormir gasta muito menos que uma sempre ligada.",
       "An awake ESP32 with Wi-Fi draws about **80 mA**. In **deep sleep**, about **0.01 mA**. A station that wakes for 2 s every minute, measures, sends and goes back to sleep uses far less than one that's always on."),
      ("**Consumo médio** = (corrente acordado × tempo acordado + corrente dormindo × tempo dormindo) ÷ tempo total.", "**Average draw** = (awake current × awake time + sleep current × sleep time) ÷ total time."),
    ], fig=SONO),
    ideia(("Quanto dura a bateria", "How long the battery lasts"), [
      ("Bateria em **mAh**: 2000 mAh dá 2000 horas a 1 mA, ou 20 h a 100 mA. **Autonomia ≈ capacidade ÷ consumo médio**. Na prática, conte uma folga, porque o regulador e o frio roubam carga.",
       "Battery in **mAh**: 2000 mAh lasts 2000 hours at 1 mA, or 20 h at 100 mA. **Runtime ≈ capacity ÷ average draw**. In practice, keep a margin, because the regulator and cold weather steal charge."),
    ], quem="dita"),
    numero(("Acordada 2 s a 80 mA e dormindo 58 s a 0,01 mA, a cada minuto. Qual o consumo médio, em mA?", "Awake 2 s at 80 mA and asleep 58 s at 0.01 mA, every minute. What's the average draw, in mA?"), 2.68,
      ("(80 × 2 + 0,01 × 58) ÷ 60 ≈ 2,68 mA.", "(80 × 2 + 0.01 × 58) ÷ 60 ≈ 2.68 mA."),
      [("Some corrente × tempo de cada parte.", "Add current × time for each part."), ("Divida pelos 60 s.", "Divide by the 60 s.")], unidade="mA", tolerancia=.05, fig=SONO,
      erros=[(40.005, .5, ("Essa é a média simples das duas correntes; pese pelo tempo de cada uma.", "That's the plain average of the two currents; weight each by its time."))]),
    numero(("Com 2,68 mA de média, quantos dias, aproximadamente, dura uma bateria de 2000 mAh?", "At 2.68 mA average, roughly how many days does a 2000 mAh battery last?"), 31,
      ("2000 ÷ 2,68 ≈ 746 h; 746 ÷ 24 ≈ 31 dias.", "2000 ÷ 2.68 ≈ 746 h; 746 ÷ 24 ≈ 31 days."),
      [("Primeiro em horas: capacidade ÷ consumo.", "First in hours: capacity ÷ draw."), ("Depois divida por 24.", "Then divide by 24.")], unidade=("dias", "days"), tolerancia=1.5,
      erros=[(746, 10, ("Isso está em horas; divida por 24.", "That's in hours; divide by 24."))]),
    escolha(("Sempre ligado a 80 mA, a mesma bateria de 2000 mAh duraria:", "Always on at 80 mA, the same 2000 mAh battery would last:"), [
      op(("cerca de 25 horas", "about 25 hours")), op(("cerca de 31 dias", "about 31 days"), ("Isso é com sono profundo.", "That's with deep sleep.")), op(("um ano", "a year"), ("2000 ÷ 80 dá só 25 h.", "2000 ÷ 80 gives only 25 h."))],
      0, ("2000 ÷ 80 = 25 h. Dormir multiplica a autonomia por cerca de 30.", "2000 ÷ 80 = 25 h. Sleeping multiplies runtime by about 30."),
      [("Capacidade ÷ corrente.", "Capacity ÷ current."), ("2000 ÷ 80.", "2000 ÷ 80.")]),
    escolha(("A estação dorme, mas a bateria acaba em 3 dias. O LED de força da placa fica aceso. Suspeito?", "The station sleeps, but the battery dies in 3 days. The board's power LED stays on. Suspect?"), [
      op(("O LED e o regulador gastam mesmo com o chip dormindo.", "The LED and regulator draw power even with the chip asleep.")), op(("O deep sleep não desliga nada de verdade.", "Deep sleep doesn't really switch anything off."), ("Existe; mas a placa tem mais coisas além do chip.", "It does; but the board has more than just the chip.")), op(("A bateria é grande demais para a placa.", "The battery is too big for the board."), ("Bateria maior duraria mais, não menos.", "A bigger battery would last longer, not less."))],
      0, ("Placas de desenvolvimento têm LED, regulador e conversor USB que não dormem. Meça a corrente real com o multímetro.", "Dev boards have an LED, a regulator and a USB converter that never sleep. Measure the real current with the multimeter."),
      [("O chip dorme, mas e o resto da placa?", "The chip sleeps, but what about the rest of the board?"), ("O que fica aceso?", "What stays lit?")]),
  ],
  escolha(("Um sensor de porta a bateria só precisa avisar quando a porta abre. Qual estratégia economiza mais?", "A battery door sensor only needs to report when the door opens. Which strategy saves the most?"), [
    op(("Dormir e acordar pela interrupção do sensor da porta.", "Sleep and wake on the door sensor's interrupt.")), op(("Verificar a porta a cada 10 ms, acordado.", "Check the door every 10 ms, awake."), ("Ficaria sempre acordado.", "It would always be awake.")), op(("Mandar o estado pelo Wi-Fi a cada segundo.", "Send the state over Wi-Fi every second."), ("Wi-Fi é o que mais gasta.", "Wi-Fi is the biggest drain."))],
    0, ("Junta o sono do Mundo 17 com a interrupção do Mundo 16: só acorda quando precisa.", "Combines sleep from World 17 with the interrupt from World 16: wake only when needed."),
    [("O evento é raro.", "The event is rare."), ("O que pode acordar a placa?", "What can wake the board?")]),
  [(("Deep sleep", "Deep sleep"), ("Sono profundo: o chip gasta quase nada.", "The chip draws almost nothing.")),
   (("mAh", "mAh"), ("Capacidade da bateria: mA que ela dá por uma hora.", "Battery capacity: mA it supplies for one hour.")),
   (("Consumo médio", "Average draw"), ("Média das correntes pesada pelo tempo de cada uma.", "Average of currents weighted by their time."))],
  ("Autonomia = capacidade ÷ consumo médio. Dormir quase sempre e acordar por evento.", "Runtime = capacity ÷ average draw. Sleep almost always and wake on events."),
  [rev(("2000 mAh a 100 mA duram cerca de:", "2000 mAh at 100 mA lasts about:"), [("20 h", "20 h"), ("200 h", "200 h"), ("2 h", "2 h")], 0, ("2000 ÷ 100.", "2000 ÷ 100.")),
   rev(("O que mais aumenta a autonomia de uma estação?", "What most increases a station's runtime?"), [("dormir entre as medições", "sleeping between measurements"), ("Wi-Fi sempre ligado", "Wi-Fi always on"), ("LED aceso", "LED on")], 0, ("Deep sleep.", "Deep sleep."))])

m17l2 = licao("17-2", ("Inteligência na borda", "Intelligence at the edge"),
  ("Decidir no próprio aparelho, com dados e privacidade.", "Deciding on the device itself, with data and privacy."),
  [
    ideia(("Pensar perto do sensor", "Thinking near the sensor"), [
      ("**Computação de borda** é decidir no próprio aparelho, sem mandar tudo para a nuvem. Em vez de enviar o áudio do microfone o dia inteiro, a placa envia só **\"chuva forte às 15:42\"**. Gasta menos dados, menos bateria e protege a **privacidade**.",
       "**Edge computing** means deciding on the device itself, without sending everything to the cloud. Instead of streaming microphone audio all day, the board sends only **\"heavy rain at 15:42\"**. It uses less data, less battery and protects **privacy**."),
    ], fig=REDE("estacao/eventos  chuva_forte")),
    ideia(("TinyML: aprendizado de máquina pequeno", "TinyML: small machine learning"), [
      ("Com **TinyML**, um modelo pequeno roda num microcontrolador: reconhecer o som da chuva, um gesto, uma vibração estranha num motor. O caminho: **coletar** dados reais, **rotular**, **treinar** no computador, **converter** para um modelo pequeno, **embarcar** na placa e **avaliar** no mundo real.",
       "With **TinyML**, a small model runs on a microcontroller: recognizing rain sounds, a gesture, an odd vibration in a motor. The path: **collect** real data, **label** it, **train** on the computer, **convert** to a small model, **embed** on the board and **evaluate** in the real world."),
    ], quem="zeca"),
    ordenar(("Ordene o caminho de um modelo TinyML.", "Order the path of a TinyML model."), [
      ("Coletar sons reais de chuva e de silêncio", "Collect real rain and silence sounds"), ("Rotular cada gravação", "Label each recording"), ("Treinar o modelo no computador", "Train the model on the computer"), ("Converter para um modelo pequeno", "Convert to a small model"), ("Embarcar na placa", "Embed it on the board"), ("Avaliar com chuva de verdade", "Evaluate with real rain")],
      ("Dados primeiro, placa depois, e sempre avaliar no mundo real.", "Data first, board later, and always evaluate in the real world."),
      [("Sem dados, não há o que treinar.", "Without data, there's nothing to train."), ("Avaliar é o último passo.", "Evaluating is the last step.")]),
    escolha(("A estação tem microfone para detectar chuva. O que ela deve enviar para a nuvem?", "The station has a microphone to detect rain. What should it send to the cloud?"), [
      op(("Só o evento: \"chuva forte\" e a hora.", "Only the event: \"heavy rain\" and the time.")), op(("O áudio contínuo, para garantir.", "Continuous audio, just in case."), ("Gasta dados e bateria e pode gravar conversas.", "It wastes data and battery and may record conversations.")), op(("Nada, nunca.", "Nothing, ever."), ("O evento é útil e não expõe ninguém.", "The event is useful and exposes no one."))],
      0, ("Decidir na borda e enviar só o resultado: menos dados, mais privacidade.", "Decide at the edge and send only the result: less data, more privacy."),
      [("Quem pode estar perto do microfone?", "Who might be near the microphone?"), ("O que a nuvem realmente precisa saber?", "What does the cloud really need to know?")]),
    escolha(("O modelo acertou 99% no computador, mas na varanda confunde chuva com o chuveiro do vizinho. O que faltou?", "The model scored 99% on the computer, but on the porch it confuses rain with the neighbor's shower. What was missing?"), [
      op(("Dados de treino com sons parecidos do lugar real.", "Training data with similar sounds from the real place.")), op(("Um processador mais rápido na placa.", "A faster processor on the board."), ("Velocidade não ensina a diferença entre os sons.", "Speed doesn't teach the difference between sounds.")), op(("Mais casas decimais em cada medida.", "More decimal places on each reading."), ("Não muda o que o modelo aprendeu.", "It doesn't change what the model learned."))],
      0, ("O modelo só sabe o que viu: colete exemplos reais, inclusive os que confundem.", "The model only knows what it saw: collect real examples, including the confusing ones."),
      [("O que o modelo viu no treino?", "What did the model see in training?"), ("O chuveiro estava nos dados?", "Was the shower in the data?")]),
    escolha(("Qual é uma vantagem de decidir na borda, e não na nuvem?", "What's one advantage of deciding at the edge rather than in the cloud?"), [
      op(("Funciona mesmo sem internet e responde mais rápido.", "It works even without internet and responds faster.")), op(("Não precisa de bateria nem de fonte.", "It needs no battery or power supply."), ("Ainda precisa de energia.", "It still needs power.")), op(("Qualquer modelo gigante cabe na placa.", "Any giant model fits on the board."), ("Microcontrolador tem pouca memória: o modelo tem de ser pequeno.", "Microcontrollers have little memory: the model must be small."))],
      0, ("Sem ida e volta à nuvem: mais rápido e independente da conexão.", "No round trip to the cloud: faster and independent of the connection."),
      [("O que acontece se o Wi-Fi cair?", "What happens if Wi-Fi drops?"), ("Quanto tempo leva ir e voltar da nuvem?", "How long does a cloud round trip take?")]),
  ],
  escolha(("Uma campainha com câmera vai reconhecer \"pessoa na porta\". Qual desenho respeita mais a privacidade?", "A camera doorbell will recognize \"person at the door\". Which design respects privacy most?"), [
    op(("Reconhecer na placa e mandar só o aviso, sem a imagem.", "Recognize on the board and send only the alert, no image.")), op(("Enviar todo o vídeo para a nuvem, o tempo todo.", "Send all the video to the cloud, all the time."), ("Expõe quem passa na rua o dia inteiro.", "It exposes everyone passing in the street all day.")), op(("Gravar tudo num cartão sem senha, dentro da campainha.", "Record everything on a card with no password, inside the bell."), ("Qualquer um que pegar o cartão vê tudo.", "Anyone who grabs the card sees everything."))],
    0, ("Mesma ideia da chuva: decidir na borda e enviar só o necessário.", "Same idea as the rain: decide at the edge and send only what's needed."),
    [("Lembre do microfone da estação.", "Remember the station's microphone."), ("O que realmente precisa sair da placa?", "What really needs to leave the board?")]),
  [(("Computação de borda", "Edge computing"), ("Decidir no próprio aparelho, perto do sensor.", "Deciding on the device itself, near the sensor.")),
   (("TinyML", "TinyML"), ("Modelos de aprendizado de máquina pequenos em microcontroladores.", "Small machine-learning models on microcontrollers.")),
   (("Privacidade", "Privacy"), ("Enviar só o necessário, sem expor pessoas.", "Sending only what's needed, without exposing people."))],
  ("Decida na borda, envie só eventos e treine com dados reais do lugar.", "Decide at the edge, send only events and train with real data from the place."),
  [rev(("Na borda, a estação envia para a nuvem:", "At the edge, the station sends to the cloud:"), [("só os eventos", "only the events"), ("todo o áudio", "all the audio"), ("nada nunca", "nothing ever")], 0, ("Menos dados, mais privacidade.", "Less data, more privacy.")),
   rev(("Modelo bom no computador e ruim no mundo real precisa de:", "A model that's good on the computer and bad in the real world needs:"), [("dados reais do lugar", "real data from the place"), ("processador maior", "a bigger processor"), ("mais cores na tela", "more screen colors")], 0, ("Ele só sabe o que viu.", "It only knows what it saw."))])

M17 = mundo(17, ("Dispositivos Inteligentes", "Smart Devices"), ("Bateria, sono profundo e decisões na borda, com privacidade.", "Battery, deep sleep and decisions at the edge, with privacy."), [m17l1, m17l2], "inteligentes")

# ---------------- Mundo 18 · Maker ----------------
m18l1 = licao("18-1", ("Da ideia ao protótipo", "From idea to prototype"),
  ("Requisitos, lista de peças, orçamento de energia e testar por partes.", "Requirements, bill of materials, power budget and testing in parts."),
  [
    ideia(("Começar pelo problema", "Start with the problem"), [
      ("Todo projeto começa com **requisitos**: o que precisa fazer, onde vai ficar, quanto tempo sem tomada, quanto pode custar. Depois vem a **lista de peças** (BOM) e o **orçamento de energia**: quanto cada parte gasta.",
       "Every project starts with **requirements**: what it must do, where it will sit, how long without an outlet, how much it can cost. Then comes the **bill of materials** (BOM) and the **power budget**: how much each part draws."),
      ("Segurança: neste curso, só **baixa tensão** (pilhas, USB, até 12 V). Nada de ligar na tomada de 127/220 V.", "Safety: in this course, **low voltage only** (batteries, USB, up to 12 V). Never connect to the 127/220 V mains."),
    ], fig={"tipo": "barramento", "protocolo": "i2c", "disp": [{"nome": "BME280", "end": "0x76"}, {"nome": "OLED", "end": "0x3C"}], "placa": "esp32"}),
    ideia(("Uma parte de cada vez", "One part at a time"), [
      ("Montar tudo e ligar de uma vez é pedir para não saber onde está o defeito. **Teste por partes**: primeiro o sensor sozinho no serial, depois a tela, depois o cartão, depois o Wi-Fi. Só então junte.",
       "Building everything and powering it up at once is asking not to know where the fault is. **Test in parts**: first the sensor alone on serial, then the screen, then the card, then Wi-Fi. Only then combine them."),
    ], quem="dita"),
    escolha(("Qual destes é um requisito, e não uma peça?", "Which of these is a requirement, not a part?"), [
      op(("Funcionar 30 dias sem trocar a bateria.", "Run 30 days without changing the battery.")), op(("Sensor BME280 de temperatura e umidade.", "BME280 temperature and humidity sensor."), ("Isso é uma peça da lista.", "That's a part on the list.")), op(("Tela OLED 128×64 para mostrar os dados.", "128×64 OLED screen to show the data."), ("Também é peça.", "Also a part."))],
      0, ("Requisito diz o que precisa acontecer; a peça é como você resolve.", "A requirement says what must happen; the part is how you solve it."),
      [("Requisito é o quê; peça é o como.", "Requirement is the what; part is the how."), ("Qual frase não nomeia um componente?", "Which sentence doesn't name a component?")]),
    numero(("Orçamento: ESP32 dormindo 0,01 mA, sensor dormindo 0,1 mA e regulador 0,05 mA, sempre. Quanto a estação gasta dormindo, em mA?", "Budget: sleeping ESP32 0.01 mA, sleeping sensor 0.1 mA and regulator 0.05 mA, always. How much does the station draw while asleep, in mA?"), 0.16,
      ("0,01 + 0,1 + 0,05 = 0,16 mA. O sensor gasta mais que o chip!", "0.01 + 0.1 + 0.05 = 0.16 mA. The sensor draws more than the chip!"),
      [("Correntes de partes ligadas juntas se somam.", "Currents of parts powered together add up."), ("Some as três.", "Add all three.")], unidade="mA", tolerancia=.005),
    ordenar(("Ordene a montagem segura do protótipo.", "Order the safe prototype build."), [
      ("Escrever os requisitos", "Write the requirements"), ("Fazer a lista de peças e o orçamento de energia", "Make the parts list and power budget"), ("Testar o sensor sozinho", "Test the sensor alone"), ("Testar a tela e o cartão, um de cada vez", "Test the screen and card, one at a time"), ("Juntar tudo e testar o conjunto", "Combine everything and test the whole")],
      ("Planejar, depois testar parte por parte, e só então juntar.", "Plan, then test part by part, and only then combine."),
      [("Papel antes do ferro de solda.", "Paper before the soldering iron."), ("Juntar é o fim.", "Combining comes last.")]),
    escolha(("Você quer controlar a lâmpada da sala, que é ligada na tomada. O que este curso recomenda?", "You want to control the living room lamp, which runs on mains power. What does this course recommend?"), [
      op(("Usar um produto certificado ou chamar um eletricista.", "Use a certified product or call an electrician.")), op(("Ligar um relé direto na tomada, pela protoboard.", "Wire a relay straight to mains, through the breadboard."), ("Protoboard não é feita para 127/220 V: risco de choque e incêndio.", "Breadboards aren't made for 127/220 V: shock and fire risk.")), op(("Usar fios mais finos.", "Use thinner wires."), ("Fio fino esquenta mais.", "Thin wire heats up more."))],
      0, ("Tensão da tomada mata. Projetos do curso ficam em baixa tensão.", "Mains voltage kills. Course projects stay at low voltage."),
      [("Qual é o limite de tensão do curso?", "What's the course's voltage limit?"), ("127 V é baixa tensão?", "Is 127 V low voltage?")]),
  ],
  escolha(("Um alimentador automático para o gato tem motor, balança e Wi-Fi. Liga tudo e nada funciona. Por onde começar?", "An automatic cat feeder has a motor, scale and Wi-Fi. Everything is powered and nothing works. Where do you start?"), [
    op(("Testar cada parte sozinha, uma de cada vez.", "Test each part alone, one at a time.")), op(("Trocar todas as peças por novas de uma vez.", "Replace every part with new ones at once."), ("Caro e não ensina onde estava o defeito.", "Expensive and doesn't reveal where the fault was.")), op(("Reescrever o código todo do zero.", "Rewrite all the code from scratch."), ("O defeito pode ser na fiação.", "The fault may be in the wiring."))],
    0, ("Mesmo método da estação: dividir para achar.", "Same method as the station: divide to find."),
    [("Lembre do teste por partes.", "Remember testing in parts."), ("Qual parte é a mais simples de testar?", "Which part is simplest to test?")]),
  [(("Requisitos", "Requirements"), ("O que o projeto precisa fazer e em que condições.", "What the project must do and under what conditions.")),
   (("Lista de peças (BOM)", "Bill of materials (BOM)"), ("Todas as peças, quantidades e custo.", "All parts, quantities and cost.")),
   (("Orçamento de energia", "Power budget"), ("Soma do que cada parte gasta.", "Sum of what each part draws."))],
  ("Requisitos → peças → energia → testar por partes → juntar. E só baixa tensão.", "Requirements → parts → power → test in parts → combine. And low voltage only."),
  [rev(("Antes de juntar tudo, você deve:", "Before combining everything, you should:"), [("testar cada parte sozinha", "test each part alone"), ("ligar tudo direto na tomada", "plug everything straight into mains"), ("trocar a placa por outra", "swap the board for another")], 0, ("Dividir para achar.", "Divide to find.")),
   rev(("Correntes de partes ligadas juntas:", "Currents of parts powered together:"), [("se somam", "add up"), ("se anulam", "cancel out"), ("se dividem", "divide")], 0, ("Orçamento de energia.", "Power budget."))])

OBS = lambda: {"tipo": "barramento", "protocolo": "i2c", "disp": [{"nome": "BME280", "end": "0x76"}, {"nome": "OLED", "end": "0x3C"}, {"nome": "RTC", "end": "0x68"}], "placa": "esp32", "ativo": True}
OBS_EST = dict(EST(["DORME", "MEDE", "GRAVA", "ENVIA"], [[0, 1, "10 min", -30], [1, 2, "", -30], [2, 3, "Wi-Fi ok", -30], [3, 0, "", -30], [2, 0, "sem Wi-Fi", 0]], 1), pos=[[110, 140], [320, 56], [530, 140], [320, 224]])
m18l2 = licao("18-2", ("Projeto final: observatório ambiental", "Final project: environmental observatory"),
  ("Tudo junto: sensores, tela, cartão, Wi-Fi e sono.", "Everything together: sensors, screen, card, Wi-Fi and sleep."),
  [
    ideia(("O observatório", "The observatory"), [
      ("Seu projeto final é uma estação para a clareira: **ESP32** + sensor **BME280** (temperatura, umidade e pressão, I2C 0x76) + **LDR** no divisor + **OLED** (0x3C) + **cartão SD** (SPI) + **MQTT**. A cada 10 minutos ela acorda, mede, mostra, grava, envia e volta a dormir.",
       "Your final project is a station for the clearing: **ESP32** + **BME280** sensor (temperature, humidity and pressure, I2C 0x76) + **LDR** in a divider + **OLED** (0x3C) + **SD card** (SPI) + **MQTT**. Every 10 minutes it wakes, measures, shows, logs, sends and goes back to sleep."),
    ], fig=OBS()),
    ideia(("O firmware em estados", "The firmware as states"), [
      ("O coração é uma máquina de estados: **DORME → MEDE → GRAVA → ENVIA → DORME**. Sem Wi-Fi, ela grava no cartão e volta a dormir; envia o que ficou pendente na próxima vez. Nada se perde, nada trava.",
       "The heart is a state machine: **SLEEP → MEASURE → LOG → SEND → SLEEP**. Without Wi-Fi, it logs to the card and goes back to sleep; it sends what's pending next time. Nothing is lost, nothing blocks."),
      ("Cuidado com o sono profundo: ao acordar, o ESP32 **recomeça pelo setup()** com a memória comum apagada. O que precisa ser lembrado vai numa variável **RTC_DATA_ATTR** (por exemplo, quantas linhas faltam enviar) ou no cartão SD (as próprias linhas).",
       "Watch out for deep sleep: on waking, the ESP32 **starts again from setup()** with its ordinary memory wiped. Whatever must be remembered goes in an **RTC_DATA_ATTR** variable (for example, how many lines are still to be sent) or on the SD card (the lines themselves)."),
    ], fig=OBS_EST, quem="dita"),
    escolha(("BME280, OLED e RTC no mesmo I2C. O scanner mostra 0x3C e 0x68, mas não 0x76. O que você investiga?", "BME280, OLED and RTC on the same I2C. The scanner shows 0x3C and 0x68, but not 0x76. What do you investigate?"), [
      op(("A ligação e o endereço do BME280.", "The BME280's wiring and address.")), op(("O baud do monitor serial.", "The serial monitor's baud."), ("O monitor está mostrando os outros endereços normalmente.", "The monitor is showing the other addresses fine.")), op(("O cartão SD e o arquivo de log.", "The SD card and the log file."), ("O SD está no SPI, não no I2C.", "The SD is on SPI, not I2C."))],
      0, ("Só falta um endereço: o barramento está bom, o problema é daquele módulo.", "Only one address is missing: the bus is fine, the problem is that module."),
      [("Os outros dois respondem.", "The other two answer."), ("O BME280 tem dois endereços possíveis.", "The BME280 has two possible addresses.")], fig=OBS()),
    escolha(("No estado GRAVA, o Wi-Fi não conectou. Para onde vai a estação?", "In the LOG state, Wi-Fi didn't connect. Where does the station go?"), [
      op(("DORME, guardando a linha para enviar depois.", "SLEEP, keeping the line to send later.")), op(("ENVIA, insistindo até conseguir.", "SEND, insisting until it works."), ("Insistir gasta a bateria e trava a estação.", "Insisting drains the battery and blocks the station.")), op(("Desliga para sempre até alguém religar.", "Shuts down until someone restarts it."), ("Na próxima vez o Wi-Fi pode voltar.", "Next time Wi-Fi may be back."))],
      0, ("A seta \"sem Wi-Fi\" leva de GRAVA para DORME; o dado já está seguro no cartão.", "The \"no Wi-Fi\" arrow goes from LOG to SLEEP; the data is already safe on the card."),
      [("Olhe as setas que saem de GRAVA.", "Look at the arrows leaving LOG."), ("O dado já foi gravado?", "Has the data been saved yet?")], fig=OBS_EST),
    numero(("A estação acorda a cada 10 minutos. Quantas linhas o cartão ganha em 30 dias?", "The station wakes every 10 minutes. How many lines does the card get in 30 days?"), 4320,
      ("6 por hora × 24 × 30 = 4320 linhas.", "6 per hour × 24 × 30 = 4,320 lines."),
      [("Quantas medições por hora?", "How many readings per hour?"), ("6 × 24 por dia; vezes 30.", "6 × 24 per day; times 30.")]),
    lacunas(("Complete o fim do ciclo: dormir 10 minutos.", "Complete the end of the cycle: sleep for 10 minutes."),
      "esp_sleep_enable_timer_wakeup({{0}}ULL * 60 * 1000000);  // em microssegundos\n{{1}}();",
      [(["10", "600", "1"], 0, ("O cálculo já multiplica por 60 s e por 1.000.000 µs: falta só os minutos.", "The expression already multiplies by 60 s and 1,000,000 µs: only the minutes are missing.")), (["esp_deep_sleep_start", "delay", "loop"], 0, ("delay mantém a placa acordada gastando 80 mA.", "delay keeps the board awake drawing 80 mA."))],
      ("10 minutos e esp_deep_sleep_start().", "10 minutes and esp_deep_sleep_start()."),
      [("O número é em minutos.", "The number is in minutes."), ("Qual função faz dormir de verdade?", "Which function truly sleeps?")]),
    escolha(("O LDR da estação lê 4095 de dia e de noite. O ESP32 tem ADC de 12 bits. Qual a suspeita?", "The station's LDR reads 4095 day and night. The ESP32 has a 12-bit ADC. What's the suspicion?"), [
      op(("Falta o resistor do divisor ou ele está solto.", "The divider resistor is missing or loose.")), op(("Está sempre de dia onde a estação fica.", "It's always daytime where the station is."), ("De noite deveria baixar.", "At night it should drop.")), op(("O Wi-Fi está forte demais e satura o pino.", "Wi-Fi is too strong and saturates the pin."), ("Wi-Fi não fixa a leitura do ADC no topo.", "Wi-Fi doesn't pin the ADC reading at the top."))],
      0, ("4095 é o topo do ADC de 12 bits: o pino vê 3,3 V sempre. Confira o divisor do Mundo 05.", "4095 is the top of a 12-bit ADC: the pin always sees 3.3 V. Check the divider from World 05."),
      [("Qual o maior valor de um ADC de 12 bits?", "What's the largest value of a 12-bit ADC?"), ("O que faz o pino ver sempre a tensão máxima?", "What makes the pin always see the maximum voltage?")]),
  ],
  escolha(("Uma escola quer o observatório no telhado, enviando para um painel na sala de ciências. O que o projeto já resolve e o que falta pensar?", "A school wants the observatory on the roof, sending to a dashboard in the science room. What does the project already solve and what still needs thought?"), [
    op(("Já mede, grava e envia; falta caixa e alcance do Wi-Fi.", "It already measures, logs and sends; it needs an enclosure and Wi-Fi range.")), op(("Já está tudo pronto: é só subir no telhado e ligar.", "Everything's ready: just climb on the roof and switch on."), ("Telhado tem chuva, sol forte e distância do roteador.", "A roof has rain, strong sun and distance from the router.")), op(("Precisa trocar o ESP32 por um computador de verdade.", "It needs to swap the ESP32 for a real computer."), ("O ESP32 dá conta e gasta muito menos.", "The ESP32 handles it and draws much less."))],
    0, ("Requisitos do lugar novo (Mundo 18-1) mudam a caixa e a rede, não o coração do projeto.", "The new place's requirements (World 18-1) change the enclosure and network, not the heart of the project."),
    [("Volte aos requisitos: onde vai ficar?", "Go back to the requirements: where will it sit?"), ("O que o telhado tem que a mesa não tem?", "What does the roof have that the desk doesn't?")]),
  [(("Observatório ambiental", "Environmental observatory"), ("Estação que mede, mostra, grava e envia o clima do lugar.", "Station that measures, shows, logs and sends the local weather.")),
   (("Integração", "Integration"), ("Juntar partes já testadas num sistema que funciona.", "Combining already-tested parts into a working system."))],
  ("Projeto completo = partes testadas + máquina de estados + sono + dados que não se perdem.", "Complete project = tested parts + state machine + sleep + data that's never lost."),
  [rev(("Sem Wi-Fi, o observatório deve:", "Without Wi-Fi, the observatory should:"), [("gravar no cartão e dormir", "log to the card and sleep"), ("insistir até conectar", "insist until it connects"), ("apagar os dados", "delete the data")], 0, ("Envia depois.", "It sends later.")),
   rev(("ADC de 12 bits vai de 0 a:", "A 12-bit ADC goes from 0 to:"), [("4095", "4095"), ("1023", "1023"), ("255", "255")], 0, ("2¹² − 1.", "2¹² − 1."))])

M18 = mundo(18, ("Maker", "Maker"), ("Do problema ao protótipo: o observatório ambiental que junta tudo.", "From problem to prototype: the environmental observatory that brings it all together."), [m18l1, m18l2], "maker")

MUNDOS = [M14, M15, M16, M17, M18]
