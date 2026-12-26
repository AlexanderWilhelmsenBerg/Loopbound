extends SceneTree
## Standalone art review. Begin at the tavern with the pursuit journal
## reconstructed up to the first visit. The game entry and saves are untouched.
const Field := preload("res://field/hollow.gd")

func _initialize() -> void:
    start.call_deferred()

func start() -> void:
    var field: Field = preload("res://field/hollow.tscn").instantiate()
    root.add_child(field)
    var route := field.route
    var journey := route.journey
    for quest in ["orchard","rescue"]:
        for step in journey.quests[quest].steps:
            if step.id=="quiet_steps": break
            var area: String = journey.regions[step.site]
            if journey.area!=area: route.travel(area)
            journey.complete(step)
            if step.has("to"): route.travel(step.to)
    assert(journey.area=="village_bellhollow" and journey.target().site=="serah")
    route.arrive(Vector2(2050,2031),0)
    field.refresh()
    var args := OS.get_cmdline_user_args()
    if not args.is_empty() and args[0].is_absolute_path():
        await record(field,args[0])

func record(field: Field, folder: String) -> void:
    if DirAccess.make_dir_recursive_absolute(folder)!=OK or not DirAccess.get_files_at(folder).is_empty():
        push_error("Supply an empty directory for the recording.")
        quit(1)
        return
    field.demo = true
    field.elapsed = 2.1
    field.refresh()
    for i in 4: await RenderingServer.frame_post_draw
    var shot := root.get_texture().get_image()
    shot.save_png(folder.path_join("tavern.png"))
    field.route.arrive(Vector2(1770,2362),0)
    field.refresh()
    for i in 3: await RenderingServer.frame_post_draw
    root.get_texture().get_image().save_png(folder.path_join("bellhollow.png"))
    await elevations(field.village.houses,folder)
    field.hud.hide()
    var frame := 0
    for lane: Vector3i in [Vector3i(529,1779,916),Vector3i(1520,2379,2005),Vector3i(1660,2209,2130)]:
        field.route.arrive(Vector2(lane.x,lane.y),2)
        field.elapsed = 1.8
        for tick in 270:
            var moving := field.route.point.x<lane.z
            field.route.tick(1./30.,Vector2.RIGHT if moving else Vector2.ZERO,true)
            if field.route.blocked:
                push_error("Blocked at "+str(field.route.point))
                quit(1)
                return
            field.elapsed += 1./30.
            field.refresh()
            await RenderingServer.frame_post_draw
            var image := root.get_texture().get_image()
            if image.save_png(folder.path_join("step%04d.png"%frame))!=OK:
                quit(1)
                return
            frame+=1
            if not moving and field.route.motion.clip==field.Motion.IDLE: break
    print("Captured ",frame," frames at 30 fps")
    quit()

# Render the actual meshes without perspective or UI for a joinery review.
func elevations(kit: Node3D, folder: String) -> void:
    var view := SubViewport.new()
    view.own_world_3d = true
    view.transparent_bg = true
    view.size = Vector2i(368,240)
    view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    root.add_child(view)
    var camera := Camera3D.new()
    view.add_child(camera)
    var ink := ShaderMaterial.new()
    ink.shader = preload("res://field/joinery.gdshader")
    ink.set_shader_parameter("study",true)
    ink.set_shader_parameter("atlas",kit.get_child(0).mesh.surface_get_material(0).albedo_texture)
    var sheet := Image.create(3*view.size.x,4*view.size.y,false,Image.FORMAT_RGBA8)
    sheet.fill(Color("19283a"))
    var row := 0
    for id in ["tavern_2070","west-watermill_491","laneway-cottage_1347","bell-loft_1172"]:
        var house := MeshInstance3D.new()
        house.mesh = kit.get_node(id).mesh
        house.material_override = ink
        view.add_child(house)
        house.position = -house.get_aabb().get_center()
        camera.set_orthogonal(164,1.,2000.)
        var col := 0
        for angle in [-35.,32.,144.]:
            var a := deg_to_rad(angle)
            camera.position = Vector3(400*sin(a),188,400*cos(a))
            camera.look_at(Vector3.ZERO)
            for i in 2: await RenderingServer.frame_post_draw
            var panel := view.get_texture().get_image()
            panel.convert(Image.FORMAT_RGBA8)
            var crop := panel.get_used_rect()
            var origin := Vector2i(col,row)*view.size
            sheet.fill_rect(Rect2i(origin+Vector2i(1,1),view.size-Vector2i(2,2)),Color("243a48"))
            sheet.blend_rect(panel,crop,origin+(view.size-crop.size)/2)
            col += 1
        house.free()
        row += 1
    sheet.save_png(folder.path_join("elevations.png"))
    view.queue_free()
