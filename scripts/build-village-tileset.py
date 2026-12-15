"""Build the original 32px Loopbound village palette and its Tiled sample."""

import json
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

from village_art import CLAY, INK, MOSS, SHADE, SLATE, STONE, TIMBER
from village_art import boards, door, gable, plank, rect, ridge, slate_plane, stonework, window

TILE = 32
COLS, ROWS = 9, 12
ROOT = Path(__file__).resolve().parents[1]
AUTHORING = ROOT / "src/ui/maps/authoring"
ART = ROOT / "src/ui/art/village"
NAME = "Loopbound Modular Village"
GRASS = "#8b944b"
DIRT = "#c4a676"


class Palette:
    def __init__(self):
        self.image = Image.new("RGBA", (COLS * TILE, ROWS * TILE))
        self.parts = {}
        self.labels = []

    def add(self, name, col, row, cell=None):
        tile_id = row * COLS + col
        key = name.casefold()
        if key in self.parts or tile_id in self.parts.values():
            raise ValueError(f"Duplicate village tile: {name}")
        if cell is None:
            cell = Image.new("RGBA", (TILE, TILE))
        self.image.alpha_composite(cell, (col * TILE, row * TILE))
        self.parts[key] = tile_id
        self.labels.append({"id": tile_id, "properties": [prop("Part", name)]})


def prop(name, value):
    return {"name": name, "type": "string", "value": value}


def roof_group(kit, col, name, pigment, front_gable=False):
    """Slice a complete roof into ordered caps, courses and eaves."""
    roof = Image.new("RGBA", (96, 96))
    d = ImageDraw.Draw(roof)
    rng = Random(175 + col)
    d.polygon([(9, 41), (85, 38), (95, 84), (80, 92), (5, 90)], fill=SHADE)
    if front_gable:
        gable(d, 5, 8, 86, 43, 29, pigment, rng, True)
    else:
        start, end = (11, 10), (84, 10)
        d.polygon([(3, 26), start, end, (92, 26)], fill=INK)
        slate_plane(d, (start, end, (95, 83), (0, 83)), pigment, rng)
        ridge(d, start, end, pigment)
        plank(d, 0, 83, 96, 5)
    courses = ("cap", "course", "eave")
    for row, course in enumerate(courses):
        for i, side in enumerate(("left", "center", "right")):
            x, y = i * TILE, row * TILE
            kit.add(f"{name} {course} {side}", col + i, row, roof.crop((x, y, x + TILE, y + TILE)))


def wall_tile(material, edge="", opening=""):
    tile = Image.new("RGBA", (TILE, TILE))
    d = ImageDraw.Draw(tile)
    rng = Random(62)
    left = 2 if edge == "left" else 0
    right = 30 if edge == "right" else 32
    width = right - left
    rect(d, left, 1, width, 30, INK)
    if material == "stone":
        # The center panel repeats inside longer facades without an outline at its seams.
        stonework(d, left, 3, width, 25, rng)
        rect(d, left, 28, width, 2, STONE[0])
        rect(d, left + 1, 27, width - 2, 1, STONE[-1])
    elif material == "timber":
        boards(d, left, 4, width, 23, rng)
        plank(d, left, 2, width, 5)
        plank(d, left, 26, width, 5)
    else:
        rect(d, left, 4, width, 24, "#cfc0a5")
        rect(d, left, 6, width, 3, "#b9a686")
        rect(d, left + 3, 12, 11, 3, "#d9cbb2")
        rect(d, left + 17, 20, width - 19, 4, "#c6b397")
        plank(d, left, 1, width, 5)
        plank(d, left, 26, width, 5)
        if not opening:
            post = left if edge == "left" else right - 6
            d.line(((post + 2, 25), (16, 6)), fill=TIMBER[1], width=4)
            d.line(((post + 3, 25), (17, 6)), fill=TIMBER[3])
    if edge:
        post = left if edge == "left" else right - 4
        if material == "stone":
            for y in (2, 11, 20):
                rect(d, post, y, 4, 7, STONE[0])
                rect(d, post + 1, y, 3, 1, STONE[-1])
        else:
            plank(d, post, 3, 4, 28, vertical=True)
    if opening == "door" or opening == "double door":
        door(d, 16, 28, rng, double=opening == "double door")
    elif opening == "window" or opening == "shutters":
        window(d, 8, 7, 16, 16, shutters=opening == "shutters", lattice=material == "stone")
    return tile


