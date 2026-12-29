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

# Verify the projected pass independently from the source painting.
func check_sightlines(field: FieldController) -> void:
    var town := field.village
    for id in ["mill","smithy","bell","inn","gate_south","watch_orchard"]:
        var house := town.houses.get_node(id) as MeshInstance3D
        var anchor := Vector2(house.position.x,house.position.z)
        var width := house.get_aabb().size.x
        var ridge := Vector3.ZERO
        for vertex: Vector3 in house.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
            if vertex.y>ridge.y: ridge=vertex
        var previous := -INF
        for side in [-1,0,1]:
            field.route.arrive(anchor+Vector2(side*width*.50,0),0)
            field.refresh()
            for frame in 3: await RenderingServer.frame_post_draw
            var sill := town.lens.unproject_position(house.global_position)*town.plate.scale
            var peak := town.lens.unproject_position(house.to_global(ridge))*town.plate.scale
            check((town.bounds.position+sill).distance_to(anchor)<.3,"Fixed sill for "+id)
            var sway := sill.x-peak.x
            check(sway>previous+1.,"Perspective responds to moving past "+id)
            previous=sway
            var image := town.view.get_texture().get_image()
            var pixel := Vector2i((sill-Vector2(0,17))/town.plate.scale)
            check(image.get_pixelv(pixel).a>.95,"Facade visible in the perspective pass "+id)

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
    field.refresh()
    var town := field.village
    var survey: Array = town.Town.roofs.houses
    check(town.footprints.size()==survey.size() and survey.size()>=110,"All traced elevations present")
    for data in survey:
        var house := town.houses.get_node(data[0]) as MeshInstance3D
        var box := house.get_aabb()
        check(box.size.y>=48 and box.size.z>40 and box.end.z==0,"Depth on "+house.name)
        if house.name in ["gate_north","gate_south"]: continue
        var wall := town.Town.world([(data[1]+data[3])*.5,(data[5]+data[4])*.5])
        check(not r.can_stand(wall,false),"Solid wall for "+house.name)
    check(town.Town.roofs.chimneys.size()==59 and town.scenery.lamps.size()==20,"Flues and lanterns traced")
    r.arrive(r.journey.spot("poll"),0)
    field.refresh()
    check(not town.behind(r.point),"Unobstructed forge conversation")
    check(town.hearth==town.Town.world([689,759]),"Lamp inside smithy")
    r.arrive(town.Town.world([679,746]),0)
    field.refresh()
    check(town.behind(r.point) and field.cover.material.get_shader_parameter("behind_roof"),"Roof covers actor from the rear")
    await check_sightlines(field)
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
    check(field.village!=null and field.village.houses.get_child_count()==survey.size(),"Re-enter Bellhollow")
    print("Bellhollow perspective checks, failures: ",errors)
    quit(1 if errors else 0)
