// a07 · Filtrar sem mentir: média, mediana, histerese, atraso e uma bomba que não se deixa enganar por sensor solto
import { trocas, em, ruido, subidas, descidas } from '../../js/avesso/corretor.js';
const l1 = (x, en) => { const t = (Math.round(x * 10) / 10).toString(); return en ? t : t.replace('.', ','); };
const num = r => r.linhas.map(l => ({ t: l.t / 1000, v: +(l.txt.match(/^m=(-?\d+(?:\.\d+)?)\s*$/)?.[1] ?? NaN) }));
const volt = (l, max = 1024) => (Math.max(0, Math.min(1023, l)) + .5) * 5 / max;
const semDelay = (r, m = 30) => r.maiorVolta > m ? [`O loop ficou ${Math.round(r.maiorVolta)} ms parado. Uma leitura por vez, no tempo certo, dá o mesmo filtro sem travar.`, `The loop stood still for ${Math.round(r.maiorVolta)} ms. One reading at a time, on schedule, gives the same filter without stalling.`] : null;
const media = (perfil, S, amp = 20) => { const n = ruido(S.int(1, 99)); return { analog: { A0: t => volt(perfil(t) + n(t) * amp) }, perfil }; };
// Solo: umidade em %, seca sozinha e sobe com a bomba (pino 7). Sensor: 800 no seco, 400 no encharcado.
const solo = (S, { ini, seca = .5, molha = 2.5, solto = () => null, amp = 6, pico = 0 }) => {
  let u = ini, t0 = 0; const n = ruido(S.int(1, 99)); const est = { hist: [] };
  const anda = (t, on) => { const dt = (t - t0) / 1000; t0 = t; u = Math.max(0, Math.min(100, u + dt * (on ? molha : -seca))); };
  let on = false;
  return { est, volta: 1500, analog: { A0: t => { anda(t, on); if (!est.hist.length || t - est.hist.at(-1)[0] > 200) est.hist.push([t, u]); const s = solto(t); if (s != null) return volt(s); const p = pico && Math.floor(t / 90) % 23 === 5 ? pico : 0; return volt(800 - 4 * u + n(t) * amp + p); } }, aoMudar: (p, v, t) => { if (p === 7) { anda(t, on); on = v > 0; } } };
};
const topoSolo = `const int BOMBA = 7;

// «Sensor: 800 no solo seco (0%), 400 no encharcado (100%)|Sensor: 800 in dry soil (0%), 400 in soaked soil (100%)»
`;
export default {
  id: 'a07', n: 7, mundo: 9, min: 50, peca: 'gota',
  titulo: ['Filtrar sem mentir', 'Filtering without lying'],
  resumo: ['Média, mediana e histerese: limpar o ruído de um sensor sem esconder a verdade nem atrasar a decisão.', 'Average, median and hysteresis: cleaning sensor noise without hiding the truth or delaying the decision.'],
  caso: [
    ['A estufa rega quando a umidade do solo cai abaixo de 35%. Numa tarde, o relé estalou **214 vezes** em dez minutos: a leitura tremia bem em cima do limite.', 'The greenhouse waters when soil moisture drops below 35%. One afternoon, the relay clicked **214 times** in ten minutes: the reading was trembling right at the threshold.'],
    ['Na semana seguinte, um rato roeu o fio do sensor. A leitura foi ao máximo, o programa entendeu "solo seco" e alagou os canteiros durante a noite.', 'The next week, a mouse chewed through the sensor wire. The reading went to the maximum, the program understood "dry soil" and flooded the beds overnight.'],
  ],
  licao: [
    { h: ['Dois ruídos, dois remédios', 'Two noises, two remedies'],
      p: [
        ['**Tremor** pequeno e constante: a **média** resolve. Com N leituras, ele cai cerca de **√N** vezes. Dezesseis leituras deixam um quarto do tremor.', 'Small, constant **jitter**: the **average** solves it. With N readings it drops about **√N** times. Sixteen readings leave a quarter of the jitter.'],
        ['**Pico** isolado e absurdo: a média espalha o estrago por várias leituras. A **mediana** (o valor do meio, depois de ordenar) simplesmente o ignora.', 'An isolated, absurd **spike**: the average spreads the damage across several readings. The **median** (the middle value after sorting) simply ignores it.'],
      ],
      lado: { codigo: '512  514  1023  511  513\n\nmédia   = 614,6   (o pico contaminou)\nmediana = 513     (ordenado: 511 512 513 514 1023)', codigoEn: '512  514  1023  511  513\n\naverage = 614.6   (the spike leaked in)\nmedian  = 513     (sorted: 511 512 513 514 1023)' } },
    { h: ['Todo filtro atrasa', 'Every filter adds delay'],
      p: [
        ['A média de N leituras olha para o passado. Ela segue uma rampa com atraso de **(N − 1) ÷ 2 leituras**. Com 32 leituras a cada 100 ms, são 1,55 s: ótimo para o solo, péssimo para o freio de um robô.', 'The average of N readings looks at the past. It follows a ramp with a delay of **(N − 1) ÷ 2 readings**. With 32 readings every 100 ms, that is 1.55 s: great for soil, terrible for a robot\'s brake.'],
        ['Cuidado com a soma no Uno: 64 leituras de 1023 dão 65 472, que não cabe num `int`.', 'Mind the sum on the Uno: 64 readings of 1023 add to 65,472, which does not fit in an `int`.'],
      ],
      lado: { fig: { tipo: 'sinal', ondas: [{ pontos: Array.from({ length: 40 }, (_, i) => (i < 14 ? .25 : .75) + ((i * 7) % 5 - 2) * .04), rotulo: 'A0' }, { pontos: Array.from({ length: 40 }, (_, i) => i < 14 ? .25 : Math.min(.75, .25 + (i - 14) * .05)), rotulo: 'N=10' }], legenda: '' } } },
    { h: ['Histerese: dois limites em vez de um', 'Hysteresis: two thresholds instead of one'],
      p: [
        ['Nenhum filtro impede o relé de tremer se a decisão tem um limite só. Use dois: **liga abaixo de 35%**, **desliga acima de 45%**. Entre eles, nada muda. A distância precisa ser maior que o tremor que sobrou.', 'No filter keeps the relay from chattering if the decision has a single threshold. Use two: **on below 35%**, **off above 45%**. In between, nothing changes. The gap must be larger than the remaining jitter.'],
        ['E desconfie do impossível: um sensor que lê perto de 0 ou de 1023 está em curto ou solto. **Na dúvida, a bomba fica desligada.**', 'And distrust the impossible: a sensor reading near 0 or 1023 is shorted or disconnected. **When in doubt, the pump stays off.**'],
      ],
      lado: { codigo: 'if (!ligada && umidade < 35) ligada = true;\nif (ligada && umidade > 45) ligada = false;', codigoEn: 'if (!on && moisture < 35) on = true;\nif (on && moisture > 45) on = false;' } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['Escolha o tamanho da janela', 'Choose the window size'],
      texto: [['Um sensor treme **±12 unidades** e é lido a cada **50 ms**. Calcule antes de programar.', 'A sensor jitters **±12 units** and is read every **50 ms**. Calculate before coding.']],
      campos: [
        { rotulo: ['Leituras para o tremor cair a cerca de ±3', 'Readings for the jitter to drop to about ±3'], un: '', r: 16, erros: [[4, ['Quatro leituras cortam pela raiz de 4: metade. Você precisa dividir por 4.', 'Four readings cut by the root of 4: half. You need to divide by 4.']]] },
        { rotulo: ['Atraso dessa média numa rampa', 'Delay of that average on a ramp'], un: 'ms', r: 375, tol: 26, erros: [[800, ['Esse é o comprimento da janela. O atraso é perto da metade.', 'That is the window length. The delay is about half.']]] },
        { rotulo: ['Média de 200, 202, 199, 1023, 201', 'Average of 200, 202, 199, 1023, 201'], un: '', r: 365, tol: .5 },
        { rotulo: ['Mediana das mesmas cinco', 'Median of the same five'], un: '', r: 201, erros: [[199, ['Ordene antes: 199, 200, 201, 202, 1023. O do meio é o terceiro.', 'Sort first: 199, 200, 201, 202, 1023. The middle one is the third.']], [1023, ['Ordene antes de pegar o do meio.', 'Sort before taking the middle one.']]] },
      ],
      certo: ['Um pico só levou a média de 200 para 365. Se a decisão fosse "acima de 300, desligue", ela já teria errado.', 'A single spike moved the average from 200 to 365. If the decision were "above 300, switch off", it would already be wrong.'],
      dicas: [['12 ÷ 3 = 4, e √N = 4.', '12 ÷ 3 = 4, and √N = 4.'], ['O atraso é (16 − 1) ÷ 2 leituras de 50 ms.', 'The delay is (16 − 1) ÷ 2 readings of 50 ms.']] },
    { id: 'e2', tipo: 'sketch', placa: 'uno', titulo: ['A média que corre junto', 'The running average'],
      texto: [['Leia o A0 a cada **10 ms** e mantenha a média das últimas **64** leituras. A cada **250 ms**, imprima `m=512` (inteiro).', 'Read A0 every **10 ms** and keep the average of the last **64** readings. Every **250 ms**, print `m=512` (integer).'], ['Este rascunho trava o loop e estoura a soma. A resposta a uma mudança brusca precisa assentar em até **0,9 s**, e a primeira linha impressa já deve estar certa.', 'This draft stalls the loop and overflows the sum. The response to a sudden change must settle within **0.9 s**, and the first printed line must already be right.']],
      sinais: [['a14', ['A0', 'A0']]], fig: { tipo: 'arduino', ligacoes: [{ pino: 'A0', peca: 'modulo', nome: ['sensor', 'sensor'] }] },
      inicio: `void setup() {
  Serial.begin(115200);
}

void loop() {
  int soma = 0;
  for (int i = 0; i < 64; i++) {
    soma += analogRead(A0);
    delay(10);
  }
  Serial.print("m=");
  Serial.println(soma / 64);
}
`,
      solucao: `const int N = 64;
int v[N];
int pos = 0;
long soma = 0;
unsigned long tLe = 0, tMostra = 0;

void setup() {
  Serial.begin(115200);
  int x = analogRead(A0);
  for (int i = 0; i < N; i++) v[i] = x;
  soma = (long)x * N;
}

void loop() {
  unsigned long agora = millis();
  if (agora - tLe >= 10) {
    tLe += 10;
    soma -= v[pos];
    v[pos] = analogRead(A0);
    soma += v[pos];
    pos = (pos + 1) % N;
  }
  if (agora - tMostra >= 250) {
    tMostra += 250;
    Serial.print("m=");
    Serial.println(soma / N);
  }
}
`,
      outras: [`int v[64], quantos = 0, pos = 0; unsigned long a = 0, b = 0;
void setup() { Serial.begin(115200); }
void loop() {
  if (millis() - a >= 10) { a = millis(); v[pos] = analogRead(A0); pos++; if (pos == 64) pos = 0; if (quantos < 64) quantos++; }
  if (millis() - b >= 250 && quantos > 0) {
    b = millis(); unsigned long s = 0;
    for (int i = 0; i < quantos; i++) s += v[i];
    Serial.print("m="); Serial.println(s / quantos);
  }
}
`],
      provas: [
        { nome: ['Tremor domado', 'Jitter tamed'], cfg: S => { const c = S.int(300, 480); return { dur: 3000, volta: 200, c, ...media(() => c, S, 24) }; }, confere: r => { const l = num(r); if (l.some(x => Number.isNaN(x.v))) return ['Use exatamente o formato `m=512`, uma linha por vez.', 'Use exactly the form `m=512`, one line at a time.']; const m = l.find((x, i) => Math.abs(x.v - r.cfg.c) > (i < 3 ? 18 : 9)); if (m) return [`O sinal estava em ${r.cfg.c} e, em ${Math.round(m.t)} ms, saiu ${m.v}.${m === l[0] ? ' A janela começou cheia de zeros.' : ''}`, `The signal was at ${r.cfg.c} and at ${Math.round(m.t)} ms ${m.v} came out.${m === l[0] ? ' The window started full of zeros.' : ''}`]; return l.length < 9 || l.length > 13 ? [`Em 3 s saíram ${l.length} linhas; a cada 250 ms seriam umas 12.`, `In 3 s ${l.length} lines came out; every 250 ms would give about 12.`] : null; } },
        { nome: ['Perto do máximo', 'Near the maximum'], cfg: S => { const c = S.int(960, 990); return { dur: 2500, volta: 200, c, ...media(() => c, S, 24) }; }, confere: r => { const m = num(r).find(x => !(Math.abs(x.v - r.cfg.c) <= 19)); return m ? [`Com o sinal em ${r.cfg.c} saiu ${m.v}. 64 leituras de quase 1000 passam de 32 767: a soma precisa ser long.`, `With the signal at ${r.cfg.c}, ${m.v} came out. 64 readings of nearly 1000 exceed 32,767: the sum must be long.`] : null; } },
        { nome: ['Uma mudança brusca', 'A sudden change'], cfg: S => ({ dur: 4000, volta: 200, ...media(t => t < 2000 ? 250 : 650, S, 20) }), confere: r => { const l = num(r), x = l.find(q => q.t > 2900), y = l.filter(q => q.t > 2050 && q.t < 2450); if (!x || Math.abs(x.v - 650) > 9) return [`0,9 s depois da mudança para 650, a média ainda estava em ${x?.v ?? '?'}.`, `0.9 s after the change to 650, the average was still at ${x?.v ?? '?'}.`]; return y.some(q => Math.abs(q.v - 650) < 9) ? ['A média chegou rápido demais ao valor novo: a janela tem menos de 64 leituras de 10 ms.', 'The average reached the new value too fast: the window holds fewer than 64 readings of 10 ms.'] : semDelay(r); } },
      ],
      tipicos: [{ troca: [['long soma = 0;', 'int soma = 0;']], diz: 'soma precisa ser long' }, { troca: [['  int x = analogRead(A0);\n  for (int i = 0; i < N; i++) v[i] = x;\n  soma = (long)x * N;\n', '']], diz: 'cheia de zeros' }, { troca: [['const int N = 64;', 'const int N = 8;']], diz: 'rápido demais' }],
      certo: ['A janela circular troca uma leitura por vez e a soma acompanha: 64 leituras de memória, duas contas por volta.', 'The circular window swaps one reading at a time and the sum follows: 64 readings of memory, two operations per turn.'],
      dicas: [['Guarde as leituras num vetor e uma posição que anda em círculo: `pos = (pos + 1) % 64`.', 'Store the readings in an array with a position that moves in a circle: `pos = (pos + 1) % 64`.'], ['Tire da soma o valor que sai, ponha o que entra. A soma é `long`.', 'Subtract the value leaving the sum and add the one entering. The sum is `long`.'], ['Para a primeira linha sair certa, encha a janela no `setup` com a primeira leitura.', 'For the first line to be right, fill the window in `setup` with the first reading.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', titulo: ['A do meio', 'The middle one'],
      texto: [['Escreva `mediana5(v)`, que recebe um vetor de **5 inteiros** e devolve o do meio depois de ordenar. O vetor original não pode ser alterado, porque a média também o usa.', 'Write `mediana5(v)`, which receives an array of **5 integers** and returns the middle one after sorting. The original array must not be changed, because the average also uses it.']],
      funcao: { nome: ['mediana5', 'mediana5'], n: 1 },
      inicio: `int mediana5(int v[]) {
  return v[2];
}
`,
      solucao: `int mediana5(int v[]) {
  int c[5];
  for (int i = 0; i < 5; i++) c[i] = v[i];
  for (int i = 0; i < 4; i++) {
    for (int j = 0; j < 4 - i; j++) {
      if (c[j] > c[j + 1]) {
        int troca = c[j];
        c[j] = c[j + 1];
        c[j + 1] = troca;
      }
    }
  }
  return c[2];
}
`,
      outras: [`int mediana5(int v[]) {
  for (int i = 0; i < 5; i++) {
    int menores = 0, iguais = 0;
    for (int j = 0; j < 5; j++) { if (v[j] < v[i]) menores++; if (v[j] == v[i]) iguais++; }
    if (menores <= 2 && menores + iguais > 2) return v[i];
  }
  return v[0];
}
`],
      provas: [
        { nome: ['Com um pico', 'With a spike'], confere: f => med(f, [512, 514, 1023, 511, 513]) || med(f, [1023, 200, 202, 199, 201]) },
        { nome: ['Qualquer ordem', 'Any order'], confere: (f, S) => { for (let k = 0; k < 40; k++) { const m = med(f, [0, 0, 0, 0, 0].map(() => S.int(0, 1023))); if (m) return m; } return null; } },
        { nome: ['Repetidos', 'Repeated values'], confere: f => med(f, [7, 7, 1, 9, 7]) || med(f, [3, 3, 8, 8, 8]) || med(f, [5, 5, 5, 5, 5]) },
        { nome: ['O vetor fica como estava', 'The array stays as it was'], confere: f => { const v = [5, 3, 9, 1, 7]; f(v); return v.join() !== '5,3,9,1,7' ? [`A função bagunçou o vetor recebido: agora ele é ${v.join(', ')}. Um vetor passado a uma função é o próprio, e não uma cópia.`, `The function scrambled the array it received: it is now ${v.join(', ')}. An array passed to a function is the original, with no copy made.`] : null; } },
      ],
      tipicos: [{ troca: [['  int c[5];\n  for (int i = 0; i < 5; i++) c[i] = v[i];\n', ''], ['c[j] > c[j + 1]', 'v[j] > v[j + 1]'], ['int troca = c[j];', 'int troca = v[j];'], ['c[j] = c[j + 1];', 'v[j] = v[j + 1];'], ['c[j + 1] = troca;', 'v[j + 1] = troca;'], ['return c[2]', 'return v[2]']], diz: 'bagunçou' }, { troca: [['j < 4 - i', 'j < 1']], diz: 'a mediana é' }, { troca: [['j < 4 - i; j++', 'j < 5; j++']], diz: 'fora do vetor' }],
      certo: ['Mediana de 5 aguenta dois picos seguidos. Uma combinação comum é mediana primeiro, média depois.', 'A median of 5 withstands two consecutive spikes. A common combination is median first, average after.'],
      dicas: [['Copie para um vetor local de 5 e ordene a cópia.', 'Copy into a local array of 5 and sort the copy.'], ['Para ordenar: compare vizinhos e troque se estiverem fora de ordem; repita quatro vezes.', 'To sort: compare neighbours and swap if out of order; repeat four times.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', titulo: ['O relé que parou de estalar', 'The relay that stopped clicking'],
      texto: [['Umidade em % = `(800 - leitura) × 100 ÷ 400`. Ligue a bomba (pino **7**) quando ela cair **abaixo de 35%** e só desligue **acima de 45%**. O sensor treme uns 1,5%.', 'Moisture in % = `(800 - reading) × 100 ÷ 400`. Turn on the pump (pin **7**) when it drops **below 35%** and only turn it off **above 45%**. The sensor jitters about 1.5%.'], ['O rascunho tem o limite único que fez o relé estalar, e mais um defeito na conta.', 'The draft has the single threshold that made the relay chatter, plus another fault in the calculation.']],
      sinais: [[7, ['bomba (7)', 'pump (7)']], ['a14', ['sensor', 'sensor']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '7', peca: 'led', nome: ['bomba', 'pump'] }, { pino: 'A0', peca: 'modulo', nome: ['solo', 'soil'] }] },
      inicio: `${topoSolo}void setup() {
  pinMode(BOMBA, OUTPUT);
}

void loop() {
  int umidade = (800 - analogRead(A0)) * 100 / 400;
  digitalWrite(BOMBA, umidade < 40);
}
`,
      solucao: `${topoSolo}bool ligada = false;

void setup() {
  pinMode(BOMBA, OUTPUT);
}

void loop() {
  int umidade = (800 - analogRead(A0)) / 4;
  if (!ligada && umidade < 35) ligada = true;
  if (ligada && umidade > 45) ligada = false;
  digitalWrite(BOMBA, ligada);
}
`,
      outras: [`void setup() { pinMode(7, OUTPUT); }
void loop() {
  long s = 0;
  for (int i = 0; i < 8; i++) s += analogRead(A0);
  float u = (800 - s / 8.0) / 4.0;
  if (u < 35) digitalWrite(7, HIGH);
  else if (u > 45) digitalWrite(7, LOW);
}
`],
      provas: [
        { nome: ['O solo seca e a bomba entra', 'The soil dries and the pump starts'], cfg: S => ({ dur: 90000, ...solo(S, { ini: 50 }) }), confere: r => ciclo(r, 45) },
        { nome: ['Entre os limites, nada muda', 'Between thresholds, nothing changes'], cfg: S => ({ dur: 8000, ...solo(S, { ini: 42, seca: .4 }) }), confere: r => em(r, 7, 7900) ? ['A umidade estava entre 39% e 42% e a bomba ligou. Ligar é só abaixo de 35%.', 'Moisture was between 39% and 42% and the pump turned on. On only happens below 35%.'] : null },
        { nome: ['Solo encharcado', 'Soaked soil'], cfg: S => ({ dur: 6000, ...solo(S, { ini: 99, seca: .2 }) }), confere: r => subidas(r, 7).length ? ['Com o solo a 99% a bomba ligou! (800 − 400) × 100 dá 40 000, que não cabe num int do Uno.', 'With the soil at 99% the pump turned on! (800 − 400) × 100 is 40,000, which does not fit in a Uno int.'] : null },
      ],
      tipicos: [{ troca: [['umidade < 35', 'umidade < 40'], ['umidade > 45', 'umidade >= 40']], diz: 'vezes' }, { troca: [['(800 - analogRead(A0)) / 4', '(800 - analogRead(A0)) * 100 / 400']], diz: 'não cabe' }, { troca: [['if (ligada && umidade > 45) ligada = false;', 'if (umidade >= 35) ligada = false;']], diz: 'vezes' }],
      certo: ['Dez pontos entre ligar e desligar contra um tremor de um e meio: o relé descansa. Um relé comum dura algo como cem mil trocas com carga.', 'Ten points between on and off against a jitter of one and a half: the relay rests. A common relay lasts something like a hundred thousand switches under load.'],
      dicas: [['Você precisa lembrar se a bomba está ligada: a decisão no meio da faixa depende disso.', 'You need to remember whether the pump is on: the decision in the middle of the band depends on it.'], ['400 × 100 = 40 000 estoura. Como 100 ÷ 400 = 1 ÷ 4, basta dividir por 4.', '400 × 100 = 40,000 overflows. Since 100 ÷ 400 = 1 ÷ 4, just divide by 4.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['A rega que não alaga', 'Watering that never floods'],
      texto: [['Escreva o controlador da estufa. Sensor no A0, bomba no 7, Serial em 115200.', 'Write the greenhouse controller. Sensor on A0, pump on 7, Serial at 115200.'], ['**Rega** com os limites de 35% e 45%. Há **picos** isolados de uma leitura, que não podem ligar nem desligar nada.', '**Watering** with the 35% and 45% thresholds. There are isolated one-reading **spikes**, which must not switch anything on or off.'], ['**Sensor solto ou em curto** (leitura acima de 900 ou abaixo de 200 por mais de 1 s): desligue a bomba em até **3 s**, imprima `«falha|fault»` uma vez e não regue. Quando ele voltar, imprima `ok` e retome.', '**Loose or shorted sensor** (reading above 900 or below 200 for over 1 s): switch the pump off within **3 s**, print `«falha|fault»` once and do not water. When it returns, print `ok` and resume.'], ['**Reservatório vazio**: a bomba nunca fica ligada mais de **30 s** seguidos; ao chegar lá, descansa pelo menos **30 s**.', '**Empty tank**: the pump never runs more than **30 s** in a row; on reaching that, it rests for at least **30 s**.']],
      sinais: [[7, ['bomba (7)', 'pump (7)']], ['a14', ['sensor', 'sensor']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '7', peca: 'led', nome: ['bomba', 'pump'] }, { pino: 'A0', peca: 'modulo', nome: ['solo', 'soil'] }] },
      inicio: `${topoSolo}void setup() {
  Serial.begin(115200);
  pinMode(BOMBA, OUTPUT);
}

void loop() {
}
`,
      solucao: `${topoSolo}int v[5];
int pos = 0;
bool ligada = false, defeito = false, descansa = false;
unsigned long tLe = 0, desde = 0, bomTempo = 0;

int mediana() {
  int c[5];
  for (int i = 0; i < 5; i++) c[i] = v[i];
  for (int i = 0; i < 4; i++)
    for (int j = 0; j < 4 - i; j++)
      if (c[j] > c[j + 1]) { int t = c[j]; c[j] = c[j + 1]; c[j + 1] = t; }
  return c[2];
}

void bomba(bool liga) {
  if (liga == ligada) return;
  ligada = liga;
  desde = millis();
  digitalWrite(BOMBA, ligada);
}

void setup() {
  Serial.begin(115200);
  pinMode(BOMBA, OUTPUT);
  for (int i = 0; i < 5; i++) v[i] = analogRead(A0);
}

void loop() {
  unsigned long agora = millis();
  if (agora - tLe < 100) return;
  tLe += 100;
  v[pos] = analogRead(A0);
  pos = (pos + 1) % 5;
  int m = mediana();

  if (m >= 200 && m <= 900) bomTempo = agora;
  bool ruim = agora - bomTempo > 1000;
  if (ruim != defeito) {
    defeito = ruim;
    Serial.println(defeito ? "«falha|fault»" : "ok");
  }
  if (defeito) { bomba(false); return; }
  if (m < 200 || m > 900) return;

  int umidade = (800 - m) / 4;
  if (descansa && agora - desde >= 30000) descansa = false;
  if (ligada && agora - desde >= 29500) { bomba(false); descansa = true; }
  if (umidade > 45) bomba(false);
  else if (umidade < 35 && !descansa) bomba(true);
}
`,
      provas: [
        { nome: ['Rega normal', 'Normal watering'], cfg: S => ({ dur: 90000, ...solo(S, { ini: 48 }) }), confere: r => r.linhas.length ? [`Sem defeito nenhum, saiu "${r.linhas[0].txt.trim()}" na Serial.`, `With no fault at all, "${r.linhas[0].txt.trim()}" came out on Serial.`] : ciclo(r, 45) },
        { nome: ['Picos isolados', 'Isolated spikes'], cfg: S => ({ dur: 16000, ...solo(S, { ini: 44, seca: .3, pico: S.int(180, 220) }) }), confere: r => subidas(r, 7).length ? ['A umidade nunca passou para baixo de 38%, e um pico de uma leitura ligou a bomba.', 'Moisture never went below 38%, and a one-reading spike switched the pump on.'] : r.linhas.length ? ['Um pico isolado não é sensor solto: só avise depois de 1 s seguido.', 'An isolated spike is not a loose sensor: only report after 1 s in a row.'] : null },
        { nome: ['Fio roído durante a rega', 'Wire chewed during watering'], cfg: S => ({ dur: 60000, ...solo(S, { ini: 34, molha: .8, solto: t => t > 6000 && t < 30000 ? 1023 : null }) }), confere: r => solta(r, 6000, 30000) },
        { nome: ['Sensor em curto', 'Shorted sensor'], cfg: S => ({ dur: 40000, ...solo(S, { ini: 33, molha: .6, solto: t => t > 5000 && t < 20000 ? 3 : null }) }), confere: r => solta(r, 5000, 20000) },
        { nome: ['Reservatório vazio', 'Empty tank'], cfg: S => ({ dur: 150000, ...solo(S, { ini: 33, molha: 0, seca: .02 }) }), confere: r => { const s = subidas(r, 7), d = descidas(r, 7); if (!s.length) return ['Com o solo a 33% a bomba não ligou.', 'With the soil at 33% the pump did not turn on.']; if (!d.length || d[0] - s[0] > 30200) return ['Sem água no reservatório, a bomba girou mais de 30 s seguidos a seco e queimou.', 'With no water in the tank, the pump ran dry for over 30 s in a row and burned out.']; const k = s.findIndex((t, i) => i && t - d[i - 1] < 29800); if (k > 0) return [`Depois do limite, a bomba descansou só ${l1((s[k] - d[k - 1]) / 1000)} s.`, `After the limit, the pump rested only ${l1((s[k] - d[k - 1]) / 1000, 1)} s.`]; return s.length < 2 ? ['Depois do descanso, a bomba devia tentar de novo: o reservatório pode ter sido enchido.', 'After resting, the pump should try again: the tank may have been refilled.'] : semDelay(r, 400); } },
      ],
      tipicos: [{ troca: [['  int m = mediana();', '  int m = v[(pos + 4) % 5];']], diz: 'pico' }, { troca: [['  if (defeito) { bomba(false); return; }', '  if (defeito) return;']], diz: 'continuou ligada' }, { troca: [['descansa = true; }', '}']], diz: 'descansou só' }, { troca: [['  if (ruim != defeito) {', '  if (ruim) {']], diz: 'uma vez' }],
      certo: ['O controlador agora desconfia do sensor, da bomba e do reservatório. É esse tipo de pergunta que separa um protótipo de um equipamento.', 'The controller now doubts the sensor, the pump and the tank. That kind of question is what separates a prototype from equipment.'],
      dicas: [['Leia uma vez a cada 100 ms, guarde as 5 últimas e decida pela mediana.', 'Read once every 100 ms, keep the last 5 and decide by the median.'], ['Guarde o instante da última leitura boa. Passou 1 s sem nenhuma: defeito.', 'Store the instant of the last good reading. 1 s without any: fault.'], ['Faça uma função `bomba(liga)` que anota a hora da troca. Ela serve para o limite de 30 s e para o descanso.', 'Write a `pump(on)` function that records the time of the change. It serves both the 30 s limit and the rest.']] },
  ],
  fim: {
    limites: ['Filtro nenhum corrige um sensor mal calibrado: ele deixa o erro mais estável. Compare com uma medida de referência antes de confiar nos 35%.', 'No filter fixes a badly calibrated sensor: it just makes the error steadier. Compare with a reference measurement before trusting the 35%.'],
    trabalho: ['Quem projeta sensores para a indústria escreve, para cada leitura, três respostas: o valor, a confiança e o que fazer se ele faltar.', 'People who design industrial sensing write, for each reading, three answers: the value, the confidence and what to do if it is missing.'],
    ponte: ['A próxima missão usa a mediana contra ondas de verdade: o ultrassom numa caixa-d’água.', 'The next mission uses the median against real waves: ultrasound in a water tank.'],
  },
};
function med(f, v) { const c = [...v].sort((a, b) => a - b)[2], x = f([...v]); return x !== c ? [`De ${v.join(', ')} a mediana é ${c}, e saiu ${x}.`, `For ${v.join(', ')} the median is ${c}, and ${x} came out.`] : null; }
function ciclo(r, alto) {
  const s = subidas(r, 7), d = descidas(r, 7), u = t => r.cfg.est.hist.reduce((a, h) => h[0] <= t ? h[1] : a, null);
  if (!s.length) return ['O solo secou abaixo de 35% e a bomba não ligou.', 'The soil dried below 35% and the pump did not turn on.'];
  if (s.length > 4) return [`A bomba ligou ${s.length} vezes em ${Math.round(r.t / 1000)} s: o relé continua estalando. Falta a faixa entre ligar e desligar.`, `The pump turned on ${s.length} times in ${Math.round(r.t / 1000)} s: the relay keeps chattering. The band between on and off is missing.`];
  if (u(s[0]) > 38 || u(s[0]) < 31.5) return [`A bomba ligou com o solo a ${l1(u(s[0]))}%; o combinado é 35%.`, `The pump turned on with the soil at ${l1(u(s[0]), 1)}%; the agreement is 35%.`];
  if (!d.length || Math.abs(u(d[0]) - alto) > 5) return [`A bomba desligou com o solo a ${d.length ? l1(u(d[0])) : '100'}%; o combinado é 45%.`, `The pump turned off with the soil at ${d.length ? l1(u(d[0]), 1) : '100'}%; the agreement is 45%.`];
  return null;
}
function solta(r, a, b) {
  const l = r.linhas.map(x => ({ t: x.t / 1000, s: x.txt.trim().toLowerCase() })), f = l.filter(x => x.s === 'falha' || x.s === 'fault'), k = l.filter(x => x.s === 'ok');
  if (!em(r, 7, a - 500)) return ['Antes do defeito, com o solo seco, a bomba devia estar regando.', 'Before the fault, with dry soil, the pump should have been watering.'];
  if (em(r, 7, a + 3100) || em(r, 7, b - 100) || subidas(r, 7).some(t => t > a + 3000 && t < b)) return ['O sensor se soltou e a bomba continuou ligada: assim o canteiro alaga.', 'The sensor came loose and the pump stayed on: that floods the bed.'];
  if (f.length !== 1) return f.length ? [`O aviso de falha saiu ${f.length} vezes. Ele deve sair uma vez, na mudança.`, `The fault notice came out ${f.length} times. It should come once, on the change.`] : ['O sensor ficou solto e não saiu o aviso de falha.', 'The sensor was loose and no fault notice came out.'];
  if (f[0].t < a + 950) return ['O aviso saiu antes de 1 s de leitura ruim.', 'The notice came before 1 s of bad readings.'];
  if (k.length !== 1 || k[0].t < b) return ['Quando o sensor voltou, faltou um único `ok`.', 'When the sensor returned, a single `ok` was missing.'];
  return !trocas(r, 7).some(([t, v]) => t > b && v) ? ['O sensor voltou com o solo ainda seco, e a rega não foi retomada.', 'The sensor returned with the soil still dry, and watering did not resume.'] : null;
}
