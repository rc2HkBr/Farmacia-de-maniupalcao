"""
Moletom Canguru Gramatura 400g — clothStore
Modelagem procedural no Blender (bpy), reconstruível do zero a cada execução.

Como usar
  1. Blender 3.6+ (testado para a API 4.x): aba Scripting -> Abrir este arquivo -> Run Script.
     Ou em linha de comando, sem abrir a interface:
       blender -b -P tools/blender/moletom_canguru.py
  2. Confira o relatório de malha no console do Blender.
  3. Ajuste apenas o bloco PARAMS e rode de novo: a coleção é apagada e refeita.

Referência: public/assets/products/moletom-canguru-gramatura-400g-frente-full.webp
Convenções: medidas em metros, frente da peça voltada para -Y, barra apoiada em Z = 0.
"""

import math
import os

import bmesh
import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# PARAMS — tamanho M, modelagem oversized com ombro deslocado
# ---------------------------------------------------------------------------
PARAMS = {
    # Tronco
    "chest_width": 0.62,        # largura do peito (frente, de lado a lado)
    "chest_depth": 0.30,        # profundidade do tronco (frente -> costas)
    "hem_width": 0.58,          # largura logo acima da ribana da barra
    "body_length": 0.70,        # da barra até a linha do ombro
    "shoulder_drop": 0.09,      # quanto a costura do ombro cai no braço
    "neck_width": 0.19,         # abertura do decote
    # Mangas
    "sleeve_length": 0.60,
    "sleeve_top_width": 0.23,   # diâmetro da cava
    "sleeve_end_width": 0.13,   # diâmetro antes do punho
    "sleeve_angle_deg": 9.0,    # inclinação para fora, medida a partir da vertical (relaxada)
    # Ribanas
    "rib_height": 0.065,        # barra
    "cuff_height": 0.07,        # punho
    "rib_squeeze": 0.92,        # ribana levemente mais estreita que o corpo
    # Capuz (camada dupla, caído atrás do pescoço)
    "hood_width": 0.30,
    "hood_depth": 0.30,
    "hood_height": 0.36,
    "hood_tilt_deg": 42.0,
    # Bolso canguru
    "pocket_width": 0.34,
    "pocket_top_width": 0.26,   # abertura chanfrada: topo mais estreito que a base
    "pocket_height": 0.20,
    "pocket_bottom_z": 0.10,
    # Cordões (a peça da foto não tem; deixe True para incluir)
    "drawstrings": False,
    # Tecido
    "fabric_thickness": 0.0035, # moletom encorpado (2.5 a 4 mm)
    "fold_strength": 0.003,     # vinco sutil para não parecer rígido
    "base_color_hex": "#5F7A55",
    "lining_color_hex": "#3E5038",
    "fabric_type": "fleece",    # fleece | cotton | nylon
    # Apresentação e destino
    "presentation": "dress_form",  # dress_form (como na foto) | ghost (manequim invisível)
    "target": "web",            # web (.glb leve, 8k a 25k tri) | render (mais subdivisão)
    "ring_segments": 40,        # resolução em volta do tronco e das mangas
    # Simulação de tecido (dobras e caimento reais)
    "cloth_sim": False,         # EXPERIMENTAL: ainda instável no capuz; CS_SIM=1 liga
    "sim_frames": 70,           # quadros simulados antes de "congelar" o tecido
    "sim_sleeve_start_deg": 50.0,  # manga começa aberta e cai até o corpo (só na simulação)
    "sim_density": 3,           # multiplica os anéis da malha para o tecido dobrar melhor
    "fabric_bending": 1.5,      # rigidez de dobra (moletom encorpado)
    # Estúdio e saídas
    "build_studio": True,
    "render_png": False,        # True renderiza ao rodar em modo -b
    "render_engine": "CYCLES",  # CYCLES | BLENDER_EEVEE_NEXT
    "render_samples": 128,
    "export_glb": True,
    "output_dir": "//moletom_export",  # // = pasta do arquivo .blend; sem .blend, usa a pasta atual
}

