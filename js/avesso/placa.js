// Firefly.ino, o avesso da placa: a placa simulada. Tempo em microssegundos, pinos, conversor, interrupção,
// cão de guarda, EEPROM, I2C, sonar, servo, Wi-Fi, MQTT e sono. Nada aqui espera de verdade: o tempo é uma conta.
// Os limites vêm das folhas de dados (docs/avesso-fontes.md): ATmega328P 40 mA por pino no máximo absoluto e 20 mA
// de trabalho; ESP32 com pinos de 3,3 V que não toleram 5 V; HC-SR04 com gatilho de 10 µs e ciclo de 60 ms.
import { montar, ErroSketch, falhaRodando, enrola, bytesDe, T, Q, comoTexto, ehNum, lerChars } from './cpp.js';
import { VF } from '../jogo/sim.js';

const FIM = Symbol('fim'), RESET = Symbol('reset'), DORME = Symbol('dorme'), QUEIMA = Symbol('queima');
const LIM_PASSOS = 5e6;
const U32 = 4294967296;
const i32 = T.i32, u32 = T.u32, flt = T.float;
const long_ = { ...T.i32, nome: 'long' }, ulong = { ...T.u32, nome: 'unsigned long' };
export const PWM_UNO = [3, 5, 6, 9, 10, 11];
const SO_ENTRADA = [34, 35, 36, 39], ADC2 = [0, 2, 4, 12, 13, 14, 15, 25, 26, 27], ADC1 = [32, 33, 34, 35, 36, 39];

