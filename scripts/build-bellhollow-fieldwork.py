"""Draw Bellhollow's farmyard tiles, structures and props."""

from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

from village_art import INK, SHADE, TIMBER, plank, rect

TILE = 32
OUTPUT = Path(__file__).resolve().parents[1] / "src/ui/art/village"
PARTS = (
    "Palisade horizontal", "Palisade horizontal weathered",
    "Palisade vertical", "Palisade vertical weathered",
    "Palisade north-west corner", "Palisade north-east corner",
    "Palisade south-west corner", "Palisade south-east corner",
    "Wheat standing", "Wheat standing uneven", "Wheat cut", "Field footpath",
)


def horizontal(image, left, right, variant):
    draw = ImageDraw.Draw(image)
    rect(draw, left, 24, right - left, 7, SHADE)
    heights = (5, 2, 6, 3) if variant else (2, 5, 3, 6)
    for x, tip in zip(range(left, right, 8), heights):
        end = min(x + 7, right - 1)
        center = (x + end) // 2
        draw.polygon(((x, 27), (x, tip + 6), (center, tip), (end, tip + 6), (end, 27)),
                     fill=TIMBER[1], outline=INK)
        draw.line(((x + 1, tip + 7), (center, tip + 2), (center, 25)), fill=TIMBER[3])
        rect(draw, center + 1, tip + 8, 1, 24 - tip - 8, TIMBER[2])
    rect(draw, left, 18, right - left, 4, TIMBER[0])
    rect(draw, left, 18, right - left, 1, TIMBER[2])
    for x in range(left + 3, right, 16):
        draw.point((x, 20), fill="#c2a384")


def vertical(image, first, last, variant):
    draw = ImageDraw.Draw(image)
    rect(draw, 16, first, 14, last - first, SHADE)
    rect(draw, 17, first, 4, last - first, TIMBER[0])
    for y in range(first - 3, last + 5, 7):
        x = 8 + (y % 3 if variant else 1)
        draw.polygon(((x, y + 3), (x + 2, y - 12), (x + 6, y - 16),
                      (x + 10, y - 10), (x + 11, y + 2), (x + 7, y + 6)),
                     fill=TIMBER[1], outline=INK)
        draw.line(((x + 3, y - 11), (x + 6, y - 14), (x + 5, y + 2)), fill=TIMBER[3])


def palisade(index):
    tile = Image.new("RGBA", (TILE, TILE))
    if index < 2:
        horizontal(tile, 0, TILE, index)
    elif index < 4:
        vertical(tile, 0, TILE, index % 2)
    else:
        west = index in (4, 6)
        north = index in (4, 5)
        vertical(tile, 24 if north else 0, TILE if north else 26, 0)
        horizontal(tile, 16 if west else 0, TILE if west else 16, 0)
        draw = ImageDraw.Draw(tile)
        plank(draw, 11, 7, 11, 22, vertical=True)
        draw.polygon(((11, 8), (16, 1), (21, 8)), fill=TIMBER[3], outline=INK)
        rect(draw, 11, 18, 11, 4, TIMBER[0])
        rect(draw, 12, 18, 9, 1, TIMBER[3])
    return tile


