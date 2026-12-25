// a14 · Dormir e lembrar: autonomia, sono profundo, lote de envios, bateria de lítio com segurança e modo de bateria fraca
const MIN = 60000, H = 3600000;
const s1 = (x, en) => { const t = (x / 1000).toFixed(1); return en ? t : t.replace('.', ','); };
const rec = (r, top) => r.broker.recebidas.filter(m => m.topico === top);
const min1 = (us, en) => { const t = (us / 6e7).toFixed(1); return en ? t : t.replace('.', ','); };
const topo = `#include <WiFi.h>
#include <MQTT.h>

WiFiClient net;
MQTTClient mqtt(256);
`;
const fig = { tipo: 'arduino', placa: 'esp32', ligacoes: [{ pino: '34', peca: 'modulo', nome: ['sensor', 'sensor'] }] };
const sensor = t => .3 + ((t / MIN | 0) * 7 % 40) / 20; // muda a cada minuto
const semSono = r => r.log.sonos.length ? null : ['A placa nunca dormiu. O sono começa em `esp_deep_sleep_start()`.', 'The board never slept. Sleep starts at `esp_deep_sleep_start()`.'];
export default {
  id: 'a14', n: 14, mundo: 17, min: 50, peca: 'lua',
  titulo: ['Dormir e lembrar', 'Sleep and remember'],
  resumo: ['Meses com uma bateria: contas de autonomia, sono profundo, envios em lote e lítio tratado com respeito.', 'Months on one battery: autonomy calculations, deep sleep, batched sending and lithium treated with respect.'],
  caso: [
    ['O sensor de geada fica no fim do pomar, sem tomada, com uma célula de lítio de **2500 mAh**. Na primeira versão a bateria durou **um dia**.', 'The frost sensor sits at the far end of the orchard, with no outlet, on a **2500 mAh** lithium cell. In the first version the battery lasted **one day**.'],
    ['Na segunda, a placa devia dormir uma hora por vez. Algumas dormiram e **não acordaram mais**; as outras esqueciam, a cada despertar, tudo o que tinham medido.', 'In the second, the board was meant to sleep one hour at a time. Some went to sleep and **never woke again**; the others forgot, on every wake-up, everything they had measured.'],
  ],
  licao: [
    { h: ['A média é que esvazia a bateria', 'The average is what drains the battery'],
      p: [
        ['Com o Wi-Fi ligado, o ESP32 gasta perto de **100 mA**, com picos de 240 mA. Em **sono profundo**, o chip gasta cerca de **10 µA**. O que conta é a média: corrente × tempo de cada fase, dividido pelo ciclo inteiro.', 'With Wi-Fi on, the ESP32 draws about **100 mA**, with 240 mA peaks. In **deep sleep**, the chip draws about **10 µA**. What counts is the average: current × time of each phase, divided by the whole cycle.'],
        ['A placa em volta do chip também gasta: regulador, LED de energia e conversor USB de uma placa comum puxam **miliampères** dormindo. Meça com um multímetro antes de prometer meses.', 'The board around the chip draws too: the regulator, power LED and USB converter of a common board pull **milliamps** while asleep. Measure with a multimeter before promising months.'],
      ],
      lado: { codigo: 'Ciclo de 600 s:\n  3 s a 80 mA      = 240 mA·s\n  597 s a 0,05 mA  = 30 mA·s\n\nmédia = 270 ÷ 600 = 0,45 mA\n2000 mAh ÷ 0,45 mA = 4444 h = 185 dias', codigoEn: '600 s cycle:\n  3 s at 80 mA      = 240 mA·s\n  597 s at 0.05 mA  = 30 mA·s\n\naverage = 270 ÷ 600 = 0.45 mA\n2000 mAh ÷ 0.45 mA = 4444 h = 185 days' } },
    { h: ['Dormir é recomeçar', 'Sleeping means starting over'],
      p: [
        ['Do sono profundo a placa **não continua de onde parou**: ela reinicia e roda o `setup`. Só sobrevive o que estiver na memória RTC, marcada com `RTC_DATA_ATTR`. Por isso o programa inteiro cabe no `setup`, e o `loop` fica vazio.', 'From deep sleep the board **does not resume where it stopped**: it restarts and runs `setup`. Only what sits in RTC memory, marked with `RTC_DATA_ATTR`, survives. So the whole program fits in `setup`, and `loop` stays empty.'],
        ['O tempo é em **microssegundos**, num número de 64 bits. `3600 * 1000000` é feito em 32 bits, estoura e fica negativo; ao virar 64 bits sem sinal, dá centenas de milhares de anos de sono. Escreva `3600ULL * 1000000`.', 'The time is in **microseconds**, in a 64-bit number. `3600 * 1000000` is computed in 32 bits, overflows and turns negative; converted to unsigned 64 bits, it becomes hundreds of thousands of years of sleep. Write `3600ULL * 1000000`.'],
      ],
      lado: { codigo: 'RTC_DATA_ATTR int vezes = 0;\n\nvoid setup() {\n  vezes++;\n  // mede, envia...\n  esp_sleep_enable_timer_wakeup(600ULL * 1000000);\n  esp_deep_sleep_start();\n}\n\nvoid loop() {}', codigoEn: 'RTC_DATA_ATTR int times = 0;\n\nvoid setup() {\n  times++;\n  // measure, send...\n  esp_sleep_enable_timer_wakeup(600ULL * 1000000);\n  esp_deep_sleep_start();\n}\n\nvoid loop() {}' } },
    { h: ['Lítio exige respeito', 'Lithium demands respect'],
      p: [
        ['Uma célula de íons de lítio carrega até **4,2 V** e não deve descer de cerca de **3,0 V**. Sobrecarga, curto, furo ou carga em célula estufada podem causar **incêndio**. Use célula com **circuito de proteção**, carregador próprio para lítio e nunca a deixe carregar sem supervisão na bancada.', 'A lithium-ion cell charges up to **4.2 V** and should not drop below about **3.0 V**. Overcharge, short circuit, puncture or charging a swollen cell can cause a **fire**. Use a cell with a **protection circuit**, a proper lithium charger, and never leave it charging unattended on the bench.'],
        ['Não carregue lítio **abaixo de 0 °C**, não solde direto na célula e não misture células velhas e novas. No frio do pomar, recarregue dentro de casa.', 'Do not charge lithium **below 0 °C**, do not solder directly to the cell and do not mix old and new cells. In the cold orchard, recharge indoors.'],
      ],
      lado: { tabela: [[['Tensão', 'Voltage'], ['O que fazer', 'What to do']], ['4,2 V', ['cheia: o carregador corta', 'full: the charger cuts off']], ['3,6 V', ['normal', 'normal']], ['3,4 V', ['economize: envie menos', 'save: send less']], ['3,2 V', ['não ligue o rádio', 'do not turn on the radio']], ['3,0 V', ['a proteção precisa desligar', 'the protection must cut off']]] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['Quantos dias?', 'How many days?'],
      texto: [['Célula de 2500 mAh, da qual se aproveitam **2000 mAh**. A placa acorda a cada **30 min**, fica **4 s** acordada a **90 mA** e dorme gastando **0,04 mA**.', 'A 2500 mAh cell, of which **2000 mAh** are usable. The board wakes every **30 min**, stays awake **4 s** at **90 mA** and sleeps drawing **0.04 mA**.']],
      campos: [
        { rotulo: ['Sem dormir, a 90 mA, dura', 'Without sleeping, at 90 mA, it lasts'], un: ['horas', 'hours'], r: 22.2, tol: .3, erros: [[27.8, ['Use os 2000 mAh aproveitáveis.', 'Use the 2000 usable mAh.']]] },
        { rotulo: ['Corrente média do ciclo', 'Average current over the cycle'], un: 'mA', r: .24, tol: .005, erros: [[.2, ['Faltou somar o sono: 0,04 mA quase o tempo todo.', 'The sleep part was not added: 0.04 mA nearly all the time.']], [45, ['Pondere pelo tempo: são só 4 s em 1800.', 'Weigh by time: it is only 4 s in 1800.']]] },
        { rotulo: ['Autonomia dormindo', 'Autonomy with sleep'], un: ['dias', 'days'], r: 347, tol: 8, erros: [[8333, ['Isso está em horas.', 'That is in hours.']]] },
        { rotulo: ['A mesma rotina numa placa que gasta 5 mA dormindo', 'The same routine on a board drawing 5 mA asleep'], un: ['dias', 'days'], r: 16, tol: .4, erros: [[16.7, ['Quase: some também a parte acordada.', 'Almost: add the awake part as well.']]] },
      ],
      certo: ['De um dia a quase um ano. E trocar a placa importa mais que otimizar o código: os 5 mA do regulador e do LED comem tudo.', 'From one day to almost a year. And changing the board matters more than optimising code: the 5 mA from the regulator and LED eat everything.'],
      dicas: [['(90 × 4 + 0,04 × 1796) ÷ 1800.', '(90 × 4 + 0.04 × 1796) ÷ 1800.'], ['Dias = 2000 ÷ média ÷ 24.', 'Days = 2000 ÷ average ÷ 24.']] },
    { id: 'e2', tipo: 'sketch', placa: 'esp32', titulo: ['Uma hora de verdade', 'A real hour'],
      texto: [['A placa deve acordar, imprimir `«acordou|woke»=1`, `«acordou|woke»=2`... e voltar a dormir por **1 hora**. Fique menos de **1 s** acordado.', 'The board should wake, print `«acordou|woke»=1`, `«acordou|woke»=2`... and sleep again for **1 hour**. Stay awake for less than **1 s**.'], ['Este rascunho tem dois defeitos.', 'This draft has two faults.']],
      sinais: [], fig,
      inicio: `int vezes = 0;

void setup() {
  Serial.begin(115200);
  vezes++;
  Serial.print("«acordou|woke»=");
  Serial.println(vezes);
  Serial.flush();
  esp_sleep_enable_timer_wakeup(3600 * 1000000);
  esp_deep_sleep_start();
}

void loop() {
}
`,
      solucao: `RTC_DATA_ATTR int vezes = 0;

void setup() {
  Serial.begin(115200);
  vezes++;
  Serial.print("«acordou|woke»=");
  Serial.println(vezes);
  Serial.flush();
  esp_sleep_enable_timer_wakeup(3600ULL * 1000000);
  esp_deep_sleep_start();
}

void loop() {
}
`,
      outras: [`RTC_DATA_ATTR int v;
const uint64_t HORA = 3600000000ULL;
void setup() { Serial.begin(115200); Serial.println(String("«acordou|woke»=") + String(++v)); delay(20); esp_sleep_enable_timer_wakeup(HORA); esp_deep_sleep_start(); }
void loop() {}
`],
      provas: [{ nome: ['Seis horas no pomar', 'Six hours in the orchard'], cfg: () => ({ dur: 6 * H + 5000 }), confere: r => {
        const q = semSono(r); if (q) return q; const us = r.log.sonos[0].us; if (Math.abs(us / 3.6e9 - 1) > .01) return us > 1e15 ? ['O tempo pedido passou de cem mil anos: a placa não acorda mais. 3600 × 1000000 não cabe em 32 bits: a conta precisa nascer com 64.', 'The requested time is over a hundred thousand years: the board never wakes again. 3600 × 1000000 does not fit in 32 bits: the calculation must start at 64.'] : [`Ela dormiu ${min1(us)} minutos, e o combinado é 60. O tempo é em microssegundos: 3600 × 1 000 000.`, `It slept ${min1(us, 1)} minutes, and the agreement is 60. The time is in microseconds: 3600 × 1,000,000.`];
        const l = r.linhas.map(x => +(x.txt.match(/^(?:acordou|woke)=(\d+)\s*$/)?.[1] ?? NaN)); const k = l.findIndex((x, i) => x !== i + 1); if (k >= 0) return [`No despertar ${k + 1} saiu ${l[k]}. Depois do sono profundo a memória comum zera; marque a variável com RTC_DATA_ATTR.`, `On wake-up ${k + 1}, ${l[k]} came out. After deep sleep ordinary memory is cleared; mark the variable with RTC_DATA_ATTR.`];
        return l.length < 6 ? ['Em 6 horas deviam ser 7 despertares.', 'In 6 hours there should be 7 wake-ups.'] : r.acordado > 7000 ? [`Ela ficou ${s1(r.acordado / 7)} s acordada por ciclo.`, `It stayed awake ${s1(r.acordado / 7, 1)} s per cycle.`] : null;
      } }],
      tipicos: [{ troca: [['3600ULL', '3600']], diz: 'não cabe em 32 bits' }, { troca: [['RTC_DATA_ATTR ', '']], diz: 'memória comum zera' }, { troca: [['3600ULL * 1000000', '3600ULL * 1000']], diz: 'Ela dormiu' }],
      certo: ['Três letras, ULL, separavam uma hora de sono de uma placa que nunca mais acorda.', 'Three letters, ULL, stood between one hour of sleep and a board that never wakes again.'],
      dicas: [['3 600 000 000 passa do máximo de um `int` de 32 bits.', '3,600,000,000 exceeds the maximum of a 32-bit `int`.'], ['`RTC_DATA_ATTR` vai antes do tipo, na variável global.', '`RTC_DATA_ATTR` goes before the type, on the global variable.']] },
    { id: 'e3', tipo: 'sketch', placa: 'esp32', titulo: ['Medir muito, falar pouco', 'Measure often, talk rarely'],
      texto: [['Ligar o Wi-Fi é o que mais gasta. Acorde a cada **10 min**, meça com `analogReadMilliVolts(34)` e guarde. Na **sexta** medida, conecte e publique as seis em `pomar/leitura`, uma mensagem para cada, da mais antiga à mais nova. Depois recomece.', 'Turning Wi-Fi on costs the most. Wake every **10 min**, measure with `analogReadMilliVolts(34)` and store it. On the **sixth** reading, connect and publish all six to `pomar/leitura`, one message each, oldest first. Then start over.'], ['O rascunho conecta em todo despertar.', 'The draft connects on every wake-up.']],
      sinais: [], fig,
      inicio: `${topo}
void setup() {
  int mv = analogReadMilliVolts(34);
  WiFi.begin("pomar", "senha-da-rede");
  mqtt.begin("broker.exemplo.com", net);
  while (WiFi.status() != WL_CONNECTED) delay(50);
  mqtt.connect("geada-1");
  mqtt.publish("pomar/leitura", String(mv), false, 1);
  mqtt.disconnect();
  esp_sleep_enable_timer_wakeup(600ULL * 1000000);
  esp_deep_sleep_start();
}

void loop() {
}
`,
      solucao: `${topo}
RTC_DATA_ATTR int guardadas[6];
RTC_DATA_ATTR int qtd = 0;

void envia() {
  WiFi.begin("pomar", "senha-da-rede");
  mqtt.begin("broker.exemplo.com", net);
  while (WiFi.status() != WL_CONNECTED) delay(50);
  mqtt.connect("geada-1");
  for (int i = 0; i < qtd; i++) {
    mqtt.publish("pomar/leitura", String(guardadas[i]), false, 1);
  }
  mqtt.disconnect();
  qtd = 0;
}

void setup() {
  guardadas[qtd] = analogReadMilliVolts(34);
  qtd++;
  if (qtd == 6) envia();
  esp_sleep_enable_timer_wakeup(600ULL * 1000000);
  esp_deep_sleep_start();
}

void loop() {
}
`,
      provas: [{ nome: ['Três horas de medidas', 'Three hours of readings'], cfg: () => ({ dur: 3 * H, analog: { 34: sensor }, rede: {} }), confere: r => {
        const q = semSono(r); if (q) return q; const m = rec(r, 'pomar/leitura').map(x => +x.carga), a = (r.log.leituras.get('a34') || []).map(([, v]) => Math.round(Math.floor(v * 4096) / 4096 * 3300)); const n = r.broker.sessoes.length;
        const sono = r.log.sonos.find(s => Math.abs(s.us / 6e8 - 1) > .02); if (sono) return [`Um dos sonos durou ${min1(sono.us)} min; o combinado é 10.`, `One of the sleeps lasted ${min1(sono.us, 1)} min; the agreement is 10.`];
        if (n > 4) return [`O rádio ligou ${n} vezes em 3 horas; em lotes de 6 seriam 3.`, `The radio turned on ${n} times in 3 hours; in batches of 6 it would be 3.`]; if (m.length < 12) return [`Só ${m.length} leitura(s) chegaram em 3 horas. O que você guardou sobreviveu ao sono?`, `Only ${m.length} reading(s) arrived in 3 hours. Did what you stored survive the sleep?`];
        const k = m.findIndex((x, i) => Math.abs(x - a[i]) > 2); return k >= 0 ? [`A leitura ${k + 1} media ${a[k]} mV e chegou ${m[k]}. Guarde na memória RTC e envie na ordem.`, `Reading ${k + 1} measured ${a[k]} mV and ${m[k]} arrived. Store it in RTC memory and send in order.`] : null;
      } }],
      tipicos: [{ troca: [['RTC_DATA_ATTR int guardadas[6];', 'int guardadas[6];']], diz: 'memória RTC' }, { troca: [['RTC_DATA_ATTR int qtd', 'int qtd']], diz: 'sobreviveu' }, { troca: [['if (qtd == 6) envia();', 'envia();']], diz: 'vezes em 3 horas' }],
      certo: ['O rádio passou de 18 ligações para 3, com as mesmas leituras. Em troca, o dado chega com até uma hora de atraso; para geada, envie na hora se a temperatura cair demais.', 'The radio went from 18 connections to 3, with the same readings. In exchange, data arrives up to an hour late; for frost, send right away if the temperature drops too far.'],
      dicas: [['O vetor e o contador precisam dos dois `RTC_DATA_ATTR`.', 'Both the array and the counter need `RTC_DATA_ATTR`.'], ['Só chame `WiFi.begin` quando houver seis guardadas.', 'Only call `WiFi.begin` when six are stored.']] },
    { id: 'e4', tipo: 'escolha', titulo: ['A célula encontrada na gaveta', 'The cell found in the drawer'],
      texto: [['Você achou uma célula 18650 sem marca, tirada de uma bateria de notebook. Ela mede **2,1 V**, não tem circuito de proteção e está levemente **estufada**. O projeto precisa de energia para amanhã.', 'You found an unbranded 18650 cell pulled from a laptop battery. It reads **2.1 V**, has no protection circuit and is slightly **swollen**. The project needs power by tomorrow.'], ['O que fazer?', 'What should you do?']],
      opcoes: [
        [['Recarregar bem devagar, com 50 mA e um módulo TP4056, vigiando a temperatura com a mão até chegar a 4,2 V.', 'Recharge very slowly, at 50 mA with a TP4056 module, checking the temperature by hand until it reaches 4.2 V.'], ['Abaixo de 2,5 V a célula já sofreu dano por dentro, e estufada ela gerou gás. Recarregar, mesmo devagar, pode causar incêndio.', 'Below 2.5 V the cell is already damaged inside, and swelling means it produced gas. Recharging, even slowly, can cause a fire.'], false],
        [['Ligá-la em paralelo com uma célula nova e protegida, que traz a tensão de volta e cobre a falta de circuito.', 'Connect it in parallel with a new, protected cell, which brings the voltage back and covers the missing circuit.'], ['A nova despejaria uma corrente enorme na descarregada, sem limite nenhum entre as duas.', 'The new one would dump a huge current into the discharged one, with no limit between them.'], false],
        [['Não usar: levar a um ponto de coleta de pilhas e comprar uma célula nova, de marca conhecida e com proteção.', 'Do not use it: take it to a battery collection point and buy a new protected cell from a known brand.'], ['Célula estufada ou abaixo de 2,5 V não se recupera. Cubra os polos com fita e entregue na coleta; no lixo comum ela pode pegar fogo.', 'A swollen cell or one below 2.5 V is not recoverable. Tape the terminals and hand it in; in ordinary waste it can catch fire.'], true],
        [['Usá-la sem recarregar, já que a placa dorme quase o tempo todo e gasta poucos microampères por hora.', 'Use it without recharging, since the board sleeps nearly all the time and draws only a few microamps.'], ['2,1 V nem liga o ESP32, que pede 3,0 V ou mais, e a célula danificada ficaria sozinha no pomar.', '2.1 V will not even start the ESP32, which needs 3.0 V or more, and the damaged cell would be left alone in the orchard.'], false],
      ],
      dicas: [['Há três sinais de alerta no enunciado. Conte-os.', 'There are three warning signs in the description. Count them.'], ['O prazo do projeto não muda a química.', 'The project deadline does not change the chemistry.']] },
    { id: 'e5', tipo: 'sketch', placa: 'esp32', final: true, titulo: ['O sensor de geada', 'The frost sensor'],
      texto: [['Bateria no **GPIO 35** por um divisor que entrega **metade** da tensão; sensor no **GPIO 34**. Use `analogReadMilliVolts`.', 'Battery on **GPIO 35** through a divider that gives **half** the voltage; sensor on **GPIO 34**. Use `analogReadMilliVolts`.'], ['A cada despertar, meça o sensor e guarde (até **24**; se encher, descarte a mais antiga). Bateria em **3400 mV ou mais**: tente enviar tudo e durma **15 min**. **Abaixo de 3400**: não ligue o rádio e durma **60 min**.', 'On each wake-up, measure the sensor and store it (up to **24**; if full, discard the oldest). Battery at **3400 mV or more**: try to send everything and sleep **15 min**. **Below 3400**: do not turn on the radio and sleep **60 min**.'], ['Se o Wi-Fi não entrar em **8 s** ou o broker recusar, desista, guarde e durma. Publique em `pomar/leitura` (uma por mensagem, em ordem, QoS 1) e a bateria em mV em `pomar/bateria`. Só apague o que foi confirmado.', 'If Wi-Fi does not join within **8 s** or the broker refuses, give up, keep the data and sleep. Publish to `pomar/leitura` (one per message, in order, QoS 1) and the battery in mV to `pomar/bateria`. Only delete what was confirmed.']],
      sinais: [], fig: { ...fig, ligacoes: [...fig.ligacoes, { pino: '35', peca: 'modulo', nome: ['bateria', 'battery'] }] },
      inicio: `${topo}
void setup() {
}

void loop() {
}
`,
      solucao: `${topo}
const int MAX = 24;
RTC_DATA_ATTR int v[MAX];
RTC_DATA_ATTR int qtd = 0;

void dorme(int minutos) {
  WiFi.disconnect(true);
  esp_sleep_enable_timer_wakeup(minutos * 60ULL * 1000000);
  esp_deep_sleep_start();
}

void tiraPrimeira() {
  for (int i = 1; i < qtd; i++) v[i - 1] = v[i];
  qtd--;
}

void envia(int bateria) {
  WiFi.begin("pomar", "senha-da-rede");
  unsigned long inicio = millis();
  while (WiFi.status() != WL_CONNECTED) {
    if (millis() - inicio > 8000) return;
    delay(50);
  }
  mqtt.begin("broker.exemplo.com", net);
  if (!mqtt.connect("geada-1")) return;
  mqtt.publish("pomar/bateria", String(bateria), true, 1);
  while (qtd > 0) {
    if (!mqtt.publish("pomar/leitura", String(v[0]), false, 1)) break;
    tiraPrimeira();
  }
  mqtt.disconnect();
}

void setup() {
  if (qtd == MAX) tiraPrimeira();
  v[qtd] = analogReadMilliVolts(34);
  qtd++;

  int bateria = analogReadMilliVolts(35) * 2;
  if (bateria < 3400) dorme(60);
  envia(bateria);
  dorme(15);
}

void loop() {
}
`,
      provas: [
        { nome: ['Bateria boa', 'Good battery'], cfg: () => geada({ dur: 3 * H, bat: () => 3.95 }), confere: r => pomar(r, 15, true) || (() => { const b = rec(r, 'pomar/bateria')[0]; return !b || Math.abs(+b.carga - 3950) > 30 ? [`A bateria estava em 3950 mV e chegou ${b?.carga ?? 'nada'}. O divisor entrega metade.`, `The battery was at 3950 mV and ${b?.carga ?? 'nothing'} arrived. The divider gives half.`] : null; })() },
        { nome: ['Bateria fraca', 'Low battery'], cfg: S => geada({ dur: 10 * H, bat: () => S.int(310, 335) / 100 }), confere: r => { const q = semSono(r); if (q) return q; if (r.radio > 0) return ['Com a bateria abaixo de 3,4 V, o rádio ligou: o pico de 240 mA derruba a placa.', 'With the battery below 3.4 V, the radio turned on: the 240 mA peak brings the board down.']; const s = r.log.sonos.find(x => Math.abs(x.us / 3.6e9 - 1) > .02); return s ? [`Com bateria fraca o sono é de 60 min, e um durou ${min1(s.us)}.`, `With a low battery the sleep is 60 min, and one lasted ${min1(s.us, 1)}.`] : null; } },
        { nome: ['Wi-Fi fora por 2 horas', 'Wi-Fi out for 2 hours'], cfg: () => geada({ dur: 5 * H, bat: () => 3.9, rede: { wifi: t => t < H || t > 3 * H } }), confere: r => { const n = r.log.sonos.length; return r.acordado / n > 9500 || r.acordado > 8 * 9500 + (n - 8) * 4500 ? [`A placa ficou ${s1(r.acordado / n)} s acordada por ciclo, em média, insistindo sem rede. Desista em 8 s.`, `The board stayed awake ${s1(r.acordado / n, 1)} s per cycle on average, persisting with no network. Give up after 8 s.`] : pomar(r, 15, true); } },
        { nome: ['Um dia inteiro de bateria fraca', 'A full day of low battery'], cfg: () => geada({ dur: 33 * H, bat: t => t < 29 * H ? 3.25 : 3.8 }), confere: r => { if (!rec(r, 'pomar/leitura').length) return ['A bateria voltou a 3,8 V, e nada foi enviado.', 'The battery returned to 3.8 V, and nothing was sent.']; return pomar(r, 0, true); } },
        { nome: ['Queda no meio do envio', 'Drop in the middle of sending'], cfg: () => geada({ dur: 4 * H, bat: () => 3.9, rede: { wifi: t => t > 1.6 * H, perdeAck: t => t > 2 * H && t < 2.3 * H } }), confere: r => pomar(r, 15, false) },
      ],
      tipicos: [{ troca: [['    if (millis() - inicio > 8000) return;\n', '']], diz: 'insistindo sem rede' }, { troca: [['    if (!mqtt.publish("pomar/leitura", String(v[0]), false, 1)) break;\n    tiraPrimeira();', '    mqtt.publish("pomar/leitura", String(v[0]));\n    tiraPrimeira();'], ['if (!mqtt.connect("geada-1")) return;', 'mqtt.connect("geada-1");']], diz: 'QoS' }, { troca: [['analogReadMilliVolts(35) * 2', 'analogReadMilliVolts(35)']], diz: '60,0 min' }, { troca: [['  if (bateria < 3400) dorme(60);\n', '']], diz: 'abaixo de 3,4 V' }, { troca: [['  if (qtd == MAX) tiraPrimeira();\n', '']], diz: 'fora do vetor' }],
      certo: ['O sensor mede sem parar, fala quando pode e se poupa quando precisa. Com 0,3 mA de média, ele atravessa o inverno.', 'The sensor measures nonstop, talks when it can and spares itself when it must. At a 0.3 mA average, it gets through the winter.'],
      dicas: [['Escreva `dorme(minutos)` primeiro e termine todo caminho nela.', 'Write `sleepFor(minutes)` first and end every path in it.'], ['`envia` pode voltar no meio, com `return`: o que não foi confirmado continua no vetor.', '`send` may return midway with `return`: whatever was not confirmed stays in the array.'], ['Ao tirar a primeira, empurre as outras uma posição para trás.', 'When removing the first one, shift the others back by one position.']] },
  ],
  fim: {
    limites: ['O relógio do sono profundo erra alguns por cento com a temperatura: para horário exato, ajuste pela rede ou use um relógio externo (RTC). E a célula se descarrega sozinha um pouco a cada mês.', 'The deep sleep clock drifts a few percent with temperature: for exact timing, sync over the network or use an external clock (RTC). And the cell self-discharges a little every month.'],
    trabalho: ['Quem projeta para bateria mede a corrente do ciclo inteiro com um analisador, e não só a do datasheet. Um pull-up esquecido pode custar meses de autonomia.', 'Battery designers measure the current of the whole cycle with an analyser rather than trusting the datasheet alone. One forgotten pull-up can cost months of autonomy.'],
    ponte: ['Você já tem todas as peças. A última missão é um projeto seu, do circuito ao firmware.', 'You now have every piece. The last mission is a project of your own, from circuit to firmware.'],
  },
};
function geada({ dur, bat, rede = {} }) { return { dur, rede, analog: { 34: sensor, 35: t => bat(t) / 2 } }; }
function pomar(r, sono, exato) {
  const q = semSono(r); if (q) return q; const m = rec(r, 'pomar/leitura').map(x => +x.carga), a = (r.log.leituras.get('a34') || []).map(([t, v]) => ({ t: t / 1000, v: Math.round(Math.floor(v * 4096) / 4096 * 3300) }));
  const s = sono && r.log.sonos.find(x => Math.abs(x.us / 6e7 / sono - 1) > .02); if (s) return [`Um dos sonos durou ${min1(s.us)} min; o combinado aqui é ${sono}.`, `One of the sleeps lasted ${min1(s.us, 1)} min; the agreement here is ${sono}.`];
  if (!m.length) return ['Nenhuma leitura chegou ao broker.', 'No reading reached the broker.']; if (rec(r, 'pomar/leitura').some(x => !x.qos)) return ['As leituras saíram com QoS 0: sem confirmação não dá para saber o que apagar.', 'Readings went out with QoS 0: without confirmation there is no way to know what to delete.'];
  const ate = r.broker.sessoes[0].t / 1000; let i = Math.max(0, a.filter(x => x.t <= ate).length - 24), ant = null; // o que não coube em 24 foi descartado
   for (const x of m) { if (i < a.length && Math.abs(x - a[i].v) <= 2) { ant = a[i].v; i++; } else if (!exato && ant != null && Math.abs(x - ant) <= 2) continue; else return [`Era a vez da leitura ${i + 1} (${a[i]?.v} mV) e chegou ${x}: algo se perdeu ou saiu de ordem.`, `It was the turn of reading ${i + 1} (${a[i]?.v} mV) and ${x} arrived: something was lost or came out of order.`]; }
  return i < a.length - 2 ? [`Foram ${a.length} leituras e ${i} chegaram.`, `There were ${a.length} readings and ${i} arrived.`] : null;
}