# Ajustes opcionais por variável de ambiente (úteis em linha de comando):
#   CS_RENDER=1  CS_OUTPUT_DIR=/caminho  CS_SAMPLES=48
if os.environ.get("CS_RENDER") == "1":
    PARAMS["render_png"] = True
if os.environ.get("CS_OUTPUT_DIR"):
    PARAMS["output_dir"] = os.environ["CS_OUTPUT_DIR"]
if os.environ.get("CS_SAMPLES"):
    PARAMS["render_samples"] = int(os.environ["CS_SAMPLES"])
if os.environ.get("CS_SIM") in ("0", "1"):
    PARAMS["cloth_sim"] = os.environ["CS_SIM"] == "1"

ASSET_COLLECTION = "Apparel_Asset"
STUDIO_COLLECTION = "Apparel_Studio"
WEB_TRI_BUDGET = 25000


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------
def hex_to_rgba(hex_color):
    h = hex_color.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # sRGB -> linear, que é o que o Principled BSDF espera
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


def reset_collection(name):
    old = bpy.data.collections.get(name)
    if old:
        for obj in list(old.objects):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if data is not None and getattr(data, "users", 1) == 0:
                if isinstance(data, bpy.types.Mesh):
                    bpy.data.meshes.remove(data)
                elif isinstance(data, bpy.types.Camera):
                    bpy.data.cameras.remove(data)
                elif isinstance(data, bpy.types.Light):
                    bpy.data.lights.remove(data)
        bpy.data.collections.remove(old)
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    return coll


def purge_materials(prefix):
    for mat in list(bpy.data.materials):
        if mat.name.startswith(prefix) and mat.users == 0:
            bpy.data.materials.remove(mat)


def set_input(node, names, value):
    """Define a primeira entrada existente (nomes mudam entre versões do Blender)."""
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return True
    return False


def mesh_object(name, bm, coll, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, me)
    coll.objects.link(obj)
    return obj


def densify(rings, factor):
    """Interpola anéis intermediários (mais resolução para a simulação de tecido)."""
    if factor <= 1:
        return rings
    out = []
    for (c0, u0, v0, a0, b0), (c1, _u1, _v1, a1, b1) in zip(rings, rings[1:]):
        for k in range(factor):
            t = k / factor
            out.append((c0.lerp(c1, t), u0, v0, a0 + (a1 - a0) * t, b0 + (b1 - b0) * t))
    out.append(rings[-1])
    return out


