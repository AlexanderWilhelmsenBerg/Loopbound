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

func investigate() -> String:
    var note := r.interact() if r.action.is_empty() else ""
    for i in 60:
        if r.action.is_empty(): break
        note = r.tick(.1,Vector2.ZERO,false)
    return note

func chase() -> void:
    r.travel("orchard_row")
    var j := r.journey
    var field := j.ground
    check(j.extent==Vector2(3840,1872),"Contiguous approach")
    check(not r.can_stand(j.sites.stile,false) and not r.can_stand(j.sites.chain,false),"Fenced until raid")
    check(not j.offers().has("baskets"),"Only Wren knows the crow story")
    check(j.tracking_tip(j.sites.stile)=="" and j.tracking()==0,"No lesson before the raid")
    check(j.horseshoes.size()==4,"Both banks have authored pursuit routes")
    for id in j.horseshoes:
        check(j.visible_marks(id).is_empty(),"Undiscovered tracks at "+id)
    for site in ["wren","baskets","hedge","raid","gate","stile","lane","briar_post","ford",
            "reeds","pool","to_oak","chain","to_hollow"]:
        if errors: return
        walk(site)
        check(r.near()==site,"Reach "+site)
        if site=="ford": check(not r.can_stand(j.sites.reeds,false),"Read the ford before crossing")
        if site=="reeds": check(not r.can_stand(j.sites.to_oak,false),"Read the reeds before climbing")
        var here := r.point
        var id: String = j.offers()[site].get("id","")
        if site in ["stile","reeds"]:
            var hint := j.tracking_tip(here)
            check(not hint.is_empty() and j.tracking_tip(here)=="","One hint per search")
            if site=="stile": check("Wren" in hint,"Kestrel follows Wren")
            check(j.visible_marks(id).is_empty(),"Search before spotting horseshoes")
            r.interact()
            r.tick(.1,Vector2.ZERO,false)
            check(r.action==site and j.visible_marks(id).is_empty(),"No marks mid-search")
        check(not investigate().is_empty(),"Resolve "+site)
        if id in j.horseshoes:
            var marks := j.visible_marks(id)
            check(marks.size()>8 and j.tracking()==1 and j.learning.entries(j.facts)==["tracking"],"Read the trail at "+id)
            var span: Array = j.areas[j.area].horseshoes[id]
            var start: Vector2 = j.sites[span[0]]
            var end: Vector2 = j.sites[span[1]]
            if marks.size()>1:
                check(marks.front().origin.distance_to(start)<48 and marks.back().origin.distance_to(end)<56,"Connect "+id)
            for mark in marks:
                var p: Vector2 = mark.origin
                check(j.on_path(p) and field.get_pixelv(Vector2i(p)).g<=.7,"Print on open dry ground at %s"%p)
                check(p.x<2050 or p.x>2335,"No tracks across the stepping stones")
            if site=="stile": check(j.visible_marks("read_creek_trail").is_empty(),"No hint across the creek")
        if site=="baskets":
            check(j.logbook.front().id=="baskets" and not j.offers().has("baskets"),"Remember the baskets once")
        if site=="raid": check(not j.offers().has("baskets"),"No second conversation after the raid")
        if site!="to_hollow":
            check(field==j.ground and r.point==here,"No load or warp at "+site)
    check(j.horseshoes.is_empty(),"Pursuit marks stay on Orchard Road")
    check(j.tracking()==1 and j.learning.hollow_prints(j.facts)==0,"No boot clues from the horseshoe lesson")
    check(r.in_hollow() and j.visited==["orchard_row","amulet_hollow"],"Single boundary into the Hollow")