def terrain_tile(kind):
    tile = Image.new("RGBA", (TILE, TILE))
    d = ImageDraw.Draw(tile)
    rng = Random(206)
    color = DIRT if kind == "earth" else "#8f806a" if kind == "cobbles" else GRASS
    rect(d, 0, 0, 32, 32, color)
    if kind == "cobbles":
        stonework(d, 0, 0, 32, 32, rng)
    elif kind == "earth":
        for _ in range(16):
            x, y = rng.randrange(2, 30), rng.randrange(2, 30)
            d.line(((x - 1, y), (x + 1, y)), fill=rng.choice(("#b49a69", "#d1b78a")))
    elif kind != "plain grass":
        for _ in range(12):
            x, y = rng.randrange(2, 30), rng.randrange(2, 30)
            d.line(((x - 1, y - 1), (x, y + 1), (x + 2, y - 2)),
                   fill=rng.choice(("#788448", "#9ca75b", "#a5ad64")))
        if kind == "flower meadow":
            for x, y in ((5, 24), (21, 9), (22, 12), (25, 10), (12, 19)):
                d.point((x, y), fill="#eee3b5")
                d.point((x, y + 1), fill="#c99d69")
    return tile


def path_edge(direction):
    tile = Image.new("RGBA", (TILE, TILE))
    d = ImageDraw.Draw(tile)
    rng = Random(718)
    edge = [(x, rng.choice((10, 11, 12, 13, 14))) for x in range(32)]
    d.polygon([*edge, (31, 31), (0, 31)], fill=DIRT)
    d.line(edge, fill="#a19b63")
    for x in range(2, 31, 5):
        rect(d, x, edge[x][1] + 3, 3, 1, "#b5996a")
    angle = {"north": 0, "west": 90, "south": 180, "east": 270}[direction]
    return tile.rotate(angle)


def fence(ends, gate=False):
    tile = Image.new("RGBA", (TILE, TILE))
    d = ImageDraw.Draw(tile)
    endpoints = {"n": (16, 0), "e": (31, 16), "s": (16, 31), "w": (0, 16)}
    if gate:
        for x in (0, 27):
            plank(d, x, 8, 5, 19, vertical=True)
        plank(d, 4, 13, 24, 5)
        plank(d, 4, 21, 24, 5)
        d.line(((6, 23), (25, 15)), fill=TIMBER[2], width=2)
        rect(d, 23, 14, 2, 9, "#6d6958")
        return tile
    for end in ends:
        x, y = endpoints[end]
        d.line(((18, 19), (min(31, x + 2), min(31, y + 3))), fill=SHADE, width=4)
        for height in (-3, 3):
            stop = (x, max(0, min(31, y + (height if y == 16 else 0))))
            d.line(((16, 16 + height), stop), fill=TIMBER[0], width=4)
            d.line(((16, 15 + height), stop), fill=TIMBER[3])
    plank(d, 13, 7, 7, 20, vertical=True)
    rect(d, 15, 7, 4, 2, TIMBER[-1])
    return tile


