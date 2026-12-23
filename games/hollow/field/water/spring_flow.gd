extends RefCounted
## Linear shallow water in the spring's local pixel coordinates. Each wet
## cell stores its height and shares its east and south fluxes with neighbours.
## The shorter vertical pitch accounts for the oblique field camera.
const Cascade := preload("res://field/water/cascade.gd")
const STEP := Vector2(6,4)
const ORIGIN := Vector2(28,160)
const WIDTH := 50
const HEIGHT := 42
const COUNT := WIDTH*HEIGHT
const BOX := Vector4(ORIGIN.x,ORIGIN.y,STEP.x*WIDTH,STEP.y*HEIGHT)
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
var jets := PackedInt32Array()
var thrust := PackedVector2Array()
var pulse := PackedVector2Array()
var tick := -1
var field := Image.create(WIDTH,HEIGHT,false,Image.FORMAT_RGBA8)
var texture: ImageTexture
var origins := PackedVector2Array()
var foam := PackedVector2Array()
var lifetime := PackedInt32Array()
var offsets := PackedInt32Array()

func _init(mask: Image,impact: Vector2) -> void:
    level.resize(COUNT)
    faces.resize(COUNT)
    flux.resize(COUNT)
    next.resize(COUNT)
    wet.resize(COUNT)
    # Leave a dry, one-cell border so all neighbour reads stay in bounds.
    for y in range(1,HEIGHT-1):
        for x in range(1,WIDTH-1):
            var point := ORIGIN+(Vector2(x,y)+Vector2(.5,.5))*STEP
            if mask.get_pixelv(Vector2i(point)).r<=0.: continue
            var i := y*WIDTH+x
            wet[i] = 1
            cells.append(i)
            # A narrow impact jet and a spreading fan of aerated water.
            # Force momentum, not volume, so a closed basin never fills up.
            var d := (point-impact)/STEP
            var fan := exp(-pow(d.y-2.6-.19*absf(d.x),2)*.104-d.x*d.x*.009)
            var core := exp(-pow(d.x+.47*d.y,2)*.069-d.y*d.y*.009)
            if maxf(fan,core)<.005: continue
            jets.append(i)
            thrust.append(Vector2(.112*tanh(d.x*.3)*fan-.035*core,.071*core+.026*fan))
            pulse.append(Vector2(sin(d.x*.46),cos(d.x*.46)))
    for i in cells:
        faces[i] = Vector2(wet[i+1],wet[i+WIDTH])
    field.fill(Color(.5,.5,.5,0.))
    texture = ImageTexture.create_from_image(field)

func step(waterfall: bool) -> void:
    tick += 1
    if waterfall:
        var t := float(tick)/HZ
        var sway := Vector2(sin(t*3.7),cos(t*5.4))*.49
        # Resample the actual incoming momentum onto the fixed simulation clock.
        var phase := fposmod(t*Cascade.FPS,Cascade.IMPACT.size())
        var index := floori(phase)
        var power := lerpf(Cascade.IMPACT[index],Cascade.IMPACT[(index+1)%Cascade.IMPACT.size()],phase-index)*.001
        for n in jets.size():
            var i := jets[n]
            flux[i] += thrust[n]*faces[i]*(power+sway.dot(pulse[n]))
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
    # Deposit radial momentum on the open faces around the flask. Spreading
    # the kick over a few cells produces a coherent outward wave.
    var center := (point-ORIGIN)/STEP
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

func cell_at(point: Vector2) -> int:
    var cell := Vector2i(((point-ORIGIN)/STEP).floor())
    return cell.y*WIDTH+cell.x

func add_foam(point: Vector2,seed: Vector4) -> void:
    # A narrow strip of rock can cut through an emitter cell.
    while wet[cell_at(point)]==0 and point.y<ORIGIN.y+STEP.y*(HEIGHT-2):
        point.y+=STEP.y
    origins.append(point)
    foam.append(point)
    lifetime.append(roundi((2.1+seed.z*2.6)*HZ))
    offsets.append(roundi(seed.w*lifetime[-1]))

func age(n: int) -> float:
    return float(posmod(tick+offsets[n],lifetime[n]))/lifetime[n]

# Interpolate between the two faces on each axis. A blocked face has zero
# speed, so a tracer approaches the bank tangentially and cannot cross it.
func drift(point: Vector2) -> Vector2:
    var grid := (point-ORIGIN)/STEP
    var cell := grid.floor()
    var i := int(cell.y)*WIDTH+int(cell.x)
    var v := Vector2(lerpf(flux[i-1].x,flux[i].x,grid.x-cell.x),
                     lerpf(flux[i-WIDTH].y,flux[i].y,grid.y-cell.y))
    var delta := v.limit_length(1.)*STEP*.56
    # Both axial neighbours may be open while their shared corner is
    # solid. Slide along the stronger component in that case.
    if wet[cell_at(point+delta)]==0:
        if absf(v.x)>=absf(v.y): delta.y = 0.
        else: delta.x = 0.
        if wet[cell_at(point+delta)]==0: return Vector2.ZERO
    return delta

func advance(t: float,rings: PackedVector4Array,corner: Vector2) -> bool:
    var target := floori(t*HZ+.00001)
    if tick==target: return false
    # Off camera the pool sleeps. Rebuild a short lead-in after a camera
    # cut or rewind instead of processing the whole time spent elsewhere.
    if tick<0 or tick>target or target-tick>WARMUP:
        flux.fill(Vector2.ZERO)
        level.fill(0.)
        foam = origins.duplicate()
        tick = target-WARMUP
    while tick<target:
        for ring in rings:
            if ring.w>0. and floori(ring.z*HZ+.00001)==tick:
                disturb(Vector2(ring.x,ring.y)-corner,ring.w)
        step(true)
        for n in foam.size():
            if posmod(tick+offsets[n],lifetime[n])==0: foam[n] = origins[n]
            else: foam[n] += drift(foam[n])
    for i in cells:
        var v := velocity(i)
        field.set_pixel(i%WIDTH,floori(float(i)/WIDTH),Color(.5+v.x*.48,.5+v.y*.48,.5+level[i]*.33,1.))
    texture.update(field)
    return true
