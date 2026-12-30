extends SceneTree
## Deterministic field walk for art review. The cuts sample different hours
## and two different repair states. No scene in this reel writes a save.
const Field := preload("res://field/hollow.tscn")
var game = Field.instantiate()
var out := ""
var frame := 0

func _initialize() -> void:
    run.call_deferred()

func run() -> void:
    out = OS.get_cmdline_user_args()[0]
    root.add_child(game)
    game.set_process(false)
    game.hud.hide()
    for player in 2:
        game.choose_hero(player)
        var r = game.route
        var j = r.journey
        for step in j.quests.orchard.steps+j.quests.rescue.steps:
            if step.id=="town": break
            j.facts[step.id] = true
        j.day.bind_amulet()
        j.tracked = "rescue"
        j.visited.assign(["orchard_row",j.HOLLOW,"forest_path"])
        r.travel("village_bellhollow")
        game.hud.hide()
        if player==0:
            await take("gate",Vector2(1188,2984),Vector2(1188,2848),10*60+12,122,62)
            await take("market",Vector2(1120,2362),Vector2(1120,2214),12*60+18,116,102)
            await take("court",Vector2(1154,2186),Vector2(1154,2017),13*60+20,137,110)
        else:
            j.facts.bell_done = true
            j.facts.mill_done = true
            await take("mended",Vector2(1131,1996),Vector2(1158,2196),16*60+35,104,7)
            await take("evening",Vector2(1170,2145),Vector2(1119,2366),18*60+46,114,69)
            await take("lanterns",Vector2(1189,2844),Vector2(1189,2980),21*60+7,110,79)
    print("Market road frames ",frame)
    game.free()
    quit()

func take(id: String, start: Vector2, end: Vector2, time: int, count: int, still: int) -> void:
    var r=game.route
    var j=r.journey
    r.arrive(start,0)
    if not r.can_stand(start,false) or not r.can_stand(end,false):
        push_error("Footing at "+id)
        quit(1)
        return
    j.day.minutes = time-j.day.START
    game.elapsed = frame/30.+15.
    game.refresh()
    for i in 5: await RenderingServer.frame_post_draw
    var stop := false
    for i in count:
        if r.point.distance_to(end)<11.: stop=true
        var heading := Vector2.ZERO
        if i>8 and i<count-14 and not stop:
            heading=r.point.direction_to(j.guide.update(r.point,end))
        r.tick(1./30.,heading,false)
        j.day.spend(1./30.)
        game.elapsed+=1./30.
        game.refresh()
        await RenderingServer.frame_post_draw
        var im := root.get_texture().get_image()
        if i==still: im.save_png(out+"/"+id+".png")
        im.save_png(out+"/scene-%04d.png"%frame)
        frame+=1
    print(id,"   ",start," to ",r.point)
