FROM mirror.gcr.io/library/node:26-slim
RUN apt-get update && apt-get install -y --no-install-recommends blender ffmpeg espeak-ng poppler-utils python3 python3-venv python3-pil python3-numpy fonts-dejavu-core librsvg2-bin ca-certificates openssl zlib1g && rm -rf /var/lib/apt/lists/*
ARG BLENDER=4.5.16
ARG BLENDER_SHA256=23432b064977908beb1ab4b7f32f024e7331105c875c187dce002aff84b10c11
RUN apt-get update && apt-get install -y --no-install-recommends curl xz-utils python3-numpy libx11-6 libxxf86vm1 libxfixes3 libxrender1 libxi6 libxkbcommon0 libsm6 libgl1 libegl1 libxext6 libxrandr2 libxcursor1 libxinerama1 libwayland-client0 libwayland-cursor0 libwayland-egl1 libfontconfig1 libfreetype6 libasound2t64 libpulse0 libdbus-1-3 libgomp1 && rm -rf /var/lib/apt/lists/* \
    && curl --fail --location --retry 3 --max-time 300 https://download.blender.org/release/Blender4.5/blender-${BLENDER}-linux-x64.tar.xz -o /tmp/blender.tar.xz \
    && echo "${BLENDER_SHA256}  /tmp/blender.tar.xz" | sha256sum -c - \
    && tar -xJf /tmp/blender.tar.xz -C /opt && printf '#!/bin/sh\nLD_LIBRARY_PATH=/opt/blender-%s-linux-x64/lib exec /opt/blender-%s-linux-x64/blender "$@"\n' "$BLENDER" "$BLENDER" > /usr/local/bin/blender && chmod 755 /usr/local/bin/blender && rm /tmp/blender.tar.xz
COPY requirements-embarcado.txt /tmp/requirements-embarcado.txt
RUN LD_LIBRARY_PATH=/opt/blender-${BLENDER}-linux-x64/lib /opt/blender-${BLENDER}-linux-x64/4.5/python/bin/python3.11 -m ensurepip --upgrade \
    && LD_LIBRARY_PATH=/opt/blender-${BLENDER}-linux-x64/lib /opt/blender-${BLENDER}-linux-x64/4.5/python/bin/python3.11 -m pip install --no-cache-dir --upgrade -r /tmp/requirements-embarcado.txt \
    && rm -rf /opt/blender-${BLENDER}-linux-x64/4.5/python/lib/python3.11/site-packages/pip /opt/blender-${BLENDER}-linux-x64/4.5/python/lib/python3.11/site-packages/pip-*.dist-info /opt/blender-${BLENDER}-linux-x64/4.5/python/lib/python3.11/ensurepip /tmp/requirements-embarcado.txt
RUN if LD_LIBRARY_PATH=/opt/blender-${BLENDER}-linux-x64/lib ldd /opt/blender-${BLENDER}-linux-x64/blender | grep "not found"; then exit 1; fi
# Usa o mesmo motor local de português do Estúdio Cinema.
RUN python3 -m venv /opt/estudio-voz \
    && /opt/estudio-voz/bin/pip install --no-cache-dir kokoro-onnx==0.6.1 soundfile==0.14.0 \
    && mkdir -p /opt/modelos/kokoro \
    && for arquivo in kokoro-v1.0.onnx voices-v1.0.bin; do \
      curl --fail --location --retry 3 --max-time 300 \
        "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/${arquivo}" \
        -o "/opt/modelos/kokoro/${arquivo}" || exit 1; \
    done \
    && cd /opt/modelos/kokoro \
    && printf "%s\n" \
      "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5  kokoro-v1.0.onnx" \
      "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices-v1.0.bin" | sha256sum -c -
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && rm -rf /root/.npm /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY executor.py acabamento_tour.py locucao.py render_modelo.py testar_render.py skp_para_glb.mjs ./
RUN mkdir /trabalho && chown node:node /trabalho
USER node
ENV PYTHONUNBUFFERED=1 ESTUDIO_DIR=/trabalho
ENTRYPOINT ["python3","/app/executor.py"]
