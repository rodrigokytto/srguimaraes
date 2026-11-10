import hashlib
import http.client
import json
import struct
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from socketserver import BaseRequestHandler, UnixStreamServer
from threading import Thread
from unittest.mock import patch

from servidor import Clamd, LIMITE, Scanner, iniciar_motores


class Inicializacao(unittest.TestCase):
    def test_atualiza_base_antes_de_iniciar_motor(self):
        ordem = []
        with patch("servidor.subprocess.run", side_effect=lambda *a, **k: ordem.append("atualizacao")) as atualizar, patch(
            "servidor.subprocess.Popen", side_effect=lambda args: ordem.append(args[0])
        ):
            iniciar_motores([])
        self.assertEqual(ordem, ["atualizacao", "clamd", "freshclam"])
        self.assertTrue(atualizar.call_args.kwargs["check"])
        self.assertEqual(atualizar.call_args.kwargs["timeout"], 120)

    def test_falha_da_atualizacao_nao_inicia_motor_com_base_antiga(self):
        with patch("servidor.subprocess.run", side_effect=TimeoutError), patch("servidor.subprocess.Popen") as iniciar:
            with self.assertRaises(TimeoutError):
                iniciar_motores([])
        iniciar.assert_not_called()


class Comando(BaseRequestHandler):
    def handle(self):
        with self.request.makefile("rb") as entrada:
            comando = bytearray()
            while (caractere := entrada.read(1)) not in (b"", b"\0"):
                comando.extend(caractere)
            if comando == b"zVERSION":
                data = (datetime.now(timezone.utc) - self.server.idade).strftime("%a %b %d %H:%M:%S %Y")
                resposta = f"ClamAV 1.4.6/12345/{data}".encode()
            elif comando == b"zPING":
                resposta = b"PONG"
            elif comando == b"zINSTREAM":
                conteudo = bytearray()
                while (tamanho := struct.unpack("!I", entrada.read(4))[0]) != 0:
                    conteudo.extend(entrada.read(tamanho))
                self.server.recebido = bytes(conteudo)
                resposta = self.server.resposta
            else:
                resposta = b"ERROR"
            self.request.sendall(resposta + b"\0")


class TesteScanner(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        caminho = str(Path(self.pasta.name) / "clamd.sock")
        self.clamd = UnixStreamServer(caminho, Comando)
        self.clamd.idade = timedelta(minutes=5)
        self.clamd.resposta = b"stream: OK"
        self.clamd.recebido = b""
        self.motor = Clamd(caminho)
        self.servidor = Scanner(("127.0.0.1", 0), self.motor)
        for servidor in (self.clamd, self.servidor):
            thread = Thread(target=servidor.serve_forever, daemon=True)
            thread.start()
            self.addCleanup(servidor.server_close)
            self.addCleanup(servidor.shutdown)

    def chamar(self, metodo, caminho, conteudo=None, cabecalhos=None):
        conexao = http.client.HTTPConnection("127.0.0.1", self.servidor.server_port, timeout=5)
        try:
            conexao.request(metodo, caminho, body=conteudo, headers=cabecalhos or {})
            resposta = conexao.getresponse()
            return resposta.status, json.loads(resposta.read())
        finally:
            conexao.close()

    def verificar(self, dados):
        return self.chamar("POST", "/verificar", dados, {"Content-Type": "application/octet-stream"})

    def test_transmite_todos_os_blocos_e_vincula_hash_ao_resultado(self):
        dados = b"%PDF-1.4 " + b"A" * 150_000
        status, resposta = self.verificar(dados)
        self.assertEqual(status, 200)
        self.assertEqual(resposta, {"motor": "clamav", "situacao": "limpo", "sha256": hashlib.sha256(dados).hexdigest()})
        self.assertEqual(self.clamd.recebido, dados)

    def test_detectado_limite_e_conteudo_cifrado(self):
        for retorno, esperado in (
            (b"stream: Win.Test.EICAR_HDB-1 FOUND", "infectado"),
            (b"stream: Heuristics.Limits.Exceeded FOUND", "erro"),
            (b"stream: Heuristics.Encrypted.PDF FOUND", "erro"),
            (b"INSTREAM size limit exceeded. ERROR", "erro"),
        ):
            with self.subTest(retorno=retorno):
                self.clamd.resposta = retorno
                self.assertEqual(self.verificar(b"fixture")[1]["situacao"], esperado)

    def test_base_vencida_ou_invalida_bloqueia_o_scan(self):
        self.clamd.idade = timedelta(hours=49)
        self.assertEqual(self.chamar("GET", "/vivo")[0], 200)
        self.assertEqual(self.chamar("GET", "/saude")[0], 503)
        self.assertEqual(self.verificar(b"fixture")[1]["situacao"], "erro")
        self.assertEqual(self.clamd.recebido, b"")
        with patch.object(self.motor, "comando", return_value="ClamAV inválido"):
            self.assertEqual(self.verificar(b"fixture")[1]["situacao"], "erro")

    def test_limita_requisicoes_e_recusa_concorrencia_excedente(self):
        self.assertEqual(self.verificar(b"")[0], 413)
        self.assertEqual(self.verificar(b"A" * LIMITE)[1]["situacao"], "limpo")
        self.assertEqual(self.chamar("POST", "/verificar", b"fixture", {"Content-Type": "text/plain"})[0], 415)
        self.servidor.vagas.acquire()
        self.servidor.vagas.acquire()
        try:
            self.assertEqual(self.verificar(b"fixture")[0], 429)
        finally:
            self.servidor.vagas.release()
            self.servidor.vagas.release()

    def test_recusa_corpo_excedente_completo_sem_quebrar_conexao(self):
        self.assertEqual(self.verificar(b"A" * (LIMITE + 1)), (413, {"ok": False}))
        self.assertEqual(self.clamd.recebido, b"")
        self.assertEqual(self.chamar("GET", "/saude")[0], 200)
        self.assertEqual(self.verificar(b"arquivo ficticio")[1]["situacao"], "limpo")

    def test_corpo_excedente_incompleto_respeita_prazo(self):
        with patch("servidor.PRAZO_CORPO", 0.1):
            status, resposta = self.chamar("POST", "/verificar", b"A", {
                "Content-Type": "application/octet-stream", "Content-Length": str(LIMITE + 1),
            })
        self.assertEqual((status, resposta), (413, {"ok": False}))
        self.assertEqual(self.clamd.recebido, b"")
        self.assertEqual(self.chamar("GET", "/saude")[0], 200)


if __name__ == "__main__":
    unittest.main()
