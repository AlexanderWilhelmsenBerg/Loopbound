extends RefCounted
## Coordinates on the field are the point between Kestrel's heels. On the
## trestle the same plan position has two independently connected floors.

const Motion := preload("res://motion.gd")
const MASK := preload("res://field/surfaces.png")
const SIZE := Vector2(3840, 2304)
const SPAWN := Vector2(1910, 1755)
const TREES := [Vector2(1712,1785), Vector2(2164,1756), Vector2(1455,1467),
    Vector2(1674,1524), Vector2(1752,1169), Vector2(2014,1429), Vector2(2113,1580),
    Vector2(2229,2024), Vector2(2593,1612), Vector2(2822,1463), Vector2(2903,1123),
    Vector2(3045,1342), Vector2(1549,1005), Vector2(1283,1284), Vector2(1394,484)]
const DECK := Rect2(2250, 1338, 462, 44)
const HEIGHT := 68.0
const SITES := {
    "pack": [Vector2(1966,1715), 82.0, "Search the pack"],
    "spring": [Vector2(3104,1118), 52.0, "Fill both flasks"],
    "oak": [Vector2(1930,1262), 54.0, "Listen at the oak"],
    "thorns": [Vector2(1568,794), 52.0, "Inspect the thorns"],
    "watch": [Vector2(1157,1140), 60.0, "Read the boot prints"],
    "sentry": [Vector2(450,951), 62.0, "Observe the sentry"],
    "altar": [Vector2(1144,320), 62.0, "Study the ember"],
    "chest": [Vector2(1523,467), 57.0, "Examine the chest"],
    "return": [Vector2(1482,568), 62.0, "Return through the thorns"],
    "lookout": [Vector2(1728,2084), 52.0, "Look across the gorge"]
}
const FEET := [Vector2.ZERO, Vector2(-9,0), Vector2(9,0), Vector2(0,5), Vector2(0,-5),
    Vector2(-6,-4), Vector2(6,-4), Vector2(-6,4), Vector2(6,4)]

var mask: Image = MASK.get_image()
var motion := Motion.new()
var point := SPAWN
var upper := false
var heading := 3
var heading_vector := Vector2.ZERO
var discoveries := {}
var accumulator := 0.0
var blocked := false

func _init() -> void:
    motion.choose(Motion.IDLE)

func tracking() -> int:
    return int(discoveries.has("pack")) + int(discoveries.has("spring"))

func can_stand(p: Vector2, deck: bool) -> bool:
    if p.x < 10 or p.x >= SIZE.x-10 or p.y < 6 or p.y >= SIZE.y-6:
        return false
    if p.x < 1128 and p.y > 850 and not discoveries.has("pack"):
        return false
    if p.y < 747 and not discoveries.has("thorns"):
        return false
    if deck:
        return DECK.has_point(p)
    for tree in TREES:
        if absf(p.x-tree.x)<30 and absf(p.y-tree.y)<13:
            return false
    for offset in FEET:
        var boot: Vector2 = (p + offset).round()
        if mask.get_pixel(int(boot.x), int(boot.y)).r < 0.5:
            return false
    return true

func next_floor(from: Vector2, deck: bool, to: Vector2) -> bool:
    if not DECK.has_point(to):
        return false
    return deck or from.x < DECK.position.x or from.x >= DECK.end.x

func try_step(delta: Vector2) -> bool:
    if delta.is_zero_approx():
        return false
    var to := point + delta
    var destination := next_floor(point, upper, to)
    if upper and not destination and to.x >= DECK.position.x and to.x < DECK.end.x:
        return false
    if not can_stand(to, destination):
        return false
    upper = destination
    point = to
    return true

func move(delta: Vector2) -> bool:
    var moved := false
    var steps := maxi(1, ceili(delta.length()/1.5))
    var v := delta / steps
    for i in steps:
        if try_step(v) or try_step(Vector2(v.x,0)) or try_step(Vector2(0,v.y)):
            moved = true
    return moved

static func sag(x: float) -> float:
    return roundf(9 * sin(PI * (x - DECK.position.x) / DECK.size.x))

func projected() -> Vector2:
    return point + Vector2.DOWN * sag(point.x) if upper else point

func elevation() -> float:
    if upper:
        return HEIGHT - sag(point.x)
    if point.y < 640:
        return 84 * clampf((480 - point.y)/119,0,1)
    if point.x < 656:
        return 64 * clampf((1112 - point.y)/96,0,1)
    if point.x >= 2250 and point.x <= 2712:
        return 0
    var bank := clampf((point.x - 1990)/235,0,1) if point.x < 2250 else clampf((2950 - point.x)/220,0,1)
    return bank * HEIGHT * clampf(1 - (absf(point.y-1360)-50)/150,0,1)

