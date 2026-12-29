extends "res://field/water/shallow.gd"
## A world-aligned patch of shallow water moves with the visible field.
## The masks remain authoritative. The coarse grid only supplies motion.
const TRAILS := ["witch_clearing","old_mill","bell_relay","ridge_beacon"]
const SPRING := Rect2(2900,780,360,340)
const HOLLOW := "amulet_hollow"
var area := ""
var terrain: Image
var currents: Image
var extent: Vector2
var drives := PackedVector2Array()
var phases := PackedVector2Array()
var sources := PackedInt32Array()
var openings := {}
var overlays := {}

func enter(key: String,material: ShaderMaterial,ground: Image,size: Vector2) -> void:
    area = key
    terrain = ground
    extent = size
    openings.clear()
    overlays.clear()
    origin = Vector2.INF
    tick = -1
    cells.clear()
    currents = null
    if terrain==null and area not in TRAILS:
        material.set_shader_parameter("flow_map",null)
        return
    var river := "bell-flow" if key=="village_bellhollow" else key
    var data: Texture2D = load("res://field/water/"+river+".png")
    material.set_shader_parameter("flow_map",data)
    material.set_shader_parameter("waves",texture)
    currents = data.get_image()

func revealed(material: ShaderMaterial) -> bool:
    if area!=HOLLOW: return false
    var changed := false
    for name in ["mere","cut"]:
        var box: Vector4 = material.get_shader_parameter(name+"_box")
        if openings.get(name,Vector4.ZERO)==box: continue
        changed = true
        openings[name] = box
        if box.z>0.:
            overlays[name] = [Rect2(box.x,box.y,box.z,box.w),
                material.get_shader_parameter(name+"_mask").get_image(),
                material.get_shader_parameter(name+"_flow").get_image()]
        else: overlays.erase(name)
    return changed

func stream(p: Vector2) -> Color:
    if not Rect2(Vector2.ZERO,extent).has_point(p): return Color.BLACK
    if terrain==null: return currents.get_pixelv(Vector2i(p))
    if area==HOLLOW:
        if SPRING.has_point(p): return Color.BLACK
        for patch in overlays.values():
            if patch[0].has_point(p):
                var q: Vector2 = p-patch[0].position
                if patch[1].get_pixelv(Vector2i(q)).g<=.7: return Color.BLACK
                return patch[2].get_pixelv(Vector2i(q*.25))
    if area=="village_bellhollow": return currents.get_pixelv(Vector2i(p*.25))
    if terrain.get_pixelv(Vector2i(p)).g<=.7: return Color.BLACK
    return currents.get_pixelv(Vector2i(p*.25))

func rebuild(at: Vector2,spacing: Vector2) -> void:
    var carry := origin.is_finite() and pitch==spacing and tick>=0
    var shift := Vector2i((at-origin)/pitch) if carry else Vector2i.ZERO
    var old_level := level.duplicate()
    var old_flux := flux.duplicate()
    origin = at
    pitch = spacing
    cells.clear()
    sources.clear()
    phases.clear()
    drives.clear()
    wet.fill(0)
    faces.fill(Vector2.ZERO)
    next.fill(Vector2.ZERO)
    reset_flow()
    field.fill(Color(.5,.5,.5,0.))
    var shared := 0
    for y in range(1,HEIGHT-1):
        for x in range(1,WIDTH-1):
            var point := at+(Vector2(x,y)+Vector2(.5,.5))*spacing
            var data := stream(point)
            if data.r+data.g<.05: continue
            var i := y*WIDTH+x
            wet[i] = 1
            cells.append(i)
            var old := Vector2i(x,y)+shift
            if carry and old.x>0 and old.x<WIDTH-1 and old.y>0 and old.y<HEIGHT-1:
                var previous := old.y*WIDTH+old.x
                level[i] = old_level[previous]
                flux[i] = old_flux[previous]
                shared += 1
            # Sparsely force the current where it meets rocks, and add
            # wind on the open surface. Phases stay fixed to the world.
            var pos := Vector2i((point/pitch).floor())
            if (pos.x+pos.y*3)%4!=0 and data.b<.42: continue
            sources.append(i)
            var current := Vector2(data.r,data.g)*2.-Vector2.ONE
            drives.append(current*(.052+.088*data.b)+Vector2(.013,.005))
            var angle := point.dot(Vector2(.027,.041))
            phases.append(Vector2(sin(angle),cos(angle)))
    connect_cells()
    if shared==0: tick = -1
    if cells.is_empty(): texture.update(field)

