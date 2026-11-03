# Estúdio cinema: SketchUp -> render fiel (Blender Cycles) -> montagem com marca -> conferência de qualidade.
# CPU funciona (≈4 min por quadro 1080x1920 a 20 amostras em 2 núcleos); em GPU use --gpu no render_blender.py
# numa imagem com driver NVIDIA (CUDA/OptiX) — o modo "animacao" só é viável em GPU.
FROM mirror.gcr.io/library/ubuntu:24.04
ARG BLENDER=4.2.23
ENV DEBIAN_FRONTEND=noninteractive PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 ESTUDIO_DIR=/trabalho
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl xz-utils ffmpeg nodejs npm python3 python3-pip \
      libsndfile1 libx11-6 libxxf86vm1 libxfixes3 libxrender1 libxi6 libxkbcommon0 libsm6 libgl1 libegl1 \
    && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL "https://download.blender.org/release/Blender4.2/blender-${BLENDER}-linux-x64.tar.xz" \
      | tar -xJ -C /opt && ln -s /opt/blender-${BLENDER}-linux-x64/blender /usr/local/bin/blender
WORKDIR /app
COPY package.json requirements.txt ./
RUN npm install --omit=dev && pip install --break-system-packages --no-cache-dir -r requirements.txt
# Voz pt-BR Kokoro-82M (Apache-2.0): modelo ONNX e vozes publicados pelo kokoro-onnx (MIT)
RUN mkdir -p /modelos/kokoro && for f in kokoro-v1.0.onnx voices-v1.0.bin; do \
      curl -fsSL -o /modelos/kokoro/$f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f; done
COPY scripts ./scripts
COPY pipeline.sh ./
RUN useradd --create-home --uid 10001 servico && mkdir -p /trabalho && chown servico /trabalho
USER servico
ENTRYPOINT ["bash", "/app/pipeline.sh"]
