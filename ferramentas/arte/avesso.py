"""Arte do nível avançado: O Avesso da Placa. É o lado de baixo da mesma mata de papel: um corte na terra, com as
trilhas de cobre descendo pelos furos da placa como raízes e ligando quinze tocas, cada uma com a sua peça.
Gera img/avesso/mapa-pc.webp, mapa-cel.webp e uma cena por missão (a01.webp ... a15.webp).

Uso: python3 ferramentas/arte/avesso.py PASTA_TEMPORARIA   (precisa de node com playwright e do Pillow)
As posições das tocas ficam em js/avesso/tocas.js, escrito por este programa."""
import json, math, os, random, subprocess, sys
from papel import defs as defs_papel, camada, fino, brilho, fio, paisagem, arvore, palmeira, samambaia

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CREME, CREME2, KRAFT, COBRE, LUZ = "#efe4c2", "#d9cb9a", "#a27a4a", "#d08a4a", "#e8f060"
PRETO, METAL, PLACA, AGUA, VERM = "#1b1712", "#aeb8b0", "#14573a", "#3f7f86", "#b8482e"

def defs(k, sombra):
    """Os filtros da mata, com folga para a sombra das peças pequenas não sair cortada."""
    return defs_papel(k, sombra).replace('x="-12%" y="-12%" width="130%" height="135%"', 'x="-40%" y="-40%" width="180%" height="190%"').replace('x="-20%" y="-20%" width="140%" height="150%"', 'x="-40%" y="-40%" width="180%" height="190%"')

# ---------- peças de papel (desenhadas em torno de 0,0; cabem em 200 x 130) ----------
def r(x, y, w, h, c, rx=3, ex=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}" {ex}/>'
def p(d, c="none", s=None, w=3, ex=""): return f'<path d="{d}" fill="{c}"' + (f' stroke="{s}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"' if s else "") + f' {ex}/>'
def c(x, y, q, cor, ex=""): return f'<circle cx="{x}" cy="{y}" r="{q}" fill="{cor}" {ex}/>'
def t(x, y, s, cor=CREME, z=10, a="middle"): return f'<text x="{x}" y="{y}" font-family="Source Code Pro, monospace" font-weight="700" font-size="{z}" fill="{cor}" text-anchor="{a}">{s}</text>'

def led(k, x, y, cor=LUZ):
    return brilho(k, x, y, 20, cor, .8) + fino(k, p(f"M{x-7} {y+8} V{y-3} a7 7 0 0 1 14 0 V{y+8}Z", cor) + p(f"M{x-9} {y+9} H{x+9}", s=cor, w=3) + p(f"M{x-3} {y+10} V{y+22} M{x+3} {y+10} V{y+22}", s=METAL, w=2))

def lupa(k):
    folha = "".join(p(f"M-58 {y} H{x}", s="#8a7a52", w=2.4) for y, x in ((-26, 0), (-16, 6), (-6, -12), (4, 2), (14, -20)))
    return camada(k, f'<g transform="rotate(-5)">{r(-72, -50, 92, 100, CREME)}{r(-62, -42, 40, 7, KRAFT, 2)}{folha}{p("M-60 40 V24 M-60 40 H-12 M-58 38 Q-40 36 -34 28 T-14 24", s=VERM, w=2.6)}</g>') + \
        camada(k, p("M52 30 L78 58", s=KRAFT, w=13) + c(34, 8, 34, METAL) + c(34, 8, 26, "#2f5a52")) + fino(k, r(16, -2, 36, 20, PRETO, 3) + "".join(r(18 + i * 9, -8, 4, 32, METAL, 1) for i in range(4)) + r(16, -2, 36, 20, PRETO, 3) + t(34, 12, "3V3", LUZ, 11))

