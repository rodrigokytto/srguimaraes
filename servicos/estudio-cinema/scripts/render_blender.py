"""Motor de render do Estúdio de vídeos (Blender, headless).

Renderiza o PRÓPRIO modelo do projeto (GLB convertido do SketchUp) com luz e materiais físicos. Nada é
inventado: só aparece o que está no arquivo. A IA, quando usada, entra depois e só no acabamento.

Uso:
  blender -b --python render_blender.py -- --glb modelo.glb --planos planos.json --saida pasta \
      [--amostras 64] [--escala 1.0] [--modo quadros|animacao]

planos.json: lista de planos {id, eye[x,y,z] m, alvo[x,y,z] m, lente_mm|fov, hora, etapa, quadros?}
  - modo "quadros": 1 imagem por plano (+ passe de profundidade em EXR), para máquinas sem GPU.
  - modo "animacao": todos os quadros do plano, interpolando eye/alvo (para o servidor com GPU).
"""
import bpy, sys, json, math, struct, os, re, mathutils

ARGS = sys.argv[sys.argv.index("--") + 1:]


def arg(nome, padrao=None):
    return ARGS[ARGS.index(nome) + 1] if nome in ARGS else padrao


GLB, PLANOS, SAIDA = arg("--glb"), arg("--planos"), arg("--saida")
AMOSTRAS, ESCALA, MODO = int(arg("--amostras", "64")), float(arg("--escala", "1.0")), arg("--modo", "quadros")
LARG, ALT = int(arg("--largura", "1080")), int(arg("--altura", "1920"))
os.makedirs(SAIDA, exist_ok=True)

# ---------------------------------------------------------------- cena
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
cena = bpy.context.scene

with open(GLB, "rb") as f:
    n = struct.unpack("<I", f.read(20)[12:16])[0]
    META = json.loads(f.read(n))

# O SketchUp grava muita geometria solta numa malha só, com vários materiais. Separa por material para
# que cada parte (alvenaria, revestimento, vidro…) possa entrar na sua etapa da obra.
bpy.ops.object.select_all(action="DESELECT")
multi = [o for o in cena.objects if o.type == "MESH" and len(o.material_slots) > 1]
for o in multi:
    if o.data.users > 1:
        o.data = o.data.copy()
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")

# ---------------------------------------------------------------- materiais físicos por nome
REGRAS = [
    ("agua", r"water|piscina|agua|água"),
    ("vidro", r"glass|vidro|translucent|cristal"),
    ("vegetacao", r"veg|plant|banana|agave|aspidistra|spatha|honeylocust|grass|grama|leaf|folha|shrub|texture \d\.jpeg"),
    ("madeira", r"wood|madeira|carvalho|veneer|ripado|deck"),
    ("pedra", r"pedra|stone|rock|canjiquinha|s10|travertine|color b05"),
    ("metal", r"metal|cromado|chrome|aluminum|alum|roofing|dourado|inox|fencing"),
    ("asfalto", r"asphalt|asfalto"),
    ("ceramica", r"tile|ceramic|porcelanato|piso|square glass"),
    ("concreto", r"concrete|cimento|stucco|grafiato|reboco|white_concrete|<white>|color_000|0128|branco"),
    ("grama", r"color_g16"),
]


def classe(nome):
    n = nome.lower()
    for c, rx in REGRAS:
        if re.search(rx, n):
            return c
    return "padrao"


def no(nt, tipo, **kw):
    x = nt.nodes.new(tipo)
    for k, v in kw.items():
        setattr(x, k, v)
    return x


