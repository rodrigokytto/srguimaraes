"""Roteiros v3 no padrão do vídeo de referência da Guimarães: câmera frontal ao nível da rua, obra subindo
etapa por etapa com traço ciano, luz dourada, piscina e hora azul com janelas acesas; só o logo branco no
canto, aviso legal discreto, cartão final do modelo da marca e somente música (sem locução nem selos)."""
import json
import os

B = os.environ.get("ESTUDIO_DIR", "/trabalho")
Q = f"{B}/v3"
marca = {
    "logo_claro": f"{B}/marca/logo-branco.png",
    "fonte_titulo": f"{B}/fontes/Bricolage-800.ttf",
    "fonte_texto": f"{B}/fontes/PublicSans-400.ttf",
    "fonte_texto_negrito": f"{B}/fontes/PublicSans-800.ttf",
    "fonte_cartao": f"{B}/fontes/PublicSans-600.ttf",
    "cores": {"primaria": "#0080A9", "primariaEscura": "#005F7E", "destaque": "#F2A83A"},
}
OBRA = "Simulação ilustrativa da obra"
FX = {"cor": True, "contraste": 0.14, "quente": 0.07, "saturacao": 1.12, "brilho": 0.12, "grao": 1.5,
      "luz_transicao": False, "sons": False}


def roteiro(k, final, arquivo, altura=1920, crf=20):
    """k: fator de duração (1.0 = WhatsApp ~24 s)."""
    obra = ["obra_alvenaria", "obra_reboco", "obra_revestimento", "obra_esquadrias"]
    durs = [1.8, 1.5, 1.5, 1.4]
    # câmera frontal contínua: aproxima devagar da casa ao longo de toda a obra (enquadramento do exemplo)
    planos, z = [], 1.28
    passo = 0.18 / len(obra)  # aproximação contínua e perceptível durante a obra
    Y = [0.02, 0.02]
    for nome, d in zip(obra, durs):
        planos.append({"imagem": nome, "duracao": round(d * k, 2), "aviso": OBRA, "contorno": True,
                       "transicao": "dissolve", "movimento": {"zoom": [z, z + passo], "y": Y}})
        z += passo
    planos += [
        {"imagem": "frente", "duracao": round(3.2 * k, 2),
         "movimento": {"zoom": [z, z + 0.08], "y": Y, "dolly": [0, 0.06]}},
        {"imagem": "entrada", "duracao": round(2.2 * k, 2), "movimento": {"zoom": [1.0, 1.05], "dolly": [0, 0.06]}},
        {"imagem": "pele_vidro", "duracao": round(2.0 * k, 2), "movimento": {"zoom": [1.04, 1.06],
                                                                             "parallax": [-0.018, 0.018]}},
        {"imagem": "piscina", "duracao": round(3.6 * k, 2), "movimento": {"zoom": [1.0, 1.06], "dolly": [0, 0.10]}},
        {"imagem": "frente_azul", "duracao": round(2.0 * k, 2), "movimento": {"zoom": [1.30, 1.38], "y": Y,
                                                                             "dolly": [0, 0.04]}},
        {"imagem": "entrada_azul", "duracao": round(1.8 * k, 2), "movimento": {"zoom": [1.0, 1.05],
                                                                              "dolly": [0, 0.05]}},
    ]
    return {
        "estilo": "exemplo", "arquivo": arquivo, "altura": altura, "crf": crf, "marca": marca, "planos": planos,
        "transicao": 0.55, "aviso": "Imagens ilustrativas do projeto", "efeitos": FX, "sincronizar_batida": True,
        "trilha": f"{B}/audio/trilha_referencia.wav", "volume_trilha": 1.0,
        "final": {"duracao": final, "chamada": "Seu sonho tem endereço.",
                  "chamada_linhas": ["Seu sonho", "tem endereço."], "acao": "Fale com a Guimarães no WhatsApp",
                  "contato": "(65) 99902-5800",
                  "rodape": "guimaraes.kytto.com.br  ·  CRECI J 6949  ·  Tangará da Serra - MT"},
    }


SAIDA = os.environ.get("ROTEIROS_SAIDA", f"{B}/roteiros_v3")
os.makedirs(SAIDA, exist_ok=True)
saidas = {
    "whatsapp": roteiro(1.0, 3.0, "Guimaraes_PERSPECTIVA_WhatsApp_v3.mp4"),
    "reels": roteiro(1.35, 3.5, "Guimaraes_PERSPECTIVA_Reels_v3.mp4", crf=19),
    "feed": roteiro(1.0, 3.0, "Guimaraes_PERSPECTIVA_Feed4x5_v3.mp4", altura=1350),
}
for nome, r in saidas.items():
    json.dump(r, open(f"{SAIDA}/{nome}.json", "w"), ensure_ascii=False, indent=1)
print({n: round(sum(p["duracao"] for p in r["planos"]) + r["final"]["duracao"], 1) for n, r in saidas.items()})
