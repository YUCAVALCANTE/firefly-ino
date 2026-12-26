// Firefly.ino, o avesso da placa: o circuito resolvido de verdade, nó por nó (análise nodal modificada).
// Resistor, fonte, LED, diodo, transistor NPN, MOSFET N, capacitor, bobina e pino de placa. As peças não lineares
// entram por Newton; capacitor e bobina, por Euler implícito em passos curtos. Tensões em V, correntes em A.
// Modelo didático: serve para conferir polarização, limites e tempos, não substitui o SPICE nem a folha de dados.
import { VF } from '../jogo/sim.js';

const VT = 0.02585, GMIN = 1e-9;
// Diodos pela queda numa corrente de referência: (Is, n) escolhidos para dar VF a 15 mA (LED) ou 0,7 V a 10 mA (silício)
const DIODO = { silicio: { n: 1.8, is: .01 / Math.exp(.7 / (1.8 * VT)), rs: .05 }, schottky: { n: 1.05, is: .1 / Math.exp(.32 / (1.05 * VT)), rs: .05 } };
for (const c in VF) DIODO[c] = { n: 2, is: .015 / Math.exp((VF[c] - .06) / (2 * VT)), rs: 4 };
// Acima da tensão de ruptura (vRup) o transistor conduz desligado e absorve a energia: é onde o pico de uma bobina sem diodo para.
const RRUP = 2;
// Peças com nome: limites da folha de dados (docs/avesso-fontes.md)
export const NPN = { BC337: { beta: 160, icMax: .8, vMax: 45, vRup: 56 }, '2N2222': { beta: 100, icMax: .6, vMax: 40, vRup: 50 }, BC547: { beta: 200, icMax: .1, vMax: 45, vRup: 56 } };
export const NMOS = { IRLZ44N: { vth: 1.6, k: 9, vMax: 55, vRup: 61, logico: true }, IRFZ44N: { vth: 3.6, k: 9, vMax: 55, vRup: 61 }, '2N7000': { vth: 2.1, k: .18, vMax: 60, vRup: 66, icMax: .2 } };

const lim = (v, a, vc) => { if (v > vc && Math.abs(v - a) > 2 * .05) { return a > 0 ? a + .05 * Math.log(1 + Math.max(1e-9, (v - a) / .05)) : .05 * Math.log(Math.max(1e-9, v / .05)) || vc; } return v; };
const dio = (d, v, st, k) => { const nv = d.n * VT, vc = nv * Math.log(nv / (d.is * Math.SQRT2)); const u = lim(v, st[k] ?? 0, vc); st[k] = u; const e = Math.exp(Math.min(u / nv, 80)); const g = Math.max(d.is * e / nv, GMIN), i = d.is * (e - 1); return { g, ieq: i - g * u, i, u, dif: Math.abs(u - v) }; };

function gauss(A, b) {
  const n = b.length;
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (Math.abs(A[p][k]) < 1e-15) { A[p][k] = 1e-12; }
    if (p !== k) { [A[p], A[k]] = [A[k], A[p]]; [b[p], b[k]] = [b[k], b[p]]; }
    for (let i = k + 1; i < n; i++) { const m = A[i][k] / A[k][k]; if (m === 0) continue; for (let j = k; j < n; j++) A[i][j] -= m * A[k][j]; b[i] -= m * b[k]; }
  }
  const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; } return x;
}

