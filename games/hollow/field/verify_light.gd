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
    scene.set_process_unhandled_input(false)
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
    verify_cascade()
    verify_flow()
    await verify_fill()
    await verify_shore()
    await verify_spray()
    await verify_spring_sky()
    await verify_water()
    print("Lighting failures: ",errors)
    quit(1 if errors else 0)

func verify_cascade() -> void:
    var spray = scene.spray
    var atlas: Image = spray.falls.texture.get_image()
    var columns: int = spray.falls.hframes
    var count: int = spray.Cascade.IMPACT.size()
    var size := atlas.get_size()/Vector2i(columns,spray.falls.vframes)
    check(columns*spray.falls.vframes==count,"Every animation frame has a pool impulse")
    var regions := [Rect2i(65,11,11,7),Rect2i(42,34,22,6),Rect2i(30,46,20,10),Rect2i(23,66,28,58)]
    var travel := PackedFloat32Array([0.,0.,0.,0.])
    var widths: Array[int] = []
    var airborne := [0,0,0,0]
    var last := atlas.get_region(Rect2i(atlas.get_size()-size,size))
    var seam := PackedFloat32Array()
    for n in count:
        var corner := Vector2i(n%columns,floori(float(n)/columns))*size
        var current := atlas.get_region(Rect2i(corner,size))
        # Measure the connected sheet, excluding detached droplets.
        var left := 34
        var right := 34
        while left>0 and current.get_pixel(left,94).a>.5: left -= 1
        while right<size.x-1 and current.get_pixel(right,94).a>.5: right += 1
        widths.append(right-left-1)
        for y in range(10,126,3):
            for x in range(0,size.x,2):
                if current.get_pixel(x,y).a<.25: continue
                var mask: Color = spray.surface.get_pixelv(Vector2i(spray.Cascade.ORIGIN)+Vector2i(x,y))
                if mask.r+mask.g+mask.b>0.: continue
                if y<33:
                    airborne[0 if x<62 else 1] += 1
                elif y>52:
                    airborne[2 if x<35 else 3] += 1
        for i in regions.size():
            var change := difference(last,current,regions[i])
            if n==0: seam.append(change)
            travel[i] += change
        last = current
    for i in regions.size():
        var mean := travel[i]/count
        print("Cascade region ",i," average step ",mean," wrapping step ",seam[i])
        check(mean>5. and seam[i]>mean*.2 and seam[i]<mean*1.8,"Inlet, shelf, lip and sheet keep moving through wrap")
    print("Connected fall width ",widths.min()," to ",widths.max())
    check(widths.min()>10 and widths.max()-widths.min()>=8,"The free sheet opens and narrows below the lip")
    print("Airborne samples on both sides of each fall ",airborne)
    check(airborne.min()>20,"Water breaks away on both sides of both drops")
    check(spray.Cascade.IMPACT.min()>0 and spray.Cascade.IMPACT.max()>spray.Cascade.IMPACT.min(),"Continuous, varying outflow")

