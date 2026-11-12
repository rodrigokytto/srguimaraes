"""Composição de fotos e distribuição da locução nos tours do Vídeo IA."""
import wave

from PIL import Image, ImageFilter, ImageOps


def enquadrar_foto(origem, destino, dimensoes, fundo):
    with Image.open(origem) as arquivo:
        foto = ImageOps.exif_transpose(arquivo).convert("RGB")
    w, h = dimensoes
    ambiente = ImageOps.fit(foto, (w, h), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(w * .05))
    ambiente = Image.blend(ambiente, Image.new("RGB", (w, h), fundo), .72)
    primeiro_plano = ImageOps.contain(foto, (round(w * .94), round(h * .84)), Image.Resampling.LANCZOS)
    ambiente.paste(primeiro_plano, ((w - primeiro_plano.width) // 2, (h - primeiro_plano.height) // 2))
    ambiente.save(destino)


def distribuir_falas(origem, destino, falas, duracao):
    """Mantém cada frase intacta e espalha as pausas livres entre as falas."""
    with wave.open(str(origem), "rb") as audio:
        parametros = audio.getparams()
        taxa = audio.getframerate()
        trechos = []
        for fala in falas:
            inicio, fim = (round(fala[campo] * taxa) for campo in ("inicio", "fim"))
            audio.setpos(inicio)
            trechos.append(audio.readframes(fim - inicio))
    quadro = parametros.nchannels * parametros.sampwidth
    tamanhos = [len(trecho) // quadro for trecho in trechos]
    livre = round((duracao - .65) * taxa) - sum(tamanhos)
    if len(trechos) < 2 or livre < 0:
        return origem, falas
    pausa = livre // (len(trechos) - 1)
    cursor = round(.35 * taxa)
    com_pausas = []
    with wave.open(str(destino), "wb") as audio:
        audio.setparams(parametros)
        audio.writeframes(bytes(cursor * quadro))
        for i, (fala, trecho, tamanho) in enumerate(zip(falas, trechos, tamanhos)):
            if i:
                audio.writeframes(bytes(pausa * quadro))
                cursor += pausa
            audio.writeframes(trecho)
            com_pausas.append({**fala, "inicio": cursor / taxa, "fim": (cursor + tamanho) / taxa})
            cursor += tamanho
    return destino, com_pausas
