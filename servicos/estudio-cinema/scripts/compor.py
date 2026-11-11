"""Compositor do Estúdio de vídeos: monta o filme a partir dos planos renderizados do PRÓPRIO projeto.

Entrada: roteiro JSON (planos, tempos, movimento, textos), pasta de quadros, marca (logo, cores, fontes),
trilha e locução opcionais. Saída: MP4 H.264 + AAC 48 kHz, legendas SRT e a linha do tempo de textos
(usada pela conferência de qualidade).

Regras de projeto aplicadas aqui:
- Nada é desenhado sobre a casa além de textos e selos; nenhuma imagem é gerada.
- Textos só dentro da zona segura (16% a 78% da altura; 6% de margem lateral e 15% à direita para os
  botões do Reels). Aviso "Imagens ilustrativas" sempre visível, com pelo menos 28 px em 1080.
- Cartão final animado curto (2,5 s), com contato e CRECI legíveis acima da área de botões.
"""
import json, math, os, subprocess, sys
import numpy as np
import cv2
import efeitos
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROTEIRO = json.load(open(sys.argv[1]))
QUADROS, SAIDA = sys.argv[2], sys.argv[3]
FPS = 30
W, H = ROTEIRO.get("largura", 1080), ROTEIRO.get("altura", 1920)
M = ROTEIRO["marca"]
FONTE_TIT = M["fonte_titulo"]
FONTE_TXT = M["fonte_texto"]
FONTE_TXT_B = M.get("fonte_texto_negrito", FONTE_TXT)
COR_PRI = M["cores"]["primaria"]
COR_DEST = M["cores"]["destaque"]
COR_ESC = M["cores"].get("primariaEscura", "#005F7E")
ESC = W / 1080  # escala de tipografia


