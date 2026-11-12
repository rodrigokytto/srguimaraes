"""Sintetiza a locução do tour com o mesmo modelo pt-BR do Estúdio Cinema."""
import json
import os
import re
from pathlib import Path
import sys

import numpy as np
from kokoro_onnx import Kokoro
import soundfile

MODELOS = Path(os.environ.get("ESTUDIO_MODELOS_VOZ", "/opt/modelos/kokoro"))


def sintetizar(roteiro: Path, destino: Path):
    voz = Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))
    texto = roteiro.read_text(encoding="utf-8").strip()
    if "--tour" not in sys.argv:
        audio, taxa = voz.create(texto, voice="pf_dora", speed=1.0, lang="pt-br")
        soundfile.write(destino, audio, taxa, subtype="PCM_16")
        return

    segmentos = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ü0-9])", texto)
    partes, legendas = [], []
    cursor = 0.0
    for i, segmento in enumerate(segmentos):
        fala = re.sub(r"\bm²\b", "metros quadrados", segmento)
        fala = re.sub(r"(?<=,)\s*MT\b", " Mato Grosso", fala)
        fala = re.sub(r"R\$\s*([\d.,]+)", r"\1 reais", fala)
        ritmo = .92 if i == 0 or segmento.endswith("?") else .96
        audio, taxa = voz.create(fala, voice="pf_dora", speed=ritmo, lang="pt-br")
        duracao = len(audio) / taxa
        legendas.append({"inicio": cursor, "fim": cursor + duracao, "texto": segmento})
        pausa = .32 if segmento.endswith("?") else .22
        partes.extend((audio, np.zeros(round(taxa * pausa), dtype=np.float32)))
        cursor += duracao + pausa
    soundfile.write(destino, np.concatenate(partes), taxa, subtype="PCM_16")
    destino.with_suffix(".json").write_text(json.dumps(legendas, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    sintetizar(Path(sys.argv[1]), Path(sys.argv[2]))
