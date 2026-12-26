"""Arte do Firefly.ino: diorama de papel recortado em camadas, numa caixa iluminada por trás,
com fio de cobre e luz de LED (neon orgânico)."""
import random, math

COR = dict(noite="#0b1f15", musgo="#1f4a33", samambaia="#3d7a4c", creme="#efe4c2",
           cobre="#c47a3e", luz="#e8f060")

def defs(k, sombra=7):
    """papel: borda de corte levemente irregular, fibra do papel, filete de luz na borda
    de cima e sombra projetada na camada de trás. brilho: halo do LED."""
    return f'''<defs>
<filter id="{k}-papel" x="-12%" y="-12%" width="130%" height="135%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/>
 <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
 <feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="2" seed="11" result="f"/>
 <feColorMatrix in="f" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 .62" result="f2"/>
 <feComposite in="f2" in2="d" operator="in" result="fibra0"/>
 <feComponentTransfer in="fibra0" result="fibra"><feFuncA type="linear" slope=".28"/></feComponentTransfer>
 <feMorphology in="d" operator="erode" radius="1.2" result="er"/>
 <feOffset in="er" dx="1.4" dy="1.8" result="erO"/>
 <feComposite in="d" in2="erO" operator="out" result="aro0"/>
 <feFlood flood-color="#fff6c8" flood-opacity=".55"/><feComposite in2="aro0" operator="in" result="aro"/>
 <feGaussianBlur in="d" stdDeviation="{sombra*.55}" result="sb"/>
 <feOffset in="sb" dx="{sombra*.5}" dy="{sombra}" result="so"/>
 <feFlood flood-color="#020a06" flood-opacity=".62"/><feComposite in2="so" operator="in" result="somb"/>
 <feMerge><feMergeNode in="somb"/><feMergeNode in="d"/><feMergeNode in="fibra"/><feMergeNode in="aro"/></feMerge>
</filter>
<filter id="{k}-paisagem" x="-12%" y="-12%" width="130%" height="135%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/>
 <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
 <feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="2" seed="11" result="f"/>
 <feColorMatrix in="f" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 .62" result="f2"/>
 <feComposite in="f2" in2="d" operator="in" result="fibra0"/>
 <feComponentTransfer in="fibra0" result="fibra"><feFuncA type="linear" slope=".28"/></feComponentTransfer>
 <feMorphology in="d" operator="erode" radius="1.2" result="er"/>
 <feOffset in="er" dx="1.4" dy="1.8" result="erO"/>
 <feComposite in="d" in2="erO" operator="out" result="aro0"/>
 <feFlood flood-color="#fff6c8" flood-opacity=".16"/><feComposite in2="aro0" operator="in" result="aro"/>
 <feGaussianBlur in="d" stdDeviation="{sombra*.55}" result="sb"/>
 <feOffset in="sb" dx="{sombra*.5}" dy="{sombra}" result="so"/>
 <feFlood flood-color="#020a06" flood-opacity=".62"/><feComposite in2="so" operator="in" result="somb"/>
 <feMerge><feMergeNode in="somb"/><feMergeNode in="d"/><feMergeNode in="fibra"/><feMergeNode in="aro"/></feMerge>
</filter>
<filter id="{k}-fino" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/>
 <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
 <feGaussianBlur in="d" stdDeviation="2" result="sb"/><feOffset in="sb" dx="2" dy="4" result="so"/>
 <feFlood flood-color="#020a06" flood-opacity=".55"/><feComposite in2="so" operator="in" result="somb"/>
 <feMerge><feMergeNode in="somb"/><feMergeNode in="d"/></feMerge>
</filter>
<filter id="{k}-brilho" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="{k}-brilho2" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="{k}-fundo" x="0" y="0" width="100%" height="100%">
 <feTurbulence type="fractalNoise" baseFrequency=".75 .3" numOctaves="2" seed="5" result="f"/>
 <feColorMatrix in="f" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1 .55" result="f2"/>
 <feComposite in="f2" in2="SourceGraphic" operator="in" result="fb"/>
 <feComponentTransfer in="fb" result="fb2"><feFuncA type="linear" slope=".3"/></feComponentTransfer>
 <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="fb2"/></feMerge>
</filter>
</defs>'''