def rele(k):
    s = camada(k, r(-86, -28, 74, 62, "#3f6fa0", 4) + r(-80, -22, 62, 16, "#5a8abc", 2)) + fino(k, t(-49, -10, "K1", "#fff", 12) + t(-49, 18, "12 V", "#fff", 12) + "".join(r(x, 34, 5, 14, METAL, 1) for x in (-76, -56, -36, -20)))
    s += camada(k, r(22, -34, 60, 58, METAL, 12) + r(34, 24, 36, 12, "#6e7a72", 2) + c(52, -5, 18, "#6e7a72") + c(52, -5, 6, PRETO))
    return s + fino(k, fio("M-12 0 C0 0 8 -20 22 -18", 4) + p("M82 -12 h18 v26", s=AGUA, w=9) + p("M100 24 q-7 12 0 16 q7 -4 0 -16", "#8fd0d8"))

def osc(k):
    g = "".join(p(f"M{-62+i*18} -32 V24", s="#2a5a46", w=1) for i in range(1, 6)) + "".join(p(f"M-62 {-32+i*14} H46", s="#2a5a46", w=1) for i in range(1, 4))
    onda = "M-60 16 C-52 -18 -46 -22 -36 -23 H-26 C-20 8 -14 14 -4 16 H2 C8 -18 14 -22 24 -23 H30 C36 8 40 12 45 14"
    return camada(k, r(-80, -46, 166, 88, KRAFT, 8)) + fino(k, r(-66, -36, 116, 64, "#0b2a1c", 4) + g) + p(onda, s=LUZ, w=8, ex=f'opacity=".35" filter="url(#{k}-brilho2)"') + p(onda, s=LUZ, w=3.4) + fino(k, c(68, -22, 9, CREME) + c(68, 2, 9, CREME) + c(68, 24, 6, VERM) + r(-66, 42, 14, 8, PRETO, 2) + r(56, 42, 14, 8, PRETO, 2))

def chip(k):
    pes = "".join(r(-64 + i * 19, -44, 8, 88, METAL, 1) for i in range(7))
    return camada(k, pes + r(-74, -30, 144, 60, PRETO, 4)) + fino(k, c(-74, 0, 8, "#4a4436") + t(-4, -6, "ATMEGA328P", "#cfcfc0", 13) + t(-4, 18, "32767 → −32768", LUZ, 13))

def botao(k):
    return camada(k, r(-44, -26, 88, 62, "#8d968c", 6) + "".join(r(x, y, 14, 7, METAL, 1) for x in (-58, 44) for y in (-12, 16))) + camada(k, c(0, 4, 27, VERM) + c(-3, 0, 20, "#d0654a")) + fino(k, p("M-26 -44 l-9 -13 M0 -48 V-64 M26 -44 l9 -13", s=LUZ, w=4))

def semaforo(k):
    s = camada(k, r(-34, 18, 9, 42, "#4a4436", 1) + r(-52, -64, 45, 92, PRETO, 6)) + brilho(k, -29, 14, 14, "#8ef07a", .7) + fino(k, c(-29, -47, 11, "#7a2e22") + c(-29, -18, 11, "#8a6a1e") + c(-29, 12, 11, "#8ef07a"))
    s += camada(k, r(40, 18, 8, 42, "#4a4436", 1) + r(24, -30, 40, 56, PRETO, 5)) + brilho(k, 44, -14, 10, "#ff6a4a", .6) + fino(k, c(44, -20, 4, "#ff8a6a") + p("M44 -14 V-4 M37 -11 H51", s="#ff8a6a", w=4) + p("M40 10 l4 -6 l4 6", s="#5a6a52", w=3))
    return s + paisagem(k, "".join(r(-90 + i * 26, 56, 16, 8, CREME, 1) for i in range(8)))

def gota(k):
    return camada(k, p("M-86 26 Q-40 14 0 24 T86 20 V60 H-86Z", "#4a3322")) + camada(k, r(-22, -34, 44, 28, PLACA, 3) + p("M-18 -8 L-14 48 L-8 48 L-6 -8Z M6 -8 L8 48 L14 48 L18 -8Z", PLACA)) + fino(k, p("M-13 0 V40 M12 0 V40", s=COBRE, w=4) + r(-12, -28, 24, 10, PRETO, 1)) + camada(k, p("M58 -52 C76 -26 78 -16 58 -8 C38 -16 40 -26 58 -52Z", "#5fb0ba")) + fino(k, p("M-70 22 q-4 -22 -18 -28 q22 -2 22 22 q4 -22 20 -22 q-14 8 -14 28", "#4f8a4a"))

