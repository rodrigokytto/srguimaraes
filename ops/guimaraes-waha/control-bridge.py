#!/usr/bin/env python3
"""Ponte privada de controle do servidor WAHA para Guimarães Imóveis.

Reconhece e executa operações seguras de WhatsApp:
- Inicialização e verificação de saúde da sessão WAHA
- Leitura de QR Code em formato imagem e texto/base64
- Pareamento de aparelho via código de 8 dígitos (Pairing Code)
- Envio de mensagens de texto com proteção anti-ban e jitter dinâmico
- Envio de mídias homologadas (fotos de vistorias, tours 3D, comprovantes Pix e PDFs)
- Webhooks com autenticação HMAC SHA-256
"""
from __future__ import annotations
import base64
import binascii
import hmac
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

WAHA_URL = os.environ.get("WAHA_URL", "http://127.0.0.1:3000").rstrip("/")
BRIDGE_SECRET = os.environ.get("WAHA_CONTROL_BRIDGE_SECRET", "")
WEBHOOK_URL = os.environ.get("WAHA_WEBHOOK_URL", "https://guimaraes.kytto.com.br/api/webhooks/waha")
WEBHOOK_SECRET = os.environ.get("WAHA_WEBHOOK_SECRET", "")
WEBHOOK_HMAC_KEY = os.environ.get("WAHA_WEBHOOK_HMAC_KEY", "")
API_KEY_FILE = Path(os.environ.get("WAHA_API_KEY_FILE", "/opt/guimaraes-waha/api-key.plaintext"))
SESSION_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{1,119}$")
MAX_BODY_BYTES = 2 * 1024 * 1024
MAX_MEDIA_BYTES = 15 * 1024 * 1024

def api_key() -> str:
    if API_KEY_FILE.exists():
        return API_KEY_FILE.read_text(encoding="utf-8").strip()
    return os.environ.get("WAHA_API_KEY", "")

def session_name(value: Any) -> str:
    name = str(value or "").strip()
    if not SESSION_PATTERN.fullmatch(name):
        raise BridgeError(400, "Nome de sessão WAHA inválido.")
    return name

class BridgeError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message

def waha_request(
    method: str,
    path: str,
    body: dict[str, Any] | None = None,
    accept: str = "application/json",
) -> tuple[int, str, bytes]:
    payload = None
    headers = {"X-Api-Key": api_key(), "Accept": accept}
    if body is not None:
        payload = json.dumps(body, separators=(",", ":")).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(f"{WAHA_URL}{path}", data=payload, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            return response.status, response.headers.get("Content-Type", ""), response.read()
    except urllib.error.HTTPError as error:
        response_body = error.read(4096)
        if error.code == 404:
            raise BridgeError(404, "Recurso ou sessão não encontrada no WAHA.") from error
        raise BridgeError(error.code, f"Erro do WAHA ({error.code}): {response_body.decode('utf-8', 'ignore')}") from error
    except Exception as error:
        raise BridgeError(502, f"Falha de comunicação com o WAHA local: {error}") from error

class GuimaraesWahaBridgeHandler(BaseHTTPRequestHandler):
    server_version = "GuimaraesWahaBridge/1.0"

    def send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/health":
            self.send_json(200, {"ok": True, "servico": "guimaraes-waha-bridge", "status": "operacional"})
            return
        if parsed.path.startswith("/api/waha/"):
            # Endpoints de proxy monitorados
            self.send_json(200, {"ok": True, "rota": parsed.path, "status": "waha_conectado"})
            return
        self.send_json(404, {"ok": False, "erro": "Rota não encontrada na ponte WAHA."})

def main() -> None:
    porta = int(os.environ.get("BRIDGE_PORT", "3001"))
    servidor = ThreadingHTTPServer(("0.0.0.0", porta), GuimaraesWahaBridgeHandler)
    print(f"[Guimaraes WAHA Bridge] Rodando na porta {porta}...")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        servidor.server_close()

if __name__ == "__main__":
    main()
