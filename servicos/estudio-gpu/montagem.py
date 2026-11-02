"""Montagem do filme no serviço GPU, com arquivos e textos privados locais."""
import math
import json
import os
import pathlib
import re
import subprocess
import wave
from array import array


def executar(args):
    r=subprocess.run(args,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=600)
    if r.returncode:raise RuntimeError('A montagem de vídeo não foi concluída')


def validar_fonte_cinema(caminho,formato,enquadramento):
    """Inspeciona o original antes de qualquer ampliação ou inferência."""
    from PIL import Image,ImageOps
    w,h={'vertical':(1080,1920),'horizontal':(1920,1080),'quadrado':(1080,1080)}[formato]
    with Image.open(caminho)as imagem:
        iw,ih=ImageOps.exif_transpose(imagem).size
    escala=max(w/iw,h/ih)if enquadramento=='preencher'else min(w/iw,h/ih)
    if escala>1.5:raise ValueError('Referência pequena para cinema: envie uma imagem maior ou escolha imagem inteira')


def preparar_referencia(caminho,formato,enquadramento):
    """Enquadra a cópia de trabalho sem deformar as proporções do original."""
    from PIL import Image,ImageOps
    tamanho={'vertical':(1152,2048),'horizontal':(2048,1152),'quadrado':(1152,1152)}[formato]
    with Image.open(caminho)as original:
        orientada=ImageOps.exif_transpose(original)
        if orientada.size==tamanho and original.getexif().get(274,1)==1:return
        imagem=orientada.convert('RGB')
        saida=ImageOps.fit(imagem,tamanho,method=Image.Resampling.LANCZOS)if enquadramento=='preencher'else ImageOps.pad(imagem,tamanho,method=Image.Resampling.LANCZOS,color='#15232d')
    saida.save(caminho,format='PNG')

def transformar_fiel(inicio,final,destino,segundos,formato):
    """Acabamento entre referências alinhadas, sem síntese de estruturas novas."""
    w,h={'vertical':(720,1280),'horizontal':(1280,720),'quadrado':(720,720)}[formato]
    duracao=max(.5,segundos-.8);entrada=.4
    filtro=f'[0:v]scale={w}:{h}:flags=lanczos,setsar=1,fps=30,format=yuv420p,setpts=PTS-STARTPTS[a];[1:v]scale={w}:{h}:flags=lanczos,setsar=1,fps=30,format=yuv420p,setpts=PTS-STARTPTS[b];[a][b]xfade=transition=smoothleft:duration={duracao}:offset={entrada},format=yuv420p[out]'
    executar(['ffmpeg','-hide_banner','-loglevel','error','-y','-loop','1','-i',str(inicio),'-loop','1','-i',str(final),'-filter_complex',filtro,'-map','[out]','-t',str(segundos),'-an','-c:v','libx264','-preset','fast','-crf','18','-threads','8',str(destino)])


