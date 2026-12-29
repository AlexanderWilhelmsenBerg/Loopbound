extends SceneTree
## Capture the existing fields without HUD/hero at their native scale for the
## short view across a boundary. Run with the regular 640 x 360 viewport.
const Field = preload("res://field/hollow.tscn")

func _initialize() -> void:
    capture.call_deferred()

func capture() -> void:
    var game := Field.instantiate()
    root.add_child(game)
    game.set_process(false)
    game.choose_hero(0)
    game.overview = true
    var r = game.route
    var j = r.journey
    j.facts = {"raid":true,"drop":true,"old_stile":true,"read_creek_trail":true,"follow_bandits":true}
    var dest := OS.get_cmdline_user_args()[0]
    DirAccess.make_dir_recursive_absolute(dest)
    # Bellhollow shares its village painting and gate shader with the survey.
    for key in ["amulet_hollow","orchard_row","bandit_camp"]:
        r.travel(key)
        var size: Vector2i = Vector2i(r.SIZE if r.in_hollow() else j.extent)
        var terrain := Image.create(size.x,size.y,false,Image.FORMAT_RGB8)
        for y in range(0,size.y,360):
            for x in range(0,size.x,640):
                var xy := Vector2i(mini(size.x-640,x),mini(size.y-360,y))
                r.arrive(Vector2(xy)+Vector2(320,210),0)
                game.refresh()
                game.avatar.hide()
                game.partner.hide()
                game.hud.hide()
                game.lighting.get_child(0).hide()
                game.camera.force_update_scroll()
                for i in 4: await RenderingServer.frame_post_draw
                var im := root.get_texture().get_image()
                im.convert(Image.FORMAT_RGB8)
                if im.get_size()!=Vector2i(640,360):
                    push_error("Set the viewport to 640 x 360")
                    quit(1)
                    return
                terrain.blit_rect(im,Rect2i(Vector2i.ZERO,im.get_size()),xy)
        if terrain.save_webp(dest+"/"+key+"-edge.webp",true,.89)!=OK:
            quit(1)
            return
        terrain.resize(size.x/4,size.y/4,Image.INTERPOLATE_LANCZOS)
        terrain.save_png(dest+"/"+key+"-proof.png")
        print("Captured ",key)
    game.free()
    quit()