def loft_rings(bm, rings, segments, cap_start=False, cap_end=False, band_mat=None):
    """rings: lista de (centro Vector, eixo_u Vector, eixo_v Vector, raio_u, raio_v).
    Cria um tubo de quads ligando os anéis em sequência.
    band_mat(centro_do_meio) -> índice de material da faixa entre dois anéis."""
    vert_rings = []
    for center, u, v, ru, rv in rings:
        ring = []
        for i in range(segments):
            t = 2 * math.pi * i / segments
            ring.append(bm.verts.new(center + u * (ru * math.cos(t)) + v * (rv * math.sin(t))))
        vert_rings.append(ring)
    for k, (a, b) in enumerate(zip(vert_rings, vert_rings[1:])):
        mat_index = band_mat((rings[k][0] + rings[k + 1][0]) / 2) if band_mat else 0
        for i in range(segments):
            j = (i + 1) % segments
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.material_index = mat_index
    if cap_start:
        bm.faces.new(list(reversed(vert_rings[0])))
    if cap_end:
        bm.faces.new(vert_rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return vert_rings


DEFER_FABRIC = {"on": False}


def add_fabric_modifiers(obj, thickness, subdiv, fold=0.0, inner_offset=1):
    if DEFER_FABRIC["on"]:
        # com simulação, espessura e suavização entram só depois do tecido cair
        obj["_fabric"] = [thickness, subdiv, fold, inner_offset]
        return
    if subdiv > 0:
        sub = obj.modifiers.new("Subdivision", "SUBSURF")
        sub.levels = subdiv
        sub.render_levels = subdiv
    sol = obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = thickness
    sol.offset = -1.0
    sol.use_even_offset = True
    sol.material_offset = inner_offset  # face interna recebe o forro (manequim invisível)
    if fold > 0:
        tex = bpy.data.textures.get("FoldNoise") or bpy.data.textures.new("FoldNoise", "CLOUDS")
        tex.noise_scale = 0.18
        disp = obj.modifiers.new("Folds", "DISPLACE")
        disp.texture = tex
        disp.strength = fold
        disp.mid_level = 0.5


def assign_materials(obj, *mats):
    for m in mats:
        obj.data.materials.append(m)


def uv_unwrap(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")


# ---------------------------------------------------------------------------
# Materiais PBR (compatíveis com glTF, Cycles e EEVEE)
# ---------------------------------------------------------------------------
def make_fabric_material(name, color_hex, fabric_type, rib=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(color_hex)
    if fabric_type == "nylon":
        bsdf.inputs["Roughness"].default_value = 0.45
        set_input(bsdf, ["Sheen Weight", "Sheen"], 0.15)
    else:
        bsdf.inputs["Roughness"].default_value = 0.9
        set_input(bsdf, ["Sheen Weight", "Sheen"], 0.3)
        set_input(bsdf, ["Sheen Roughness"], 0.6)
        tint = bsdf.inputs.get("Sheen Tint")
        if tint is not None and tint.type == "RGBA":
            tint.default_value = hex_to_rgba(color_hex)
    set_input(bsdf, ["Specular IOR Level", "Specular"], 0.25)

    coord = nt.nodes.new("ShaderNodeTexCoord")
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.0008
    if rib:
        # micro-relevo vertical da ribana
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.inputs["Scale"].default_value = 260.0
        nt.links.new(coord.outputs["Object"], wave.inputs["Vector"])
        nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.35
    else:
        # trama fina do moletom (escala pequena para não parecer plástico)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 900.0
        noise.inputs["Detail"].default_value = 2.0
        nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.08
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_simple_material(name, color_hex, roughness, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


# ---------------------------------------------------------------------------
# Peças da modelagem
# ---------------------------------------------------------------------------
def build_torso(p, coll, mats, subdiv):
    rx = p["chest_width"] / 2
    ry = p["chest_depth"] / 2
    hx = p["hem_width"] / 2
    L = p["body_length"]
    rib = p["rib_height"]
    X, Y = Vector((1, 0, 0)), Vector((0, 1, 0))
    profile = [
        (0.0, hx * p["rib_squeeze"], ry * 0.9),     # ribana da barra (costurada no tronco)
        (rib, hx * 0.98, ry * 0.92),
        (rib + 0.08, rx * 0.98, ry * 0.97),
        (0.30, rx, ry),
        (0.52, rx, ry),
        (L - p["shoulder_drop"], rx * 0.99, ry * 0.97),
        (L - 0.045, rx * 0.94, ry * 0.93),
        (L - 0.01, rx * 0.80, ry * 0.84),
        (L + 0.02, p["neck_width"] * 1.25, ry * 0.62),
        (L + 0.04, p["neck_width"] * 0.78, ry * 0.48),
    ]
    rings = [(Vector((0, 0, z)), X, Y, w, d) for z, w, d in profile]
    rings = densify(rings, p["sim_density"] if p["cloth_sim"] else 1)
    bm = bmesh.new()
    # slots: 0 moletom, 1 forro, 2 ribana, 3 forro (Solidify soma 1 para a face interna)
    loft_rings(bm, rings, p["ring_segments"], band_mat=lambda c: 2 if c.z < rib else 0)
    obj = mesh_object("Moletom_Tronco", bm, coll)
    assign_materials(obj, mats["fabric"], mats["lining"], mats["rib"], mats["lining"])
    add_fabric_modifiers(obj, p["fabric_thickness"], subdiv, p["fold_strength"])
    obj["_pin"] = {"kind": "torso", "z_min": L - 0.03}
    return obj


def build_sleeve(p, coll, mats, subdiv, side):
    angle = p["sim_sleeve_start_deg"] if p["cloth_sim"] else p["sleeve_angle_deg"]
    a = math.radians(angle)
    d = Vector((side * math.sin(a), 0, -math.cos(a)))      # direção da manga
    u = Vector((math.cos(a), 0, side * math.sin(a)))       # eixo perpendicular no plano XZ
    v = Vector((0, 1, 0))
    # a cava começa por dentro do tronco, para a costura do ombro ficar escondida
    shoulder = Vector((side * p["chest_width"] / 2 * 0.80, 0, p["body_length"] - p["shoulder_drop"] * 0.45))
    L = p["sleeve_length"]
    top_r = p["sleeve_top_width"] / 2
    end_r = p["sleeve_end_width"] / 2
    rings = []
    # cabeça da manga: anéis que sobem por dentro do ombro e fecham arredondado
    for t_back, scale in ((0.075, 0.55), (0.045, 0.82), (0.02, 0.96)):
        rings.append((shoulder - d * (L * t_back), u, v, top_r * scale, top_r * scale * 0.92))
    steps = 7
    for i in range(steps + 1):
        t = i / steps
        # afinamento suave: mais largo na cava, estreitando até o punho
        r = top_r + (end_r - top_r) * (t ** 0.85)
        rings.append((shoulder + d * (L * t), u, v, r, r * 0.92))
    # Punho em ribana, um pouco mais estreito, costurado na continuação da manga
    cuff_start = shoulder + d * L
    rings.append((cuff_start + d * (p["cuff_height"] * 0.5), u, v, end_r * 0.95, end_r * 0.86))
    rings.append((cuff_start + d * p["cuff_height"], u, v, end_r * p["rib_squeeze"] * 0.9, end_r * 0.82))
    rings = densify(rings, 2 if p["cloth_sim"] else 1)
    bm = bmesh.new()
    loft_rings(
        bm, rings, p["ring_segments"] // 2 + 4,
        band_mat=lambda c: 2 if (c - shoulder).dot(d) > L else 0,
    )
    name = "Moletom_Manga_" + ("Dir" if side > 0 else "Esq")
    obj = mesh_object(name, bm, coll)
    assign_materials(obj, mats["fabric"], mats["lining"], mats["rib"], mats["lining"])
    add_fabric_modifiers(obj, p["fabric_thickness"], subdiv, p["fold_strength"] * 0.8)
    # pontos fixos: a cabeça da manga fica presa no ombro durante a simulação
    obj["_pin"] = {"kind": "sleeve", "origin": list(shoulder), "dir": list(d), "limit": L * 0.04}
    return [obj]


def build_hood(p, coll, mats, subdiv):
    """Capuz de camada dupla: casca aberta na frente, com forro na face interna."""
    bm = bmesh.new()
    res_u, res_v = (36, 18) if p["cloth_sim"] else (28, 14)
    bmesh.ops.create_uvsphere(bm, u_segments=res_u, v_segments=res_v, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector((p["hood_width"] / 2, p["hood_depth"] / 2, p["hood_height"] / 2)), verts=bm.verts)
    # abre a frente (rosto) e a base (onde encontra o decote)
    cut_front = -p["hood_depth"] * 0.08
    cut_bottom = -p["hood_height"] * 0.30
    doomed = [v for v in bm.verts if v.co.y < cut_front or v.co.z < cut_bottom]
    bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    loose = [v for v in bm.verts if not v.link_faces]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj = mesh_object("Moletom_Capuz", bm, coll)
    obj.location = (0, p["chest_depth"] * 0.26, p["body_length"] + 0.04)
    obj.rotation_euler = (math.radians(-p["hood_tilt_deg"]), 0, 0)
    assign_materials(obj, mats["fabric"], mats["lining"])
    add_fabric_modifiers(obj, p["fabric_thickness"] * 1.6, subdiv, p["fold_strength"] * 0.6)
    obj["_pin"] = {"kind": "hood"}
    return obj


def build_pocket(p, coll, mats, subdiv):
    """Bolso canguru: painel trapezoidal acompanhando a curva da frente do tronco."""
    rx = p["chest_width"] / 2
    ry = p["chest_depth"] / 2
    cols, rows = 10, 5
    bm = bmesh.new()
    grid = []
    for r in range(rows + 1):
        tz = r / rows
        z = p["pocket_bottom_z"] + p["pocket_height"] * tz
        half = (p["pocket_width"] + (p["pocket_top_width"] - p["pocket_width"]) * tz) / 2
        row = []
        for c in range(cols + 1):
            x = -half + 2 * half * c / cols
            y = -ry * math.sqrt(max(0.0, 1 - (x / rx) ** 2)) - 0.006
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj = mesh_object("Moletom_Bolso_Canguru", bm, coll)
    assign_materials(obj, mats["fabric"], mats["lining"])
    add_fabric_modifiers(obj, p["fabric_thickness"] * 0.9, max(subdiv - 1, 0))
    return obj


def build_drawstrings(p, coll, mats):
    objs = []
    for side in (-1, 1):
        x = side * 0.045
        top = Vector((x, -p["chest_depth"] / 2 * 0.6, p["body_length"] + 0.02))
        length = 0.22
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.004, radius2=0.004, depth=length)
        bmesh.ops.translate(bm, vec=top + Vector((0, 0, -length / 2)), verts=bm.verts)
        cord = mesh_object(f"Moletom_Cordao_{'Dir' if side > 0 else 'Esq'}", bm, coll)
        assign_materials(cord, mats["rib"])
        bm2 = bmesh.new()
        bmesh.ops.create_cone(bm2, cap_ends=True, segments=10, radius1=0.0055, radius2=0.0055, depth=0.025)
        bmesh.ops.translate(bm2, vec=top + Vector((0, 0, -length - 0.0125)), verts=bm2.verts)
        tip = mesh_object(f"Moletom_Ponteira_{'Dir' if side > 0 else 'Esq'}", bm2, coll)
        assign_materials(tip, mats["metal"])
        objs += [cord, tip]
    return objs


def build_dress_form(p, coll, mats):
    """Busto de costura como na foto: ponteira de madeira e haste preta."""
    objs = []
    L = p["body_length"]
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.035, radius2=0.03, depth=0.08)
    bmesh.ops.translate(bm, vec=Vector((0, 0, L + 0.08)), verts=bm.verts)
    neck = mesh_object("Busto_Pescoco", bm, coll)
    assign_materials(neck, mats["linen"])
    objs.append(neck)

    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=0.03)
    bmesh.ops.translate(bm, vec=Vector((0, 0, L + 0.16)), verts=bm.verts)
    knob = mesh_object("Busto_Ponteira", bm, coll)
    assign_materials(knob, mats["wood"])
    objs.append(knob)

    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.012, radius2=0.012, depth=0.6)
    bmesh.ops.translate(bm, vec=Vector((0, 0, -0.3)), verts=bm.verts)
    pole = mesh_object("Busto_Haste", bm, coll)
    assign_materials(pole, mats["black"])
    objs.append(pole)
    return objs


