// Firefly.ino, o avesso da placa: um interpretador do pedaço de C++ que um sketch de Arduino usa.
// O texto vira árvore, a árvore vira funções JavaScript (nada de eval: a página tem CSP) e a placa simulada
// (placa.js) dá o tempo, os pinos e as bibliotecas. As contas seguem o tamanho dos tipos da placa: no Uno,
// int tem 16 bits; no ESP32, 32. Estouro, índice fora do vetor e variável sem valor viram mensagem com a linha.

export class ErroSketch extends Error {
  constructor(linha, pt, en, tipo = 'compila') { super(pt); this.linha = linha; this.msg = [pt, en]; this.tipo = tipo; }
}
const erro = (l, pt, en) => { throw new ErroSketch(l, pt, en); };
export const falhaRodando = (l, pt, en) => { throw new ErroSketch(l, pt, en, 'roda'); };

// ---------------- tipos ----------------
const I = (nome, bits, sinal) => ({ k: 'int', nome, bits, sinal });
export const T = {
  void: { k: 'void', nome: 'void' }, bool: { k: 'bool', nome: 'bool', bits: 8 }, char: I('char', 8, true), i8: I('int8_t', 8, true), u8: I('byte', 8, false),
  i16: I('int16_t', 16, true), u16: I('uint16_t', 16, false), i32: I('int32_t', 32, true), u32: I('uint32_t', 32, false), i64: I('int64_t', 64, true), u64: I('uint64_t', 64, false),
  float: { k: 'float', nome: 'float', bits: 32 }, dbl: { k: 'float', nome: 'double', bits: 64 }, str: { k: 'str', nome: 'String' }, cstr: { k: 'cstr', nome: 'const char*' }, func: { k: 'func', nome: 'função' },
};
const ehNum = t => t.k === 'int' || t.k === 'bool' || t.k === 'float';
const ehTexto = t => t.k === 'str' || t.k === 'cstr' || (t.k === 'arr' && t.de.nome === 'char');
export function enrola(t, v) {
  if (t.k === 'float') return t.bits === 32 ? Math.fround(v) : v;
  if (t.k === 'bool') return v ? 1 : 0;
  if (t.bits === 64) { v = Math.trunc(v); return t.sinal || v >= 0 ? v : v + 18446744073709551616; }
  v = Math.trunc(v);
  if (!Number.isFinite(v)) return 0;
  if (Math.abs(v) > 0x7fffffffffff) v %= 4294967296;
  switch (t.bits) {
    case 8: return t.sinal ? v << 24 >> 24 : v & 255;
    case 16: return t.sinal ? v << 16 >> 16 : v & 65535;
    default: return t.sinal ? v | 0 : v >>> 0;
  }
}
export function bytesDe(t) {
  if (t.k === 'arr') return t.n * bytesDe(t.de);
  if (t.k === 'struct') return t.campos.reduce((a, c) => a + bytesDe(c.t), 0);
  if (t.k === 'cstr' || t.k === 'str') return 2;
  return (t.bits || 8) / 8;
}
const nomeT = t => t.k === 'arr' ? `${nomeT(t.de)}[${t.n ?? ''}]` : t.nome;
const lerChars = a => { let s = ''; for (const c of a) { if (!c) break; s += String.fromCharCode(c & 255); } return s; };
export const comoTexto = (t, v) => t.k === 'arr' ? lerChars(v) : v;