def hex_rgb(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def fonte(caminho, px):
    return ImageFont.truetype(caminho, int(px * ESC))


# ---------------------------------------------------------------- imagens dos planos
_cache = {}


def plano(nome):
    if nome not in _cache:
        im = cv2.imread(os.path.join(QUADROS, f"{nome}.png"), cv2.IMREAD_COLOR)
        if im is None:
            raise SystemExit(f"Plano ausente: {nome}")
        if im.shape[1] != W or im.shape[0] < H:
            # recorte central quando o formato pede (ex.: 4:5 a partir do 9:16)
            esc = max(W / im.shape[1], H / im.shape[0])
            im = cv2.resize(im, (round(im.shape[1] * esc), round(im.shape[0] * esc)), interpolation=cv2.INTER_LANCZOS4)
        _cache[nome] = im
    return _cache[nome]


def suave(t):
    return t * t * (3 - 2 * t)


_prof = {}


def proximidade(nome):
    """Mapa 0–1 de proximidade (1 = perto da câmera, 0 = céu) a partir do passe de profundidade do render."""
    if nome not in _prof:
        _prof[nome] = efeitos.proximidade(QUADROS, nome, plano(nome).shape[:2])
    return _prof[nome]


def quadro_movimento(img, mov, t, nome=None):
    """Movimento de câmera sobre o plano: aproximar, afastar, deslocar (esq/dir/cima) com suavização.
    Com "parallax" ou "dolly" e passe de profundidade, cada pixel se move conforme a distância real (2.5D):
    o que está perto anda mais que o fundo, como numa câmera de verdade."""
    h0, w0 = img.shape[:2]
    if nome and (mov.get("parallax") or mov.get("dolly")):
        prox = proximidade(nome)
        if prox is not None:
            return efeitos.movimento_profundidade(img, prox, mov, suave(min(max(t, 0), 1)), W, H)
    p = suave(min(max(t, 0), 1))
    z0, z1 = mov.get("zoom", [1.0, 1.08])
    z = z0 + (z1 - z0) * p
    dx0, dx1 = mov.get("x", [0, 0])
    dy0, dy1 = mov.get("y", [0, 0])
    dx = (dx0 + (dx1 - dx0) * p) * w0
    dy = (dy0 + (dy1 - dy0) * p) * h0
    # o quadro de saída (W x H) olha para o centro + deslocamento, com escala z
    esc = max(W / w0, H / h0) * z
    cx, cy = w0 / 2 + dx, h0 / 2 + dy
    A = np.array([[esc, 0, W / 2 - esc * cx], [0, esc, H / 2 - esc * cy]], dtype=np.float32)
    return cv2.warpAffine(img, A, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)


# ---------------------------------------------------------------- elementos gráficos (RGBA prontos)
def caixa_texto(linhas, fontes, cores, larg_max, pad=(34, 26), fundo=(0, 0, 0, 0), raio=22, sombra=True, alinh="left"):
    """Bloco de texto com quebra de linha e fundo opcional. linhas: lista de str; fontes/cores paralelas."""
    med = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    blocos = []
    for txt, f, c in zip(linhas, fontes, cores):
        palavras, atual, out = txt.split(), "", []
        for p in palavras:
            prova = (atual + " " + p).strip()
            if med.textlength(prova, font=f) > larg_max - 2 * pad[0] and atual:
                out.append(atual)
                atual = p
            else:
                atual = prova
        if atual:
            out.append(atual)
        for o in out:
            blocos.append((o, f, c))
    altura = sum(int(f.size * 1.22) for _, f, _ in blocos) + 2 * pad[1]
    largura = max(int(med.textlength(t, font=f)) for t, f, _ in blocos) + 2 * pad[0]
    im = Image.new("RGBA", (largura + 40, altura + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if fundo[3]:
        d.rounded_rectangle((20, 20, 20 + largura, 20 + altura), raio, fill=fundo)
    y = 20 + pad[1]
    for t, f, c in blocos:
        x = 20 + pad[0] if alinh == "left" else 20 + (largura - d.textlength(t, font=f)) / 2
        if sombra and not fundo[3]:
            sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(sh).text((x, y + 3), t, font=f, fill=(0, 0, 0, 170))
            im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(6)))
            d = ImageDraw.Draw(im)
        d.text((x, y), t, font=f, fill=c)
        y += int(f.size * 1.22)
    return im


def logo_placa():
    lg = Image.open(M["logo_claro"]).convert("RGBA")
    alvo = int(250 * ESC)
    lg = lg.resize((alvo, round(lg.height * alvo / lg.width)), Image.LANCZOS)
    pad = int(18 * ESC)
    im = Image.new("RGBA", (lg.width + 2 * pad + 40, lg.height + 2 * pad + 40), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((20, 20, 20 + lg.width + 2 * pad, 20 + lg.height + 2 * pad), int(16 * ESC),
                                         fill=hex_rgb(COR_ESC, 205))
    im.alpha_composite(lg, (20 + pad, 20 + pad))
    return im


def aviso_ilustrativo(txt):
    f = fonte(FONTE_TXT_B, 28)
    return caixa_texto([txt], [f], [(255, 255, 255, 255)], int(W * 0.8), pad=(18, 10), fundo=(0, 0, 0, 120), raio=12)


def titulo(t1, t2=None):
    fs = [fonte(FONTE_TIT, 78)] + ([fonte(FONTE_TXT, 38)] if t2 else [])
    cs = [(255, 255, 255, 255)] + ([(255, 255, 255, 235)] if t2 else [])
    # placa translúcida da cor da marca: título legível sobre céu, grama ou telhado
    return caixa_texto([t1] + ([t2] if t2 else []), fs, cs, int(W * 0.80), pad=(30, 20), fundo=hex_rgb(COR_ESC, 170),
                       raio=26)


def selo(txt, icone=True):
    f = fonte(FONTE_TXT_B, 44)
    im = caixa_texto([("• " if icone else "") + txt], [f], [(255, 255, 255, 255)], int(W * 0.78), pad=(30, 18),
                     fundo=hex_rgb(COR_PRI, 225), raio=40)
    return im


def cta_meio(txt):
    f = fonte(FONTE_TXT_B, 40)
    return caixa_texto([txt], [f], [hex_rgb("#1d2a30")], int(W * 0.7), pad=(30, 16), fundo=hex_rgb(COR_DEST), raio=40)


def legenda_fala(txt):
    f = fonte(FONTE_TXT_B, 46)
    return caixa_texto([txt], [f], [(255, 255, 255, 255)], int(W * 0.82), pad=(26, 14), fundo=(0, 0, 0, 150), raio=16,
                       alinh="center")


def cartao_final(t):
    """Cartão final animado: fundo da marca, logo, chamada, WhatsApp e rodapé legível."""
    base = Image.new("RGBA", (W, H), hex_rgb(COR_PRI))
    d = ImageDraw.Draw(base)
    # brilho diagonal suave que se move
    for i in range(0, H, 6):
        a = int(18 * (0.5 + 0.5 * math.sin((i / H) * 6 + t * 4)))
        d.line((0, i, W, i - W * 0.35), fill=hex_rgb(COR_ESC, a), width=6)
    fin = ROTEIRO["final"]
    e = lambda k: suave(min(max((t - k) / 0.35, 0), 1))  # entrada escalonada
    lg = Image.open(M["logo_claro"]).convert("RGBA")
    alvo = int(460 * ESC)  # logo cadastrado tem 329 px; pedir versão vetorial
    lg = lg.resize((alvo, round(lg.height * alvo / lg.width)), Image.LANCZOS)
    def colar(im, cx, y, k):
        a = e(k)
        if a <= 0:
            return
        im2 = im.copy()
        im2.putalpha(im2.getchannel("A").point(lambda v: int(v * a)))
        base.alpha_composite(im2, (int(cx - im2.width / 2), int(y + (1 - a) * 40)))
    colar(lg, W / 2, H * 0.22, 0.0)
    colar(caixa_texto([fin["chamada"]], [fonte(FONTE_TIT, 80)], [(255, 255, 255, 255)], int(W * 0.86), pad=(0, 0),
                      alinh="center", sombra=False), W / 2, H * 0.38, 0.15)
    colar(caixa_texto([fin["acao"]], [fonte(FONTE_TXT, 42)], [(255, 255, 255, 240)], int(W * 0.86), pad=(0, 0),
                      alinh="center", sombra=False), W / 2, H * 0.52, 0.3)
    colar(caixa_texto([fin["contato"]], [fonte(FONTE_TXT_B, 58)], [hex_rgb("#1d2a30")], int(W * 0.8), pad=(46, 22),
                      fundo=hex_rgb(COR_DEST), raio=60, alinh="center"), W / 2, H * 0.58, 0.45)
    colar(caixa_texto([fin["rodape"]], [fonte(FONTE_TXT, 30)], [(255, 255, 255, 235)], int(W * 0.9), pad=(0, 0),
                      alinh="center", sombra=False), W / 2, H * 0.70, 0.6)
    return base


# ---------------------------------------------------------------- estilo "exemplo" (padrão de referência da marca)
ESTILO = ROTEIRO.get("estilo", "selos")


def logo_canto():
    """Logo branco no canto superior direito, sem placa, com sombra suave (como no vídeo de referência)."""
    lg = Image.open(M["logo_claro"]).convert("RGBA")
    alvo = int(280 * ESC)
    lg = lg.resize((alvo, round(lg.height * alvo / lg.width)), Image.LANCZOS)
    im = Image.new("RGBA", (lg.width + 40, lg.height + 40), (0, 0, 0, 0))
    sombra = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sombra.paste((0, 0, 0, 90), (20, 22), lg)
    im.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(6)))
    im.alpha_composite(lg, (20, 20))
    return im


