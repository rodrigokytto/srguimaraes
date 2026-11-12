"""Sintetiza locuções do Estúdio em português brasileiro."""
import base64
import io
import json
import os
import re
from pathlib import Path
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import numpy as np
from kokoro_onnx import Kokoro
import soundfile

MODELOS = Path(os.environ.get("ESTUDIO_MODELOS_VOZ", "/opt/modelos/kokoro"))


PROMPT_VOZ = (
    "Fale em português brasileiro, como uma corretora conversando com uma pessoa durante a visita. "
    "Tom íntimo, tranquilo e acolhedor, com variação de melodia e pausas breves onde fizer sentido. "
    "Use voz cotidiana, sem ritmo de anúncio ou ênfase teatral. Leia apenas o texto exatamente como escrito. "
    "Faça uma pausa curta entre frases."
)


def voz_cloud():
    metadata = "http://metadata.google.internal/computeMetadata/v1/"
    cabecalho = {"Metadata-Flavor": "Google"}
    with urlopen(Request(metadata + "project/project-id", headers=cabecalho), timeout=5) as resposta:
        projeto = resposta.read().decode().strip()
    with urlopen(
        Request(metadata + "instance/service-accounts/default/token", headers=cabecalho), timeout=5
    ) as resposta:
        token = json.load(resposta)["access_token"]

    def gerar(texto):
        dados = {
            "input": {"text": texto, "prompt": PROMPT_VOZ},
            "voice": {"languageCode": "pt-BR", "name": "Sulafat", "modelName": "gemini-2.5-pro-tts"},
            "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000},
        }
        pedido = Request(
            "https://texttospeech.googleapis.com/v1/text:synthesize",
            data=json.dumps(dados).encode(),
            headers={
                "Authorization": f"Bearer {token}",
                "x-goog-user-project": projeto,
                "Content-Type": "application/json",
            },
        )
        for tentativa in range(3):
            try:
                with urlopen(pedido, timeout=45) as resposta:
                    wav = base64.b64decode(json.load(resposta)["audioContent"], validate=True)
                audio, taxa = soundfile.read(io.BytesIO(wav), dtype="float32")
                if taxa != 24000 or audio.ndim != 1 or len(audio) < taxa / 5:
                    raise RuntimeError("O serviço retornou uma locução inválida.")
                return audio, taxa
            except HTTPError as erro:
                if erro.code not in (429, 500, 502, 503, 504) or tentativa == 2:
                    raise RuntimeError(f"Serviço de locução indisponível (HTTP {erro.code}).") from None
            except (TimeoutError, URLError):
                if tentativa == 2:
                    raise RuntimeError("Tempo de conexão com o serviço de locução esgotado.") from None
            time.sleep(2 ** tentativa)

    return gerar

def sintetizar(roteiro: Path, destino: Path):
    cloud = voz_cloud() if os.environ.get("CLOUD_RUN_JOB") else None
    voz = None if cloud else Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))
    texto = roteiro.read_text(encoding="utf-8").strip()
    if not texto:
        raise ValueError("Informe o texto da locução.")
    if not cloud and "--tour" not in sys.argv:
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
        audio, taxa = cloud(fala) if cloud else voz.create(fala, voice="pf_dora", speed=ritmo, lang="pt-br")
        duracao = len(audio) / taxa
        legendas.append({"inicio": cursor, "fim": cursor + duracao, "texto": segmento})
        pausa = .32 if segmento.endswith("?") else .22
        partes.extend((audio, np.zeros(round(taxa * pausa), dtype=np.float32)))
        cursor += duracao + pausa
    soundfile.write(destino, np.concatenate(partes), taxa, subtype="PCM_16")
    destino.with_suffix(".json").write_text(json.dumps(legendas, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    sintetizar(Path(sys.argv[1]), Path(sys.argv[2]))
