extends Node2D
## A spell contains two independently drawn planes. Neither changes the
## character texture. Use several instances to layer a ward over a cast.
const TYPES := {
    "ManaControl": ["Spiral"],
    "Glyphs": ["Ward", "Thorn", "Gate", "Star"],
    "Evocation": ["Fireball", "Sparks", "Firebolt", "Flame", "Torrent", "Storm", "Sunspear"],
    "Life": ["Bloom"],
    "Magitek": ["Clockwork"],
    "ManaFusion": ["Confluence"],
    "Transmutation": ["Crystal"]
}
const INK := {
    "ManaControl":"369aff", "Glyphs":"33fc96", "Evocation":"ff661f",
    "Life":"73f857", "Magitek":"ffb33b", "ManaFusion":"bd6aff", "Transmutation":"ff7295"
}
const BOLTS := ["ff5c17", "ffe168", "ff942e", "ff482b", "32bcff", "b386ff", "ffc232"]
const RUNES := [
    [0,-12, 10,-5, 7,5, 0,12, -7,5, -10,-5, 0,-12, 0,5, 5,-2, -5,-2, 0,5],
    [-9,5, 0,-12, 9,5, 0,0, 0,13, -7,6, 0,0, 7,-6, 0,-3, -7,-6],
    [-9,10, -9,-6, 0,-12, 9,-6, 9,10, 3,4, 3,-3, -3,-3, -3,4, -9,10],
    [0,-12, 7,10, -11,-4, 11,-4, -7,10, 0,-12]
]
const CYCLE := 16.0 / 12.0
var school := "ManaControl"
var variant := 0
var hue_degrees := 0.0
var aura_scale := 1.0
var intensity := 1.0
var front := Node2D.new()
var plane: Node2D
var phase := 0.0
var hand := Vector2.ZERO
var release := Vector2.ZERO
# Optional local target for directed field casts. The studio uses free flight.
var target := Vector2.INF
var rise := 0.0
var aim := Vector2.RIGHT
var side := 1
var tint := Color.WHITE
var core := Color.WHITE
var size_factor := 1.0
var step := 0

func _ready() -> void:
    add_child(front)
    draw.connect(paint.bind(false))
    front.draw.connect(paint.bind(true))

func sample(t: float, direction: int, palm: Vector2, origin: Vector2, hover: float) -> void:
    phase = fposmod(t, 1.0)
    step = floori(phase * 32)
    hand = palm
    release = origin
    rise = hover
    aim = Vector2.from_angle((direction - 2) * PI / 4.0) * Vector2(1, 0.58)
    side = -1 if direction >= 5 or direction == 4 else 1
    size_factor = clampf(aura_scale, 0.5, 1.8)
    var base := Color(BOLTS[variant] if school == "Evocation" else INK[school])
    tint = shift(base)
    core = tint.lerp(Color.WHITE, 0.82)
    modulate = Color(1, 1, 1, clampf(intensity, 0, 1))
    queue_redraw()
    front.queue_redraw()

func shift(col: Color) -> Color:
    return Color.from_hsv(fposmod(col.h + hue_degrees / 360.0, 1.0), col.s, col.v)

func paint(near: bool) -> void:
    plane = front if near else self
    if school in ["ManaControl", "Life"]:
        aura(near, school == "Life")
    elif school == "Evocation":
        if near == (aim.y > -0.01):
            cast()
    elif near:
        match school:
            "Glyphs": glyph()
            "Magitek": clockwork()
            "ManaFusion": fuse()
            "Transmutation": crystal()

func dot(p: Vector2, col: Color, width := 1) -> void:
    var offset := floorf(width * 0.5) * Vector2.ONE
    plane.draw_rect(Rect2(p.round() - offset, Vector2.ONE * width), col)

func line(a: Vector2, b: Vector2, col: Color, width := 1) -> void:
    var dist := b.round() - a.round()
    var count := maxi(1, ceili(maxf(absf(dist.x), absf(dist.y))))
    for i in count + 1:
        dot(a.round() + dist * i / count, col, width)

func flare(p: Vector2, r: int, col: Color) -> void:
    for i in range(-r, r+1):
        dot(p + Vector2(i, 0), col)
        dot(p + Vector2(0, i), col)
    if r >= 3:
        dot(p, col, 3)
    dot(p, Color.WHITE)

func ember(p: Vector2, radius: int, col: Color) -> void:
    for i in range(-radius, radius + 1):
        var half := roundi(sqrt(radius * radius + radius * 0.4 - i * i))
        plane.draw_rect(Rect2(p.round() + Vector2(-half, i), Vector2(2 * half + 1, 1)), col)

func wash(p: Vector2, radius: float, col: Color, opacity := 1.0) -> void:
    for i in range(1, 12):
        plane.draw_circle(p.round(), maxf(1, roundf(radius * i / 11.0)), Color(col, (0.085 - 0.006 * i) * opacity))

func orbit(p: Vector2, radii: Vector2, angle: float) -> Vector2:
    return p + Vector2.from_angle(angle) * radii

