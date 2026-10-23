FROM mirror.gcr.io/library/python:3.12-slim-trixie AS build
RUN apt-get update && apt-get install --no-install-recommends -y libstdc++6 libgomp1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV PYTHONPATH=/opt/runtime:/app PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    LITELLM_LOCAL_MODEL_COST_MAP=True DO_NOT_TRACK=1 OTEL_SDK_DISABLED=true \
    TIKTOKEN_CACHE_DIR=/opt/tokenizers
COPY servicos/microsoft-ia/ ./
RUN python preparar_graphrag.py
RUN python -m pip install --no-cache-dir --only-binary=:all: --require-hashes --no-deps --target=/opt/runtime -r requirements.lock
COPY specs/023-microsoft-ia/evidencias/licencas-artefatos-linux.json ./auditoria-linux.json
# Falha antes de distribuir se lock, versões, arquivos de licença ou decisão final não corresponderem.
RUN python -S verificar_distribuicao.py auditoria-linux.json requirements.lock
RUN python -S gerar_notice.py auditoria-linux.json requirements.lock NOTICE.txt
RUN python -S -c 'import tiktoken; tiktoken.get_encoding("cl100k_base")'
RUN python -S -m unittest discover -s tests -v

FROM mirror.gcr.io/library/python:3.12-slim-trixie
RUN apt-get update && apt-get install --no-install-recommends -y libstdc++6 libgomp1 && rm -rf /var/lib/apt/lists/*
# pip é ferramenta exclusiva de construção; não integra o serviço em execução.
RUN python -m pip uninstall --yes pip
ARG REVISAO=desconhecida
LABEL org.opencontainers.image.revision=$REVISAO
ENV RELEASE_SHA=$REVISAO PYTHONPATH=/opt/runtime:/app PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 LITELLM_LOCAL_MODEL_COST_MAP=True DO_NOT_TRACK=1 \
    OTEL_SDK_DISABLED=true TIKTOKEN_CACHE_DIR=/opt/tokenizers PORT=8080
WORKDIR /app
# O ambiente isolado mantém todos os LICENSE/NOTICE incluídos nos pacotes, sem remoção de dependências.
COPY --from=build /opt/runtime /opt/runtime
COPY --from=build /opt/tokenizers /opt/tokenizers
COPY --from=build /app/motores.py /app/servidor.py /app/auditoria-linux.json /app/NOTICE.txt /app/NOTICE.manifesto.json /app/
COPY --from=build /app/correcoes /app/correcoes
COPY --from=build /app/avisos-complementares /app/avisos-complementares
RUN useradd --uid 10001 --create-home --shell /usr/sbin/nologin motor
USER 10001
EXPOSE 8080
CMD ["python", "-S", "servidor.py"]
