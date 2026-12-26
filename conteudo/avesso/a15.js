// a15 · O Observatório: projeto final aberto, do circuito ao firmware, com critérios obrigatórios e melhorias à escolha
import { em, ruido, subidas, trocas } from '../../js/avesso/corretor.js';
const R0 = 10000, B = 3950, ntc = t => R0 * Math.exp(B * (1 / (t + 273.15) - 1 / 298.15));
const v34 = t => 3.3 * ntc(t) / (ntc(t) + 10000); // 10 kΩ ao 3V3, NTC ao GND
const vb = (x, en) => { const t = x.toFixed(2); return en ? t : t.replace('.', ','); }, g1 = (x, en) => { const t = x.toFixed(1); return en ? t : t.replace('.', ','); };
const rec = (r, top) => r.broker.recebidas.filter(m => m.topico === top);
const fora = (...js) => t => !js.some(([a, b]) => t >= a && t < b);
const res = (id, n, v, valores) => ({ id, t: 'resistor', n, v, valores }), RG = [100, 220, 1000, 4700, 10000, 47000, 100000];
const corta = t => t < 1e-3 ? 3.3 : 0;
// mundo do firmware: temperatura por função, sensor ruim por função, pulsos de chuva
const obs = (S, { dur, temp, ruim = () => null, pico = false, chuva = [], rede = {}, msg = [] }) => { const n = ruido(S.int(1, 99)); let k = 0; return { dur, volta: 10000, temp, chuvaT: chuva, analog: { 34: t => { const x = ruim(t); if (x != null) return x; if (pico && ++k % 9 === 4) return v34(80); return v34(temp(t) + n(t) * .25); } }, pecas: [{ t: 'led', pino: 2, r: 220 }, { t: 'sinal', pino: 27, ini: 1, bordas: chuva.flatMap(t => [[t, 0], [t + 1.5, 1], [t + 2.5, 0], [t + 50, 1]]) }], rede: { latencia: 40, ...rede, mensagens: msg.map(([t, c]) => [t, 'obs/valvula', c]) } }; };
const temps = r => rec(r, 'obs/temp').map(m => ({ t: m.t / 1000, v: parseFloat(m.carga), s: m.carga }));
const base = `#include <WiFi.h>
#include <MQTT.h>
#include <math.h>

const int NTC = 34, VALVULA = 26, CHUVA = 27;
WiFiClient net;
MQTTClient mqtt(256);

float temperatura(int mv) {
  if (mv < 100 || mv > 3000) return NAN;
  float r = 10000.0 * mv / (3300 - mv);
  return 1 / (1 / 298.15 + log(r / 10000.0) / 3950) - 273.15;
}
`;
const semNada = r => r.broker.sessoes.length ? null : ['A placa nunca conectou ao broker.', 'The board never connected to the broker.'];
export default {
  id: 'a15', n: 15, mundo: 18, min: 90, peca: 'torre',
  titulo: ['O Observatório', 'The Observatory'],
  resumo: ['Projeto final aberto: circuito, medida e firmware de uma estação que mede, decide e continua de pé.', 'Open final project: circuit, measurement and firmware for a station that measures, decides and keeps standing.'],
  caso: [
    ['A mata ganhou um viveiro de mudas nativas e precisa de um **observatório**: medir a temperatura, resfriar com névoa quando esquentar, contar a chuva e avisar pela rede. Ninguém vai visitá-lo por semanas.', 'The forest gained a nursery of native seedlings and needs an **observatory**: measure temperature, cool with mist when it gets hot, count the rain and report over the network. Nobody will visit it for weeks.'],
    ['Aqui você escolhe. Há um conjunto de **exigências**, iguais para todos, e uma lista de **melhorias** das quais você faz as que julgar mais valiosas. Existem muitas soluções boas.', 'Here you choose. There is a set of **requirements**, the same for everyone, and a list of **improvements** from which you build the ones you judge most valuable. There are many good solutions.'],
  ],
  licao: [
    { h: ['O sensor: um resistor que muda com o calor', 'The sensor: a resistor that changes with heat'],
      p: [
        ['O **NTC de 10 kΩ** tem 10 kΩ a 25 °C e diminui quando esquenta. Num divisor com 10 kΩ ao 3V3 e ele ao GND, a tensão do meio conta a temperatura. A conversão usa a equação **Beta**, com B = 3950 e a temperatura em kelvin.', 'The **10 kΩ NTC** reads 10 kΩ at 25 °C and drops as it warms. In a divider with 10 kΩ to 3V3 and the NTC to GND, the middle voltage tells the temperature. The conversion uses the **Beta** equation, with B = 3950 and temperature in kelvin.'],
        ['O divisor também denuncia defeito: fio partido leva a leitura a 3,3 V; curto leva a 0.', 'The divider also reveals faults: a broken wire takes the reading to 3.3 V; a short takes it to 0.'],
      ],
      lado: { codigo: 'R = 10000 × mv ÷ (3300 − mv)\n1/T = 1/298,15 + ln(R ÷ 10000) ÷ 3950\n°C = T − 273,15\n\n1650 mV → R = 10 kΩ → 25,0 °C\n1000 mV → R = 4348 Ω → 45,0 °C', codigoEn: 'R = 10000 × mv ÷ (3300 − mv)\n1/T = 1/298.15 + ln(R ÷ 10000) ÷ 3950\n°C = T − 273.15\n\n1650 mV → R = 10 kΩ → 25.0 °C\n1000 mV → R = 4348 Ω → 45.0 °C' } },
    { h: ['Divida antes de escrever', 'Divide before you write'],
      p: [
        ['Um firmware desse tamanho se sustenta quando cada parte tem **uma função e um dono**: medir, decidir, atuar, falar com a rede. Elas conversam por poucas variáveis, e nenhuma espera a outra.', 'A firmware this size holds up when each part has **one function and one owner**: measure, decide, act, talk to the network. They communicate through a few variables, and none waits for another.'],
        ['Escreva e prove uma de cada vez. A decisão da válvula precisa funcionar com a rede desligada; a rede só leva a notícia.', 'Write and prove them one at a time. The valve decision must work with the network down; the network only carries the news.'],
      ],
      lado: { codigo: 'void loop() {\n  mede();        // a cada 1 s\n  decide();      // histerese e defeito\n  cuidaDaRede(); // conecta com espera\n  publica();     // a cada 5 s\n}', codigoEn: 'void loop() {\n  measure();     // every 1 s\n  decide();      // hysteresis and faults\n  network();     // connects with backoff\n  report();      // every 5 s\n}' } },
    { h: ['O que a banca confere', 'What the reviewers check'],
      p: [
        ['As **cinco exigências** precisam passar todas. Das **sete melhorias**, pelo menos **três**, à sua escolha. A lista de provas mostra em que pé está cada uma; experimente à vontade.', 'All **five requirements** must pass. Of the **seven improvements**, at least **three** of your choice. The test list shows where each one stands; experiment freely.'],
        ['As tarefas valem para o comportamento. Nomes, ordem e estilo são seus.', 'The tasks judge behaviour. Names, order and style are yours.'],
      ],
      lado: { tabela: [[['Melhoria', 'Improvement'], ['Vem da missão', 'From mission']], [['Testamento "offline"', '"offline" last will'], '13'], [['Espera crescente', 'Growing wait'], '13'], [['Fila na queda da rede', 'Queue during outages'], '13'], [['Comando à distância', 'Remote command'], '13'], [['Chuva por interrupção', 'Rain by interrupt'], '10'], [['Descanso da válvula', 'Valve rest'], '7'], [['Filtro contra picos', 'Spike filter'], '7']] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'circuito', placa: 'esp32', titulo: ['A placa do observatório', 'The observatory board'],
      texto: [['Monte do zero. **Medida**: o NTC já está entre **GPIO 34** e GND; falta o resistor que completa o divisor. A tensão a 25 °C deve ficar entre **1,4 e 1,9 V**, e o NTC não pode receber mais de **0,5 mA**, para não se aquecer sozinho.', 'Build from scratch. **Measurement**: the NTC already sits between **GPIO 34** and GND; the resistor that completes the divider is missing. The voltage at 25 °C should be **1.4 to 1.9 V**, and the NTC must not get more than **0.5 mA**, so it does not heat itself.'], ['**Válvula de névoa**: 12 V, 24 Ω, já ligada de **12V** a **d**. O **GPIO 26** a comanda. Ela deve ficar desligada na partida e não pode gerar pico ao desligar.', '**Mist valve**: 12 V, 24 Ω, already wired from **12V** to **d**. **GPIO 26** drives it. It must stay off at boot and must not cause a kick when switching off.']],
      trilhas: ['12V', '3V3', 'G34', 'G26', 'g', 'd', 'GND'], nomes: { G34: 'GPIO 34', G26: 'GPIO 26' }, entradas: [['G34', 3.6, 'GPIO 34']],
      fixas: c => [{ id: 'f12', t: 'fonte', n: ['12V', 'GND'], v: 12, rs: .05 }, { id: 'f33', t: 'fonte', n: ['3V3', 'GND'], v: 3.3, rs: .1 }, { id: 'NTC', t: 'resistor', n: ['G34', 'GND'], r: c.ntc ?? 10000 }, ...(c.solto ? [{ id: 'fuga', t: 'corrente', n: ['12V', 'g'], i: 2e-6 }] : [{ id: 'p26', t: 'pino', nome: 'GPIO 26', n: ['G26'], v: c.v ?? 3.3, ro: 30 }]), { id: 'V1', t: 'rele', n: ['12V', 'd'], r: 24, l: .03 }],
      pecas: [res('R1', [null, null], 1000, RG), res('Rg', [null, null], 1000, RG), res('Rp', [null, null], 1000, RG), { id: 'Q1', t: 'nmos', n: [null, null, null], v: 'IRFZ44N', valores: ['IRFZ44N', '2N7000', 'IRLZ44N'] }, { id: 'D1', t: 'diodo', n: [null, null] }],
      mostra: {}, escopo: { no: 'd', dur: 4e-3, dt: 1e-5, caso: { v: corta, par: true } },
      provas: [
        { nome: ['A medida', 'The measurement'], confere: b => { if (b.solta('R1')) return ['Falta o resistor R1 do divisor.', 'The divider resistor R1 is missing.']; for (const n of [10000, 33600, 3000]) { const r = b.dc({ ntc: n }); if (r.f[0]) return r.f[0].msg; const v = r.v('G34'), i = r.i('NTC') * 1000; if (n === 10000 && (v < 1.4 || v > 1.9)) return [`A 25 °C chegam ${vb(v)} V no GPIO 34. Com R1 ao 3V3 e igual ao NTC, seria a metade de 3,3 V.`, `At 25 °C ${vb(v, 1)} V reaches GPIO 34. With R1 to 3V3 and equal to the NTC, it would be half of 3.3 V.`]; if (i > .5) return [`O NTC recebe ${vb(i)} mA e se aquece. Use um R1 maior.`, `The NTC gets ${vb(i, 1)} mA and heats itself. Use a larger R1.`]; } return null; } },
        { nome: ['A válvula liga', 'The valve turns on'], confere: b => { if (b.solta('Q1')) return ['O MOSFET Q1 precisa das três pernas na placa.', 'MOSFET Q1 needs all three legs on the board.']; const r = b.dc({}); if (r.f[0]) return r.f[0].msg; const i = r.i('V1'); return i < .45 ? [`A válvula recebe ${vb(i)} A e precisa de perto de 0,5. ${b.dc({ v: 10 }).i('V1') > .45 ? 'O MOSFET não liga por inteiro com 3,3 V na porta: escolha um de nível lógico.' : 'Confira o caminho da porta, do dreno e da fonte.'}`, `The valve gets ${vb(i, 1)} A and needs about 0.5. ${b.dc({ v: 10 }).i('V1') > .45 ? 'The MOSFET does not turn fully on with 3.3 V at its gate: choose a logic-level one.' : 'Check the gate, drain and source paths.'}`] : null; } },
        { nome: ['Desliga e fica quieta na partida', 'Turns off and stays quiet at boot'], confere: b => b.dc({ v: 0 }).i('V1') > .005 ? ['Com o GPIO 26 em zero, a válvula continua aberta.', 'With GPIO 26 at zero, the valve stays open.'] : b.dc({ solto: true }).i('V1') > .005 ? ['Na partida o pino fica solto e a porta sobe sozinha: a válvula abre. Falta um resistor da porta ao GND.', 'At boot the pin floats and the gate rises on its own: the valve opens. A resistor from the gate to GND is missing.'] : null },
        { nome: ['Sem pico ao desligar', 'No kick when switching off'], confere: b => { const m = b.tempo({ v: corta, par: true }, { dur: 2.2e-3, dt: 1e-5 }).max.d; return m > 20 ? [`Ao desligar, a trilha d chega a ${Math.round(m)} V. O diodo vai de d ao 12V, com a faixa no 12V.`, `When switching off, strip d reaches ${Math.round(m)} V. The diode goes from d to 12V, with its band at 12V.`] : null; } },
      ],
      solucao: { R1: { n: ['3V3', 'G34'], v: 10000 }, Rg: { n: ['G26', 'g'], v: 220 }, Rp: { n: ['g', 'GND'], v: 100000 }, Q1: { n: ['g', 'd', 'GND'], v: 'IRLZ44N' }, D1: { n: ['d', '12V'] } },
      outras: [{ R1: { n: ['G34', '3V3'], v: 10000 }, Rg: { n: ['G26', 'g'], v: 100 }, Rp: { n: ['G26', 'GND'], v: 47000 }, Q1: { n: ['g', 'd', 'GND'], v: 'IRLZ44N' }, D1: { n: ['d', '12V'] } }],
      tipicos: [{ m: { R1: { n: ['12V', 'G34'], v: 10000 } }, diz: 'V' }, { m: { R1: { n: ['3V3', 'G34'], v: 10000 }, Rg: { n: ['G26', 'g'], v: 220 }, Rp: { n: ['g', 'GND'], v: 100000 }, Q1: { n: ['g', 'd', 'GND'], v: 'IRFZ44N' }, D1: { n: ['d', '12V'] } }, diz: 'precisa de perto de 0,5' }, { m: { R1: { n: ['3V3', 'G34'], v: 10000 }, Rg: { n: ['G26', 'g'], v: 220 }, Q1: { n: ['g', 'd', 'GND'], v: 'IRLZ44N' }, D1: { n: ['d', '12V'] } }, diz: 'da porta ao GND' }, { m: { R1: { n: ['3V3', 'G34'], v: 10000 }, Rg: { n: ['G26', 'g'], v: 220 }, Rp: { n: ['g', 'GND'], v: 100000 }, Q1: { n: ['g', 'd', 'GND'], v: 'IRLZ44N' } }, diz: 'faixa no 12V' }],
      certo: ['Cinco peças, do zero, com medida limpa e válvula segura. A placa está pronta para receber o firmware.', 'Five parts, from scratch, with a clean measurement and a safe valve. The board is ready for its firmware.'],
      dicas: [['R1 vai do 3V3 ao GPIO 34. Os 12 V só servem à válvula.', 'R1 goes from 3V3 to GPIO 34. The 12 V only serves the valve.'], ['A mesma receita da missão 2: resistor em série na porta, resistor da porta ao GND, MOSFET de nível lógico e diodo.', 'The same recipe as mission 2: series gate resistor, gate resistor to GND, logic-level MOSFET and diode.']] },
    { id: 'e2', tipo: 'sketch', placa: 'esp32', titulo: ['De milivolts a graus', 'From millivolts to degrees'],
      texto: [['Escreva `temperatura(mv)`: recebe a tensão do divisor em mV e devolve °C. Fio partido (acima de **3000 mV**) ou curto (abaixo de **100 mV**) devolve `NAN`, o "não é um número" do C++.', 'Write `temperatura(mv)`: it receives the divider voltage in mV and returns °C. A broken wire (above **3000 mV**) or a short (below **100 mV**) returns `NAN`, C++\'s "not a number".']],
      funcao: { nome: ['temperatura', 'temperatura'], n: 1 },
      inicio: `float temperatura(int mv) {
  // «log() é o logaritmo natural|log() is the natural logarithm»
  return 0;
}
`,
      solucao: `float temperatura(int mv) {
  if (mv < 100 || mv > 3000) return NAN;
  float r = 10000.0 * mv / (3300 - mv);
  float inverso = 1 / 298.15 + log(r / 10000.0) / 3950;
  return 1 / inverso - 273.15;
}
`,
      provas: [
        { nome: ['25 °C e 45 °C', '25 °C and 45 °C'], confere: f => { for (const [mv, c] of [[1650, 25], [1000, 45]]) { const x = f(mv); if (!(Math.abs(x - c) < .3)) return [`${mv} mV são ${g1(c)} °C, e saiu ${Number.isNaN(x) ? 'NAN' : g1(x)}.${Math.abs(x - c - 273.15) < 1 ? ' Isso está em kelvin.' : ''}`, `${mv} mV is ${g1(c, 1)} °C, and ${Number.isNaN(x) ? 'NAN' : g1(x, 1)} came out.${Math.abs(x - c - 273.15) < 1 ? ' That is in kelvin.' : ''}`]; } return null; } },
        { nome: ['De −5 a 60 °C', 'From −5 to 60 °C'], confere: f => { for (let c = -5; c <= 60; c += 5) { const mv = Math.round(v34(c) * 1000), x = f(mv); if (!(Math.abs(x - c) < .3)) return [`${mv} mV são ${c} °C, e saiu ${g1(x)}.`, `${mv} mV is ${c} °C, and ${g1(x, 1)} came out.`]; } return null; } },
        { nome: ['Sensor com defeito', 'Faulty sensor'], confere: f => { for (const mv of [0, 40, 3120, 3300]) if (!Number.isNaN(f(mv))) return [`Com ${mv} mV saiu ${g1(f(mv))} °C. Isso é defeito, e a resposta é NAN.`, `With ${mv} mV, ${g1(f(mv), 1)} °C came out. That is a fault, and the answer is NAN.`]; return null; } },
      ],
      tipicos: [{ troca: [[' - 273.15', '']], diz: 'kelvin' }, { troca: [['log(', 'log10(']], diz: 'saiu' }, { troca: [['  if (mv < 100 || mv > 3000) return NAN;\n', '']], diz: 'defeito' }],
      certo: ['NAN tem uma propriedade útil: toda comparação com ele dá falso. Confira com `isnan()` antes de decidir qualquer coisa.', 'NAN has a useful property: every comparison with it is false. Check with `isnan()` before deciding anything.'],
      dicas: [['Primeiro a resistência, depois 1/T, por último inverta e subtraia 273,15.', 'First the resistance, then 1/T, finally invert and subtract 273.15.'], ['Escreva 10000.0 com ponto, para a conta ser feita com casas decimais.', 'Write 10000.0 with a decimal point so the calculation keeps decimals.']] },
    { id: 'e3', tipo: 'numeros', titulo: ['O orçamento do projeto', 'The project budget'],
      texto: [['Antes do firmware, feche as contas. Uma leitura a cada **5 s**; a válvula aberta **2 h por dia**; o IRLZ44N com **35 mΩ** ligado (valor da folha para 4 V na porta).', 'Before the firmware, settle the numbers. One reading every **5 s**; the valve open **2 h per day**; the IRLZ44N at **35 mΩ** when on (datasheet value for 4 V at the gate).']],
      campos: [
        { rotulo: ['Leituras por dia', 'Readings per day'], un: '', r: 17280 },
        { rotulo: ['Tempo de queda que uma fila de 120 leituras cobre', 'Outage a 120-reading queue covers'], un: 'min', r: 10, erros: [[600, ['Isso está em segundos.', 'That is in seconds.']]] },
        { rotulo: ['Energia diária da válvula (12 V, 0,5 A)', 'Daily valve energy (12 V, 0.5 A)'], un: 'Wh', r: 12, tol: .1, erros: [[6, ['Essa é a potência em watts. Multiplique pelas 2 horas.', 'That is the power in watts. Multiply by the 2 hours.']]] },
        { rotulo: ['Calor no MOSFET com 0,5 A', 'Heat in the MOSFET at 0.5 A'], un: 'mW', r: 8.75, tol: .3, erros: [[17.5, ['A corrente entra ao quadrado: 0,5 × 0,5 × 35.', 'The current is squared: 0.5 × 0.5 × 35.']]] },
      ],
      certo: ['O MOSFET nem precisa de dissipador. A fila de 120 cobre dez minutos; se a rede do lugar cai por mais tempo, aumente-a ou envie a média.', 'The MOSFET needs no heat sink. A queue of 120 covers ten minutes; if the local network drops for longer, enlarge it or send the average.'],
      dicas: [['86 400 segundos por dia.', '86,400 seconds per day.'], ['P = I² × R; energia = potência × horas.', 'P = I² × R; energy = power × hours.']] },
    { id: 'e4', tipo: 'sketch', placa: 'esp32', final: true, minOpc: 3, titulo: ['O firmware é seu', 'The firmware is yours'],
      texto: [
        ['**Exigências.**\nA cada **5 s**, publique a temperatura em `obs/temp` com 1 casa.\nVálvula no **GPIO 26**: abre acima de **32 °C**, fecha abaixo de **29 °C**.\nSensor com defeito: feche a válvula em até **3 s** e publique `«falha|fault»` em `obs/estado`; quando voltar, `ok`.\nA válvula decide mesmo sem rede.\nDepois de uma queda, a placa reconecta, e o loop nunca para mais de **1,5 s**.', '**Requirements.**\nEvery **5 s**, publish the temperature to `obs/temp` with 1 decimal.\nValve on **GPIO 26**: opens above **32 °C**, closes below **29 °C**.\nFaulty sensor: close the valve within **3 s** and publish `«falha|fault»` to `obs/estado`; on recovery, `ok`.\nThe valve decides even without a network.\nAfter an outage the board reconnects, and the loop never stops for more than **1.5 s**.'],
        ['**Melhorias, escolha ao menos 3.**\nTestamento `offline` retido em `obs/estado`.\nEspera crescente entre conexões.\nFila: nenhuma leitura perdida numa queda de 1 min.\nComando em `obs/valvula`: `1` abre, `0` fecha, `auto` devolve.\nChuva em `obs/chuva`: total em mm com 2 casas, 0,25 por pulso no **GPIO 27**, com quique.\nVálvula aberta no máximo **2 min** seguidos, com **1 min** de descanso.\nFiltro: um pico isolado não sai em `obs/temp`.', '**Improvements, choose at least 3.**\nRetained `offline` last will on `obs/estado`.\nGrowing wait between connections.\nQueue: no reading lost in a 1 min outage.\nCommand on `obs/valvula`: `1` opens, `0` closes, `auto` gives control back.\nRain on `obs/chuva`: total in mm with 2 decimals, 0.25 per pulse on **GPIO 27**, with bounce.\nValve open at most **2 min** in a row, with **1 min** of rest.\nFilter: an isolated spike does not appear in `obs/temp`.'],
      ],
      sinais: [[26, ['válvula (26)', 'valve (26)']], ['d27', ['chuva (27)', 'rain (27)']]], fig: { tipo: 'arduino', placa: 'esp32', ligacoes: [{ pino: '34', peca: 'modulo', nome: 'NTC' }, { pino: '26', peca: 'led', nome: ['válvula', 'valve'] }, { pino: '27', peca: 'modulo', nome: ['chuva', 'rain'] }] },
      inicio: `${base}
void setup() {
  Serial.begin(115200);
  pinMode(VALVULA, OUTPUT);
  pinMode(CHUVA, INPUT_PULLUP);
  WiFi.begin("viveiro", "senha-da-rede");
  mqtt.begin("broker.exemplo.com", net);
}

void loop() {
}
`,
      solucao: `${base}
int ultimas[5];
int pos = 0;
float temp = NAN;
bool defeito = false, avisar = false, aberta = false;
unsigned long tMede = 0, tPub = 0, tentou = 0, espera = 0, bom = 0;

const int MAX = 120;
float fila[MAX];
int ini = 0, qtd = 0;

volatile int viradas = 0;
volatile unsigned long ultimaVirada = 0;

void virou() {
  unsigned long agora = millis();
  if (agora - ultimaVirada > 100) { viradas++; ultimaVirada = agora; }
}

void setup() {
  Serial.begin(115200);
  pinMode(VALVULA, OUTPUT);
  pinMode(CHUVA, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(CHUVA), virou, FALLING);
  for (int i = 0; i < 5; i++) ultimas[i] = analogReadMilliVolts(NTC);
  WiFi.begin("viveiro", "senha-da-rede");
  mqtt.begin("broker.exemplo.com", net);
  mqtt.setWill("obs/estado", "offline", true, 1);
}

int mediana() {
  int c[5];
  for (int i = 0; i < 5; i++) {
    int j = i;
    while (j > 0 && c[j - 1] > ultimas[i]) { c[j] = c[j - 1]; j--; }
    c[j] = ultimas[i];
  }
  return c[2];
}

void mede() {
  if (millis() - tMede < 300) return;
  tMede = millis();
  ultimas[pos] = analogReadMilliVolts(NTC);
  pos = (pos + 1) % 5;
  temp = temperatura(mediana());
  bool ruim = isnan(temp);
  if (ruim != defeito) { defeito = ruim; avisar = true; }
  if (defeito) aberta = false;
  else if (temp > 32) aberta = true;
  else if (temp < 29) aberta = false;
  digitalWrite(VALVULA, aberta);
}

void cuidaDaRede() {
  if (mqtt.connected()) return;
  if (WiFi.status() != WL_CONNECTED || millis() - tentou < espera) return;
  if (mqtt.connect("observatorio")) {
    espera = 0;
    avisar = true;
  } else {
    espera = constrain(espera * 2, 1000UL, 60000UL);
  }
  tentou = millis();
}

void publica() {
  if (millis() - tPub >= 5000) {
    tPub += 5000;
    if (!defeito && !isnan(temp)) {
      if (qtd == MAX) { ini = (ini + 1) % MAX; qtd--; }
      fila[(ini + qtd) % MAX] = temp;
      qtd++;
    }
    if (mqtt.connected()) mqtt.publish("obs/chuva", String(viradas * 0.25, 2), true, 0);
  }
  if (!mqtt.connected()) return;
  if (avisar && mqtt.publish("obs/estado", defeito ? "«falha|fault»" : "ok", true, 1)) avisar = false;
  if (qtd > 0 && mqtt.publish("obs/temp", String(fila[ini], 1), false, 1)) {
    ini = (ini + 1) % MAX;
    qtd--;
  }
}

void loop() {
  mqtt.loop();
  mede();
  cuidaDaRede();
  publica();
}
`,
      outras: [`${base}
char modo = 'a';
bool aberta = false, ruim = false, descansa = false;
unsigned long tM = 0, tP = 0, tC = 0, desde = 0;
void ordem(String &t, String &c) { if (c == "1" || c == "0" || c == "auto") modo = c.charAt(0); }
void poe(bool x) {
  if (x == aberta) return;
  aberta = x; desde = millis(); digitalWrite(VALVULA, x);
}
void setup() {
  pinMode(VALVULA, OUTPUT);
  WiFi.begin("viveiro", "senha-da-rede");
  mqtt.begin("broker.exemplo.com", net);
  mqtt.setWill("obs/estado", "offline", true, 1);
  mqtt.onMessage(ordem);
}
void loop() {
  mqtt.loop();
  if (!mqtt.connected() && WiFi.status() == WL_CONNECTED && millis() - tC > 3000) {
    if (mqtt.connect("obs")) { mqtt.subscribe("obs/valvula"); mqtt.publish("obs/estado", ruim ? "«falha|fault»" : "ok", true, 1); }
    tC = millis();
  }
  if (millis() - tM < 1000) return;
  tM = millis();
  float t = temperatura(analogReadMilliVolts(NTC));
  if (isnan(t) != ruim) { ruim = !ruim; mqtt.publish("obs/estado", ruim ? "«falha|fault»" : "ok", true, 1); }
  if (descansa && millis() - desde > 60500) descansa = false;
  if (ruim || modo == '0') poe(false);
  else if (aberta && millis() - desde > 118000) { poe(false); descansa = true; }
  else if (!descansa && (modo == '1' || t > 32)) poe(true);
  else if (modo == 'a' && t < 29) poe(false);
  if (!ruim && millis() - tP >= 5000) { tP = millis(); mqtt.publish("obs/temp", String(t, 1)); }
}
`],
      provas: [
        { nome: ['1. Temperatura a cada 5 s', '1. Temperature every 5 s'], cfg: S => { const a = S.int(12, 26); return obs(S, { dur: 60000, temp: t => a + t / 20000 }); }, confere: r => { const s = semNada(r); if (s) return s; const l = temps(r); if (l.length < 9 || l.length > 14) return [`Em 1 minuto chegaram ${l.length} temperaturas; a cada 5 s seriam umas 11.`, `In 1 minute ${l.length} temperatures arrived; every 5 s would give about 11.`]; const f = l.find(x => !/^-?\d+\.\d$/.test(x.s)); if (f) return [`Chegou "${f.s}" em obs/temp; use 1 casa, como 23.4.`, `"${f.s}" arrived in obs/temp; use 1 decimal, like 23.4.`]; const e = l.find(x => Math.abs(x.v - r.cfg.temp(x.t)) > .9); return e ? [`Fazia ${g1(r.cfg.temp(e.t))} °C e chegou ${e.s}.`, `It was ${g1(r.cfg.temp(e.t), 1)} °C and ${e.s} arrived.`] : null; } },
        { nome: ['2. Válvula com histerese', '2. Valve with hysteresis'], cfg: S => obs(S, { dur: 100000, temp: t => 30.5 + 4 * Math.sin((t - 25000) / 100000 * 2 * Math.PI) }), confere: r => histe(r) },
        { nome: ['3. Sensor com defeito', '3. Faulty sensor'], cfg: S => { const v = S.um([3.3, 0]); return obs(S, { dur: 60000, temp: () => 36, ruim: t => t > 20000 && t < 40000 ? v : null }); }, confere: r => { if (!em(r, 26, 19000)) return ['A 36 °C a válvula devia estar aberta.', 'At 36 °C the valve should be open.']; if (em(r, 26, 23200) || em(r, 26, 39000)) return ['O sensor falhou e a válvula continuou aberta, regando sem saber.', 'The sensor failed and the valve stayed open, misting blindly.']; const l = rec(r, 'obs/estado').map(m => ({ t: m.t / 1000, c: m.carga })); if (!l.some(x => x.t > 20000 && x.t < 40000 && /^(falha|fault)$/.test(x.c))) return ['Faltou avisar a falha em obs/estado.', 'The fault notice on obs/estado is missing.']; if (!l.some(x => x.t > 40000 && x.c === 'ok')) return ['O sensor voltou e obs/estado não recebeu "ok".', 'The sensor returned and obs/estado did not receive "ok".']; return temps(r).some(x => x.t > 24000 && x.t < 39500) ? ['Durante a falha chegaram temperaturas. Sem medida, nada de número.', 'Temperatures arrived during the fault. No measurement, no number.'] : !em(r, 26, 50000) ? ['O sensor voltou a 36 °C e a válvula não reabriu.', 'The sensor returned at 36 °C and the valve did not reopen.'] : null; } },
        { nome: ['4. Decide sem rede', '4. Decides without a network'], cfg: S => obs(S, { dur: 100000, temp: t => 30.5 + 4 * Math.sin((t - 25000) / 100000 * 2 * Math.PI), rede: { wifi: () => false } }), confere: r => { const m = histe(r); return m ? ['Com o Wi-Fi fora o tempo todo: ' + m[0], 'With Wi-Fi down all the time: ' + m[1]] : null; } },
        { nome: ['5. Volta da queda sem travar', '5. Recovers without stalling'], cfg: S => obs(S, { dur: 150000, temp: () => 22, rede: { broker: fora([30000, 70000]) } }), confere: r => r.maiorVolta > 1500 ? [`O loop ficou ${g1(r.maiorVolta / 1000)} s parado.`, `The loop stood still for ${g1(r.maiorVolta / 1000, 1)} s.`] : !temps(r).some(x => x.t > 135000) ? ['O broker voltou aos 70 s e a placa não voltou a publicar.', 'The broker returned at 70 s and the board did not publish again.'] : null },
        { opc: true, nome: ['Melhoria: testamento', 'Improvement: last will'], cfg: S => obs(S, { dur: 12000, temp: () => 22 }), confere: r => { const w = r.broker.sessoes[0]?.will; return !w || w[0] !== 'obs/estado' || w[1] !== 'offline' || !w[2] ? ['Falta o testamento "offline", retido, em obs/estado.', 'The retained "offline" last will on obs/estado is missing.'] : r.broker.retidas.get('obs/estado') !== 'ok' ? ['Ao conectar, publique "ok" retido para substituir o "offline".', 'On connecting, publish a retained "ok" to replace "offline".'] : null; } },
        { opc: true, nome: ['Melhoria: espera crescente', 'Improvement: growing wait'], cfg: S => obs(S, { dur: 330000, temp: () => 22, rede: { broker: fora([10000, 250000]) } }), confere: r => { const c = r.log.conexoes.filter(x => x.t / 1000 > 10000 && x.t / 1000 < 250000).length; return c > 14 ? [`Foram ${c} tentativas em 4 minutos sem broker.`, `There were ${c} attempts in 4 minutes without a broker.`] : c < 5 ? ['Houve tentativas de menos: a volta de uma queda curta ficaria lenta.', 'There were too few attempts: recovering from a short drop would be slow.'] : !temps(r).some(x => x.t > 320000) ? ['O broker voltou e a placa demorou demais.', 'The broker returned and the board took too long.'] : null; } },
        { opc: true, nome: ['Melhoria: fila na queda', 'Improvement: queue during outages'], cfg: S => obs(S, { dur: 160000, temp: t => 5 + t / 8000, rede: { wifi: fora([30000, 90000]) } }), confere: r => { const l = temps(r); if (l.length < 28) return [`Em 160 s nasceram cerca de 31 leituras e chegaram ${l.length}.`, `In 160 s about 31 readings are born and ${l.length} arrived.`]; const k = l.findIndex((x, i) => i && (x.v - l[i - 1].v < -.7 || x.v - l[i - 1].v > 2)); return k > 0 ? [`Depois de ${l[k - 1].s} chegou ${l[k].s}: faltou leitura ou saiu de ordem.`, `After ${l[k - 1].s} came ${l[k].s}: a reading is missing or out of order.`] : null; } },
        { opc: true, nome: ['Melhoria: comando à distância', 'Improvement: remote command'], cfg: S => obs(S, { dur: 60000, temp: t => t < 28000 ? 20 : t < 40000 ? 36 : 20, msg: [[10000, '1'], [20000, '0'], [35000, 'auto']] }), confere: r => { const q = [[9000, 0], [14000, 1], [25000, 0], [33500, 0], [39000, 1], [50000, 0]], k = q.find(([t, v]) => (em(r, 26, t) > 0 ? 1 : 0) !== v); return k ? [`Aos ${k[0] / 1000} s a válvula devia estar ${k[1] ? 'aberta' : 'fechada'}. Comandos: 1 aos 10 s, 0 aos 20 s, auto aos 35 s; calor de 28 a 40 s.`, `At ${k[0] / 1000} s the valve should be ${k[1] ? 'open' : 'closed'}. Commands: 1 at 10 s, 0 at 20 s, auto at 35 s; heat from 28 to 40 s.`] : null; } },
        { opc: true, nome: ['Melhoria: chuva', 'Improvement: rain'], cfg: S => { const c = []; let t = 6000; while (t < 40000) { c.push(t); t += S.int(300, 2500); } return obs(S, { dur: 60000, temp: () => 22, chuva: c }); }, confere: r => { const l = rec(r, 'obs/chuva'), v = parseFloat(l.at(-1)?.carga), c = r.cfg.chuvaT.length * .25; return !l.length ? ['Nada chegou em obs/chuva.', 'Nothing arrived in obs/chuva.'] : Math.abs(v - c) > .01 ? [`Caíram ${vb(c)} mm e obs/chuva terminou em ${l.at(-1).carga}.`, `${vb(c, 1)} mm fell and obs/chuva ended at ${l.at(-1).carga}.`] : null; } },
        { opc: true, nome: ['Melhoria: descanso da válvula', 'Improvement: valve rest'], cfg: S => obs(S, { dur: 330000, temp: () => 37 }), confere: r => { const s = subidas(r, 26), d = trocas(r, 26).filter(([t, v]) => !v && t > (s[0] ?? 0)).map(x => x[0]); if (!d.length || d[0] - s[0] > 121500) return ['Com calor contínuo a válvula ficou aberta mais de 2 minutos seguidos.', 'With continuous heat the valve stayed open for more than 2 minutes in a row.']; if (d[0] - s[0] < 60000) return ['A válvula fechou cedo demais.', 'The valve closed too early.']; return !s[1] ? ['Depois do descanso a válvula devia abrir de novo.', 'After resting, the valve should open again.'] : s[1] - d[0] < 59000 ? ['O descanso durou menos de 1 minuto.', 'The rest lasted less than 1 minute.'] : null; } },
        { opc: true, nome: ['Melhoria: filtro contra picos', 'Improvement: spike filter'], cfg: S => obs(S, { dur: 90000, temp: () => 24, pico: true }), confere: r => { const x = temps(r).find(q => Math.abs(q.v - 24) > 1.2); return x ? [`Fazia 24 °C e chegou ${x.s}: um pico isolado passou.`, `It was 24 °C and ${x.s} arrived: an isolated spike got through.`] : subidas(r, 26).length ? ['Um pico de uma leitura abriu a válvula.', 'A one-reading spike opened the valve.'] : null; } },
      ],
      tipicos: [{ troca: [['  if (defeito) aberta = false;\n  else if (temp > 32)', '  if (temp > 32)']], diz: 'sem saber' }, { troca: [['else if (temp < 29) aberta', 'else if (temp < 32) aberta']], diz: 'válvula' }, { troca: [['  mede();\n', '  if (mqtt.connected()) mede();\n']], diz: 'Wi-Fi fora' }, { troca: [['  mqtt.setWill("obs/estado", "offline", true, 1);\n', ''], ['  if (agora - ultimaVirada > 100) {', '  if (true) {'], ['espera = constrain(espera * 2, 1000UL, 60000UL)', 'espera = 1000']], diz: 'melhoria' }],
      certo: ['Está pronto: um observatório que mede, decide, avisa e continua de pé quando a rede ou o sensor falham. O caminho do primeiro LED até aqui foi seu.', 'It is done: an observatory that measures, decides, reports and keeps standing when the network or the sensor fails. The path from the first LED to here was yours.'],
      dicas: [['Comece pelas exigências 2 e 4, sem nenhuma linha de rede. Rode, veja passar, e só então acrescente o MQTT.', 'Start with requirements 2 and 4, without a single network line. Run it, see it pass, and only then add MQTT.'], ['`isnan(temp)` decide a falha. Guarde o estado anterior para publicar só na mudança.', '`isnan(temp)` decides the fault. Keep the previous state so you publish only on changes.'], ['Melhorias mais baratas: testamento (uma linha), espera crescente (três) e filtro (a mediana da missão 7).', 'The cheapest improvements: last will (one line), growing wait (three) and filter (the median from mission 7).']] },
  ],
  fim: {
    limites: ['O simulador confere lógica, tempo e elétrica básica. Ele não vê solda fria, interferência do motor, umidade na caixa nem fio solto. Numa montagem de verdade, teste cada parte sozinha, com fonte limitada em corrente.', 'The simulator checks logic, timing and basic electrics. It does not see cold solder joints, motor interference, moisture in the box or loose wires. In a real build, test each part alone, with a current-limited supply.'],
    trabalho: ['Este projeto, montado e documentado, com esquema, código e fotos, vale como peça de portfólio para vagas de sistemas embarcados e internet das coisas.', 'This project, built and documented with schematic, code and photos, works as a portfolio piece for embedded systems and internet of things roles.'],
    ponte: ['Para ensinar o observatório a reconhecer padrões, o Guaxinim e o Axolote, do mesmo hub, tratam de aprendizado de máquina.', 'To teach the observatory to recognise patterns, the Raccoon and the Axolotl, from the same hub, cover machine learning.'],
  },
};
function histe(r) {
  const s = subidas(r, 26), d = trocas(r, 26).filter(([t, v]) => !v && t > 500).map(x => x[0]), T = r.cfg.temp;
  if (!s.length) return ['Passou de 32 °C e a válvula não abriu.', 'It went above 32 °C and the valve did not open.']; if (s.length > 1) return [`A válvula abriu ${s.length} vezes numa subida só: faltou a faixa entre 29 e 32 °C.`, `The valve opened ${s.length} times in a single rise: the band between 29 and 32 °C is missing.`];
  if (Math.abs(T(s[0]) - 32) > .9) return [`A válvula abriu com ${g1(T(s[0]))} °C; o combinado é 32.`, `The valve opened at ${g1(T(s[0]), 1)} °C; the agreement is 32.`];
  return !d.length || Math.abs(T(d[0]) - 29) > .9 ? [`A válvula fechou com ${d.length ? g1(T(d[0])) + ' °C' : 'nunca'}; o combinado é 29.`, `The valve closed at ${d.length ? g1(T(d[0]), 1) + ' °C' : 'never'}; the agreement is 29.`] : null;
}
