extends Node2D
## Backdrop for the motion study. All dimensions are in design pixels.

const GOLD := Color("ffda86")
const MINT := Color("a3d9cc")
const NAVY := Color("102031")
const NAMES := ["NORTH", "NORTHEAST", "EAST", "SOUTHEAST", "SOUTH", "SOUTHWEST", "WEST", "NORTHWEST"]
# Five-column lettering for the small pixel labels. One byte per column.
const LETTERS := {
    "A": [126, 9, 9, 9, 126], "B": [127, 73, 73, 73, 54], "C": [62, 65, 65, 65, 34],
    "D": [127, 65, 65, 34, 28], "E": [127, 73, 73, 73, 65], "F": [127, 9, 9, 9, 1],
    "G": [62, 65, 73, 73, 58], "H": [127, 8, 8, 8, 127], "I": [65, 65, 127, 65, 65],
    "K": [127, 8, 20, 34, 65], "L": [127, 64, 64, 64, 64], "M": [127, 2, 12, 2, 127],
    "N": [127, 2, 4, 8, 127], "O": [62, 65, 65, 65, 62], "P": [127, 9, 9, 9, 6],
    "R": [127, 9, 25, 41, 70], "S": [38, 73, 73, 73, 50], "T": [1, 1, 127, 1, 1],
    "U": [63, 64, 64, 64, 63], "W": [63, 64, 56, 64, 63], "Y": [7, 8, 112, 8, 7]
}

const SWITCH := Rect2(400, 0, 110, 30)
const COMMANDS := ["Auto", "Walk", "Run", "Idle"]
var phase := "IDLE"
var command := "Auto"

static func control(i: int) -> Rect2:
    return Rect2(210 + i * 47, 0, 47, 30)

var painted := true
var detail := -1
var random := RandomNumberGenerator.new()

static func foot(i: int) -> Vector2i:
    return Vector2i(64 + i % 4 * 128, 144 if i < 4 else 284)

func block(x: int, y: int, w: int, h: int, color: Color) -> void:
    draw_rect(Rect2i(x, y, w, h), color)

func lettering(x: int, y: int, message: String, color: Color, size := 1) -> void:
    for letter in message:
        if letter in LETTERS:
            var columns: Array = LETTERS[letter]
            for column in 5:
                for row in 7:
                    if columns[column] & (1 << row):
                        block(x + column * size, y + row * size, size, size, color)
        x += size * 6

func oval(p: Vector2i, rx: int, ry: int, color: Color) -> void:
    for y in range(-ry, ry + 1):
        var x := roundi(sqrt(1.0 - float(y * y) / (ry * ry)) * rx)
        block(p.x - x, p.y + y, x * 2 + 1, 1, color)

func compass(p: Vector2i, i: int) -> void:
    # Gold arrowhead with a darker tail, perpendicular to the local baseline.
    oval(p, 7, 7, Color("1f4751"))
    oval(p, 6, 6, Color("102c3b"))
    var a := Vector2.UP.rotated(i * PI / 4)
    for offset in range(-4, 6):
        var wide := 0 if offset < 1 else roundi((5 - offset) * 0.55)
        for v in range(-wide, wide + 1):
            var q := p + Vector2i((a * offset + a.orthogonal() * v).round())
            block(q.x, q.y, 1, 1, GOLD if offset >= 0 else MINT)

func ground(p: Vector2i, size: int) -> void:
    var radius := 24 * size
    for band in [[6, "0a1626"], [4, "203039"], [2, "315348"], [0, "39735a"]]:
        oval(p + Vector2i(0, band[0]), radius, 5 * size, Color(band[1]))
    oval(p, radius - size * 2, 4 * size, Color("508560"))
    for _dot in 76:
        var x := random.randi_range(-radius+2, radius-2)
        var y := roundi(random.randf_range(-4.0,4.0) * size * sqrt(1.0 - float(x*x)/(radius*radius)))
        var c := Color("719458") if random.randf() < 0.48 else Color("386d51")
        block(p.x + x, p.y + y, random.randi_range(1, 4), 1, c)
    for side in [-1, 1]:
        for _bed in 3:
            var x: int = p.x + side * random.randi_range(15*size, 22*size)
            var y: int = p.y - random.randi_range(0,3*size)
            for d in range(-5, 5):
                var h := random.randi_range(1,4*size)
                var c := Color("6caa61") if d % 2 else Color("377756")
                block(x+d, y-h, 2, h, c)
                block(x+d+signi(d), y-h-1, 1, 2, Color("9fb951"))
            if _bed == 1:
                block(x, y-5*size, 1, size*4, Color("6eaa62"))
                block(x-1, y-5*size, 3, 2, GOLD)
                block(x, y-5*size-1, 1, 1, Color("ffffc4"))
    oval(p + Vector2i(2, 1), size * 12, 3 * size, Color("234e45"))
    oval(p + Vector2i(1, 1), size * 8, size * 2, Color("172f38"))

func draw_label(x: int, y: int, i: int) -> void:
    var left: int = x - (NAMES[i].length() * 3 + 8)
    compass(Vector2i(left - 1, y+3), i)
    lettering(left + 11, y, NAMES[i], Color("c2e4d6"))

func _draw() -> void:
    random.seed = 904
    for y in range(0,320,4):
        block(0,y,512,4,NAVY.lerp(Color("102e37"),sin(y / 320.0 * PI)))
    for i in 165:
        block(random.randi_range(0,511),random.randi_range(32,318),1,1,Color("285057"))
    block(0,0,512,30,Color("0c1a2b"))
    block(12,30,488,1,Color("37575a"))
    for x in [11, 500]:
        for d in range(-2,3):
            block(x-2+absi(d),30+d,5-absi(d)*2,1,GOLD)
    for i in 16:
        var height := mini(5,mini(i+1,16-i))
        block(14+i,23-i-height,1,height*2,Color("40968a") if i%5 else NAVY)
        block(13+i,23-i,2,1,GOLD)
    lettering(40,9,"KESTREL",Color("985535"),2)
    lettering(40,8,"KESTREL",GOLD,2)
    lettering(133,12,phase,MINT)
    for i in COMMANDS.size():
        var x := int(control(i).position.x)
        var active: bool = command == COMMANDS[i]
        var caption: String = "STOP" if i == 3 else COMMANDS[i].to_upper()
        block(x + 1,6,45,18,GOLD if active else Color("203849"))
        lettering(x + 24 - caption.length() * 3,12,caption,NAVY if active else MINT)
    block(404,6,98,18,Color("223c4b"))
    block(407,9,12,12,GOLD)
    lettering(411,11,"R",NAVY)
    lettering(425,12,"ASEPRITE" if painted else "BLENDER RIG",MINT)
    if detail < 0:
        for i in 8:
            var p := foot(i)
            ground(p,2)
            draw_label(p.x,p.y+20,i)
    else:
        ground(Vector2i(256,262),4)
        draw_label(256,292,detail)
        lettering(14,301,"ESC  GRID",MINT)
