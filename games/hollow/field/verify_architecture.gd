extends SceneTree
## Run with the Compatibility renderer. Check the actual transparent model
## pass, including a walk across both ends of a house and two map changes.
const Field := preload("res://field/hollow.tscn")
const FieldController := preload("res://field/hollow.gd")
var errors := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, message: String) -> void:
    if ok: return
    errors += 1
    push_error(message)

# Compare a normal render against the bare model. The old woodland covered
# an entire outbuilding even though its collider and route both existed.
func check_sightlines(field: FieldController) -> void:
    var town := field.village
    town.scenery.root.hide()
    for house in town.houses.get_children(): house.hide()
    for house: MeshInstance3D in town.houses.get_children():
        house.show()
        field.route.arrive(Vector2(house.position.x,house.position.z+37),0)
        field.refresh()
        var samples := []
        for bare in [false,true]:
            town.paint.set_shader_parameter("study",bare)
            for frame in 2: await RenderingServer.frame_post_draw
            var image := town.view.get_texture().get_image()
            var count := 0
            for y in range(0,image.get_height(),4):
                for x in range(0,image.get_width(),4):
                    if image.get_pixel(x,y).a>.5: count+=1
            samples.append(count)
        check(samples[1]>100 and samples[0]>=.70*samples[1],"Clear view from the lane at "+house.name)
        house.hide()
    town.paint.set_shader_parameter("study",false)
    town.scenery.root.show()
    for house in town.houses.get_children(): house.show()

