// a08 · O eco que engana: ultrassom com temperatura, limite de espera, alarme sem travar e nível de caixa-d'água
import { fases, em, ruido, ligado } from '../../js/avesso/corretor.js';
const l1 = (x, en) => { const t = (Math.round(x * 10) / 10).toString(); return en ? t : t.replace('.', ','); };
const vs = t => 331.3 + .606 * t, eco = (cm, t = 20) => Math.round(cm / 100 * 2 / vs(t) * 1e6);
const sonar = (dist, temp = 20) => ({ t: 'sonar', trig: 9, eco: 10, dist, temp });
const disparos = r => r.log.trigs.map(t => t / 1000);
const rapido = r => { const d = disparos(r); let m = 1e9; for (let i = 1; i < d.length; i++) m = Math.min(m, d[i] - d[i - 1]); return m < 59 ? [`Dois disparos saíram com ${Math.round(m)} ms de intervalo. O eco do anterior ainda está no ar e o sensor mede errado: espere ao menos 60 ms.`, `Two triggers came ${Math.round(m)} ms apart. The previous echo is still in the air and the sensor measures wrong: wait at least 60 ms.`] : null; };
const topo = `const int TRIG = 9, ECO = 10;
`;
const medeFn = `// «devolve cm, ou -1 se não houve eco|returns cm, or -1 if there was no echo»
float mede() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECO, HIGH, 25000);
  if (us == 0) return -1;
  return us * 0.0343 / 2;
}
`;
const sinais = [[9, ['TRIG (9)', 'TRIG (9)']], ['d10', ['ECHO (10)', 'ECHO (10)']]];
const fig = { tipo: 'arduino', ligacoes: [{ pino: '9', peca: 'modulo', nome: 'TRIG' }, { pino: '10', peca: 'modulo', nome: 'ECHO' }] };
export default {
  id: 'a08', n: 8, mundo: 9, min: 45, peca: 'sonar',
  titulo: ['O eco que engana', 'The misleading echo'],
  resumo: ['Ultrassom com temperatura, eco que não volta e uma caixa-d’água medida com ondas na superfície.', 'Ultrasound with temperature, an echo that never returns and a water tank measured with ripples on the surface.'],
  caso: [
    ['O sítio mede a caixa-d’água com um HC-SR04 na tampa. Ao meio-dia ela "enche" **5 cm** sem chuva, e às vezes o nível salta para **113%**.', 'The farm measures its water tank with an HC-SR04 on the lid. At noon it "fills" **5 cm** with no rain, and sometimes the level jumps to **113%**.'],
    ['O sensor não está quebrado. Ele mede **tempo**; quem o transforma em distância, e decide o que fazer quando o eco não volta, é o seu programa.', 'The sensor is not broken. It measures **time**; turning it into distance, and deciding what to do when no echo returns, is up to your program.'],
  ],
  licao: [
    { h: ['A velocidade do som muda', 'The speed of sound changes'],
      p: [
        ['O som anda a cerca de **331,3 + 0,606 × T** metros por segundo, com T em °C. A 20 °C são 343,4; a 40 °C, 355,5. É uma diferença de 3,5%: numa medida de 150 cm, mais de 5 cm.', 'Sound travels at about **331.3 + 0.606 × T** metres per second, with T in °C. At 20 °C that is 343.4; at 40 °C, 355.5. A 3.5% difference: in a 150 cm measurement, over 5 cm.'],
        ['O pulso do ECHO dura o tempo de **ida e volta**. Distância = tempo × velocidade ÷ 2.', 'The ECHO pulse lasts for the **round trip**. Distance = time × speed ÷ 2.'],
      ],
      lado: { codigo: '5824 µs a 20 °C:\n343,4 m/s = 0,03434 cm/µs\n5824 × 0,03434 ÷ 2 = 100 cm\n\nos mesmos 5824 µs a 40 °C:\n5824 × 0,03555 ÷ 2 = 103,5 cm', codigoEn: '5824 µs at 20 °C:\n343.4 m/s = 0.03434 cm/µs\n5824 × 0.03434 ÷ 2 = 100 cm\n\nthe same 5824 µs at 40 °C:\n5824 × 0.03555 ÷ 2 = 103.5 cm' } },
    { h: ['Quando o eco não volta', 'When the echo never returns'],
      p: [
        ['Espuma, tecido, superfície inclinada ou objeto além de 4 m: nenhum eco. O HC-SR04 ainda segura o pino por uns **38 ms**; se o fio soltou, `pulseIn` espera **1 segundo** inteiro, e o programa para junto. Passe o terceiro valor: `pulseIn(ECO, HIGH, 25000)` desiste em 25 ms, o bastante para 4 m.', 'Foam, cloth, a slanted surface or an object beyond 4 m: no echo. The HC-SR04 still holds the pin for about **38 ms**; if the wire came loose, `pulseIn` waits a full **1 second**, and the program stops with it. Pass the third value: `pulseIn(ECHO, HIGH, 25000)` gives up in 25 ms, enough for 4 m.'],
        ['Nesse caso ele devolve **0**. Zero é "não sei", e tratá-lo como 0 cm faz o robô frear por nada.', 'In that case it returns **0**. Zero means "I do not know", and treating it as 0 cm makes the robot brake for nothing.'],
      ],
      lado: { tabela: [[['O que limita', 'What limits'], ['Valor', 'Value']], [['Pulso do gatilho', 'Trigger pulse'], '≥ 10 µs'], [['Alcance', 'Range'], '2 a 400 cm'], [['Intervalo entre disparos', 'Time between triggers'], '≥ 60 ms'], [['Alimentação', 'Supply'], ['5 V (ECHO também sai em 5 V)', '5 V (ECHO is also 5 V)']]] } },
    { h: ['Eco fantasma', 'Ghost echo'],
      p: [
        ['Disparar de novo cedo demais faz o sensor ouvir o eco **anterior** e medir uma distância menor que a real. A folha do módulo pede ao menos **60 ms** entre disparos.', 'Triggering again too soon makes the sensor hear the **previous** echo and report less than the real distance. The module sheet asks for at least **60 ms** between triggers.'],
        ['Com dois sensores, dispare um de cada vez, pela mesma razão.', 'With two sensors, trigger one at a time, for the same reason.'],
      ],
      lado: { fig: { tipo: 'sinal', ondas: [{ pontos: Array.from({ length: 40 }, (_, i) => i === 2 || i === 26 ? 1 : 0), rotulo: 'TRIG' }, { pontos: Array.from({ length: 40 }, (_, i) => (i > 4 && i < 14) || (i > 28 && i < 38) ? 1 : 0), rotulo: 'ECHO' }], legenda: '≥ 60 ms' } } },
  ],
  etapas: [
    { id: 'e1', tipo: 'sketch', placa: 'uno', titulo: ['Tempo em distância', 'Time into distance'],
      texto: [['Escreva `distancia(us, temp)`: recebe a duração do eco em **µs** e a temperatura em **°C** e devolve **cm**. Se `us` for 0, devolva **−1**.', 'Write `distancia(us, temp)`: it receives the echo duration in **µs** and the temperature in **°C** and returns **cm**. If `us` is 0, return **−1**.']],
      funcao: { nome: ['distancia', 'distancia'], n: 2 },
      inicio: `float distancia(unsigned long us, float temp) {
  return us * 0.0343;
}
`,
      solucao: `float distancia(unsigned long us, float temp) {
  if (us == 0) return -1;
  float v = 331.3 + 0.606 * temp;   // «m/s|m/s»
  return us * v / 10000.0 / 2;
}
`,
      outras: [`float distancia(unsigned long us, float temp) {
  if (!us) return -1.0;
  float segundos = us / 1000000.0;
  return segundos * (331.3 + 0.606 * temp) * 100 / 2;
}
`],
      provas: [
        { nome: ['Um metro a 20 °C', 'One metre at 20 °C'], confere: f => { const x = f(5824, 20); return Math.abs(x - 100) > .4 ? [`5824 µs a 20 °C são 100 cm, e saiu ${l1(x)}.${Math.abs(x - 200) < 2 ? ' O som foi e voltou: divida por 2.' : ''}`, `5824 µs at 20 °C is 100 cm, and ${l1(x, 1)} came out.${Math.abs(x - 200) < 2 ? ' The sound went and came back: divide by 2.' : ''}`] : null; } },
        { nome: ['Dia quente e madrugada fria', 'Hot day and cold night'], confere: (f, S) => { for (const t of [S.int(34, 42), S.int(-5, 5)]) { const c = S.int(80, 380), x = f(eco(c, t), t); if (Math.abs(x - c) > c * .004 + .1) return [`A ${t} °C o eco era de ${c} cm e saiu ${l1(x)}. A velocidade do som depende da temperatura.`, `At ${t} °C the echo was from ${c} cm and ${l1(x, 1)} came out. The speed of sound depends on the temperature.`]; } return null; } },
        { nome: ['Sem eco', 'No echo'], confere: f => f(0, 25) !== -1 ? [`Com 0 µs a função devolveu ${l1(f(0, 25))}. Zero quer dizer "não houve eco": devolva -1.`, `With 0 µs the function returned ${l1(f(0, 25), 1)}. Zero means "there was no echo": return -1.`] : null },
      ],
      tipicos: [{ troca: [[' / 2;', ';']], diz: 'foi e voltou' }, { troca: [['331.3 + 0.606 * temp', '343.4']], diz: 'depende da temperatura' }, { troca: [['  if (us == 0) return -1;\n', '']], diz: 'não houve eco' }],
      certo: ['Uma função pequena, testável, sem pino nenhum. Separar a conta da medição deixa os dois lados fáceis de conferir.', 'A small, testable function with no pins. Separating the calculation from the measurement makes both easy to check.'],
      dicas: [['1 m/s é 0,0001 cm por µs.', '1 m/s is 0.0001 cm per µs.'], ['v = 331,3 + 0,606 × temp; distância = us × v ÷ 10 000 ÷ 2.', 'v = 331.3 + 0.606 × temp; distance = us × v ÷ 10,000 ÷ 2.']] },
    { id: 'e2', tipo: 'numeros', titulo: ['Orçamento de tempo', 'Time budget'],
      texto: [['O carrinho anda a **40 cm/s** e mede com o HC-SR04, a 20 °C (0,0343 cm/µs).', 'The cart moves at **40 cm/s** and measures with the HC-SR04 at 20 °C (0.0343 cm/µs).']],
      campos: [
        { rotulo: ['Eco de um objeto a 4 m', 'Echo from an object at 4 m'], un: 'ms', r: 23.3, tol: .2, erros: [[11.66, ['Faltou a volta: o som percorre 8 m.', 'The return trip is missing: the sound covers 8 m.']], [23323, ['Isso está em µs; o campo pede ms.', 'That is in µs; the field asks for ms.']]] },
        { rotulo: ['Medidas por segundo, no máximo', 'Measurements per second, at most'], un: '', r: 16.7, tol: .8, erros: [[42.9, ['Você dividiu pelo tempo do eco. O limite é o intervalo de 60 ms entre disparos.', 'You divided by the echo time. The limit is the 60 ms interval between triggers.']]] },
        { rotulo: ['Quanto o carrinho anda entre duas medidas', 'How far the cart moves between two measurements'], un: 'cm', r: 2.4, tol: .05 },
        { rotulo: ['E se o programa esperar 1 s por um sensor que não responde', 'And if the program waits 1 s for a sensor that does not answer'], un: 'cm', r: 40, tol: .5 },
      ],
      certo: ['Quarenta centímetros às cegas. O limite de espera do pulseIn vale mais que qualquer sensor melhor.', 'Forty centimetres blind. The pulseIn timeout is worth more than any better sensor.'],
      dicas: [['800 cm ÷ 0,0343 cm/µs dá o tempo em µs.', '800 cm ÷ 0.0343 cm/µs gives the time in µs.'], ['1000 ms ÷ 60 ms.', '1000 ms ÷ 60 ms.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', titulo: ['Medir sem travar', 'Measure without stalling'],
      texto: [['Meça a cada **100 ms** (a 20 °C, 0,0343 cm/µs) e imprima `d=123` em cm inteiros, ou `d=--` quando não houver eco. O loop não pode parar por mais de **30 ms**.', 'Measure every **100 ms** (at 20 °C, 0.0343 cm/µs) and print `d=123` in whole cm, or `d=--` when there is no echo. The loop must not stop for more than **30 ms**.'], ['O rascunho mede sem parar e congela quando o objeto some.', 'The draft measures nonstop and freezes when the object disappears.']],
      sinais, fig,
      inicio: `${topo}
void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECO, INPUT);
}

void loop() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(2);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECO, HIGH);
  int cm = us * 0.0343 / 2;
  Serial.print("d=");
  Serial.println(cm);
}
`,
      solucao: `${topo}unsigned long ultima = 0;

${medeFn}
void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECO, INPUT);
}

void loop() {
  if (millis() - ultima >= 100) {
    ultima += 100;
    float d = mede();
    Serial.print("d=");
    if (d < 0) Serial.println("--");
    else Serial.println((int)(d + 0.5));
  }
}
`,
      provas: [
        { nome: ['Objeto parado e objeto andando', 'Still and moving object'], cfg: S => { const a = S.int(40, 90), b = S.int(120, 300); return { dur: 3000, dist: t => t < 1500 ? a : a + (b - a) * (t - 1500) / 1500, pecas: [sonar(t => t < 1500 ? a : a + (b - a) * (t - 1500) / 1500)] }; }, confere: r => dcm(r) || rapido(r) },
        { nome: ['O objeto some', 'The object disappears'], cfg: S => { const a = S.int(50, 200), f = t => t > 1000 && t < 3000 ? null : a; return { dur: 4000, dist: f, pecas: [sonar(f)] }; }, confere: r => (r.maiorVolta > 30 ? [`Sem eco, o loop congelou por ${Math.round(r.maiorVolta)} ms. Dê um limite ao pulseIn.`, `With no echo, the loop froze for ${Math.round(r.maiorVolta)} ms. Give pulseIn a limit.`] : null) || dcm(r) },
        { nome: ['Alcance máximo', 'Maximum range'], cfg: () => ({ dur: 1200, dist: () => 395, pecas: [sonar(() => 395)] }), confere: r => dcm(r) || rapido(r) },
      ],
      tipicos: [{ troca: [['delayMicroseconds(10)', 'delayMicroseconds(2)']], diz: '10 µs' }, { troca: [['ECO, HIGH, 25000', 'ECO, HIGH']], diz: 'congelou' }, { troca: [['ECO, HIGH, 25000', 'ECO, HIGH, 12000']], diz: 'sem eco' }, { troca: [['millis() - ultima >= 100', 'millis() - ultima >= 30'], ['ultima += 100', 'ultima += 30']], diz: '60 ms' }],
      certo: ['O programa mede no ritmo certo, admite quando não sabe e segue vivo.', 'The program measures at the right pace, admits when it does not know and stays alive.'],
      dicas: [['`pulseIn(ECO, HIGH, 25000)` devolve 0 se nada chegou em 25 ms.', '`pulseIn(ECHO, HIGH, 25000)` returns 0 if nothing arrived within 25 ms.'], ['Dispare só quando `millis() - ultima >= 100`. O gatilho precisa de 10 µs em nível alto.', 'Trigger only when `millis() - last >= 100`. The trigger needs 10 µs at a high level.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', titulo: ['O sensor de ré', 'The parking sensor'],
      texto: [['O apito está no pino **8**. Acima de **100 cm**: silêncio. De **100 a 30 cm**: apita **100 ms** a cada **400 ms**. Abaixo de **30 cm**: contínuo.', 'The buzzer is on pin **8**. Above **100 cm**: silence. From **100 to 30 cm**: beeps **100 ms** every **400 ms**. Below **30 cm**: continuous.'], ['Um eco perdido no meio não pode calar o alarme: só depois de **5 falhas seguidas** considere que não há obstáculo. A medição e o apito correm juntos, sem `delay`.', 'One lost echo in the middle must not silence the alarm: only after **5 misses in a row** assume there is no obstacle. Measuring and beeping run together, without `delay`.']],
      sinais: [...sinais, [8, ['apito (8)', 'buzzer (8)']]], fig: { tipo: 'arduino', ligacoes: [...fig.ligacoes, { pino: '8', peca: 'buzzer' }] },
      inicio: `${topo}const int APITO = 8;

${medeFn}
void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECO, INPUT);
  pinMode(APITO, OUTPUT);
}

void loop() {
}
`,
      solucao: `${topo}const int APITO = 8;
float dist = 999;
int falhas = 0;
unsigned long ultima = 0;

${medeFn}
void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECO, INPUT);
  pinMode(APITO, OUTPUT);
}

void loop() {
  unsigned long agora = millis();
  if (agora - ultima >= 70) {
    ultima = agora;
    float d = mede();
    if (d >= 0) { dist = d; falhas = 0; }
    else if (++falhas >= 5) dist = 999;
  }
  if (dist < 30) digitalWrite(APITO, HIGH);
  else if (dist <= 100) digitalWrite(APITO, agora % 400 < 100);
  else digitalWrite(APITO, LOW);
}
`,
      provas: [
        { nome: ['Longe, no meio e perto', 'Far, midway and near'], cfg: S => { const f = t => t < 2000 ? 180 : t < 6000 ? S0(S) : 15; return { dur: 8000, pecas: [sonar(f)] }; }, confere: r => apito(r, 300, 2000, 0) || apito(r, 2400, 6000, 1) || apito(r, 6400, 8000, 2) || rapido(r) },
        { nome: ['Ecos perdidos na aproximação', 'Echoes lost on approach'], cfg: () => { let k = 0; return { dur: 5000, pecas: [sonar(() => ++k % 4 === 0 ? null : 20)] }; }, confere: r => { const s = ligado(r, 8, 600, 4900) / 4300; return s < .97 ? [`Com o obstáculo a 20 cm e um eco perdido a cada quatro, o apito calou ${Math.round((1 - s) * 100)}% do tempo.`, `With the obstacle at 20 cm and one echo in four lost, the buzzer went silent ${Math.round((1 - s) * 100)}% of the time.`] : null; } },
        { nome: ['O caminho ficou livre', 'The way is clear'], cfg: () => ({ dur: 5000, pecas: [sonar(t => t < 2000 ? 20 : null)] }), confere: r => em(r, 8, 1900) ? ligado(r, 8, 2900, 4900) > 5 ? ['O obstáculo sumiu e o apito continuou. Depois de 5 falhas seguidas, considere livre.', 'The obstacle disappeared and the buzzer went on. After 5 misses in a row, assume it is clear.'] : r.maiorVolta > 35 ? [`O loop parou ${Math.round(r.maiorVolta)} ms.`, `The loop stopped for ${Math.round(r.maiorVolta)} ms.`] : null : ['A 20 cm o apito devia estar contínuo.', 'At 20 cm the buzzer should be continuous.'] },
      ],
      tipicos: [{ troca: [['    if (d >= 0) { dist = d; falhas = 0; }\n    else if (++falhas >= 5) dist = 999;', '    dist = d < 0 ? 999 : d;']], diz: 'calou' }, { troca: [['    if (d >= 0) { dist = d; falhas = 0; }\n    else if (++falhas >= 5) dist = 999;', '    if (d >= 0) dist = d;']], diz: 'continuou' }, { troca: [['    if (d >= 0) { dist = d; falhas = 0; }\n    else if (++falhas >= 5) dist = 999;', '    dist = d;']], diz: 'apito' }],
      certo: ['Para um alarme, a dúvida puxa para o lado seguro: melhor apitar um pouco a mais do que calar com o muro a 20 cm.', 'For an alarm, doubt leans to the safe side: better to beep a little longer than to go silent with the wall 20 cm away.'],
      dicas: [['Guarde a última distância boa numa variável global. A medição a atualiza; o apito só a consulta.', 'Keep the last good distance in a global. Measuring updates it; the buzzer only reads it.'], ['`agora % 400 < 100` é verdadeiro nos primeiros 100 ms de cada 400.', '`now % 400 < 100` is true for the first 100 ms of every 400.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['A caixa-d’água', 'The water tank'],
      texto: [['O sensor fica na tampa, **20 cm** acima da água com a caixa **cheia** e **170 cm** acima dela **vazia**. O LM35 no **A0** dá a temperatura do ar: **10 mV por °C**.', 'The sensor sits on the lid, **20 cm** above the water when the tank is **full** and **170 cm** above it when **empty**. The LM35 on **A0** gives the air temperature: **10 mV per °C**.'], ['A cada **2 s**, imprima `«nivel|level»=73%`, inteiro de 0 a 100, com erro de até **2 pontos** em qualquer temperatura de 5 a 45 °C. Ondas e respingos estragam uma medida em cada seis.', 'Every **2 s**, print `«nivel|level»=73%`, a whole number from 0 to 100, within **2 points** at any temperature from 5 to 45 °C. Waves and splashes spoil one measurement in six.'], ['Se o sensor não responder, imprima `«nivel|level»=?`. Espere ao menos 60 ms entre disparos.', 'If the sensor does not respond, print `«nivel|level»=?`. Wait at least 60 ms between triggers.']],
      sinais, fig: { tipo: 'arduino', ligacoes: [...fig.ligacoes, { pino: 'A0', peca: 'modulo', nome: 'LM35' }] },
      inicio: `${topo}
void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECO, INPUT);
}

void loop() {
}
`,
      solucao: `${topo}unsigned long ultima = 0;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECO, INPUT);
}

unsigned long eco() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECO, HIGH, 25000);
}

void loop() {
  if (millis() - ultima < 2000) return;
  ultima += 2000;

  unsigned long v[5];
  int n = 0;
  for (int i = 0; i < 5; i++) {
    unsigned long us = eco();
    if (us > 0) {
      int j = n;                       // «insere já em ordem|inserts already in order»
      while (j > 0 && v[j - 1] > us) { v[j] = v[j - 1]; j--; }
      v[j] = us;
      n++;
    }
    delay(70);
  }
  Serial.print("«nivel|level»=");
  if (n < 3) { Serial.println("?"); return; }

  float temp = analogRead(A0) * 500.0 / 1024;
  float cm = v[n / 2] * (331.3 + 0.606 * temp) / 20000.0;
  int p = round((170 - cm) * 100 / 150);
  Serial.print(constrain(p, 0, 100));
  Serial.println("%");
}
`,
      provas: [
        { nome: ['Níveis variados', 'Various levels'], cfg: S => tanque(S, S.int(15, 85), 22), confere: nivel },
        { nome: ['Meio-dia de verão', 'Summer noon'], cfg: S => tanque(S, S.int(5, 25), S.int(40, 45)), confere: nivel },
        { nome: ['Madrugada de inverno', 'Winter night'], cfg: S => tanque(S, S.int(10, 40), S.int(5, 8)), confere: nivel },
        { nome: ['Ondas e respingos', 'Waves and splashes'], cfg: S => tanque(S, S.int(40, 80), 25, { suja: true }), confere: nivel },
        { nome: ['Cheia até a borda', 'Full to the brim'], cfg: S => tanque(S, 102, 25), confere: nivel },
        { nome: ['Sensor desligado', 'Sensor unplugged'], cfg: S => tanque(S, 50, 25, { mudo: true }), confere: r => { const l = r.linhas.map(x => x.txt.trim()); return !l.length ? ['Nenhuma linha saiu.', 'No line came out.'] : l.some(x => !/^(nivel|level)=\?$/.test(x)) ? [`Sem eco nenhum, saiu "${l.find(x => !/=\?$/.test(x)) || l[0]}". Admita que não sabe: nivel=?`, `With no echo at all, "${l.find(x => !/=\?$/.test(x)) || l[0]}" came out. Admit you do not know: level=?`] : null; } },
      ],
      tipicos: [{ troca: [['(331.3 + 0.606 * temp)', '343.4']], diz: 'temperatura' }, { troca: [['v[n / 2] *', 'v[0] *']], diz: 'saiu' }, { troca: [['constrain(p, 0, 100)', 'p']], diz: 'entre 0 e 100' }, { troca: [['    delay(70);\n', '']], diz: '60 ms' }, { troca: [['  if (n < 3) { Serial.println("?"); return; }\n', '']], diz: 'antes de receber' }],
      certo: ['O mesmo sensor de poucos reais agora mede a caixa com 2 pontos de erro, no verão e no inverno, e avisa quando não consegue.', 'The same cheap sensor now measures the tank within 2 points, summer and winter, and tells you when it cannot.'],
      dicas: [['Tire 5 medidas com 60 ms ou mais entre elas, descarte os zeros e fique com a do meio.', 'Take 5 measurements at least 60 ms apart, discard the zeros and keep the middle one.'], ['Nível = (170 − cm) × 100 ÷ 150. Limite a 0 a 100 com `constrain`.', 'Level = (170 − cm) × 100 ÷ 150. Clamp to 0 to 100 with `constrain`.'], ['Temperatura = leitura × 500 ÷ 1024, porque 5 V equivalem a 500 °C no LM35.', 'Temperature = reading × 500 ÷ 1024, because 5 V corresponds to 500 °C on the LM35.']] },
  ],
  fim: {
    limites: ['O HC-SR04 comum não é à prova d’água e não gosta de vapor: numa caixa de verdade, use a versão selada (JSN-SR04T), que tem zona cega maior, de uns 20 cm. E a caixa não pode passar da altura em que o sensor fica.', 'The common HC-SR04 is not waterproof and dislikes vapour: in a real tank, use the sealed version (JSN-SR04T), which has a larger blind zone of about 20 cm. And the water must never reach the sensor.'],
    trabalho: ['Medidores industriais de nível fazem exatamente isto, e ainda guardam o "mapa de ecos" da caixa vazia para ignorar uma viga ou escada lá dentro.', 'Industrial level meters do exactly this, and also store the "echo map" of the empty tank to ignore a beam or ladder inside.'],
    ponte: ['O próximo sensor não devolve um tempo: ele conversa por dois fios e responde em bits.', 'The next sensor does not return a time: it talks over two wires and answers in bits.'],
  },
};
function S0(S) { return S.d0 ??= S.int(45, 90); }
function dcm(r) {
  const l = r.linhas.map(x => ({ t: x.t / 1000, s: x.txt.trim() })); if (l.length < r.t / 140) return [`Saíram ${l.length} linhas em ${r.t / 1000} s; a cada 100 ms seriam perto de ${Math.round(r.t / 100)}.`, `${l.length} lines came out in ${r.t / 1000} s; every 100 ms would give about ${Math.round(r.t / 100)}.`];
  for (const x of l) {
    const d = r.cfg.dist(x.t - 25), e = r.cfg.dist(x.t), m = x.s.match(/^d=(--|-?\d+)$/); if (!m) return [`A linha "${x.s}" não está no formato \`d=123\` ou \`d=--\`.`, `The line "${x.s}" is not in the form \`d=123\` or \`d=--\`.`];
    if ((d == null) !== (e == null)) continue;
    if (d == null) { if (m[1] !== '--') return [`Não havia objeto e saiu "${x.s}". O valor 0 do pulseIn quer dizer sem eco.`, `There was no object and "${x.s}" came out. A 0 from pulseIn means no echo.`]; continue; }
    if (m[1] === '--') return [`Havia um objeto a ${Math.round(d)} cm e o programa disse sem eco. 4 m pedem 23,3 ms de espera.`, `There was an object at ${Math.round(d)} cm and the program said no echo. 4 m needs a 23.3 ms wait.`];
    if (Math.abs(+m[1] - d) > 5) return rapido(r) || [`O objeto estava a ${Math.round(d)} cm e saiu "${x.s}".`, `The object was at ${Math.round(d)} cm and "${x.s}" came out.`];
  }
  return null;
}
function apito(r, a, b, modo) {
  const s = ligado(r, 8, a, b) / (b - a), on = fases(r, [8]).filter(x => x.v === '1' && x.a > a && x.b < b);
  if (modo === 0) return s > .01 ? ['Sem nada por perto (180 cm), o apito tocou.', 'With nothing nearby (180 cm), the buzzer sounded.'] : null;
  if (modo === 2) return s < .97 ? [`A 15 cm o apito devia ser contínuo e ficou ligado ${Math.round(s * 100)}% do tempo.`, `At 15 cm the buzzer should be continuous and was on ${Math.round(s * 100)}% of the time.`] : null;
  if (!on.length) return ['Entre 30 e 100 cm o apito devia tocar em toques curtos.', 'Between 30 and 100 cm the buzzer should give short beeps.'];
  const m = on.find(x => Math.abs(x.b - x.a - 100) > 32), n = (b - a) / 400; if (m) return [`Um toque do apito durou ${Math.round(m.b - m.a)} ms; o pedido é 100. Algo segura o loop enquanto ele toca?`, `One buzzer beep lasted ${Math.round(m.b - m.a)} ms; 100 was requested. Is something holding the loop while it sounds?`];
  return Math.abs(on.length - n) > 1.6 ? [`Em ${((b - a) / 1000).toFixed(1)} s saíram ${on.length} toques do apito; a cada 400 ms seriam ${Math.round(n)}.`, `In ${((b - a) / 1000).toFixed(1)} s there were ${on.length} beeps; every 400 ms would give ${Math.round(n)}.`] : null;
}
function tanque(S, pct, temp, { suja, mudo } = {}) {
  const cm = 170 - 1.5 * pct, n = ruido(S.int(1, 99)); let k = S.int(0, 5);
  return { dur: 9000, volta: 500, pct: Math.max(0, Math.min(100, pct)), temp, analog: { A0: (temp + .2) / 100 }, pecas: [sonar(t => { k++; if (mudo) return null; if (suja && k % 6 === 0) return k % 12 ? null : cm - 25; return cm + (suja ? n(t) * .6 : 0); }, temp)] };
}
function nivel(r) {
  const l = r.linhas.map(x => x.txt.trim()); const q = rapido(r); if (q) return q;
  if (l.length < 3 || l.length > 5) return [`Em 9 s saíram ${l.length} linhas; a cada 2 s seriam 4.`, `In 9 s ${l.length} lines came out; every 2 s would give 4.`];
  for (const x of l) { const m = x.match(/^(?:nivel|level)=(\?|-?\d+%)$/); if (!m) return [`A linha "${x}" não está no formato \`nivel=73%\`.`, `The line "${x}" is not in the form \`level=73%\`.`]; if (m[1] === '?') return [`O sensor respondia e saiu "${x}".`, `The sensor was responding and "${x}" came out.`]; const v = parseInt(m[1], 10); if (v < 0 || v > 100) return [`Saiu "${x}". O nível fica entre 0 e 100: use constrain.`, `"${x}" came out. The level stays between 0 and 100: use constrain.`]; if (Math.abs(v - r.cfg.pct) > 2) return [`A caixa estava em ${r.cfg.pct}% e saiu "${x}".${r.cfg.temp !== 22 && r.cfg.temp !== 25 ? ` O ar estava a ${r.cfg.temp} °C: a temperatura entrou na conta?` : ''}`, `The tank was at ${r.cfg.pct}% and "${x}" came out.${r.cfg.temp !== 22 && r.cfg.temp !== 25 ? ` The air was at ${r.cfg.temp} °C: did the temperature enter the calculation?` : ''}`]; }
  return null;
}
