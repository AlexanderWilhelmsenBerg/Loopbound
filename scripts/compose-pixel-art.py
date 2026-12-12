"""Build Loopbound's composed map artwork and clothed protagonist from local artist packs.

Requires Pillow. Pass the original itch.io ZIPs in the order Cainos, Eris Esra.
Only the game-specific compositions are shipped. See docs/gameplay/pixel-art.md.
"""

import argparse
from io import BytesIO
from pathlib import Path
from random import Random
from zipfile import ZipFile

from PIL import Image, ImageDraw

SIZE = (432, 288)
OUT = Path(__file__).resolve().parents[1] / "src/ui/art"
TILE = 32


def read(archive, name):
    return Image.open(BytesIO(archive.read(name))).convert("RGBA")


def box(draw, x, y, w, h, color):
    draw.rectangle((x, y, x + w - 1, y + h - 1), fill=color)


class Terrain:
    def __init__(self, archive):
        self.grass = read(archive, "Texture/TX Tileset Grass.png")
        self.pavers = read(archive, "Texture/TX Tileset Stone Ground.png")
        self.plants = read(archive, "Texture/Extra/TX Plant with Shadow.png")
        self.props = read(archive, "Texture/Extra/TX Props with Shadow.png")
        self.struct = read(archive, "Texture/TX Struct.png")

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
        colors = ("#454936", "#51513a", "#686047") if dark else ("#6b6241", "#817352", "#a48b62")
        for i, color in enumerate(colors):
            draw.line(points, fill=color, width=width - i * 5, joint="curve")
        random = Random(width + len(points))
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            for i in range(12):
                factor = random.random()
                x = int(x1 + (x2 - x1) * factor) + random.randrange(-5, 6)
                y = int(y1 + (y2 - y1) * factor) + random.randrange(-5, 6)
                box(draw, x, y, i % 3 + 1, 1, colors[1])

    def paving(self, scene, x, y, w, h, dark=False):
        for row in range(h):
            for col in range(w):
                self.stamp(scene, self.pavers, (x + col * TILE, y + row * TILE),
                           ((row + col) % 3, (row + 1) % 3, 1, 1),
                           "#514f46" if dark else "#a38a62")

    def stone(self, scene, x, y, size=1):
        self.stamp(scene, self.props, (x, y), (min(size, 5), 15, 1, 1))


