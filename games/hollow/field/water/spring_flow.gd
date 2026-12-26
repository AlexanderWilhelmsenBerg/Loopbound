extends "res://field/water/shallow.gd"
## The shorter vertical pitch accounts for the oblique field camera.
const Cascade := preload("res://field/water/cascade.gd")
const STEP := Vector2(6,4)
const ORIGIN := Vector2(28,160)
const BOX := Vector4(ORIGIN.x,ORIGIN.y,STEP.x*WIDTH,STEP.y*HEIGHT)

var jets := PackedInt32Array()
var thrust := PackedVector2Array()
var pulse := PackedVector2Array()
var origins := PackedVector2Array()
var foam := PackedVector2Array()
var lifetime := PackedInt32Array()
var offsets := PackedInt32Array()

func _init(mask: Image,impact: Vector2) -> void:
    super()
    origin = ORIGIN
    pitch = STEP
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
    connect_cells()

func drive() -> void:
    var t := float(tick)/HZ
    var sway := Vector2(sin(t*3.7),cos(t*5.4))*.49
    # Resample the actual incoming momentum onto the fixed simulation clock.
    var phase := fposmod(t*Cascade.FPS,Cascade.IMPACT.size())
    var index := floori(phase)
    var power := lerpf(Cascade.IMPACT[index],Cascade.IMPACT[(index+1)%Cascade.IMPACT.size()],phase-index)*.001
    for n in jets.size():
        var i := jets[n]
        flux[i] += thrust[n]*faces[i]*(power+sway.dot(pulse[n]))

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

func reset_flow() -> void:
    super()
    foam = origins.duplicate()

func transport() -> void:
    for n in foam.size():
        if posmod(tick+offsets[n],lifetime[n])==0: foam[n] = origins[n]
        else: foam[n] += drift(foam[n])
