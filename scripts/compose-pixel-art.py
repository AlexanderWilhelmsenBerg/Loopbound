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

from village_art import CLAY, MOSS, SHADE, SLATE, STRAW, TIMBER, belfry, house, plank, stall, well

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
    paint(scene, "#78734d", mask.filter(ImageFilter.MaxFilter(13)))
    paint(scene, "#aca080", mask.filter(ImageFilter.MaxFilter(5)))

    stones = Image.new("RGBA", SIZE, "#756857")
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
            shade = rng.choice(("#8c7e69", "#a0937e", "#afa28c", "#968a75", "#b3a58d", "#9d907c"))
            d.rounded_rectangle((left, top, left + width, top + height), radius=2, fill=shade)
            box(d, left + 2, top, width - 3, 1, "#bcb097")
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


def village_fence(scene, points):
    d = ImageDraw.Draw(scene)
    posts = set(points)
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        for height in (-3, 3):
            d.line(((x1, y1 + height), (x2, y2 + height)), fill=TIMBER[0], width=4)
            d.line(((x1, y1 + height - 1), (x2, y2 + height - 1)), fill=TIMBER[3], width=1)
        steps = max(1, round((abs(x2 - x1) + abs(y2 - y1)) / 24))
        for step in range(1, steps):
            posts.add((round(x1 + (x2 - x1) * step / steps), round(y1 + (y2 - y1) * step / steps)))
    for x, y in sorted(posts, key=lambda point: (point[1], point[0])):
        d.polygon([(x - 3, y + 6), (x + 5, y + 5), (x + 9, y + 10), (x, y + 11)], fill=SHADE)
        plank(d, x - 3, y - 9, 7, 19, vertical=True)
        box(d, x - 2, y - 9, 5, 2, TIMBER[-1])


def wheat(scene):
    d = ImageDraw.Draw(scene)
    rng = Random(1153)
    left, top, right, bottom = 176, 535, 435, 710
    d.rounded_rectangle((left, top, right, bottom), radius=9, fill="#997746")
    for row in range(top + 11, bottom - 8, 20):
        d.line(((left + 7, row + 9), (right - 8, row + 9)), fill="#795d3b", width=4)
        for x in range(left + 8, right - 15, 16):
            if 287 < x < 302:
                continue
            y = row + rng.choice((-2, 0, 0, 1))
            d.polygon([(x + 3, y), (x + 12, y - 2), (x + 16, y + 8), (x + 4, y + 11)],
                      fill="#886339")
            for start in range(x + 2, x + 15, 3):
                tilts = rng.choice((-1, 0, 1))
                shade = rng.choice(("#d4ad62", "#dcb875", "#e7c885", "#eaca89"))
                end = y + rng.randint(-5, 0)
                d.line(((start, y + 8), (start + tilts, end)), fill="#ae8748")
                d.line(((start - 1 + tilts, end + 2), (start + tilts, end), (start + tilts + 1, end + 2)),
                       fill=shade, width=2)
    village_fence(scene, [(246, 524), (165, 524), (165, 722), (446, 722), (446, 524), (291, 524)])