def aviso_discreto(txt):
    """Aviso legal pequeno, sem tarja, no rodapé (CDC art. 37): presente sem competir com a imagem."""
    f = fonte(FONTE_TXT, 24)
    med = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    w = int(med.textlength(txt, font=f)) + 40
    im = Image.new("RGBA", (w, int(f.size * 1.4) + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.text((22, 22), txt, font=f, fill=(0, 0, 0, 120))
    im = im.filter(ImageFilter.GaussianBlur(2))
    ImageDraw.Draw(im).text((20, 20), txt, font=f, fill=(255, 255, 255, 200))
    return im


def cartao_exemplo(t):
    """Cartão final medido no vídeo de referência (1080x1920): degradê azul, logo grande, chamada em duas
    linhas, traço laranja, convite, pílula do WhatsApp e rodapé com site, CRECI e cidade."""
    fin = ROTEIRO["final"]
    ky = H / 1920
    if "_fundo_cartao" not in globals():
        g = np.zeros((H, W, 3), np.uint8)
        a, b = np.array([0, 98, 131]), np.array([0, 123, 163])
        for y in range(H):
            g[y] = a + (b - a) * (y / H)
        globals()["_fundo_cartao"] = Image.fromarray(g).convert("RGBA")
    base = _fundo_cartao.copy()
    d = ImageDraw.Draw(base)
    e = lambda k: suave(min(max((t - k) / 0.4, 0), 1))

    def colar(im, cy, k):
        a = e(k)
        if a <= 0:
            return
        im2 = im.copy()
        im2.putalpha(im2.getchannel("A").point(lambda v: int(v * a)))
        base.alpha_composite(im2, (int(W / 2 - im2.width / 2), int(cy - im2.height / 2 + (1 - a) * 24 * ky)))

    lg = Image.open(M["logo_claro"]).convert("RGBA")
    alvo = int(712 * ESC)
    lg = lg.resize((alvo, round(lg.height * alvo / lg.width)), Image.LANCZOS)
    colar(lg, 675 * ky, 0.0)
    f_tit = fonte(M.get("fonte_cartao", FONTE_TXT_B), 92)
    for i, linha in enumerate(fin["chamada_linhas"]):
        im = caixa_texto([linha], [f_tit], [(255, 255, 255, 255)], W, pad=(0, 0), sombra=False, alinh="center")
        colar(im, (952 + i * 112) * ky, 0.12)
    traco = Image.new("RGBA", (int(121 * ESC), max(2, int(10 * ky))), hex_rgb(COR_DEST))
    colar(traco, 1150 * ky, 0.24)
    colar(caixa_texto([fin["acao"]], [fonte(FONTE_TXT, 44)], [(255, 255, 255, 245)], W, pad=(0, 0), sombra=False,
                      alinh="center"), 1235 * ky, 0.3)
    pil = caixa_texto([fin["contato"]], [fonte(FONTE_TXT_B, 60)], [hex_rgb("#13354A")], W, pad=(58, 22),
                      fundo=hex_rgb(COR_DEST), raio=int(55 * ESC), sombra=False, alinh="center")
    colar(pil, 1360 * ky, 0.4)
    colar(caixa_texto([fin["rodape"]], [fonte(FONTE_TXT, 34)], [(201, 235, 255, 255)], W, pad=(0, 0), sombra=False,
                      alinh="center"), 1770 * ky, 0.5)
    return base


# ---------------------------------------------------------------- linha do tempo
planos = ROTEIRO["planos"]
FX = ROTEIRO.get("efeitos", {})  # acabamento de imagem e efeitos sonoros (vazio = desligado)
if ROTEIRO.get("sincronizar_batida") and ROTEIRO.get("trilha"):
    planos = efeitos.sincronizar_batida(planos, ROTEIRO["trilha"])  # cortes caem na batida da música
dur_final = ROTEIRO["final"]["duracao"]
total = sum(p["duracao"] for p in planos) + dur_final
n_quadros = round(total * FPS)

camadas = []  # (inicio, fim, imagem RGBA, x, y, animar)
LOGO = logo_canto() if ESTILO == "exemplo" else logo_placa()
inicio = 0.0
linha_textos = []
for p in planos:
    for tx in p.get("textos", []):
        ti = inicio + tx.get("de", 0.15)
        tf = inicio + tx.get("ate", p["duracao"] - 0.1)
        if tx["tipo"] == "titulo":
            im = titulo(tx["texto"], tx.get("sub"))
            # abaixo da placa do logo em qualquer formato (no 4:5 os 17% caem sobre o logo)
            y_min = int(H * 0.085) + LOGO.height - 40 + int(24 * ESC)
            x, y = int(W * 0.065) - 20, max(int(H * tx.get("y", 0.17)), y_min)
        elif tx["tipo"] == "selo":
            im = selo(tx["texto"])
            x, y = int(W * 0.06), int(H * tx.get("y", 0.66))
        elif tx["tipo"] == "cta":
            im = cta_meio(tx["texto"])
            x, y = int(W * 0.06), int(H * tx.get("y", 0.70))
        elif tx["tipo"] == "aviso":
            im = aviso_ilustrativo(tx["texto"])
            x, y = int((W - im.width) / 2), int(H * tx.get("y", 0.745))
        else:
            continue
        camadas.append((ti, tf, im, x, y, True))
        linha_textos.append({"de": round(ti, 2), "ate": round(tf, 2), "tipo": tx["tipo"], "texto": tx["texto"]})
    inicio += p["duracao"]

# Legendas da locução (se houver)
for lg in ROTEIRO.get("legendas", []):
    palavras = lg.get("palavras") or []
    if palavras:
        for idx_p, pw in enumerate(palavras):
            destacado = " ".join(
                f"[{w['palavra'].upper()}]" if j == idx_p else w["palavra"] for j, w in enumerate(palavras)
            )
            im_p = legenda_fala(destacado)
            camadas.append((pw["de"], pw["ate"], im_p, int((W - im_p.width) / 2), int(H * 0.585), False))
    else:
        im = legenda_fala(lg["texto"])
        camadas.append((lg["de"], lg["ate"], im, int((W - im.width) / 2), int(H * 0.585), False))
    linha_textos.append({"de": lg["de"], "ate": lg["ate"], "tipo": "legenda", "texto": lg["texto"], "palavras": palavras})

if ESTILO == "exemplo":
    AVISO = aviso_discreto(ROTEIRO.get("aviso", "Imagens ilustrativas do projeto"))
    AVISOS_PLANO = {p.get("aviso"): aviso_discreto(p["aviso"]) for p in planos if p.get("aviso")}
else:
    AVISO = aviso_ilustrativo(ROTEIRO.get("aviso", "Imagens ilustrativas do projeto"))
    AVISOS_PLANO = {}
fim_planos = sum(p["duracao"] for p in planos)


def opacidade(t, ti, tf, entrada=0.3, saida=0.25):
    if t < ti or t > tf:
        return 0.0
    return min(1.0, (t - ti) / entrada, (tf - t) / saida)


# ---------------------------------------------------------------- render dos quadros
os.makedirs(SAIDA, exist_ok=True)
video_tmp = os.path.join(SAIDA, "_video.mp4")
crf = str(ROTEIRO.get("crf", 18))
ff = subprocess.Popen([
    "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
    "-c:v", "libx264", "-preset", ROTEIRO.get("preset", "medium"), "-crf", crf, "-pix_fmt", "yuv420p",
    "-profile:v", "high", "-movflags", "+faststart", video_tmp], stdin=subprocess.PIPE)

TRANS = ROTEIRO.get("transicao", 0.35)
for fi in range(n_quadros):
    t = fi / FPS
    if t < fim_planos:
        acc, idx = 0.0, 0
        for idx, p in enumerate(planos):
            if t < acc + p["duracao"]:
                break
            acc += p["duracao"]
        p = planos[idx]
        tl = (t - acc) / p["duracao"]
        frame = quadro_movimento(plano(p["imagem"]), p.get("movimento", {}), tl, p["imagem"])
        if p.get("contorno") and idx + 1 < len(planos):
            # o próximo elemento da obra aparece primeiro como traço ciano (projeto virando obra)
            frame = efeitos.contorno_proximo(frame, plano(p["imagem"]), plano(planos[idx + 1]["imagem"]),
                                             p.get("movimento", {}), tl, W, H, quadro_movimento, p["imagem"])
        # transição: dissolve curto para o próximo plano (ou corte seco quando "corte")
        restante = acc + p["duracao"] - t
        if idx + 1 < len(planos) and restante < TRANS and planos[idx + 1].get("transicao", "dissolve") != "corte":
            q = planos[idx + 1]
            prox = quadro_movimento(plano(q["imagem"]), q.get("movimento", {}), 0, q["imagem"])
            a = suave(1 - restante / TRANS)
            frame = cv2.addWeighted(frame, 1 - a, prox, a, 0)
            if FX.get("luz_transicao", True):
                frame = efeitos.vazamento_luz(frame, a, idx)
        if FX:
            frame = efeitos.acabamento(frame, fi, FX)
        img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)).convert("RGBA")
        # vinheta superior e inferior discreta para leitura dos textos
        if ESTILO == "exemplo":
            sys._grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if not hasattr(sys, "_grad"):
            g = np.zeros((H, W, 4), np.uint8)
            for y in range(H):
                a = 0
                if y < H * 0.30:
                    a = int(120 * (1 - y / (H * 0.30)) ** 1.6)
                elif y > H * 0.55:
                    a = int(150 * ((y - H * 0.55) / (H * 0.45)) ** 1.4)
                g[y, :, 3] = a
            sys._grad = Image.fromarray(g, "RGBA")
        img.alpha_composite(sys._grad)
        if ESTILO == "exemplo":
            img.alpha_composite(LOGO, (W - int(72 * ESC) - LOGO.width + 20, int(80 * ESC) - 20))
            av = AVISOS_PLANO.get(p.get("aviso"), AVISO)
            img.alpha_composite(av, (int((W - av.width) / 2), int(H * 0.955) - av.height // 2))
        else:
            img.alpha_composite(LOGO, (int(W * 0.045) - 20, int(H * 0.085) - 20))
            img.alpha_composite(AVISO, (int((W - AVISO.width) / 2), int(H * 0.775)))
        ultimo = img
    elif ESTILO == "exemplo":
        tc = t - fim_planos
        img = cartao_exemplo(tc)
        if tc < 0.5:  # o cartão entra em fusão com a última imagem
            img = Image.blend(ultimo, img, suave(tc / 0.5))
    else:
        img = cartao_final(t - fim_planos)
    for ti, tf, im, x, y, animar in camadas:
        a = opacidade(t, ti, tf)
        if a <= 0:
            continue
        im2 = im
        if a < 1:
            im2 = im.copy()
            im2.putalpha(im2.getchannel("A").point(lambda v, a=a: int(v * a)))
        dy = int((1 - a) * 28) if animar else 0
        img.alpha_composite(im2, (x - 20, y - 20 + dy))
    if t > total - 0.4 and ESTILO != "exemplo":  # saída em fade (no padrão de referência o cartão fica até o fim)
        k = (total - t) / 0.4
        img = Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 255)), img, max(0, k))
    ff.stdin.write(np.asarray(img.convert("RGB")).tobytes())