def sonar(k):
    s = camada(k, r(-86, -28, 104, 56, "#2f6f9a", 4)) + camada(k, c(-60, 0, 22, METAL) + c(-10, 0, 22, METAL)) + fino(k, c(-60, 0, 15, "#3a3a34") + c(-10, 0, 15, "#3a3a34") + p("M-68 -8 l16 16 M-68 0 l8 8 M-60 -8 l8 8 M-18 -8 l16 16 M-18 0 l8 8 M-10 -8 l8 8", s="#6e7a72", w=1.6))
    return s + "".join(p(f"M{24+i*17} {-14-i*8} Q{36+i*18} 0 {24+i*17} {14+i*8}", s=LUZ, w=4, ex=f'opacity="{.95-i*.2}"') for i in range(4)) + fino(k, "".join(r(-52 + i * 10, 28, 4, 14, METAL, 1) for i in range(4)))

def fios(k):
    s = camada(k, r(-88, -30, 44, 62, PLACA, 4) + r(-78, -16, 24, 24, PRETO, 2) + r(44, -30, 44, 62, "#5a3a78", 4) + r(56, -12, 20, 20, PRETO, 2)) + fino(k, fio("M-44 -2 H44", 5) + fio("M-44 18 H44", 5) + fio("M-18 -56 V-2 M18 -56 V18", 3.4))
    s += camada(k, r(-24, -46, 12, 30, "#d8c08a", 5) + r(12, -46, 12, 30, "#d8c08a", 5)) + fino(k, "".join(r(x, y, 12, 4, q, 0) for x in (-24, 12) for y, q in ((-40, "#d8b020"), (-33, "#6a3a8a"), (-26, VERM))))
    return s + t(-2, -8, "SDA", CREME, 9) + t(-2, 34, "SCL", CREME, 10) + led(k, 66, -46, "#7ad8ff")

def cata(k):
    s = camada(k, r(-6, -20, 12, 78, METAL, 2)) + camada(k, p("M0 -22 L-52 -30 M0 -22 L46 -40 M0 -22 L16 6", s="#8d968c", w=6) + p("M-70 -40 a17 17 0 0 0 30 18Z M44 -58 a17 17 0 0 1 18 30Z M4 6 a16 16 0 0 0 30 2Z", CREME) + c(0, -22, 9, VERM))
    return s + fino(k, "".join(p(f"M{x} {y} l-5 13", s="#8fd0d8", w=4) for x, y in ((-84, 6), (-66, 26), (-88, 38), (66, 8), (84, 26), (62, 40)))) 

def termo(k):
    s = camada(k, r(-84, -36, 118, 86, KRAFT, 6)) + brilho(k, -25, 0, 40, "#ffb03a", .55) + fino(k, r(-74, -26, 98, 56, "#3a2414", 4)) + camada(k, "".join(f'<ellipse cx="{x}" cy="14" rx="13" ry="16" fill="{CREME}"/>' for x in (-54, -26, 2))) + fino(k, p("M-68 38 q8 -9 16 0 t16 0 t16 0 t16 0 t16 0", s="#ff8a4a", w=3.4))
    return s + camada(k, r(58, -56, 16, 78, CREME, 8) + c(66, 32, 17, CREME)) + fino(k, r(63, -20, 6, 48, VERM, 2) + c(66, 32, 11, VERM) + p("M80 -44 h8 M80 -30 h5 M80 -16 h8 M80 -2 h5", s=CREME, w=2.4))

