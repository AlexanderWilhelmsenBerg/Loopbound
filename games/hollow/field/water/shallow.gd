extends RefCounted
## Linear shallow water. Each wet cell shares east and south fluxes
## with its neighbours. Both renderers sample the same packed texture.
const WIDTH := 50
const HEIGHT := 42
const COUNT := WIDTH*HEIGHT
const HZ := 30
const COURANT := .54 # wave speed in cells per tick, below 1/sqrt(2)
const VISCOSITY := .075
const WARMUP := 24

var cells := PackedInt32Array()
var wet := PackedByteArray()
var faces := PackedVector2Array()
var level := PackedFloat32Array()
var flux := PackedVector2Array()
var next := PackedVector2Array()
var tick := -1
var field := Image.create(WIDTH,HEIGHT,false,Image.FORMAT_RGBA8)
var texture: ImageTexture
var origin := Vector2.ZERO
var pitch := Vector2.ONE

func _init() -> void:
    level.resize(COUNT)
    faces.resize(COUNT)
    flux.resize(COUNT)
    next.resize(COUNT)
    wet.resize(COUNT)
    field.fill(Color(.5,.5,.5,0.))
    texture = ImageTexture.create_from_image(field)

func connect_cells() -> void:
    for i in cells:
        faces[i] = Vector2(wet[i+1],wet[i+WIDTH])

func drive() -> void:
    pass

func transport() -> void:
    pass

func reset_flow() -> void:
    flux.fill(Vector2.ZERO)
    level.fill(0.)

func step(forced: bool) -> void:
    tick += 1
    if forced: drive()
    for i in cells:
        var pressure := Vector2(level[i]-level[i+1],level[i]-level[i+WIDTH])
        var spread := flux[i-1]+flux[i+1]+flux[i-WIDTH]+flux[i+WIDTH]-4.*flux[i]
        # No flux crosses a solid face. Pressure sends waves back from rocks.
        next[i] = (flux[i]*.982+pressure*COURANT+spread*VISCOSITY)*faces[i]
    var swap := flux
    flux = next
    next = swap
    for i in cells:
        var outgoing := flux[i].x-flux[i-1].x+flux[i].y-flux[i-WIDTH].y
        level[i] = level[i]*.996-outgoing*COURANT

func disturb(point: Vector2,strength: float) -> void:
    # Deposit radial momentum on the open faces around the contact. Spreading
    # the kick over a few cells produces a coherent outward wave.
    var center := (point-origin)/pitch
    for y in range(maxi(1,int(center.y)-3),mini(HEIGHT-1,int(center.y)+4)):
        for x in range(maxi(1,int(center.x)-3),mini(WIDTH-1,int(center.x)+4)):
            var i := y*WIDTH+x
            var east := Vector2(x+1.,y+.5)-center
            var south := Vector2(x+.5,y+1.)-center
            var kick := Vector2(east.x*exp(-.45*east.length_squared()),
                                south.y*exp(-.45*south.length_squared()))
            flux[i] += kick*faces[i]*strength*.68

func velocity(i: int) -> Vector2:
    return .5*(flux[i]+Vector2(flux[i-1].x,flux[i-WIDTH].y))

func advance(t: float,rings: PackedVector4Array,corner: Vector2) -> bool:
    var target := floori(t*HZ+.00001)
    if tick==target: return false
    # Off camera the water sleeps. Rebuild a short lead-in after a camera
    # cut or rewind instead of processing the whole time spent elsewhere.
    if tick<0 or tick>target or target-tick>WARMUP:
        reset_flow()
        tick = target-WARMUP
    while tick<target:
        for ring in rings:
            if ring.w>0. and floori(ring.z*HZ+.00001)==tick:
                disturb(Vector2(ring.x,ring.y)-corner,ring.w)
        step(true)
        transport()
    upload()
    return true

func upload() -> void:
    for i in cells:
        var v := velocity(i)
        field.set_pixel(i%WIDTH,floori(float(i)/WIDTH),Color(.5+v.x*.48,.5+v.y*.48,.5+level[i]*.33,1.))
    texture.update(field)