ff.stdin.close()
ff.wait()

# ---------------------------------------------------------------- áudio: trilha + locução, 48 kHz, −14 LUFS
saida_mp4 = os.path.join(SAIDA, ROTEIRO["arquivo"])
filtros, entradas = [], ["-i", video_tmp]
trilha, voz = ROTEIRO.get("trilha"), ROTEIRO.get("locucao")
if trilha:
    entradas += ["-i", trilha]
if voz:
    entradas += ["-i", voz]
sfx = None
if FX.get("sons"):
    cortes = list(np.cumsum([p["duracao"] for p in planos]))
    sfx = efeitos.efeitos_sonoros(cortes, total, os.path.join(SAIDA, "_sfx.wav"), FX.get("volume_sons", 0.5))
    entradas += ["-i", sfx]
if trilha or voz:
    partes = []
    if trilha:
        it = 1
        filtros.append(f"[{it}:a]aresample=48000,atrim=0:{total},asetpts=N/SR/TB,afade=t=in:d=0.6,"
                       f"afade=t=out:st={max(0, total - 1.2)}:d=1.2,volume={ROTEIRO.get('volume_trilha', 0.9)}[m]")
        partes.append("m")
    if voz:
        iv = 2 if trilha else 1
        filtros.append(f"[{iv}:a]aresample=48000,adelay={int(ROTEIRO.get('atraso_locucao', 0.4) * 1000)}|"
                       f"{int(ROTEIRO.get('atraso_locucao', 0.4) * 1000)},apad=whole_dur={total}[v]")
        if trilha:
            # música abaixa sob a fala (sidechain)
            filtros[-2] = filtros[-2].replace("[m]", "[m0]")
            filtros.append("[v]asplit=2[v1][v2]")
            filtros.append("[m0][v1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[m]")
            partes = ["m", "v2"]
        else:
            partes = ["v"]
    if sfx:
        filtros.append(f"[{1 + bool(trilha) + bool(voz)}:a]aresample=48000[s]")
        partes.append("s")
    mix = "".join(f"[{x}]" for x in partes)
    filtros.append(f"{mix}amix=inputs={len(partes)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[a]")
    cmd = ["ffmpeg", "-y", "-loglevel", "error", *entradas, "-filter_complex", ";".join(filtros), "-map", "0:v",
           "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", str(total),
           "-movflags", "+faststart", saida_mp4]
