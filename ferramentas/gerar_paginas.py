#!/usr/bin/env python3
"""SEO do Firefly.ino a partir do conteúdo (conteudo/mundos.json + conteudo/licoes/*.json).

Gera:
  - no index.html, entre os marcadores: o JSON-LD do curso (Course, com as 36 lições) e o texto estático
    com os 18 mundos, para buscadores e para quem abre sem JavaScript;
  - aulas/index.html e aulas/<slug-do-mundo>/index.html: uma página de leitura por mundo, com as ideias,
    as palavras novas e a regra de cada lição, e o botão para jogar aquele mundo;
  - docs/sitemap-urls.txt: a lista de endereços para o sitemap do site principal.

Uso: python3 ferramentas/gerar_paginas.py            (escreve)
     python3 ferramentas/gerar_paginas.py --conferir (falha se algo estiver desatualizado)
"""
import html, json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
URL = "https://yucavalcante.com/firefly-ino/"
MUNDOS = json.loads((RAIZ / "conteudo/mundos.json").read_text(encoding="utf-8"))
LIC = {l["id"]: json.loads((RAIZ / f"conteudo/licoes/{l['id']}.json").read_text(encoding="utf-8")) for m in MUNDOS for l in m["licoes"]}
# Nível avançado (O Avesso da Placa): títulos, resumos e minutos da lista leve das tocas
TOCAS = re.findall(r'min: (\d+), etapas: .*?titulo: \["(.*?)","(?:.*?)"\],\s*resumo: \["(.*?)","', (RAIZ / "conteudo/avesso/mapa.js").read_text(encoding="utf-8"), re.S)
AV_MIN = sum(int(m) for m, _, _ in TOCAS)
ATOS = {1: "Ato I · Clareira", 2: "Ato II · Riacho", 3: "Ato III · Mata", 4: "Ato IV · Torre"}
esc = lambda s: html.escape(s or "", quote=True)
pt = lambda o: o["pt"] if isinstance(o, dict) else (o or "")

