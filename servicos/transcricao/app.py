"""Transcrição de áudio (mensagens de voz do WhatsApp) com faster-whisper.

API compatível com POST /v1/audio/transcriptions da OpenAI, para o mod-ia (ServicosIA.transcrever).
LGPD: o áudio só existe num arquivo temporário durante a transcrição e é apagado em seguida;
nada do conteúdo vai para log.
"""

import os
import tempfile

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import PlainTextResponse
from faster_whisper import WhisperModel

MODELO = os.environ.get("WHISPER_MODELO", "deepdml/faster-whisper-large-v3-turbo-ct2")
REVISAO = os.environ.get("WHISPER_REVISAO", "4df90f75321148c3a29a9e2351b7ddf8f5b115a8")
DISPOSITIVO = os.environ.get("WHISPER_DISPOSITIVO", "cpu")
TIPO = os.environ.get("WHISPER_TIPO", "int8" if DISPOSITIVO == "cpu" else "float16")
LIMITE_BYTES = int(os.environ.get("WHISPER_LIMITE_MB", "25")) * 1024 * 1024

modelo = WhisperModel(MODELO, device=DISPOSITIVO, compute_type=TIPO, revision=REVISAO)
app = FastAPI(title="Transcrição", docs_url=None, redoc_url=None)


@app.get("/saude")
def saude() -> dict:
    return {"ok": True, "modelo": MODELO}


@app.post("/v1/audio/transcriptions")
async def transcrever(
    file: UploadFile = File(...),
    model: str = Form("whisper"),  # aceito por compatibilidade; o modelo é o do serviço
    language: str | None = Form("pt"),
    response_format: str = Form("json"),
):
    conteudo = await file.read()
    if len(conteudo) == 0:
        raise HTTPException(status_code=400, detail="Áudio vazio.")
    if len(conteudo) > LIMITE_BYTES:
        raise HTTPException(status_code=413, detail="Áudio maior que o limite.")

    with tempfile.NamedTemporaryFile(suffix=os.path.splitext(file.filename or "")[1] or ".ogg") as tmp:
        tmp.write(conteudo)
        tmp.flush()
        segmentos, info = modelo.transcribe(tmp.name, language=language or None, vad_filter=True, beam_size=5)
        texto = "".join(s.text for s in segmentos).strip()

    if response_format == "text":
        return PlainTextResponse(texto)
    if response_format == "verbose_json":
        return {"text": texto, "language": info.language, "duration": round(info.duration, 2)}
    return {"text": texto}
