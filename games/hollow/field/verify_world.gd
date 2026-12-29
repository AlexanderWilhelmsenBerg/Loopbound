extends SceneTree
## Exercise the same field scene and the actual Compatibility renderer.
const Town := preload("res://field/bellhollow.gd")
const Controller := preload("res://field/hollow.gd")
const Grove := preload("res://field/woodland.gd")
var field: Controller
var failures := 0

func _initialize() -> void:
    start.call_deferred()

func check(ok: bool,what: String) -> void:
    if not ok:
        failures+=1
        push_error(what)

func sample(at: Vector2,t: float) -> Image:
    field.route.arrive(at,0)
    field.elapsed = t
    field.route.journey.day.minutes = t*4
    field.refresh()
    for frame in 3: await RenderingServer.frame_post_draw
    return root.get_texture().get_image()

func difference(a: Image,b: Image,rect: Rect2i) -> float:
    var delta := 0.
    for y in range(rect.position.y,rect.end.y):
        for x in range(rect.position.x,rect.end.x):
            var d := a.get_pixel(x,y)-b.get_pixel(x,y)
            delta+=absf(d.r)+absf(d.g)+absf(d.b)
    return delta/rect.get_area()

func sky_and_water() -> void:
    var p := Town.world([1082,936])
    var sky := field.lighting.sky
    for t in [2.,182.]:
        var lit := await sample(p,t)
        check(sky.sun.is_equal_approx(-sky.moon) and sky.direction.y>0,"Opposed lights above the lens")
        check((sky.night>.9)==(t>180),"Day and night")
        var center := Vector2(field.land.mirror.x,field.land.mirror.y)
        check(field.land.rivers.stream(center).r>.05,"Reflection hits open water")
        var local := Vector2i((center-field.lighting.bounds.position)*field.camera.zoom)
        field.land.paint.set_shader_parameter("shine",Vector4.ZERO)
        for frame in 3: await RenderingServer.frame_post_draw
        var dark := root.get_texture().get_image()
        check(difference(lit,dark,Rect2i(local-Vector2i(4,4),Vector2i(8,8)))>.19,"Moving disc on the water")
        check(difference(lit,dark,Rect2i(522,35,25,15))<.005,"No glint on dry land")
    var morning := field.lighting.cast.x
    await sample(p,85.)
    check(morning*field.lighting.cast.x<0,"Shadow reverses after midday")
    for t in [120.,300.]:
        await sample(p,t)
        check(field.lighting.sun_strength<.01,"No jump on the horizon")
    field.hud.toggle_journal()
    field.demo = false
    var before: float = field.route.journey.day.minutes
    field._process(3.)
    check(field.route.journey.day.minutes>before,"Journal spends daylight")
    field.demo = true
    field.hud.toggle_journal()

func town() -> void:
    var r := field.route
    r.travel("village_bellhollow")
    field.refresh()
    for p in [[1181,796],[900,705],[903,895],[1215,908]]:
        check(r.can_stand(Town.world(p),false),"Open gate, alley or pier at "+str(p))
    for p in [[1130,795],[125,84],[1376,654],[226,393],[1082,936]]:
        check(not r.can_stand(Town.world(p),false),"Solid pillar, field, stable or river at "+str(p))
    for site in field.RESIDENTS:
        var p := r.journey.spot(site)
        r.arrive(p,0)
        field.refresh()
        check(r.near()==site and r.can_stand(field.person_position(site),false),"Meet "+site)
        check(field.foregrounds.has(site),"Foreground for "+site)
        field.interact()
        check(site in r.discoveries and r.journey.logbook.front().id==site,"Record "+site)
        check(field.hud.speaker==site, "Dialogue belongs to "+site)
    for site in ["kestrel","wren"]+field.RESIDENTS:
        check(field.hud.FACES[site][0]==field.hud.ENSEMBLE, "Ensemble portrait for "+site)
        var rig := load("res://field/residents/"+site+".glb") as PackedScene
        var person := rig.instantiate()
        var bones: Skeleton3D = person.find_children("*","Skeleton3D",true,false)[0]
        var clips: AnimationPlayer = person.find_children("*","AnimationPlayer",true,false)[0]
        check(bones.get_bone_count()==36,"Kestrel skeleton for "+site)
        check(clips.get_animation_list().size()==9,"Only shared motions and one idle for "+site)
        var pieces := person.find_children("*","MeshInstance3D",true,false)
        check(pieces.size()>=4,"Costume and face meshes for "+site)
        for mesh: MeshInstance3D in pieces:
            check(mesh.skin!=null and mesh.skin.get_bind_count()==36,site+" weighted mesh "+mesh.name)
        for action in ["Walk","WalkStart","WalkStopL","WalkStopR","Run","RunStart","RunStopL","RunStopR",site.capitalize()+"_Idle"]:
            check(clips.has_animation(action),site+" has "+action)
        person.free()
    var sheet := field.VILLAGERS.get_image()
    check(sheet.get_size()==Vector2i(384,384),"Six actors, six frames each")
    for y in 6:
        var frame := sheet.get_region(Rect2i(0,y*64,64,64))
        var content := frame.get_used_rect()
        check(content.size.y>=43 and absi(content.end.y-56)<=2,"Sheet heels and scale, row "+str(y))
        for col in range(1,6):
            var next := sheet.get_region(Rect2i(col*64,y*64,64,64))
            check(next.get_data()!=frame.get_data(),"Idle motion, row "+str(y))
            frame = next
    await quay()
    await sky_and_water()

