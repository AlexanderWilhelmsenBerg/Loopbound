extends RefCounted
## The geometry tested against the hero's heels is also the warning on
## the ground. Only the patrol moves. The other posts turn on a schedule.
const Patrol := preload("res://field/residents/patrol.gd")
const Lessons := preload("res://field/practice/lessons.gd")
const CAMP := "bandit_camp"
const STATE := "camp_watch"
const HALF := PI*.19
const TURN := 3.8
const RAYS := 36
const STILL := 13.
var state: Dictionary
var ground: Image
var posts := {}
var patrol: Patrol
var roads: Array
var stages := PackedVector2Array()
var gravel := false
var radius := 0.
var stepping := false
var stride := 0.
var time_left := 0.

static func valid(facts: Dictionary) -> bool:
    if STATE not in facts: return true
    var data = facts[STATE]
    return data is Dictionary and data.get("time") is float and is_finite(data.time) and data.time>=0. \
        and data.get("quiet") is bool and data.get("passed") is Dictionary

func _init(j: RefCounted, point: Vector2) -> void:
    var camp: Dictionary = j.areas[CAMP]
    if STATE not in j.facts: j.facts[STATE]={"quiet":true,"time":0.,"passed":{}}
    state=j.facts[STATE]
    ground=j.ground
    roads=camp.roads
    for site in camp.duel_sites: stages.append(j.location(CAMP,site))
    patrol=Patrol.new(camp.circuit,0.)
    for id in camp.watch:
        var spot: Vector2 = Vector2.ZERO if id=="scout" else j.location(CAMP,camp.workers[id])
        posts[id]={"at":spot,"heading":-1,"rule":camp.watch[id],"cone":PackedVector2Array(),"turn":-1}
    position_posts()
    sound(j,point,false)

func fight_stage(point: Vector2) -> Vector2:
    var best := stages[0]
    for stage in stages:
        if point.distance_squared_to(stage)<point.distance_squared_to(best): best=stage
    return best

# Saves from before the watch could be standing in a cone at time zero.
# Keep the saved position where possible and begin on a safe shift. Only
# use the west entrance if even changing shifts would expose the player.
func legacy_entry(j: RefCounted, point: Vector2, entrance: Vector2) -> Vector2:
    for phase in 9:
        var start := phase*TURN
        state.time=start
        position_posts()
        if check(j,point,0.,false)!="" or advance(j,point,5.)!="": continue
        state.time=start
        position_posts()
        return point
    state.time=0.
    position_posts()
    return entrance

func open_distance(at: Vector2, dir: Vector2, reach: int) -> float:
    # The same mask that prevents walking through tents and the stockade.
    # Sample the whole segment so a blind spot stays behind solid cover.
    var limits := Rect2i(Vector2i.ZERO,ground.get_size())
    for n in range(2,reach,2):
        var cell := Vector2i((at+dir*n).round())
        if not limits.has_point(cell) or ground.get_pixelv(cell).r<.5:
            return maxf(1.,n-1.)
    return reach

func cone(at: Vector2, heading: int, reach: int) -> PackedVector2Array:
    var fan := PackedVector2Array([at])
    for i in RAYS+1:
        var dir := Vector2.UP.rotated(heading*PI/4.+lerpf(-HALF,HALF,float(i)/RAYS))
        fan.append(at+dir*open_distance(at,dir,reach))
    return fan

func position_posts() -> void:
    var i := 0
    for id in posts:
        var post: Dictionary = posts[id]
        var facing: int
        if id=="scout":
            post.at=patrol.position(state.time)
            facing=patrol.heading
        else:
            var turns: Array = post.rule.directions
            var phase: float = state.time+i*1.17
            var step := floori(phase/TURN)
            facing=turns[step%turns.size()]
            post.turn=turns[(step+1)%turns.size()] if fposmod(phase,TURN)>TURN-.75 else -1
        if id=="scout" or post.heading!=facing:
            post.heading=facing
            post.cone=cone(post.at,facing,post.rule.range)
        i+=1

func on_gravel(point: Vector2) -> bool:
    for road in roads:
        for n in range(1,road.size()-2,2):
            var a := Vector2(road[n],road[n+1])
            var b := Vector2(road[n+2],road[n+3])
            if Geometry2D.get_closest_point_to_segment(point,a,b).distance_to(point)<road[0]*.56: return true
    return false

func sound(j: RefCounted, point: Vector2, running: bool) -> void:
    gravel=on_gravel(point)
    var quiet := Lessons.quiet(j.learning.memory)
    radius=116. if running else 77.
    if state.quiet: radius=33.-quiet*1.5
    if gravel: radius+=12.

func sees(post: Dictionary, point: Vector2) -> bool:
    return Geometry2D.is_point_in_polygon(point,post.cone)

func check(j: RefCounted, p: Vector2, travelled: float, running: bool) -> String:
    if travelled>0.:
        sound(j,p,running)
        stride+=travelled
        time_left=.12
    stepping=time_left>0.
    var passed := ""
    for id in posts:
        var post: Dictionary = posts[id]
        var offset: Vector2 = p-post.at
        var distance := offset.length()
        if distance>maxf(post.rule.range,radius)+1.: continue
        if sees(post,p): return "Spotted"
        if distance<STILL or (travelled>0. and distance<radius):
            if distance<=open_distance(post.at,offset.normalized(),ceili(distance)):
                return "Heard" if distance>=STILL else "Caught"
        if travelled>0. and state.quiet and distance<88. and id not in state.passed \
                and distance<=open_distance(post.at,offset.normalized(),ceili(distance)):
            passed=id
    if passed!="" and Lessons.quiet(j.learning.memory)<Lessons.quiet_limit(j.learning.memory):
        state.passed[passed]=true
        Lessons.teach_steps(j.learning.memory,1)
        j.learning.progress("sneaking",Lessons.quiet(j.learning.memory))
    return ""

func advance(j: RefCounted, point: Vector2, dt: float) -> String:
    time_left=maxf(0.,time_left-dt)
    # Do not let a delayed frame jump a patroller across a hiding place.
    var remaining := dt
    while remaining>0.:
        var delta := minf(remaining,.1)
        state.time+=delta
        remaining-=delta
        position_posts()
        var reason := check(j,point,0.,false)
        if reason!="": return reason
    return ""

func draw(c: Node2D, point: Vector2, bounds: Rect2) -> void:
    for post in posts.values():
        var at: Vector2=post.at
        if not bounds.grow(post.rule.range).has_point(at): continue
        var fan: PackedVector2Array = post.cone
        c.draw_colored_polygon(fan,Color("f2602d60"))
        c.draw_polyline(fan,Color("ffe09bea"),1.75)
        c.draw_line(fan[-1],at,Color("ffe09bea"),1.75)
        var dir := Vector2.UP.rotated(post.heading*PI/4.)
        var normal := dir.orthogonal()
        var tip := at+dir*29.
        c.draw_polyline(PackedVector2Array([tip-dir*7.+normal*6.,tip,tip-dir*7.-normal*6.]),Color("fff1bb"),2.)
        if post.turn>=0:
            var next := Vector2.UP.rotated(post.turn*PI/4.)
            var reach := open_distance(at,next,86)
            if reach>12.: c.draw_dashed_line(at,at+next*reach,Color("fff0af"),2.,6.)
    var ink := Color("a5fcdfd0") if state.quiet else Color("ffdb86d0")
    for i in 20:
        c.draw_arc(point,radius,i*TAU/20.,(i+.7)*TAU/20.,4,ink if stepping else Color(ink,.42),1.5)
