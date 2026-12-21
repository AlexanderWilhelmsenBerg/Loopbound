extends SceneTree
## A non-story tableau. The running adventure and its encounter sites are unchanged.
class Gathering extends "res://field/hollow.gd":
    var group: Array = []
    var crossing := false
    func draw_leads() -> void:
        if group.is_empty(): super.draw_leads()
    func draw_trail() -> void:
        if group.is_empty():
            super.draw_trail()
            return
        for i in RESIDENTS.size(): resident(group[i],i,VILLAGERS)
        if crossing:
            draw_wren(follower)
        else:
            wren_heading=5
            draw_wren(group[6])

var field: Gathering
var folder: String

func _initialize():
    record.call_deferred()

func capture(key: String):
    field.refresh()
    for frame in 4: await RenderingServer.frame_post_draw
    var pic:=root.get_texture().get_image()
    pic.save_png(folder.path_join(key+".png"))
    pic.resize(1280,720,Image.INTERPOLATE_NEAREST)
    pic.save_png(folder.path_join(key+"-2x.png"))

func gather(p: Vector2,points: Array,key: String):
    field.group=points
    field.route.arrive(p,3)
    for foot: Vector2 in points+[p]:
        if not field.route.can_stand(foot,false): printerr("Off path in ",key," at ",foot)
    field.elapsed=4.
    await capture(key)

func walk_together():
    DirAccess.make_dir_recursive_absolute(folder.path_join("walk"))
    var r:=field.route
    r.arrive(Vector2(1858,765),2)
    field.group[1]=Vector2(1827,703)
    field.group[2]=Vector2(2022,702)
    field.group[3]=Vector2(2071,765)
    field.group[4]=Vector2(1876,688)
    field.group[5]=Vector2(1953,682)
    field.elapsed=.2
    # The staged walk delays Wren's start and stop by six frames.
    var footprints:Array[Vector2]=[]
    for i in 6: footprints.append(r.point)
    field.wren_heading=2
    field.crossing=true
    for frame in 186:
        var direction:=Vector2.RIGHT if frame>=12 and frame<141 else Vector2.ZERO
        r.tick(1./30.,direction,false)
        footprints.append(r.point)
        field.follower=footprints.pop_front()-Vector2(42,-5)
        var desired:="Walk" if frame>=18 and frame<147 else "Idle"
        if field.wren_motion.request!=desired: field.wren_motion.choose(desired)
        field.wren_motion.advance()
        if not r.can_stand(field.follower,false) or r.blocked:
            printerr("Footing at frame ",frame,": ",field.follower," and ",r.point)
        field.elapsed+=1./30.
        field.refresh()
        await RenderingServer.frame_post_draw
        root.get_texture().get_image().save_png(folder.path_join("walk/frame%04d.png"%frame))
    print("End of walk ",r.point," with Wren at ",field.follower)
    field.crossing=false

func record():
    folder=OS.get_cmdline_user_args()[0]
    field=Gathering.new()
    field.demo=true
    root.add_child(field)
    root.content_scale_aspect=Window.CONTENT_SCALE_ASPECT_KEEP
    var r:=field.route
    field.interact()
    await capture("wren-dialogue")
    r.travel(r.Journey.HOLLOW)
    r.arrive(r.SITES.oak[0]+Vector2(0,42),0)
    field.refresh()
    field.interact()
    assert(field.hud.speaker=="kestrel")
    await capture("kestrel-dialogue")
    r.travel("village_bellhollow")
    r.arrive(r.journey.sites.ada-Vector2(37,12),2)
    field.refresh()
    field.interact()
    field.elapsed=16.
    await capture("ada-dialogue")
    field.hud.hide()
    await gather(Vector2(1106,2260),[Vector2(984,2220),Vector2(1050,2232),Vector2(1285,2221),
        Vector2(1342,2239),Vector2(1302,2315),Vector2(1101,2333),Vector2(1150,2262)],"market")
    await gather(Vector2(1916,785),[Vector2(1770,779),Vector2(1839,771),Vector2(2009,749),
        Vector2(2068,770),Vector2(1870,710),Vector2(1965,697),Vector2(1965,783)],"green")
    if "--movie" in OS.get_cmdline_user_args(): await walk_together()
    await gather(Vector2(2058,2043),[Vector2(1954,1991),Vector2(2005,2023),Vector2(2132,2016),
        Vector2(2213,2038),Vector2(1893,2024),Vector2(2277,2065),Vector2(2100,2052)],"inn")
    quit()
