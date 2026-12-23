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
        var local := Vector2i(center-field.lighting.bounds.position)
        field.land.paint.set_shader_parameter("shine",Vector4.ZERO)
        for frame in 3: await RenderingServer.frame_post_draw
        var dark := root.get_texture().get_image()
        check(difference(lit,dark,Rect2i(local-Vector2i(8,8),Vector2i(16,16)))>.23,"Moving disc on the water")
        check(difference(lit,dark,Rect2i(320,199,28,22))<.005,"No glint on pier")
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
        var p: Vector2 = r.journey.sites[site]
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
                check(actual.distance_to(heel)<.1 and not r.can_stand(actual,false),
                    "Rendered post stays on solid tread at "+str(heel))
    check(rails==12,"Two handrails on each of six stair flights")
    var plants := await sample(Vector2(975,745),2.)
    var kit := field.village.scenery.meshes
    for name in ["wooden-bench","sign","wheat","grey","bay","gate","outcrop","booth-0","booth-1","booth-2"]:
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
    await sky_and_water()

func woods() -> void:
    var r := field.route
    r.discoveries.pack = true
    r.discoveries.thorns = true
    for area in r.journey.areas:
        r.travel(area)
        field.elapsed = 5.
        field.refresh()
        await RenderingServer.frame_post_draw
        check(field.land.grid.subdivide_depth>8 and field.land.grid.subdivide_width>8,"Terrain mesh in "+area)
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
