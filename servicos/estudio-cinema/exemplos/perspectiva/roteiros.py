"""Roteiros por canal do projeto PERSPECTIVA. Todo texto vem do manifesto do modelo (o que existe no
SketchUp) ou da marca; dados de ficha ainda não confirmados (quartos, área, preço, bairro) ficam de fora."""
import json, os
B = os.environ.get("ESTUDIO_DIR", "/trabalho")
marca = {
    "logo_claro": f"{B}/marca/logo-branco.png",
    "fonte_titulo": f"{B}/fontes/Bricolage-800.ttf",
    "fonte_texto": f"{B}/fontes/PublicSans-400.ttf",
    "fonte_texto_negrito": f"{B}/fontes/PublicSans-800.ttf",
    "cores": {"primaria": "#0080A9", "primariaEscura": "#005F7E", "destaque": "#F2A93B"},
}
final = {"duracao": 2.5, "chamada": "Seu sonho tem endereço.", "acao": "Fale com a Guimarães no WhatsApp",
         "contato": "(65) 99902-5800", "rodape": "guimaraes.kytto.com.br  ·  CRECI J 6949"}
AV = "Imagens ilustrativas do projeto"
OBRA = "Simulação ilustrativa da obra"
push = lambda a=1.0, b=1.10, x=(0, 0), y=(0, 0): {"zoom": [a, b], "x": list(x), "y": list(y)}


def obra(d):
    return [
        {"imagem": "obra_terreno", "duracao": d, "movimento": push(1.14, 1.17, y=(0.06, 0.06)),
         "textos": [{"tipo": "titulo", "texto": "Do projeto à entrega", "sub": OBRA, "de": 0.05, "ate": d * 4 - 0.1}]},
        {"imagem": "obra_alvenaria", "duracao": d, "movimento": push(1.17, 1.20, y=(0.06, 0.06))},
        {"imagem": "obra_revestimento", "duracao": d, "movimento": push(1.20, 1.23, y=(0.06, 0.06))},
        {"imagem": "obra_esquadrias", "duracao": d, "movimento": push(1.23, 1.26, y=(0.06, 0.06))},
    ]


whatsapp = {
    "arquivo": "Guimaraes_PERSPECTIVA_WhatsApp_20s.mp4", "crf": 21, "marca": marca, "final": final, "aviso": AV,
    "trilha": f"{B}/audio/trilha_referencia.wav", "volume_trilha": 0.9,
    "planos": [
        {"imagem": "aerea_lote", "duracao": 2.3, "movimento": push(1.14, 1.22, y=(0.06, 0.07)),
         "textos": [{"tipo": "titulo", "texto": "Casa térrea com piscina", "sub": "Projeto exclusivo · Guimarães Imóveis",
                     "de": 0.0, "ate": 2.2}]},
        *obra(0.8),
        {"imagem": "aerea_lote", "duracao": 1.2, "movimento": push(1.26, 1.30, y=(0.06, 0.06))},
        {"imagem": "fachada_34", "duracao": 2.8, "movimento": push(1.08, 1.08, x=(0.03, -0.03)),
         "textos": [{"tipo": "selo", "texto": "Ripado de madeira na fachada", "de": 0.3},
                    {"tipo": "selo", "texto": "Pele de vidro na entrada", "y": 0.715, "de": 0.8}]},
        {"imagem": "detalhe_entrada", "duracao": 2.4, "movimento": push(1.0, 1.10),
         "textos": [{"tipo": "selo", "texto": "Jardim já na entrada", "de": 0.3}]},
        {"imagem": "piscina", "duracao": 2.8, "movimento": push(1.0, 1.12),
         "textos": [{"tipo": "selo", "texto": "Piscina", "de": 0.3}]},
        {"imagem": "aerea_fundos", "duracao": 2.6, "movimento": push(1.22, 1.12, y=(0.07, 0.07)),
         "textos": [{"tipo": "selo", "texto": "Quintal amplo com gramado", "de": 0.3}]},
    ],
}

reels = json.loads(json.dumps(whatsapp))
reels.update(arquivo="Guimaraes_PERSPECTIVA_Reels_30s.mp4", crf=18, volume_trilha=0.85,
             locucao=f"{B}/audio/locucao_reels.wav")
