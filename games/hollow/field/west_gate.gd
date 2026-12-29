extends RefCounted
## The stage extends through the painted doorway only during the crossing.
## Free walking continues to use the Hollow shoe mask up to the threshold.
const POST := Vector2(450,951)
const STAND := Vector2(432,996)
const SECOND := Vector2(480,996)
const LINTEL := 852
const EXIT := Vector2(450,851)
const BRAZIER := Vector2(359,898)
const CAST_TIME := 16.0 / 12.0
const STAGGER := 0.22
const WALK_TIME := 3.2
const Sense := preload("res://field/awareness.gd")
const Lessons := preload("res://field/practice/lessons.gd")
const STEPS := "gate_steps"
const CYCLE := 10.
const TURN := 2.
const RETURN := 7.8
var steps: Dictionary
var moving := false
var radius := 33.
var magic: bool
var pair: bool

func _init(evocation: bool, together: bool) -> void:
    magic = evocation
    pair = together

static func valid(j: RefCounted, action: String, cast: bool) -> bool:
    if STEPS not in j.facts: return true
    var s = j.facts[STEPS]
    return action=="pass" and not cast and j.area==j.HOLLOW and s is Dictionary \
        and s.get("at") is Vector2 and s.at.is_finite() and constrain(s.at)==s.at \
        and s.get("heading") in range(8) and s.get("quiet") is bool \
        and s.get("distance") is float and is_finite(s.distance) and s.distance>=0.

func prepare(j: RefCounted) -> void:
    if magic: return
    if STEPS not in j.facts:
        j.facts[STEPS]={"at":STAND,"heading":0,"quiet":true,"distance":0.}
    steps=j.facts[STEPS]
    radius=Sense.noise(Lessons.quiet(j.learning.memory),steps.quiet,false,true)

static func constrain(p: Vector2) -> Vector2:
    # The jambs narrow above the landing. Do not pull a sideways step
    # through a wall when it meets the corner.
    var x := clampf(p.x,412,487)
    var front := 940. if x<428 or x>469 else EXIT.y
    return Vector2(x,clampf(p.y,front,STAND.y))

func east(t: float) -> bool:
    var phase := fposmod(t,CYCLE)
    return phase>=TURN and phase<RETURN

func cue(t: float) -> String:
    if not east(t): return "Wait for the bridge to creak"
    if fposmod(t,CYCLE)>RETURN-1.: return "He’s turning back"
    return "Creak!   ·   Move up the left side"

func sight(t: float) -> PackedVector2Array:
    # The outer landing stays out of view even on the return sweep.
    return Sense.fan(guard(t),0. if east(t) else PI,60.,.52)

func sneak(j: RefCounted, t: float, delta: float, input: Vector2) -> String:
    var rank := Lessons.quiet(j.learning.memory)
    radius=Sense.noise(rank,steps.quiet,false,true)
    var from: Vector2 = steps.at
    if input.length()>.22:
        steps.heading=posmod(roundi(input.angle()/(PI/4))+2,8)
        var pace := 37.+rank*.75 if steps.quiet else 56.
        var step := Vector2.UP.rotated(steps.heading*PI/4.)*pace*delta
        var dest := from+step
        if from.y<940.: dest.x=clampf(dest.x,428,469)
        steps.at=constrain(dest)
    moving=from!=steps.at
    steps.distance+=from.distance_to(steps.at)
    var post := guard(t)
    var cone := sight(t)
    for i in (2 if pair else 1):
        var p := heels(i,t)
        if Sense.sees(cone,p): return "Spotted"
        if p.distance_to(post)<13. or (moving and p.distance_to(post)<radius): return "Heard"
    if steps.at.y<=EXIT.y and (not pair or heels(1,t).y<=EXIT.y): return "clear"
    return ""

func cast_start(who: int) -> float:
    return STAGGER * who

func crossing_time(who: int) -> float:
    return (1.65 if magic else 0.84) + 1.09 * who

func duration() -> float:
    return crossing_time(int(pair)) + WALK_TIME + 0.18

func guard_stride(t: float) -> float:
    if magic: return smoothstep(1.04,1.89,t)
    var phase := fposmod(t,CYCLE)
    return smoothstep(TURN,TURN+.85,phase)-smoothstep(RETURN,RETURN+.85,phase)

func guard(t: float) -> Vector2:
    var u := guard_stride(t)
    var end := Vector2(392,960) if magic else Vector2(510,963)
    return POST.lerp(end,u) + Vector2.UP * 2 * absf(sin(u*PI*4))

func heels(who: int, t: float) -> Vector2:
    if not magic:
        if who==0: return steps.at
        # Join the cleared lane behind the leader, then follow under
        # the lintel. Both sets of heels must clear the patrol.
        var lead: Vector2 = steps.at
        var x := lerpf(SECOND.x,444.,smoothstep(0.,32.,STAND.y-lead.y))
        var gap := 24.*smoothstep(EXIT.y,EXIT.y+40.,lead.y)
        return Vector2(x,minf(SECOND.y,lead.y+gap))
    var start := STAND if who==0 else SECOND
    var u := clampf((t-crossing_time(who))/WALK_TIME,0,1)
    # Separate lanes clear the sentry, then taper into single file.
    var lane := 456 if magic else 443
    var x := lerpf(start.x,lane,smoothstep(0,0.43,u))
    return Vector2(lerpf(x,EXIT.x,smoothstep(0.43,1,u)),lerpf(start.y,EXIT.y,u))

func flare(t: float) -> float:
    return smoothstep(1.02,1.23,t) * (1.0-smoothstep(1.6,2.6,t)) if magic else 0.0
