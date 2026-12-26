# Build six rigged residents. Render an optional rig study away from the finished field art.
import bpy, math, sys, mathutils, tempfile
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / "games/hollow/field/residents"
OUT.mkdir(parents=True, exist_ok=True)
PEOPLE = [
    dict(
        name="nell",
        detail="bag",
        hair=[(0.29, 0.09, 0.02, 1), (0.63, 0.30, 0.06, 1), (0.08, 0.03, 0.02, 1), (0.95, 0.66, 0.20, 1)],
        scarf=[(0.78, 0.43, 0.13, 1), (0.58, 0.27, 0.08, 1), (0.30, 0.12, 0.04, 1), (0.90, 0.60, 0.22, 1)],
        body=[(0.60, 0.36, 0.12, 1), (0.44, 0.23, 0.07, 1), (0.27, 0.12, 0.04, 1), (0.90, 0.61, 0.25, 1)],
        sleeve=[(0.19, 0.36, 0.12, 1), (0.12, 0.24, 0.09, 1)],
        pants=[(0.34, 0.23, 0.13, 1), (0.49, 0.33, 0.18, 1), (0.18, 0.10, 0.06, 1), (0.69, 0.51, 0.30, 1)],
    ),
    dict(
        name="tavi",
        detail="brush",
        hair=[(0.26, 0.07, 0.02, 1), (0.54, 0.17, 0.04, 1), (0.07, 0.02, 0.02, 1), (0.79, 0.33, 0.08, 1)],
        scarf=[(0.72, 0.57, 0.34, 1), (0.49, 0.37, 0.22, 1), (0.27, 0.18, 0.10, 1), (0.91, 0.78, 0.54, 1)],
        body=[(0.04, 0.17, 0.31, 1), (0.03, 0.11, 0.22, 1), (0.02, 0.06, 0.13, 1), (0.24, 0.39, 0.54, 1)],
        sleeve=[(0.67, 0.51, 0.32, 1), (0.42, 0.30, 0.17, 1)],
        pants=[(0.42, 0.18, 0.08, 1), (0.59, 0.29, 0.11, 1), (0.22, 0.08, 0.04, 1), (0.79, 0.42, 0.18, 1)],
    ),
    dict(
        name="ada",
        detail="apron",
        hair=[(0.10, 0.04, 0.08, 1), (0.28, 0.09, 0.14, 1), (0.025, 0.015, 0.03, 1), (0.54, 0.25, 0.23, 1)],
        scarf=[(0.65, 0.36, 0.08, 1), (0.44, 0.21, 0.05, 1), (0.20, 0.08, 0.03, 1), (0.91, 0.67, 0.24, 1)],
        body=[(0.30, 0.07, 0.18, 1), (0.20, 0.04, 0.12, 1), (0.10, 0.02, 0.07, 1), (0.54, 0.18, 0.32, 1)],
        sleeve=[(0.77, 0.68, 0.49, 1), (0.55, 0.46, 0.31, 1)],
        pants=[(0.36, 0.11, 0.18, 1), (0.49, 0.16, 0.24, 1), (0.19, 0.05, 0.10, 1), (0.68, 0.30, 0.38, 1)],
    ),
    dict(
        name="ivo",
        detail="sash",
        hair=[(0.13, 0.07, 0.04, 1), (0.31, 0.16, 0.08, 1), (0.035, 0.025, 0.02, 1), (0.53, 0.31, 0.14, 1)],
        scarf=[(0.10, 0.30, 0.42, 1), (0.07, 0.21, 0.31, 1), (0.035, 0.10, 0.16, 1), (0.31, 0.56, 0.66, 1)],
        body=[(0.34, 0.28, 0.20, 1), (0.24, 0.20, 0.15, 1), (0.13, 0.10, 0.07, 1), (0.55, 0.47, 0.32, 1)],
        sleeve=[(0.26, 0.32, 0.34, 1), (0.17, 0.22, 0.24, 1)],
        pants=[(0.28, 0.24, 0.18, 1), (0.42, 0.36, 0.26, 1), (0.13, 0.11, 0.08, 1), (0.61, 0.52, 0.39, 1)],
    ),
    dict(
        name="rue",
        detail="hood",
        hair=[
            (0.045, 0.025, 0.07, 1),
            (0.14, 0.07, 0.17, 1),
            (0.015, 0.012, 0.025, 1),
            (0.34, 0.16, 0.34, 1),
        ],
        scarf=[(0.92, 0.24, 0.20, 1), (0.71, 0.12, 0.14, 1), (0.37, 0.06, 0.09, 1), (1, 0.49, 0.34, 1)],
        body=[(0.25, 0.08, 0.23, 1), (0.18, 0.05, 0.17, 1), (0.09, 0.025, 0.09, 1), (0.48, 0.19, 0.38, 1)],
        sleeve=[(0.36, 0.13, 0.28, 1), (0.23, 0.07, 0.20, 1)],
        pants=[(0.25, 0.14, 0.18, 1), (0.38, 0.21, 0.24, 1), (0.12, 0.06, 0.10, 1), (0.59, 0.33, 0.34, 1)],
    ),
    dict(
        name="garran",
        detail="helm",
        hair=[(0.22, 0.19, 0.16, 1), (0.48, 0.42, 0.32, 1), (0.07, 0.065, 0.06, 1), (0.78, 0.70, 0.51, 1)],
        scarf=[(0.07, 0.22, 0.37, 1), (0.04, 0.14, 0.25, 1), (0.02, 0.07, 0.14, 1), (0.28, 0.45, 0.60, 1)],
        body=[(0.35, 0.23, 0.12, 1), (0.24, 0.15, 0.08, 1), (0.12, 0.07, 0.04, 1), (0.58, 0.40, 0.23, 1)],
        sleeve=[(0.08, 0.18, 0.29, 1), (0.05, 0.11, 0.20, 1)],
        pants=[(0.29, 0.20, 0.13, 1), (0.42, 0.30, 0.19, 1), (0.13, 0.08, 0.05, 1), (0.65, 0.48, 0.29, 1)],
    ),
]
SRC_HAIR = [(0.17, 0.03, 0.02, 1), (0.39, 0.07, 0.02, 1), (0.04, 0.01, 0.03, 1), (1, 0.40, 0.06, 1)]
SRC_SCARF = [(0.92, 0.08, 0.02, 1), (0.53, 0.02, 0.02, 1), (0.18, 0.01, 0.03, 1), (0.32, 0.06, 0.03, 1)]
SRC_BLUE = [(0.01, 0.12, 0.20, 1), (0.01, 0.04, 0.09, 1)]
SRC_SKIN = {(0.69, 0.25, 0.08, 1), (0.55, 0.11, 0.05, 1), (0.92, 0.49, 0.19, 1), (0.32, 0.06, 0.03, 1)}
SRC_BODY = {
    (1, 0.51, 0.03, 1): 0,
    (0.84, 0.30, 0.05, 1): 1,
    (0.49, 0.10, 0.03, 1): 2,
    (1, 0.79, 0.48, 1): 3,
    (0.81, 0.27, 0.04, 1): 1,
    (0.40, 0.14, 0.07, 1): 2,
    (0.35, 0.07, 0.02, 1): 2,
    (0.71, 0.60, 0.42, 1): 0,
    (0.01, 0.12, 0.20, 1): 1,
    (0.01, 0.04, 0.09, 1): 2,
    (0.01, 0.01, 0.03, 1): 2,
    (0.05, 0.02, 0.04, 1): 2,
    (0.06, 0.01, 0.02, 1): 2,
    (0.09, 0.02, 0.04, 1): 2,
    (0.02, 0.01, 0.02, 1): 2,
    (0.01, 0, 0.02, 1): 2,
}


