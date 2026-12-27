extends RefCounted
## The current encounter belongs to the trail in journey.facts. Keep the
## bow, spent practice and quarry in this life, and Hunting in memory.
const L := preload("res://field/practice/lessons.gd")
const Art := preload("res://field/practice/glade.gd")
const RANGE := [33,27,21,15]
const STEP := .58
const FLIGHT_SPEED := 30.
const PIXELS_PER_METRE := 18.
const ORIGIN := Vector2(255,282)
const CENTRE := Vector2(320,187)
const AIM_AREA := Rect2(80,80,480,162)
const LOCKED := ["melee","flight"]

static func mark(m: Dictionary) -> int:
    return clampi(int(m.get("hunting",0)),0,12)

static func limit(m: Dictionary) -> int:
    return 12 if "toren_master" in m else 6

static func animal(s: Dictionary) -> Dictionary:
    return L.book.animals[s.animal]

static func taken(j: RefCounted, i: int) -> bool:
    return "hunted_"+L.book.animals[i].id in j.facts

static func valid(j: RefCounted, fight: Dictionary) -> bool:
    var s: Dictionary = j.facts.get(L.HUNT,{})
    if not s.has("phase"): return true # Includes old saves in the clearing.
    if s.phase is not String: return false
    var phase: String = s.phase
    if s.fork!=L.FORKS or phase not in ["melee","stalk","aim","flight","result"]: return false
    if s.get("age") is not float or not is_finite(s.age) or s.age<0.: return false
    if phase=="melee": return fight.get("foe")==animal(s).id
    if phase=="result":
        if s.get("credit") is not int or s.get("reason") not in ["sword","hit","miss","seen"]: return false
        if s.reason in ["sword","seen"]: return true
    if "weak_bow" not in j.facts or s.get("cover") not in range(4): return false
    if phase=="stalk": return s.get("move") is float and s.move>=0. and s.move<=STEP and (s.move==0. or s.cover<3)
    if s.cover==0 or s.get("aim") is not Vector2 or not s.aim.is_finite(): return false
    return phase=="aim" or (s.get("shot") is Vector2 and s.shot.is_finite() and s.get("release") is float and is_finite(s.release))

static func start(r: RefCounted, sword: bool) -> bool:
    var j = r.journey
    var s: Dictionary = j.facts.get(L.HUNT,{})
    if s.get("fork")!=L.FORKS or s.has("phase") or j.day.ending!="" or taken(j,s.animal): return false
    if not sword and "weak_bow" not in j.facts: return false
    s.age = 0.
    if sword:
        s.phase = "melee"
        r.battle(animal(s).id)
    else:
        s.phase = "stalk"
        s.cover = 0
        s.move = 0.
    return true

static func finish(j: RefCounted, reason: String) -> void:
    var s: Dictionary = j.facts[L.HUNT]
    if s.phase=="result" or j.day.ending!="": return
    var beast := animal(s)
    var m: Dictionary = j.learning.memory
    var success := reason in ["hit","sword"]
    s.phase = "result"
    s.age = 0.
    s.reason = reason
    s.credit = 0
    if reason!="sword":
        # One lesson from a mistake per species per loop. A successful
        # stalk can still teach the remainder of the three marks.
        var key: String = "stalk_"+beast.id
        var used: int = j.exchanges.get(key,0)
        s.credit = maxi(0,mini((3 if success else 1)-used,limit(m)-mark(m)))
        j.exchanges[key] = used+s.credit
        m.hunting = mark(m)+s.credit
    if success:
        j.witness("hunted_"+beast.id,"Hazel Glade  ·  "+beast.name,
            L.book.hunting.sword if reason=="sword" else L.book.hunting.shot%RANGE[s.cover])

static func attention(s: Dictionary, m: Dictionary, ago := 0.) -> float:
    # Positive while feeding. The last fraction is a warning to stay put.
    return 2.65+mark(m)*.075-fposmod(s.age-ago,4.8)

static func move(j: RefCounted) -> void:
    var s: Dictionary = j.facts[L.HUNT]
    if s.phase!="stalk" or s.cover>=3 or s.move>0. or not j.day.spend(1.): return
    if attention(s,j.learning.memory)<=0.: finish(j,"seen")
    else: s.move = STEP

static func draw_bow(j: RefCounted) -> void:
    var s: Dictionary = j.facts[L.HUNT]
    if s.phase!="stalk" or s.cover==0 or s.move>0. or "weak_bow" not in j.facts: return
    s.phase = "aim"
    s.aim = CENTRE
    s.age = 0.

static func drift(t: float, m: Dictionary) -> Vector2:
    # Superimposed breathing and hand motion, sampled at the displayed time.
    var amount := lerpf(76.,5.,mark(m)/12.)
    return amount*Vector2(.64*sin(t*2.9)+.36*sin(7.3*t),.44*cos(t*3.7)+.23*sin(t*8.1))

static func dot(s: Dictionary, m: Dictionary) -> Vector2:
    return (s.aim+drift(s.age,m)).round().clamp(Vector2(30,78),Vector2(610,252))

static func loose(j: RefCounted) -> void:
    var s: Dictionary = j.facts[L.HUNT]
    if s.phase!="aim" or "weak_bow" not in j.facts or not j.day.spend(1.): return
    s.shot = dot(s,j.learning.memory)
    s.release = s.age
    s.phase = "flight"
    s.age = 0.

static func flight(s: Dictionary) -> float:
    return RANGE[s.cover]/FLIGHT_SPEED

static func arrow(s: Dictionary, seconds: float) -> Vector2:
    var t := clampf(seconds,0.,flight(s))
    # Forward motion foreshortens as the shaft recedes into the clearing.
    # Gravity continues to act for the full time to the target plane.
    var u := t/flight(s)
    return ORIGIN.lerp(s.shot,u*(2.-u))+Vector2.DOWN*(.5*9.81*t*t*PIXELS_PER_METRE)

static func target(s: Dictionary, time: float) -> Rect2:
    # The exact animated sprite bounds drive the collision test as well.
    var size: Vector2 = Art.texture(s.animal).get_size()*([5,7,6][s.animal]+s.cover-2)
    var breath := roundf(2.*sin(time*3.))
    var p := CENTRE+Vector2(4.*sin(time*1.7),0.)
    return Rect2((p-size*.5-Vector2(0,breath)).round(),size+Vector2(0,breath))

static func strikes(s: Dictionary) -> bool:
    var p := arrow(s,flight(s))
    var rect := target(s,s.release+flight(s))
    if not rect.has_point(p): return false
    var tex := Art.closeup(s.animal,s.release+flight(s))
    var pixel := (p-rect.position)*tex.get_size()/rect.size
    return tex.get_image().get_pixelv(Vector2i(pixel)).a>.5

static func tick(r: RefCounted, dt: float) -> bool:
    var j = r.journey
    var s: Dictionary = j.facts[L.HUNT]
    var before: String = s.phase
    s.age+=dt
    match before:
        "melee": r.exchange(dt)
        "stalk":
            if s.move>0.:
                # Test the actual end of the movement even if a frame stalls.
                var overlap: float = dt-s.move
                var left := attention(s,j.learning.memory,dt)
                if left<=minf(dt,s.move): finish(j,"seen")
                elif overlap>=0.:
                    s.cover+=1
                    s.move=0.
                    return true
                else: s.move-=dt
        "flight":
            if s.age>=flight(s): finish(j,"hit" if strikes(s) else "miss")
    return before!=s.phase
