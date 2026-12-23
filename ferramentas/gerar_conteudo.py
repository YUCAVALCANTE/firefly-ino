#!/usr/bin/env python3
"""Gera conteudo/mundos.json e conteudo/licoes/<id>.json a partir de ferramentas/conteudo/ato*.py.
--conferir: só confere (falha se o que está no repositório não bate com o gerado ou se o conteúdo tem erro)."""
import json, re, sys, os, math
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, os.path.join(AQUI, "conteudo"))
import ato1, ato2, ato3, ato4

MAPA = json.load(open(os.path.join(RAIZ, "conteudo", "mapa.json")))
VF = {"vermelho": 2.0, "amarelo": 2.1, "verde": 2.2, "azul": 3.0, "branco": 3.0}

def circuito(fig):
    """O mesmo modelo de js/jogo/sim.js (circuitoLed e simularCircuito)."""
    v = fig.get("v", 1.5 * fig.get("pilhas", 2)) if fig.get("fonte") != "usb" else 5
    aberto, r, led, cargas = False, 0, None, 0
    for p in fig["pecas"]:
        t = p["p"]
        if t == "vaga": aberto = True
        if t == "chave" and p.get("aberta"): aberto = True
        if t == "botao" and not p.get("apertado"): aberto = True
        if t == "resistor": r += p["r"]
        if t in ("pot", "ldr"): r += p.get("r", 5000)
        if t == "led" and not led: led = p
        if t in ("motor", "buzzer"): cargas += 1
    if led:
        vf = VF[led.get("cor", "vermelho")]
        if aberto or led.get("invertido") or v <= vf: return "apagado", 0
        if r <= 0: return "queimado", math.inf
        i = (v - vf) / r * 1000
        if i > 30: return "queimado", i
        if i < 2: return "fraco", i
        return "aceso", i
    return ("apagado", 0) if aberto else ("aceso", 1)

ERROS = []
def erro(onde, msg): ERROS.append(f"{onde}: {msg}")

def bil(onde, x, obrig=True):
    if x is None:
        if obrig: erro(onde, "texto faltando")
        return
    if isinstance(x, list):
        for i, y in enumerate(x): bil(f"{onde}[{i}]", y)
        return
    if not (isinstance(x, dict) and x.get("pt", "").strip() and x.get("en", "").strip()): erro(onde, f"precisa de PT e EN: {x!r}")

def conferir_passo(onde, p):
    t = p["tipo"]
    if t == "ideia":
        bil(onde + ".titulo", p["titulo"]); bil(onde + ".texto", p["texto"]); return
    bil(onde + ".pergunta", p["pergunta"]); bil(onde + ".explica", p["explica"])
    if not p.get("dicas") or len(p["dicas"]) < 2: erro(onde, "pelo menos 2 dicas em degrau")
    bil(onde + ".dicas", p.get("dicas") or [])
    if t == "escolha":
        if not 0 <= p["certa"] < len(p["opcoes"]): erro(onde, "certa fora das opções")
        for i, o in enumerate(p["opcoes"]): bil(f"{onde}.op{i}", o["t"])
        if len({o['t']['pt'] for o in p['opcoes']}) != len(p['opcoes']): erro(onde, "opções repetidas")
    elif t == "numero":
        if not isinstance(p["resposta"], (int, float)): erro(onde, "resposta numérica")
    elif t == "peca":
        if sum(1 for q in p["fig"]["pecas"] if q["p"] == "vaga") != 1: erro(onde, "a figura precisa de exatamente uma vaga")
        certas = 0
        for i, o in enumerate(p["opcoes"]):
            f = json.loads(json.dumps(p["fig"]))
            f["pecas"] = [o["peca"] if q["p"] == "vaga" else q for q in f["pecas"]]
            est, i_ = circuito(f)
            lo, hi = p.get("faixa") or (0, math.inf)
            if est == p.get("alvo", "aceso") and lo <= i_ <= hi: certas += 1
            if o["peca"]["p"] != "resistor": bil(f"{onde}.op{i}.t", o.get("t"))
        if certas != 1: erro(onde, f"o laboratório precisa de exatamente 1 peça certa (tem {certas})")
    elif t == "lacunas":
        n = p["codigo"].count("{{")
        if n != len(p["lacunas"]): erro(onde, "número de lacunas não bate com o código")
        for i, l in enumerate(p["lacunas"]):
            if not 0 <= l["certa"] < len(l["opcoes"]): erro(f"{onde}.lac{i}", "certa fora")
            if len(set(l["opcoes"])) != len(l["opcoes"]): erro(f"{onde}.lac{i}", "opções repetidas")
    elif t == "ordenar":
        if len(p["itens"]) < 3: erro(onde, "ordenar precisa de 3+ itens")
    else:
        erro(onde, f"tipo desconhecido {t}")

