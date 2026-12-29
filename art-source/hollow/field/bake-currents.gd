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
    for id in Waterways.TRAILS:
        if trail(id)!=OK:
            quit(1)
            return
    if "--trails-only" in OS.get_cmdline_user_args():
        quit()
        return
    for id in SOURCES:
        var image := Image.load_from_file("res://field/"+SOURCES[id]+".png")
        if id==HOLLOW and sky_map(image)!=OK:
            quit(1)
            return
        if currents(id,image)!=OK:
            quit(1)
            return
    quit()

const Waterways := preload("res://field/water/waterways.gd")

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
        var slope := (Waterways.channel(id,p.y+24.)-Waterways.channel(id,p.y-24.))/48.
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

# Author small watercourses in a common 400 x 260 reference view. The path
# limits colour selection to the actual river. Its tangent gives the flow.
# Bake at field resolution, with black reserved for completely dry pixels.
const PATHS := {
    "old_mill":[[40,-4,15],[66,18,15],[113,39,13],[133,63,14],[146,103,12],[152,118,15],
                [166,158,13],[175,183,17],[156,197,16],[92,215,16],[-5,257,15]],
    "witch_clearing":[[83,30,12],[82,50,45],[63,68,24],[62,93,10],[50,103,10],[79,137,10],
                      [52,157,9],[92,199,9]],
    "bell_relay":[[359,0,34],[364,52,43],[313,111,46],[330,149,57],[332,190,63],[352,260,55]],
    "ridge_beacon":[[373,34,10],[362,49,9],[375,61,11],[377,104,16],[360,134,16],
                   [387,163,18],[382,187,16],[341,218,14],[352,235,14],[323,258,15]]
}

func trail(id: String) -> Error:
    var art: Image = load("res://field/places/"+id+".webp").get_image()
    art.resize(1080,720,Image.INTERPOLATE_NEAREST)
    var result := Image.create(1080,720,false,Image.FORMAT_RGB8)
    var path: Array = PATHS[id]
    var count := 0
    for y in 720:
        for x in 1080:
            var c := art.get_pixel(x,y)
            var p := (Vector2(x,y)+Vector2(.5,.5))*Vector2(400./1080.,260./720.)
            # The herb wash and the mill's narrow spillway are separate
            # from the main channel. Keep the floating plants and rails.
            if id=="witch_clearing" and ((p-Vector2(148,80.5))/Vector2(9.5,4.)).length()<1.:
                if c.b>c.r and c.g>c.r: result.set_pixel(x,y,Color(.54,.49,0.))
                continue
            if id=="old_mill" and (Rect2(157,219,12,5).has_point(p) or Rect2(229,168,16,11).has_point(p)):
                if c.r<c.b and c.g>c.r: result.set_pixel(x,y,Color(.49,.72,.25))
                continue
            var blue := c.g>c.r+.035 and c.b>c.r+.042 and c.g<c.b*1.34
            var white := c.r>.59 and c.b>=c.r and c.g>=c.r
            if not (blue or white): continue
            if id=="ridge_beacon" and (p.y<29. or (p.x<366. and p.y>61. and p.y<95.)): continue
            var reach := 1.
            var v := Vector2.ZERO
            for n in range(1,path.size()):
                var a := Vector2(path[n-1][0],path[n-1][1])
                var b := Vector2(path[n][0],path[n][1])
                var weight := clampf((p-a).dot(b-a)/a.distance_squared_to(b),0.,1.)
                var d := p.distance_to(a.lerp(b,weight))/lerpf(path[n-1][2],path[n][2],weight)
                if d>=reach: continue
                reach = d
                v = a.direction_to(b)
            if reach>=1.: continue
            var foam := .16*smoothstep(.65,1.,reach)
            var speed := .39
            match id:
                "witch_clearing":
                    if p.y<28.: continue
                    if p.y<71.:
                        speed = .084
                        v = Vector2(-.9,.38)
                    else: speed = .62
                    if p.y>71. and p.y<89.: foam = .85
                "ridge_beacon":
                    speed = .67
                    if p.y>56. and p.y<98.:
                        v = Vector2.DOWN
                        speed = .98
                        foam = .82
                "old_mill":
                    speed = .55
                    if p.y>149. and p.y<165.: foam = .78
                    if p.y>69. and p.y<80.: foam = .7
            v *= speed
            result.set_pixel(x,y,Color(.5+.5*v.x,.5+.5*v.y,foam))
            count += 1
    print(id," water pixels ",count)
    return result.save_png(OUT+id+".png")
