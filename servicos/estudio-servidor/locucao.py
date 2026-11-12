"""Sintetiza a locução do tour com o mesmo modelo pt-BR do Estúdio Cinema."""
import os
from pathlib import Path
import sys

from kokoro_onnx import Kokoro
import soundfile

MODELOS = Path(os.environ.get("ESTUDIO_MODELOS_VOZ", "/opt/modelos/kokoro"))


def sintetizar(roteiro: Path, destino: Path):
    voz = Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))
    audio, taxa = voz.create(roteiro.read_text(encoding="utf-8"), voice="pf_dora", speed=1.0, lang="pt-br")
    soundfile.write(destino, audio, taxa, subtype="PCM_16")


if __name__ == "__main__":
    sintetizar(Path(sys.argv[1]), Path(sys.argv[2]))