def key(c):
    return tuple(round(float(x), 2) for x in c)


def recolor(obj, pal, src):
    a = obj.data.color_attributes.get("Palette")
    if not a:
        return
    m = (
        {key(s): pal[i] for i, s in enumerate(src)}
        if not isinstance(src, dict)
        else {key(s): pal[i] for s, i in src.items()}
    )
    for d in a.data:
        if key(d.color) in m:
            d.color = m[key(d.color)]


def mat(name, color, metal=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = color
    m.use_nodes = True
    sh = m.node_tree.nodes.get("Principled BSDF")
    sh.inputs["Base Color"].default_value = color
    sh.inputs["Metallic"].default_value = metal
    sh.inputs["Roughness"].default_value = 0.82
    return m


def mesh(name, verts, faces, color, bone, arm, metal=0):
    me = bpy.data.meshes.new(name + " mesh")
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = arm
    ob.matrix_parent_inverse = arm.matrix_world.inverted()
    vg = ob.vertex_groups.new(name=bone)
    vg.add(list(range(len(verts))), 1, "REPLACE")
    mod = ob.modifiers.new("Humanoid skin", "ARMATURE")
    mod.object = arm
    ob.data.materials.append(mat(name + " material", color, metal))
    return ob


def box(name, c, s, col, bone, arm, metal=0):
    x, y, z = c
    sx, sy, sz = (v / 2 for v in s)
    v = [
        (x - sx, y - sy, z - sz),
        (x + sx, y - sy, z - sz),
        (x + sx, y + sy, z - sz),
        (x - sx, y + sy, z - sz),
        (x - sx, y - sy, z + sz),
        (x + sx, y - sy, z + sz),
        (x + sx, y + sy, z + sz),
        (x - sx, y + sy, z + sz),
    ]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return mesh(name, v, f, col, bone, arm, metal)


def sphere(name, c, s, col, bone, arm, n=10, rings=6, metal=0):
    x, y, z = c
    sx, sy, sz = s
    v = []
    for j in range(rings + 1):
        p = math.pi * j / rings
        for i in range(n):
            t = 2 * math.pi * i / n
            v.append(
                (
                    x + sx * math.sin(p) * math.cos(t),
                    y + sy * math.sin(p) * math.sin(t),
                    z + sz * math.cos(p),
                )
            )
    f = []
    for j in range(rings):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            c = (j + 1) * n + (i + 1) % n
            d = (j + 1) * n + i
            if j:
                f.append((a, b, c))
            if j < rings - 1:
                f.append((a, c, d))
    return mesh(name, v, f, col, bone, arm, metal)


def cyl(name, c, r, h, col, bone, arm, n=10, scale=(1, 1), metal=0):
    x, y, z = c
    v = []
    for zz in (z - h / 2, z + h / 2):
        for i in range(n):
            a = 2 * math.pi * i / n
            v.append((x + r * scale[0] * math.cos(a), y + r * scale[1] * math.sin(a), zz))
    f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        f.append((i, j, n + j, n + i))
    return mesh(name, v, f, col, bone, arm, metal)


def stripe(name, arm, a, b, width, col, bone="Spine"):
    x, y, z = a
    u, _, w = b
    dx = u - x
    dz = w - z
    L = math.hypot(dx, dz) or 1
    nx = -dz / L * width / 2
    nz = dx / L * width / 2
    return mesh(
        name,
        [(x + nx, y, z + nz), (x - nx, y, z - nz), (u - nx, y, w - nz), (u + nx, y, w + nz)],
        [(0, 1, 2, 3)],
        col,
        bone,
        arm,
    )


def skirt(name, arm, col):
    n = 12
    v = []
    for z, r in ((0.78, 0.17), (0.28, 0.28)):
        for i in range(n):
            a = 2 * math.pi * i / n
            v.append((r * math.cos(a), r * math.sin(a), z))
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1))]
    return mesh(name, v, f, col, "Hips", arm)


