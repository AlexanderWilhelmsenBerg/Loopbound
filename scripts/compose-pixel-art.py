"""Build Loopbound's composed map artwork and clothed protagonist from local artist packs.

Requires Pillow. Pass the original itch.io ZIPs in the order Cainos, Eris Esra, Tiny Tileset Village LITE.
Only the game-specific compositions are shipped. See docs/gameplay/pixel-art.md.
"""

import argparse
import json
from io import BytesIO
from pathlib import Path
from random import Random
from zipfile import ZipFile

from PIL import Image, ImageChops, ImageDraw, ImageFilter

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

    def sprite(self, sheet, asset, tint=None):
        col, row, w, h = asset
        src = sheet.crop((col * TILE, row * TILE, (col + w) * TILE, (row + h) * TILE))
        if tint:
            mixed = Image.blend(src, Image.new("RGBA", src.size, tint), 0.32)
            mixed.putalpha(src.getchannel("A"))
            src = mixed
        return src

    def stamp(self, scene, sheet, position, asset, tint=None):
        scene.alpha_composite(self.sprite(sheet, asset, tint), position)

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


# Paths and places are laid out before scenery is drawn. Their coordinates are
# local to the illustrated maps, independent of the Routes view and game state.
LAYOUT = json.loads((OUT.parent / "maps/locationMapLayout.json").read_text(encoding="utf-8"))
HOLLOW_SURVEY = json.loads((OUT.parent / "maps/hollowSurveyAreas.json").read_text(encoding="utf-8"))


def anchor(region, place):
    point = LAYOUT[region][place]
    return point["x"], point["y"]


def curve(points):
    # Cut the corners of the authored centerline without moving its endpoints.
    for _ in range(2):
        rounded = [points[0]]
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            rounded.extend(((round((3 * x1 + x2) / 4), round((3 * y1 + y2) / 4)),
                            (round((x1 + 3 * x2) / 4), round((y1 + 3 * y2) / 4))))
        points = [*rounded, points[-1]]
    return points


def trace(mask, points, width, color=255):
    draw = ImageDraw.Draw(mask)
    points = curve(points)
    draw.line(points, fill=color, width=width, joint="curve")
    radius = width // 2
    for x, y in points:
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color)


def paint(scene, color, mask):
    scene.paste(color, (0, 0, *SIZE), mask)


def soil(scene, paths):
    mask = Image.new("L", SIZE)
    for width, points in paths:
        trace(mask, points, width)
    paint(scene, "#536344", mask.filter(ImageFilter.MaxFilter(9)))
    paint(scene, "#796349", mask)
    paint(scene, "#927452", mask.filter(ImageFilter.MinFilter(7)))

    # One texture over the complete network keeps joins free of dark seams.
    grain = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(grain)
    rng = Random(112)
    for _ in range(18000):
        x, y = rng.randrange(SIZE[0]), rng.randrange(SIZE[1])
        if mask.getpixel((x, y)):
            box(d, x, y, rng.randrange(1, 4), rng.choice((1, 1, 2)),
                rng.choice(("#7f684b", "#856a4c", "#9e805a", "#ad8a64")))
    grain.putalpha(ImageChops.multiply(grain.getchannel("A"), mask))
    scene.alpha_composite(grain)
    return mask


def cobbles(scene, streets, plazas):
    mask = Image.new("L", SIZE)
    for width, points in streets:
        trace(mask, points, width)
    d = ImageDraw.Draw(mask)
    for bounds in plazas:
        d.rounded_rectangle(bounds, radius=13, fill=255)
    paint(scene, "#696c4c", mask.filter(ImageFilter.MaxFilter(13)))
    paint(scene, "#a2967b", mask.filter(ImageFilter.MaxFilter(5)))

    stones = Image.new("RGBA", SIZE, "#625e54")
    d = ImageDraw.Draw(stones)
    rng = Random(285)
    for row, y in enumerate(range(-6, SIZE[1], 8)):
        for x in range(-14 + row % 2 * 6, SIZE[0], 12):
            if not mask.crop((x, y, x + 12, y + 8)).getbbox():
                continue
            left = x + rng.choice((0, 0, 1))
            top = y + rng.choice((0, 1))
            width = rng.choice((10, 10, 11))
            height = rng.choice((6, 6, 7))
            shade = rng.choice(("#817b6c", "#969183", "#a4a092", "#8f8876", "#ada48f", "#8c8578"))
            d.rounded_rectangle((left, top, left + width, top + height), radius=2, fill=shade)
            box(d, left + 2, top, width - 3, 1, "#b4ac99")
    stones.putalpha(mask)
    scene.alpha_composite(stones)
    return mask


