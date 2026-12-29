extends "res://field/prop_kit.gd"
## Deck coordinates use plan pixels. The walkable top is at zero and
## the piles go through it down to the moving water at the front edge.
const OAK := [0x885439,0x9b6240,0xac7247,0x965d39,0xb17a50,0x945c3c,0xa06643]
const TAR := 0x372531
const SHADE := 0x573137
const GILT := 0xdd9753

func assemble(part: Array) -> ArrayMesh:
    var kind: String = part[0]
    var w: float = part[3] if kind=="pier" else 0.
    var d: float = part[4] if kind=="pier" else 0.
    rng.seed = 8719+int(w)
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    # UV2 flags describe hull motion and plank grain direction.
    st.set_uv2(Vector2(1. if kind=="skiff" else 0.,1. if d>w else 0.))
    match kind:
        "pier": landing(w,d,part[1],part[5])
        "bollard": piling(part[3])
        "mooring": rail_rope(part[1],part[3])
        "skiff": skiff()
    st.index()
    return st.commit()

# Header, recessed main beams and individually sawn boards. Change grain
# direction at the join between the apron and the two river fingers.
func landing(w: float,d: float,center: float,bents: Array) -> void:
    var apron := d>w
    var length := w if apron else d
    var across := d if apron else w
    var count := roundi(across/13.)
    var pitch := across/count
    block(0,-5,0,w-2,2,d-2,TAR)
    for side in [-1.,1.]:
        block(0,-8.2,side*(d*.5-4.),w-3,6.8,6,0x623634)
        block(0,-10.9,side*(d*.5-4.),w-2,1.6,6.6,TAR)
        block(side*(w*.5-4.),-8.3,0,6,7,d-3,0x4d3030)
    for i in count:
        var a := pitch*(i+.5)-across*.5
        var top := rng.randf_range(-.25,0.)
        var end := length*.5-rng.randf_range(.1,1.6)
        var ink: int = OAK[rng.randi_range(0,OAK.size()-1)]
        if apron:
            var joint := float([-47,23,64,-12,46,-66][i%6])
            block((joint-end)*.5,top-2.4,a,end+joint-.8,4.8,pitch-.95,ink)
            block((joint+end)*.5,top-2.4,a,end-joint-.8,4.8,pitch-.95,OAK[(i+1)%7])
            block(0,top+.03,a-pitch*.5+1.1,2.*end-1.,.22,1.05,0xd59b67)
            block(0,top+.08,a+pitch*.5-.7,2.*end-1.,.23,1.42,0x4a2e2e)
            for x in [-end+5.,joint-3.,joint+3.,end-5.]:
                block(x,top+.24,a+2.,1.65,.48,1.75,TAR)
        else:
            block(a,top-2.4,0,pitch-.95,4.8,2.*end,ink)
            block(a-pitch*.5+1.,top,-.1,1.05,.27,2.*end-1.,0xd29155)
            block(a+pitch*.5-.9,top+.1,0,1.1,.26,2.*end-1.,0x593531)
            block(a,top-.5,end,pitch-1.5,.9,.48,0xc17c48)
            for side in [-1.,1.]:
                block(a-2.,top+.25,(end-5.)*side,1.8,.5,1.8,TAR)
                block(a+2.,top+.25,(end-5.)*side,1.6,.5,1.6,TAR)
    if apron: return
    # Knee braces tenoned into each piling just below the main beam.
    for x in bents:
        var local: float = x-center
        for side in [-1.,1.]:
            var tip: float = local+side*22.
            if absf(tip)>w*.5: continue
            var edge := d*.5-5.
            beam(Vector3(local,-29,edge),Vector3(tip,-9,edge),5,6,0x764232)
            block(tip,-8.4,edge+4.,2,2,1,IRON)

