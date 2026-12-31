extends SceneTree
## Walk the actual road and trail centre lines on the controller's boot mask.
const Route := preload("res://field/route.gd")
const Details := preload("res://field/field_details.gd")
var errors := 0

func _initialize() -> void:
    check_world.call_deferred()

func check(ok: bool, message: String) -> void:
    if not ok:
        errors+=1
        push_error(message)

func along(r: Route, label: String, line: Array, scale: float) -> void:
    var where := r.journey.area+" "+label
    check(line.size()>=4 and line.size()%2==0,"Coordinate pairs at "+where)
    for i in range(0,line.size()-2,2):
        var a := Vector2(line[i],line[i+1])*scale
        var b := Vector2(line[i+2],line[i+3])*scale
        var steps := maxi(1,ceili(a.distance_to(b)))
        for n in steps+1:
            var foot := a.lerp(b,n/float(steps))
            if not r.can_stand(foot,false):
                check(false,"%s at %s on %s to %s" % [where,foot/scale,a/scale,b/scale])
                break

func check_world() -> void:
    var r := Route.new()
    var j := r.journey
    var field = preload("res://field/hollow.tscn").instantiate()
    field.demo=true
    root.add_child(field)
    var hollow: Route = field.route
    hollow.travel(j.HOLLOW)
    hollow.journey.learning.memory.merge({"pack":true,"spring":true,"watch":true,"reed_gap":true,"hoof":true,"chalk_gap":true})
    for id in Details.trails:
        var path: Route = hollow if id==j.HOLLOW else r
        if id!=j.HOLLOW: r.travel(id)
        for row in Details.trails[id]:
            if row.has("need") or row.get("focus",false):
                check(not Details.visible(j,row,false),"Hide "+row.kind+" until discovered in "+id)
            if row.has("gate"):
                check(Details.visible(j,row,true)==j.Vale.visible(j,row.gate),"Respect road to "+row.gate)
            if row.has("trail"):
                check(Details.visible(hollow.journey,row,false),"Follow known trail "+row.trail)
                check(not Details.visible(j,row,true),"Focus cannot expose "+row.trail)
            var scale := float(j.Vale.SCALE) if id==j.Vale.ID else (1. if id==j.HOLLOW or j.areas[id].has("size") else 3.)
            along(path,row.kind,row.line,scale)
    field.free()
    for id in j.areas:
        var plan: Dictionary = j.areas[id]
        if not plan.has("walkable") and id!="orchard_row": continue
        r.travel(id)
        if id=="orchard_row":
            for step in ["follow_bandits","old_stile","briar","creek","read_creek_trail","oak_path","drop"]: j.facts[step]=true
        for road in plan.roads:
            along(r,"road",road.slice(1),1. if id=="orchard_row" else 3.)
        if id in ["witch_clearing","wizard_tower_outer"]:
            var key: String = plan.hidden_paths.keys()[0]
            var trail: Dictionary = plan.hidden_paths[key]
            var inside := Vector2(123,57) if id=="witch_clearing" else Vector2(270,181)
            inside*=3.
            check(not r.can_stand(inside,false),"New ground starts hidden at "+key)
            check(key not in j.offers(),"Untrained at "+key)
            j.learning.memory.merge({"pack":true,"spring":true,"watch":true})
            r.arrive(j.sites[key],0)
            var now := j.day.minutes
            check(key not in j.offers(true) and r.near()==key,"Read the approach to "+key+" found "+r.near())
            check(r.interact()!="" and j.day.minutes==now+plan.observations[key].minutes,"Spend once at "+key)
            check(r.can_stand(inside,false),"Stand on "+key)
            along(r,key,trail.line,3.)
            for mouth in trail.mouths: check(mouth not in j.offers(),"Learned the whole route from "+key)
            check("open_gate" not in j.facts and "life_done" not in j.facts,"A new path cannot solve a quest")
            j.learning.memory.clear()
    print("Field route failures: ",errors)
    quit(1 if errors else 0)