def water(scene, points, width, pale=False):
    mask = Image.new("L", SIZE)
    trace(mask, points, width + 15)
    paint(scene, "#435e48" if pale else "#435941", mask)
    mask = Image.new("L", SIZE)
    trace(mask, points, width + 5)
    paint(scene, "#77816a" if pale else "#687c5a", mask)
    inner = Image.new("L", SIZE)
    trace(inner, points, width)
    paint(scene, "#40666b" if pale else "#3f6865", inner)
    flow = Image.new("L", SIZE)
    trace(flow, points, width - 10)
    paint(scene, "#548484" if pale else "#55887e", flow)

    glints = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(glints)
    rng = Random(609)
    for x, y in curve(points)[1:-1]:
        px, py = x + rng.randint(-6, 6), y + rng.randint(-4, 4)
        box(d, px, py, rng.randint(3, 10), 2, "#83a79b")
    glints.putalpha(ImageChops.multiply(glints.getchannel("A"), inner))
    scene.alpha_composite(glints)
    return mask


def bridge(scene, x, y, length, width, stone=False):
    d = ImageDraw.Draw(scene)
    left, top = x - length // 2, y - width // 2
    base, deck, light, rail = ("#574e42", "#a0957c", "#b4a88f", "#837963") if stone else (
        "#40372b", "#92734d", "#ab8b5c", "#6d5539")
    box(d, left - 3, top + 4, length + 6, width, base)
    box(d, left, top, length, width, deck)
    for offset in range(0, length, 9):
        box(d, left + offset, top, 2, width, base)
        box(d, left + offset + 2, top + 2, 2, width - 5, light)
    for edge in (top - 2, top + width - 5):
        box(d, left, edge, length, 6, rail)
        box(d, left, edge, length, 2, light)
        for post in (left, x, left + length - 5):
            box(d, post, edge - 2, 6, 8, base)
            box(d, post + 1, edge - 3, 4, 3, light)


def hollow_ground(terrain):
    scene = terrain.ground(dark=True)
    sun = Image.new("RGBA", SIZE)
    ImageDraw.Draw(sun).polygon([(117, 350), (240, 202), (440, 120), (609, 133), (752, 191),
                                (881, 223), (1042, 275), (1066, 425), (1023, 548), (873, 620),
                                (671, 648), (502, 711), (326, 680), (195, 608), (125, 498)],
                               fill=(133, 144, 74, 63))
    scene.alpha_composite(sun.filter(ImageFilter.GaussianBlur(36)))
    routes = Image.new("RGBA", SIZE)
    fork = (530, 473)
    ways = [
        (46, [(550, 788), (523, 670), (514, 572), fork, (423, 444), (328, 421),
              (238, 384), anchor("hollow", "watch"), (-20, 349)]),
        (31, [fork, (627, 455), (717, 415), (817, 378), (898, 378), (956, 337),
              anchor("hollow", "deadfall"), (1106, 291), (1170, 263)]),
        (23, [(468, 453), (457, 408), (440, 374), anchor("hollow", "roots")]),
        (22, [(328, 421), (304, 369), (302, 309), (316, 274), anchor("hollow", "stones")]),
        (23, [(717, 415), (750, 364), anchor("hollow", "banks"), (746, 272),
              (721, 241), anchor("hollow", "spring")]),
        (21, [fork, (575, 524), (591, 565), anchor("hollow", "camp")]),
        (17, [(422, 444), (379, 485), (323, 531), anchor("hollow", "trail"), (164, 589), (103, 628)]),
    ]
    paths = soil(routes, ways)
    river = [(768, -26), (761, 68), (750, 138), (764, 207), (789, 273), (814, 322),
             (860, 376), (885, 436), (925, 503), (980, 559), (1022, 638), (1038, 703), (1048, 785)]
    stream = water(routes, river, 37)
    bridge(routes, 860, 378, 84, 26)
    return scene, routes, ImageChops.lighter(paths, stream)