// pecas: [{ id, t, n:[nós], ...valores }]. Perna null = solta. 'GND' é o zero.
export function resolver(pecas, { t = 0, dt = 0, antes = null } = {}) {
  const ps = pecas.filter(p => p.n.every(x => x != null)).flatMap(expande);
  const nos = new Map(); for (const p of ps) for (const x of p.n) if (x !== 'GND' && !nos.has(x)) nos.set(x, nos.size);
  const nv = nos.size; let extra = 0; for (const p of ps) if (p.t === 'fonte' || p.t === 'bobina') p.ix = nv + extra++;
  const N = nv + extra, st = antes?.st ? { ...antes.st } : {}; let x = antes?.x?.length === N ? antes.x.slice() : new Array(N).fill(0);
  const ix = nm => nm === 'GND' ? -1 : nos.get(nm), v = (xx, nm) => nm === 'GND' ? 0 : xx[nos.get(nm)];
  const teto = ps.some(p => p.t === 'nmos') ? 1.5 : 40; // passo máximo por volta: evita que o Newton pule de um lado para o outro
  let ok = false;
  for (let it = 0; it < 300 && !ok; it++) {
    const A = Array.from({ length: N }, () => new Array(N).fill(0)), b = new Array(N).fill(0); let dif = 0;
    const G = (a, c, g) => { const i = ix(a), j = ix(c); if (i >= 0) A[i][i] += g; if (j >= 0) A[j][j] += g; if (i >= 0 && j >= 0) { A[i][j] -= g; A[j][i] -= g; } };
    const Iv = (a, c, i0) => { const i = ix(a), j = ix(c); if (i >= 0) b[i] -= i0; if (j >= 0) b[j] += i0; }; // corrente i0 de a para c
    const gm = (a, c, p, q, g) => { const i = ix(a), j = ix(c), k = ix(p), l = ix(q); if (i >= 0) { if (k >= 0) A[i][k] += g; if (l >= 0) A[i][l] -= g; } if (j >= 0) { if (k >= 0) A[j][k] -= g; if (l >= 0) A[j][l] += g; } };
    const rup = (p, c, e) => { if (p.vRup && v(x, c) - v(x, e) > p.vRup) { G(c, e, 1 / RRUP); Iv(c, e, -p.vRup / RRUP); } };
    for (let i = 0; i < nv; i++) A[i][i] += GMIN;
    for (const p of ps) {
      const [a, c, e] = p.n, val = k => typeof p[k] === 'function' ? p[k](t) : p[k];
      if (p.t === 'resistor') G(a, c, 1 / Math.max(val('r'), 1e-3));
      else if (p.t === 'fonte') { const i = ix(a), j = ix(c), k = p.ix; if (i >= 0) { A[i][k] += 1; A[k][i] += 1; } if (j >= 0) { A[j][k] -= 1; A[k][j] -= 1; } A[k][k] -= val('rs') || 1e-3; b[k] += val('v'); }
      else if (p.t === 'corrente') Iv(a, c, val('i'));
      else if (p.t === 'diodo') { const d = DIODO[p.m]; const r = dio(d, v(x, a) - v(x, c), st, p.id); G(a, c, r.g); Iv(a, c, r.ieq); dif = Math.max(dif, r.dif); }
      else if (p.t === 'capacitor') { if (dt) { const g = p.c / dt, v0 = antes.vc[p.id] ?? 0; G(a, c, g); Iv(a, c, -g * v0); } else if (p.v0 != null) { G(a, c, 1e3); Iv(a, c, -1e3 * p.v0); } }
      else if (p.t === 'bobina') { const i = ix(a), j = ix(c), k = p.ix; if (i >= 0) { A[i][k] += 1; A[k][i] += 1; } if (j >= 0) { A[j][k] -= 1; A[k][j] -= 1; } A[k][k] -= p.r + (dt ? p.l / dt : 0); if (dt) b[k] -= p.l / dt * (antes.il[p.id] ?? 0); }
      else if (p.t === 'npn') { // transporte: Ic = Is(e^vbe − e^vbc) − ibc, com β direto e reverso
        const m = { n: 1, is: 2e-14 }, F = dio(m, v(x, a) - v(x, e), st, p.id + 'e'), R = dio(m, v(x, a) - v(x, c), st, p.id + 'c'), bf = p.beta, br = 3;
        G(a, e, F.g / bf); Iv(a, e, F.ieq / bf); G(a, c, R.g / br); Iv(a, c, R.ieq / br);
        gm(c, e, a, e, F.g); gm(c, e, a, c, -R.g); Iv(c, e, F.ieq - R.ieq); dif = Math.max(dif, F.dif, R.dif); rup(p, c, e);
      } else if (p.t === 'nmos') { // n: [porta, dreno, fonte]
        const vg = v(x, a), vd = v(x, c), vs = v(x, e), inv = vd < vs, d = inv ? e : c, s = inv ? c : e, vgs = vg - Math.min(vd, vs), vds = Math.abs(vd - vs), vo = vgs - p.vth;
        let id = 0, g1 = 0, g2 = GMIN; if (vo > 0) { if (vds < vo) { id = p.k * (vo * vds - vds * vds / 2); g1 = p.k * vds; g2 = p.k * (vo - vds) + GMIN; } else { id = p.k * vo * vo / 2; g1 = p.k * vo; } }
        gm(d, s, a, s, g1); G(d, s, g2); Iv(d, s, id - g1 * vgs - g2 * vds);
        const B = dio(DIODO.silicio, vs - vd, st, p.id + 'b'); G(e, c, B.g); Iv(e, c, B.ieq); dif = Math.max(dif, B.dif); rup(p, c, e);
      }
    }
    const y = gauss(A, b); let d2 = 0; const passo = it > 60 ? .4 : 1;
    for (let i = 0; i < N; i++) { const q = y[i] - x[i]; if (i < nv) d2 = Math.max(d2, Math.abs(q)); x[i] += (i < nv && Math.abs(q) > teto ? Math.sign(q) * teto : q) * passo; }
    ok = d2 < 1e-5 && dif < 1e-4;
  }
  const V = Object.fromEntries([...nos.keys()].map(k => [k, x[nos.get(k)]])); V.GND = 0;
  const I = {}, vc = {}, il = {};
  for (const p of ps) {
    const [a, c, e] = p.n, val = k => typeof p[k] === 'function' ? p[k](t) : p[k], va = V[a], vb = V[c]; let i = 0;
    if (p.t === 'resistor') i = (va - vb) / Math.max(val('r'), 1e-3);
    else if (p.t === 'fonte') i = -x[p.ix]; else if (p.t === 'bobina') { i = x[p.ix]; il[p.id] = i; }
    else if (p.t === 'diodo') { const d = DIODO[p.m]; i = d.is * (Math.exp(Math.min((va - vb) / (d.n * VT), 80)) - 1); }
    else if (p.t === 'capacitor') { vc[p.id] = va - vb; i = dt ? p.c * (va - vb - (antes.vc[p.id] ?? 0)) / dt : 0; }
    else if (p.t === 'npn') { const F = 2e-14 * (Math.exp(Math.min((va - V[e]) / VT, 80)) - 1), R = 2e-14 * (Math.exp(Math.min((va - vb) / VT, 80)) - 1); i = F - R - R / 3; I[`${p.id}.b`] = F / p.beta + R / 3; }
    else if (p.t === 'nmos') { const inv = vb < V[e], vo = va - Math.min(vb, V[e]) - p.vth, vds = Math.abs(vb - V[e]); i = vo <= 0 ? 0 : vds < vo ? p.k * (vo * vds - vds * vds / 2) : p.k * vo * vo / 2; if (inv) i = -i - DIODO.silicio.is * (Math.exp(Math.min((V[e] - vb) / (1.8 * VT), 80)) - 1); }
    else if (p.t === 'corrente') i = val('i');
    I[p.id] = i;
  }
  return { ok, t, V, I, st, x, vc, il, v: nm => V[nm] ?? 0, i: id => I[id] ?? 0 };
}

