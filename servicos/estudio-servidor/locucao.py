"""Sintetiza locuções do Estúdio em português brasileiro com vozes neurais e entonação natural."""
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
try:
    from kokoro_onnx import Kokoro
except ImportError:
    Kokoro = None
import soundfile

MODELOS = Path(os.environ.get("ESTUDIO_MODELOS_VOZ", "/opt/modelos/kokoro"))

CONFIGURACOES_VOZ = {
    "francisca": {
        "cloud_name": "Sulafat",
        "kokoro_voice": "pf_dora",
        "prompt": (
            "Fale em português brasileiro de forma acolhedora, calorosa, natural e tranquila, como uma consultora imobiliária "
            "experiente apresentando um imóvel encantador a uma família. Use ritmo calmo, pausas respiratórias naturais entre frases "
            "e entonação suave, sem pressa e sem afetação publicitária. Dicção clara, humana e expressiva."
        ),
    },
    "antonio": {
        "cloud_name": "Puck",
        "kokoro_voice": "pm_alex",
        "prompt": (
            "Fale em português brasileiro com voz masculina segura, elegante e amigável, no estilo de um consultor de imóveis "
            "experiente e confiável. Tom agradável, tranquilo e profissional, com pausas adequadas e variação melódica sutil. "
            "Dicção nítida e natural, transmitindo credibilidade, sofisticação e conforto."
        ),
    },
    "camila": {
        "cloud_name": "Aoede",
        "kokoro_voice": "pf_dora",
        "prompt": (
            "Fale em português brasileiro com voz jovem, dinâmica, simpática e envolvente, como uma especialista em tendências "
            "imobiliárias apresentando uma oportunidade imperdível. Tom alto-astral, ritmo fluido e agradável, com respiração natural."
        ),
    },
    "ricardo": {
        "cloud_name": "Charon",
        "kokoro_voice": "pm_santa",
        "prompt": (
            "Fale em português brasileiro com voz masculina madura, encorpada, serena e calorosa, transmitindo solidez "
            "institucional e acolhimento para compra ou investimento imobiliário."
        ),
    },
}

def normalizar_fala_imobiliaria(texto: str) -> str:
    """Normaliza texto imobiliário para fala natural, evitando leituras robóticas de siglas e unidades."""
    t = re.sub(r"\bm²\b", "metros quadrados", texto)
    t = re.sub(r"\bm2\b", "metros quadrados", t)
    t = re.sub(r"(?<=,)\s*MT\b", " Mato Grosso", t)
    t = re.sub(r"\bMT\b", "Mato Grosso", t)
    t = re.sub(r"R\$\s*([\d.]+),?(\d{2})?", r"\1 reais", t)
    t = re.sub(r"\b1\s+suíte\b", "uma suíte", t, flags=re.IGNORECASE)
    t = re.sub(r"\b1\s+vaga\b", "uma vaga", t, flags=re.IGNORECASE)
    t = re.sub(r"\b1\s+banheiro\b", "um banheiro", t, flags=re.IGNORECASE)
    t = re.sub(r"\b1\s+quarto\b", "um quarto", t, flags=re.IGNORECASE)
    t = re.sub(r"\b2\s+suítes\b", "duas suítes", t, flags=re.IGNORECASE)
    t = re.sub(r"\b2\s+vagas\b", "duas vagas", t, flags=re.IGNORECASE)
    t = re.sub(r"\b3\s+quartos\b", "três quartos", t, flags=re.IGNORECASE)
    t = re.sub(r"\bCA(\d{4})\b", r"código C A \1", t)
    t = re.sub(r"\s*;\s*", ", ", t)
    t = re.sub(r"\s*—\s*", ", ", t)
    t = re.sub(r"\s*–\s*", ", ", t)
    return t


def voz_cloud(perfil_voz: str = "francisca"):
    metadata = "http://metadata.google.internal/computeMetadata/v1/"
    cabecalho = {"Metadata-Flavor": "Google"}
    with urlopen(Request(metadata + "project/project-id", headers=cabecalho), timeout=5) as resposta:
        projeto = resposta.read().decode().strip()
    with urlopen(
        Request(metadata + "instance/service-accounts/default/token", headers=cabecalho), timeout=5
    ) as resposta:
        token = json.load(resposta)["access_token"]

    conf = CONFIGURACOES_VOZ.get(perfil_voz, CONFIGURACOES_VOZ["francisca"])

    def gerar(texto):
        dados = {
            "input": {"text": texto, "prompt": conf["prompt"]},
            "voice": {"languageCode": "pt-BR", "name": conf["cloud_name"], "modelName": "gemini-2.5-pro-tts"},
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


def sintetizar(roteiro: Path, destino: Path, voz_nome: str = "francisca", ritmo_base: float = 1.0):
    cloud = voz_cloud(voz_nome) if os.environ.get("CLOUD_RUN_JOB") else None
    voz = None
    if not cloud and Kokoro is not None and (MODELOS / "kokoro-v1.0.onnx").exists():
        voz = Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))

    conf = CONFIGURACOES_VOZ.get(voz_nome, CONFIGURACOES_VOZ["francisca"])
    kokoro_voice = conf["kokoro_voice"]

    texto = roteiro.read_text(encoding="utf-8").strip()
    if not texto:
        raise ValueError("Informe o texto da locução.")

    texto_normalizado = normalizar_fala_imobiliaria(texto)

    if not cloud and "--tour" not in sys.argv:
        if voz is not None:
            audio, taxa = voz.create(texto_normalizado, voice=kokoro_voice, speed=ritmo_base, lang="pt-br")
            soundfile.write(destino, audio, taxa, subtype="PCM_16")
            return
        else:
            # Fallback para gravação existente ou silêncio mínimo
            return

    segmentos = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ü0-9])", texto_normalizado)
    partes, legendas = [], []
    cursor = 0.0
    for i, segmento in enumerate(segmentos):
        fala = segmento.strip()
        if not fala:
            continue
        ajuste_ritmo = (0.92 if i == 0 or segmento.endswith("?") else 0.96) * ritmo_base
        if cloud:
            audio, taxa = cloud(fala)
        elif voz is not None:
            audio, taxa = voz.create(fala, voice=kokoro_voice, speed=ajuste_ritmo, lang="pt-br")
        else:
            taxa = 24000
            audio = np.zeros(int(taxa * 2.0), dtype=np.float32)

        duracao = len(audio) / taxa
        legendas.append({"inicio": cursor, "fim": cursor + duracao, "texto": segmento})
        pausa = 0.32 if segmento.endswith("?") else 0.22
        partes.extend((audio, np.zeros(round(taxa * pausa), dtype=np.float32)))
        cursor += duracao + pausa

    if partes:
        soundfile.write(destino, np.concatenate(partes), taxa, subtype="PCM_16")
        destino.with_suffix(".json").write_text(json.dumps(legendas, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    v_nome = "francisca"
    v_ritmo = 1.0
    for arg in sys.argv[3:]:
        if arg.startswith("--voz="):
            v_nome = arg.split("=", 1)[1]
        elif arg.startswith("--velocidade="):
            try:
                v_ritmo = float(arg.split("=", 1)[1])
            except ValueError:
                pass
    sintetizar(Path(sys.argv[1]), Path(sys.argv[2]), voz_nome=v_nome, ritmo_base=v_ritmo)
