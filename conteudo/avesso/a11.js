// a11 · A mão firme: controle P, PI com limite da soma, diagnóstico pelo gráfico e uma chocadeira que aceita ordens
import { em, ligado } from '../../js/avesso/corretor.js';
const l1 = (x, en) => { const t = x.toFixed(1); return en ? t : t.replace('.', ','); };
// Forno: 1ª ordem, 60 s, +60 °C com potência total; sensor LM35 atrasado 5 s no A0
export const forno = ({ amb = 20, ini, solto = () => false, dur = 600 }) => {
  const am = typeof amb === 'function' ? amb : () => amb; let T = ini ?? am(0), s = T, t0 = 0, u = 0; const hist = [];
  const anda = t => { let dt = (t - t0) / 1000; t0 = t; while (dt > 1e-6) { const h = Math.min(dt, .1); T += h * (am(t) + 60 * u - T) / 60; s += h * (T - s) / 5; dt -= h; } if (!hist.length || t - hist.at(-1)[0] >= 500) hist.push([t, T, u]); };
  return { dur: dur * 1000, volta: 20000, hist, amb: am, analog: { A0: t => { anda(t); return solto(t / 1000) ? 4.99 : Math.max(0, s + .25) / 100; } }, aoMudar: (p, v, t) => { if (p === 5) { anda(t); u = v / 255; } } };
};
const T = (r, s) => r.cfg.hist.reduce((a, h) => h[0] <= s * 1000 ? h[1] : a, r.cfg.hist[0]?.[1] ?? 20);
const faixa = (r, a, b) => { const h = r.cfg.hist.filter(x => x[0] >= a * 1000 && x[0] <= b * 1000).map(x => x[1]); return [Math.min(...h), Math.max(...h)]; };
const semDelay = r => r.maiorVolta > 1500 ? ['O loop ficou parado por mais de 1,5 s: o controle perdeu o ritmo.', 'The loop stood still for over 1.5 s: the control lost its rhythm.'] : null;
const usou = r => (r.pinos.get(5) || []).some(([, v]) => v > 0) ? null : ['A resistência (pino 5) nunca ligou.', 'The heater (pin 5) never turned on.'];
const sinais = [[5, ['resistência (5)', 'heater (5)']], ['a14', ['LM35 (A0)', 'LM35 (A0)']]];
const fig = { tipo: 'arduino', ligacoes: [{ pino: '5', peca: 'modulo', nome: 'MOSFET' }, { pino: 'A0', peca: 'modulo', nome: 'LM35' }] };
const topo = `const int AQUECE = 5;     // «PWM no MOSFET da resistência|PWM on the heater MOSFET»

float leTemp() {
  return analogRead(A0) * 500.0 / 1024;
}
`;
const chega = (r, alvo, ate, desde = 0, teto = 2.5) => {
  const u = usou(r); if (u) return u; const fim = r.t / 1000 - .5, [, mx] = faixa(r, desde, fim), sobe = alvo > T(r, desde);
  if (sobe && mx > alvo + teto) return [`A temperatura passou do alvo e chegou a ${l1(mx)} °C. ${mx > alvo + 5 ? 'A soma do erro cresceu enquanto a saída já estava no máximo.' : 'Ganho integral alto demais.'}`, `The temperature overshot and reached ${l1(mx, 1)} °C. ${mx > alvo + 5 ? 'The error sum grew while the output was already at maximum.' : 'Integral gain too high.'}`];
  const [a, b] = faixa(r, ate, fim); return a < alvo - 1.2 || b > alvo + 1.2 ? [`Depois de ${ate} s a temperatura devia ficar perto de ${alvo} °C e andou entre ${l1(a)} e ${l1(b)}.`, `After ${ate} s the temperature should stay near ${alvo} °C and it ranged from ${l1(a, 1)} to ${l1(b, 1)}.`] : null;
};
const onda = f => Array.from({ length: 60 }, (_, i) => Math.max(0, Math.min(1, f(i / 6))));
export default {
  id: 'a11', n: 11, mundo: 14, min: 50, peca: 'termo',
  titulo: ['A mão firme', 'A steady hand'],
  resumo: ['Controle proporcional e integral de temperatura, com saída limitada, sensor que falha e mudança de alvo.', 'Proportional and integral temperature control, with a limited output, a failing sensor and a changing target.'],
  caso: [
    ['A chocadeira do projeto liga a resistência abaixo de 37,5 °C e desliga acima. O ovo, coitado, passa o dia entre **35 e 40 °C**, porque o calor continua chegando depois que a resistência apaga.', 'The project incubator turns the heater on below 37.5 °C and off above it. The poor egg spends the day between **35 and 40 °C**, because heat keeps arriving after the heater goes off.'],
    ['Ligar "um pouco" resolve. A questão é **quanto**, e quem decide é uma conta feita uma vez por segundo.', 'Turning it on "a little" solves it. The question is **how much**, and a calculation done once per second decides that.'],
  ],
  licao: [
    { h: ['Proporcional: quanto mais longe, mais força', 'Proportional: the farther, the harder'],
      p: [
        ['**erro = alvo − medida**. O controle P usa **potência = Kp × erro**, entre 0 e 1. Longe do alvo, força total; perto, só um empurrão.', '**error = target − measurement**. P control uses **power = Kp × error**, between 0 and 1. Far from the target, full power; close, just a nudge.'],
        ['O defeito dele: para manter o forno quente é preciso **alguma** potência, e ela só existe se houver erro. A temperatura estaciona **abaixo** do alvo, para sempre.', 'Its flaw: keeping the oven hot takes **some** power, which only exists if there is an error. The temperature parks **below** the target, forever.'],
      ],
      lado: { codigo: 'Forno: +60 °C com potência total, ar a 20 °C\nAlvo 50 °C, Kp = 0,1 por °C\n\nParado: 20 + 60 × (0,1 × erro) = 50 − erro\n        7 × erro = 30\n        erro = 4,3 °C  → fica em 45,7 °C', codigoEn: 'Oven: +60 °C at full power, air at 20 °C\nTarget 50 °C, Kp = 0.1 per °C\n\nSettled: 20 + 60 × (0.1 × error) = 50 − error\n         7 × error = 30\n         error = 4.3 °C  → stays at 45.7 °C' } },
    { h: ['Integral: a memória do erro', 'Integral: the memory of the error'],
      p: [
        ['A parte **I** soma o erro ao longo do tempo: `soma += Ki * erro * dt`. Enquanto sobrar erro, a soma cresce e a potência sobe; quando o erro zera, ela segura a potência exata.', 'The **I** part adds up the error over time: `sum += Ki * error * dt`. While any error remains, the sum grows and power rises; when the error reaches zero, it holds exactly the needed power.'],
        ['Use o **dt real**, em segundos. Se o loop atrasar, a conta continua certa.', 'Use the **real dt**, in seconds. If the loop runs late, the calculation stays right.'],
      ],
      lado: { fig: { tipo: 'sinal', ondas: [{ pontos: onda(t => .75 * (1 - Math.exp(-t))), rotulo: 'P' }, { pontos: onda(t => .9 * (1 - Math.exp(-t * .9)) + .04 * Math.exp(-t * .4) * Math.sin(t * 1.4)), rotulo: 'PI' }], legenda: '°C' } } },
    { h: ['Quando a soma dispara', 'When the sum runs away'],
      p: [
        ['No aquecimento, a saída já está em 100% e não há mais o que dar. O erro, porém, continua grande e a soma cresce por minutos. Ao chegar no alvo, ela está enorme e a temperatura **passa muito** do ponto. Chama-se **windup**.', 'While heating up, the output is already at 100% and has nothing more to give. The error, though, stays large and the sum keeps growing for minutes. On reaching the target it is huge, and the temperature **overshoots badly**. This is called **windup**.'],
        ['Remédio: **só some quando a saída não está no limite** (ou quando o erro ajuda a sair dele). E um sensor que falha pede potência zero, não 100%.', 'Remedy: **only accumulate when the output is not at its limit** (or when the error helps it leave). And a failed sensor calls for zero power, never 100%.'],
      ],
      lado: { codigo: 'float u = Kp * erro + soma;\nbool sobra = u > 1 && erro > 0;\nbool falta = u < 0 && erro < 0;\nif (!sobra && !falta) soma += Ki * erro * dt;\nu = constrain(Kp * erro + soma, 0, 1);', codigoEn: 'float u = Kp * error + sum;\nbool over  = u > 1 && error > 0;\nbool under = u < 0 && error < 0;\nif (!over && !under) sum += Ki * error * dt;\nu = constrain(Kp * error + sum, 0, 1);' } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['Onde ele vai parar', 'Where it will settle'],
      texto: [['Forno que sobe **60 °C** com potência total, ar a **25 °C**, alvo **55 °C**, controle P com **Kp = 0,05 por °C**.', 'An oven that rises **60 °C** at full power, air at **25 °C**, target **55 °C**, P control with **Kp = 0.05 per °C**.']],
      campos: [
        { rotulo: ['Potência para manter 55 °C', 'Power to hold 55 °C'], un: '%', r: 50, tol: .5, erros: [[91.7, ['Conte só a diferença para o ar: 30 °C de 60.', 'Count only the difference to the air: 30 °C of 60.']], [.5, ['O campo pede porcentagem.', 'The field asks for a percentage.']]] },
        { rotulo: ['Isso em analogWrite (0 a 255)', 'That in analogWrite (0 to 255)'], un: '', r: 127.5, tol: 1 },
        { rotulo: ['Erro que sobra com Kp = 0,05', 'Remaining error with Kp = 0.05'], un: '°C', r: 7.5, tol: .15, erros: [[10, ['Com 10 °C de erro a potência seria 50%, mas isso manteria 55 °C, e ali o erro seria zero. As duas contas precisam valer juntas.', 'With a 10 °C error the power would be 50%, but that would hold 55 °C, where the error would be zero. Both equations must hold together.']]] },
        { rotulo: ['Abaixo de que temperatura a saída fica em 100%', 'Below which temperature the output stays at 100%'], un: '°C', r: 35, tol: .5, erros: [[20, ['Esse é o erro que satura (1 ÷ 0,05). Subtraia do alvo.', 'That is the saturating error (1 ÷ 0.05). Subtract it from the target.']]] },
      ],
      certo: ['Aumentar Kp diminui o erro que sobra e aumenta o balanço. Ele nunca zera: para isso serve a integral.', 'Raising Kp shrinks the remaining error and increases the swing. It never reaches zero: that is the integral\'s job.'],
      dicas: [['No equilíbrio: 25 + 60 × (0,05 × erro) = 55 − erro.', 'At balance: 25 + 60 × (0.05 × error) = 55 − error.'], ['4 × erro = 30.', '4 × error = 30.']] },
    { id: 'e2', tipo: 'sketch', placa: 'uno', titulo: ['Potência na medida', 'Just enough power'],
      texto: [['Troque o liga e desliga por controle **proporcional**: alvo **50 °C**, **Kp = 0,1 por °C**, uma conta por segundo, saída no pino **5** com `analogWrite` de 0 a 255.', 'Replace on-off with **proportional** control: target **50 °C**, **Kp = 0.1 per °C**, one calculation per second, output on pin **5** with `analogWrite` from 0 to 255.'], ['A temperatura deve estacionar perto de 45,7 °C, como na lição, e sem balançar.', 'The temperature should settle near 45.7 °C, as in the lesson, without swinging.']],
      sinais, fig,
      inicio: `${topo}
void setup() {
  pinMode(AQUECE, OUTPUT);
}

void loop() {
  if (leTemp() < 50) analogWrite(AQUECE, 255);
  else analogWrite(AQUECE, 0);
  delay(1000);
}
`,
      solucao: `${topo}
void setup() {
  pinMode(AQUECE, OUTPUT);
}

void loop() {
  float erro = 50 - leTemp();
  float u = constrain(0.1 * erro, 0.0, 1.0);
  analogWrite(AQUECE, (int)(u * 255));
  delay(1000);
}
`,
      provas: [
        { nome: ['Estaciona onde a conta diz', 'Settles where the calculation says'], cfg: () => forno({ dur: 500 }), confere: r => { const u = usou(r); if (u) return u; const [a, b] = faixa(r, 380, 499); return b - a > 1.5 ? [`A temperatura ainda balança entre ${l1(a)} e ${l1(b)} °C.`, `The temperature still swings between ${l1(a, 1)} and ${l1(b, 1)} °C.`] : Math.abs((a + b) / 2 - 45.7) > 1 ? [`Com Kp = 0,1 ela pararia perto de 45,7 °C e parou em ${l1((a + b) / 2)}. Confira o ganho e a escala de 0 a 255.`, `With Kp = 0.1 it would settle near 45.7 °C and it settled at ${l1((a + b) / 2, 1)}. Check the gain and the 0 to 255 scale.`] : null; } },
        { nome: ['Começando quente', 'Starting hot'], cfg: () => forno({ ini: 70, dur: 400 }), confere: r => em(r, 5, 1500) > 0 ? ['A 70 °C a resistência devia estar desligada. Erro negativo pede potência zero.', 'At 70 °C the heater should be off. A negative error calls for zero power.'] : null },
      ],
      tipicos: [{ troca: [['constrain(0.1 * erro, 0.0, 1.0)', '0.1 * erro']], diz: 'faixa é 0 a 255' }, { troca: [['50 - leTemp()', 'leTemp() - 50']], diz: 'nunca ligou' }, { troca: [['(int)(u * 255)', '(int)(u * 100)']], diz: '0 a 255' }],
      certo: ['O balanço sumiu. Sobraram 4 graus de diferença, e eles não vão embora com proporcional puro.', 'The swing is gone. A 4-degree gap remains, and pure proportional will not remove it.'],
      dicas: [['Potência de 0 a 1 = Kp × erro, limitada com `constrain`. Depois multiplique por 255.', 'Power from 0 to 1 = Kp × error, clamped with `constrain`. Then multiply by 255.'], ['Sem o limite, erro de 30 dá 765 no analogWrite, que dá a volta.', 'Without the clamp, an error of 30 gives 765 in analogWrite, which wraps.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', titulo: ['Zerar o erro sem passar do ponto', 'Zero error without overshoot'],
      texto: [['Acrescente a integral. A partir de 20 °C, a temperatura deve ficar a **±1,2 °C de 50 °C** depois de **250 s**, sem nunca passar de **52,5 °C**.', 'Add the integral. Starting at 20 °C, the temperature must stay within **±1.2 °C of 50 °C** after **250 s**, never exceeding **52.5 °C**.'], ['Escolha os ganhos. Um bom começo é Kp = 0,1 e Ki = 0,005 por segundo, e o cuidado com a soma é a parte importante.', 'Choose the gains. A good start is Kp = 0.1 and Ki = 0.005 per second, and taking care of the sum is the important part.']],
      sinais, fig,
      inicio: `${topo}const float ALVO = 50;
const float Kp = 0.1;
const float Ki = 0.005;
float soma = 0;

void setup() {
  pinMode(AQUECE, OUTPUT);
}

void loop() {
  float erro = ALVO - leTemp();
  soma += Ki * erro;
  float u = constrain(Kp * erro + soma, 0.0, 1.0);
  analogWrite(AQUECE, (int)(u * 255));
  delay(1000);
}
`,
      solucao: `${topo}const float ALVO = 50;
const float Kp = 0.1;
const float Ki = 0.005;
float soma = 0;
unsigned long antes = 0;

void setup() {
  pinMode(AQUECE, OUTPUT);
  antes = millis();
}

void loop() {
  if (millis() - antes < 1000) return;
  float dt = (millis() - antes) / 1000.0;
  antes = millis();

  float erro = ALVO - leTemp();
  float u = Kp * erro + soma;
  bool sobra = u > 1 && erro > 0;
  bool falta = u < 0 && erro < 0;
  if (!sobra && !falta) soma += Ki * erro * dt;
  u = constrain(Kp * erro + soma, 0.0, 1.0);
  analogWrite(AQUECE, (int)(u * 255));
}
`,
      outras: [`float soma = 0;
void setup() { pinMode(5, OUTPUT); }
void loop() {
  float e = 50 - analogRead(A0) * 500.0 / 1024;
  if (e < 8 && e > -8) soma += 0.004 * e;
  soma = constrain(soma, 0.0, 0.8);
  float u = 0.12 * e + soma;
  if (u < 0) u = 0;
  if (u > 1) u = 1;
  analogWrite(5, u * 255);
  delay(1000);
}
`],
      provas: [
        { nome: ['Partida a frio', 'Cold start'], cfg: () => forno({ dur: 600 }), confere: r => chega(r, 50, 250) || semDelay(r) },
        { nome: ['Dia frio, 12 °C', 'Cold day, 12 °C'], cfg: () => forno({ amb: 12, dur: 700 }), confere: r => chega(r, 50, 350) },
      ],
      tipicos: [{ troca: [['if (!sobra && !falta) soma', 'soma']], diz: 'já estava no máximo' }, { troca: [['Ki = 0.005', 'Ki = 0.0001']], diz: 'devia ficar perto' }, { troca: [['soma += Ki * erro * dt;', 'soma = Ki * erro * dt;']], diz: 'devia ficar perto' }],
      certo: ['O alvo exato, sem estouro. A partir daqui, mexer nos ganhos é ajuste fino; o tratamento da soma é o que separa um PI de sala de aula de um que funciona.', 'The exact target, no overshoot. From here on, touching the gains is fine tuning; handling the sum is what separates a classroom PI from one that works.'],
      dicas: [['Calcule a saída antes de somar. Se ela já passou de 1 e o erro ainda pede mais, não some.', 'Calculate the output before accumulating. If it is already above 1 and the error still asks for more, do not add.'], ['Se passou um pouco do ponto, diminua Ki. Se demora a chegar, aumente.', 'If it overshoots a little, lower Ki. If it takes long to arrive, raise it.']] },
    { id: 'e4', tipo: 'escolha', titulo: ['Leia o gráfico', 'Read the graph'],
      texto: [['Um colega ajustou o PI do forno dele. A temperatura chega rápido e fica **balançando para sempre**, ±6 °C em volta do alvo, com um ciclo de uns 40 s. A saída alterna entre 0 e 100%.', 'A colleague tuned their oven PI. The temperature arrives fast and **swings forever**, ±6 °C around the target, with a cycle of about 40 s. The output alternates between 0 and 100%.'], ['Qual é o primeiro ajuste?', 'What is the first adjustment?']],
      fig: { tipo: 'sinal', ondas: [{ pontos: onda(t => t < 1.2 ? t * .6 : .6 + .22 * Math.sin((t - 1.2) * 2.6)), rotulo: '°C' }, { pontos: onda(t => t < 1.2 ? 1 : Math.sin((t - 1.2) * 2.6 + 2) > 0 ? 1 : 0), rotulo: 'PWM' }] },
      opcoes: [
        [['Aumentar Ki, porque a soma ainda não teve força para segurar a temperatura no alvo.', 'Raise Ki, because the sum has not yet had the strength to hold the temperature at the target.'], ['Mais integral num sistema que já balança só aumenta o balanço.', 'More integral in a system that already swings only makes it swing more.'], false],
        [['Somar 6 °C ao alvo, para compensar a parte de baixo do balanço e a média ficar certa.', 'Add 6 °C to the target, to compensate for the lower part of the swing so the average is right.'], ['A média já está certa. O balanço continuaria igual, em volta de outro número.', 'The average is already right. The swing would stay the same, around another number.'], false],
        [['Fazer a conta com menos frequência, a cada 20 s, para dar tempo de o forno responder.', 'Run the calculation less often, every 20 s, to give the oven time to respond.'], ['O controle ficaria cego por 20 s dentro de um ciclo de 40: o atraso extra piora a oscilação.', 'The control would be blind for 20 s within a 40 s cycle: the extra delay makes the oscillation worse.'], false],
        [['Diminuir Kp, porque a reação está forte demais para o atraso que o sensor tem.', 'Lower Kp, because the reaction is too strong for the delay the sensor has.'], ['Saída batendo de 0 a 100% é sinal de ganho alto demais. Corte Kp pela metade e olhe de novo.', 'An output slamming from 0 to 100% is a sign of too much gain. Halve Kp and look again.'], true],
      ],
      dicas: [['Olhe a saída: ela passa por valores do meio ou só bate nos extremos?', 'Look at the output: does it pass through middle values or only hit the extremes?'], ['Reação forte mais sensor atrasado resulta em correção sempre fora de hora.', 'A strong reaction plus a slow sensor results in corrections that are always late.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['O forno que aceita ordens', 'The oven that takes orders'],
      texto: [['Escreva o controlador completo. O alvo começa em **50 °C** e muda pela Serial (115200): `A40` seguido de nova linha. Aceite de **25 a 70**; ignore o resto.', 'Write the complete controller. The target starts at **50 °C** and changes over Serial (115200): `A40` followed by a newline. Accept **25 to 70**; ignore the rest.'], ['Fique a **±1,2 °C** do alvo em **250 s** depois de cada mudança e nunca passe dele em mais de **2,5 °C**. No meio do teste alguém abre a porta e o ar em volta esfria 8 °C.', 'Stay within **±1.2 °C** of the target **250 s** after each change and never exceed it by more than **2.5 °C**. During the test someone opens the door and the surrounding air cools by 8 °C.'], ['Leitura acima de **120 °C** ou abaixo de **2 °C** é sensor com defeito: resistência em **zero** em até 2 s, `«falha|fault»` na Serial uma vez, e retomada limpa quando ele voltar.', 'A reading above **120 °C** or below **2 °C** is a faulty sensor: heater at **zero** within 2 s, `«falha|fault»` on Serial once, and a clean restart when it returns.']],
      sinais, fig,
      inicio: `${topo}
void setup() {
  Serial.begin(115200);
  pinMode(AQUECE, OUTPUT);
}

void loop() {
}
`,
      solucao: `${topo}float alvo = 50;
const float Kp = 0.1;
const float Ki = 0.005;
float soma = 0;
bool defeito = false;
unsigned long antes = 0;
String linha = "";

void setup() {
  Serial.begin(115200);
  pinMode(AQUECE, OUTPUT);
  antes = millis();
}

void ouve() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c != '\\n') { linha += c; continue; }
    if (linha.startsWith("A")) {
      float novo = linha.substring(1).toFloat();
      if (novo >= 25 && novo <= 70) alvo = novo;
    }
    linha = "";
  }
}

void loop() {
  ouve();
  if (millis() - antes < 1000) return;
  float dt = (millis() - antes) / 1000.0;
  antes = millis();

  float t = leTemp();
  bool ruim = t > 120 || t < 2;
  if (ruim && !defeito) Serial.println("«falha|fault»");
  defeito = ruim;
  if (defeito) {
    analogWrite(AQUECE, 0);
    return;
  }
  float erro = alvo - t;
  float u = Kp * erro + soma;
  if (!(u > 1 && erro > 0) && !(u < 0 && erro < 0)) soma += Ki * erro * dt;
  u = constrain(Kp * erro + soma, 0.0, 1.0);
  analogWrite(AQUECE, (int)(u * 255));
}
`,
      provas: [
        { nome: ['Partida e porta aberta', 'Start and open door'], cfg: () => forno({ dur: 1000, amb: t => t > 500000 ? 12 : 20 }), confere: r => { const u = usou(r); if (u) return u; const m = faixa(r, 0, 999)[1]; if (m > 52.5) return [`A temperatura chegou a ${l1(m)} °C com alvo de 50.`, `The temperature reached ${l1(m, 1)} °C with a target of 50.`]; for (const [a, b] of [[250, 499], [750, 999]]) { const f = faixa(r, a, b); if (f[0] < 48.8 || f[1] > 51.2) return [`Entre ${a} e ${b} s ela andou de ${l1(f[0])} a ${l1(f[1])} °C; o alvo é 50.`, `Between ${a} and ${b} s it ranged from ${l1(f[0], 1)} to ${l1(f[1], 1)} °C; the target is 50.`]; } return semDelay(r); } },
        { nome: ['Mudanças de alvo', 'Target changes'], cfg: () => ({ ...forno({ dur: 1100 }), serialEntra: [[350000, 'A62\n'], [700000, 'A40\n'], [900000, 'A95\n'], [950000, 'A5\n']] }), confere: r => { for (const [a, b, v] of [[250, 349, 50], [600, 699, 62], [950, 1099, 40]]) { const f = faixa(r, a, b); if (f[0] < v - 1.2 || f[1] > v + 1.2) return [`Com alvo de ${v} °C, entre ${a} e ${b} s ela andou de ${l1(f[0])} a ${l1(f[1])} °C.${v === 40 && f[1] > 42 ? ' O pedido de 95 ou de 5 entrou?' : ''}`, `With a target of ${v} °C, between ${a} and ${b} s it ranged from ${l1(f[0], 1)} to ${l1(f[1], 1)} °C.${v === 40 && f[1] > 42 ? ' Did the request for 95 or 5 get in?' : ''}`]; } const m = faixa(r, 350, 699)[1]; return m > 64.5 ? [`Ao subir para 62 °C, ela passou até ${l1(m)}.`, `When rising to 62 °C, it overshot to ${l1(m, 1)}.`] : null; } },
        { nome: ['Sensor solto', 'Loose sensor'], cfg: () => forno({ dur: 800, solto: t => t > 300 && t < 400 }), confere: r => { if (ligado(r, 5, 302500, 399500) > 0) return ['O sensor marcava 499 °C ou nada, e a resistência continuou ligada. Sem medida, sem calor.', 'The sensor read 499 °C or nothing, and the heater stayed on. No measurement, no heat.']; const f = r.linhas.filter(x => /^(falha|fault)$/.test(x.txt.trim())).length; if (f !== 1) return [`O aviso de falha devia sair uma vez e saiu ${f}.`, `The fault notice should come out once and came out ${f} times.`]; const b = faixa(r, 400, 799)[1]; if (b > 52.5) return [`Na volta do sensor ela passou até ${l1(b)} °C: a soma mudou durante a falha.`, `When the sensor returned it overshot to ${l1(b, 1)} °C: the sum changed during the fault.`]; const q = faixa(r, 650, 799); return q[0] < 48.8 ? ['Depois que o sensor voltou, o alvo não foi alcançado.', 'After the sensor returned, the target was not reached.'] : null; } },
      ],
      tipicos: [{ troca: [['  if (!(u > 1 && erro > 0) && !(u < 0 && erro < 0)) soma', '  soma']], diz: 'chegou a' }, { troca: [['    analogWrite(AQUECE, 0);\n    return;', '    return;']], diz: 'Sem medida' }, { troca: [['      if (novo >= 25 && novo <= 70) alvo = novo;', '      alvo = novo;']], diz: '95' }, { troca: [['if (ruim && !defeito) Serial', 'if (ruim) Serial']], diz: 'uma vez' }],
      certo: ['Alvo que muda, porta que abre, sensor que solta: o forno aguenta tudo. Um controlador industrial faz o mesmo, com outra carcaça.', 'A changing target, an opening door, a loose sensor: the oven handles it all. An industrial controller does the same in a different case.'],
      dicas: [['Junte o texto que chega até a quebra de linha e só então leia o número com `toFloat()`.', 'Collect the incoming text until the newline and only then read the number with `toFloat()`.'], ['Durante a falha, não toque na soma: ela guarda a potência que mantinha o alvo.', 'During the fault, do not touch the sum: it holds the power that kept the target.'], ['O tratamento da falha vem antes da conta e termina com `return`.', 'Fault handling comes before the calculation and ends with `return`.']] },
  ],
  fim: {
    limites: ['Em aquecedor de verdade, o programa nunca é a única proteção: um termostato ou fusível térmico corta a energia se o MOSFET entrar em curto. Trabalhe em 12 ou 24 V de fonte pronta e deixe resistência ligada na tomada para equipamento certificado.', 'In a real heater, the program is never the only protection: a thermostat or thermal fuse cuts the power if the MOSFET fails short. Work with 12 or 24 V from a ready-made supply and leave mains-powered heaters to certified equipment.'],
    trabalho: ['A maioria dos controladores de temperatura na indústria usa só PI. A parte derivativa ajuda em sistemas com massa e movimento, e piora quando a medida tem ruído.', 'Most industrial temperature controllers use only PI. The derivative part helps systems with mass and motion, and hurts when the measurement is noisy.'],
    ponte: ['Alvo e ajustes somem quando falta energia. A próxima missão grava o que não pode se perder.', 'The target and settings vanish when power fails. The next mission saves what must not be lost.'],
  },
};
