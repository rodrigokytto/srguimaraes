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
def limites(pontos):
    return (
        Vector(tuple(min(v[i] for v in pontos) for i in range(3))),
        Vector(tuple(max(v[i] for v in pontos) for i in range(3))),
    )


def limites_da_construcao(objetos):
    caixas = {}
    for objeto in objetos:
        minimo, maximo = limites([objeto.matrix_world @ Vector(v) for v in objeto.bound_box])
        extensao = maximo - minimo
        largura = max(extensao.x, extensao.y)
        caixas[objeto] = (minimo, maximo, largura, extensao.z)

    volumes = [caixa for caixa in caixas.values() if caixa[3] > max(.1, caixa[2] * .04)]
    if not volumes:
        minimo, maximo = limites([ponto for caixa in caixas.values() for ponto in caixa[:2]])
        return minimo, maximo, []

    largura_projeto = max(caixa[2] for caixa in volumes)
    principais = [caixa for caixa in volumes if caixa[2] >= largura_projeto * .15]
    base_min, base_max = limites([ponto for caixa in principais for ponto in caixa[:2]])
    margem = max(.1, largura_projeto * .25)

    entorno = {
        objeto
        for objeto, (_, _, largura, altura) in caixas.items()
        if largura > largura_projeto * 3 and altura <= largura * .04
    }
    # Planos muito extensos e detalhes remotos ficam fora do cálculo da câmera.
    foco = [
        (minimo, maximo)
        for objeto, (minimo, maximo, _, _) in caixas.items()
        if objeto not in entorno
        and all(maximo[i] >= base_min[i] - margem and minimo[i] <= base_max[i] + margem for i in range(3))
    ]
    minimo, maximo = limites([ponto for caixa in foco for ponto in caixa])
    # Fundações ou detalhes abaixo da rua podem baixar o limite do projeto.
    topo_base = minimo.z + max(.02, (maximo.z - minimo.z) * .25)
    solo_extenso = [objeto for objeto in entorno if caixas[objeto][1].z <= topo_base]
    return minimo, maximo, solo_extenso


lo, hi, solo_extenso = limites_da_construcao(meshes)
# Oculta apenas o entorno que atravessa o piso neutro. O modelo e as
# câmeras salvas permanecem intactos; o ajuste vale só para esta renderização.
for objeto in solo_extenso:
    objeto.hide_render = True