def rico(t):
    t = esc(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    return re.sub(r"`(.+?)`", r'<code translate="no">\1</code>', t)

def jsonld():
    curso = {
        "@context": "https://schema.org", "@type": "Course",
        "name": "Firefly.ino: eletrônica e Arduino jogando",
        "description": "Curso gratuito e jogável de eletrônica e Arduino, do zero ao projeto final: tensão, corrente, lei de Ohm, LED e resistor, sinais digitais e analógicos, PWM, sensores, motores, telas, comunicação serial, I2C e SPI, registro de dados, robótica, ESP32 e MQTT, interrupções, máquinas de estados, energia e um observatório ambiental.",
        "url": URL, "inLanguage": ["pt-BR", "en"], "isAccessibleForFree": True, "educationalLevel": "Beginner",
        "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"},
        "image": URL + "img/og.png",
        # a carga do curso é a que o certificado atesta (10 h na tabela da Code Fauna); o avançado conta à parte
        "hasCourseInstance": [
            {"@type": "CourseInstance", "name": "Curso com certificado", "courseMode": "online", "courseWorkload": "PT10H"},
            {"@type": "CourseInstance", "name": "Nível avançado, opcional e fora do certificado", "courseMode": "online", "courseWorkload": f"PT{AV_MIN // 60}H{AV_MIN % 60:02d}M"},
        ],
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "BRL", "category": "Free"},
        "teaches": [pt(m["nome"]) for m in MUNDOS],
        "hasPart": [{"@type": "LearningResource", "name": pt(LIC[l["id"]]["titulo"]), "description": pt(LIC[l["id"]]["resumo"]), "url": f"{URL}aulas/{m['slug']}/#licao-{l['id']}"} for m in MUNDOS for l in m["licoes"]],
    }
    return '<script type="application/ld+json">' + json.dumps(curso, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"

def texto():
    itens = "\n".join(f'      <li><a href="aulas/{m["slug"]}/">Mundo {m["n"]:02d} · {esc(pt(m["nome"]))}</a>: {esc(pt(m["resumo"]))}</li>' for m in MUNDOS)
    avancadas = "\n".join(f"      <li><b>{esc(a)}</b>: {esc(b)}</li>" for _, a, b in TOCAS)
    return f"""
    <h1>Firefly.ino: curso de Arduino e eletrônica grátis, jogando</h1>
    <p>Aprenda eletrônica e Arduino do zero acendendo a mata com a Firefly, um vaga-lume: monte circuitos simulados na placa, escolha o resistor certo para o LED não queimar, leia sensores, mova motores, faça placas conversarem e termine com um observatório ambiental. São {len(MUNDOS)} mundos e {len(LIC)} lições curtas, com dicas, revisão espaçada e certificado. Grátis, em português e inglês, sem instalar nada.</p>
    <h2>Os {len(MUNDOS)} mundos</h2>
    <ol>
{itens}
    </ol>
    <h2>Nível avançado: O Avesso da Placa</h2>
    <p>Depois do curso, {len(TOCAS)} missões opcionais de bancada: monte o circuito numa placa de trilhas ou escreva o sketch inteiro em C++, e a simulação mede tensões, correntes e tempos com entradas que você não vê. Tem selo próprio e fica fora do certificado.</p>
    <ul>
{avancadas}
    </ul>
    <p><a href="aulas/">Ler todas as aulas</a> · <a href="ementa/">Ementa</a></p>
"""

def pagina(titulo, desc, canon, corpo, raiz="../../"):
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.goatcounter.com; font-src 'self'; connect-src 'self' https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'">
<title>{esc(titulo)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="theme-color" content="#0b1f15">
<link rel="canonical" href="{canon}">
<link rel="icon" href="{raiz}img/icone.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:title" content="{esc(titulo)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{URL}img/og.png">
<link rel="stylesheet" href="{raiz}css/jogo.css?v=2">
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
<body class="aula-estatica">
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo"><div class="envelope topo-linha">
  <a class="voltar-cf" href="/code-fauna/" aria-label="Voltar para a Code Fauna"><span aria-hidden="true">&lt;</span><span class="vt" aria-hidden="true"> Code Fauna</span></a>
  <a class="marca" href="{raiz}"><img src="{raiz}img/icone.svg" alt="" width="40" height="40"><span>Firefly<b>.ino</b></span></a>
  <nav class="menu" aria-label="Principal"><a href="{raiz}">Jogar</a><a href="{raiz}aulas/">Aulas</a><a href="{raiz}ementa/">Ementa</a></nav>
</div></header>
<main id="conteudo" class="envelope pagina">
{corpo}
</main>
<footer class="rodape-jogo envelope"><p>Firefly.ino faz parte da <a href="/code-fauna/">Code Fauna</a>. Gratuito e open source. <a href="{raiz}ementa/">Ementa</a> · <a href="/code-fauna/privacidade/">Privacidade</a> · <a href="/code-fauna/termos/">Termos</a> · <a href="https://github.com/YUCAVALCANTE/firefly-ino">Código no GitHub</a></p></footer>
</body>
</html>
"""

def pagina_mundo(i, m):
    ant, prox = (MUNDOS[i - 1] if i else None), (MUNDOS[i + 1] if i + 1 < len(MUNDOS) else None)
    blocos = []
    for k, l in enumerate(m["licoes"], 1):
        L = LIC[l["id"]]
        ideias = "".join(f'<h3>{esc(pt(p["titulo"]))}</h3>' + "".join(f"<p>{rico(pt(par))}</p>" for par in p.get("texto", [])) + (f'<pre class="codigo" translate="no"><code>{esc(p["codigo"])}</code></pre>' if p.get("codigo") else "") for p in L["passos"] if p["tipo"] == "ideia")
        termos = "".join(f"<dt>{esc(pt(t['t']))}</dt><dd>{esc(pt(t['d']))}</dd>" for t in L["termos"])
        exercicios = sum(1 for p in L["passos"] if p["tipo"] != "ideia") + 1
        blocos.append(f"""<section class="papel aula-licao" id="licao-{l['id']}" aria-labelledby="t-{l['id']}">
  <p class="etiqueta-kicker">Lição {k} · {exercicios} exercícios no jogo</p>
  <h2 id="t-{l['id']}">{esc(pt(L['titulo']))}</h2>
  <p class="lead">{esc(pt(L['resumo']))}</p>
  {ideias}
  <h3 class="aula-sub">Palavras novas</h3><dl>{termos}</dl>
  <h3 class="aula-sub">Regra para o caderno</h3><p>{rico(pt(L['regra']))}</p>
</section>""")
    nav = '<nav class="aula-nav" aria-label="Outros mundos">' + (f'<a href="../{ant["slug"]}/">← Mundo {ant["n"]:02d} · {esc(pt(ant["nome"]))}</a>' if ant else '<a href="../">Todas as aulas</a>') + (f'<a href="../{prox["slug"]}/">Mundo {prox["n"]:02d} · {esc(pt(prox["nome"]))} →</a>' if prox else '<a href="../">Todas as aulas</a>') + "</nav>"
    corpo = f"""<figure class="palco aula-palco"><img src="../../img/palco-{m['ato']}.webp" alt="" width="1280" height="600"><img class="aula-ff" src="../../img/firefly-voo.svg" alt="" width="560" height="340"></figure>
<p class="etiqueta-kicker">{ATOS[m['ato']]} · Mundo {m['n']:02d} de {len(MUNDOS)}</p>
<h1>Mundo {m['n']:02d} · {esc(pt(m['nome']))}</h1>
<p class="lead">{esc(pt(m['resumo']))}</p>
<p>Aula de leitura do Mundo {m['n']:02d} do Firefly.ino, curso grátis de eletrônica e Arduino. No jogo, cada ideia vira exercício com circuito simulado, dicas e retorno na hora.</p>
<p class="acoes"><a class="btn btn-luz" href="../../#/mundo/{m['n']}">Jogar o Mundo {m['n']:02d}</a> <a class="btn btn-papel" href="../">Todas as aulas</a></p>
{''.join(blocos)}
{nav}"""
    desc = f"Mundo {m['n']:02d} do curso grátis de Arduino e eletrônica Firefly.ino: {pt(m['resumo'])}"
    return pagina(f"{pt(m['nome'])} · Aula {m['n']:02d} de Arduino e eletrônica · Firefly.ino", desc[:300], f"{URL}aulas/{m['slug']}/", corpo)

def indice_aulas():
    itens = "".join(f'<li><a href="{m["slug"]}/"><b>Mundo {m["n"]:02d} · {esc(pt(m["nome"]))}</b></a><br><span>{esc(pt(m["resumo"]))}</span><br><small>{" · ".join(esc(pt(LIC[l["id"]]["titulo"])) for l in m["licoes"])}</small></li>' for m in MUNDOS)
    corpo = f"""<h1>Aulas de Arduino e eletrônica do Firefly.ino</h1>
<p class="lead">Os {len(MUNDOS)} mundos do curso em texto, para ler, consultar ou revisar. Para praticar com circuitos simulados, dicas e certificado, jogue no Firefly.ino.</p>
<p class="acoes"><a class="btn btn-luz" href="../">Jogar o Firefly.ino</a></p>
<ol class="papel aula-indice">{itens}</ol>"""
    return pagina("Aulas de Arduino e eletrônica grátis · Firefly.ino", f"As {len(LIC)} lições do Firefly.ino em texto: eletrônica, Arduino, sensores, motores, comunicação, IoT e projeto final.", f"{URL}aulas/", corpo, raiz="../")

def trocar(t, marca, novo):
    a, b = f"<!-- {marca} -->", f"<!-- /{marca} -->"
    i, j = t.index(a) + len(a), t.index(b)
    return t[:i] + novo + t[j:]

def saidas():
    idx = (RAIZ / "index.html").read_text(encoding="utf-8")
    idx = trocar(idx, "SEO:JSONLD", jsonld())
    idx = trocar(idx, "SEO:TEXTO", texto())
    out = {RAIZ / "index.html": idx, RAIZ / "aulas/index.html": indice_aulas()}
    for i, m in enumerate(MUNDOS):
        out[RAIZ / f"aulas/{m['slug']}/index.html"] = pagina_mundo(i, m)
    out[RAIZ / "docs/sitemap-urls.txt"] = "\n".join([URL, URL + "ementa/", URL + "aulas/"] + [f"{URL}aulas/{m['slug']}/" for m in MUNDOS]) + "\n"
    return out

if __name__ == "__main__":
    conferir = "--conferir" in sys.argv
    ruins = []
    for p, txt in saidas().items():
        if conferir:
            if not p.exists() or p.read_text(encoding="utf-8") != txt: ruins.append(str(p.relative_to(RAIZ)))
        else:
            p.parent.mkdir(parents=True, exist_ok=True); p.write_text(txt, encoding="utf-8")
    if ruins:
        sys.exit("Desatualizado (rode python3 ferramentas/gerar_paginas.py): " + ", ".join(ruins))
    print(f"{'conferido' if conferir else 'gerado'}: index.html + {len(MUNDOS)} aulas + índice + sitemap")