// ---------------- palavras ----------------
const SIMB = ['<<=', '>>=', '...', '::', '->', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>'];
const FORA = { goto: 1, new: 1, delete: 1, template: 1, class: 1, namespace: 1, throw: 1, try: 1, union: 1, virtual: 1, operator: 1, private: 1, public: 1, typedef: 1, asm: 1, lambda: 1 };
export const LIBS = ['Wire.h', 'Servo.h', 'EEPROM.h', 'WiFi.h', 'WiFiClientSecure.h', 'WiFiClient.h', 'MQTT.h', 'avr/wdt.h', 'Arduino.h', 'esp_sleep.h', 'math.h', 'stdint.h', 'string.h', 'stdio.h'];

export function palavras(fonte) {
  const out = [], defs = new Map();
  let i = 0, l = 1;
  const n = fonte.length;
  const poe = (t, v, x) => { out.push({ t, v, l, ...x }); };
  while (i < n) {
    const c = fonte[i];
    if (c === '\n') { l++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && fonte[i + 1] === '/') { while (i < n && fonte[i] !== '\n') i++; continue; }
    if (c === '/' && fonte[i + 1] === '*') { const f = fonte.indexOf('*/', i + 2); if (f < 0) erro(l, 'Comentário `/*` sem o `*/` que fecha.', 'Comment `/*` without the closing `*/`.'); l += fonte.slice(i, f).split('\n').length - 1; i = f + 2; continue; }
    if (c === '#') {
      let f = fonte.indexOf('\n', i); if (f < 0) f = n;
      const lin = fonte.slice(i, f).replace(/\/\/.*$/, '').trim(); i = f;
      let m;
      if ((m = lin.match(/^#\s*include\s*[<"]([^>"]+)[>"]$/))) { if (!LIBS.includes(m[1])) erro(l, `A biblioteca \`${m[1]}\` não existe nesta bancada. Use o que a missão mostra.`, `The library \`${m[1]}\` does not exist on this bench. Use what the mission shows.`); continue; }
      if ((m = lin.match(/^#\s*define\s+([A-Za-z_]\w*)(\()?\s*(.*)$/))) { if (m[2]) erro(l, 'Macro com parênteses fica de fora desta bancada: escreva uma função.', 'Function-like macros are not on this bench: write a function.'); defs.set(m[1], palavras(m[3]).toks.map(x => ({ ...x, l }))); continue; }
      erro(l, `Não conheço \`${lin.split(/\s/)[0]}\`. Aqui valem \`#include\` e \`#define\` simples.`, `I don't know \`${lin.split(/\s/)[0]}\`. Only simple \`#include\` and \`#define\` work here.`);
    }
    if (/[A-Za-z_]/.test(c)) {
      let f = i + 1; while (f < n && /\w/.test(fonte[f])) f++;
      const v = fonte.slice(i, f); i = f;
      if (defs.has(v)) { for (const x of defs.get(v)) out.push({ ...x, l }); continue; }
      if (FORA[v]) erro(l, `\`${v}\` fica de fora do C++ desta bancada. Dá para resolver com funções, vetores e struct.`, `\`${v}\` is outside this bench's C++. Functions, arrays and struct are enough.`);
      poe('id', v); continue;
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(fonte[i + 1] || ''))) {
      const m = fonte.slice(i).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|\d*\.?\d+(?:[eE][+-]?\d+)?\.?|\d+\.)([uUlLfF]*)/);
      let [tudo, num, suf] = m; suf = suf.toLowerCase(); i += tudo.length;
      if (/\w/.test(fonte[i] || '')) erro(l, `Número mal escrito: \`${tudo}${fonte[i]}\`.`, `Malformed number: \`${tudo}${fonte[i]}\`.`);
      if (/[.eE]/.test(num) && !/^0x/i.test(num)) poe('num', parseFloat(num), { real: true, suf });
      else { const v = /^0b/i.test(num) ? parseInt(num.slice(2), 2) : /^0\d/.test(num) ? parseInt(num, 8) : Number(num); poe('num', v, { hex: /^0[xb]/i.test(num), suf }); }
      continue;
    }
    if (c === '"' || c === "'") {
      let s = '', j = i + 1;
      while (j < n && fonte[j] !== c) {
        if (fonte[j] === '\n') break;
        if (fonte[j] === '\\') { j++; s += { n: '\n', r: '\r', t: '\t', 0: '\0', '\\': '\\', '"': '"', "'": "'" }[fonte[j]] ?? fonte[j]; } else s += fonte[j];
        j++;
      }
      if (fonte[j] !== c) erro(l, `Faltou fechar as aspas (${c}) nesta linha.`, `The quote (${c}) is not closed on this line.`);
      i = j + 1;
      if (c === "'") { if (s.length !== 1) erro(l, 'Aspas simples guardam um caractere só. Para texto, use aspas duplas.', 'Single quotes hold one character. For text, use double quotes.'); poe('num', s.charCodeAt(0), { ch: true, suf: '' }); }
      else if (out.length && out[out.length - 1].t === 'txt') out[out.length - 1].v += s; else poe('txt', s);
      continue;
    }
    const s3 = SIMB.find(x => fonte.startsWith(x, i));
    if (s3) { poe('s', s3); i += s3.length; continue; }
    if ('+-*/%=<>!&|^~?:;,.(){}[]'.includes(c)) { poe('s', c); i++; continue; }
    if ('“”‘’'.includes(c)) erro(l, 'Aspas curvas não valem em código. Troque por " ou \'.', 'Curly quotes are not valid in code. Use " or \'.');
    erro(l, `Não entendi o caractere \`${c}\`.`, `I don't understand the character \`${c}\`.`);
  }
  return { toks: out, fim: l };
}

// ---------------- leitura (árvore) ----------------
const BASE = { void: 1, bool: 1, boolean: 1, char: 1, byte: 1, word: 1, int: 1, long: 1, short: 1, unsigned: 1, signed: 1, float: 1, double: 1, String: 1, size_t: 1, uint8_t: 1, int8_t: 1, uint16_t: 1, int16_t: 1, uint32_t: 1, int32_t: 1, uint64_t: 1, int64_t: 1, auto: 1 };
const QUAL = { const: 1, volatile: 1, static: 1, constexpr: 1, RTC_DATA_ATTR: 1, IRAM_ATTR: 1, inline: 1, PROGMEM: 1, register: 1 };
export const RESERV = new Set([...Object.keys(BASE), ...Object.keys(QUAL), 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'struct', 'enum', 'true', 'false', 'sizeof']);

export function ler(fonte, { classes = {}, uno = true } = {}) {
  const { toks, fim } = palavras(fonte);
  let p = 0;
  const structs = new Map(), enums = new Map(), EOFT = { t: 'fim', v: 'fim', l: fim };
  const tk = (k = 0) => toks[p + k] || EOFT;
  const eh = v => tk().v === v && tk().t !== 'txt' && tk().t !== 'num';
  const pega = v => eh(v) ? toks[p++] : null;
  const linhaAnt = () => (toks[p - 1] || tk()).l;
  function quer(v) {
    if (eh(v)) return toks[p++];
    const t = tk(), l = v === ';' ? linhaAnt() : t.l;
    if (v === ';') erro(l, 'Faltou o ponto e vírgula `;` no fim desta linha.', 'The semicolon `;` is missing at the end of this line.');
    if (t.t === 'fim') erro(l, `O código acabou e faltou \`${v}\`. Confira se cada \`{\` tem o seu \`}\`.`, `The code ended and \`${v}\` is missing. Check that every \`{\` has its \`}\`.`);
    erro(l, `Esperava \`${v}\` antes de \`${t.v}\`.`, `Expected \`${v}\` before \`${t.v}\`.`);
  }
  const nome = () => { const t = tk(); if (t.t !== 'id' || RESERV.has(t.v)) erro(t.l, `Esperava um nome antes de \`${t.v}\`.`, `Expected a name before \`${t.v}\`.`); p++; return t; };
  const ehTipo = (k = 0) => { const t = tk(k); return t.t === 'id' && (BASE[t.v] || QUAL[t.v] || t.v === 'struct' || structs.has(t.v) || enums.has(t.v) || classes[t.v]) && tk(k + 1).v !== '::'; };
  const INT = uno ? T.i16 : T.i32, UINT = uno ? T.u16 : T.u32;
  const intN = { ...INT, nome: 'int' }, uintN = { ...UINT, nome: 'unsigned int' }, longN = { ...T.i32, nome: 'long' }, ulongN = { ...T.u32, nome: 'unsigned long' };
  function tipo() {
    const q = {}; const ps = []; const l = tk().l;
    for (;;) {
      const t = tk();
      if (QUAL[t.v] && t.t === 'id') { q[t.v] = 1; p++; continue; }
      if (t.v === 'struct' && t.t === 'id') { p++; continue; }
      if (t.t !== 'id') break;
      if (BASE[t.v]) { ps.push(t.v); p++; continue; }
      if (!ps.length && (structs.has(t.v) || enums.has(t.v) || classes[t.v])) { p++; q.t = structs.get(t.v) || (enums.has(t.v) ? { ...intN, nome: t.v, enum: 1 } : classes[t.v]); ps.push('*'); while (QUAL[tk().v] && tk().t === 'id') { q[tk().v] = 1; p++; } break; }
      break;
    }
    if (!ps.length) erro(l, `Esperava um tipo (como \`int\`) antes de \`${tk().v}\`.`, `Expected a type (like \`int\`) before \`${tk().v}\`.`);
    let t = q.t;
    if (!t) {
      const s = ps.filter(x => x !== 'signed').join(' ');
      t = { void: T.void, bool: T.bool, boolean: T.bool, char: T.char, 'unsigned char': T.u8, byte: T.u8, uint8_t: T.u8, int8_t: T.i8, word: T.u16, uint16_t: T.u16, int16_t: T.i16, short: T.i16, 'unsigned short': T.u16,
        int: intN, unsigned: uintN, 'unsigned int': uintN, size_t: uintN, long: longN, 'long int': longN, int32_t: longN, 'unsigned long': ulongN, 'unsigned long int': ulongN, uint32_t: ulongN, 'long long': T.i64, 'unsigned long long': T.u64, int64_t: T.i64, uint64_t: T.u64,
        float: T.float, double: uno ? { ...T.float, nome: 'double' } : T.dbl, String: T.str, auto: { k: 'auto', nome: 'auto' }, '': intN }[s];
      if (!t) erro(l, `Não conheço o tipo \`${ps.join(' ')}\`.`, `I don't know the type \`${ps.join(' ')}\`.`);
    }
    let ptr = false;
    if (eh('*')) { p++; if (t.nome === 'char') t = T.cstr; else ptr = true; while (QUAL[tk().v] && tk().t === 'id') p++; }
    return { t, q, ptr };
  }
  // ---- expressões ----
  const PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  const ATR = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '&=': 1, '|=': 1, '^=': 1, '<<=': 1, '>>=': 1 };
  function expr() { let e = atrib(); while (eh(',')) { const l = tk().l; p++; e = { n: 'virgula', a: e, b: atrib(), l }; } return e; }
  function atrib() {
    if (eh('{')) return lista();
    const e = cond();
    if (tk().t === 's' && ATR[tk().v]) { const o = toks[p++]; return { n: 'atr', op: o.v, a: e, b: atrib(), l: o.l }; }
    return e;
  }
  function lista() { const l = quer('{').l, vs = []; while (!eh('}')) { if (eh('.')) erro(tk().l, 'Aqui o struct é preenchido na ordem dos campos, sem `.nome =`.', 'Here a struct is filled in field order, without `.name =`.'); vs.push(atrib()); if (!pega(',')) break; } quer('}'); return { n: 'lista', vs, l }; }
  function cond() { const e = bin(1); if (eh('?')) { const l = toks[p++].l; const a = atrib(); quer(':'); return { n: 'cond', c: e, a, b: atrib(), l }; } return e; }
  function bin(min) {
    let e = un();
    for (;;) {
      const o = tk(); const pr = o.t === 's' ? PREC[o.v] : 0;
      if (!pr || pr < min) return e;
      p++; e = { n: 'bin', op: o.v, a: e, b: bin(pr + 1), l: o.l };
    }
  }
  function un() {
    const t = tk();
    if (t.t === 's') {
      if (t.v === '-' || t.v === '+' || t.v === '!' || t.v === '~') { p++; return { n: 'un', op: t.v, a: un(), l: t.l }; }
      if (t.v === '++' || t.v === '--') { p++; return { n: 'inc', op: t.v, a: un(), pre: true, l: t.l }; }
      if (t.v === '&') { p++; return { n: 'ender', a: un(), l: t.l }; }
      if (t.v === '*') erro(t.l, 'Ponteiro com `*` fica de fora desta bancada. Use vetor com índice ou parâmetro com `&`.', 'Pointers with `*` are outside this bench. Use an indexed array or a `&` parameter.');
      if (t.v === '(' && ehTipo(1)) {
        const g = p; p++; const ty = tipo();
        if (eh(')')) { p++; return { n: 'conv', t: ty.t, a: un(), l: t.l }; }
        p = g;
      }
    }
    if (t.t === 'id' && t.v === 'sizeof') { p++; quer('('); let r; if (ehTipo()) r = { n: 'tam', t: tipo().t, l: t.l }; else r = { n: 'tam', a: expr(), l: t.l }; quer(')'); return r; }
    return pos(prim());
  }
  function args() { const a = []; if (!eh(')')) do a.push(atrib()); while (pega(',')); quer(')'); return a; }
  function pos(e) {
    for (;;) {
      const t = tk();
      if (t.t !== 's') return e;
      if (t.v === '(') { p++; e = { n: 'cham', f: e, args: args(), l: t.l }; }
      else if (t.v === '[') { p++; const i = expr(); quer(']'); e = { n: 'idx', a: e, i, l: t.l }; }
      else if (t.v === '.') { p++; const m = nome(); e = { n: 'campo', a: e, m: m.v, l: t.l }; }
      else if (t.v === '->') erro(t.l, '`->` é de ponteiro. Aqui os objetos usam ponto: `nome.campo`.', '`->` is for pointers. Here objects use a dot: `name.field`.');
      else if (t.v === '++' || t.v === '--') { p++; e = { n: 'inc', op: t.v, a: e, pre: false, l: t.l }; }
      else return e;
    }
  }
  function prim() {
    const t = tk();
    if (t.t === 'num') { p++; return { n: 'num', ...t }; }
    if (t.t === 'txt') { p++; return { n: 'txt', v: t.v, l: t.l }; }
    if (t.v === '(' && t.t === 's') { p++; const e = expr(); quer(')'); return { n: 'par', a: e, l: t.l }; }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') { p++; return { n: 'num', v: t.v === 'true' ? 1 : 0, bool: true, l: t.l }; }
      if ((BASE[t.v] || structs.has(t.v)) && tk(1).v === '(') { const ty = tipo(); quer('('); const a = args(); if (t.v === 'String') return { n: 'cham', f: { n: 'id', v: 'String', l: t.l }, args: a, l: t.l }; if (t.v === 'word' && a.length === 2) return { n: 'cham', f: { n: 'id', v: 'makeWord', l: t.l }, args: a, l: t.l }; return a.length ? { n: 'conv', t: ty.t, a: a[0], l: t.l } : { n: 'txt', v: '', l: t.l }; }
      if (structs.has(t.v) && tk(1).v === '{') { p++; const li = lista(); li.t = structs.get(t.v); return li; }
      if (RESERV.has(t.v)) erro(t.l, `Não esperava \`${t.v}\` aqui.`, `Did not expect \`${t.v}\` here.`);
      p++;
      if (eh('::')) { p++; const m = nome(); return { n: 'id', v: `${t.v}::${m.v}`, l: t.l }; }
      return { n: 'id', v: t.v, l: t.l };
    }
    if (t.t === 'fim') erro(t.l, 'O código acabou no meio de uma conta ou chamada.', 'The code ended in the middle of an expression.');
    erro(t.l, `Não esperava \`${t.v}\` aqui.`, `Did not expect \`${t.v}\` here.`);
  }
  // ---- comandos ----
  function bloco() { const l = quer('{').l, cs = []; while (!eh('}')) { if (tk().t === 'fim') erro(l, 'Este `{` não tem o `}` que fecha.', 'This `{` has no closing `}`.'); cs.push(cmd()); } const f = quer('}').l; return { n: 'bloco', cs, l, f }; }
  function decl(global) {
    const ty = tipo(), l = tk().l, ds = [];
    do {
      let ref = false; if (eh('&')) { p++; ref = true; }
      if (ty.ptr) erro(l, 'Variável ponteiro fica de fora desta bancada. Use vetor ou `&` no parâmetro.', 'Pointer variables are outside this bench. Use an array or `&` in the parameter.');
      const nm = nome(); const dims = [];
      while (pega('[')) { dims.push(eh(']') ? null : cond()); quer(']'); }
      let ini = null;
      if (pega('=')) ini = atrib();
      else if (eh('{')) ini = lista();
      else if (eh('(') && (ty.t.k === 'lib')) { p++; ini = { n: 'lista', vs: args(), l }; }
      else if (eh('(')) { p++; const a = args(); ini = a[0]; }
      ds.push({ nome: nm.v, l: nm.l, dims, ini, ref });
    } while (pega(','));
    quer(';');
    return { n: 'decl', t: ty.t, q: ty.q, ds, l, global };
  }
  function cmd() {
    const t = tk();
    if (t.t === 's') {
      if (t.v === '{') return bloco();
      if (t.v === ';') { p++; return { n: 'nada', l: t.l }; }
    }
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': { p++; quer('('); const c = expr(); quer(')'); if (eh(';')) erro(tk().l, 'O `;` logo depois do `if (...)` encerra o if ali mesmo. Tire esse `;`.', 'The `;` right after `if (...)` ends the if there. Remove it.'); const a = cmd(); let b = null; if (pega('else')) b = cmd(); return { n: 'if', c, a, b, l: t.l }; }
        case 'while': { p++; quer('('); const c = expr(); quer(')'); return { n: 'while', c, a: cmd(), l: t.l }; }
        case 'do': { p++; const a = cmd(); quer('while'); quer('('); const c = expr(); quer(')'); quer(';'); return { n: 'do', c, a, l: t.l }; }
        case 'for': {
          p++; quer('('); let i = null, c = null, s = null;
          if (ehTipo()) { // for (tipo x : vetor) vira o for com índice
            const g = p, ty = tipo(), ref = pega('&'), nm = tk();
            if (nm.t === 'id' && tk(1).v === ':') {
              p += 2; const v = expr(), l = t.l, k = { n: 'id', v: `$${g}`, l }, z = { n: 'num', v: 0, suf: '', l }; quer(')');
              const tam = { n: 'bin', op: '/', a: { n: 'tam', a: v, l }, b: { n: 'tam', a: { n: 'idx', a: v, i: z, l }, l }, l };
              return { n: 'for', i: { n: 'decl', t: intN, q: {}, ds: [{ nome: k.v, l, dims: [], ini: z, ref: false }], l }, c: { n: 'bin', op: '<', a: k, b: { n: 'conv', t: intN, a: tam, l }, l }, s: { n: 'inc', op: '++', a: k, pre: true, l },
                a: { n: 'bloco', cs: [{ n: 'decl', t: ty.t, q: ty.q, ds: [{ nome: nm.v, l, dims: [], ini: { n: 'idx', a: v, i: k, l }, ref: !!ref }], l }, cmd()], l, f: l }, l };
            }
            p = g;
          }
          if (ehTipo()) i = decl(); else { if (!eh(';')) i = { n: 'expr', e: expr(), l: t.l }; quer(';'); }
          if (!eh(';')) c = expr(); quer(';');
          if (!eh(')')) s = expr(); quer(')');
          return { n: 'for', i, c, s, a: cmd(), l: t.l };
        }
        case 'switch': {
          p++; quer('('); const e = expr(); quer(')'); quer('{'); const casos = [];
          while (!eh('}')) {
            if (tk().t === 'fim') erro(t.l, 'O `switch` não tem o `}` que fecha.', 'The `switch` has no closing `}`.');
            const cl = tk().l;
            if (pega('case')) { const v = cond(); quer(':'); casos.push({ v, cs: [], l: cl }); }
            else if (pega('default')) { quer(':'); casos.push({ v: null, cs: [], l: cl }); }
            else { if (!casos.length) erro(cl, 'Dentro do `switch`, comece com `case VALOR:`.', 'Inside `switch`, start with `case VALUE:`.'); casos[casos.length - 1].cs.push(cmd()); }
          }
          quer('}'); return { n: 'switch', e, casos, l: t.l };
        }
        case 'break': case 'continue': p++; quer(';'); return { n: t.v, l: t.l };
        case 'return': { p++; let e = null; if (!eh(';')) e = expr(); quer(';'); return { n: 'return', e, l: t.l }; }
        case 'else': erro(t.l, 'Este `else` está sem o `if` dele. Confira as chaves.', 'This `else` has no matching `if`. Check the braces.'); break;
        case 'struct': case 'enum': if (tk(2).v === '{' || tk(1).v === '{' || tk(1).v === 'class') erro(t.l, `Declare o \`${t.v}\` no começo do sketch, fora das funções.`, `Declare the \`${t.v}\` at the top of the sketch, outside functions.`);
      }
      if (ehTipo() && !(tk(1).v === '(' )) {
        if (tk(1).t === 'id' && tk(2).v === '(' && !classes[t.v]) { // função dentro de função?
          let k = 3, prof = 1; while (prof && tk(k).t !== 'fim') { if (tk(k).v === '(') prof++; if (tk(k).v === ')') prof--; k++; }
          if (tk(k).v === '{') erro(t.l, `A função \`${tk(1).v}\` começa dentro de outra. Falta um \`}\` antes dela.`, `The function \`${tk(1).v}\` starts inside another one. A \`}\` is missing before it.`);
        }
        return decl();
      }
    }
    const e = expr(); quer(';'); return { n: 'expr', e, l: t.l };
  }
  // ---- topo ----
  const itens = [];
  while (tk().t !== 'fim') {
    const t = tk();
    if (pega(';')) continue;
    if (t.v === 'enum' && t.t === 'id') {
      p++; const cl = !!pega('class'); let nm = null; if (tk().t === 'id') nm = nome().v;
      if (pega(':')) tipo();
      quer('{'); const vs = []; while (!eh('}')) { const v = nome(); let e = null; if (pega('=')) e = cond(); vs.push({ nome: cl ? `${nm}::${v.v}` : v.v, e, l: v.l }); if (!pega(',')) break; } quer('}');
      if (nm) enums.set(nm, 1);
      itens.push({ n: 'enum', nome: nm, vs, l: t.l });
      if (!eh(';')) { const v = nome(); let ini = null; if (pega('=')) ini = atrib(); itens.push({ n: 'decl', t: { ...intN, nome: nm || 'enum', enum: 1 }, q: {}, ds: [{ nome: v.v, l: v.l, dims: [], ini }], l: v.l, global: true }); }
      quer(';'); continue;
    }
    if (t.v === 'struct' && tk(2).v === '{') {
      p++; const nm = nome().v; quer('{'); const campos = [];
      while (!eh('}')) { if (tk().t === 'fim') erro(t.l, 'O `struct` não tem o `}` que fecha.', 'The `struct` has no closing `}`.'); const d = decl(); if (d.q.static) erro(d.l, 'Campo static fica de fora desta bancada.', 'Static fields are outside this bench.'); for (const x of d.ds) campos.push({ nome: x.nome, base: d.t, dims: x.dims, ini: x.ini, l: x.l }); }
      quer('}'); const st = { k: 'struct', nome: nm, campos }; structs.set(nm, st); itens.push({ n: 'struct', st, l: t.l });
      if (tk().t === 'id') { const v = nome(); const dims = []; while (pega('[')) { dims.push(eh(']') ? null : cond()); quer(']'); } itens.push({ n: 'decl', t: st, q: {}, ds: [{ nome: v.v, l: v.l, dims, ini: null }], l: v.l, global: true }); }
      if (!eh(';')) erro(linhaAnt(), 'O `struct` termina com `};`: faltou o ponto e vírgula.', 'A `struct` ends with `};`: the semicolon is missing.'); p++; continue;
    }
    if (!ehTipo()) {
      if (t.v === '}') erro(t.l, 'Este `}` está sobrando.', 'This `}` is extra.');
      if (t.t === 'id' && ['if', 'for', 'while', 'switch', 'return'].includes(t.v)) erro(t.l, `\`${t.v}\` está fora de qualquer função. Confira se um \`}\` fechou a função cedo demais.`, `\`${t.v}\` is outside any function. Check whether a \`}\` closed the function too early.`);
      if (t.t === 'id' && (tk(1).v === '(' || tk(1).v === '=' || tk(1).v === '.')) erro(t.l, `\`${t.v}\` está fora de qualquer função, ou falta o tipo antes do nome.`, `\`${t.v}\` is outside any function, or the type before the name is missing.`);
      erro(t.l, `Não esperava \`${t.v}\` aqui, fora das funções.`, `Did not expect \`${t.v}\` here, outside functions.`);
    }
    const g = p, ty = tipo();
    if (tk().t === 'id' && tk(1).v === '(' && ty.t.k !== 'lib') {
      const nm = nome(); quer('('); const ps = [];
      if (eh('void') && tk(1).v === ')') p++;
      if (!eh(')')) do {
        const pt = tipo(); let ref = false; if (pega('&')) ref = true; if (eh('*')) erro(tk().l, 'Ponteiro duplo fica de fora desta bancada.', 'Double pointers are outside this bench.');
        const pn = tk().t === 'id' ? nome() : { v: '', l: tk().l }; let arr = pt.ptr; while (pega('[')) { arr = true; if (!eh(']')) cond(); quer(']'); }
        if (eh('=')) erro(pn.l, 'Valor padrão em parâmetro fica de fora desta bancada.', 'Default parameter values are outside this bench.');
        ps.push({ nome: pn.v, l: pn.l, t: arr ? { k: 'arr', de: pt.t, n: null } : pt.t, ref, cte: pt.q.const });
      } while (pega(','));
      quer(')');
      if (pega(';')) { itens.push({ n: 'proto', nome: nm.v }); continue; }
      if (!eh('{')) erro(tk().l, `Esperava \`{\` para abrir a função \`${nm.v}\`.`, `Expected \`{\` to open the function \`${nm.v}\`.`);
      itens.push({ n: 'func', nome: nm.v, t: ty.t, ps, corpo: bloco(), l: nm.l });
      continue;
    }
    p = g; itens.push(decl(true));
  }
  return { itens, structs, enums, intN, longN, ulongN, fim };
}