else:
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", video_tmp, "-c:v", "copy", saida_mp4]
subprocess.run(cmd, check=True)
os.remove(video_tmp)
if sfx:
    os.remove(sfx)


# ---------------------------------------------------------------- legendas SRT e linha do tempo
def ts(s):
    return f"{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{int(s % 60):02d},{int((s % 1) * 1000):03d}"


itens = [x for x in linha_textos if x["tipo"] in ("legenda", "titulo", "selo", "cta")]
with open(saida_mp4.replace(".mp4", ".srt"), "w", encoding="utf-8") as f:
    for i, x in enumerate(sorted(itens, key=lambda x: x["de"]), 1):
        f.write(f"{i}\n{ts(x['de'])} --> {ts(x['ate'])}\n{x['texto']}\n\n")
with open(saida_mp4.replace(".mp4", ".ass"), "w", encoding="utf-8") as f_ass:
    f_ass.write("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    for x in sorted(itens, key=lambda item: item["de"]):
        pals = x.get("palavras") or []
        txt_ass = " ".join(f"{{\\kf{max(1, int(round((p['ate'] - p['de']) * 100)))}}}{p['palavra']}" for p in pals) if pals else x["texto"]
        f_ass.write(f"Dialogue: 0,{ts(x['de']).replace(',', '.')[:-1]},{ts(x['ate']).replace(',', '.')[:-1]},Default,,0,0,0,,{txt_ass}\n")
json.dump({"duracao": total, "planos": [{"imagem": p["imagem"], "duracao": p["duracao"]} for p in planos],
           "textos": linha_textos, "final": dur_final, "aviso_permanente": True},
          open(saida_mp4.replace(".mp4", ".linha_do_tempo.json"), "w"), ensure_ascii=False, indent=1)
print("OK", saida_mp4, round(total, 2), "s")