def village_ground(terrain):
    scene = terrain.ground()
    routes = Image.new("RGBA", SIZE)
    # The north road curves around the belfry. The market is a widening of the
    # through street, and the smaller lanes end at doors, yards, or the fields.
    streets = [
        (69, [(551, 789), (551, 686), (538, 588), (541, 501), (512, 408),
              (528, 327), (574, 258), (617, 203), (613, 117), (656, -23)]),
        (43, [(-20, 353), (147, 353), (233, 349), (335, 361),
              (397, 397), (476, 408), (688, 408), (759, 389), (854, 394), (966, 375),
              (1170, 382)]),
        (37, [(237, 352), (238, 296), (299, 268), (388, 254), (463, 260), (574, 258)]),
        (33, [(335, 361), (380, 327), (414, 328)]),
        (34, [(617, 203), (591, 178), (536, 174)]),
        (36, [(574, 258), (696, 267), (751, 301), (838, 328), (925, 324), (971, 285)]),
        (40, [(542, 532), (640, 540), (730, 553), (818, 540), (936, 544), (988, 584)]),
        (40, [(397, 396), (366, 448), (316, 482), (258, 483), (179, 483)]),
        (30, [(258, 483), (270, 504), (270, 530)]),
    ]
    roads = cobbles(routes, streets, [(434, 334, 662, 468), (139, 460, 221, 501)])
    river = [(65, -26), (81, 70), (62, 149), (78, 235), (91, 295), (105, 355),
             (101, 414), (118, 453), (97, 535), (113, 614), (90, 685), (76, 790)]
    stream = water(routes, river, 43, pale=True)
    bridge(routes, 106, 354, 82, 44, stone=True)
    return scene, routes, ImageChops.lighter(roads, stream)

ROOFS = {
    "clay": ("#5c4140", "#875348", "#a66a50", "#b67c59"),
    "moss": ("#404c43", "#596451", "#788369", "#8a9270"),
    "slate": ("#38474d", "#4b6068", "#6a8284", "#7b9293"),
    "thatch": ("#574632", "#886942", "#ab8756", "#c49f64"),
}


