extends SceneTree
## Walk both projected trails, including the return from the flooded pit.
const Route := preload("res://field/route.gd")
const Preview := preload("res://field/maps_preview.gd")
const Props := preload("res://field/workshop/objects.gd")
var errors := 0
var r := Route.new()
var j := r.journey

func check(passed: bool, message: String) -> void:
    if not passed:
        push_error(message)
        errors += 1

func use(site: String) -> void:
    check(r.near()==site,"Expected "+site+" at "+str(r.point)+", got "+r.near())
    var note := r.interact()
    for n in 60:
        if r.action.is_empty(): break
        note = r.tick(.1,Vector2.ZERO,false)
    check(not note.is_empty(),"No interaction at "+site)

func walk(path: PackedVector2Array) -> void:
    for to in path:
        if to==r.point: continue
        var from := r.point
        r.move(to-r.point)
        check(to.distance_to(r.point)<1.5,"Blocked on %s to %s at %s" % [from,to,r.point])

func follow(aim: Vector2, stop: Vector2) -> void:
    var start := r.point
    for i in 1050:
        if r.point.distance_to(stop)<46: return
        var needle := r.clearings.bearing(r,aim)-r.point
        var angle := snappedf(needle.angle(),PI/4)
        if not r.move(Vector2.from_angle(angle)*4): break
    check(false,"Compass from %s to %s stalled at %s" % [start,aim,r.point])

func prop(id: String) -> bool:
    for pin in Props.rows[j.HOLLOW]:
        if pin[0]==id: return Props.present(pin,j.facts)
    return false

func survey() -> void:
    for key in Props.rows:
        r.travel(key)
        var size := Route.SIZE if r.in_hollow() else j.extent
        check(j.height_texture.get_size()*4==size,"Height registration "+key)
        for pin in Props.rows[key]:
            check(pin[0] in Props.names and Rect2(Vector2.ZERO,size).has_point(Vector2(pin[1],pin[2])),"Atlas pin "+str(pin))
        if key=="village_bellhollow":
            var source := preload("res://field/places/village_bellhollow-height.png").get_image()
            for y in range(0,source.get_height(),7):
                for x in range(0,source.get_width(),7):
                    if absf(j.heights.get_pixel(x,y).r-source.get_pixel(x,y).r)>.002:
                        check(false,"Bellhollow terraces shifted")
                        return

func approach(key: String) -> PackedVector2Array:
    var file := FileAccess.get_file_as_string("res://field/workshop/approaches.json")
    var way := PackedVector2Array()
    for pair in JSON.parse_string(file)[key]:
        way.append(Vector2(pair[0],pair[1]))
    return way

func trails() -> void:
    Preview.prepare(r)
    j.facts.erase("watch")
    check(r.tracking()==2 and j.target().site=="watch","Show boot print instead of undiscovered wood")
    check("Willow Mere" not in j.instruction(j.current(j.tracked)),"No hidden place in journal")
    for gate in j.areas[j.HOLLOW].trails:
        var place: Dictionary = j.areas[j.HOLLOW].trails[gate]
        check(gate not in j.offers() and place.landmark not in j.offers(),"No premature lead "+gate)
        check(not r.can_stand(j.sites[place.landmark],false),"Closed "+gate)
    check(not prop("bough") and not prop("flake"),"No hidden items in forest")
    r.arrive(j.sites.watch,0)
    use("watch")
    var count := j.logbook.size()
    r.interact()
    check(r.tracking()==3 and j.logbook.size()==count,"Distinct evidence only")
    check(r.verb("thorns")=="Slip beneath the vines" and j.target().site=="reed_gap","Original gate and new clue")
    check(not r.can_stand(j.sites.willow,false),"Rank alone cannot open the trail")
    r.arrive(j.sites.spring,0)
    follow(j.sites.reed_gap,j.sites.reed_gap)
    r.arrive(j.sites.reed_gap,0)
    use("reed_gap")
    check(j.target().site=="willow" and prop("bough"),"Real objective after discovery")
    var north: PackedVector2Array = approach("mere")
    walk(north.slice(0,11))
    walk(PackedVector2Array([j.sites.willow]))
    use("willow")
    check(not prop("bough") and "scroll_manaControl_material" in j.facts,"Wedge collected once")
    j.tracked = "scroll_transmutation"
    check(j.target().site=="hoof" and "chalk_gap" not in j.offers(),"Second branch needs hoofprint")
    walk(north.slice(10))
    use("hoof")
    check(r.tracking()==4 and j.target().site=="chalk_gap" and "waterline" not in j.offers(),"Fourth rank and chalk")
    check(not r.can_stand(Vector2(3030,452),false) and not r.can_stand(Vector2(2700,503),false),"Pond and willow trunk")
    north.reverse()
    walk(north)
    r.arrive(j.sites.chalk_gap,2)
    use("chalk_gap")
    var east: PackedVector2Array = approach("cut")
    walk(east)
    check(prop("flake") and j.target().site=="waterline","Find pale flake")
    use("waterline")
    check(not prop("flake") and "scroll_transmutation_material" in j.facts,"One cut stone")
    for solid in [Vector2(3650,1651),Vector2(3234,1657),Vector2(3351,1530)]:
        check(not r.can_stand(solid,false),"Flooded cut or boulder "+str(solid))
    east.reverse()
    walk(east)
    follow(j.sites.willow,j.sites.willow)
    follow(j.sites.hoof,j.sites.hoof)
    follow(j.sites.waterline,j.sites.waterline)
    follow(j.sites.willow,j.sites.willow)
    follow(j.sites.watch,r.clearings.LOW_ROAD)
    r.arrive(j.sites.chalk_gap,0)
    follow(j.sites.watch,r.clearings.LOW_ROAD)
    r.travel("bandit_camp")
    check(r.revisit(j.HOLLOW) and r.can_stand(j.sites.willow,false) and r.can_stand(j.sites.waterline,false),"Visit preserves trails")
    j.learning = preload("res://field/practice/learning.gd").new()
    r.discoveries = {"pack":true,"watch":true}
    check(r.tracking()==1 and not r.can_stand(j.sites.willow,false),"Early watch cannot replace the spring")
    check(not r.can_stand(j.sites.waterline,false),"Cached mask cannot reveal the cut")

func _initialize() -> void:
    # Wait for the Pandora autoload before exercising journal guidance.
    run.call_deferred()

func run() -> void:
    survey()
    trails()
    print("Map workshop checks: ",errors," failures")
    quit(1 if errors else 0)
