extends SceneTree
## Record the playable field at native scale, independently of any user's save.
const VIEW := preload("res://field/hollow.tscn")
const SHOTS := [
    ["spring", "amulet_hollow", 3105, 1133, 7, 7.0],
    ["witch", "witch_clearing", 682, 294, 1, 16.0],
    ["market", "village_bellhollow", 7438, 3930, 2, 24.0],
    ["quay", "village_bellhollow", 5456, 5315, 6, 113.0],
    ["patrol", "bandit_camp", 350, 1019, 2, 4.0],
    ["moonlight", "amulet_hollow", 1910, 1755, 3, 182.0],
]

func _initialize() -> void:
    record.call_deferred()

func record() -> void:
    var dir := OS.get_cmdline_user_args()[0]
    var field := VIEW.instantiate()
    field.start_at_camp = true
    field.demo = true
    root.add_child(field)
    field.set_process(false)
    field.hud.hide()
    for shot in SHOTS:
        if field.route.journey.area != shot[1]:
            field.route.travel(shot[1])
        field.route.arrive(Vector2(shot[2], shot[3]), shot[4])
        if not field.route.can_stand(field.route.point, false):
            push_error('Check footing at '+shot[0])
            quit(1)
            return
        for frame in 24:
            field.elapsed = shot[5] + frame / 15.0
            field.route.journey.day.minutes = field.elapsed * 4.0
            field.refresh()
            await RenderingServer.frame_post_draw
            if frame == 12:
                var image := root.get_texture().get_image()
                if image.get_size() != Vector2i(640, 360) or image.save_png(dir.path_join(shot[0]+".png")) != OK:
                    quit(1)
                    return
    print("Captured ", SHOTS.size(), " Hollow scenes")
    quit(0)
