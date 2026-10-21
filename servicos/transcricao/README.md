# Transcrição de áudio

Serviço pequeno sobre o [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (MIT) com o modelo
`whisper-large-v3-turbo` (MIT) convertido para CTranslate2. Responde no formato da OpenAI
(`POST /v1/audio/transcriptions`), então o `mod-ia` fala com ele pelo `ServicosIA.transcrever`.

```bash
docker build -t transcricao servicos/transcricao
docker run -p 8085:8000 -v modelos:/modelos transcricao
curl -F file=@audio.ogg -F language=pt -F response_format=verbose_json http://localhost:8085/v1/audio/transcriptions
```

| Variável | Padrão | Para quê |
|---|---|---|
| `WHISPER_MODELO` | `deepdml/faster-whisper-large-v3-turbo-ct2` | Modelo (Hugging Face ou pasta) |
| `WHISPER_REVISAO` | commit fixado | Revisão exata do modelo |
| `WHISPER_DISPOSITIVO` | `cpu` | `cpu` ou `cuda` |
| `WHISPER_TIPO` | `int8` em CPU | Precisão (`int8`, `float16`) |
| `WHISPER_LIMITE_MB` | `25` | Tamanho máximo do áudio |

O áudio fica só num arquivo temporário durante a transcrição e nada do conteúdo vai para log.
