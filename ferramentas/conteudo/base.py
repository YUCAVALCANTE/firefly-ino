"""Construtores do conteúdo do Firefly.ino. Texto bilíngue = tupla (pt, en)."""

def _b(x):
    if x is None: return None
    if isinstance(x, tuple):
        assert len(x) == 2 and all(isinstance(s, str) and s.strip() for s in x), f"texto bilíngue inválido: {x!r}"
        return {"pt": x[0], "en": x[1]}
    if isinstance(x, list): return [_b(i) for i in x]
    if isinstance(x, dict): return {k: _b(v) if k not in ("fig", "figOk", "peca") else v for k, v in x.items()}
    return x

def ideia(titulo, texto, fig=None, quem="firefly", codigo=None, lista=None):
    return {"tipo": "ideia", "titulo": _b(titulo), "texto": _b(texto), "fig": fig, "quem": quem, "codigo": codigo, "lista": _b(lista)}

def op(t, porque=None, mono=False):
    return {"t": _b(t), "porque": _b(porque), "mono": mono or None}

def escolha(pergunta, opcoes, certa, explica, dicas, fig=None, contexto=None, codigo=None, lista=None):
    return {"tipo": "escolha", "pergunta": _b(pergunta), "contexto": _b(contexto), "opcoes": opcoes, "certa": certa, "explica": _b(explica), "dicas": _b(dicas), "fig": fig, "codigo": codigo, "lista": lista}

def numero(pergunta, resposta, explica, dicas, unidade=None, tolerancia=0, fig=None, contexto=None, erros=None, rotulo=None, errado=None, codigo=None):
    return {"tipo": "numero", "pergunta": _b(pergunta), "contexto": _b(contexto), "resposta": resposta, "tolerancia": tolerancia, "unidade": _b(unidade), "explica": _b(explica), "dicas": _b(dicas), "fig": fig,
            "erros": [{"valor": v, "tol": tl, "porque": _b(p)} for v, tl, p in (erros or [])] or None, "rotulo": _b(rotulo), "errado": _b(errado), "codigo": codigo}

def peca(pergunta, fig, opcoes, explica, dicas, alvo="aceso", faixa=None, contexto=None):
    """opcoes: lista de (peça, porque_opcional, rótulo_opcional)"""
    ops = []
    for o in opcoes:
        p, porque, rot = (o + (None, None))[:3] if isinstance(o, tuple) else (o, None, None)
        ops.append({"peca": p, "porque": _b(porque), "t": _b(rot)})
    return {"tipo": "peca", "pergunta": _b(pergunta), "contexto": _b(contexto), "fig": fig, "opcoes": ops, "alvo": alvo, "faixa": faixa, "explica": _b(explica), "dicas": _b(dicas)}

def lacunas(pergunta, codigo, lac, explica, dicas, fig=None, figOk=None, contexto=None):
    """lac: lista de (opções, índice_certo, errado_opcional)"""
    return {"tipo": "lacunas", "pergunta": _b(pergunta), "contexto": _b(contexto), "codigo": codigo,
            "lacunas": [{"opcoes": o, "certa": c, "errado": _b(e[0]) if e else None} for o, c, *e in lac], "explica": _b(explica), "dicas": _b(dicas), "fig": fig, "figOk": figOk}

def ordenar(pergunta, itens, explica, dicas, fig=None, contexto=None):
    return {"tipo": "ordenar", "pergunta": _b(pergunta), "contexto": _b(contexto), "itens": _b(itens), "explica": _b(explica), "dicas": _b(dicas), "fig": fig}

def rev(pergunta, opcoes, certa, explica, fig=None):
    return {"pergunta": _b(pergunta), "opcoes": [{"t": _b(o)} if isinstance(o, tuple) else o for o in opcoes], "certa": certa, "explica": _b(explica), "fig": fig}

def licao(id, titulo, resumo, passos, transf, termos, regra, revisao):
    return {"id": id, "titulo": _b(titulo), "resumo": _b(resumo), "passos": passos, "transf": transf,
            "termos": [{"t": _b(a), "d": _b(b)} for a, b in termos], "regra": _b(regra), "revisao": revisao}

def mundo(n, nome, resumo, licoes, slug):
    return {"n": n, "nome": _b(nome), "resumo": _b(resumo), "licoes": licoes, "slug": slug}