def mill(scene):
    house(scene, 121, 369, 119, SLATE, form="eave", facade="stone", wing=61, double=True, seed=19)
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
    """Draw original 32-pixel furnishings in the village's timber and stone colors."""
    directory = OUT / "village"

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.polygon([(13, 25), (20, 25), (28, 29), (19, 31), (8, 30)], fill=SHADE)
    plank(d, 13, 12, 7, 17, vertical=True)
    d.polygon([(10, 27), (22, 27), (23, 30), (9, 30)], fill="#725d47", outline="#594634")
    d.polygon([(7, 9), (14, 3), (17, 2), (24, 7), (24, 9)], fill="#6d6153", outline="#4c3b30")
    d.line(((9, 8), (15, 4), (17, 4)), fill="#a69883")
    box(d, 10, 9, 13, 10, "#554234")
    box(d, 11, 10, 10, 7, "#dfad57")
    box(d, 12, 10, 6, 5, "#f2d59a")
    box(d, 15, 9, 1, 9, "#8e6944")
    box(d, 20, 10, 1, 6, "#b27946")
    plank(d, 8, 17, 17, 4)
    image.save(directory / "lantern-post.png", optimize=True)

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.polygon([(2, 24), (21, 22), (31, 25), (25, 30), (8, 30)], fill=SHADE)
    plank(d, 3, 7, 23, 15)
    box(d, 6, 9, 17, 11, "#785738")
    for x, y, color in [(8, 11, "#b5794d"), (12, 10, "#c8a05a"), (16, 12, "#929553"),
                        (11, 15, "#bd894d"), (20, 10, "#a7724b"), (18, 16, "#bc9d54")]:
        d.ellipse((x - 1, y - 1, x + 3, y + 3), fill=color, outline="#8f6f43")
        d.point((x, y), fill="#dac17e")
    plank(d, 3, 20, 23, 5)
    d.line([(24, 23), (31, 16)], fill=TIMBER[0], width=2)
    d.line([(25, 22), (31, 16)], fill=TIMBER[3], width=1)
    for x in (7, 20):
        d.ellipse((x - 4, 20, x + 4, 29), fill=TIMBER[0], outline="#534132")
        d.ellipse((x - 2, 22, x + 2, 27), fill=TIMBER[3])
        d.point((x, 24), fill="#6c6454")
    image.save(directory / "produce-cart.png", optimize=True)

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.polygon([(4, 24), (26, 23), (30, 27), (26, 30), (3, 29)], fill=SHADE)
    for x in (4, 24):
        plank(d, x, 9, 5, 18, vertical=True)
    plank(d, 5, 10, 22, 6)
    for x in (10, 16, 22):
        plank(d, x, 15, 3, 5, vertical=True)
    plank(d, 2, 19, 28, 6)
    box(d, 5, 22, 11, 1, "#a87b51")
    box(d, 20, 21, 6, 1, "#c69b6b")
    image.save(directory / "wooden-bench.png", optimize=True)

    image = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(image)
    d.ellipse((4, 15, 30, 28), fill=SHADE)
    d.polygon([(4, 13), (7, 10), (25, 10), (28, 13), (26, 23), (7, 23)],
              fill="#8f8170", outline="#615345")
    d.polygon([(6, 14), (8, 11), (25, 11), (26, 14)], fill="#bcaa8f")
    d.line(((8, 14), (24, 14)), fill="#67533c", width=2)
    d.line(((9, 21), (25, 21)), fill="#aa9a81")
    for x in (10, 17, 23):
        box(d, x, 16, 1, 5, "#796a5a")
    for x, y, color in [(9, 10, "#b97d61"), (15, 7, "#d9c388"), (21, 10, "#bd8769")]:
        d.polygon([(x - 3, y + 3), (x - 1, y - 1), (x + 1, y + 3),
                   (x + 4, y), (x + 4, y + 4), (x, y + 6)], fill="#829053")
        d.point((x + 1, y + 2), fill="#afae69")
        box(d, x - 1, y - 2, 4, 3, color)
        d.point((x, y - 2), fill="#e9d8a9")
    image.save(directory / "stone-planter.png", optimize=True)

    image = Image.new("RGBA", (26, 29))
    d = ImageDraw.Draw(image)
    for x, y in [(0, 25), (5, 16), (11, 8), (19, 0)]:
        box(d, x, y, 6, 3, "#76654a")
    image.save(directory / "back-lanes.png", optimize=True)

    image = Image.new("RGBA", (44, 32))
    d = ImageDraw.Draw(image)
    d.ellipse((4, 17, 43, 30), fill=SHADE)
    for x in (10, 26):
        plank(d, x, 11, 4, 16, vertical=True)
    for y in (7, 11, 15):
        plank(d, 6, y, 30, 5)
    for x, y in ((1, 16), (36, 20)):
        d.ellipse((x, y, x + 7, y + 8), fill=TIMBER[0])
        d.ellipse((x, y, x + 7, y + 5), fill=TIMBER[3], outline=TIMBER[1])
        d.arc((x + 1, y + 1, x + 6, y + 4), 205, 330, fill=TIMBER[4])
    d.ellipse((10, 9, 16, 14), fill="#9a7151", outline=TIMBER[0])
    d.ellipse((22, 12, 30, 17), fill="#d5ba88", outline="#97724d")
    image.save(directory / "tavern-table.png", optimize=True)

    image = Image.new("RGBA", (34, 36))
    d = ImageDraw.Draw(image)
    d.ellipse((3, 27, 33, 35), fill=SHADE)
    for x in (3, 25):
        plank(d, x, 4, 5, 28, vertical=True)
    plank(d, 2, 5, 30, 5)
    plank(d, 3, 25, 27, 5)
    for x, length, hue in ((9, 15, "#798950"), (14, 19, "#918e55"), (19, 16, "#918065"), (24, 13, "#7f8e58")):
        d.line(((x, 10), (x + 1, length + 5)), fill=TIMBER[4])
        d.polygon([(x - 1, 13), (x + 3, 12), (x + 4, length + 4),
                   (x + 1, length + 6), (x - 2, length + 3)], fill=hue, outline="#6b6843")
        d.point((x + 1, length + 2), fill="#b3a963")
    image.save(directory / "herb-drying-rack.png", optimize=True)


