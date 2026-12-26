// a05 · Botão sem quique: estado estável, ruído, clique curto, longo, duplo e dois botões ao mesmo tempo
import { trocas, em } from '../../js/avesso/corretor.js';
const G = (a, b) => [a, b];
const lento = r => r.maiorVolta > 5 ? [`O loop chegou a ficar ${Math.round(r.maiorVolta)} ms parado. Enquanto isso a placa não enxerga nada: troque a espera por uma conta com millis().`, `The loop stood still for ${Math.round(r.maiorVolta)} ms. Meanwhile the board sees nothing: replace the wait with a millis() calculation.`] : null;
const nomes = { simples: 's', single: 's', duplo: 'd', double: 'd', longo: 'l', long: 'l', curto: 's', short: 's' };
const palavra = { s: ['simples', 'single'], d: ['duplo', 'double'], l: ['longo', 'long'] };
const le = l => { const m = l.txt.trim().toLowerCase().match(/^(?:(\d):)?(\w+)$/); return m && nomes[m[2]] ? { b: m[1] || '', k: nomes[m[2]], t: l.t / 1000 } : null; };
// quer: [[botão, tipo, de ms, até ms]...]
const confere = (r, quer, P = palavra) => {
  const l = r.linhas.map(x => [x, le(x)]); const est = l.find(([, y]) => !y); if (est) return [`A linha "${est[0].txt.trim()}" não está no formato pedido.`, `The line "${est[0].txt.trim()}" is not in the requested form.`];
  const v = l.map(x => x[1]);
  for (const [b, k, a, z] of quer) {
    const i = v.findIndex(x => x.b === b && x.t >= a - 5 && x.t <= z);
    const q = b ? [`botão ${b}, `, `button ${b}, `] : ['', ''];
    if (i < 0) { const o = v.find(x => x.b === b && x.k === k); return o && o.t < a ? [`O aviso "${P[k][0]}" (${q[0]}${Math.round(o.t)} ms) saiu cedo demais: ainda não dava para saber.`, `The "${P[k][1]}" notice (${q[1]}${Math.round(o.t)} ms) came too early: it was not possible to know yet.`] : [`Faltou "${P[k][0]}" (${q[0]}entre ${Math.round(a)} e ${Math.round(z)} ms).${k === 'l' ? ' O longo deve sair com o botão ainda apertado.' : ''}`, `"${P[k][1]}" is missing (${q[1]}between ${Math.round(a)} and ${Math.round(z)} ms).${k === 'l' ? ' The long one must come out with the button still held.' : ''}`]; }
    if (v[i].k !== k) return [`Era "${P[k][0]}" (${q[0]}perto de ${Math.round(a)} ms) e saiu "${P[v[i].k][0]}".`, `It was "${P[k][1]}" (${q[1]}near ${Math.round(a)} ms) and "${P[v[i].k][1]}" came out.`];
    v.splice(i, 1);
  }
  return v.length ? [`Saiu um "${P[v[0].k][0]}" a mais em ${Math.round(v[0].t)} ms.`, `An extra "${P[v[0].k][1]}" came out at ${Math.round(v[0].t)} ms.`] : null;
};
const PC = { s: ['curto', 'short'], l: ['longo', 'long'], d: ['duplo', 'double'] };
export default {
  id: 'a05', n: 5, mundo: 4, min: 50, peca: 'botao',
  titulo: ['Um botão de confiança', 'A button you can trust'],
  resumo: ['Do contato que quica a um botão que distingue clique simples, duplo e longo, sem travar o programa.', 'From a bouncing contact to a button that tells single, double and long clicks apart without stalling the program.'],
  caso: [
    ['O contador de visitantes da trilha tem um botão grande: cada pessoa aperta uma vez. No domingo ele marcou **1 312**; o guarda-parque contou **640**.', 'The trail visitor counter has a large button: each person presses it once. On Sunday it showed **1,312**; the ranger counted **640**.'],
    ['Ligado ao osciloscópio, um aperto só mostra várias subidas e descidas em poucos milissegundos. E, quando o portão elétrico passa perto, aparece um pulso sem ninguém ter tocado.', 'On the oscilloscope, a single press shows several rises and falls within a few milliseconds. And when the electric gate runs nearby, a pulse appears without anyone touching it.'],
  ],
  licao: [
    { h: ['O nível só vale quando para quieto', 'A level only counts once it settles'],
      p: [
        ['O contato metálico abre e fecha algumas vezes antes de assentar. Um filtro simples guarda a **última leitura crua** e o instante em que ela mudou. Se ela passar **20 ms** sem mudar, vira o **estado confirmado**.', 'The metal contact opens and closes a few times before settling. A simple filter keeps the **last raw reading** and the instant it changed. If it goes **20 ms** without changing, it becomes the **confirmed state**.'],
        ['A ação acontece na **mudança** do estado confirmado, uma única vez, e nunca enquanto o botão está parado.', 'The action happens when the confirmed state **changes**, only once, and never while the button is still.'],
      ],
      lado: { codigo: 'int cru = digitalRead(2);\nif (cru != ultimo) { ultimo = cru; mudou = millis(); }\nif (millis() - mudou >= 20 && cru != estado) {\n  estado = cru;\n  if (estado == LOW) apertou();\n}', codigoEn: 'int raw = digitalRead(2);\nif (raw != last) { last = raw; changed = millis(); }\nif (millis() - changed >= 20 && raw != state) {\n  state = raw;\n  if (state == LOW) pressed();\n}' } },
    { h: ['Por que não basta ignorar por um tempo', 'Why ignoring for a while is not enough'],
      p: [
        ['Outra receita comum é aceitar a primeira descida e ignorar as próximas por 50 ms. Ela responde na hora e resolve o quique. Mas aceita também um **ruído de 1 ms** como se fosse gente.', 'Another common recipe accepts the first fall and ignores the rest for 50 ms. It responds instantly and solves bounce. But it also accepts a **1 ms noise spike** as if it were a person.'],
        ['Exigir estabilidade rejeita os dois, e custa um atraso de 20 ms que ninguém sente.', 'Requiring stability rejects both, at the cost of a 20 ms delay nobody feels.'],
      ],
      lado: { fig: { tipo: 'sinal', ondas: [{ pontos: [1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1], rotulo: 'D2' }, { pontos: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], rotulo: 'OK' }], legenda: '20 ms' } } },
    { h: ['Clique duplo é uma decisão adiada', 'A double click is a postponed decision'],
      p: [
        ['Ao soltar o botão pela primeira vez, ainda não dá para saber se vem outro clique. O programa espera uma **janela** (300 ms é comum) e só então declara "simples".', 'When the button is first released, you cannot yet know whether another click is coming. The program waits for a **window** (300 ms is common) and only then declares "single".'],
        ['O longo se decide com o botão ainda apertado, e precisa cancelar o clique que viria ao soltar. Com dois botões, cada um tem o seu próprio conjunto de variáveis: um `struct` cai bem.', 'The long press is decided while the button is still held, and must cancel the click that would come on release. With two buttons, each has its own set of variables: a `struct` fits well.'],
      ],
      lado: { tabela: [[['Aviso', 'Notice'], ['Quando dá para saber', 'When you can know']], [['longo', 'long'], ['800 ms apertado', '800 ms held']], [['duplo', 'double'], ['no segundo aperto', 'on the second press']], [['simples', 'single'], ['300 ms depois de soltar', '300 ms after release']]] } },
  ],
  etapas: [
    { id: 'e1', tipo: 'sketch', placa: 'uno', titulo: ['Um aperto, uma troca', 'One press, one toggle'],
      texto: [['O botão está entre o pino **2** e o GND. Cada aperto troca o LED do pino **8**: apagado, aceso, apagado... O contato quica por até **15 ms**.', 'The button sits between pin **2** and GND. Each press toggles the LED on pin **8**: off, on, off... The contact bounces for up to **15 ms**.'], ['Não use `delay`: na próxima etapa o loop terá mais o que fazer. O LED deve reagir em até **60 ms**.', 'Do not use `delay`: in the next step the loop will have more to do. The LED must react within **60 ms**.']],
      sinais: [['d2', ['botão (2)', 'button (2)']], [8, ['LED (8)', 'LED (8)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'botao' }, { pino: '8', peca: 'led' }] },
      mundo: () => ({ pecas: [{ t: 'led', pino: 8, r: 330 }] }),
      inicio: `const int BOTAO = 2;
const int LED = 8;
bool aceso = false;

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) {
    aceso = !aceso;
    digitalWrite(LED, aceso);
  }
}
`,
      solucao: `const int BOTAO = 2;
const int LED = 8;
bool aceso = false;
int estado = HIGH;
int ultimo = HIGH;
unsigned long mudou = 0;

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
}

void loop() {
  int cru = digitalRead(BOTAO);
  if (cru != ultimo) {
    ultimo = cru;
    mudou = millis();
  }
  if (millis() - mudou >= 20 && cru != estado) {
    estado = cru;
    if (estado == LOW) {
      aceso = !aceso;
      digitalWrite(LED, aceso);
    }
  }
}
`,
      outras: [`int conta = 0; bool apertado = false; bool led = false; unsigned long t = 0;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(8, OUTPUT); }
void loop() {
  if (millis() == t) return;
  t = millis();
  if (digitalRead(2) == LOW) { if (conta < 30) conta++; } else if (conta > 0) conta--;
  if (conta == 30 && !apertado) { apertado = true; led = !led; digitalWrite(8, led); }
  if (conta == 0) apertado = false;
}
`],
      provas: [
        { nome: ['Um aperto acende', 'One press lights it'], cfg: S => ({ dur: 1500, volta: 100, pecas: [{ t: 'led', pino: 8, r: 330 }, { t: 'botao', pino: 2, toques: [G(300, 700)], sem: S.int(1, 9) }] }), confere: r => { const s = trocas(r, 8).filter(([t]) => t > 100); if (!s.length) return ['O LED não mudou com o aperto.', 'The LED did not change with the press.']; if (s.length > 1) return [`Um aperto só trocou o LED ${s.length} vezes. ${s.length > 20 ? 'Enquanto o botão fica apertado o loop troca sem parar: aja só na mudança.' : 'O quique passou: espere o nível ficar parado.'}`, `A single press toggled the LED ${s.length} times. ${s.length > 20 ? 'While the button is held the loop toggles nonstop: act only on the change.' : 'Bounce got through: wait for the level to settle.'}`]; return s[0][0] > 365 ? [`O LED demorou ${Math.round(s[0][0] - 300)} ms para reagir.`, `The LED took ${Math.round(s[0][0] - 300)} ms to react.`] : lento(r); } },
        { nome: ['Cinco apertos seguidos', 'Five presses in a row'], cfg: S => ({ dur: 3000, volta: 100, pecas: [{ t: 'led', pino: 8, r: 330 }, { t: 'botao', pino: 2, sem: S.int(1, 9), toques: [0, 1, 2, 3, 4].map(i => G(200 + i * 400, 200 + i * 400 + S.int(90, 220))) }] }), confere: r => { const n = trocas(r, 8).filter(([t]) => t > 100).length; return n !== 5 ? [`Foram 5 apertos e o LED trocou ${n} vezes.`, `There were 5 presses and the LED toggled ${n} times.`] : em(r, 8, 2900) !== 1 ? ['Depois de 5 apertos o LED devia estar aceso.', 'After 5 presses the LED should be on.'] : lento(r); } },
      ],
      tipicos: [{ troca: [['millis() - mudou >= 20 && ', '']], diz: 'O quique passou' }, { codigo: 'bool a = false;\nvoid setup() { pinMode(2, INPUT_PULLUP); pinMode(8, OUTPUT); }\nvoid loop() {\n  if (digitalRead(2) == LOW) { a = !a; digitalWrite(8, a); delay(30); while (digitalRead(2) == LOW) { } delay(30); }\n}\n', diz: 'parado' }, { troca: [['pinMode(BOTAO, INPUT_PULLUP);', 'pinMode(BOTAO, INPUT);']], diz: 'solto' }],
      certo: ['O padrão "leitura crua, instante da mudança, estado confirmado" vai com você para qualquer placa.', 'The "raw reading, instant of change, confirmed state" pattern goes with you to any board.'],
      dicas: [['São três memórias: a última leitura crua, quando ela mudou e o estado já confirmado.', 'You need three memories: the last raw reading, when it changed, and the already confirmed state.'], ['Só troque o LED dentro do `if` em que o estado confirmado muda para LOW.', 'Only toggle the LED inside the `if` where the confirmed state changes to LOW.']] },
    { id: 'e2', tipo: 'numeros', titulo: ['Leia a captura', 'Read the capture'],
      texto: [['Um analisador lógico registrou as bordas de um aperto, em ms. O sinal ficou parado depois da última.', 'A logic analyser recorded the edges of one press, in ms. The signal stayed still after the last one.'], ['`0,0 · 0,4 · 1,9 · 2,3 · 5,7 · 6,1 · 8,2`', '`0.0 · 0.4 · 1.9 · 2.3 · 5.7 · 6.1 · 8.2`']],
      campos: [
        { rotulo: ['Quanto durou o quique', 'How long the bounce lasted'], un: 'ms', r: 8.2, tol: .05, erros: [[2.1, ['Esse é só o último intervalo. Conte da primeira à última borda.', 'That is only the last interval. Count from the first to the last edge.']]] },
        { rotulo: ['Maior silêncio entre duas bordas', 'Longest silence between two edges'], un: 'ms', r: 3.4, tol: .05, erros: [[8.2, ['Esse é o total. Procure o maior intervalo entre bordas vizinhas.', 'That is the total. Look for the largest gap between neighbouring edges.']], [2.1, ['Há um intervalo maior no meio: compare 2,3 e 5,7.', 'There is a larger gap in the middle: compare 2.3 and 5.7.']]] },
        { rotulo: ['Com janela de 10 ms, o estado confirma em', 'With a 10 ms window, the state is confirmed at'], un: 'ms', r: 18.2, tol: .1, erros: [[10, ['O relógio recomeça a cada borda. Conte os 10 ms a partir da última.', 'The clock restarts at every edge. Count the 10 ms from the last one.']]] },
        { rotulo: ['Aperto mais curto que uma janela de 10 ms ainda confirma, sem quique', 'Shortest press a 10 ms window still confirms, without bounce'], un: 'ms', r: 10, tol: .5, erros: [[18.2, ['Sem quique, basta o nível ficar parado durante a janela.', 'Without bounce, the level only has to stay still for the window.']]] },
      ],
      certo: ['O filtro de estabilidade precisa vencer o maior silêncio (3,4 ms), e não a duração toda. Mesmo assim, 20 ms dão folga para o botão envelhecer.', 'The stability filter has to outlast the longest silence (3.4 ms) rather than the whole duration. Even so, 20 ms leaves room for the button to age.'],
      dicas: [['Subtraia cada borda da anterior: 0,4; 1,5; 0,4; 3,4...', 'Subtract each edge from the previous one: 0.4; 1.5; 0.4; 3.4...'], ['A confirmação acontece na última borda mais a janela.', 'Confirmation happens at the last edge plus the window.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', titulo: ['Conte pessoas, ignore o portão', 'Count people, ignore the gate'],
      texto: [['O portão elétrico injeta pulsos de **1 a 6 ms** no fio do botão. Este contador usa a receita de "ignorar por 50 ms" e conta o ruído. Conserte: cada aperto de verdade imprime uma linha com o **total** (`1`, `2`, `3`...). O loop continua girando, sem parar para esperar o botão.', 'The electric gate injects **1 to 6 ms** pulses into the button wire. This counter uses the "ignore for 50 ms" recipe and counts the noise. Fix it: every real press prints one line with the **total** (`1`, `2`, `3`...). The loop keeps running, never stopping to wait for the button.']],
      sinais: [['d2', ['botão (2)', 'button (2)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'botao' }] },
      inicio: `const int BOTAO = 2;
unsigned long aceito = 0;
int ultimo = HIGH;
int total = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BOTAO, INPUT_PULLUP);
}

void loop() {
  int cru = digitalRead(BOTAO);
  if (cru == LOW && ultimo == HIGH && millis() - aceito > 50) {
    aceito = millis();
    total++;
    Serial.println(total);
  }
  ultimo = cru;
}
`,
      solucao: `const int BOTAO = 2;
unsigned long mudou = 0;
int ultimo = HIGH;
int estado = HIGH;
int total = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BOTAO, INPUT_PULLUP);
}

void loop() {
  int cru = digitalRead(BOTAO);
  if (cru != ultimo) { mudou = millis(); ultimo = cru; }
  if (cru != estado && millis() - mudou >= 20) {
    estado = cru;
    if (estado == LOW) {
      total++;
      Serial.println(total);
    }
  }
}
`,
      provas: [
        { nome: ['Só apertos de verdade', 'Only real presses'], cfg: S => ({ dur: 2500, volta: 100, n: 3, pecas: [{ t: 'sinal', pino: 2, ini: 1, bordas: pessoas(S, [300, 900, 1500], []) }] }), confere: conta },
        { nome: ['Portão passando', 'Gate running'], cfg: S => ({ dur: 3500, volta: 100, n: 2, pecas: [{ t: 'sinal', pino: 2, ini: 1, bordas: pessoas(S, [600, 2200], [200, 260, 1200, 1500, 1540, 2900]) }] }), confere: conta },
        { nome: ['Ruído com o botão apertado', 'Noise while the button is held'], cfg: S => ({ dur: 2500, volta: 100, n: 1, pecas: [{ t: 'sinal', pino: 2, ini: 1, bordas: [[400, 0], [400.6, 1], [401.5, 0], ...[600, 780, 1000].flatMap(t => [[t, 1], [t + S.int(1, 6), 0]]), [1500, 1]] }] }), confere: conta },
      ],
      tipicos: [{ troca: [['>= 20', '>= 3']], diz: 'ruído' }, { troca: [['    if (estado == LOW) {', '    {']], diz: 'pessoa(s)' }, { troca: [['>= 20', '>= 200']], diz: 'pessoa(s)' }],
      certo: ['Agora o guarda-parque e o contador concordam. No fio longo de verdade, um capacitor e um cabo blindado ajudam antes de o ruído chegar ao pino.', 'Now the ranger and the counter agree. On a real long wire, a capacitor and shielded cable help before the noise reaches the pin.'],
      dicas: [['O ruído mais longo tem 6 ms. A janela precisa passar disso com folga e continuar menor que um aperto rápido (uns 60 ms).', 'The longest noise is 6 ms. The window must exceed that comfortably and stay below a quick press (about 60 ms).'], ['Um pulso de ruído muda a leitura crua e volta: o relógio recomeça e o estado confirmado não muda.', 'A noise pulse changes the raw reading and returns: the clock restarts and the confirmed state does not change.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', titulo: ['Curto ou longo', 'Short or long'],
      texto: [['Imprima `«curto|short»` ao **soltar** um aperto com menos de **800 ms**. Imprima `«longo|long»` assim que completar **800 ms**, com o botão ainda apertado. Um longo não imprime curto ao soltar. O loop continua girando enquanto o botão está apertado.', 'Print `«curto|short»` on **release** of a press shorter than **800 ms**. Print `«longo|long»` as soon as **800 ms** complete, with the button still held. A long press prints no short on release. The loop keeps running while the button is held.']],
      sinais: [['d2', ['botão (2)', 'button (2)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'botao' }] },
      inicio: `const int BOTAO = 2;
int ultimo = HIGH, estado = HIGH;
unsigned long mudou = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BOTAO, INPUT_PULLUP);
}

void loop() {
  int cru = digitalRead(BOTAO);
  if (cru != ultimo) { mudou = millis(); ultimo = cru; }
  if (cru != estado && millis() - mudou >= 20) {
    estado = cru;
    // «aqui o estado confirmado acabou de mudar|here the confirmed state has just changed»
  }
}
`,
      solucao: `const int BOTAO = 2;
int ultimo = HIGH, estado = HIGH;
unsigned long mudou = 0;
unsigned long desde = 0;
bool jaFoi = false;

void setup() {
  Serial.begin(115200);
  pinMode(BOTAO, INPUT_PULLUP);
}

void loop() {
  int cru = digitalRead(BOTAO);
  if (cru != ultimo) { mudou = millis(); ultimo = cru; }
  if (cru != estado && millis() - mudou >= 20) {
    estado = cru;
    if (estado == LOW) {
      desde = millis();
      jaFoi = false;
    } else if (!jaFoi) {
      Serial.println("«curto|short»");
    }
  }
  if (estado == LOW && !jaFoi && millis() - desde >= 780) {
    jaFoi = true;
    Serial.println("«longo|long»");
  }
}
`,
      provas: [
        { nome: ['Dois curtos', 'Two short ones'], cfg: S => { const a = S.int(80, 400), b = S.int(400, 700); return { dur: 2500, volta: 100, q: [['', 's', 300 + a, 380 + a], ['', 's', 1200 + b, 1280 + b]], pecas: [{ t: 'botao', pino: 2, sem: S.int(1, 9), toques: [G(300, 300 + a), G(1200, 1200 + b)] }] }; }, confere: r => confere(r, r.cfg.q, PC) || lento(r) },
        { nome: ['Um longo', 'A long one'], cfg: S => ({ dur: 3000, volta: 100, pecas: [{ t: 'botao', pino: 2, sem: S.int(1, 9), toques: [G(300, 300 + S.int(1300, 2000))] }] }), confere: r => confere(r, [['', 'l', 1070, 1180]], PC) || lento(r) },
        { nome: ['Misturados', 'Mixed'], cfg: S => ({ dur: 5000, volta: 100, pecas: [{ t: 'botao', pino: 2, sem: S.int(1, 9), toques: [G(200, 1500), G(2000, 2150), G(2600, 3900), G(4300, 4400)] }] }), confere: r => confere(r, [['', 'l', 970, 1080], ['', 's', 2150, 2230], ['', 'l', 3370, 3480], ['', 's', 4400, 4480]], PC) || lento(r) },
      ],
      tipicos: [{ troca: [['      jaFoi = false;\n', '']], diz: 'Faltou' }, { troca: [['} else if (!jaFoi) {', '} else {']], diz: 'a mais' }, { troca: [['    } else if (!jaFoi) {\n      Serial.println("«curto|short»");', '    } else if (millis() - desde < 780) {\n      Serial.println("«curto|short»");\n    } else {\n      Serial.println("«longo|long»");'], ['  if (estado == LOW && !jaFoi && millis() - desde >= 780) {\n    jaFoi = true;\n    Serial.println("«longo|long»");\n  }\n', '']], diz: 'ainda apertado' }],
      certo: ['Sair durante o aperto dá retorno imediato a quem segura. Celulares e controles fazem assim.', 'Firing during the press gives immediate feedback to whoever is holding. Phones and remotes do the same.'],
      dicas: [['Guarde `desde` quando o estado confirma o aperto e uma marca `jaFoi` para o longo sair uma vez só.', 'Store `since` when the state confirms the press, and a `done` flag so the long one fires only once.'], ['O teste do longo fica fora do `if` da mudança: ele acontece com o botão parado.', 'The long-press test sits outside the change `if`: it happens while the button is still.']] },
    { id: 'e5', tipo: 'sketch', placa: 'uno', final: true, titulo: ['Dois botões, três gestos', 'Two buttons, three gestures'],
      texto: [['O painel novo tem o botão **1 no pino 2** e o botão **2 no pino 3**, ambos ao GND. Para cada gesto, imprima `1:«simples|single»`, `1:«duplo|double»`, `1:«longo|long»`, e o mesmo com `2:`.', 'The new panel has button **1 on pin 2** and button **2 on pin 3**, both to GND. For each gesture, print `1:«simples|single»`, `1:«duplo|double»`, `1:«longo|long»`, and the same with `2:`.'], ['**Longo**: 800 ms apertado, avisado na hora. **Duplo**: segundo aperto em até 300 ms depois de soltar. **Simples**: nenhum segundo aperto nesses 300 ms. Os botões podem ser usados ao mesmo tempo.', '**Long**: held 800 ms, announced immediately. **Double**: second press within 300 ms of release. **Single**: no second press in those 300 ms. The buttons may be used at the same time.']],
      sinais: [['d2', ['botão 1 (2)', 'button 1 (2)']], ['d3', ['botão 2 (3)', 'button 2 (3)']]], fig: { tipo: 'arduino', ligacoes: [{ pino: '2', peca: 'botao', nome: 'S1' }, { pino: '3', peca: 'botao', nome: 'S2' }] },
      inicio: `void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
}

void loop() {
}
`,
      solucao: `struct Botao {
  int pino;
  int ultimo = HIGH;
  int estado = HIGH;
  unsigned long mudou = 0;
  unsigned long desde = 0;
  int cliques = 0;
  bool longo = false;
};
Botao bs[2];

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 2; i++) {
    bs[i].pino = 2 + i;
    pinMode(bs[i].pino, INPUT_PULLUP);
  }
}

void avisa(int i, const char* gesto) {
  Serial.print(i + 1);
  Serial.print(":");
  Serial.println(gesto);
}

void cuida(int i, Botao &b) {
  unsigned long agora = millis();
  int cru = digitalRead(b.pino);
  if (cru != b.ultimo) { b.ultimo = cru; b.mudou = agora; }
  if (cru != b.estado && agora - b.mudou >= 20) {
    b.estado = cru;
    b.desde = agora;
    if (cru == LOW) {
      b.longo = false;
      b.cliques++;
      if (b.cliques == 2) { avisa(i, "«duplo|double»"); b.longo = true; b.cliques = 0; }
    }
  }
  if (b.estado == LOW && !b.longo && agora - b.desde >= 780) {
    b.longo = true;
    b.cliques = 0;
    avisa(i, "«longo|long»");
  }
  if (b.estado == HIGH && b.cliques == 1 && agora - b.desde >= 300) {
    b.cliques = 0;
    avisa(i, "«simples|single»");
  }
}

void loop() {
  for (int i = 0; i < 2; i++) cuida(i, bs[i]);
}
`,
      provas: [
        { nome: ['Os três gestos no botão 1', 'All three gestures on button 1'], cfg: S => { const a = S.int(80, 200), g = S.int(90, 220); return { dur: 6000, volta: 100, q: [['1', 's', 300 + a + 280, 300 + a + 400], ['1', 'd', 1500 + a + g - 5, 1500 + 2 * a + g + 80], ['1', 'l', 3770, 3900]], pecas: [{ t: 'botao', pino: 2, sem: S.int(1, 9), toques: [G(300, 300 + a), G(1500, 1500 + a), G(1500 + a + g, 1500 + 2 * a + g), G(3000, 4300)] }, { t: 'botao', pino: 3, toques: [] }] }; }, confere: r => confere(r, r.cfg.q) || lento(r) },
        { nome: ['Dois simples separados', 'Two separate singles'], cfg: S => { const g = S.int(480, 600); return { dur: 2500, volta: 100, q: [['2', 's', 680, 800], ['2', 's', 400 + g + 380, 400 + g + 500]], pecas: [{ t: 'botao', pino: 2, toques: [] }, { t: 'botao', pino: 3, sem: S.int(1, 9), toques: [G(300, 400), G(400 + g, 500 + g)] }] }; }, confere: r => confere(r, r.cfg.q) || lento(r) },
        { nome: ['Os dois ao mesmo tempo', 'Both at the same time'], cfg: S => ({ dur: 3000, volta: 100, pecas: [{ t: 'botao', pino: 2, sem: S.int(1, 9), toques: [G(300, 1700)] }, { t: 'botao', pino: 3, sem: S.int(1, 9), toques: [G(400, 500), G(650, 760), G(1500, 1620)] }] }), confere: r => confere(r, [['2', 'd', 645, 840], ['1', 'l', 1070, 1200], ['2', 's', 1900, 2020]]) || lento(r) },
        { nome: ['Longo não vira clique', 'A long press is no click'], cfg: S => ({ dur: 4500, volta: 100, pecas: [{ t: 'botao', pino: 2, sem: S.int(1, 9), toques: [G(200, 1400), G(1550, 1660)] }, { t: 'botao', pino: 3, toques: [] }] }), confere: r => confere(r, [['1', 'l', 970, 1100], ['1', 's', 1940, 2060]]) || lento(r) },
      ],
      tipicos: [{ troca: [['    b.cliques = 0;\n    avisa(i, "«longo|long»");', '    avisa(i, "«longo|long»");']], diz: 'a mais' }, { troca: [['agora - b.desde >= 300', 'agora - b.desde >= 50']], diz: 'cedo demais' }, { troca: [['  for (int i = 0; i < 2; i++) cuida(i, bs[i]);', '  cuida(0, bs[0]);']], diz: 'Faltou' }, { troca: [['void cuida(int i, Botao &b) {', 'void cuida(int i, Botao b) {']], diz: 'Faltou' }],
      certo: ['Um `struct` por botão, uma função para todos: o terceiro botão custa uma linha. Esse código pode virar uma biblioteca sua.', 'One `struct` per button, one function for all: a third button costs one line. This code can become your own library.'],
      dicas: [['Junte no `struct` tudo que era variável global na etapa anterior e escreva uma função que recebe `Botao &b`. Sem o `&`, ela mexe numa cópia.', 'Gather in the `struct` everything that was a global in the previous step and write a function that takes `Botao &b`. Without the `&`, it works on a copy.'], ['Conte os apertos em `cliques`. Chegou a 2: duplo. Ficou em 1 e passaram 300 ms soltos: simples.', 'Count presses in `clicks`. Reached 2: double. Stayed at 1 and 300 ms passed released: single.'], ['Ao avisar um longo ou um duplo, zere `cliques` para o soltar não contar de novo.', 'When announcing a long or a double, reset `clicks` so the release does not count again.']] },
  ],
  fim: {
    limites: ['Vinte milissegundos servem para botões comuns. Chaves industriais grandes podem quicar por mais tempo, e teclas de jogo usam janelas menores com sensores sem contato. Meça a sua.', 'Twenty milliseconds suits common buttons. Large industrial switches can bounce for longer, and gaming keys use shorter windows with contactless sensors. Measure yours.'],
    trabalho: ['Bibliotecas prontas, como Bounce2 e OneButton, fazem isto. Quem entende a máquina de estados por dentro consegue escolher a janela e achar o defeito quando elas não bastam.', 'Ready-made libraries such as Bounce2 and OneButton do this. Knowing the state machine inside lets you choose the window and find the fault when they are not enough.'],
    ponte: ['Um botão já tem estados. Um cruzamento inteiro também: ele é a próxima missão.', 'A button already has states. So does a whole crossing: that is the next mission.'],
  },
};
function pessoas(S, ap, ruido) { // apertos com quique e pulsos de ruído
  const o = []; for (const t of ap) { const d = S.int(90, 250); o.push([t, 0], [t + .8, 1], [t + 1.7, 0], [t + 3.1, 1], [t + 3.6, 0], [t + d, 1], [t + d + 1.2, 0], [t + d + 2, 1]); }
  for (const t of ruido) o.push([t, 0], [t + S.int(1, 6), 1]); return o.sort((a, b) => a[0] - b[0]);
}
function conta(r) {
  const l = r.linhas.map(x => +x.txt), n = r.cfg.n;
  if (l.some((x, i) => x !== i + 1)) return ['Cada linha deve trazer só o total, crescendo de 1 em 1.', 'Each line should show only the total, growing by 1.'];
  return l.length > n ? [`Apertaram ${n} pessoa(s) e o contador marcou ${l.length}. Algum ruído ou soltar entrou na conta.`, `${n} person(s) pressed and the counter showed ${l.length}. Some noise or release got counted.`] : l.length < n ? [`Apertaram ${n} pessoa(s) e o contador marcou ${l.length}. A janela está maior que um aperto rápido?`, `${n} person(s) pressed and the counter showed ${l.length}. Is the window longer than a quick press?`] : lento(r);
}
