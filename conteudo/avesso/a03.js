// a03 · Sinal limpo: constante RC, filtro de PWM, quique no hardware, desacoplamento e capacímetro
const VR = [100, 220, 470, 1000, 2200, 4700, 10000, 22000, 47000, 100000], VC = [1e-7, 1e-6, 2.2e-6, 4.7e-6, 1e-5, 4.7e-5, 1e-4];
const res = (id, n, v, valores = VR) => ({ id, t: 'resistor', n, v, valores }), cap = (id, n, v, valores = VC) => ({ id, t: 'capacitor', n, v, valores });
const v2 = x => x.toFixed(2).replace('.', ',');
// PWM do Uno (490 Hz nos pinos 3, 9, 10 e 11)
const pwm = d => t => (t * 490) % 1 < d ? 5 : 0;
// contato que quica: 5 ms de abre e fecha ao apertar e ao soltar
const quica = (t0, t1) => t => { const k = (x, on) => { const d = (t - x) * 1000; if (d < 0) return !on; if (d > 5) return on; return [.3, 1.1, 1.5, 2.6, 3.1, 4.2, 4.5].filter(b => b <= d).length % 2 ? !on : on; }; return (t < t1 ? k(t0, true) : k(t1, false)) ? .05 : 1e9; };
const filtra = (b, d) => { const r = b.tempo({ d }, { dur: .4, dt: 1 / 490 / 40, sondas: ['f'], zera: true }); const s = r.s.f, fim = s.filter(([t]) => t > .4 - 5 / 490).map(x => x[1]), a = Math.max(...fim), z = Math.min(...fim), med = fim.reduce((x, y) => x + y, 0) / fim.length; const alvo = med * .95; let t95 = 0; for (const [t, v] of s) if (v < alvo) t95 = t; return { ond: a - z, med, t95 }; };
// Capacímetro: o mundo carrega o capacitor pela tensão do pino 8 (10 kΩ) ou descarrega pelo pino 7 (220 Ω)
export const mundoCap = (Cs, v0) => { // Cs: [[ms, farads]...]: a peça pode ser trocada no meio, e a nova chega vazia
  let v = v0, t0 = 0, p8 = null, p7 = null, k = 0;
  const trecho = t => { const dt = (t - t0) / 1000; t0 = t; if (dt <= 0) return; const g = (p8 != null ? 1 / 10000 : 0) + (p7 != null ? 1 / 220 : 0); if (!g) return; const alvo = ((p8 || 0) / 10000 + (p7 || 0) / 220) / g; v = alvo + (v - alvo) * Math.exp(-dt * g / Cs[k][1]); };
  const anda = t => { while (k + 1 < Cs.length && t >= Cs[k + 1][0]) { trecho(Cs[k + 1][0]); k++; v = 0; } trecho(t); };
  const solta = M => { if (M.modo(7) !== 1) p7 = null; if (M.modo(8) !== 1) p8 = null; };
  return { analog: { A0: t => { anda(t); return v; } }, aoMudar: (p, val, t, M) => { anda(t); solta(M); if (p === 8) p8 = val == null ? null : val ? 5 : 0; if (p === 7) p7 = val == null ? null : val ? 5 : 0; } };
};
const leC = l => { const m = l.txt.match(/C\s*=\s*(-?[\d.]+)\s*uF/); return m ? +m[1] : null; };
export default {
  id: 'a03', n: 3, mundo: 6, min: 40, peca: 'osc',
  titulo: ['Sinal limpo', 'Clean signal'],
  resumo: ['A constante de tempo RC: PWM que vira tensão, botão sem quique no hardware e um medidor de capacitor.', 'The RC time constant: PWM turned into voltage, a bounce-free button in hardware and a capacitor meter.'],
  caso: [
    ['A estação tem um ponteiro de painel que mostra a umidade de **0 a 5 V**. O Uno não produz tensão intermediária: o PWM liga e desliga 5 V, 490 vezes por segundo, e o ponteiro treme. O botão da frente conta dois apertos em vez de um. E a leitura do sensor pula quando o relé atraca.', 'The station has a panel needle showing humidity from **0 to 5 V**. The Uno does not produce in-between voltages: PWM switches 5 V on and off 490 times a second, and the needle trembles. The front button counts two presses instead of one. And the sensor reading jumps when the relay pulls in.'],
    ['Três problemas, uma peça só: o **capacitor**, sempre em companhia de um resistor.', 'Three problems, one part: the **capacitor**, always alongside a resistor.'],
  ],
  licao: [
    { h: ['A constante de tempo', 'The time constant'],
      p: [
        ['O capacitor guarda carga. Ligado por um resistor, ele enche como um balde por uma mangueira fina: rápido no começo, devagar no fim. O tempo característico é **τ = R × C**.', 'A capacitor stores charge. Fed through a resistor, it fills like a bucket through a thin hose: fast at first, slowly at the end. The characteristic time is **τ = R × C**.'],
        ['Depois de **1 τ** ele chega a **63%** do caminho; em **3 τ**, a 95%; em **5 τ**, a mais de 99%. Vale para subir e para descer.', 'After **1 τ** it has covered **63%** of the way; at **3 τ**, 95%; at **5 τ**, over 99%. It holds for rising and falling.'],
      ],
      lado: { codigo: 'R = 10 kΩ, C = 1 µF\nτ = 10 000 × 0,000001 = 0,01 s = 10 ms\n\nDe 0 V rumo a 5 V:\n10 ms → 3,16 V   (63%)\n30 ms → 4,75 V   (95%)\n50 ms → 4,97 V   (99%)', codigoEn: 'R = 10 kΩ, C = 1 µF\nτ = 10,000 × 0.000001 = 0.01 s = 10 ms\n\nFrom 0 V towards 5 V:\n10 ms → 3.16 V   (63%)\n30 ms → 4.75 V   (95%)\n50 ms → 4.97 V   (99%)' } },
    { h: ['Do PWM para uma tensão parada', 'From PWM to a steady voltage'],
      p: [
        ['Um resistor em série e um capacitor ao GND formam um **filtro passa-baixa**: mudanças lentas passam, rápidas são alisadas. Se τ for bem maior que o período do PWM, a saída fica na média: 60% de PWM em 5 V dá 3 V.', 'A series resistor and a capacitor to GND form a **low-pass filter**: slow changes pass, fast ones are smoothed. If τ is much larger than the PWM period, the output settles at the average: 60% PWM at 5 V gives 3 V.'],
        ['Há uma troca. τ grande deixa menos **ondulação**, mas a saída demora a acompanhar um valor novo. No pior caso (PWM em 50%), a ondulação é de cerca de **Vcc ÷ (4 × f × τ)**.', 'There is a trade-off. A large τ leaves less **ripple**, but the output takes longer to follow a new value. In the worst case (50% PWM), the ripple is about **Vcc ÷ (4 × f × τ)**.'],
        ['E cuidado com o que vem depois: a carga forma um divisor com o resistor do filtro. Regra prática: a carga deve ter **10 vezes** a resistência do filtro ou mais.', 'And watch what comes next: the load forms a divider with the filter resistor. Rule of thumb: the load should be **10 times** the filter resistance or more.'],
      ],
      lado: { fig: { tipo: 'sinal', ondas: [{ forma: 'pwm', duty: .6, periodos: 6, rotulo: 'PWM' }, { pontos: Array.from({ length: 61 }, (_, i) => { const x = i / 60; return .6 * (1 - Math.exp(-x * 5)) + .02 * (Math.floor(i / 5) % 2 ? 1 : -1); }), rotulo: 'RC' }], legenda: '490 Hz' } } },
    { h: ['O capacitor de 100 nF ao lado de cada chip', 'The 100 nF capacitor next to every chip'],
      p: [
        ['Todo chip digital puxa corrente em golpes de nanossegundos. O fio até a fonte é longo demais para responder, e a tensão no pino de alimentação afunda. Um capacitor cerâmico de **100 nF colado ao chip**, entre VCC e GND, entrega essa corrente na hora. Chama-se **desacoplamento**.', 'Every digital chip draws current in nanosecond bursts. The wire back to the supply is too long to respond, and the voltage at the supply pin sags. A **100 nF ceramic capacitor right next to the chip**, between VCC and GND, delivers that current instantly. This is called **decoupling**.'],
        ['Capacitor grande resolve golpes lentos, como a partida de um motor; o pequeno e perto resolve os rápidos. É comum usar os dois.', 'A large capacitor handles slow surges, like a motor starting; a small nearby one handles the fast ones. Using both is common.'],
      ],
      lado: { tabela: [[['Uso', 'Use'], ['Valor comum', 'Common value'], ['Onde', 'Where']], [['Desacoplar um chip', 'Decouple a chip'], '100 nF', ['encostado no VCC dele', 'right at its VCC']], [['Segurar a partida do motor', 'Hold up a motor start'], '470 µF', ['perto do motor', 'near the motor']], [['Botão sem quique', 'Bounce-free button'], '100 nF a 1 µF', ['do pino ao GND', 'from pin to GND']]] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['Quanto tempo leva', 'How long it takes'],
      texto: [['Filtro com **R = 4,7 kΩ** e **C = 4,7 µF**, alimentado pelo PWM de **490 Hz e 5 V**.', 'Filter with **R = 4.7 kΩ** and **C = 4.7 µF**, fed by the **490 Hz, 5 V** PWM.']],
      campos: [
        { rotulo: ['Constante de tempo τ', 'Time constant τ'], un: 'ms', r: 22.1, tol: .2, erros: [[.0221, ['Esse valor está em segundos. O campo pede milissegundos.', 'That value is in seconds. The field asks for milliseconds.']], [22090, ['Confira os prefixos: µF é 0,000001 F.', 'Check the prefixes: µF is 0.000001 F.']]] },
        { rotulo: ['Tempo para chegar a 95% do valor', 'Time to reach 95% of the value'], un: 'ms', r: 66.3, tol: .8, erros: [[110.5, ['Isso é 5 τ, onde se chega a mais de 99%.', 'That is 5 τ, which reaches over 99%.']], [21, ['95% não é 0,95 × τ. A subida desacelera: são 3 τ.', '95% is not 0.95 × τ. The rise slows down: it takes 3 τ.']]] },
        { rotulo: ['Tensão média com analogWrite(pino, 153)', 'Average voltage with analogWrite(pin, 153)'], un: 'V', r: 3, tol: .02, erros: [[153, ['Converta: 153 ÷ 255 é a fração do tempo ligado.', 'Convert: 153 ÷ 255 is the fraction of time on.']]] },
        { rotulo: ['Ondulação no pior caso (50%)', 'Worst-case ripple (50%)'], un: 'mV', r: 115.5, tol: 2, erros: [[.1155, ['Está em volts; o campo pede mV.', 'That is in volts; the field asks for mV.']], [461.8, ['Faltou o 4 no divisor: Vcc ÷ (4 × f × τ).', 'The 4 in the divisor is missing: Vcc ÷ (4 × f × τ).']]] },
      ],
      certo: ['115 mV de tremor em 5 V é 2,3%: visível num ponteiro. Na próxima etapa você busca um filtro melhor sem deixá-lo lento.', '115 mV of tremble in 5 V is 2.3%: visible on a needle. In the next step you look for a better filter without making it slow.'],
      dicas: [['τ = R × C, com R em ohms e C em farads. 4,7 µF = 0,0000047 F.', 'τ = R × C, with R in ohms and C in farads. 4.7 µF = 0.0000047 F.'], ['5 ÷ (4 × 490 × 0,0221) dá a ondulação em volts.', '5 ÷ (4 × 490 × 0.0221) gives the ripple in volts.']] },
    { id: 'e2', tipo: 'circuito', placa: 'uno', titulo: ['O ponteiro que não treme', 'The needle that does not tremble'],
      texto: [['Monte o filtro entre o pino **D9** (PWM) e a trilha **f**, onde o ponteiro está ligado. O ponteiro tem **100 kΩ** até o GND.', 'Build the filter between pin **D9** (PWM) and strip **f**, where the needle is connected. The needle has **100 kΩ** to GND.'], ['Metas: ondulação de no máximo **100 mV**, 95% do valor em até **160 ms** e erro da média de no máximo **6%**.', 'Targets: ripple of at most **100 mV**, 95% of the value within **160 ms**, and average error of at most **6%**.']],
      trilhas: ['D9', 'f', 'GND'],
      fixas: c => [{ id: 'pino', t: 'pino', nome: 'D9', n: ['D9'], v: pwm(c.d ?? .5) }, { id: 'ponteiro', t: 'resistor', n: ['f', 'GND'], r: 100000 }],
      pecas: [res('R1', [null, null], 220), cap('C1', [null, null], 1e-7)],
      mostra: null, escopo: { no: 'f', junto: 'D9', dur: .06, dt: 5e-5, caso: { d: .5 } },
      provas: [
        { nome: ['Ondulação até 100 mV', 'Ripple up to 100 mV'], confere: b => { if (b.usa.length < 2) return ['Coloque o resistor e o capacitor na placa.', 'Place the resistor and the capacitor on the board.']; const r = filtra(b, .5); if (r.med < .1 && r.ond > 1) return ['O capacitor em série passa só as mudanças e barra a média. O resistor vai em série; o capacitor desce de f ao GND.', 'A capacitor in series passes only the changes and blocks the average. The resistor goes in series; the capacitor goes from f down to GND.']; if (r.med < .1) return ['Não chega sinal à trilha f. O resistor liga D9 a f.', 'No signal reaches strip f. The resistor connects D9 to f.']; return r.ond > .1 ? [`A saída ainda ondula ${Math.round(r.ond * 1000)} mV. Aumente τ = R × C${r.ond > 4 ? ' e confira se o capacitor vai de f ao GND' : ''}.`, `The output still ripples ${Math.round(r.ond * 1000)} mV. Increase τ = R × C${r.ond > 4 ? ' and check that the capacitor goes from f to GND' : ''}.`] : null; } },
        { nome: ['95% em até 160 ms', '95% within 160 ms'], confere: b => { const r = filtra(b, .8); return r.t95 > .16 ? [`Leva ${Math.round(r.t95 * 1000)} ms para chegar a 95%: o ponteiro fica preguiçoso. Diminua τ.`, `It takes ${Math.round(r.t95 * 1000)} ms to reach 95%: the needle becomes sluggish. Decrease τ.`] : null; } },
        { nome: ['Média certa com o ponteiro ligado', 'Right average with the needle connected'], confere: (b, S) => { const d = S.entre(.3, .9), r = filtra(b, d), e = Math.abs(r.med / (5 * d) - 1); return e > .06 ? [`Com PWM em ${Math.round(d * 100)}% a média devia ser ${v2(5 * d)} V e deu ${v2(r.med)} V. O resistor do filtro é grande demais para um ponteiro de 100 kΩ.`, `With PWM at ${Math.round(d * 100)}% the average should be ${(5 * d).toFixed(2)} V and it came to ${r.med.toFixed(2)} V. The filter resistor is too large for a 100 kΩ needle.`] : null; } },
        { nome: ['O pino não vira aquecedor', 'The pin is not a heater'], confere: b => b.val('R1') < 250 ? ['Com um resistor tão pequeno, o pino passa de 20 mA carregando o capacitor a cada ciclo.', 'With such a small resistor, the pin exceeds 20 mA charging the capacitor every cycle.'] : null },
      ],
      solucao: { R1: { n: ['D9', 'f'], v: 4700 }, C1: { n: ['f', 'GND'], v: 1e-5 } }, outras: [{ R1: { n: ['D9', 'f'], v: 1000 }, C1: { n: ['GND', 'f'], v: 4.7e-5 } }],
      tipicos: [{ m: { R1: { n: ['D9', 'f'], v: 4700 }, C1: { n: ['f', 'GND'], v: 1e-6 } }, diz: 'ainda ondula' }, { m: { R1: { n: ['D9', 'f'], v: 4700 }, C1: { n: ['f', 'GND'], v: 1e-4 } }, diz: 'preguiçoso' }, { m: { R1: { n: ['D9', 'f'], v: 10000 }, C1: { n: ['f', 'GND'], v: 4.7e-6 } }, diz: 'grande demais' }, { m: { R1: { n: ['f', 'GND'], v: 4700 }, C1: { n: ['D9', 'f'], v: 1e-5 } }, diz: 'barra a média' }],
      certo: ['Você achou o meio-termo entre liso e rápido, com um resistor que o ponteiro não atrapalha.', 'You found the balance between smooth and fast, with a resistor the needle does not disturb.'],
      dicas: [['τ precisa ficar entre uns 26 ms (ondulação) e 53 ms (rapidez).', 'τ must be between about 26 ms (ripple) and 53 ms (speed).'], ['O resistor deve ser bem menor que os 100 kΩ do ponteiro: 6% de erro pede R perto de 6 kΩ ou menos.', 'The resistor must be much smaller than the needle\'s 100 kΩ: a 6% error asks for R around 6 kΩ or less.']] },
    { id: 'e3', tipo: 'circuito', placa: 'uno', titulo: ['O botão que quica, resolvido no ferro', 'The bouncing button, solved in hardware'],
      texto: [['O botão **S1** (de **s** ao GND) quica por até **5 ms**. O pino **D2** só lê baixo abaixo de **1,5 V** e só lê alto acima de **3,0 V**.', 'Button **S1** (from **s** to GND) bounces for up to **5 ms**. Pin **D2** only reads low below **1.5 V** and only reads high above **3.0 V**.'], ['Monte pull-up, resistor em série e capacitor para que um aperto vire **uma descida e uma subida**, com resposta em até **60 ms** e sem o capacitor descarregar de golpe no contato (máximo **50 mA**).', 'Build pull-up, series resistor and capacitor so that one press becomes **one fall and one rise**, responding within **60 ms** and without the capacitor dumping into the contact (maximum **50 mA**).']],
      trilhas: ['5V', 'D2', 's', 'GND'],
      fixas: c => [{ id: 'fonte', t: 'fonte', n: ['5V', 'GND'], v: 5, rs: .1 }, { id: 'S1', t: 'resistor', n: ['s', 'GND'], r: c.r ?? 1e9 }, { id: 'ent', t: 'resistor', n: ['D2', 'GND'], r: 1e8 }],
      pecas: [res('R1', [null, null], 100), res('R2', [null, null], 100), cap('C1', [null, null], 1e-7)],
      mostra: null, escopo: { no: 'D2', dur: .3, dt: 1e-4, caso: { r: quica(.05, .17) } },
      provas: [
        { nome: ['Solto lê alto, apertado lê baixo', 'Released reads high, pressed reads low'], confere: b => { if (b.usa.length < 3) return ['As três peças entram na placa: R1, R2 e C1.', 'All three parts go on the board: R1, R2 and C1.']; const a = b.dc({}).v('D2'), c = b.dc({ r: .05 }).v('D2'); if (a < 3) return [`Com o botão solto, D2 fica em ${v2(a)} V. Falta um caminho de 5V até ele.`, `With the button released, D2 sits at ${a.toFixed(2)} V. A path from 5V to it is missing.`]; return c > 1.5 ? [`Com o botão apertado, D2 fica em ${v2(c)} V e precisa baixar de 1,5. O pull-up deve ser bem maior que o resistor que vai ao botão.`, `With the button pressed, D2 sits at ${c.toFixed(2)} V and must go below 1.5. The pull-up must be much larger than the resistor going to the button.`] : null; } },
        { nome: ['Um aperto, uma borda de cada', 'One press, one edge of each'], confere: b => { const r = b.tempo({ r: quica(.05, .17) }, { dur: .3, dt: 1e-4, sondas: ['D2'] }); let n = 1, q = 0, s = 0, tq = null, ts = null; for (const [t, v] of r.s.D2) { if (n && v < 1.5) { n = 0; q++; tq = t; } else if (!n && v > 3) { n = 1; s++; ts = t; } } if (q !== 1 || s !== 1) return [`O pino viu ${q} descida(s) e ${s} subida(s) num aperto só. O capacitor precisa segurar os 5 ms de quique: τ maior.`, `The pin saw ${q} fall(s) and ${s} rise(s) in a single press. The capacitor must hold through the 5 ms of bounce: larger τ.`]; const d = Math.max(tq - .05, ts - .17); return d > .06 ? [`O pino só percebe depois de ${Math.round(d * 1000)} ms, e a pessoa sente o atraso. Diminua τ.`, `The pin only notices after ${Math.round(d * 1000)} ms, and people feel the lag. Decrease τ.`] : null; } },
        { nome: ['O contato não leva um golpe', 'The contact takes no surge'], confere: b => { const i = b.tempo({ r: quica(.05, .17) }, { dur: .06, dt: 2e-5 }).imax.S1 * 1000; return i > 50 ? [`No aperto o capacitor despeja ${Math.round(i)} mA no contato, que vai se gastando. O resistor entre D2 e s limita esse golpe.`, `On pressing, the capacitor dumps ${Math.round(i)} mA into the contact, wearing it out. The resistor between D2 and s limits that surge.`] : null; } },
      ],
      solucao: { R1: { n: ['5V', 'D2'], v: 47000 }, R2: { n: ['D2', 's'], v: 10000 }, C1: { n: ['D2', 'GND'], v: 1e-6 } }, outras: [{ R1: { n: ['5V', 's'], v: 10000 }, R2: { n: ['s', 'D2'], v: 10000 }, C1: { n: ['GND', 'D2'], v: 1e-6 } }],
      tipicos: [{ m: { R1: { n: ['5V', 'D2'], v: 10000 }, R2: { n: ['D2', 's'], v: 100 }, C1: { n: ['D2', 'GND'], v: 1e-7 } }, diz: 'num aperto só' }, { m: { R1: { n: ['5V', 'D2'], v: 100000 }, R2: { n: ['D2', 's'], v: 10000 }, C1: { n: ['D2', 'GND'], v: 1e-6 } }, diz: 'sente o atraso' }, { m: { R1: { n: ['5V', 'D2'], v: 1000 }, R2: { n: ['D2', 's'], v: 10000 }, C1: { n: ['D2', 'GND'], v: 1e-6 } }, diz: 'bem maior' }],
      certo: ['Funciona. Em produto, a escolha entre capacitor e código depende: o capacitor custa centavos por peça, o código custa uma vez só. A missão do botão faz a versão em código.', 'It works. In a product, choosing between capacitor and code depends: the capacitor costs cents per unit, the code costs once. The button mission builds the code version.'],
      dicas: [['O capacitor fica entre D2 e o GND. O pull-up traz os 5 V; o outro resistor liga D2 ao botão.', 'The capacitor sits between D2 and GND. The pull-up brings the 5 V; the other resistor connects D2 to the button.'], ['Ao apertar, ele descarrega por R2; ao soltar, carrega por R1. Os dois caminhos precisam de τ de 8 a 60 ms.', 'When pressed it discharges through R2; when released it charges through R1. Both paths need a τ of 8 to 60 ms.']] },
    { id: 'e4', tipo: 'escolha', titulo: ['Onde vai o de 100 nF', 'Where the 100 nF goes'],
      texto: [['O sensor da ponta de um cabo de **2 metros** perde leituras sempre que o relé atraca. A placa principal já tem um capacitor de 470 µF na entrada da fonte e continua estável.', 'The sensor at the end of a **2-metre** cable drops readings whenever the relay pulls in. The main board already has a 470 µF capacitor at the supply input and stays stable.'], ['Qual mudança ataca o problema?', 'Which change targets the problem?']],
      opcoes: [
        [['Trocar o de 470 µF por um de 4700 µF na entrada, para a fonte inteira oscilar dez vezes menos.', 'Replace the 470 µF with a 4700 µF at the input, so the whole supply sways ten times less.'], ['A entrada já está estável. Quem afunda é a tensão na outra ponta do cabo, longe desse capacitor.', 'The input is already stable. What sags is the voltage at the far end of the cable, away from that capacitor.'], false],
        [['Colocar 100 nF em série com o fio de dados do sensor, para barrar o ruído que vem do relé.', 'Put 100 nF in series with the sensor data wire, to block the noise coming from the relay.'], ['Em série, o capacitor barra também os níveis parados do sinal digital: o sensor para de falar.', 'In series, the capacitor also blocks the steady levels of the digital signal: the sensor goes silent.'], false],
        [['Colocar 100 nF entre VCC e GND ao lado da placa principal, no começo do cabo do sensor.', 'Put 100 nF between VCC and GND next to the main board, at the start of the sensor cable.'], ['Quase. O problema é a impedância dos 2 metros de fio: a reserva precisa ficar depois deles.', 'Close. The problem is the impedance of the 2 metres of wire: the reserve must sit after them.'], false],
        [['Colocar 100 nF entre VCC e GND na ponta do cabo, encostado no chip do sensor.', 'Put 100 nF between VCC and GND at the end of the cable, right at the sensor chip.'], ['A reserva de carga fica onde a corrente é pedida, e o cabo longo deixa de atrapalhar.', 'The charge reserve sits where the current is needed, and the long cable stops being a problem.'], true],
      ],
      dicas: [['Meça mentalmente a tensão em dois lugares: no começo e no fim do cabo.', 'Mentally measure the voltage in two places: at the start and at the end of the cable.'], ['Desacoplar é colocar a reserva o mais perto possível de quem consome.', 'Decoupling means placing the reserve as close as possible to the consumer.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['Um medidor de capacitor', 'A capacitor meter'],
      texto: [['A caixa de peças tem capacitores com a etiqueta apagada. Use τ para medi-los. Montagem: pino **8** → **10 kΩ** → capacitor → GND, com o **A0** lendo o capacitor. O pino **7** chega ao capacitor por **220 Ω**, para descarregar depressa.', 'The parts box has capacitors with faded labels. Use τ to measure them. Setup: pin **8** → **10 kΩ** → capacitor → GND, with **A0** reading the capacitor. Pin **7** reaches the capacitor through **220 Ω**, to discharge it quickly.'], ['Sem parar, descarregue, carregue pelo pino 8 e meça o tempo até **63,2%** de 5 V. Imprima uma linha no formato `C=4.70uF`. Valem capacitores de **1 a 100 µF**, com erro de até **5%**, e a peça é trocada durante o teste.', 'Repeatedly discharge, charge through pin 8 and measure the time to **63.2%** of 5 V. Print a line in the form `C=4.70uF`. Capacitors range from **1 to 100 µF**, error up to **5%**, and the part is swapped during the test.'], ['Ao carregar, o pino 7 precisa ficar como **INPUT**: solto, ele não atrapalha.', 'While charging, pin 7 must be **INPUT**: floating, it does not interfere.']],
      sinais: [[8, ['carga (8)', 'charge (8)']], ['a14', ['A0', 'A0']]],
      fig: { tipo: 'arduino', ligacoes: [{ pino: '8', peca: 'modulo', nome: '10 kΩ', }, { pino: 'A0', peca: 'modulo', nome: 'C ?' }] },
      inicio: `const int CARGA = 8;      // «10 kΩ até o capacitor|10 kΩ to the capacitor»
const int DESCARGA = 7;   // «220 Ω até o capacitor|220 Ω to the capacitor»
const float R = 10000.0;

void setup() {
  Serial.begin(115200);
  pinMode(CARGA, OUTPUT);
}

void loop() {
  // «descarregue, carregue, cronometre até 63,2% e imprima|discharge, charge, time it to 63.2% and print»
}
`,
      solucao: `const int CARGA = 8;
const int DESCARGA = 7;
const float R = 10000.0;

void setup() {
  Serial.begin(115200);
  pinMode(CARGA, OUTPUT);
}

void loop() {
  digitalWrite(CARGA, LOW);
  pinMode(DESCARGA, OUTPUT);
  digitalWrite(DESCARGA, LOW);
  while (analogRead(A0) > 2) { }
  delay(50);
  pinMode(DESCARGA, INPUT);
  unsigned long inicio = micros();
  digitalWrite(CARGA, HIGH);
  while (analogRead(A0) < 647) { }
  unsigned long tempo = micros() - inicio;
  float uF = tempo / R;
  Serial.print("C=");
  Serial.print(uF);
  Serial.println("uF");
}
`,
      outras: [`void descarrega() {
  digitalWrite(8, LOW); pinMode(7, OUTPUT); digitalWrite(7, LOW);
  do { delay(20); } while (analogRead(A0) > 0);
  pinMode(7, INPUT);
}
void setup() { Serial.begin(9600); pinMode(8, OUTPUT); }
void loop() {
  descarrega();
  unsigned long t0 = millis(), t1 = micros();
  digitalWrite(8, HIGH);
  int v = 0;
  while ((v = analogRead(A0)) < 647 && millis() - t0 < 5000) { }
  Serial.println(String("C=") + String((micros() - t1) / 10000.0, 3) + "uF");
}
`],
      provas: [
        { nome: ['Mede e imprime no formato pedido', 'Measures and prints in the requested form'], cfg: S => { const C = S.um([1, 2.2, 4.7]) * 1e-6; return { dur: 4000, volta: 100, cap: C, ...mundoCap([[0, C]], 0) }; }, confere: r => { const c = r.linhas.map(leC).filter(x => x != null); if (!c.length) return r.linhas.length ? ['A linha impressa não está no formato `C=4.70uF`.', 'The printed line is not in the form `C=4.70uF`.'] : ['Nenhuma medida foi impressa em 4 segundos.', 'No measurement was printed in 4 seconds.']; const e = r.cfg.cap * 1e6; if (c.length < 3) return ['Só uma ou duas medidas em 4 segundos. O loop precisa repetir o ciclo inteiro.', 'Only one or two measurements in 4 seconds. The loop must repeat the whole cycle.']; const ruim = c.find(x => Math.abs(x / e - 1) > .05); return ruim != null ? [`O capacitor era de ${e} µF e uma das medidas deu ${ruim}. ${Math.abs(ruim / e - 5 / 3.16) < .2 || ruim > e * 2 ? 'Você está medindo até perto de 5 V? τ é o tempo até 63,2%.' : 'Confira se ele descarrega por completo antes de cada medida.'}`, `The capacitor was ${e} µF and one of the readings gave ${ruim}. ${ruim > e * 2 ? 'Are you timing up to nearly 5 V? τ is the time to 63.2%.' : 'Check that it discharges completely before each measurement.'}`] : null; } },
        { nome: ['Capacitor de 100 µF', 'A 100 µF capacitor'], cfg: () => ({ dur: 7000, volta: 100, cap: 1e-4, ...mundoCap([[0, 1e-4]], 3) }), confere: r => { const c = r.linhas.map(leC).filter(x => x != null); if (!c.length) return ['Com 100 µF não saiu nenhuma medida. O tempo de 1 s cabe nas suas variáveis?', 'With 100 µF no measurement came out. Does a 1 s time fit in your variables?']; const x = c.find(v => Math.abs(v / 100 - 1) > .05); return x != null ? [`O capacitor era de 100 µF e o medidor disse ${x}. Tempos longos não cabem num int do Uno, e a descarga também precisa de mais tempo.`, `The capacitor was 100 µF and the meter said ${x}. Long times do not fit in a Uno int, and discharging also needs more time.`] : null; } },
        { nome: ['Peça trocada no meio', 'Part swapped midway'], cfg: S => { const a = S.um([10, 22]) * 1e-6, b = S.um([1, 3.3]) * 1e-6; return { dur: 8000, volta: 100, caps: [a, b], ...mundoCap([[0, a], [4000, b]], 0) }; }, confere: r => { const f = t => r.linhas.filter(l => t(l.t / 1000)).map(leC).filter(x => x != null); const x = f(t => t < 3900).at(-1), y = f(t => t > 6000).at(-1); const [a, b] = r.cfg.caps.map(z => z * 1e6); if (x == null || Math.abs(x / a - 1) > .05) return [`A primeira peça era de ${a.toFixed(1)} µF e a medida foi ${x ?? 'nenhuma'}.`, `The first part was ${a.toFixed(1)} µF and the reading was ${x ?? 'none'}.`]; return y == null || Math.abs(y / b - 1) > .05 ? [`Depois da troca, a peça era de ${b.toFixed(1)} µF e a medida foi ${y ?? 'nenhuma'}.`, `After the swap, the part was ${b.toFixed(1)} µF and the reading was ${y ?? 'none'}.`] : null; } },
      ],
      tipicos: [{ troca: [['< 647', '< 1010']], diz: '63,2%' }, { troca: [['unsigned long tempo', 'int tempo']], diz: 'e uma das medidas' }, { troca: [['  pinMode(DESCARGA, INPUT);\n', '']], diz: 'ficou preso' }, { troca: [['println("uF")', 'println("")']], diz: 'formato' }],
      certo: ['Você construiu um capacímetro. O mesmo truque, medir o tempo de carga, está dentro de telas sensíveis ao toque e de sensores de umidade do solo capacitivos.', 'You built a capacitance meter. The same trick, timing a charge, is inside touch screens and capacitive soil moisture sensors.'],
      dicas: [['63,2% de 1024 leituras é 647.', '63.2% of 1024 readings is 647.'], ['C = τ ÷ R. Com o tempo em µs e R em ohms, o resultado já sai em µF. Confira com um caso conhecido: 4,7 µF levam 47 ms.', 'C = τ ÷ R. With time in µs and R in ohms, the result is already in µF. Check with a known case: 4.7 µF take 47 ms.'], ['Use `micros()` numa `unsigned long` e espere com `while (analogRead(A0) < 647) { }`.', 'Use `micros()` in an `unsigned long` and wait with `while (analogRead(A0) < 647) { }`.']] },
  ],
  fim: {
    limites: ['Capacitor eletrolítico tem tolerância de 20% e polaridade: ligado ao contrário, ele pode estourar. O filtro RC simples também não segura cargas pesadas; para isso há amplificadores e conversores próprios.', 'Electrolytic capacitors have 20% tolerance and polarity: connected backwards, they can burst. A simple RC filter also cannot drive heavy loads; amplifiers and dedicated converters exist for that.'],
    trabalho: ['Em placas profissionais há um capacitor de 100 nF por pino de alimentação de cada chip. Quando uma leitura falha só às vezes, conferir o desacoplamento é um dos primeiros passos.', 'Professional boards have one 100 nF capacitor per supply pin of every chip. When a reading fails only sometimes, checking the decoupling is one of the first steps.'],
    ponte: ['O capacímetro quase falhou por causa de um `int`. A próxima missão é sobre os números que dão a volta.', 'The capacitance meter nearly failed because of an `int`. The next mission is about numbers that wrap around.'],
  },
};