def earth(index):
    footpath = index == 3
    cut = index == 2
    tile = Image.new("RGBA", (TILE, TILE), "#c1a16b" if footpath else "#ac8b54")
    draw = ImageDraw.Draw(tile)
    rng = Random(820 + index)
    for _ in range(35):
        x, y = rng.randrange(32), rng.randrange(32)
        tone = rng.choice(("#b39461", "#cdb17a", "#a68755"))
        rect(draw, x, y, rng.randrange(1, 4), 1, tone)
    if footpath:
        return tile
    if cut:
        for y in (8, 18, 26):
            draw.line(((3, y + 2), (29, y + 2)), fill="#9b7948", width=2)
            for x in range(3, 30, 4):
                stalk = x + rng.choice((-1, 0, 1))
                rect(draw, stalk, y - rng.randrange(2), 1, 3, "#d3ad65")
                draw.point((stalk + 1, y - 1), fill="#e1be78")
        return tile

    # Darker, vertical stalks give the pale crown a standing edge. Tufts with
    # different widths and heights break up the outline of each crop block.
    draw.polygon([(2, 16), (6, 12), (25, 12), (30, 17), (31, 25),
                  (26, 29), (7, 30), (1, 25)], fill="#a0793e")
    for x in range(2, 31):
        base = 27 + rng.choice((-1, 0, 1))
        top = rng.randrange(11, 17)
        color = rng.choice(("#b08848", "#c19854", "#d4aa60", "#dfb66e"))
        rect(draw, x, top, 1, base - top, color)
    tufts = ((5, 10), (11, 7), (18, 8), (25, 10), (7, 16), (14, 15), (23, 16), (28, 14))
    for x, y in tufts:
        y += rng.randrange(-2, 2)
        draw.polygon([(x - 5, y + 1), (x - 4, y - 3), (x - 1, y - 3),
                      (x, y - 5), (x + 3, y - 4), (x + 5, y), (x + 4, y + 4),
                      (x + 1, y + 6), (x - 3, y + 4)],
                     fill=rng.choice(("#dbb876", "#e0bd7b", "#ebca87")), outline="#c29b57")
        rect(draw, x - 2, y - 2, 3, 1, "#f0d698")
        rect(draw, x + 1, y + 1, 2, 1, "#efd08d")
        draw.point((x - 3, y + 2), fill="#d3ad65")
    return tile


def gate():
    image = Image.new("RGBA", (116, 66))
    draw = ImageDraw.Draw(image)
    for x in (8, 96):
        rect(draw, x, 23, 15, 42, "#544a3a")
        rect(draw, x + 3, 25, 10, 34, "#a98a61")
        rect(draw, x - 4, 19, 23, 8, "#786146")
    draw.line(((10, 22), (25, 5), (95, 5), (106, 21)), fill="#785e43", width=7, joint="curve")
    image.save(OUTPUT / "south-gate-timber.png", optimize=True)


def path_surface(filename, size, lane, width, seed, surface="#a28c5c", *, branches=()):
    shape = Image.new("L", size)
    draw = ImageDraw.Draw(shape)
    for points, breadth in ((lane, width), *branches):
        draw.line(points, fill=255, width=breadth, joint="curve")
        radius = breadth // 2
        for x, y in points:
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=255)
    path = Image.new("RGBA", size, surface)
    draw = ImageDraw.Draw(path)
    rng = Random(seed)
    for _ in range(width * len(lane) * 2):
        x, y = rng.randrange(size[0]), rng.randrange(size[1])
        tone = rng.choice(("#8d7a51", "#b09c70", "#998358", "#b9a678", "#847957"))
        rect(draw, x, y, rng.randrange(1, 5), rng.randrange(1, 3), tone)
    edge = shape.point(lambda opacity: 255 - opacity)
    path.paste((0, 0, 0, 0), (0, 0), edge)
    path.save(OUTPUT / filename, optimize=True)


def grain_cart(broken):
    image = Image.new("RGBA", (48, 30))
    draw = ImageDraw.Draw(image)

    def wheel(x, y, split=False):
        draw.ellipse((x, y, x + 12, y + 11), fill=TIMBER[1], outline=INK)
        draw.ellipse((x + 2, y + 2, x + 10, y + 9), fill=TIMBER[0], outline=TIMBER[3])
        draw.line(((x + 3, y + 5), (x + 9, y + 5)), fill=TIMBER[3])
        draw.line(((x + 6, y + 2), (x + 6, y + 9)), fill=TIMBER[3])
        draw.point((x + 6, y + 5), fill="#ada290")
        if split:
            draw.line(((x + 9, y + 2), (x + 7, y + 5), (x + 11, y + 7)), fill=INK, width=2)

    wheel(5, 12)
    if broken:
        rect(draw, 27, 19, 8, 5, "#746c58")
        rect(draw, 28, 19, 6, 1, "#a39b83")
    else:
        wheel(27, 13)
    bed = [(2, 5), (31, 5), (36, 12), (9, 17)] if broken else [(2, 4), (31, 4), (36, 11), (8, 15)]
    draw.polygon(bed, fill=TIMBER[2], outline=INK)
    draw.line(((4, 6), (30, 6), (34, 11)), fill=TIMBER[4])
    draw.line(((7, 11), (32, 9)), fill=TIMBER[1])
    draw.line(((9, 16), (35, 12)), fill=TIMBER[0], width=3)
    draw.line(((35, 8), (47, 10)), fill=TIMBER[3], width=2)
    draw.line(((35, 12), (46, 15)), fill=TIMBER[0], width=2)
    if broken:
        wheel(34, 18, split=True)
    image.save(OUTPUT / ("mill-cart-broken.png" if broken else "mill-cart-mended.png"), optimize=True)


