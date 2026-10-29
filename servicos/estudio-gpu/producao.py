"""Produção privada e persistente: geometria de referência, clipes curtos e montagem final."""
import copy
import hashlib
import json
import math
import pathlib
import re
import shutil
import subprocess
import threading
import time
import uuid

UUID=r'[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}'
CHAVE=re.compile(rf'{UUID}/{UUID}/{UUID}/{UUID}')

def validar_manifesto(m):
    if not isinstance(m,dict) or not re.fullmatch(UUID,str(m.get('id',''))):raise ValueError('Identificador inválido')
    if type(m.get('duracao'))is not int or not 20<=m['duracao']<=120:raise ValueError('Duração inválida')
    if m.get('formato')not in ['vertical','horizontal','quadrado']:raise ValueError('Formato inválido')
    fontes=m.get('fontes',[])
    if not 1<=len(fontes)<=9:raise ValueError('Selecione de uma a nove referências')
    for f in fontes:
        if not isinstance(f,dict) or not CHAVE.fullmatch(f.get('chave','')) or len(f.get('legenda',''))>180 or len(f.get('prompt',''))>2500:raise ValueError('Referência inválida')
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
    duracao=m['duracao']-4
    tempos=[5,5,6,3] if duracao==19 else []
    if not tempos:
        n=math.ceil(duracao/6);base=duracao//n;resto=duracao%n
        tempos=[base+(i<resto) for i in range(n)]
    fontes=m['fontes']
    return [{'segundos':s,'fonte':min([0,0,2,1][i],len(fontes)-1) if m['duracao']==23 else (0 if i<2 else (i-1)%len(fontes)),'tipo':'transformacao' if i==0 and m.get('simularConstrucao')else 'camera'}for i,s in enumerate(tempos)]

class Produtor:
    def __init__(self,raiz,originais,ler_json):
        self.raiz=pathlib.Path(raiz);self.originais=pathlib.Path(originais);self.ler_json=ler_json
        self.pasta=self.raiz/'producoes';self.pasta.mkdir(parents=True,exist_ok=True)
        self.trava=threading.Lock();self.ocupado=False
    def caminho(self,id):
        if not re.fullmatch(UUID,id):raise ValueError('Identificador inválido')
        return self.pasta/(id+'.json')
    def salvar(self,d):
        p=self.caminho(d['id']);t=p.with_suffix('.'+uuid.uuid4().hex+'.tmp');t.write_text(json.dumps(d,ensure_ascii=False));t.replace(p)
    def consultar(self,id):
        p=self.caminho(id)
        if not p.exists():return None
        d=json.loads(p.read_text())
        return {k:d[k]for k in ['id','estado','etapa','progresso','inicio','fim','erro','arquivo','tamanho']if k in d}
    def criar(self,m):
        validar_manifesto(m);assinatura=hashlib.sha256(json.dumps(m,sort_keys=True).encode()).hexdigest();p=self.caminho(m['id'])
        with self.trava:
            if p.exists():
                d=json.loads(p.read_text())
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
            modelo=json.loads((pathlib.Path(__file__).resolve().parent/'fluxos'/(nome+'.json')).read_text());p=copy.deepcopy(modelo['prompt'])
            valores={'imagem':imagem,'texto':texto,'quadros':4*math.ceil(segundos*24/4)+1}
            if final:valores['imagemFinal']=final
            for k,v in valores.items():
                if k in modelo['vinculos']:
                    entrada=modelo['vinculos'][k];p[entrada['no']]['inputs'][entrada['entrada']]=v
            semente=int(hashlib.sha256((d['id']+':'+chave).encode()).hexdigest()[:15],16)
            for no in p.values():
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
            if h and h.get('status',{}).get('completed'):
                saida=h['outputs'][tarefa['saida']];arquivos=saida.get('images')or saida.get('videos')or saida.get('gifs')
                a=arquivos[0];caminho='/'.join(filter(None,[a.get('subfolder'),a['filename']]))
                from politica import arquivo_seguro
                arquivo_seguro(caminho)
                tarefa['arquivo']=caminho;self.salvar(d);return caminho
            time.sleep(3)
        raise RuntimeError('Tempo máximo da cena excedido')
    def processar(self,d):
        m=d['manifesto'];plano=planejar(m);input=self.raiz/'input';tratadas=[]
        preservar='Photorealistic architectural visualization of this exact building. Preserve all facade geometry, roof outline, openings, wall positions, camera viewpoint and existing landscaping. Improve only realistic materials and soft natural lighting. No new rooms, windows, furniture or structures. No text or watermark.'
        def etapa(texto,pct):d.update(estado='processando',etapa=texto,progresso=pct);self.salvar(d)
        for i,f in enumerate(m['fontes']):
            etapa(f'Tratando referência {i+1} de {len(m["fontes"])}',round(5+25*i/len(m['fontes'])))
            nome=d['id']+f'-fonte-{i}.png';self.copiar(f['chave'],input/nome)
            cache=self.raiz/'cache';cache.mkdir(parents=True,exist_ok=True)
            identidade=hashlib.sha256((f['chave']+preservar+m['formato']+'qwen2509-lightning-v1').encode()+(input/nome).read_bytes()).hexdigest()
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
                obra=self.executar_fluxo(d,'obra','arquitetura',nome,'Create an illustrative unfinished construction version of this exact house from the same locked camera viewpoint. Preserve exactly the footprint, all walls, roof shape, openings and perspective. Exposed unfinished plaster and concrete, sparse construction materials, no people, no text. Do not change any geometry.')
                inicio=d['id']+'-obra.png';shutil.copyfile(self.raiz/'output'/obra,input/inicio)
                final=nome;nome=inicio;fluxo='transicao'
                texto='Locked camera architectural construction timelapse. The exact unfinished building gradually becomes the finished house in the final frame. Preserve the identical geometry, roof, all openings and perspective throughout. Smooth realistic material completion, no camera cuts, no new structures, no text.'
            arquivo=self.executar_fluxo(d,f'video-{i}',fluxo,nome,texto,c['segundos'],final)
            clipes.append((self.raiz/'output'/arquivo,c['segundos'],m['fontes'][c['fonte']].get('legenda','')))
        etapa('Montando filme com marca e áudio',85)
        from montagem import montar
        resultado=self.raiz/'output'/'producoes'/(d['id']+'.mp4');resultado.parent.mkdir(parents=True,exist_ok=True)
        montar(m,clipes,resultado,self.originais)
        d.update(estado='pronto',etapa='Filme concluído',progresso=100,fim=time.time(),arquivo='producoes/'+resultado.name,tamanho=resultado.stat().st_size);self.salvar(d)
    def ciclo(self):
        while True:
            try:
                saude=self.ler_json('/system_stats')
                if not any(g.get('type')=='cuda' for g in saude.get('devices',[])):raise RuntimeError('Motor inicializando')
                for p in sorted(self.pasta.glob('*.json')):
                    d=json.loads(p.read_text())
                    if d['estado'] not in ['aguardando','processando']:continue
                    try:self.processar(d)
                    except Exception as e:
                        d.update(estado='falhou',etapa='Produção interrompida',erro=str(e) if isinstance(e,RuntimeError)else'Confira as referências e a disponibilidade do motor',fim=time.time());self.salvar(d)
            except Exception:pass
            time.sleep(3)
