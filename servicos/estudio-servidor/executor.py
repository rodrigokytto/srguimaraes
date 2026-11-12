"""Executor privado e finito: fontes reais, render 3D e dois MP4 verificados."""
import base64,hashlib,json,math,os,pathlib,re,subprocess,sys,time,urllib.request,urllib.parse,urllib.error,uuid
from PIL import Image,ImageDraw,ImageFont,ImageOps
ROOT=pathlib.Path(__file__).resolve().parent
TOKEN=None;TOKEN_ATE=0

def requisicao(base,path,body=None,method=None,mime='application/json'):
 global TOKEN,TOKEN_ATE
 if TOKEN_ATE<time.time()+60:
  url='http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?'+urllib.parse.urlencode({'audience':os.environ['ESTUDIO_ORIGEM'],'format':'full'})
  with urllib.request.urlopen(urllib.request.Request(url,headers={'Metadata-Flavor':'Google'}),timeout=15)as r:TOKEN=r.read().decode()
  TOKEN_ATE=time.time()+1800
 data=body if isinstance(body,bytes)else json.dumps(body).encode()if body is not None else None
 req=urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+TOKEN,'Content-Type':mime},method=method or('POST'if body is not None else'GET'))
 for tentativa in range(4):
  try:
   with urllib.request.urlopen(req,timeout=180)as r:
    b=r.read();return json.loads(b)if 'application/json'in r.headers.get('Content-Type','')and b else b
  except urllib.error.HTTPError as e:
   if e.code<500:raise RuntimeError('Processador recusou a operação: HTTP '+str(e.code))from None
   if tentativa==3:raise
  except (TimeoutError,OSError):
   if tentativa==3:raise
  time.sleep(2**tentativa)


def sintetizar_locucao(texto, destino):
 metadata = 'http://metadata.google.internal/computeMetadata/v1/'
 cabecalhos = {'Metadata-Flavor': 'Google'}
 def consultar(caminho):
  with urllib.request.urlopen(urllib.request.Request(metadata+caminho, headers=cabecalhos), timeout=10) as resposta:
   return resposta.read()
 token = json.loads(consultar('instance/service-accounts/default/token'))['access_token']
 projeto = consultar('project/project-id').decode()
 dados = {
  'input': {'text': texto},
  'voice': {'languageCode': 'pt-BR', 'name': 'pt-BR-Neural2-A'},
  'audioConfig': {'audioEncoding': 'MP3', 'speakingRate': 1.05},
 }
 pedido = urllib.request.Request(
  'https://texttospeech.googleapis.com/v1/text:synthesize',
  data=json.dumps(dados).encode(),
  headers={'Authorization': 'Bearer '+token, 'Content-Type': 'application/json', 'x-goog-user-project': projeto},
 )
 with urllib.request.urlopen(pedido, timeout=30) as resposta:
  audio = base64.b64decode(json.loads(resposta.read())['audioContent'], validate=True)
 if not audio:
  raise RuntimeError('O sintetizador não devolveu a locução')
 destino.write_bytes(audio)

def executar(args):
 r=subprocess.run([str(a)for a in args],stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=1800)
 if r.returncode:
  print('Processo de mídia interrompido: '+str(args[0])+'; código '+str(r.returncode),file=sys.stderr,flush=True)
  raise RuntimeError('Uma etapa de mídia falhou: '+str(args[0]))
 return r.stdout

def fonte(tamanho):return ImageFont.truetype(os.environ.get('ESTUDIO_FONTE','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'),max(12,round(tamanho)))
def texto(draw,t,y,w,tamanho,cor='white'):
 f=fonte(tamanho);linhas=[]
 for paragrafo in t.splitlines()or['']:
  linha=''
  for palavra in paragrafo.split():
   nova=(linha+' '+palavra).strip()
   if draw.textlength(nova,font=f)>w*.84 and linha:linhas.append(linha);linha=palavra
   else:linha=nova
  if linha:linhas.append(linha)
 for i,l in enumerate(linhas[:4]):draw.text((w/2,y+i*f.size*1.25),l,font=f,fill=cor,anchor='mt')
 return len(linhas[:4])*f.size*1.25

