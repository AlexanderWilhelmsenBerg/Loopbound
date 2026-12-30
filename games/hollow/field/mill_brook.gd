extends "res://field/prop_kit.gd"
## Mill Brook runs south. The axle comes through the west wall and the
## blades dip into the brook, leaving the bridge upstream clear.
const Scenery := preload("res://field/scenery.gd")
const HUB := Vector3(-80,20,-14)
const BLADES := 16
const RATE := .94
var wheel: MeshInstance3D
var contact := Vector2.ZERO
var wakes: Array[Vector4] = []
var clock := 0.

func setup(houses: Node3D) -> void:
    var mill := houses.get_node("west-watermill_491") as MeshInstance3D
    wheel = MeshInstance3D.new()
    wheel.name = "Breastshot"
    wheel.mesh = paddle_wheel()
    wheel.position = HUB
    mill.add_child(wheel)
    # The mapped splash point is independent of the angle of the facade.
    contact = Vector2(mill.position.x+HUB.x*mill.scale.x,mill.position.z+HUB.z*mill.scale.z*.64)

func seat_wheel() -> void:
    # The mill sits above the cut. Hang the wheel below its overhang
    # with the lowest paddle just immersed, independent of roof pitch.
    wheel.global_position = Vector3(contact.x,20.*wheel.get_parent_node_3d().scale.y,contact.y)

func paddle_wheel() -> ArrayMesh:
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    # Oak axle, iron collars and two pegged rims. Each blade has a
    # dark, wet outer face with a narrow strip of exposed end grain.
    block(15,0,0,54,5,5,WOOD[2])
    for side in [-1.,1.]:
        block(side*9,0,0,4,8,8,IRON)
        block(side*11,0,0,1,3,3,GOLD)
    for i in BLADES:
        var turn := Basis(Vector3.RIGHT,i*TAU/BLADES)
        cuboid(turn.y*18,Vector3(17,5,1.8),WOOD[2+i%2],turn)
        cuboid(turn.y*20.6,Vector3(17.4,1,2.2),WOOD[1],turn)
        cuboid(turn.y*20.6+turn.z,Vector3(16,.9,.6),WOOD[4],turn)
        for side in [-1.,1.]:
            var rim := Vector3(side*8,0,0)
            if i%2==0:
                cuboid(rim+turn.y*10,Vector3(2.5,17,2.3),WOOD[2],turn)
            cuboid(rim+turn.y*18.5,Vector3(3,3.3,7.7),WOOD[3],turn)
            cuboid(rim+turn.y*20,Vector3(3.4,.85,8.1),IRON,turn)
            cuboid(rim*1.2+turn.y*18.4,Vector3(.8,1.3,1.3),GOLD,turn)
    st.index()
    return st.commit()

func follow(scenery: Scenery,bounds: Rect2,t: float) -> void:
    clock = t
    if not wheel.material_override: wheel.material_override = scenery.materials[0]
    if bounds.grow(110).has_point(contact): wheel.rotation.x = -t*RATE
    wakes.clear()
    if not bounds.intersects(Rect2(150,3160,290,230)): return
    # Keep the hand-built clinker hulls, oars and pitch in the quay
    # shader. The moorings let each boat drift a few pixels independently.
    for i in scenery.live:
        var part: Array = scenery.props[i]
        if part[0]!="skiff": continue
        var boat: MeshInstance3D = scenery.live[i]
        var phase := t*1.37+float(part[1])
        var x := float(part[1])+sin(phase*.63)*3.8
        var y := float(part[2])+sin(phase)*2.3+sin(phase*.53)*1.25
        boat.position = Vector3(x,0,y)
        wakes.append(Vector4(x,y,part[3],-part[4]))

const BellView := preload("res://field/bell_view.gd")

func draw(canvas: Node2D,bounds: Rect2,slope: BellView = null) -> void:
    for wake in wakes:
        for i in 25:
            var u := i/12.-1.
            var age := fposmod(clock*.81+i*.37+wake.x,1.)
            var local := Vector2(u*61.,(1.-u*u)*15.+age*7.).rotated(wake.w)
            var p := Vector2(wake.x,wake.y)+local*wake.z
            if slope: p = slope.at_height(p,0.)
            canvas.draw_rect(Rect2(p.round(),Vector2(2+i%4,1)),Color(.64,.95,.87,.63*(1.-age)))
    if not bounds.grow(86).has_point(contact): return
    # Each rising blade sheds a short burst. The downstream crests
    # lengthen, break into flecks and disappear before the bend.
    var beat := clock*BLADES*RATE/TAU
    for i in 44:
        var life := fposmod(beat*.25+i*.757,1.)
        var lateral := sin(i*2.79)*(13.+life*5.)
        var p := contact+Vector2(lateral,3.+life*55.)
        if slope: p = slope.at_height(p,0.)
        if i%3==0: p.y -= sin(life*PI)*16.
        var glint := Color(.8,.99,.95,.84*(1.-life))
        canvas.draw_rect(Rect2(p.round(),Vector2(2+i%4,1+i%2)),glint)
