"""Proxy privado do motor, isolado do site Nossa Guimarães. ComfyUI permanece em loopback."""
import http.client
import json
import os
import pathlib
import re
import subprocess
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from politica import autorizado, validar_prompt

RAIZ=pathlib.Path(os.environ.get("ESTUDIO_DADOS","/dados"))
HIST=RAIZ/"historico"; HIST.mkdir(parents=True,exist_ok=True)
SEGREDO=os.environ.get("ESTUDIO_GPU_TOKEN","")
ATIVOS=set(); TRAVA=threading.Lock()
PRODUTOR=None

def nativo(caminho, metodo="GET", corpo=None, cabecalhos=None):
    c=http.client.HTTPConnection("127.0.0.1",8188,timeout=120)
    c.request(metodo,caminho,body=corpo,headers=cabecalhos or {})
    r=c.getresponse()
    return c,r

def ler_json(caminho, dados=None):
    c,r=nativo(caminho,"POST" if dados else "GET",json.dumps(dados).encode() if dados else None,{"Content-Type":"application/json"} if dados else None)
    try:
        if r.status!=200:raise RuntimeError("Motor ainda indisponível")
        dados=r.read(3*1024*1024+1)
        if len(dados)>3*1024*1024:raise ValueError("Resposta acima do limite")
        return json.loads(dados)if dados else{}
    finally:c.close()

def persistir(id,dados):
    p=HIST/(id+".json");tmp=HIST/(id+"."+uuid.uuid4().hex+".tmp")
    tmp.write_text(json.dumps(dados,ensure_ascii=False));tmp.replace(p)

def monitorar():
    while True:
        time.sleep(3)
        with TRAVA:ids=list(ATIVOS)
        for id in ids:
            try:
                d=ler_json("/history/"+id)
                if id in d and (d[id].get("status",{}).get("completed") or d[id].get("status",{}).get("status_str")=="error"):
                    persistir(id,d)
                    with TRAVA:ATIVOS.discard(id)
            except Exception:pass

def acompanhar_inicializacao(processo):
    pasta=RAIZ/"diagnostico";pasta.mkdir(parents=True,exist_ok=True)
    anterior=None
    padrao=re.compile(r"^(loaded |Requested to load |model weight |Using |Loading |CLIP |VAE |Detected |got prompt|Prompt executed|FETCH |[A-Za-z.]*Error:)")
    while True:
        try:
            p=pathlib.Path("/tmp/comfy-interno.log")
            if p.exists():
                with p.open("rb")as f:
                    f.seek(max(0,p.stat().st_size-32000));linhas=f.read().decode("utf8",errors="replace").splitlines()
                normalizadas=[re.sub(r"\x1b\[[0-9;]*m","",re.sub(r"^(?:\[[^\]]*\]\s*)+","",l)).strip()for l in linhas]
                mensagens=[l[:500]for l in normalizadas if padrao.match(l)][-20:]
                if os.environ.get("ESTUDIO_GPU_DIAGNOSTICO")=="1":mensagens=[l.replace(SEGREDO,"[segredo removido]")[:500]for l in normalizadas[-20:]]
                d={"processo":processo.poll(),"bytesLog":p.stat().st_size,"mensagens":mensagens}
                texto=json.dumps(d,ensure_ascii=False)
                if texto!=anterior:
                    (pasta/(os.environ.get("ESTUDIO_CODIGO_REVISAO","imagem")+".json")).write_text(texto);anterior=texto
        except Exception:pass
        time.sleep(10)

