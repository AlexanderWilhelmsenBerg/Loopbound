extends SceneTree
## Requires a display driver. Sample still poses, so a moving actor, flame
## sprite or flowing water cannot satisfy the illumination checks.
const MAP := preload("res://field/hollow.tscn")
var scene
var errors := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, label: String) -> void:
    if not ok:
        errors += 1
        push_error(label)

func sample(t: float) -> Image:
    scene.elapsed = t
    scene.refresh()
    for i in 3:
        await RenderingServer.frame_post_draw
    return root.get_texture().get_image()

func difference(a: Image, b: Image, area: Rect2i) -> float:
    var total := 0.0
    for x in range(area.position.x,area.end.x):
        for y in range(area.position.y,area.end.y):
            var d := a.get_pixel(x,y)-b.get_pixel(x,y)
            total += absf(d.r)+absf(d.g)+absf(d.b)
    return total*255.0/(3*area.get_area())

func run() -> void:
    if DisplayServer.get_name()=="headless":
        push_error("Run this test with the Compatibility renderer and a display driver.")
        quit(1)
        return
    scene = MAP.instantiate()
    scene.start_at_camp = true
    root.add_child(scene)
    scene.set_process(false)
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    var first := await sample(2.1)
    var second := await sample(7.8)
    check(first.get_size()==Vector2i(640,360),"Native camera size")
    for pair in [["dirt",Rect2i(202,38,60,22)],["crown",Rect2i(60,95,80,30)],
            ["Kestrel",Rect2i(313,165,12,34)]]:
        var change := difference(first,second,pair[1])
        print(pair[0]," average channel change ",snappedf(change,.1))
        check(change>2.0, "Expected sunlight on "+pair[0])
    check(difference(first,second,Rect2i(604,23,13,13))<1.5,"HUD excluded from light pass")

    scene.lighting.material_pass.set_shader_parameter("mist",0.)
    var clear := await sample(7.8)
    check(difference(clear,second,Rect2i(28,127,168,96))>1.0,"Hollow mist reaches the treeline")
    check(difference(clear,second,Rect2i(306,154,28,64))<.05,"Keep the hero clear")
    check(difference(clear,second,Rect2i(16,16,163,75))<.05,"Mist stays below the HUD")
    scene.lighting.material_pass.set_shader_parameter("mist",1.)
    var pass_material: ShaderMaterial = scene.lighting.material_pass
    pass_material.set_shader_parameter("focus_strength",0.)
    var sharp := await sample(7.8)
    check(difference(sharp,second,Rect2i(188,0,191,57))>1.,"Edge of field softens")
    check(difference(sharp,second,Rect2i(205,133,220,90))<.05,"Action plane remains sharp")
    check(difference(sharp,second,Rect2i(16,16,163,75))<.05,"Focus stays below HUD")
    pass_material.set_shader_parameter("focus_strength",.9)
    pass_material.set_shader_parameter("shafts",0.)
    var ambient := await sample(7.8)
    check(difference(ambient,second,Rect2i(372,63,233,204))>1.,"Canopy breaks up the light")
    pass_material.set_shader_parameter("shafts",1.)
    var freeze := InputEventKey.new()
    freeze.keycode = KEY_F
    freeze.pressed = true
    scene._unhandled_input(freeze)
    scene._process(.5)
    var frozen := await sample(scene.elapsed)
    check(scene.elapsed==7.8 and frozen.get_data()==second.get_data(),"Still scenery holds the displayed frame")
    scene._unhandled_input(freeze)
    scene._process(.5)
    check(scene.elapsed>7.8, "Unfreeze resumes the same clock")

    scene.route.arrive(Vector2(2444,1360),2)
    scene.route.upper = true
    var high := await sample(2.1)
    var dim := await sample(7.8)
    check(difference(high,dim,Rect2i(150,172,112,40))>3,"Moving sunlight on the high deck")
    # Isolate each local light without changing time, water or actor poses.
    for i in scene.lighting.SOURCES.size():
        var pos: Vector2 = scene.lighting.SOURCES[i]
        scene.route.arrive(pos+Vector2(55,42),0)
        var lit := await sample(2.1)
        var lamps: PackedVector4Array = scene.lighting.lights.duplicate()
        lamps[i].w = 0
        scene.lighting.material_pass.set_shader_parameter("sources",lamps)
        for tick in 3:
            await RenderingServer.frame_post_draw
        var dark := root.get_texture().get_image()
        var delta := difference(lit,dark,Rect2i(281,136,30,34))
        print("Local light ",i," average channel change ",snappedf(delta,.1))
        check(delta>4.0,"Local light reaches surrounding terrain")
    await verify_spray()
    await verify_water()
    print("Lighting failures: ",errors)
    quit(1 if errors else 0)

func mist_center() -> float:
    var density: Image = scene.spray.density.get_texture().get_image()
    var mass := 0.
    var x_sum := 0.
    for y in density.get_height():
        for x in density.get_width():
            var a := density.get_pixel(x,y).a
            x_sum+=a*x
            mass+=a
    check(mass>10.,"Mist density reaches the lighting pass")
    return x_sum/maxf(.01,mass)