def ajustar_material(m):
    if not m or not m.use_nodes:
        return "sem_nos"
    nt = m.node_tree
    bsdf = next((x for x in nt.nodes if x.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        return "sem_bsdf"
    c = classe(m.name)
    tex = next((x for x in nt.nodes if x.type == "TEX_IMAGE"), None)
    I = bsdf.inputs
    # SketchUp "colorize": a cor do material substitui o matiz da textura e a textura só dá o desenho.
    # O glTF multiplica cor x textura (ex.: telha vermelha x cinza = vinho). Refaz como o SketchUp mostra.
    fator = None
    for x in nt.nodes:
        if x.type == "MIX" and x.data_type == "RGBA":
            fator = x
    cor_base = tuple(I["Base Color"].default_value)
    if tex and fator is None:
        for l in nt.links:
            if l.to_socket == I["Base Color"] and l.from_node.type == "MIX":
                fator = l.from_node
    if tex and fator is not None:
        alvo_cor = None
        for entrada in fator.inputs:
            if entrada.type == "RGBA" and not entrada.is_linked:
                alvo_cor = tuple(entrada.default_value)
        if alvo_cor and max(alvo_cor[:3]) - min(alvo_cor[:3]) < 0.06 and max(alvo_cor[:3]) < 0.95:
            # cor neutra (cinza/branco tingido): usa a luminância da textura x a cor do SketchUp
            bw = no(nt, "ShaderNodeRGBToBW")
            mult = no(nt, "ShaderNodeMix", data_type="RGBA")
            mult.blend_type = "MULTIPLY"
            mult.inputs["Factor"].default_value = 1.0
            nt.links.new(tex.outputs["Color"], bw.inputs["Color"])
            nt.links.new(bw.outputs["Val"], mult.inputs[6])
            mult.inputs[7].default_value = (alvo_cor[0] * 1.6, alvo_cor[1] * 1.6, alvo_cor[2] * 1.6, 1)
            nt.links.new(mult.outputs[2], I["Base Color"])
    I["Specular IOR Level"].default_value = 0.5
    if c == "agua":
        # água turquesa e clara (piscina de lazer ao sol): menos transmissão, cor própria mais viva
        I["Base Color"].default_value = (0.18, 0.66, 0.74, 1)
        I["Roughness"].default_value = 0.02
        I["Transmission Weight"].default_value = 0.55
        I["IOR"].default_value = 1.33
        if tex:
            for l in list(nt.links):
                if l.to_socket == I["Base Color"]:
                    nt.links.remove(l)
        # ondulação leve na superfície
        ruido = no(nt, "ShaderNodeTexNoise")
        ruido.inputs["Scale"].default_value = 18.0
        bump = no(nt, "ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.08
        nt.links.new(ruido.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], I["Normal"])
        m.blend_method = "HASHED" if hasattr(m, "blend_method") else None
    elif c == "vidro":
        I["Base Color"].default_value = (0.75, 0.82, 0.85, 1)
        I["Roughness"].default_value = 0.02
        I["Transmission Weight"].default_value = 0.92
        I["IOR"].default_value = 1.45
        I["Alpha"].default_value = 1.0
    elif c in ("vegetacao", "grama"):
        I["Roughness"].default_value = 0.65
        I["Subsurface Weight"].default_value = 0.12
        I["Subsurface Radius"].default_value = (0.2, 0.4, 0.1)
        if c == "grama" and not tex:
            # grama sem textura no SketchUp: variação de cor e relevo procedurais (mesma área do projeto)
            ruido = no(nt, "ShaderNodeTexNoise")
            ruido.inputs["Scale"].default_value = 60.0
            ruido.inputs["Detail"].default_value = 8.0
            rampa = no(nt, "ShaderNodeValToRGB")
            rampa.color_ramp.elements[0].color = (0.10, 0.22, 0.04, 1)
            rampa.color_ramp.elements[1].color = (0.28, 0.42, 0.10, 1)
            nt.links.new(ruido.outputs["Fac"], rampa.inputs["Fac"])
            nt.links.new(rampa.outputs["Color"], I["Base Color"])
            bump = no(nt, "ShaderNodeBump")
            bump.inputs["Strength"].default_value = 0.6
            nt.links.new(ruido.outputs["Fac"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], I["Normal"])
    elif c in ("madeira", "pedra", "concreto", "asfalto", "ceramica"):
        rug = {"madeira": 0.5, "pedra": 0.82, "concreto": 0.88, "asfalto": 0.92, "ceramica": 0.35}[c]
        forca = {"madeira": 0.15, "pedra": 0.55, "concreto": 0.08, "asfalto": 0.25, "ceramica": 0.05}[c]
        I["Roughness"].default_value = rug
        bump = no(nt, "ShaderNodeBump")
        bump.inputs["Strength"].default_value = forca
        bump.inputs["Distance"].default_value = 0.02
        if tex:
            # relevo tirado da própria textura do projeto (não inventa padrão novo)
            sep = no(nt, "ShaderNodeRGBToBW")
            nt.links.new(tex.outputs["Color"], sep.inputs["Color"])
            nt.links.new(sep.outputs["Val"], bump.inputs["Height"])
        else:
            ruido = no(nt, "ShaderNodeTexNoise")
            ruido.inputs["Scale"].default_value = 140.0 if c == "concreto" else 40.0
            nt.links.new(ruido.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], I["Normal"])
    elif c == "metal":
        I["Metallic"].default_value = 0.9
        I["Roughness"].default_value = 0.32
    else:
        I["Roughness"].default_value = max(0.5, I["Roughness"].default_value)
    return c


resumo_materiais = {}
for m in bpy.data.materials:
    resumo_materiais.setdefault(ajustar_material(m), []).append(m.name)
VIDROS = [bpy.data.materials[n] for n in resumo_materiais.get("vidro", [])]


def luz_interna(forca):
    """Janelas acesas (luz quente atrás do vidro). Só luz: nenhum ambiente interno é desenhado."""
    for m in VIDROS:
        b = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None)
        if b:
            b.inputs["Emission Color"].default_value = (1.0, 0.58, 0.26, 1)
            b.inputs["Emission Strength"].default_value = forca

