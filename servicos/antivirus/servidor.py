"""Scanner interno. O ingresso do Cloud Run exige identidade de serviço."""
import hashlib
import json
import os
import re
import signal
import socket
import struct
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import BoundedSemaphore

LIMITE = 8 * 1024 * 1024
BLOCO = 64 * 1024
# O ingresso HTTP/1 do Cloud Run aceita até 32 MiB. O scanner só analisa até LIMITE.
TETO_HTTP = 32 * 1024 * 1024
PRAZO_CORPO = 4
MOTOR = "clamav"
SOCKET = "/tmp/guimaraes-clamd.sock"
CONFIG = "/opt/guimaraes-antivirus"
VERSAO = re.compile(r"ClamAV ([0-9A-Za-z.+-]+)/([0-9]+)/(.+)")
ACHADO = re.compile(r"stream: ([A-Za-z0-9][A-Za-z0-9._ -]{0,159}) FOUND")
IDADE_MAXIMA = timedelta(hours=48)


def restante(prazo):
    segundos = prazo - time.monotonic()
    if segundos <= 0:
        raise TimeoutError("Prazo encerrado")
    return segundos


class Clamd:
    def __init__(self, caminho=SOCKET):
        self.caminho = caminho

    def comando(self, nome, conteudo=None, segundos=2):
        prazo = time.monotonic() + segundos
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as conexao:
            conexao.settimeout(restante(prazo))
            conexao.connect(self.caminho)
            conexao.sendall(b"z" + nome + b"\0")
            if conteudo is not None:
                for i in range(0, len(conteudo), BLOCO):
                    bloco = conteudo[i:i + BLOCO]
                    conexao.settimeout(restante(prazo))
                    conexao.sendall(struct.pack("!I", len(bloco)) + bloco)
                conexao.settimeout(restante(prazo))
                conexao.sendall(b"\0" * 4)
            resposta = bytearray()
            while len(resposta) < 4096:
                conexao.settimeout(restante(prazo))
                parte = conexao.recv(4096 - len(resposta))
                if not parte:
                    break
                resposta.extend(parte)
                if b"\0" in parte:
                    texto, sobra = resposta.split(b"\0", 1)
                    if not sobra:
                        return texto.decode("ascii")
                    break
            raise ValueError("Resposta inválida do motor")

    def base(self):
        resposta = VERSAO.fullmatch(self.comando(b"VERSION"))
        if not resposta:
            raise ValueError("Versão inválida do motor")
        versao, revisao, data = resposta.groups()
        instante = datetime.strptime(data, "%a %b %d %H:%M:%S %Y").replace(tzinfo=timezone.utc)
        idade = datetime.now(timezone.utc) - instante
        if not -timedelta(minutes=5) <= idade <= IDADE_MAXIMA:
            raise ValueError("Base fora da janela de atualização")
        return {"versao": versao, "revisaoBase": int(revisao), "baseEm": instante.isoformat()}

    def verificar(self, conteudo):
        self.base()
        resposta = self.comando(b"INSTREAM", conteudo, segundos=20)
        self.base()
        if resposta == "stream: OK":
            return {"situacao": "limpo"}
        achado = ACHADO.fullmatch(resposta)
        if achado:
            assinatura = achado.group(1)
            if not assinatura.startswith(("Heuristics.Limits.Exceeded", "Heuristics.Encrypted")):
                return {"situacao": "infectado", "assinatura": assinatura}
        return {"situacao": "erro"}


class Scanner(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, endereco, motor):
        super().__init__(endereco, Requisicao)
        self.motor = motor
        self.vagas = BoundedSemaphore(2)

    def get_request(self):
        conexao, endereco = super().get_request()
        conexao.settimeout(5)
        return conexao, endereco


