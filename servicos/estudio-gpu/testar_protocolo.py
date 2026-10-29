"""Confere o contrato real de vídeo do ComfyUI fixado, sem GPU, modelos ou arquivos de clientes."""
import json,pathlib,subprocess,time,urllib.request
from PIL import Image
raiz=pathlib.Path('/tmp/protocolo');(raiz/'input').mkdir(parents=True,exist_ok=True);(raiz/'output').mkdir(exist_ok=True)
Image.new('RGB',(128,128),(0,128,169)).save(raiz/'input/teste.png')
log=(raiz/'motor.log').open('w')
p=subprocess.Popen(['python','-u','/opt/comfy/main.py','--cpu','--listen','127.0.0.1','--port','8188','--disable-all-custom-nodes','--disable-metadata','--input-directory',str(raiz/'input'),'--output-directory',str(raiz/'output')],cwd='/opt/comfy',stdout=log,stderr=subprocess.STDOUT)
def api(path,dados=None):
 q=urllib.request.Request('http://127.0.0.1:8188'+path,data=json.dumps(dados).encode()if dados else None,headers={'Content-Type':'application/json'})
 with urllib.request.urlopen(q,timeout=30)as r:return json.load(r)
try:
 for _ in range(90):
  try:api('/system_stats');break
  except Exception:time.sleep(2)
 else:raise RuntimeError('Motor não iniciou')
 casos=[('formato-simples',{'format':'mp4'}),('codec-plano',{'format':'mp4','format.codec':'h264'}),('codec-legado',{'format':'mp4','codec':{'codec':'h264','encoding':{'crf':18}}})]
 resultados=[]
 for nome,campos in casos:
  grafo={'1':{'class_type':'LoadImage','inputs':{'image':'teste.png'}},'2':{'class_type':'CreateVideo','inputs':{'images':['1',0],'fps':24.0}},'3':{'class_type':'SaveVideo','inputs':{'video':['2',0],'filename_prefix':'protocolo/'+nome,**campos}}}
  try:
   id=api('/prompt',{'prompt':grafo})['prompt_id'];h=None
   for _ in range(60):
    h=api('/history/'+id).get(id)
    if h:break
    time.sleep(1)
   sucesso=bool(h and h.get('status',{}).get('status_str')=='success')
   erros=[m[1].get('exception_message')for m in (h or {}).get('status',{}).get('messages',[])if m[0]=='execution_error']
   resultados.append({'caso':nome,'sucesso':sucesso,'erros':erros})
  except Exception as e:resultados.append({'caso':nome,'sucesso':False,'erro':type(e).__name__})
 print(json.dumps({'protocolo':resultados}),flush=True)
 if not any(r['sucesso']for r in resultados):raise RuntimeError('Nenhum contrato passou')
finally:p.terminate();p.wait(timeout=30)