# ---------------------------------------------------------------- etapas da obra (por tipo de elemento)
ORDEM_ETAPAS = ["terreno", "estrutura", "alvenaria", "reboco", "revestimento", "esquadrias", "paisagismo"]


def etapa_do_objeto(o):
    mats = [classe(s.material.name) for s in o.material_slots if s.material] or ["padrao"]
    camada = str(o.get("layer", "")) if hasattr(o, "get") else ""
    if any(c in ("vegetacao",) for c in mats) or camada.lower().startswith(("veg", "lfx")):
        return "paisagismo"
    if any(c in ("vidro", "metal") for c in mats):
        return "esquadrias"
    if any(c in ("madeira", "pedra", "ceramica", "agua") for c in mats):
        return "revestimento"
    if any(c == "grama" for c in mats):
        return "paisagismo"  # durante a obra o lote é terra; o gramado entra no paisagismo
    if any(c == "asfalto" for c in mats):
        return "terreno"
    return "alvenaria"


ETAPA = {o.name: etapa_do_objeto(o) for o in cena.objects if o.type == "MESH" and not o.get("entorno")}


# Material de obra (reboco cru) para as etapas antes do acabamento. É simulação ilustrativa do processo e
# o filme indica isso na tela.
OBRA = bpy.data.materials.new("Obra_reboco_cru")
OBRA.use_nodes = True
_b = OBRA.node_tree.nodes["Principled BSDF"]
_rz = OBRA.node_tree.nodes.new("ShaderNodeTexNoise")
_rz.inputs["Scale"].default_value = 25.0
_rz.inputs["Detail"].default_value = 10.0
_rp = OBRA.node_tree.nodes.new("ShaderNodeValToRGB")
_rp.color_ramp.elements[0].color = (0.20, 0.19, 0.17, 1)
_rp.color_ramp.elements[1].color = (0.36, 0.34, 0.31, 1)
OBRA.node_tree.links.new(_rz.outputs["Fac"], _rp.inputs["Fac"])
OBRA.node_tree.links.new(_rp.outputs["Color"], _b.inputs["Base Color"])
_b.inputs["Roughness"].default_value = 0.95


