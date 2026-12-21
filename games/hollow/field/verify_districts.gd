extends SceneTree
## Traverse using the same quantised input and pointer as a player.
const Route := preload("res://field/route.gd")
const Field := preload("res://field/hollow.tscn")
const Motion := preload("res://motion.gd")
var r := Route.new()
var errors := 0
var passages := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, label: String) -> void:
    if not ok:
        errors+=1
        push_error(label)

func walk(site: String) -> void:
    var j := r.journey
    var to: Vector2 = j.sites[site]
    for tick in 2000:
        if r.point.distance_to(to)<=34:
            passages+=1
            return
        var waypoint := j.guide.update(r.point,to)
        r.tick(1./30.,r.point.direction_to(waypoint),true)
        if not r.can_stand(r.point,false):
            check(false,"Left walkable ground en route to "+site)
            return
    check(false,"Blocked en route to %s at %s" % [site,r.point])

func chase() -> void:
    r.travel("orchard_row")
    var j := r.journey
    var field := j.ground
    check(j.extent==Vector2(3840,1872),"Contiguous approach")
    check(not r.can_stand(j.sites.stile,false) and not r.can_stand(j.sites.chain,false),"Fenced until raid")
    check(not j.offers().has("baskets"),"Only Wren knows the crow story")
    for site in ["wren","baskets","hedge","raid","gate","stile","lane","briar_post","ford",
            "reeds","pool","to_oak","chain","to_hollow"]:
        if errors: return
        walk(site)
        check(r.near()==site,"Reach "+site)
        if site=="ford": check(not r.can_stand(j.sites.reeds,false),"Read the ford before crossing")
        if site=="reeds": check(not r.can_stand(j.sites.to_oak,false),"Read the reeds before climbing")
        var here := r.point
        check(not r.interact().is_empty(),"Resolve "+site)
        if site=="baskets":
            check(j.logbook.front().id=="baskets" and not j.offers().has("baskets"),"Remember the baskets once")
        if site=="raid": check(not j.offers().has("baskets"),"No second conversation after the raid")
        if site!="to_hollow":
            check(field==j.ground and r.point==here,"No load or warp at "+site)
    check(r.in_hollow() and j.visited==["orchard_row","amulet_hollow"],"Single boundary into the Hollow")

func districts() -> void:
    var j := r.journey
    r.travel("village_bellhollow")
    check(j.extent.x*j.extent.y==5*1080*720,"Five times Bellhollow area")
    for spot in [Vector2(1770,930),Vector2(1215,927),Vector2(1172,566),Vector2(324,732)]:
        check(not r.can_stand(spot,false),"Forge, well, bell and river are solid at %s"%spot)
    for site in ["market","serah","maren","mill_road","witch_road","orren","sema","bell_road",
            "poll","quarry_road","harvest","tavern"]:
        walk(site)
        if site=="market":
            r.interact()
            check("market" in j.facts and not j.offers().has("market"),"Town directions recorded once")
    r.travel("bandit_camp")
    check(j.extent.x*j.extent.y==5*1080*720,"Five times camp area")
    check(not r.can_stand(Vector2(1200,878),false) and not r.can_stand(Vector2(1632,365),false),"Fire and pavilion are solid")
    check(not j.offers().has("delivery") and not j.visited.has("wizard_tower_outer"),"No tower reveal just for arriving")
    for site in ["lookout_hand","cookfire","tent","cargo","scroll","teamster","slips","manifest","delivery"]:
        walk(site)
        if site in ["lookout_hand","teamster","cargo"]:
            check(not r.interact().is_empty() and site in j.facts,"Hear or inspect "+site)
    check("orders" not in j.facts,"Camp flavour does not reveal the commission")
    # Alternate approaches near pointed verges and the gap beside the tents.
    for leg in [[Vector2(1223,995),"slips"],[Vector2(1577,1400),"tent"],
            [Vector2(1270,557),"cookfire"],[Vector2(812,297),"manifest"]]:
        r.arrive(leg[0],0)
        walk(leg[1])

func cast_and_controls() -> void:
    var scene := Field.instantiate()
    root.add_child(scene)
    scene.set_process(false)
    var sheet: Image = scene.WREN.get_image()
    check(sheet.get_size()==Vector2i(scene.KESTREL.get_size()),"Shared Kestrel cell layout")
    var stills := []
    for heading in 8:
        for frame in Motion.POSES:
            var region := Rect2i(Motion.cell(frame,heading)*64,Vector2i(64,64))
            var cell := sheet.get_region(region)
            var box := cell.get_used_rect()
            check(box.size.y>=39 and box.size.x>12,"Painted frame %d / %d"%[heading,frame])
            if frame==Motion.offset("WalkStart"):
                for other in stills: check(cell.get_data()!=other,"Distinct Wren heading")
                stills.append(cell.get_data())
    scene.interact()
    var first: Vector2 = scene.follower
    Input.action_press("ui_right")
    for tick in 104: scene._process(1./60.)
    Input.action_release("ui_right")
    check(scene.follower.distance_to(first)>10 and scene.wren_heading==2,"Wren follows east")
    var patch: Sprite2D = scene.foregrounds.get("wren")
    check(patch!=null and patch.visible and patch.position==scene.follower.round()-Vector2(0,26),"Cover tracks Wren's heels")
    scene.hud.toggle_journal()
    var paused: Vector2 = scene.follower
    for tick in 30: scene._process(1./30.)
    check(scene.follower==paused,"Journal holds Wren")
    scene.free()

func run() -> void:
    chase()
    districts()
    cast_and_controls()
    print("Guided stops: ",passages,". Wren and district failures: ",errors)
    quit(1 if errors else 0)
