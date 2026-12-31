extends SceneTree
## Exercise the same field scene and the actual Compatibility renderer.
const Kit := preload("res://field/prop_kit.gd")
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
    var p := Vector2(304,3097)
    var sky := field.lighting.sky
    for t in [2.,182.]:
        var lit := await sample(p,t)
        check(sky.sun.is_equal_approx(-sky.moon) and sky.direction.y>0,"Opposed lights above the lens")
        check((sky.night>.9)==(t>180),"Day and night")
        var center := Vector2(sky.reflection.x,sky.reflection.y)
        check(field.route.journey.ground.get_pixelv(center).g>.9,"Reflection hits open water")
        var local := Vector2i(field.slope.at_height(center,0.)-field.lighting.bounds.position)
        field.land.paint.set_shader_parameter("shine",Vector4.ZERO)
        for frame in 3: await RenderingServer.frame_post_draw
        var dark := root.get_texture().get_image()
        check(difference(lit,dark,Rect2i(local-Vector2i(8,8),Vector2i(16,16)))>.23,"Moving disc on the water")
        var plank := Vector2i(field.anchor(Vector2(330,3100))-field.lighting.bounds.position)
        check(difference(lit,dark,Rect2i(plank-Vector2i(14,11),Vector2i(28,22)))<.005,"No glint on pier")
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
    for v in [Vector2(1188,2886),Vector2(2894,2244),Vector2(2630,2394),Vector2(304,3097)]:
        check(r.can_stand(v,false),"Open gate, alley or pier at "+str(v))
    for v in [Vector2(1080,2886),Vector2(3002,2244),Vector2(970,788),Vector2(1675,3027),Vector2(330,2974)]:
        check(not r.can_stand(v,false),"Solid pillar, field, horse or river at "+str(v))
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
    await sample(Vector2(2100,2049),4.)
    await sample(Vector2(1799,3095),4.)
    await sample(Vector2(602,2950),4.)
    await sample(Vector2(1122,2248),24.)
    var scene := field.village.scenery
    var feet := 0
    var jambs := 0
    for index in scene.props.size():
        var a: Array = scene.props[index]
        if a[0]!=scene.WALL: continue
        var bay := scene.spawn(index)
        var heel := Vector2(a[1],a[2])
        var span := scene.Stockade.span(a)
        check(bay.get_aabb().size.z>=8 and bay.get_aabb().size.y>=65,"Solid pointed logs")
        check(bay.basis.y.y>.7 and not r.can_stand(heel,false),"Upright blocked wall at "+str(heel))
        if span==Vector2.ZERO:
            jambs+=1
        else:
            var toe := bay.transform*Vector3(scene.Stockade.width(a),0,0)
            var end := heel+span
            check(toe.is_equal_approx(Vector3(end.x,r.journey.elevation_at(end),end.y)),"Wall follows both footings")
        feet+=1
        bay.free()
    check(feet==332 and jambs==18,"All nine Bellhollow wall runs")
    var homes := {}
    for part in scene.props:
        if part[0]!="doorstep": continue
        var id: String = part[3]
        var at := Vector2(part[1],part[2])
        var door: Array = r.journey.Streets.schedules[id].home
        check(not homes.has(id) and at.distance_to(Vector2(door[0],door[1]))<100,"Home prop for "+id)
        homes[id] = true
        r.arrive(Vector2(door[0],door[1]),0)
        field.refresh()
        check(scene.meshes.has("doorstep"+id) and scene.meshes["doorstep"+id].get_aabb().size.y>8,
            "A solid household detail at "+id)
        if id=="patient":
            var bag: MeshInstance3D = scene.live[scene.patient_index]
            check(not bag.visible,"Leave temporary lodging unmarked")
            scene.trade(600,{"transport":true})
            check(bag.visible,"Bram brings his bag")
            scene.trade(600,{})
            check(not bag.visible,"Remove bag on reset")
    check(homes.size()==r.journey.Streets.schedules.size(),"Every scheduled home has a visual cue")
    var rails := 0
    var town_view := field.village
    for index in town_view.scenery.props.size():
        var prop: Array = town_view.scenery.props[index]
        if prop[0]!="banister": continue
        rails+=1
        var axis := Kit.stair_axis(prop[3],prop[4])
        var anchor := Vector2(prop[1],prop[2])
        check(is_equal_approx(-axis.y,prop[4]),"Handrail follows the grade at "+str(prop))
        for offset in [-135,135]:
            r.arrive(anchor+Vector2(offset,35),0)
            field.refresh()
            var rail: MeshInstance3D = town_view.scenery.live[index]
            for t in [-.5,0.,.5]:
                var foot := rail.to_global(axis*t)
                var actual := town_view.bounds.position+town_view.lens.unproject_position(foot)
                var heel: Vector2 = anchor+Vector2(7.*prop[5],prop[3])*t
                # Midposts interpolate along the straight timber. Endposts
                # meet the actual grades sampled at both landings.
                var expected := field.anchor(heel) if t!=0. else field.slope.at_height(heel,rail.position.y)
                check(actual.distance_to(expected)<.1 and not r.can_stand(heel,false),
                    "Rendered post stays on solid tread at "+str(heel))
    check(rails==12,"Two handrails on each of six stair flights")
    var plants := await sample(Vector2(975,745),2.)
    var kit := field.village.scenery.meshes
    for trade in ["cloth","fish","flowers","fruit","grain","bread"]:
        var found := false
        for key: String in kit:
            if key.contains("/"+trade+"/") and kit[key].get_aabb().size.z>=3: found=true
        check(found,"Solid market trade "+trade)
    for name in ["wooden-bench","sign","wheat","grey","bay","gate","outcrop"]:
        check(kit.has(name) and kit[name].get_aabb().size.z>=3,"Solid geometry for "+name)
    var has_rail := false
    for mesh_name: String in kit:
        if mesh_name.begins_with("banister") and kit[mesh_name].get_aabb().size.z>55: has_rail = true
    check(has_rail,"Timber rails follow the long stair")
    var stage := field.stage
    var a := stage.view.get_texture().get_image()
    for mat in stage.scenery.materials: mat.set_shader_parameter("clock",3.)
    for frame in 3: await RenderingServer.frame_post_draw
    var b := stage.view.get_texture().get_image()
    check(difference(a,b,Rect2i(253,242,174,98))>.03 and not plants.is_empty(),"Ears of wheat move independently of field light")
    await quay()
    await sky_and_water()