def village(terrain, flowers):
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
        ("clay-cottage", (212, 151, 116, CLAY), {"facade": "plaster", "chimney_x": 14}),
        ("moss-cottage", (353, 155, 111, MOSS), {"form": "eave", "chimney_x": 78}),
        ("thatch-cottage", (140, 224, 112, STRAW), {"facade": "timber", "chimney_x": 11}),
        ("tavern", (367, 218, 133, SLATE), {"form": "eave", "wing": 71, "tall": True, "chimney_x": 101}),
        ("study-hall", (774, 197, 128, SLATE), {"facade": "stone", "tall": True, "chimney_x": 23}),
        ("north-cottage", (917, 167, 111, MOSS), {"facade": "plaster"}),
        ("maren-house", (751, 411, 134, MOSS), {"form": "eave", "wing": 55, "facade": "plaster"}),
        ("east-cottage", (911, 423, 120, STRAW), {"form": "eave", "chimney_x": 90}),
        ("south-cottage", (774, 582, 114, CLAY), {"facade": "plaster", "chimney_x": 16}),
        ("south-workshop", (933, 574, 127, SLATE), {"facade": "timber", "double": True, "chimney_x": 98}),
    ]:
        village_sprite(name, house, *args, seed=args[0], **options)
    village_sprite("mill", mill)
    village_sprite("wheat-field", wheat)
    village_sprite("bell-loft", belfry, 502, 61)
    village_sprite("well", well, 538, 367)
    village_sprite("market-stall", stall, 447, 344, 84, 68, (156, 95, 74), (219, 189, 143))
    village_sprite("second-stall", stall, 576, 388, 77, 68, (164, 135, 79), (219, 194, 131))
    village_sprite("herb-stall", stall, 840, 502, 65, 60, (105, 125, 88), (180, 180, 128), herbs=True)
    village_props()

    buildings = Image.new("RGBA", SIZE)
    # Fences enclose yards along their edges. Openings face the approached lane.
    village_fence(buildings, [(200, 145), (200, 122), (343, 122), (343, 207)])
    village_fence(buildings, [(1039, 240), (1039, 142), (904, 142), (904, 166)])
    village_fence(buildings, [(758, 617), (737, 617), (737, 720), (891, 720), (891, 662)])
    village_fence(buildings, [(935, 690), (919, 690), (919, 733), (1071, 733), (1071, 642)])
    wash_line(buildings, 751, 694)
    woodpile(buildings, 1028, 526)
    woodpile(buildings, 314, 295)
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

    for x, y in [(320, 243), (753, 300), (811, 504), (897, 514), (922, 699), (232, 474), (416, 701)]:
        buildings.alpha_composite(flowers, (x, y))
    barrel = terrain.sprite(terrain.props, (5, 4, 2, 2))
    barrel = barrel.crop(barrel.getbbox())
    for x, y in [(352, 300), (490, 286), (914, 510), (196, 462), (687, 416)]:
        buildings.alpha_composite(barrel, (x, y))
    crate = terrain.sprite(terrain.props, (5, 0, 2, 2)).crop((0, 18, 39, 41))
    for x, y in [(588, 445), (735, 529), (958, 520), (192, 499)]:
        buildings.alpha_composite(crate, (x, y))
    for x, y in [(343, 372), (646, 603), (292, 511)]:
        plank(d, x + 5, y + 1, 5, 24, vertical=True)
        d.polygon([(x, y), (x + 19, y), (x + 24, y + 6),
                   (x + 19, y + 12), (x, y + 12)], fill=TIMBER[2], outline=TIMBER[0])
        d.line(((x + 2, y + 2), (x + 18, y + 2), (x + 21, y + 5)), fill=TIMBER[4])
        d.line(((x + 4, y + 6), (x + 14, y + 6)), fill=TIMBER[0])
    # Reuse the free forest undergrowth and small ruin stones in composed yards.
    shrubs = [(186, 149), (330, 129), (469, 200), (718, 205), (909, 241), (1056, 373),
              (672, 562), (611, 623), (434, 713), (213, 698), (706, 478)]
    for index, (x, y) in enumerate(shrubs):
        terrain.stamp(buildings, terrain.plants, (x, y), (1 + index % 3, 6, 1, 1))
    for x, y, col in [(71, 431, 2), (72, 472, 3), (118, 499, 4), (411, 514, 7),
                      (683, 442, 9), (752, 331, 2), (1011, 662, 8), (1100, 291, 4)]:
        terrain.stamp(buildings, terrain.props, (x, y), (col, 15, 1, 1))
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
        flowers = read(village_lite, "objects/summer/flowers_red.png")
        for name, layers in (("bellhollow", village(terrain, flowers)), ("hollow", hollow(terrain))):
            for suffix, layer in layers.items():
                layer.save(OUT / f"{name}{suffix}.png", optimize=True)
        hollow_details(terrain).save(OUT / "hollow-details.png", optimize=True)
        character(eris).save(OUT / "protagonist.png", optimize=True)


if __name__ == "__main__":
    main()
