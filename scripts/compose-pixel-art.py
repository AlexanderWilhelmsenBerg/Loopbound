"""Build Loopbound's composed map artwork and clothed protagonist from local artist packs.

Requires Pillow. Pass the original itch.io ZIPs in the order Cainos, Eris Esra, Tiny Tileset Village LITE.
Only the game-specific compositions are shipped. See docs/gameplay/pixel-art.md.
"""

import argparse
from io import BytesIO
from pathlib import Path
from random import Random
from zipfile import ZipFile

from PIL import Image, ImageDraw, ImageOps

SIZE = (1152, 768)
OUT = Path(__file__).resolve().parents[1] / "src/ui/art"
TILE = 32


def read(archive, name):
    return Image.open(BytesIO(archive.read(name))).convert("RGBA")


def box(draw, x, y, w, h, color):
    draw.rectangle((x, y, x + w - 1, y + h - 1), fill=color)


class Terrain:
    def __init__(self, archive):
        self.grass = read(archive, "Texture/TX Tileset Grass.png")
        self.plants = read(archive, "Texture/Extra/TX Plant with Shadow.png")
        self.props = read(archive, "Texture/Extra/TX Props with Shadow.png")

    def stamp(self, scene, sheet, position, asset, tint=None):
        col, row, w, h = asset
        src = sheet.crop((col * TILE, row * TILE, (col + w) * TILE, (row + h) * TILE))
        if tint:
            mixed = Image.blend(src, Image.new("RGBA", src.size, tint), 0.32)
            mixed.putalpha(src.getchannel("A"))
            src = mixed
        scene.alpha_composite(src, position)

    def ground(self, dark=False):
        scene = Image.new("RGBA", SIZE, "#494b2f" if dark else "#727046")
        random = Random(147 if dark else 119)
        for y in range(0, SIZE[1], TILE):
            for x in range(0, SIZE[0], TILE):
                col = random.choice((0, 0, 0, 1, 1, 4, 5, 6))
                self.stamp(scene, self.grass, (x, y), (col, random.randrange(4), 1, 1),
                           "#303f3e" if dark else "#82804c")
        return scene

    def grove(self, scene, positions, dark=False):
        for i, (x, y) in enumerate(sorted(positions, key=lambda p: p[1])):
            self.stamp(scene, self.plants, (x, y), ((1, 5, 9)[i % 3], 0, 3, 5),
                       "#253e35" if dark else None)

    def path(self, scene, points, width, dark=False):
        draw = ImageDraw.Draw(scene)
        colors = ("#4d4e39", "#55513c", "#625b43") if dark else ("#76704b", "#858052", "#a28b64")
        random = Random(width * len(points))
        centers = []
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            steps = max(2, round(((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5 / 8))
            centers.extend((
                round(x1 + (x2 - x1) * i / steps) + random.randrange(-3, 4),
                round(y1 + (y2 - y1) * i / steps) + random.randrange(-3, 4),
                width // 2 + random.randrange(-2, 3),
            ) for i in range(steps))
        centers.append((*points[-1], width // 2))
        centerline = [(x, y) for x, y, _ in centers]
        for shell, color in enumerate(colors):
            draw.line(centerline, fill=color, width=width - 6 * shell, joint="curve")
            for x, y, radius in centers:
                r = radius - shell * 3
                draw.ellipse((x - r, y - r, x + r, y + r), fill=color)
        for x, y, radius in centers:
            for _ in range(radius // 3):
                px = x + random.randrange(-radius + 6, radius - 5)
                py = y + random.randrange(-radius + 6, radius - 5)
                if (px - x) ** 2 + (py - y) ** 2 < (radius - 6) ** 2:
                    box(draw, px, py, random.randrange(1, 4), 1, colors[1])

    def paving(self, scene, x, y, cols, rows, dark=False):
        draw = ImageDraw.Draw(scene)
        random = Random(x + y)
        tones = ("#646554", "#6e6d59", "#777563") if dark else ("#8b8167", "#a09578", "#998a70", "#a99d80")
        mortar = "#525447" if dark else "#847759"
        for row in range(rows * 2):
            py = y + row * 16
            for column in range(cols * 2):
                px = x + column * 16 + row % 2 * 8
                if row in (0, rows * 2 - 1) and (column in (0, cols * 2 - 1) or random.randrange(8) == 0):
                    continue
                box(draw, px, py, 16, 16, mortar)
                box(draw, px + 1, py + 1, 14, 14, random.choice(tones))
                box(draw, px + 2, py + 1, 13, 2, tones[-1])
                box(draw, px + 2, py + 13, 10, 1, tones[0])


def building(scene, x, y, w, wall, roof, tall=False):
    draw = ImageDraw.Draw(scene)
    h = 58 if tall else 48
    ink = "#3b3029"
    beam = "#6a503a"
    light = "#be9f7a"
    eaves = y + 31
    end = x + w
    mid = x + w // 2
    draw.polygon([(x + 3, eaves - 2), (end - 4, eaves - 2), (end + 4, y + h + 6),
                  (end - 1, y + h + 10), (x + 5, y + h + 10)], fill="#5b543a")
    box(draw, x + 3, eaves - 3, w - 7, h - 23, ink)
    box(draw, x + 5, eaves + 1, w - 11, h - 27, wall)
    for pillar in (x + 5, mid - 9, mid + 9, end - 8):
        box(draw, pillar, eaves, 2, h - 30, beam)
        box(draw, pillar + 1, eaves, 1, h - 30, light)
    for k in range(x + 12, end - 11, 13):
        if abs(k - mid) < 8:
            continue
        box(draw, k - 2, eaves + 4, 9, 11, beam)
        box(draw, k - 1, eaves + 5, 7, 8, "#302d28")
        box(draw, k + 1, eaves + 6, 4, 6, "#d19b57")
        box(draw, k + 3, eaves + 6, 1, 6, "#785637")
        box(draw, k - 2, eaves + 13, 9, 1, light)
    draw.polygon([(x, eaves), (x + 11, y + 7), (end - 13, y + 7),
                  (end - 2, eaves - 6), (end + 1, eaves)], fill=ink)
    draw.polygon([(x + 3, eaves - 2), (x + 12, y + 9), (end - 14, y + 9),
                  (end - 5, eaves - 5), (end - 3, eaves - 2)], fill=roof)
    r, g, b = bytes.fromhex(roof[1:])
    glint = (r + 28, g + 26, b + 19)
    shade = (r - 18, g - 14, b - 10)
    for row in range(11, 30, 4):
        inset = (30 - row) // 2
        box(draw, x + 4 + inset, y + row, w - 9 - inset * 2, 1, shade)
        for k in range(x + 5 + inset + row % 3, end - 7 - inset, 7):
            box(draw, k, y + row + 1, 5, 1, glint)
            box(draw, k + 5, y + row + 1, 1, 2, shade)
    box(draw, x + 3, eaves, w - 5, 3, "#806045")
    box(draw, x + 6, eaves, w - 12, 1, light)
    box(draw, mid - 6, y + h - 11, 12, 15, ink)
    box(draw, mid - 4, y + h - 10, 8, 13, "#88694a")
    box(draw, mid - 3, y + h - 9, 1, 11, "#aa8b67")
    box(draw, mid + 1, y + h - 4, 2, 1, "#d3b884")
    box(draw, mid - 8, y + h + 4, 16, 3, "#a99a7a")


def stall(scene, x, y, w, cloth, stripe, herbs=False):
    d = ImageDraw.Draw(scene)
    box(d, x + 5, y + 13, w, 26, "#534e34")
    box(d, x + 4, y + 7, 3, 30, "#3c3027")
    box(d, x + w - 7, y + 7, 3, 30, "#3c3027")
    box(d, x, y, w, 13, "#382d28")
    box(d, x + 1, y + 1, w - 2, 11, cloth)
    for offset in range(5, w - 4, 9):
        box(d, x + offset, y + 1, 4, 12, stripe)
    box(d, x + 3, y + 24, w - 6, 7, "#5e4332")
    box(d, x + 3, y + 24, w - 6, 2, "#bc9060")
    for offset in range(9, w - 6, 7):
        box(d, x + offset, y + 20, 5, 4, "#384a2e" if herbs else "#996e3d")
        box(d, x + offset + 1, y + 18, 3, 3, "#8a9d57" if herbs else "#dfb476")


class VillageKit:
    def __init__(self, archive):
        self.summer = {
            name: read(archive, f"objects/summer/{name}.png")
            for name in (
                "house_cottage", "fence_h", "fence_v", "fence_post",
                "flowers_red", "barrel", "crate", "sign_post", "bush", "rock_small",
            )
        }
        self.small_cottage = read(archive, "classic_v1/objects/house_cottage.png")

    def place(self, scene, name, x, y, mirror=False, tint=None):
        asset = self.small_cottage if name == "small_cottage" else self.summer[name]
        if mirror:
            asset = ImageOps.mirror(asset)
        if tint:
            asset = tinted(asset, tint, 0.24)
        scene.alpha_composite(asset, (x, y))

    def fence(self, scene, x, y, segments, vertical=False):
        name = "fence_v" if vertical else "fence_h"
        for i in range(segments):
            self.place(scene, name, x + (0 if vertical else 32 * i), y + (32 * i if vertical else 0))
        self.place(scene, "fence_post", x + (0 if vertical else 32 * segments), y + (32 * segments if vertical else 0))


def tinted(asset, color, strength):
    mixed = Image.blend(asset, Image.new("RGBA", asset.size, color), strength)
    mixed.putalpha(asset.getchannel("A"))
    return mixed


def edge_trees(seed, borders, clusters):
    random = Random(seed)
    positions = []
    for left, top, right, bottom in borders:
        for x in range(left, right, 57):
            for y in range(top, bottom, 78):
                positions.append((x + random.randrange(-13, 14), y + random.randrange(-16, 17)))
    for center, offsets in clusters:
        positions.extend((center[0] + dx, center[1] + dy) for dx, dy in offsets)
    return positions


def scatter(terrain, scene, seed, patches, dark=False):
    random = Random(seed)
    for x, y, rx, ry, count in patches:
        for _ in range(count):
            px = x + random.randrange(-rx, rx)
            py = y + random.randrange(-ry, ry)
            terrain.stamp(scene, terrain.props, (px, py), (random.choice((7, 8, 9)), 15, 1, 1),
                          "#404d43" if dark else "#797a53")


def drawing_room(scene, builder, origin, size, *args, **kwargs):
    # Hand-drawn architecture keeps the same pixel density as the commercial pack.
    local = Image.new("RGBA", size)
    builder(local, *args, **kwargs)
    scene.alpha_composite(local.resize((size[0] * 2, size[1] * 2), Image.Resampling.NEAREST), origin)


def wash_line(scene, x, y):
    draw = ImageDraw.Draw(scene)
    draw.line(((x, y), (x + 2, y + 38), (x + 8, y + 41)), fill="#483b2b", width=3)
    draw.line(((x + 68, y - 6), (x + 70, y + 32)), fill="#483b2b", width=3)
    draw.line(((x, y + 3), (x + 32, y + 7), (x + 68, y - 3)), fill="#b5a387", width=2)
    for dx, dy, w, h, cloth in [(8, 4, 13, 13, "#dfd2ad"), (24, 6, 10, 16, "#989b87"),
                                (40, 4, 17, 11, "#b78668"), (59, 0, 7, 10, "#d5c6a2")]:
        box(draw, x + dx, y + dy, w, h, cloth)
        box(draw, x + dx, y + dy + h - 2, w, 2, "#867d65")


def woodpile(scene, x, y):
    draw = ImageDraw.Draw(scene)
    for row, count in enumerate((6, 5, 4)):
        for col in range(count):
            px, py = x + col * 8 + row * 4, y - row * 6
            box(draw, px, py, 13, 8, "#563f2f")
            box(draw, px + 2, py + 1, 10, 3, "#82603b")
            draw.ellipse((px, py, px + 7, py + 7), fill="#c2915b", outline="#695039")


def well(scene, x, y):
    d = ImageDraw.Draw(scene)
    d.ellipse((x, y + 8, x + 74, y + 59), fill="#625c42")
    d.ellipse((x, y, x + 68, y + 50), fill="#7f7661")
    d.ellipse((x + 3, y, x + 65, y + 43), fill="#a69a7d")
    d.ellipse((x + 10, y + 6, x + 58, y + 36), fill="#494d43")
    d.ellipse((x + 13, y + 11, x + 55, y + 34), fill="#53736c")
    for offset in (8, 20, 34, 49, 60):
        d.line(((x + offset, y + 33), (x + offset, y + 44)), fill="#746b55", width=2)
    d.line(((x + 20, y + 20), (x + 29, y + 18), (x + 40, y + 19)), fill="#86a699", width=2)
    box(d, x + 4, y - 20, 5, 50, "#634e35")
    box(d, x + 60, y - 20, 5, 51, "#634e35")
    box(d, x + 2, y - 23, 65, 7, "#8d6a46")
    d.line(((x + 35, y - 16), (x + 35, y + 14)), fill="#bfb08b", width=2)


def village(terrain, kit):
    scene = terrain.ground()
    paths = [
        ([(576, 789), (581, 664), (545, 577), (537, 487), (515, 392), (535, 309),
          (597, 249), (625, 187), (652, 74), (688, -25)], 86),
        ([(132, 280), (201, 296), (278, 325), (379, 379), (513, 426), (672, 423),
          (736, 355), (804, 302), (896, 267), (1050, 245)], 57),
        ([(105, 548), (213, 536), (314, 546), (412, 528), (550, 532), (685, 551),
          (772, 572), (884, 575), (1010, 546)], 56),
        ([(201, 296), (216, 231), (274, 188), (361, 178), (429, 210), (490, 264), (535, 309)], 37),
        ([(772, 572), (780, 668), (864, 709), (969, 688), (1010, 553), (1042, 427), (1050, 245)], 36),
    ]
    for points, width in paths:
        terrain.path(scene, points, width)
    terrain.paving(scene, 391, 377, 9, 5)
    terrain.paving(scene, 756, 292, 4, 2)
    terrain.paving(scene, 748, 522, 5, 2)
    terrain.grove(scene, edge_trees(
        472, [(-65, -113, 115, 670), (1057, -111, 1200, 795), (79, -107, 578, -28),
              (746, -112, 1083, -27), (-45, 665, 310, 760), (892, 722, 1100, 805)],
        [((390, 6), ((0, 0), (78, -36))), ((943, 45), ((0, 0), (80, 15))),
         ((29, 463), ((0, 0), (57, 35))), ((321, 635), ((0, 0), (61, 23))),
         ((694, 697), ((0, 0), (86, 7)))],
    ))
    scatter(terrain, scene, 514, [(147, 409, 57, 50, 20), (988, 332, 68, 36, 13),
                                 (664, 625, 35, 40, 9), (413, 86, 63, 26, 12),
                                 (225, 665, 51, 18, 10), (646, 350, 47, 27, 7)])
    for x, y, length, vertical in [
        (104, 116, 4, False), (104, 118, 4, True), (296, 51, 4, False),
        (1002, 95, 3, True), (80, 578, 5, False), (244, 596, 3, True),
        (880, 600, 3, False), (974, 602, 2, True), (838, 133, 4, False), (735, 473, 4, False),
    ]:
        kit.fence(scene, x, y, length, vertical)
    for name, x, y, mirror, color in [
        ("house_cottage", 109, 108, False, None), ("small_cottage", 288, 83, True, "#77755f"),
        ("house_cottage", 375, 136, True, "#606f64"), ("small_cottage", 417, 33, False, "#8c694d"),
        ("house_cottage", 845, 85, False, "#777c5e"), ("small_cottage", 941, 166, True, "#926449"),
        ("house_cottage", 93, 520, True, "#946a52"), ("small_cottage", 279, 573, False, "#6d7e70"),
        ("house_cottage", 322, 527, False, "#8d7655"), ("house_cottage", 864, 556, False, "#876952"),
        ("small_cottage", 1010, 476, True, "#717662"), ("small_cottage", 720, 587, False, "#8a6747"),
    ]:
        kit.place(scene, name, x, y, mirror, color)

    # The inn opens onto the square. The kiln, cottages and inn are scenery.
    drawing_room(scene, building, (201, 225), (104, 78), 4, 2, 94, "#a88b6c", "#855044", tall=True)
    drawing_room(scene, building, (738, 166), (100, 78), 4, 2, 90, "#aaa397", "#4b6262", tall=True)
    drawing_room(scene, building, (890, 331), (80, 63), 3, 3, 72, "#9e8d71", "#62574e")
    drawing_room(scene, stall, (406, 364), (70, 42), 1, 0, 65, "#aa614b", "#eccb8f")
    drawing_room(scene, stall, (562, 440), (56, 41), 1, 1, 48, "#b58b58", "#d4be86")
    drawing_room(scene, stall, (766, 488), (68, 44), 1, 1, 61, "#547051", "#8ca371", herbs=True)
    well(scene, 524, 391)
    for x, y in ((154, 628), (350, 642), (963, 669), (891, 190)):
        wash_line(scene, x, y)
    for x, y in ((245, 358), (919, 445), (902, 651), (310, 157), (112, 646)):
        woodpile(scene, x, y)
    for name, points in {
        "flowers_red": [(181, 243), (243, 500), (781, 332), (822, 567), (895, 691), (457, 127), (985, 205)],
        "bush": [(143, 499), (308, 483), (1048, 548), (687, 687), (819, 616), (139, 686), (680, 93)],
        "barrel": [(221, 351), (372, 360), (994, 396), (573, 507), (777, 517), (931, 694)],
        "crate": [(419, 448), (401, 450), (708, 330), (323, 362), (929, 435), (797, 530)],
        "sign_post": [(282, 355), (611, 187), (655, 609)],
    }.items():
        for x, y in points:
            kit.place(scene, name, x, y)

    d = ImageDraw.Draw(scene)
    for x, y in ((249, 255), (854, 208), (932, 363)):
        box(d, x, y, 19, 27, "#4c4037")
        box(d, x + 2, y + 2, 14, 24, "#8e8174")
        box(d, x - 2, y - 3, 21, 7, "#53483b")
        box(d, x + 1, y - 3, 15, 3, "#a59886")
    # A painted mug and a bench by the tavern door.
    box(d, 330, 326, 30, 22, "#433326")
    box(d, 332, 328, 26, 18, "#946844")
    box(d, 340, 333, 9, 9, "#ecd2a1")
    box(d, 349, 335, 4, 5, "#dbb47e")
    box(d, 337, 363, 45, 7, "#87613f")
    box(d, 342, 370, 4, 7, "#58412d")
    box(d, 370, 370, 4, 7, "#58412d")
    for x in (529, 604):
        box(d, x, 649, 15, 42, "#514334")
        box(d, x + 2, 651, 11, 33, "#997b52")
        box(d, x - 3, 646, 20, 9, "#6c5337")
    d.line(((530, 653), (550, 637), (594, 637), (616, 653)), fill="#6d5338", width=6, joint="curve")
    return scene


def hollow(terrain):
    scene = terrain.ground(dark=True)
    clearing = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(clearing)
    d.polygon([(136, 316), (254, 210), (446, 159), (610, 183), (728, 217), (884, 228),
               (1004, 338), (973, 489), (1010, 582), (900, 676), (697, 619),
               (606, 696), (417, 676), (253, 621), (135, 522)], fill=(89, 88, 55, 70))
    scene.alpha_composite(clearing)
    for points, width in [
        ([(512, 790), (504, 682), (556, 586), (557, 478), (522, 388), (555, 327), (624, 229)], 42),
        ([(129, 385), (226, 393), (337, 384), (425, 412), (550, 433), (660, 386),
          (786, 369), (882, 326), (1037, 292), (1167, 271)], 36),
        ([(141, 599), (260, 571), (348, 542), (438, 566), (550, 542), (669, 513),
          (769, 545), (883, 578), (987, 595)], 23),
        ([(337, 384), (334, 337), (323, 311), (340, 256), (387, 198)], 25),
    ]:
        terrain.path(scene, points, width, dark=True)

    d = ImageDraw.Draw(scene)
    stream = [(672, -25), (653, 74), (630, 129), (641, 183), (674, 226), (717, 255),
              (760, 272), (789, 322), (799, 374), (850, 395), (921, 413), (982, 468),
              (1033, 519), (1169, 554)]
    for width, color in ((37, "#434634"), (28, "#59604c"), (22, "#405c57"), (16, "#4d7770")):
        d.line(stream, fill=color, width=width, joint="curve")
    for x, y in ((630, 127), (647, 190), (716, 255), (770, 289), (839, 389), (904, 409), (985, 470)):
        d.line(((x - 4, y - 1), (x + 4, y + 2)), fill="#80a29a", width=2)
    for i in range(5):
        x, y = 783 + 5 * i, 360 + 5 * i
        box(d, x, y, 13, 9, "#726e58")
        box(d, x + 1, y + 1, 10, 2, "#999580")

    random = Random(812)
    for ox, oy in ((200, 352), (245, 465), (390, 326), (566, 288), (655, 427),
                   (723, 441), (869, 477), (907, 358), (426, 628), (628, 586), (764, 587)):
        for _ in range(22):
            x, y = ox + random.randrange(-31, 32), oy + random.randrange(-24, 25)
            d.line(((x - 3, y - 2), (x, y + 2), (x + 2, y - 3)), fill=random.choice(
                ("#77794d", "#6b6f43", "#7e7c4d", "#5e633b")), width=2)

    scatter(terrain, scene, 27, [(310, 260, 64, 40, 9), (655, 224, 68, 53, 10),
                                 (674, 461, 92, 33, 10), (368, 472, 60, 36, 7),
                                 (249, 558, 59, 51, 8), (885, 514, 81, 35, 7),
                                 (891, 247, 82, 42, 16)])
    terrain.grove(scene, edge_trees(
        912, [(-64, -94, 155, 783), (1020, -115, 1210, 265), (1028, 322, 1200, 785),
              (103, -97, 560, 122), (725, -94, 1060, 118), (104, 616, 445, 810),
              (616, 654, 1070, 810)],
        [((218, 138), ((-44, -3), (25, -9), (62, -73))), ((458, 170), ((-26, -5), (40, -16))),
         ((144, 438), ((0, 0), (61, 2))), ((364, 546), ((0, 0), (69, 14))),
         ((827, 150), ((-15, 0), (41, -27))), ((920, 490), ((65, -21), (93, 14))),
         ((637, 500), ((0, 0), (57, 8))), ((834, 589), ((0, 0), (96, 14)))],
    ), dark=True)
    d = ImageDraw.Draw(scene)
    d.ellipse((443, 394, 610, 476), fill="#484535")
    d.ellipse((458, 403, 593, 459), fill="#6a5d41")
    for branch in [
        [(516, 392), (475, 431), (450, 446), (425, 449)],
        [(525, 398), (504, 428), (496, 463), (478, 474)],
        [(548, 396), (570, 423), (610, 431), (633, 451)],
        [(543, 384), (565, 402), (591, 406), (607, 415)],
        [(521, 407), (542, 444), (537, 472)],
    ]:
        d.line(branch, fill="#353429", width=15, joint="curve")
        d.line(branch, fill="#79674a", width=6, joint="curve")
    terrain.stamp(scene, terrain.plants, (478, 253), (5, 0, 3, 5), "#2d4438")
    d.ellipse((514, 400, 547, 431), fill="#302d26")
    d.arc((506, 389, 554, 434), 184, 352, fill="#846f4e", width=5)
    return scene


def hollow_details(terrain):
    shrine = Image.new("RGBA", SIZE)
    terrain.paving(shrine, 277, 249, 3, 2, dark=True)
    for x, y, asset in [
        (282, 261, (13, 11, 2, 2)), (335, 228, (13, 6, 2, 2)),
        (275, 253, (7, 6, 1, 1)), (304, 231, (7, 6, 1, 1)), (333, 298, (7, 15, 1, 1)),
        (280, 308, (8, 15, 1, 1)), (361, 278, (9, 15, 1, 1)),
        (308, 264, (9, 2, 2, 2)),
    ]:
        terrain.stamp(shrine, terrain.props, (x, y), asset, "#54604d")
    return shrine


def village_details(terrain):
    loft = Image.new("RGBA", SIZE)
    terrain.paving(loft, 702, 194, 3, 2)
    drawing_room(loft, building, (688, 89), (68, 82), 4, 2, 58, "#af9a83", "#67685c", tall=True)
    draw = ImageDraw.Draw(loft)
    box(draw, 737, 145, 21, 22, "#463a31")
    draw.polygon([(742, 163), (744, 153), (750, 149), (755, 163)], fill="#dca35c")
    box(draw, 740, 163, 16, 3, "#e0b274")
    terrain.stamp(loft, terrain.props, (794, 183), (5, 1, 1, 1))
    return loft



def frame(archive, action, column, row=0):
    sheet = read(archive, f"16x32/16x32 {action}-Sheet.png")
    # v4.2 uses a 48 px source cell, with the feet at its bottom edge.
    left, top = column * 48, row * 48
    return sheet.crop((left + 8, top + 16, left + 40, top + 48))


def clothed(src, hair, cape, skin, long_hair):
    avatar = Image.new("RGBA", (32, 32))
    left, top, right, _ = src.getbbox()
    draw = ImageDraw.Draw(avatar)
    dark = "#252827"
    # The cloak is a separate shape under the figure, so it follows the pose.
    draw.polygon([(13, top + 12), (19, top + 12), (23, 27), (10, 28)], fill=dark)
    draw.polygon([(13, top + 13), (19, top + 13), (22, 26), (11, 27)], fill=cape[0])
    for y in range(32):
        for x in range(32):
            r, g, b, a = src.getpixel((x, y))
            if not a:
                continue
            bright = max(r, g, b)
            row = y - top
            if bright < 68:
                color = dark
            elif row < 6 or (row < (12 if long_hair else 9) and (x <= left + 2 or x >= right - 3)):
                color = hair[0] if bright < 190 or x > 17 else hair[1]
            elif row < 11 or (row >= 15 and row < 20 and (x < 11 or x > 20)):
                color = skin[0] if bright < 190 or x > 18 else skin[1]
            elif y > 28:
                color = "#574434" if x < 18 else "#3f322d"
            elif row > 18:
                color = "#4b5155" if x < 18 else "#353b40"
            else:
                color = cape[1] if bright > 190 and x < 18 else cape[0]
            draw.point((x, y), fill=color)
    box(draw, 12, top + 17, 8, 1, "#554737")
    box(draw, 15, top + 12, 2, 2, "#cda75d")
    draw.point((15, top + 12), fill="#f7d697")
    return avatar


def blade(d, hand, tip):
    x, y = hand
    d.line([hand, tip], fill="#2c3136", width=4)
    d.line([hand, tip], fill="#b3bec3", width=2)
    d.point(tip, fill="#eef0d9")
    d.line([(x - 2, y + 1), (x + 2, y - 1)], fill="#c09055", width=2)


def character(archive):
    # Column order is the UI atlas contract in Sprite.tsx.
    poses = [
        ("Idle", 0, 0), ("Idle", 1, 0),
        *[("Walk", i, 0) for i in range(4)],
        *[("Run", i, 0) for i in range(6)],
        ("Idle", 0, 1),
        *[("Punch", i, 1) for i in (0, 1, 3, 5)],
        *[("Interact", i, 1) for i in (0, 1, 2, 3)],
        *[("Interact", i, 1) for i in (0, 1, 2, 3)],
        *[("Interact", i, 1) for i in (0, 1, 2, 3)],
        ("Hit", 0, 1), ("Idle", 0, 0)
    ]
    bodies = [frame(archive, *pose) for pose in poses]
    atlas = Image.new("RGBA", (len(bodies) * 32, 10 * 32))
    hair_sets = [
        ["#4a3320", "#54402c", "#7a705f", "#a29489", "#dad4cc"],
        ["#744729", "#694530", "#896f5e", "#ae9f95", "#e5dbd7"],
    ]
    cloaks = [("#3c5a47", "#608262"), ("#3c5a47", "#608262"), ("#3f546a", "#66849e"),
              ("#504a63", "#736c89"), ("#494253", "#73667d")]
    for variant in range(10):
        kind, age = divmod(variant, 5)
        hair_color = hair_sets[kind][age]
        r, g, b = bytes.fromhex(hair_color[1:])
        hair = (hair_color, (min(r + 29, 255), min(g + 26, 255), min(b + 24, 255)))
        skin = ("#b88463", "#e3b891") if kind == 0 else ("#c29170", "#eac19d")
        for i, body in enumerate(bodies):
            sprite = clothed(body, hair, cloaks[age], skin, bool(kind))
            d = ImageDraw.Draw(sprite)
            if 12 <= i <= 16:
                hands = [(20, 22), (19, 21), (23, 20), (23, 22), (20, 23)]
                tips = [(25, 9), (24, 9), (29, 12), (30, 22), (28, 28)]
                blade(d, hands[i - 12], tips[i - 12])
            elif 17 <= i <= 20:
                hand = [(21, 21), (20, 17), (19, 15), (21, 20)][i - 17]
                box(d, *hand, 3, 3, "#bb8244")
                d.point(hand, fill="#e4b97b")
            elif 21 <= i <= 24:
                hand = [(20, 21), (22, 18), (24, 16), (24, 19)][i - 21]
                d.line([(18, 23), hand], fill=skin[0], width=2)
                d.point(hand, fill=skin[1])
            elif 25 <= i <= 28:
                hand = [(22, 23), (23, 19), (24, 17), (24, 19)][i - 25]
                x, y = hand
                d.arc((x - 6, y - 8, x + 4, y + 8), 265, 95, fill="#ad794b", width=2)
                string_x = x - (6 if i == 27 else 1)
                d.line([(x - 1, y - 8), (string_x, y), (x - 1, y + 8)], fill="#c4aa84")
                if i in (26, 27):
                    d.line([(string_x, y), (x + 5, y)], fill="#c9be9c")
            elif i == 29:
                sprite = sprite.transpose(Image.Transpose.ROTATE_90)
                lowered = Image.new("RGBA", sprite.size)
                lowered.alpha_composite(sprite, (0, 10))
                sprite = lowered
            atlas.alpha_composite(sprite, (i * 32, variant * 32))
    return atlas


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cainos", type=Path)
    parser.add_argument("eris", type=Path)
    parser.add_argument("village_lite", type=Path)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.cainos) as cainos, ZipFile(args.eris) as eris, ZipFile(args.village_lite) as village_lite:
        terrain = Terrain(cainos)
        village(terrain, VillageKit(village_lite)).save(OUT / "bellhollow.png", optimize=True)
        hollow(terrain).save(OUT / "hollow.png", optimize=True)
        village_details(terrain).save(OUT / "bellhollow-details.png", optimize=True)
        hollow_details(terrain).save(OUT / "hollow-details.png", optimize=True)
        character(eris).save(OUT / "protagonist.png", optimize=True)


if __name__ == "__main__":
    main()