def building(scene, x, y, w, wall, roof, tall=False):
    draw = ImageDraw.Draw(scene)
    height = 44 if tall else 29
    shadow = "#4e5131"
    ink = "#352d28"
    box(draw, x + 5, y + 22, w + 5, height + 6, shadow)
    box(draw, x + 2, y + 21, w - 4, height, ink)
    box(draw, x + 4, y + 24, w - 8, height - 5, wall)
    box(draw, x + 4, y + 24, 3, height - 5, "#ada18a")
    for k in range(x + 9, x + w - 9, 14):
        box(draw, k, y + 29, 8, 2, "#6f6050")
        box(draw, k, y + 31, 7, 11 if tall else 8, ink)
        box(draw, k + 2, y + 32, 3, 7 if tall else 5, "#e9bc6e")
    draw.polygon([(x, y + 24), (x + 9, y + 5), (x + w - 9, y + 5), (x + w, y + 24)], fill=ink)
    draw.polygon([(x + 3, y + 22), (x + 10, y + 7), (x + w - 10, y + 7), (x + w - 3, y + 22)], fill=roof)
    for row in range(9, 23, 4):
        box(draw, x + 11, y + row, w - 22, 1, "#483737")
        for k in range(x + 13 + row % 3, x + w - 12, 8):
            box(draw, k, y + row + 1, 1, 2, "#695149")
    box(draw, x + w // 2 - 5, y + height + 7, 10, 14, ink)
    box(draw, x + w // 2 - 3, y + height + 9, 6, 11, "#83654b")
    box(draw, x + w // 2 - 7, y + height + 21, 14, 3, "#b0a185")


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


def village(terrain):
    scene = terrain.ground()
    terrain.path(scene, [(202, 304), (202, 231), (156, 208), (153, 154), (203, 148),
                         (249, 143), (289, 119), (330, 119)], 43)
    terrain.path(scene, [(258, 157), (258, 200), (292, 226), (338, 228)], 34)
    terrain.paving(scene, 111, 139, 4, 3)
    terrain.grove(scene, [(-39, -32), (15, -57), (77, -69), (133, -77), (200, -81),
                          (255, -83), (335, -66), (382, -41), (391, 9), (380, 60),
                          (391, 127), (375, 179), (348, 213), (-51, 41), (-43, 98),
                          (-46, 157), (-34, 218), (15, 222), (46, 230)])
    building(scene, 35, 94, 65, "#a89577", "#774f42")
    building(scene, 104, 61, 53, "#8b7b65", "#6a6555")
    building(scene, 262, 60, 76, "#aaa397", "#4b6262", tall=True)
    building(scene, 329, 145, 58, "#a88670", "#774d48")
    stall(scene, 105, 148, 59, "#aa614b", "#eccb8f")
    stall(scene, 282, 202, 58, "#547051", "#8ca371", herbs=True)
    d = ImageDraw.Draw(scene)
    d.ellipse((168, 160, 212, 196), fill="#5e5847")
    d.ellipse((168, 154, 208, 188), fill="#837966")
    d.ellipse((171, 155, 205, 183), fill="#b4a58b")
    d.ellipse((176, 159, 201, 180), fill="#517371")
    d.line([(180, 165), (187, 163), (195, 165)], fill="#829e94", width=1)
    d.line([(187, 173), (197, 172)], fill="#6d8d83", width=1)
    terrain.stamp(scene, terrain.props, (106, 189), (5, 1, 1, 1))
    terrain.stamp(scene, terrain.props, (241, 199), (5, 5, 1, 1))
    terrain.stamp(scene, terrain.props, (315, 243), (5, 7, 1, 1))
    terrain.stamp(scene, terrain.struct, (165, 238), (12, 1, 3, 4))
    for x, y, size in [(79, 201, 3), (251, 251, 4), (334, 219, 2), (266, 29, 2)]:
        terrain.stone(scene, x, y, size)
    return scene


def hollow(terrain):
    scene = terrain.ground(dark=True)
    terrain.path(scene, [(226, 302), (224, 229), (194, 179), (178, 133), (196, 104)], 48, dark=True)
    terrain.path(scene, [(202, 162), (240, 153), (271, 129), (316, 137), (391, 107), (446, 94)], 31, dark=True)
    terrain.path(scene, [(192, 171), (151, 165), (104, 168), (40, 188)], 29, dark=True)
    terrain.grove(scene, [(-41, -53), (18, -61), (55, -66), (111, -73), (165, -74),
                          (227, -76), (283, -79), (328, -66), (381, -59), (384, -30),
                          (-35, -7), (-17, 34), (-48, 76), (-45, 142), (-17, 179),
                          (-31, 235), (33, 242), (102, 235), (151, 233), (263, 235),
                          (307, 216), (343, 179), (385, 150), (394, 80)], dark=True)
    for x, y, size in [(125, 103, 5), (257, 79, 5), (45, 150, 3), (64, 201, 4),
                       (290, 193, 5), (309, 162, 3), (186, 72, 4), (158, 105, 3),
                       (324, 80, 4), (271, 107, 1), (116, 210, 4)]:
        terrain.stone(scene, x, y, size)
    d = ImageDraw.Draw(scene)
    d.ellipse((155, 121, 226, 171), fill="#51513b")
    d.ellipse((165, 127, 216, 158), fill="#777253")
    d.ellipse((173, 135, 208, 154), fill="#484537")
    d.line([(160, 152), (174, 132), (191, 119), (213, 110)], fill="#302e26", width=9, joint="curve")
    d.line([(161, 152), (176, 134), (193, 121), (213, 112)], fill="#6b5940", width=4, joint="curve")
    d.line([(201, 118), (211, 135), (226, 144)], fill="#524431", width=5, joint="curve")
    return scene


def details(terrain):
    village = Image.new("RGBA", SIZE)
    d = ImageDraw.Draw(village)
    d.line([(75, 123), (93, 95), (91, 68), (112, 56)], fill="#a38b66", width=12)
    building(village, 186, 22, 43, "#af9a83", "#666459", tall=True)
    box(d, 202, 51, 10, 12, "#46312a")
    box(d, 205, 54, 4, 6, "#dca35c")
    terrain.stamp(village, terrain.props, (45, 218), (3, 2, 1, 2))
    return village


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
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.cainos) as cainos, ZipFile(args.eris) as eris:
        terrain = Terrain(cainos)
        village(terrain).save(OUT / "bellhollow.png", optimize=True)
        hollow(terrain).save(OUT / "hollow.png", optimize=True)
        details(terrain).save(OUT / "bellhollow-details.png", optimize=True)
        character(eris).save(OUT / "protagonist.png", optimize=True)


if __name__ == "__main__":
    main()
