extends SceneTree
## Run with --headless --path games/hollow --script ../../art-source/hollow/field/bake-currents.gd
## RG = signed local flow, B = aeration. Maps are data in terrain coordinates,
## independent of the camera. Leave the original terrain and shoe masks alone.
const Forest := preload("res://field/forest.gd")
const OUT := "res://field/water/"
const SCALE := 4
const HOLLOW := "amulet_hollow"
const SOURCES := {
    HOLLOW:"surfaces", "orchard_row":"places/orchard_row-mask",
    "bandit_camp":"places/bandit_camp-mask","village_bellhollow":"places/village_bellhollow-mask",
    "mere":"workshop/mere-mask","cut":"workshop/cut-mask"
}

func _initialize() -> void:
    DirAccess.make_dir_recursive_absolute(OUT)
    for id in SOURCES:
        var image := Image.load_from_file("res://field/"+SOURCES[id]+".png")
        if id==HOLLOW and sky_map(image)!=OK:
            quit(1)
            return
        if currents(id,image)!=OK:
            quit(1)
            return
    quit()

# The river centre lines in districts.mjs determine downstream at each bend.
func channel(id: String,y: float) -> float:
    match id:
        "orchard_row": return 2178+96*sin((y-1000)*.005)+53*sin((y-1000)*.011)+19*sin((y-1000)*.019)
        "village_bellhollow": return 324+23*sin((y-2219)*.008)+14*sin((y-1344)*.018)-144*clampf((1550-y)/510,0,1)
        "bandit_camp": return 1750+sin(y*.012)*72+(y-1490)*.26
    return 0.

func ellipsoid(p: Vector2,x: float,y: float,w: float,h: float) -> float:
    return 1.-smoothstep(.18,1.,((p-Vector2(x,y))/Vector2(w,h)).length())

func stream(id: String,p: Vector2) -> Vector3:
    var v := Vector2.DOWN*.31
    var foam := 0.
    if id==HOLLOW:
        if p.x<1130:
            # The western cataracts split over shelves on both sides of the bridge.
            v = Vector2(.13*sin(p.y*.035),.71)
            if p.y>815 and p.y<1440:
                v.x+=.48*ellipsoid(p,871,940,107,55)-.58*ellipsoid(p,917,1043,73,65)
                v.x-=.49*ellipsoid(p,880,1303,119,54)
                foam=maxf(ellipsoid(p,896,953,94,51),ellipsoid(p,844,1075,70,48))
                foam=maxf(foam,ellipsoid(p,896,1285,109,66))
                foam=maxf(foam,ellipsoid(p,918,1398,98,57))
        elif p.x>2900:
            var offset := (p-Vector2(3141,959))/Vector2(1.,.64)
            if p.y<954 and p.x>3100:
                v = Vector2(-.065,.99)
            else:
                # A small radial jet dissipates across the still pool.
                var jet := 1.-smoothstep(4.,172.,offset.length())
                v = Vector2(-.06,.035)+offset.normalized()*jet*Vector2(.47,.31)
            foam = maxf(ellipsoid(p,3142,963,61,27),ellipsoid(p,3168,847,27,11))
        elif p.x>2200:
            v=Vector2(.094*cos(p.y*.028),.45)
        else: v*=.42
    elif id=="mere" or id=="cut":
        v=Vector2(.08,.05) if id=="mere" else Vector2(-.17,.18)
    else:
        var slope := (channel(id,p.y+24.)-channel(id,p.y-24.))/48.
        v=Vector2(slope,1.).normalized()*(.53 if id=="orchard_row" else .33)
        if id=="village_bellhollow": v*=1.-.7*smoothstep(2700.,3110.,p.y)
    return Vector3(v.x,v.y,foam)

func wet(m: Image,p: Vector2i) -> float:
    return m.get_pixel(clampi(p.x,0,m.get_width()-1),clampi(p.y,0,m.get_height()-1)).g

func currents(id: String,source: Image) -> Error:
    var size := (Vector2(source.get_size())/SCALE).ceil()
    source.resize(int(size.x),int(size.y),Image.INTERPOLATE_TRILINEAR)
    var result := Image.create(int(size.x),int(size.y),false,Image.FORMAT_RGB8)
    result.fill(Color(.5,.5,0))
    for y in result.get_height():
        for x in result.get_width():
            var p := Vector2i(x,y)
            var mid := wet(source,p)
            if mid<.04: continue
            var current := stream(id,(Vector2(p)+Vector2(.5,.5))*SCALE)
            var v := Vector2(current.x,current.y)
            var speed := v.length()
            # Follow the gradient back into open water where the current
            # meets a bank. A second, finer sample catches individual rocks.
            var normal := Vector2.ZERO
            for radius in [1,3]:
                normal.x+=wet(source,p+Vector2i.RIGHT*radius)-wet(source,p+Vector2i.LEFT*radius)
                normal.y+=wet(source,p+Vector2i.DOWN*radius)-wet(source,p+Vector2i.UP*radius)
            var bank := smoothstep(.32,1.68,normal.length())
            normal=normal.normalized()
            var impact := maxf(0.,-normal.dot(v))
            v+=normal*(impact+.16*speed)*bank
            var wake := (bank*.17+impact*.95)*smoothstep(.12,.4,speed)
            var foam := maxf(current.z,wake)
            result.set_pixelv(p,Color(.5+.5*v.x,.5+.5*v.y,foam))
    print(id," flow ",result.get_size())
    return result.save_png(OUT+id+".png")

func sky_map(source: Image) -> Error:
    # Store actual crown coverage, local water fraction and relief. Low-pass
    # the leaf mask so tiny grass highlights never block a whole sunbeam.
    var size := source.get_size()/8
    var mask := source.duplicate() as Image
    mask.resize(size.x,size.y,Image.INTERPOLATE_TRILINEAR)
    var crowns := Image.load_from_file("res://field/crown.png")
    var heights := Image.load_from_file("res://field/workshop/amulet_hollow-relief.png")
    heights.resize(size.x,size.y,Image.INTERPOLATE_TRILINEAR)
    var result := Image.create(size.x,size.y,false,Image.FORMAT_RGB8)
    for y in size.y:
        for x in size.x:
            var s := mask.get_pixel(x,y)
            var leaf := smoothstep(.07,.38,s.b)*(1.-.78*s.r)
            result.set_pixel(x,y,Color(leaf,s.g,heights.get_pixel(x,y).r))
    for i in Forest.ROOTS.size():
        var first := Vector2i(Forest.ROOTS[i])-Forest.PIVOT
        var cell := Vector2i(i%Forest.COLUMNS,i/Forest.COLUMNS)*Forest.CELL
        for y in range(0,Forest.CELL.y,8):
            for x in range(0,Forest.CELL.x,8):
                var pos := (first+Vector2i(x,y))/8
                var sky := result.get_pixelv(pos)
                var alpha := crowns.get_pixelv(cell+Vector2i(x+4,y+4)).a
                sky.r=maxf(sky.r,alpha)
                result.set_pixelv(pos,sky)
    return result.save_png(OUT+"occlusion.png")