centro=(lo+hi)/2;diag=max(.1,(hi-lo).length)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=c.get('amostras',16);scene.cycles.use_denoising=True;scene.cycles.max_bounces=6
scene.cycles.transparent_max_bounces=32
scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.075
scene.render.use_persistent_data=True
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.35
scene.world=bpy.data.worlds.new('Iluminação de apresentação');scene.world.use_nodes=True;nt=scene.world.node_tree
sky=nt.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA' if bpy.app.version < (5,0,0) else 'MULTIPLE_SCATTERING'
background=nt.nodes.get('Background');background.inputs['Strength'].default_value=.35;nt.links.new(sky.outputs['Color'],background.inputs['Color'])
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.clip_start=.01;cam.data.clip_end=diag*100;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;cam.data.lens=35
# Ajusta a distância à área útil do quadro, inclusive na proporção vertical.
quadro_camera = cam.data.view_frame(scene=scene)
tangente_x = max(abs(v.x / v.z) for v in quadro_camera) * .84
tangente_y = max(abs(v.y / v.z) for v in quadro_camera) * .84
cantos = [Vector((x, y, z)) for x in (lo.x, hi.x) for y in (lo.y, hi.y) for z in (lo.z, hi.z)]
# Plano de apresentação neutro, abaixo da geometria. Nunca entra no arquivo original.
bpy.ops.mesh.primitive_plane_add(size=diag*50,location=(centro.x,centro.y,lo.z-diag*.001))
piso=bpy.context.object
material_piso=bpy.data.materials.new('Fundo neutro de apresentação');material_piso.use_nodes=True
shader_piso=material_piso.node_tree.nodes.get('Principled BSDF')
shader_piso.inputs['Base Color'].default_value=(.14,.145,.15,1)
shader_piso.inputs['Roughness'].default_value=.92;piso.data.materials.append(material_piso)
# O material original permanece ligado ao resultado. Só a região acima do corte fica transparente.
cortes=[]
for m in bpy.data.materials:
 if not m.use_nodes or m==material_piso:continue
 nt=m.node_tree;out=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
 if not out or not out.inputs['Surface'].is_linked:continue
 original=out.inputs['Surface'].links[0].from_socket
 geo=nt.nodes.new('ShaderNodeNewGeometry');xyz=nt.nodes.new('ShaderNodeSeparateXYZ');valor=nt.nodes.new('ShaderNodeMath');valor.operation='GREATER_THAN';valor.inputs[1].default_value=hi.z+diag
 trans=nt.nodes.new('ShaderNodeBsdfTransparent');mix=nt.nodes.new('ShaderNodeMixShader')
 # A linha de varredura acompanha o corte na superfície do próprio modelo.
 faixa=nt.nodes.new('ShaderNodeMath');faixa.operation='GREATER_THAN'
 emissao=nt.nodes.new('ShaderNodeEmission');emissao.inputs['Color'].default_value=(.01,.65,1,1)
 emissao.inputs['Strength'].default_value=2
 brilho=nt.nodes.new('ShaderNodeMixShader')
 nt.links.new(xyz.outputs['Z'],faixa.inputs[0])
 nt.links.new(faixa.outputs[0],brilho.inputs[0])
 nt.links.new(original,brilho.inputs[1]);nt.links.new(emissao.outputs[0],brilho.inputs[2])
 nt.links.new(geo.outputs['Position'],xyz.inputs[0]);nt.links.new(xyz.outputs['Z'],valor.inputs[0]);nt.links.new(valor.outputs[0],mix.inputs[0]);nt.links.new(brilho.outputs[0],mix.inputs[1]);nt.links.new(trans.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],out.inputs['Surface']);cortes.append((valor.inputs[1],faixa.inputs[1]))
# Câmeras do SketchUp estão em polegadas e Z para cima. Não se inventam vistas interiores.
with open(glb,'rb')as f:
 f.seek(12);n=struct.unpack('<I',f.read(4))[0];f.read(4);meta=json.loads(f.read(n))
extras=(meta.get('scenes')or[{}])[0].get('extras',{});origem=extras.get('origemSketchup',extras);salvas=origem.get('cameras',[])
validas=[]
for fonte in salvas:
    try:
        eye=Vector([float(x)*.0254 for x in fonte['eye']])
        target=Vector([float(x)*.0254 for x in fonte.get('target',fonte.get('alvo'))])
        if len(eye)!=3 or len(target)!=3 or not all(math.isfinite(v) for v in (*eye,*target)):
            continue
        distancia=(eye-target).length
        if not .01<distancia<diag*20:
            continue
        fov=fonte.get('fov')
        fov=float(fov) if isinstance(fov,(int,float)) else 0
        if not 5<=fov<=120:
            fov=math.degrees(fov) if .09<=fov<=2.09 else 54
        validas.append((eye,target,fov,bool(fonte.get('paralela'))))
    except (KeyError,TypeError,ValueError):
        continue

# Luz de preenchimento para câmeras cobertas. A classificação consulta a malha,
# e a luz integra apenas a renderização, sem modificar materiais ou cômodos.
fill_data=bpy.data.lights.new('Preenchimento de apresentação','AREA')
fill_data.shape='DISK';fill_data.size=1.2;fill_data.color=(1,.87,.72)
fill=bpy.data.objects.new('Preenchimento de apresentação',fill_data)
scene.collection.objects.link(fill)
depsgraph=bpy.context.evaluated_depsgraph_get()
def sob_cobertura(eye):
    hit,*_=scene.ray_cast(depsgraph,eye,Vector((0,0,1)),distance=4)
    return hit

