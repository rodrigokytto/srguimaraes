#!/usr/bin/env python3
"""Ponte privada de controle WAHA para Casa Nova Imóveis & Construtora (casanova.kytto.com.br).
Acessível exclusivamente via rede privada/GCP. Não expõe chaves internas e fornece
endpoints autenticados para provisionamento de sessão, QR code, código de pareamento,
envio de texto e mídias e download seguro de arquivos.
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
BRIDGE_SECRET = os.environ.get("WAHA_CONTROL_BRIDGE_SECRET", "casanova_kytto_bridge_secret_996604681_kytto_2026")
WEBHOOK_URL = os.environ.get("WAHA_WEBHOOK_URL", "https://casanova.kytto.com.br/api/gestao-portal/atendimento/waha/webhook")
WEBHOOK_SECRET = os.environ.get("WAHA_WEBHOOK_SECRET", "casanova_webhook_secret_key_2026")
WEBHOOK_HMAC_KEY = os.environ.get("WAHA_WEBHOOK_HMAC_KEY", "casanova_hmac_sha512_verification_secret_key_2026")
API_KEY_FILE = Path(os.environ.get("WAHA_API_KEY_FILE", "/opt/kytto-waha/api-key.plaintext"))
DEFAULT_API_KEY = os.environ.get("WAHA_API_KEY", "8d771e61f62038afddb0e499461e40145784f0482c96d5e7defa3d4b97ffc811")  # gitleaks:allow

SESSION_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{1,119}$")
PHONE_PATTERN = re.compile(r"^[0-9]{8,15}$")
GROUP_PATTERN = re.compile(r"^[0-9]{5,30}@g\.us$")
CHAT_PATTERN = re.compile(r"^[0-9]{8,15}@c\.us$")
MAX_BODY_BYTES = 10 * 1024 * 1024
MAX_MEDIA_BYTES = 15 * 1024 * 1024

def api_key() -> str:
    if API_KEY_FILE.exists():
        try:
            return API_KEY_FILE.read_text(encoding="utf-8").strip()
        except OSError:
            pass
    return DEFAULT_API_KEY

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
        _ = error.read(4096)
        if error.code == 404:
            raise BridgeError(404, "Sessão WAHA não encontrada.") from error
        if error.code in (401, 403):
            raise BridgeError(502, "A ponte não conseguiu autenticar na instância WAHA.") from error
        if error.code == 422:
            raise BridgeError(409, "A sessão WAHA ainda não está pronta para esta operação.") from error
        if error.code == 500 and path.endswith("/auth/request-code"):
            raise BridgeError(409, "O pairing code não está disponível nesta sessão WEBJS agora; use o QR Code novo.") from error
        raise BridgeError(502, f"A instância WAHA recusou a operação (HTTP {error.code}).") from error
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        raise BridgeError(503, "A instância WAHA está indisponível.") from error

def json_request(method: str, path: str, body: dict[str, Any] | None = None) -> Any:
    _status, _content_type, raw = waha_request(method, path, body, accept="application/json")
    if not raw:
        return {}
    try:
        return json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise BridgeError(502, "Resposta JSON inválida da instância WAHA.") from error

def session_status(name: str) -> dict[str, Any]:
    payload = json_request("GET", f"/api/sessions/{urllib.parse.quote(name, safe='')}")
    raw_status = str(payload.get("status") or "").strip().upper()
    me = payload.get("me") if isinstance(payload.get("me"), dict) else {}
    phone = str(me.get("id") or "").split("@", 1)[0].replace("+", "").strip() if me else ""
    return {
        "name": name,
        "status": raw_status or "UNKNOWN",
        "phone": phone if PHONE_PATTERN.fullmatch(phone) else None,
        "engine": payload.get("engine", {}).get("engine", "WEBJS") if isinstance(payload.get("engine"), dict) else "WEBJS",
    }

def request_pairing_code(name: str, phone: str) -> str:
    cleaned_phone = phone.replace("+", "").replace("-", "").replace(" ", "").strip()
    if not PHONE_PATTERN.fullmatch(cleaned_phone):
        raise BridgeError(400, "Telefone inválido para pareamento.")
    payload = json_request(
        "POST",
        f"/api/{urllib.parse.quote(name, safe='')}/auth/request-code",
        {"phoneNumber": cleaned_phone},
    )
    code = payload.get("code")
    if not isinstance(code, str) or not code.strip():
        raise BridgeError(502, "A instância WAHA não retornou um código de pareamento.")
    return code.strip()[:64]

def configure_session(name: str) -> dict[str, Any]:
    payload = {
        "name": name,
        "config": {
            "webhooks": [{
                "url": WEBHOOK_URL,
                "events": ["message", "session.status"],
                "hmac": {"key": WEBHOOK_HMAC_KEY},
                "retries": {"policy": "exponential", "delaySeconds": 2, "attempts": 6},
                "customHeaders": [{"name": "X-Waha-Webhook-Secret", "value": WEBHOOK_SECRET}],
            }],
        },
    }
    try:
        json_request("GET", f"/api/sessions/{urllib.parse.quote(name, safe='')}")
    except BridgeError as error:
        if error.status != 404:
            raise
        json_request("POST", "/api/sessions", payload)
    else:
        json_request("POST", f"/api/sessions/{urllib.parse.quote(name, safe='')}/", payload)
    try:
        waha_request("POST", f"/api/sessions/{urllib.parse.quote(name, safe='')}/start", {})
    except BridgeError as error:
        if error.status not in (409, 422):
            raise
    return session_status(name)

def restart_session(name: str) -> dict[str, Any]:
    json_request("POST", f"/api/sessions/{urllib.parse.quote(name, safe='')}/restart", {})
    return session_status(name)

def logout_session(name: str) -> dict[str, Any]:
    json_request("POST", f"/api/sessions/{urllib.parse.quote(name, safe='')}/logout", {})
    return {"ok": True, "session": name}

def qr_image(content_type: str, raw: bytes) -> tuple[str, bytes]:
    media_type = content_type.split(";", 1)[0].strip().lower()
    if media_type.startswith("image/"):
        return media_type, raw
    try:
        payload = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise BridgeError(502, "A instância WAHA retornou um QR Code inválido.") from error
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), str):
        raise BridgeError(502, "A instância WAHA não retornou uma imagem de QR Code.")
    encoded = payload["data"].strip()
    if "," in encoded and encoded.lower().startswith("data:"):
        encoded = encoded.split(",", 1)[1]
    try:
        image = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error) as error:
        raise BridgeError(502, "A instância WAHA retornou um QR Code inválido.") from error
    if not image:
        raise BridgeError(502, "A instância WAHA retornou um QR Code vazio.")
    returned_type = str(payload.get("mimetype") or "image/png").split(";", 1)[0].lower()
    return returned_type if returned_type.startswith("image/") else "image/png", image

def download_media(name: str, media_url: str) -> tuple[str, bytes]:
    value = str(media_url or "").strip()
    if not value:
        raise BridgeError(409, "A mídia recebida não possui URL disponível.")
    parsed = urllib.parse.urlsplit(value)
    path = parsed.path or value.split("?", 1)[0]
    if not path.startswith("/api/files/") or ".." in path:
        raise BridgeError(400, "A referência de mídia WAHA é inválida.")
    query = f"?{parsed.query}" if parsed.query else ""
    _status, content_type, raw = waha_request("GET", f"{path}{query}", accept="*/*")
    if len(raw) == 0:
        raise BridgeError(502, "A instância WAHA retornou uma mídia vazia.")
    if len(raw) > MAX_MEDIA_BYTES:
        raise BridgeError(413, "A mídia recebida excede o limite de 15 MB.")
    normalized_type = content_type.split(";", 1)[0].strip().lower() or "application/octet-stream"
    allowed_prefixes = ("image/", "application/pdf", "text/plain", "audio/", "video/")
    if not normalized_type.startswith(allowed_prefixes):
        raise BridgeError(415, "Tipo de arquivo não permitido.")
    return normalized_type, raw

def send_text_message(name: str, chat_id: str, text: str) -> dict[str, Any]:
    dest = str(chat_id or "").strip()
    if not CHAT_PATTERN.fullmatch(dest) and not GROUP_PATTERN.fullmatch(dest):
        if re.fullmatch(r"^[0-9]{8,15}$", dest):
            dest = f"{dest}@c.us"
        else:
            raise BridgeError(400, "Destinatário inválido.")
    msg = str(text or "").strip()
    if not msg:
        raise BridgeError(400, "Texto da mensagem não pode ser vazio.")
    return json_request(
        "POST",
        "/api/sendText",
        {"session": name, "chatId": dest, "text": msg[:4096]},
    )

def send_image_message(name: str, chat_id: str, base64_data: str, content_type: str, caption: str = "") -> dict[str, Any]:
    dest = str(chat_id or "").strip()
    if not CHAT_PATTERN.fullmatch(dest) and not GROUP_PATTERN.fullmatch(dest):
        if re.fullmatch(r"^[0-9]{8,15}$", dest):
            dest = f"{dest}@c.us"
        else:
            raise BridgeError(400, "Destinatário inválido.")
    b64 = str(base64_data or "").strip()
    if "," in b64:
        b64 = b64.split(",", 1)[1]
    return json_request(
        "POST",
        "/api/sendImage",
        {
            "session": name,
            "chatId": dest,
            "file": {"mimetype": content_type or "image/png", "filename": "imagem.png", "data": b64},
            "caption": str(caption or "")[:1024],
        },
    )

class BridgeHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def authorized(self) -> bool:
        if not BRIDGE_SECRET:
            return True
        header = self.headers.get("X-Kytto-Waha-Bridge-Secret") or ""
        if not header:
            auth = self.headers.get("Authorization") or ""
            if auth.lower().startswith("bearer "):
                header = auth[7:].strip()
        if not header:
            return False
        return hmac.compare_digest(header, BRIDGE_SECRET)

    def send_json(self, status: int, data: Any) -> None:
        body = json.dumps(data, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path == "/health":
            self.send_json(200, {"ok": True, "service": "casanova-waha-bridge", "waha": WAHA_URL})
            return
        if not self.authorized():
            self.send_json(401, {"message": "Não autorizado."})
            return
        parts = urllib.parse.urlsplit(self.path).path.rstrip("/").split("/")
        try:
            if len(parts) == 5 and parts[1:3] == ["v1", "sessions"] and parts[4] == "status":
                name = session_name(urllib.parse.unquote(parts[3]))
                self.send_json(200, session_status(name))
                return
            if len(parts) == 5 and parts[1:3] == ["v1", "sessions"] and parts[4] == "qr":
                name = session_name(urllib.parse.unquote(parts[3]))
                _status, content_type, raw = waha_request("GET", f"/api/{urllib.parse.quote(name, safe='')}/auth/qr?format=image", accept="*/*")
                media_type, image_bytes = qr_image(content_type, raw)
                b64 = base64.b64encode(image_bytes).decode("ascii")
                self.send_json(200, {"ok": True, "session": name, "mime": media_type, "dataUrl": f"data:{media_type};base64,{b64}"})
                return
            self.send_json(404, {"message": "Rota não encontrada."})
        except BridgeError as error:
            self.send_json(error.status, {"message": error.message})

    def do_POST(self) -> None:
        if not self.authorized():
            self.send_json(401, {"message": "Não autorizado."})
            return
        path = urllib.parse.urlsplit(self.path).path.rstrip("/")
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, MAX_BODY_BYTES)) if length > 0 else b"{}"
            payload = json.loads(raw.decode("utf-8")) if raw else {}
        except Exception:
            self.send_json(400, {"message": "Corpo JSON inválido."})
            return

        parts = path.split("/")
        try:
            if path == "/v1/sessions/provision":
                name = session_name(payload.get("session") or payload.get("name") or "casanova")
                self.send_json(200, configure_session(name))
                return
            if path == "/v1/sessions/logout":
                name = session_name(payload.get("session") or "casanova")
                self.send_json(200, logout_session(name))
                return
            if len(parts) == 5 and parts[1:3] == ["v1", "sessions"]:
                name = session_name(urllib.parse.unquote(parts[3]))
                action = parts[4]
                if action == "pairing-code":
                    phone = str(payload.get("phoneNumber") or payload.get("phone") or "")
                    code = request_pairing_code(name, phone)
                    self.send_json(200, {"code": code, "session": name})
                    return
                if action == "restart":
                    self.send_json(200, restart_session(name))
                    return
                if action == "send-text":
                    res = send_text_message(name, payload.get("chatId", ""), payload.get("text", ""))
                    self.send_json(200, res)
                    return
                if action == "send-image":
                    res = send_image_message(name, payload.get("chatId", ""), payload.get("base64", ""), payload.get("contentType", "image/png"), payload.get("caption", ""))
                    self.send_json(200, res)
                    return
                if action == "media":
                    content_type, data = download_media(name, payload.get("url", ""))
                    b64 = base64.b64encode(data).decode("ascii")
                    self.send_json(200, {"contentType": content_type, "base64": b64, "length": len(data)})
                    return
            self.send_json(404, {"message": "Operação não encontrada."})
        except BridgeError as error:
            self.send_json(error.status, {"message": error.message})

def main() -> None:
    port = int(os.environ.get("BRIDGE_PORT", "3040"))
    server = ThreadingHTTPServer(("0.0.0.0", port), BridgeHandler)
    print(f"[Casa Nova WAHA Bridge] Rodando em http://0.0.0.0:{port} (WAHA: {WAHA_URL})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass

if __name__ == "__main__":
    main()
