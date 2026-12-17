"""Executor privado e finito: fontes reais, render 3D e dois MP4 verificados."""
import base64,hashlib,json,math,os,pathlib,re,subprocess,sys,time,urllib.request,urllib.parse,urllib.error,uuid
from PIL import Image,ImageColor,ImageDraw,ImageFont,ImageOps
from acabamento_tour import distribuir_falas,enquadrar_foto
ROOT=pathlib.Path(__file__).resolve().parent
TOKEN=None;TOKEN_ATE=0

# A interpolação precisa de quadros posteriores ao corte. Complete pela cadência
# de origem, pois um segundo pode equivaler a só um quadro em tomadas longas.
FILTRO_MOVIMENTO_3D = 'tpad=stop_mode=clone:stop=3,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1,setsar=1'

def requisicao(base,path,body=None,method=None,mime='application/json'):
 global TOKEN,TOKEN_ATE
 if TOKEN_ATE<time.time()+60:
  audiencia=os.getenv('ESTUDIO_AUDIENCIA') or os.environ['ESTUDIO_ORIGEM']
  url='http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?'+urllib.parse.urlencode({'audience':audiencia,'format':'full'})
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

def marca_imagens(t,pasta,logo,cinema):
 p=t['projeto'];m=t['marca']['marca'];contatos=t['marca']['contatos'];w,h={'vertical':(1080,1920),'quadrado':(1080,1080),'horizontal':(1920,1080)}[p['formato']]
 imagem=None
 if logo and logo.exists():
  if b'<svg'in logo.read_bytes()[:500]:
   convertido=pasta/'logo.png';executar(['rsvg-convert','-w','1400','-o',convertido,logo]);logo=convertido
  imagem=Image.open(logo).convert('RGBA');imagem.thumbnail((int(w*.5),int(h*.20)),Image.Resampling.LANCZOS)
 card=Image.new('RGB',(w,h),m['cores']['primaria']);d=ImageDraw.Draw(card)
 if cinema:
  azul=ImageColor.getrgb(m['cores']['primaria'])[:3]
  for y in range(h):
   f=y/max(1,h-1)
   cor=tuple(round(a*(1-f)+b*f) for a,b in zip((10,29,46),azul))
   d.line((0,y,w,y),fill=cor)
  d.line((int(w*.38),int(h*.52),int(w*.62),int(h*.52)),fill=m['cores']['primaria'],width=5)
 if imagem:card.paste(imagem,((w-imagem.width)//2,int(h*.18)),imagem)
 else:texto(d,m['nomeCurto'],h*.23,w,min(w*.06,h*.035))
 texto(d,p['chamada'],h*.43,w,min(w*.063,h*.04))
 contato=contatos.get('whatsappVendas')or contatos.get('telefoneFixo')or''
 if contato:
  d.rounded_rectangle((int(w*.12),int(h*.65),int(w*.88),int(h*.75)),radius=int(w*.025),fill=(10,29,46) if cinema else m['cores']['destaque'],outline=m['cores']['primaria'] if cinema else None,width=3)
  if cinema:
   numero=re.sub(r'\D','',contato)
   if len(numero) in (12,13) and numero.startswith('55'):
    contato=f'({numero[2:4]}) {numero[4:-4]}-{numero[-4:]}'
   contato=('WhatsApp ' if contatos.get('whatsappVendas') else 'Telefone ')+contato
  fsize=w*.046
  while fsize>12 and d.textlength(contato,font=fonte(fsize))>w*.70:fsize-=1
  d.text((w/2,h*.70),contato,font=fonte(fsize),anchor='mm',fill='white' if cinema else m['cores']['primaria'])
 texto(d,urllib.parse.urlparse(t['marca']['urlPublica']).hostname or'',h*.82,w,w*.029)
 texto(d,m.get('creci',''),h*.88,w,w*.027)
 card.save(pasta/'encerramento.png')
 return w,h,imagem

def sobrepor_legendas(pasta, variante, falas, ritmo, w, h, azul):
 filtros=[];video='0:v'
 for i,fala in enumerate(falas):
  imagem=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(imagem)
  tam=min(w*.038,h*.038);y=h*.785
  altura=texto(d,fala['texto'],y,w,tam)
  d.rounded_rectangle((int(w*.045),int(y-tam*.55),int(w*.955),int(y+altura+tam*.32)),radius=18,fill=(10,29,46,224))
  d.rectangle((int(w*.054),int(y-tam*.25),int(w*.061),int(y+altura)),fill=azul)
  texto(d,fala['texto'],y,w,tam)
  arquivo=pasta/f'fala-{variante}-{i}.png';imagem.save(arquivo)
  filtros.append(f"movie='{arquivo}'[fala{i}]")
  ini=fala['inicio']/ritmo;fim=fala['fim']/ritmo
  filtros.append(f"[{video}][fala{i}]overlay=enable='between(t,{ini:.3f},{fim:.3f})'[vt{i}]")
  video=f'vt{i}'
 return filtros, f'[{video}]'

def preparar_locucao(t, pasta, obter_locucao):
 p = t['projeto']
 edicao = p.get('edicao', {})
 voz_nome = edicao.get('vozNeural') or 'francisca'
 destino = pasta / 'locucao.wav'
 if t.get('locucaoNaApi'):
  dados = obter_locucao()
  destino.write_bytes(base64.b64decode(dados['wav'], validate=True))
  destino.with_suffix('.json').write_text(json.dumps(dados['falas'], ensure_ascii=False), encoding='utf-8')
 else:
  roteiro = p.get('narracao', '').strip() or f"Confira as imagens deste projeto. Para saber mais, fale com {t['marca']['marca']['nomeCurto']}."
  texto_voz = pasta / 'locucao.txt'
  texto_voz.write_text(roteiro, encoding='utf-8')
  executar([os.environ.get('ESTUDIO_PYTHON_VOZ', '/opt/estudio-voz/bin/python'),
    ROOT / 'locucao.py', texto_voz, destino, f'--voz={voz_nome}',
    f'--velocidade={edicao.get("velocidadeVoz", 1.0)}', *(['--tour'] if edicao.get('tourCinema') else [])])
 duracao = float(executar(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', destino]))
 return destino, duracao

def produzir(t,pasta,baixar,progresso,obter_locucao=None):
 pasta.mkdir(parents=True,exist_ok=True);p=t['projeto'];arquivos={}
 fontes_do_tour=None
 if p.get('imovelId') and p.get('edicao',{}).get('tourCinema') and p['cenas']:
  fontes_do_tour={c['ativoId'] for c in p['cenas']}|{p.get('musicaId'),p.get('vozId')}
 for a in p['ativos']:
  if fontes_do_tour is not None and a['id'] not in fontes_do_tour and a['tipo'] not in ('modelo','original'):continue
  uuid.UUID(a['id']);destino=pasta/(a['id']+'.bin');baixar(a['id'],destino);arquivos[a['id']]=destino
 logo=pasta/'logo-origem'
 try:baixar('logo',logo)
 except (OSError,RuntimeError):logo=None
 progresso(2,'Referências privadas recebidas no executor')
 cinema_marca=bool(p.get('imovelId') and p.get('edicao',{}).get('tourCinema'))
 azul=ImageColor.getrgb(t['marca']['marca']['cores']['primaria'])[:3]
 cor_transicao='0x%02x%02x%02x'%azul
 w,h,logotipo=marca_imagens(t,pasta,logo,cinema_marca)
 trilha_marca=None
 if cinema_marca and p.get('trilha')=='marca' and t.get('site')=='guimaraes':
  trilha_marca=pasta/'trilha-marca.mp3'
  try:baixar('trilha-marca',trilha_marca)
  except (OSError,RuntimeError):trilha_marca=None
 progresso(3,'Marca e encerramento preparados')
 candidatos=[a for a in p['ativos']if a['tipo']=='modelo'or re.search(r'\.skp(?:\s+\d+)?$',a['nome'],re.I)]
 modelo=candidatos[-1]if candidatos else None
 voz = arquivos.get(p.get('vozId'))
 edicao = p.get('edicao', {})
 voz_automatica = not voz and edicao.get('narracaoAutomatica') and edicao.get('vozNeural') != 'nenhuma'
 if voz_automatica:
  progresso(4, 'Gerando locução em português brasileiro')
  voz, duracao_voz = preparar_locucao(t, pasta, obter_locucao)
 def tomadas(duracao):
  if modelo and duracao in (23,47):
   return 4 if duracao==23 else 8
  return max(3,math.ceil((duracao-4)/8))
 n=max(tomadas(v['duracao']) for v in t['variantes'])
 quadros=12 if modelo else 36
 # Originais grandes renderizam menos quadros de origem e mantêm Full HD e a interpolação a 30 fps.
 if modelo and modelo['tipo']=='original' and modelo['tamanho']>24*1024*1024:
  quadros=8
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
   if a['tipo']=='imagem' and a['id'] in arquivos:fontes.append((arquivos[a['id']],'imagem','Referência enviada'))
   elif a['nome'].lower().endswith('.pdf'):
    prefixo=pasta/('pdf-'+a['id']);executar(['pdftoppm','-f','1','-l','12','-scale-to','1920','-png',arquivos[a['id']],prefixo])
    fontes.extend((f,'imagem','Planta enviada · sem navegação 3D')for f in sorted(pasta.glob(prefixo.name+'-*.png')))
 if not modelo and not fontes:raise RuntimeError('Nenhuma referência visual pôde ser preparada')
 resultados=[]
 for v in t['variantes']:
  dur=v['duracao']
  tour_fotos=bool(not modelo and p.get('imovelId') and p.get('edicao',{}).get('narracaoAutomatica'))
  cenas=min(len(fontes),4 if dur==23 else 8) if tour_fotos else tomadas(dur)
  cinema=tour_fotos and p.get('edicao',{}).get('tourCinema')
  totalframes=(dur-4)*30;clipes=[]
  for i in range(cenas):
   if modelo and dur==23 and n==8:
    indice=(0,3,5,7)[i]
   else:
    indice=round(i*(n-1)/max(1,cenas-1)) if modelo else i
    if tour_fotos:indice=round(i*(len(fontes)-1)/max(1,cenas-1))
   frames=totalframes//cenas+(i<totalframes%cenas);seg=frames/30;destino=pasta/f'{v["id"]}-{i}.mp4';clipes.append(destino)
   over=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(over)
   if logotipo and not cinema:
    canto=logotipo.copy();canto.thumbnail((int(w*.20),int(h*.08)),Image.Resampling.LANCZOS);over.alpha_composite(canto,(int(w*.75),int(h*.035)))
   legenda=('Construção ilustrativa do modelo'if simular and indice==0 else'Navegação pela geometria enviada')if modelo else fontes[indice%len(fontes)][2]
   if cinema:
    legenda=(legenda or p['titulo']) if i==0 else legenda
    if legenda:
     d.rounded_rectangle((int(w*.06),int(h*.10),int(w*.94),int(h*.154)),radius=24,fill=(10,23,32,182))
     d.rectangle((int(w*.075),int(h*.111),int(w*.082),int(h*.143)),fill=azul)
     texto(d,legenda,h*.115,w,w*.034)
   else:
    d.rectangle((0,int(h*.86),w,h),fill=(10,23,32,190));texto(d,legenda,h*.89,w,w*.034);texto(d,'Perspectiva ilustrativa · confira o projeto original'if modelo else p['titulo'],h*.96,w,min(w*.018,h*.017))
   overlay=pasta/f'legenda-{v["id"]}-{i}.png';over.save(overlay)
   if modelo:
    entrada=['-framerate',str(quadros/seg),'-i',str(pasta/'quadros'/f'cena_{indice:02d}'/'quadro_%04d.png')]
    filtro=f'[0:v]{FILTRO_MOVIMENTO_3D}[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]'
   else:
    origem,tipo,_=fontes[indice%len(fontes)];entrada=(['-loop','1']if tipo=='imagem'else['-stream_loop','-1'])+['-i',str(origem)]
    enquadramento=f'scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x15232d,setsar=1'
    if tipo=='imagem' and cinema:
     composto=pasta/f'foto-{v["id"]}-{i}.png'
     enquadrar_foto(origem,composto,(w,h),(10,29,46))
     entrada=['-i',str(composto)]
     easing=f'(1-cos(PI*on/{max(1,frames-1)}))/2'
     zoom=f'1+.025*{easing}' if i%2==0 else f'1.025-.025*{easing}'
     enquadramento=f"scale={w*2}:{h*2},zoompan=z='{zoom}':x='(iw-iw/zoom)*.5':y='(ih-ih/zoom)*.5':d={frames}:s={w}x{h}:fps=30,setsar=1"
     enquadramento+=f",fade=t=in:d=0.16:color={cor_transicao},fade=t=out:st={max(0,seg-.16):.3f}:d=0.16:color={cor_transicao}"
    elif tipo=='imagem':enquadramento+=f",zoompan=z='min(zoom+0.00012,1.025)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={frames}:s={w}x{h}:fps=30"
    filtro=f'[0:v]{enquadramento},fps=30[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]'
   executar(['ffmpeg','-v','error','-y',*entrada,'-loop','1','-i',overlay,'-filter_complex',filtro,'-map','[v]','-frames:v',str(frames),'-an','-c:v','libx264','-preset','fast','-crf','18','-threads','8','-video_track_timescale','30000',destino])
   progresso(67+int((i+1)/cenas*20),f'Compondo versão de {dur} segundos')
  card=pasta/f'card-{v["id"]}.mp4';executar(['ffmpeg','-v','error','-y','-loop','1','-i',pasta/'encerramento.png','-frames:v','120','-r','30','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-threads','8','-video_track_timescale','30000',card]);clipes.append(card)
  lista=pasta/f'lista-{v["id"]}.txt';lista.write_text(''.join("file '"+str(f)+"'\n"for f in clipes))
  audio=['-f','lavfi','-i',f'anullsrc=r=48000:cl=stereo:d={dur}'];filtros=[];idx=1
  musica=p.get('musicaId')if p.get('trilha')=='arquivo'else None
  if musica or (cinema and trilha_marca):
   audio+=['-stream_loop','-1','-i',arquivos[musica] if musica else trilha_marca]
  elif p.get('trilha')=='original':
   audio+=['-f','lavfi','-i',f'aevalsrc=0.10*sin(2*PI*220*t)+0.06*sin(2*PI*330*t)+0.04*sin(2*PI*440*t):s=48000:d={dur}']
  tem_trilha=bool(musica or (cinema and trilha_marca) or p.get('trilha')=='original')
  if tem_trilha:
   # O ajuste padrão de 18% usa uma base de -18 LUFS. O controle ainda permite silenciar.
   volume=float(p.get('volumeMusica',.18))/.18*(.45 if voz else 1)
   nivel=-29 if cinema and trilha_marca and not musica else -18
   filtros.append(f'[{idx+1}:a]atrim=duration={dur},loudnorm=I={nivel}:TP=-2:LRA=7,aresample=48000,volume={volume},afade=t=out:st={dur-1}:d=1[musica]')
   idx+=1
  ritmo=1
  tempos_voz=pasta/'locucao.json'
  falas=json.loads(tempos_voz.read_text(encoding='utf-8')) if cinema and voz_automatica and tempos_voz.exists() else []
  faixa=voz
  if falas:
   faixa,falas=distribuir_falas(voz,pasta/f'voz-{v["id"]}.wav',falas,dur)
  if faixa:
   audio+=['-i',faixa]
   ajustes=''
   if voz_automatica:
    ritmo=max(1,duracao_voz/(dur-1)) if faixa==voz else 1
    if ritmo>1.25:raise RuntimeError('Encurte a narração para caber no corte de '+str(dur)+' segundos')
    ajustes=f'atempo={max(1,ritmo):.3f},highpass=f=85,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,'
   filtros.append(f'[{idx+1}:a]{ajustes}apad[voz]')
  canais='[1:a]'+('[musica]'if tem_trilha else'')+('[voz]'if voz else'');qtd=1+int(tem_trilha)+int(bool(voz));filtros.append(f'{canais}amix=inputs={qtd}:duration=first:normalize=0,alimiter=limit=0.89:level=0[a]')
  mp4=pasta/(v['id']+'.mp4')
  video_opts=['-c:v','copy'];video_map='0:v'
  if falas and p.get('edicao',{}).get('legendas'):
   overlays,video_map=sobrepor_legendas(pasta,v['id'],falas,ritmo,w,h,azul)
   filtros.extend(overlays)
   video_opts=['-c:v','libx264','-preset','fast','-crf','17','-threads','8']
  executar(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lista,*audio,'-filter_complex',';'.join(filtros),'-map',video_map,'-map','[a]',*video_opts,'-c:a','aac','-b:a','192k','-t',str(dur),'-movflags','+faststart',mp4])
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
 def baixar(id,destino):destino.write_bytes(requisicao(base,'/'+id if id in ('logo','trilha-marca') else '/arquivos/'+id))
 def progresso(pct,etapa):requisicao(base,'/progresso',{'progresso':pct,'etapa':etapa})
 try:
  for variante,mp4,dados in produzir(trabalho,pasta,baixar,progresso,lambda: requisicao(base,'/locucao')):
   bytes=mp4.read_bytes();passo=8*1024*1024;total=math.ceil(len(bytes)/passo)
   if total>20:raise RuntimeError('Filme acima de 160 MB')
   for i in range(total):requisicao(base,f'/variantes/{variante["id"]}/partes/{i}?total={total}',bytes[i*passo:(i+1)*passo],method='PUT',mime='application/octet-stream')
   requisicao(base,f'/variantes/{variante["id"]}/concluir',dados)
  requisicao(base,'/concluir',{})
  print('Produção concluída e verificada.',flush=True)
 except Exception as erro:
  print('Etapa interrompida: '+type(erro).__name__+': '+str(erro)[:180],file=sys.stderr,flush=True)
  mensagem='O processador não confirmou todas as etapas. Revise as fontes e tente novamente.'
  if str(erro).startswith('Encurte a narração'):mensagem=str(erro)
  try:requisicao(base,'/progresso',{'progresso':0,'etapa':'Produção interrompida','erro':mensagem})
  except Exception:pass
  print('Produção interrompida; consulte o estado no Estúdio.',file=sys.stderr,flush=True);raise SystemExit(1)

if __name__=='__main__':main()