def livro(k):
    s = camada(k, p("M0 -28 C-26 -46 -60 -44 -86 -36 V40 C-60 32 -26 32 0 48Z", CREME) + p("M0 -28 C26 -46 60 -44 86 -36 V40 C60 32 26 32 0 48Z", CREME2))
    l = "".join(p(f"M-74 {y} C-54 {y-4} -30 {y-2} -12 {y+8}", s="#8a7a52", w=2.6) for y in (-20, -6, 8)) + "".join(p(f"M12 {y+8} C30 {y-2} 54 {y-4} 74 {y}", s="#8a7a52", w=2.6) for y in (-20, -6))
    return s + fino(k, l) + camada(k, r(24, 6, 40, 22, PRETO, 2)) + fino(k, t(44, 21, "CRC", LUZ, 13) + p("M-74 24 C-54 18 -34 20 -12 32", s=VERM, w=3))

def antena(k):
    s = camada(k, r(-46, 0, 74, 46, "#23262a", 3) + r(-38, 10, 40, 28, METAL, 2) + p("M10 8 h12 v6 h-12 v6 h12 v6 h-12", s=COBRE, w=3)) + camada(k, r(38, -40, 8, 86, PRETO, 4)) + fino(k, t(-18, 28, "ESP32", PRETO, 11))
    return s + "".join(p(f"M{52+i*12} {-52-i*3} q{9+i*3} {13+i*4} 0 {26+i*8} M{32-i*12} {-52-i*3} q{-9-i*3} {13+i*4} 0 {26+i*8}", s=LUZ if i < 1 else "#8f9a5a", w=4) for i in range(3)) + fino(k, p("M70 34 l16 16 M86 34 l-16 16", s="#e0785a", w=5))

def lua(k):
    s = brilho(k, -40, -14, 34, "#f3ecc0", .5) + camada(k, p("M-26 -54 A42 42 0 1 0 -4 14 A34 34 0 1 1 -26 -54Z", "#f3ecc0"))
    return s + camada(k, r(14, -20, 58, 74, "#4a7a5a", 7) + r(32, -30, 22, 12, METAL, 2)) + fino(k, r(22, 4, 42, 18, CREME, 2) + t(43, 17, "Li-ion", PRETO, 10) + r(22, 28, 42, 16, LUZ, 2, 'opacity=".85"')) + fino(k, t(-6, -36, "z", CREME, 20) + t(8, -50, "z", CREME, 15))

def torre(k):
    trel = p("M-26 62 L0 -44 L26 62", s="#7fa08a", w=7) + "".join(p(f"M{-22+i*6} {46-i*25} L{16-i*6} {24-i*25} M{22-i*6} {46-i*25} L{-16+i*6} {24-i*25}", s="#7fa08a", w=3.4) for i in range(4))
    s = camada(k, trel) + camada(k, r(-88, 6, 50, 34, CREME, 4) + p("M-94 8 L-63 -14 L-32 8Z", VERM)) + fino(k, "".join(p(f"M-82 {y} H-44", s=KRAFT, w=3) for y in (16, 24, 32)))
    s += camada(k, f'<g transform="rotate(-14 66 -4)">{r(40, -22, 54, 34, "#26486e", 2)}{p("M58 -22 V12 M76 -22 V12 M40 -5 H94", s="#5f86b0", w=1.8)}</g>' + r(63, 12, 6, 48, METAL, 1))
    return s + led(k, 0, -56)

PECAS = [("a01", lupa), ("a02", rele), ("a03", osc), ("a04", chip), ("a05", botao), ("a06", semaforo), ("a07", gota), ("a08", sonar), ("a09", fios), ("a10", cata), ("a11", termo), ("a12", livro), ("a13", antena), ("a14", lua), ("a15", torre)]

