extends SceneTree
## Verify the actual field shaders, mask gates and rolling grid at 640 x 360.
const Field := preload("res://field/hollow.tscn")
const SHOTS := {
    "orchard_row": Vector2(2073,1028),
    "bandit_camp": Vector2(1645,1420),
    "village_bellhollow": Vector2(6763,5878),
    "old_mill": Vector2(560,490),
    "bell_relay": Vector2(778,460),
    "witch_clearing": Vector2(446,252),
    "ridge_beacon": Vector2(702,316),
    "amulet_hollow": Vector2(1040,1620),
    "east": Vector2(2490,1360),
    "mere": Vector2(2988,546),
    "cut": Vector2(3520,1756)
}
var g = Field.instantiate()
var failures := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool,label: String) -> void:
    if not ok:
        push_error(label)
        failures+=1

func render() -> Image:
    for i in 3: await RenderingServer.frame_post_draw
    return g.land.view.get_texture().get_image()

func sample(t: float) -> Image:
    g.elapsed=t
    g.refresh()
    g.camera.force_update_scroll()
    return await render()

func delta(a: Image,b: Image,at: Vector2i) -> int:
    var changed := 0
    var rect := Rect2i(at-Vector2i(15,15),Vector2i(30,30)).intersection(Rect2i(Vector2i.ZERO,a.get_size()))
    for y in range(rect.position.y,rect.end.y):
        for x in range(rect.position.x,rect.end.x):
            if a.get_pixel(x,y)!=b.get_pixel(x,y): changed+=1
    return changed

func water(key: String) -> void:
    if key in g.route.journey.areas: g.route.travel(key)
    g.route.arrive(SHOTS[key],0)
    var flow = g.land.rivers
    if key in ["mere","cut"]:
        await sample(12.)
        check(key not in flow.overlays,"Hidden before discovery "+key)
        g.route.discoveries["reed_gap" if key=="mere" else "chalk_gap"]=true
        await sample(12.)
        check(key in flow.overlays,"Revealed without travelling "+key)
    for t in [30.,210.]:
        var full := await sample(t)
        var light: Vector4 = g.land.mirror
        var point := Vector2(light.x,light.y)
        var at := Vector2i((point-g.lighting.bounds.position)*g.land.render_scale)
        check(not flow.cells.is_empty() and flow.tick==int(t*flow.HZ),"Active pool "+key)
        check((light.z>.9)==(t>120.) and light.w>.9,"Active sky "+key)
        var mask: Color = flow.stream(point)
        check(mask.r+mask.g>.05,"Reflect on water "+key)
        var dir := OS.get_cmdline_user_args()
        if not dir.is_empty():
            root.get_texture().get_image().save_png(dir[0].path_join(key+str(int(t))+".png"))
        g.land.paint.set_shader_parameter("shine",Vector4.ZERO)
        var off := await render()
        var contrast := delta(full,off,at)
        print(key," ",t," ",point," wet ",flow.cells.size()," reflection ",contrast)
        check(contrast>80,"Visible disc "+key)
        var next := await sample(t+.47)
        check(delta(full,next,at)>90,"Moving ripples "+key)
    # Freeze the paint, lighting and shader clock and replace only the
    # simulated heights and currents. This catches disconnected uniforms.
    var before := await render()
    var neutral := Image.create(2,2,false,Image.FORMAT_RGBA8)
    neutral.fill(Color(.5,.5,.5,0.))
    g.land.paint.set_shader_parameter("waves",ImageTexture.create_from_image(neutral))
    var flat := await render()
    var center := Vector2i((Vector2(g.land.mirror.x,g.land.mirror.y)-g.lighting.bounds.position)*g.land.render_scale)
    check(delta(before,flat,center)>8,"Live grid affects rendering "+key)
    g.land.paint.set_shader_parameter("waves",flow.texture)
    var live := false
    for i in flow.cells:
        live = live or absf(flow.level[i])>.001
        if flow.flux[i]*(Vector2.ONE-flow.faces[i])!=Vector2.ZERO:
            check(false,"No flux through rocks "+key)
            break
    check(live,"Moving height field "+key)

func crossing() -> void:
    g.route.travel("orchard_row")
    g.route.arrive(SHOTS.orchard_row,0)
    await sample(3.)
    var flow = g.land.rivers
    var old: Vector2 = flow.origin
    var heights: PackedFloat32Array = flow.level.duplicate()
    var point := Vector2(2110,924)
    g.land.ripple(point,3.,.85)
    g.route.arrive(SHOTS.orchard_row+Vector2(96,0),0)
    await sample(3.)
    var kept := 0
    check(old!=flow.origin,"Camera has moved across a grid boundary")
    for i in flow.cells:
        if i%flow.WIDTH>=flow.WIDTH-7: continue
        check(flow.level[i]==heights[i+6],"No wave jump on scrolling")
        kept+=1
    check(kept>100,"Moving camera retains a shared reach")
    var control := preload("res://field/water/waterways.gd").new()
    control.enter("orchard_row",g.land.paint,g.route.journey.ground,g.route.journey.extent)
    control.follow(g.land.paint,g.lighting.bounds,3.,[])
    for i in flow.cells:
        control.level[i]=flow.level[i]
        control.flux[i]=flow.flux[i]
    control.advance(3.2,[],Vector2.ZERO)
    flow.advance(3.2,g.land.rings,Vector2.ZERO)
    var wake := 0.
    for i in flow.cells: wake=maxf(wake,absf(flow.level[i]-control.level[i]))
    check(wake>.01,"Ford contact excites the simulation")
    g.land.paint.set_shader_parameter("waves",flow.texture)

func run() -> void:
    g.start_at_camp=true
    root.add_child(g)
    g.set_process(false)
    g.hud.hide()
    for name in ["pack","spring","watch","hoof"]: g.route.discoveries[name]=true
    for key in SHOTS: await water(key)
    await crossing()
    for area in ["forest_path","wizard_tower_inner","wizard_tower_outer","slate_quarry","charcoal_ring"]:
        g.route.travel(area)
        await sample(12.)
        check(g.land.rivers.currents==null and g.land.rivers.tick<0,"Dry map sleeps "+area)
    print("Waterway failures ",failures)
    g.free()
    quit(1 if failures else 0)