// peças compostas → peças do resolvedor
function expande(p) {
  switch (p.t) {
    case 'led': { const m = `${p.id}~`; return [{ id: p.id, t: 'diodo', m: p.cor || 'vermelho', n: [p.n[0], m] }, { id: `${p.id}.r`, t: 'resistor', r: 4, n: [m, p.n[1]] }]; }
    case 'diodo': return [{ ...p, m: p.m || 'silicio' }];
    case 'pino': { const m = `${p.id}~`; return [{ id: `${p.id}.v`, t: 'fonte', v: p.v, n: [m, 'GND'] }, { id: p.id, t: 'resistor', r: p.ro ?? 25, n: [m, p.n[0]] }]; } // saída de placa: cerca de 25 Ω por dentro
    case 'npn': return [{ ...NPN[p.m || 'BC337'], ...p }];
    case 'nmos': return [{ ...NMOS[p.m || 'IRLZ44N'], ...p }];
    case 'motor': case 'rele': return [{ id: p.id, t: 'bobina', l: p.l ?? .05, r: p.r, n: p.n }];
    case 'ldr': case 'pot': case 'ntc': return [{ ...p, t: 'resistor' }];
    default: return [p];
  }
}

// Evolução no tempo. sondas: nomes de nós ou peças; devolve amostras e os extremos.
export function noTempo(pecas, { dur, dt, sondas = [], ini = null, zera = false, cada = 1 }) {
  if (zera) ini = resolver(pecas.map(p => p.t === 'capacitor' ? { ...p, v0: 0 } : p), { t: 0 }); // começa com os capacitores vazios
  let r = ini || resolver(pecas, { t: 0 }); const nPassos = Math.round(dur / dt); const s = Object.fromEntries(sondas.map(k => [k, []])), max = {}, min = {}, imax = {};
  const olha = (q, k) => { for (const nm in q.V) { if (!(max[nm] >= q.V[nm])) max[nm] = q.V[nm]; if (!(min[nm] <= q.V[nm])) min[nm] = q.V[nm]; } for (const id in q.I) if (!(imax[id] >= Math.abs(q.I[id]))) imax[id] = Math.abs(q.I[id]); if (k % cada === 0) for (const nm of sondas) s[nm].push([q.t, nm in q.V ? q.V[nm] : q.I[nm] ?? 0]); };
  olha(r, 0);
  for (let k = 1; k <= nPassos; k++) { r = resolver(pecas, { t: k * dt, dt, antes: r }); olha(r, k); }
  return { fim: r, s, max, min, imax };
}

