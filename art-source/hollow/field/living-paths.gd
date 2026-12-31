extends SceneTree
## Sample actual input through Route.tick. Cuts between regions stage separate
## moments of a loop. No capture touches an active save.
const Field := preload("res://field/hollow.tscn")
const CLIPS := [
    ["orchard_row","Orchard Row","Four crows at the baskets",[1120,1404],94],
    ["amulet_hollow","Willow Mere","The split hoof",[2783,613,2831,623,2861,621,2904,608,2955,588,3008,577],159],
    ["alder_vale","Alder Vale","Slate on the quarry road",[17076,6000,17040,5862,17004,5724],168],
    ["village_bellhollow","Bellhollow","Grain from the Old Mill",[605,2528,730,2500,778,2491],131],
    ["old_mill","Old Mill","A catch on the fourth turn",[623,416],159],
    ["old_mill","Old Mill","After bracing the return",[623,416],100,"fixed"],
    ["bell_relay","Birch Bell Relay","The ferry line",[736,469,781,468,881,467],129],
    ["slate_quarry","Slate Quarry","From marker to cutting bench",[543,360,585,408,708,417,810,432,876,432],183],
    ["ridge_beacon","Ridge Beacon","The watch fire answers",[550,345,600,327,603,291,603,240,620,218],150,"fixed"],
    ["charcoal_ring","Charcoal Ring","Both channels carry the spark",[420,375,507,364],103,"fixed"],
    ["witch_clearing","Witch’s Clearing","The borrowed heartbeat",[685,357],108],
    ["witch_clearing","Witch’s Clearing","Back on its feet",[750,356,777,330,816,315,873,312],117,"fixed"],
    ["witch_clearing","Behind the basin","Read the bent rushes   /   Tracking 2",[438,198,429,183,405,171,372,171,358,178],177,"rush_gap"],
    ["bandit_camp","Bandit Camp","Ruts at the supply wagon",[698,1311],95],
    ["wizard_tower_outer","Cistern bank","Read the wet treads   /   Tracking 3",[696,591,735,579,771,558,794,541],175,"pail_run"],
    ["wizard_tower_outer","Tower Approach","The chained door",[561,400],69],
    ["wizard_tower_inner","Ritual Chamber","The two returns",[334,290,335,375,350,449,474,460,533,456],186]
]

func _initialize() -> void:
    run.call_deferred()

func run() -> void:
    var render := DisplayServer.get_name()!="headless"
    var file: FileAccess
    if render:
        var folder := OS.get_cmdline_user_args()[0]
        if not folder.is_absolute_path() or DirAccess.make_dir_recursive_absolute(folder)!=OK or not DirAccess.get_files_at(folder).is_empty():
            push_error("Choose an empty absolute output folder.")
            quit(1)
            return
        file=FileAccess.open(folder.path_join("tour.rgb"),FileAccess.WRITE)
        if file==null:
            quit(1)
            return
    var field = Field.instantiate()
    field.demo=true
    root.add_child(field)
    field.hud.hide()
    var r = field.route
    var j = r.journey
    j.day.bind_amulet()
    j.facts.merge({"wear_amulet":true,"path_open":true,"patrol":true,"scroll_life_visit":true,
        "scroll_manaControl_visit":true,"scroll_magitek_visit":true,"scroll_evocation_visit":true,
        "scroll_manaFusion_visit":true,"scroll_transmutation_visit":true,"quiet_steps":true,"pack":true,"delivery_trail":true})
    j.learning.memory.merge({"pack":true,"spring":true,"watch":true,"reed_gap":true,"hoof":true,"chalk_gap":true})
    j.visited.assign(["orchard_row",j.HOLLOW,"forest_path","village_bellhollow"])
    var errors := 0
    for row in CLIPS:
        var area: String = row[0]
        var mode: String = row[5] if row.size()>5 else ""
        if mode=="fixed":
            match area:
                "old_mill": j.facts.merge({"scroll_manaControl_trial":true,"mill_done":true})
                "witch_clearing": j.facts.merge({"scroll_life_trial":true,"life_done":true})
                "ridge_beacon": j.facts.beacon_done=true
                "charcoal_ring": j.facts.fusion_done=true
        r.travel(area)
        field.elapsed=35.
        j.day.minutes=140.
        var path: Array = row[3]
        var from := Vector2(path[0],path[1])
        if not r.can_stand(from,false):
            push_error("Bad start "+row[1]+" "+str(from))
            errors+=1
            continue
        r.arrive(from,6)
        if render:
            field.refresh()
            for n in 5: await RenderingServer.frame_post_draw
        var index := 2
        var hidden := mode in ["rush_gap","pail_run"]
        for tick in row[4]:
            var stick := Vector2.ZERO
            if hidden and tick==26:
                if r.near()!=mode or r.interact().is_empty():
                    push_error("No action at "+mode)
                    errors+=1
                    break
            if tick>=(46 if hidden else 14) and index<path.size():
                var aim := Vector2(path[index],path[index+1])
                if r.point.distance_to(aim)<5.:
                    index+=2
                    if index<path.size(): aim=Vector2(path[index],path[index+1])
                if index<path.size(): stick=r.point.direction_to(aim)
            if path.size()>2:
                var prev: Vector2 = r.point
                r.tick(1./30.,stick,true)
                if stick!=Vector2.ZERO and (r.point-prev).dot(stick)<.1:
                    push_error("Obstacle at "+str(prev)+" in "+row[1])
                    errors+=1
                    break
            field.elapsed+=1./30.
            if render:
                field.refresh()
                await RenderingServer.frame_post_draw
                var image := root.get_texture().get_image()
                image.convert(Image.FORMAT_RGB8)
                if image.get_size()!=Vector2i(640,360) or not file.store_buffer(image.get_data()):
                    push_error("Expected a 640 by 360 capture and available disk space")
                    quit(1)
                    return
        if hidden and r.near()!=("rush_caps" if mode=="rush_gap" else "pail_caps"):
            push_error("Missed the mushroom study spot at "+mode)
            errors+=1
        print(row[1],"  ",index,"/",path.size()," at ",r.point,"   ",r.near())
        if index!=path.size() or j.area!=area or not r.can_stand(r.point,false): errors+=1
    field.free()
    print("Act I field tour failures: ",errors)
    quit(1 if errors else 0)