def camada(k, conteudo, cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<g{c} filter="url(#{k}-papel)">{conteudo}</g>'

def brilho(k, cx, cy, r, cor=COR["luz"], op=.85):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{cor}" opacity="{op*.55}" filter="url(#{k}-brilho)"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r*.45}" fill="{cor}" opacity="{op}" filter="url(#{k}-brilho2)"/>')

def fio(d, w=3.2, cor=COR["cobre"]):
    """Fio de cobre: traço com reflexo claro por cima."""
    return (f'<path d="{d}" fill="none" stroke="#6b3a17" stroke-width="{w+1.6}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="#f2c08a" stroke-width="{w*.3:.1f}" stroke-linecap="round" opacity=".8" transform="translate(-.6 -.8)"/>')

def silhueta_mata(r, x0, x1, base, alt, cor, n=9, seed=0):
    """Linha de copas recortadas: ondas de folhas irregulares."""
    rnd = random.Random(seed); pts = [f"M{x0} {base}"]
    x = x0; pts.append(f"L{x0} {base-alt*rnd.uniform(.5,.9):.0f}")
    while x < x1:
        w = rnd.uniform(40, 95); h = alt*rnd.uniform(.55, 1.05)
        pts.append(f"Q{x+w*.15:.0f} {base-h-rnd.uniform(10,40):.0f} {x+w*.5:.0f} {base-h:.0f}")
        pts.append(f"Q{x+w*.85:.0f} {base-h-rnd.uniform(5,30):.0f} {x+w:.0f} {base-alt*rnd.uniform(.4,.8):.0f}")
        x += w
    pts.append(f"L{x1} {base}Z")
    return f'<path d="{" ".join(pts)}" fill="{cor}"/>'

def samambaia(x, y, tam, ang, cor, seed=0):
    """Fronde de samambaia recortada: haste curva com folíolos alternados que diminuem."""
    rnd = random.Random(seed); s = []
    n = 11; pts = []
    for i in range(n+1):
        t = i/n; a = math.radians(ang) + t*.6
        pts.append((x + math.cos(a)*tam*t, y - math.sin(a)*tam*t))
    d = "M" + " L".join(f"{px:.1f} {py:.1f}" for px, py in pts)
    s.append(f'<path d="{d}" stroke="{cor}" stroke-width="5" fill="none" stroke-linecap="round"/>')
    for i in range(1, n):
        px, py = pts[i]; t = i/n; L = tam*.28*(1-t*.75)
        a = math.radians(ang) + t*.6
        for lado in (1, -1):
            b = a + lado*1.15
            ex, ey = px + math.cos(b)*L, py - math.sin(b)*L
            mx, my = px + math.cos(b+lado*.6)*L*.7, py - math.sin(b+lado*.6)*L*.7
            s.append(f'<path d="M{px:.1f} {py:.1f} Q{mx:.1f} {my:.1f} {ex:.1f} {ey:.1f} Q{px + math.cos(b-lado*.5)*L*.6:.1f} {py - math.sin(b-lado*.5)*L*.6:.1f} {px:.1f} {py:.1f}Z" fill="{cor}"/>')
    return "".join(s)

def fino(k, conteudo, cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<g{c} filter="url(#{k}-fino)">{conteudo}</g>'

def paisagem(k, conteudo, cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<g{c} filter="url(#{k}-paisagem)">{conteudo}</g>'

def arvore(x, base, h, w, cor, seed=0):
    """Árvore emergente da mata atlântica: tronco fino e copa em guarda-chuva, de tufos achatados."""
    rnd = random.Random(seed)
    tw = max(7, w*.035)
    d = (f'M{x-tw:.0f} {base} C{x-tw*.8:.0f} {base-h*.4:.0f} {x-tw*.6:.0f} {base-h*.7:.0f} {x-tw*.4:.0f} {base-h*.78:.0f} '
         f'L{x-w*.2:.0f} {base-h*.9:.0f} L{x-w*.19:.0f} {base-h*.93:.0f} L{x-tw*.1:.0f} {base-h*.83:.0f} L{x+tw*.1:.0f} {base-h*.97:.0f} L{x+tw*.6:.0f} {base-h*.97:.0f} L{x+tw*.5:.0f} {base-h*.84:.0f} '
         f'L{x+w*.2:.0f} {base-h*.93:.0f} L{x+w*.21:.0f} {base-h*.9:.0f} L{x+tw*.5:.0f} {base-h*.76:.0f} C{x+tw*.6:.0f} {base-h*.7:.0f} {x+tw*.8:.0f} {base-h*.4:.0f} {x+tw:.0f} {base}Z')
    out = f'<path d="{d}" fill="{cor}"/>'
    for cx, cy, ww in ((x-w*.22, base-h*.9, w*.42), (x+w*.2, base-h*.9, w*.4), (x, base-h*.98, w*.55)):
        hh = ww*.22; pts = []
        n = 7
        for i in range(n+1):
            t = i/n; px = cx-ww/2+ww*t; py = cy - math.sin(t*math.pi)*hh*rnd.uniform(.8, 1.2)
            pts.append((px, py))
        dd = f"M{cx-ww/2:.0f} {cy+hh*.25:.0f} " + " ".join(f"Q{(pts[i][0]+pts[i+1][0])/2:.0f} {min(pts[i][1],pts[i+1][1])-hh*.35:.0f} {pts[i+1][0]:.0f} {pts[i+1][1]:.0f}" for i in range(n)) + f" L{cx+ww/2:.0f} {cy+hh*.25:.0f} Q{cx:.0f} {cy+hh*.5:.0f} {cx-ww/2:.0f} {cy+hh*.25:.0f}Z"
        out += f'<path d="{dd}" fill="{cor}"/>'
    return out

def palmeira(x, base, h, cor, curva=20, seed=0):
    """Palmito-juçara: estipe fino e reto, folhas pinadas arqueadas."""
    rnd = random.Random(seed)
    tx, ty = x+curva, base-h
    out = f'<path d="M{x-4} {base} Q{x+curva*.4} {base-h*.5} {tx-2} {ty} L{tx+3} {ty} Q{x+curva*.45+5} {base-h*.5} {x+5} {base}Z" fill="{cor}"/>'
    for a in (-170, -140, -110, -70, -40, -10, 200):
        r = math.radians(a); L = h*.32*rnd.uniform(.85, 1.1)
        ex, ey = tx + math.cos(r)*L, ty + math.sin(r)*L*.6 + L*.25
        mx, my = tx + math.cos(r)*L*.5, ty - L*.18
        out += f'<path d="M{tx} {ty} Q{mx:.0f} {my:.0f} {ex:.0f} {ey:.0f}" stroke="{cor}" stroke-width="3" fill="none"/>'
        for j in range(1, 9):
            t = j/9; px = (1-t)**2*tx + 2*(1-t)*t*mx + t*t*ex; py = (1-t)**2*ty + 2*(1-t)*t*my + t*t*ey
            out += f'<path d="M{px:.0f} {py:.0f} l{rnd.uniform(-4,4):.0f} {L*.16:.0f}" stroke="{cor}" stroke-width="3.2" stroke-linecap="round"/>'
    return out