func verify_flow() -> void:
    var spray = scene.spray
    var flow := preload("res://field/water/spring_flow.gd").new(spray.surface,spray.IMPACT-spray.TOP_LEFT)
    # Aim a tracer across the rock corner just east of the falling sheet.
    var edge := Vector2(262.34,180.12)
    var cell := flow.cell_at(edge)
    flow.flux[cell-1].x = -.5
    flow.flux[cell-flow.WIDTH].y = -.2
    var slide := flow.drift(edge)
    check(slide.x<0. and slide.y==0. and flow.wet[flow.cell_at(edge+slide)]!=0,"Foam slides along a solid diagonal corner")
    flow.flux.fill(Vector2.ZERO)
    var dip: Vector2 = scene.land.WATERLINE-spray.TOP_LEFT
    flow.disturb(dip,1.45)
    for n in 16: flow.step(false)
    var front := 0.
    for i in flow.cells:
        var p := flow.ORIGIN+(Vector2(i%flow.WIDTH,floori(float(i)/flow.WIDTH))+Vector2(.5,.5))*flow.STEP
        if p.distance_to(dip)>38.: front = maxf(front,absf(flow.level[i]))
    print("Flask wave at distance ",front)
    check(front>.01,"A local impulse travels out into the pool")
    for n in 240: flow.step(false)
    var remaining := 0.
    for h in flow.level: remaining = maxf(remaining,absf(h))
    check(remaining<front*.2,"Still water damps the wake")
    var leak := 0.
    var volume := 0.
    var return_flow := 0.
    var downstream := 0.
    for n in 180: flow.step(true)
    for i in flow.cells:
        var v := flow.velocity(i)
        return_flow = minf(return_flow,v.y)
        downstream = maxf(downstream,v.y)
        leak = maxf(leak,(flow.flux[i]*(Vector2.ONE-flow.faces[i])).length())
        volume += flow.level[i]
    print("Vertical currents ",return_flow," to ",downstream,", leakage ",leak,", volume change ",volume)
    check(return_flow<-.06 and downstream>.16,"Waterfall drives both outward and returning currents")
    check(leak==0. and absf(volume)<.001,"The solid boundaries and the water budget hold")
    # The same physical ticks must run on both fast and slow displays.
    flow.add_foam(Vector2(235,189),Vector4(.5,.5,.5,0.))
    flow.advance(0.,[],Vector2.ZERO)
    for frame in range(1,61): flow.advance(frame/60.,[],Vector2.ZERO)
    var end := flow.foam[0]
    var heights := flow.level.duplicate()
    flow.advance(0.,[],Vector2.ZERO)
    for frame in range(1,21): flow.advance(frame/20.,[],Vector2.ZERO)
    check(heights==flow.level and end==flow.foam[0],"Simulation and foam ignore display frame rate")
    check(end.distance_to(flow.origins[0])>8.,"Foam travels with the current")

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

func verify_fill() -> void:
    var spray = scene.spray
    check(not spray.visible and spray.fill_start<0.,"Distant fields sleep")
    scene.route.arrive(Vector2(3104,1118),0)
    scene.overview = true
    await sample(0.)
    check(spray.fill_start<0.,"Overview does not start filling the spring")
    scene.overview = false
    scene.route.arrive(Vector2(3104,1166),0)
    await sample(1.)
    var dry: Image = spray.streams.get_texture().get_image()
    var bed: Image = spray.bed.texture.get_image()
    var inlet := Rect2i(277,43,9,11)
    var plunge := Rect2i(230,182,21,14)
    var west := Rect2i(71,222,23,21)
    check(not spray.visible and difference(dry,bed,plunge)<1. and difference(dry,bed,west)<1.,"Exposed pond starts dry")
    check(spray.fill_start==1. and not spray.filled,"Approaching from the south starts the fill")
    scene.route.arrive(Vector2(3104,1118),0)
    await sample(2.38)
    var first: Image = spray.streams.get_texture().get_image()
    check(not spray.visible and difference(first,dry,inlet)>22. and difference(first,dry,plunge)<1.,"Inlet reaches the shelf before there is spray")
    await sample(4.6)
    var mid: Image = spray.streams.get_texture().get_image()
    check(spray.visible and difference(mid,dry,plunge)>20. and difference(mid,dry,west)<1.,"The plunge fills before the far shore")
    await sample(11.)
    var full: Image = spray.streams.get_texture().get_image()
    check(spray.filled and spray.rise.get_shader_parameter("seconds")>=9.09 and difference(full,dry,west)>20.,"Water reaches the shallows and the shore takes over")
    scene.route.arrive(Vector2(2444,1360),2)
    await sample(12.)
    check(not spray.visible and spray.filled,"Leaving the bank preserves a full spring")
    scene.route.arrive(Vector2(3104,1118),0)
    await sample(13.)