def hood_shell(name, arm):
    n = 24
    rings = 10
    v = []
    for j in range(rings + 1):
        phi = 0.08 + (2.18 - 0.08) * j / rings
        for i in range(n):
            theta = 2 * math.pi * i / n
            v.append(
                (
                    0.27 * math.sin(phi) * math.cos(theta),
                    0.08 + 0.27 * math.sin(phi) * math.sin(theta),
                    1.36 + 0.28 * math.cos(phi),
                )
            )
    f = []
    for j in range(rings):
        phi = 0.08 + (2.18 - 0.08) * (j + 0.5) / rings
        for i in range(n):
            theta = 2 * math.pi * (i + 0.5) / n
            front_distance = abs((theta - 1.5 * math.pi + math.pi) % (2 * math.pi) - math.pi)
            if phi > 0.62 and front_distance < 0.73:
                continue
            a = j * n + i
            b = j * n + (i + 1) % n
            c = (j + 1) * n + (i + 1) % n
            d = (j + 1) * n + i
            f.append((a, b, c, d))
    return mesh(name, v, f, (0.18, 0.045, 0.15, 1), "Head", arm)


def add_costume(c, arm, p):
    d = c["detail"]
    o = []
    if d == "bag":
        o += [
            sphere(
                p + " straw hair cap",
                (0, 0.02, 1.44),
                (0.28, 0.25, 0.19),
                (0.64, 0.37, 0.10, 1),
                "Head",
                arm,
            ),
            sphere(
                p + " swept fringe",
                (0, -0.19, 1.49),
                (0.22, 0.10, 0.09),
                (0.90, 0.61, 0.19, 1),
                "Head",
                arm,
            ),
            sphere(
                p + " seed bag",
                (0.30, -0.18, 0.75),
                (0.13, 0.095, 0.15),
                (0.50, 0.31, 0.12, 1),
                "Hips",
                arm,
            ),
            box(
                p + " bag flap",
                (0.30, -0.265, 0.83),
                (0.19, 0.035, 0.09),
                (0.77, 0.57, 0.26, 1),
                "Hips",
                arm,
            ),
            sphere(
                p + " seed", (0.30, -0.30, 0.89), (0.045, 0.028, 0.035), (0.96, 0.77, 0.28, 1), "Hips", arm
            ),
        ]
        for side in (-1, 1):
            x = side * 0.23
            o.append(
                cyl(
                    p + " long plait", (x, -0.285, 1.12), 0.055, 0.55, (0.76, 0.48, 0.15, 1), "Head", arm, 8
                )
            )
            for i in range(4):
                o.append(
                    sphere(
                        p + " braid knot",
                        (x, -0.34, 1.34 - i * 0.13),
                        (0.060, 0.035, 0.055),
                        (0.90, 0.64, 0.25, 1),
                        "Head",
                        arm,
                        8,
                        4,
                    )
                )
    elif d == "brush":
        o += [
            cyl(
                p + " belt brush handle",
                (0.31, -0.20, 0.78),
                0.026,
                0.27,
                (0.40, 0.20, 0.09, 1),
                "Hips",
                arm,
                8,
            ),
            box(
                p + " brush head",
                (0.31, -0.20, 0.94),
                (0.15, 0.08, 0.10),
                (0.62, 0.34, 0.13, 1),
                "Hips",
                arm,
            ),
        ]
        for i in range(4):
            o.append(
                box(
                    p + " bristle " + str(i),
                    (0.255 + i * 0.037, -0.248, 0.98),
                    (0.018, 0.018, 0.045),
                    (0.22, 0.10, 0.04, 1),
                    "Hips",
                    arm,
                )
            )
    elif d == "apron":
        o += [
            sphere(
                p + " swept hair", (0, 0.02, 1.42), (0.28, 0.24, 0.19), (0.12, 0.045, 0.09, 1), "Head", arm
            ),
            sphere(
                p + " visible bun",
                (0.20, -0.15, 1.43),
                (0.11, 0.11, 0.12),
                (0.09, 0.035, 0.065, 1),
                "Head",
                arm,
            ),
            sphere(
                p + " swept fringe",
                (-0.04, -0.19, 1.50),
                (0.22, 0.10, 0.09),
                (0.18, 0.065, 0.12, 1),
                "Head",
                arm,
            ),
            sphere(
                p + " plum head scarf",
                (0, 0.02, 1.54),
                (0.25, 0.23, 0.08),
                (0.30, 0.07, 0.17, 1),
                "Head",
                arm,
            ),
            sphere(
                p + " brass hair pin",
                (0.16, -0.18, 1.52),
                (0.035, 0.025, 0.025),
                (0.76, 0.47, 0.12, 1),
                "Head",
                arm,
                8,
                4,
            ),
            skirt(p + " plum skirt", arm, (0.24, 0.055, 0.15, 1)),
        ]
        v = [
            (-0.13, -0.275, 0.70),
            (0.13, -0.275, 0.70),
            (0.19, -0.275, 0.31),
            (-0.19, -0.275, 0.31),
            (-0.13, -0.23, 0.70),
            (0.13, -0.23, 0.70),
            (0.19, -0.23, 0.31),
            (-0.19, -0.23, 0.31),
        ]
        f = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        o += [
            mesh(p + " cream apron", v, f, (0.72, 0.62, 0.43, 1), "Hips", arm),
            box(
                p + " brass apron clasp",
                (0, -0.30, 0.68),
                (0.09, 0.035, 0.035),
                (0.74, 0.46, 0.12, 1),
                "Spine",
                arm,
                0.35,
            ),
        ]
    elif d == "sash":
        o.append(
            stripe(
                p + " blue striped sash",
                arm,
                (0.21, -0.22, 1),
                (-0.17, -0.22, 0.64),
                0.12,
                (0.08, 0.29, 0.44, 1),
            )
        )
        for i in range(3):
            t = (i + 1) / 4
            x = 0.21 - 0.38 * t
            z = 1 - 0.36 * t
            o.append(
                stripe(
                    p + " sash stripe " + str(i),
                    arm,
                    (x + 0.025, -0.245, z + 0.025),
                    (x - 0.025, -0.245, z - 0.025),
                    0.025,
                    (0.69, 0.59, 0.40, 1),
                )
            )
        o += [
            cyl(
                p + " blue knitted cap",
                (0, -0.02, 1.49),
                0.255,
                0.17,
                (0.035, 0.20, 0.34, 1),
                "Head",
                arm,
                12,
                (1, 0.85),
            ),
            sphere(
                p + " cap crown",
                (0, -0.02, 1.56),
                (0.21, 0.18, 0.075),
                (0.06, 0.26, 0.42, 1),
                "Head",
                arm,
                10,
                5,
            ),
            cyl(
                p + " cap brim",
                (0, -0.035, 1.405),
                0.29,
                0.045,
                (0.025, 0.14, 0.25, 1),
                "Head",
                arm,
                12,
                (1, 0.9),
            ),
        ]
    elif d == "hood":
        o += [
            hood_shell(p + " open-front hood", arm),
            sphere(
                p + " dark curl cap",
                (0, 0.02, 1.42),
                (0.21, 0.21, 0.15),
                (0.035, 0.02, 0.055, 1),
                "Head",
                arm,
                10,
                5,
            ),
        ]
        for side in (-1, 1):
            x = side * 0.24
            o.append(
                stripe(
                    p + " open hood edge",
                    arm,
                    (x, -0.23, 1.50),
                    (side * 0.18, -0.24, 1.12),
                    0.095,
                    (0.25, 0.075, 0.20, 1),
                    "Head",
                )
            )
            for i in range(3):
                o.append(
                    sphere(
                        p + " face-framing curl",
                        (side * (0.17 + i * 0.018), -0.29, 1.38 - i * 0.08),
                        (0.060, 0.045, 0.055),
                        (0.035, 0.018, 0.055, 1),
                        "Head",
                        arm,
                        8,
                        4,
                    )
                )
        for i, col in enumerate(
            ((0.68, 0.20, 0.24, 1), (0.71, 0.52, 0.23, 1), (0.15, 0.31, 0.24, 1), (0.32, 0.18, 0.34, 1))
        ):
            o.append(
                box(
                    p + " patchwork hem " + str(i),
                    (-0.18 + i * 0.12, -0.28, 0.45),
                    (0.10, 0.025, 0.09),
                    col,
                    "Hips",
                    arm,
                )
            )
    elif d == "helm":
        o += [
            sphere(
                p + " kettle helm dome",
                (0, -0.01, 1.46),
                (0.265, 0.245, 0.16),
                (0.20, 0.25, 0.28, 1),
                "Head",
                arm,
                12,
                6,
                0.55,
            ),
            cyl(
                p + " kettle helm brim",
                (0, -0.01, 1.385),
                0.30,
                0.05,
                (0.24, 0.30, 0.32, 1),
                "Head",
                arm,
                12,
                (1, 0.9),
                0.50,
            ),
            cyl(
                p + " helm rivet",
                (0, -0.258, 1.39),
                0.025,
                0.02,
                (0.50, 0.55, 0.54, 1),
                "Head",
                arm,
                8,
                (1, 0.35),
                0.55,
            ),
            box(
                p + " ledger cover",
                (-0.38, -0.16, 0.57),
                (0.18, 0.065, 0.22),
                (0.28, 0.13, 0.07, 1),
                "Hand.L",
                arm,
            ),
            box(
                p + " ledger pages",
                (-0.38, -0.198, 0.57),
                (0.14, 0.012, 0.18),
                (0.70, 0.60, 0.42, 1),
                "Hand.L",
                arm,
            ),
            cyl(
                p + " ledger clasp",
                (-0.38, -0.211, 0.57),
                0.018,
                0.02,
                (0.61, 0.40, 0.12, 1),
                "Hand.L",
                arm,
                8,
                (1, 0.3),
                0.35,
            ),
        ]
    return o