def poll():
    image = Image.new("RGBA", (24, 30))
    draw = ImageDraw.Draw(image)
    draw.ellipse((4, 25, 21, 29), fill=SHADE)
    draw.polygon([(9, 3), (16, 3), (19, 7), (18, 14), (21, 19),
                  (19, 24), (16, 24), (17, 28), (12, 28), (10, 26),
                  (9, 28), (5, 28), (6, 23), (3, 22), (3, 16),
                  (7, 13), (6, 8)], fill="#483627")
    rect(draw, 8, 7, 9, 7, "#cb9c69")
    rect(draw, 9, 4, 7, 4, "#7f796e")
    rect(draw, 9, 4, 6, 1, "#b6ad99")
    rect(draw, 14, 9, 2, 1, "#544236")
    rect(draw, 9, 12, 8, 3, "#9c9384")
    rect(draw, 6, 16, 12, 7, "#787849")
    rect(draw, 9, 15, 7, 10, "#976844")
    rect(draw, 9, 18, 1, 6, "#bd9160")
    rect(draw, 5, 20, 3, 3, "#c99b6f")
    rect(draw, 16, 18, 4, 3, "#d8a97a")
    rect(draw, 20, 16, 2, 8, TIMBER[1])
    rect(draw, 18, 15, 6, 3, "#918d83")
    image.save(OUTPUT / "poll-work-sprite.png", optimize=True)


def main():
    atlas = Image.new("RGBA", (6 * TILE, 2 * TILE))
    for index in range(len(PARTS)):
        tile = palisade(index) if index < 8 else earth(index - 8)
        atlas.alpha_composite(tile, ((index % 6) * TILE, (index // 6) * TILE))
    atlas.save(OUTPUT / "palisade-field.png", optimize=True)

    path_surface("forge-yard.png", (153, 106), [(25, 16), (125, 19), (92, 40), (90, 64), (64, 89)], 29, 48)
    path_surface("cooperage-lane.png", (127, 111), [(36, 97), (36, 55), (52, 39), (82, 30), (113, 16)], 20, 189)
    # Keep the cart track west of the barn until it clears the eaves.
    # The two field paths join it at the loading yard and the lower plots.
    path_surface(
        "harvest-yard.png", (374, 235),
        [(87, 11), (75, 13), (62, 19), (52, 29), (46, 42), (41, 58),
         (41, 78), (44, 91), (49, 103), (62, 111), (85, 113), (110, 114),
         (125, 120), (136, 132), (145, 149), (150, 165), (150, 215)],
        24, 480, "#c5a56e",
        branches=[
            ([(85, 113), (71, 119), (60, 126)], 18),
            ([(106, 114), (122, 117), (141, 133)], 32),
            ([(145, 149), (155, 141), (169, 135), (196, 134), (218, 134),
              (234, 128), (258, 123), (296, 121), (326, 118), (350, 118)], 14),
            ([(264, 122), (264, 112)], 12),
        ],
    )
    gate()
    grain_cart(broken=True)
    grain_cart(broken=False)
    poll()


if __name__ == "__main__":
    main()