func verify_shore() -> void:
    var spray = scene.spray
    var still: Image = spray.streams.get_texture().get_image()
    var gravel: Image = spray.bed.texture.get_image()
    var moved := 0
    var outside := 0
    # Give only the shore a later shallow-water field. Hold the rest
    # of the particles, light and waterfall on the original frame.
    var surge := preload("res://field/water/spring_flow.gd").new(spray.surface,spray.IMPACT-spray.TOP_LEFT)
    surge.advance(14.4,[],spray.TOP_LEFT)
    spray.rise.set_shader_parameter("currents",surge.texture)
    spray.rise.set_shader_parameter("clock",14.4)
    spray.streams.render_target_update_mode = SubViewport.UPDATE_ONCE
    for i in 3: await RenderingServer.frame_post_draw
    var lap: Image = spray.streams.get_texture().get_image()
    spray.bed.hide()
    spray.streams.render_target_update_mode = SubViewport.UPDATE_ONCE
    for i in 3: await RenderingServer.frame_post_draw
    var open: Image = spray.streams.get_texture().get_image()
    spray.bed.show()
    spray.rise.set_shader_parameter("currents",spray.flow.texture)
    var dark := 0
    for y in range(160,gravel.get_height()):
        for x in gravel.get_width():
            var change := lap.get_pixel(x,y)-still.get_pixel(x,y)
            if absf(change.r)+absf(change.g)+absf(change.b)<.08: continue
            var bank := gravel.get_pixel(x,y).a
            if bank>0. and bank<.99:
                moved += 1
                var base := open.get_pixel(x,y).get_luminance()
                if minf(still.get_pixel(x,y).get_luminance(),lap.get_pixel(x,y).get_luminance())<base-.04:
                    dark += 1
            else: outside += 1
    print("Shore pixels in motion ",moved,", outside ",outside)
    check(moved>600 and moved<1800 and outside==0,"Small wave crests stay near the edge of the water")
    check(dark==0,"A receding wave keeps water over the dark gravel")