// O que queimaria de verdade. r: resultado de resolver (ou {V, I} com os piores casos)
export function falhas(pecas, r, { iPino = .04, vPino = null } = {}) {
  const f = [], mA = x => `${Math.round(x * 1000)} mA`;
  for (const p of pecas) {
    if (p.n.some(x => x == null)) continue; const i = Math.abs(r.I[p.id] ?? 0), dv = Math.abs((r.V[p.n[0]] ?? 0) - (r.V[p.n[1]] ?? 0));
    if (p.t === 'led' && i > .0305) f.push({ cod: 'led', id: p.id, msg: [`O LED ${p.id} recebeu ${mA(i)} e queimou. O limite do LED comum de 5 mm fica perto de 20 a 30 mA.`, `LED ${p.id} got ${mA(i)} and burned out. The limit of a common 5 mm LED is around 20 to 30 mA.`] });
    if (p.t === 'led' && (r.V[p.n[1]] ?? 0) - (r.V[p.n[0]] ?? 0) > 5.05) f.push({ cod: 'ledrev', id: p.id, msg: [`O LED ${p.id} recebeu mais de 5 V ao contrário e estragou.`, `LED ${p.id} got more than 5 V in reverse and was damaged.`] });
    if (p.t === 'resistor' && dv * i > .2505 * (p.w ? p.w * 4 : 1)) f.push({ cod: 'calor', id: p.id, msg: [`${p.id} dissipa ${(dv * i).toFixed(2).replace('.', ',')} W. Um resistor comum de 1/4 W aguenta 0,25 W: ele cozinha.`, `${p.id} dissipates ${(dv * i).toFixed(2)} W. A common 1/4 W resistor handles 0.25 W: it cooks.`] });
    if (p.t === 'pino' && i > iPino + 5e-4) f.push({ cod: 'pino', id: p.id, msg: [`O pino ${p.nome || p.id} fornece ${mA(i)}. O máximo absoluto é ${mA(iPino)}: ele queima.`, `Pin ${p.nome || p.id} supplies ${mA(i)}. The absolute maximum is ${mA(iPino)}: it burns out.`] });
    if (p.t === 'npn' && i > NPN[p.m || 'BC337'].icMax) f.push({ cod: 'ic', id: p.id, msg: [`${p.id} (${p.m || 'BC337'}) conduz ${mA(i)} e o limite dele é ${mA(NPN[p.m || 'BC337'].icMax)}.`, `${p.id} (${p.m || 'BC337'}) carries ${mA(i)} and its limit is ${mA(NPN[p.m || 'BC337'].icMax)}.`] });
    if (p.t === 'diodo' && i > 1.05) f.push({ cod: 'diodo', id: p.id, msg: [`O diodo ${p.id} conduz ${mA(i)} direto entre a fonte e o outro lado: ele está virado e vira um curto.`, `Diode ${p.id} carries ${mA(i)} straight across the supply: it is reversed and acts as a short.`] });
  }
  if (vPino) for (const [no, m, nm] of vPino) if ((r.V[no] ?? 0) > m + 1e-3) f.push({ cod: 'tensao', id: no, msg: [`Chegam ${(r.V[no]).toFixed(2).replace('.', ',')} V em ${nm || no}, que aguenta ${String(m).replace('.', ',')} V.`, `${(r.V[no]).toFixed(2)} V reach ${nm || no}, which tolerates ${m} V.`] });
  return f;
}