def produce_tiles(kit):
    for col, kind in enumerate(("crate", "barrel", "sack", "bench", "lamp", "sign", "logs", "hay", "wheat")):
        tile = Image.new("RGBA", (TILE, TILE))
        d = ImageDraw.Draw(tile)
        d.ellipse((4, 21, 29, 30), fill=SHADE)
        if kind == "crate":
            d.polygon([(5, 8), (18, 3), (27, 8), (14, 14)], fill=TIMBER[3], outline=INK)
            plank(d, 5, 9, 16, 17)
            d.polygon([(21, 11), (27, 8), (27, 23), (21, 26)], fill=TIMBER[1], outline=INK)
            d.line(((7, 13), (18, 23)), fill=TIMBER[3], width=2)
            d.line(((7, 23), (18, 13)), fill=TIMBER[0], width=2)
        elif kind == "barrel":
            d.rounded_rectangle((7, 8, 25, 28), radius=6, fill=TIMBER[2], outline=INK)
            for x in (12, 18, 21):
                d.line(((x, 13), (x, 26)), fill=TIMBER[1])
            for y in (17, 22):
                d.arc((7, y - 3, 25, y + 3), 0, 180, fill="#746953", width=2)
            d.ellipse((7, 5, 25, 13), fill=TIMBER[3], outline=TIMBER[0])
            d.ellipse((10, 7, 22, 12), fill=TIMBER[1])
        elif kind == "sack":
            d.polygon([(12, 9), (10, 5), (21, 5), (19, 9), (24, 15), (26, 23),
                       (22, 28), (8, 28), (5, 24), (8, 15)], fill="#c0a57b", outline="#796346")
            rect(d, 11, 9, 10, 2, "#8d704b")
            d.line(((14, 12), (10, 19), (10, 24)), fill="#d9ba89", width=2)
        elif kind == "bench":
            for x in (6, 23):
                plank(d, x, 9, 4, 20, vertical=True)
            plank(d, 5, 10, 23, 6)
            plank(d, 3, 19, 27, 5)
        elif kind == "lamp":
            plank(d, 14, 12, 6, 17, vertical=True)
            plank(d, 10, 27, 13, 4)
            d.polygon([(8, 8), (16, 1), (24, 8)], fill="#877766", outline=INK)
            rect(d, 10, 8, 13, 9, INK)
            rect(d, 11, 9, 10, 6, "#ebbe68")
            rect(d, 15, 9, 1, 7, "#ad8151")
        elif kind == "sign":
            plank(d, 8, 3, 5, 26, vertical=True)
            plank(d, 6, 3, 23, 5)
            d.line(((19, 7), (19, 13)), fill=INK)
            d.polygon([(12, 12), (26, 12), (26, 22), (19, 25), (12, 22)], fill=TIMBER[2], outline=INK)
            d.line(((18, 16), (19, 22), (22, 15)), fill=TIMBER[-1], width=2)
        elif kind == "logs":
            for x, y in [(4, 18), (11, 18), (17, 18), (9, 12), (16, 12), (14, 7)]:
                plank(d, x, y, 10, 7)
                d.ellipse((x + 5, y, x + 11, y + 6), fill=TIMBER[3], outline=TIMBER[1])
                d.point((x + 8, y + 2), fill=TIMBER[1])
        elif kind == "hay":
            for x, y in ((4, 15), (16, 16), (9, 8)):
                d.rounded_rectangle((x, y, x + 12, y + 9), radius=2, fill="#c7a66a", outline="#987849")
                rect(d, x + 4, y + 1, 1, 8, "#a28250")
                rect(d, x + 7, y + 2, 4, 1, "#dfc48b")
        else:
            d.polygon([(1, 24), (2, 15), (16, 11), (30, 15), (30, 25), (24, 30), (2, 28)], fill="#a77e4e")
            for x in range(4, 30, 4):
                end = 9 + x % 5
                d.line(((x, 25), (x + 1, end)), fill="#ac884f", width=2)
                d.line(((x - 1, end + 3), (x + 1, end), (x + 2, end + 3)), fill="#debe77", width=2)
        kit.add(kind.title(), col, 7, tile)


