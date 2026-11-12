"""Ensaio sem dados pessoais: importa GLB, corta geometria e renderiza vistas distintas."""
import json,pathlib,subprocess,tempfile
from PIL import Image,ImageChops,ImageStat
p=pathlib.Path(tempfile.mkdtemp(prefix='estudio-render-'))
origem=p/'caixa.glb'
codigo="import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='io_scene_gltf2'); bpy.ops.mesh.primitive_cube_add(); m=bpy.data.materials.new('Material de teste'); m.use_nodes=True; bpy.context.object.data.materials.append(m); bpy.ops.export_scene.gltf(filepath="+repr(str(origem))+",export_format='GLB')"
subprocess.run(['blender','-b','--python-exit-code','1','--python-expr',codigo],check=True,stdout=subprocess.DEVNULL)
cfg=p/'config.json';cfg.write_text(json.dumps({'dimensoes':[216,384],'cenas':3,'quadros':2,'amostras':1,'construcao':True}))
subprocess.run(['blender','-b','--python-exit-code','1','--python','/app/render_modelo.py','--',str(origem),str(p/'quadros'),str(cfg)],check=True,stdout=subprocess.DEVNULL)
quadros=list((p/'quadros').glob('cena_*/*.png'))
assert len(quadros)==6,'Quantidade de quadros inválida'
a=Image.open(p/'quadros/cena_00/quadro_0000.png').convert('RGB');b=Image.open(p/'quadros/cena_00/quadro_0001.png').convert('RGB')
assert a.size==(216,384) and sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)>.1,'A construção não alterou a geometria visível'
print('Render GLB e construção ilustrativa: seis quadros verificados.')

roteiro=p/'locucao.txt'; roteiro.write_text('Conheça este imóvel em Tangará da Serra.', encoding='utf-8')
voz=p/'locucao.wav'
subprocess.run(['/opt/estudio-voz/bin/python', '/app/locucao.py', str(roteiro), str(voz)], check=True)
import wave
with wave.open(str(voz)) as audio:
    amostras = audio.readframes(audio.getnframes())
    assert audio.getframerate() == 24000 and len(amostras) > 48000 and any(amostras), 'A locução de teste está vazia'
print('Locução pt-BR sintetizada e verificada.')