func districts() -> void:
    var j := r.journey
    r.travel("village_bellhollow")
    check(j.extent==Vector2(3456,3600),"Bellhollow includes dock, farms and lanes")
    for spot in [Vector2(1770,2274),Vector2(1215,2271),Vector2(1172,1910),Vector2(324,2076)]:
        check(not r.can_stand(spot,false),"Forge, well, bell and river are solid at %s"%spot)
    var quay := j.elevation_at(Vector2(535,3100))
    var market := j.elevation_at(j.sites.market)
    check(j.elevation_at(j.sites.witch_road)>quay+8 and j.elevation_at(Vector2(310,2228))>quay+8,
        "West bank and mill bridge stay above the landing")
    check(j.heights.get_size()*4==Vector2i(j.extent),"Every ground texel has a matching elevation sample")
    check(quay>0 and quay<7 and market>quay+50 and j.elevation_at(j.sites.nell)>market+40,
        "Mill Quay is just above water, northwest fields above the square")
    check(j.sites.nell.x<j.sites.market.x and j.sites.nell.y<j.sites.market.y,"Farm is northwest")
    check(j.district(j.sites.nell)=="Northfields" and j.district(j.sites.ivo)=="Mill Quay","Directions match the wards")
    for stair in [Vector3i(732,610,695),Vector3i(907,1045,1117),Vector3i(602,2871,3036),
            Vector3i(1160,2009,2084),Vector3i(2601,2240,2299),Vector3i(2054,540,611)]:
        var last := j.elevation_at(Vector2(stair.x,stair.y))
        for y in range(stair.y,stair.z+1,4):
            var p := Vector2(stair.x,y)
            check(r.can_stand(p,false) and j.elevation_at(p)<=last+1.01,"Passable downhill tread at "+str(p))
            last = j.elevation_at(p)
        check(j.elevation_at(Vector2(stair.x,stair.y))-last>25,"Full drop at "+str(stair))
        for sign_y in [-1,1]:
            var start := Vector2(stair.x,stair.y-6 if sign_y==1 else stair.z+6)
            var end := Vector2(stair.x,stair.z+6 if sign_y==1 else stair.y-6)
            r.arrive(start,4 if sign_y==1 else 0)
            for tick in 2*(stair.z-stair.y)+45:
                if (r.point.y-end.y)*sign_y>=0: break
                r.tick(1./30.,Vector2(0,sign_y),false)
            check((r.point.y-end.y)*sign_y>=0 and absf(r.point.x-end.x)<2,"Use stairs from "+str(start))
    r.travel("village_bellhollow")
    for edge in [Vector2(474,2970),Vector2(703,2999),Vector2(838,650),Vector2(1125,1084)]:
        check(not r.can_stand(edge,false),"Solid ledge at "+str(edge))
    for site in ["market","serah","maren","mill_road","witch_road","orren","sema","bell_road",
            "poll","quarry_road","harvest","tavern","ada","garran","rue","tavi","nell","ivo"]:
        walk(site)
        if site=="market":
            r.interact()
            check("market" in j.facts and not j.offers().has("market"),"Town directions recorded once")
    r.travel("bandit_camp")
    check(j.extent.x*j.extent.y==5*1080*720,"Five times camp area")
    check(not r.can_stand(Vector2(1200,878),false) and not r.can_stand(Vector2(1632,365),false),"Fire and pavilion are solid")
    check(not j.offers().has("delivery") and not j.visited.has("wizard_tower_outer"),"No tower reveal just for arriving")
    for wall in [Vector2(289,836),Vector2(2126,880),Vector2(972,176),Vector2(1436,1486),
            Vector2(1326,422),Vector2(1916,461),Vector2(1470,611),Vector2(1740,611),
            Vector2(368,895),Vector2(1574,1102),Vector2(494,1080)]:
        check(not r.can_stand(wall,false),"Solid camp footprint at %s"%wall)
    for gate in [Vector2(289,1023),Vector2(2126,674),Vector2(1606,611)]:
        check(r.can_stand(gate,false),"Open passage at %s"%gate)
    for x in range(1326,1917):
        if x<1546 or x>1670:
            check(not r.can_stand(Vector2(x,611),false),"No seams in the courtyard at %d"%x)
    for site in ["lookout_hand","cookfire","captain","tent","cargo","scroll","teamster","slips","manifest","delivery"]:
        walk(site)
        if site in ["lookout_hand","teamster","cargo","captain"]:
            check(not investigate().is_empty() and site in j.facts,"Hear or inspect "+site)
    check("captain" not in j.offers() and j.district(j.sites.captain)=="Captain’s Court","Hear the captain once inside the court")
    check("orders" not in j.facts and not j.offers().has("delivery"),"Camp flavour does not reveal the commission")
    # Alternate approaches near pointed verges and the gap beside the tents.
    for leg in [[Vector2(1223,995),"slips"],[Vector2(1577,1400),"tent"],
            [Vector2(1270,557),"cookfire"],[Vector2(812,297),"manifest"]]:
        r.arrive(leg[0],0)
        walk(leg[1])

