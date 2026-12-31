extends SceneTree
## Stage field visits on both sides of the tunnel. No player saves are touched.
const Field := preload("res://field/hollow.gd")
var game: Field
var base := OS.get_cmdline_user_args()[0]

func _initialize() -> void:
    run.call_deferred()

func snap(label: String) -> void:
    game.woods.queue_redraw()
    await process_frame
    await process_frame
    await RenderingServer.frame_post_draw
    root.get_texture().get_image().save_png(base+"/"+label+".png")

func run() -> void:
    game=Field.new()
    root.add_child(game)
    game.set_process(false)
    var j:=game.route.journey
    j.restore_binding(Field.Route.Journey.new())
    game.route.travel("forest_path")
    game.route.arrive(Field.Route.Trail.GATE+Vector2(19,12),0)
    game.hud.touch=true
    game.refresh()
    print("Forest Path turnoff ",game.route.near())
    await snap("turn")
    game.interact()
    var town:=game.woods
    var trail:=town.trip
    if not trail.visiting:
        push_error("Entry failed")
        quit(1)
        return
    await snap("intro")
    town.act()
    town.toggle()
    await snap("map")
    town.toggle()
    var names:=["cabin","tunnel","tower","farm","arch","s2"]
    for id in 6:
        var door: String=names[id]
        trail.arrive(id,door)
        trail.paper={}
        trail.at=trail.points[door]+Vector2(30,39)
        town.gather()
        town.t=id*1.3
        await snap("region"+str(id))
        if id==5:
            town.toggle()
            await snap("below")
            town.toggle()
            for k in ["s0","s1","s2","s3"]:
                trail.at=trail.landing(k)
                town.gather()
                if k=="s3":
                    trail.j.facts[trail.CASE]["0"]=true
                    trail.j.facts[trail.CASE]["1"]=true
                town.act()
                await snap(k)
                town.act(-1)
        if id==0:
            town.act()
            await snap("voice")
            town.act()
        if id<5:
            var trailhead:=trail.path("farm" if id!=3 else "worker")
            for label in ["grove","lane"]:
                var where:=floori(trailhead.size()*(.29 if label=="grove" else .65))
                trail.at=trailhead[where]
                town.gather()
                await snap(label+str(id))
            var plot: Array=trail.sheet.fences[0]
            trail.at=Vector2((plot[0]+5)*24+12,(plot[1]+9)*24+12)
            town.gather()
            await snap("crops"+str(id))
            var span: Array=trail.sheet.spans[0]
            trail.at=Vector2(span[0]*24+12,span[1]*24+12)
            town.gather()
            await snap("bridge"+str(id))
    quit()