# Posição da resposta certa: o autor escreve a certa onde quiser (quase sempre a primeira);
# o gerador gira as opções para que a certa caia em cada posição com a mesma frequência.
# Assim ninguém acerta "chutando a primeira". O tamanho das opções é conferido em conferir_vies().
POS = {"n": 0}
def _girar(opcoes, certa):
    alvo = POS["n"] % len(opcoes); POS["n"] += 1
    d = (alvo - certa) % len(opcoes)
    return opcoes[-d:] + opcoes[:-d] if d else list(opcoes), alvo

def posicionar(L):
    for p in L["passos"] + [L["transf"]] + L["revisao"]:
        if "opcoes" in p and isinstance(p.get("certa"), int):
            p["opcoes"], p["certa"] = _girar(p["opcoes"], p["certa"])
        elif p.get("tipo") == "peca":
            k = next(i for i, o in enumerate(p["opcoes"]) if peca_certa(p, o))
            p["opcoes"], _ = _girar(p["opcoes"], k)
        elif p.get("tipo") == "lacunas":
            for l in p["lacunas"]:
                l["opcoes"], l["certa"] = _girar(l["opcoes"], l["certa"])

def peca_certa(p, o):
    f = json.loads(json.dumps(p["fig"]))
    f["pecas"] = [o["peca"] if q["p"] == "vaga" else q for q in f["pecas"]]
    est, i_ = circuito(f)
    lo, hi = p.get("faixa") or (0, math.inf)
    return est == p.get("alvo", "aceso") and lo <= i_ <= hi

def conferir_vies(licoes):
    """A certa não pode ser previsível: nem sempre na mesma posição, nem quase sempre a mais longa."""
    pos, longa, n = {}, 0, 0
    for L in licoes.values():
        for p in L["passos"] + [L["transf"]] + L["revisao"]:
            if "opcoes" not in p or not isinstance(p.get("certa"), int) or p.get("tipo") == "lacunas": continue
            n += 1; pos[p["certa"]] = pos.get(p["certa"], 0) + 1
            tam = [len(o["t"]["pt"]) for o in p["opcoes"]]
            outras = max(tam[:p["certa"]] + tam[p["certa"] + 1:])
            if tam[p["certa"]] > outras + 3: longa += 1
    if n and max(pos.values()) > n * 0.45: erro("viés", f"a certa cai demais numa posição: {pos}")
    if n and longa > n * 0.4: erro("viés", f"a certa é a opção mais longa em {longa} de {n} perguntas (máximo 40%)")

def limpar(x):
    if isinstance(x, dict): return {k: limpar(v) for k, v in x.items() if v is not None}
    if isinstance(x, list): return [limpar(v) for v in x]
    return x