# ---------- terra, placa e tocas ----------
def blob(rnd, x, y, a, b, amp=.09, n=11):
    pts = []
    for i in range(n):
        an = 2 * math.pi * i / n; q = 1 + rnd.uniform(-amp, amp)
        # chão mais reto que o teto
        yy = math.sin(an) * b * q
        if yy > 0: yy = min(yy, b * .8)
        pts.append((x + math.cos(an) * a * q, y + yy))
    m = [((pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2) for i in range(n)]
    return f"M{m[-1][0]:.0f} {m[-1][1]:.0f} " + " ".join(f"Q{pts[i][0]:.0f} {pts[i][1]:.0f} {m[i][0]:.0f} {m[i][1]:.0f}" for i in range(n)) + "Z"

def toca(k, rnd, x, y, a, b, desenho, esc):
    """Buraco em três folhas de papel (a de trás é a mais clara, iluminada), com a peça apoiada no chão."""
    s = camada(k, p(blob(rnd, x, y, a + 20, b + 17), "#6e4c2a")) + camada(k, p(blob(rnd, x, y, a + 7, b + 6), "#3a2817"))
    s += p(blob(rnd, x, y, a - 5, b - 5, .05), "#1d3a2b") + f'<ellipse cx="{x}" cy="{y-b*.05}" rx="{a*.82}" ry="{b*.72}" fill="url(#{k}-lar)"/>'
    s += paisagem(k, f'<path d="M{x-a*.82:.0f} {y+b*.6:.0f} Q{x:.0f} {y+b*.42:.0f} {x+a*.82:.0f} {y+b*.6:.0f} Q{x+a*.4:.0f} {y+b*.86:.0f} {x:.0f} {y+b*.84:.0f} Q{x-a*.4:.0f} {y+b*.86:.0f} {x-a*.82:.0f} {y+b*.6:.0f}Z" fill="#4a3421"/>')
    return s + f'<g transform="translate({x} {y-b*.03:.0f}) scale({esc})">{desenho(k)}</g>'

def rota(p1, p2, desvio=0):
    """Trilha de placa: reta, 45 graus, reta."""
    (x1, y1), (x2, y2) = p1, p2; dx, dy = x2 - x1, y2 - y1
    if abs(dx) > abs(dy):
        g = 1 if dx > 0 else -1; m = (abs(dx) - abs(dy)) / 2
        return f"M{x1} {y1} H{x1+g*m:.0f} L{x2-g*m:.0f} {y2} H{x2}"
    g = 1 if dy > 0 else -1; m = (abs(dy) - abs(dx)) / 2
    return f"M{x1} {y1} V{y1+g*m:.0f} L{x2} {y2-g*m:.0f} V{y2}"

def grads(k):
    return (f'<defs><linearGradient id="{k}-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#173d33"/><stop offset="1" stop-color="#2f6455"/></linearGradient>'
            f'<linearGradient id="{k}-terra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3522"/><stop offset=".45" stop-color="#33271b"/><stop offset="1" stop-color="#18211b"/></linearGradient>'
            f'<radialGradient id="{k}-lar"><stop offset="0" stop-color="#ffd98a" stop-opacity=".5"/><stop offset=".55" stop-color="#d0a050" stop-opacity=".22"/><stop offset="1" stop-color="#d0a050" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="{k}-vin" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#050c08" stop-opacity="0"/><stop offset="1" stop-color="#050c08" stop-opacity=".6"/></radialGradient></defs>')

def terra(k, rnd, W, H, y0):
    """Camadas de solo recortadas, com pedras, raízes e peças perdidas."""
    s = r(0, y0, W, H - y0, f"url(#{k}-terra)", 0, f'filter="url(#{k}-fundo)"')
    cores = ["#5a4028", "#4b3724", "#3d3020", "#2f2a1d", "#26281d", "#1d251c"]; n = len(cores); passo = (H - y0) / n
    for i, cor in enumerate(cores):
        y = y0 + i * passo - (20 if i else 0); d = f"M-20 {y:.0f} "; x = -20
        while x < W + 20:
            w = rnd.uniform(120, 230); d += f"q{w/2:.0f} {rnd.uniform(-34, 34):.0f} {w:.0f} {rnd.uniform(-9, 9):.0f} "; x += w
        s += paisagem(k, f'<path d="{d} L{W+40} {H+40} H-20Z" fill="{cor}"/>')
        ped = ""
        for _ in range(int(W / 95)):
            px, py, q = rnd.uniform(10, W - 10), y + rnd.uniform(40, passo), rnd.uniform(5, 13)
            ped += f'<path d="M{px-q:.0f} {py:.0f} q{q*.4:.0f} {-q:.0f} {q*1.1:.0f} {-q*.7:.0f} q{q:.0f} {q*.1:.0f} {q*.8:.0f} {q*.8:.0f} q{-q*.9:.0f} {q*.5:.0f} {-q*1.9:.0f} {-q*.1:.0f}Z" fill="{rnd.choice(("#7a6242", "#5f5a44", "#6a4a30"))}" opacity=".75"/>'
        s += fino(k, ped)
    return s

def superficie(k, rnd, W, y0):
    """A mata em cima e a placa vista de lado: verniz verde, fibra, cobre e furos metalizados."""
    s = r(0, 0, W, y0 + 20, f"url(#{k}-ceu)", 0, f'filter="url(#{k}-fundo)"')
    for _ in range(int(W / 26)): s += c(f"{rnd.uniform(0, W):.0f}", f"{rnd.uniform(0, y0*.7):.0f}", rnd.choice((1, 1.4, 2)), "#f6f3cf", 'opacity=".55"')
    b = y0 - 28
    s += paisagem(k, "".join(arvore(x, b, rnd.uniform(b * .62, b * .86), rnd.uniform(130, 190), "#2c5a48", seed=int(x)) for x in range(70, W, 260)) + "".join(palmeira(x, b, rnd.uniform(b * .5, b * .72), "#2c5a48", 8, int(x)) for x in range(200, W, 260)))
    s += paisagem(k, "".join(arvore(x, b, rnd.uniform(b * .75, b * .98), rnd.uniform(150, 210), "#173d2e", seed=int(x) + 3) for x in range(-10, W + 60, 410)))
    for _ in range(int(W / 90)):
        x, y = rnd.uniform(30, W - 30), rnd.uniform(b * .3, b * .9); s += brilho(k, f"{x:.0f}", f"{y:.0f}", 9, LUZ, .55) + c(f"{x:.0f}", f"{y:.0f}", 2.4, "#fbffd0")
    s += camada(k, r(-20, b, W + 40, 15, "#1b7a4e", 2)) + r(-20, b + 13, W + 40, 22, "#c9b577", 0) + "".join(r(-20, b + 17 + i * 6, W + 40, 1.6, "#a08c54", 0) for i in range(3)) + camada(k, r(-20, b + 34, W + 40, 9, COBRE, 1) + r(-20, b + 42, W + 40, 8, "#14573a", 1))
    return s

def furo(k, x, y0):
    b = y0 - 28
    return fino(k, r(x - 11, b - 5, 22, 60, "#e0a868", 3) + r(x - 4, b - 5, 8, 60, "#3a2414", 1))

def desenha(nome, W, H, y0, pts, tam, furos, extras=()):
    k = nome; rnd = random.Random(11); s = [defs(k, 8), grads(k), superficie(k, rnd, W, y0), terra(k, rnd, W, H, y0 + 20)]
    # raízes de cobre: dos furos da placa até as tocas mais próximas, e de toca em toca
    tr = "".join(fio(rota((x, y0 + 20), pts[i][:2]), 7, COBRE) for x, i in furos) + "".join(fio(rota(pts[i][:2], pts[i + 1][:2]), 10, COBRE) for i in range(len(pts) - 1))
    fina = ""
    for _ in range(int(W * H / 42000)):
        x, y = rnd.uniform(0, W), rnd.uniform(y0 + 70, H - 40); g = rnd.choice((-1, 1)); a = rnd.uniform(26, 90)
        fina += fio(f"M{x:.0f} {y:.0f} h{g*a:.0f} l{g*22} 22 v{rnd.uniform(12, 50):.0f}", 2.4, "#8a5a30") + c(f"{x:.0f}", f"{y:.0f}", 5, "#b5793f") + c(f"{x:.0f}", f"{y:.0f}", 2, "#1d140c")
    s.append(f'<g opacity=".55">{fina}</g>'); s.append(fino(k, tr)); s += [furo(k, x, y0) for x, _ in furos]
    for (x, y, *e), (_, d) in zip(pts, PECAS):
        q = e[0] if e else 1; a, b = tam[0] * q, tam[1] * q; s.append(toca(k, rnd, x, y, a, b, d, tam[2] * q))
    s.append(paisagem(k, samambaia(-10, H + 10, 190, 60, "#0f1f16", 11) + samambaia(W + 10, H + 10, 190, 122, "#0f1f16", 12)))
    s.append(r(0, 0, W, H, f"url(#{k}-vin)", 0))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{"".join(s)}</svg>'

PC = dict(W=1600, H=1290, y0=250, tam=(118, 86, .92), pts=[(175, 420), (490, 445), (800, 415), (1115, 450), (1425, 420), (1430, 730), (1120, 755), (805, 720), (490, 755), (180, 725), (180, 1040), (490, 1070), (800, 1035), (1090, 1070), (1400, 1050, 1.32)], furos=[(110, 0), (560, 1), (870, 2), (1500, 4)])
CEL = dict(W=800, H=4170, y0=270, tam=(150, 112, 1.2), pts=[(215 - i % 3 * 3 if i % 2 == 0 else 588 + i % 3 * 3, 455 + i * 227) for i in range(14)] + [(400, 3850, 1.42)], furos=[(120, 0), (640, 1)])

def cena(i, id_, d):
    """A toca de uma missão vista de perto (cabeçalho da missão)."""
    W, H, k = 1200, 460, id_; rnd = random.Random(100 + i)
    s = [defs(k, 9), grads(k), terra(k, rnd, W, H, -60)]
    tr = "".join(fio(f"M{x} {y} H{x+g*a} l{g*60} 60 H{600}", 11, COBRE) for x, y, g, a in ((0, 90 + (i * 37) % 60, 1, 130), (W, 150 + (i * 53) % 90, -1, 120)))
    s += [fino(k, tr), toca(k, rnd, 600, 232, 370, 200, d, 2.35)]
    for x in (70, 180, 1030, 1140): s.append(camada(k, c(x, 330 + (x * 7 + i * 31) % 70, 17, "#d9a066") + c(x, 330 + (x * 7 + i * 31) % 70, 7, "#1d140c")))
    s.append(r(0, 0, W, H, f"url(#{k}-vin)", 0))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{"".join(s)}</svg>'

if __name__ == "__main__":
    from PIL import Image
    tmp = sys.argv[1]; so = set(sys.argv[2:]); os.makedirs(tmp, exist_ok=True); saida = os.path.join(RAIZ, "img", "avesso"); os.makedirs(saida, exist_ok=True)
    arq = {"mapa-pc": desenha("mp", **PC), "mapa-cel": desenha("mc", **CEL), **{i: cena(n, i, d) for n, (i, d) in enumerate(PECAS)}}
    if so: arq = {a: v for a, v in arq.items() if a in so}
    for n, v in arq.items(): open(os.path.join(tmp, n + ".svg"), "w").write(v)
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "foto.cjs"), tmp, *arq], check=True)
    for n in arq: Image.open(os.path.join(tmp, n + ".png")).convert("RGB").save(os.path.join(saida, n + ".webp"), quality=80, method=6)
    pos = lambda q: [[round(x / q["W"] * 100, 2), round(y / q["H"] * 100, 2), round(q["tam"][0] * (e[0] if e else 1) / q["W"] * 200, 2), round(q["tam"][1] * (e[0] if e else 1) / q["H"] * 200, 2)] for x, y, *e in q["pts"]]
    open(os.path.join(RAIZ, "js", "avesso", "tocas.js"), "w").write("// Escrito por ferramentas/arte/avesso.py: centro e tamanho de cada toca, em % da imagem [x, y, largura, altura].\n"
        + f'export const PC = {json.dumps(dict(w=PC["W"], h=PC["H"], tocas=pos(PC)))};\nexport const CEL = {json.dumps(dict(w=CEL["W"], h=CEL["H"], tocas=pos(CEL)))};\n')