construcao=bool(c.get('construcao'))
os.makedirs(saida,exist_ok=True)
for i in range(quantidade):
    abertura=construcao and i==0
    encerramento=i==quantidade-1
    # Distribui as câmeras salvas por todo o filme, preservando a ordem do projeto.
    indice=round(max(0,i-int(construcao))*(len(validas)-1)/max(1,quantidade-1-int(construcao)))
    interior=bool(validas and not abertura and sob_cobertura(validas[indice][0]))
    aerea=False
    if validas and not abertura and not interior:
        origem,alvo,_,_=validas[indice]
        deslocamento=origem-alvo
        aerea=deslocamento.z>max(2.5,deslocamento.length*.3)
    elevacao,azimute,forca,exposicao=(
        (28,146,.5,.2) if interior else
        (35,146,.44,-1.45) if aerea else
        (6,224,.45,.0) if encerramento else
        (23,142,.42,-.6) if abertura else
        (39,146,.44,-.6)
    )
    sky.sun_elevation=math.radians(elevacao)
    sky.sun_rotation=math.radians(azimute)
    sky.sun_disc=(not encerramento or interior) and not aerea
    background.inputs['Strength'].default_value=forca
    scene.view_settings.exposure=exposicao if validas else exposicao-.45
    if interior:
        origem,alvo,_,_=validas[indice]
        direcao=(alvo-origem).normalized()
        fill.location=origem+direcao*.25+Vector((0,0,.18))
        fill.rotation_euler=direcao.to_track_quat('-Z','Y').to_euler()
        fill_data.energy=235
    else:
        fill_data.energy=0
    pasta=os.path.join(saida,f'cena_{i:02d}')
    os.makedirs(pasta,exist_ok=True)
    for f in range(quadros):
        t=f/max(1,quadros-1)
        suave=t*t*(3-2*t)
        if validas:
            eye,target,fov,paralela=validas[indice]
            eye=eye.copy()
            direcao=target-eye
            right=direcao.cross(Vector((0,0,1))).normalized()
            movimento=min(diag*.045,direcao.length*.055)
            eye+=right*((suave-.5)*movimento)
            cam.data.type='ORTHO' if paralela else 'PERSP'
            if paralela:
                cam.data.ortho_scale=diag*1.2
            else:
                # Abre a tomada vertical para caber o entorno sem cortar o objeto.
                abertura_vertical=min(100,max(fov,(65 if interior else 53))) if h>w else fov
                cam.data.angle_y=math.radians(abertura_vertical)
        else:
            ang=math.radians(35+max(0,i-int(construcao))*300/max(1,quantidade-1)+(suave-.5)*12)
            target = centro.copy()
            inclinacao = .65 if abertura else .38
            recuo = Vector((math.cos(ang), math.sin(ang), inclinacao)).normalized()
            rotacao = recuo.to_track_quat('Z', 'Y')
            lateral = rotacao @ Vector((1, 0, 0))
            vertical = rotacao @ Vector((0, 1, 0))
            distancia = max(
                ponto.dot(recuo) + max(abs(ponto.dot(lateral)) / tangente_x, abs(ponto.dot(vertical)) / tangente_y)
                for ponto in (canto - target for canto in cantos)
            )
            eye = target + recuo * max(.1, distancia)
        cam.location=eye
        cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler()
        varrendo=abertura and t<.8
        limite=lo.z+(hi.z-lo.z)*min(1,suave/.896) if varrendo else hi.z+diag
        faixa=limite-max(.005,(hi.z-lo.z)*.018) if varrendo and c.get('laser',True) else hi.z+diag
        for corte,linha in cortes:
            corte.default_value=limite
            linha.default_value=faixa
        scene.render.filepath=os.path.join(pasta,f'quadro_{f:04d}.png')
        bpy.ops.render.render(write_still=True)
        print(f'ESTUDIO_QUADRO={i*quadros+f+1}/{quantidade*quadros}',flush=True)