func run() -> void:
    if DisplayServer.get_name()=="headless":
        push_error("This check requires a display driver.")
        quit(1)
        return
    var field: FieldController = Field.instantiate()
    root.add_child(field)
    field.demo = true
    var r := field.route
    r.travel("village_bellhollow")
    r.arrive(Vector2(534,1779),2)
    field.refresh()
    var town := field.village
    check(field.slope!=null and field.land.inclined,"Street view follows the hillside")
    for point in [Vector2(301,3100),Vector2(602,2950),Vector2(1160,2050),Vector2(907,1117),Vector2(732,640),Vector2(565,490)]:
        r.arrive(point,0)
        field.refresh()
        var frame := field.lighting.bounds
        var ground := field.land.lens
        check(ground.transform.is_equal_approx(town.lens.transform) and is_equal_approx(ground.fov,town.lens.fov),
            "Ground and architecture use one camera at "+str(point))
        var heel := Vector3(point.x,r.journey.elevation_at(point),point.y)
        var projected := frame.position+ground.unproject_position(heel)
        check(field.avatar.position.distance_to(projected)<.72 and field.cover.position==field.avatar.position-Vector2(0,26),
            "Hero and occlusion patch stay on the same tread")
        var lift := ground.unproject_position(heel)-ground.unproject_position(heel+Vector3.UP*50.)
        check(lift.y>29.,"Fifty units of elevation visibly lift the road")
    # Preview mode has no open Vale roads to relax the edge clamp.
    for edge in [Vector2(131,2226),Vector2(1110,111),Vector2(3247,1400),Vector2(1298,3395),Vector2(1298,3550),Vector2(1780,3500)]:
        check(r.can_stand(edge,false),"Reachable edge at "+str(edge))
        r.arrive(edge,0)
        field.refresh()
        var viewport := field.lighting.bounds
        check(viewport.encloses(Rect2(field.avatar.position-Vector2(16,56),Vector2(32,60))),
            "Head and boots remain visible at "+str(edge))
    r.arrive(Vector2(534,1779),2)
    field.refresh()
    check(town.flues.size()>40,"Perspective chimney anchors")
    check(town.brook.contact.distance_to(Vector2(345,2315))<1.,"Wheel reaches the millstream")
    var hub := town.brook.wheel
    check(absf(hub.global_position.y-20.*hub.global_basis.y.length())<1.,"Paddles dip into the brook")
    town.follow(Vector2(380,2320),Vector2(640,360),1.)
    check(absf(town.brook.wheel.rotation.x+.94)<.01,"Blades travel downstream")
    town.follow(Vector2(350,3200),Vector2(640,360),1.)
    check(town.brook.wakes.size()==2,"Two skiffs riding the tide")
    field.refresh()
    var models := {}
    for house: MeshInstance3D in town.houses.get_children():
        models[house.mesh] = true
        var base := house.position
        var box := house.get_aabb()
        check(box.size.y>45 and box.size.z>40 and box.position.z < -32,"Depth on "+house.name)
        check(not r.can_stand(Vector2(base.x,base.z-14),false),"Solid sill at "+house.name)
    check(models.size()==16 and town.footprints.size()==62,"All models and instances present")
    for p in [Vector2(1469,1884),Vector2(2123,2092)]:
        check(not r.can_stand(p,false),"Bench footprint "+str(p))
    var cottage := town.houses.get_node("west-cottage_712") as MeshInstance3D
    for x in [534,712,890]:
        for tick in 110:
            if r.point.x>=x: break
            r.tick(1./30.,Vector2.RIGHT,true)
        check(absf(r.point.x-x)<3.0,"Continuous lane to "+str(x))
        field.refresh()
        for frame in 3: await RenderingServer.frame_post_draw
        var sill := town.lens.unproject_position(cottage.global_position)
        var rear := town.lens.unproject_position(cottage.to_global(Vector3(0,0,-58)))
        check((town.bounds.position+sill).distance_to(field.anchor(Vector2(712,1724)))<.2,"Sill stays anchored")
        var offset := rear.x-sill.x
        var side := signi(x-712)
        # A 58 px return wall recedes by about 51 px at the new angle.
        check(absf(offset)<1 if side==0 else side*offset>10,"Left, front and right in turn")
        var image := town.view.get_texture().get_image()
        check(image.get_pixelv(Vector2i(sill)-Vector2i(0,20)).a>.9,"Facade visible in the building pass")
        check(image.get_pixelv(Vector2i(sill)+Vector2i(0,19)).a<.1,"Street stays transparent")
    r.arrive(Vector2(1770,2362),0)
    field.refresh()
    check(not town.behind(r.point) and not town.behind(field.person_position("poll")),"Unobstructed forge conversation")
    var fire := field.anchor(Vector2(1770,2305))+Vector2(-4,-34)
    check(town.hearth.distance_to(fire)<3,"Forge lamp follows the firebox")
    r.arrive(Vector2(1768,2225),0)
    field.refresh()
    check(town.behind(r.point) and field.cover.material.get_shader_parameter("behind_roof"),"Roof covers Kestrel from the rear")
    await check_sightlines(field)
    var guide := r.journey.guide
    for yard in [Vector2(795,2842),Vector2(1941,2800)]:
        var entry := guide.nearest(Vector2(1188,2701))
        check(r.can_stand(yard,false) and not guide.grid.get_id_path(entry,guide.nearest(yard)).is_empty(),"Reach yard at "+str(yard))
    var window: WeakRef = weakref(town.view)
    r.travel("orchard_row")
    field.refresh()
    await process_frame
    await process_frame
    check(field.village==null and window.get_ref()==null,"No town viewport on the orchard road")
    check(not r.can_stand(Vector2(770,1416),false),"Orchard bench remains solid")
    r.travel("bandit_camp")
    field.refresh()
    check(not r.can_stand(Vector2(1073,821),false),"Cookfire bench remains solid")
    r.travel("village_bellhollow")
    field.refresh()
    check(field.village!=null and field.village.houses.get_child_count()==62,"Re-enter Bellhollow")
    field.overview = true
    field.refresh()
    check(field.slope==null and not field.land.inclined and field.anchor(r.point)==r.point,"Map plates use plan coordinates")
    print("Bellhollow perspective checks, failures: ",errors)
    quit(1 if errors else 0)