def finishing_tiles(kit):
    well = Image.new("RGBA", (64, 64))
    d = ImageDraw.Draw(well)
    d.ellipse((9, 29, 61, 60), fill=SHADE)
    d.ellipse((7, 29, 56, 56), fill=STONE[0], outline=INK)
    d.ellipse((7, 25, 56, 48), fill=STONE[-1], outline=STONE[0], width=2)
    d.ellipse((13, 29, 50, 43), fill="#5a7e78", outline="#4e5040", width=2)
    d.line(((20, 36), (27, 34), (34, 35)), fill="#9cb4a0", width=2)
    for x in (10, 48):
        plank(d, x, 15, 5, 28, vertical=True)
    d.line(((32, 19), (32, 35)), fill="#d3b47e")
    slate_plane(d, ((15, 5), (49, 5), (56, 21), (7, 21)), SLATE, Random(31))
    ridge(d, (15, 5), (49, 5), SLATE)
    for x, y, side in [(0, 0, "top left"), (1, 0, "top right"), (0, 1, "bottom left"), (1, 1, "bottom right")]:
        kit.add(f"Well {side}", x, 8 + y, well.crop((x * TILE, y * TILE, (x + 1) * TILE, (y + 1) * TILE)))

    for position, kind in enumerate(("bush", "yellow shrub", "flower planter", "grass tuft", "stones",
                                     "trough", "low masonry", "planter box", "tool stand", "grain basket",
                                     "chimney cap", "timber post", "awning", "loose slate")):
        tile = Image.new("RGBA", (TILE, TILE))
        d = ImageDraw.Draw(tile)
        d.ellipse((4, 22, 28, 30), fill=SHADE)
        if kind in ("bush", "yellow shrub", "flower planter", "grass tuft"):
            rng = Random(328 + position)
            palette = ("#717c46", "#89924e", "#a4a85e") if kind != "yellow shrub" else ("#a08a50", "#b29c59", "#cdb46d")
            if kind == "flower planter":
                plank(d, 4, 17, 24, 12)
            for i in range(23 if kind != "grass tuft" else 10):
                x, y = rng.randrange(5, 25), rng.randrange(9, 22)
                r = 2 + i % 3
                d.polygon([(x - r, y), (x - 1, y - r), (x + r, y - 1), (x + r - 1, y + r), (x, y + r)],
                          fill=palette[i % 3])
                if kind == "flower planter" and i % 5 == 0:
                    d.point((x, y - 1), fill="#eee0b3")
        elif kind == "chimney cap":
            stonework(d, 9, 10, 14, 17, Random(301))
            d.polygon([(7, 7), (23, 7), (26, 10), (24, 15), (7, 15)], fill=STONE[3], outline=INK)
            rect(d, 11, 10, 11, 3, INK)
        elif kind in ("stones", "loose slate"):
            for x, y, width in ((4, 13, 13), (14, 18, 11)):
                d.polygon([(x, y + 3), (x + 4, y), (x + width - 4, y), (x + width, y + 5),
                           (x + width - 2, y + 9), (x + 3, y + 10)], fill=STONE[2], outline=STONE[0])
                d.line(((x + 4, y + 1), (x + width - 5, y + 1)), fill=STONE[-1])
        elif kind == "low masonry":
            stonework(d, 1, 13, 30, 13, Random(741))
            rect(d, 1, 11, 30, 4, STONE[3])
        elif kind == "timber post":
            plank(d, 11, 4, 10, 25, vertical=True)
            rect(d, 10, 25, 12, 4, STONE[1])
        elif kind == "tool stand":
            for x in (7, 20):
                plank(d, x, 5, 5, 23, vertical=True)
            plank(d, 7, 17, 18, 5)
            d.line(((12, 5), (14, 24)), fill="#8f8274", width=2)
            d.line(((19, 6), (17, 23)), fill=TIMBER[3], width=2)
        elif kind == "awning":
            for x in range(3, 28, 5):
                d.polygon([(x + 2, 6), (x + 7, 6), (x + 5, 22),
                           (x + 2, 24), (x, 22)], fill="#b88964" if x % 2 else "#d8bd8c")
            for x in (4, 25):
                rect(d, x, 22, 2, 7, TIMBER[1])
        elif kind == "grain basket":
            d.ellipse((6, 10, 25, 27), fill=TIMBER[2], outline=INK)
            d.ellipse((6, 8, 25, 21), fill="#bd9a5c", outline=TIMBER[0])
            d.arc((9, 10, 23, 19), 10, 170, fill="#dcc58a", width=2)
        else:
            plank(d, 3, 12, 26, 15)
            rect(d, 6, 14, 20, 8, "#6d8983" if kind == "trough" else "#8a7749")
            rect(d, 7, 15, 17, 1, "#99b0a3" if kind == "trough" else "#b49b64")
        row, col = divmod(position, 7)
        kit.add(kind.title(), col + 2, row + 8, tile)


def tree_group(kit, column, name, foliage, seed):
    """Draw one canopy with a directional cast shadow and split it into tiles."""
    tree = Image.new("RGBA", (96, 64))
    d = ImageDraw.Draw(tree)
    rng = Random(seed)
    d.polygon([(18, 43), (39, 39), (63, 41), (92, 53), (94, 58),
               (81, 63), (32, 62), (10, 58)], fill=SHADE)
    d.polygon([(40, 33), (54, 32), (52, 54), (59, 59), (43, 62), (34, 59),
               (41, 53)], fill="#7e6c51", outline="#65553c")
    d.line(((45, 40), (46, 55), (42, 60)), fill="#b3a288", width=3)
    dark, shade, leaf, light = foliage
    crowns = [(43, 12, 13), (55, 17, 14), (30, 19, 14), (63, 24, 13),
              (24, 29, 15), (39, 29, 16), (53, 31, 15), (70, 33, 11),
              (33, 39, 12), (51, 42, 13)]
    for x, y, radius in sorted(crowns, key=lambda crown: crown[1]):
        d.polygon([(x - radius, y), (x - radius + 4, y - 8), (x - 3, y - 12),
                   (x + 5, y - 11), (x + radius - 1, y - 5), (x + radius, y + 4),
                   (x + 6, y + 9), (x - 2, y + 11), (x - radius + 2, y + 5)], fill=shade, outline=dark)
        for _ in range(radius + 2):
            px, py = x + rng.randrange(-radius + 3, radius - 2), y + rng.randrange(-8, 5)
            if abs(px - x) + abs(py - y) > radius:
                continue
            size = rng.randrange(2, 6)
            d.polygon([(px - size, py), (px - 2, py - 3), (px + 3, py - size),
                       (px + size, py + 1), (px + 1, py + 4), (px - 4, py + 2)],
                      fill=rng.choice((shade, leaf, leaf, light)))
    for row, half in enumerate(("crown", "trunk")):
        for i, side in enumerate(("left", "center", "right")):
            x, y = i * TILE, row * TILE
            kit.add(f"{name} {half} {side}", column + i, 10 + row, tree.crop((x, y, x + TILE, y + TILE)))


