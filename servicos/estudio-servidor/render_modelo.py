"""Renderiza somente a geometria enviada; a subida do corte é uma simulação ilustrativa."""
import bpy,json,math,os,sys,struct
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
glb,saida,config=args
c=json.load(open(config));w,h=c['dimensoes'];quantidade=c['cenas'];quadros=c.get('quadros',36)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='io_scene_gltf2')
resultado=bpy.ops.import_scene.gltf(filepath=glb)
if 'FINISHED' not in resultado:raise RuntimeError('A geometria GLB não pôde ser importada')
scene=bpy.context.scene;bpy.context.view_layer.update()
meshes=[o for o in scene.objects if o.type=='MESH']
if not meshes:raise RuntimeError('Modelo sem geometria visível')
bounds=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
lo=Vector(tuple(min(v[i] for v in bounds)for i in range(3)));hi=Vector(tuple(max(v[i]for v in bounds)for i in range(3)))
centro=(lo+hi)/2;diag=max(.1,(hi-lo).length)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=c.get('amostras',16);scene.cycles.use_denoising=True;scene.cycles.max_bounces=5
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.35
scene.world=bpy.data.worlds.new('Iluminação de apresentação');scene.world.use_nodes=True;nt=scene.world.node_tree
sky=nt.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_elevation=math.radians(38);sky.sun_rotation=math.radians(225)
background=nt.nodes.get('Background');background.inputs['Strength'].default_value=.35;nt.links.new(sky.outputs['Color'],background.inputs['Color'])
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.clip_start=.01;cam.data.clip_end=diag*100;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;cam.data.lens=35
# O material original permanece ligado ao resultado. Só a região acima do corte fica transparente.
cortes=[]
for m in bpy.data.materials:
 if not m.use_nodes:continue
 nt=m.node_tree;out=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
 if not out or not out.inputs['Surface'].is_linked:continue
 original=out.inputs['Surface'].links[0].from_socket
 geo=nt.nodes.new('ShaderNodeNewGeometry');xyz=nt.nodes.new('ShaderNodeSeparateXYZ');valor=nt.nodes.new('ShaderNodeMath');valor.operation='GREATER_THAN';valor.inputs[1].default_value=hi.z+diag
 trans=nt.nodes.new('ShaderNodeBsdfTransparent');mix=nt.nodes.new('ShaderNodeMixShader')
 nt.links.new(geo.outputs['Position'],xyz.inputs[0]);nt.links.new(xyz.outputs['Z'],valor.inputs[0]);nt.links.new(valor.outputs[0],mix.inputs[0]);nt.links.new(original,mix.inputs[1]);nt.links.new(trans.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],out.inputs['Surface']);cortes.append(valor)
# Câmeras do SketchUp estão em polegadas e Z para cima. Não se inventam vistas interiores.
with open(glb,'rb')as f:
 f.seek(12);n=struct.unpack('<I',f.read(4))[0];f.read(4);meta=json.loads(f.read(n))
extras=(meta.get('scenes')or[{}])[0].get('extras',{});origem=extras.get('origemSketchup',extras);salvas=origem.get('cameras',[])
validas=[]
for fonte in salvas:
 try:
  eye=Vector([float(x)*.0254 for x in fonte['eye']]);target=Vector([float(x)*.0254 for x in fonte.get('target',fonte.get('alvo'))])
  if all(math.isfinite(v)for v in (*eye,*target)) and .01<(eye-target).length<diag*20:validas.append((eye,target))
 except (KeyError,TypeError,ValueError):pass
os.makedirs(saida,exist_ok=True)
for i in range(quantidade):
 pasta=os.path.join(saida,f'cena_{i:02d}');os.makedirs(pasta,exist_ok=True)
 for f in range(quadros):
  t=f/max(1,quadros-1);suave=t*t*(3-2*t)
  if validas:
   eye,target=validas[min(max(0,i-1),len(validas)-1)];eye=eye.copy();right=(target-eye).cross(Vector((0,0,1))).normalized();eye+=right*((suave-.5)*diag*.07)
  else:
   ang=math.radians(35+(max(0,i-1)*360/max(1,quantidade-1))+(suave-.5)*12)
   distancia=diag*1.45;target=centro.copy();target.z=lo.z+(hi.z-lo.z)*.42
   eye=Vector((centro.x+math.cos(ang)*distancia,centro.y+math.sin(ang)*distancia,lo.z+max((hi.z-lo.z)*1.1,diag*.45)))
  cam.location=eye;cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler()
  limite=lo.z+(hi.z-lo.z)*suave if i==0 and c.get('construcao')else hi.z+diag
  for valor in cortes:valor.inputs[1].default_value=limite
  scene.render.filepath=os.path.join(pasta,f'quadro_{f:04d}.png');bpy.ops.render.render(write_still=True)
  print(f'ESTUDIO_QUADRO={i*quadros+f+1}/{quantidade*quadros}',flush=True)
