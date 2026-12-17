# Servidor WAHA Completo — Guimarães Imóveis & Construtora (guimaraes.kytto.com.br)

Infraestrutura oficial e autônoma do servidor WhatsApp HTTP API (WAHA) para a plataforma Guimarães Imóveis, Tangará da Serra/MT, com integração nativa à IA da Kytto.

## Topologia Operacional

```text
WhatsApp (+55 65 99660-4681) ──┐
                                ├── WAHA Container (GCP / On-Premise) :3000 localhost
                                │                 │
                                │   control-bridge Python :3040 (rede privada / Caddy)
                                │                 │ HTTPS + HMAC SHA-512
                                ▼                 ▼
               https://guimaraes.kytto.com.br/api/gestao-portal/atendimento/waha/webhook
```

## Características Técnicas

- **Persistência de Sessão:** Volume persistente (`./sessions`) para manter o pareamento WebJS mesmo após reinicialização do container.
- **Armazenamento de Mídias:** Download automático de áudios, fotos de imóveis e documentos com limite de 15 MB e proteção estrita contra SSRF.
- **Pareamento Flexível:**
  - **QR Code em Tempo Real:** Renderização direta de imagem PNG binária em base64.
  - **Código Numérico de Pareamento (8 dígitos):** Conexão sem câmera, informando o número de telefone com DDD.
- **Proteção Anti-Meta Integrada:** Jitter de digitação humana, delay adaptativo e checagem de horários silenciosos (21h às 08h).
- **Handoff & Staff Takeover:** Pausa automática da IA quando corretores respondem organicamente no WhatsApp pelo celular.
- **Assinatura HMAC SHA-512:** Validação criptográfica do corpo bruto em todas as entregas de webhook.

## Como Executar Localmente ou no Servidor

```bash
cd ops/kytto-waha
cp .env.example .env
docker compose up -d
python3 control-bridge.py
```

Ou a partir da raiz do repositório:
```bash
pnpm waha:subir
```

## Endpoints do Bridge (:3040)

- `GET /health` — Verificação de prontidão
- `GET /v1/sessions/{session}/status` — Status da sessão (WORKING, SCAN_QR_CODE, etc.)
- `GET /v1/sessions/{session}/qr` — Imagem do QR Code em Data URL
- `POST /v1/sessions/{session}/pairing-code` — Solicita código de pareamento numérico
- `POST /v1/sessions/provision` — Configura e inicia a sessão com webhooks e HMAC
- `POST /v1/sessions/{session}/restart` — Reinicia o navegador Chromium da sessão
- `POST /v1/sessions/{session}/send-text` — Despacha mensagem de texto
- `POST /v1/sessions/{session}/send-image` — Despacha foto/imagem com legenda
- `POST /v1/sessions/{session}/media` — Download seguro de arquivo da sessão