func ring(center: Vector2, radii: Vector2, col: Color, start := 0.0, arc := TAU) -> void:
    var prev := orbit(center, radii, start)
    var n := ceili(maxf(4, arc * radii.x / 2.0))
    for i in range(1, n+1):
        var pt := orbit(center, radii, start + i * arc / n)
        line(prev, pt, col)
        prev = pt

func aura(near: bool, life: bool) -> void:
    var angle := phase * TAU
    var center := Vector2(0, -26 if life else -18) + Vector2(0, rise)
    var radius := (25.0 + 2.0 * sin(angle)) * size_factor
    if not near:
        wash(center, radius * 1.63, tint)
        ring(Vector2.ZERO, Vector2(radius, radius * 0.23), Color(tint, 0.65))
        for i in 4:
            ring(Vector2.ZERO, Vector2(radius, radius * 0.23) * 1.15, tint, angle + PI * i / 2, 0.7)
    # Spirals exchange planes at their tangent so they wrap around the body.
    for i in (2 if life else 3):
        var alpha := angle + TAU * i / (2 if life else 3)
        var height := (-6.0 + 26.0 * i) if life else (-3.0 + 9.0 * i)
        for j in 40:
            var a := alpha - j * 0.069
            if (sin(a) > 0) != near:
                continue
            var pt := orbit(center, Vector2(radius, radius * 0.24), a)
            pt.y += height + sin(alpha) * 4 + (j - 16) * 0.37
            var c := 1.0 - j / 40.0
            if near and absf(pt.x) < 11 and pt.y < rise - (27 if life else 17):
                c *= 0.1
            dot(pt, Color(tint, c * 0.28), 3)
            line(pt, pt + Vector2(sin(a), -cos(a)*0.3) * 2, Color(tint.lerp(core,c), c))
            if j == 0 and c > 0.5:
                flare(pt, 2, core)
                wash(pt, 7, tint)
    for i in 17:
        if (i % 3 == 0) != near:
            continue
        var t := fposmod(phase + i * 0.38197, 1.0)
        var pos := Vector2(radius * sin(i * 4.37 + t * 2.0), -3.0 - t * (52 + 12 * size_factor))
        var glow := sin(t * PI)
        if life and i % 2 == 0:
            var v := Vector2.from_angle(i + t * TAU) * 2
            line(pos-v, pos+v, Color(tint, glow * 0.62), 2)
            line(pos, pos+v, Color(core, glow))
        elif glow > 0.78:
            flare(pos, 1, tint)
        else:
            dot(pos, Color(core, glow))

func focal() -> Vector2:
    return Vector2(side * (18 + 14 * size_factor), -32 + rise + aim.y * 8)

func glyph() -> void:
    var progress := clampf(phase * 1.36, 0, 1)
    var fade := 1.0 - smoothstep(0.83, 1.0, phase)
    var p := focal()
    var rune: Array = RUNES[variant]
    var segments := (rune.size() - 2) / 2.0
    var start := p + Vector2(rune[0], rune[1]) * size_factor
    var pen := start
    wash(p, 23 * size_factor, tint, fade)
    ring(p, Vector2.ONE * 16 * size_factor, Color(tint, fade), -PI/2, progress * TAU)
    for i in ceili(progress * segments):
        var target := p + Vector2(rune[2*i+2], rune[2*i+3]) * size_factor
        pen = start.lerp(target, minf(1, progress * segments - i))
        line(start, pen, Color(tint, fade * 0.28), 3)
        line(start, pen, Color(core, fade))
        start = pen
    if progress < 1:
        line(hand, pen, Color(tint, 0.65))
        flare(pen, 2, core)
        dot(hand, core, 2)
    elif fade > 0.2:
        for i in 4:
            flare(orbit(p, Vector2.ONE * size_factor * 16, i * PI/2), 2, core)

