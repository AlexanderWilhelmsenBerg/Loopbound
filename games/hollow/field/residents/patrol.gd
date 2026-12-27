extends RefCounted
## The circuit stays on the inside of the stockade and skirts the captain's
## compound. Distance drives the foot cycle, including at the closing seam.
const SPEED := 40.
const STRIDE := 26.
const DIRECTIONS := 8
const CELLS := 12
var path := PackedVector2Array()
var ends := PackedFloat32Array()
var length := 0.
var start := 0.
var heading := 0
var frame := 0

func _init(points: Array, now: float) -> void:
    start = now
    for p in points: path.append(Vector2(p[0],p[1]))
    path.append(path[0])
    for i in path.size()-1:
        length += path[i].distance_to(path[i+1])
        ends.append(length)

func position(now: float, animate := true) -> Vector2:
    var travelled := maxf(0.,now-start)*SPEED
    var d := fposmod(travelled,length)
    var i := mini(ends.bsearch(d),ends.size()-1)
    var offset := d-(ends[i-1] if i else 0.)
    var direction := path[i].direction_to(path[i+1])
    if animate:
        heading = posmod(roundi(direction.angle()/(PI/4))+2,DIRECTIONS)
        frame = floori(travelled*CELLS/STRIDE)%CELLS
    return path[i]+direction*offset
