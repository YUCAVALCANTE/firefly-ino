// a12 · O registro que sobrevive: desgaste, configuração, CRC, registro circular e queda de energia no meio da gravação
const pega = (r, re) => r.linhas.map(l => ({ t: l.t / 1000, m: l.txt.trim().match(re), s: l.txt.trim() }));
const boots = r => [0, ...r.log.resets.map(x => x.t / 1000)];
const maxDesg = r => Math.max(...r.desgaste);
const crc = bs => bs.reduce((c, b) => { c ^= b; for (let i = 0; i < 8; i++) c = c & 128 ? (c << 1 ^ 7) & 255 : c << 1; return c; }, 0);
const lixo = S => Array.from({ length: 1024 }, () => S.int(0, 255));
const ouve = `String linha = "";

// «Devolve true quando chegou um comando inteiro em "linha"|Returns true when a whole command is in "linha"»
bool ouve() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\\n') return true;
    linha += c;
  }
  return false;
}
`;
const crcFn = `byte crc8(const byte dado[], int n) {
  byte crc = 0;
  for (int i = 0; i < n; i++) {
    crc ^= dado[i];
    for (int b = 0; b < 8; b++) {
      if (crc & 0x80) crc = (crc << 1) ^ 0x07;
      else crc = crc << 1;
    }
  }
  return crc;
}
`;
const fig = { tipo: 'arduino', ligacoes: [] };
export default {
  id: 'a12', n: 12, mundo: 13, min: 55, peca: 'livro',
  titulo: ['O registro que sobrevive', 'The record that survives'],
  resumo: ['Gravar na EEPROM sem gastá-la, reconhecer dado estragado e aguentar a energia caindo no meio da escrita.', 'Writing to the EEPROM without wearing it out, spotting corrupt data and surviving a power cut mid-write.'],
  caso: [
    ['O hidrômetro do condomínio guarda o total de litros na EEPROM. Ele gravava a cada segundo e, em **duas semanas**, a posição de memória morreu: o total passou a voltar errado.', 'The condominium water meter stores the litre total in EEPROM. It wrote every second and, in **two weeks**, that memory position died: the total started coming back wrong.'],
    ['Trocaram a placa e reduziram as gravações. Aí veio um apagão no milissegundo exato em que ela escrevia, e o medidor acordou marcando **4 294 901 760 litros**.', 'They replaced the board and reduced the writes. Then a blackout came in the exact millisecond of a write, and the meter woke up showing **4,294,901,760 litres**.'],
  ],
  licao: [
    { h: ['A memória que se gasta', 'Memory that wears out'],
      p: [
        ['A EEPROM do ATmega328P guarda 1024 bytes sem energia e aguenta cerca de **100 mil gravações por endereço**. Ler não gasta. Gravar um byte leva uns **3,3 ms**.', 'The ATmega328P EEPROM holds 1024 bytes without power and endures about **100 thousand writes per address**. Reading does not wear it. Writing one byte takes about **3.3 ms**.'],
        ['Três hábitos: grave só quando **mudou** (`EEPROM.update` e `put` já comparam); grave com **intervalo**; e **espalhe** as gravações por vários endereços.', 'Three habits: write only when something **changed** (`EEPROM.update` and `put` already compare); write at **intervals**; and **spread** the writes across several addresses.'],
      ],
      lado: { codigo: 'struct Config {\n  int limite;\n  byte modo;\n  byte marca;\n};\nConfig c;\n\nEEPROM.get(0, c);     // lê a struct inteira\nc.limite = 42;\nEEPROM.put(0, c);     // grava só os bytes que mudaram', codigoEn: 'struct Config {\n  int limit;\n  byte mode;\n  byte mark;\n};\nConfig c;\n\nEEPROM.get(0, c);     // reads the whole struct\nc.limit = 42;\nEEPROM.put(0, c);     // writes only the changed bytes' } },
    { h: ['Isto foi gravado por mim?', 'Did I write this?'],
      p: [
        ['Um chip novo vem com **255** em todos os bytes. Lido como `int`, isso é −1; como `unsigned long`, 4 bilhões. Uma **marca** conhecida (por exemplo 0xC3) mostra que alguém gravou ali.', 'A new chip comes with **255** in every byte. Read as an `int`, that is −1; as an `unsigned long`, 4 billion. A known **mark** (say 0xC3) shows that someone wrote there.'],
        ['A marca prova que houve gravação. Quem prova que ela está **inteira** é o **CRC**: uma conta feita com todos os bytes, guardada junto. Um bit trocado muda o resultado.', 'The mark proves something was written. What proves it is **whole** is the **CRC**: a calculation over all the bytes, stored with them. One flipped bit changes the result.'],
      ],
      lado: { codigo: 'crc = 0\npara cada byte:\n  crc = crc XOR byte\n  8 vezes:\n    se o bit alto for 1:\n      crc = (crc << 1) XOR 0x07\n    senão:\n      crc = crc << 1\n\n"123456789" → 0xF4', codigoEn: 'crc = 0\nfor each byte:\n  crc = crc XOR byte\n  8 times:\n    if the top bit is 1:\n      crc = (crc << 1) XOR 0x07\n    else:\n      crc = crc << 1\n\n"123456789" → 0xF4' } },
    { h: ['Nunca mexa na única cópia boa', 'Never touch the only good copy'],
      p: [
        ['Se a energia cair durante a escrita, o registro fica pela metade. O CRC percebe, mas o dado anterior já era. Por isso existem **duas cópias**: grave sempre por cima da **mais velha**. A outra continua inteira.', 'If power fails during a write, the record is left half done. The CRC notices, but the previous data is gone. That is why there are **two copies**: always write over the **older** one. The other stays whole.'],
        ['Cada cópia leva um **número de sequência**. Ao ligar: descarte as que não passam no CRC e fique com a mais nova. A sequência de 16 bits também dá a volta: compare com `(int)(a - b) > 0`, como no `millis()`.', 'Each copy carries a **sequence number**. At power-up: discard those failing the CRC and keep the newest. A 16-bit sequence also wraps around: compare with `(int)(a - b) > 0`, as with `millis()`.'],
      ],
      lado: { tabela: [[['Cópia', 'Copy'], ['Seq.', 'Seq.'], ['Total', 'Total'], 'CRC'], ['A', '17', '5 230', ['ok', 'ok']], ['B', '18', '52##', ['falhou', 'failed']], [['usa', 'use'], '17', '5 230', 'A']] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['Quanto dura a memória', 'How long the memory lasts'],
      texto: [['Conte com **100 000 gravações** por endereço e **3,3 ms** por byte.', 'Assume **100,000 writes** per address and **3.3 ms** per byte.']],
      campos: [
        { rotulo: ['Gravando 1 vez por minuto no mesmo endereço, dura', 'Writing once a minute to the same address, it lasts'], un: ['dias', 'days'], r: 69.4, tol: .5, erros: [[1667, ['Isso está em horas.', 'That is in hours.']], [1.16, ['Você usou uma gravação por segundo.', 'You used one write per second.']]] },
        { rotulo: ['O mesmo ritmo espalhado por 64 posições', 'The same pace spread over 64 positions'], un: ['anos', 'years'], r: 12.2, tol: .2, erros: [[4444, ['Isso está em dias; divida por 365.', 'That is in days; divide by 365.']]] },
        { rotulo: ['Tempo para gravar um registro de 8 bytes', 'Time to write an 8-byte record'], un: 'ms', r: 26.4, tol: .3, erros: [[3.3, ['Esse é o tempo de 1 byte.', 'That is the time for 1 byte.']]] },
        { rotulo: ['Registros de 8 bytes que cabem em 1024', '8-byte records that fit in 1024'], un: '', r: 128 },
      ],
      certo: ['De dois meses para doze anos com a mesma memória. E os 26 ms de escrita são a janela em que um apagão estraga o registro.', 'From two months to twelve years with the same memory. And the 26 ms of writing are the window in which a blackout ruins the record.'],
      dicas: [['100 000 minutos ÷ 1440 minutos por dia.', '100,000 minutes ÷ 1440 minutes per day.'], ['Com 64 posições, cada uma recebe 1 gravação a cada 64 minutos.', 'With 64 positions, each gets 1 write every 64 minutes.']] },
    { id: 'e2', tipo: 'sketch', placa: 'uno', titulo: ['O ajuste que fica', 'The setting that stays'],
      texto: [['O comando `L42` pela Serial muda o limite. Ao ligar, imprima `«limite|limit»=...` com o valor guardado; num chip novo, o padrão é **35**. Depois de cada comando válido (**10 a 90**), imprima a linha de novo.', 'The command `L42` over Serial changes the limit. At power-up, print `«limite|limit»=...` with the stored value; on a new chip, the default is **35**. After each valid command (**10 to 90**), print the line again.'], ['Grave só quando o valor mudar. O chip pode ser novo ou ter lixo de outro projeto.', 'Write only when the value changes. The chip may be new or hold junk from another project.']],
      sinais: [], fig,
      inicio: `#include <EEPROM.h>

int limite = 35;
${ouve}
void setup() {
  Serial.begin(9600);
}

void loop() {
  if (ouve()) {
    // «trate o comando que está em linha|handle the command in linha»
    linha = "";
  }
}
`,
      solucao: `#include <EEPROM.h>

struct Config {
  int limite;
  int copia;
  byte marca;
};
Config c;
${ouve}
void mostra() {
  Serial.print("«limite|limit»=");
  Serial.println(c.limite);
}

void setup() {
  Serial.begin(9600);
  EEPROM.get(0, c);
  if (c.marca != 0xC3 || c.copia != ~c.limite || c.limite < 10 || c.limite > 90) {
    c.limite = 35;
    c.marca = 0xC3;
  }
  mostra();
}

void loop() {
  if (ouve()) {
    if (linha.startsWith("L")) {
      int novo = linha.substring(1).toInt();
      if (novo >= 10 && novo <= 90) {
        c.limite = novo;
        c.copia = ~novo;
        EEPROM.put(0, c);
        mostra();
      }
    }
    linha = "";
  }
}
`,
      outras: [`#include <EEPROM.h>
String linha = "";
int lim;
void setup() {
  Serial.begin(9600);
  lim = EEPROM.read(1);
  if (EEPROM.read(0) != 0x5A || EEPROM.read(2) != (byte)(lim + 7) || lim < 10 || lim > 90) lim = 35;
  Serial.println("«limite|limit»=" + String(lim));
}
void loop() {
  if (!Serial.available()) return;
  char ch = Serial.read();
  if (ch != '\\n') { linha += ch; return; }
  int n = linha.substring(1).toInt();
  if (linha.charAt(0) == 'L' && n >= 10 && n <= 90) {
    lim = n; EEPROM.update(0, 0x5A); EEPROM.update(1, lim); EEPROM.update(2, lim + 7);
    Serial.println("«limite|limit»=" + String(lim));
  }
  linha = "";
}
`],
      provas: [
        { nome: ['Chip novo', 'New chip'], cfg: () => ({ dur: 1000, volta: 500 }), confere: r => lim(r, [35]) },
        { nome: ['Sobrevive à falta de energia', 'Survives a power cut'], cfg: S => { const a = S.int(41, 59), b = S.int(61, 89); return { dur: 9000, volta: 500, q: [35, a, a, b, b], quedas: [3000, 6000], serialEntra: [[1000, `L${a}\n`], [4500, `L${b}\n`]] }; }, confere: r => lim(r, r.cfg.q) },
        { nome: ['Comandos ruins e repetidos', 'Bad and repeated commands'], cfg: () => ({ dur: 14000, volta: 500, quedas: [12000], serialEntra: [[500, 'L500\n'], [800, 'L5\n'], [1100, 'X50\n'], ...Array.from({ length: 30 }, (_, i) => [1500 + i * 300, 'L42\n'])] }), confere: r => { const l = pega(r, /^(?:limite|limit)=(-?\d+)$/); const x = l.find(q => !q.m || !['35', '42'].includes(q.m[1])); if (x) return [`Saiu "${x.s}". Valores fora de 10 a 90 devem ser ignorados.`, `"${x.s}" came out. Values outside 10 to 90 must be ignored.`]; if (l.at(-1)?.m[1] !== '42') return ['O último valor válido era 42 e não foi guardado.', 'The last valid value was 42 and it was not stored.']; return maxDesg(r) > 3 ? [`O mesmo valor chegou 30 vezes, e um endereço foi gravado ${maxDesg(r)} vezes. Use update ou put, que comparam antes.`, `The same value arrived 30 times, and one address was written ${maxDesg(r)} times. Use update or put, which compare first.`] : null; } },
        { nome: ['Chip com lixo', 'Chip with junk'], cfg: S => ({ dur: 1000, volta: 500, eeprom: lixo(S).map((x, i) => i < 8 ? [20, 0, 40, 60, 0, 30, 77, 2][i] : x) }), confere: r => lim(r, [35]) },
      ],
      tipicos: [{ troca: [['c.marca != 0xC3 || c.copia != ~c.limite || c.limite < 10 || c.limite > 90', 'false']], diz: 'Num chip novo' }, { troca: [['EEPROM.put(0, c);', '']], diz: 'guardad' }, { troca: [['c.marca != 0xC3 || c.copia != ~c.limite || c.limite < 10 || c.limite > 90', 'c.limite < 10 || c.limite > 90']], diz: 'lixo' }],
      certo: ['O ajuste fica, o lixo não entra e a memória só é gasta quando há o que gravar.', 'The setting stays, junk stays out and the memory is only worn when there is something to write.'],
      dicas: [['Guarde uma struct com o valor e uma marca. Marca errada: use o padrão.', 'Store a struct with the value and a mark. Wrong mark: use the default.'], ['A faixa de 10 a 90 vale para o comando e também para o que vem da memória.', 'The 10 to 90 range applies to the command and also to what comes from memory.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', titulo: ['A assinatura dos bytes', 'The signature of the bytes'],
      texto: [['Escreva `crc8(dado, n)`, com o polinômio **0x07** e valor inicial 0, seguindo o esquema da lição.', 'Write `crc8(dado, n)`, with polynomial **0x07** and initial value 0, following the outline in the lesson.']],
      funcao: { nome: ['crc8', 'crc8'], n: 2 },
      inicio: `byte crc8(const byte dado[], int n) {
  byte crc = 0;
  for (int i = 0; i < n; i++) {
    crc += dado[i];
  }
  return crc;
}
`,
      solucao: crcFn,
      provas: [
        { nome: ['O caso de conferência', 'The check case'], confere: f => cr(f, [...'123456789'].map(c => c.charCodeAt(0)), '"123456789"') },
        { nome: ['Bytes quaisquer', 'Any bytes'], confere: (f, S) => { for (let k = 0; k < 12; k++) { const m = cr(f, Array.from({ length: S.int(1, 9) }, () => S.int(0, 255))); if (m) return m; } return null; } },
        { nome: ['Percebe dois bytes trocados', 'Notices two swapped bytes'], confere: f => f([1, 2, 3], 3) === f([2, 1, 3], 3) ? ['1, 2, 3 e 2, 1, 3 deram o mesmo resultado: isso ainda é uma soma.', '1, 2, 3 and 2, 1, 3 gave the same result: this is still a sum.'] : null },
      ],
      tipicos: [{ codigo: 'byte crc8(const byte dado[], int n) {\n  byte s = 0;\n  for (int i = 0; i < n; i++) s ^= dado[i];\n  return s;\n}\n', diz: '0xF4' }, { troca: [['b < 8', 'b < 7']], diz: '0xF4' }, { troca: [['(crc << 1) ^ 0x07', '(crc << 1) ^ 0x70']], diz: '0xF4' }],
      certo: ['Esta mesma conta protege sensores de umidade, cartões SD e redes industriais, cada um com o seu polinômio.', 'This same calculation protects humidity sensors, SD cards and industrial networks, each with its own polynomial.'],
      dicas: [['São dois laços, um dentro do outro: por byte e por bit.', 'There are two loops, one inside the other: per byte and per bit.'], ['O bit alto é `crc & 0x80`. Teste antes de deslocar.', 'The top bit is `crc & 0x80`. Test it before shifting.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', titulo: ['O diário em círculo', 'The circular journal'],
      texto: [['A cada **1 s**, guarde mais uma leitura do A0 e imprima `n=18`, o número de leituras guardadas desde sempre. A contagem continua de onde parou depois de um apagão (perder a última é aceitável).', 'Every **1 s**, store one more A0 reading and print `n=18`, the number of readings stored since the beginning. The count continues where it left off after a blackout (losing the last one is acceptable).'], ['Use **16 posições em círculo**, para nenhum endereço receber mais de **1 gravação a cada 10 leituras**, aproximadamente. O chip começa novo.', 'Use **16 positions in a circle**, so that no address gets more than about **1 write per 10 readings**. The chip starts new.']],
      sinais: [], fig,
      inicio: `#include <EEPROM.h>

struct Leitura {
  unsigned int n;
  int valor;
};
unsigned int n = 0;

void setup() {
  Serial.begin(115200);
  EEPROM.get(0, n);
}

void loop() {
  delay(1000);
  n++;
  EEPROM.put(0, n);
  Serial.print("n=");
  Serial.println(n);
}
`,
      solucao: `#include <EEPROM.h>

struct Leitura {
  unsigned int n;
  int valor;
};
const int LUGARES = 16;
unsigned int n = 0;

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < LUGARES; i++) {
    Leitura l;
    EEPROM.get(i * sizeof(Leitura), l);
    if (l.n != 65535 && l.n > n) n = l.n;
  }
}

void loop() {
  delay(1000);
  n++;
  Leitura l;
  l.n = n;
  l.valor = analogRead(A0);
  EEPROM.put((n % LUGARES) * sizeof(Leitura), l);
  Serial.print("n=");
  Serial.println(n);
}
`,
      provas: [
        { nome: ['Chip novo começa do 1', 'A new chip starts at 1'], cfg: () => diario({ dur: 20500 }), confere: r => serie(r) },
        { nome: ['Três apagões', 'Three blackouts'], cfg: S => diario({ dur: 60000, quedas: [S.int(10100, 10800), S.int(25100, 25800), S.int(44100, 44800)] }), confere: r => serie(r) },
        { nome: ['O desgaste se espalha', 'Wear is spread out'], cfg: () => diario({ dur: 300000 }), confere: r => { const s = serie(r); if (s) return s; const d = maxDesg(r), n = r.linhas.length; return d > n / 10 ? [`Em ${n} leituras, um mesmo endereço foi gravado ${d} vezes. Cada leitura nova vai para a posição seguinte, e até o contador precisa andar junto.`, `In ${n} readings, a single address was written ${d} times. Each new reading goes to the next position, and even the counter has to move along.`] : r.log.eepromGrava < n * 2 ? ['A leitura do A0 também precisa ser guardada.', 'The A0 reading must be stored too.'] : null; } },
      ],
      tipicos: [{ troca: [['l.n != 65535 && ', '']], diz: 'primeira' }, { troca: [['    if (l.n != 65535 && l.n > n) n = l.n;', '    if (l.n != 65535) n = l.n;']], diz: 'Depois do apagão' }, { troca: [['  EEPROM.put((n % LUGARES) * sizeof(Leitura), l);', '  EEPROM.put((n % LUGARES) * sizeof(Leitura), l);\n  EEPROM.put(100, n);']], diz: 'mesmo endereço' }],
      certo: ['O próprio número da leitura diz onde ela mora e qual é a última. Nenhum contador separado, nenhum endereço castigado. Com `unsigned int`, porém, o número acaba em 18 horas a uma leitura por segundo: num diário longo, use `unsigned long`.', 'The reading\'s own number tells where it lives and which is the latest. No separate counter, no punished address. With `unsigned int`, though, the number runs out in 18 hours at one reading per second: for a long journal, use `unsigned long`.'],
      dicas: [['A posição é `n % 16`, vezes o tamanho da struct (`sizeof(Leitura)`).', 'The position is `n % 16`, times the struct size (`sizeof(Reading)`).'], ['No setup, leia as 16 posições e fique com o maior `n`. Num chip novo, `n` vem 65535.', 'In setup, read all 16 positions and keep the largest `n`. On a new chip, `n` comes as 65535.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['O hidrômetro à prova de apagão', 'The blackout-proof water meter'],
      texto: [['Cada pulso no pino **2** é **1 litro**; a interrupção já está pronta. Ao ligar, imprima `total=5230`. Depois grave o total na EEPROM no máximo **uma vez a cada 10 s**, e só se mudou.', 'Each pulse on pin **2** is **1 litre**; the interrupt is ready. At power-up, print `total=5230`. Then save the total to EEPROM at most **once every 10 s**, and only if it changed.'], ['A energia cai a qualquer momento, **inclusive no meio da gravação de um byte**, que fica estragado. Depois de cada queda, o total pode ter perdido os últimos segundos (até uns 11 s de pulsos) e nunca pode voltar a zero, pular para cima ou mostrar lixo.', 'Power fails at any moment, **including halfway through writing a byte**, which is left corrupted. After each cut, the total may have lost the last few seconds (up to about 11 s of pulses) and must never return to zero, jump up or show junk.'], ['Num chip novo ou com lixo, comece de 0.', 'On a new chip, or one holding junk, start from 0.']],
      sinais: [['d2', ['pulsos (2)', 'pulses (2)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'modulo', nome: ['fluxo', 'flow'] }] },
      inicio: `#include <EEPROM.h>

volatile unsigned int pulsos = 0;

void pulsou() {
  pulsos++;
}

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), pulsou, FALLING);
}

void loop() {
}
`,
      solucao: `#include <EEPROM.h>

volatile unsigned int pulsos = 0;

void pulsou() {
  pulsos++;
}

// «Registro de 8 bytes: seq (2), total (4), marca, crc|8-byte record: seq (2), total (4), mark, crc»
unsigned long total = 0;
unsigned long gravado = 0;
unsigned int seq = 0;
int proxima = 0;
unsigned long ultima = 0;

${crcFn}
bool le(int copia, unsigned int &s, unsigned long &t) {
  byte r[8];
  for (int i = 0; i < 8; i++) r[i] = EEPROM.read(copia * 8 + i);
  if (r[6] != 0xC3 || crc8(r, 7) != r[7]) return false;
  s = r[0] | (r[1] << 8);
  t = 0;
  for (int i = 3; i >= 0; i--) t = (t << 8) | r[2 + i];
  return true;
}

void grava() {
  seq++;
  byte r[8];
  r[0] = lowByte(seq);
  r[1] = highByte(seq);
  for (int i = 0; i < 4; i++) r[2 + i] = (total >> (8 * i)) & 0xFF;
  r[6] = 0xC3;
  r[7] = crc8(r, 7);
  for (int i = 0; i < 8; i++) EEPROM.update(proxima * 8 + i, r[i]);
  proxima = 1 - proxima;
  gravado = total;
}

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), pulsou, FALLING);
  bool achou = false;
  for (int c = 0; c < 2; c++) {
    unsigned int s;
    unsigned long t;
    if (le(c, s, t) && (!achou || (int)(s - seq) > 0)) {
      achou = true;
      seq = s;
      total = t;
      proxima = 1 - c;
    }
  }
  gravado = total;
  Serial.print("total=");
  Serial.println(total);
}

void loop() {
  noInterrupts();
  unsigned int p = pulsos;
  pulsos = 0;
  interrupts();
  total += p;
  if (millis() - ultima >= 10000) {
    ultima = millis();
    if (total != gravado) grava();
  }
}
`,
      provas: [
        { nome: ['Chip novo e uma queda comum', 'New chip and an ordinary cut'], cfg: S => agua(S, { dur: 60000, quedas: [S.int(34000, 38000)] }), confere: r => hidro(r) },
        { nome: ['Chip com lixo', 'Chip with junk'], cfg: S => agua(S, { dur: 40000, eeprom: lixo(S), quedas: [30500] }), confere: r => hidro(r) },
        { nome: ['Quedas no meio da gravação', 'Cuts in the middle of a write'], cfg: S => agua(S, { dur: 400000, quedaNoByte: [S.int(12, 14), S.int(24, 27), S.int(37, 41), S.int(52, 56), S.int(66, 71), S.int(82, 86)] }), confere: r => hidro(r) },
        { nome: ['Quedas em outros bytes', 'Cuts at other bytes'], cfg: S => agua(S, { dur: 400000, quedaNoByte: [9, 17, 26, 34, 43, 51, 60, 68, 77].map(x => x + S.int(0, 1)) }), confere: r => hidro(r) },
        { nome: ['A torneira fechada não gasta memória', 'A closed tap does not wear memory'], cfg: S => agua(S, { dur: 200000, para: 30000 }), confere: r => hidro(r) || (r.log.eepromGrava > 40 ? [`Sem um pulso sequer, houve ${r.log.eepromGrava} gravações. Grave só se o total mudou.`, `With not a single pulse, there were ${r.log.eepromGrava} writes. Save only if the total changed.`] : null) },
      ],
      tipicos: [{ troca: [['  proxima = 1 - proxima;\n', '']], diz: 'total' }, { troca: [['r[6] != 0xC3 || crc8(r, 7) != r[7]', 'r[6] != 0xC3']], diz: 'total' }, { troca: [['>= 10000', '>= 60000']], diz: 'perdeu' }, { codigo: '#include <EEPROM.h>\nvolatile unsigned int pulsos = 0;\nunsigned long total = 0, ultima = 0;\nvoid pulsou() { pulsos++; }\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(2, INPUT_PULLUP);\n  attachInterrupt(digitalPinToInterrupt(2), pulsou, FALLING);\n  EEPROM.get(0, total);\n  if (total == 4294967295UL) total = 0;\n  Serial.print("total="); Serial.println(total);\n}\nvoid loop() {\n  noInterrupts(); unsigned int p = pulsos; pulsos = 0; interrupts();\n  total += p;\n  if (millis() - ultima >= 10000) { ultima = millis(); EEPROM.put(0, total); }\n}\n', diz: 'lixo' }, { troca: [['    if (total != gravado) grava();', '    grava();']], diz: 'Sem um pulso' }],
      certo: ['Cortaram a energia em todos os momentos ruins, e o medidor sempre voltou com um número verdadeiro. Bancos de dados e sistemas de arquivos usam a mesma ideia.', 'Power was cut at every bad moment, and the meter always came back with a true number. Databases and file systems use the same idea.'],
      dicas: [['Monte o registro num vetor de 8 bytes: sequência, total, marca, CRC dos 7 primeiros.', 'Build the record in an 8-byte array: sequence, total, mark, CRC of the first 7.'], ['Ao ligar, leia as duas cópias. Vale a de sequência mais nova entre as que passam no CRC, e a próxima gravação vai na **outra**.', 'At power-up, read both copies. The valid one with the newer sequence wins, and the next write goes to the **other**.'], ['Use `EEPROM.update` byte a byte, com o CRC por último.', 'Use `EEPROM.update` byte by byte, with the CRC last.']] },
  ],
  fim: {
    limites: ['Duas cópias, com uma gravação a cada 10 s, chegam aos 100 mil ciclos em uns **23 dias** de água correndo sem parar. Num medidor de verdade, junte as duas ideias da toca e gire o registro pela EEPROM inteira. O ESP32 não tem EEPROM de verdade: a biblioteca `Preferences` grava na memória flash e já faz rodízio e conferência. Para registros longos, use cartão SD ou FRAM, que aguenta trilhões de gravações.', 'Two copies, at one write every 10 s, reach 100 thousand cycles in about **23 days** of nonstop flow. In a real meter, combine both ideas from this burrow and rotate the record through the whole EEPROM. The ESP32 has no real EEPROM: the `Preferences` library writes to flash and already handles rotation and checking. For long logs, use an SD card or FRAM, which endures trillions of writes.'],
    trabalho: ['Perder a configuração num apagão é uma das reclamações mais comuns de clientes de equipamento. Testar assim, cortando a energia centenas de vezes, faz parte do trabalho.', 'Losing settings in a blackout is one of the most common complaints from equipment customers. Testing like this, cutting power hundreds of times, is part of the job.'],
    ponte: ['O dado está seguro na placa. Falta fazê-lo chegar a outro lugar por uma rede que cai.', 'The data is safe on the board. What is left is getting it somewhere else over a network that drops.'],
  },
};
function lim(r, q) {
  const l = pega(r, /^(?:limite|limit)=(-?\d+)$/); const ruim = l.find(x => !x.m); if (ruim) return [`A linha "${ruim.s}" não está no formato \`limite=42\`.`, `The line "${ruim.s}" is not in the form \`limit=42\`.`];
  if (!l.length) return ['Ao ligar, faltou imprimir o limite.', 'At power-up, the limit was not printed.'];
  const v = l.map(x => +x.m[1]); if (q.length === 1) return v[0] === 35 ? null : r.cfg.eeprom ? [`A memória tinha lixo e saiu ${v[0]}. Um valor dentro da faixa também pode ser lixo: grave uma marca junto.`, `The memory held junk and ${v[0]} came out. A value within range can also be junk: store a mark with it.`] : [`Num chip novo todos os bytes são 255, e saiu ${v[0]}. O padrão é 35.`, `On a new chip every byte is 255, and ${v[0]} came out. The default is 35.`];
  const k = q.findIndex((x, i) => v[i] !== x); if (k >= 0 && v.length >= k && r.log.resets.some(x => l[k] && x.t / 1000 < l[k].t && (k === 0 || x.t / 1000 > l[k - 1].t))) return [`Depois da falta de energia devia voltar ${q[k]} e voltou ${v[k]}: o ajuste não foi guardado.`, `After the power cut ${q[k]} should return and ${v[k]} did: the setting was not stored.`];
  return k >= 0 || v.length !== q.length ? [`As linhas deviam ser ${q.join(', ')} e foram ${v.join(', ')}.`, `The lines should be ${q.join(', ')} and were ${v.join(', ')}.`] : null;
}
function cr(f, bs, nome) { const c = crc(bs), x = f([...bs], bs.length), h = v => `0x${v.toString(16).toUpperCase().padStart(2, '0')}`; return x !== c ? [`O CRC de ${nome || bs.map(h).join(' ')} é ${h(c)}, e saiu ${h(x)}.`, `The CRC of ${nome || bs.map(h).join(' ')} is ${h(c)}, and ${h(x)} came out.`] : null; }
function diario(c) { return { volta: 2000, analog: { A0: t => 1 + Math.sin(t / 900) * .8 }, ...c }; }
function serie(r) {
  const l = pega(r, /^n=(\d+)$/), b = boots(r); const x = l.find(q => !q.m); if (x) return [`A linha "${x.s}" não está no formato \`n=18\`.`, `The line "${x.s}" is not in the form \`n=18\`.`]; if (!l.length) return ['Nenhuma leitura foi guardada.', 'No reading was stored.'];
  if (+l[0].m[1] !== 1) return [`Num chip novo a primeira leitura é a 1, e saiu ${l[0].m[1]}. A memória nova vem toda em 255.`, `On a new chip the first reading is number 1, and ${l[0].m[1]} came out. New memory is all 255.`];
  for (let i = 1; i < l.length; i++) { const a = +l[i - 1].m[1], c = +l[i].m[1], corte = b.some(t => t > l[i - 1].t && t < l[i].t); if (corte ? c !== a && c !== a + 1 && c !== a + 2 : c !== a + 1) return corte ? [`Depois do apagão a contagem estava em ${a} e voltou em ${c}.`, `After the blackout the count was at ${a} and came back at ${c}.`] : [`Depois de ${a} saiu ${c}.`, `After ${a} came ${c}.`]; }
  return l.length < r.t / 1100 - 2 * b.length ? ['As leituras deviam sair a cada 1 s.', 'Readings should come every 1 s.'] : null;
}
function agua(S, { dur, para = Infinity, ...c }) { const o = [], ps = []; let t = 80; while (t < Math.min(dur, para)) { ps.push(t); o.push([t, 0], [t + 20, 1]); t += S.int(120, 300); } return { dur, volta: 1500, ps, pecas: [{ t: 'sinal', pino: 2, ini: 1, bordas: o }], ...c }; }
function hidro(r) {
  const b = [...boots(r), r.t], l = pega(r, /^total=(\d+)$/), con = (x, y) => r.cfg.ps.filter(t => t > x && t <= y).length; let min = 0, max = 0;
  if (!r.cfg.para && r.cfg.quedaNoByte && r.log.resets.length < 3) return ['O total quase não foi gravado: a torneira esteve aberta o tempo todo.', 'The total was hardly ever saved: the tap was open the whole time.'];
  for (let i = 0; i < b.length - 1; i++) {
    const x = l.filter(q => q.t >= b[i] && q.t < b[i + 1]); if (b[i + 1] - b[i] < 300) continue; if (!x.length) return ['Ao ligar, faltou a linha do total.', 'At power-up, the total line was missing.']; if (!x[0].m) return [`A linha "${x[0].s}" não está no formato \`total=5230\`.`, `The line "${x[0].s}" is not in the form \`total=5230\`.`];
    const v = +x[0].m[1];
    if (v > max + 2) return i ? [`O verdadeiro total era perto de ${max} e o medidor acordou com ${v}: isso é lixo de uma gravação partida.`, `The true total was about ${max} and the meter woke up with ${v}: that is junk from a broken write.`] : [`O chip não tinha registro nenhum seu e o total começou em ${v}. Dado sem marca e CRC certos é lixo.`, `The chip held no record of yours and the total started at ${v}. Data without the right mark and CRC is junk.`];
    if (v < min) return [`Depois da queda ${i} o total devia ser ao menos ${min} e voltou ${v}: o registro se perdeu.`, `After cut ${i} the total should be at least ${min} and came back as ${v}: the record was lost.`];
    min = v + con(b[i] + 60, b[i + 1] - 11500); max = v + con(b[i], b[i + 1]);
    const d = b[i + 1] - b[i]; if (d < 11500) min = v;
  }
  return maxDesg(r) > r.t / 10000 + 3 ? [`Um endereço foi gravado ${maxDesg(r)} vezes em ${Math.round(r.t / 1000)} s. O limite é uma gravação a cada 10 s.`, `One address was written ${maxDesg(r)} times in ${Math.round(r.t / 1000)} s. The limit is one write every 10 s.`] : null;
}
