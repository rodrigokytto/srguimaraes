"""Serviço privado: trabalhos limitados, sem acesso a modelos/segredos diretamente."""
import asyncio
import concurrent.futures
import hmac
import importlib.metadata
import json
import os
import re
import resource
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from motores import executar_equipe, indexar, consultar, validar_entrada, SENSIVEL

TRABALHOS = {}
LOCK = threading.Lock()
class Trabalho:
    def __init__(self, dados):
        self.id = str(uuid.uuid4())
        self.escopo, self.dados = dados["escopo"], dados
        self.estado, self.resultado, self.erro = "executando", None, None
        self.criado = time.monotonic()
        self.chamadas = {}
        self.lock = threading.Lock()
        self.cancelado = False
    async def modelo(self, prompt, formato=None):
        with self.lock:
            if self.cancelado or time.monotonic()-self.criado > 330 or len(self.chamadas) >= 12 or len(prompt) > 60000:
                raise ValueError("Limite ou cancelamento da operação.")
            id = str(uuid.uuid4()); futuro = concurrent.futures.Future()
            self.chamadas[id] = {"id":id,"prompt":prompt,"formato":formato,"futuro":futuro,"hash":None}
        return await asyncio.wait_for(asyncio.wrap_future(futuro), timeout=120)
    def executar(self):
        async def rodar():
            d=self.dados
            if d["operacao"] == "equipe": return await executar_equipe(d["documentos"],d["pergunta"],self.modelo)
            if d["operacao"] == "indexar": return await indexar(d["documentos"],self.modelo)
            return await consultar(d["artefatos"],d["documentos"],d["pergunta"],self.modelo)
        try:
            r=asyncio.run(rodar())
            with self.lock:
                if self.cancelado: self.estado="cancelada"
                else: self.resultado=r;self.estado="concluida"
        except Exception:
            with self.lock:
                self.estado="cancelada" if self.cancelado else "falhou"
                self.erro="A execução não concluiu com fontes válidas dentro dos limites. Confira o histórico e as fontes antes de tentar novamente."
    def publico(self):
        with self.lock:
            chamadas=[{k:c[k] for k in ["id","prompt","formato"]} for c in self.chamadas.values() if not c["futuro"].done()]
            return {"id":self.id,"estado":self.estado,"chamadas":chamadas,"resultado":self.resultado,"erro":self.erro}

class Rotas(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def enviar(self,status,corpo):
        b=json.dumps(corpo,ensure_ascii=False).encode();self.send_response(status);self.send_header("Content-Type","application/json");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
    def corpo(self):
        n=int(self.headers.get("Content-Length","0"))
        if not 0<n<=8500000: raise ValueError("Corpo inválido.")
        return json.loads(self.rfile.read(n))
    def obter(self):
        id=self.path.split("/")[2]
        with LOCK: t=TRABALHOS.get(id)
        if not t or not hmac.compare_digest(t.escopo,self.headers.get("X-Escopo","")): return None
        return t
    def do_GET(self):
        if self.path == "/saude":
            return self.enviar(200,{"ok":True,"versaoCodigo":os.environ.get("RELEASE_SHA","desconhecida"),"versoes":{n:importlib.metadata.version(n) for n in ["agent-framework-core","graphrag"]},"limites":{"documentos":3,"chamadas":12,"trabalhosSimultaneos":1},"buscas":["global"],"efeitosComerciais":False,"picoMemoriaProcessoKiB":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss if sys.platform == "linux" else None})
        if re.fullmatch(r"/trabalhos/[a-f0-9-]{36}",self.path):
            t=self.obter()
            return self.enviar(200,t.publico()) if t else self.enviar(404,{"erro":"Trabalho indisponível."})
        self.enviar(404,{"erro":"Não encontrado."})
    def do_POST(self):
        try:
            d=self.corpo()
            if self.path == "/trabalhos":
                if d.get("operacao") not in ["equipe","indexar","consultar"] or not re.fullmatch(r"[a-f0-9]{64}",d.get("escopo","")): raise ValueError()
                validar_entrada(d.get("documentos"))
                if d["operacao"]!="indexar" and (not isinstance(d.get("pergunta"),str) or not 5<=len(d["pergunta"])<=500 or SENSIVEL.search(d["pergunta"])): raise ValueError()
                with LOCK:
                    antigos=[k for k,t in TRABALHOS.items() if time.monotonic()-t.criado>600]
                    for k in antigos: TRABALHOS.pop(k)
                    if any(t.estado=="executando" for t in TRABALHOS.values()): return self.enviar(409,{"erro":"Motor ocupado. Aguarde a execução atual."})
                    if len(TRABALHOS)>=20: return self.enviar(429,{"erro":"Limite temporário. Aguarde."})
                    t=Trabalho(d);TRABALHOS[t.id]=t
                threading.Thread(target=t.executar,daemon=True).start()
                return self.enviar(202,{"id":t.id})
            if re.fullmatch(r"/trabalhos/[a-f0-9-]{36}/(responder|cancelar)",self.path):
                t=self.obter()
                if not t: return self.enviar(404,{"erro":"Trabalho indisponível."})
                with t.lock:
                    if self.path.endswith("/cancelar"):
                        t.cancelado=True
                        for c in t.chamadas.values():
                            if not c["futuro"].done(): c["futuro"].set_exception(ValueError("Cancelada"))
                        return self.enviar(200,{"ok":True})
                    c=t.chamadas.get(d.get("id"));texto=d.get("texto")
                    if not c or not isinstance(texto,str) or not 1<=len(texto)<=40000: raise ValueError()
                    if c["futuro"].done(): return self.enviar(409,{"erro":"Resposta já processada."})
                    c["futuro"].set_result(texto)
                return self.enviar(200,{"ok":True})
            self.enviar(404,{"erro":"Não encontrado."})
        except Exception: self.enviar(400,{"erro":"Entrada não aceita."})

if __name__=="__main__": ThreadingHTTPServer(("0.0.0.0",int(os.environ.get("PORT","8080"))),Rotas).serve_forever()