func quay() -> void:
    var r := field.route
    var town_view := field.village
    var ivo := field.person_position("ivo")
    check(ivo.y>3075 and ivo.y<3090 and absf(ivo.x-389)>15.,"Ivo stands by the mooring, clear of the through lane")
    for focus in [Vector2(300,3097),Vector2(490,3168)]:
        await sample(focus,16.)
        var decks := 0
        var piles := 0
        for index in town_view.scenery.live:
            var part: Array = town_view.scenery.props[index]
            var model: MeshInstance3D = town_view.scenery.live[index]
            var anchor := Vector2(part[1],part[2])
            if part[0]=="pier":
                decks+=1
                var box := model.get_aabb()
                check(box.size.y>11. and box.end.y>=0.,"Solid deck and bearers")
                for dir: Vector2 in [Vector2.ONE,Vector2(-1,-1)]:
                    var edge := Vector2(part[3],part[4])*.5*dir
                    var corner := model.to_global(Vector3(edge.x,0.,edge.y))
                    var projected := town_view.bounds.position+town_view.lens.unproject_position(corner)
                    check(projected.distance_to(field.slope.at_height(anchor+edge,4.))<.1,"Pier stays on boot plane")
            elif part[0]=="bollard":
                check(not r.can_stand(anchor,false),"No walking through timber")
                if part[3]<30.: continue
                piles+=1
                var size := model.get_aabb()
                check(size.position.y<=-36 and size.end.y>=21,"A single pile passes through the deck")
        check(decks==3 and piles==10,"Both landings and the complete apron survive camera movement")
    check(not r.can_stand(Vector2(278,3069),false) and r.can_stand(Vector2(278,3098),false),
        "Net spans two bollards with an open passage alongside")
    for p in [Vector2(306,3098),Vector2(367,3233)]:
        check(r.can_stand(p,false) and r.journey.ground.get_pixelv(p).g>.9,"Walk on boards over real water")
    for p in [Vector2(330,3173),Vector2(260,3241),Vector2(377,3281)]:
        check(not r.can_stand(p,false),"Water beside the deck stays impassable")
    for y in [3098,3232]:
        for x in range(341,490,3):
            check(r.can_stand(Vector2(x,y),false),"An open line from jetty to apron at "+str(Vector2(x,y)))

# Use the actual water samples loaded by the field. Check projected shrub
# extents, including wind allowance, rather than just the shadow centre.
func dry(box: Rect2i, step := 2) -> bool:
    var water := field.land.rivers
    for y in range(box.position.y,box.end.y,step):
        for x in range(box.position.x,box.end.x,step):
            var p := Vector2i(x,y)
            if x<0 or y<0 or x>=water.extent.x or y>=water.extent.y: continue
            if water.terrain:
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
    if area in Grove.STUDY:
        var r := field.route
        for id in Grove.STUDY[area]:
            if id in Grove.NEEDS: r.journey.witness(Grove.NEEDS[id],"Trail","")
            var bed := Grove.forest_bed(id,area)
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
        check(field.stage!=null and field.avatar.material.get_shader_parameter("contacts")==field.stage.order_view.get_texture(),"Active depth layer in "+area)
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