def marca_imagens(t,pasta,logo):
 p=t['projeto'];m=t['marca']['marca'];contatos=t['marca']['contatos'];w,h={'vertical':(1080,1920),'quadrado':(1080,1080),'horizontal':(1920,1080)}[p['formato']]
 imagem=None
 if logo and logo.exists():
  if b'<svg'in logo.read_bytes()[:500]:
   convertido=pasta/'logo.png';executar(['rsvg-convert','-w','1400','-o',convertido,logo]);logo=convertido
  imagem=Image.open(logo).convert('RGBA');imagem.thumbnail((int(w*.5),int(h*.20)),Image.Resampling.LANCZOS)
 card=Image.new('RGB',(w,h),m['cores']['primaria']);d=ImageDraw.Draw(card)
 if imagem:card.paste(imagem,((w-imagem.width)//2,int(h*.18)),imagem)
 else:texto(d,m['nomeCurto'],h*.23,w,min(w*.06,h*.035))
 texto(d,p['chamada'],h*.43,w,min(w*.063,h*.04))
 contato=contatos.get('whatsappVendas')or contatos.get('telefoneFixo')or''
 if contato:
  d.rounded_rectangle((int(w*.12),int(h*.65),int(w*.88),int(h*.75)),radius=int(w*.025),fill=m['cores']['destaque'])
  fsize=w*.046
  while fsize>12 and d.textlength(contato,font=fonte(fsize))>w*.70:fsize-=1
  d.text((w/2,h*.70),contato,font=fonte(fsize),anchor='mm',fill=m['cores']['primaria'])
 texto(d,urllib.parse.urlparse(t['marca']['urlPublica']).hostname or'',h*.82,w,w*.029)
 texto(d,m.get('creci',''),h*.88,w,w*.027)
 card.save(pasta/'encerramento.png')
 return w,h,imagem

def produzir(t,pasta,baixar,progresso):
 pasta.mkdir(parents=True,exist_ok=True);p=t['projeto'];arquivos={}
 for a in p['ativos']:
  uuid.UUID(a['id']);destino=pasta/(a['id']+'.bin');baixar(a['id'],destino);arquivos[a['id']]=destino
 logo=pasta/'logo-origem'
 try:baixar('logo',logo)
 except (OSError,RuntimeError):logo=None
 progresso(2,'Referências privadas recebidas no executor')
 w,h,logotipo=marca_imagens(t,pasta,logo)
 progresso(3,'Marca e encerramento preparados')
 candidatos=[a for a in p['ativos']if a['tipo']=='modelo'or re.search(r'\.skp(?:\s+\d+)?$',a['nome'],re.I)]
 modelo=candidatos[-1]if candidatos else None
 def tomadas(duracao):
  if modelo and duracao in (23,47):
   return 4 if duracao==23 else 8
  return max(3,math.ceil((duracao-4)/8))
 n=max(tomadas(v['duracao']) for v in t['variantes']);quadros=12 if modelo else 36
 simular=bool(modelo and p.get('edicao',{}).get('simularConstrucao',p['objetivo']in['projeto','obra']))
 if modelo:
  glb=arquivos[modelo['id']]
  if modelo['tipo']=='modelo':
   import shutil
   nativo=pasta/'modelo.glb';shutil.copyfile(glb,nativo);glb=nativo
  if modelo['tipo']!='modelo':
   convertido=pasta/'modelo.glb';executar(['node',ROOT/'skp_para_glb.mjs',glb,convertido]);glb=convertido
  cfg=pasta/'render.json';cfg.write_text(json.dumps({'dimensoes':[w,h],'cenas':n,'quadros':quadros,'amostras':10,'construcao':simular,'laser':p.get('edicao',{}).get('efeitoVisual','laser-scan')=='laser-scan'}))
  comando=['blender','-b','--python-exit-code','1','--python',ROOT/'render_modelo.py','--',glb,pasta/'quadros',cfg]
  processo=subprocess.Popen([str(a)for a in comando],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
  for linha in processo.stdout:
   if 'render_modelo.py' in linha and ', line ' in linha:
    numero=re.search(r', line (\d+)',linha)
    if numero:print('Falha no renderizador, linha '+numero.group(1),file=sys.stderr,flush=True)
   if linha.startswith('ESTUDIO_QUADRO='):
    atual,total=map(int,linha.strip().split('=')[1].split('/'))
    if atual%6==0:progresso(5+int(atual/total*60),'Renderizando construção ilustrativa e navegação no modelo')
  if processo.wait()!=0:raise RuntimeError('O renderizador não concluiu a geometria enviada')
 fontes=[]
 for cena in p['cenas']:
  a=next((a for a in p['ativos']if a['id']==cena['ativoId']and a['tipo']in['imagem','video']),None)
  if a:fontes.append((arquivos[a['id']],a['tipo'],cena.get('legenda','')))
 if not modelo and not fontes:
  for a in p['ativos']:
   if a['tipo']=='imagem':fontes.append((arquivos[a['id']],'imagem','Referência enviada'))
   elif a['nome'].lower().endswith('.pdf'):
    prefixo=pasta/('pdf-'+a['id']);executar(['pdftoppm','-f','1','-l','12','-scale-to','1920','-png',arquivos[a['id']],prefixo])
    fontes.extend((f,'imagem','Planta enviada · sem navegação 3D')for f in sorted(pasta.glob(prefixo.name+'-*.png')))
 if not modelo and not fontes:raise RuntimeError('Nenhuma referência visual pôde ser preparada')
 voz_automatica=None
 if p.get('videoImovelAutomatico'):
  progresso(65,'Gerando locução em português')
  voz_automatica=pasta/'locucao-imovel.mp3'
  sintetizar_locucao(p['narracao'],voz_automatica)
 resultados=[]
 for v in t['variantes']:
  dur=v['duracao'];cenas=len(fontes) if voz_automatica else tomadas(dur);totalframes=(dur-4)*30;clipes=[]
  for i in range(cenas):
   if modelo and dur==23 and n==8:
    indice=(0,3,5,7)[i]
   else:
    indice=round(i*(n-1)/max(1,cenas-1)) if modelo else i
   frames=totalframes//cenas+(i<totalframes%cenas);seg=frames/30;destino=pasta/f'{v["id"]}-{i}.mp4';clipes.append(destino)
   over=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(over)
   if logotipo:
    canto=logotipo.copy();canto.thumbnail((int(w*.20),int(h*.08)),Image.Resampling.LANCZOS);over.alpha_composite(canto,(int(w*.75),int(h*.035)))
   legenda=('Construção ilustrativa do modelo'if simular and indice==0 else'Navegação pela geometria enviada')if modelo else fontes[i%len(fontes)][2]
   d.rectangle((0,int(h*.86),w,h),fill=(10,23,32,190));texto(d,legenda,h*.89,w,w*.034);texto(d,'Perspectiva ilustrativa · confira o projeto original'if modelo else p['titulo'],h*.96,w,min(w*.018,h*.017))
   overlay=pasta/f'legenda-{v["id"]}-{i}.png';over.save(overlay)
   if modelo:
    entrada=['-framerate',str(quadros/seg),'-i',str(pasta/'quadros'/f'cena_{indice:02d}'/'quadro_%04d.png')]
    filtro=f'[0:v]tpad=stop_mode=clone:stop_duration=1,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1,setsar=1[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]'
   else:
    origem,tipo,_=fontes[i%len(fontes)];entrada=(['-loop','1']if tipo=='imagem'else['-stream_loop','-1'])+['-i',str(origem)]
    enquadramento=f'scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x15232d,setsar=1'
    if tipo=='imagem':enquadramento+=f",zoompan=z='min(zoom+0.00012,1.025)':d={frames}:s={w}x{h}:fps=30"
    filtro=f'[0:v]{enquadramento},fps=30[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]'
   executar(['ffmpeg','-v','error','-y',*entrada,'-loop','1','-i',overlay,'-filter_complex',filtro,'-map','[v]','-frames:v',str(frames),'-an','-c:v','libx264','-preset','fast','-crf','18','-threads','8','-video_track_timescale','30000',destino])
   progresso(67+int((i+1)/cenas*20),f'Compondo versão de {dur} segundos')
  card=pasta/f'card-{v["id"]}.mp4';executar(['ffmpeg','-v','error','-y','-loop','1','-i',pasta/'encerramento.png','-frames:v','120','-r','30','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-threads','8','-video_track_timescale','30000',card]);clipes.append(card)
  lista=pasta/f'lista-{v["id"]}.txt';lista.write_text(''.join("file '"+str(f)+"'\n"for f in clipes))
  audio=['-f','lavfi','-i',f'anullsrc=r=48000:cl=stereo:d={dur}'];filtros=[];idx=1
  musica=p.get('musicaId')if p.get('trilha')=='arquivo'else None;voz=voz_automatica or arquivos.get(p.get('vozId'))
  if musica:
   audio+=['-stream_loop','-1','-i',arquivos[musica]];filtros.append(f'[{idx+1}:a]volume={float(p.get("volumeMusica",.18))*(.45 if voz else 1)}[musica]');idx+=1
  elif p.get('trilha')=='original':
   audio+=['-f','lavfi','-i',f'aevalsrc=0.10*sin(2*PI*220*t)+0.06*sin(2*PI*330*t)+0.04*sin(2*PI*440*t):s=48000:d={dur}'];filtros.append(f'[{idx+1}:a]volume={float(p.get("volumeMusica",.18))*(.45 if voz else 1)}[musica]');idx+=1
  if voz:
   audio+=['-i',voz]
   duracao_voz=float(executar(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',voz])) if voz_automatica else 0
   ajuste=f'atempo={max(1,duracao_voz/(dur-.5)):.6f},' if voz_automatica else ''
   filtros.append(f'[{idx+1}:a]{ajuste}apad[voz]')
  canais='[1:a]'+('[musica]'if musica or p.get('trilha')=='original'else'')+('[voz]'if voz else'');qtd=1+int(bool(musica or p.get('trilha')=='original'))+int(bool(voz));filtros.append(f'{canais}amix=inputs={qtd}:duration=first:normalize=0,alimiter=limit=0.95[a]')
  mp4=pasta/(v['id']+'.mp4');executar(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lista,*audio,'-filter_complex',';'.join(filtros),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(dur),'-movflags','+faststart',mp4])
  executar(['ffmpeg','-v','error','-i',mp4,'-f','null','-'])
  probe=json.loads(executar(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',mp4]));video=next(s for s in probe['streams']if s['codec_type']=='video');aud=next(s for s in probe['streams']if s['codec_type']=='audio')
  dados={'sha256':hashlib.sha256(mp4.read_bytes()).hexdigest(),'largura':video['width'],'altura':video['height'],'quadros':int(video['nb_read_frames']),'fps':30,'duracao':float(probe['format']['duration']),'codec':video['codec_name'],'audio':aud['codec_name']}
  if dados['quadros']!=dur*30 or video['r_frame_rate']!='30/1' or dados['codec']!='h264' or dados['audio']!='aac' or abs(dados['duracao']-dur)>.04:raise RuntimeError('A validação técnica não passou')
  resultados.append((v,mp4,dados))
 return resultados

def main():
 origem=os.environ['ESTUDIO_ORIGEM'];u=urllib.parse.urlparse(origem)
 if u.scheme!='https'or u.path not in['','/']or u.query or u.fragment or u.username:raise RuntimeError('Origem do executor inválida')
 ids=[str(uuid.UUID(os.environ[k]))for k in['ESTUDIO_TENANT','ESTUDIO_EMPRESA','ESTUDIO_TRABALHO']];base=origem.rstrip('/')+'/api/estudio/executor/'+'/'.join(ids)
 trabalho=requisicao(base,'/assumir',{'execucao':os.environ.get('CLOUD_RUN_EXECUTION','local-'+str(uuid.uuid4()))})
 pasta=pathlib.Path(os.environ.get('ESTUDIO_DIR','/trabalho'))/ids[-1]
 def baixar(id,destino):destino.write_bytes(requisicao(base,'/logo'if id=='logo'else'/arquivos/'+id))
 def progresso(pct,etapa):requisicao(base,'/progresso',{'progresso':pct,'etapa':etapa})
 try:
  for variante,mp4,dados in produzir(trabalho,pasta,baixar,progresso):
   bytes=mp4.read_bytes();passo=8*1024*1024;total=math.ceil(len(bytes)/passo)
   if total>20:raise RuntimeError('Filme acima de 160 MB')
   for i in range(total):requisicao(base,f'/variantes/{variante["id"]}/partes/{i}?total={total}',bytes[i*passo:(i+1)*passo],method='PUT',mime='application/octet-stream')
   requisicao(base,f'/variantes/{variante["id"]}/concluir',dados)
  requisicao(base,'/concluir',{})
  print('Produção concluída e verificada.',flush=True)
 except Exception as erro:
  print('Etapa interrompida: '+type(erro).__name__+': '+str(erro)[:180],file=sys.stderr,flush=True)
  try:requisicao(base,'/progresso',{'progresso':0,'etapa':'Produção interrompida','erro':'O processador não confirmou todas as etapas. Os originais e o vídeo anterior foram preservados; revise as fontes e tente novamente.'})
  except Exception:pass
  print('Produção interrompida; consulte o estado no Estúdio.',file=sys.stderr,flush=True);raise SystemExit(1)

if __name__=='__main__':main()
