FROM mirror.gcr.io/library/node:26-slim
RUN apt-get update && apt-get install -y --no-install-recommends blender ffmpeg poppler-utils python3 python3-pil fonts-dejavu-core librsvg2-bin ca-certificates openssl zlib1g && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && rm -rf /root/.npm /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY executor.py render_modelo.py skp_para_glb.mjs ./
RUN mkdir /trabalho && chown node:node /trabalho
USER node
ENV PYTHONUNBUFFERED=1 ESTUDIO_DIR=/trabalho
ENTRYPOINT ["python3","/app/executor.py"]