class Rotas(BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def log_message(self,*args):pass
    def resposta(self,codigo,dados):
        b=json.dumps(dados,ensure_ascii=False).encode();self.send_response(codigo);self.send_header("Content-Type","application/json");self.send_header("Content-Length",str(len(b)));self.send_header("Cache-Control","no-store");self.end_headers();self.wfile.write(b)
    def do_GET(self):self.executar()
    def do_POST(self):self.executar()
    def executar(self):
        caminho=urlsplit(self.path).path
        if caminho=="/saude":
            try:
                d=ler_json("/system_stats");g=any(x.get("type")=="cuda" for x in d.get("devices",[]));self.resposta(200 if g else 503,{"ok":g,"revisao":os.environ.get("ESTUDIO_CODIGO_REVISAO","imagem")})
            except Exception:self.resposta(503,{"ok":False})
            return
        if not autorizado(self.headers.get("Authorization"),SEGREDO):self.resposta(401,{"erro":"Autorização necessária"});return
        if caminho=="/capacidades"and self.command=="GET":
            self.resposta(200,{"cinema":1 if PRODUTOR else 0});return
        if PRODUTOR and (caminho=="/producoes" or re.fullmatch(r"/producoes/[a-f0-9-]{36}",caminho)):
            try:
                if self.command=="POST" and caminho=="/producoes":
                    n=int(self.headers.get("Content-Length","0"))
                    if not 0<n<=128000:raise ValueError("Solicitação inválida")
                    self.resposta(202,PRODUTOR.criar(json.loads(self.rfile.read(n))));return
                if self.command=="GET":
                    d=PRODUTOR.consultar(caminho.rsplit("/",1)[1]);self.resposta(200 if d else 404,d or {"erro":"Produção não encontrada"});return
                self.resposta(405,{"erro":"Operação inválida"});return
            except ValueError:self.resposta(400,{"erro":"Dados da produção inválidos"});return
        permitido=(self.command=="GET" and (caminho in ["/queue","/view","/system_stats","/object_info"] or re.fullmatch(r"/history/[a-fA-F0-9-]{36}",caminho))) or (self.command=="POST" and caminho in ["/upload/image","/prompt"])
        if not permitido:self.resposta(404,{"erro":"Rota não disponível"});return
        c=None
        try:
            if caminho.startswith("/history/"):
                id=caminho.rsplit("/",1)[1];p=HIST/(id+".json")
                if p.exists():self.resposta(200,json.loads(p.read_text()));return
            corpo=None;cabecalhos={}
            if self.command=="POST":
                n=int(self.headers.get("Content-Length","0"));maximo=21*1024*1024 if caminho=="/upload/image" else 256000
                if n<1 or n>maximo:self.resposta(413,{"erro":"Solicitação acima do limite"});return
                corpo=self.rfile.read(n);cabecalhos={"Content-Type":self.headers.get("Content-Type","application/json")}
                if caminho=="/prompt":
                    if PRODUTOR and PRODUTOR.ocupado:self.resposta(409,{"erro":"Aguarde a produção completa em andamento"});return
                    if PRODUTOR and PRODUTOR.modelos:
                        fluxo=validar_prompt(json.loads(corpo));nomes=[n['inputs'].get('unet_name','')for n in fluxo['prompt'].values()]
                        familia='wan'if any('wan'in n.lower()for n in nomes)else('klein'if any('klein'in n.lower()for n in nomes)else'qwen')
                        PRODUTOR.modelos.progresso=lambda *_:None;PRODUTOR.modelos.preparar(familia)
                    with TRAVA:
                        if len(ATIVOS)>=8:self.resposta(429,{"erro":"Fila do motor temporariamente cheia"});return
                    d=validar_prompt(json.loads(corpo));corpo=json.dumps(d).encode()
            c,r=nativo(self.path,self.command,corpo,cabecalhos)
            if caminho=="/view" and r.status==200:
                self.send_response(200);self.send_header("Content-Type",r.getheader("Content-Type","application/octet-stream"));self.send_header("Cache-Control","no-store");self.send_header("Transfer-Encoding","chunked");self.end_headers()
                while True:
                    b=r.read(1024*1024)
                    if not b:break
                    self.wfile.write((hex(len(b))[2:]+"\r\n").encode()+b+b"\r\n")
                self.wfile.write(b"0\r\n\r\n");return
            b=r.read(3*1024*1024+1)
            if len(b)>3*1024*1024:raise ValueError("Resposta acima do limite")
            d=json.loads(b)
            if caminho=="/prompt" and r.status==200:
                id=d.get("prompt_id","")
                if not re.fullmatch(r"[a-fA-F0-9-]{36}",id):raise ValueError("Pedido sem identificador")
                with TRAVA:ATIVOS.add(id)
                persistir(id,{id:{"status":{"completed":False,"status_str":"aguardando_motor"},"inicio":time.time()}})
                # Histórico só será servido do disco depois de concluído; pendência preserva diagnóstico de reinício.
                (HIST/(id+".json")).rename(HIST/(id+".pendente"))
            if caminho.startswith("/history/") and d:
                id=caminho.rsplit("/",1)[1]
                if d.get(id,{}).get("status",{}).get("completed"):persistir(id,d)
            self.resposta(r.status,d)
        except (ValueError,KeyError,json.JSONDecodeError):self.resposta(400,{"erro":"Fluxo ou arquivo inválido"})
        except (BrokenPipeError,ConnectionResetError):pass
        except Exception as e:
            print(json.dumps({"evento":"falha_motor","classe":type(e).__name__,"rota":caminho}),flush=True)
            self.resposta(503,{"erro":"Motor temporariamente indisponível; confira o pedido antes de repetir"})
        finally:
            if c:c.close()

if __name__=="__main__":
    for p in [RAIZ/"input",RAIZ/"output",pathlib.Path("/tmp/comfy")]:p.mkdir(parents=True,exist_ok=True)
    log=open("/tmp/comfy-interno.log","a",buffering=1)
    config_modelos=pathlib.Path(__file__).resolve().parent/"pesos.yaml"
    if os.environ.get("ESTUDIO_MODELOS_LOCAIS"):
        for nome in ["diffusion_models","text_encoders","vae","loras"]:(pathlib.Path(os.environ["ESTUDIO_MODELOS_LOCAIS"])/nome).mkdir(parents=True,exist_ok=True)
        config_modelos=pathlib.Path("/tmp/pesos-locais.yaml");config_modelos.write_text((pathlib.Path(__file__).resolve().parent/"pesos.yaml").read_text().replace("/modelos/pesos",os.environ["ESTUDIO_MODELOS_LOCAIS"]))
    args=["python","-u","/opt/comfy/main.py","--listen","127.0.0.1","--port","8188","--disable-all-custom-nodes","--use-pytorch-cross-attention","--disable-dynamic-vram","--disable-mmap","--reserve-vram","3","--disable-metadata","--input-directory",str(RAIZ/"input"),"--output-directory",str(RAIZ/"output"),"--temp-directory","/tmp/comfy","--extra-model-paths-config",str(config_modelos)]
    processo=subprocess.Popen(args,stdout=log,stderr=subprocess.STDOUT,cwd="/opt/comfy")
    threading.Thread(target=acompanhar_inicializacao,args=(processo,),daemon=True).start()
    threading.Thread(target=monitorar,daemon=True).start()
    from producao import Produtor
    PRODUTOR=Produtor(RAIZ,os.environ.get("ESTUDIO_ORIGINAIS","/dados/originais/estudio"),ler_json)
    threading.Thread(target=PRODUTOR.ciclo,daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0",int(os.environ.get("PORT","8080"))),Rotas).serve_forever()