func stride() -> float:
    var clip := motion.clip
    if clip == "Walk":
        return 26.0/24
    if clip == "Run":
        return 45.0/18
    if clip == Motion.IDLE:
        return 0
    var running := clip.begins_with("Run")
    var f := motion.frame if clip.ends_with("Start") else 11 - motion.frame
    if f < 0:
        return 0
    var power := 4 if running else 2
    return (7.5 if running else 6.5) * (pow((f + 1) / 12.0,power) - pow(f / 12.0,power))

func tick(dt: float, input: Vector2, run: bool) -> void:
    var desired := Motion.IDLE
    if input.length() > 0.22:
        heading = posmod(roundi(input.angle() / (PI/4))+2, 8)
        heading_vector = Vector2.UP.rotated(heading*PI/4)
        desired = "Run" if run else "Walk"
    if motion.request != desired:
        motion.choose(desired)
    accumulator += minf(dt,0.1)
    while accumulator >= 1.0 / Motion.FPS:
        accumulator -= 1.0 / Motion.FPS
        var travel := stride()
        if travel > 0.0001:
            # The charge for an uphill step includes the vertical rise.
            var old_height := elevation()
            var before := point
            var was_upper := upper
            var step := heading_vector * travel
            var moved := move(step)
            var rise := absf(elevation()-old_height)
            if moved and rise > 0.1 and not upper and not was_upper:
                point = before
                upper = was_upper
                moved = move(step * travel / sqrt(travel*travel+rise*rise))
            blocked = not moved
        # A planted stop has stationary recovery frames. Never freeze
        # these when input resumes after running into a solid object.
        if not blocked or desired == Motion.IDLE or motion.clip.contains("Stop"):
            motion.advance()
        elif motion.clip == Motion.IDLE:
            blocked = false

func sprite_pose() -> int:
    return Motion.offset("WalkStart") if blocked else motion.pose()

func near() -> String:
    for id in SITES:
        if point.distance_to(SITES[id][0]) <= SITES[id][1]:
            return id
    return ""

func verb(id: String) -> String:
    if id == "thorns" and tracking() == 2:
        return "Slip beneath the vines"
    if discoveries.has(id):
        return "Examine" if id != "return" else "Return through the thorns"
    return SITES[id][2]

func objective() -> String:
    if not discoveries.has("pack"):
        return "Search the abandoned pack beside the fire."
    if not discoveries.has("spring"):
        return "Follow the small print east to Cold Spring."
    if not discoveries.has("thorns"):
        return "Follow the bent stems northwest of the oak."
    if not discoveries.has("altar"):
        return "Climb the stone stairs beyond the thorns."
    if not discoveries.has("sentry"):
        return "Cross the western rope bridge to find the sentry."
    return "The trail ends at the gate. Explore the Hollow freely."

func arrive(p: Vector2, direction: int) -> void:
    point = p
    heading = direction
    accumulator = 0
    heading_vector = Vector2.ZERO
    upper = false
    motion = Motion.new()
    motion.choose(Motion.IDLE)
    blocked = false

func interact() -> String:
    var id := near()
    if id.is_empty():
        return ""
    if id == "thorns" and tracking() < 2:
        return "The stems are woven tight. Tracking %d / 2. Look for marks at camp and Cold Spring." % tracking()
    if id == "watch" and not discoveries.has("pack"):
        return "Too many tracks. The pack by the campfire might tell me which boots to follow."
    discoveries[id] = true
    match id:
        "pack":
            return "A scrap of Wren’s sleeve. Heavy boots went west. A bare heel turned east toward water."
        "spring":
            return "Both flasks are full. The same crooked toe left a mark in the mud. Bent stems lead northwest."
        "oak":
            return "A slow pulse in the wood. My amulet beats in time with it."
        "watch":
            return "The sentry looks toward the falls each time the bridge creaks."
        "sentry":
            return "The boot prints end here. The sentry guards the road beyond the Hollow."
        "thorns":
            arrive(Vector2(1445,554),6)
            return "A thread catches on the lowest thorn. I lift the vine and find a stone path."
        "return":
            arrive(Vector2(1572,832),4)
            return "Back on the trail. The oak lies to the southeast."
        "altar":
            return "A blue ember winds around my fingers. The torches at the gate flicker in my mind."
        "chest":
            return "A copper wrist guard lies under a wad of dry moss."
        "lookout":
            return "Far below the ridge, two branches of the river wind into the mist."
    return ""
