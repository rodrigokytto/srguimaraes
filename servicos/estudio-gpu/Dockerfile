FROM pytorch/pytorch:2.14.1-cuda13.0-cudnn9-runtime@sha256:3c0b174a1339193a5bcc4b37d737c9f5ca3c4782a2293d3888e4271367eddf44
ARG COMFY_REVISAO=fd7639f477050e5c25b68fc38a9c2a6b6d988211
RUN apt-get update && apt-get upgrade -y && apt-get install -y --no-install-recommends git python3-venv ffmpeg libgl1 libglib2.0-0 ca-certificates fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
RUN mkdir /opt/comfy && cd /opt/comfy && git init && git remote add origin https://github.com/Comfy-Org/ComfyUI.git && git fetch --depth=1 origin "$COMFY_REVISAO" && git checkout FETCH_HEAD && rm -rf .git
RUN python -m pip install --break-system-packages --no-cache-dir --upgrade certifi==2026.10.18 dnspython==2.9.0 filelock==4.2.1 msgpack==1.2.3 pillow==13.0.0 "setuptools>=78.1.1" urllib3==2.8.0 uv==0.13.4
RUN python -m venv --system-site-packages /opt/estudio-python
ENV PATH="/opt/estudio-python/bin:$PATH"
RUN python -m pip install --no-cache-dir -r /opt/comfy/requirements.txt
# Ferramentas de instalação não são necessárias no serviço em execução.
# Remove também cópias antigas de bibliotecas vendorizadas pelo pip.
RUN python -m pip uninstall -y pip && /usr/bin/python3 -m pip uninstall --break-system-packages -y pip
RUN python -c "import torch, PIL, aiohttp; print('Runtime validado:', torch.__version__, PIL.__version__)"
WORKDIR /app
COPY politica.py servidor.py producao.py montagem.py modelos_locais.py modelos.json pesos.yaml /app/
COPY fluxos /app/fluxos
RUN mkdir -p /dados/input /dados/output /dados/historico /modelos /app/licencas && cp /opt/comfy/LICENSE /app/licencas/ComfyUI-GPL-3.0.txt
ENV PORT=8080 ESTUDIO_DADOS=/dados NVIDIA_DRIVER_CAPABILITIES=compute,utility,video
EXPOSE 8080
CMD ["python","/app/servidor.py"]