# Render two states of the terrain alone, excluding characters, lighting
# and marker animation. Static railings must stay registered to both banks.
func movement(pos: Array, threshold: float, name: String) -> void:
    var p := Town.world(pos)
    await sample(p,30.)
    var a := field.land.view.get_texture().get_image()
    await sample(p,31.7)
    var b := field.land.view.get_texture().get_image()
    var center := Vector2i((p-field.lighting.bounds.position)*field.land.render_scale)
    var rect := Rect2i(center-Vector2i(19,14),Vector2i(38,28))
    var change := difference(a,b,rect)
    check(change>threshold if threshold>0 else change<.005,name+" variation "+str(change))

func quay() -> void:
    var r := field.route
    for id in ["fisher","ivo"]:
        check(r.can_stand(r.journey.spot(id),false),"On dry boards "+id)
    for p in [[658,858],[686,875],[720,923],[875,845],[903,895],[928,841]]:
        check(r.can_stand(Town.world(p),false),"Connected dock "+str(p))
    for p in [[681,850],[630,926],[834,901],[972,908],[756,937],[1091,922]]:
        check(not r.can_stand(Town.world(p),false),"No walking across moorings "+str(p))
    # Hold the camera, time of day and terrain still. Only refresh the smoke
    # canvas so a painted plume alone cannot satisfy the animation test.
    var a := await sample(Town.world([665,706]),24.)
    field.elapsed+=1.37
    field.queue_redraw()
    for i in 3: await RenderingServer.frame_post_draw
    var b := root.get_texture().get_image()
    check(difference(a,b,Rect2i(306,137,61,52))>.003,"Wind carries smoke from smithy")
    await movement([249,390],.06,"Turning paddles")
    await movement([629,926],.035,"West skiff")
    await movement([834,901],.035,"East skiff")
    await movement([972,908],.03,"Sailboat")
    await movement([214,390],.025,"Millrace")
    await movement([63,110],.015,"Wind on grain")
    await movement([1215,908],0.,"Dry bridge")
    await movement([242,522],0.,"Dry west span")
    await movement([321,395],0.,"Mill wall")

# Use the actual water samples loaded by the field. Check projected shrub
# extents, including wind allowance, rather than just the shadow centre.
func dry(box: Rect2i, step := 2) -> bool:
    var water := field.land.rivers
    for y in range(box.position.y,box.end.y,step):
        for x in range(box.position.x,box.end.x,step):
            var p := Vector2i(x,y)
            if x<0 or y<0 or x>=water.extent.x or y>=water.extent.y: continue
            if water.area==Town.KEY:
                if water.stream(p).r>.0: return false
            elif water.terrain:
                if water.terrain.get_pixelv(p).g>.7: return false
            elif water.currents:
                var pixel := water.currents.get_pixelv(p)
                if pixel.r+pixel.g>.05: return false
    return true

# Normalise the Hollow's named polylines and the other fields' flat lists
# into ground pixels. A path width in roads.json is already a radius.
var hollow_roads: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/roads.json"))

func clear_of_segment(p: Vector2, half_size: Vector2, a: Vector2, b: Vector2, radius: float) -> bool:
    var delta := p-Geometry2D.get_closest_point_to_segment(p,a,b)
    # Project the whole footprint onto the direction away from the path.
    # Include four pixels for the irregular painted verge.
    return delta.length() >= radius+half_size.dot(delta.normalized().abs())+4.

func off_road(area: String, p: Vector2, half_size: Vector2) -> bool:
    if area==field.route.journey.HOLLOW:
        for road in hollow_roads.values():
            for i in range(1,road.size()-1):
                var a := Vector2(road[i][0],road[i][1])
                var b := Vector2(road[i+1][0],road[i+1][1])
                if not clear_of_segment(p,half_size,a,b,road[0]): return false
        return true
    var map: Dictionary = field.route.journey.areas[area]
    var scale := 1. if map.has("size") else 3.
    for road in map.get("roads",[]):
        var width: float = road[0]*(.66 if scale==1. else scale)
        for i in range(1,road.size()-2,2):
            var start := Vector2(road[i],road[i+1])*scale
            var end := Vector2(road[i+2],road[i+3])*scale
            if not clear_of_segment(p,half_size,start,end,width): return false
    return true

