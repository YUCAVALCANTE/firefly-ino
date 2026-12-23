// Firefly.ino: o simulador de eletrônica dos exercícios. Funções puras (testadas em testes/sim.mjs).
// Modelo didático de baixa tensão: fonte ideal, LED com queda de tensão fixa por cor, lei de Ohm no resto.

// Queda de tensão típica do LED (V) por cor
export const VF = { vermelho: 2.0, amarelo: 2.1, verde: 2.2, azul: 3.0, branco: 3.0 };
export const COR_LED = { vermelho: '#ff6a4a', amarelo: '#ffd23a', verde: '#e8f060', azul: '#7ad8ff', branco: '#fbffe6' };

// Corrente máxima segura do LED comum de 5 mm, em mA (acima disso ele queima no simulador)
export const I_MAX = 30;

// Circuito em série: fonte de v volts, resistores em série (soma), um LED de cor dada, chave aberta ou fechada.
export function circuitoLed({ v = 3, r = 0, cor = 'vermelho', aberto = false, invertido = false }) {
  const vf = VF[cor] ?? 2;
  if (aberto) return { i: 0, estado: 'apagado', motivo: 'aberto' };
  if (invertido) return { i: 0, estado: 'apagado', motivo: 'invertido' };
  if (v <= vf) return { i: 0, estado: 'apagado', motivo: 'tensao' };
  if (r <= 0) return { i: Infinity, estado: 'queimado', motivo: 'sem-resistor' };
  const i = (v - vf) / r * 1000;
  if (i > I_MAX) return { i, estado: 'queimado', motivo: 'corrente' };
  if (i < 2) return { i, estado: 'fraco', motivo: 'pouca-corrente' };
  return { i, estado: 'aceso', motivo: 'ok' };
}

// Resistor mínimo para uma corrente alvo (mA)
export const resistorPara = (v, cor, imA) => (v - (VF[cor] ?? 2)) / (imA / 1000);

// Série comercial E12 (a dos kits): escolhe o valor comercial igual ou logo acima
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
export function comercialAcima(r) {
  for (let d = 1; d <= 1e6; d *= 10) for (const b of E12) if (b * d >= r - 1e-9) return b * d;
  return r;
}

export const ohm = { v: (i, r) => i * r, i: (v, r) => v / r, r: (v, i) => v / i };
export const serie = (...rs) => rs.reduce((a, b) => a + b, 0);
export const paralelo = (...rs) => 1 / rs.reduce((a, b) => a + 1 / b, 0);
export const potencia = (v, i) => v * i;
export const divisor = (vin, r1, r2) => vin * r2 / (r1 + r2);

// Código de cores de 4 faixas
export const CORES = ['preto', 'marrom', 'vermelho', 'laranja', 'amarelo', 'verde', 'azul', 'violeta', 'cinza', 'branco'];
export const HEX_FAIXA = ['#1a1a1a', '#7a3f1c', '#c0392b', '#e67e22', '#f1c40f', '#2e8b3a', '#2c5aa0', '#7d3c98', '#8a8a8a', '#f4f4f0'];
export function faixas(r) {
  let e = 0, x = r;
  while (x >= 100) { x /= 10; e++; }
  while (x < 10 && e > -2) { x *= 10; e--; }
  const n = Math.round(x);
  return [Math.floor(n / 10), n % 10, e];
}
export const valorFaixas = ([a, b, m]) => (a * 10 + b) * 10 ** m;

// Conversor analógico-digital: tensão → leitura inteira
export function adc(v, vref = 5, bits = 10) {
  const max = 2 ** bits - 1;
  return Math.max(0, Math.min(max, Math.round(v / vref * max)));
}
export const adcParaV = (leitura, vref = 5, bits = 10) => leitura * vref / (2 ** bits - 1);
// map() do Arduino (aritmética inteira, como no original)
export const mapa = (x, a, b, c, d) => Math.trunc((x - a) * (d - c) / (b - a) + c);

// PWM: ciclo de trabalho (0–255) → fração e tensão média
export const pwmFracao = valor => Math.max(0, Math.min(255, valor)) / 255;
export const pwmMedia = (valor, vcc = 5) => pwmFracao(valor) * vcc;

// Tempo não bloqueante: dado o instante e a última troca, já passou o intervalo?
export const passou = (agora, ultimo, intervalo) => (agora - ultimo) >= intervalo;
// millis() estoura depois de 2^32 ms; a subtração sem sinal continua certa
export const passouU32 = (agora, ultimo, intervalo) => ((agora - ultimo) >>> 0) >= intervalo;

// Baud: bytes por segundo numa UART 8N1 (10 bits por byte)
export const bytesPorSegundo = baud => baud / 10;

// Autonomia: mAh / mA médio = horas
export const autonomiaHoras = (mAh, mA) => mAh / mA;
export function consumoMedio(ativoMa, ativoS, dormeMa, dormeS) {
  return (ativoMa * ativoS + dormeMa * dormeS) / (ativoS + dormeS);
}