def house(scene, x, y, width, roof, wings=False, walls="#baa685"):
    # All architecture shares the same light direction, doors and pixel scale.
    d = ImageDraw.Draw(scene)
    right = x + width
    mid = x + width // 2
    shadow, base, light, edge = ROOFS[roof]
    ink = "#41362d"
    d.polygon([(x + 12, y + 53), (right + 15, y + 56), (right + 21, y + 107),
               (x + 15, y + 109), (x + 2, y + 99)], fill="#626649")
    box(d, x + 4, y + 58, width - 8, 44, ink)
    box(d, x + 8, y + 61, width - 16, 38, walls)
    box(d, x + 8, y + 64, width - 16, 5, "#8e7d62")
    box(d, x + 7, y + 93, width - 14, 7, "#898170")
    for col in range(x + 8, right - 8, 10):
        box(d, col, y + 94 + col % 2, 7, 2, "#b2a896")
    for post in (x + 9, mid - 16, mid + 16, right - 13):
        box(d, post, y + 67, 4, 30, "#735843")
        box(d, post, y + 67, 1, 29, "#a88660")
    for window in (x + 19, right - 32):
        box(d, window, y + 74, 15, 15, "#614f40")
        box(d, window + 2, y + 76, 11, 10, "#e7bb77")
        box(d, window + 7, y + 75, 2, 12, "#816349")
        box(d, window - 2, y + 88, 19, 3, "#967457")

    rear = [(x, y + 32), (x + 19, y + 8), (right - 20, y + 8), (right, y + 32)]
    front = [(x + 19, y + 23), (right - 20, y + 23), (right + 4, y + 61), (x - 4, y + 61)]
    d.polygon(rear, fill=shadow, outline=ink, width=3)
    d.polygon(front, fill=base, outline=ink, width=3)
    box(d, x + 19, y + 20, width - 38, 4, light)
    for row in range(28, 58, 6):
        inset = (61 - row) * 2 // 3
        lo, hi = x - 1 + inset, right - inset
        box(d, lo, y + row, hi - lo, 2, shadow)
        for shingle in range(lo + (row // 6 % 2) * 4, hi - 5, 9):
            box(d, shingle, y + row + 2, 6, 2, light)
            box(d, shingle + 6, y + row + 2, 1, 3, shadow)
    box(d, x - 2, y + 58, width + 4, 5, shadow)
    box(d, x + 2, y + 58, width - 4, 2, edge)
    box(d, right - 27, y + 16, 13, 20, "#655a50")
    box(d, right - 26, y + 17, 7, 17, "#938679")
    box(d, right - 29, y + 13, 17, 5, "#675c50")
    box(d, right - 28, y + 13, 15, 2, "#baa591")
    if wings:
        d.polygon([(mid - 27, y + 54), (mid, y + 28), (mid + 24, y + 54),
                   (mid + 24, y + 70), (mid - 27, y + 70)], fill=ink)
        d.polygon([(mid - 23, y + 56), (mid, y + 34), (mid + 19, y + 56),
                   (mid + 19, y + 67), (mid - 23, y + 67)], fill=walls)
        d.line([(mid - 25, y + 54), (mid, y + 30), (mid + 22, y + 54)], fill=light, width=4)
        box(d, mid - 4, y + 51, 8, 11, "#564637")
        box(d, mid - 3, y + 52, 6, 7, "#d4ae74")
    box(d, mid - 11, y + 75, 22, 26, ink)
    box(d, mid - 8, y + 78, 16, 23, "#886745")
    for offset in (-6, 1, 6):
        box(d, mid + offset, y + 81, 1, 18, "#a07d54")
    box(d, mid + 3, y + 89, 3, 2, "#d6ad60")
    box(d, mid - 13, y + 101, 26, 4, "#a99b7f")


def belfry(scene, x, y):
    d = ImageDraw.Draw(scene)
    d.polygon([(x + 4, y + 66), (x + 60, y + 66), (x + 70, y + 113),
               (x + 4, y + 116)], fill="#696e4f")
    box(d, x + 3, y + 39, 59, 71, "#4c453c")
    box(d, x + 7, y + 44, 51, 62, "#a4987e")
    for py in range(y + 51, y + 104, 8):
        box(d, x + 9, py, 47, 1, "#7c7464")
        for px in range(x + 11 + py % 3 * 4, x + 53, 11):
            box(d, px, py, 1, 7, "#8a8170")
    d.polygon([(x - 1, y + 42), (x + 12, y + 22), (x + 33, y + 2),
               (x + 52, y + 22), (x + 66, y + 42)], fill="#36484b")
    d.polygon([(x + 5, y + 39), (x + 33, y + 8), (x + 36, y + 39)], fill="#597378")
    for step in range(4):
        box(d, x + 20 - 4 * step, y + 22 + step * 5, 27 + 7 * step, 1, "#849599")
    box(d, x + 2, y + 41, 62, 4, "#6c8182")
    d.ellipse((x + 20, y + 49, x + 44, y + 73), fill="#463d36")
    box(d, x + 20, y + 59, 25, 17, "#463d36")
    d.polygon([(x + 23, y + 70), (x + 26, y + 58), (x + 32, y + 54),
               (x + 38, y + 58), (x + 42, y + 70)], fill="#c89b58")
    box(d, x + 23, y + 70, 19, 3, "#e9bf77")
    box(d, x + 22, y + 85, 20, 22, "#564335")
    box(d, x + 24, y + 88, 16, 18, "#82634b")
    box(d, x + 18, y + 107, 28, 5, "#b2a690")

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
        self.props = {
            name: read(archive, f"objects/summer/{name}.png")
            for name in ("flowers_red", "barrel", "crate", "sign_post", "bush")
        }

    def place(self, scene, name, x, y):
        scene.alpha_composite(self.props[name], (x, y))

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


def fence(scene, points, worn=False):
    """Posts, rails, and corners share one centerline."""
    d = ImageDraw.Draw(scene)
    rail, sun = ("#604f39", "#8c7859") if worn else ("#76563a", "#ae8556")
    foot = "#4f432f"
    posts = set(points)
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        d.line(((x1, y1 + 6), (x2, y2 + 6)), fill=foot, width=4)
        d.line(((x1, y1), (x2, y2)), fill=rail, width=5)
        d.line(((x1, y1 - 2), (x2, y2 - 2)), fill=sun, width=2)
        steps = max(1, round((abs(x2 - x1) + abs(y2 - y1)) / 25))
        for step in range(1, steps):
            posts.add((round(x1 + (x2 - x1) * step / steps),
                       round(y1 + (y2 - y1) * step / steps)))
    for x, y in sorted(posts, key=lambda p: (p[1], p[0])):
        box(d, x - 3, y - 8, 7, 17, foot)
        box(d, x - 2, y - 7, 4, 13, rail)
        box(d, x - 2, y - 8, 5, 3, sun)


def wheat(scene):
    d = ImageDraw.Draw(scene)
    left, top, right, bottom = (176, 535, 435, 710)
    d.rounded_rectangle((left, top, right, bottom), radius=9, fill="#796041")
    rng = Random(1153)
    for row in range(top + 9, bottom - 4, 13):
        d.line(((left + 8, row + 6), (right - 7, row + 6)), width=3, fill="#604e36")
        for x in range(left + 9, right - 8, 5):
            px, py = x + rng.randrange(-1, 2), row + rng.randrange(-3, 2)
            color = rng.choice(("#c4a259", "#d7b664", "#e8c978", "#b08a4f", "#cbb066"))
            d.line(((px, py + 7), (px + 1, py)), fill="#a38348", width=2)
            d.line(((px + 1, py + 3), (px - 2, py), (px, py + 3), (px + 3, py - 2)), fill=color, width=2)
    fence(scene, [(246, 524), (165, 524), (165, 722), (446, 722), (446, 524), (291, 524)])


def mill(scene):
    house(scene, 121, 369, 116, "slate", walls="#a99a82")
    d = ImageDraw.Draw(scene)
    x, y, r = 124, 442, 25
    # The lower rim reaches the millstream below the timber support.
    d.line(((x, y), (x + 33, y)), fill="#6a533e", width=8)
    d.line(((x, y - 2), (x + 29, y - 2)), fill="#b89461", width=3)
    d.ellipse((x - r, y - r, x + r, y + r), outline="#443731", width=8)
    d.ellipse((x - r + 3, y - r + 3, x + r - 3, y + r - 3), outline="#a47d55", width=3)
    for dx, dy in ((0, r - 2), (r - 2, 0), (16, 16), (-16, 16)):
        d.line(((x - dx, y - dy), (x + dx, y + dy)), fill="#835f42", width=4)
        d.line(((x - dx, y - dy - 1), (x + dx, y + dy - 1)), fill="#ad8b5c", width=1)
    d.ellipse((x - 5, y - 5, x + 5, y + 5), fill="#6b543c", outline="#3f362c", width=2)
    for px, py in ((200, 464), (218, 469), (235, 459)):
        d.ellipse((px, py, px + 13, py + 17), fill="#b69a6f", outline="#846f51", width=2)
        box(d, px + 3, py + 1, 7, 3, "#d2b788")
    box(d, 150, 472, 18, 4, "#84745b")


def undergrowth(scene, reserved, seed, beds, dark=False):
    d = ImageDraw.Draw(scene)
    rng = Random(seed)
    palettes = (("#48633d", "#587044", "#6f824b", "#899656") if dark else
                ("#51683f", "#66804b", "#859559", "#9caa66"))
    for ox, oy, rx, ry, count in beds:
        for _ in range(count):
            x, y = ox + rng.randint(-rx, rx), oy + rng.randint(-ry, ry)
            if not (9 <= x < SIZE[0] - 9 and 9 <= y < SIZE[1] - 9):
                continue
            if reserved.crop((x - 9, y - 8, x + 10, y + 9)).getbbox():
                continue
            if rng.randrange(5):
                d.line(((x - 3, y - 2), (x, y + 3), (x + 2, y - 4)),
                       fill=rng.choice(palettes[1:]), width=2)
            else:
                d.ellipse((x - 6, y - 3, x + 7, y + 5), fill=palettes[0])
                d.ellipse((x - 4, y - 7, x + 4, y + 3), fill=palettes[1])
                box(d, x - 3, y - 5, 5, 2, palettes[2])


def village_sprite(name, draw, *args, **kwargs):
    image = Image.new("RGBA", SIZE)
    draw(image, *args, **kwargs)
    bounds = image.getbbox()
    directory = OUT / "village"
    directory.mkdir(exist_ok=True)
    image.crop(bounds).save(directory / f"{name}.png", optimize=True)
    return bounds


def village_props():
    """Draw original 32-pixel village furnishings for the Tiled palette."""
    directory = OUT / "village"
    wood, umber, edge = "#9a714c", "#684d39", "#40372c"
    gold, glass = "#d6a350", "#ffe4a0"

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.ellipse((7, 25, 24, 31), fill="#56604a")
    box(d, 13, 11, 6, 18, edge)
    box(d, 14, 12, 2, 15, wood)
    box(d, 11, 27, 10, 4, umber)
    d.polygon([(8, 8), (15, 2), (17, 2), (24, 8)], fill=edge)
    box(d, 9, 8, 14, 11, edge)
    box(d, 11, 9, 10, 7, gold)
    box(d, 12, 9, 6, 5, glass)
    box(d, 15, 9, 2, 8, umber)
    box(d, 7, 17, 18, 2, edge)
    image.save(directory / "lantern-post.png", optimize=True)

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.ellipse((0, 21, 31, 30), fill="#56604a")
    box(d, 3, 8, 23, 14, edge)
    box(d, 5, 9, 19, 11, wood)
    box(d, 8, 12, 14, 8, "#756044")
    for x, y, color in [(8, 11, "#b96e50"), (12, 10, "#cda255"), (16, 12, "#889150"),
                        (11, 15, "#ca8650"), (19, 10, "#b96e50"), (18, 15, "#bc9d54")]:
        box(d, x, y, 4, 3, color)
        box(d, x + 1, y - 1, 1, 1, "#65754c")
    box(d, 4, 20, 22, 4, umber)
    d.line([(23, 22), (31, 16)], fill=wood, width=2)
    for x in (7, 20):
        d.ellipse((x - 3, 21, x + 3, 28), fill=edge)
        d.ellipse((x - 1, 23, x + 1, 26), fill=wood)
    image.save(directory / "produce-cart.png", optimize=True)

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.ellipse((2, 24, 29, 30), fill="#56604a")
    box(d, 5, 14, 4, 13, edge)
    box(d, 23, 14, 4, 13, edge)
    box(d, 3, 10, 26, 7, edge)
    box(d, 4, 10, 24, 4, wood)
    box(d, 4, 15, 24, 3, umber)
    box(d, 2, 18, 28, 5, edge)
    box(d, 3, 18, 26, 3, "#af8557")
    box(d, 9, 19, 2, 1, "#674f3d")
    box(d, 18, 11, 3, 1, "#674f3d")
    image.save(directory / "wooden-bench.png", optimize=True)

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.ellipse((2, 16, 29, 29), fill="#56604a")
    box(d, 4, 12, 24, 13, "#55594a")
    box(d, 4, 12, 24, 4, "#a29d82")
    box(d, 6, 16, 20, 7, "#82836d")
    box(d, 11, 17, 1, 4, "#616857")
    box(d, 20, 19, 1, 4, "#616857")
    box(d, 7, 12, 18, 3, "#5e5140")
    for x, y, color in [(9, 10, "#b97162"), (15, 7, "#d4bd79"), (21, 10, "#b97162")]:
        box(d, x, y, 2, 5, "#708052")
        box(d, x - 1, y - 2, 4, 3, color)
    image.save(directory / "stone-planter.png", optimize=True)

    image = Image.new("RGBA", (26, 29))
    d = ImageDraw.Draw(image)
    for x, y in [(0, 25), (5, 16), (11, 8), (19, 0)]:
        box(d, x, y, 6, 3, "#76654a")
    image.save(directory / "back-lanes.png", optimize=True)


def village(terrain, kit):
    ground, routes, reserved = village_ground(terrain)
    woodland = Image.new("RGBA", SIZE)
    terrain.grove(woodland, edge_trees(
        431, [(-48, -111, 42, 208), (-46, 389, 35, 795), (1045, -110, 1190, 213),
              (1067, 449, 1198, 797), (120, -116, 503, -14), (722, -107, 1110, -16),
              (267, 727, 484, 803), (691, 759, 1140, 820)],
        [((183, 32), ((-34, 0), (54, -17))), ((661, 31), ((39, 2),)),
         ((1009, 545), ((15, 0), (67, 36))), ((615, 663), ((30, -5),))],
    ))
    # Trees and small vegetation come after the street plan, before buildings.
    undergrowth(woodland, reserved, 724, [(297, 122, 148, 50, 90), (931, 207, 132, 61, 95),
                                     (687, 491, 82, 69, 76), (903, 673, 196, 72, 140),
                                     (417, 496, 43, 65, 53), (129, 617, 31, 124, 51)])

    # Major buildings are separately placed tile objects in the Tiled map.
    for name, args, options in [
        ("clay-cottage", (212, 151, 116, "clay"), {"wings": True}),
        ("moss-cottage", (353, 155, 111, "moss"), {}),
        ("thatch-cottage", (140, 224, 112, "thatch"), {"walls": "#b7a17b"}),
        ("tavern", (367, 218, 133, "clay"), {"wings": True, "walls": "#bd9b78"}),
        ("study-hall", (774, 197, 128, "slate"), {"wings": True, "walls": "#b7b09a"}),
        ("north-cottage", (917, 167, 111, "moss"), {"walls": "#b5a185"}),
        ("maren-house", (751, 411, 134, "moss"), {"wings": True, "walls": "#bca685"}),
        ("east-cottage", (911, 423, 120, "thatch"), {"walls": "#ae9d86"}),
        ("south-cottage", (774, 582, 114, "clay"), {"walls": "#b49d86"}),
        ("south-workshop", (933, 574, 127, "slate"), {"walls": "#a99678"}),
    ]:
        village_sprite(name, house, *args, **options)
    village_sprite("mill", mill)
    village_sprite("wheat-field", wheat)
    village_sprite("bell-loft", belfry, 502, 61)
    village_sprite("well", well, 538, 367)
    village_sprite("market-stall", drawing_room, stall, (446, 344), (45, 37), 1, 0, 41, "#a75e50", "#edd09f")
    village_sprite("second-stall", drawing_room, stall, (572, 384), (42, 39), 2, 1, 37, "#a58a50", "#e2cb8a")
    village_sprite("herb-stall", drawing_room, stall, (837, 501), (36, 33), 2, 0, 32, "#5a785b", "#adba85")
    village_props()

    buildings = Image.new("RGBA", SIZE)
    # Fences enclose yards along their edges. Openings face the approached lane.
    fence(buildings, [(200, 145), (200, 122), (343, 122), (343, 207)])
    fence(buildings, [(1039, 240), (1039, 142), (904, 142), (904, 166)])
    fence(buildings, [(758, 617), (737, 617), (737, 720), (891, 720), (891, 662)])
    fence(buildings, [(935, 690), (919, 690), (919, 733), (1071, 733), (1071, 642)])
    wash_line(buildings, 751, 694)
    woodpile(buildings, 1028, 526)
    woodpile(buildings, 332, 289)
    woodpile(buildings, 922, 679)
    d = ImageDraw.Draw(buildings)
    # Tavern sign faces the lane. Two gate posts frame the public entrance.
    box(d, 474, 294, 3, 21, "#634a37")
    box(d, 470, 303, 26, 17, "#513e32")
    box(d, 472, 305, 22, 13, "#93704b")
    box(d, 480, 307, 7, 8, "#efce94")
    box(d, 487, 309, 4, 4, "#e1b77a")
    for x in (506, 594):
        box(d, x, 683, 15, 42, "#544a3a")
        box(d, x + 3, 685, 10, 34, "#a98a61")
        box(d, x - 4, 679, 23, 8, "#786146")
    d.line(((508, 682), (523, 665), (593, 665), (604, 681)), fill="#785e43", width=7, joint="curve")

    for name, spots in {
        "bush": [(186, 149), (330, 129), (469, 200), (718, 205), (909, 241), (1056, 373),
                 (672, 562), (611, 623), (434, 713), (213, 698), (706, 478)],
        "flowers_red": [(320, 243), (753, 300), (811, 504), (897, 514), (922, 699), (232, 474), (416, 701)],
        "barrel": [(352, 298), (490, 283), (914, 511), (196, 462), (687, 416)],
        "crate": [(455, 417), (589, 436), (735, 519), (958, 510), (191, 495)],
        "sign_post": [(341, 367), (646, 598), (291, 511)],
    }.items():
        for x, y in spots:
            kit.place(buildings, name, x, y)
    return {"": ground, "-paths": routes, "-forest": woodland, "-buildings": buildings}


def hollow(terrain):
    ground, routes, reserved = hollow_ground(terrain)
    woodland = Image.new("RGBA", SIZE)
    candidates = edge_trees(
        902, [(-67, -108, 132, 275), (-60, 380, 135, 826),
              (69, -105, 700, 80), (834, -118, 1190, 100),
              (1063, 345, 1210, 807), (143, 649, 435, 804), (610, 669, 970, 823)],
        [((201, 153), ((-47, -19), (12, -13), (49, -65))),
         ((402, 117), ((-14, -51), (46, -30), (98, -41))),
         ((567, 237), ((-31, -32), (33, -53), (71, -26))),
         ((935, 195), ((-38, -50), (57, -17), (113, -34))),
         ((217, 435), ((-62, 7), (-28, -19))),
         ((339, 522), ((-34, 40), (39, -4))),
         ((723, 512), ((8, -28), (62, -20), (98, -13))),
         ((971, 470), ((-21, -10), (42, -15), (93, -23)))],
    )
    # Keep trunk and canopy footprints clear of trails and the bridge. The
    # clearing reads as one space even with every discovery still hidden.
    protected = [(330, 205), (451, 310), (608, 558), (998, 303)]
    trees = [(x, y) for x, y in candidates
             if not reserved.crop((x + 17, y + 37, x + 75, y + 131)).getbbox()
             and all(abs(x + 48 - px) > 61 or abs(y + 91 - py) > 72 for px, py in protected)]
    undergrowth(woodland, reserved, 94, [(228, 289, 91, 71, 47), (372, 359, 80, 61, 58),
                                    (601, 364, 122, 71, 76), (666, 227, 61, 58, 40),
                                    (887, 275, 56, 87, 48), (398, 605, 91, 63, 64),
                                    (664, 648, 78, 62, 60), (852, 580, 117, 87, 92),
                                    (168, 514, 56, 53, 52), (986, 408, 85, 59, 61)], dark=True)
    scatter(terrain, woodland, 592, [(308, 190, 45, 32, 6), (781, 228, 36, 45, 6),
                                 (933, 472, 34, 46, 8), (419, 328, 35, 45, 5)], dark=True)
    hollow_trees(terrain, trees)
    features = Image.new("RGBA", SIZE)
    fence(features, [(140, 315), (200, 315)], worn=True)
    fence(features, [(216, 315), (237, 315)], worn=True)

    # The old oak is uphill of the landing. Its roots stop on the grass side
    # of the approach, leaving the fork entirely open to walk through.
    d = ImageDraw.Draw(features)
    d.ellipse((372, 316, 477, 364), fill="#536147")
    for branch in [
        ((412, 322), (390, 335), (381, 352), (360, 359)),
        ((421, 325), (414, 349), (417, 366)),
        ((434, 322), (451, 337), (475, 340), (487, 350)),
        ((420, 318), (398, 319), (380, 326)),
    ]:
        d.line(branch, fill="#463c2e", width=11, joint="curve")
        d.line(branch, fill="#82684a", width=4, joint="curve")
    terrain.stamp(features, terrain.plants, (374, 187), (5, 0, 3, 5), "#354f41")
    d.ellipse((414, 324, 438, 348), fill="#38362a")
    d.arc((409, 319, 444, 349), 173, 349, fill="#9a8054", width=4)
    return {"": ground, "-paths": routes, "-forest": woodland, "-landmarks": features}


def hollow_trees(terrain, fixed):
    """Build the Hollow's tree sprites and the map positions that use them."""
    tint = "#253e35"
    variants = [terrain.sprite(terrain.plants, (column, 0, 3, 5), tint) for column in (1, 5, 9)]
    width, height = variants[0].size
    atlas = Image.new("RGBA", (width * len(variants), height))
    for i, image in enumerate(variants):
        atlas.alpha_composite(image, (i * width, 0))

    masks = {}
    for area, points in HOLLOW_SURVEY.items():
        mask = Image.new("L", SIZE)
        ImageDraw.Draw(mask).polygon([tuple(point) for point in points], fill=255)
        masks[area] = mask

    rng = Random(606)
    alpha = [image.getchannel("A").point(lambda p: 255 if p >= 128 else 0) for image in variants]
    area_sizes = [mask.histogram()[255] for mask in alpha]
    trees = [{"x": x, "y": y, "sprite": i % len(variants)}
             for i, (x, y) in enumerate(sorted(fixed, key=lambda p: p[1]))]
    # Fill spaces away from the root clearing with the same trees that line
    # the routes. A crown belongs to every survey area it substantially covers.
    for row, y in enumerate(range(-73, SIZE[1] - 36, 57)):
        for x in range(-62 + 27 * (row % 2), SIZE[0], 65):
            left = x + rng.randint(-12, 12)
            top = y + rng.randint(-13, 13)
            if any(abs(left - px) < 42 and abs(top - py) < 49 for px, py in fixed):
                continue
            variant = rng.randrange(len(variants))
            bounds = (left, top, left + width, top + height)
            coverage = {
                area: ImageChops.multiply(mask.crop(bounds), alpha[variant]).histogram()[255] / area_sizes[variant]
                for area, mask in masks.items()
            }
            if coverage["clearing"] > 0.07:
                continue
            clears_at = [area for area, part in coverage.items() if area != "clearing" and part >= 0.14]
            trees.append({"x": left, "y": top, "sprite": variant, "clearsAt": clears_at})

    trees.sort(key=lambda tree: tree["y"])
    atlas.save(OUT / "hollow-trees.png", optimize=True)
    # One placement per line makes the painter order easy to inspect.
    manifest = [
        f'{{"width":{width},"height":{height},"variants":{len(variants)},"trees":[',
        ",\n".join("  " + json.dumps(tree, separators=(",", ":")) for tree in trees),
        "]}\n",
    ]
    (OUT / "hollow-trees.json").write_text("\n".join(manifest), encoding="utf-8", newline="\n")

def hollow_details(terrain):
    shrine = Image.new("RGBA", SIZE)
    image = ImageDraw.Draw(shrine)
    image.ellipse((275, 167, 380, 228), fill="#677155")
    for x, y, asset in [
        (264, 155, (13, 6, 2, 2)), (336, 156, (13, 6, 2, 2)), (306, 139, (13, 6, 2, 2)),
        (264, 196, (8, 15, 1, 1)), (353, 197, (9, 15, 1, 1)), (297, 186, (9, 2, 2, 2)),
    ]:
        terrain.stamp(shrine, terrain.props, (x, y), asset, "#546451")
    return shrine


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
        for name, layers in (("bellhollow", village(terrain, VillageKit(village_lite))), ("hollow", hollow(terrain))):
            for suffix, layer in layers.items():
                layer.save(OUT / f"{name}{suffix}.png", optimize=True)
        hollow_details(terrain).save(OUT / "hollow-details.png", optimize=True)
        character(eris).save(OUT / "protagonist.png", optimize=True)


if __name__ == "__main__":
    main()