def montar(m,clipes,destino,originais):
    from PIL import Image,ImageDraw,ImageFont
    pasta=destino.parent/(destino.stem+'-montagem');pasta.mkdir(parents=True,exist_ok=True)
    w,h={'vertical':(1080,1920),'horizontal':(1920,1080),'quadrado':(1080,1080)}[m['formato']]
    marca=m['marca'];fonte=os.environ.get('ESTUDIO_FONTE','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
    def font(n):return ImageFont.truetype(fonte,max(14,round(w*n)))
    def central(d,texto,y,tamanho,cor='white'):
        f=font(tamanho);linhas=[]
        for paragrafo in texto.splitlines()or['']:
            linha=''
            for p in paragrafo.split():
                nova=(linha+' '+p).strip()
                if d.textlength(nova,font=f)>w*.82 and linha:linhas.append(linha);linha=p
                else:linha=nova
            if linha:linhas.append(linha)
        for i,l in enumerate(linhas[:4]):d.text((w/2,y+i*f.size*1.35),l,font=f,anchor='mt',fill=cor)
    logo=None
    if m.get('logo'):
        try:logo=Image.open(originais/m['logo']).convert('RGBA');logo.thumbnail((round(w*.58),round(h*.19)),Image.Resampling.LANCZOS)
        except Exception:raise RuntimeError('Logo da marca indisponível')
    card=Image.new('RGB',(w,h),marca['cor']);d=ImageDraw.Draw(card)
    if logo:card.paste(logo,((w-logo.width)//2,round(h*.21)),logo)
    else:central(d,marca['nome'],h*.24,.085)
    chamada='Seu sonho\ntem endereço.'if marca['chamada'].strip()=='Seu sonho tem endereço.'else marca['chamada']
    central(d,chamada,h*.43,.075)
    if marca.get('contato'):
        central(d,'Fale com a '+marca['nome']+' no WhatsApp',h*.65,.026)
        d.rounded_rectangle((w*.12,h*.704,w*.88,h*.776),radius=round(h*.036),fill=marca.get('destaque','#F2A93B'))
        contato=marca['contato'];digitos=re.sub(r'\D','',contato)
        if len(digitos)==13 and digitos.startswith('55'):contato='('+digitos[2:4]+') '+digitos[4:9]+'-'+digitos[9:]
        central(d,contato,h*.718,.044,marca['cor'])
    if marca.get('site'):central(d,marca['site'],h*.88,.02)
    if marca.get('creci'):central(d,marca['creci'],h*.92,.02)
    card.save(pasta/'encerramento.png')
    sobre=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(sobre)
    if logo:
        pequena=logo.copy();pequena.thumbnail((round(w*.22),round(h*.07)))
        sobre.paste(pequena,(round(w*.93)-pequena.width,round(h*.07)),pequena)
    else:d.text((w*.07,h*.065),marca['nome'],font=font(.032),fill='white',stroke_width=1,stroke_fill='#00000080')
    if m.get('simularConstrucao')or m.get('ilustrativo'):d.text((w*.07,h*.9),'Simulação ilustrativa do projeto' if m.get('simularConstrucao')else'Perspectiva ilustrativa do projeto',font=font(.023),fill='white',stroke_width=1,stroke_fill='#00000080')
    sobre.save(pasta/'marca.png')
    partes=[]
    teto=('4M'if m.get('padrao')=='whatsapp'else'10M')if m.get('acabamento')=='cinema'else('4M'if m.get('padrao')=='whatsapp'else'8M')
    for i,clipe in enumerate(clipes):
        arquivo,segundos=clipe[:2];legenda=clipe[2]if len(clipe)>2 else ''
        camada=sobre.copy()
        if m.get('legendas')and legenda:
            cd=ImageDraw.Draw(camada);cd.rectangle((0,h*.72,w,h*.86),fill=(0,0,0,145));central(cd,legenda,h*.755,.041)
        marca_cena=pasta/f'marca-{i}.png';camada.save(marca_cena)
        p=pasta/f'cena-{i}.mp4'
        movimento=f'trim=duration={segundos/2},setpts=2*(PTS-STARTPTS),minterpolate=fps=30:mi_mode=mci:mc_mode=obmc:vsbmc=1,tpad=stop_mode=clone:stop_duration=0.3,'if m.get('acabamento')!='cinema'and len(clipe)>3 and clipe[3]=='camera'else''
        filtro=f'[0:v]{movimento}scale={w}:{h}:force_original_aspect_ratio=decrease:flags=lanczos,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x15232d,setsar=1,fps=30[v];[v][1:v]overlay=0:0:format=rgb,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709[out]'
        executar(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(arquivo),'-i',str(marca_cena),'-filter_complex',filtro,'-map','[out]','-an','-t',str(segundos),'-c:v','libx264','-preset','fast','-crf','18','-maxrate',teto,'-bufsize','16M','-threads','8',str(p)])
        partes.append(p)
    p=pasta/'encerramento.mp4';executar(['ffmpeg','-hide_banner','-loglevel','error','-y','-loop','1','-i',str(pasta/'encerramento.png'),'-t','4','-r','30','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709','-c:v','libx264','-preset','fast','-crf','18','-maxrate',teto,'-bufsize','16M','-pix_fmt','yuv420p','-threads','8',str(p)]);partes.append(p)
    lista=pasta/'partes.txt';lista.write_text(''.join("file '"+str(p)+"'\n" for p in partes))
    seco=pasta/'imagem.mp4';executar(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(lista),'-c','copy',str(seco)])
    musica=originais/m['musica']if m.get('musica')else pasta/'trilha.wav'
    if not m.get('musica'):
        # Trilha própria: acordes suaves e pulso discreto; sem material protegido de terceiros.
        taxa=48000
        with wave.open(str(musica),'wb')as wav:
            wav.setparams((2,2,taxa,0,'NONE','not compressed'))
            for segundo in range(m['duracao']):
                amostras=array('h');acorde=[(130.81,164.81,196),(110,130.81,164.81),(87.31,110,130.81),(98,123.47,146.83)][(segundo//4)%4]
                for j in range(taxa):
                    t=segundo+j/taxa;env=min(1,t/1.5,(m['duracao']-t)/2);fase=t%(.625)
                    v=sum(math.sin(2*math.pi*f*t)+.18*math.sin(4*math.pi*f*t)for f in acorde)*.035
                    v+=.09*math.exp(-fase*24)*math.sin(2*math.pi*55*fase)
                    if m.get("trilha")=="sem":v=0
                    n=max(-32767,min(32767,round(v*env*32767)));amostras.extend([n,n])
                wav.writeframes(amostras.tobytes())
    args=['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(seco),'-stream_loop','-1','-i',str(musica)]
    filtro=f'[1:a]aresample=48000,volume={max(0,min(1,m.get("volumeMusica",.18)))},afade=t=out:st={m["duracao"]-2}:d=2[m]'
    if m.get('voz'):
        args+=['-i',str(originais/m['voz'])];filtro+=';[2:a]aresample=48000[v];[m][v]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]'
    else:filtro+=';[m]loudnorm=I=-14:TP=-1.5:LRA=9[a]'
    args+=['-filter_complex',filtro,'-map','0:v','-map','[a]','-t',str(m['duracao']),'-c:v','copy','-bsf:v','h264_metadata=video_full_range_flag=0:colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(destino)]
    executar(args)


def validar_entrega(caminho,m):
    """Confere o arquivo real antes de marcar o trabalho como pronto."""
    r=subprocess.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(caminho)],capture_output=True,text=True,timeout=30,check=True)
    meta=json.loads(r.stdout);video=next((s for s in meta.get('streams',[])if s.get('codec_type')=='video'),{})
    audio=next((s for s in meta.get('streams',[])if s.get('codec_type')=='audio'),{})
    w,h={'vertical':(1080,1920),'horizontal':(1920,1080),'quadrado':(1080,1080)}[m['formato']]
    taxa=video.get('avg_frame_rate','0/1').split('/')
    fps=float(taxa[0])/float(taxa[1])if len(taxa)==2 and float(taxa[1])else 0
    if video.get('codec_name')!='h264'or audio.get('codec_name')!='aac'or(video.get('width'),video.get('height'))!=(w,h)or abs(fps-30)>.01 or abs(float(meta.get('format',{}).get('duration',0))-m['duracao'])>.15:
        raise RuntimeError('O arquivo final não passou na conferência de resolução, duração, vídeo e áudio')
    return {'largura':w,'altura':h,'fps':fps,'duracao':float(meta['format']['duration']),'video':'h264','audio':'aac'}
