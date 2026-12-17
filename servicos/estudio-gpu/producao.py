"""Produção privada e persistente: geometria de referência, clipes curtos e montagem final."""
import copy
import hashlib
import json
import math
import os
import pathlib
import re
import shutil
import subprocess
import threading
import time
import uuid
import urllib.request
import urllib.error
import traceback
from urllib.parse import quote

UUID=r'[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}'
CHAVE=re.compile(rf'{UUID}/{UUID}/{UUID}/{UUID}')

def validar_manifesto(m):
    if not isinstance(m,dict) or not re.fullmatch(UUID,str(m.get('id',''))):raise ValueError('Identificador inválido')
    if type(m.get('duracao'))is not int or not 20<=m['duracao']<=120:raise ValueError('Duração inválida')
    if m.get('formato')not in ['vertical','horizontal','quadrado']:raise ValueError('Formato inválido')
    fontes=m.get('fontes',[])
    if not isinstance(fontes,list) or not 1<=len(fontes)<=(30 if m.get('acabamento')=='cinema' else 9):raise ValueError('Quantidade de referências inválida')
    if m.get('acabamento','referencia')not in ['referencia','cinema']:raise ValueError('Acabamento inválido')
    if m.get('acabamento')=='cinema':
        tempos=[f.get('segundos')if isinstance(f,dict)else None for f in fontes]
        if any(type(s)not in [int,float]or not math.isfinite(s)or not 1<=s<=8 for s in tempos)or abs(sum(tempos)-(m['duracao']-4))>.04:raise ValueError('Cinema exige cenas de 1 a 8 segundos e duração coerente com o roteiro')
        if any(f.get('tratamento','preservar')not in ['preservar','fotoreal']for f in fontes):raise ValueError('Tratamento inválido')
    for f in fontes:
        if not isinstance(f,dict) or not CHAVE.fullmatch(f.get('chave','')) or len(f.get('legenda',''))>180 or len(f.get('prompt',''))>2500:raise ValueError('Referência inválida')
    for f in fontes:
        if f.get('enquadramento','preencher')not in ['inteiro','preencher']:raise ValueError('Enquadramento inválido')
    marca=m.get('marca',{})
    if not isinstance(marca,dict) or not re.fullmatch(r'#[a-fA-F0-9]{6}',marca.get('cor','')):raise ValueError('Marca inválida')
    if marca.get('destaque')and not re.fullmatch(r'#[a-fA-F0-9]{6}',marca['destaque']):raise ValueError('Cor inválida')
    for k,maximo in [('nome',100),('chamada',140),('contato',100),('creci',100),('site',200)]:
        if not isinstance(marca.get(k,''),str) or len(marca.get(k,''))>maximo:raise ValueError('Texto da marca inválido')
    for k in ['musica','voz','logo']:
        if m.get(k) and not CHAVE.fullmatch(m[k]):raise ValueError('Arquivo inválido')
    if 'simularConstrucao'in m and type(m['simularConstrucao'])is not bool:raise ValueError('Simulação inválida')
    return m

def planejar(m):
    if m.get('acabamento')=='cinema':
        return [{'segundos':f['segundos'],'fonte':i,'tipo':'transformacao'if i==0 and m.get('simularConstrucao')else'camera'}for i,f in enumerate(m['fontes'])]
    duracao=m['duracao']-4
    tempos=[5,5,6,3] if duracao==19 else []
    if not tempos:
        n=math.ceil(duracao/6);base=duracao//n;resto=duracao%n
        tempos=[base+(i<resto) for i in range(n)]
    fontes=m['fontes']
    return [{'segundos':s,'fonte':min([0,0,2,1][i],len(fontes)-1) if m['duracao']==23 else (0 if i<2 else (i-1)%len(fontes)),'tipo':'transformacao' if i==0 and m.get('simularConstrucao')else 'camera'}for i,s in enumerate(tempos)]

