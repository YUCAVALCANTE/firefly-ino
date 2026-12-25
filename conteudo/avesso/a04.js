// a04 · O número que vira: tamanho dos tipos, contas com inteiros, a volta do millis e bytes que chegam pela Serial
import { subidas, ligado } from '../../js/avesso/corretor.js';
const pct = (t, u, sem) => { const h = t >> 8 & 255, l = t & 255; return [0xAA, h, l, u, (h + l + u + (sem ? 7 : 0)) & 255]; };
const txt = b => String.fromCharCode(...b);
const fmtT = t => (t < 0 ? '-' : '') + Math.floor(Math.abs(t) / 10) + '.' + Math.abs(t) % 10;
export default {
  id: 'a04', n: 4, mundo: 7, min: 45, peca: 'chip',
  titulo: ['O número que vira', 'The number that wraps'],
  resumo: ['Contas que dão a volta no int de 16 bits, o millis depois de 49 dias e um pacote de bytes para decifrar.', 'Arithmetic that wraps in a 16-bit int, millis after 49 days and a packet of bytes to decode.'],
  caso: [
    ['A bomba da horta comunitária funcionou bem por **49 dias**. No quinquagésimo, ligou e não desligou mais. O programa era o mesmo desde o primeiro dia.', 'The pump in the community garden worked well for **49 days**. On the fiftieth, it switched on and never off. The program was the same as on day one.'],
    ['No mesmo armário, o contador de energia mostra **−2 000 µAh**. Os dois defeitos têm a mesma origem: o número não coube na variável.', 'In the same cabinet, the energy counter shows **−2,000 µAh**. Both faults have the same origin: the number did not fit in the variable.'],
  ],
  licao: [
    { h: ['Cada tipo tem um tamanho', 'Every type has a size'],
      p: [
        ['No Uno, um `int` tem **16 bits** e vai de −32 768 a 32 767. Ao passar do fim, ele dá a volta: 32 767 + 1 vira −32 768. No ESP32, o `int` tem 32 bits. O mesmo sketch pode funcionar num e falhar no outro.', 'On the Uno, an `int` has **16 bits** and spans −32,768 to 32,767. Past the end, it wraps: 32,767 + 1 becomes −32,768. On the ESP32, `int` has 32 bits. The same sketch can work on one and fail on the other.'],
        ['A conta é feita no tamanho dos **operandos**, antes de olhar onde o resultado será guardado. `long x = 200 * 200;` já nasce errado no Uno, porque `200 * 200` é uma conta entre dois `int`. Basta um deles ser `long`: `200L * 200`.', 'The calculation happens at the size of the **operands**, before looking at where the result will be stored. `long x = 200 * 200;` is born wrong on the Uno, because `200 * 200` is a calculation between two `int`s. One of them being `long` is enough: `200L * 200`.'],
      ],
      lado: { tabela: [[['Tipo', 'Type'], ['Bits', 'Bits'], ['Vai de', 'From'], ['Até', 'To']], ['byte', '8', '0', '255'], ['int (Uno)', '16', '−32 768', '32 767'], ['unsigned int (Uno)', '16', '0', '65 535'], ['long', '32', '−2 147 483 648', '2 147 483 647'], ['unsigned long', '32', '0', '4 294 967 295']] } },
    { h: ['Inteiro também corta', 'Integers also truncate'],
      p: [
        ['Divisão entre inteiros joga fora a parte quebrada: `7 / 2` dá 3 e `45 / 60` dá 0. Por isso, **multiplique antes de dividir**, num tipo onde o produto caiba.', 'Integer division discards the fraction: `7 / 2` gives 3 and `45 / 60` gives 0. So **multiply before dividing**, in a type where the product fits.'],
        ['Para arredondar em vez de cortar, some metade do divisor antes: `(a + b / 2) / b`, com a e b positivos.', 'To round instead of truncating, add half the divisor first: `(a + b / 2) / b`, with a and b positive.'],
      ],
      lado: { codigo: '// 45 min a 250 µA, em µAh\n250 * (45 / 60)          // 0: 45/60 cortou\n250 * 45 / 60            // 187: coube\n250 * 1440 / 60          // errado: 360 000 não cabe\n(long)250 * 1440 / 60    // 6000', codigoEn: '// 45 min at 250 µA, in µAh\n250 * (45 / 60)          // 0: 45/60 truncated\n250 * 45 / 60            // 187: it fit\n250 * 1440 / 60          // wrong: 360,000 does not fit\n(long)250 * 1440 / 60    // 6000' } },
    { h: ['A volta que ajuda', 'The wrap that helps'],
      p: [
        ['`millis()` devolve um `unsigned long`. Em 4 294 967 295 ms, **49,7 dias**, ele volta a zero. Comparar com um horário futuro falha nesse dia: `agora > proximo` pode ficar falso por semanas, ou verdadeiro sem parar.', '`millis()` returns an `unsigned long`. At 4,294,967,295 ms, **49.7 days**, it returns to zero. Comparing with a future time fails that day: `now > next` can stay false for weeks, or true nonstop.'],
        ['A **subtração sem sinal** dá a volta junto. Se `inicio` era 4 294 967 000 e agora são 700, `agora - inicio` dá 996: os milissegundos que passaram de verdade.', '**Unsigned subtraction** wraps along. If `start` was 4,294,967,000 and now it is 700, `now - start` gives 996: the milliseconds that really elapsed.'],
      ],
      lado: { codigo: '// frágil\nif (millis() > proximo) { ... }\n\n// resiste à volta\nif (millis() - inicio >= intervalo) { ... }', codigoEn: '// fragile\nif (millis() > next) { ... }\n\n// survives the wrap\nif (millis() - start >= interval) { ... }' } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['O que fica na variável', 'What ends up in the variable'],
      texto: [['Num **Uno**, calcule o que sobra em cada caso. Os dois primeiros dão a volta.', 'On a **Uno**, work out what is left in each case. The first two wrap around.']],
      campos: [
        { rotulo: ['`int x = 200 * 200;` guarda', '`int x = 200 * 200;` stores'], un: '', r: -25536, erros: [[40000, ['40 000 passa de 32 767. Subtraia 65 536 para achar onde a volta para.', '40,000 is above 32,767. Subtract 65,536 to find where the wrap lands.']], [32767, ['O int não para no máximo: ele dá a volta e continua.', 'An int does not stop at the maximum: it wraps and goes on.']]] },
        { rotulo: ['`byte b = 300;` guarda', '`byte b = 300;` stores'], un: '', r: 44, erros: [[255, ['O byte não satura em 255: ele guarda o resto da divisão por 256.', 'A byte does not saturate at 255: it keeps the remainder of dividing by 256.']], [45, ['A volta é a cada 256 valores, contando o zero.', 'It wraps every 256 values, counting zero.']]] },
        { rotulo: ['`int t = millis();` fica negativo depois de', '`int t = millis();` turns negative after'], un: 's', r: 32.8, tol: .1, erros: [[65.5, ['65 s é a volta completa. O número fica negativo na metade dela.', '65 s is the full wrap. The number turns negative halfway.']], [32768, ['Isso está em milissegundos; o campo pede segundos.', 'That is in milliseconds; the field asks for seconds.']]] },
        { rotulo: ['`millis()` volta a zero depois de', '`millis()` returns to zero after'], un: ['dias', 'days'], r: 49.7, tol: .1, erros: [[24.9, ['Esse é o prazo de um `long` com sinal. `millis()` usa os 32 bits sem sinal.', 'That is the limit of a signed `long`. `millis()` uses all 32 bits unsigned.']]] },
      ],
      certo: ['O 49,7 explica a bomba: o programa comparava com um horário futuro.', 'The 49.7 explains the pump: the program compared against a future time.'],
      dicas: [['O int de 16 bits tem 65 536 valores diferentes. Some ou subtraia esse número até cair na faixa.', 'A 16-bit int has 65,536 different values. Add or subtract that number until you land in range.'], ['Um dia tem 86 400 000 ms. Divida 4 294 967 296 por isso.', 'One day has 86,400,000 ms. Divide 4,294,967,296 by that.']] },
    { id: 'e2', tipo: 'sketch', placa: 'uno', titulo: ['O contador de energia', 'The energy counter'],
      texto: [['Conserte `cargaUAh`: ela recebe a corrente em **µA** e o tempo em **minutos** e devolve a carga em **µAh** (corrente × minutos ÷ 60, sem a parte quebrada).', 'Fix `cargaUAh`: it receives the current in **µA** and the time in **minutes** and returns the charge in **µAh** (current × minutes ÷ 60, dropping the fraction).']],
      funcao: { nome: ['cargaUAh', 'cargaUAh'], n: 2 },
      inicio: `long cargaUAh(int corrente, int minutos) {
  return corrente * (minutos / 60);
}
`,
      solucao: `long cargaUAh(int corrente, int minutos) {
  return (long)corrente * minutos / 60;
}
`,
      outras: [`long cargaUAh(int corrente, int minutos) {
  long total = corrente;
  total *= minutos;
  return total / 60;
}
`],
      provas: [
        { nome: ['Uma hora e meia', 'An hour and a half'], confere: f => { const x = f(100, 90); return x !== 150 ? [`100 µA por 90 minutos são 150 µAh, e a função devolveu ${x}. ${x === 100 ? 'A divisão por 60 cortou a meia hora antes da hora.' : ''}`, `100 µA for 90 minutes is 150 µAh, and the function returned ${x}. ${x === 100 ? 'Dividing by 60 first cut off the half hour.' : ''}`] : null; } },
        { nome: ['Um dia inteiro', 'A whole day'], confere: (f, S) => { const i = S.int(150, 900), x = f(i, 1440), c = i * 24; return x !== c ? [`${i} µA por 1440 minutos são ${c} µAh, e saiu ${x}. O produto ${i} × 1440 não cabe em 16 bits: a conta precisa virar long antes da multiplicação.`, `${i} µA for 1440 minutes is ${c} µAh, and ${x} came out. The product ${i} × 1440 does not fit in 16 bits: the calculation must become long before the multiplication.`] : null; } },
        { nome: ['Corrente máxima por três semanas', 'Maximum current for three weeks'], confere: f => { const x = f(32000, 30240), c = 16128000; return x !== c ? [`32 000 µA por 30 240 minutos são ${c} µAh, e saiu ${x}.`, `32,000 µA for 30,240 minutes is ${c} µAh, and ${x} came out.`] : null; } },
      ],
      tipicos: [{ codigo: 'long cargaUAh(int corrente, int minutos) {\n  return corrente * minutos / 60;\n}\n', diz: 'não cabe em 16 bits' }, { codigo: 'long cargaUAh(int corrente, int minutos) {\n  return (long)(corrente * minutos) / 60;\n}\n', diz: 'antes da multiplicação' }, { codigo: 'long cargaUAh(int corrente, int minutos) {\n  return (long)corrente * (minutos / 60);\n}\n', diz: 'cortou a meia hora' }],
      certo: ['Primeiro alargar, depois multiplicar, por último dividir. Essa ordem resolve quase toda conta com inteiros.', 'Widen first, then multiply, then divide. That order solves nearly every integer calculation.'],
      dicas: [['Há dois defeitos: a divisão vem cedo demais e a conta acontece em 16 bits.', 'There are two faults: the division comes too early and the calculation happens in 16 bits.'], ['Um `(long)` na frente do primeiro operando muda a conta toda; em volta do produto pronto, chega tarde.', 'A `(long)` in front of the first operand changes the whole calculation; around the finished product, it arrives too late.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', titulo: ['Décimos sem float', 'Tenths without float'],
      texto: [['O LM35 entrega **10 mV por °C** no A0, e a leitura vai de 0 a 1023 para 0 a 5 V. Então cada milivolt vale **um décimo de grau**.', 'The LM35 outputs **10 mV per °C** on A0, and the reading spans 0 to 1023 for 0 to 5 V. So each millivolt is worth **one tenth of a degree**.'], ['Escreva `decimos(leitura)`, que devolve a temperatura em décimos de grau, **arredondada** para o inteiro mais próximo: leitura × 5000 ÷ 1024. Use só inteiros.', 'Write `decimos(leitura)`, which returns the temperature in tenths of a degree, **rounded** to the nearest integer: reading × 5000 ÷ 1024. Use integers only.']],
      funcao: { nome: ['decimos', 'decimos'], n: 1 },
      inicio: `int decimos(int leitura) {
  // «5000 mV em 1024 passos|5000 mV over 1024 steps»
  return 0;
}
`,
      solucao: `int decimos(int leitura) {
  return (leitura * 5000L + 512) / 1024;
}
`,
      outras: [`int decimos(int leitura) {
  long v = leitura;
  v = v * 5000;
  long resto = v % 1024;
  v = v / 1024;
  if (resto >= 512) v++;
  return v;
}
`],
      provas: [
        { nome: ['Um dia comum', 'An ordinary day'], confere: f => { const x = f(51), c = 249; return x !== c ? [`A leitura 51 equivale a 24,9 °C, ou seja, ${c} décimos. A função devolveu ${x}.${x === 244 || x === 204 ? ' A divisão 5000 ÷ 1024 perdeu a parte quebrada.' : x < 0 || (x < 40 && x) ? ' O produto não coube em 16 bits.' : ''}`, `Reading 51 is 24.9 °C, that is, ${c} tenths. The function returned ${x}.${x === 244 || x === 204 ? ' The division 5000 ÷ 1024 lost its fraction.' : x < 0 || (x < 40 && x) ? ' The product did not fit in 16 bits.' : ''}`] : null; } },
        { nome: ['Arredonda, em vez de cortar', 'Rounds instead of truncating'], confere: f => { for (const l of [3, 20, 47, 99]) { const c = Math.round(l * 5000 / 1024), x = f(l); if (x !== c) return [`A leitura ${l} dá ${(l * 5000 / 1024).toFixed(2).replace('.', ',')}, que arredonda para ${c}. Saiu ${x}. Some meio divisor antes de dividir.`, `Reading ${l} gives ${(l * 5000 / 1024).toFixed(2)}, which rounds to ${c}. ${x} came out. Add half the divisor before dividing.`]; } return null; } },
        { nome: ['A faixa toda', 'The whole range'], confere: f => { for (let l = 0; l < 1024; l += 11) { const c = Math.floor((l * 5000 + 512) / 1024), x = f(l); if (x !== c) return [`Na leitura ${l} o certo é ${c} e saiu ${x}.`, `At reading ${l} the right value is ${c} and ${x} came out.`]; } return null; } },
      ],
      tipicos: [{ troca: [['leitura * 5000L', 'leitura * 5000']], diz: '16 bits' }, { troca: [[' + 512', '']], diz: 'Some meio divisor' }, { codigo: 'int decimos(int leitura) {\n  return leitura * (5000 / 1024);\n}\n', diz: 'perdeu a parte quebrada' }],
      certo: ['Guardar décimos em inteiro é comum em medidores: não acumula erro, ocupa 2 bytes e dispensa a biblioteca de ponto flutuante, que ocupa espaço no Uno.', 'Storing tenths in an integer is common in meters: no accumulated error, 2 bytes, and no need for the floating-point library, which takes space on the Uno.'],
      dicas: [['1023 × 5000 passa de 5 milhões: precisa de `long`. O sufixo L em 5000L já faz isso.', '1023 × 5000 exceeds 5 million: it needs `long`. The L suffix in 5000L does it.'], ['Metade de 1024 é 512. Some antes de dividir.', 'Half of 1024 is 512. Add it before dividing.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', titulo: ['A bomba do quinquagésimo dia', 'The pump on day fifty'],
      texto: [['A bomba está no pino **8**. A cada **10 s** ela deve ligar por **3 s**, para sempre, começando uma dose 10 s depois de energizar. Este código falha quando o `millis()` dá a volta. Conserte.', 'The pump is on pin **8**. Every **10 s** it should run for **3 s**, forever, with the first dose 10 s after power-up. This code fails when `millis()` wraps. Fix it.'], ['A bancada liga a placa poucos segundos antes da volta, para você não esperar 49 dias.', 'The bench powers the board a few seconds before the wrap, so you do not wait 49 days.']],
      sinais: [[8, ['bomba (8)', 'pump (8)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '8', peca: 'led', nome: ['bomba', 'pump'] }] },
      inicio: `const int BOMBA = 8;
unsigned long proxima;
unsigned long desligaEm;
bool ligada = false;

void setup() {
  pinMode(BOMBA, OUTPUT);
  proxima = millis() + 10000;
}

void loop() {
  if (!ligada && millis() > proxima) {
    digitalWrite(BOMBA, HIGH);
    ligada = true;
    desligaEm = millis() + 3000;
    proxima = millis() + 10000;
  }
  if (ligada && millis() > desligaEm) {
    digitalWrite(BOMBA, LOW);
    ligada = false;
  }
}
`,
      solucao: `const int BOMBA = 8;
unsigned long inicio;
bool ligada = false;

void setup() {
  pinMode(BOMBA, OUTPUT);
  inicio = millis();
}

void loop() {
  unsigned long passou = millis() - inicio;
  if (passou >= 10000) {
    inicio += 10000;
    digitalWrite(BOMBA, HIGH);
    ligada = true;
  } else if (ligada && passou >= 3000) {
    digitalWrite(BOMBA, LOW);
    ligada = false;
  }
}
`,
      outras: [`unsigned long t0;
bool on = false;
void setup() { pinMode(8, OUTPUT); t0 = millis(); }
void loop() {
  unsigned long limite = on ? 3000 : 7000;
  static bool primeira = true;
  if (primeira) limite = 10000;
  if (millis() - t0 >= limite) { t0 += limite; on = !on; primeira = false; digitalWrite(8, on ? HIGH : LOW); }
}
`],
      provas: [
        { nome: ['Doses num dia comum', 'Doses on an ordinary day'], cfg: { dur: 45000, volta: 500 }, confere: r => dose(r, 45000) },
        { nome: ['A volta cai com a bomba desligada', 'The wrap falls while the pump is off'], cfg: S => ({ dur: 65000, volta: 500, millis0: 4294967296 - S.int(14000, 19000) }), confere: r => dose(r, 65000) },
        { nome: ['A volta cai com a bomba ligada', 'The wrap falls while the pump is on'], cfg: S => ({ dur: 65000, volta: 500, millis0: 4294967296 - S.int(20500, 22500) }), confere: r => dose(r, 65000) },
      ],
      tipicos: [{ troca: [['passou >= 10000', 'millis() > inicio + 10000']], diz: 'dose' }, { troca: [['inicio += 10000;', '']], diz: 'dose' }],
      certo: ['O programa agora pergunta "quanto tempo passou?" em vez de "que horas são?". Essa pergunta sobrevive à volta.', 'The program now asks "how much time has passed?" instead of "what time is it?". That question survives the wrap.'],
      dicas: [['Guarde o instante em que o ciclo começou e use sempre `millis() - inicio`.', 'Store the instant the cycle started and always use `millis() - start`.'], ['Desligar também é uma diferença: passaram 3000 ms desde o começo da dose?', 'Switching off is also a difference: have 3000 ms passed since the dose started?'], ['Para o ritmo não atrasar, some o período ao início (`inicio += 10000`) em vez de ler o relógio de novo.', 'To keep the rhythm from drifting, add the period to the start (`start += 10000`) instead of reading the clock again.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['Decifre o pacote', 'Decode the packet'],
      texto: [['Um sensor manda pela Serial (9600) pacotes de **5 bytes**: `0xAA`, temperatura (byte alto, byte baixo), umidade, soma. A temperatura é um inteiro **com sinal**, em décimos de grau. A soma é o byte baixo da adição dos três bytes de dados.', 'A sensor sends **5-byte** packets over Serial (9600): `0xAA`, temperature (high byte, low byte), humidity, checksum. The temperature is a **signed** integer in tenths of a degree. The checksum is the low byte of the sum of the three data bytes.'], ['Para cada pacote bom, imprima `T=23.4 U=61`. Pacote com soma errada não imprime nada. Há ruído entre os pacotes, e os bytes chegam aos poucos: o sketch não pode parar de girar para esperar.', 'For every good packet, print `T=23.4 U=61`. A packet with a wrong checksum prints nothing. There is noise between packets, and bytes trickle in: the sketch must not stop spinning to wait.']],
      inicio: `void setup() {
  Serial.begin(9600);
}

void loop() {
  if (Serial.available()) {
    byte b = Serial.read();
    // «guarde os bytes até completar um pacote|store the bytes until a packet is complete»
  }
}
`,
      solucao: `byte dado[4];
int n = -1;            // «-1: esperando o 0xAA|-1: waiting for 0xAA»

void setup() {
  Serial.begin(9600);
}

void mostra() {
  byte soma = dado[0] + dado[1] + dado[2];
  if (soma != dado[3]) return;
  int16_t t = (dado[0] << 8) | dado[1];
  Serial.print("T=");
  Serial.print(t / 10.0, 1);
  Serial.print(" U=");
  Serial.println(dado[2]);
}

void loop() {
  if (Serial.available()) {
    byte b = Serial.read();
    if (n < 0) {
      if (b == 0xAA) n = 0;
    } else {
      dado[n++] = b;
      if (n == 4) { mostra(); n = -1; }
    }
  }
}
`,
      outras: [`struct Leitura { int t; byte u; };
enum Passo { INICIO, ALTO, BAIXO, UMID, SOMA };
Passo passo = INICIO;
Leitura l;
byte soma;
void setup() { Serial.begin(9600); }
void loop() {
  while (Serial.available() > 0) {
    int b = Serial.read();
    switch (passo) {
      case INICIO: if (b == 0xAA) { passo = ALTO; soma = 0; } break;
      case ALTO: l.t = b << 8; soma += b; passo = BAIXO; break;
      case BAIXO: l.t |= b; soma += b; passo = UMID; break;
      case UMID: l.u = b; soma += b; passo = SOMA; break;
      case SOMA:
        if (soma == b) {
          int a = abs(l.t);
          if (l.t < 0) Serial.print("T=-"); else Serial.print("T=");
          Serial.print(a / 10); Serial.print("."); Serial.print(a % 10);
          Serial.print(" U="); Serial.println(l.u);
        }
        passo = INICIO; break;
    }
  }
}
`],
      provas: [
        { nome: ['Um dia quente', 'A warm day'], cfg: S => { const ps = [[S.int(180, 330), S.int(30, 90)], [S.int(256, 350), S.int(30, 90)]]; return { dur: 1500, ps, serialEntra: ps.map((p, i) => [200 + i * 500, txt(pct(...p))]) }; }, confere: confPac },
        { nome: ['Abaixo de zero', 'Below zero'], cfg: S => { const ps = [[-S.int(11, 90), 80], [-S.int(1, 9), 75], [5, 9]]; return { dur: 2200, ps, serialEntra: ps.map((p, i) => [200 + i * 500, txt(pct(...p))]) }; }, confere: confPac },
        { nome: ['Pacote com soma errada', 'Packet with a wrong checksum'], cfg: S => { const a = [S.int(100, 300), 50], b = [S.int(100, 300), 51]; return { dur: 2200, ps: [a, b], serialEntra: [[100, txt(pct(...a))], [600, txt(pct(222, 77, true))], [1100, txt(pct(...b))]] }; }, confere: confPac },
        { nome: ['Ruído e bytes aos poucos', 'Noise and trickling bytes'], cfg: S => { const a = [S.int(100, 300), 60], b = [-S.int(10, 99), 61], pa = pct(...a), pb = pct(...b); return { dur: 2500, ps: [a, b], serialEntra: [[60, txt([3, 200, 17])], ...pa.map((x, i) => [200 + i * 90, txt([x])]), [900, txt([0, 9])], ...pb.map((x, i) => [1000 + i * 130, txt([x])])] }; }, confere: r => confPac(r) || (r.maiorVolta > 60 ? [`O loop ficou ${Math.round(r.maiorVolta)} ms parado esperando bytes. Leia um por volta e guarde onde parou.`, `The loop stood still ${Math.round(r.maiorVolta)} ms waiting for bytes. Read one per turn and remember where you are.`] : null) },
      ],
      tipicos: [{ troca: [['int16_t t =', 'uint16_t t =']], diz: 'sem sinal' }, { troca: [['  if (soma != dado[3]) return;\n', '']], diz: 'soma errada' }, { troca: [['byte soma =', 'int soma =']], diz: 'faltou' }, { troca: [['Serial.print(t / 10.0, 1);', 'Serial.print(t / 10); Serial.print("."); Serial.print(abs(t % 10));']], diz: 'perdeu o sinal' }, { troca: [['      if (b == 0xAA) n = 0;', '      n = 0;']], diz: 'faltou' }],
      certo: ['Início marcado, tamanho fixo e soma de conferência: esse é o esqueleto de quase todo protocolo serial que você vai encontrar num manual.', 'A start marker, a fixed size and a checksum: this is the skeleton of nearly every serial protocol you will meet in a manual.'],
      dicas: [['Use uma variável de posição: esperando o 0xAA, ou no byte 0, 1, 2, 3. Cada byte que chega avança um passo.', 'Use a position variable: waiting for 0xAA, or at byte 0, 1, 2, 3. Each arriving byte advances one step.'], ['`(alto << 8) | baixo` junta os dois bytes. Guardado em `int16_t`, 0xFFFB vira −5.', '`(high << 8) | low` joins the two bytes. Stored in an `int16_t`, 0xFFFB becomes −5.'], ['−0,5 é o caso traiçoeiro: `-5 / 10` dá 0 e perde o sinal. `Serial.print(t / 10.0, 1)` resolve.', '−0.5 is the tricky case: `-5 / 10` gives 0 and loses the sign. `Serial.print(t / 10.0, 1)` solves it.']] },
  ],
  fim: {
    limites: ['Uma soma simples não percebe dois bytes trocados de lugar. A missão do registro usa CRC, que percebe. E `float` também tem fim: guarda cerca de 7 algarismos, então somar 0,01 a 1 000 000 pode não mudar nada.', 'A simple sum does not notice two swapped bytes. The logging mission uses a CRC, which does. And `float` has limits too: it holds about 7 digits, so adding 0.01 to 1,000,000 may change nothing.'],
    trabalho: ['Contador que estoura chega a sistemas críticos. Em 2015, a autoridade de aviação dos Estados Unidos avisou que um contador dos geradores do Boeing 787 estourava depois de **248 dias** ligado e podia cortar a energia do avião; mandou desligar tudo a cada 120 dias, no máximo. O número bate com 32 bits com sinal contando centésimos de segundo.', 'Overflowing counters reach critical systems. In 2015, the US aviation authority warned that a counter in the Boeing 787 generator units overflowed after **248 days** of continuous power and could cut the aircraft\'s electricity; it ordered a full power-down every 120 days at most. The number matches a signed 32-bit counter of hundredths of a second.'],
    ponte: ['Você já sabe medir tempo sem medo da volta. A próxima missão usa isso para domar um botão.', 'You can now measure time without fearing the wrap. The next mission uses that to tame a button.'],
  },
};
function dose(r, dur) {
  const s = subidas(r, 8); const n = Math.floor((dur - 500) / 10000);
  const c = s.findIndex((t, i) => Math.abs(t - (i + 1) * 10000) > 60);
  if (!s.length) return ['A bomba nunca deu uma dose.', 'The pump never gave a dose.'];
  if (c >= 0) return [`A dose ${c + 1} devia começar em ${(c + 1) * 10} s e começou em ${(s[c] / 1000).toFixed(1).replace('.', ',')} s.`, `Dose ${c + 1} should start at ${(c + 1) * 10} s and started at ${(s[c] / 1000).toFixed(1)} s.`];
  if (s.length < n) return [`Em ${dur / 1000} s cabiam ${n} doses e saíram ${s.length}. O que acontece com a sua comparação quando o millis volta a zero?`, `${n} doses fit in ${dur / 1000} s and ${s.length} came out. What happens to your comparison when millis returns to zero?`];
  for (const t of s) { if (t + 3200 > dur) break; const l = ligado(r, 8, t, Math.min(dur, t + 9000)); if (Math.abs(l - 3000) > 60) return [`A dose que começou em ${Math.round(t / 1000)} s durou ${(l / 1000).toFixed(1).replace('.', ',')} s, e o pedido é 3.`, `The dose that started at ${Math.round(t / 1000)} s lasted ${(l / 1000).toFixed(1)} s, and 3 were requested.`]; }
  return null;
}
function confPac(r) {
  const q = r.cfg.ps.map(([t, u]) => `T=${fmtT(t)} U=${u}`), l = r.linhas.map(x => x.txt.trim()).filter(Boolean);
  for (let i = 0; i < Math.max(q.length, l.length); i++) {
    if (l[i] === q[i]) continue;
    if (l[i] == null || q.slice(i + 1).includes(l[i])) return [`Chegou um pacote bom de ${q[i]} e faltou a linha dele.`, `A good packet for ${q[i]} arrived and its line is missing.`];
    if (q[i] == null || (l[i + 1] === q[i])) return [`Saiu a linha "${l[i]}" de um pacote que não era bom. Confira a soma e o byte de início: soma errada não imprime.`, `The line "${l[i]}" came from a packet that was not good. Check the checksum and start byte: a wrong checksum prints nothing.`];
    const t = r.cfg.ps[i][0]; if (t < 0 && /T=\d{4}/.test(l[i])) return [`O certo era "${q[i]}" e saiu "${l[i]}". Os dois bytes foram lidos como número sem sinal.`, `The right line was "${q[i]}" and "${l[i]}" came out. The two bytes were read as an unsigned number.`];
    if (t < 0 && t > -10) return [`O certo era "${q[i]}" e saiu "${l[i]}". Entre −1 e 0 a parte inteira é 0, e o texto perdeu o sinal.`, `The right line was "${q[i]}" and "${l[i]}" came out. Between −1 and 0 the whole part is 0, and the text lost the sign.`];
    return [`O certo era "${q[i]}" e saiu "${l[i]}".`, `The right line was "${q[i]}" and "${l[i]}" came out.`];
  }
  return null;
}