// ---------------- distância entre nomes, para "você quis dizer" ----------------
function parecido(x, nomes) {
  let m = null, md = 3; const a = x.toLowerCase();
  for (const nm of nomes) {
    const b = nm.toLowerCase(); if (Math.abs(a.length - b.length) > 2) continue;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (d[a.length][b.length] < md && d[a.length][b.length] < a.length) { md = d[a.length][b.length]; m = nm; }
  }
  return m;
}

// ---------------- montagem: árvore → funções ----------------
const NORMAL = 0, QUEBRA = 1, SEGUE = 2, VOLTA = 3;

export function montar(fonte, M) {
  const uno = M.uno;
  const arv = ler(fonte, { classes: M.classes, uno });
  const { intN, longN, ulongN } = arv;
  const G = [];                     // valores globais
  const globais = new Map(), funcs = new Map();
  const iniciais = [];              // (re)inicialização das globais, em ordem
  const avisos = [];
  const aviso = (l, cod, pt, en) => { if (!avisos.some(a => a.linha === l && a.cod === cod)) avisos.push({ linha: l, cod, msg: [pt, en] }); };
  const estourou = l => aviso(l, 'estouro', `Uma conta da linha ${l} passou do limite do tipo e deu a volta.`, `An expression on line ${l} went past the limit of its type and wrapped around.`);
  const uint = uno ? { ...T.u16, nome: 'unsigned int' } : { ...T.u32, nome: 'unsigned int' };
  const promove = t => t.k === 'bool' || (t.k === 'int' && t.bits < intN.bits) ? intN : t.k === 'int' && t.bits === intN.bits ? (t.sinal ? intN : uint) : t;
  const comum = (a, b) => {
    if (a.k === 'float' || b.k === 'float') return a.k === 'float' && b.k === 'float' ? (a.bits >= b.bits ? a : b) : a.k === 'float' ? a : b;
    a = promove(a); b = promove(b);
    if (a.bits === b.bits) return a.sinal ? b : a;
    return a.bits > b.bits ? a : b;
  };
  const usaErr = (l, t, op) => erro(l, `Não dá para usar \`${op}\` com ${nomeT(t)}.`, `\`${op}\` can't be used with ${nomeT(t)}.`);

  // converte o valor de um nó para o tipo pedido
  function para(t, e, l) {
    const s = e.t;
    if (t === s || (t.k === s.k && t.nome === s.nome && t.k !== 'arr')) return e.f;
    const f = e.f;
    if (ehNum(t) && ehNum(s)) {
      if (t.k === 'bool') return F => f(F) ? 1 : 0;
      if (t.k === 'int' && s.k !== 'float' && (s.bits < t.bits && (t.sinal || !s.sinal) || (s.bits === t.bits && s.sinal === t.sinal))) return f;
      if (t.k === 'float' && t.bits === 64) return f;
      if (e.cte !== undefined && t.k === 'int' && s.k !== 'float' && enrola(t, e.cte) !== e.cte && !(e.cte < 0 && !t.sinal)) aviso(l, 'naocabe', `O número ${e.cte} não cabe em ${t.nome} e vira ${enrola(t, e.cte)}.`, `The number ${e.cte} doesn't fit in ${t.nome} and becomes ${enrola(t, e.cte)}.`);
      if (s.k === 'int' && s.sinal && t.k === 'int' && t.sinal && s.bits > t.bits) return F => { const v = f(F), r = enrola(t, v); if (r !== v && !(/_t$/.test(t.nome) && v >= 0 && v < 2 ** t.bits)) estourou(l); return r; };
      return F => enrola(t, f(F));
    }
    if (t.k === 'str' && ehTexto(s)) return s.k === 'arr' ? F => lerChars(f(F)) : f;
    if (t.k === 'str' && ehNum(s)) return s.nome === 'char' ? F => String.fromCharCode(f(F)) : F => M.numTexto(s, f(F));
    if (t.k === 'cstr' && ehTexto(s)) return s.k === 'arr' ? F => lerChars(f(F)) : f;
    if (t.k === 'struct' && s === t) return F => copia(f(F));
    if (t.k === 'arr' && s.k === 'arr') { if (t.de.nome !== s.de.nome && !(t.de.bits === s.de.bits && t.de.k === s.de.k)) erro(l, `Este vetor é de ${nomeT(s.de)} e a função pede ${nomeT(t.de)}.`, `This array holds ${nomeT(s.de)} and the function wants ${nomeT(t.de)}.`); return f; }
    if (t.k === 'any') return f;
    if (s.k === 'void') erro(l, 'Esta função não devolve valor (void).', 'This function returns no value (void).');
    if (ehNum(t) && ehTexto(s)) erro(l, `Texto não vira ${t.nome} sozinho. Para String, use \`.toInt()\` ou \`.toFloat()\`.`, `Text doesn't become ${t.nome} by itself. For String, use \`.toInt()\` or \`.toFloat()\`.`);
    erro(l, `Aqui cabe ${nomeT(t)}, e veio ${nomeT(s)}.`, `This needs ${nomeT(t)}, but got ${nomeT(s)}.`);
  }
  const copia = v => Array.isArray(v) ? v.map(copia) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copia(x)])) : v;
  function zero(t) {
    if (t.k === 'arr') return Array.from({ length: t.n }, () => zero(t.de));
    if (t.k === 'struct') return Object.fromEntries(t.campos.map(c => [c.nome, c.iniF ? c.iniF([]) : zero(c.t)]));
    return t.k === 'str' || t.k === 'cstr' ? '' : 0;
  }
  function vazio(t) { // local sem valor inicial: ler antes de gravar é erro
    if (t.k === 'arr') return Array.from({ length: t.n }, () => vazio(t.de));
    if (t.k === 'struct') return Object.fromEntries(t.campos.map(c => [c.nome, c.iniF ? c.iniF([]) : vazio(c.t)]));
    return t.k === 'str' ? '' : undefined;
  }
  const cteDe = (e, S) => { const x = ex(e, S); if (x.cte === undefined) erro(e.l, 'O tamanho precisa ser um número fixo ou uma constante (`const`).', 'The size must be a fixed number or a constant (`const`).'); return x.cte; };

  // escopos: S = { pai, vars: Map, fn: {max, n} }
  const novo = (S, fn) => ({ pai: S, vars: new Map(), fn: fn || S.fn });
  const acha = (S, nm) => { for (let s = S; s; s = s.pai) if (s.vars.has(nm)) return s.vars.get(nm); return globais.get(nm) || M.constantes[nm] && { cte: M.constantes[nm] } || null; };
  const todosNomes = S => { const r = [...globais.keys(), ...funcs.keys(), ...Object.keys(M.funcoes), ...Object.keys(M.constantes), ...Object.keys(M.objetos)]; for (let s = S; s; s = s.pai) r.push(...s.vars.keys()); return r; };
  function naoAchei(nm, l, S) {
    const q = parecido(nm, todosNomes(S));
    const d = q ? [` Você quis dizer \`${q}\`?`, ` Did you mean \`${q}\`?`] : ['', ''];
    erro(l, `\`${nm}\` não foi declarado.${d[0]}`, `\`${nm}\` was not declared.${d[1]}`);
  }
  const semValor = (nm, l) => falhaRodando(l, `\`${nm}\` foi lida antes de receber um valor. Numa placa de verdade viria lixo da memória.`, `\`${nm}\` was read before getting a value. On a real board you would get memory garbage.`);

  // variáveis mexidas por interrupção (para volatile e leitura partida)
  const isrs = new Set(), escritasPor = new Map(), lidasPor = new Map(), chamaDe = new Map();
  let fnAtual = null;
  const nota = (mapa, nm) => { if (!fnAtual) return; if (!mapa.has(fnAtual)) mapa.set(fnAtual, new Map()); if (!mapa.get(fnAtual).has(nm)) mapa.get(fnAtual).set(nm, linhaAtual); };
  let linhaAtual = 1;
  const partilhadas = new Set();

  // ---- expressões: { t, f(F), [ref(F) → {g,s}], [set(F,v)], [cte] } ----
  function ex(e, S) {
    linhaAtual = e.l || linhaAtual;
    switch (e.n) {
      case 'num': {
        const v = e.v; let t;
        if (e.bool) t = T.bool; else if (e.ch) t = T.char;
        else if (e.real) t = e.suf.includes('f') || uno ? T.float : T.dbl;
        else {
          const u = e.suf.includes('u'), ll = e.suf.includes('ll'), lg = e.suf.includes('l');
          const maxI = 2 ** (intN.bits - 1);
          if (ll) t = u ? T.u64 : T.i64;
          else if (lg) t = u || (e.hex && v >= 2 ** 31) ? ulongN : v >= 2 ** 31 ? T.i64 : longN;
          else if (u) t = v < 2 ** intN.bits ? uint : ulongN;
          else if (v < maxI) t = intN; else if (e.hex && v < 2 * maxI) t = uint; else if (v < 2 ** 31) t = longN; else if (e.hex && v < 2 ** 32) t = ulongN; else t = T.i64;
        }
        const val = t.k === 'float' ? enrola(t, v) : v;
        return { t, f: () => val, cte: val };
      }
      case 'txt': return { t: T.cstr, f: () => e.v, lit: true };
      case 'par': return ex(e.a, S);
      case 'lista': {
        if (!e.t) erro(e.l, 'Uma lista `{...}` só vale ao criar um vetor ou struct.', 'A list `{...}` is only valid when creating an array or struct.');
        const g = listaPara(e.t, e, S); return { t: e.t, f: g };
      }
      case 'id': return ident(e, S);
      case 'virgula': { const a = ex(e.a, S), b = ex(e.b, S); return { t: b.t, f: F => { a.f(F); return b.f(F); } }; }
      case 'cond': {
        const c = logico(e.c, S), a = ex(e.a, S), b = ex(e.b, S);
        let t; if (ehNum(a.t) && ehNum(b.t)) t = a.t === b.t ? a.t : comum(a.t, b.t); else if (ehTexto(a.t) && ehTexto(b.t)) t = a.t.k === 'str' || b.t.k === 'str' ? T.str : T.cstr; else t = a.t;
        const fa = para(t, a, e.l), fb = para(t, b, e.l); return { t, f: F => c(F) ? fa(F) : fb(F) };
      }
      case 'conv': { const a = ex(e.a, S); if (e.t.k === 'int' && ehNum(a.t)) { const f = a.f, t = e.t; return { t, f: F => enrola(t, f(F)), cte: a.cte !== undefined ? enrola(t, a.cte) : undefined }; } return { t: e.t, f: para(e.t, a, e.l) }; }
      case 'tam': { const t = e.t || ex(e.a, S).t; if (t.k === 'arr' && t.n == null) erro(e.l, 'Dentro da função o vetor chega sem o tamanho: `sizeof` não serve. Passe o tamanho como parâmetro.', 'Inside the function the array arrives without its size: `sizeof` does not work. Pass the size as a parameter.'); const n = bytesDe(t); return { t: uint, f: () => n, cte: n }; }
      case 'un': return unario(e, S);
      case 'inc': {
        const a = lval(e.a, S, e.op); if (!ehNum(a.t)) usaErr(e.l, a.t, e.op);
        const d = e.op === '++' ? 1 : -1, t = a.t, l = e.l, pre = e.pre;
        const passo = v => { const r = enrola(t, v + d); if (t.sinal && t.bits >= 16 && r !== v + d) estourou(l); return r; };
        if (a.dir) { const { f, set } = a; return { t, f: pre ? F => { const r = passo(f(F)); set(F, r); return r; } : F => { const v = f(F); set(F, passo(v)); return v; } }; }
        const ref = a.ref; return { t, f: F => { const r = ref(F), v = r.g(), n = passo(v); r.s(n); return pre ? n : v; } };
      }
      case 'ender': { const a = lval(e.a, S, '&'); return { t: { k: 'ender', de: a.t, nome: `&${nomeT(a.t)}` }, f: a.ref || (F => ({ g: () => a.f(F), s: v => a.set(F, v) })) }; }
      case 'bin': return binario(e, S);
      case 'atr': return atribui(e, S);
      case 'idx': {
        const a = ex(e.a, S), i = ex(e.i, S), l = e.l;
        if (!ehNum(i.t) || i.t.k === 'float') erro(l, 'O índice precisa ser um número inteiro.', 'The index must be an integer.');
        if (a.t.k === 'str' || a.t.k === 'cstr') return { t: T.char, f: F => a.f(F).charCodeAt(i.f(F)) || 0 };
        if (a.t.k !== 'arr') erro(l, `\`[ ]\` só vale em vetor, e isto é ${nomeT(a.t)}.`, `\`[ ]\` only works on arrays, and this is ${nomeT(a.t)}.`);
        const af = a.f, fi = i.f, t = a.t.de, nm = e.a.v || L2('o vetor', 'the array');
        const fora = (v, k) => falhaRodando(l, `Índice ${k} fora do vetor \`${nm}\`, que vai de 0 a ${v.length - 1}. Numa placa de verdade isso estraga a memória ao lado sem avisar.`, `Index ${k} is outside the array \`${nm}\`, which goes from 0 to ${v.length - 1}. On a real board this silently corrupts nearby memory.`);
        const composto = t.k === 'arr' || t.k === 'struct' || t.k === 'str';
        return { t, cteAlvo: a.constante, f: F => { const v = af(F), k = fi(F); if (k < 0 || k >= v.length) fora(v, k); const x = v[k]; if (x === undefined && !composto) semValor(`${nm}[${k}]`, l); return x; },
          ref: F => { const v = af(F), k = fi(F); if (k < 0 || k >= v.length) fora(v, k); return { g: () => { const x = v[k]; if (x === undefined && !composto) semValor(`${nm}[${k}]`, l); return x; }, s: x => { v[k] = x; } }; } };
      }
      case 'campo': {
        if (e.a.n === 'id' && !acha(S, e.a.v) && M.objetos[e.a.v]) erro(e.l, `\`${e.a.v}.${e.m}\` é uma função: faltam os parênteses.`, `\`${e.a.v}.${e.m}\` is a function: the parentheses are missing.`);
        const a = ex(e.a, S); if (a.t.k !== 'struct') erro(e.l, `\`${e.m}\` precisa de um struct antes do ponto, e isto é ${nomeT(a.t)}.`, `\`${e.m}\` needs a struct before the dot, and this is ${nomeT(a.t)}.`);
        const c = a.t.campos.find(x => x.nome === e.m); if (!c) { const q = parecido(e.m, a.t.campos.map(x => x.nome)); erro(e.l, `\`${a.t.nome}\` não tem o campo \`${e.m}\`.${q ? ` Você quis dizer \`${q}\`?` : ''}`, `\`${a.t.nome}\` has no field \`${e.m}\`.${q ? ` Did you mean \`${q}\`?` : ''}`); }
        const af = a.f, m = e.m, l = e.l, comp = c.t.k === 'arr' || c.t.k === 'struct';
        return { t: c.t, cteAlvo: a.constante || a.cteAlvo, f: F => { const x = af(F)[m]; if (x === undefined && !comp) semValor(m, l); return x; }, ref: F => { const o = af(F); return { g: () => { if (o[m] === undefined) semValor(m, l); return o[m]; }, s: v => { o[m] = v; } }; } };
      }
      case 'cham': return chamada(e, S);
    }
    erro(e.l, 'Não entendi esta parte.', 'I did not understand this part.');
  }
  const L2 = pt => pt;
  function ident(e, S) {
    const v = acha(S, e.v);
    if (!v) {
      if (funcs.has(e.v)) { const nm = e.v; return { t: T.func, f: () => nm, nomeFn: nm }; }
      if (M.funcoes[e.v]) erro(e.l, `\`${e.v}\` é uma função: chame com parênteses, \`${e.v}(...)\`.`, `\`${e.v}\` is a function: call it with parentheses, \`${e.v}(...)\`.`);
      naoAchei(e.v, e.l, S);
    }
    if (v.cte && !v.nome) { const c = v.cte; const t = c.t === 'int' ? intN : c.t || intN; return { t, f: () => c.v, cte: c.v }; }
    const { t, slot, nome: nm } = v, l = e.l, comp = t.k === 'arr' || t.k === 'struct' || t.k === 'lib';
    const base = { t, constante: v.constante, cteAlvo: v.constante, vn: nm, cte: v.valor };
    if (v.global) {
      nota(lidasPor, nm);
      const largo = uno && !comp && ehNum(t) && t.bits > 8;
      const f = largo ? F => { if (M.partir && !M.emISR && M.intLig && partilhadas.has(nm)) return M.leituraPartida(() => G[slot], t); return G[slot]; } : () => G[slot];
      return { ...base, dir: true, f, set: (F, x) => { G[slot] = x; }, ref: () => ({ g: () => G[slot], s: x => { G[slot] = x; } }) };
    }
    if (v.ref) return { ...base, dir: true, f: F => F[slot].g(), set: (F, x) => F[slot].s(x), ref: F => F[slot] };
    return { ...base, dir: true, f: comp || t.k === 'str' ? F => F[slot] : F => { const x = F[slot]; if (x === undefined) semValor(nm, l); return x; }, set: (F, x) => { F[slot] = x; }, ref: F => ({ g: () => F[slot], s: x => { F[slot] = x; } }) };
  }
  function lval(e, S, op) {
    while (e.n === 'par') e = e.a;
    if (e.n !== 'id' && e.n !== 'idx' && e.n !== 'campo') erro(e.l, `O lado esquerdo de \`${op}\` precisa ser uma variável.`, `The left side of \`${op}\` must be a variable.`);
    if (e.n === 'id') { const v = acha(S, e.v); if (!v) ident(e, S); if (v.cte && !v.nome) erro(e.l, `\`${e.v}\` é uma constante do Arduino, não uma variável.`, `\`${e.v}\` is an Arduino constant, not a variable.`); if (v.global) { const ant = lidasPor.get(fnAtual)?.has(e.v); const r = ex(e, S); if (op === '=' && !ant) lidasPor.get(fnAtual)?.delete(e.v); nota(escritasPor, e.v); chec(r); return r; } }
    const r = ex(e, S); chec(r);
    if (e.n !== 'id') { let b = e; while (b.n === 'idx' || b.n === 'campo' || b.n === 'par') b = b.a; if (b.n === 'id' && globais.has(b.v)) nota(escritasPor, b.v); }
    if (e.n === 'idx' && !r.ref) erro(e.l, 'Não dá para trocar uma letra de um texto assim.', 'You cannot change a letter of a text this way.');
    return r;
    function chec(r) { if (r.cteAlvo && op !== '&') erro(e.l, `\`${r.vn || e.a?.v || e.v}\` é \`const\`: o valor não muda depois de criado.`, `\`${r.vn || e.a?.v || e.v}\` is \`const\`: its value cannot change.`); }
  }
  function logico(e, S) {
    let x = e; while (x.n === 'par') x = x.a;
    if (x.n === 'atr' && x.op === '=') aviso(x.l, 'atrib', `Na linha ${x.l} o \`=\` grava em vez de comparar. Para comparar, use \`==\`.`, `On line ${x.l} the \`=\` assigns instead of comparing. To compare, use \`==\`.`);
    const a = ex(e, S); if (!ehNum(a.t)) erro(e.l, `A condição precisa ser um número ou bool, e isto é ${nomeT(a.t)}.`, `The condition must be a number or bool, and this is ${nomeT(a.t)}.`);
    return a.f;
  }
  function unario(e, S) {
    if (e.op === '!') { const f = logico(e.a, S); return { t: T.bool, f: F => f(F) ? 0 : 1 }; }
    const a = ex(e.a, S); if (!ehNum(a.t)) usaErr(e.l, a.t, e.op);
    const t = promove(a.t), f = a.f;
    if (e.op === '-') return { t, f: F => enrola(t, -f(F)) , cte: a.cte !== undefined ? enrola(t, -a.cte) : undefined };
    if (e.op === '+') return { t, f, cte: a.cte };
    if (t.k === 'float') usaErr(e.l, a.t, e.op);
    return { t, f: F => enrola(t, ~f(F)) };
  }
  function opNum(op, t, l) { // op aritmético já com os dois lados no tipo t
    if (t.k === 'float') {
      const w = t.bits === 32 ? Math.fround : x => x;
      switch (op) { case '+': return (a, b) => w(a + b); case '-': return (a, b) => w(a - b); case '*': return (a, b) => w(a * b); case '/': return (a, b) => w(a / b); }
      usaErr(l, t, op);
    }
    const w = t.sinal && t.bits >= 16 ? (t.bits === 16 ? x => { const r = x << 16 >> 16; if (r !== x) estourou(l); return r; } : t.bits === 32 ? x => { const r = enrola(t, x); if (r !== x) estourou(l); return r; } : x => enrola(t, x)) : x => enrola(t, x);
    const zeroD = () => falhaRodando(l, 'Divisão de inteiro por zero.', 'Integer division by zero.');
    switch (op) {
      case '+': return (a, b) => w(a + b); case '-': return (a, b) => w(a - b);
      case '*': return t.bits === 32 ? (a, b) => { const r = a * b; if (Math.abs(r) <= 9007199254740991) return w(r); if (t.sinal) estourou(l); return t.sinal ? Math.imul(a, b) : Math.imul(a, b) >>> 0; } : (a, b) => w(a * b);
      case '/': return (a, b) => { if (b === 0) zeroD(); return enrola(t, Math.trunc(a / b)); };
      case '%': return (a, b) => { if (b === 0) zeroD(); return a % b; };
      case '&': return (a, b) => enrola(t, a & b); case '|': return (a, b) => enrola(t, a | b); case '^': return (a, b) => enrola(t, a ^ b);
      case '<<': return (a, b) => b >= t.bits ? 0 : enrola(t, a * 2 ** b); case '>>': return (a, b) => b >= 32 ? 0 : t.sinal ? enrola(t, a >> b) : enrola(t, t.bits === 64 ? Math.floor(a / 2 ** b) : a >>> b);
    }
  }
  function binario(e, S) {
    const op = e.op;
    if (op === '&&') { const a = logico(e.a, S), b = logico(e.b, S); return { t: T.bool, f: F => a(F) && b(F) ? 1 : 0 }; }
    if (op === '||') { const a = logico(e.a, S), b = logico(e.b, S); return { t: T.bool, f: F => a(F) || b(F) ? 1 : 0 }; }
    const a = ex(e.a, S), b = ex(e.b, S), l = e.l;
    if (e.a.n === 'bin' && ['<', '>', '<=', '>='].includes(op) && ['<', '>', '<=', '>='].includes(e.a.op)) erro(l, '`a < x < b` não funciona em C++. Escreva `a < x && x < b`.', '`a < x < b` does not work in C++. Write `a < x && x < b`.');
    if (ehTexto(a.t) || ehTexto(b.t)) {
      if (op === '+') {
        if (a.t.k !== 'str' && b.t.k !== 'str') erro(l, 'Dois textos entre aspas não se somam. Comece com `String("...")`.', 'Two quoted texts cannot be added. Start with `String("...")`.');
        const fa = para(T.str, a, l), fb = para(T.str, b, l); return { t: T.str, f: F => { const x = fa(F); return x + fb(F); } };
      }
      if (['==', '!=', '<', '>'].includes(op) && ehTexto(a.t) && ehTexto(b.t)) {
        if (a.t.k !== 'str' && b.t.k !== 'str') erro(l, 'Comparar dois `char*` com `==` compara endereços, não letras. Use `strcmp(a, b) == 0` ou String.', 'Comparing two `char*` with `==` compares addresses, not letters. Use `strcmp(a, b) == 0` or String.');
        const fa = para(T.str, a, l), fb = para(T.str, b, l); const c = { '==': (x, y) => x === y, '!=': (x, y) => x !== y, '<': (x, y) => x < y, '>': (x, y) => x > y }[op]; return { t: T.bool, f: F => c(fa(F), fb(F)) ? 1 : 0 };
      }
      usaErr(l, ehTexto(a.t) ? a.t : b.t, op);
    }
    if (!ehNum(a.t)) usaErr(l, a.t, op); if (!ehNum(b.t)) usaErr(l, b.t, op);
    if (op === '<<' || op === '>>') { const t = promove(a.t), fa = para(t, a, l), fb = b.f, o = opNum(op, t, l); return { t, f: F => o(fa(F), fb(F)), cte: a.cte !== undefined && b.cte !== undefined ? o(a.cte, b.cte) : undefined }; }
    const t = comum(a.t, b.t), fa = para(t, a, l), fb = para(t, b, l);
    const cs = { '==': (x, y) => x === y ? 1 : 0, '!=': (x, y) => x !== y ? 1 : 0, '<': (x, y) => x < y ? 1 : 0, '>': (x, y) => x > y ? 1 : 0, '<=': (x, y) => x <= y ? 1 : 0, '>=': (x, y) => x >= y ? 1 : 0 }[op];
    if (cs) return { t: T.bool, f: F => { const x = fa(F); return cs(x, fb(F)); } };
    const o = opNum(op, t, l); const r = { t, f: F => { const x = fa(F); return o(x, fb(F)); } };
    if (a.cte !== undefined && b.cte !== undefined && !((op === '/' || op === '%') && b.cte === 0)) r.cte = o(enrola(t, a.cte), enrola(t, b.cte));
    return r;
  }
  function atribui(e, S) {
    const a = lval(e.a, S, e.op), l = e.l;
    if (a.t.k === 'arr') erro(l, 'Vetor não recebe outro vetor com `=`. Copie posição por posição.', 'An array can\'t be assigned with `=`. Copy it position by position.');
    if (e.op === '=') {
      const b = e.b.n === 'lista' ? { t: a.t, f: listaPara(a.t, e.b, S) } : ex(e.b, S); let v = para(a.t, b, l);
      if (a.t.k === 'struct' && e.b.n !== 'lista') { const f0 = v; v = F => copia(f0(F)); }
      if (a.dir) { const set = a.set; return { t: a.t, f: F => { const x = v(F); set(F, x); return x; } }; }
      return { t: a.t, f: F => { const x = v(F); a.ref(F).s(x); return x; } };
    }
    const op = e.op.slice(0, -1), b = ex(e.b, S);
    if (a.t.k === 'str' && op === '+') { const fb = para(T.str, b, l); return { t: a.t, f: F => { const r = a.ref(F), x = r.g() + fb(F); r.s(x); return x; } }; }
    if (!ehNum(a.t)) usaErr(l, a.t, e.op); if (!ehNum(b.t)) usaErr(l, b.t, e.op);
    const t = op === '<<' || op === '>>' ? promove(a.t) : comum(a.t, b.t), fb = para(t, b, l), o = opNum(op, t, l), at = a.t;
    const fim = at === t ? x => x : x => { const r = enrola(at, x); if (at.k === 'int' && at.sinal && at.bits >= 16 && t.k === 'int' && r !== x) estourou(l); return r; };
    const ent = t === at ? x => x : x => enrola(t, x);
    if (a.dir) { const { f, set } = a; return { t: at, f: F => { const y = fb(F), x = fim(o(ent(f(F)), y)); set(F, x); return x; } }; }
    return { t: at, f: F => { const y = fb(F), r = a.ref(F), x = fim(o(ent(r.g()), y)); r.s(x); return x; } };
  }
  function chamada(e, S) {
    const l = e.l;
    if (e.f.n === 'campo') { // objeto.metodo(...) ou String
      const alvo = e.f.a, m = e.f.m;
      const v = alvo.n === 'id' ? acha(S, alvo.v) : null;
      const lib = v?.t?.k === 'lib' ? v.t : !v && alvo.n === 'id' ? M.objetos[alvo.v] : null;
      if (lib) {
        const d = lib.metodos[m];
        if (!d) { const q = parecido(m, Object.keys(lib.metodos)); erro(l, `\`${alvo.v}\` não tem \`${m}\` nesta bancada.${q ? ` Você quis dizer \`${q}\`?` : ''}`, `\`${alvo.v}\` has no \`${m}\` on this bench.${q ? ` Did you mean \`${q}\`?` : ''}`); }
        const as = preparaArgs(`${alvo.v}.${m}`, d, e.args, S, l); const obj = v ? ex(alvo, S).f : () => lib.inst;
        return { t: ret(d), f: F => d.f(M, as(F), l, obj(F)) };
      }
      if (alvo.n === 'id' && !v && !funcs.has(alvo.v)) naoAchei(alvo.v, alvo.l, S);
      const o = ex(alvo, S); if (o.t.k !== 'str') erro(l, `\`.${m}()\` não existe em ${nomeT(o.t)}.`, `\`.${m}()\` does not exist on ${nomeT(o.t)}.`);
      const d = M.textoMet[m]; if (!d) erro(l, `String não tem \`${m}\` nesta bancada.`, `String has no \`${m}\` on this bench.`);
      const as = preparaArgs(`String.${m}`, d, e.args, S, l); return { t: ret(d), f: F => d.f(o.f(F), as(F), v2 => o.ref(F).s(v2)) };
    }
    if (e.f.n !== 'id') erro(l, 'Isto não é uma função.', 'This is not a function.');
    const nm = e.f.v;
    const u = funcs.get(nm);
    if (u) {
      if (acha(S, nm)) erro(l, `\`${nm}\` é uma variável aqui, não a função.`, `\`${nm}\` is a variable here, not the function.`);
      if (fnAtual) { if (!chamaDe.has(fnAtual)) chamaDe.set(fnAtual, new Set()); chamaDe.get(fnAtual).add(nm); }
      if (u.ps.length !== e.args.length) erro(l, `\`${nm}\` pede ${u.ps.length} valor(es) e recebeu ${e.args.length}.`, `\`${nm}\` takes ${u.ps.length} value(s) and got ${e.args.length}.`);
      const as = u.ps.map((q, i) => {
        if (q.ref && !(q.cte)) { const r = lval(e.args[i], S, '&'); if (r.t.nome !== q.t.nome && r.t.k !== 'arr') erro(l, `O parâmetro \`${q.nome}\` é ${nomeT(q.t)}& e precisa de uma variável desse tipo.`, `Parameter \`${q.nome}\` is ${nomeT(q.t)}& and needs a variable of that type.`); if (r.cteAlvo) erro(l, 'Constante não pode ir para um parâmetro com `&`.', 'A constant cannot go into a `&` parameter.'); return r.ref; }
        const x = e.args[i].n === 'lista' ? { t: q.t, f: listaPara(q.t, e.args[i], S) } : ex(e.args[i], S);
        if (q.ref) { const f = para(q.t, x, l); return F => { const val = f(F); return { g: () => val, s() {} }; }; }
        const f = para(q.t, x, l); return q.t.k === 'struct' ? F => copia(f(F)) : f;
      });
      const n = as.length, t = u.t;
      return { t, f: F => { const N = new Array(u.max); for (let i = 0; i < n; i++) N[i] = as[i](F); return executa(u, N, l); } };
    }
    if (acha(S, nm)) erro(l, `\`${nm}\` é uma variável, não uma função.`, `\`${nm}\` is a variable, not a function.`);
    const d = M.funcoes[nm];
    if (!d) naoAchei(nm, l, S);
    if (nm === 'attachInterrupt') { const alvo = e.args[1]; if (alvo?.n === 'cham') erro(l, 'Passe só o nome da função, sem parênteses: `attachInterrupt(pino, conta, FALLING)`.', 'Pass only the function name, without parentheses: `attachInterrupt(pin, count, FALLING)`.'); if (alvo?.n === 'id') isrs.add(alvo.v); }
    if (d.tipo) { const xs = e.args.map(a => ex(a, S)); return d.tipo({ xs, l, erro, comum, para, ehNum, intN, longN, promove, T, enrola }); }
    const as = preparaArgs(nm, d, e.args, S, l);
    return { t: ret(d), f: F => d.f(M, as(F), l) };
  }
  const ret = d => d.r === 'int' ? intN : d.r || T.void;
  function preparaArgs(nm, d, args, S, l) {
    const ps = d.p || [], min = d.min ?? ps.length;
    if (args.length < min || (args.length > ps.length && !d.resto)) erro(l, `\`${nm}\` pede ${min === ps.length ? min : `de ${min} a ${ps.length}`} valor(es) e recebeu ${args.length}.`, `\`${nm}\` takes ${min === ps.length ? min : `${min} to ${ps.length}`} value(s) and got ${args.length}.`);
    const fs = args.map((a, i) => {
      const q = ps[i] || T_ANY;
      if (q.k === 'refq') { const r = lval(a, S, '&'); return F => ({ t: r.t, ...(r.ref ? r.ref(F) : {}) }); }
      const x = ex(a, S);
      if (q.k === 'any') { if (x.t.k === 'void') para(T.i32, x, l); return F => ({ t: x.t, v: x.f(F) }); }
      if (q.k === 'func') { if (x.t.k !== 'func') erro(l, `\`${nm}\` quer o nome de uma função aqui.`, `\`${nm}\` wants a function name here.`); return x.f; }
      if (q.k === 'texto') { if (!ehTexto(x.t)) erro(l, `\`${nm}\` quer um texto aqui.`, `\`${nm}\` wants a text here.`); return para(T.cstr, x, l); }
      if (q.k === 'vet') { if (x.t.k !== 'arr') erro(l, `\`${nm}\` quer um vetor aqui.`, `\`${nm}\` wants an array here.`); return x.f; }
      return para(q === 'int' ? intN : q, x, l);
    });
    const n = fs.length; return F => { const r = new Array(n); for (let i = 0; i < n; i++) r[i] = fs[i](F); return r; };
  }
  function listaPara(t, e, S) {
    const vs = e.vs;
    if (t.k === 'arr') {
      if (t.n == null) t.n = vs.length;
      if (vs.length > t.n) erro(e.l, `O vetor tem ${t.n} lugar(es) e a lista tem ${vs.length}.`, `The array has ${t.n} place(s) and the list has ${vs.length}.`);
      const fs = vs.map(v => v.n === 'lista' ? listaPara(t.de, v, S) : para(t.de, ex(v, S), v.l)); return F => Array.from({ length: t.n }, (_, i) => fs[i] ? fs[i](F) : zero(t.de));
    }
    if (t.k === 'struct') {
      if (vs.length > t.campos.length) erro(e.l, `\`${t.nome}\` tem ${t.campos.length} campo(s) e a lista tem ${vs.length} valores.`, `\`${t.nome}\` has ${t.campos.length} field(s) and the list has ${vs.length} values.`);
      const fs = vs.map((v, i) => v.n === 'lista' ? listaPara(t.campos[i].t, v, S) : para(t.campos[i].t, ex(v, S), v.l));
      return F => Object.fromEntries(t.campos.map((c, i) => [c.nome, fs[i] ? fs[i](F) : c.iniF ? c.iniF(F) : zero(c.t)]));
    }
    if (vs.length > 1) erro(e.l, 'Lista com vários valores só serve para vetor ou struct.', 'A list with several values only fits an array or struct.');
    return vs.length ? para(t, ex(vs[0], S), e.l) : () => zero(t);
  }

  // ---- declarações ----
  function comDims(t, dims, ini, S, l) {
    if (!dims.length) return t;
    const [d, ...r] = dims; const de = comDims(t, r, null, S, l);
    let n = null;
    if (d) { n = cteDe(d, S); if (!(n > 0 && Number.isInteger(n))) erro(l, 'O tamanho do vetor precisa ser um inteiro maior que zero.', 'The array size must be an integer greater than zero.'); }
    else if (ini?.n === 'lista') n = ini.vs.length; else if (ini?.n === 'txt') n = ini.v.length + 1; else erro(l, 'Diga o tamanho do vetor: `int v[5];`.', 'Give the array size: `int v[5];`.');
    if (n * bytesDe(de) > M.ram) erro(l, `Este vetor pede ${n * bytesDe(de)} bytes e a placa tem ${M.ram} de RAM.`, `This array needs ${n * bytesDe(de)} bytes and the board has ${M.ram} of RAM.`);
    return { k: 'arr', de, n, nome: 'vetor' };
  }
  function valorInicial(t, d, S) {
    const { ini, l } = d;
    if (t.k === 'arr' && ini?.n === 'txt') { const n = t.n, s = ini.v; if (s.length + 1 > n) erro(l, `O texto tem ${s.length} letras e precisa de ${s.length + 1} lugares, contando o zero do fim.`, `The text has ${s.length} letters and needs ${s.length + 1} places, counting the final zero.`); return () => Array.from({ length: n }, (_, i) => s.charCodeAt(i) || 0); }
    if (ini.n === 'lista') return listaPara(t, ini, S);
    if (t.k === 'arr') erro(l, 'Um vetor começa com uma lista: `{1, 2, 3}`.', 'An array starts with a list: `{1, 2, 3}`.');
    const x = ex(ini, S); const f = para(t, x, l); return t.k === 'struct' ? F => copia(f(F)) : f;
  }
  function declara(c, S) { // local
    const fs = c.ds.map(d => {
      if (S.vars.has(d.nome)) erro(d.l, `\`${d.nome}\` já foi criada neste bloco.`, `\`${d.nome}\` was already created in this block.`);
      let t = c.t; if (t.k === 'void') erro(d.l, 'Variável não pode ser void.', 'A variable cannot be void.');
      let auto = null; if (t.k === 'auto') { if (!d.ini) erro(d.l, '`auto` precisa de um valor inicial.', '`auto` needs an initial value.'); auto = ex(d.ini, S); t = auto.t; }
      t = comDims(t, d.dims, d.ini, S, d.l);
      if (t.k === 'lib') erro(d.l, `Crie \`${d.nome}\` fora das funções.`, `Create \`${d.nome}\` outside the functions.`);
      if (d.ref) erro(d.l, 'Referência local fica de fora desta bancada; use `&` só em parâmetros.', 'Local references are outside this bench; use `&` only in parameters.');
      if (c.q.static) {
        const slot = G.length; G.push(zero(t)); const f = d.ini ? valorInicial(t, d, S) : () => zero(t);
        const v = { t, slot, global: true, nome: d.nome, constante: !!c.q.const, estat: true }; iniciais.push(() => { G[slot] = f([]); });
        S.vars.set(d.nome, v); return null;
      }
      const f = d.ini ? valorInicial(t, d, S) : null;
      const slot = S.fn.n++; S.fn.max = Math.max(S.fn.max, S.fn.n);
      const v = { t, slot, nome: d.nome, constante: !!(c.q.const || c.q.constexpr) };
      if (v.constante && d.ini && t.k === 'int') { const x = d.ini.n !== 'lista' && ex(d.ini, S); if (x && x.cte !== undefined) v.valor = enrola(t, x.cte); }
      S.vars.set(d.nome, v);
      if (f) return F => { F[slot] = f(F); };
      const usa = t.k === 'struct' && t.campos.some(x => x.iniF);
      return F => { const z = vazio(t); if (usa) for (const x of t.campos) if (x.iniF) z[x.nome] = x.iniF(F); F[slot] = z; };
    }).filter(Boolean);
    return F => { for (const f of fs) f(F); return NORMAL; };
  }

  // ---- comandos: devolvem o código de saída ----
  const tique = (l, f) => F => { M.linha = l; M.passo(); return f(F); };
  function cm(c, S, laco) {
    linhaAtual = c.l;
    switch (c.n) {
      case 'nada': return null;
      case 'bloco': { const N = novo(S); const base = S.fn.n; const r = seq(c.cs, N, laco); S.fn.n = base; return r; }
      case 'decl': return tique(c.l, declara(c, S));
      case 'expr': { if (c.e.n === 'bin' && c.e.op === '==') aviso(c.l, 'compara', `Na linha ${c.l} o \`==\` compara e joga o resultado fora. Para gravar, use \`=\`.`, `On line ${c.l} the \`==\` compares and discards the result. To store, use \`=\`.`); if (c.e.n === 'id' && funcs.has(c.e.v)) erro(c.l, `Para chamar a função, ponha parênteses: \`${c.e.v}();\``, `To call the function, add parentheses: \`${c.e.v}();\``); const f = ex(c.e, S).f; return tique(c.l, F => { f(F); return NORMAL; }); }
      case 'if': { const k = logico(c.c, S), a = cm1(c.a, S, laco) || nada, b = c.b ? cm1(c.b, S, laco) || nada : null; return tique(c.l, b ? F => k(F) ? a(F) : b(F) : F => k(F) ? a(F) : NORMAL); }
      case 'while': case 'do': {
        const k = logico(c.c, S), a = cm1(c.a, S, 'laco') || nada, l = c.l;
        return c.n === 'while'
          ? F => { for (;;) { M.linha = l; M.passo(); if (!k(F)) return NORMAL; const r = a(F); if (r === QUEBRA) return NORMAL; if (r === VOLTA) return r; } }
          : F => { for (;;) { const r = a(F); if (r === QUEBRA) return NORMAL; if (r === VOLTA) return r; M.linha = l; M.passo(); if (!k(F)) return NORMAL; } };
      }
      case 'for': {
        const N = novo(S), base = S.fn.n, i = c.i ? cm(c.i, N) : null, k = c.c ? logico(c.c, N) : () => 1, s = c.s ? ex(c.s, N).f : null, a = cm1(c.a, N, 'laco') || nada, l = c.l; S.fn.n = base;
        return F => { if (i) i(F); for (;;) { M.linha = l; M.passo(); if (!k(F)) return NORMAL; const r = a(F); if (r === QUEBRA) return NORMAL; if (r === VOLTA) return r; if (s) s(F); } };
      }
      case 'switch': {
        const e = ex(c.e, S); if (e.t.k !== 'int' && e.t.k !== 'bool') erro(c.l, 'O `switch` compara números inteiros ou enum.', '`switch` compares integers or enum values.');
        const N = novo(S), base = S.fn.n, vistos = new Set(), alvo = new Map(), cs = []; let pad = -1;
        c.casos.forEach((k, i) => {
          if (k.v) { const x = ex(k.v, S); if (x.cte === undefined) erro(k.l, 'O valor do `case` precisa ser uma constante.', 'The `case` value must be a constant.'); if (vistos.has(x.cte)) erro(k.l, 'Este `case` repete um valor que já apareceu.', 'This `case` repeats a value already used.'); vistos.add(x.cte); alvo.set(x.cte, i); } else pad = i;
          cs.push(seq(k.cs, N, laco === 'laco' ? 'laco' : 'switch') || nada);
        });
        S.fn.n = base; const f = e.f, n = cs.length;
        c.casos.forEach((k, i) => { if (i < n - 1 && k.cs.length && !sai(k.cs)) aviso(c.casos[i + 1].l, 'cai', `Falta \`break;\` antes da linha ${c.casos[i + 1].l}: um \`case\` escorre para o seguinte.`, `A \`break;\` is missing before line ${c.casos[i + 1].l}: one \`case\` falls through into the next.`); });
        return tique(c.l, F => { let i = alvo.get(f(F)); if (i === undefined) i = pad; if (i < 0) return NORMAL; for (; i < n; i++) { const r = cs[i](F); if (r === QUEBRA) return NORMAL; if (r) return r; } return NORMAL; });
      }
      case 'break': if (!laco) erro(c.l, '`break` só vale dentro de um laço ou switch.', '`break` only works inside a loop or switch.'); return () => QUEBRA;
      case 'continue': if (laco !== 'laco') erro(c.l, '`continue` só vale dentro de um laço.', '`continue` only works inside a loop.'); return () => SEGUE;
      case 'return': {
        const t = S.fn.t;
        if (!c.e) { if (t.k !== 'void') erro(c.l, `Esta função devolve ${nomeT(t)}: escreva o valor no return.`, `This function returns ${nomeT(t)}: write the value in the return.`); return tique(c.l, () => VOLTA); }
        if (t.k === 'void') erro(c.l, 'Função void não devolve valor.', 'A void function does not return a value.');
        const f = c.e.n === 'lista' ? listaPara(t, c.e, S) : para(t, ex(c.e, S), c.l); return tique(c.l, F => { F.r = t.k === 'struct' ? copia(f(F)) : f(F); return VOLTA; });
      }
    }
  }
  const sai = cs => { const u = cs[cs.length - 1]; return !!u && (u.n === 'break' || u.n === 'return' || u.n === 'continue' || (u.n === 'bloco' && sai(u.cs)) || (u.n === 'if' && u.b && sai([u.a]) && sai([u.b]))); };
  const nada = () => NORMAL;
  const cm1 = (c, S, laco) => { const N = novo(S), b = S.fn.n, r = cm(c, N, laco); S.fn.n = b; return r; };
  function seq(cs, S, laco) {
    const fs = cs.map(c => cm(c, S, laco)).filter(Boolean), n = fs.length;
    if (n === 0) return null; if (n === 1) return fs[0];
    return F => { for (let i = 0; i < n; i++) { const r = fs[i](F); if (r) return r; } return NORMAL; };
  }

  // ---- função do sketch em execução ----
  let prof = 0;
  function executa(u, F, l) {
    if (++prof > 60) { prof = 0; falhaRodando(l || u.l, `\`${u.nome}\` chama a si mesma sem parar e a pilha da placa acabou.`, `\`${u.nome}\` keeps calling itself and the board's stack ran out.`); }
    M.passo();
    F.r = undefined; u.f(F); prof--;
    if (F.r === undefined && u.t.k !== 'void') falhaRodando(u.l, `\`${u.nome}\` chegou ao fim sem return. Devolva um valor em todos os caminhos.`, `\`${u.nome}\` reached the end without a return. Return a value on every path.`);
    return F.r;
  }

  // 1) nomes de todas as funções (a IDE do Arduino cria os protótipos sozinha)
  for (const it of arv.itens) if (it.n === 'func') {
    if (funcs.has(it.nome)) erro(it.l, `A função \`${it.nome}\` aparece duas vezes.`, `The function \`${it.nome}\` appears twice.`);
    if (M.funcoes[it.nome]) erro(it.l, `\`${it.nome}\` já existe no Arduino. Escolha outro nome.`, `\`${it.nome}\` already exists in Arduino. Pick another name.`);
    funcs.set(it.nome, { nome: it.nome, t: it.t, ps: it.ps, corpo: it.corpo, l: it.l, max: 0, f: null });
  }
  // 2) tipos, enums e globais, em ordem
  const Sg = { pai: null, vars: new Map(), fn: { n: 0, max: 0, t: T.void } };
  for (const it of arv.itens) {
    if (it.n === 'struct') for (const c of it.st.campos) { c.t = comDims(c.base, c.dims, c.ini, Sg, c.l); if (c.ini) c.iniF = c.ini.n === 'lista' ? listaPara(c.t, c.ini, Sg) : para(c.t, ex(c.ini, Sg), c.l); }
    if (it.n === 'enum') { let k = 0; for (const v of it.vs) { if (v.e) k = cteDe(v.e, Sg); if (globais.has(v.nome)) erro(v.l, `\`${v.nome}\` já existe.`, `\`${v.nome}\` already exists.`); globais.set(v.nome, { cte: { t: { ...intN, enum: 1 }, v: k } }); k++; } }
    if (it.n === 'decl') for (const d of it.ds) {
      if (globais.has(d.nome) || funcs.has(d.nome)) erro(d.l, `\`${d.nome}\` já existe no sketch.`, `\`${d.nome}\` already exists in the sketch.`);
      if (it.t.k === 'void') erro(d.l, 'Variável não pode ser void.', 'A variable cannot be void.');
      const slot = G.length;
      if (it.t.k === 'lib') { const inst = it.t.cria(M); G.push(inst); globais.set(d.nome, { t: it.t, slot, global: true, nome: d.nome }); iniciais.push(() => { G[slot] = it.t.cria(M); }); continue; }
      let t = it.t; if (t.k === 'auto') { if (!d.ini) erro(d.l, '`auto` precisa de um valor inicial.', '`auto` needs an initial value.'); t = ex(d.ini, Sg).t; }
      t = comDims(t, d.dims, d.ini, Sg, d.l); G.push(zero(t));
      const f = d.ini ? valorInicial(t, d, Sg) : it.t.k === 'struct' && it.t.campos.some(c => c.iniF) && t.k === 'struct' ? listaPara(t, { vs: [], l: d.l }, Sg) : () => zero(t);
      const v = { t, slot, global: true, nome: d.nome, constante: !!(it.q.const || it.q.constexpr), vol: !!it.q.volatile, rtc: !!it.q.RTC_DATA_ATTR, l: d.l };
      if (v.constante && d.ini && d.ini.n !== 'lista' && t.k !== 'arr' && ehNum(t)) { const x = ex(d.ini, Sg); if (x.cte !== undefined) v.valor = enrola(t, x.cte); }
      if (it.q.RTC_DATA_ATTR && uno) erro(d.l, '`RTC_DATA_ATTR` é do ESP32; esta placa é um Uno.', '`RTC_DATA_ATTR` belongs to the ESP32; this board is a Uno.');
      globais.set(d.nome, v);
      iniciais.push(frio => { if (v.rtc && !frio) return; G[slot] = f([]); });
    }
  }
  let ramUsada = 0; for (const v of globais.values()) if (v.t && v.t.k !== 'lib' && !v.constante) ramUsada += bytesDe(v.t);
  if (ramUsada > M.ram) erro(1, `As variáveis globais pedem ${ramUsada} bytes e a placa tem ${M.ram} de RAM.`, `The global variables need ${ramUsada} bytes and the board has ${M.ram} of RAM.`);
  // 3) corpo das funções
  for (const u of funcs.values()) {
    fnAtual = u.nome; const fn = { n: 0, max: 0, t: u.t }, S = { pai: null, vars: new Map(), fn };
    for (const q of u.ps) { if (q.nome && S.vars.has(q.nome)) erro(q.l, `Dois parâmetros com o nome \`${q.nome}\`.`, `Two parameters named \`${q.nome}\`.`); S.vars.set(q.nome, { t: q.t, slot: fn.n++, nome: q.nome, ref: q.ref, constante: q.cte && q.t.k !== 'arr' ? true : !!q.cte }); }
    fn.max = fn.n; u.f = seq(u.corpo.cs, novo(S), null) || nada; u.max = fn.max;
    fnAtual = null;
  }
  if (M.pedeSketch !== false) for (const f of ['setup', 'loop']) if (!funcs.has(f)) erro(arv.fim, `Falta a função \`void ${f}()\`. Todo sketch precisa de setup e loop.`, `The function \`void ${f}()\` is missing. Every sketch needs setup and loop.`);
  // 4) o que a interrupção muda e o resto lê
  const daISR = new Set(isrs); for (const f of daISR) for (const g of chamaDe.get(f) || []) daISR.add(g);
  const escISR = new Set(); for (const f of daISR) for (const v of (escritasPor.get(f) || new Map()).keys()) escISR.add(v);
  for (const [f, vs] of lidasPor) if (!daISR.has(f)) for (const [v, l] of vs) if (escISR.has(v)) {
    partilhadas.add(v); const g = globais.get(v);
    if (g && !g.vol) aviso(g.l, 'volatile', `\`${v}\` muda dentro da interrupção e é lida fora dela sem \`volatile\`: o compilador pode guardar uma cópia velha.`, `\`${v}\` changes inside the interrupt and is read outside it without \`volatile\`: the compiler may keep an old copy.`);
  }

  return {
    avisos, ramUsada, funcs, isrs: daISR, structs: arv.structs,
    tem: nm => funcs.has(nm),
    inicia(frio = true) { prof = 0; for (const f of iniciais) f(frio); },
    chama(nm, args = []) { const u = funcs.get(nm); const F = new Array(u.max); args.forEach((a, i) => { F[i] = u.ps[i].t.k === 'arr' || u.ps[i].t.k === 'struct' ? a : u.ps[i].ref ? a : typeof a === 'number' ? enrola(u.ps[i].t, a) : a; }); const g = prof; const r = executa(u, F); prof = g; return r; },
    global: nm => { const v = globais.get(nm); return v && v.slot !== undefined ? G[v.slot] : undefined; },
    assinatura: nm => { const u = funcs.get(nm); return u && { t: nomeT(u.t), ps: u.ps.map(q => nomeT(q.t)) }; },
  };
}
const T_ANY = { k: 'any', nome: 'qualquer' };
export const Q = { any: T_ANY, func: { k: 'func', nome: 'função' }, texto: { k: 'texto', nome: 'texto' }, vet: { k: 'vet', nome: 'vetor' }, ref: { k: 'refq', nome: 'variável' } };
export { ehNum, ehTexto, lerChars, nomeT };
