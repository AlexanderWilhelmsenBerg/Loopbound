"""Draw original Bellhollow architecture in the same pixel scale as its terrain."""

from math import cos, pi, sin
from random import Random

from PIL import ImageDraw

INK = "#514034"
SHADE = (67, 57, 31, 72)
TIMBER = ("#664630", "#805739", "#a4764b", "#bf9666", "#d3ad79")
STONE = ("#786b5b", "#928777", "#a49a88", "#b4a995", "#c5b99e")
SLATE = (139, 128, 113)
MOSS = (132, 132, 100)
CLAY = (151, 109, 84)
STRAW = (165, 131, 77)


def rect(d, x, y, w, h, color):
    if w > 0 and h > 0:
        d.rectangle((x, y, x + w - 1, y + h - 1), fill=color)


def tone(rgb, value):
    return tuple(max(0, min(255, c + value)) for c in rgb)


def stonework(d, x, y, w, h, rng, dark=False):
    """Stagger joints and give the sunlit edges of the facing their own color."""
    colors = STONE[:3] if dark else STONE[1:]
    rect(d, x, y, w, h, colors[0])
    for row in range(0, h, 7):
        depth = min(7, h - row)
        left = x - (7 if row // 7 % 2 else 0)
        while left < x + w:
            width = rng.randrange(11, 19)
            lo, hi = max(x, left), min(x + w, left + width - 1)
            rect(d, lo, y + row, hi - lo, depth - 1, rng.choice(colors[1:]))
            if depth >= 4:
                rect(d, lo + 1, y + row, hi - lo - 2, 1, colors[-1])
                rect(d, hi - 3, y + row + depth - 2, 2, 1, colors[0])
            left += width


def plank(d, x, y, w, h, vertical=False):
    """A carpenter's board with a lit face, dark edge and a broken grain line."""
    rect(d, x, y, w, h, TIMBER[0])
    rect(d, x + 1, y + 1, w - 2, h - 2, TIMBER[2])
    if vertical:
        rect(d, x + 1, y + 1, 1, h - 2, TIMBER[4])
        rect(d, x + w - 2, y + 4, 1, h // 2, TIMBER[1])
    else:
        rect(d, x + 1, y + 1, w - 2, 1, TIMBER[4])
        rect(d, x + w // 5, y + h - 2, w // 2, 1, TIMBER[1])


def boards(d, x, y, w, h, rng):
    rect(d, x, y, w, h, TIMBER[1])
    for left in range(0, w, 6):
        width = min(5, w - left)
        rect(d, x + left, y, width, h, rng.choice(TIMBER[2:]))
        rect(d, x + left, y, 1, h, TIMBER[3])
        if width >= 4:
            rect(d, x + left + 3, y + rng.randrange(max(1, h // 2)), 1, h // 3, TIMBER[2])


def slate_plane(d, points, pigment, rng, shade=0, straw=False):
    """Project overlapped, irregular shingles onto a roof face."""
    a, b, c, e = points

    def at(u, v):
        return tuple(round((1 - v) * ((1 - u) * a[i] + u * b[i]) +
                           v * ((1 - u) * e[i] + u * c[i])) for i in (0, 1))

    span = max(abs(a[0] - b[0]), abs(a[1] - b[1]))
    depth = max(abs(a[0] - e[0]), abs(a[1] - e[1]))
    columns = max(3, round(span / (10 if straw else 13)))
    rows = max(3, round(depth / (8 if straw else 10)))
    mortar = tone(pigment, shade - 46)
    d.polygon(points, fill=mortar, outline=INK)
    for course in range(rows):
        top, foot = course / rows, (course + 1) / rows
        starts = [0] + [(i + (0.5 if course % 2 else 0)) / columns
                        for i in range(1, columns)] + [1]
        for left, right in zip(starts, starts[1:]):
            v = foot - rng.choice((0, .09, .16)) / rows
            bevel = (right - left) * .16
            base = shade + rng.choice((-11, -6, 0, 4, 9, 13))
            tile = [at(left, top), at(right, top), at(right, v - .13 / rows),
                    at(right - bevel, v), at(left + bevel, v), at(left, v - .17 / rows)]
            d.polygon(tile, fill=tone(pigment, base), outline=mortar)
            d.polygon([at(left + bevel, top + .20 / rows),
                       at(right - bevel, top + .22 / rows),
                       at(right - bevel, v - .21 / rows), at(left + bevel, v - .10 / rows)],
                      fill=tone(pigment, base + 7))
            d.line([at(left + bevel, v - .12 / rows),
                    at(right - bevel, v - .12 / rows)], fill=tone(pigment, base + 15))
            if rng.randrange(4) == 0:
                d.line([at(left, top + .36 / rows), at(left + bevel, top + .58 / rows),
                        at(left + bevel * 2, v - .22 / rows)], fill=tone(pigment, base - 16))
    d.line((*points, points[0]), fill=INK)


def ridge(d, back, front, pigment):
    d.line((back, front), fill=INK, width=7)
    d.line((back, front), fill=tone(pigment, -16), width=4)
    d.line(((back[0] - 1, back[1] - 1), (front[0] - 1, front[1] - 1)),
           fill=tone(pigment, 24), width=2)
    vx, vy = front[0] - back[0], front[1] - back[1]
    count = max(1, (abs(vx) + abs(vy)) // 12)
    for i in range(1, count):
        x, y = back[0] + vx * i // count, back[1] + vy * i // count
        seam = ((x - 2, y), (x + 2, y)) if vx == 0 else ((x, y - 2), (x, y + 2))
        d.line(seam, fill=tone(pigment, -48))


def chimney(d, x, y, height, rng):
    stonework(d, x, y + 3, 13, height, rng)
    rect(d, x + 11, y + 3, 3, height - 1, STONE[0])
    d.polygon([(x - 2, y), (x + 12, y), (x + 16, y + 4),
               (x + 15, y + 8), (x - 2, y + 8)], fill=STONE[2], outline=INK)
    rect(d, x, y + 1, 11, 1, STONE[-1])
    rect(d, x + 2, y + 3, 10, 3, INK)


def gable(d, x, y, width, length, pitch, pigment, rng, plaster=False, straw=False):
    """Front-facing gable. Return the front ridge and eave heights."""
    center = x + width // 2
    peak = y + length
    eave = peak + pitch
    top = (center, y)
    front = (center, peak)
    left = ((x + 3, y + pitch), (x - 3, eave))
    right = ((x + width - 5, y + pitch), (x + width + 3, eave))
    d.polygon([left[1], front, right[1]], fill="#ccb893" if plaster else TIMBER[2], outline=INK)
    if plaster and width >= 96:
        for direction in (-1, 1):
            inner, outer = center + direction * 14, center + direction * 35
            d.line(((inner, peak + 10), (outer, eave - 1)), fill=TIMBER[1], width=4)
            d.line(((inner, peak + 11), (outer, eave)), fill=TIMBER[3])
        rect(d, center - 5, eave - 12, 11, 10, TIMBER[0])
        rect(d, center - 3, eave - 10, 7, 6, "#897566")
        rect(d, center, eave - 10, 1, 6, TIMBER[0])
    elif not plaster:
        for px in range(x + 5, x + width, 6):
            panel_top = peak + abs(px - center) * pitch // (width // 2) + 3
            rect(d, px, panel_top, 1, eave - panel_top, TIMBER[3])
    d.line(((x - 2, eave), (center, peak + 1), (x + width + 2, eave)),
           fill=TIMBER[0], width=4)
    d.line(((x, eave + 1), (center, peak + 3), (x + width, eave + 1)),
           fill=TIMBER[3], width=2)
    slate_plane(d, (top, front, left[1], left[0]), pigment, rng, shade=4, straw=straw)
    slate_plane(d, (top, front, right[1], right[0]), pigment, rng, shade=-20, straw=straw)
    ridge(d, top, front, pigment)
    rect(d, center - 1, peak + 6, 3, max(1, pitch - 4), TIMBER[1])
    return eave


def window(d, x, y, w=13, h=14, shutters=False, lattice=False):
    if shutters:
        plank(d, x - 4, y + 2, 4, h - 1, vertical=True)
        plank(d, x + w, y + 2, 4, h - 1, vertical=True)
    rect(d, x, y, w, h, INK)
    rect(d, x + 2, y + 2, w - 4, h - 4, "#777e78")
    d.polygon([(x + 2, y + 3), (x + w - 3, y + 3), (x + 2, y + h - 3)],
              fill="#a7aba0")
    if lattice:
        for left in range(x + 2, x + w - 2, 3):
            step = min(x + w - 3 - left, h - 5)
            d.line(((left, y + 2), (left + step, y + 2 + step)), fill=TIMBER[1])
            d.line(((left, y + h - 3), (left + step, y + h - 3 - step)), fill=TIMBER[1])
    else:
        rect(d, x + w // 2 - 1, y + 2, 2, h - 4, TIMBER[0])
        rect(d, x + 2, y + h // 2, w - 4, 2, TIMBER[0])
    plank(d, x - 2, y + h - 1, w + 4, 4)


def door(d, center, bottom, rng, double=False):
    w = 26 if double else 19
    x, y = center - w // 2, bottom - 22
    rect(d, x - 2, y - 3, w + 4, 25, INK)
    boards(d, x, y, w, 22, rng)
    plank(d, x - 2, y - 3, w + 4, 5)
    rect(d, x + 1, y + 6, 5, 2, "#685848")
    rect(d, x + 1, y + 16, 5, 2, "#685848")
    if double:
        d.line(((x + 2, y + 3), (x + w - 3, bottom - 2)), fill=TIMBER[1], width=2)
        d.line(((x + w - 3, y + 3), (x + 2, bottom - 2)), fill=TIMBER[1], width=2)
        rect(d, center, y + 3, 1, 19, TIMBER[0])
    d.ellipse((center + 3, y + 9, center + 7, y + 13), outline="#5c4632")
    d.point((center + 5, y + 10), fill="#d4ab65")
    rect(d, x - 4, bottom, w + 8, 4, STONE[0])
    rect(d, x - 3, bottom, w + 6, 2, STONE[-1])


def house(scene, x, y, width, pigment, *, form="gable", facade="timber", wing=None,
          chimney_x=None, tall=False, double=False, seed=0):
    """Ground all variants at the same doorstep, with a warm cast shadow."""
    d = ImageDraw.Draw(scene)
    rng = Random(seed)
    foot, right = y + 102, x + width
    peak, eave = y + 36, y + 63
    d.polygon([(x + 6, y + 38), (right + 5, y + 34), (right + 18, y + 51),
               (right + 23, foot - 3), (right + 9, foot + 9), (x + 19, foot + 7),
               (x - 1, foot + 2)], fill=SHADE)
    left_wall, right_wall = x + 5, right - 5
    face = right_wall - left_wall
    d.polygon([(right_wall, y + 56), (right + 1, y + 54), (right + 1, foot - 7),
               (right_wall, foot)], fill=TIMBER[1], outline=INK)
    wall_top = y + 53
    rect(d, left_wall - 1, wall_top, face + 2, foot - wall_top + 1, INK)
    stonework(d, left_wall, foot - 23, face, 23, rng)
    upper = foot - 23 - wall_top
    if facade == "timber":
        boards(d, left_wall, wall_top, face, upper, rng)
    elif facade == "plaster":
        rect(d, left_wall, wall_top, face, upper, "#caba9f")
        for px in range(left_wall + 9, right_wall - 10, 14):
            rect(d, px, foot - 33 + (px % 4), 8, 2, "#d7c9ae")
        for start, direction in ((left_wall + 3, 1), (right_wall - 3, -1)):
            d.line(((start, foot - 24), (start + direction * 18, foot - 42)),
                   fill=TIMBER[0], width=5)
            d.line(((start + 1, foot - 25), (start + direction * 18 + 1, foot - 42)),
                   fill=TIMBER[3], width=2)
    else:
        stonework(d, left_wall, wall_top, face, foot - wall_top, rng)

    rect(d, left_wall, eave, face, 5, "#523b2b")
    if facade != "stone":
        for post in (left_wall, left_wall + face // 3, right_wall - face // 3, right_wall - 4):
            plank(d, post, eave + 1, 5, 17, vertical=True)
        plank(d, left_wall - 2, foot - 25, face + 4, 6)
    center = x + width // 2 if wing is None else x + wing
    for p in (x + 17, right - 31):
        window(d, p, foot - 36 if tall else foot - 34, shutters=facade == "timber", lattice=facade == "stone")
    if tall:
        for p in (x + 21, right - 30):
            window(d, p, foot - 18, 8, 12, lattice=True)
    door(d, center, foot, rng, double=double)

    if form == "gable":
        gable(d, x, y + 4, width, 32, 27, pigment, rng, facade == "plaster", pigment == STRAW)
    else:
        a, b = (x + 11, y + 12), (right - 11, y + 12)
        d.polygon([(x + 4, y + 26), a, b, (right - 3, y + 26)], fill=tone(pigment, -27), outline=INK)
        slate_plane(d, (a, b, (right + 3, eave), (x - 3, eave)), pigment, rng, shade=3 if pigment == STRAW else 0, straw=pigment == STRAW)
        ridge(d, a, b, pigment)
        if wing is not None:
            half = 30 if width > 120 else 24
            gable(d, center - half, y + 12, half * 2, 33, 24, pigment, rng,
                  facade == "plaster", pigment == STRAW)
            window(d, center - 5, peak + 17, 10, 12, lattice=facade == "stone")
    if chimney_x is not None:
        pitch = 27 * abs(chimney_x + 6 - width // 2) // (width // 2)
        roof_y = y + (4 + pitch if form == "gable" else 13)
        height = 22 if tall else 18
        chimney(d, x + chimney_x, roof_y - height + 6, height, rng)


def belfry(scene, x, y):
    d = ImageDraw.Draw(scene)
    rng = Random(62)
    d.polygon([(x + 15, y + 61), (x + 61, y + 48), (x + 72, y + 111),
               (x + 58, y + 118), (x + 3, y + 116)], fill=SHADE)
    d.polygon([(x + 54, y + 42), (x + 64, y + 36), (x + 64, y + 103),
               (x + 54, y + 113)], fill=STONE[0], outline=INK)
    stonework(d, x + 9, y + 42, 48, 70, rng)
    rect(d, x + 9, y + 43, 48, 4, STONE[0])
    d.polygon([(x + 17, y + 80), (x + 17, y + 58), (x + 25, y + 51),
               (x + 40, y + 51), (x + 48, y + 58), (x + 48, y + 80)], fill=INK)
    d.line(((x + 14, y + 77), (x + 14, y + 57), (x + 24, y + 48),
            (x + 41, y + 48), (x + 51, y + 57), (x + 51, y + 77)), fill=STONE[-1], width=2)
    d.polygon([(x + 22, y + 73), (x + 27, y + 60), (x + 30, y + 57),
               (x + 37, y + 57), (x + 41, y + 66), (x + 44, y + 73)],
              fill="#c19758", outline="#947043")
    d.line(((x + 27, y + 68), (x + 30, y + 61), (x + 36, y + 60)), fill="#e2bd7a", width=2)
    rect(d, x + 21, y + 73, 24, 3, "#deb772")
    d.line(((x + 33, y + 75), (x + 33, y + 89)), fill="#b69266")
    gable(d, x + 2, y + 2, 61, 22, 22, SLATE, rng)
    door(d, x + 33, y + 110, rng)


def well(scene, x, y):
    d = ImageDraw.Draw(scene)
    d.ellipse((x + 4, y + 5, x + 74, y + 57), fill=SHADE)
    d.ellipse((x + 1, y + 5, x + 67, y + 52), fill=STONE[0], outline=INK, width=2)
    d.ellipse((x + 1, y, x + 67, y + 43), fill=STONE[2], outline=INK, width=2)
    d.ellipse((x + 10, y + 6, x + 58, y + 35), fill="#514d3c", outline=STONE[-1])
    d.ellipse((x + 13, y + 13, x + 55, y + 34), fill="#527375")
    for i in range(12):
        angle = i * pi / 6
        points = [(x + 34 + round(r * cos(angle)), y + 21 + round(s * sin(angle)))
                  for r, s in ((24, 14), (32, 20))]
        d.line(points, fill=STONE[0])
        if i in (1, 2, 3, 4, 5):
            sx, sy = points[-1]
            d.line(((sx, sy), (sx, sy + 8)), fill=INK)
    d.arc((x + 2, y + 1, x + 66, y + 44), 15, 170, fill=STONE[-1], width=2)
    d.line(((x + 20, y + 22), (x + 28, y + 20), (x + 39, y + 21)), fill="#8ab4ae", width=2)
    for post in (x + 5, x + 55):
        plank(d, post, y - 18, 7, 42, vertical=True)
    plank(d, x + 4, y - 18, 59, 6)
    d.line(((x + 34, y - 12), (x + 34, y + 11)), fill="#cead73", width=2)
    rect(d, x + 30, y + 9, 9, 9, TIMBER[0])
    rect(d, x + 31, y + 10, 7, 5, TIMBER[2])
    pigment = (125, 117, 99)
    rng = Random(347)
    slate_plane(d, ((x + 14, y - 33), (x + 53, y - 33), (x + 65, y - 13), (x + 1, y - 13)),
                pigment, rng)
    ridge(d, (x + 14, y - 33), (x + 53, y - 33), pigment)


def stall(scene, x, y, width, height, cloth, stripe, herbs=False):
    d = ImageDraw.Draw(scene)
    d.polygon([(x + 8, y + 30), (x + width - 2, y + 26), (x + width + 4, y + height),
               (x + 19, y + height + 3)], fill=SHADE)
    for post in (x + 6, x + width - 10):
        plank(d, post, y + 17, 5, height - 19, vertical=True)
    shelf = y + height - 21
    plank(d, x + 5, shelf, width - 10, 13)
    for i, fruit in enumerate(range(x + 13, x + width - 14, 13)):
        bowl = ("#a8734f", "#bd8e61", "#d1a575")
        rect(d, fruit, shelf - 4, 10, 6, bowl[0])
        rect(d, fruit + 1, shelf - 3, 8, 4, bowl[1])
        if herbs:
            for sprig in (2, 5, 7):
                d.line(((fruit + 5, shelf - 1), (fruit + sprig, shelf - 8 - sprig % 2)),
                       fill=("#7b884b", "#a4a858", "#b5b777")[i % 3], width=2)
        else:
            d.ellipse((fruit + 2, shelf - 9, fruit + 7, shelf - 4),
                      fill=("#b77d48", "#cab15d", "#a39451")[i % 3], outline=bowl[2])
    back, front = y + 2, y + 22
    d.polygon([(x + 9, back), (x + width - 9, back),
               (x + width, front), (x, front)], fill=INK)
    for index in range(8):
        xa, xb = x + 8 + (width - 16) * index // 8, x + 8 + (width - 16) * (index + 1) // 8
        fa, fb = x + width * index // 8, x + width * (index + 1) // 8
        color = stripe if index % 2 else cloth
        d.polygon([(xa, back + 1), (xb, back + 1), (fb, front - 1),
                   (fb - 2, front + 4), (fa + 3, front + 5), (fa, front)], fill=color)
        d.line(((xa + 2, back + 3), (fa + 5, front - 2)), fill=tone(color, 13))
        d.line(((fa + 3, front + 5), (fb - 2, front + 4)), fill=tone(color, -22))
    plank(d, x + 8, back - 1, width - 16, 4)