def legendas_producao(m):
    def tempo(s):
        ms=round(s*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
    linhas=[];inicio=0
    for c in planejar(m):
        fim=inicio+c['segundos'];texto=m['fontes'][c['fonte']].get('legenda','')
        linhas.append(f'{len(linhas)+1}\n{tempo(inicio)} --> {tempo(fim)}\n{texto}\n');inicio=fim
    linhas.append(f'{len(linhas)+1}\n{tempo(inicio)} --> {tempo(m["duracao"])}\n{m["marca"].get("chamada","")}\n')
    return '\n'.join(linhas)

class Produtor:
    def __init__(self,raiz,originais,ler_json):
        self.raiz=pathlib.Path(raiz);self.originais=pathlib.Path(originais);self.ler_json=ler_json
        self.pasta=self.raiz/'producoes';self.pasta.mkdir(parents=True,exist_ok=True)
        self.trava=threading.RLock();self.salvos={};self.token_gcs=None;self.token_ate=0;self.ocupado=False;self.modelos=None
        if os.environ.get('ESTUDIO_MODELOS_LOCAIS'):
            from modelos_locais import ModelosLocais
            def liberar():
                fila=self.ler_json('/queue')
                if fila.get('queue_running')or fila.get('queue_pending'):raise RuntimeError('Aguarde o trabalho atual da GPU antes de trocar os modelos')
                self.ler_json('/free',{'unload_models':True,'free_memory':True});time.sleep(2)
            manifesto=json.loads((pathlib.Path(__file__).resolve().parent/'modelos.json').read_text())
            self.modelos=ModelosLocais(os.environ['ESTUDIO_MODELOS_LOCAIS'],manifesto,liberar)
    def caminho(self,id):
        if not re.fullmatch(UUID,id):raise ValueError('Identificador inválido')
        return self.pasta/(id+'.json')
    def salvar(self,d):
        with self.trava:
            p=self.caminho(d['id']);texto=json.dumps(d,ensure_ascii=False)
            if os.environ.get('ESTUDIO_DADOS_GCS')=='1':
                # Upload direto publica o objeto completo em uma operação. Truncate/rename
                # no GCS FUSE pode remover o destino antes de publicar a nova versão.
                bucket=os.environ.get('ESTUDIO_BUCKET_TRABALHOS','avd-uisa-sistema-vision-guimaraes-gpu-trabalhos')
                if not re.fullmatch(r'[a-z0-9][a-z0-9._-]{2,220}',bucket):raise ValueError('Bucket inválido')
                if not self.token_gcs or time.time()>self.token_ate:
                    from modelos_locais import ModelosLocais
                    self.token_gcs=ModelosLocais.token();self.token_ate=time.time()+300
                url='https://storage.googleapis.com/upload/storage/v1/b/'+bucket+'/o?uploadType=media&name='+quote('producoes/'+p.name,safe='')
                q=urllib.request.Request(url,data=texto.encode(),headers={'Authorization':'Bearer '+self.token_gcs,'Content-Type':'application/json'},method='POST')
                for tentativa in range(3):
                    try:
                        with urllib.request.urlopen(q,timeout=30)as r:r.read(16000)
                        break
                    except urllib.error.HTTPError as e:
                        if e.code not in [408,429,500,502,503,504]or tentativa==2:raise
                        time.sleep(1+tentativa)
                    except (urllib.error.URLError,TimeoutError):
                        if tentativa==2:raise
                        time.sleep(1+tentativa)
            else:
                t=p.with_suffix('.'+uuid.uuid4().hex+'.tmp');t.write_text(texto);t.replace(p)
            self.salvos[d['id']]=json.loads(texto)
    def consultar(self,id):
        with self.trava:
            p=self.caminho(id)
            if id not in self.salvos and not p.exists():return None
            d=self.salvos.get(id) or json.loads(p.read_text())
            resultado={k:d[k]for k in ['id','estado','etapa','progresso','inicio','fim','erro','arquivo','tamanho']if k in d}
            if d.get('estado')=='pronto'and d.get('manifesto'):resultado['legendas']=legendas_producao(d['manifesto'])
            return resultado
    def criar(self,m):
        validar_manifesto(m);assinatura=hashlib.sha256(json.dumps(m,sort_keys=True).encode()).hexdigest();p=self.caminho(m['id'])
        with self.trava:
            if m['id']in self.salvos or p.exists():
                d=self.salvos.get(m['id']) or json.loads(p.read_text())
                if d['assinatura']!=assinatura:raise ValueError('Identificador já reservado para outra edição')
                return self.consultar(m['id'])
            self.salvar({'id':m['id'],'assinatura':assinatura,'manifesto':m,'estado':'aguardando','etapa':'Na fila','progresso':0,'inicio':time.time(),'tarefas':{}})
        return self.consultar(m['id'])
    def copiar(self,chave,destino):
        if not CHAVE.fullmatch(chave):raise ValueError('Arquivo inválido')
        fonte=self.originais/chave
        if not fonte.is_file() or fonte.stat().st_size>40*1024*1024:raise ValueError('Referência indisponível')
        shutil.copyfile(fonte,destino)
    def executar_fluxo(self,d,chave,nome,imagem,texto,segundos=5,final=None):
        tarefa=d['tarefas'].get(chave,{})
        if tarefa.get('arquivo') and (self.raiz/'output'/tarefa['arquivo']).exists():return tarefa['arquivo']
        if tarefa.get('enviando') and not tarefa.get('pedido'):raise RuntimeError('Envio interrompido; requer conferência antes de repetir')
        if not tarefa.get('pedido'):
            modelo=json.loads((pathlib.Path(__file__).resolve().parent/'fluxos'/(nome+'.json')).read_text())
            if self.modelos:
                etapa_anterior=d.get('etapa','Processando')
                def progresso(etapa,pct):d.update(etapa=f'{etapa} · {pct}%');self.salvar(d)
                self.modelos.progresso=progresso;self.modelos.preparar(modelo.get('familia','qwen'if nome=='arquitetura'else'wan'));d['etapa']=etapa_anterior;self.salvar(d)
            p=copy.deepcopy(modelo['prompt'])
            valores={'imagem':imagem,'texto':texto,'quadros':4*math.ceil(segundos*24/4)+1}
            if final:valores['imagemFinal']=final
            for k,v in valores.items():
                if k in modelo['vinculos']:
                    entrada=modelo['vinculos'][k];p[entrada['no']]['inputs'][entrada['entrada']]=v
            semente=int(hashlib.sha256((d['id']+':'+chave).encode()).hexdigest()[:15],16)
            for no in p.values():
                if 'filename_prefix'in no['inputs']:no['inputs']['filename_prefix']='guimaraes/'+d['id']+'/'+chave
                if 'seed'in no['inputs']:no['inputs']['seed']=semente
                if 'noise_seed'in no['inputs']:no['inputs']['noise_seed']=semente
            if d['manifesto']['formato']!='vertical':
                w,h=(1280,720)if nome!='arquitetura'else(2048,1152)
                if d['manifesto']['formato']=='quadrado':w=h=min(w,h)
                for k,v in [('largura',w),('altura',h)]:
                    entrada=modelo['vinculos'][k];p[entrada['no']]['inputs'][entrada['entrada']]=v
            # Reserva em disco antes do envio. Falha ambígua nunca reenvia automaticamente.
            d['tarefas'][chave]={'enviando':True};self.salvar(d)
            from politica import validar_prompt
            pedido=self.ler_json('/prompt',validar_prompt({'prompt':p,'client_id':d['id']}))
            tarefa={'pedido':pedido['prompt_id'],'saida':modelo['saida']};d['tarefas'][chave]=tarefa;self.salvar(d)
        if not tarefa.get('pedido'):raise RuntimeError('Envio interrompido; requer conferência antes de repetir')
        inicio=time.time()
        while time.time()-inicio<1800:
            h=self.ler_json('/history/'+tarefa['pedido']).get(tarefa['pedido'])
            if h and h.get('status',{}).get('status_str')=='error':raise RuntimeError('O modelo não concluiu esta cena')
            if not h and time.time()-inicio>15:
                fila=self.ler_json('/queue')
                ids=[x[1]for x in fila.get('queue_running',[])+fila.get('queue_pending',[])]
                if tarefa['pedido']not in ids:raise RuntimeError('O motor foi reiniciado. A cena não foi reenviada; gere novamente após conferir o projeto.')
            if h and h.get('status',{}).get('completed'):
                saida=h['outputs'][tarefa['saida']];arquivos=saida.get('images')or saida.get('videos')or saida.get('gifs')
                a=arquivos[0];caminho='/'.join(filter(None,[a.get('subfolder'),a['filename']]))
                from politica import arquivo_seguro
                arquivo_seguro(caminho)
                tarefa['arquivo']=caminho;self.salvar(d);return caminho
            time.sleep(3)
        raise RuntimeError('Tempo máximo da cena excedido')
    def recuperar_camera(self,d,chave,indice,imagem):
        """Reaproveita etapa concluída da mesma edição e mesmas imagens tratadas."""
        def identidade(m):
            return {'duracao':m['duracao'],'formato':m['formato'],'simularConstrucao':m.get('simularConstrucao',False),'acabamento':m.get('acabamento','referencia'),'fontes':[{k:f.get(k,padrao)for k,padrao in [('chave',''),('prompt',''),('movimento','aproximar'),('enquadramento','preencher'),('segundos',None),('tratamento','fotoreal')]}for f in m['fontes']]}
        atual=identidade(d['manifesto']);fonte=self.raiz/'input'/imagem
        for p in sorted(self.pasta.glob('*.json')):
            if p.stem==d['id']:continue
            try:
                anterior=json.loads(p.read_text())
                if identidade(anterior['manifesto'])!=atual:continue
                tarefa=anterior.get('tarefas',{}).get(chave,{})
                tratada=self.raiz/'input'/(anterior['id']+f'-tratada-{indice}.png')
                if not tarefa.get('arquivo')or not tratada.exists()or tratada.read_bytes()!=fonte.read_bytes():continue
                arquivo=self.raiz/'output'/tarefa['arquivo']
                if arquivo.is_file():return tarefa['arquivo']
            except (OSError,ValueError,KeyError):continue
        return None
    def processar(self,d):
        m=d['manifesto'];plano=planejar(m);input=self.raiz/'input';tratadas=[]
        preservar='Convert this SketchUp architectural visualization into a professional full-frame DSLR photograph of the completed building. Replace the flat computer-rendered appearance with physically realistic materials: painted plaster with subtle surface texture, authentic timber grain, natural stone, glass reflections, natural grass blades, realistic pavement. Add soft directional daylight and believable ambient shadows. Keep the identical facade massing, roof outline, all opening positions and sizes, walls, viewpoint and framing. Preserve the design faithfully. High-end real estate architectural photography, crisp material detail, natural color grading. No text, watermark, new rooms or structural additions.'
        def etapa(texto,pct):d.update(estado='processando',etapa=texto,progresso=pct);self.salvar(d)
        for i,f in enumerate(m['fontes']):
            etapa(f'Tratando referência {i+1} de {len(m["fontes"])}',round(5+25*i/len(m['fontes'])))
            nome=d['id']+f'-fonte-{i}.png';self.copiar(f['chave'],input/nome)
            from montagem import preparar_referencia, validar_fonte_cinema
            if m.get('acabamento')=='cinema':validar_fonte_cinema(input/nome,m['formato'],f.get('enquadramento','inteiro'))
            if m.get('acabamento')=='cinema'and f.get('tratamento','preservar')=='preservar':
                preparar_referencia(input/nome,m['formato'],f.get('enquadramento','inteiro'))
                dest=d['id']+f'-tratada-{i}.png';shutil.copyfile(input/nome,input/dest);tratadas.append(dest);continue
            preparar_referencia(input/nome,m['formato'],f.get('enquadramento','preencher'))
            cache=self.raiz/'cache';cache.mkdir(parents=True,exist_ok=True)
            identidade=hashlib.sha256((f['chave']+preservar+m['formato']+'klein4b-fotografia-v1').encode()+(input/nome).read_bytes()).hexdigest()
            reutilizavel=cache/(identidade+'.png')
            if not reutilizavel.exists():
                arquivo=self.executar_fluxo(d,f'imagem-{i}','arquitetura',nome,preservar)
                temporario=cache/(identidade+'.'+d['id']+'.tmp');shutil.copyfile(self.raiz/'output'/arquivo,temporario);temporario.replace(reutilizavel)
            dest=d['id']+f'-tratada-{i}.png';shutil.copyfile(reutilizavel,input/dest);tratadas.append(dest)
        clipes=[]
        for i,c in enumerate(plano):
            etapa(f'Animando cena {i+1} de {len(plano)}',round(30+50*i/len(plano)))
            nome=tratadas[c['fonte']];final=None;fluxo='wan'
            fonte=m['fontes'][c['fonte']]
            movimento={'aproximar':'Very slow stabilized cinematic camera push in.','afastar':'Very slow stabilized cinematic camera pull back.','panorama':'Very slow stabilized lateral camera movement.','fixo':'Locked camera viewpoint, no camera movement.'}.get(fonte.get('movimento'),'Very slow stabilized cinematic camera push in.')
            texto=movimento+' Preserve every architectural line, roof, doors and windows exactly. Realistic daylight, gentle vegetation motion. No morphing, new objects, people, text or watermark.'
            if fonte.get('prompt'):texto+=' Director notes: '+fonte['prompt']
            if c['tipo']=='transformacao':
                etapa('Preparando simulação de construção',30)
                chave_obra=hashlib.sha256((m['fontes'][c['fonte']]['chave']+'klein4b-acabamento-v1').encode()+(input/nome).read_bytes()).hexdigest()
                obra_cache=self.raiz/'cache'/('obra-'+chave_obra+'.png')
                if not obra_cache.exists():
                    obra=self.executar_fluxo(d,'obra','arquitetura',nome,'A professional architectural photograph of this exact same facade during the final finishing stage of construction. Keep the identical street-level camera, lens, framing, every wall, roof, opening and overall building geometry. Keep the whole structural shell and all roofs intact. Change only surface finishes: unfinished gray plaster and exposed concrete in place of final paint and cladding, protective film on doors and a small neat stack of construction materials on the existing pavement. The building is structurally complete and awaits final finishes. Natural photographic lighting. No text or people. No elevated viewpoint, isometric view, cutaway or roof removal.')
                    shutil.copyfile(self.raiz/'output'/obra,obra_cache)
                inicio=d['id']+'-obra.png';shutil.copyfile(obra_cache,input/inicio)
                final=nome;nome=inicio;fluxo='transicao'
                texto='Locked camera architectural construction timelapse. The exact unfinished building gradually becomes the finished house in the final frame. Preserve the identical geometry, roof, all openings and perspective throughout. Smooth realistic material completion, no camera cuts, no new structures, no text.'
            etapa(f'Animando cena {i+1} de {len(plano)}',round(30+50*i/len(plano)))
            if c['tipo']=='transformacao':
                from montagem import transformar_fiel
                relativo='guimaraes/'+d['id']+'/transformacao-fiel.mp4';destino=self.raiz/'output'/relativo;destino.parent.mkdir(parents=True,exist_ok=True)
                if not destino.exists():transformar_fiel(input/nome,input/final,destino,c['segundos'],m['formato'])
                arquivo=relativo;d['tarefas'][f'video-{i}']={'arquivo':arquivo,'modo':'geometria-preservada'};self.salvar(d)
            else:
                arquivo=self.recuperar_camera(d,f'video-{i}',c['fonte'],nome) or self.executar_fluxo(d,f'video-{i}',fluxo,nome,texto,c['segundos'],final)
                d['tarefas'].setdefault(f'video-{i}',{})['arquivo']=arquivo;self.salvar(d)
            clipes.append((self.raiz/'output'/arquivo,c['segundos'],m['fontes'][c['fonte']].get('legenda',''),c['tipo']))
        etapa('Montando filme com marca e áudio',85)
        from montagem import montar, validar_entrega
        resultado=self.raiz/'output'/'producoes'/(d['id']+'.mp4');resultado.parent.mkdir(parents=True,exist_ok=True)
        montar(m,clipes,resultado,self.originais)
        d["verificacao"]=validar_entrega(resultado,m)
        d.update(estado='pronto',etapa='Filme concluído',progresso=100,fim=time.time(),arquivo='producoes/'+resultado.name,tamanho=resultado.stat().st_size);self.salvar(d)
    def ciclo(self):
        while True:
            try:
                saude=self.ler_json('/system_stats')
                if not any(g.get('type')=='cuda' for g in saude.get('devices',[])):raise RuntimeError('Motor inicializando')
                with self.trava:arquivos=set(self.pasta.glob('*.json'))|{self.caminho(id)for id in self.salvos}
                for p in sorted(arquivos):
                    with self.trava:d=copy.deepcopy(self.salvos.get(p.stem)) or json.loads(p.read_text())
                    if d['estado'] not in ['aguardando','processando']:continue
                    try:
                        self.ocupado=True;self.processar(d)
                    except Exception as e:
                        print(json.dumps({'evento':'falha-producao','id':d['id'],'tipo':type(e).__name__,'pilha':[{'arquivo':pathlib.Path(f.filename).name,'linha':f.lineno,'funcao':f.name}for f in traceback.extract_tb(e.__traceback__)]}),flush=True)
                        d.update(estado='falhou',etapa='Produção interrompida',erro=str(e) if isinstance(e,RuntimeError)else'Confira as referências e a disponibilidade do motor',fim=time.time());self.salvar(d)
                    finally:self.ocupado=False
            except Exception:pass
            time.sleep(3)