def main():
    conferir = "--conferir" in sys.argv
    mundos = ato1.MUNDOS + ato2.MUNDOS + ato3.MUNDOS + ato4.MUNDOS
    if [m["n"] for m in mundos] != list(range(1, len(mundos) + 1)): erro("mundos", "precisam estar em ordem a partir do 1")
    if conferir and len(mundos) != 18: erro("mundos", "o jogo tem 18 mundos")
    saida, licoes, ids = [], {}, set()
    for i, m in enumerate(mundos):
        ato = 1 if m["n"] <= 3 else 2 if m["n"] <= 8 else 3 if m["n"] <= 13 else 4
        bil(f"m{m['n']}.nome", m["nome"]); bil(f"m{m['n']}.resumo", m["resumo"])
        if len(m["licoes"]) < 2: erro(f"m{m['n']}", "pelo menos 2 lições")
        ent = {"n": m["n"], "slug": m["slug"], "ato": ato, "nome": m["nome"], "resumo": m["resumo"], "mapa": MAPA["pontos"][i], "licoes": []}
        for L in m["licoes"]:
            onde = L["id"]
            if L["id"] in ids: erro(onde, "id repetido")
            ids.add(L["id"])
            bil(onde + ".titulo", L["titulo"]); bil(onde + ".resumo", L["resumo"]); bil(onde + ".regra", L["regra"])
            exs = [p for p in L["passos"] if p["tipo"] != "ideia"]
            if len([p for p in L["passos"] if p["tipo"] == "ideia"]) < 1: erro(onde, "pelo menos 1 ideia")
            if len(exs) < 3: erro(onde, "pelo menos 3 exercícios")
            for k, p in enumerate(L["passos"]): conferir_passo(f"{onde}.p{k}", p)
            if not L.get("transf"): erro(onde, "falta o caso novo")
            else: conferir_passo(onde + ".transf", L["transf"])
            if len(L["termos"]) < 2: erro(onde, "pelo menos 2 termos")
            for k, x in enumerate(L["termos"]): bil(f"{onde}.termo{k}.t", x["t"]); bil(f"{onde}.termo{k}.d", x["d"])
            if len(L["revisao"]) < 2: erro(onde, "pelo menos 2 perguntas de revisão")
            for k, q in enumerate(L["revisao"]):
                bil(f"{onde}.rev{k}.pergunta", q["pergunta"]); bil(f"{onde}.rev{k}.explica", q["explica"])
                if not 0 <= q["certa"] < len(q["opcoes"]): erro(f"{onde}.rev{k}", "certa fora")
                for j, o in enumerate(q["opcoes"]): bil(f"{onde}.rev{k}.op{j}", o["t"])
            ent["licoes"].append({"id": L["id"], "titulo": L["titulo"], "resumo": L["resumo"]})
            L = json.loads(json.dumps(L)); posicionar(L)
            licoes[L["id"]] = limpar({k: v for k, v in L.items()})
        saida.append(limpar(ent))
    conferir_vies(licoes)
    if ERROS:
        print("\n".join(ERROS)); sys.exit(1)
    arquivos = {os.path.join(RAIZ, "conteudo", "mundos.json"): saida}
    for id_, L in licoes.items(): arquivos[os.path.join(RAIZ, "conteudo", "licoes", f"{id_}.json")] = L
    dif = []
    for cam, dado in arquivos.items():
        txt = json.dumps(dado, ensure_ascii=False, separators=(",", ":")) + "\n"
        if conferir:
            if not os.path.exists(cam) or open(cam, encoding="utf-8").read() != txt: dif.append(cam)
        else:
            os.makedirs(os.path.dirname(cam), exist_ok=True)
            open(cam, "w", encoding="utf-8").write(txt)
    if conferir:
        # o certificado do banco exige todas as lições: o mínimo do esquema tem de bater com o conteúdo
        sql = open(os.path.join(RAIZ, "supabase", "esquema.sql"), encoding="utf-8").read()
        mm = re.search(r"'progresso_ino', 'missoes', 'concluida', (\d+)\)", sql)
        if not mm or int(mm.group(1)) != len(licoes):
            print(f"supabase/esquema.sql: o mínimo do certificado precisa ser {len(licoes)} (nº de lições)"); sys.exit(1)
        sobra = set(os.listdir(os.path.join(RAIZ, "conteudo", "licoes"))) - {f"{i}.json" for i in licoes}
        if dif or sobra:
            print("Conteúdo desatualizado; rode python3 ferramentas/gerar_conteudo.py:", *dif, *sobra, sep="\n  "); sys.exit(1)
    n_ex = sum(len([p for p in L["passos"] if p["tipo"] != "ideia"]) + 1 for L in licoes.values())
    print(f"{len(saida)} mundos, {len(licoes)} lições, {n_ex} exercícios" + (" (conferido)" if conferir else ""))

if __name__ == "__main__":
    main()