func check_bed(area: String, at: Vector2i, extent: Vector2i) -> void:
    var label := " in "+area+str(at)
    var box := Rect2i(at-extent,extent*2+Vector2i.ONE)
    check(Rect2i(Vector2i.ZERO,Vector2i(field.land.rivers.extent)).encloses(box),"Bed inside map"+label)
    check(off_road(area,Vector2(at),Vector2(extent)),"Mushrooms outside the lane"+label)
    check(dry(box,1),"Mushrooms on land"+label)

func check_specimen(at: Vector2, anchor: Vector2, approach: Vector2, reach: float) -> void:
    var label := " at "+str(at)
    check(at.distance_to(anchor)<=17., "Cap beside moss or fallen birch"+label)
    check(at.distance_to(approach)<reach, "Cap within reach"+label)
    check_bed(field.route.journey.HOLLOW,Vector2i(at),Vector2i(8,4))

func study_sites() -> void:
    var r := field.route
    # The original sprites used the player's standing position at this junction.
    check(not off_road(r.journey.HOLLOW,Vector2(1668,1641),Vector2.ZERO),"Camp junction is a road")
    check(r.can_stand(r.PATCH,false) and r.can_stand(r.journey.sites.birch,false),"Walkable approach to both beds")
    for stem in [Grove.CAMP_GILLS,Grove.CAMP_SPOTS]:
        check_specimen(stem,Grove.CAMP_BED,r.PATCH,r.CAMP_REACH)
    var pins := {}
    for pin in Controller.Props.rows[r.journey.HOLLOW]:
        if pin[0] in ["log","cap","gills"]: pins[pin[0]] = Vector2(pin[1],pin[2])
    check(pins.size()==3,"Both Mycology specimens and their fallen birch")
    if pins.size()==3:
        for key in ["cap","gills"]:
            check_specimen(pins[key],pins.log,r.journey.sites.birch,r.BANK_REACH)

func planting(area: String) -> void:
    var trees := {}
    var caps := {}
    for part in field.stage.scenery.props:
        var kind: String = part[0]
        var p := Vector2i(part[1],part[2])
        if kind.begins_with("hedge-"):
            var box := Rect2i(p-Vector2i(int(part[3]*.5),part[4]),Vector2i(part[3],part[4]))
            check(dry(box.grow(2)),"Entire hedge on dry land in "+area+str(p))
        if kind.begins_with("crown") or kind.begins_with("tree-"):
            trees[p] = true
            check(dry(Rect2i(p-Vector2i(16,6),Vector2i(33,13))),"Trunk on land in "+area+str(p))
        if kind in ["chanterelle","flycap","study-moss"]:
            check(not caps.has(p),"Distinct mushroom beds in "+area+str(p))
            caps[p] = kind
            check_bed(area,p,Vector2i(23,9))
    var rows: Array = Grove.VERGES.get(area,[])
    check(caps.size()==rows.size(),"All mushroom beds have a parent in "+area)
    for row in rows:
        var root_pos := Vector2i(row[0],row[1])
        var at := root_pos+Vector2i(row[2],row[3])
        check(trees.has(root_pos) and caps.has(at) and root_pos.distance_to(at)<=33.,"Tree-linked mushrooms in "+area+str(at))
    if area=="forest_path":
        var r := field.route
        for id in Grove.FOREST_BEDS:
            var bed := Grove.forest_bed(id)
            check(caps.get(Vector2i(bed))=="study-moss","Moss beneath "+id)
            var found := false
            for n in 16:
                var foot := bed+Vector2.from_angle(TAU*n/16.)*(r.FOREST_REACH-2.)
                r.arrive(foot,0)
                if r.can_stand(foot,false) and r.near()==id and r.choice(id): found = true
            check(found,"Study from a clear path beside "+id)
    if area=="amulet_hollow":
        study_sites()
        check(caps.get(Vector2i(Grove.CAMP_BED))=="study-moss","One moss bed for the painted pair")
        var r := field.route
        var reaches := {r.PATCH:r.CAMP_REACH,r.journey.sites.birch:r.BANK_REACH}
        for site in reaches:
            var found := false
            for p in caps:
                if Vector2(p).distance_to(site)<reaches[site]: found = true
            check(found,"Visible specimens within study range at "+str(site))

func has_approach(site: String,p: Vector2) -> bool:
    var r := field.route
    if r.can_stand(p,false): return true
    if not r.in_hollow() or site not in r.SITES: return false
    # A solid pack, altar or locked gate has its own interaction radius.
    var reach: float = r.SITES[site][1]
    for radius in range(4,int(reach),4):
        for i in 16:
            if r.can_stand(p+Vector2.from_angle(TAU*i/16.)*radius,false): return true
    return false

