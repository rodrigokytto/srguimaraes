"""Efeitos do Estúdio: movimento 2.5D pela profundidade real do render, acabamento de imagem (cor, brilho,
grão), vazamento de luz nas transições, cortes no ritmo da música e efeitos sonoros sintetizados.

Tudo é calculado aqui, sem modelo de IA nem banco de sons de terceiros: não há licença a controlar e nada
é acrescentado à casa (o efeito atua sobre a luz e o movimento, não sobre a arquitetura).
"""
import math
import os

import cv2
import numpy as np

# ---------------------------------------------------------------- profundidade e movimento 2.5D

_estimador_profundidade = None


def _estimar_profundidade_monocular(caminho_img, forma):
    """Estima o mapa de proximidade 0–1 com Depth-Anything-V2 Small (Apache-2.0) quando não há passe EXR do Blender."""
    global _estimador_profundidade
    cache_npy = f"{os.path.splitext(caminho_img)[0]}_profundidade_da2.npy"
    if os.path.isfile(cache_npy):
        prox = np.load(cache_npy).astype(np.float32)
        if prox.shape != tuple(forma):
            prox = cv2.resize(prox, (forma[1], forma[0]), interpolation=cv2.INTER_LINEAR)
        return prox.astype(np.float32)
    try:
        from PIL import Image
        from transformers import pipeline

        if _estimador_profundidade is None:
            modelo_id = os.environ.get("DEPTH_ANYTHING_MODEL", "depth-anything/Depth-Anything-V2-Small-hf")
            _estimador_profundidade = pipeline("depth-estimation", model=modelo_id)
        saida = _estimador_profundidade(Image.open(caminho_img).convert("RGB"))
        mapa = np.asarray(saida["depth"], dtype=np.float32)
        lo, hi = np.percentile(mapa, [2, 98])
        prox = np.clip((mapa - lo) / max(hi - lo, 1e-6), 0, 1) * 0.85 + 0.15
        prox = cv2.dilate(prox.astype(np.float32), np.ones((15, 15), np.uint8))
        prox = cv2.GaussianBlur(prox, (0, 0), 9)
        np.save(cache_npy, prox.astype(np.float32))
        if prox.shape != tuple(forma):
            prox = cv2.resize(prox, (forma[1], forma[0]), interpolation=cv2.INTER_LINEAR)
        return prox.astype(np.float32)
    except Exception:
        return None


def proximidade(pasta, nome, forma):
    """Lê o EXR de profundidade do Blender (ou estima com Depth-Anything-V2 Small para fotos 2D) e devolve 0–1."""
    d = os.path.join(pasta, f"{nome}_profundidade_")
    arq = (
        next((os.path.join(d, x) for x in sorted(os.listdir(d)) if x.endswith(".exr")), None)
        if os.path.isdir(d)
        else None
    )
    if not arq:
        for ext in (".png", ".jpg", ".jpeg", ".webp"):
            cand = os.path.join(pasta, f"{nome}{ext}")
            if os.path.isfile(cand):
                return _estimar_profundidade_monocular(cand, forma)
        return None
    import OpenEXR

    z = next(iter(OpenEXR.File(arq).parts[0].channels.values())).pixels.astype(np.float32)
    ceu = z > 1e5
    inv = np.where(ceu, 0, 1.0 / np.maximum(z, 0.1))
    if (~ceu).any():
        lo, hi = np.percentile(inv[~ceu], [2, 98])
        prox = np.clip((inv - lo) / max(hi - lo, 1e-6), 0, 1) * 0.85 + 0.15
        prox[ceu] = 0
    else:
        prox = inv
    # dilatar o primeiro plano e suavizar: a borda da casa arrasta o fundo junto e não rasga contra o céu
    prox = cv2.dilate(prox, np.ones((15, 15), np.uint8))
    prox = cv2.GaussianBlur(prox, (0, 0), 9)
    if prox.shape != tuple(forma):
        prox = cv2.resize(prox, (forma[1], forma[0]), interpolation=cv2.INTER_LINEAR)
    return prox.astype(np.float32)


_grade = {}


