// a09 · I2C na unha: pull-up, varredura, complemento de dois, captura do barramento e um leitor que aguenta sensor sumindo
const l2 = (x, en) => { const t = (Math.round(x * 100) / 100).toString(); return en ? t : t.replace('.', ','); };
// TMP102: ponteiro de registro, 12 bits em complemento de dois alinhados à esquerda
const tmp102 = (graus, vivo = () => true, ptr = 0) => ({ vivo, escreve(b) { if (b.length) ptr = b[0] & 3; }, le(n, t) { const x = Math.round(graus(t) / .0625) & 0xFFF, b = ptr === 0 ? [x >> 4, (x & 15) << 4] : ptr === 1 ? [0x60, 0xA0] : ptr === 2 ? [0x4B, 0] : [0x50, 0]; return Array.from({ length: n }, (_, i) => b[i % 2]); } });
const outro = () => ({ escreve() {}, le: n => Array(n).fill(0) });
const hx = e => `0x${e.toString(16).toUpperCase().padStart(2, '0')}`;
const fig = { tipo: 'arduino', placa: 'esp32', ligacoes: [{ pino: '21', peca: 'modulo', nome: 'SDA' }, { pino: '22', peca: 'modulo', nome: 'SCL' }] };
export default {
  id: 'a09', n: 9, mundo: 12, min: 50, peca: 'fios',
  titulo: ['I2C na unha', 'I2C by hand'],
  resumo: ['Sem biblioteca pronta: calcule os pull-ups, ache os endereços e leia graus negativos direto dos bits.', 'No ready-made library: calculate the pull-ups, find the addresses and read negative degrees straight from the bits.'],
  caso: [
    ['A câmara fria usa um termômetro **TMP102** dentro e outro fora. A biblioteca que todo mundo baixava foi abandonada e não compila mais. Você tem a **folha de dados** e a `Wire`.', 'The cold room uses one **TMP102** thermometer inside and another outside. The library everyone used was abandoned and no longer compiles. You have the **datasheet** and `Wire`.'],
    ['O programa provisório mostra **4 080 °C** quando a câmara chega a −1 °C. E, se um dos sensores se solta, repete a última leitura para sempre.', 'The makeshift program shows **4,080 °C** when the room reaches −1 °C. And if one sensor comes loose, it repeats the last reading forever.'],
  ],
  licao: [
    { h: ['Dois fios que só sabem puxar para baixo', 'Two wires that can only pull down'],
      p: [
        ['No I2C ninguém empurra o fio para cima. Cada chip só liga o fio ao GND; quem sobe é o **pull-up**. Resistor grande demais: a subida fica lenta, porque ele carrega a capacitância dos fios. Pequeno demais: o chip não consegue puxar até o nível baixo.', 'In I2C nobody pushes the wire up. Each chip only ties it to GND; the **pull-up** raises it. Too large a resistor: the rise is slow, since it has to charge the wire capacitance. Too small: the chip cannot pull to a low level.'],
        ['Limites: **R máximo = t ÷ (0,8473 × C)**, com t = 1000 ns a 100 kHz e 300 ns a 400 kHz; **R mínimo = (VCC − 0,4) ÷ 3 mA**.', 'Limits: **maximum R = t ÷ (0.8473 × C)**, with t = 1000 ns at 100 kHz and 300 ns at 400 kHz; **minimum R = (VCC − 0.4) ÷ 3 mA**.'],
      ],
      lado: { codigo: 'Barramento de 100 pF em 3,3 V, 400 kHz:\n\nmáximo: 300e-9 ÷ (0,8473 × 100e-12) = 3540 Ω\nmínimo: (3,3 − 0,4) ÷ 0,003 = 967 Ω\n\n→ 2,2 kΩ fica bem no meio', codigoEn: 'A 100 pF bus at 3.3 V, 400 kHz:\n\nmaximum: 300e-9 ÷ (0.8473 × 100e-12) = 3540 Ω\nminimum: (3.3 − 0.4) ÷ 0.003 = 967 Ω\n\n→ 2.2 kΩ sits right in the middle' } },
    { h: ['A conversa', 'The conversation'],
      p: [
        ['O mestre chama um endereço de **7 bits** e diz se vai escrever (0) ou ler (1). Quem reconhece o endereço responde **ACK**, puxando o fio para baixo no nono bit. `Wire.endTransmission()` devolve **0** quando houve resposta.', 'The master calls a **7-bit** address and says whether it will write (0) or read (1). Whoever recognises the address answers **ACK**, pulling the wire low on the ninth bit. `Wire.endTransmission()` returns **0** when there was an answer.'],
        ['Para ler um registro: escreva o **número do registro**, depois peça os bytes. No TMP102, o registro **0** é a temperatura e o **1** é a configuração.', 'To read a register: write the **register number**, then request the bytes. On the TMP102, register **0** is the temperature and **1** is the configuration.'],
      ],
      lado: { codigo: 'Wire.beginTransmission(0x48);\nWire.write(0);                // registro 0\nWire.endTransmission();\n\nif (Wire.requestFrom(0x48, 2) == 2) {\n  byte alto  = Wire.read();\n  byte baixo = Wire.read();\n}', codigoEn: 'Wire.beginTransmission(0x48);\nWire.write(0);                // register 0\nWire.endTransmission();\n\nif (Wire.requestFrom(0x48, 2) == 2) {\n  byte high = Wire.read();\n  byte low  = Wire.read();\n}' } },
    { h: ['Número negativo em 12 bits', 'A negative number in 12 bits'],
      p: [
        ['A temperatura vem em **12 bits**: 8 no primeiro byte e 4 no alto do segundo. Cada passo vale **0,0625 °C**. Os negativos usam **complemento de dois**: a metade de cima da faixa (de 0x800 a 0xFFF) representa de −2048 a −1.', 'The temperature comes in **12 bits**: 8 in the first byte and 4 at the top of the second. Each step is worth **0.0625 °C**. Negatives use **two\'s complement**: the upper half of the range (0x800 to 0xFFF) stands for −2048 to −1.'],
        ['Um truque limpo: junte os dois bytes num `int16_t`. O bit de sinal cai no lugar certo, e deslocar **4 à direita** (`>> 4`) mantém o sinal.', 'A clean trick: join the two bytes in an `int16_t`. The sign bit lands in the right place, and shifting **right by 4** (`>> 4`) keeps the sign.'],
      ],
      lado: { tabela: [[['Temperatura', 'Temperature'], ['12 bits', '12 bits'], ['Bytes', 'Bytes']], ['25 °C', '0x190', '0x19 0x00'], ['0,25 °C', '0x004', '0x00 0x40'], ['−0,25 °C', '0xFFC', '0xFF 0xC0'], ['−25 °C', '0xE70', '0xE7 0x00']] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['O pull-up do cabo comprido', 'The pull-up for the long cable'],
      texto: [['O cabo até a câmara e os dois sensores somam **200 pF**. O barramento roda a **100 kHz** em **5 V** num ramo antigo e em **3,3 V** no novo.', 'The cable to the cold room and the two sensors add up to **200 pF**. The bus runs at **100 kHz**, at **5 V** on an old branch and **3.3 V** on the new one.']],
      campos: [
        { rotulo: ['Pull-up máximo (1000 ns, 200 pF)', 'Maximum pull-up (1000 ns, 200 pF)'], un: 'Ω', r: 5901, tol: 60, erros: [[5.9, ['Está em kΩ; o campo pede Ω.', 'That is in kΩ; the field asks for Ω.']], [1770, ['Você usou 300 ns, que é o limite de 400 kHz.', 'You used 300 ns, which is the 400 kHz limit.']]] },
        { rotulo: ['Pull-up mínimo em 5 V', 'Minimum pull-up at 5 V'], un: 'Ω', r: 1533, tol: 15, erros: [[1667, ['Faltou descontar o 0,4 V que sobra no fio em nível baixo.', 'The 0.4 V left on the wire at low level was not subtracted.']]] },
        { rotulo: ['Subida com o pull-up interno de 45 kΩ do ESP32', 'Rise with the ESP32\'s internal 45 kΩ pull-up'], un: 'ns', r: 7626, tol: 120, erros: [[9000, ['Faltou o fator 0,8473.', 'The 0.8473 factor is missing.']], [7.6, ['Está em µs; o campo pede ns.', 'That is in µs; the field asks for ns.']]] },
        { rotulo: ['Dois módulos com 10 kΩ cada em paralelo dão', 'Two modules with 10 kΩ each in parallel give'], un: 'Ω', r: 5000, tol: 10, erros: [[20000, ['Em paralelo a resistência diminui.', 'In parallel the resistance goes down.']]] },
      ],
      certo: ['O pull-up interno leva 7,6 µs para subir, quase o período inteiro de 10 µs: funciona na mesa com fio curto e falha no cabo. Os 5 kΩ dos dois módulos já servem.', 'The internal pull-up takes 7.6 µs to rise, nearly the whole 10 µs period: it works on the desk with short wires and fails on the cable. The 5 kΩ from the two modules is enough.'],
      dicas: [['1000e-9 ÷ (0,8473 × 200e-12).', '1000e-9 ÷ (0.8473 × 200e-12).'], ['A subida é a mesma fórmula virada: t = 0,8473 × R × C.', 'The rise is the same formula turned around: t = 0.8473 × R × C.']] },
    { id: 'e2', tipo: 'sketch', placa: 'esp32', titulo: ['Quem está no barramento?', 'Who is on the bus?'],
      texto: [['No `setup`, teste os endereços de **1 a 126** e imprima uma linha para cada chip que responder, como `0x48` (hexadecimal, 2 algarismos). No fim, imprima `total=2`.', 'In `setup`, test addresses **1 to 126** and print one line for each chip that answers, like `0x48` (hexadecimal, 2 digits). At the end, print `total=2`.']],
      sinais: [], fig,
      inicio: `#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin();
  // «chame cada endereço e veja quem responde|call each address and see who answers»
}

void loop() {
}
`,
      solucao: `#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin();
  int total = 0;
  for (int e = 1; e <= 126; e++) {
    Wire.beginTransmission(e);
    if (Wire.endTransmission() == 0) {
      Serial.printf("0x%02X\\n", e);
      total++;
    }
  }
  Serial.print("total=");
  Serial.println(total);
}

void loop() {
}
`,
      outras: [`#include <Wire.h>
void setup() {
  Serial.begin(115200); Wire.begin(); byte n = 0;
  for (byte e = 1; e < 127; e++) {
    Wire.beginTransmission(e);
    byte r = Wire.endTransmission();
    if (r != 0) continue;
    n++; Serial.print("0x"); if (e < 16) Serial.print("0"); Serial.println(e, HEX);
  }
  Serial.println(String("total=") + n);
}
void loop() {}
`],
      provas: [
        { nome: ['Dois termômetros', 'Two thermometers'], cfg: () => ({ dur: 1500, i2c: { 72: tmp102(() => 20), 73: tmp102(() => 5) } }), confere: varre },
        { nome: ['Barramento cheio', 'A crowded bus'], cfg: S => ({ dur: 1500, i2c: Object.fromEntries([1, S.int(8, 15), 60, 0x68, S.int(0x70, 0x77), 126].map(e => [e, outro()])) }), confere: varre },
        { nome: ['Ninguém responde', 'Nobody answers'], cfg: () => ({ dur: 1500, i2c: {} }), confere: varre },
      ],
      tipicos: [{ troca: [['Wire.endTransmission() == 0', 'Wire.endTransmission()']], diz: 'não responde' }, { troca: [['e <= 126', 'e < 126']], diz: 'faltou' }, { troca: [['0x%02X', '0x%X']], diz: 'faltou' }],
      certo: ['Este é o primeiro sketch a rodar com qualquer placa nova. Se nada aparece, o problema está em fio, alimentação ou pull-up, e você ainda nem abriu o código principal.', 'This is the first sketch to run with any new board. If nothing shows, the problem is wiring, power or pull-ups, and you have not even opened the main code.'],
      dicas: [['`Wire.beginTransmission(e)` seguido de `Wire.endTransmission()` chama o endereço e não manda dado nenhum. O retorno 0 é o ACK.', '`Wire.beginTransmission(e)` followed by `Wire.endTransmission()` calls the address and sends no data. A return of 0 is the ACK.'], ['`Serial.printf("0x%02X\\n", e)` imprime com 2 algarismos.', '`Serial.printf("0x%02X\\n", e)` prints with 2 digits.']] },
    { id: 'e3', tipo: 'numeros', titulo: ['Leia a captura do barramento', 'Read the bus capture'],
      texto: [['O analisador lógico gravou o SDA em cada subida do SCL, a **100 kHz**. O nono bit de cada grupo é o ACK.', 'The logic analyser recorded SDA at each rise of SCL, at **100 kHz**. The ninth bit of each group is the ACK.'], ['`1001 0001 0` · `0001 1001 0` · `1000 0000 1`', '`1001 0001 0` · `0001 1001 0` · `1000 0000 1`']],
      campos: [
        { rotulo: ['Endereço de 7 bits, em decimal', '7-bit address, in decimal'], un: '', r: 72, erros: [[145, ['Você incluiu o bit de leitura. O endereço são os 7 primeiros bits.', 'You included the read bit. The address is the first 7 bits.']], [48, ['48 é o valor em hexadecimal (0x48). Em decimal, some 64 + 8.', '48 is the hexadecimal value (0x48). In decimal, add 64 + 8.']]] },
        { rotulo: ['O oitavo bit: 0 escreve, 1 lê', 'The eighth bit: 0 writes, 1 reads'], un: '', r: 1 },
        { rotulo: ['Temperatura enviada', 'Temperature sent'], un: '°C', r: 25.5, tol: .01, erros: [[25, ['Os 4 bits altos do segundo byte também contam: 1000 vale 8 passos.', 'The top 4 bits of the second byte count too: 1000 is worth 8 steps.']], [408, ['408 são os passos. Multiplique por 0,0625.', '408 is the number of steps. Multiply by 0.0625.']]] },
        { rotulo: ['Tempo dos 27 bits', 'Time taken by the 27 bits'], un: 'µs', r: 270, tol: 1, erros: [[240, ['Cada byte ocupa 9 bits, contando o ACK.', 'Each byte takes 9 bits, counting the ACK.']]] },
      ],
      certo: ['O último ACK veio em 1: é o mestre avisando que não quer mais bytes. Quem lê uma captura assim acha em minutos defeitos que o monitor serial nunca mostra.', 'The last ACK came as 1: the master saying it wants no more bytes. Reading a capture like this finds in minutes faults the serial monitor never shows.'],
      dicas: [['1001000 em binário: 64 + 8.', '1001000 in binary: 64 + 8.'], ['Junte 0001 1001 com 1000: 0x198 = 408 passos.', 'Join 0001 1001 with 1000: 0x198 = 408 steps.']] },
    { id: 'e4', tipo: 'sketch', placa: 'esp32', titulo: ['Graus abaixo de zero', 'Degrees below zero'],
      texto: [['Escreva `graus(alto, baixo)`: recebe os dois bytes do TMP102 e devolve a temperatura em °C, inclusive negativa. O rascunho é o que mostrava 4 080 °C.', 'Write `graus(alto, baixo)`: it receives the two TMP102 bytes and returns the temperature in °C, including negatives. The draft is the one that showed 4,080 °C.']],
      funcao: { nome: ['graus', 'graus'], n: 2 },
      inicio: `float graus(byte alto, byte baixo) {
  int bruto = (alto << 8) | baixo;
  return bruto * 0.0625;
}
`,
      solucao: `float graus(byte alto, byte baixo) {
  int16_t bruto = (alto << 8) | baixo;
  bruto = bruto >> 4;
  return bruto * 0.0625;
}
`,
      outras: [`float graus(byte alto, byte baixo) {
  int bruto = (alto << 4) | (baixo >> 4);
  if (bruto > 2047) bruto -= 4096;
  return bruto * 0.0625;
}
`, `float graus(byte alto, byte baixo) {
  int16_t v = alto * 256 + baixo;
  return v / 256.0;
}
`],
      provas: [
        { nome: ['25 °C e 0,25 °C', '25 °C and 0.25 °C'], confere: f => gr(f, 25) || gr(f, .25) || gr(f, 0) },
        { nome: ['−0,25 °C e −25 °C', '−0.25 °C and −25 °C'], confere: f => gr(f, -.25) || gr(f, -25) },
        { nome: ['A faixa toda', 'The whole range'], confere: f => { for (let g = -55; g <= 127; g += 1.9375) { const m = gr(f, g); if (m) return m; } return null; } },
      ],
      tipicos: [{ troca: [['int16_t bruto', 'int bruto']], diz: 'sinal' }, { troca: [['  bruto = bruto >> 4;\n', '']], diz: '16 vezes' }, { codigo: 'float graus(byte alto, byte baixo) {\n  int8_t a = alto;\n  return a;\n}\n', diz: 'segundo byte' }],
      certo: ['No ESP32 o `int` tem 32 bits, e o sinal de um número de 16 se perde nele. Por isso o tipo com tamanho no nome, `int16_t`, é o hábito de quem lê sensor.', 'On the ESP32 an `int` has 32 bits, and the sign of a 16-bit number is lost in it. That is why the type with the size in its name, `int16_t`, is a habit for anyone reading sensors.'],
      dicas: [['Os 4 bits baixos do segundo byte são sempre zero: o número está 4 casas à esquerda.', 'The low 4 bits of the second byte are always zero: the number sits 4 places to the left.'], ['Guarde a junção num `int16_t` antes de deslocar: aí 0xFFC0 já é negativo.', 'Store the joined value in an `int16_t` before shifting: then 0xFFC0 is already negative.']] },
    { id: 'e5', tipo: 'sketch', placa: 'esp32', final: true, titulo: ['A câmara fria', 'The cold room'],
      texto: [['A cada **1 s**, leia os dois sensores e imprima uma linha: `«dentro|in»=-18.5 «fora|out»=24.1`, com 1 casa. Dentro é o **0x48**; fora, o **0x49**.', 'Every **1 s**, read both sensors and print one line: `«dentro|in»=-18.5 «fora|out»=24.1`, with 1 decimal. Inside is **0x48**; outside, **0x49**.'], ['Se um sensor não responder, o valor dele vira `--`, o outro continua, e a leitura volta sozinha quando ele voltar. Na câmara, alguém deixou um dos sensores com o ponteiro no registro de **configuração**.', 'If a sensor does not answer, its value becomes `--`, the other goes on, and the reading returns by itself when it comes back. In the cold room, someone left one of the sensors with its pointer on the **configuration** register.'], ['Se a temperatura de dentro passar de **−10 °C** em 3 leituras seguidas, acenda o LED do pino **2**; sensor sem resposta também acende, na hora.', 'If the inside temperature stays above **−10 °C** for 3 readings in a row, light the LED on pin **2**; an unresponsive inside sensor lights it too, at once.']],
      sinais: [[2, ['alarme (2)', 'alarm (2)']]], fig: { ...fig, ligacoes: [...fig.ligacoes, { pino: '2', peca: 'led' }] },
      inicio: `#include <Wire.h>

const int ALARME = 2;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  pinMode(ALARME, OUTPUT);
}

void loop() {
}
`,
      solucao: `#include <Wire.h>

const int ALARME = 2;
unsigned long ultima = 0;
int quentes = 0;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  pinMode(ALARME, OUTPUT);
}

bool le(byte endereco, float &t) {
  Wire.beginTransmission(endereco);
  Wire.write(0);
  if (Wire.endTransmission() != 0) return false;
  if (Wire.requestFrom(endereco, 2) != 2) return false;
  byte alto = Wire.read();
  byte baixo = Wire.read();
  int16_t bruto = (alto << 8) | baixo;
  t = (bruto >> 4) * 0.0625;
  return true;
}

void mostra(const char* nome, bool ok, float t) {
  Serial.print(nome);
  Serial.print("=");
  if (ok) Serial.print(t, 1);
  else Serial.print("--");
}

void loop() {
  if (millis() - ultima < 1000) return;
  ultima += 1000;
  float d = 0, f = 0;
  bool okD = le(0x48, d);
  bool okF = le(0x49, f);
  mostra("«dentro|in»", okD, d);
  Serial.print(" ");
  mostra("«fora|out»", okF, f);
  Serial.println();

  if (okD && d > -10) quentes++;
  else quentes = 0;
  digitalWrite(ALARME, !okD || quentes >= 3);
}
`,
      provas: [
        { nome: ['Os dois sensores', 'Both sensors'], cfg: S => camara(S.int(-300, -170) / 10, S.int(180, 340) / 10), confere: r => camOk(r) },
        { nome: ['Ponteiro fora do lugar', 'Pointer out of place'], cfg: S => camara(-S.int(150, 200) / 10, -S.int(1, 9) / 10, { ptr: 1 }), confere: r => camOk(r) },
        { nome: ['O de fora se solta e volta', 'The outside one comes loose and returns'], cfg: S => camara(-20, S.int(200, 300) / 10, { foraOk: t => t < 3500 || t > 6500 }), confere: r => camOk(r) },
        { nome: ['O de dentro se solta', 'The inside one comes loose'], cfg: () => camara(-20, 25, { dentroOk: t => t < 3500 || t > 6500 }), confere: r => camOk(r) || luz(r, [[1000, 3400, 0], [4300, 6400, 1], [7300, 9000, 0]]) },
        { nome: ['A câmara esquenta', 'The room warms up'], cfg: () => camara(t => t < 2500 ? -18 : t < 3500 ? -8 : t < 4500 ? -18 : -5, 25), confere: r => camOk(r) || luz(r, [[1000, 6900, 0], [7300, 9000, 1]]) },
      ],
      tipicos: [{ troca: [['  Wire.write(0);\n', '']], diz: 'registro' }, { troca: [['  if (Wire.endTransmission() != 0) return false;\n  if (Wire.requestFrom(endereco, 2) != 2) return false;', '  Wire.endTransmission();\n  Wire.requestFrom(endereco, 2);']], diz: 'não respondia' }, { troca: [['int16_t bruto', 'int bruto']], diz: 'dentro' }, { troca: [['  else quentes = 0;\n', '']], diz: 'alarme' }],
      certo: ['Você escreveu um driver: fala com o chip, confere cada resposta e devolve "não sei" quando não sabe. É assim que nasce uma biblioteca.', 'You wrote a driver: it talks to the chip, checks every answer and returns "I do not know" when it does not. This is how a library is born.'],
      dicas: [['Uma função `bool le(byte endereco, float &t)` devolve se deu certo e entrega a temperatura pela referência.', 'A function `bool readT(byte address, float &t)` returns whether it worked and hands the temperature over by reference.'], ['Escreva o registro 0 antes de **toda** leitura. O sensor lembra o último ponteiro que alguém deixou.', 'Write register 0 before **every** reading. The sensor remembers the last pointer someone left.'], ['Conte as leituras quentes seguidas e zere ao ver uma fria.', 'Count consecutive warm readings and reset on a cold one.']] },
  ],
  fim: {
    limites: ['I2C foi feito para trilhas dentro de uma placa. Acima de um metro ou dois, prefira RS-485, CAN ou um sensor digital de um fio, feitos para cabo.', 'I2C was made for traces inside a board. Beyond a metre or two, prefer RS-485, CAN or a one-wire digital sensor, which are made for cables.'],
    trabalho: ['Escrever um driver a partir da folha de dados é tarefa comum em firmware, e cai em entrevista: "leia este registro de 12 bits com sinal".', 'Writing a driver from a datasheet is a common firmware task, and an interview question: "read this signed 12-bit register".'],
    ponte: ['Aqui o programa pergunta quando quer. Na próxima missão, o mundo interrompe o programa.', 'Here the program asks when it wants. In the next mission, the world interrupts the program.'],
  },
};
function varre(r) {
  const l = r.linhas.map(x => x.txt.trim()).filter(Boolean), q = Object.keys(r.cfg.i2c).map(Number);
  for (const x of l) { const m = x.match(/^0x([0-9A-Fa-f]{2})$/); if (m && !q.includes(parseInt(m[1], 16))) return [`Saiu ${x}, que não responde neste barramento. O retorno 0 é que significa ACK.`, `${x} came out, which does not answer on this bus. A return of 0 is what means ACK.`]; }
  for (const e of q) if (!l.some(x => x.toUpperCase() === hx(e).toUpperCase())) return [`Há um chip em ${hx(e)} e faltou a linha dele, com 2 algarismos.`, `There is a chip at ${hx(e)} and its line, with 2 digits, is missing.`];
  return l.at(-1) !== `total=${q.length}` ? [`A última linha devia ser "total=${q.length}".`, `The last line should be "total=${q.length}".`] : null;
}
function gr(f, g) {
  const x = Math.round(g / .0625) & 0xFFF, v = f(x >> 4, (x & 15) << 4); if (Math.abs(v - g) < .01) return null;
  const b = `${hx(x >> 4)} ${hx((x & 15) << 4)}`, d = Math.abs(v - g * 16) < .2 ? ['O número ficou 16 vezes maior: faltou descer os 4 bits.', 'The number came out 16 times larger: the 4-bit shift is missing.'] : g < 0 && v > 0 ? ['O sinal se perdeu: 0x800 para cima é negativo.', 'The sign was lost: 0x800 and up is negative.'] : Math.abs(v - g) < 1 ? ['O segundo byte também traz 4 bits.', 'The second byte carries 4 bits too.'] : ['', ''];
  return [`Os bytes ${b} são ${l2(g)} °C, e saiu ${l2(v)}. ${d[0]}`, `The bytes ${b} are ${l2(g, 1)} °C, and ${l2(v, 1)} came out. ${d[1]}`];
}
function camara(d, f, { ptr = 0, dentroOk = () => true, foraOk = () => true } = {}) { const fd = typeof d === 'function' ? d : () => d; return { dur: 9200, volta: 500, d: fd, f, dentroOk, foraOk, pecas: [{ t: 'led', pino: 2, r: 220 }], i2c: { 72: tmp102(fd, dentroOk), 73: tmp102(() => f, foraOk, ptr) } }; }
function camOk(r) {
  const c = r.cfg; if (r.linhas.length < 8 || r.linhas.length > 10) return [`Em 9 s saíram ${r.linhas.length} linhas; a cada 1 s seriam 9.`, `In 9 s ${r.linhas.length} lines came out; every 1 s would give 9.`];
  for (const x of r.linhas) {
    const t = x.t / 1000 - 5, m = x.txt.trim().match(/^(?:dentro|in)=(--|-?\d+\.\d) (?:fora|out)=(--|-?\d+\.\d)$/); if (!m) return [`A linha "${x.txt.trim()}" não está no formato \`dentro=-18.5 fora=24.1\`.`, `The line "${x.txt.trim()}" is not in the form \`in=-18.5 out=24.1\`.`];
    for (const [k, nome, en, ok, g] of [[1, 'dentro', 'inside', c.dentroOk(t), c.d(t)], [2, 'fora', 'outside', c.foraOk(t), c.f]]) {
      if (!ok && m[k] !== '--') return [`Aos ${Math.round(t / 1000)} s o sensor de ${nome} não respondia e saiu ${m[k]}. Confira o retorno de cada passo.`, `At ${Math.round(t / 1000)} s the ${en} sensor was not answering and ${m[k]} came out. Check the return of every step.`];
      if (ok && m[k] === '--') return [`Aos ${Math.round(t / 1000)} s o sensor de ${nome} respondia e saiu "--".`, `At ${Math.round(t / 1000)} s the ${en} sensor was answering and "--" came out.`];
      if (ok && Math.abs(+m[k] - g) > .11) return +m[k] > 90 && +m[k] < 100 ? [`O sensor de ${nome} mostrou ${m[k]}: são os bytes da configuração. Escolha o registro 0 antes de ler.`, `The ${en} sensor showed ${m[k]}: those are the configuration bytes. Choose register 0 before reading.`] : [`O sensor de ${nome} estava a ${g.toFixed(1).replace('.', ',')} °C e saiu ${m[k]}.`, `The ${en} sensor was at ${g.toFixed(1)} °C and ${m[k]} came out.`];
    }
  }
  return null;
}
function luz(r, q) { const v = t => { let a = 0; for (const [x, y] of r.pinos.get(2) || []) { if (x / 1000 > t) break; a = y; } return a; }; for (const [a, b, on] of q) for (let t = a; t <= b; t += 100) if ((v(t) > 0) !== !!on) return on ? [`Aos ${(t / 1000).toFixed(1).replace('.', ',')} s o alarme devia estar aceso.`, `At ${(t / 1000).toFixed(1)} s the alarm should be on.`] : [`Aos ${(t / 1000).toFixed(1).replace('.', ',')} s o alarme devia estar apagado. São 3 leituras quentes seguidas.`, `At ${(t / 1000).toFixed(1)} s the alarm should be off. It takes 3 warm readings in a row.`]; return null; }