func drive() -> void:
    var t := float(tick)/HZ
    var wind := Vector2(sin(2.3*t),cos(3.1*t))
    for n in sources.size():
        var i := sources[n]
        flux[i] += drives[n]*faces[i]*(.32+.78*phases[n].dot(wind))

func follow(material: ShaderMaterial,view: Rect2,t: float,rings: PackedVector4Array) -> void:
    if currents==null: return
    # Leave a margin for the dry border, camera motion and relief.
    var spacing := (view.size/Vector2(40,32)).ceil().max(Vector2(16,12))
    var size := spacing*Vector2(WIDTH,HEIGHT)
    var at := (view.get_center()-.5*size).snapped(spacing*6.)
    var dirty := revealed(material)
    if dirty or at!=origin or pitch!=spacing:
        if dirty: tick = -1
        rebuild(at,spacing)
        material.set_shader_parameter("wave_rect",Vector4(at.x,at.y,size.x,size.y))
        dirty = true
    if not cells.is_empty() and not advance(t,rings,Vector2.ZERO) and dirty: upload()

# The river centre lines in districts.mjs determine downstream at each bend.
static func channel(id: String,y: float) -> float:
    match id:
        "orchard_row": return 2178+96*sin((y-1000)*.005)+53*sin((y-1000)*.011)+19*sin((y-1000)*.019)
        "bandit_camp": return 1750+sin(y*.012)*72+(y-1490)*.26
    return 0.

# A camera-relative sky arc on wide water, fitted to the open lane
# between banks on narrower reaches. The fragment mask clips every glint.
const POOLS := {
    "witch_clearing":Vector4(211,136,62,15),
    "old_mill":Vector4(463,480,10,17),
    "ridge_beacon":Vector4(1034,449,13,16),
    "bell_relay":Vector4(888,302,60,36),
    "mere":Vector4(3010,401,116,36),
    "cut":Vector4(3660,1626,42,26)
}

func mirror(sky: RefCounted) -> Vector4:
    var light: Vector4 = sky.reflection
    if currents==null or cells.is_empty(): return Vector4(-1000,-1000,light.z,light.w)
    var point := Vector2(light.x,light.y)
    var key := area
    if area==HOLLOW:
        for name in overlays:
            if overlays[name][0].grow(48.).has_point(point): key = name
    var sun := Vector2(sky.direction.x,sky.direction.y)
    if key in POOLS:
        var arc: Vector4 = POOLS[key]
        var center := Vector2(arc.x,arc.y)
        point = center+sun*Vector2(arc.z,arc.w)+(point-center).limit_length(145.)*.045
    elif area==HOLLOW:
        if point.x<1250.: point.x = 894.+sun.x*85.
        elif point.x>2070.: point.x = 2350.+sun.x*30.
    elif area=="village_bellhollow":
        # Keep the moving sky disc in the nearest open lane. Sample only a
        # sparse set of wet cells, avoiding reflections on hulls and masonry.
        var best := INF
        var from_sky := point
        for i in range(0,cells.size(),3):
            var n := cells[i]
            var q := origin+(Vector2(n%WIDTH,floori(n/float(WIDTH)))+Vector2(.5,.5))*pitch
            var d := from_sky.distance_squared_to(q)
            if d>=best: continue
            if stream(q+Vector2(13,0)).g==0 or stream(q-Vector2(13,0)).g==0: continue
            best=d
            var glint := q.lerp(from_sky,.17)
            point=glint if stream(glint).g>0. else q
    else:
        if area=="bandit_camp": point.y = clampf(point.y,1514.,1590.)
        var width := 64. if area=="orchard_row" else 29.
        point.x = channel(area,point.y)+width*sun.x
    return Vector4(point.x,point.y,light.z,light.w)
