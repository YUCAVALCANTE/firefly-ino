// a06 · O cruzamento: máquina de estados com tabela, pedido guardado, pisca, modo noturno e partida segura
import { fases } from '../../js/avesso/corretor.js';
const P = [12, 11, 10, 9, 8]; // vermelho, amarelo, verde, pedestre vermelho, pedestre verde
const NOME = { '00110': ['carros no verde', 'cars on green'], '01010': ['carros no amarelo', 'cars on yellow'], '10010': ['tudo vermelho', 'all red'], '10001': ['travessia aberta', 'crossing open'], '10000': ['pedestre piscando (apagado)', 'pedestrian blinking (off)'], '01000': ['só o amarelo', 'yellow only'], '00000': ['tudo apagado', 'everything off'] };
const G = '00110', Y = '01010', R = '10010', W = '10001', B = '10000', AP = '00000', AM = '01000';
const nm = v => NOME[v] || [`combinação ${v}`, `combination ${v}`];
const s1 = (x, en) => { const t = (x / 1000).toFixed(1); return en ? t : t.replace('.', ','); };
const inv = f => { const m = f.find(x => (x.v[2] === '1' || x.v[1] === '1') && x.v[4] === '1'); return m ? [`PERIGO em ${s1(m.a)} s: carros liberados com o pedestre no verde. Entre um e outro existe o tudo vermelho.`, `DANGER at ${s1(m.a, 1)} s: cars released while the pedestrian is on green. All red must come in between.`] : null; };
const semDelay = (r, m = 25) => r.maiorVolta > m ? [`O loop ficou ${Math.round(r.maiorVolta)} ms parado. Nesse tempo o botão e a Serial não são ouvidos.`, `The loop stood still for ${Math.round(r.maiorVolta)} ms. Meanwhile the button and Serial go unheard.`] : null;
// quer: [[fase, duração mín, máx]...]; a última pode ficar cortada pelo fim da simulação
const segue = (f, quer, desde = 0) => {
  const l = f.filter(x => x.b > desde + 5);
  for (let i = 0; i < quer.length; i++) {
    const [v, a, z] = quer[i], x = l[i]; if (!x) return [`Depois de "${nm(quer[i - 1]?.[0] || v)[0]}" devia vir "${nm(v)[0]}", e o programa parou de mudar.`, `After "${nm(quer[i - 1]?.[0] || v)[1]}" should come "${nm(v)[1]}", and the program stopped changing.`];
    if (x.v !== v) return [`Aos ${s1(x.a)} s devia estar "${nm(v)[0]}" e está "${nm(x.v)[0]}".`, `At ${s1(x.a, 1)} s it should be "${nm(v)[1]}" and it is "${nm(x.v)[1]}".`];
    const d = x.b - Math.max(x.a, desde), fim = i === l.length - 1; if (d > z || (!fim && d < a)) return [`"${nm(v)[0]}" durou ${s1(d)} s; o esperado ali era ${a === z ? s1(a) : `de ${s1(a)} a ${s1(z)}`} s.`, `"${nm(v)[1]}" lasted ${s1(d, 1)} s; the expected time there was ${a === z ? s1(a, 1) : `${s1(a, 1)} to ${s1(z, 1)}`} s.`];
  }
  return null;
};
const T = (v, ms) => [v, ms - 40, ms + 60];
const PISCA = [[W, 4400, 4600], [B, 440, 560], [W, 440, 560], [B, 440, 560], [W, 440, 560], [B, 440, 560]];
const MIOLO = [T(Y, 3000), T(R, 1000), T(W, 7000), T(R, 1000)], MIOLO2 = [T(Y, 3000), T(R, 1000), ...PISCA, T(R, 1000)];
const topo = `const int VERMELHO = 12, AMARELO = 11, VERDE = 10;
const int PED_VERMELHO = 9, PED_VERDE = 8;
const int BOTAO = 2;

void luzes(int v, int a, int g, int pv, int pg) {
  digitalWrite(VERMELHO, v);
  digitalWrite(AMARELO, a);
  digitalWrite(VERDE, g);
  digitalWrite(PED_VERMELHO, pv);
  digitalWrite(PED_VERDE, pg);
}
`;
const saidas = `  pinMode(VERMELHO, OUTPUT);
  pinMode(AMARELO, OUTPUT);
  pinMode(VERDE, OUTPUT);
  pinMode(PED_VERMELHO, OUTPUT);
  pinMode(PED_VERDE, OUTPUT);
`;
const base3 = `${topo}
enum Estado { LIVRE, ATENCAO, FECHA, TRAVESSIA, LIMPA };
Estado estado;
unsigned long desde;
bool pedido = false;

void entra(Estado novo) {
  estado = novo;
  desde = millis();
  switch (estado) {
    case LIVRE:     luzes(0, 0, 1, 1, 0); break;
    case ATENCAO:   luzes(0, 1, 0, 1, 0); break;
    case FECHA:     luzes(1, 0, 0, 1, 0); break;
    case TRAVESSIA: luzes(1, 0, 0, 0, 1); break;
    case LIMPA:     luzes(1, 0, 0, 1, 0); pedido = false; break;
  }
}

void setup() {
${saidas}  pinMode(BOTAO, INPUT_PULLUP);
  entra(LIVRE);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) pedido = true;
  unsigned long passou = millis() - desde;
  switch (estado) {
    case LIVRE:     if (pedido && passou >= 5000) entra(ATENCAO); break;
    case ATENCAO:   if (passou >= 3000) entra(FECHA); break;
    case FECHA:     if (passou >= 1000) entra(TRAVESSIA); break;
    case TRAVESSIA: if (passou >= 7000) entra(LIMPA); break;
    case LIMPA:     if (passou >= 1000) entra(LIVRE); break;
  }
}
`;
const pisca = base3.replace('    case TRAVESSIA: if (passou >= 7000) entra(LIMPA); break;', `    case TRAVESSIA:
      if (passou >= 7000) entra(LIMPA);
      else if (passou >= 4500) digitalWrite(PED_VERDE, ((passou - 4500) / 500) % 2);
      break;`);
