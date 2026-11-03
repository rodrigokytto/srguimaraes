"""Fase 0 – Trava de fidelidade. Gera manifesto.json com o que o modelo SketchUp COMPROVA (evidência = material,
tag ou medida do próprio arquivo) e a lista de frases permitidas no roteiro. Tudo que não está aqui não pode ir
para texto, locução ou prompt de IA. Dados de ficha (quartos, m², preço, bairro) entram só pelo cadastro do imóvel."""
import json, re, sys
inv = json.load(open(sys.argv[1]))
mats = [m["nome"] if isinstance(m, dict) else m for m in inv["materiais"]]
tags = inv["tags"]
def tem(rx, lista): return [x for x in lista if re.search(rx, x, re.I)]
evid = {
    "piscina": tem(r"water|agua|água|pool|piscina", mats),
    "vidro": tem(r"glass|vidro", mats),
    "madeira": tem(r"wood|madeira|ripad", mats),
    "pedra": tem(r"stone|pedra|rock", mats),
    "vegetacao": tem(r"veg|shrub|grass|grama", mats + tags),
    "mobilia_recepcao": tem(r"mobilia", tags),
}
elementos = {
    "casa_terrea": {"comprova": "altura máx. da edificação 6,6 m, um pavimento (medido no modelo)", "frase": "Casa térrea"},
    "piscina": {"comprova": evid["piscina"], "frase": "Piscina", "medida": "≈2,7 × 5,7 m (medida aproximada no modelo)"},
    "ripado_madeira": {"comprova": evid["madeira"], "frase": "Ripado de madeira na fachada"},
    "pele_vidro": {"comprova": evid["vidro"], "frase": "Pele de vidro na entrada"},
    "revestimento_pedra": {"comprova": evid["pedra"], "frase": "Revestimento em pedra"},
    "jardim_entrada": {"comprova": evid["vegetacao"], "frase": "Jardim já na entrada"},
    "quintal_gramado": {"comprova": "gramado nos fundos do lote (y 40–53 m)", "frase": "Quintal amplo com gramado"},
    "portas_vidro_fundos": {"comprova": evid["vidro"], "frase": "Portas de vidro para os fundos"},
}
proibidos = ["cozinha", "quarto", "suíte", "suite", "banheiro", "sala de estar", "gourmet", "churrasqueira",
             "fachada noturna", "sobrado", "andar", "m²", "dormitório", "garagem para", "condomínio"]
manifesto = {"projeto": "PERSPECTIVA.skp", "unidades": inv["unidades"], "cenas_originais": len(inv["cenas"]),
             "elementos": elementos, "proibidos_sem_ficha": proibidos,
             "avisos_obrigatorios": ["Imagens ilustrativas do projeto", "Simulação ilustrativa da obra (nas etapas)"],
             "regra": "Interiores não modelados não podem ser mostrados nem citados. Só renders do próprio modelo."}
json.dump(manifesto, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
print({k: len(v) if isinstance(v, list) else v for k, v in evid.items()})