func verify_spray() -> void:
    var spray = scene.spray
    scene.route.arrive(Vector2(3104,1118),0)
    var wet_view := await sample(4.)
    check(spray.visible,"Cold Spring activates the cascade")
    check(spray.falls.frame==0,"The flipbook wraps at four seconds")
    var center := mist_center()
    # Hold the camera, time, base water and all light sources still.
    var light: ShaderMaterial = scene.lighting.material_pass
    light.set_shader_parameter("spray_active",false)
    for i in 3: await RenderingServer.frame_post_draw
    var no_haze := root.get_texture().get_image()
    check(difference(wet_view,no_haze,Rect2i(265,0,132,82))>1.,"Light catches airborne mist")
    check(difference(wet_view,no_haze,Rect2i(302,151,34,68))<.05,"Mist keeps the traveller clear")
    var ground: ShaderMaterial = scene.land.paint
    # Change the terrain alone. The falls and the pool must be independent
    # of its colour, while a dry part of the same frame proves the probe ran.
    var source: Texture2D = ground.get_shader_parameter("terrain")
    var floor_image := source.get_image().get_region(Rect2i(Vector2i(spray.TOP_LEFT),spray.streams.size))
    var probe := Image.create(1,1,false,Image.FORMAT_RGB8)
    probe.fill(Color.MAGENTA)
    ground.set_shader_parameter("terrain",ImageTexture.create_from_image(probe))
    for i in 3: await RenderingServer.frame_post_draw
    var painted := root.get_texture().get_image()
    var sheet := Rect2i(347,4,21,32)
    var basin := Rect2i(262,87,83,36)
    var shore := Rect2i(267,191,40,38)
    print("Terrain probe ",difference(no_haze,painted,sheet)," ",difference(no_haze,painted,basin)," ",difference(no_haze,painted,shore))
    check(difference(no_haze,painted,shore)>5.,"Terrain probe changes the dry shore")
    check(difference(no_haze,painted,sheet)<.05,"No terrain in the waterfall")
    check(difference(no_haze,painted,basin)<.05,"No terrain in the pool")
    ground.set_shader_parameter("terrain",source)
    # Advance only the flipbook and particle clock. Even with light, airborne drops,
    # the terrain and the foam lines held fixed the whole spring must move.
    spray.falls.frame = floori(.15*spray.Cascade.FPS)
    for mat in spray.groups: mat.set_shader_parameter("clock",4.15)
    spray.streams.render_target_update_mode = SubViewport.UPDATE_ONCE
    for i in 3: await RenderingServer.frame_post_draw
    var flowing := root.get_texture().get_image()
    var sheet_delta := difference(no_haze,flowing,sheet)
    var pool_delta := difference(no_haze,flowing,basin)
    print("Flipbook and particles, waterfall ",sheet_delta,", pool ",pool_delta)
    check(sheet_delta>6.,"The baked waterfall moves")
    check(pool_delta>2.,"The pool moves independently of sunlight")
    check(difference(no_haze,flowing,shore)<.05,"Dry shore stays fixed")
    check(difference(no_haze,flowing,Rect2i(316,168,8,32))<.05,"Water stays behind the hero")
    check(difference(no_haze,flowing,Rect2i(398,113,8,5))<.05,"The exposed boulder stays still")
    light.set_shader_parameter("spray_active",true)
    var atlas: Image = spray.falls.texture.get_image()
    var size := atlas.get_size()/Vector2i(spray.falls.hframes,spray.falls.vframes)
    var curtain := Rect2i(Vector2i(spray.Cascade.ORIGIN),size)
    for time in [0.,1.83,4.15,7.,16.6]:
        await sample(time)
        check(spray.falls.frame==floori(time*48.)%192,"Waterfall follows the field clock across camera cuts")
        var image: Image = spray.streams.get_texture().get_image()
        var tile: Vector2i = spray.falls.frame_coords*size
        var bare := 0
        var leaks := 0
        var wrong_floor := 0
        for y in image.get_height():
            for x in image.get_width():
                var mask: Color = spray.surface.get_pixel(x,y)
                var alpha := image.get_pixel(x,y).a
                var wet := mask.r+mask.g+mask.b>0.
                if wet!=(floor_image.get_pixel(x,y).a==0.): wrong_floor += 1
                if wet and alpha<.99: bare += 1
                if not wet and alpha>0.:
                    var p := Vector2i(x,y)
                    if not curtain.has_point(p) or atlas.get_pixelv(tile+p-curtain.position).a==0.:
                        leaks += 1
        print("Coverage ",time," bare ",bare," spill ",leaks," incorrect terrain ",wrong_floor)
        check(wrong_floor==0,"The exported floor has holes only where particles belong")
        check(bare==0,"Continuous cover on both drops, shelf and pool")
        check(leaks==0,"Only the free cascade can cross the rock face")
    var restored := await sample(4.)
    check(wet_view.get_data()==restored.get_data(),"Returning at the same instant restores the spray")
    await sample(7.)
    check(mist_center()<center-8.,"Gusts carry the visible plume across the falls")
    scene.overview = true
    await sample(7.)
    check(not spray.visible and not light.get_shader_parameter("spray_active"),"No spray in overview")
    check(spray.water_clock==7.,"Overview retains the particle surface")
    scene.overview = false

func verify_spring_sky() -> void:
    var sky = scene.lighting.sky
    var position := Vector2(3104,1118)
    scene.route.arrive(position,0)
    for time: float in [0.,30.,90.,120.,180.,210.,270.,300.]:
        var on := await sample(time)
        var spot: Vector2 = sky.spring_center
        var overhead: bool = sky.direction.y>.2
        var night := time>120. and time<300.
        var offset := Vector2i(spot-scene.lighting.bounds.position)
        var disc := Rect2i(offset-Vector2i(8,8),Vector2i(16,16))
        var material: ShaderMaterial = scene.land.paint
        material.set_shader_parameter("shine",Vector4.ZERO)
        for i in 3: await RenderingServer.frame_post_draw
        var off := root.get_texture().get_image()
        var contrast := difference(on,off,disc)
        print("Spring sky ",time," center ",spot," contrast ",contrast)
        if not overhead:
            check(contrast<.05 and sky.reflection.w==0.,"No disc at the horizon")
            continue
        check((sky.sun.y<0.)==night and (sky.reflection.z>.9)==night,"Only the light above the horizon is reflected")
        check(contrast>18.,"Visible sun and moon on open water")
        check(difference(on,off,Rect2i(262,197,37,22))<.05,"Reflection stays off the shore")
        var local := fposmod(time,180.)
        if local==0.: check(spot.x>3090.,"East before midday or midnight")
        if local==90.: check(spot.x<3030.,"West after midday or midnight")
    # The reflection must still cross open water from the west bank.
    scene.route.arrive(Vector2(2880,970),2)
    await sample(210.)
    check(scene.spray.surface.get_pixelv(Vector2i(sky.spring_center-scene.spray.TOP_LEFT)).r>.3,"Moon clears the cliff when viewed from the west")
    scene.route.arrive(position,0)