def tileset(kit):
    return {
        "type": "tileset", "version": "1.10", "tiledversion": "1.12.2",
        "name": NAME, "tilewidth": TILE, "tileheight": TILE,
        "columns": COLS, "tilecount": COLS * ROWS, "spacing": 0, "margin": 0,
        "image": "../../art/village/modular-village.png",
        "imagewidth": COLS * TILE, "imageheight": ROWS * TILE,
        "tiles": sorted(kit.labels, key=lambda tile: tile["id"]),
    }


def sample(kit):
    width, height = 22, 16
    layers = []

    def layer(name):
        cells = [0] * (width * height)
        layers.append({"id": len(layers) + 1, "name": name, "type": "tilelayer",
                       "visible": True, "opacity": 1, "x": 0, "y": 0, "width": width, "height": height, "data": cells})
        return cells

    def place(cells, x, y, name):
        assert 0 <= x < width and 0 <= y < height
        cells[y * width + x] = 1 + kit.parts[name.casefold()]

    rng = Random(573)
    ground = layer("Meadow and roads")
    for y in range(height):
        for x in range(width):
            name = rng.choices(("Plain grass", "Meadow grass", "Flower meadow"), weights=(5, 5, 1))[0]
            if y in (8, 9):
                name = "Cobbles"
            elif (x == 5 and y == 6) or (x == 11 and 4 <= y <= 7) or (3 <= x <= 8 and 11 <= y <= 14) or (13 <= x <= 18 and 11 <= y <= 13):
                name = "Earth"
            place(ground, x, y, name)

    edges = layer("Path edges")
    for x in (5, 17):
        place(edges, x, 7, "Earth edge north")
    place(edges, 12, 11, "Earth edge east")
    place(edges, 12, 12, "Earth edge east")
    place(edges, 19, 11, "Earth edge west")
    place(edges, 19, 12, "Earth edge west")

    trees = layer("Canopies")
    for x, y, name in [(0, 1, "Oak"), (19, 1, "Birch"), (0, 12, "Orchard tree"), (10, 12, "Oak")]:
        for row, half in enumerate(("crown", "trunk")):
            for col, side in enumerate(("left", "center", "right")):
                place(trees, x + col, y + row, f"{name} {half} {side}")

    wall = layer("Walls and openings")
    roof = layer("Roof courses")

    def building(x, top, span, material, roof_name, door_col, stories=1):
        base = top + 2 + stories
        for i in range(span):
            side = "left" if i == 0 else "right" if i == span - 1 else "center"
            for row, course in enumerate(("cap", "course", "eave")):
                place(roof, x + i, top + row, f"{roof_name} {course} {side}")
            for y in range(top + 2, base + 1):
                facade = "Plaster" if stories == 2 and y == base - 1 else material
                place(wall, x + i, y, f"{facade} {side}")
        entrance = "Timber double door" if material == "Timber" else f"{material} door"
        place(wall, x + door_col, base, entrance)
        for i in sorted({1, span - 2} - {door_col}):
            place(wall, x + i, base, f"{material} window")
        if stories == 2:
            for col in (1, 3, 5):
                place(wall, x + col, base - 1, "Plaster shutters")

    building(2, 1, 7, "Stone", "Slate", 3, stories=2)
    building(10, 0, 4, "Plaster", "Moss", 1)
    building(16, 3, 3, "Timber", "Clay gable", 1)
    place(wall, 18, 6, "Timber shutters")

    props = layer("Yards and furnishings")
    items = [
        (8, 5, "Yellow shrub"), (9, 4, "Bush"), (12, 4, "Bush"), (15, 3, "Stones"),
        (6, 6, "Sign"), (3, 6, "Barrel"), (2, 7, "Bench"), (7, 7, "Flower planter"),
        (15, 6, "Logs"), (16, 7, "Tool stand"), (18, 7, "Sack"), (20, 7, "Bush"),
        (0, 7, "Lamp"), (21, 10, "Lamp"), (1, 11, "Yellow shrub"),
        (9, 11, "Grain basket"), (9, 14, "Hay"), (10, 13, "Crate"),
        (12, 14, "Flower planter"), (13, 11, "Well top left"), (14, 11, "Well top right"),
        (13, 12, "Well bottom left"), (14, 12, "Well bottom right"), (17, 11, "Trough"),
        (18, 12, "Crate"), (18, 13, "Barrel"), (20, 13, "Yellow shrub"), (20, 14, "Stones"),
    ]
    for x in range(3, 9):
        for y in range(11, 14):
            items.append((x, y, "Wheat"))
    for x in range(3, 9):
        items.append((x, 14, "Fence horizontal"))
        if x != 5:
            items.append((x, 10, "Fence horizontal"))
    for y in range(11, 14):
        items.append((2, y, "Fence vertical"))
        items.append((9, y, "Fence vertical"))
    items += [(2, 10, "Fence south-east"), (9, 10, "Fence south-west"),
              (2, 14, "Fence north-east"), (9, 14, "Fence north-west")]
    for x, y, name in items:
        place(props, x, y, name)

    return {
        "type": "map", "version": "1.10", "tiledversion": "1.12.2",
        "orientation": "orthogonal", "infinite": False, "renderorder": "right-down",
        "width": width, "height": height, "tilewidth": TILE, "tileheight": TILE,
        "nextlayerid": len(layers) + 1, "nextobjectid": 1, "layers": layers,
        "tilesets": [{"firstgid": 1, "source": "loopbound-village.tsj"}],
    }


