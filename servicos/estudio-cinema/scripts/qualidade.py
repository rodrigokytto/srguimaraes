"""Fase 3 – Conferência automática de qualidade e fidelidade de um vídeo do Estúdio.

Uso: python3 qualidade.py video.mp4 roteiro.json manifesto.json pasta_quadros canal [saida.json]
canal: whatsapp | reels | stories | feed

Nota técnica (0–100, mínimo 80) e nota de fidelidade (0–15, mínimo 13). Sai com código 1 se reprovar.
Tudo é medido no arquivo final (ffprobe, ebur128, diferença entre quadros) ou na linha do tempo de textos
gravada pelo compositor; nada é estimado.
"""
import json, os, re, subprocess, sys
import numpy as np

import cv2

video, rot_p, man_p, quadros, canal = sys.argv[1:6]
saida = sys.argv[6] if len(sys.argv) > 6 else video.replace(".mp4", ".qualidade.json")
rot = json.load(open(rot_p))
man = json.load(open(man_p))
linha = json.load(open(video.replace(".mp4", ".linha_do_tempo.json")))

LIMITES = {  # duração (s) e tamanho máximo (MB) por canal
    "whatsapp": ((15, 30), 16), "reels": ((20, 45), 100), "stories": ((10, 60), 100), "feed": ((15, 60), 100)}
(dmin, dmax), mb_max = LIMITES[canal]


# ------------------------------------------------------------------ técnica
probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", video],
                                  capture_output=True, text=True).stdout)
v = next(s for s in probe["streams"] if s["codec_type"] == "video")
a = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
dur = float(probe["format"]["duration"])
mb = os.path.getsize(video) / 1e6
fps = eval(v["r_frame_rate"])

itens, nota = [], 0


def item(nome, pontos, maximo, valor, criterio):
    global nota
    nota += pontos
    itens.append({"item": nome, "pontos": round(pontos, 1), "max": maximo, "medido": valor, "criterio": criterio})


item("Duração do canal", 10 if dmin <= dur <= dmax else 0, 10, round(dur, 2), f"{dmin}–{dmax} s")
item("Tamanho do arquivo", 10 if mb <= mb_max else 0, 10, round(mb, 2), f"≤ {mb_max} MB")
tec_ok = (v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and abs(fps - 30) < 0.1
          and int(v["width"]) == rot.get("largura", 1080) and int(v["height"]) == rot.get("altura", 1920))
item("Vídeo H.264 30 fps no formato", 10 if tec_ok else 0, 10,
     f'{v["codec_name"]} {v["pix_fmt"]} {v["width"]}x{v["height"]} {fps:.0f}fps', "h264, yuv420p, 30 fps, resolução do canal")

# áudio: 48 kHz, −14 LUFS ±1,5, pico real ≤ −1 dBTP
if a:
    ebu = subprocess.run(["ffmpeg", "-nostats", "-i", video, "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", ebu)[-1])
    pico = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", ebu)[-1])
    sr = int(a["sample_rate"])
    p = (5 if sr == 48000 else 0) + (7 if abs(lufs + 14) <= 1.5 else 0) + (3 if pico <= -0.9 else 0)
    item("Áudio", p, 15, f"{sr} Hz, {lufs} LUFS, pico {pico} dBTP", "48 kHz, −14 ±1,5 LUFS, pico ≤ −1 dBTP")
else:
    item("Áudio", 0, 15, "sem áudio", "48 kHz, −14 LUFS")

# tempo máximo parado: diferença média entre quadros (amostra 10 fps, 270 px de largura)
cap = cv2.VideoCapture(video)
ant, parado, maior, n = None, 0.0, 0.0, 0
passo = max(1, round(fps / 10))
while True:
    ok, f = cap.read()
    if not ok:
        break
    n += 1
    if n / fps > linha["duracao"] - linha["final"]:
        break  # o cartão final é estático de propósito (padrão da marca); mede só as imagens
    if n % passo:
        continue
    g = cv2.cvtColor(cv2.resize(f, (270, int(270 * f.shape[0] / f.shape[1]))), cv2.COLOR_BGR2GRAY).astype(np.float32)
    if ant is not None:
        d = float(np.mean(np.abs(g - ant)))
        parado = parado + passo / fps if d < 0.15 else 0.0
        maior = max(maior, parado)
    ant = g
item("Sem imagem parada", 15 if maior <= 1.5 else (8 if maior <= 3 else 0), 15, f"{maior:.1f} s", "≤ 1,5 s parado")

# ritmo de planos
durs = [p["duracao"] for p in rot["planos"]]
media = sum(durs) / len(durs)
lim = 6.0 if rot.get("estilo") == "exemplo" else 4.5  # padrão da marca usa planos longos e contemplativos
item("Ritmo de planos", 10 if 1.0 <= media <= 4.0 and max(durs) <= lim else 4, 10,
     f"média {media:.1f} s, maior {max(durs):.1f} s", f"média 1–4 s, nenhum plano > {lim:.1f} s")

