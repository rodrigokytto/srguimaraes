"""Contrato HTTP real do worker; nenhuma credencial ou provedor externo nos testes."""
import hashlib
import http.client
import json
import threading
import time
import unittest
from http.server import ThreadingHTTPServer
from servidor import LOCK, TRABALHOS, Rotas
from test_motores import DOCS

class Servidor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = ThreadingHTTPServer(("127.0.0.1", 0), Rotas)
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        cls.thread.join(timeout=2)
    def setUp(self):
        with LOCK:
            self.assertFalse(any(t.estado == "executando" for t in TRABALHOS.values()))
            TRABALHOS.clear()
        self.escopo = hashlib.sha256(b"tenant-teste:empresa-teste").hexdigest()
    def requisitar(self, metodo, caminho, dados=None, escopo=None):
        c = http.client.HTTPConnection("127.0.0.1", self.http.server_port, timeout=3)
        try:
            c.request(metodo, caminho, body=json.dumps(dados) if dados is not None else None,
                      headers={"Content-Type":"application/json", **({"X-Escopo":escopo} if escopo else {})})
            r = c.getresponse()
            return r.status, json.loads(r.read())
        finally:
            c.close()
    def iniciar(self):
        status, r = self.requisitar("POST", "/trabalhos", {"escopo":self.escopo,"operacao":"equipe","documentos":DOCS,"pergunta":"Quais indicadores revisar?"})
        self.assertEqual(status, 202)
        return r["id"]
    def test_saude_confirma_pacotes_e_limites_reais(self):
        status, r = self.requisitar("GET", "/saude")
        self.assertEqual(status, 200)
        self.assertEqual(r["versoes"], {"agent-framework-core":"1.23.0", "graphrag":"3.3.0+nossaguimaraes.1"})
        self.assertEqual(r["buscas"], ["global"])
        self.assertFalse(r["efeitosComerciais"])
    def aguardar(self, id, estados):
        for _ in range(100):
            status, r = self.requisitar("GET", f"/trabalhos/{id}", escopo=self.escopo)
            self.assertEqual(status, 200)
            if r["estado"] in estados: return r
            time.sleep(0.01)
        self.fail("Worker não concluiu dentro do prazo de teste.")
    def test_equipe_http_real_e_isolamento(self):
        id = self.iniciar()
        caminho = f"/trabalhos/{id}"
        self.assertEqual(self.requisitar("GET", caminho)[0], 404)
        self.assertEqual(self.requisitar("GET", caminho, escopo="0"*64)[0], 404)
        self.assertEqual(self.requisitar("POST", caminho+"/cancelar", {}, "0"*64)[0], 404)
        self.assertEqual(self.requisitar("POST", "/trabalhos", {"escopo":self.escopo,"operacao":"indexar","documentos":DOCS})[0], 409)
        respondidas = set()
        for _ in range(200):
            _, r = self.requisitar("GET", caminho, escopo=self.escopo)
            if r["estado"] != "executando": break
            for chamada in r["chamadas"]:
                if chamada["id"] in respondidas: continue
                resposta = {"id":chamada["id"],"texto":"Revisão sobre dados agregados [mercado]."}
                self.assertEqual(self.requisitar("POST", caminho+"/responder", resposta, "0"*64)[0], 404)
                self.assertEqual(self.requisitar("POST", caminho+"/responder", resposta, self.escopo)[0], 200)
                self.assertEqual(self.requisitar("POST", caminho+"/responder", resposta, self.escopo)[0], 409)
                respondidas.add(chamada["id"])
            time.sleep(0.01)
        self.assertEqual(r["estado"], "concluida")
        self.assertEqual(len(respondidas), 3)
        self.assertFalse(r["resultado"]["efeitosExecutados"])
    def test_cancelamento_nao_publica_resultado(self):
        id = self.iniciar()
        self.assertEqual(self.requisitar("POST", f"/trabalhos/{id}/cancelar", {}, self.escopo)[0], 200)
        r = self.aguardar(id, {"cancelada"})
        self.assertIsNone(r["resultado"])
    def test_rejeita_dados_pessoais_antes_de_criar_trabalho(self):
        status, _ = self.requisitar("POST", "/trabalhos", {"escopo":self.escopo,"operacao":"equipe","documentos":DOCS,"pergunta":"Analisar pessoa@exemplo.test"})
        self.assertEqual(status, 400)
        self.assertFalse(TRABALHOS)