func verify_spray() -> void:
    var spray = scene.spray
    check(not spray.visible,"Distant fields sleep")
    scene.route.arrive(Vector2(3104,1118),0)
    var wet_view := await sample(4.)
    check(spray.visible,"Cold Spring activates the cascade")
    var center := mist_center()
    # Hold the camera, time, base water and all light sources still.
    var light: ShaderMaterial = scene.lighting.material_pass
    light.set_shader_parameter("spray_active",false)
    for i in 3: await RenderingServer.frame_post_draw
    var no_haze := root.get_texture().get_image()
    check(difference(wet_view,no_haze,Rect2i(265,0,132,82))>1.,"Light catches airborne mist")
    check(difference(wet_view,no_haze,Rect2i(302,151,34,68))<.05,"Mist keeps the traveller clear")
    var ground: ShaderMaterial = scene.land.paint
    spray.hide()
    ground.set_shader_parameter("stream_box",Vector4(0,0,1,1))
    for i in 3: await RenderingServer.frame_post_draw
    var no_drops := root.get_texture().get_image()
    check(difference(no_haze,no_drops,Rect2i(326,0,60,52))>.6,"Water accelerates over the lip")
    check(difference(no_haze,no_drops,Rect2i(296,52,108,38))>.4,"Impact particles spread across the pool")
    # With both particle groups removed, move just the water clock. A
    # static painting with moving particles must fail this comparison.
    ground.set_shader_parameter("clock",4.15)
    for i in 3: await RenderingServer.frame_post_draw
    var flowing := root.get_texture().get_image()
    var sheet_delta := difference(no_drops,flowing,Rect2i(344,2,26,34))
    var pool_delta := difference(no_drops,flowing,Rect2i(263,88,96,44))
    print("Water only, waterfall ",sheet_delta,", pool ",pool_delta)
    check(sheet_delta>6.,"Water descends even with falling particles disabled")
    check(pool_delta>3.,"The pool moves independently of foam and sunlight")
    check(difference(no_drops,flowing,Rect2i(266,191,117,48))<.05,"Dry shore stays fixed")
    # The corners around the hero's hair show the pool behind the sprite.
    check(difference(no_drops,flowing,Rect2i(316,168,8,32))<.05,"Water stays behind the hero")
    check(difference(no_drops,flowing,Rect2i(398,113,8,5))<.05,"The exposed boulder stays still")
    var restored := await sample(4.)
    check(wet_view.get_data()==restored.get_data(),"Returning at the same instant restores the spray")
    await sample(7.)
    check(mist_center()<center-8.,"Gusts carry the visible plume across the falls")
    scene.overview = true
    await sample(7.)
    check(not spray.visible and not light.get_shader_parameter("spray_active"),"No spray in overview")
    scene.overview = false

func verify_water() -> void:
    var land = scene.land
    scene.route.arrive(Vector2(3104,1118),0)
    await sample(9.)
    scene.interact()
    check(land.next_ring==1,"Filling flasks disturbs the pool")
    var disturbed := await sample(9.81)
    land.paint.set_shader_parameter("rings",PackedVector4Array([Vector4.ZERO,Vector4.ZERO,Vector4.ZERO,Vector4.ZERO]))
    var calm := await sample(9.81)
    check(difference(disturbed,calm,Rect2i(275,125,90,46))>1.,"Visible rings at the waterline")
    check(difference(disturbed,calm,Rect2i(260,199,118,48))<.05,"Ripples stay off dry land")
    # Remove only the aeration channel, then only the velocity. Compare the
    # same instant and camera, so moving highlights cannot pass these checks.
    var flow: Texture2D = land.paint.get_shader_parameter("flow_map")
    var data := flow.get_image()
    for y in range(210,276):
        for x in range(730,830):
            var v := data.get_pixel(x,y)
            data.set_pixel(x,y,Color(v.r,v.g,0.))
    land.paint.set_shader_parameter("flow_map",ImageTexture.create_from_image(data))
    var flat := await sample(9.81)
    check(difference(calm,flat,Rect2i(314,43,91,39))>.35,"Foam at the foot of the falls")
    data.fill(Color(.5,.5,0.))
    land.paint.set_shader_parameter("flow_map",ImageTexture.create_from_image(data))
    var still_pool := await sample(9.81)
    check(difference(flat,still_pool,Rect2i(221,67,155,62))>1.,"Flow moves the pool surface")
    land.paint.set_shader_parameter("flow_map",flow)
    land.paint.set_shader_parameter("rings",land.rings)
    var expired := await sample(11.)
    land.paint.set_shader_parameter("rings",PackedVector4Array([Vector4.ZERO,Vector4.ZERO,Vector4.ZERO,Vector4.ZERO]))
    var clean := await sample(11.)
    check(expired.get_data()==clean.get_data(),"Ripples expire")
    scene.route.travel("orchard_row")
    var j = scene.route.journey
    for step in j.quests.orchard.steps: j.complete(step)
    for step in j.quests.rescue.steps:
        j.complete(step)
        if step.id=="creek": break
    scene.route.arrive(Vector2(2073,1028),2)
    scene.refresh()
    check(land.next_ring==0 and land.rings[0]==Vector4.ZERO,"Travel clears the pool")
    check(not scene.spray.visible and not land.paint.get_shader_parameter("spring_active"),"Travel stops the spring layer")
    scene.hud.stick = Vector2(.55,0)
    for i in 40: scene.advance_field(1./30.)
    check(scene.route.point.x>2095,"The quest opens the path to the ford")
    check(land.next_ring>0,"Boots disturb the ford")
    var hit: Vector4 = land.rings[0]
    check(scene.route.journey.ground.get_pixel(int(hit.x),int(hit.y)).g>.7,"Splash hits water by the stepping stones")
    var count: int = land.next_ring
    land.ford_step(0,scene.route.point,scene.route.journey.ground,12.5)
    land.ford_step(0,Vector2(1510,1028),scene.route.journey.ground,12.6)
    land.ford_step(0,Vector2(1530,1028),scene.route.journey.ground,12.7)
    check(land.next_ring==count,"No rings when standing or walking on dry ground")