def idle_action(arm, name, gesture):
    a = bpy.data.actions.new(name + "_Idle")
    arm.animation_data_create()
    arm.animation_data.action = a
    phases = (0, 0.45, 0.85, 1.0, 0.55, -0.15, 0)
    sign = 1 if gesture in ("bag", "brush", "sash") else -1
    for frame, p in enumerate(phases, 1):
        q = arm.pose.bones
        values = {
            "Hips": (0, 0.012 * p, 0.004 * p),
            "Spine": (0, -0.018 * p, 0.008 * p),
            "Chest": (0, 0.012 * p, -0.012 * p),
            "Head": (0.004 * p, 0.022 * p, -0.012 * p),
            "UpperArm.L": (0.018 * p, 0, sign * 0.014 * p),
            "UpperArm.R": (-0.018 * p, 0, -sign * 0.014 * p),
            "LowerArm.L": (0.012 * p, 0, 0),
            "LowerArm.R": (-0.012 * p, 0, 0),
        }
        for b, angles in values.items():
            q[b].rotation_mode = "QUATERNION"
            q[b].rotation_quaternion = mathutils.Euler(angles, "XYZ").to_quaternion()
            q[b].keyframe_insert(data_path="rotation_quaternion", frame=frame, group="Resident idle")
    return a


