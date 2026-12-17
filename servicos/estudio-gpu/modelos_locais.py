"""Carregamento verificado e paralelo para memória local; evita mmap sobre armazenamento remoto."""
import concurrent.futures
import hashlib
import json
import os
import pathlib
import re
import threading
import time
import urllib.request

class ModelosLocais:
    def __init__(self,raiz,manifesto,liberar,progresso=None):
        self.raiz=pathlib.Path(raiz);self.manifesto=manifesto;self.liberar=liberar;self.progresso=progresso or(lambda *_:None)
        self.familia=None;self.trava=threading.Lock();self.carregando=False
        for pasta in ['diffusion_models','text_encoders','vae','loras']:(self.raiz/pasta).mkdir(parents=True,exist_ok=True)
    def selecionar(self,familia):
        return [a for a in self.manifesto if a.get('familia','qwen'if'qwen'in a['destino'].lower()else'wan')==familia]
    def preparar(self,familia):
        if familia not in ['qwen','wan','klein']:raise ValueError('Família de modelos inválida')
        with self.trava:
            if self.familia==familia:return
            self.carregando=True
            try:
                self.liberar()
                # Somente pesos deste manifesto dentro do cache de modelos; nenhum arquivo do projeto.
                for a in self.manifesto:
                    p=self.raiz/pathlib.PurePosixPath(a['destino']).relative_to('pesos')
                    if p.exists():p.unlink()
                itens=self.selecionar(familia);total=sum(a['bytes']for a in itens)
                titulo='tratamento de imagens'if familia in ['qwen','klein']else'animação';self.progresso('Preparando '+titulo,0)
                token=self.token();bucket=os.environ.get('ESTUDIO_BUCKET_MODELOS','avd-uisa-sistema-vision-guimaraes-gpu-modelos')
                if not re.fullmatch(r'[a-z0-9][a-z0-9._-]{2,220}',bucket):raise ValueError('Bucket inválido')
                tarefas=[];descritores=[];baixado=0
                try:
                    for a in itens:
                        p=self.raiz/pathlib.PurePosixPath(a['destino']).relative_to('pesos');p.parent.mkdir(parents=True,exist_ok=True)
                        fd=os.open(p,os.O_RDWR|os.O_CREAT|os.O_TRUNC,0o600);os.ftruncate(fd,a['bytes']);descritores.append(fd)
                        for inicio in range(0,a['bytes'],64*1024*1024):tarefas.append((a,fd,inicio,min(a['bytes']-1,inicio+64*1024*1024-1)))
                    from urllib.parse import quote
                    def transferir(t):
                        a,fd,inicio,fim=t
                        url='https://storage.googleapis.com/storage/v1/b/'+bucket+'/o/'+quote(a['destino'],safe='')+'?alt=media'
                        for tentativa in range(3):
                            try:
                                q=urllib.request.Request(url,headers={'Authorization':'Bearer '+token,'Range':f'bytes={inicio}-{fim}'})
                                with urllib.request.urlopen(q,timeout=90)as r:
                                    if r.status!=206:raise RuntimeError('Armazenamento não confirmou a faixa do modelo')
                                    pos=inicio
                                    while pos<=fim:
                                        b=r.read(min(8*1024*1024,fim-pos+1))
                                        if not b:raise RuntimeError('Modelo incompleto')
                                        n=0
                                        while n<len(b):n+=os.pwrite(fd,b[n:],pos+n)
                                        pos+=len(b)
                                return fim-inicio+1
                            except Exception:
                                if tentativa==2:raise RuntimeError('Não foi possível preparar os modelos locais')from None
                                time.sleep(1+tentativa)
                    ultima=0
                    with concurrent.futures.ThreadPoolExecutor(max_workers=8)as ex:
                        futuros=[ex.submit(transferir,t)for t in tarefas]
                        try:
                            for futuro in concurrent.futures.as_completed(futuros):
                                baixado+=futuro.result()
                                if time.monotonic()-ultima>5:self.progresso('Preparando '+titulo,round(100*baixado/total));ultima=time.monotonic()
                        except Exception:
                            for futuro in futuros:futuro.cancel()
                            raise
                finally:
                    for fd in descritores:os.close(fd)
                for a in itens:
                    p=self.raiz/pathlib.PurePosixPath(a['destino']).relative_to('pesos');soma=hashlib.sha256()
                    with p.open('rb')as f:
                        for bloco in iter(lambda:f.read(16*1024*1024),b''):soma.update(bloco)
                    if soma.hexdigest()!=a['sha256']:p.unlink();raise RuntimeError('O modelo não passou na verificação de integridade')
                self.familia=familia;self.progresso('Preparação concluída',100)
            finally:self.carregando=False
    @staticmethod
    def token():
        q=urllib.request.Request('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',headers={'Metadata-Flavor':'Google'})
        with urllib.request.urlopen(q,timeout=10)as r:return json.load(r)['access_token']