reels["planos"] = [
    {"imagem": "aerea_lote", "duracao": 2.6, "movimento": push(1.14, 1.24, y=(0.06, 0.07)),
     "textos": [{"tipo": "titulo", "texto": "Casa térrea com piscina", "sub": "Projeto exclusivo · Guimarães Imóveis",
                 "de": 0.0, "ate": 2.5}]},
    *obra(1.1),
    {"imagem": "aerea_lote", "duracao": 1.6, "movimento": push(1.26, 1.32, y=(0.06, 0.06))},
    {"imagem": "fachada_34", "duracao": 3.3, "movimento": push(1.10, 1.10, x=(0.04, -0.04)),
     "textos": [{"tipo": "selo", "texto": "Ripado de madeira na fachada", "de": 0.3},
                {"tipo": "selo", "texto": "Pele de vidro na entrada", "y": 0.715, "de": 0.9}]},
    {"imagem": "detalhe_entrada", "duracao": 3.0, "movimento": push(1.0, 1.10),
     "textos": [{"tipo": "selo", "texto": "Jardim já na entrada", "de": 0.3}]},
    {"imagem": "entrada_vidro", "duracao": 3.0, "movimento": push(1.0, 1.08, x=(0.02, -0.02)),
     "textos": [{"tipo": "cta", "texto": "WhatsApp (65) 99902-5800", "de": 0.4, "y": 0.70}]},
    {"imagem": "fundos", "duracao": 3.0, "movimento": push(1.0, 1.08),
     "textos": [{"tipo": "selo", "texto": "Portas de vidro para os fundos", "de": 0.3}]},
    {"imagem": "piscina", "duracao": 3.2, "movimento": push(1.0, 1.12),
     "textos": [{"tipo": "selo", "texto": "Piscina", "de": 0.3}]},
    {"imagem": "aerea_fundos", "duracao": 3.2, "movimento": push(1.24, 1.12, y=(0.07, 0.07)),
     "textos": [{"tipo": "selo", "texto": "Quintal amplo com gramado", "de": 0.3}]},
]
# Locução (rascunho com voz local; produção usa Google TTS). Começa nos planos certos.
t = [0]
for p in reels["planos"]:
    t.append(t[-1] + p["duracao"])
reels["falas"] = [
    {"texto": "Conheça este projeto exclusivo da Guimarães.", "inicio": 0.2},
    {"texto": "Da fundação ao acabamento, cada etapa planejada.", "inicio": t[1] + 0.1},
    {"texto": "Na fachada, ripado de madeira e pele de vidro.", "inicio": t[6] + 0.2},
    {"texto": "Logo na entrada, um jardim.", "inicio": t[7] + 0.3},
    {"texto": "Nos fundos, portas de vidro, piscina e um quintal amplo.", "inicio": t[9] + 0.2},
    {"texto": "Fale com a Guimarães no WhatsApp.", "inicio": t[11] + 0.6},
]
reels["voz"] = {"motor": "piper", "modelo": f"{B}/voz/pt_BR-faber-medium.onnx", "ritmo": 0.95}

feed = json.loads(json.dumps(whatsapp))
feed.update(arquivo="Guimaraes_PERSPECTIVA_Feed4x5_20s.mp4", altura=1350, crf=19)

reels["atraso_locucao"] = 0  # a locução já vem posicionada no tempo pelas falas
leg = f"{B}/audio/locucao_reels.legendas.json"  # gerado por locucao.py
if os.path.exists(leg):
    reels["legendas"] = json.load(open(leg))

# v2: movimento 2.5D pela profundidade do render, acabamento, cortes na batida e efeitos sonoros
CAMERA = {
    "aerea_lote": {"dolly": [0.0, 0.06]},
    "fachada_34": {"parallax": [0.022, -0.022]},
    "detalhe_entrada": {"dolly": [0.0, 0.08]},
    "entrada_vidro": {"parallax": [-0.02, 0.02]},
    "fundos": {"dolly": [0.0, 0.07]},
    "piscina": {"parallax": [-0.025, 0.025], "zoom": [1.04, 1.08]},
    "aerea_fundos": {"dolly": [0.05, 0.0]},
}
for r in (whatsapp, reels, feed):
    r["arquivo"] = r["arquivo"].replace(".mp4", "_v2.mp4")
    r["sincronizar_batida"] = True
    r["efeitos"] = {"sons": True, "volume_sons": 0.45, "contraste": 0.12, "saturacao": 1.10, "brilho": 0.15,
                    "grao": 2.2, "luz_transicao": True}
    for p in r["planos"]:
        if not p["imagem"].startswith("obra_") and p["imagem"] in CAMERA:
            p["movimento"] = {**p["movimento"], **CAMERA[p["imagem"]]}
reels["voz"] = {"motor": "kokoro", "pasta": os.environ.get("KOKORO_DIR", "/modelos/kokoro"), "voz": "pf_dora", "velocidade": 1.0}

for nome, r in (("whatsapp", whatsapp), ("reels", reels), ("feed", feed)):
    json.dump(r, open(f"{B}/roteiros/{nome}.json", "w"), ensure_ascii=False, indent=1)
print("roteiros ok", [round(sum(p["duracao"] for p in r["planos"]) + 2.5, 1) for r in (whatsapp, reels, feed)])