# Validate the same live map and actor positions used by the game, including
# areas without a 3D stage. Use the fully discovered state in this pass.
func field_positions(area: String) -> void:
    var r := field.route
    var j := r.journey
    var size := r.SIZE if r.in_hollow() else j.extent
    var bounds := Rect2(Vector2.ZERO,size)
    var label := " in "+area+" at "
    check(bounds.has_point(r.point) and r.can_stand(r.point,false),"Spawn"+label+str(r.point))
    for site in j.areas[area].sites:
        var p: Vector2 = j.sites[site]
        check(bounds.has_point(p) and has_approach(site,p),"Approach to "+site+label+str(p))
    var occupied := {}
    for id in j.areas[area].get("actor_offsets",{}):
        check(id in field.foregrounds,"Unknown actor offset "+id+" in "+area)
    for id in field.foregrounds:
        var at := field.person_position(id)
        if id in j.areas[area].sites:
            check(at.distance_to(j.spot(id))<=36.,"Actor too far from interaction "+id+label+str(at))
        check(bounds.has_point(at) and r.can_stand(at,false),"Footing for "+id+label+str(at))
        for other in occupied:
            var offset := (at-Vector2(occupied[other])).abs()
            check(offset.x>=16 or offset.y>=9,id+" overlaps "+other+label+str(at))
        occupied[id] = at
    for pin in Controller.Props.rows.get(area,[]):
        var at := Vector2i(pin[1],pin[2])
        # Fish sit on the jetty over the river. Shore reeds and glassleaf
        # belong at the waterline. Other quest props need a dry base.
        if pin[0] not in ["fish","rush","glass"]:
            check(dry(Rect2i(at-Vector2i(4,2),Vector2i(9,5)),1),pin[0]+" in water"+label+str(at))
    if r.in_hollow():
        for site in r.SITES:
            var point: Vector2 = r.SITES[site][0]
            check(bounds.has_point(point) and has_approach(site,point),"Action "+site+label+str(point))
        for trunk in r.TREES:
            check(off_road(area,trunk,Vector2(12,5)),"Tree in path"+label+str(trunk))
            check(dry(Rect2i(Vector2i(trunk)-Vector2i(14,6),Vector2i(29,13)),1),"Tree in water"+label+str(trunk))
        for id in r.STANCES:
            check(r.can_stand(r.STANCES[id],false),"Blocked action "+id+label+str(r.STANCES[id]))
    for pos in Grove.COPPICE.get(area,[]):
        var trunk := Vector2(pos[0],pos[1])
        check(off_road(area,trunk,Vector2(12,5)),"Coppice in path"+label+str(trunk))
    if j.floor_mask and field.land.rivers.currents:
        var water := field.land.rivers.currents
        for y in range(0,water.get_height(),2):
            for x in range(0,water.get_width(),2):
                var pixel := water.get_pixel(x,y)
                if pixel.r+pixel.g>.05 and r.can_stand(Vector2(x,y),false):
                    check(false,"Walkable open water"+label+str(Vector2(x,y)))
                    return
    print("Placement ",area," | sites ",j.areas[area].sites.size()," | people ",occupied.size(),
        " | scenery ",field.stage.scenery.props.size() if field.stage else 0)

func woods() -> void:
    var r := field.route
    r.discoveries.pack = true
    r.discoveries.thorns = true
    for fact in ["follow_bandits","old_stile","briar","creek","read_creek_trail","oak_path","drop",
            "spring","watch","reed_gap","hoof","chalk_gap"]:
        r.discoveries[fact] = true
    for area in r.journey.areas:
        r.travel(area)
        field.elapsed = 5.
        field.refresh()
        await RenderingServer.frame_post_draw
        check(field.land.grid.subdivide_depth>8 and field.land.grid.subdivide_width>8,"Terrain mesh in "+area)
        field_positions(area)
        if field.stage: planting(area)
        if area not in Grove.VERGES: continue
        check(field.stage!=null and field.cover.visible,"Active depth layer in "+area)
        check(field.birds.visible,"Passing flock in "+area)
        field.elapsed = 15.
        field.refresh()
        check(not field.birds.visible,"Clear sky between flocks in "+area)
        for pos in Grove.COPPICE.get(area,[]):
            var trunk := Vector2(pos[0],pos[1])
            check(not r.can_stand(trunk,false),"New tree off the path in "+area+" at "+str(trunk))

func start() -> void:
    if DisplayServer.get_name()=="headless":
        push_error("Run with a display driver")
        quit(1)
        return
    field = preload("res://field/hollow.tscn").instantiate()
    field.demo = true
    root.add_child(field)
    field.hud.hide()
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    await town()
    await woods()
    print("Village, sky and woodland failures: ",failures)
    quit(1 if failures else 0)