def clone(c):
    p = c["name"].title()
    base = next(o for o in bpy.data.objects if o.type == "ARMATURE" and o.name == "Humanoid")
    arm = base.copy()
    arm.data = base.data.copy()
    arm.name = p + " • Humanoid"
    bpy.context.scene.collection.objects.link(arm)
    arm.hide_render = False
    arm.animation_data_create()
    arm.animation_data.action = None
    objects = [arm]
    for src in [x for x in bpy.data.objects if x.type == "MESH" and x.parent == base]:
        if src.name.startswith("01") and c["detail"] != "brush":
            continue
        ob = src.copy()
        ob.data = src.data.copy()
        ob.name = p + " • " + src.name.split("•")[-1].strip()
        ob.data.name = ob.name + " mesh"
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = arm
        ob.matrix_parent_inverse = src.matrix_parent_inverse.copy()
        ob.location = src.location.copy()
        ob.rotation_euler = src.rotation_euler.copy()
        ob.hide_render = False
        for m in ob.modifiers:
            if m.type == "ARMATURE":
                m.object = arm
        objects.append(ob)
        if src.name.startswith("01"):
            recolor(ob, c["hair"], SRC_HAIR)
        elif src.name.startswith("02"):
            recolor(ob, c["scarf"], SRC_SCARF)
        elif src.name.startswith("03"):
            recolor(ob, c["body"], SRC_BODY)
        elif src.name.startswith("04"):
            recolor(ob, c["pants"], SRC_BODY)
        elif src.name.startswith("00"):
            attr = ob.data.color_attributes.get("Palette")
            if attr:
                for d in attr.data:
                    if key(d.color) == (1.0, 0.92, 0.67, 1.0):
                        d.color = (0.84, 0.69, 0.45, 1.0)
        elif src.name.startswith("05"):
            attr = ob.data.color_attributes.get("Palette")
            if attr:
                mp = {key(SRC_BLUE[i]): c["sleeve"][i] for i in range(2)}
                for d in attr.data:
                    k = key(d.color)
                    if k not in SRC_SKIN and k in mp:
                        d.color = mp[k]
    objects.extend(add_costume(c, arm, p))
    arm.animation_data.action = idle_action(arm, p, c["detail"])
    return arm, objects


