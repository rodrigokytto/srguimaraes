"""Publica somente código próprio imutável no bucket privado do motor, sem credenciais em disco."""
import hashlib
import json
import pathlib
import subprocess

raiz=pathlib.Path(__file__).resolve().parents[3]/'servicos/estudio-gpu'
nomes=['servidor.py','politica.py','producao.py','montagem.py','pesos.yaml','modelos_locais.py','modelos.json','fluxos/arquitetura.json','fluxos/arquitetura_qwen.json','fluxos/wan.json','fluxos/transicao.json']
resumos={n:hashlib.sha256((raiz/n).read_bytes()).hexdigest()for n in nomes}
versao=hashlib.sha256(json.dumps(resumos,sort_keys=True).encode()).hexdigest()[:20]
bucket='gs://avd-uisa-sistema-vision-guimaraes-gpu-modelos/servico/'+versao
for n in nomes:
    r=subprocess.run(['gcloud','storage','cp',str(raiz/n),bucket+'/'+n,'--if-generation-match=0','--quiet'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
    if r.returncode:
        # Repetição só é aceita se o objeto existente tiver exatamente os mesmos bytes.
        anterior=subprocess.check_output(['gcloud','storage','cat',bucket+'/'+n],stderr=subprocess.DEVNULL)
        if hashlib.sha256(anterior).hexdigest()!=resumos[n]:raise RuntimeError('Objeto difere do código imutável')
print(json.dumps({'versao':versao,'origem':bucket,'arquivos':resumos},indent=2))
