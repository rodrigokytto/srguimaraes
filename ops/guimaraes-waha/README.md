# Servidor Privado WAHA — Guimarães Imóveis & Resolve Guimarães

Estrutura de container e ponte de controle para operação autônoma do WhatsApp (WAHA) no ecossistema da Guimarães Imóveis em Tangará da Serra.

## Topologia e Segurança

1. **VM Privada Dedicada (`guimaraes-waha`)**:
   - Google Compute Engine (COS - Container Optimized OS) em rede isolada (`guimaraes-waha-rede`).
   - Sem IP público de entrada aberto para a internet; portas acessíveis apenas via proxy interno Cloud Run.
2. **Proxy Reverso HTTPS (`guimaraes-waha-proxy`)**:
   - Container Caddy no Google Cloud Run com terminação TLS gerenciada pelo Google.
   - Comunicação direta com a VM via Serverless VPC Access (`10.250.0.0/28`).
3. **Ponte de Controle Privada (`control-bridge.py`)**:
   - Serviço em Python que expõe operações mínimas (pareamento QR, Pairing Code, status de bateria/sessão, envios).
   - Sanitização de payload e validação HMAC SHA-256 de webhooks.
4. **Proteção Anti-Meta em Operação**:
   - Simulação de digitação humana com jitter dinâmico (`~3.8s`).
   - Variação léxica de mensagens (spin-syntax) para que nenhum envio seja idêntico.
   - Respeito ao horário comercial silencioso (21h às 08h).
   - Failover automático para a Meta Cloud API Oficial em caso de instabilidade.

## Comandos Operacionais

```bash
# Subir container localmente para testes
docker compose up -d

# Checar saúde do WAHA
curl -s http://127.0.0.1:3000/ping

# Iniciar bridge de controle
python3 control-bridge.py
```