class Requisicao(BaseHTTPRequestHandler):
    def log_message(self, formato, *args):
        # Caminhos, cabeçalhos e documentos não são escritos nos logs.
        pass

    def responder(self, status, dados):
        corpo = json.dumps(dados, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        try:
            if self.path == "/vivo":
                if self.server.motor.comando(b"PING") != "PONG":
                    raise ValueError("Motor indisponível")
                self.responder(200, {"ok": True})
            elif self.path == "/saude":
                self.responder(200, {"ok": True, "motor": MOTOR, **self.server.motor.base()})
            else:
                self.responder(404, {"ok": False})
        except (OSError, ValueError):
            self.responder(503, {"ok": False, "motor": MOTOR})

    def ler_bytes(self, tamanho, *, descartar=False):
        prazo = time.monotonic() + PRAZO_CORPO
        conteudo = bytearray()
        try:
            while tamanho:
                self.connection.settimeout(restante(prazo))
                bloco = self.rfile.read1(min(BLOCO, tamanho))
                if not bloco:
                    raise ValueError("Corpo incompleto")
                tamanho -= len(bloco)
                if not descartar:
                    conteudo.extend(bloco)
            return conteudo
        finally:
            self.connection.settimeout(5)

    def do_POST(self):
        if self.path != "/verificar":
            return self.responder(404, {"ok": False})
        if self.headers.get("Content-Type") != "application/octet-stream":
            return self.responder(415, {"ok": False})
        tamanhos = self.headers.get_all("Content-Length", [])
        if self.headers.get("Transfer-Encoding") or len(tamanhos) != 1 or not re.fullmatch(r"[0-9]{1,9}", tamanhos[0]):
            return self.responder(400, {"ok": False})
        tamanho = int(tamanhos[0])
        if not 0 < tamanho <= LIMITE:
            if LIMITE < tamanho <= TETO_HTTP:
                # Fechar com dados pendentes na conexão pode ocultar o 413 do cliente.
                try:
                    self.ler_bytes(tamanho, descartar=True)
                except (OSError, ValueError):
                    pass
            return self.responder(413, {"ok": False})
        if not self.server.vagas.acquire(blocking=False):
            return self.responder(429, {"ok": False})
        try:
            try:
                conteudo = self.ler_bytes(tamanho)
            except (OSError, ValueError):
                return self.responder(400, {"ok": False})
            sha256 = hashlib.sha256(conteudo).hexdigest()
            try:
                resultado = self.server.motor.verificar(conteudo)
            except (OSError, ValueError):
                resultado = {"situacao": "erro"}
            if resultado["situacao"] == "erro":
                print(json.dumps({"severity": "WARNING", "evento": "verificacao_indisponivel"}), flush=True)
            return self.responder(200, {"motor": MOTOR, "sha256": sha256, **resultado})
        finally:
            self.server.vagas.release()


def iniciar_motores(processos):
    # A primeira atualização termina antes de o clamd carregar a base.
    # Atualizar em paralelo pode deixar o motor com a versão antiga sem notificação.
    subprocess.run(
        ["freshclam", f"--config-file={CONFIG}/freshclam.conf"],
        check=True, timeout=120,
    )
    processos.append(subprocess.Popen(["clamd", f"--config-file={CONFIG}/clamd.conf", "--foreground"]))
    processos.append(subprocess.Popen(["freshclam", f"--config-file={CONFIG}/freshclam.conf", "--daemon", "--foreground"]))


def principal():
    def parar(_sinal, _quadro):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, parar)
    processos = []
    try:
        iniciar_motores(processos)
        with Scanner(("0.0.0.0", int(os.environ.get("PORT", "8080"))), Clamd()) as servidor:
            servidor.timeout = 1
            while all(processo.poll() is None for processo in processos):
                servidor.handle_request()
            print(json.dumps({"severity": "ERROR", "evento": "processo_antivirus_encerrado"}), flush=True)
            return 1
    except KeyboardInterrupt:
        return 0
    finally:
        for processo in processos:
            if processo.poll() is None:
                processo.terminate()
        for processo in processos:
            try:
                processo.wait(timeout=3)
            except subprocess.TimeoutExpired:
                processo.kill()
                processo.wait()


if __name__ == "__main__":
    sys.exit(principal())