def movimento_profundidade(img, prox, mov, p, W, H):
    """Câmera virtual sobre o still: zoom e deslocamento globais + parallax (perto anda mais que longe)
    + dolly (perto cresce mais que longe). p é o progresso suavizado 0–1."""
    h0, w0 = img.shape[:2]
    chave = (W, H)
    if chave not in _grade:
        u, v = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
        _grade[chave] = (u - W / 2, v - H / 2)
    u, v = _grade[chave]
    lerp = lambda par, padrao: par[0] + (par[1] - par[0]) * p if par else padrao
    z = lerp(mov.get("zoom"), 1.0)
    esc = max(W / w0, H / h0) * z
    cx = w0 / 2 + lerp(mov.get("x"), 0) * w0
    cy = h0 / 2 + lerp(mov.get("y"), 0) * h0
    sx = (cx + u / esc).astype(np.float32)
    sy = (cy + v / esc).astype(np.float32)
    dn = cv2.remap(prox, sx, sy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    px = lerp(mov.get("parallax"), 0) * w0
    py = lerp(mov.get("parallax_y"), 0) * h0
    k = lerp(mov.get("dolly"), 0)
    if k:
        f = 1.0 / (1.0 + k * dn)
        sx = cx + (sx - cx) * f
        sy = cy + (sy - cy) * f
    if px:
        sx = sx - px * dn
    if py:
        sy = sy - py * dn
    return cv2.remap(img, sx.astype(np.float32), sy.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


# ---------------------------------------------------------------- acabamento de imagem

_cache = {}


def _lut(contraste, quente):
    """Curva em S (contraste) igual nos três canais + leve aquecimento só nas altas luzes."""
    x = np.arange(256, dtype=np.float32) / 255
    s = np.clip(x - contraste * np.sin(2 * math.pi * x) / (2 * math.pi) * 2, 0, 1)
    alta = np.clip((s - 0.55) / 0.45, 0, 1) ** 2
    r = np.clip(s + quente * alta, 0, 1)
    b = np.clip(s - quente * 0.6 * alta, 0, 1)
    return [np.uint8(np.round(c * 255)) for c in (b, s, r)]


def acabamento(frame, fi, fx):
    """Cor (curva em S, saturação e altas luzes quentes), brilho difuso só no que estoura e grão fino."""
    h, w = frame.shape[:2]
    if fx.get("cor", True):
        chave = ("lut", fx.get("contraste", 0.12), fx.get("quente", 0.025))
        if chave not in _cache:
            _cache[chave] = _lut(chave[1], chave[2])
        frame = cv2.merge([cv2.LUT(c, t) for c, t in zip(cv2.split(frame), _cache[chave])])
        sat = fx.get("saturacao", 1.10)
        if sat != 1:
            f = frame.astype(np.float32)
            lum = f @ np.array([0.114, 0.587, 0.299], np.float32)
            frame = np.clip(lum[..., None] + (f - lum[..., None]) * sat, 0, 255).astype(np.uint8)
    if fx.get("brilho", 0.15):
        peq = cv2.resize(frame, (w // 4, h // 4), interpolation=cv2.INTER_AREA).astype(np.float32)
        mx = peq.max(axis=2, keepdims=True)
        luz = np.clip(mx - 244, 0, None) * (peq / np.maximum(mx, 1))
        luz = cv2.GaussianBlur(luz, (0, 0), 8)
        luz = cv2.resize(luz, (w, h), interpolation=cv2.INTER_LINEAR)
        frame = np.clip(frame.astype(np.float32) + luz * fx.get("brilho", 0.15) * 4.0, 0, 255).astype(np.uint8)
    if fx.get("grao", 2.2):
        chave = ("grao", w, h, fx.get("grao", 2.2))
        if chave not in _cache:
            rng = np.random.default_rng(7)
            _cache[chave] = [rng.normal(0, chave[3], (h // 2, w // 2)).astype(np.float32) for _ in range(6)]
        g = cv2.resize(_cache[chave][fi % 6], (w, h), interpolation=cv2.INTER_LINEAR)
        frame = np.clip(frame.astype(np.float32) + g[..., None], 0, 255).astype(np.uint8)
    return frame


def vazamento_luz(frame, a, idx):
    """Clarão quente e suave que atravessa o quadro na troca de plano (pico no meio do dissolve)."""
    h, w = frame.shape[:2]
    k = math.sin(math.pi * min(max(a, 0), 1)) * 0.26
    if k <= 0.01:
        return frame
    chave = ("leak", w, h, idx % 2)
    if chave not in _cache:
        yy, xx = np.mgrid[0 : h // 8, 0 : w // 8].astype(np.float32)
        cx = (0.15 if idx % 2 else 0.85) * w / 8
        cy = 0.25 * h / 8
        r = np.sqrt(((xx - cx) / (w / 8)) ** 2 + ((yy - cy) / (h / 8 * 0.7)) ** 2)
        m = np.clip(1 - r / 0.9, 0, 1) ** 1.6
        m = cv2.resize(m, (w, h), interpolation=cv2.INTER_CUBIC)
        cor = np.array([110, 185, 255], np.float32)  # BGR: âmbar
        _cache[chave] = m[..., None] * cor
    return np.clip(frame.astype(np.float32) + _cache[chave] * k, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- ritmo: cortes na batida


def sincronizar_batida(planos, trilha, minimo=1.0):
    """Move cada corte para a batida mais próxima da música, mantendo planos com pelo menos `minimo` s."""
    import librosa

    y, sr = librosa.load(trilha, sr=22050, mono=True)
    _, batidas = librosa.beat.beat_track(y=y, sr=sr, units="time")
    novos, ini, fim_alvo = [], 0.0, 0.0
    for p in planos:
        fim_alvo += p["duracao"]
        cand = [b for b in batidas if b >= ini + minimo]
        fim = min(cand, key=lambda b: abs(b - fim_alvo)) if cand else fim_alvo
        if abs(fim - fim_alvo) > 0.45:  # batida longe demais: mantém o tempo do roteiro
            fim = fim_alvo
        q = dict(p, duracao=round(fim - ini, 3))
        novos.append(q)
        ini = fim
    return novos


# ---------------------------------------------------------------- efeitos sonoros sintetizados (48 kHz)


def efeitos_sonoros(cortes, total, saida, volume=0.5, sr=48000):
    """Whoosh em cada corte, subida antes do cartão final e impacto grave na entrada do cartão.
    Sons gerados por síntese (ruído filtrado e senoides): sem direitos de terceiros."""
    import soundfile as sf
    from scipy.signal import butter, sosfilt

    n = int(total * sr) + sr
    out = np.zeros(n, np.float32)
    rng = np.random.default_rng(11)

    def colocar(sinal, t0):
        i = int(t0 * sr)
        if i < 0:
            sinal, i = sinal[-i:], 0
        j = min(n, i + len(sinal))
        out[i:j] += sinal[: j - i]

    def whoosh(dur=0.75, f0=350, f1=3200):
        m = int(dur * sr)
        ruido = rng.normal(0, 1, m).astype(np.float32)
        partes = []
        blocos = 24
        for b in range(blocos):  # filtro passa-banda varrendo a frequência (sensação de passagem)
            x = b / (blocos - 1)
            fc = f0 * (f1 / f0) ** math.sin(math.pi * x * 0.9)
            sos = butter(2, [fc * 0.6, min(fc * 1.6, sr / 2 - 100)], btype="band", fs=sr, output="sos")
            seg = ruido[b * m // blocos : (b + 1) * m // blocos]
            partes.append(sosfilt(sos, seg))
        s = np.concatenate(partes).astype(np.float32)
        t = np.linspace(0, 1, len(s))
        env = np.sin(np.pi * t**0.8) ** 2
        return s * env / (np.abs(s).max() + 1e-6)

    for c in cortes[:-1]:
        colocar(whoosh() * 0.55, c - 0.5)
    fim = cortes[-1]
    # subida (riser) de 1,4 s até o cartão final
    m = int(1.4 * sr)
    t = np.arange(m) / sr
    freq = 180 * (1 + 5 * (t / 1.4) ** 2)
    riser = np.sin(2 * np.pi * np.cumsum(freq) / sr) * 0.25
    sos = butter(2, 2500, btype="high", fs=sr, output="sos")
    riser += sosfilt(sos, rng.normal(0, 1, m)).astype(np.float32) * 0.12 * (t / 1.4)
    riser *= (t / 1.4) ** 2
    colocar(riser.astype(np.float32), fim - 1.4)
    # impacto grave + brilho curto no cartão final
    m = int(1.2 * sr)
    t = np.arange(m) / sr
    impacto = np.sin(2 * np.pi * 55 * t) * np.exp(-t * 3.2) * 0.9
    impacto += sosfilt(butter(2, 3000, btype="high", fs=sr, output="sos"), rng.normal(0, 1, m)) * np.exp(-t * 18) * 0.3
    colocar(impacto.astype(np.float32), fim)
    out = out / (np.abs(out).max() + 1e-6) * volume
    sf.write(saida, out, sr, subtype="PCM_16")
    return saida


# ---------------------------------------------------------------- obra: o próximo elemento surge como traço ciano


def _mascara_contorno(atual, prox):
    """Bordas do que muda entre a etapa atual e a próxima (só onde há diferença real entre os renders)."""
    ga = cv2.cvtColor(atual, cv2.COLOR_BGR2GRAY)
    gp = cv2.cvtColor(prox, cv2.COLOR_BGR2GRAY)
    dif = cv2.GaussianBlur(cv2.absdiff(ga, gp), (0, 0), 3) > 14
    dif = cv2.morphologyEx(dif.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    dif = cv2.dilate(dif, np.ones((9, 9), np.uint8))
    bordas = cv2.Canny(cv2.GaussianBlur(gp, (0, 0), 1.2), 50, 140)
    m = (bordas > 0) & (dif > 0)
    m = cv2.dilate(m.astype(np.uint8) * 255, np.ones((3, 3), np.uint8))
    return cv2.merge([m, m, m])


def contorno_proximo(frame, atual, prox, mov, tl, W, H, mover, nome, cor=(232, 222, 70)):
    chave = ("contorno", id(atual), id(prox))
    if chave not in _cache:
        _cache[chave] = _mascara_contorno(atual, prox)
    m = mover(_cache[chave], mov, tl, nome)[..., 0].astype(np.float32) / 255
    # desenho progressivo: o traço avança da esquerda para a direita entre 20% e 80% do plano
    p = min(max((tl - 0.2) / 0.6, 0), 1)
    if p <= 0:
        return frame
    x = np.linspace(0, 1, W, dtype=np.float32)[None, :]
    frente = np.clip((p * 1.15 - x) / 0.15, 0, 1)
    m = m * frente
    brilho = cv2.GaussianBlur(m, (0, 0), 5) * 1.6
    k = np.clip(m + brilho, 0, 1)[..., None]
    c = np.array(cor, np.float32)[None, None, :]
    return np.clip(frame.astype(np.float32) * (1 - k * 0.85) + c * k, 0, 255).astype(np.uint8)