func cast() -> void:
    const LAUNCH := 7.0 / 16.0
    if phase < LAUNCH:
        var charge := phase / LAUNCH
        wash(hand, 16 * charge * size_factor, tint)
        for i in 7:
            var p := orbit(hand, Vector2.ONE * (1 - charge) * 17, i * TAU / 7 + phase * 7)
            dot(p, Color(tint, charge), 2)
        flare(hand, ceili(charge * 3 * size_factor), core)
        return
    var t := (phase - LAUNCH) / (1 - LAUNCH)
    var u := minf(t / 0.82, 1)
    var fade := 1.0 - smoothstep(0.75, 1, t)
    var normal := aim.orthogonal().normalized() * size_factor
    var flight := aim * 60.0 if target == Vector2.INF else target - release
    var tip := release + flight * u
    var hot := shift(Color("ffca37"))
    var power := size_factor * fade
    wash(tip, 17 * size_factor, tint, fade)
    match TYPES[school][variant]:
        "Fireball":
            # Outer wisps break up the silhouette. The hot centre remains round.
            for i in 22:
                var d := fposmod(i * 0.619 + t * 2.6, 1.0)
                var p := tip - aim * minf(u * 60, 4 + d * 24)
                p += normal * (sin(i * 2.4 + d * 4.5) * (5 + d*4))
                p.y -= 4*d
                ember(p, roundi(power * (1-d) * 3), Color(tint.lerp(hot, 1-d), fade * (1-d)))
            for i in range(16, -1, -1):
                var w := 1 - i / 17.0
                var p := tip - aim * minf(i, u * 60) + normal * sin(i*0.5 + step) * 3 * (1 - w)
                ember(p, roundi((1 + 6*w) * power), Color(tint, fade * 0.73))
                ember(p, roundi(5*w * power), Color(hot, fade))
            ember(tip, roundi(3 * power), Color(core, fade))
            flare(tip - aim*2, ceili(power*3), core)
        "Sparks":
            for i in 15:
                var a := sin(i*2.7) * 0.57
                var v := (aim * cos(a) + normal * sin(a)) * (36 + 30 * fposmod(i * 0.619, 1))
                var p := release + t * v + Vector2.DOWN * 10 * t * t
                if target != Vector2.INF:
                    p = tip + (v-aim*48) * sin(PI*u) * 0.63
                    v = flight.normalized() * 46
                line(p - v * 0.1, p - v * 0.23, Color(tint, fade * 0.62))
                line(p, p - v * 0.1, Color(core, fade))
                if i % 3 == 0 and fade > 0.2:
                    flare(p, 1, core)
        "Flame":
            for i in 53:
                var a := fposmod(i * 0.711 + t * 2.0, 1.0)
                var p := release + (aim * 51 + normal * 18 * sin(37*i)) * u * a
                p.y -= 10 * a * a
                ember(p, roundi(power * (5 - a*4)), Color(tint.lerp(hot, 1.0 - a), fade * 0.85))
                if i % 7 == 0:
                    dot(p, Color(core, fade), 2)
        "Storm":
            for j in 3:
                var prev := release
                for i in range(1, 9):
                    var p := release.lerp(tip, i / 8.0) + normal * (sin(i*35 + step*5 + 42*j)*5 + (j-1)*i)
                    line(prev, p, Color(tint, fade * 0.5), 3)
                    line(prev, p, Color(core, fade))
                    prev = p
        "Torrent":
            for j in 3:
                var prev := release
                for i in range(1, 31):
                    var p := release.lerp(tip, i / 30.0) + normal * sin(i*0.46 + j*TAU/3 - t*17)*4
                    line(prev, p, Color(tint, fade * 0.54), 4)
                    line(prev, p, Color(core, fade))
                    prev = p
        "Firebolt", "Sunspear":
            var lance := variant == 6
            var tail := release if lance else tip - aim * minf(u * 60, 20)
            line(tail, tip, Color(tint, fade * 0.24), ceili(power * (9 if lance else 4)))
            line(tail, tip, Color(core, fade), ceili(power * (3 if lance else 1)))
            for s in [-1, 1]:
                line(tip, tip - aim * 9 + normal * 4 * s, Color(tint, fade))
                if lance:
                    line(release, release + normal * 14 * s, Color(core, fade))
    if u > 0.88 and fade > 0.1:
        flare(tip, ceili(7 * power), core)
        ring(tip, Vector2.ONE * (1 - fade) * 15, Color(tint, fade))

func clockwork() -> void:
    var p := focal()
    wash(p, 22 * size_factor, tint)
    line(hand, p, Color(tint, 0.55))
    for i in 8:
        var a := TAU * (phase + i / 8.0)
        var v := Vector2.from_angle(a) * size_factor
        line(p + v*9, p + v*13, tint, 3)
        if i % 2 == 0:
            line(p + v*3, p + v*9, core)
    for r in [3, 9, 10]:
        ring(p, Vector2.ONE * r * size_factor, core)
    flare(p, 2, tint)

func fuse() -> void:
    var p := focal()
    var spread := 15 * size_factor * (0.5 + 0.5*cos(TAU*phase))
    for s in [-1, 1]:
        var color := tint if s == 1 else shift(Color("2edfff"))
        for j in 12:
            var q := orbit(p, Vector2.ONE * spread * s, TAU * phase - j * 0.11)
            dot(q, Color(color, 1-j/12.0), 3)
            if j == 0:
                wash(q, 13, color)
                flare(q, 2, color.lerp(Color.WHITE, 0.6))
    if phase > 0.4 and phase < 0.8:
        var t := (phase - 0.4) / 0.4
        ring(p, Vector2.ONE * t * 22 * size_factor, Color(core, 1-t))
        flare(p, ceili((1-t)*7), core)

func crystal() -> void:
    var p := focal()
    var progress := (1.0 - cos(phase * TAU)) * 0.5
    wash(p, 21 * size_factor, tint)
    for i in 12:
        var d := Vector2.from_angle(i*TAU/12 + phase*TAU) * size_factor
        dot(p + d * (16 - progress * 13), tint.lerp(core, progress), 3)
    var r := size_factor * (1 + 12 * progress)
    for s in [-1, 1]:
        var edge := p + Vector2(s*r*0.57, -r*0.23)
        line(p + Vector2.UP*r, edge, core)
        line(edge, p + Vector2.DOWN*r, core)
        line(edge, p, tint)
    line(p + Vector2.UP*r, p + Vector2.DOWN*r, core)