def remove(objects):
    for o in objects:
        bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions):
        if a.name.endswith("_Idle") and a.users == 0:
            bpy.data.actions.remove(a)


def export_all():
    for c in PEOPLE:
        arm, objects = clone(c)
        bpy.ops.object.select_all(action="DESELECT")
        for o in objects:
            o.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.export_scene.gltf(
            filepath=str(OUT / (c["name"] + ".glb")),
            export_format="GLB",
            use_selection=True,
            export_animations=True,
            export_animation_mode="ACTIONS",
            export_skins=True,
            export_yup=True,
            export_apply=False,
            export_force_sampling=True,
        )
        print("EXPORTED", c["name"])
        remove(objects)


def setup_render():
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE_NEXT"
    s.render.resolution_x = 64
    s.render.resolution_y = 64
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.color_depth = "8"
    s.render.film_transparent = True
    s.view_settings.view_transform = "Standard"
    if hasattr(s, "eevee"):
        s.eevee.taa_render_samples = 1
    cd = bpy.data.cameras.new("Resident camera")
    cam = bpy.data.objects.new("Resident camera", cd)
    s.collection.objects.link(cam)
    cam.location = (0, -5, 0.795)
    cam.rotation_euler = (math.radians(90), 0, 0)
    cd.type = "ORTHO"
    cd.ortho_scale = 2.12
    s.camera = cam
    ld = bpy.data.lights.new("Resident softbox", "AREA")
    light = bpy.data.objects.new("Resident softbox", ld)
    s.collection.objects.link(light)
    light.location = (-2, -3, 3)
    ld.energy = 240
    ld.size = 4
    w = bpy.data.worlds.new("Resident transparent world")
    s.world = w
    w.color = (0.3, 0.3, 0.3)
    return s


