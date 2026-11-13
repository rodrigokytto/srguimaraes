"""Ensaio sem dados pessoais: importa GLB, corta geometria e renderiza vistas distintas."""
import json,pathlib,subprocess,tempfile
from PIL import Image,ImageChops,ImageStat
from executor import FILTRO_MOVIMENTO_3D
p=pathlib.Path(tempfile.mkdtemp(prefix='estudio-render-'))
origem=p/'caixa.glb'
codigo = f"""
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='io_scene_gltf2')
bpy.ops.mesh.primitive_cube_add(location=(0, 0, 1))
fachada = bpy.data.materials.new('Fachada de teste')
fachada.use_nodes = True
fachada.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.8, .015, .01, 1)
bpy.context.object.data.materials.append(fachada)
bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, -.1))
entorno = bpy.context.object
entorno.scale = (500, 500, .1)
material_entorno = bpy.data.materials.new('Entorno extenso de teste')
material_entorno.use_nodes = True
material_entorno.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.65, .005, .65, 1)
entorno.data.materials.append(material_entorno)
bpy.ops.mesh.primitive_cube_add(size=.2, location=(0, 0, -.35))
bpy.ops.mesh.primitive_cube_add(size=.02, location=(0, 160, 0))
bpy.context.scene['origemSketchup'] = {{
    'cameras': [{{'eye': [160, -200, 130], 'target': [0, 0, 39], 'fov': 56}}]
}}
bpy.ops.export_scene.gltf(filepath={str(origem)!r}, export_format='GLB', export_extras=True)
"""
subprocess.run(['blender','-b','--python-exit-code','1','--python-expr',codigo],check=True,stdout=subprocess.DEVNULL)
cfg=p/'config.json';cfg.write_text(json.dumps({'dimensoes':[216,384],'cenas':3,'quadros':2,'amostras':1,'construcao':True}))
subprocess.run(['blender','-b','--python-exit-code','1','--python',str(pathlib.Path(__file__).with_name('render_modelo.py')),'--',str(origem),str(p/'quadros'),str(cfg)],check=True,stdout=subprocess.DEVNULL)
quadros=list((p/'quadros').glob('cena_*/*.png'))
assert len(quadros)==6,'Quantidade de quadros inválida'
a=Image.open(p/'quadros/cena_00/quadro_0000.png').convert('RGB');b=Image.open(p/'quadros/cena_00/quadro_0001.png').convert('RGB')
assert a.size==(216,384) and sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)>.1,'A construção não alterou a geometria visível'
fachada = Image.open(p/'quadros/cena_01/quadro_0000.png').convert('RGB')
area_visivel = sum(r > 60 and r - g > 22 and r - b > 22 for r, g, b in fachada.getdata())
assert area_visivel > fachada.width * fachada.height * .04, 'O entorno afastou a câmera da fachada'
area_entorno = sum(r - g > 24 and b - g > 24 for r, g, b in fachada.getdata())
assert area_entorno < fachada.width * fachada.height * .01, 'O entorno extenso atravessou o piso de apresentação'
print('Render GLB e construção ilustrativa: seis quadros verificados.')

# O filme de 47 s divide 1.290 quadros de navegação entre oito tomadas.
# Exercite os dois comprimentos de tomada na cadência de oito quadros de origem.
for esperado in (161, 162):
    tomada = p/f'tomada-{esperado}.mp4'
    subprocess.run([
        'ffmpeg', '-v', 'error', '-f', 'lavfi',
        '-i', f'testsrc2=size=160x284:rate=240/{esperado}',
        '-vf', f'trim=end_frame=8,{FILTRO_MOVIMENTO_3D}',
        '-frames:v', str(esperado), '-c:v', 'libx264', str(tomada),
    ], check=True)
    medido = subprocess.check_output([
        'ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0',
        '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', str(tomada),
    ], text=True).strip()
    assert int(medido) == esperado, f'Tomada curta na montagem: {medido} de {esperado} quadros'
print('Tomadas de 47 segundos verificadas a 30 fps.')

roteiro=p/'locucao.txt'; roteiro.write_text('Conheça este imóvel em Tangará da Serra.', encoding='utf-8')
voz=p/'locucao.wav'
subprocess.run(['/opt/estudio-voz/bin/python', '/app/locucao.py', str(roteiro), str(voz)], check=True)
import wave
with wave.open(str(voz)) as audio:
    amostras = audio.readframes(audio.getnframes())
    assert audio.getframerate() == 24000 and len(amostras) > 48000 and any(amostras), 'A locução de teste está vazia'
print('Locução pt-BR sintetizada e verificada.')