func piling(drop: float) -> void:
    # Continuous staves, end grain, iron collars and rope turns, with a
    # band of wet timber at the foot. The waterline is below the braces.
    for i in 12:
        var turn := Basis(Vector3.UP,i*TAU/12.)
        var r := turn.z*7.
        cuboid(r+Vector3.UP*(21.-drop)*.5,Vector3(3.95,21.+drop,1.4),OAK[i%7],turn)
        if drop>20.:
            cuboid(r+Vector3.DOWN*(drop-4.),Vector3(4.2,8.,1.7),0x406465,turn)
        for h in [16.,3.,-15.]:
            if h< -drop: continue
            cuboid(r+turn.z*.4+Vector3.UP*h,Vector3(4.6,2.9,2.1),0x43303a,turn)
        for h in [7.,9.,11.]:
            cuboid(r+turn.z*.85+Vector3.UP*h,Vector3(4.7,1.65,2.3),0xda9b58 if i%2 else 0xb37243,turn)
        var top := Vector3.UP*21.
        var a := turn.z
        var b := Basis(Vector3.UP,(i+1)*TAU/12.).z
        face(top,top+a*7.65,top+b*7.65,top,0x955434)
        face(top+a*5.8,top+a*7.4,top+b*7.4,top+b*5.8,GILT)
    block(0,21.2,0,5,.5,2,0x62322c)
    if drop>20.:
        # Short arcs catch light at the waterline. This detail shares the
        # pile's frame so it stays attached when the player changes banks.
        st.set_uv2(Vector2(2.,0.))
        for j in 13:
            if j in [3,8,10]: continue
            var a := j*PI/13.
            var b := a+PI/13.
            var p := Vector3(cos(a)*11.,-drop,sin(a)*5.+3.)
            var q := Vector3(cos(b)*11.,-drop,sin(b)*5.+3.)
            face(p,q,q+Vector3.BACK*1.6,p+Vector3.BACK*1.6,0xa1ece0)

func rail_rope(center: float,anchors: Array) -> void:
    var span := PackedFloat32Array()
    for x in anchors: span.append(x-center)
    for j in span.size()-1:
        for i in 10:
            var a := i*.1
            var b := a+.1
            beam(Vector3(lerpf(span[j],span[j+1],a),10.-7.*sin(PI*a),0),
                 Vector3(lerpf(span[j],span[j+1],b),10.-7.*sin(PI*b),0),2.,2.,ROPE)

func skiff() -> void:
    # Sweep a curved clinker hull, leaving an open cockpit below the thwarts.
    for i in 20:
        var a := station(i)
        var b := station(i+1)
        for s in [-1.,1.]:
            var u := Vector3(a.x,0,s*a.z*.74)
            var v := Vector3(b.x,0,s*b.z*.74)
            var p := Vector3(a.x,a.y,s*a.z)
            var q := Vector3(b.x,b.y,s*b.z)
            face(u,v,q,p,0x78412d if s>0. else 0x4e292b)
            face(p,q,q-Vector3.UP*2.,p-Vector3.UP*2.,0xc48242)
            face(u,v,v+Vector3.UP*2.,u+Vector3.UP*2.,TAR)
            face(p,q,q-Vector3.BACK*2.4*s,p-Vector3.BACK*2.4*s,GILT)
        face(Vector3(a.x,1,-a.z*.8),Vector3(a.x,1,a.z*.8),
            Vector3(b.x,1,b.z*.8),Vector3(b.x,1,-b.z*.8),SHADE if i%2 else 0x4f2b2b)
    for x in [-35,0,35]:
        block(x,9,0,8,3,24 if x else 32,0xaa6440)
    var yaw := Basis(Vector3.UP,.24)
    cuboid(Vector3(0,13,0),Vector3(88,2,2.2),0xe0a165,yaw)
    cuboid(Vector3(46,13,-11),Vector3(17,2,5),0xc57c3b,yaw)

func station(i: int) -> Vector3:
    var t := (i-10)*.1
    return Vector3(64*t,9.+5.*pow(t,4.),17.5*(1.-t*t)+1.5)
