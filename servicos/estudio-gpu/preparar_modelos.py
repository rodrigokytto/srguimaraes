"""Instala pesos públicos diretamente no bucket privado, com SHA-256 e upload retomável."""
import concurrent.futures
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BUCKET=os.environ.get("BUCKET_MODELOS","avd-uisa-sistema-vision-guimaraes-gpu-modelos")

def requisicao(url,token,dados=None,metodo=None,cabecalhos=None):
    h={"Authorization":"Bearer "+token,**(cabecalhos or {})}
    q=urllib.request.Request(url,data=dados,method=metodo,headers=h)
    try:
        with urllib.request.urlopen(q,timeout=180)as r:return r.status,dict(r.headers),r.read()
    except urllib.error.HTTPError as e:
        if e.code==308:return 308,dict(e.headers),b""
        raise

def instalar(a):
    fase="credencial"
    try:
        token=subprocess.check_output(["gcloud","auth","print-access-token"],stderr=subprocess.DEVNULL,text=True).strip()
        url="https://storage.googleapis.com/storage/v1/b/"+BUCKET+"/o/"+urllib.parse.quote(a["destino"],safe="")
        fase="consulta_gcs"
        try:
            _,_,b=requisicao(url+"?fields=size,metadata",token);d=json.loads(b)
            if int(d["size"])==a["bytes"] and d.get("metadata",{}).get("sha256")==a["sha256"]:
                print(json.dumps({"arquivo":a["destino"],"estado":"ja_verificado"}),flush=True);return a
            raise ValueError("Objeto existente difere do manifesto")
        except urllib.error.HTTPError as e:
            if e.code!=404:raise
        fase="sessao_gcs"
        meta=json.dumps({"name":a["destino"],"metadata":{"sha256":a["sha256"],"repositorio":a["repositorio"],"revisao":a["revisao"],"licenca":a["licenca"]}}).encode()
        _,h,_=requisicao("https://storage.googleapis.com/upload/storage/v1/b/"+BUCKET+"/o?uploadType=resumable&ifGenerationMatch=0",token,meta,"POST",{"Content-Type":"application/json","X-Upload-Content-Length":str(a["bytes"]),"X-Upload-Content-Type":"application/octet-stream"})
        sessao=h.get("Location") or h["location"]
        origem="https://huggingface.co/"+a["repositorio"]+"/resolve/"+a["revisao"]+"/"+urllib.parse.quote(a["arquivo"],safe="/")
        soma=hashlib.sha256();pos=0
        fase="download_huggingface"
        with urllib.request.urlopen(origem,timeout=180)as f:
            while pos<a["bytes"]:
                b=f.read(min(32*1024*1024,a["bytes"]-pos))
                if not b:raise ValueError("Download incompleto")
                fase="upload_gcs"
                soma.update(b);fim=pos+len(b)-1
                for tentativa in range(4):
                    try:
                        requisicao(sessao,token,b,"PUT",{"Content-Type":"application/octet-stream","Content-Range":f"bytes {pos}-{fim}/{a['bytes']}"});break
                    except Exception:
                        _,hh,_=requisicao(sessao,token,b"","PUT",{"Content-Range":f"bytes */{a['bytes']}"})
                        confirmado=hh.get("Range",hh.get("range",""))
                        if confirmado.endswith("-"+str(fim)):break
                        if tentativa==3:raise
                        time.sleep(2**tentativa)
                pos=fim+1
        if soma.hexdigest()!=a["sha256"]:
            requisicao(url,token,metodo="DELETE");raise ValueError("SHA-256 diferente do manifesto")
        print(json.dumps({"arquivo":a["destino"],"bytes":pos,"estado":"verificado"}),flush=True)
        return a
    except Exception as e:
        print(json.dumps({"arquivo":a["destino"],"erro":type(e).__name__,"codigo":getattr(e,"code",None),"causa":str(getattr(e,"reason",""))[:300],"fase":fase}),flush=True)
        raise RuntimeError("Não foi possível preparar o modelo") from None

if __name__=="__main__":
    modelos=json.load(open("modelos.json"))
    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=3)as ex:resultados=list(ex.map(instalar,modelos))
        print(json.dumps({"ok":True,"arquivos":len(resultados),"bytes":sum(a['bytes']for a in resultados)}),flush=True)
    except Exception:sys.exit(1)