def material_obra(nome, base, laje, escala_ruido, rug, tijolo=False):
    """Material de simulação da obra. Faces horizontais (lajes) ficam em concreto; verticais no material."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rug
    if tijolo:
        t = nt.nodes.new("ShaderNodeTexBrick")
        t.inputs["Color1"].default_value = (0.34, 0.11, 0.045, 1)
        t.inputs["Color2"].default_value = (0.45, 0.16, 0.07, 1)
        t.inputs["Mortar"].default_value = (0.55, 0.52, 0.47, 1)
        t.inputs["Scale"].default_value = 1.0
        t.inputs["Mortar Size"].default_value = 0.012
        t.inputs["Brick Width"].default_value = 0.29
        t.inputs["Row Height"].default_value = 0.10
        coord = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(coord.outputs["Object"], t.inputs["Vector"])
        cor = t.outputs["Color"]
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.35
        nt.links.new(t.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    else:
        rz = nt.nodes.new("ShaderNodeTexNoise")
        rz.inputs["Scale"].default_value = escala_ruido
        rz.inputs["Detail"].default_value = 10.0
        rp = nt.nodes.new("ShaderNodeValToRGB")
        rp.color_ramp.elements[0].color = tuple(c * 0.78 for c in base) + (1,)
        rp.color_ramp.elements[1].color = tuple(base) + (1,)
        nt.links.new(rz.outputs["Fac"], rp.inputs["Fac"])
        cor = rp.outputs["Color"]
    if laje:
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geo.outputs["Normal"], sep.inputs["Vector"])
        ab = nt.nodes.new("ShaderNodeMath")
        ab.operation = "ABSOLUTE"
        nt.links.new(sep.outputs["Z"], ab.inputs[0])
        gt = nt.nodes.new("ShaderNodeMath")
        gt.operation = "GREATER_THAN"
        gt.inputs[1].default_value = 0.7
        nt.links.new(ab.outputs[0], gt.inputs[0])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(gt.outputs[0], mix.inputs["Factor"])
        nt.links.new(cor, mix.inputs[6])
        mix.inputs[7].default_value = (0.42, 0.41, 0.39, 1)
        cor = mix.outputs[2]
    nt.links.new(cor, b.inputs["Base Color"])
    return m


TIJOLO = material_obra("Obra_tijolo", None, True, 0, 0.9, tijolo=True)
REBOCO = material_obra("Obra_reboco", (0.62, 0.60, 0.56), True, 30.0, 0.95)
TERRA = material_obra("Obra_terra", (0.36, 0.25, 0.16), False, 6.0, 1.0)
MATERIAL_ORIGINAL = {}


def mostrar_ate(etapa):
    limite = ORDEM_ETAPAS.index(etapa) if etapa in ORDEM_ETAPAS else len(ORDEM_ETAPAS)
    if limite <= ORDEM_ETAPAS.index("alvenaria"):
        cru = TIJOLO
    elif limite == ORDEM_ETAPAS.index("reboco"):
        cru = REBOCO
    else:
        cru = None
    for o in cena.objects:
        if o.type != "MESH" or ETAPA.get(o.name) != "alvenaria" or not o.material_slots:
            continue
        MATERIAL_ORIGINAL.setdefault(o.name, o.material_slots[0].material)
        o.material_slots[0].link = "OBJECT"
        o.material_slots[0].material = cru or MATERIAL_ORIGINAL[o.name]
    LOTE.hide_render = limite >= ORDEM_ETAPAS.index("paisagismo")  # terra do lote só durante a obra
    for o in cena.objects:
        if o.type != "MESH" or o.name not in ETAPA:
            continue
        e = ETAPA[o.name]
        oculto = ORDEM_ETAPAS.index(e) > limite
        o.hide_render = oculto
        o.hide_viewport = oculto


# ---------------------------------------------------------------- céu, sol e cor
mundo = bpy.data.worlds.new("Ceu")
cena.world = mundo
mundo.use_nodes = True
wn = mundo.node_tree
ceu = wn.nodes.new("ShaderNodeTexSky")
ceu.sky_type = "NISHITA"
ceu.air_density = 1.0
ceu.dust_density = 1.4
ceu.sun_disc = False  # o sol vem de uma lâmpada própria: luz e sombra controláveis
fundo = wn.nodes["Background"]
wn.links.new(ceu.outputs["Color"], fundo.inputs["Color"])
fundo.inputs["Strength"].default_value = 1.0

sold = bpy.data.lights.new("Sol", "SUN")
sol = bpy.data.objects.new("Sol", sold)
cena.collection.objects.link(sol)
sold.angle = math.radians(1.2)

HORAS = {  # elevação e azimute do sol (graus, azimute a partir de +Y no sentido horário); força do sol; cor
    "manha": (35, 120, 4.5, (1.0, 0.96, 0.9)),
    "tarde": (30, 215, 4.8, (1.0, 0.94, 0.86)),
    "fim_de_tarde": (17, 228, 4.6, (1.0, 0.80, 0.58)),
    "anoitecer": (3, 245, 0.6, (1.0, 0.6, 0.4)),
    "dourado": (7, 240, 5.5, (1.0, 0.66, 0.40)),
    "hora_azul": (1.5, 245, 0.0, (1.0, 0.6, 0.4)),
}


def aplicar_hora(h, azimute=None, elevacao=None):
    elev, azi, forca, cor = HORAS.get(h, HORAS["fim_de_tarde"])
    azi = azi if azimute is None else azimute
    elev = elev if elevacao is None else elevacao
    ceu.sun_elevation = math.radians(elev if elev > 1 else max(elev, -6))
    ceu.sun_rotation = math.radians(azi)
    fundo.inputs["Strength"].default_value = 0.42 if elev > 5 else (0.10 if forca <= 0 else 0.15)
    sol.hide_render = forca <= 0
    sold.energy = forca
    sold.color = cor
    # direção do sol: vem de (azimute, elevação) e aponta para o centro
    a, e = math.radians(azi), math.radians(elev)
    d = mathutils.Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
    sol.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()


# ---------------------------------------------------------------- chão e entorno (o lote não pode "flutuar")
def limites_modelo():
    mn = mathutils.Vector((1e9,) * 3)
    mx = mathutils.Vector((-1e9,) * 3)
    for o in cena.objects:
        if o.type != "MESH":
            continue
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            mn = mathutils.Vector(map(min, mn, w))
            mx = mathutils.Vector(map(max, mx, w))
    return mn, mx


MIN, MAX = limites_modelo()
NIVEL = float(arg("--nivel-chao", "0.0"))


def plano(nome, x0, x1, y0, y1, z, cor, rug, escala_ruido):
    bpy.ops.mesh.primitive_plane_add(size=1)
    p = bpy.context.active_object
    p.name = nome
    p.scale = (x1 - x0, y1 - y0, 1)
    p.location = ((x0 + x1) / 2, (y0 + y1) / 2, z)
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    rz = m.node_tree.nodes.new("ShaderNodeTexNoise")
    rz.inputs["Scale"].default_value = escala_ruido
    rampa = m.node_tree.nodes.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].color = tuple(c * 0.75 for c in cor[:3]) + (1,)
    rampa.color_ramp.elements[1].color = cor
    m.node_tree.links.new(rz.outputs["Fac"], rampa.inputs["Fac"])
    m.node_tree.links.new(rampa.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rug
    p.data.materials.append(m)
    p["entorno"] = True
    return p


# Entorno neutro: gramado de fora do lote e a rua em frente. Não altera nada dentro do lote.
plano("Entorno_gramado", MIN.x - 80, MAX.x + 80, MIN.y - 80, MAX.y + 80, NIVEL - 0.06,
      (0.16, 0.24, 0.08, 1), 0.95, 8.0)
plano("Entorno_rua", MIN.x - 80, MAX.x + 80, MIN.y - 9, MIN.y - 1.2, NIVEL - 0.04,
      (0.09, 0.09, 0.09, 1), 0.9, 120.0)
plano("Entorno_calcada", MIN.x - 80, MAX.x + 80, MIN.y - 1.2, MIN.y + 0.2, NIVEL - 0.03,
      (0.55, 0.54, 0.51, 1), 0.85, 60.0)
# terra do lote durante a obra (some no paisagismo)
def fim_da_rua():
    """Maior y da rua do próprio modelo (faces de asfalto); o lote começa depois da calçada."""
    y = None
    for o in cena.objects:
        if o.type == "MESH" and any(s.material and classe(s.material.name) == "asfalto" for s in o.material_slots):
            for c in o.bound_box:
                w = o.matrix_world @ mathutils.Vector(c)
                y = w.y if y is None else max(y, w.y)
    return y


_rua = fim_da_rua()
Y0_LOTE = float(arg("--lote-y0", (_rua + 1.6) if _rua is not None else MIN.y + 0.2))
LOTE = plano("Obra_lote", MIN.x, MAX.x, Y0_LOTE, MAX.y, NIVEL + 0.015, (0.36, 0.25, 0.16, 1), 1.0, 6.0)
LOTE.data.materials[0] = TERRA


r = cena.render
r.engine = "CYCLES"
cena.cycles.device = "GPU" if arg("--gpu") else "CPU"
cena.cycles.samples = AMOSTRAS
cena.cycles.use_denoising = True
cena.cycles.denoiser = "OPENIMAGEDENOISE"
cena.cycles.max_bounces = 6
cena.cycles.transparent_max_bounces = 16
cena.view_settings.view_transform = "AgX"
cena.view_settings.look = "AgX - Medium High Contrast"
cena.view_settings.exposure = float(arg("--exposicao", "0.0"))
r.resolution_x, r.resolution_y = int(LARG * ESCALA), int(ALT * ESCALA)
r.resolution_percentage = 100
r.image_settings.file_format = "PNG"
r.image_settings.color_depth = "8"
cena.view_layers[0].use_pass_z = True

camd = bpy.data.cameras.new("Camera")
cam = bpy.data.objects.new("Camera", camd)
cena.collection.objects.link(cam)
cena.camera = cam
camd.clip_start, camd.clip_end = 0.05, 2000
camd.sensor_fit = "VERTICAL"
camd.sensor_height = 36.0


def posicionar(eye, alvo, lente, shift_y=0.0):
    cam.location = mathutils.Vector(eye)
    cam.rotation_euler = (mathutils.Vector(alvo) - mathutils.Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    camd.lens = lente
    # deslocamento de lente (arquitetura): sobe o quadro mantendo as verticais retas
    camd.shift_y = shift_y


def lente_de(p):
    if "lente_mm" in p:
        return p["lente_mm"]
    fov = math.radians(p.get("fov", 40))
    return (36.0 / 2) / math.tan(fov / 2)


# Saída de profundidade (para o movimento de câmera 2.5D no modo quadros)
cena.use_nodes = True
ct = cena.node_tree
for x in list(ct.nodes):
    ct.nodes.remove(x)
rl = ct.nodes.new("CompositorNodeRLayers")
comp = ct.nodes.new("CompositorNodeComposite")
ct.links.new(rl.outputs["Image"], comp.inputs["Image"])
prof = ct.nodes.new("CompositorNodeOutputFile")
prof.format.file_format = "OPEN_EXR"
prof.format.color_depth = "32"
ct.links.new(rl.outputs["Depth"], prof.inputs[0])

relatorio = {"materiais": {k: len(v) for k, v in resumo_materiais.items()},
             "etapas": {e: sum(1 for v in ETAPA.values() if v == e) for e in ORDEM_ETAPAS}, "planos": []}
planos = json.load(open(PLANOS))
for p in planos:
    aplicar_hora(p.get("hora", "fim_de_tarde"), p.get("sol_azimute"), p.get("sol_elevacao"))
    mostrar_ate(p.get("etapa", "paisagismo"))
    luz_interna(p.get("luz_interna", 0.0))
    cena.view_settings.exposure = p.get("exposicao", float(arg("--exposicao", "0.0")))
    prof.base_path = f"{SAIDA}/{p['id']}_profundidade_"
    if MODO == "animacao" and p.get("quadros", 1) > 1:
        q = p["quadros"]
        for i in range(q):
            t = i / (q - 1)
            t = t * t * (3 - 2 * t)  # suavização
            eye = [a + (b - a) * t for a, b in zip(p["eye"], p.get("eye_fim", p["eye"]))]
            alvo = [a + (b - a) * t for a, b in zip(p["alvo"], p.get("alvo_fim", p["alvo"]))]
            posicionar(eye, alvo, lente_de(p), p.get("shift_y", 0.0))
            cena.frame_set(i + 1)
            r.filepath = f"{SAIDA}/{p['id']}_{i:04d}.png"
            bpy.ops.render.render(write_still=True)
    else:
        posicionar(p["eye"], p["alvo"], lente_de(p), p.get("shift_y", 0.0))
        cena.frame_set(1)
        r.filepath = f"{SAIDA}/{p['id']}.png"
        bpy.ops.render.render(write_still=True)
    relatorio["planos"].append({"id": p["id"], "etapa": p.get("etapa", "paisagismo"), "hora": p.get("hora")})
    print("PLANO_OK", p["id"], flush=True)

json.dump(relatorio, open(f"{SAIDA}/relatorio_render.json", "w"), ensure_ascii=False, indent=1)
print("RELATORIO", json.dumps(relatorio["materiais"]), json.dumps(relatorio["etapas"]))
