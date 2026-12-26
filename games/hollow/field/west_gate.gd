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
var magic: bool
var pair: bool

func _init(evocation: bool, together: bool) -> void:
    magic = evocation
    pair = together

func cast_start(who: int) -> float:
    return STAGGER * who

func crossing_time(who: int) -> float:
    return (1.65 if magic else 0.84) + 1.09 * who

func duration() -> float:
    return crossing_time(int(pair)) + WALK_TIME + 0.18

func guard_stride(t: float) -> float:
    var start := 1.04 if magic else 0.23
    return smoothstep(start,start+0.85,t)

func guard(t: float) -> Vector2:
    var u := guard_stride(t)
    var end := Vector2(392,960) if magic else Vector2(510,963)
    return POST.lerp(end,u) + Vector2.UP * 2 * absf(sin(u*PI*4))

func heels(who: int, t: float) -> Vector2:
    var start := STAND if who==0 else SECOND
    var u := clampf((t-crossing_time(who))/WALK_TIME,0,1)
    # Separate lanes clear the sentry, then taper into single file.
    var lane := 456 if magic else 443
    var x := lerpf(start.x,lane,smoothstep(0,0.43,u))
    return Vector2(lerpf(x,EXIT.x,smoothstep(0.43,1,u)),lerpf(start.y,EXIT.y,u))

func flare(t: float) -> float:
    return smoothstep(1.02,1.23,t) * (1.0-smoothstep(1.6,2.6,t)) if magic else 0.0