def render_sheet(path):
    s = setup_render()
    pixels = [0.0] * (384 * 384 * 4)
    with tempfile.TemporaryDirectory(prefix="resident-render-", dir=str(OUT)) as temp:
        for row, c in enumerate(PEOPLE):
            arm, objects = clone(c)
            for frame in range(1, 7):
                s.frame_set(frame)
                bpy.context.view_layer.update()
                filepath = str(Path(temp) / (str(row) + "_" + str(frame) + ".png"))
                s.render.filepath = filepath
                bpy.ops.render.render(write_still=True)
                rrimg = bpy.data.images.load(filepath, check_existing=False)
                src = [0.0] * (64 * 64 * 4)
                rrimg.pixels.foreach_get(src)
                bpy.data.images.remove(rrimg)
                dstrow = 5 - row
                for y in range(64):
                    dst = ((dstrow * 64 + y) * 384 + (frame - 1) * 64) * 4
                    sp = y * 64 * 4
                    for i in range(256):
                        pixels[dst + i] = src[sp + i]
            remove(objects)
    assert len(pixels) == 384 * 384 * 4
    img = bpy.data.images.new("Bellhollow residents", width=384, height=384, alpha=True, float_buffer=False)
    img.pixels.foreach_set(pixels)
    img.filepath_raw = str(path)
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def main():
    for o in bpy.data.objects:
        if o.name in (
            "Humanoid",
            "00 • Face",
            "01 • Hair",
            "02 • Neckerchief",
            "03 • Tunic and satchel",
            "04 • Breeches and boots",
            "05 • Sleeves and hands",
        ):
            o.hide_render = True
    if "--render-only" not in sys.argv:
        export_all()
    if "--render-only" in sys.argv or "--render-study" in sys.argv:
        path = Path(tempfile.gettempdir()) / "bellhollow-rig-study.png"
        render_sheet(path)
        print("SHEET", path)


if __name__ == "__main__":
    main()
