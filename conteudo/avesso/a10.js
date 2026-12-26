// a10 · O mundo interrompe: contador por interrupção, cópia protegida, cão de guarda e estação de vento e chuva
import { subidas } from '../../js/avesso/corretor.js';
const MM = .25;
// báscula do pluviômetro: contato que quica e fica fechado uns 60 ms
const bascula = (S, ts) => ts.flatMap(t => { const k = S.int(1, 4); return [[t, 0], [t + k * .6, 1], [t + k * 1.1, 0], [t + k * 2, 1], [t + k * 2.3, 0], [t + 60, 1], [t + 60 + k, 0], [t + 61 + k, 1]]; });
const mm = r => r.linhas.map(l => ({ t: l.t / 1000, v: +(l.txt.trim().match(/^mm=(\d+(?:\.\d+)?)$/)?.[1] ?? NaN) }));
const envia = `// «Transmissão pelo rádio: ocupa o programa. Não mexa.|Radio transmission: it keeps the program busy. Do not touch.»
void envia() {
  digitalWrite(13, HIGH);
  delay(900);
  digitalWrite(13, LOW);
}
`;
const isrLenta = r => r.log.maiorISR > 60 ? [`A interrupção levou ${Math.round(r.log.maiorISR)} µs. Lá dentro, só conte ou marque.`, `The interrupt took ${Math.round(r.log.maiorISR)} µs. Inside it, only count or flag.`] : null;
const semInt = r => r.log.semInt > 500 ? [`As interrupções ficaram desligadas por ${(r.log.semInt / 1000).toFixed(1).replace('.', ',')} ms, e pulsos se perderam. Desligue só para copiar.`, `Interrupts were off for ${(r.log.semInt / 1000).toFixed(1)} ms, and pulses were lost. Turn them off only to copy.`] : null;
const vento = (fs, dur) => { const o = []; let t = 7; while (t < dur) { const f = fs.reduce((a, [q, v]) => t >= q ? v : a, 0); if (!f) { t += 50; continue; } o.push([t, 0], [t + 400 / f, 1]); t += 1000 / f; } return o; };
const modem = `// «O modem avisa no pino 4: LOW = ocupado. Às vezes ele trava; o pino 5 o reinicia. Não mexa.|The modem signals on pin 4: LOW = busy. Sometimes it hangs; pin 5 restarts it. Do not touch.»
void ligaModem() {
  pinMode(5, OUTPUT);
  digitalWrite(5, LOW);
  delay(100);
  digitalWrite(5, HIGH);
}

void envia() {
  digitalWrite(13, HIGH);
  delay(20);
  while (digitalRead(4) == LOW) { }
  digitalWrite(13, LOW);
}
`;
// modem: cada envio ocupa por dur(k); trava uma vez no envio nº trava até o pino 5 subir
const mundoModem = (dur, trava = -1) => { let k = 0, preso = false; return { pecas: [{ t: 'sinal', pino: 4, ini: 1, bordas: [] }], aoMudar: (p, v, t, M) => { if (p === 13 && v) { k++; M.poe(4, 0); if (k === trava) preso = true; else if (!preso) M.agenda(M.t + dur(k) * 1000, () => M.poe(4, 1)); } if (p === 5 && v) { preso = false; M.agenda(M.t + 1, () => M.poe(4, 1)); } } }; };
export default {
  id: 'a10', n: 10, mundo: 16, min: 50, peca: 'cata',
  titulo: ['O mundo interrompe', 'The world interrupts'],
  resumo: ['Pulsos de chuva e vento contados mesmo com o programa ocupado, e um cão de guarda para quando ele travar.', 'Rain and wind pulses counted even while the program is busy, and a watchdog for when it hangs.'],
  caso: [
    ['A estação da serra mede chuva com uma **báscula**: a cada **0,25 mm** ela vira e fecha um contato por um instante. Num temporal, o pluviômetro manual juntou 38 mm; a estação marcou **21**.', 'The mountain station measures rain with a **tipping bucket**: every **0.25 mm** it tips and closes a contact for an instant. In a storm, the manual gauge collected 38 mm; the station showed **21**.'],
    ['Enquanto o rádio transmite, por quase um segundo, o programa não olha o pino. E uma vez por mês o modem trava e leva a estação junto, até alguém subir a serra e apertar o reset.', 'While the radio transmits, for almost a second, the program does not look at the pin. And once a month the modem hangs and takes the station with it, until someone climbs the mountain and presses reset.'],
  ],
  licao: [
    { h: ['Uma função que o hardware chama', 'A function the hardware calls'],
      p: [
        ['`attachInterrupt(digitalPinToInterrupt(2), conta, FALLING)` pede ao chip: quando o pino 2 descer, pare tudo, execute `conta` e volte. Vale até no meio de um `delay`. No Uno, só os pinos **2 e 3** fazem isso.', '`attachInterrupt(digitalPinToInterrupt(2), count, FALLING)` asks the chip: when pin 2 falls, stop everything, run `count` and return. It works even in the middle of a `delay`. On the Uno, only pins **2 and 3** do this.'],
        ['A função precisa ser **curtíssima**. Dentro dela o relógio está parado: `delay` não anda, `Serial` pode travar. Conte, marque e saia.', 'The function must be **very short**. Inside it the clock is stopped: `delay` does not advance, `Serial` can hang. Count, flag and leave.'],
      ],
      lado: { codigo: 'volatile unsigned int viradas = 0;\n\nvoid virou() {\n  viradas++;\n}\n\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), virou, FALLING);\n}', codigoEn: 'volatile unsigned int tips = 0;\n\nvoid tipped() {\n  tips++;\n}\n\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), tipped, FALLING);\n}' } },
    { h: ['Dois donos para a mesma variável', 'Two owners for the same variable'],
      p: [
        ['**volatile** avisa o compilador que a variável muda por fora: leia da memória toda vez. Sem isso, o loop pode ficar com um valor velho para sempre.', '**volatile** tells the compiler that the variable changes from outside: read it from memory every time. Without it, loop may hold a stale value forever.'],
        ['E o Uno lê **um byte por vez**. Se a interrupção cair no meio da leitura de um `long`, metade vem de antes e metade de depois: 255 vira 511. Desligue as interrupções **só durante a cópia**.', 'And the Uno reads **one byte at a time**. If the interrupt lands in the middle of reading a `long`, half comes from before and half from after: 255 becomes 511. Turn interrupts off **only during the copy**.'],
      ],
      lado: { codigo: 'noInterrupts();\nunsigned long copia = pulsos;\ninterrupts();\n\n// daqui em diante, use a copia\nSerial.println(copia);', codigoEn: 'noInterrupts();\nunsigned long copy = pulses;\ninterrupts();\n\n// from here on, use the copy\nSerial.println(copy);' } },
    { h: ['O cão de guarda', 'The watchdog'],
      p: [
        ['É um relógio separado que **reinicia a placa** se ninguém o acalmar a tempo. `wdt_enable(WDTO_4S)` liga; `wdt_reset()` acalma. Travou, ninguém acalma, a placa recomeça do `setup`.', 'It is a separate timer that **restarts the board** if nobody calms it in time. `wdt_enable(WDTO_4S)` starts it; `wdt_reset()` calms it. If the program hangs, nobody calms it, and the board starts over from `setup`.'],
        ['Acalme num ponto só, no `loop`, que prove que o programa deu a volta inteira. Dentro de um laço de espera, ou da interrupção, ele perde a serventia.', 'Calm it in a single place, in `loop`, that proves the program completed a full turn. Inside a waiting loop, or in the interrupt, it becomes useless.'],
      ],
      lado: { tabela: [[['Prazo', 'Timeout'], ['Serve para', 'Good for']], ['WDTO_250MS', ['loop curto, sem espera', 'a short loop with no waiting']], ['WDTO_2S', ['esperas de até 1 s', 'waits of up to 1 s']], ['WDTO_8S', ['o máximo do Uno', 'the Uno maximum']]] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'sketch', placa: 'uno', titulo: ['Nenhuma virada perdida', 'No tip gets lost'],
      texto: [['O contato da báscula está no pino **2** (fecha para o GND). O sketch olha o pino só quando sobra tempo. Passe a contagem para uma interrupção e mantenha a linha `mm=1.25` depois de cada envio.', 'The bucket contact is on pin **2** (closes to GND). The sketch only looks at the pin when it has time. Move the counting to an interrupt and keep the `mm=1.25` line after each transmission.'], ['Em cada virada o contato fica fechado por uns **60 ms** e quica por até **10 ms** ao fechar e ao abrir. Duas viradas de verdade nunca vêm com menos de **200 ms**.', 'On each tip the contact stays closed for about **60 ms** and bounces for up to **10 ms** when closing and opening. Two real tips never come less than **200 ms** apart.']],
      sinais: [['d2', ['báscula (2)', 'bucket (2)']], [13, ['rádio (13)', 'radio (13)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'botao', nome: ['báscula', 'bucket'] }] },
      inicio: `int viradas = 0;
int ultimo = HIGH;

${envia}
void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
}

void loop() {
  int agora = digitalRead(2);
  if (agora == LOW && ultimo == HIGH) viradas++;
  ultimo = agora;
  envia();
  Serial.print("mm=");
  Serial.println(viradas * 0.25);
  delay(100);
}
`,
      solucao: `volatile int viradas = 0;
volatile unsigned long ultima = 0;

${envia}
void virou() {
  unsigned long agora = millis();
  if (agora - ultima > 100) {
    viradas++;
    ultima = agora;
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(2), virou, FALLING);
}

void loop() {
  envia();
  noInterrupts();
  int n = viradas;
  interrupts();
  Serial.print("mm=");
  Serial.println(n * 0.25);
  delay(100);
}
`,
      provas: [
        { nome: ['Chuva fina', 'Light rain'], cfg: S => chuva(S, 9000, [1500, 2600]), confere: r => totalMm(r) || isrLenta(r) },
        { nome: ['Temporal', 'Storm'], cfg: S => chuva(S, 15000, [230, 600]), confere: r => totalMm(r) || isrLenta(r) },
      ],
      tipicos: [{ troca: [['volatile int viradas', 'int viradas']], diz: 'volatile' }, { troca: [['  if (agora - ultima > 100) {', '  if (agora - ultima >= 0) {']], diz: 'a mais' }, { troca: [['agora - ultima > 100', 'agora - ultima > 400']], diz: 'perdeu' }, { troca: [['    viradas++;', '    viradas++; Serial.println("oi");']], diz: 'Serial dentro da interrupção' }],
      certo: ['A chuva passou a ser contada mesmo durante a transmissão. O filtro de tempo fica dentro da interrupção porque é uma comparação e uma soma.', 'Rain is now counted even during transmission. The time filter lives inside the interrupt because it is one comparison and one addition.'],
      dicas: [['Declare `volatile int viradas` e ligue a interrupção no setup com FALLING.', 'Declare `volatile int tips` and attach the interrupt in setup with FALLING.'], ['Dentro da interrupção, aceite a virada só se passaram mais de 100 ms da última aceita.', 'Inside the interrupt, accept the tip only if more than 100 ms passed since the last accepted one.']] },
    { id: 'e2', tipo: 'sketch', placa: 'uno', titulo: ['O número que pulou', 'The number that jumped'],
      texto: [['O anemômetro manda até 200 pulsos por segundo no pino **2**. Este sketch imprime o total a cada 100 ms, e de vez em quando mostra **511** no lugar de 255. Conserte.', 'The anemometer sends up to 200 pulses per second on pin **2**. This sketch prints the total every 100 ms, and now and then shows **511** instead of 255. Fix it.']],
      sinais: [['d2', ['pulsos (2)', 'pulses (2)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'modulo', nome: ['vento', 'wind'] }] },
      inicio: `volatile unsigned long pulsos = 0;
unsigned long ultima = 0;

void conta() {
  pulsos++;
}

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), conta, FALLING);
}

void loop() {
  if (millis() - ultima >= 100) {
    ultima += 100;
    Serial.print("n=");
    Serial.println(pulsos);
  }
}
`,
      solucao: `volatile unsigned long pulsos = 0;
unsigned long ultima = 0;

void conta() {
  pulsos++;
}

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), conta, FALLING);
}

void loop() {
  if (millis() - ultima >= 100) {
    ultima += 100;
    noInterrupts();
    unsigned long copia = pulsos;
    interrupts();
    Serial.print("n=");
    Serial.println(copia);
  }
}
`,
      provas: [{ nome: ['O total nunca salta', 'The total never jumps'], cfg: S => { const o = []; let t = 50; for (let i = 1; i <= 540; i++) { o.push([t, 0], [t + 2, 1]); t += i % 256 === 255 ? 350 : S.int(5, 7); } return { dur: t + 500, partir: true, tot: 540, bs: o, pecas: [{ t: 'sinal', pino: 2, ini: 1, bordas: o }] }; }, confere: r => {
        const l = r.linhas.map(x => ({ t: x.t / 1000, v: +(x.txt.match(/^n=(\d+)\s*$/)?.[1] ?? NaN) })); if (!l.length || l.some(x => Number.isNaN(x.v))) return ['Mantenha a linha no formato `n=123`.', 'Keep the line in the form `n=123`.'];
        for (const x of l) { const c = r.cfg.bs.filter(([t, v]) => !v && t <= x.t).length; if (Math.abs(x.v - c) > 6) return [`Aos ${Math.round(x.t)} ms o total era ${c} e saiu ${x.v}. A interrupção caiu no meio da leitura dos 4 bytes.`, `At ${Math.round(x.t)} ms the total was ${c} and ${x.v} came out. The interrupt landed in the middle of reading the 4 bytes.`]; }
        return semInt(r) || (l.length < r.t / 125 ? ['As linhas deviam sair a cada 100 ms.', 'Lines should come out every 100 ms.'] : null);
      } }],
      tipicos: [{ troca: [['    noInterrupts();\n', ''], ['    interrupts();\n', '']], diz: 'no meio da leitura' }, { troca: [['    interrupts();\n', ''], ['    Serial.println(copia);\n', '    Serial.println(copia);\n    Serial.flush();\n    interrupts();\n']], diz: 'desligadas' }, { troca: [['    interrupts();\n', '']], diz: 'saiu' }],
      certo: ['Quatro microssegundos sem interrupção bastam para copiar 4 bytes. Um defeito que aparecia uma vez por dia sumiu com três linhas.', 'A few microseconds without interrupts are enough to copy 4 bytes. A fault that showed up once a day vanished with three lines.'],
      dicas: [['A leitura de `pulsos` leva quatro passos no Uno. Proteja só ela.', 'Reading `pulses` takes four steps on the Uno. Protect only that.'], ['`noInterrupts();` copie `interrupts();` e imprima a cópia depois.', '`noInterrupts();` copy `interrupts();` and print the copy afterwards.']] },
    { id: 'e3', tipo: 'escolha', titulo: ['O que cabe na interrupção', 'What fits in an interrupt'],
      texto: [['Um colega quer gravar cada virada da báscula num cartão SD, com data e hora, no instante em que ela acontece. Gravar leva de **5 a 200 ms**. As viradas vêm com 200 ms ou mais entre elas.', 'A colleague wants to save each bucket tip to an SD card, with date and time, the instant it happens. Writing takes **5 to 200 ms**. Tips come 200 ms or more apart.'], ['Qual desenho funciona?', 'Which design works?']],
      opcoes: [
        [['Gravar dentro da interrupção, já que 200 ms ainda cabem entre uma virada e a seguinte.', 'Write inside the interrupt, since 200 ms still fits between one tip and the next.'], ['A biblioteca do SD precisa de relógio e de outras interrupções, que estão paradas ali dentro. A placa trava na primeira gravação.', 'The SD library needs the clock and other interrupts, which are stopped in there. The board hangs on the first write.'], false],
        [['Na interrupção, só marcar `virou = true`; no loop, gravar com a hora do momento em que ele vê a marca.', 'In the interrupt, only set `tipped = true`; in loop, write with the time at which it sees the flag.'], ['Quase. Se duas viradas vierem durante uma gravação de 200 ms, a marca só guarda uma, e a hora gravada é a do loop.', 'Close. If two tips arrive during a 200 ms write, the flag keeps only one, and the recorded time is the loop\'s.'], false],
        [['Na interrupção, guardar `millis()` numa fila curta; no loop, tirar da fila e gravar um por um.', 'In the interrupt, store `millis()` in a short queue; in loop, take from the queue and write one by one.'], ['O instante fica certo, nada se perde enquanto o cartão está ocupado, e a interrupção dura microssegundos.', 'The instant is right, nothing is lost while the card is busy, and the interrupt lasts microseconds.'], true],
        [['Desligar as interrupções enquanto o cartão grava e religar depois, para uma coisa não atropelar a outra.', 'Turn interrupts off while the card writes and back on afterwards, so that one thing does not run over the other.'], ['O hardware guarda só um aviso pendente por pino. E `millis()` para de contar durante os 200 ms.', 'The hardware keeps only one pending notice per pin. And `millis()` stops counting during the 200 ms.'], false],
      ],
      dicas: [['Separe o que é urgente (saber quando) do que é demorado (gravar).', 'Separate what is urgent (knowing when) from what is slow (writing).'], ['Pense em duas viradas durante a mesma gravação demorada.', 'Think of two tips during the same slow write.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', titulo: ['O modem que trava', 'The modem that hangs'],
      texto: [['A estação envia um dado por segundo e imprime `«envio|sent»=1`, `«envio|sent»=2`... Um envio normal ocupa até **1,5 s**. Uma vez, o modem trava, e `envia()` nunca volta.', 'The station sends one reading per second and prints `«envio|sent»=1`, `«envio|sent»=2`... A normal transmission takes up to **1.5 s**. Once, the modem hangs, and `envia()` never returns.'], ['Sem mexer nas funções do modem, faça a placa se recuperar sozinha em até **5 s**. Os envios normais não podem causar reinício.', 'Without touching the modem functions, make the board recover on its own within **5 s**. Normal transmissions must not cause a restart.']],
      sinais: [[13, ['envio (13)', 'sending (13)']], ['d4', ['modem (4)', 'modem (4)']], [5, ['reinício (5)', 'restart (5)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '4', peca: 'modulo', nome: 'modem' }] },
      inicio: `int enviados = 0;
${modem}
void setup() {
  Serial.begin(115200);
  pinMode(4, INPUT);
  pinMode(13, OUTPUT);
  ligaModem();
}

void loop() {
  envia();
  enviados++;
  Serial.print("«envio|sent»=");
  Serial.println(enviados);
  delay(1000);
}
`,
      solucao: `#include <avr/wdt.h>
int enviados = 0;

${modem}
void setup() {
  Serial.begin(115200);
  pinMode(4, INPUT);
  pinMode(13, OUTPUT);
  ligaModem();
  wdt_enable(WDTO_4S);
}

void loop() {
  wdt_reset();
  envia();
  enviados++;
  Serial.print("«envio|sent»=");
  Serial.println(enviados);
  delay(1000);
}
`,
      provas: [
        { nome: ['Envios normais', 'Normal transmissions'], cfg: S => ({ dur: 20000, volta: 200, ...mundoModem(k => 200 + (k * S.int(300, 700)) % 1300) }), confere: r => r.log.resets.length ? [`A placa reiniciou ${r.log.resets.length} vez(es) sem nada travado. O prazo do cão de guarda precisa ser maior que um envio normal mais a espera.`, `The board restarted ${r.log.resets.length} time(s) with nothing hung. The watchdog timeout must exceed a normal transmission plus the wait.`] : r.linhas.length < 7 ? ['Saíram poucos envios.', 'Too few transmissions came out.'] : null },
        { nome: ['O modem trava', 'The modem hangs'], cfg: S => ({ dur: 24000, volta: 200, ...mundoModem(() => 300, S.int(3, 5)) }), confere: r => { const w = r.log.resets; if (!w.length) return ['O modem travou e a estação ficou parada para sempre.', 'The modem hung and the station stayed stuck forever.']; if (w.length > 1) return ['A placa entrou num ciclo de reinícios. O modem foi religado no setup?', 'The board entered a restart cycle. Was the modem restarted in setup?']; const t = w[0].t / 1000, a = subidas(r, 13).filter(x => x < t).at(-1); return t - a > 5200 ? [`A recuperação levou ${((t - a) / 1000).toFixed(1).replace('.', ',')} s; o limite é 5.`, `Recovery took ${((t - a) / 1000).toFixed(1)} s; the limit is 5.`] : r.linhas.filter(x => x.t / 1000 > t).length < 4 ? ['Depois do reinício, os envios não voltaram.', 'After the restart, transmissions did not resume.'] : null; } },
      ],
      tolera: ['preso'],
      tipicos: [{ troca: [['WDTO_4S', 'WDTO_1S']], diz: 'sem nada travado' }, { troca: [['WDTO_4S', 'WDTO_8S']], diz: 'o limite é 5' }, { troca: [['  while (digitalRead(4) == LOW) { }', '  while (digitalRead(4) == LOW) { wdt_reset(); }']], diz: 'parada para sempre' }, { troca: [['  wdt_reset();\n  envia();', '  envia();']], diz: 'sem nada travado' }],
      certo: ['A estação cai e levanta sozinha em 4 s, e ninguém precisa subir a serra. Em produto, registre também a causa do reinício: ela conta quantas vezes o defeito aconteceu.', 'The station falls and gets up on its own in 4 s, and nobody has to climb the mountain. In a product, also record the cause of the restart: it tells how often the fault happened.'],
      dicas: [['`#include <avr/wdt.h>`, `wdt_enable(...)` no fim do setup e `wdt_reset()` uma vez por loop.', '`#include <avr/wdt.h>`, `wdt_enable(...)` at the end of setup and `wdt_reset()` once per loop.'], ['O pior loop normal tem 1,5 s de envio e 1 s de espera. Os prazos são 1, 2, 4 e 8 s.', 'The worst normal loop has 1.5 s of sending and 1 s of waiting. The timeouts are 1, 2, 4 and 8 s.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['A estação da serra', 'The mountain station'],
      texto: [['Junte tudo. **Vento** no pino **2**: 1 pulso por segundo equivale a **2,4 km/h**, sem quique. **Chuva** no pino **3**: 0,25 mm por virada, com o mesmo contato da primeira etapa (quica ao fechar e ao abrir).', 'Put it all together. **Wind** on pin **2**: 1 pulse per second equals **2.4 km/h**, no bounce. **Rain** on pin **3**: 0.25 mm per tip, with the same contact as in the first step (it bounces when closing and opening).'], ['A cada **5 s ou um pouco mais**, chame `envia()` e imprima `«vento|wind»=12.0 «chuva|rain»=0.50`: vento médio desde a linha anterior (1 casa) e chuva total desde que a placa ligou (2 casas).', 'Every **5 s or a little more**, call `envia()` and print `«vento|wind»=12.0 «chuva|rain»=0.50`: average wind since the previous line (1 decimal) and total rain since power-up (2 decimals).'], ['O envio dura de 0,1 a 6 s e varia; o vento precisa sair certo mesmo assim. Se o modem travar, a placa se recupera em até **9 s**, e a chuva pode recomeçar do zero.', 'Sending lasts 0.1 to 6 s and varies; the wind must still come out right. If the modem hangs, the board recovers within **9 s**, and rain may restart from zero.']],
      sinais: [['d2', ['vento (2)', 'wind (2)']], ['d3', ['chuva (3)', 'rain (3)']], [13, ['envio (13)', 'sending (13)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'modulo', nome: ['vento', 'wind'] }, { pino: '3', peca: 'modulo', nome: ['chuva', 'rain'] }, { pino: '4', peca: 'modulo', nome: 'modem' }] },
      tolera: ['preso'],
      inicio: `${modem}
void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
  pinMode(4, INPUT);
  pinMode(13, OUTPUT);
  ligaModem();
}

void loop() {
}
`,
      solucao: `#include <avr/wdt.h>
volatile unsigned int pulsos = 0;
volatile unsigned int viradas = 0;
volatile unsigned long ultimaVirada = 0;
unsigned long inicio = 0;

${modem}
void ventou() {
  pulsos++;
}

void virou() {
  unsigned long agora = millis();
  if (agora - ultimaVirada > 100) {
    viradas++;
    ultimaVirada = agora;
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
  pinMode(4, INPUT);
  pinMode(13, OUTPUT);
  ligaModem();
  attachInterrupt(digitalPinToInterrupt(2), ventou, FALLING);
  attachInterrupt(digitalPinToInterrupt(3), virou, FALLING);
  inicio = millis();
  wdt_enable(WDTO_8S);
}

void loop() {
  wdt_reset();
  if (millis() - inicio < 5000) return;
  noInterrupts();
  unsigned long agora = millis();
  unsigned int p = pulsos;
  pulsos = 0;
  unsigned int v = viradas;
  interrupts();
  float segundos = (agora - inicio) / 1000.0;
  inicio = agora;
  envia();
  Serial.print("«vento|wind»=");
  Serial.print(p / segundos * 2.4, 1);
  Serial.print(" «chuva|rain»=");
  Serial.println(v * 0.25);
}
`,
      provas: [
        { nome: ['Vento constante, sem chuva', 'Steady wind, no rain'], cfg: S => estacao(S, 32000, [[0, S.int(4, 12)]], [], () => 100), confere: est },
        { nome: ['Envios de duração variada', 'Transmissions of varying length'], cfg: S => estacao(S, 40000, [[0, S.int(20, 40)]], [], k => [6000, 100, 5800, 700, 6100, 400][k % 6]), confere: est },
        { nome: ['Temporal com rajadas', 'Storm with gusts'], cfg: S => { const ts = []; let t = 900; while (t < 38000) { ts.push(t); t += S.int(230, 700); } return estacao(S, 40000, [[0, 10], [9000, 60], [16000, 25], [30000, 0]], ts, k => 300 + (k * 900) % 2000); }, confere: est },
        { nome: ['O modem trava', 'The modem hangs'], cfg: S => estacao(S, 45000, [[0, 15]], [3000, 4000], () => 300, 3), confere: r => { const w = r.log.resets; if (w.length !== 1) return w.length ? ['A placa reiniciou mais de uma vez para um travamento só.', 'The board restarted more than once for a single hang.'] : ['O modem travou e a estação ficou parada para sempre.', 'The modem hung and the station stayed stuck forever.']; const t = w[0].t / 1000, a = subidas(r, 13).filter(x => x < t).at(-1); return t - a > 9200 ? ['A recuperação passou de 9 s.', 'Recovery took over 9 s.'] : r.linhas.filter(x => x.t / 1000 > t).length < 2 ? ['Depois do reinício, as linhas não voltaram.', 'After the restart, lines did not resume.'] : null; } },
      ],
      tipicos: [{ troca: [['float segundos = (agora - inicio) / 1000.0;', 'float segundos = 5;']], diz: 'tempo que passou' }, { troca: [['  pulsos = 0;\n', '']], diz: 'vento' }, { troca: [['  if (agora - ultimaVirada > 100) {', '  if (true) {']], diz: 'chuva' }, { troca: [['  wdt_enable(WDTO_8S);\n', '']], diz: 'parada para sempre' }],
      certo: ['A estação conta tudo que acontece, sabe quanto tempo passou de verdade e se levanta quando cai. Ela está pronta para ficar sozinha.', 'The station counts everything that happens, knows how much time really passed and gets up when it falls. It is ready to be left alone.'],
      dicas: [['Copie e zere os pulsos na mesma janela sem interrupções; a chuva você só copia.', 'Copy and reset the pulses in the same window without interrupts; rain you only copy.'], ['A média é pulsos ÷ segundos que passaram **de verdade** entre uma cópia e a outra, e o envio alonga isso.', 'The average is pulses ÷ seconds that **really** passed between one copy and the next, and sending stretches that.'], ['Se o loop gira solto e acalma o cão no começo, só um `envia()` preso passa de 8 s.', 'If loop spins freely and calms the watchdog at the top, only a stuck `envia()` exceeds 8 s.']] },
  ],
  fim: {
    limites: ['Acima de alguns milhares de pulsos por segundo, até a interrupção curta pesa. Os microcontroladores têm contadores de hardware (Timer1 no Uno, PCNT no ESP32) que contam sem ocupar o programa. E teste o cão de guarda na sua placa: Nanos com bootloader antigo podem ficar reiniciando sem parar depois dele.', 'Above a few thousand pulses per second, even a short interrupt weighs. Microcontrollers have hardware counters (Timer1 on the Uno, PCNT on the ESP32) that count without occupying the program. And test the watchdog on your own board: Nanos with an old bootloader may keep restarting forever after it fires.'],
    trabalho: ['Leitura partida e variável sem volatile estão entre os defeitos mais caros de firmware, porque aparecem uma vez por mês e somem quando alguém vai olhar. Agora você os reconhece lendo o código.', 'Torn reads and missing volatile are among the most expensive firmware faults, because they show up once a month and vanish when someone looks. Now you can spot them by reading the code.'],
    ponte: ['Com medida confiável e tempo certo, dá para controlar: a próxima missão mantém uma temperatura no lugar.', 'With reliable measurement and correct timing, you can control: the next mission keeps a temperature in place.'],
  },
};
function chuva(S, dur, [a, b]) { const ts = []; let t = S.int(300, 700); while (t < dur - 2500) { ts.push(t); t += S.int(a, b); } return { dur, ts, pecas: [{ t: 'sinal', pino: 2, ini: 1, bordas: bascula(S, ts) }] }; }
function totalMm(r) {
  const l = mm(r); if (!l.length || l.some(x => Number.isNaN(x.v))) return ['Mantenha a linha no formato `mm=1.25`.', 'Keep the line in the form `mm=1.25`.'];
  if (subidas(r, 13).length < r.t / 1300) return ['As transmissões do rádio precisam continuar acontecendo.', 'The radio transmissions must keep happening.'];
  const c = r.cfg.ts.length * MM, v = l.at(-1).v; return Math.abs(v - c) < .01 ? null : v < c ? [`Caíram ${c.toFixed(2).replace('.', ',')} mm e a estação marcou ${v.toFixed(2).replace('.', ',')}: ela perdeu viradas.`, `${c.toFixed(2)} mm fell and the station showed ${v.toFixed(2)}: it lost tips.`] : [`Caíram ${c.toFixed(2).replace('.', ',')} mm e a estação marcou ${v.toFixed(2).replace('.', ',')}: o quique contou viradas a mais.`, `${c.toFixed(2)} mm fell and the station showed ${v.toFixed(2)}: bounce counted extra tips.`];
}
function estacao(S, dur, fs, ts, d, trava) { const m = mundoModem(d, trava); return { dur, volta: 300, fs, ts, aoMudar: m.aoMudar, pecas: [...m.pecas, { t: 'sinal', pino: 2, ini: 1, bordas: vento(fs, dur) }, { t: 'sinal', pino: 3, ini: 1, bordas: bascula(S, ts) }] }; }
function est(r) {
  const envios = subidas(r, 13); if (r.log.resets.length) return ['A placa reiniciou sem nada travado.', 'The board restarted with nothing hung.'];
  if (r.linhas.length < r.t / 9500 - 1) return [`Saíram ${r.linhas.length} linhas em ${r.t / 1000} s.`, `${r.linhas.length} lines came out in ${r.t / 1000} s.`];
  if (envios.length < r.linhas.length) return ['Cada linha precisa do seu `envia()`.', 'Each line needs its `envia()`.'];
  const w = r.cfg.pecas[1].bordas.filter(b => !b[1]).map(b => b[0]);
  for (const [i, x] of r.linhas.entries()) {
    const m = x.txt.trim().match(/^(?:vento|wind)=(\d+\.\d) (?:chuva|rain)=(\d+\.\d\d)$/); if (!m) return [`A linha "${x.txt.trim()}" não está no formato \`vento=12.0 chuva=0.50\`.`, `The line "${x.txt.trim()}" is not in the form \`wind=12.0 rain=0.50\`.`];
    // o aluno pode copiar antes ou depois do envio: aceita as duas janelas
    const t = x.t / 1000, e = envios.filter(q => q < t).at(-1); const med = (a, b) => w.filter(q => q > a && q <= b).length / (b - a) * 1000 * 2.4;
    const antes = i ? r.linhas[i - 1].t / 1000 : 100, eAnt = i ? envios.filter(q => q < antes).at(-1) : 100; if (Math.max(t - antes, e - eAnt) < 4800) return [`Duas linhas saíram com ${((t - antes) / 1000).toFixed(1).replace('.', ',')} s entre elas.`, `Two lines came out ${((t - antes) / 1000).toFixed(1)} s apart.`];
    const c = [med(eAnt, e), med(antes, t)], v = +m[1], f = Math.max(1, c[0] * .06); if (!c.some(q => Math.abs(q - v) <= f)) return [`Aos ${Math.round(t / 1000)} s o vento médio era ${c[0].toFixed(1).replace('.', ',')} km/h e saiu ${m[1]}. Use o tempo que passou de verdade e zere os pulsos em cada janela.`, `At ${Math.round(t / 1000)} s the average wind was ${c[0].toFixed(1)} km/h and ${m[1]} came out. Use the time that really passed and reset the pulses in each window.`];
    const ch = [e, t].map(q => r.cfg.ts.filter(z => z <= q).length * MM); if (+m[2] < ch[0] - .26 || +m[2] > ch[1] + .01) return [`Aos ${Math.round(t / 1000)} s a chuva total era ${ch[0].toFixed(2).replace('.', ',')} mm e saiu ${m[2]}.`, `At ${Math.round(t / 1000)} s the total rain was ${ch[0].toFixed(2)} mm and ${m[2]} came out.`];
  }
  return null;
}