const mundo = () => ({ volta: 1000, pecas: [...P.map((p, i) => ({ t: 'led', pino: p, r: 330, cor: ['vermelho', 'amarelo', 'verde', 'vermelho', 'verde'][i] })), { t: 'botao', pino: 2, toques: [] }] });
const bt = (S, toques) => [...mundo().pecas.slice(0, 5), { t: 'botao', pino: 2, sem: S.int(1, 9), toques }];
const sinais = [[12, ['vermelho', 'red']], [11, ['amarelo', 'yellow']], [10, ['verde', 'green']], [9, ['ped. vermelho', 'ped. red']], [8, ['ped. verde', 'ped. green']], ['d2', ['botão', 'button']]];
const fig = { tipo: 'arduino', ligacoes: [{ pino: '12', peca: 'led' }, { pino: '11', peca: 'led', cor: 'amarelo' }, { pino: '10', peca: 'led', cor: 'verde' }, { pino: '9', peca: 'led' }, { pino: '8', peca: 'led', cor: 'verde' }, { pino: '2', peca: 'botao' }] };
export default {
  id: 'a06', n: 6, mundo: 8, min: 55, peca: 'semaforo',
  titulo: ['O cruzamento da escola', 'The school crossing'],
  resumo: ['Uma máquina de estados com pedestre, pedido guardado, luz piscando e modo noturno, sem brecha para acidente.', 'A state machine with pedestrians, stored requests, a blinking light and night mode, with no gap for accidents.'],
  caso: [
    ['Em frente à escola, o semáforo antigo muda por tempo e ninguém respeita. A prefeitura quer um que feche **só quando alguém pede**, pisque antes de acabar a travessia e, de madrugada, fique no amarelo piscante.', 'In front of the school, the old traffic light changes on a timer and nobody respects it. The city wants one that closes **only when someone asks**, blinks before the crossing ends and, late at night, stays on flashing yellow.'],
    ['Há uma regra acima das outras: **carro e pedestre nunca recebem passagem ao mesmo tempo**, nem por um décimo de segundo.', 'One rule stands above the rest: **cars and pedestrians never get the right of way at the same time**, not even for a tenth of a second.'],
  ],
  licao: [
    { h: ['Desenhe os estados antes do código', 'Draw the states before the code'],
      p: [
        ['Um cruzamento está sempre em **um** estado de uma lista curta. Cada estado tem as suas luzes, a sua duração e um próximo. Escrito assim, "verde para os dois" nem existe na lista.', 'A crossing is always in **one** state from a short list. Each state has its lights, its duration and a next one. Written this way, "green for both" is not even on the list.'],
        ['Entre fechar para os carros e abrir para o pedestre há o **tudo vermelho**: um segundo para quem entrou no amarelo terminar de passar.', 'Between closing to cars and opening to pedestrians comes **all red**: one second for whoever entered on yellow to clear.'],
      ],
      lado: { tabela: [[['Estado', 'State'], ['Carros', 'Cars'], ['Pedestre', 'Pedestrian'], ['Dura', 'Lasts'], ['Depois', 'Next']], [['LIVRE', 'FREE'], ['verde', 'green'], ['vermelho', 'red'], '≥ 5 s', ['ATENÇÃO', 'CAUTION']], [['ATENÇÃO', 'CAUTION'], ['amarelo', 'yellow'], ['vermelho', 'red'], '3 s', ['FECHA', 'CLOSE']], [['FECHA', 'CLOSE'], ['vermelho', 'red'], ['vermelho', 'red'], '1 s', ['TRAVESSIA', 'CROSSING']], [['TRAVESSIA', 'CROSSING'], ['vermelho', 'red'], ['verde', 'green'], '7 s', ['LIMPA', 'CLEAR']], [['LIMPA', 'CLEAR'], ['vermelho', 'red'], ['vermelho', 'red'], '1 s', ['LIVRE', 'FREE']]] } },
    { h: ['Uma função para entrar', 'One function to enter'],
      p: [
        ['Concentre tudo que acontece **ao entrar** num estado numa função só: guardar o estado, zerar o relógio e acender as luzes. O `loop` fica com uma tarefa: decidir **quando sair**.', 'Gather everything that happens **on entering** a state in a single function: store the state, reset the clock and set the lights. The `loop` is left with one job: deciding **when to leave**.'],
        ['Sem isso, cada transição repete quatro linhas, e um dia alguém esquece a quarta.', 'Without it, every transition repeats four lines, and one day someone forgets the fourth.'],
      ],
      lado: { codigo: 'void entra(Estado novo) {\n  estado = novo;\n  desde = millis();\n  switch (estado) { /* luzes */ }\n}\n\n// no loop\ncase ATENCAO:\n  if (passou >= 3000) entra(FECHA);\n  break;', codigoEn: 'void enter(State next) {\n  state = next;\n  since = millis();\n  switch (state) { /* lights */ }\n}\n\n// in loop\ncase CAUTION:\n  if (elapsed >= 3000) enter(CLOSE);\n  break;' } },
    { h: ['Pedido é memória', 'A request is memory'],
      p: [
        ['A pessoa aperta por um instante e solta. Se o programa só olhar o botão quando já pode fechar, o pedido se perde. Guarde numa variável, `pedido = true`, e apague **depois de atender**.', 'People press for an instant and let go. If the program only looks at the button when it is allowed to close, the request is lost. Store it in a variable, `request = true`, and clear it **after serving**.'],
        ['Pela mesma razão, o loop não pode ter `delay`: durante a espera, ninguém ouve o botão.', 'For the same reason, the loop cannot contain `delay`: during the wait, nobody listens to the button.'],
      ],
      lado: { fig: { tipo: 'estados', nos: [['LIVRE', 'FREE'], ['ATENÇÃO', 'CAUTION'], ['TRAVESSIA', 'CROSSING']], setas: [[0, 1, ['pedido', 'request']], [1, 2, '4 s'], [2, 0, '8 s']] } } },
  ],
  etapas: [
    { id: 'e1', tipo: 'numeros', titulo: ['Quanto deve durar', 'How long should it last'],
      texto: [['O amarelo precisa dar tempo de reagir e frear: **t = 1 + v ÷ (2 × 2,8)**, com v em **m/s**, 1 s de reação e freada de 2,8 m/s². A rua tem **8 m** de largura.', 'Yellow must allow time to react and brake: **t = 1 + v ÷ (2 × 2.8)**, with v in **m/s**, 1 s of reaction and braking at 2.8 m/s². The street is **8 m** wide.']],
      campos: [
        { rotulo: ['Amarelo para uma via de 40 km/h', 'Yellow for a 40 km/h road'], un: 's', r: 2.98, tol: .06, erros: [[8.14, ['Você usou 40 sem converter. 40 km/h ÷ 3,6 = 11,1 m/s.', 'You used 40 without converting. 40 km/h ÷ 3.6 = 11.1 m/s.']], [1.98, ['Faltou somar 1 s de reação.', 'The 1 s of reaction was not added.']]] },
        { rotulo: ['Amarelo para uma via de 60 km/h', 'Yellow for a 60 km/h road'], un: 's', r: 3.98, tol: .06, erros: [[2.98, ['Esse é o de 40 km/h.', 'That is the 40 km/h one.']]] },
        { rotulo: ['Travessia de um adulto a 1,2 m/s', 'Crossing by an adult at 1.2 m/s'], un: 's', r: 6.67, tol: .07, erros: [[9.6, ['Tempo é distância dividida por velocidade.', 'Time is distance divided by speed.']]] },
        { rotulo: ['Travessia de uma pessoa idosa a 0,8 m/s', 'Crossing by an older person at 0.8 m/s'], un: 's', r: 10, tol: .1 },
      ],
      certo: ['O projeto segue com 3 s de amarelo e 7 s de travessia. Perto de um posto de saúde, 7 s seriam curtos: a conta de 0,8 m/s pede 10 s.', 'The project goes on with 3 s of yellow and a 7 s crossing. Near a health centre, 7 s would be short: the 0.8 m/s calculation asks for 10 s.'],
      dicas: [['Divida km/h por 3,6 para obter m/s.', 'Divide km/h by 3.6 to get m/s.'], ['11,1 ÷ 5,6 = 1,98; some 1 s.', '11.1 ÷ 5.6 = 1.98; add 1 s.']] },
    { id: 'e2', tipo: 'sketch', placa: 'uno', mundo, titulo: ['A sequência completa', 'The full sequence'],
      texto: [['Comece sem botão: o cruzamento repete a tabela da lição, com LIVRE durando exatos **5 s**. Este rascunho usa `delay`, esqueceu o tudo vermelho e liga as luzes erradas. Reescreva com estados.', 'Start without the button: the crossing repeats the lesson table, with FREE lasting exactly **5 s**. This draft uses `delay`, forgot all red and turns on the wrong lights. Rewrite it with states.']],
      sinais: sinais.slice(0, 5), fig,
      inicio: `${topo}
void setup() {
${saidas}}

void loop() {
  luzes(0, 0, 1, 1, 0);
  delay(5000);
  luzes(0, 1, 0, 0, 1);
  delay(3000);
  luzes(1, 0, 0, 0, 1);
  delay(7000);
}
`,
      solucao: base3.replace('bool pedido = false;\n', '').replace(' pedido = false;', '').replace('  if (digitalRead(BOTAO) == LOW) pedido = true;\n', '').replace('pedido && ', '').replace('  pinMode(BOTAO, INPUT_PULLUP);\n', ''),
      outras: [`struct Fase { byte luz[5]; unsigned int dura; };
const Fase FASES[] = {
  {{0, 0, 1, 1, 0}, 5000}, {{0, 1, 0, 1, 0}, 3000}, {{1, 0, 0, 1, 0}, 1000}, {{1, 0, 0, 0, 1}, 7000}, {{1, 0, 0, 1, 0}, 1000},
};
const byte PINOS[] = {12, 11, 10, 9, 8};
int f = 0;
unsigned long t0;
void acende() { for (int i = 0; i < 5; i++) digitalWrite(PINOS[i], FASES[f].luz[i]); }
void setup() { for (int i = 0; i < 5; i++) pinMode(PINOS[i], OUTPUT); acende(); t0 = millis(); }
void loop() {
  if (millis() - t0 >= FASES[f].dura) { t0 += FASES[f].dura; f = (f + 1) % 5; acende(); }
}
`],
      provas: [
        { nome: ['Nunca verde para os dois', 'Never green for both'], cfg: { dur: 36000 }, confere: r => inv(fases(r, P)) },
        { nome: ['Ordem e tempos da tabela', 'Order and times from the table'], cfg: { dur: 36000 }, confere: r => segue(fases(r, P), [T(G, 5000), ...MIOLO, T(G, 5000), ...MIOLO]) },
        { nome: ['Sem espera cega', 'No blind waiting'], cfg: { dur: 20000 }, confere: r => semDelay(r) },
      ],
      tipicos: [{ troca: [['case FECHA:     if (passou >= 1000) entra(TRAVESSIA)', 'case FECHA:     if (passou >= 0) entra(TRAVESSIA)']], diz: 'tudo vermelho' }, { troca: [['case ATENCAO:   luzes(0, 1, 0, 1, 0); break;', 'case ATENCAO:   luzes(0, 1, 0, 1, 0);']], diz: 'carros no amarelo' }, { troca: [['luzes(0, 1, 0, 1, 0)', 'luzes(0, 1, 0, 0, 1)']], diz: 'PERIGO' }],
      certo: ['A tabela virou código, linha por linha. Para mudar um tempo, você sabe exatamente onde mexer.', 'The table became code, line by line. To change a time, you know exactly where to go.'],
      dicas: [['Escreva `enum Estado { LIVRE, ATENCAO, FECHA, TRAVESSIA, LIMPA };` e a função `entra(novo)`.', 'Write `enum State { FREE, CAUTION, CLOSE, CROSSING, CLEAR };` and the function `enter(next)`.'], ['No loop, um `switch (estado)` com um `if` por caso. Não esqueça o `break`.', 'In loop, a `switch (state)` with one `if` per case. Do not forget the `break`.']] },
    { id: 'e3', tipo: 'sketch', placa: 'uno', mundo, titulo: ['Só fecha se alguém pedir', 'It only closes on request'],
      texto: [['O botão (pino **2**, ao GND) pede a travessia. Sem pedido, os carros ficam no verde. Com pedido, o verde ainda dura **no mínimo 5 s** contados do começo dele; passado isso, fecha logo.', 'The button (pin **2**, to GND) requests the crossing. With no request, cars stay on green. With a request, green still lasts **at least 5 s** from its start; past that, it closes right away.'], ['Um toque rápido não pode se perder. Pedido feito enquanto o pedestre já está passando não abre outra travessia. Adapte a sua solução anterior.', 'A quick tap must not be lost. A request made while pedestrians are already crossing does not open another one. Adapt your previous solution.']],
      sinais, fig, inicio: `${topo}
void setup() {
${saidas}  pinMode(BOTAO, INPUT_PULLUP);
  luzes(0, 0, 1, 1, 0);
}

void loop() {
}
`,
      solucao: base3,
      provas: [
        { nome: ['Sem pedido, segue verde', 'No request, stays green'], cfg: { dur: 30000 }, confere: r => segue(fases(r, P), [[G, 29000, 31000]]) },
        { nome: ['Toque rápido logo no começo', 'Quick tap right at the start'], cfg: S => ({ dur: 24000, pecas: bt(S, [[S.int(600, 3500), 0].map((x, i, a) => i ? a[0] + 70 : x)]) }), confere: r => { const f = fases(r, P); return inv(f) || segue(f, [T(G, 5000), ...MIOLO, [G, 5000, 9000]]); } },
        { nome: ['Pedido depois do verde mínimo', 'Request after the minimum green'], cfg: S => { const t = S.int(8000, 11000); return { dur: 27000, t, pecas: bt(S, [[t, t + 90]]) }; }, confere: r => { const f = fases(r, P); return inv(f) || segue(f, [[G, r.cfg.t - 5, r.cfg.t + 90], ...MIOLO, [G, 0, 9000]]); } },
        { nome: ['Pedido durante a travessia', 'Request during the crossing'], cfg: S => ({ dur: 32000, pecas: bt(S, [[2000, 2080], [S.int(11000, 14000), 14500]]) }), confere: r => { const f = fases(r, P), l = f.filter(x => x.v === W).length; return inv(f) || (l > 1 ? ['Quem já estava atravessando apertou o botão e abriu outra travessia. Apague o pedido quando ela terminar.', 'Someone already crossing pressed the button and opened another crossing. Clear the request when it ends.'] : segue(f, [T(G, 5000), ...MIOLO, [G, 10000, 16000]])); } },
        { nome: ['O segundo pedido também vale', 'The second request also counts'], cfg: S => ({ dur: 38000, pecas: bt(S, [[2000, 2080], [18500, 18580]]) }), confere: r => { const f = fases(r, P); return inv(f) || segue(f, [T(G, 5000), ...MIOLO, T(G, 5000), ...MIOLO]) || semDelay(r); } },
      ],
      tipicos: [{ troca: [['  if (digitalRead(BOTAO) == LOW) pedido = true;\n', '  pedido = digitalRead(BOTAO) == LOW;\n']], diz: 'carros no verde' }, { troca: [[' pedido = false; break;', ' break;']], diz: 'outra travessia' }, { troca: [['pedido && passou >= 5000', 'pedido']], diz: 'durou' }],
      certo: ['O pedido fica guardado, o verde mínimo protege o trânsito e ninguém atravessa duas vezes de graça.', 'The request is stored, the minimum green protects traffic and nobody gets a free second crossing.'],
      dicas: [['Leia o botão em toda volta do loop, fora do `switch`: apertou, `pedido = true`.', 'Read the button on every loop turn, outside the `switch`: pressed, `request = true`.'], ['Apague o pedido ao entrar em LIMPA, quando a travessia acabou de ser atendida.', 'Clear the request on entering CLEAR, when the crossing has just been served.']] },
    { id: 'e4', tipo: 'sketch', placa: 'uno', mundo, titulo: ['O aviso de que vai acabar', 'The warning that it is ending'],
      texto: [['Mantenha tudo da etapa anterior e mude a travessia de 7 s: o verde do pedestre fica fixo por **4,5 s** e depois pisca, **0,5 s apagado e 0,5 s aceso**, até completar 7 s. O vermelho dele só volta no tudo vermelho.', 'Keep everything from the previous step and change the 7 s crossing: the pedestrian green stays solid for **4.5 s** and then blinks, **0.5 s off and 0.5 s on**, until 7 s complete. Its red only returns at all red.']],
      sinais, fig, inicio: base3, solucao: pisca,
      outras: [base3.replace('    case TRAVESSIA: if (passou >= 7000) entra(LIMPA); break;', `    case TRAVESSIA:
      if (passou >= 7000) { entra(LIMPA); break; }
      if (passou < 4500) break;
      digitalWrite(PED_VERDE, passou % 1000 < 500 ? HIGH : LOW);
      break;`)],
      provas: [
        { nome: ['Pisca no fim da travessia', 'Blinks at the end of the crossing'], cfg: S => ({ dur: 23000, pecas: bt(S, [[1500, 1600]]) }), confere: r => { const f = fases(r, P); return inv(f) || segue(f, [T(G, 5000), ...MIOLO2, [G, 0, 9000]]); } },
        { nome: ['Duas travessias iguais', 'Two identical crossings'], cfg: S => ({ dur: 40000, pecas: bt(S, [[1500, 1600], [19000, 19100]]) }), confere: r => { const f = fases(r, P); return inv(f) || segue(f, [T(G, 5000), ...MIOLO2, T(G, 5000), ...MIOLO2]) || semDelay(r); } },
      ],
      tipicos: [{ codigo: base3.replace('    case TRAVESSIA: if (passou >= 7000) entra(LIMPA); break;', '    case TRAVESSIA:\n      if (passou >= 4500) {\n        for (int i = 0; i < 5; i++) { digitalWrite(PED_VERDE, i % 2); delay(500); }\n        entra(LIMPA);\n      }\n      break;'), diz: 'parado' }, { troca: [['digitalWrite(PED_VERDE, ((passou - 4500) / 500) % 2)', 'digitalWrite(PED_VERDE, (passou / 100) % 2)']], diz: 'durou' }],
      certo: ['A luz pisca só com uma conta sobre o tempo do estado, sem outro relógio e sem parar o loop.', 'The light blinks with just a calculation on the state time, with no extra clock and no stalled loop.'],
      dicas: [['Dentro do caso TRAVESSIA, quando `passou` está entre 4500 e 7000, o valor do LED sai de uma divisão por 500.', 'Inside the CROSSING case, when `elapsed` is between 4500 and 7000, the LED value comes from a division by 500.'], ['`((passou - 4500) / 500) % 2` dá 0, 1, 0, 1, 0: apagado, aceso, apagado...', '`((elapsed - 4500) / 500) % 2` gives 0, 1, 0, 1, 0: off, on, off...']] },
    { id: 'e5', tipo: 'escolha', titulo: ['A luz voltou', 'The power is back'],
      texto: [['Faltou energia por 3 segundos no meio de uma travessia. O Uno reinicia e o `setup` roda de novo. Há crianças na faixa e o programa não tem como saber.', 'The power failed for 3 seconds in the middle of a crossing. The Uno restarts and `setup` runs again. There are children on the crossing and the program has no way to know.'], ['Em que estado o cruzamento deve acordar?', 'Which state should the crossing wake up in?']],
      opcoes: [
        [['Tudo vermelho por alguns segundos, e depois o verde dos carros, como numa troca normal.', 'All red for a few seconds, then green for cars, as in a normal change.'], ['Sem saber o que havia antes, o estado seguro é o que não libera ninguém. Quem está na faixa termina de passar.', 'Without knowing what came before, the safe state is the one that releases nobody. Whoever is on the crossing finishes passing.'], true],
        [['Verde dos carros, porque é o estado mais comum e o que devolve o trânsito mais depressa.', 'Green for cars, because it is the most common state and restores traffic fastest.'], ['É o mais comum e também o mais perigoso aqui: libera carros sobre quem está na faixa.', 'It is the most common and also the most dangerous here: it releases cars onto whoever is crossing.'], false],
        [['O estado guardado na EEPROM, retomado do ponto exato onde a energia faltou.', 'The state saved in EEPROM, resumed from the exact point where power failed.'], ['O programa não sabe quanto durou a falta: 3 segundos ou 3 horas. E gravar a cada troca gasta a EEPROM.', 'The program does not know how long the outage was: 3 seconds or 3 hours. And saving at every change wears out the EEPROM.'], false],
        [['Tudo apagado até alguém apertar o botão, para mostrar aos motoristas que houve uma falha.', 'Everything off until someone presses the button, to show drivers that there was a failure.'], ['Um semáforo apagado não manda ninguém parar. Luz apagada também pode ser só lâmpada queimada.', 'A dark traffic light tells nobody to stop. A dark light may also just be a burned bulb.'], false],
      ],
      dicas: [['Imagine o pior momento possível para cada opção.', 'Imagine the worst possible moment for each option.'], ['Estado seguro é aquele que não machuca ninguém, seja qual for o passado.', 'A safe state is one that hurts nobody, whatever the past.']] },
    { id: 'e6', tipo: 'sketch', placa: 'uno', mundo, final: true, titulo: ['O controlador completo', 'The complete controller'],
      texto: [['Entregue a versão final, com tudo das etapas anteriores e mais:', 'Deliver the final version, with everything from the previous steps plus:'], ['**Partida segura**: ao ligar, tudo vermelho por **3 s** antes do primeiro verde. **Noite**: a letra `N` na Serial (9600) leva ao amarelo dos carros piscando, **0,5 s aceso e 0,5 s apagado**, com o resto apagado e o botão ignorado. **Dia**: `D` volta por 3 s de tudo vermelho e então o verde.', '**Safe start**: at power-up, all red for **3 s** before the first green. **Night**: the letter `N` on Serial (9600) switches to the cars\' yellow flashing, **0.5 s on and 0.5 s off**, with the rest off and the button ignored. **Day**: `D` returns through 3 s of all red and then green.'], ['Se `N` chegar no meio de uma travessia (do amarelo ao segundo tudo vermelho), ela termina antes.', 'If `N` arrives mid-crossing (from yellow to the second all red), it finishes first.']],
      sinais, fig, inicio: `${topo}
void setup() {
  Serial.begin(9600);
${saidas}  pinMode(BOTAO, INPUT_PULLUP);
}

void loop() {
}
`,
      solucao: pisca.replace('enum Estado { LIVRE,', 'enum Estado { PARTIDA, NOITE, LIVRE,').replace('bool pedido = false;', 'bool pedido = false;\nbool noite = false;')
        .replace('    case LIVRE:     luzes', '    case PARTIDA:   luzes(1, 0, 0, 1, 0); pedido = false; break;\n    case NOITE:     luzes(0, 1, 0, 0, 0); break;\n    case LIVRE:     luzes')
        .replace('void setup() {\n', 'void setup() {\n  Serial.begin(9600);\n').replace('  entra(LIVRE);\n}', '  entra(PARTIDA);\n}')
        .replace('  unsigned long passou', `  if (Serial.available()) {
    char c = Serial.read();
    if (c == 'N') noite = true;
    if (c == 'D') noite = false;
  }
  unsigned long passou`)
        .replace('    case LIVRE:     if (pedido && passou >= 5000) entra(ATENCAO); break;', `    case PARTIDA:   if (passou >= 3000) entra(noite ? NOITE : LIVRE); break;
    case NOITE:
      if (!noite) entra(PARTIDA);
      else digitalWrite(AMARELO, passou % 1000 < 500);
      break;
    case LIVRE:
      if (noite) entra(NOITE);
      else if (pedido && passou >= 5000) entra(ATENCAO);
      break;`).replace('case LIMPA:     if (passou >= 1000) entra(LIVRE)', 'case LIMPA:     if (passou >= 1000) entra(noite ? NOITE : LIVRE)'),
      provas: [
        { nome: ['Partida segura', 'Safe start'], cfg: S => ({ dur: 26000, pecas: bt(S, [[5000, 5100]]) }), confere: r => { const f = fases(r, P); return inv(f) || segue(f, [T(R, 3000), T(G, 5000), ...MIOLO2, [G, 0, 9000]]); } },
        { nome: ['Noite com o cruzamento livre', 'Night with the crossing free'], cfg: S => ({ dur: 16000, serialEntra: [[S.int(4000, 5000), 'N']], pecas: bt(S, [[9000, 9100]]) }), confere: r => { const f = fases(r, P), i = f.findIndex(x => x.v === AM); return inv(f) || (i < 0 ? ['Chegou `N` e o amarelo não começou a piscar sozinho.', '`N` arrived and the yellow did not start flashing on its own.'] : segue(f.slice(i), [T(AM, 500), T(AP, 500), T(AM, 500), T(AP, 500), T(AM, 500), T(AP, 500), T(AM, 500), T(AP, 500), T(AM, 500), T(AP, 500)])); } },
        { nome: ['Noite no meio da travessia', 'Night in the middle of a crossing'], cfg: S => ({ dur: 24000, serialEntra: [[S.int(12500, 15000), 'N']], pecas: bt(S, [[3500, 3600]]) }), confere: r => { const f = fases(r, P); return inv(f) || segue(f, [T(R, 3000), T(G, 5000), ...MIOLO2, T(AM, 500), T(AP, 500), T(AM, 500)]); } },
        { nome: ['A volta do dia', 'Back to daytime'], cfg: S => ({ dur: 34000, serialEntra: [[4000, 'N'], [9250, 'D']], pecas: bt(S, [[7000, 7100], [20000, 20100]]) }), confere: r => { const f = fases(r, P), i = f.findIndex(x => x.v === R && x.a > 9000 && x.a < 10200); return inv(f) || (i < 0 ? ['Depois do `D` falta passar pelo tudo vermelho antes de liberar os carros.', 'After `D`, all red is missing before cars are released.'] : segue(f.slice(i), [T(R, 3000), [G, 7600, 7950], ...MIOLO2.slice(0, 3)])) || semDelay(r); } },
      ],
      tipicos: [{ troca: [['      if (!noite) entra(PARTIDA);', '      if (!noite) entra(LIVRE);']], diz: 'falta passar pelo tudo vermelho' }, { troca: [["if (c == 'N') noite = true;", "if (c == 'N') { noite = true; entra(NOITE); }"]], diz: 'durou' }, { troca: [['  entra(PARTIDA);\n}', '  entra(LIVRE);\n}']], diz: 'tudo vermelho' }, { troca: [['luzes(1, 0, 0, 1, 0); pedido = false; break;\n    case NOITE', 'luzes(1, 0, 0, 1, 0); break;\n    case NOITE']], diz: 'durou' }],
      certo: ['Sete estados, uma função de entrada e uma regra que nenhum caminho quebra. Esse é o formato de elevadores, máquinas de lavar e portões.', 'Seven states, one entry function and a rule no path can break. This is the shape of lifts, washing machines and gates.'],
      dicas: [['São dois estados novos: PARTIDA e NOITE. O `D` leva a PARTIDA, que já termina no verde.', 'There are two new states: START and NIGHT. `D` leads to START, which already ends in green.'], ['A letra só muda uma variável `noite`. Quem decide a hora de ir é o estado LIVRE e o fim de LIMPA.', 'The letter only changes a `night` variable. FREE and the end of CLEAR decide when to go.'], ['Um botão apertado de madrugada não pode virar pedido de manhã: limpe `pedido` ao entrar em PARTIDA.', 'A button pressed at night must not become a request in the morning: clear `request` on entering START.']] },
  ],
  fim: {
    limites: ['Um semáforo de rua de verdade segue norma, usa controlador certificado e tem um circuito separado que apaga tudo se dois verdes acenderem, mesmo com o programa travado. A sinalização também muda de país para país: no Brasil, o aviso de fim da travessia é o **vermelho** do pedestre piscando, e não o verde. O seu serve para maquete e para entender por que é assim.', 'A real street traffic light follows a standard, uses a certified controller and has a separate circuit that shuts everything down if two greens light up, even with the program stuck. Signals also vary by country: in Brazil, the end-of-crossing warning is the pedestrian **red** flashing, rather than the green. Yours suits a scale model and shows why it is done that way.'],
    trabalho: ['Quando um cliente descreve um aparelho falando, desenhar a tabela de estados com ele revela as perguntas que ninguém fez: e se apertar duas vezes? E se faltar luz?', 'When a client describes a device aloud, drawing the state table together reveals the questions nobody asked: what if it is pressed twice? What if the power fails?'],
    ponte: ['Até aqui as entradas eram limpas: apertado ou solto. Sensores mentem de outro jeito, e a próxima missão trata disso.', 'So far the inputs were clean: pressed or released. Sensors lie in another way, and the next mission deals with that.'],
  },
};