# ---------------------------------------------------------------------------
# Estúdio editorial: fundo infinito, 3 luzes, câmera 85 mm
# ---------------------------------------------------------------------------
def build_studio(p, coll, target_z):
    bm = bmesh.new()
    profile = []
    for i in range(13):  # chão -> curva -> parede (ciclorama)
        a = (math.pi / 2) * i / 12
        profile.append((1.2 - 1.2 * math.cos(a) + 1.0 if i else 1.0, 1.2 * math.sin(a)))
    pts = [(-3.0, 0.0)] + [(y, z) for y, z in profile] + [(2.2, 4.0)]
    rows = []
    for y, z in pts:
        rows.append([bm.verts.new((x, y, z - 0.6)) for x in (-4.0, 4.0)])
    for a_row, b_row in zip(rows, rows[1:]):
        bm.faces.new((a_row[0], a_row[1], b_row[1], b_row[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    cyc = mesh_object("Estudio_Fundo", bm, coll)
    cyc.data.materials.append(make_simple_material("CS_Fundo", "#E9E5DC", 0.95))

    target = bpy.data.objects.new("Estudio_Alvo", None)
    target.location = (0, 0, target_z)
    coll.objects.link(target)

    def light(name, loc, power, size):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = power
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        con = lo.constraints.new("TRACK_TO")
        con.target = target
        con.track_axis = "TRACK_NEGATIVE_Z"
        con.up_axis = "UP_Y"
        coll.objects.link(lo)

    light("Luz_Principal", (-1.6, -2.2, 1.9), 300, 2.0)
    light("Luz_Preenchimento", (1.9, -1.8, 1.2), 50, 2.5)
    light("Luz_Recorte", (0.0, 1.6, 2.3), 180, 1.2)

    cam_data = bpy.data.cameras.new("Camera_Produto")
    cam_data.lens = 85
    cam = bpy.data.objects.new("Camera_Produto", cam_data)
    cam.location = (0, -5.2, target_z + 0.05)
    con = cam.constraints.new("TRACK_TO")
    con.target = target
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    coll.objects.link(cam)
    bpy.context.scene.camera = cam

    world = bpy.context.scene.world or bpy.data.worlds.new("World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = hex_to_rgba("#DCD8CF")
        bg.inputs["Strength"].default_value = 0.2

    # contraste de foto de produto (AgX, padrão do Blender 4+)
    vs = bpy.context.scene.view_settings
    try:
        vs.view_transform = "AgX"
        vs.look = "AgX - Medium High Contrast"
    except TypeError:
        pass


# ---------------------------------------------------------------------------
# Relatório de malha e exportação
# ---------------------------------------------------------------------------
def mesh_report(objs):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    total_v = total_f = total_t = total_nm = 0
    print("\n=== Relatório de malha — Moletom Canguru ===")
    for obj in objs:
        if obj.type != "MESH":
            continue
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        bm = bmesh.new()
        bm.from_mesh(me)
        non_manifold = sum(1 for e in bm.edges if not e.is_manifold)
        bm.free()
        v, f, t = len(me.vertices), len(me.polygons), len(me.loop_triangles)
        has_uv = len(obj.data.uv_layers) > 0
        scale_ok = all(abs(s - 1.0) < 1e-6 for s in obj.scale)
        print(f"  {obj.name:<28} v={v:>6} f={f:>6} tri={t:>6} nao-manifold={non_manifold:>4} UV={'ok' if has_uv else 'FALTA'} escala={'1,1,1' if scale_ok else obj.scale[:]}")
        total_v += v
        total_f += f
        total_t += t
        total_nm += non_manifold
        ev.to_mesh_clear()
    print(f"  TOTAL v={total_v} f={total_f} tri={total_t} nao-manifold={total_nm}")
    if PARAMS["target"] == "web" and total_t > WEB_TRI_BUDGET:
        print(f"  ATENCAO: {total_t} triangulos passa do orçamento web ({WEB_TRI_BUDGET}). Reduza ring_segments ou a subdivisão.")
    print("  Pivô: origem em (0,0,0), barra em Z = 0.")
    print("============================================\n")
    return total_t


def resolve_output_dir():
    out = PARAMS["output_dir"]
    if out.startswith("//"):
        base = bpy.path.abspath("//") if bpy.data.filepath else os.getcwd()
        out = os.path.join(base, out[2:])
    os.makedirs(out, exist_ok=True)
    return out


def export_glb(objs, out_dir):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        if o.type == "MESH":
            o.select_set(True)
    path = os.path.join(out_dir, "moletom-canguru-400g.glb")
    kwargs = dict(filepath=path, export_format="GLB", use_selection=True, export_apply=True)
    try:
        bpy.ops.export_scene.gltf(**kwargs, export_draco_mesh_compression_enable=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kwargs)
    print(f"GLB exportado: {path}")


def render_png(out_dir):
    scene = bpy.context.scene
    scene.render.engine = PARAMS["render_engine"]
    if PARAMS["render_engine"] == "CYCLES":
        scene.cycles.samples = PARAMS["render_samples"]
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 1500
    scene.render.film_transparent = False
    scene.render.filepath = os.path.join(out_dir, "moletom-canguru-400g-frente.png")
    bpy.ops.render.render(write_still=True)
    print(f"Render salvo: {scene.render.filepath}")


# ---------------------------------------------------------------------------
# Simulação de tecido
# ---------------------------------------------------------------------------
def build_collision_body(p, coll):
    """Busto invisível um pouco menor que o moletom, onde o tecido se apoia."""
    rx = p["chest_width"] / 2 * 0.86
    ry = p["chest_depth"] / 2 * 0.84
    L = p["body_length"]
    X, Y = Vector((1, 0, 0)), Vector((0, 1, 0))
    profile = [
        (0.10, rx * 0.92, ry * 0.92),
        (0.30, rx, ry),
        (0.52, rx, ry),
        (L - 0.07, rx * 0.97, ry * 0.95),
        (L - 0.02, rx * 0.78, ry * 0.82),
        (L + 0.01, p["neck_width"] * 0.9, ry * 0.55),
        (L + 0.03, 0.04, 0.04),
    ]
    bm = bmesh.new()
    loft_rings(bm, [(Vector((0, 0, z)), X, Y, w, d) for z, w, d in profile], 32, cap_start=True, cap_end=True)
    body = mesh_object("Busto_Colisao", bm, coll)
    body.hide_render = True
    body.display_type = "WIRE"
    body.modifiers.new("Collision", "COLLISION")
    body.collision.thickness_outer = 0.006
    body.collision.cloth_friction = 8.0
    return body


def add_pin_group(obj):
    """Cria o grupo 'Pin' com os vértices que ficam presos durante a simulação."""
    info = obj.get("_pin")
    if not info:
        return False
    info = info.to_dict() if hasattr(info, "to_dict") else dict(info)
    group = obj.vertex_groups.new(name="Pin")
    mw = obj.matrix_world
    pinned = []
    if info["kind"] == "torso":
        pinned = [v.index for v in obj.data.vertices if v.co.z >= info["z_min"]]
    elif info["kind"] == "sleeve":
        origin, d = Vector(info["origin"]), Vector(info["dir"])
        pinned = [v.index for v in obj.data.vertices if (v.co - origin).dot(d) <= info["limit"]]
    elif info["kind"] == "hood":
        zs = [(mw @ v.co).z for v in obj.data.vertices]
        z_cut = min(zs) + 0.05
        pinned = [v.index for v, z in zip(obj.data.vertices, zs) if z <= z_cut]
    if pinned:
        group.add(pinned, 1.0, "REPLACE")
    return bool(pinned)


def run_cloth_simulation(p, cloth_objs, collider_coll):
    scene = bpy.context.scene
    frames = p["sim_frames"]
    scene.frame_start = 1
    scene.frame_end = frames
    for obj in cloth_objs:
        has_pin = add_pin_group(obj)
        mod = obj.modifiers.new("Cloth", "CLOTH")
        st = mod.settings
        st.quality = 8
        st.mass = 0.35
        st.tension_stiffness = 20
        st.compression_stiffness = 20
        st.shear_stiffness = 8
        st.bending_stiffness = p["fabric_bending"]
        st.air_damping = 2.0
        if has_pin:
            st.vertex_group_mass = "Pin"
        cs = mod.collision_settings
        cs.collision_quality = 3
        cs.distance_min = 0.004
        cs.use_self_collision = False
        cs.collection = collider_coll
        mod.point_cache.frame_start = 1
        mod.point_cache.frame_end = frames

    print(f"Simulando tecido ({frames} quadros)...")
    for f in range(1, frames + 1):
        scene.frame_set(f)

    # congela o resultado: o tecido caído vira a malha da peça
    for obj in cloth_objs:
        with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
            bpy.ops.object.modifier_apply(modifier="Cloth")
    scene.frame_set(1)


def apply_deferred_fabric(objs):
    DEFER_FABRIC["on"] = False
    for obj in objs:
        args = obj.get("_fabric")
        if args is not None:
            # propriedades do Blender voltam como float: converte para os tipos certos
            thickness, subdiv, fold, inner = list(args)
            add_fabric_modifiers(obj, float(thickness), int(subdiv), float(fold), int(inner))
            del obj["_fabric"]
        if "_pin" in obj:
            del obj["_pin"]


# ---------------------------------------------------------------------------
# Execução
# ---------------------------------------------------------------------------
def remove_factory_defaults():
    """Remove o cubo, a luz e a câmera da cena padrão do Blender, que cobririam a peça.
    Só apaga se forem exatamente os objetos de fábrica (não mexe no trabalho do usuário)."""
    for name, kind in (("Cube", "MESH"), ("Light", "LIGHT"), ("Camera", "CAMERA")):
        obj = bpy.data.objects.get(name)
        if not obj or obj.type != kind:
            continue
        if kind == "MESH" and len(obj.data.vertices) != 8:
            continue
        bpy.data.objects.remove(obj, do_unlink=True)


def main():
    p = PARAMS
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    remove_factory_defaults()

    coll = reset_collection(ASSET_COLLECTION)
    purge_materials("CS_")
    if p["cloth_sim"]:
        # malha já densa para simular; a suavização extra fica só no render
        subdiv = 0 if p["target"] == "web" else 1
        DEFER_FABRIC["on"] = True
    else:
        subdiv = 1 if p["target"] == "web" else 2

    mats = {
        "fabric": make_fabric_material("CS_Moletom", p["base_color_hex"], p["fabric_type"]),
        "rib": make_fabric_material("CS_Ribana", p["base_color_hex"], p["fabric_type"], rib=True),
        "lining": make_fabric_material("CS_Forro", p["lining_color_hex"], p["fabric_type"]),
        "metal": make_simple_material("CS_Metal", "#B9B6AE", 0.3, metallic=0.95),
        "linen": make_simple_material("CS_Linho_Busto", "#D8CFBF", 0.85),
        "wood": make_simple_material("CS_Madeira", "#B88A5A", 0.55),
        "black": make_simple_material("CS_Haste", "#141414", 0.4, metallic=0.6),
    }

    torso = build_torso(p, coll, mats, subdiv)
    sleeves = []
    for side in (-1, 1):
        sleeves.extend(build_sleeve(p, coll, mats, subdiv, side))
    hood = build_hood(p, coll, mats, subdiv)
    pocket = build_pocket(p, coll, mats, subdiv)
    garment = [torso, *sleeves, hood, pocket]
    if p["drawstrings"]:
        garment.extend(build_drawstrings(p, coll, mats))

    extras = build_dress_form(p, coll, mats) if p["presentation"] == "dress_form" else []

    if p["cloth_sim"]:
        body = build_collision_body(p, coll)
        colliders = bpy.data.collections.get("Apparel_Colisao") or bpy.data.collections.new("Apparel_Colisao")
        if body.name not in colliders.objects:
            colliders.objects.link(body)
        run_cloth_simulation(p, [torso, *sleeves, hood], colliders)
        apply_deferred_fabric(garment)

    for obj in garment:
        uv_unwrap(obj)

    if p["build_studio"]:
        studio = reset_collection(STUDIO_COLLECTION)
        build_studio(p, studio, target_z=p["body_length"] * 0.62)

    mesh_report(garment)

    out_dir = resolve_output_dir()
    if p["export_glb"]:
        export_glb(garment + extras, out_dir)
    if p["render_png"] and bpy.app.background:
        render_png(out_dir)


main()