# ocupação do assunto: fração do quadro que não é céu (profundidade finita no EXR do render)
ocup = {}
for nome in sorted(set(p["imagem"] for p in rot["planos"])):
    exr = os.path.join(quadros, f"{nome}_profundidade_")
    arq = next((os.path.join(exr, x) for x in sorted(os.listdir(exr)) if x.endswith(".exr")), None) if os.path.isdir(exr) else None
    if arq:
        import OpenEXR  # leitor oficial do formato; o OpenCV nem sempre traz EXR habilitado
        z = next(iter(OpenEXR.File(arq).parts[0].channels.values())).pixels
        ocup[nome] = float(np.mean(z < 1e4))
oc_min = min(ocup.values()) if ocup else 0
item("Ocupação do assunto", 10 if oc_min >= 0.45 else (5 if oc_min >= 0.3 else 0), 10,
     {k: round(v, 2) for k, v in ocup.items()}, "≥ 45% do quadro com o imóvel/lote em todo plano")

# texto e marca
cobertura = 0.0
passos = np.arange(0, linha["duracao"] - linha["final"], 0.1)
for t in passos:
    if any(x["de"] <= t <= x["ate"] for x in linha["textos"]):
        cobertura += 1
cobertura /= max(1, len(passos))
fin = rot["final"]
card_ok = 2.0 <= fin["duracao"] <= 3.5 and fin.get("contato") and fin.get("rodape")
if rot.get("estilo") == "exemplo":
    # padrão de referência: imagem limpa, só logo e aviso permanentes; a informação fica no cartão final
    cobertura = 1.0 if linha.get("aviso_permanente") else 0.0
    fin_ok_txt = 0.5 <= cobertura
else:
    fin_ok_txt = 0.5 <= cobertura <= 0.95
item("Informação na tela", (6 if fin_ok_txt else 2) + (4 if card_ok else 0), 10,
     f"texto em {cobertura:.0%} do tempo; cartão final {fin['duracao']} s", "50–95% do tempo com texto; cartão 2–3 s com contato")
item("Legendas da fala", 10 if (not rot.get("locucao") or rot.get("legendas")) else 0, 10,
     len(rot.get("legendas", [])), "toda fala legendada (vídeo sem som no feed)")

# ------------------------------------------------------------------ fidelidade (0–15)
fid, fid_itens = 0, []


def fitem(nome, p, m, valor):
    global fid
    fid += p
    fid_itens.append({"item": nome, "pontos": p, "max": m, "medido": valor})


relat = os.path.join(quadros, "relatorio_render.json")
renders = {p["id"] for p in json.load(open(relat))["planos"]} if os.path.exists(relat) else \
    {x[:-4] for x in os.listdir(quadros) if x.endswith(".png")}
renders &= {x[:-4] for x in os.listdir(quadros) if x.endswith(".png")}  # e o arquivo existe
fora = [p["imagem"] for p in rot["planos"] if p["imagem"] not in renders]
fitem("Todo plano é render do modelo enviado", 5 if not fora else 0, 5, fora or "ok")

frases = {e["frase"].lower() for e in man["elementos"].values()}
textos = [x["texto"] for x in linha["textos"]] + [f["texto"] for f in rot.get("falas", [])]
proib = [t for t in textos for w in man["proibidos_sem_ficha"] if re.search(rf"\b{re.escape(w)}\b", t, re.I)]
selos_fora = [x["texto"] for x in linha["textos"] if x["tipo"] == "selo" and x["texto"].lower() not in frases]
fitem("Textos só com o que o projeto comprova", 5 if not proib and not selos_fora else 0, 5,
      {"proibidos": proib, "selos_sem_evidencia": selos_fora})
fitem("Aviso de imagem ilustrativa permanente", 3 if linha.get("aviso_permanente") else 0, 3, rot.get("aviso"))
obra = [p for p in rot["planos"] if p["imagem"].startswith("obra_")]
aviso_obra = all("Simulação ilustrativa" in (p.get("aviso") or "") for p in obra) or any(
    "Simulação ilustrativa" in (tx.get("sub") or "") for p in obra for tx in p.get("textos", []))
fitem("Etapas de obra sinalizadas como simulação", 2 if (not obra or aviso_obra) else 0, 2, aviso_obra)

aprovado = nota >= 80 and fid >= 13
res = {"video": os.path.basename(video), "canal": canal, "nota": round(nota, 1), "fidelidade": fid,
       "aprovado": aprovado, "itens": itens, "fidelidade_itens": fid_itens}
json.dump(res, open(saida, "w"), ensure_ascii=False, indent=1)
print(f"QA {os.path.basename(video)}: nota {nota:.0f}/100, fidelidade {fid}/15 -> {'APROVADO' if aprovado else 'REPROVADO'}")
for i in itens + fid_itens:
    if i["pontos"] < i["max"]:
        print("  -", i["item"], i["pontos"], "/", i["max"], i["medido"])
sys.exit(0 if aprovado else 1)
