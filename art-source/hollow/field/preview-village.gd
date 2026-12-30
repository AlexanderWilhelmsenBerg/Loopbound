extends SceneTree
## Native 640×360 review sequence. Pass an empty, absolute output directory.
## Each shot uses the field controller. Only sky time is accelerated at the quay.
const Controller := preload("res://field/hollow.gd")
const TOWN := "village_bellhollow"
# Map, name, heels, heading, seconds on sky clock, frame count, held input ticks.
const SHOTS := [
    [TOWN,"market",Vector2(1093,2242),2,24.,87,65],
    [TOWN,"bell",Vector2(1160,2100),0,22.,146,112],
    [TOWN,"highlane",Vector2(2054,631),0,16.,132,101],
    [TOWN,"green",Vector2(1901,812),2,18.,88,62],
    [TOWN,"inn",Vector2(2058,2063),2,2.,80,43],
    [TOWN,"watch",Vector2(1995,1704),2,23.,52,16],
    [TOWN,"alley",Vector2(2601,2369),0,39.,153,143],
    [TOWN,"east",Vector2(2895,2317),0,58.,62,32],
    [TOWN,"stable",Vector2(1660,3087),2,65.,104,74],
    [TOWN,"grain",Vector2(702,925),2,36.,74,33],
    [TOWN,"granary",Vector2(732,722),0,24.,154,131],
    [TOWN,"harvest",Vector2(429,492),2,22.,73,54],
    [TOWN,"steps",Vector2(602,3066),0,50.,237,213],
    ["orchard_row","orchard",Vector2(746,1495),2,3.4,84,33],
    ["amulet_hollow","grove",Vector2(1910,1755),7,3.1,94,0],
    [TOWN,"quay",Vector2(303,3098),7,53.,156,0],
    [TOWN,"lanterns",Vector2(2103,2077),1,195.,68,0]
]

# Optional field review. Clock and location jump only between shots.
const HILLS := [
    [TOWN,"jetty",Vector2(304,3097),2,22.,115,94],
    [TOWN,"bank",Vector2(602,3066),0,28.,150,129],
    [TOWN,"lane",Vector2(2601,2403),0,33.,101,80],
    [TOWN,"high",Vector2(2054,631),0,18.,89,69],
    [TOWN,"wheat",Vector2(907,1146),0,28.,95,75],
    [TOWN,"shelf",Vector2(732,722),0,24.,99,80],
    [TOWN,"barn",Vector2(465,491),2,22.,88,71],
    [TOWN,"tide",Vector2(400,3102),2,115.,76,40]
]

func _initialize() -> void:
    record.call_deferred()

func record() -> void:
    var args := OS.get_cmdline_user_args()
    if args.is_empty() or not args[0].is_absolute_path() or DirAccess.make_dir_recursive_absolute(args[0])!=OK or not DirAccess.get_files_at(args[0]).is_empty():
        push_error("Choose an empty output folder")
        quit(1)
        return
    var field: Controller = preload("res://field/hollow.tscn").instantiate()
    field.demo = true
    root.add_child(field)
    field.hud.hide()
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    var r := field.route
    var sequence := 0
    var hills := "--hillside" in args
    if hills: r.journey.day.bind_amulet()
    for shot in (HILLS if hills else SHOTS):
        if r.journey.area!=shot[0]: r.travel(shot[0])
        r.arrive(shot[2],shot[3])
        if not r.can_stand(r.point,false):
            push_error("Invalid start "+shot[1])
            quit(1)
            return
        field.elapsed = shot[4]
        if hills: r.journey.day.minutes = 4.*field.elapsed
        field.refresh()
        for i in 3: await RenderingServer.frame_post_draw
        for frame in shot[5]:
            var direction := Vector2.UP if shot[3]==0 else Vector2.RIGHT
            r.tick(1./30.,direction if frame<shot[6] else Vector2.ZERO,false)
            field.update_wren(1./30.)
            field.elapsed += 1./30.
            if hills:
                r.journey.day.minutes=field.elapsed*4.
                r.journey.streets.update(r.journey.day)
            if shot[1]=="quay":
                field.elapsed = lerpf(shot[4],205.,smoothstep(.08,.92,float(frame)/shot[5]))
            field.refresh()
            await RenderingServer.frame_post_draw
            var image := root.get_texture().get_image()
            var file := args[0].path_join("frame%04d.png"%sequence)
            if image.save_png(file)!=OK:
                quit(1)
                return
            if frame==roundi(.6*shot[5]) or (shot[1]=="quay" and frame in [0,150]):
                var name: String = shot[1]
                if name=="quay": name+=str(frame)
                image.save_png(args[0].path_join(name+".png"))
            sequence+=1
        print(shot[1]," ",shot[2]," to ",r.point)
    print("Captured ",sequence," frames at 30 fps")
    quit()