def main():
    kit = Palette()
    roof_group(kit, 0, "Slate", SLATE)
    roof_group(kit, 3, "Moss", MOSS)
    roof_group(kit, 6, "Clay gable", CLAY, front_gable=True)

    openings = {
        "stone": ("door", "window", "double door"),
        "plaster": ("door", "window", "shutters"),
        "timber": ("shutters", "window", "double door"),
    }
    for i, material in enumerate(openings):
        for j, part in enumerate(("left", "center", "right")):
            kit.add(f"{material.title()} {part}", 3 * i + j, 3, wall_tile(material, "" if part == "center" else part))
        for j, opening in enumerate(openings[material]):
            kit.add(f"{material.title()} {opening}", 3 * i + j, 4, wall_tile(material, opening=opening))

    for i, name in enumerate(("plain grass", "meadow grass", "flower meadow", "earth", "cobbles")):
        kit.add(name.capitalize(), i, 5, terrain_tile(name))
    for i, direction in enumerate(("north", "east", "south", "west")):
        kit.add(f"Earth edge {direction}", i + 5, 5, path_edge(direction))

    for i, (name, ends) in enumerate([
        ("horizontal", "ew"), ("vertical", "ns"), ("north-east", "ne"), ("north-west", "nw"),
        ("south-east", "se"), ("south-west", "sw"), ("three-way", "new"), ("end", "w"), ("gate", ""),
    ]):
        kit.add(f"Fence {name}", i, 6, fence(ends, gate=name == "gate"))
    produce_tiles(kit)
    finishing_tiles(kit)
    tree_group(kit, 0, "Oak", ("#626b40", "#788548", "#939d53", "#aeb365"), 642)
    tree_group(kit, 3, "Birch", ("#897848", "#a28f50", "#c4ab60", "#dec47a"), 927)
    tree_group(kit, 6, "Orchard tree", ("#6f7142", "#898649", "#a6a354", "#bfba6a"), 359)

    AUTHORING.mkdir(parents=True, exist_ok=True)
    kit.image.save(ART / "modular-village.png", optimize=True)
    for name, data in (("loopbound-village.tsj", tileset(kit)), ("village-sample.tmj", sample(kit))):
        (AUTHORING / name).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