func check_workers(scene: Node2D, expected: int) -> void:
    check(scene.workers.size()==expected,"Ambient cast on "+scene.active_area)
    for role in scene.workers:
        var sheet: Texture2D = scene.ROADFOLK
        var row: int = scene.CAST.get(role,scene.WALK_ROW)
        if role in scene.WORKERS:
            row = scene.WORKERS[role]
            sheet = scene.PEOPLE_SHEET
        check((role in scene.CAST or role in scene.WORKERS or role=="scout") and row>=0 and (row+1)*64<=sheet.get_height(),"Worker sprite for "+role)
        check(scene.foregrounds.has(role) and role not in scene.route.journey.offers(),"Ambient worker "+role)
        check(scene.route.can_stand(scene.workers[role],false),"Worker stands on ground "+role)

func circuit(scene: Node2D) -> void:
    var watch: RefCounted = scene.patrol
    var start: Vector2 = watch.position(scene.elapsed)
    var previous := start
    var headings := {}
    var frames := {}
    var limit := ceili(watch.length)
    for n in limit+1:
        var p: Vector2 = watch.position(scene.elapsed+n/watch.SPEED)
        # The green channel marks parts of painted props which extend over
        # walkable ground. Steer clear of tent roofs as well as their bases.
        var overlap: bool = scene.route.journey.ground.get_pixelv(Vector2i(p.round())).g>0.
        if overlap or not scene.route.can_stand(p,false) or p.distance_to(previous)>1.01:
            check(false,"Walk the stockade without clipping or warping at "+str(p))
            break
        previous = p
        headings[watch.heading]=true
        frames[watch.frame]=true
    check(previous.distance_to(start)<1.01 and headings.size()==8 and frames.size()==12,"Complete a continuous patrol")
    var sheet: Image = scene.ROADFOLK.get_image()
    for d in 8:
        var unique := {}
        for f in 12:
            var cel := sheet.get_region(Rect2i(f*64,(scene.WALK_ROW+d)*64,64,64))
            check(cel.get_used_rect().size.y>=45,"Visible patrol pose")
            unique[hash(cel.get_data())]=true
        check(unique.size()>=8,"Visible stride in direction "+str(d))
    scene._process(.5)
    check(scene.workers.scout.distance_to(start)>18 and scene.foregrounds.scout.position==scene.workers.scout.round()-Vector2(0,26),"Cover follows the walking scout")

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
    check(scene.hud.speaker=="wren" and scene.hud.timeout>0,"Meeting Wren shows her portrait")
    for site in scene.hud.FACES:
        var info: Array = scene.hud.FACES[site]
        var strip: Texture2D = info[0]
        var columns := 8 if strip==scene.hud.ENSEMBLE else 3
        check(strip.get_width()==columns*strip.get_height() and info[1]>=0 and info[1]<columns,
            "Square portrait for "+site)
        check(site in ["wren","kestrel"] or scene.PEOPLE.has(site) or site in scene.RESIDENTS,
            "Portrait has a matching actor for "+site)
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
    scene.hud.toggle_journal()
    scene.route.travel("witch_clearing")
    scene.refresh()
    check("witch" in scene.CAST and scene.route.can_stand(scene.person_position("witch"),false),"Witch on the cottage step")
    scene.route.travel("village_bellhollow")
    scene.refresh()
    check_workers(scene,11)
    scene.route.travel("bandit_camp")
    scene.route.arrive(scene.route.journey.sites.captain,0)
    scene.refresh()
    check_workers(scene,10)
    circuit(scene)
    scene.interact()
    check(scene.hud.speaker=="captain" and scene.foregrounds.has("captain"),"Court encounter and captain art")
    scene.route.arrive(scene.route.journey.sites.cargo,0)
    scene.interact()
    for i in 70:
        if scene.route.action.is_empty(): break
        scene._process(.05)
    check("cargo" in scene.route.discoveries,"Finish inspecting the crates")
    check(scene.hud.speaker not in scene.hud.FACES,"No portrait carried over on examining crates")
    scene.route.travel("orchard_row")
    scene.refresh()
    check(scene.patrol==null and scene.workers.is_empty() and not scene.foregrounds.has("cook"),"Workers remain at camp")
    scene.free()

func run() -> void:
    chase()
    districts()
    cast_and_controls()
    print("Guided stops: ",passages,". Wren and district failures: ",errors)
    quit(1 if errors else 0)