export function novaPlaca(cfg = {}) {
  const uno = cfg.placa !== 'esp32';
  const vcc = uno ? 5 : 3.3;
  const fim = (cfg.dur ?? 2000) * 1000;
  const fila = []; // [t, fn] em ordem
  const modos = new Map(), saida = new Map(), pwm = new Map(), externo = new Map(), ints = new Map(), pend = [];
  const M = {
    uno, vcc, t: 0, boot: 0, passos: 0, linha: 0, prox: fim, emISR: false, intLig: true, prog: null, ram: uno ? 2048 : 327680,
    partir: !!cfg.partir, nPartidas: 0, serialLig: null, wdt: null, wifi: null, custo: uno ? .6 : .1, passosVolta: 0, sonoUs: 0,
    log: { pinos: new Map(), serial: '', linhas: [], falhas: [], i2c: [], servo: [], mqtt: [], sonos: [], resets: [], leituras: new Map(), eepromGrava: 0, trigs: [], conexoes: [], assinou: [], wdtFome: 0 },
    voltas: 0, maiorVolta: 0, acordadoUs: 0, radioUs: 0,
  };
  const log = M.log;
  const eeprom = cfg.eeprom ? Uint8Array.from(cfg.eeprom) : new Uint8Array(1024).fill(255);
  M.eeprom = eeprom; M.desgaste = new Uint32Array(1024);

  // ---------- tempo ----------
  const marca = () => { M.prox = Math.min(fim, fila.length ? fila[0][0] : Infinity, M.wdt ? M.wdt.limite : Infinity); };
  M.agenda = (t, fn) => { let i = fila.length; while (i && fila[i - 1][0] > t) i--; fila.splice(i, 0, [t, fn]); marca(); };
  function processa() {
    while (fila.length && fila[0][0] <= M.t) { const [, fn] = fila.shift(); fn(); }
    if (M.wdt && M.t >= M.wdt.limite) { log.resets.push({ t: M.t, por: 'wdt' }); throw RESET; }
    marca();
    if (M.t >= fim) throw FIM;
    atende();
  }
  function atende() {
    if (M.emISR || !M.intLig || !pend.length) return;
    while (pend.length) {
      const p = pend.shift(), h = ints.get(p); if (!h) continue;
      M.emISR = true; const t0 = M.t; M.t0ISR = t0;
      try { M.prog.chama(h.fn); } finally { M.emISR = false; }
      const d = M.t - t0; if (d > (log.maiorISR || 0)) log.maiorISR = d;
      if (M.t >= M.prox) processa();
    }
  }
  M.passo = () => {
    M.t += ++M.passosVolta > 20000 ? M.custo * 60 : M.custo;
    if (++M.passos > LIM_PASSOS) falhaRodando(M.linha, 'O programa ficou preso repetindo este trecho e não saiu mais. Confira a condição do laço.', 'The program got stuck repeating this part and never left. Check the loop condition.');
    if (M.t >= M.prox || (pend.length && M.intLig)) processa();
  };
  M.avanca = us => {
    const alvo = M.t + us;
    while (M.t < alvo) {
      if (M.prox > alvo) { M.t = alvo; break; }
      M.t = Math.max(M.t, M.prox); processa();
    }
    if (pend.length) atende();
  };
  const ms = () => (Math.floor(((M.emISR ? M.t0ISR : M.t) - M.boot) / 1000) + (cfg.millis0 || 0)) % U32;
  const us = () => { const v = Math.floor(M.t - M.boot) + (cfg.millis0 || 0) * 1000; return (uno ? Math.floor(v / 4) * 4 : v) % U32; };

  // ---------- pinos ----------
  const pinoOk = (p, l) => { const ok = uno ? p >= 0 && p <= 19 : p >= 0 && p <= 39 && ![20, 24, 28, 29, 30, 31, 37, 38].includes(p); if (!ok) falhaRodando(l, `O pino ${p} não existe nesta placa.`, `Pin ${p} does not exist on this board.`); if (!uno && p >= 6 && p <= 11) queima('flash', `O GPIO ${p} está ligado à memória do ESP32: mexer nele trava a placa.`, `GPIO ${p} is wired to the ESP32's flash: using it crashes the board.`, l); };
  function queima(cod, pt, en, l) { log.falhas.push({ cod, t: M.t, linha: l ?? M.linha, msg: [pt, en] }); throw QUEIMA; }
  const suspeita = (cod, pt, en) => { if (!log.falhas.some(f => f.cod === cod)) log.falhas.push({ cod, leve: true, t: M.t, linha: M.linha, msg: [pt, en] }); };
  M.suspeita = suspeita;
  function grava(p, v) { let a = log.pinos.get(p); if (!a) log.pinos.set(p, a = []); const u = a[a.length - 1]; if (u && u[1] === v) return; if (u && u[0] === M.t) u[1] = v; else a.push([M.t, v]); }
  function cargas(p, alto, l) { // o que está pendurado no pino aguenta?
    for (const c of cfg.pecas || []) {
      if (c.pino !== p) continue;
      if (c.t === 'led' && alto) { const i = c.r > 0 ? Math.max(0, vcc - VF[c.cor || 'vermelho']) / c.r * 1000 : Infinity; if (i > 40) queima('corrente', `O LED do pino ${p} puxaria ${isFinite(i) ? Math.round(i) + ' mA' : 'corrente sem limite'}: o pino queima.`, `The LED on pin ${p} would draw ${isFinite(i) ? Math.round(i) + ' mA' : 'unlimited current'}: the pin burns out.`, l); }
      if (c.t === 'botao' && modos.get(p) === 1 && externo.get(p) != null && externo.get(p) !== (alto ? 1 : 0)) queima('curto', `O pino ${p} é saída e o botão apertado liga ele direto ao ${externo.get(p) ? 'positivo' : 'GND'}: curto. Botão pede INPUT_PULLUP.`, `Pin ${p} is an output and the pressed button ties it straight to ${externo.get(p) ? 'the supply' : 'GND'}: short circuit. A button needs INPUT_PULLUP.`, l);
    }
  }
  const nivel = p => { const e = externo.get(p); if (modos.get(p) === 1) return saida.get(p) ? 1 : 0; if (e != null) return e; if (modos.get(p) === 2) return 1; if (modos.get(p) === 3) return 0; return null; };
  M.nivel = nivel; M.modo = p => modos.get(p);
  const anota = p => { const v = nivel(p); if (v == null || modos.get(p) === 1) return; let g = log.leituras.get(p); if (!g) log.leituras.set(p, g = []); if (!g.length || g[g.length - 1][1] !== v) g.push([M.t, v]); }; // para o analisador da tela
  M.poe = (p, v) => { // o mundo muda o fio ligado ao pino
    const a = nivel(p); externo.set(p, v); const b = nivel(p);
    if (modos.get(p) === 1 && v != null) cargas(p, saida.get(p));
    if (a !== b) { const h = ints.get(p); if (h && a != null && b != null && (h.modo === 1 || (h.modo === 3 && b === 1) || (h.modo === 2 && b === 0)) && !pend.includes(p)) pend.push(p); }
    anota(p);
  };
  function escreve(p, v, l) {
    pinoOk(p, l);
    if (modos.get(p) !== 1) { if (modos.get(p) === undefined || modos.get(p) === 0) { suspeita('semmodo', `O pino ${p} recebeu digitalWrite sem \`pinMode(${p}, OUTPUT)\`: ele não tem força para acender nada.`, `Pin ${p} got digitalWrite without \`pinMode(${p}, OUTPUT)\`: it has no strength to light anything.`); } return; }
    pwm.delete(p); const ant = saida.get(p) || 0; const nv = v ? 1 : 0;
    cargas(p, nv, l); saida.set(p, nv); cfg.aoMudar?.(p, nv ? 255 : 0, M.t / 1000, M); grava(p, nv);
    if (ant !== nv) for (const d of dispositivos) d.pino?.(p, nv);
  }
  M.duty = p => pwm.has(p) ? pwm.get(p) : saida.get(p) ? 255 : 0;
  const analog = cfg.analog || {};
  const tensaoEm = p => { const nm = uno ? `A${p - 14}` : p; const f = analog[nm] ?? analog[p]; if (f == null) return null; return typeof f === 'function' ? f(M.t / 1000, M) : f; };

  // ---------- peças do mundo ----------
  const dispositivos = [];
  for (const c of cfg.pecas || []) {
    if (c.t === 'botao') {
      const on = c.para === 'vcc' ? 1 : 0, off = c.ext ? 1 - on : null;
      externo.set(c.pino, off);
      (c.toques || []).forEach(([a, b], i) => {
        const bor = (t, de, para, sem) => { if (c.quique === false) { M.agenda(t * 1000, () => M.poe(c.pino, para)); return; } const k = 2 + (sem * 7 + 3) % 4; let x = t * 1000; for (let j = 0; j < k; j++) { M.agenda(x, () => M.poe(c.pino, para)); x += 150 + (sem * 131 + j * 389) % 1100; M.agenda(x, () => M.poe(c.pino, de)); x += 120 + (sem * 97 + j * 211) % 900; } M.agenda(x, () => M.poe(c.pino, para)); };
        bor(a, off, on, i * 2 + (c.sem || 1)); if (b != null) bor(b, on, off, i * 2 + 1 + (c.sem || 1));
      });
    }
    if (c.t === 'sinal') { externo.set(c.pino, c.ini ?? 0); for (const [t, v] of c.bordas) M.agenda(t * 1000, () => M.poe(c.pino, v)); }
    if (c.t === 'sonar') {
      externo.set(c.eco, 0); let subiu = -1, ocupado = 0, ult = -1e9;
      dispositivos.push({ pino(p, v) {
        if (p !== c.trig) return;
        if (v) { subiu = M.t; return; }
        if (subiu < 0 || M.t - subiu < 9.5) { if (subiu >= 0) suspeita('trig', 'O gatilho do HC-SR04 ficou alto por menos de 10 µs: o módulo ignora.', 'The HC-SR04 trigger was high for less than 10 µs: the module ignores it.'); return; }
        if (M.t < ocupado) return;
        const d = c.dist(M.t / 1000), cedo = M.t - ult < 55000; ult = M.t; log.trigs.push(M.t);
        const vs = 331.3 + .606 * (c.temp ?? 20); let dur = d == null ? 38000 : d / 100 * 2 / vs * 1e6;
        if (cedo && !c.semFantasma) dur *= .45; // eco do disparo anterior chega antes
        const a = M.t + 450; ocupado = a + dur + 50; M.agenda(a, () => M.poe(c.eco, 1)); M.agenda(a + dur, () => M.poe(c.eco, 0));
      } });
    }
  }
  for (const q of cfg.quedas || []) M.agenda(q * 1000, () => { log.resets.push({ t: M.t, por: 'energia' }); throw RESET; });

  // ---------- leitura partida (variável de vários bytes que a interrupção muda) ----------
  M.leituraPartida = (ler, t) => {
    const v = ler(); if ((v & 255) !== 255 || M.nPartidas >= 3) return v;
    const h = [...ints.values()][0]; if (!h) return v;
    M.nPartidas++; M.emISR = true; M.t0ISR = M.t; try { M.prog.chama(h.fn); } finally { M.emISR = false; } // a interrupção cai no meio da leitura
    const n = ler(); const largura = 2 ** t.bits; const r = (Math.floor(((n % largura) + largura) % largura / 256) * 256) + (v & 255);
    return enrola(t, r);
  };

  // ---------- texto ----------
  M.numTexto = (t, v) => t.k === 'float' ? (Number.isNaN(v) ? 'nan' : v === Infinity ? 'inf' : v === -Infinity ? '-inf' : casas(v, 2)) : t.nome === 'char' ? String.fromCharCode(v) : String(v);
  const casas = (v, n) => { const s = (Math.abs(v) + 10 ** -(n + 7)).toFixed(n); return v < 0 && Number(s) !== 0 ? `-${s}` : s; };
  const imprimivel = ({ t, v }, extra) => {
    if (t.k === 'arr' && t.de.nome === 'char') return lerChars(v);
    if (t.k === 'arr' || t.k === 'struct' || t.k === 'lib') falhaRodando(M.linha, 'Serial.print não imprime um vetor ou struct inteiro. Imprima campo por campo.', 'Serial.print cannot print a whole array or struct. Print it field by field.');
    if (t.k === 'float') return extra == null ? M.numTexto(t, v) : casas(v, extra);
    if (ehNum(t) && extra != null && extra !== 10) return (v < 0 ? v + 2 ** Math.max(32, t.bits) : v).toString(extra).toUpperCase();
    return ehNum(t) ? M.numTexto(t, v) : String(v);
  };
  const porSerial = (s, l) => {
    if (M.serialLig == null) { suspeita('semserial', 'O sketch escreve na Serial sem `Serial.begin(...)` no setup: nada sai.', 'The sketch writes to Serial without `Serial.begin(...)` in setup: nothing comes out.'); return; }
    if (M.emISR) suspeita('serialisr', 'Serial dentro da interrupção: ela usa interrupções para enviar e pode travar a placa. Anote numa variável e imprima no loop.', 'Serial inside the interrupt: it needs interrupts to send and can hang the board. Store a flag and print in loop.');
    const porByte = 1e7 / M.serialLig; // 10 bits por byte (8N1)
    M.txLivre = Math.max(M.txLivre || 0, M.t) + s.length * porByte; const cheio = M.txLivre - M.t - 64 * porByte;
    if (cheio > 0 && !M.emISR) M.avanca(cheio);
    for (const c of s) if (c === '\n') { log.linhas.push({ t: M.t, txt: log.serial.replace(/\r/g, '') }); log.serial = ''; } else log.serial += c;
  };
  function formata(fmt, args, l) {
    let i = 0;
    return fmt.replace(/%([-0 +]*)(\d*)(?:\.(\d+))?(l{0,2})([duixXscf%])/g, (tudo, fl, w, pr, lg, c) => {
      if (c === '%') return '%';
      const a = args[i++]; if (!a) falhaRodando(l, `O formato \`${fmt}\` pede mais valores do que recebeu.`, `The format \`${fmt}\` needs more values than it got.`);
      let s;
      if (c === 'f') s = uno ? '?' : (a.t.k === 'float' ? a.v : falhaRodando(l, '`%f` quer um float. Para inteiro, use `%d`.', '`%f` wants a float. For an integer, use `%d`.')).toFixed(pr === undefined ? 6 : +pr);
      else if (c === 's') { if (a.t.k === 'str') falhaRodando(l, '`%s` quer um `char*`. Com String, use `.c_str()`.', '`%s` wants a `char*`. With String, use `.c_str()`.'); if (ehNum(a.t)) falhaRodando(l, '`%s` é para texto. Para inteiro, use `%d`.', '`%s` is for text. For an integer, use `%d`.'); s = comoTexto(a.t, a.v); }
      else {
        if (!ehNum(a.t)) falhaRodando(l, `\`${tudo}\` quer um número.`, `\`${tudo}\` wants a number.`);
        if (a.t.k === 'float') falhaRodando(l, `\`${tudo}\` quer um inteiro e recebeu float. ${uno ? 'No Uno, separe parte inteira e decimal ou use Serial.print.' : 'Use `%.2f`.'}`, `\`${tudo}\` wants an integer and got a float. ${uno ? 'On the Uno, split the whole and decimal parts or use Serial.print.' : 'Use `%.2f`.'}`);
        if (uno && a.t.bits === 32 && !lg) suspeita('fmtlong', `\`${tudo}\` com um long no Uno: use \`%l${c}\`, senão sai só metade do número.`, `\`${tudo}\` with a long on the Uno: use \`%l${c}\`, or only half of the number is printed.`);
        let v = a.v; if (uno && a.t.bits === 32 && !lg) v = c === 'u' ? v & 65535 : v << 16 >> 16;
        s = c === 'c' ? String.fromCharCode(v) : c === 'x' ? (v >>> 0).toString(16) : c === 'X' ? (v >>> 0).toString(16).toUpperCase() : String(c === 'u' && v < 0 ? v + 2 ** (lg || !uno ? 32 : 16) : v);
        if (fl.includes('+') && v >= 0) s = '+' + s;
      }
      w = +w || 0; while (s.length < w) s = fl.includes('-') ? s + ' ' : fl.includes('0') && c !== 's' ? (s[0] === '-' ? '-0' + s.slice(1) : '0' + s) : ' ' + s;
      return s;
    });
  }

  // ---------- funções do Arduino ----------
  const f = (r, p, fn, x) => ({ r, p, f: fn, ...x });
  const custo = (a, b) => { M.t += uno ? a : b; if (M.t >= M.prox) processa(); };
  const naISR = nm => { if (M.emISR) queima('isr', `\`${nm}\` dentro da interrupção: o relógio está parado ali e a placa trava.`, `\`${nm}\` inside the interrupt: the clock is stopped there and the board hangs.`); };
  const num2 = nome => ({ tipo: ({ xs, l, erro, comum, intN }) => { if (xs.length !== 2) erro(l, `\`${nome}\` pede 2 valores.`, `\`${nome}\` takes 2 values.`); if (!xs.every(x => ehNum(x.t))) erro(l, `\`${nome}\` compara números.`, `\`${nome}\` compares numbers.`); const t = xs[0].t === xs[1].t ? xs[0].t : comum(xs[0].t, xs[1].t), [a, b] = xs; return { t, f: nome === 'min' ? F => { const x = a.f(F), y = b.f(F); return enrola(t, x < y ? x : y); } : F => { const x = a.f(F), y = b.f(F); return enrola(t, x > y ? x : y); } }; } });
  M.funcoes = {
    pinMode: f(T.void, ['int', 'int'], (M, [p, m], l) => { pinoOk(p, l); if (!uno && m === 1 && SO_ENTRADA.includes(p)) falhaRodando(l, `O GPIO ${p} do ESP32 só serve de entrada.`, `GPIO ${p} of the ESP32 is input only.`); if (!uno && (m === 2 || m === 3) && SO_ENTRADA.includes(p)) suspeita('sempull', `O GPIO ${p} do ESP32 não tem pull-up interno.`, `GPIO ${p} of the ESP32 has no internal pull-up.`); custo(4, .5); modos.set(p, m); if (m === 1) { cfg.aoMudar?.(p, saida.get(p) ? 255 : 0, M.t / 1000, M); cargas(p, saida.get(p), l); grava(p, saida.get(p) || 0); } else { cfg.aoMudar?.(p, null, M.t / 1000, M); anota(p); } }),
    digitalWrite: f(T.void, ['int', 'int'], (M, [p, v], l) => { custo(4, .1); escreve(p, v, l); }),
    digitalRead: f('int', ['int'], (M, [p], l) => { custo(4, .1); pinoOk(p, l); const n = nivel(p); if (n == null) { suspeita('flutua', `O pino ${p} está solto (flutuando): a leitura é ruído. Use INPUT_PULLUP ou um resistor.`, `Pin ${p} is floating: the reading is noise. Use INPUT_PULLUP or a resistor.`); return Math.floor(M.t / 700) % 3 ? 1 : 0; } return n; }),
    analogRead: f('int', ['int'], (M, [p], l) => {
      custo(uno ? 112 : 40, 40); if (uno && p >= 0 && p < 6) p += 14; if (uno && (p < 14 || p > 19)) falhaRodando(l, `O pino ${p} não lê tensão. Use A0 a A5.`, `Pin ${p} does not read voltage. Use A0 to A5.`);
      if (!uno && !ADC1.includes(p) && !ADC2.includes(p)) falhaRodando(l, `O GPIO ${p} não tem conversor analógico.`, `GPIO ${p} has no analog converter.`);
      if (!uno && ADC2.includes(p) && M.wifi) { suspeita('adc2', `O GPIO ${p} usa o ADC2, que o Wi-Fi ocupa: a leitura falha. Use um pino do ADC1 (32 a 39).`, `GPIO ${p} uses ADC2, which Wi-Fi takes over: the reading fails. Use an ADC1 pin (32 to 39).`); return 0; }
      const v = tensaoEm(p); if (v == null) { suspeita('flutuaA', 'Este pino analógico está solto: a leitura é ruído.', 'This analog pin is floating: the reading is noise.'); return 200 + Math.floor(M.t) % 300; }
      if (v > vcc + .3) queima('tensao', `Chegaram ${v.toFixed(1)} V num pino que aguenta ${vcc} V.`, `${v.toFixed(1)} V reached a pin that tolerates ${vcc} V.`, l);
      let g = log.leituras.get(`a${p}`); if (!g) log.leituras.set(`a${p}`, g = []); if (g.length < 6000) g.push([M.t, v / vcc]);
      const n = uno ? 1024 : 4096; return Math.max(0, Math.min(n - 1, Math.floor(v / (uno ? 5 : 3.3) * n)));
    }),
    analogWrite: f(T.void, ['int', 'int'], (M, [p, v], l) => {
      custo(8, 1); pinoOk(p, l); modos.set(p, 1);
      if (v < 0 || v > 255) { suspeita('pwmfaixa', `analogWrite recebeu ${v}. A faixa é 0 a 255; fora dela o valor dá a volta. Use constrain.`, `analogWrite got ${v}. The range is 0 to 255; outside it the value wraps. Use constrain.`); v &= 255; }
      if (uno && !PWM_UNO.includes(p)) { suspeita('sempwm', `O pino ${p} do Uno não tem PWM: só liga ou desliga. Use 3, 5, 6, 9, 10 ou 11.`, `Uno pin ${p} has no PWM: it only switches on or off. Use 3, 5, 6, 9, 10 or 11.`); v = v >= 128 ? 255 : 0; }
      if (M.servoLig && uno && (p === 9 || p === 10)) { suspeita('servopwm', 'Com a biblioteca Servo em uso, os pinos 9 e 10 do Uno perdem o PWM.', 'With the Servo library in use, Uno pins 9 and 10 lose PWM.'); v = v >= 128 ? 255 : 0; }
      cargas(p, v > 0, l); cfg.aoMudar?.(p, v, M.t / 1000, M); saida.set(p, v > 0 ? 1 : 0); pwm.set(p, v); grava(p, v / 255);
    }),
    millis: f(ulong, [], () => ms()), micros: f(ulong, [], () => us()),
    delay: f(T.void, [ulong], (M, [n]) => { naISR('delay'); M.avanca(n * 1000); }),
    delayMicroseconds: f(T.void, [uint(uno)], (M, [n]) => { if (uno && n > 16383) suspeita('delayus', 'delayMicroseconds só é exato até 16383 µs. Para mais, use delay.', 'delayMicroseconds is only accurate up to 16383 µs. For more, use delay.'); if (M.emISR) { M.t += n; return; } M.avanca(n); }),
    pulseIn: f(ulong, ['int', 'int', ulong], (M, [p, v, lim = 1e6], l) => {
      naISR('pulseIn'); pinoOk(p, l); const ate = M.t + lim, espera = alvo => { while (nivel(p) !== alvo) { const d = Math.min(M.prox, ate) - M.t; M.avanca(Math.max(.5, d)); if (M.t >= ate && nivel(p) !== alvo) return false; } return true; };
      const op = v ? 0 : 1; if (!espera(op) || !espera(v)) return 0; const a = M.t; if (!espera(op)) return 0; return Math.round(M.t - a);
    }, { min: 2 }),
    attachInterrupt: f(T.void, ['int', Q.func, 'int'], (M, [p, fn, m], l) => { if (p < 0) falhaRodando(l, 'Este pino não tem interrupção externa. No Uno, só o 2 e o 3.', 'This pin has no external interrupt. On the Uno, only 2 and 3.'); ints.set(uno ? p + 2 : p, { fn, modo: m }); }),
    detachInterrupt: f(T.void, ['int'], (M, [p]) => { ints.delete(uno ? p + 2 : p); }),
    digitalPinToInterrupt: f('int', ['int'], (M, [p]) => uno ? (p === 2 ? 0 : p === 3 ? 1 : -1) : p),
    noInterrupts: f(T.void, [], () => { M.intLig = false; M.desdeInt = M.t; }), interrupts: f(T.void, [], () => { if (!M.intLig) log.semInt = Math.max(log.semInt || 0, M.t - M.desdeInt); M.intLig = true; atende(); }),
    tone: f(T.void, ['int', uint(uno), ulong], (M, [p, h, d], l) => { pinoOk(p, l); modos.set(p, 1); saida.set(p, 1); grava(p, 1); if (d) M.agenda(M.t + d * 1000, () => { saida.set(p, 0); grava(p, 0); }); }, { min: 2 }),
    noTone: f(T.void, ['int'], (M, [p]) => { saida.set(p, 0); grava(p, 0); }),
    map: f(long_, [long_, long_, long_, long_, long_], (M, [x, a, b, c, d], l) => { if (a === b) falhaRodando(l, 'map com a faixa de entrada vazia divide por zero.', 'map with an empty input range divides by zero.'); return enrola(i32, Math.trunc(enrola(i32, enrola(i32, x - a) * (d - c)) / (b - a)) + c); }),
    constrain: { tipo: ({ xs, l, erro, comum }) => { if (xs.length !== 3) erro(l, '`constrain` pede 3 valores: valor, mínimo, máximo.', '`constrain` takes 3 values: value, minimum, maximum.'); const t = comum(comum(xs[0].t, xs[1].t), xs[2].t); return { t, f: F => { const v = xs[0].f(F), a = xs[1].f(F), b = xs[2].f(F); return enrola(t, v < a ? a : v > b ? b : v); } }; } },
    min: num2('min'), max: num2('max'),
    abs: { tipo: ({ xs, l, erro, promove }) => { if (xs.length !== 1 || !ehNum(xs[0].t)) erro(l, '`abs` pede 1 número.', '`abs` takes 1 number.'); const t = promove(xs[0].t); return { t, f: F => enrola(t, Math.abs(xs[0].f(F))) }; } },
    round: f(long_, [T.dbl], (M, [x]) => Math.sign(x) * Math.round(Math.abs(x))),
    sq: { tipo: ({ xs, l, erro, promove }) => { if (xs.length !== 1) erro(l, '`sq` pede 1 número.', '`sq` takes 1 number.'); const t = promove(xs[0].t); return { t, f: F => { const v = xs[0].f(F); return enrola(t, v * v); } }; } },
    random: f(long_, [long_, long_], (M, [a, b]) => { M.sorte = (Math.imul(M.sorte ?? 7919, 1103515245) + 12345) >>> 0; const r = (M.sorte >>> 8) / 2 ** 24; return b === undefined ? Math.floor(r * a) : a + Math.floor(r * (b - a)); }, { min: 1 }),
    randomSeed: f(T.void, [ulong], (M, [s]) => { M.sorte = s || 1; }),
    lowByte: f(T.u8, [ulong], (M, [x]) => x & 255), highByte: f(T.u8, [ulong], (M, [x]) => x >>> 8 & 255),
    bitRead: f('int', [ulong, 'int'], (M, [x, b]) => x >>> b & 1), bit: f(ulong, ['int'], (M, [b]) => (1 << b) >>> 0),
    bitSet: f(T.void, [Q.ref, 'int'], (M, [r, b]) => r.s(enrola(r.t, r.g() | 1 << b))), bitClear: f(T.void, [Q.ref, 'int'], (M, [r, b]) => r.s(enrola(r.t, r.g() & ~(1 << b)))), bitWrite: f(T.void, [Q.ref, 'int', 'int'], (M, [r, b, v]) => r.s(enrola(r.t, v ? r.g() | 1 << b : r.g() & ~(1 << b)))),
    isnan: f(T.bool, [T.dbl], (M, [x]) => Number.isNaN(x) ? 1 : 0),
    String: f(T.str, [Q.any, 'int'], (M, [a, n]) => !a ? '' : a.t.k === 'arr' ? lerChars(a.v) : imprimivel(a, n), { min: 0 }),
    F: f(T.cstr, [Q.texto], (M, [s]) => s),
    strcmp: f('int', [Q.texto, Q.texto], (M, [a, b]) => a < b ? -1 : a > b ? 1 : 0), strlen: f('int', [Q.texto], (M, [a]) => a.length), atoi: f('int', [Q.texto], (M, [a]) => parseInt(a, 10) || 0), atof: f(flt, [Q.texto], (M, [a]) => parseFloat(a) || 0),
    snprintf: f('int', [Q.vet, 'int', Q.texto], (M, [buf, n, fmt, ...r], l) => { if (n > buf.length) falhaRodando(l, `snprintf recebeu tamanho ${n} e o vetor tem ${buf.length}. Use \`sizeof(vetor)\`.`, `snprintf got size ${n} and the array has ${buf.length}. Use \`sizeof(array)\`.`); const s = formata(fmt, r, l); for (let i = 0; i < n; i++) buf[i] = i < n - 1 ? s.charCodeAt(i) || 0 : 0; return s.length; }, { resto: true, min: 3 }),
    memcpy: f(T.void, [Q.any, Q.any, 'int'], (M, [a, b, n], l) => { if (a.t.k !== 'arr' || b.t.k !== 'arr') falhaRodando(l, 'Nesta bancada `memcpy` copia de um vetor para outro.', 'On this bench `memcpy` copies one array to another.'); for (let i = 0, q = Math.floor(n / bytesDe(a.t.de)); i < q; i++) { if (i >= a.v.length || i >= b.v.length) falhaRodando(l, '`memcpy` passou do fim do vetor.', '`memcpy` ran past the end of the array.'); a.v[i] = b.v[i]; } }),
    makeWord: f(T.u16, ['int', 'int'], (M, [a, b]) => (a & 255) << 8 | b & 255),
    memset: f(T.void, [Q.vet, 'int', 'int'], (M, [b, v, n]) => { for (let i = 0; i < Math.min(n, b.length); i++) b[i] = v; }),
  };
  function uint(u) { return u ? { ...T.u16, nome: 'unsigned int' } : { ...T.u32, nome: 'unsigned int' }; }
  const M1 = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, atan: Math.atan, exp: Math.exp, log: Math.log, log10: Math.log10, floor: Math.floor, ceil: Math.ceil, fabs: Math.abs };
  const real = uno ? T.float : T.dbl;
  for (const k in M1) M.funcoes[k] = f(real, [real], (M, [x]) => enrola(real, M1[k](x)));
  M.funcoes.pow = f(real, [real, real], (M, [a, b]) => enrola(real, a ** b)); M.funcoes.fmod = f(real, [real, real], (M, [a, b]) => enrola(real, a % b)); M.funcoes.atan2 = f(real, [real, real], (M, [a, b]) => enrola(real, Math.atan2(a, b)));

  const c = v => ({ v, t: 'int' });
  M.constantes = { HIGH: c(1), LOW: c(0), INPUT: c(0), OUTPUT: c(1), INPUT_PULLUP: c(2), CHANGE: c(1), FALLING: c(2), RISING: c(3), DEC: c(10), HEX: c(16), BIN: c(2), LED_BUILTIN: c(uno ? 13 : 2), PI: { v: Math.PI, t: T.float }, NAN: { v: NaN, t: T.float }, INT_MAX: { v: uno ? 32767 : 2147483647, t: 'int' } };
  if (uno) [0, 1, 2, 3, 4, 5].forEach(i => { M.constantes[`A${i}`] = c(14 + i); }); else { M.constantes.INPUT_PULLDOWN = c(3); }

  // ---------- objetos ----------
  const O = (nome, metodos) => ({ k: 'lib', nome, metodos, inst: {} });
  const prn = nl => f('int', [Q.any, 'int'], (M, [a, n], l) => { const s = (a ? imprimivel(a, n) : '') + (nl ? '\r\n' : ''); porSerial(s, l); return s.length; }, { min: nl ? 0 : 1 });
  const rx = []; for (const [t, s] of cfg.serialEntra || []) M.agenda(t * 1000, () => { for (const ch of s) rx.push(ch.charCodeAt(0)); });
  // leituras que esperam: cada byte tem um prazo (1 s, ou o do setTimeout)
  let prazo = 1000;
  const espia = () => { const t0 = M.t; while (!rx.length && M.t - t0 < prazo * 1000) M.avanca(100); return rx.length ? rx[0] : -1; }, chega = () => { const b = espia(); if (b >= 0) rx.shift(); return b; };
  const lerAte = para => { let s = ''; for (;;) { const b = chega(); if (b < 0 || para(b)) return s; s += String.fromCharCode(b); } };
  M.objetos = {
    Serial: O('Serial', { begin: f(T.void, [ulong], (M, [b]) => { M.serialLig = b; }), print: prn(false), println: prn(true), write: f('int', [Q.any], (M, [a]) => { porSerial(ehNum(a.t) ? String.fromCharCode(a.v & 255) : String(comoTexto(a.t, a.v))); return 1; }),
      available: f('int', [], () => rx.length), read: f('int', [], () => rx.length ? rx.shift() : -1), peek: f('int', [], () => rx.length ? rx[0] : -1), flush: f(T.void, [], () => { if (M.txLivre > M.t) M.avanca(M.txLivre - M.t); }), setTimeout: f(T.void, [ulong], (M, [t]) => { prazo = t; }),
      readStringUntil: f(T.str, [T.char], (M, [c]) => lerAte(b => b === c)), readString: f(T.str, [], () => lerAte(() => false)),
      readBytes: f('int', [Q.vet, 'int'], (M, [v, n]) => { let i = 0; for (; i < n; i++) { const b = chega(); if (b < 0) break; v[i] = b; } return i; }),
      parseInt: f(long_, [], () => { let b = espia(), s = ''; while (b >= 0 && b !== 45 && !(b >= 48 && b <= 57)) { rx.shift(); b = espia(); } while (b >= 48 && b <= 57 || b === 45 && !s) { s += String.fromCharCode(rx.shift()); b = espia(); } return parseInt(s, 10) || 0; }),
      ...(uno ? {} : { printf: f('int', [Q.texto], (M, [fmt, ...r], l) => { const s = formata(fmt, r, l); porSerial(s, l); return s.length; }, { resto: true }) }) }),
  };
  if (cfg.i2c) {
    const W = { lig: false, end: 0, tx: [], rx: [] }; const tb = n => M.avanca(n * 9e6 / (W.hz || 100000) + 20);
    const pronto = l => { if (!W.lig) falhaRodando(l, 'Faltou `Wire.begin()` no setup: sem isso o barramento I2C não funciona.', '`Wire.begin()` is missing in setup: without it the I2C bus does not work.'); naISR('Wire'); };
    const end = (e, l) => { if (e > 127) falhaRodando(l, `0x${e.toString(16)} não é um endereço de 7 bits. A biblioteca Wire põe o bit de leitura/escrita sozinha.`, `0x${e.toString(16)} is not a 7-bit address. The Wire library adds the read/write bit by itself.`); return e; };
    const pede = f(T.u8, ['int', 'int', 'int'], (M, [e, n], l) => { pronto(l); end(e, l); const d = cfg.i2c[e]; const vivo = d && (!d.vivo || d.vivo(M.t / 1000)); tb(1 + (vivo ? n : 0)); W.rx = vivo ? d.le(n, M.t / 1000).slice(0, Math.min(n, 32)) : []; log.i2c.push({ t: M.t, tipo: 'le', end: e, bytes: [...W.rx], ok: !!vivo }); return W.rx.length; }, { min: 2 });
    M.objetos.Wire = O('Wire', { begin: f(T.void, ['int', 'int'], () => { W.lig = true; }, { min: 0 }), setClock: f(T.void, [ulong], (M, [h]) => { W.hz = h; }), beginTransmission: f(T.void, ['int'], (M, [e], l) => { pronto(l); W.end = end(e, l); W.tx = []; W.abre = true; }),
      write: f('int', [Q.any, 'int'], (M, [a, n], l) => { if (!W.abre) falhaRodando(l, 'Wire.write vem entre beginTransmission e endTransmission.', 'Wire.write goes between beginTransmission and endTransmission.'); if (a.t.k === 'arr') W.tx.push(...a.v.slice(0, n ?? a.v.length)); else if (ehNum(a.t)) W.tx.push(a.v & 255); else W.tx.push(...[...a.v].map(x => x.charCodeAt(0))); return 1; }, { min: 1 }),
      endTransmission: f(T.u8, [T.bool], (M, [stop = 1], l) => { pronto(l); W.abre = false; const d = cfg.i2c[W.end], vivo = d && (!d.vivo || d.vivo(M.t / 1000)); tb(1 + (vivo ? W.tx.length : 0)); log.i2c.push({ t: M.t, tipo: 'escreve', end: W.end, bytes: [...W.tx], ok: !!vivo, stop: !!stop }); if (!vivo) return 2; d.escreve?.(W.tx, M.t / 1000); return 0; }, { min: 0 }),
      requestFrom: pede, available: f('int', [], () => W.rx.length), read: f('int', [], () => W.rx.length ? W.rx.shift() : -1) });
  }
  if (uno) {
    M.funcoes.cli = M.funcoes.noInterrupts; M.funcoes.sei = M.funcoes.interrupts;
    const cel = (e, l) => { if (e < 0 || e >= 1024) falhaRodando(l, `A EEPROM do Uno vai de 0 a 1023; o endereço ${e} não existe.`, `The Uno EEPROM goes from 0 to 1023; address ${e} does not exist.`); return e; };
    const poe = (e, b) => { if (M.emISR) naISR('EEPROM'); M.desgaste[e]++; log.eepromGrava++; if (cfg.quedaNoByte?.includes(log.eepromGrava)) { M.avanca(1500); eeprom[e] = b & 255 ^ 0xA5; log.resets.push({ t: M.t, por: 'energia' }); throw RESET; }  M.avanca(3300); eeprom[e] = b & 255; }; // 3,3 ms por byte; quedaNoByte corta a energia no meio de um byte, que fica estragado
    M.objetos.EEPROM = O('EEPROM', { length: f('int', [], () => 1024), read: f(T.u8, ['int'], (M, [e], l) => eeprom[cel(e, l)]), write: f(T.void, ['int', T.u8], (M, [e, b], l) => poe(cel(e, l), b)), update: f(T.void, ['int', T.u8], (M, [e, b], l) => { if (eeprom[cel(e, l)] !== b) poe(e, b); }),
      put: f(T.void, ['int', Q.any], (M, [e, a], l) => { const bs = emBytes(a.t, a.v); cel(e, l); cel(e + bs.length - 1, l); bs.forEach((b, i) => { if (eeprom[e + i] !== b) poe(e + i, b); }); }),
      get: f(T.void, ['int', Q.ref], (M, [e, r], l) => { const n = bytesDe(r.t); cel(e, l); cel(e + n - 1, l); r.s(deBytes(r.t, eeprom.slice(e, e + n))); }) });
    let wd = null;
    const PER = [15, 30, 60, 120, 250, 500, 1000, 2000, 4000, 8000]; ['15MS', '30MS', '60MS', '120MS', '250MS', '500MS', '1S', '2S', '4S', '8S'].forEach((n, i) => { M.constantes[`WDTO_${n}`] = c(i); });
    M.funcoes.wdt_enable = f(T.void, ['int'], (M, [k]) => { wd = (PER[k] ?? 2000) * 1000; M.wdt = { per: wd, limite: M.t + wd }; log.wdt = wd / 1000; marca(); });
    M.funcoes.wdt_reset = f(T.void, [], () => { if (M.wdt) { if (M.emISR) suspeita('wdtisr', 'O cão de guarda está sendo alimentado dentro da interrupção: ela continua viva mesmo com o loop travado.', 'The watchdog is being fed inside the interrupt: it stays alive even when loop is stuck.'); M.wdt.limite = M.t + M.wdt.per; marca(); } });
    M.funcoes.wdt_disable = f(T.void, [], () => { M.wdt = null; marca(); });
  }
  const lib = (nome, metodos, cria) => ({ k: 'lib', nome, metodos, cria: cria || (() => ({})) });
  M.classes = {};
  if (cfg.servo || uno) M.classes.Servo = lib('Servo', { attach: f(T.u8, ['int', 'int', 'int'], (M, [p], l, o) => { pinoOk(p, l); o.pino = p; M.servoLig = true; return 1; }, { min: 1 }), write: f(T.void, ['int'], (M, [a], l, o) => { if (o.pino === undefined) falhaRodando(l, 'Faltou `attach(pino)` antes de mover o servo.', '`attach(pin)` is missing before moving the servo.'); a = Math.max(0, Math.min(180, a)); if (o.ang !== a) { o.ang = a; log.servo.push([M.t, a, o.pino]); grava(o.pino, a / 180); } }), read: f('int', [], (M, a, l, o) => o.ang ?? 0), detach: f(T.void, [], (M, a, l, o) => { o.pino = undefined; }) });
  if (!uno) {
    const R = cfg.rede || {};
    const temWifi = () => (R.wifi ? R.wifi(M.t / 1000) : true), temBroker = () => temWifi() && (R.broker ? R.broker(M.t / 1000) : true), mudo = () => !!R.mudo?.(M.t / 1000);
    const W = { ini: null, desde: null }; M.W = W;
    const lig = () => { // Wi-Fi: leva 1,8 s para entrar na rede; caiu, o núcleo do ESP32 tenta sozinho
      if (W.ini == null) return false; if (!temWifi()) { W.desde = null; return false; }
      if (W.desde == null) W.desde = M.t + (W.jaFoi ? 1200000 : 1800000); if (M.t >= W.desde) { W.jaFoi = true; return true; } return false; };
    Object.assign(M.constantes, { WL_CONNECTED: c(3), WL_IDLE_STATUS: c(0), WL_DISCONNECTED: c(6), WIFI_STA: c(1), WIFI_OFF: c(0), ESP_SLEEP_WAKEUP_TIMER: c(4), ESP_SLEEP_WAKEUP_EXT0: c(2), ESP_SLEEP_WAKEUP_UNDEFINED: c(0), GPIO_NUM_33: c(33), GPIO_NUM_27: c(27) });
    const inicia = () => { if (W.ini == null) { W.ini = M.t; W.desde = temWifi() ? M.t + 1800000 : null; M.wifi = true; M.radioDesde = M.t; } };
    const desliga = () => { if (M.radioDesde != null) { M.radioUs += M.t - M.radioDesde; M.radioDesde = null; } W.ini = W.desde = null; M.wifi = null; }; M.desligaRadio = desliga;
    M.objetos.WiFi = O('WiFi', { mode: f(T.void, ['int'], (M, [m]) => { if (!m) desliga(); }), begin: f('int', [Q.texto, Q.texto], () => { inicia(); return 6; }), status: f('int', [], () => { custo(5, 5); return lig() ? 3 : 6; }), disconnect: f(T.void, [T.bool], () => desliga(), { min: 0 }), reconnect: f(T.void, [], () => inicia()), setAutoReconnect: f(T.void, [T.bool], () => {}) });
    const B = M.broker = { retidas: new Map(), recebidas: [], sessoes: [] };
    const recebe = (o, top, pay, ret, qos, will) => { B.recebidas.push({ t: M.t, topico: top, carga: pay, qos, retida: !!ret, testamento: !!will }); if (ret) B.retidas.set(top, pay); };
    const casa = (filtro, top) => { const a = filtro.split('/'), b = top.split('/'); for (let i = 0; i < a.length; i++) { if (a[i] === '#') return true; if (a[i] !== '+' && a[i] !== b[i]) return false; } return a.length === b.length; };
    const vivo = o => { if (o.con && !(lig() && temBroker())) { o.con = false; if (o.will && !o.adeus) recebe(o, ...o.will, true); } return !!o.con; };
    const net = seg => lib(seg ? 'WiFiClientSecure' : 'WiFiClient', seg ? { setCACert: f(T.void, [Q.texto], (M, [x], l, o) => { o.ca = x; }), setInsecure: f(T.void, [], (M, a, l, o) => { o.inseguro = true; }) } : {}, () => ({ seg }));
    M.classes.WiFiClient = net(false); M.classes.WiFiClientSecure = net(true);
    const T_STR = Q.texto;
    const pub = (M, [top, pay, ret = 0, qos = 0], l, o) => {
      if (/[+#]/.test(top)) falhaRodando(l, 'Os coringas + e # só valem para assinar; publicar pede o tópico exato.', 'The + and # wildcards are only for subscribing; publishing needs the exact topic.');
      if (!vivo(o)) return 0; M.avanca((R.latencia ?? 30) * 1000 * (qos ? 1 : .1));
      if (mudo()) { if (!qos) return 1; M.avanca(1e6); o.con = false; if (o.will) recebe(o, ...o.will, true); return 0; } // conexão meio morta: QoS 0 some calada, QoS 1 percebe
      if (!vivo(o)) return 0; recebe(o, top, pay, ret, qos); if (qos && R.perdeAck?.(M.t / 1000)) return 0; return 1;
    };
    M.classes.MQTTClient = lib('MQTTClient', {
      begin: f(T.void, [T_STR, Q.any, Q.any], (M, a, l, o) => { o.host = a[0]; const p = a.length > 2 ? a[1].v : null, n = a[a.length - 1]; if (n.t.k !== 'lib') falhaRodando(l, 'O último valor de `mqtt.begin` é o cliente de rede.', 'The last value of `mqtt.begin` is the network client.'); o.net = n.v; o.porta = p ?? 1883; }, { min: 2 }),
      setWill: f(T.void, [T_STR, T_STR, T.bool, 'int'], (M, [a, b, r = 0, q = 0], l, o) => { o.will = [a, b, r, q]; if (o.con) suspeita('willtarde', 'setWill depois de conectar não vale: o testamento vai junto com o CONNECT.', 'setWill after connecting has no effect: the will travels with CONNECT.'); }, { min: 2 }),
      onMessage: f(T.void, [Q.func], (M, [fn], l, o) => { o.cb = fn; }), setKeepAlive: f(T.void, ['int'], () => {}), setTimeout: f(T.void, ['int'], () => {}), setCleanSession: f(T.void, [T.bool], () => {}),
      connect: f(T.bool, [T_STR, T_STR, T_STR], (M, [id, u, s], l, o) => {
        if (!o.net) falhaRodando(l, 'Faltou `mqtt.begin(...)` antes de conectar.', '`mqtt.begin(...)` is missing before connecting.'); const x = { t: M.t, ok: false }; log.conexoes.push(x);
        if (!lig()) { M.avanca(5000); return 0; }
        if (!temBroker()) { M.avanca(1e6); return 0; }
        if (o.porta === 8883 && !o.net.seg) { M.avanca(3e5); suspeita('porta', 'A porta 8883 espera TLS: use WiFiClientSecure com o certificado.', 'Port 8883 expects TLS: use WiFiClientSecure with the certificate.'); return 0; }
        if (o.net.seg && o.porta === 1883) { M.avanca(3e5); suspeita('porta', 'O cliente fala TLS e a porta 1883 do broker espera texto aberto: use a 8883.', 'The client speaks TLS and broker port 1883 expects plain text: use 8883.'); return 0; }
        if (o.net.seg && !o.net.ca && !o.net.inseguro) { M.avanca(3e5); suspeita('semca', 'WiFiClientSecure sem `setCACert`: a placa não tem como conferir o servidor e recusa.', 'WiFiClientSecure without `setCACert`: the board cannot verify the server and refuses.'); return 0; }
        if (R.senha && s !== R.senha) { M.avanca(2e5); suspeita('senha', 'O broker recusou o usuário ou a senha.', 'The broker refused the user or password.'); return 0; }
        M.avanca(o.net.seg ? 9e5 : 1.5e5); if (!temBroker()) return 0; o.con = true; o.adeus = false; o.subs = []; x.ok = true; B.sessoes.push({ t: M.t, id, tls: !!o.net.seg, conferido: !!o.net.ca, will: o.will }); return 1;
      }, { min: 1 }),
      connected: f(T.bool, [], (M, a, l, o) => vivo(o) ? 1 : 0),
      loop: f(T.bool, [], (M, a, l, o) => { custo(20, 20); if (!vivo(o)) return 0; const ch = R.mensagens || []; o.lidas ??= 0; while (M.iMsg === undefined || M.iMsg < ch.length) { M.iMsg ??= 0; const m = ch[M.iMsg]; if (!m || m[0] * 1000 > M.t) break; M.iMsg++; if (o.cb && (o.subs || []).some(s => casa(s, m[1]))) M.prog.chama(o.cb, [ref(m[1]), ref(m[2])].map((r, i) => r)); } return 1; }),
      publish: f(T.bool, [T_STR, T_STR, T.bool, 'int'], pub, { min: 2 }),
      subscribe: f(T.bool, [T_STR, 'int'], (M, [top], l, o) => { if (!vivo(o)) return 0; (o.subs ??= []).push(top); log.assinou.push({ t: M.t, topico: top }); return 1; }, { min: 1 }),
      disconnect: f(T.bool, [], (M, a, l, o) => { o.adeus = true; o.con = false; return 1; }),
    }, () => ({}));
    const ref = v => ({ g: () => v, s: x => { v = x; } });
    M.funcoes.esp_sleep_enable_timer_wakeup = f('int', [T.u64], (M, [u]) => { M.sonoUs = u; return 0; });
    M.funcoes.esp_deep_sleep_start = f(T.void, [], (M, a, l) => { if (!M.sonoUs) falhaRodando(l, 'A placa dormiu sem nada que a acorde. Chame `esp_sleep_enable_timer_wakeup(...)` antes.', 'The board fell asleep with nothing to wake it. Call `esp_sleep_enable_timer_wakeup(...)` first.'); throw DORME; });
    M.funcoes.esp_deep_sleep = f(T.void, [T.u64], (M, [u]) => { M.sonoUs = u; throw DORME; });
    M.funcoes.esp_sleep_get_wakeup_cause = f('int', [], () => M.causa || 0);
    M.funcoes.analogReadMilliVolts = f(ulong, ['int'], (M, [p], l) => Math.min(3150, Math.round(M.funcoes.analogRead.f(M, [p], l) / 4096 * 3300)));
  }
  const S = T.str;
  M.textoMet = {
    length: f('int', [], s => s.length), toInt: f(long_, [], s => parseInt(s, 10) || 0), toFloat: f(flt, [], s => Math.fround(parseFloat(s) || 0)), charAt: f(T.char, ['int'], (s, [i]) => s.charCodeAt(i) || 0), indexOf: f('int', [Q.any, 'int'], (s, [a, d]) => s.indexOf(ehNum(a.t) ? String.fromCharCode(a.v) : a.v, d), { min: 1 }),
    substring: f(S, ['int', 'int'], (s, [a, b]) => s.substring(a, b), { min: 1 }), startsWith: f(T.bool, [Q.texto], (s, [a]) => s.startsWith(a) ? 1 : 0), endsWith: f(T.bool, [Q.texto], (s, [a]) => s.endsWith(a) ? 1 : 0), equals: f(T.bool, [Q.texto], (s, [a]) => s === a ? 1 : 0), c_str: f(T.cstr, [], s => s),
    trim: f(T.void, [], (s, a, set) => set(s.trim())), toUpperCase: f(T.void, [], (s, a, set) => set(s.toUpperCase())), toLowerCase: f(T.void, [], (s, a, set) => set(s.toLowerCase())),
  };
  function emBytes(t, v) {
    if (t.k === 'arr') return v.flatMap(x => emBytes(t.de, x)); if (t.k === 'struct') return t.campos.flatMap(c2 => emBytes(c2.t, v[c2.nome]));
    const b = new DataView(new ArrayBuffer(8)); if (t.k === 'float') { b.setFloat32(0, v, true); return [0, 1, 2, 3].map(i => b.getUint8(i)); }
    if (!ehNum(t)) falhaRodando(M.linha, 'A EEPROM guarda números e structs de números. Texto de tamanho variável fica de fora.', 'The EEPROM stores numbers and structs of numbers. Variable-length text is out.');
    b.setInt32(0, v | 0, true); return Array.from({ length: bytesDe(t) }, (_, i) => b.getUint8(i));
  }
  function deBytes(t, bs) {
    if (t.k === 'arr') { const n = bytesDe(t.de); return Array.from({ length: t.n }, (_, i) => deBytes(t.de, bs.slice(i * n, i * n + n))); }
    if (t.k === 'struct') { let k = 0; return Object.fromEntries(t.campos.map(c2 => { const n = bytesDe(c2.t), r = deBytes(c2.t, bs.slice(k, k + n)); k += n; return [c2.nome, r]; })); }
    const b = new DataView(new ArrayBuffer(8)); bs.forEach((x, i) => b.setUint8(i, x)); if (t.k === 'float') return b.getFloat32(0, true); return enrola(t, b.getUint32(0, true));
  }
  M.emBytes = emBytes;
  M.reinicia = () => { modos.clear(); saida.forEach((v, p) => { if (v) grava(p, 0); }); saida.clear(); pwm.clear(); ints.clear(); pend.length = 0; M.emISR = false; M.intLig = true; M.wdt = null; M.serialLig = null; M.servoLig = false; M.passosVolta = 0; M.desligaRadio?.(); if (M.W) M.W.jaFoi = false; log.serial = ''; marca(); };
  M.marca = marca; M.processaAte = alvo => { while (M.prox <= alvo && M.t < fim) { M.t = Math.max(M.t, M.prox); while (fila.length && fila[0][0] <= M.t) { const [, fn] = fila.shift(); fn(); } marca(); if (M.t >= fim) throw FIM; } M.t = alvo; };
  return M;
}

// Roda um sketch inteiro (setup + loop) no mundo pedido. Devolve tudo o que aconteceu; nunca lança.
export function rodar(codigo, cfg = {}) {
  const M = novaPlaca(cfg); const r = { cfg, erro: null, avisos: [], falhas: M.log.falhas, M };
  let P;
  try { P = montar(codigo, M); } catch (e) { if (!(e instanceof ErroSketch)) throw e; r.erro = { tipo: e.tipo, linha: e.linha, msg: e.msg }; return fecha(); }
  M.prog = P; r.avisos = P.avisos; r.P = P;
  const minimo = (cfg.volta ?? 50);
  let frio = true;
  try {
    for (let vezes = 0; vezes < 5000; vezes++) {
      let sinal = null, volta0 = null; const acordou = M.t;
      try {
        P.inicia(frio); M.boot = M.t; M.passosVolta = 0; M.marca();
        P.chama('setup');
        for (;;) {
          const t0 = volta0 = M.t; M.passosVolta = 0; P.chama('loop'); M.voltas++;
          const d = M.t - t0; if (d > M.maiorVolta) M.maiorVolta = d;
          M.avanca(Math.max(1, minimo - d));
        }
      } catch (e) { if (typeof e !== 'symbol') throw e; sinal = e; if (sinal === FIM && volta0 != null) { const d = M.t - volta0; if (d > M.maiorVolta) M.maiorVolta = d; if (M.passosVolta > 20000 && d > 1e6) r.preso = M.linha; } }
      M.acordadoUs += M.t - acordou;
      if (sinal === FIM || sinal === QUEIMA) { r.queimou = sinal === QUEIMA; break; }
      if (sinal === RESET) { M.reinicia(); M.causa = 0; frio = true; M.t += 65000; continue; } // 65 ms de partida
      if (sinal === DORME) {
        const s = M.sonoUs; M.log.sonos.push({ t: M.t, us: s }); M.reinicia(); frio = false; M.causa = 4; M.sonoUs = 0;
        try { M.processaAte(M.t + s); } catch (e) { if (e === FIM) break; if (e === RESET) { frio = true; M.causa = 0; continue; } throw e; }
        M.t += 1; continue;
      }
    }
  } catch (e) {
    if (e instanceof ErroSketch) r.erro = { tipo: 'roda', linha: e.linha || M.linha, msg: e.msg };
    else if (e instanceof RangeError) r.erro = { tipo: 'roda', linha: M.linha, msg: ['A pilha acabou: há funções chamando umas às outras sem parar.', 'The stack ran out: functions keep calling each other.'] };
    else throw e;
  }
  return fecha();
  function fecha() {
    M.desligaRadio?.();
    if (M.log.serial) M.log.linhas.push({ t: M.t, txt: M.log.serial.replace(/\r/g, '') });
    Object.assign(r, { t: M.t / 1000, linhas: M.log.linhas, pinos: M.log.pinos, log: M.log, maiorVolta: M.maiorVolta / 1000, voltas: M.voltas, acordado: M.acordadoUs / 1000, radio: M.radioUs / 1000, broker: M.broker, eeprom: M.eeprom, desgaste: M.desgaste });
    return r;
  }
}

// Só monta e chama uma função do aluno com valores dados (testes de função). Devolve { erro } ou { valor, avisos }.
export function prepararFuncao(codigo, cfg = {}) {
  const M = novaPlaca({ dur: 1e9, ...cfg }); M.pedeSketch = false;
  try { const P = montar(codigo, M); M.prog = P; P.inicia(true); return { P, M, avisos: P.avisos, chama(nm, ...a) { M.passosVolta = 0; M.passos = 0; try { return { valor: P.chama(nm, a) }; } catch (e) { if (e instanceof ErroSketch) return { erro: { tipo: 'roda', linha: e.linha || M.linha, msg: e.msg } }; if (typeof e === 'symbol') return { erro: { tipo: 'roda', linha: M.linha, msg: ['A função não terminou.', 'The function did not finish.'] } }; throw e; } } }; }
  catch (e) { if (!(e instanceof ErroSketch)) throw e; return { erro: { tipo: e.tipo, linha: e.linha, msg: e.msg } }; }
}
