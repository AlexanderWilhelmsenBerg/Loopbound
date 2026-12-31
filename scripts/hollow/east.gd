extends SceneTree
## Disposable post-rescue staging for district portraits. Never touch a save.
const Field := preload("res://field/hollow.gd")
var game: Field
var base := OS.get_cmdline_user_args()[0]

func _initialize() -> void:
    run.call_deferred()

func snap(label: String) -> void:
    game.city.queue_redraw()
    await process_frame
    await RenderingServer.frame_post_draw
    var img := root.get_texture().get_image()
    img.save_png(base+"/"+label+".png")

func run() -> void:
    game=Field.new()
    root.add_child(game)
    game.set_process(false)
    var j := game.route.journey
    j.facts={"rescued":true,"wear_amulet":true}
    j.clasp=j.sites.moss
    j.day.bind_amulet()
    game.route.travel("wizard_tower_inner")
    game.route.arrive(j.spot("vane")+Vector2.DOWN*14,0)
    game.refresh()
    print("At tower: ",game.route.near())
    game.hud.touch=true
    game.interact()
    var town := game.city
    var trip := town.trip
    if not trip.visiting:
        print("Entry failed")
        quit(1)
        return
    await snap("arrive")
    town.act()
    town.toggle()
    await snap("map")
    root.content_scale_size=Vector2i(896,504)
    await process_frame
    for i in 9:
        trip.arrive(i,Vector2.ZERO,0)
        trip.at=trip.scholar+Vector2(35,16)
        town.gather()
        town.friend=trip.at+Vector2(-78,0)
        town.heading=1
        town.t=i*1.1
        await snap("district"+str(i))
        if i in [0,3,4,6]:
            if i==4:
                for id in [3,4,6,7]: j.facts["gate_survey_"+str(id)]=true
            town.act()
            await snap("talk"+str(i))
    root.content_scale_size=Vector2i(640,360)
    await process_frame
    trip.arrive(0,Vector2.ZERO,0)
    town.gather()
    town.act()
    await snap("lesson")
    trip.arrive(4,Vector2.ZERO,0)
    town.gather()
    town.act()
    await snap("hearing")
    trip.arrive(6,Vector2(724,634),4)
    town.gather()
    await snap("quay")
    quit()
