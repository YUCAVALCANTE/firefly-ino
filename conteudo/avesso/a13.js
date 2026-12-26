// a13 · A rede que cai: testamento, espera crescente, fila com confirmação, atualização segura e TLS
import { em, trocas } from '../../js/avesso/corretor.js';
const s1 = (x, en) => { const t = (x / 1000).toFixed(1); return en ? t : t.replace('.', ','); };
const fora = (...js) => t => !js.some(([a, b]) => t >= a && t < b);
const rec = (r, top) => r.broker.recebidas.filter(m => m.topico === top);
const recT = m => m.t / 1000;
const topo = `#include <WiFi.h>
#include <MQTT.h>

WiFiClient net;
MQTTClient mqtt(256);
`;
const conn = `  WiFi.begin("estufa", "senha-da-rede");
  mqtt.begin("broker.exemplo.com", net);
`;
const sinais = [[2, ['LED (2)', 'LED (2)']]];
const fig = { tipo: 'arduino', placa: 'esp32', ligacoes: [{ pino: '2', peca: 'led' }] };
const vazia = r => r.broker.sessoes.length ? null : ['A placa nunca conectou ao broker.', 'The board never connected to the broker.'];
const travou = (r, m = 1400) => r.maiorVolta > m ? [`O loop ficou ${s1(r.maiorVolta)} s parado à espera da rede. Tente uma vez, anote a hora e siga a vida.`, `The loop stood still for ${s1(r.maiorVolta, 1)} s waiting for the network. Try once, note the time and carry on.`] : null;
export default {
  id: 'a13', n: 13, mundo: 15, min: 55, peca: 'antena',
  titulo: ['A rede que cai', 'The network that drops'],
  resumo: ['MQTT com testamento, reconexão educada, fila que não perde leitura e conexão cifrada.', 'MQTT with a last will, polite reconnection, a queue that loses no reading and an encrypted connection.'],
  caso: [
    ['São **300 estufas** ligadas ao mesmo broker. Quando ele reinicia, todas tentam voltar ao mesmo tempo, dez vezes por segundo, e o derrubam de novo.', '**300 greenhouses** connect to the same broker. When it restarts, all of them try to return at once, ten times a second, and bring it down again.'],
    ['No painel, uma estufa sem luz há dois dias continua aparecendo como "online, 23 °C". E toda queda de Wi-Fi deixa um buraco no gráfico da temperatura.', 'On the dashboard, a greenhouse without power for two days still shows "online, 23 °C". And every Wi-Fi drop leaves a hole in the temperature graph.'],
  ],
  licao: [
    { h: ['O testamento', 'The last will'],
      p: [
        ['Quem perde a energia não consegue avisar. No MQTT, a placa deixa um **testamento** ao conectar: "se eu sumir, publique isto por mim". Chame `setWill` **antes** de `connect`, porque ele vai dentro do pedido de conexão.', 'Whoever loses power cannot say so. In MQTT, the board leaves a **last will** when connecting: "if I disappear, publish this for me". Call `setWill` **before** `connect`, because it travels inside the connection request.'],
        ['Marque a mensagem como **retida**: o broker guarda a última e a entrega a quem chegar depois. Ao conectar, publique "online", também retida, para apagar o "offline" antigo.', 'Mark the message as **retained**: the broker keeps the last one and hands it to whoever arrives later. On connecting, publish "online", retained too, to replace the old "offline".'],
      ],
      lado: { codigo: '// tópico, mensagem, retida, qos\nmqtt.setWill("estufa/7/estado", "offline", true, 1);\n\nif (mqtt.connect("estufa-7")) {\n  mqtt.publish("estufa/7/estado", "online", true, 1);\n}', codigoEn: '// topic, message, retained, qos\nmqtt.setWill("estufa/7/estado", "offline", true, 1);\n\nif (mqtt.connect("estufa-7")) {\n  mqtt.publish("estufa/7/estado", "online", true, 1);\n}' } },
    { h: ['Insistir sem atropelar', 'Persist without trampling'],
      p: [
        ['Falhou? Espere **1 s**. Falhou de novo? **2, 4, 8, 16, 32**, até um teto de **60 s**. Conectou, volte a espera para 1 s. O servidor respira, e quem caiu por um instante volta rápido.', 'Failed? Wait **1 s**. Failed again? **2, 4, 8, 16, 32**, up to a ceiling of **60 s**. Once connected, reset the wait to 1 s. The server breathes, and whoever dropped for an instant returns fast.'],
        ['Some um sorteio pequeno a cada espera. Sem ele, 300 placas que caíram juntas tentam juntas para sempre.', 'Add a small random amount to each wait. Without it, 300 boards that dropped together retry together forever.'],
      ],
      lado: { fig: { tipo: 'tempo', total: 20000, faixas: [{ nome: 'connect', blocos: [[0, 700, ''], [1700, 2400, ''], [4400, 5100, ''], [9100, 9800, ''], [17800, 18500, '']] }, { nome: ['espera', 'wait'], blocos: [[700, 1700, '1'], [2400, 4400, '2 s'], [5100, 9100, '4 s'], [9800, 17800, '8 s']].map(b => [...b, 'luz']) }] } } },
    { h: ['Só apague depois de confirmado', 'Delete only once confirmed'],
      p: [
        ['Com **QoS 0** a mensagem é lançada e pronto: numa conexão que morreu sem avisar, `publish` ainda devolve verdadeiro. Com **QoS 1** o broker confirma, e `publish` só devolve verdadeiro com a confirmação na mão.', 'With **QoS 0** the message is thrown and that is it: on a connection that died silently, `publish` still returns true. With **QoS 1** the broker confirms, and `publish` only returns true with the confirmation in hand.'],
        ['Então: ponha a leitura numa **fila**, publique a mais antiga com QoS 1 e só a retire quando der certo. Uma confirmação perdida gera repetição, por isso cada leitura leva o seu **número**.', 'So: put the reading in a **queue**, publish the oldest with QoS 1 and only remove it on success. A lost confirmation causes a repeat, so each reading carries its own **number**.'],
      ],
      lado: { codigo: 'int fila[50];\nint ini = 0, qtd = 0;\n\n// entra no fim\nfila[(ini + qtd) % 50] = n;\nqtd++;\n\n// sai do começo\nif (publicou(fila[ini])) {\n  ini = (ini + 1) % 50;\n  qtd--;\n}', codigoEn: 'int queue[50];\nint head = 0, count = 0;\n\n// enters at the end\nqueue[(head + count) % 50] = n;\ncount++;\n\n// leaves from the front\nif (published(queue[head])) {\n  head = (head + 1) % 50;\n  count--;\n}' } },
  ],
  etapas: [
    { id: 'e1', tipo: 'sketch', placa: 'esp32', titulo: ['Quem está vivo', 'Who is alive'],
      texto: [['Faça o painel saber a verdade. Tópico `estufa/7/estado`: **online** ao conectar e **offline** se a placa sumir, as duas retidas. Depois de uma queda da rede, a placa reconecta e volta a "online".', 'Make the dashboard know the truth. Topic `estufa/7/estado`: **online** on connecting and **offline** if the board disappears, both retained. After a network drop, the board reconnects and returns to "online".'], ['Chame `mqtt.loop()` em toda volta: é ele que mantém a conexão.', 'Call `mqtt.loop()` on every turn: it keeps the connection alive.']],
      sinais: [], fig,
      inicio: `${topo}
void setup() {
  Serial.begin(115200);
${conn}  while (WiFi.status() != WL_CONNECTED) delay(100);
  mqtt.connect("estufa-7");
  mqtt.publish("estufa/7/estado", "online");
}

void loop() {
  mqtt.loop();
  delay(10);
}
`,
      solucao: `${topo}
void conecta() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (mqtt.connect("estufa-7")) {
    mqtt.publish("estufa/7/estado", "online", true, 1);
  }
}

void setup() {
  Serial.begin(115200);
${conn}  mqtt.setWill("estufa/7/estado", "offline", true, 1);
}

void loop() {
  if (!mqtt.loop()) {
    conecta();
    delay(500);
  }
  delay(10);
}
`,
      provas: [
        { nome: ['Ao conectar', 'On connecting'], cfg: () => ({ dur: 8000, volta: 5000, rede: {} }), confere: r => { const v = vazia(r); if (v) return v; const w = r.broker.sessoes[0].will; if (!w) return ['A conexão foi feita sem testamento. Chame setWill antes de connect.', 'The connection was made with no last will. Call setWill before connect.']; if (w[0] !== 'estufa/7/estado' || w[1] !== 'offline') return ['O testamento deve publicar "offline" em `estufa/7/estado`.', 'The last will must publish "offline" to `estufa/7/estado`.']; if (!w[2]) return ['O testamento não é retido: quem abrir o painel depois não vê que a placa caiu.', 'The last will is not retained: whoever opens the dashboard later will not see that the board is down.']; return r.broker.retidas.get('estufa/7/estado') === 'online' ? null : ['Quem abre o painel agora não recebe "online". A mensagem precisa ser retida (terceiro valor `true`).', 'Whoever opens the dashboard now does not receive "online". The message must be retained (third value `true`).']; } },
        { nome: ['Cai e volta', 'Drops and returns'], cfg: S => ({ dur: 40000, volta: 5000, rede: { wifi: fora([10000, 10000 + S.int(8, 15) * 1000]) } }), confere: r => { const l = rec(r, 'estufa/7/estado').map(m => m.carga); if (!l.includes('offline')) return ['A rede caiu e o painel nunca mostrou "offline".', 'The network dropped and the dashboard never showed "offline".']; return r.broker.sessoes.length < 2 ? ['A rede voltou, e a placa não reconectou ao broker.', 'The network returned, and the board did not reconnect to the broker.'] : r.broker.retidas.get('estufa/7/estado') !== 'online' ? ['A placa voltou, e o painel continuou em "offline": publique "online" em toda conexão.', 'The board returned, and the dashboard stayed "offline": publish "online" on every connection.'] : null; } },
      ],
      tipicos: [{ troca: [['  mqtt.setWill("estufa/7/estado", "offline", true, 1);\n', '']], diz: 'sem testamento' }, { troca: [['"offline", true, 1', '"offline"']], diz: 'não é retido' }, { troca: [['"online", true, 1', '"online"']], diz: 'não recebe' }],
      certo: ['O painel agora mostra a verdade mesmo quando a placa não pode mais falar.', 'The dashboard now shows the truth even when the board can no longer speak.'],
      dicas: [['`mqtt.loop()` devolve falso quando a conexão caiu: é a hora de reconectar.', '`mqtt.loop()` returns false when the connection is down: that is the time to reconnect.'], ['O "online" vai logo depois de um `connect` que deu certo, dentro da mesma função.', 'The "online" goes right after a successful `connect`, inside the same function.']] },
    { id: 'e2', tipo: 'sketch', placa: 'esp32', titulo: ['Reconexão educada', 'Polite reconnection'],
      texto: [['O broker vai ficar fora por minutos. Tente conectar com esperas de **1, 2, 4, 8, 16, 32 e 60 s** (teto), voltando a 1 s depois de conectar. Um sorteio de até 25% a mais é bem-vindo.', 'The broker will be out for minutes. Try to connect with waits of **1, 2, 4, 8, 16, 32 and 60 s** (ceiling), returning to 1 s after connecting. A random extra of up to 25% is welcome.'], ['O loop não pode parar: cada `connect` já custa 1 s, e nada além dele pode esperar. Não gaste tentativas sem Wi-Fi.', 'The loop must not stop: each `connect` already costs 1 s, and nothing beyond it may wait. Do not waste attempts without Wi-Fi.']],
      sinais: [], fig,
      inicio: `${topo}
void setup() {
  Serial.begin(115200);
${conn}}

void loop() {
  mqtt.loop();
  while (!mqtt.connected()) {
    mqtt.connect("estufa-7");
    delay(100);
  }
}
`,
      solucao: `${topo}unsigned long tentou = 0;
unsigned long espera = 0;

void setup() {
  Serial.begin(115200);
${conn}}

void cuidaDaRede() {
  if (mqtt.connected()) { espera = 0; return; }
  if (WiFi.status() != WL_CONNECTED) return;
  if (millis() - tentou < espera + random(0, espera / 5 + 1)) return;
  if (mqtt.connect("estufa-7")) {
    espera = 0;
  } else {
    if (espera == 0) espera = 1000;
    else espera = min(espera * 2, 60000UL);
  }
  tentou = millis();
}

void loop() {
  mqtt.loop();
  cuidaDaRede();
}
`,
      outras: [`${topo}unsigned long proxima = 0;
int passo = 0;
const int ESPERAS[] = {1, 2, 4, 8, 16, 32, 60};
void setup() {
${conn}}
void loop() {
  if (mqtt.loop()) { passo = 0; return; }
  if (WiFi.status() != WL_CONNECTED || (long)(millis() - proxima) < 0) return;
  if (!mqtt.connect("estufa-7")) {
    proxima = millis() + ESPERAS[passo] * 1000UL;
    if (passo < 6) passo++;
  }
}
`],
      provas: [
        { nome: ['Broker fora por 5 minutos', 'Broker out for 5 minutes'], cfg: () => ({ dur: 420000, volta: 10000, rede: { broker: fora([0, 300000]) } }), confere: r => { const c = r.log.conexoes.filter(x => x.t / 1000 < 300000).map(x => x.t / 1000); if (c[0] < 1700) return ['Houve tentativas com o Wi-Fi fora, antes de a placa entrar na rede. Confira `WiFi.status()`.', 'There were attempts with Wi-Fi down, before the board joined the network. Check `WiFi.status()`.']; if (c.length > 16) return [`Foram ${c.length} tentativas em 5 minutos. Com 300 estufas, o broker cai de novo.`, `There were ${c.length} attempts in 5 minutes. With 300 greenhouses, the broker goes down again.`]; if (c.length < 7) return [`Só ${c.length} tentativa(s) em 5 minutos.`, `Only ${c.length} attempt(s) in 5 minutes.`]; const g = c.slice(1).map((t, i) => t - c[i] - 1000), q = [1, 2, 4, 8, 16, 32, 60, 60, 60, 60].map(x => x * 1000); const k = g.findIndex((x, i) => x < q[i] * .85 - 100 || x > q[i] * 1.35 + 300); if (k >= 0) return [`A espera ${k + 1} foi de ${s1(g[k])} s; pela regra seria perto de ${q[k] / 1000}.`, `Wait ${k + 1} was ${s1(g[k], 1)} s; by the rule it should be about ${q[k] / 1000}.`]; const s = r.broker.sessoes[0]; return !s || s.t / 1000 > 385000 ? ['O broker voltou, e a placa demorou mais de 80 s para notar.', 'The broker returned, and the board took over 80 s to notice.'] : travou(r); } },
        { nome: ['Duas quedas: a espera recomeça', 'Two outages: the wait starts over'], cfg: () => ({ dur: 200000, volta: 10000, rede: { broker: fora([0, 40000], [120000, 125000]) } }), confere: r => { const s = r.broker.sessoes.map(x => x.t / 1000); return s.length < 2 ? ['Depois da segunda queda, a placa não voltou.', 'After the second outage, the board did not return.'] : s.at(-1) > 136000 ? [`A segunda queda durou 5 s, e a placa só voltou ${s1(s.at(-1) - 125000)} s depois: a espera não recomeçou de 1 s.`, `The second outage lasted 5 s, and the board only returned ${s1(s.at(-1) - 125000, 1)} s later: the wait did not start over from 1 s.`] : null; } },
        { nome: ['Sem Wi-Fi, sem tentativa', 'No Wi-Fi, no attempt'], cfg: () => ({ dur: 60000, volta: 10000, rede: { wifi: fora([0, 40000]) } }), confere: r => r.log.conexoes.some(x => x.t / 1000 < 40000) ? ['Houve tentativas com o Wi-Fi fora. Confira `WiFi.status()` antes: elas fazem a espera crescer à toa.', 'There were attempts with Wi-Fi down. Check `WiFi.status()` first: they make the wait grow for nothing.'] : !r.broker.sessoes.length || r.broker.sessoes[0].t / 1000 > 46000 ? ['O Wi-Fi voltou, e a conexão com o broker demorou.', 'Wi-Fi returned, and the broker connection took too long.'] : null },
      ],
      tipicos: [{ troca: [['espera = min(espera * 2, 60000UL)', 'espera = 1000']], diz: 'tentativas em 5 minutos' }, { troca: [['espera = min(espera * 2, 60000UL)', 'espera = espera * 2']], diz: 'A espera 8' }, { troca: [['if (mqtt.connected()) { espera = 0; return; }', 'if (mqtt.connected()) return;'], ['  if (mqtt.connect("estufa-7")) {\n    espera = 0;', '  if (mqtt.connect("estufa-7")) {\n    espera = espera;']], diz: 'não recomeçou' }, { troca: [['  if (WiFi.status() != WL_CONNECTED) return;\n', '']], diz: 'Wi-Fi fora' }],
      certo: ['Onze tentativas no lugar de quase trezentas, e a volta continua rápida quando a queda é curta.', 'Eleven attempts instead of almost three hundred, and the return is still fast when the outage is short.'],
      dicas: [['Duas variáveis: quando tentou e quanto esperar. Falhou: dobra, até 60 000.', 'Two variables: when you tried and how long to wait. Failed: double it, up to 60,000.'], ['`if (millis() - tentou < espera) return;` substitui o `delay`.', '`if (millis() - tried < wait) return;` replaces the `delay`.']] },
    { id: 'e3', tipo: 'sketch', placa: 'esp32', titulo: ['Nenhuma leitura no chão', 'No reading on the floor'],
      texto: [['A cada **2 s** nasce uma leitura numerada: 1, 2, 3... Todas precisam chegar em `estufa/7/leitura`, **em ordem**, mesmo com a rede caindo. Repetida é aceitável; faltando, não.', 'Every **2 s** a numbered reading is born: 1, 2, 3... All of them must reach `estufa/7/leitura`, **in order**, even with the network dropping. A repeat is acceptable; a gap is not.'], ['A fila guarda **50**. Se encher, descarte a **mais antiga**. A função de reconexão já está pronta.', 'The queue holds **50**. If it fills up, discard the **oldest**. The reconnection function is ready.']],
      sinais: [], fig,
      inicio: `${topo}unsigned long tentou = 0, espera = 0;
unsigned long ultima = 0;
int n = 0;

void setup() {
  Serial.begin(115200);
${conn}}

void cuidaDaRede() {
  if (mqtt.connected()) { espera = 0; return; }
  if (WiFi.status() != WL_CONNECTED || millis() - tentou < espera) return;
  if (!mqtt.connect("estufa-7")) espera = constrain(espera * 2, 1000UL, 60000UL);
  tentou = millis();
}

void loop() {
  mqtt.loop();
  cuidaDaRede();
  if (millis() - ultima >= 2000) {
    ultima += 2000;
    n++;
    mqtt.publish("estufa/7/leitura", String(n));
  }
}
`,
      solucao: `${topo}unsigned long tentou = 0, espera = 0;
unsigned long ultima = 0;
int n = 0;
const int MAX = 50;
int fila[MAX];
int ini = 0, qtd = 0;

void setup() {
  Serial.begin(115200);
${conn}}

void cuidaDaRede() {
  if (mqtt.connected()) { espera = 0; return; }
  if (WiFi.status() != WL_CONNECTED || millis() - tentou < espera) return;
  if (!mqtt.connect("estufa-7")) espera = constrain(espera * 2, 1000UL, 60000UL);
  tentou = millis();
}

void entra(int v) {
  if (qtd == MAX) {
    ini = (ini + 1) % MAX;
    qtd--;
  }
  fila[(ini + qtd) % MAX] = v;
  qtd++;
}

void loop() {
  mqtt.loop();
  cuidaDaRede();
  if (millis() - ultima >= 2000) {
    ultima += 2000;
    n++;
    entra(n);
  }
  if (qtd > 0 && mqtt.connected()) {
    if (mqtt.publish("estufa/7/leitura", String(fila[ini]), false, 1)) {
      ini = (ini + 1) % MAX;
      qtd--;
    }
  }
}
`,
      provas: [
        { nome: ['Wi-Fi fora por 40 s', 'Wi-Fi out for 40 s'], cfg: S => ({ dur: 120000, volta: 10000, rede: { wifi: fora([S.int(15, 25) * 1000, 60000]) } }), confere: r => fila(r, 1) },
        { nome: ['Conexão que morre calada', 'A connection that dies silently'], cfg: S => ({ dur: 120000, volta: 10000, rede: { mudo: (d => t => t > 20000 && t < 20000 + d)(S.int(11, 16) * 1000) } }), confere: r => fila(r, 1) },
        { nome: ['Confirmação perdida', 'Lost confirmation'], cfg: () => ({ dur: 60000, volta: 10000, rede: { perdeAck: t => t > 15000 && t < 22000 } }), confere: r => fila(r, 1) },
        { nome: ['Fila cheia', 'Full queue'], cfg: () => ({ dur: 260000, volta: 10000, rede: { wifi: fora([20000, 180000]) } }), confere: r => { const l = rec(r, 'estufa/7/leitura').map(m => ({ v: +m.carga, t: recT(m) })), d = l.filter(x => x.t > 181000); if (!d.length) return ['Depois de uma queda longa, nada mais chegou.', 'After a long outage, nothing else arrived.']; return Math.abs(d[0].v - 42) > 4 ? [`Em 160 s de queda nasceram 80 leituras e cabem 50. A primeira a chegar devia ser perto da 42 e foi a ${d[0].v}.${d[0].v < 30 ? ' Com a fila cheia, sai a mais antiga.' : ''}`, `In a 160 s outage 80 readings are born and 50 fit. The first to arrive should be about number 42 and it was ${d[0].v}.${d[0].v < 30 ? ' With the queue full, the oldest goes out.' : ''}`] : fila(r, 0); } },
      ],
      tipicos: [{ troca: [['String(fila[ini]), false, 1)', 'String(fila[ini]))']], diz: 'faltou' }, { troca: [['    if (mqtt.publish("estufa/7/leitura", String(fila[ini]), false, 1)) {\n      ini = (ini + 1) % MAX;\n      qtd--;\n    }', '    mqtt.publish("estufa/7/leitura", String(fila[ini]), false, 1);\n    ini = (ini + 1) % MAX;\n    qtd--;']], diz: 'faltou' }, { troca: [['  if (qtd == MAX) {\n    ini = (ini + 1) % MAX;\n    qtd--;\n  }', '  if (qtd == MAX) return;']], diz: 'mais antiga' }],
      certo: ['O gráfico não tem mais buracos. Quem recebe usa o número da leitura para jogar fora as repetidas.', 'The graph has no more holes. The receiver uses the reading number to discard repeats.'],
      dicas: [['Toda leitura entra na fila, com rede ou sem. O envio é outra parte do loop: uma por volta.', 'Every reading enters the queue, network or not. Sending is another part of loop: one per turn.'], ['Com o quarto valor em 1 (QoS), `publish` espera a confirmação. Só avance `ini` quando ele devolver verdadeiro.', 'With the fourth value at 1 (QoS), `publish` waits for the confirmation. Only advance `head` when it returns true.']] },
    { id: 'e4', tipo: 'escolha', titulo: ['Atualizar 300 placas de longe', 'Updating 300 boards remotely'],
      texto: [['Há uma versão nova do firmware para as 300 estufas, algumas a horas de estrada. A flash do ESP32 tem **duas partições** de programa e sabe voltar à anterior.', 'There is a new firmware version for the 300 greenhouses, some of them hours away by road. The ESP32 flash has **two program partitions** and can roll back to the previous one.'], ['Qual plano deixa menos gente na estrada?', 'Which plan sends the fewest people on the road?']],
      opcoes: [
        [['Enviar às 300 de madrugada, conferir o CRC da imagem na chegada e reiniciar todas no mesmo horário.', 'Send to all 300 overnight, check the image CRC on arrival and restart them all at the same time.'], ['O CRC garante que o arquivo chegou inteiro, e não que ele funciona. Um defeito derruba as 300 de uma vez.', 'The CRC guarantees the file arrived whole; it says nothing about whether it works. One fault takes down all 300 at once.'], false],
        [['Enviar a 5; a placa só confirma a versão depois de conectar e medir, senão volta sozinha; então ampliar.', 'Send to 5; the board only confirms the version after connecting and measuring, else it rolls back; then expand.'], ['O defeito aparece em 5, e nelas a partição antiga volta sem ninguém sair de casa. É a volta automática da documentação da Espressif.', 'The fault shows up on 5, and on those the old partition returns with nobody leaving home. This is the automatic rollback in the Espressif documentation.'], true],
        [['Enviar a 5 e marcar a versão como boa assim que o programa novo iniciar; se nada reclamar, ampliar.', 'Send to 5 and mark the version as good as soon as the new program starts; if nothing complains, expand.'], ['O programa pode iniciar e não conseguir mais entrar na rede. Já confirmada, a placa não volta e fica muda.', 'The program may start and no longer be able to join the network. Already confirmed, the board does not roll back and stays silent.'], false],
        [['Gravar por cima da partição em uso, para sobrar espaço, e guardar a antiga no servidor caso precise.', 'Write over the partition in use, to save space, and keep the old one on the server in case it is needed.'], ['Uma queda de energia no meio deixa a placa sem programa nenhum, e sem programa ela não baixa a antiga.', 'A power cut midway leaves the board with no program at all, and without a program it cannot download the old one.'], false],
      ],
      dicas: [['Procure o plano que ainda funciona quando o firmware novo não consegue conectar.', 'Look for the plan that still works when the new firmware cannot connect.'], ['"Iniciou" e "funciona" são coisas diferentes.', '"It started" and "it works" are different things.']] },
    { id: 'e5', tipo: 'sketch', placa: 'esp32', final: true, titulo: ['A estufa 7 em produção', 'Greenhouse 7 in production'],
      texto: [['Escreva o firmware de rede completo.', 'Write the complete network firmware.'], ['**Conexão cifrada**: broker `broker.exemplo.com`, porta **8883**, com `WiFiClientSecure` e o certificado `CA`. Usuário `estufa7`, senha em `SENHA`. Testamento e "online" como na primeira etapa. Espera crescente até 60 s.', '**Encrypted connection**: broker `broker.exemplo.com`, port **8883**, with `WiFiClientSecure` and the `CA` certificate. User `estufa7`, password in `SENHA`. Last will and "online" as in the first step. Growing wait up to 60 s.'], ['**Leituras** numeradas a cada **2 s** em `estufa/7/leitura`, com fila de 50.', '**Readings** numbered every **2 s** to `estufa/7/leitura`, with a queue of 50.'], ['**Comandos** em `estufa/7/bomba`: `1` liga e `0` desliga o pino **26**; ignore qualquer outro texto. Sem conexão por mais de **30 s**, a bomba desliga sozinha.', '**Commands** on `estufa/7/bomba`: `1` turns pin **26** on and `0` off; ignore any other text. With no connection for more than **30 s**, the pump switches itself off.']],
      sinais: [[26, ['bomba (26)', 'pump (26)']]], fig: { ...fig, ligacoes: [{ pino: '26', peca: 'led', nome: ['bomba', 'pump'] }] },
      inicio: `#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <MQTT.h>

const char CA[] = "-----BEGIN CERTIFICATE-----";   // «no projeto real, o texto inteiro|in a real project, the full text»
const char SENHA[] = "k7-girassol";                 // «no projeto real, fora do repositório|in a real project, kept out of the repository»
const int BOMBA = 26;

WiFiClientSecure net;
MQTTClient mqtt(256);

void setup() {
  pinMode(BOMBA, OUTPUT);
  WiFi.begin("estufa", "senha-da-rede");
}

void loop() {
}
`,
      solucao: `#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <MQTT.h>

const char CA[] = "-----BEGIN CERTIFICATE-----";
const char SENHA[] = "k7-girassol";
const int BOMBA = 26;

WiFiClientSecure net;
MQTTClient mqtt(256);

unsigned long tentou = 0, espera = 0, ultima = 0, visto = 0;
const int MAX = 50;
int fila[MAX];
int ini = 0, qtd = 0, n = 0;

void chegou(String &topico, String &carga) {
  if (topico != "estufa/7/bomba") return;
  if (carga == "1") digitalWrite(BOMBA, HIGH);
  else if (carga == "0") digitalWrite(BOMBA, LOW);
}

void setup() {
  pinMode(BOMBA, OUTPUT);
  WiFi.begin("estufa", "senha-da-rede");
  net.setCACert(CA);
  mqtt.begin("broker.exemplo.com", 8883, net);
  mqtt.setWill("estufa/7/estado", "offline", true, 1);
  mqtt.onMessage(chegou);
}

void cuidaDaRede() {
  if (mqtt.connected()) {
    espera = 0;
    visto = millis();
    return;
  }
  if (millis() - visto > 30000) digitalWrite(BOMBA, LOW);
  if (WiFi.status() != WL_CONNECTED || millis() - tentou < espera) return;
  if (mqtt.connect("estufa-7", "estufa7", SENHA)) {
    mqtt.publish("estufa/7/estado", "online", true, 1);
    mqtt.subscribe("estufa/7/bomba");
  } else {
    espera = constrain(espera * 2, 1000UL, 60000UL);
  }
  tentou = millis();
}

void loop() {
  mqtt.loop();
  cuidaDaRede();
  if (millis() - ultima >= 2000) {
    ultima += 2000;
    if (qtd == MAX) { ini = (ini + 1) % MAX; qtd--; }
    fila[(ini + qtd) % MAX] = ++n;
    qtd++;
  }
  if (qtd > 0 && mqtt.connected() && mqtt.publish("estufa/7/leitura", String(fila[ini]), false, 1)) {
    ini = (ini + 1) % MAX;
    qtd--;
  }
}
`,
      provas: [
        { nome: ['Conexão segura e estado', 'Secure connection and status'], cfg: () => prod({ dur: 20000 }), confere: r => { const v = vazia(r); if (v) return v; const s = r.broker.sessoes[0]; if (!s.tls) return ['A conexão não foi cifrada: a senha viajou em texto aberto.', 'The connection was not encrypted: the password travelled in plain text.']; if (!s.conferido) return ['Com setInsecure a conversa é cifrada, mas com qualquer um que se passe pelo broker. Use setCACert.', 'With setInsecure the conversation is encrypted, but with anyone posing as the broker. Use setCACert.']; if (!s.will || s.will[1] !== 'offline' || !s.will[2]) return ['Faltou o testamento "offline" retido.', 'The retained "offline" last will is missing.']; return r.broker.retidas.get('estufa/7/estado') === 'online' ? fila(r, 1) : ['Faltou publicar "online" retido.', 'Publishing a retained "online" is missing.']; } },
        { nome: ['Comandos', 'Commands'], cfg: () => prod({ dur: 30000, msg: [[8000, '1'], [12000, 'talvez'], [16000, '0'], [20000, '1']] }), confere: r => { const q = [[7900, 0], [9000, 1], [14000, 1], [17500, 0], [22000, 1]]; const k = q.find(([t, v]) => (em(r, 26, t) > 0 ? 1 : 0) !== v); return k ? (k[0] === 14000 ? ['Chegou o texto "talvez" e a bomba mudou. Só "1" e "0" valem.', 'The text "talvez" arrived and the pump changed. Only "1" and "0" count.'] : [`Aos ${k[0] / 1000} s a bomba devia estar ${k[1] ? 'ligada' : 'desligada'}.${r.log.assinou.length ? '' : ' A placa nunca assinou o tópico.'}`, `At ${k[0] / 1000} s the pump should be ${k[1] ? 'on' : 'off'}.${r.log.assinou.length ? '' : ' The board never subscribed to the topic.'}`]) : null; } },
        { nome: ['Rede fora com a bomba ligada', 'Network down with the pump on'], cfg: S => prod({ dur: 150000, msg: [[8000, '1'], [120000, '1']], wifi: fora([20000, S.int(75, 85) * 1000]) }), confere: r => { if (!em(r, 26, 19000)) return ['O comando para ligar não funcionou.', 'The command to switch on did not work.']; const d = trocas(r, 26).find(([t, v]) => t > 20000 && !v); if (!d || d[0] > 54000) return ['A rede caiu com a bomba ligada, e ela ficou ligada sem ninguém no comando. O limite é 30 s.', 'The network dropped with the pump on, and it stayed on with nobody in charge. The limit is 30 s.']; if (d[0] < 48000) return [`A bomba desligou ${s1(d[0] - 20000)} s depois da queda; uma falha curta não deve interromper a rega.`, `The pump switched off ${s1(d[0] - 20000, 1)} s after the drop; a short failure should not interrupt watering.`]; return !em(r, 26, 125000) ? ['Depois de reconectar, o comando não chegou mais: as assinaturas precisam ser refeitas a cada conexão.', 'After reconnecting, commands no longer arrived: subscriptions must be redone on every connection.'] : fila(r, 1); } },
        { nome: ['Broker fora por 3 minutos', 'Broker out for 3 minutes'], cfg: () => prod({ dur: 330000, broker: fora([30000, 210000]) }), confere: r => { const c = r.log.conexoes.filter(x => x.t / 1000 > 30000 && x.t / 1000 < 210000).length; return c > 14 ? [`Foram ${c} tentativas em 3 minutos: falta a espera crescente.`, `There were ${c} attempts in 3 minutes: the growing wait is missing.`] : fila(r, 0) || travou(r, 2600); } },
      ],
      tipicos: [{ troca: [['  net.setCACert(CA);\n', '  net.setInsecure();\n']], diz: 'qualquer um' }, { troca: [['    mqtt.subscribe("estufa/7/bomba");\n', ''], ['void loop() {\n  mqtt.loop();\n', 'bool assinei = false;\nvoid loop() {\n  mqtt.loop();\n  if (!assinei && mqtt.connected()) { mqtt.subscribe("estufa/7/bomba"); assinei = true; }\n']], diz: 'a cada conexão' }, { troca: [['  if (millis() - visto > 30000) digitalWrite(BOMBA, LOW);\n', '']], diz: 'ninguém no comando' }, { troca: [['  else if (carga == "0") digitalWrite(BOMBA, LOW);', '  else digitalWrite(BOMBA, LOW);']], diz: 'talvez' }, { troca: [['8883, net', 'net']], diz: '8883' }],
      certo: ['Cifrada, paciente, sem perder leitura e segura quando fica sozinha. Esse é o esqueleto de um produto conectado.', 'Encrypted, patient, losing no reading and safe when left alone. This is the skeleton of a connected product.'],
      dicas: [['Tudo que precisa acontecer em cada conexão (online, assinatura) mora no mesmo lugar: logo depois do `connect` que deu certo.', 'Everything that must happen on each connection (online, subscription) lives in one place: right after the successful `connect`.'], ['Anote `visto = millis()` enquanto há conexão. Sem ela, compare com 30 000.', 'Store `seen = millis()` while connected. Without a connection, compare against 30,000.'], ['`net.setCACert(CA)` e `mqtt.begin("broker.exemplo.com", 8883, net)` antes do primeiro `connect`.', '`net.setCACert(CA)` and `mqtt.begin("broker.exemplo.com", 8883, net)` before the first `connect`.']] },
  ],
  fim: {
    limites: ['A fila mora na RAM: se a energia cair junto com a rede, ela se perde. Para dados que valem dinheiro, combine com o registro da missão anterior. E esta biblioteca não permite publicar com QoS 1 dentro da função que recebe mensagens.', 'The queue lives in RAM: if power fails along with the network, it is lost. For data worth money, combine it with the record from the previous mission. And this library does not allow publishing with QoS 1 inside the function that receives messages.'],
    trabalho: ['Senha em código e certificado ignorado são os dois achados mais comuns em auditorias de aparelhos conectados. Cada placa deve ter a sua própria credencial, para poder ser bloqueada sozinha.', 'Hard-coded passwords and ignored certificates are the two most common findings in audits of connected devices. Each board should have its own credential, so it can be blocked alone.'],
    ponte: ['O rádio ligado gasta 100 mA o tempo todo. Longe da tomada, isso acaba em um dia: a próxima missão faz a placa dormir.', 'A radio left on draws 100 mA all the time. Away from an outlet, that is over in a day: the next mission puts the board to sleep.'],
  },
};
function prod({ dur, msg = [], wifi, broker }) { return { dur, volta: 10000, rede: { senha: 'k7-girassol', latencia: 40, wifi, broker, mensagens: msg.map(([t, c]) => [t, 'estufa/7/bomba', c]) } }; }
function fila(r, exato) {
  const l = rec(r, 'estufa/7/leitura').map(m => +m.carga); if (l.some(x => Number.isNaN(x))) return ['A carga da leitura deve ser só o número dela.', 'The reading payload should be just its number.']; if (!l.length) return ['Nenhuma leitura chegou ao broker.', 'No reading reached the broker.'];
  let u = exato ? 0 : l[0] - 1, pulo = 0; for (const x of l) { if (x === u + 1) u = x; else if (x > u + 1) { if (exato || ++pulo > 1) return [`Depois da leitura ${u} chegou a ${x}: faltou o que nasceu no meio.`, `After reading ${u} came ${x}: what was born in between is missing.`]; u = x; } else if (x < u - 1) return [`A leitura ${x} chegou depois da ${u}: a fila saiu de ordem.`, `Reading ${x} arrived after ${u}: the queue came out of order.`]; }
  const nasceram = Math.floor(r.t / 2000); return u < nasceram - 5 ? [`Nasceram ${nasceram} leituras e a última a chegar foi a ${u}: faltou esvaziar a fila.`, `${nasceram} readings were born and the last to arrive was ${u}: the queue was not emptied.`] : null;
}