func verify_water() -> void:
    var land = scene.land
    scene.route.arrive(Vector2(3104,1118),0)
    await sample(9.)
    scene.interact()
    check(land.next_ring==1 and land.rings[0].z==9.,"Filling flasks disturbs a full pool immediately")
    var disturbed := await sample(9.81)
    var spray = scene.spray
    var control := preload("res://field/water/spring_flow.gd").new(spray.surface,spray.IMPACT-spray.TOP_LEFT)
    control.advance(9.,[],spray.TOP_LEFT)
    control.advance(9.81,[],spray.TOP_LEFT)
    var wake := 0.
    for i in control.cells:
        wake = maxf(wake,absf(spray.flow.level[i]-control.level[i]))
    check(wake>.01,"Filling the flask changes the simulated surface beyond the contact rings")
    land.paint.set_shader_parameter("rings",PackedVector4Array([Vector4.ZERO,Vector4.ZERO,Vector4.ZERO,Vector4.ZERO]))
    var calm := await sample(9.81)
    check(difference(disturbed,calm,Rect2i(275,125,90,46))>1.,"Visible rings at the waterline")
    check(difference(disturbed,calm,Rect2i(260,199,118,48))<.05,"Ripples stay off dry land")
    var foam: Node2D = spray.streams.get_child(spray.Layer.WHITEWATER)
    foam.hide()
    spray.streams.render_target_update_mode = SubViewport.UPDATE_ONCE
    var flat := await sample(9.81)
    check(difference(calm,flat,Rect2i(314,43,91,39))>.35,"Foam at the foot of the falls")
    var pool: ShaderMaterial = spray.groups[spray.Layer.POOL]
    var flow: Texture2D = pool.get_shader_parameter("currents")
    var data := Image.create(1,1,false,Image.FORMAT_RGB8)
    data.fill(Color(.5,.5,.5))
    pool.set_shader_parameter("currents",ImageTexture.create_from_image(data))
    spray.streams.render_target_update_mode = SubViewport.UPDATE_ONCE
    var still_pool := await sample(9.81)
    check(difference(flat,still_pool,Rect2i(221,67,155,62))>1.,"Flow moves the pool particles")
    pool.set_shader_parameter("currents",flow)
    foam.show()
    land.paint.set_shader_parameter("rings",land.rings)
    var expired := await sample(11.)
    land.paint.set_shader_parameter("rings",PackedVector4Array([Vector4.ZERO,Vector4.ZERO,Vector4.ZERO,Vector4.ZERO]))
    var clean := await sample(11.)
    check(expired.get_data()==clean.get_data(),"Ripples expire")
    # Replay the first approach and accept the prompt while the bed is dry.
    spray.filled = false
    spray.fill_start = -1.
    scene.route.arrive(Vector2(3104,1166),0)
    await sample(12.)
    scene.interact()
    await sample(13.)
    check(not spray.filled and spray.bed.visible and not spray.visible,"Filling the flask cannot skip the reveal")
    check(land.next_ring==2 and land.rings[1].z==19.,"Hold the first ripple until water reaches the shore")
    scene.route.travel("orchard_row")
    var j = scene.route.journey
    for step in j.quests.orchard.steps: j.complete(step)
    for step in j.quests.rescue.steps:
        j.complete(step)
        if step.id=="creek": break
    scene.route.arrive(Vector2(2073,1028),2)
    scene.refresh()
    check(land.next_ring==0 and land.rings[0]==Vector4.ZERO,"Travel clears the pool")
    check(not scene.spray.visible and scene.spray.water_clock<0. and scene.spray.flow.tick<0,"Travel stops the spring layer")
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
