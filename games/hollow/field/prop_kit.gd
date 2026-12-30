extends RefCounted
## A small, instanced, solid timber kit. Local units are field pixels. Positive
## Y grows up, +Z faces the lane. Each recipe is built once per distinct size.
const WOOD := [0x39202b,0x5d3029,0x85442d,0xb16539,0xd88c47,0xf2b969]
const IRON := 0x373343
const GOLD := 0xffca66
const ROPE := 0xd7a463
var mycology := 0
var st := SurfaceTool.new()
var rng := RandomNumberGenerator.new()

func face(a: Vector3,b: Vector3,c: Vector3,d: Vector3,ink: int,k := 1.) -> void:
    var col := Color.hex((ink<<8)|255)
    st.set_color(Color(col.r*k,col.g*k,col.b*k))
    for p in [a,b,c,a,c,d]: st.add_vertex(p)

func cuboid(p: Vector3,s: Vector3,ink: int,basis := Basis.IDENTITY) -> void:
    var u := basis.x*s.x*.5
    var v := basis.y*s.y*.5
    var w := basis.z*s.z*.5
    face(p-u-v+w,p+u-v+w,p+u+v+w,p-u+v+w,ink)
    face(p+u-v-w,p-u-v-w,p-u+v-w,p+u+v-w,ink,.79)
    face(p-u-v-w,p-u-v+w,p-u+v+w,p-u+v-w,ink,.83)
    face(p+u-v+w,p+u-v-w,p+u+v-w,p+u+v+w,ink,.65)
    face(p-u+v+w,p+u+v+w,p+u+v-w,p-u+v-w,ink,1.22)
    face(p-u-v-w,p+u-v-w,p+u-v+w,p-u-v+w,ink,.51)

func block(x: float,y: float,z: float,w: float,h: float,d: float,c: int) -> void:
    cuboid(Vector3(x,y,z),Vector3(w,h,d),c)

func beam(a: Vector3,b: Vector3,w: float,d: float,c: int) -> void:
    var tangent := (b-a).normalized()
    var across := tangent.cross(Vector3.BACK).normalized()
    cuboid((a+b)*.5,Vector3(w,a.distance_to(b),d),c,Basis(across,tangent,across.cross(tangent)))

func board(x: float,y: float,z: float,w: float,h: float,d: float,shade := 3) -> void:
    block(x,y,z,w,h,d,WOOD[shade])
    block(x,y+h*.5-.55,z+d*.5,w,1,.6,WOOD[shade+1])
    block(x,y-h*.5+.4,z+d*.5,w,.9,.4,WOOD[1])
    for i in int(w/9):
        var len := rng.randf_range(2,w*.27)
        var a := rng.randf_range(-1,1)*(w-len)*.5
        block(x+a,y+rng.randf_range(-.32,.32)*h,z+d*.5+.06,len,.79,.18,WOOD[shade+1 if i%2 else shade-1])

func bench() -> void:
    # Mortised trestles, curved cheeks, raked back, three separate seat
    # boards with exposed end grain and a pierced sun on the centre splat.
    for side in [-1,1]:
        var x: float = 24*side
        for z in [-14.,-2.]:
            beam(Vector3(x+2*side,1,z),Vector3(x,17,z),5,5,WOOD[2])
            block(x+2*side,2,z,7,3,6,WOOD[1])
        block(x,13,-8,6,5,21,WOOD[2])
        block(x,23,-2,4,10,4,WOOD[2])
        block(x,27,-9,6,2.6,21,WOOD[4])
        cuboid(Vector3(x,29,-17),Vector3(5,32,4),WOOD[2],Basis(Vector3.RIGHT,-.16))
        block(x,45,-19,6,2,6,WOOD[4])
        block(x,47,-19,3,2,3,GOLD)
    board(0,8,-8,51,3,3,1)
    for i in 3:
        board(0,17,-15+i*6,61,3.4,5.6,3+i%2)
        for x in [-24,24]:
            block(x,19,-15+i*6,2,.6,2,IRON)
    for x in [-15,-10,10,15]:
        cuboid(Vector3(x,32,-17),Vector3(3,16,2.5),WOOD[3],Basis(Vector3.RIGHT,-.16))
    board(0,26,-15,51,4,3,2)
    board(0,39,-17,55,6,3,3)
    for side in [-1,1]:
        beam(Vector3(0,45,-17),Vector3(side*25,42,-17),3,4,WOOD[4])
        for y in [26,39]: block(24*side,y,-13,2,2,1,IRON)
    for radius in [10,7,4]:
        cuboid(Vector3(0,36,-12-radius*.24),Vector3(radius,radius,2),{10:WOOD[1],7:GOLD,4:0x9d422a}[radius],Basis(Vector3.BACK,PI*.25))

func post(x: float,h: float,w: float) -> void:
    block(x,h*.5,0,w,h,w,WOOD[2])
    block(x-w*.26,h*.5,w*.5,1,h-1,.8,WOOD[4])
    block(x,h,0,w+2,2,w+2,WOOD[4])
    for y in [3,h-5]:
        block(x,y,0,w+1,3,w+1,IRON)
        block(x,y,w*.5+1,2,1.5,1,GOLD)

func waymark(kind: String) -> void:
    post(0,58,7)
    if kind=="sign":
        for s in [1,-1]:
            var y: float = 37.+s*9
            board(-s*2,y,5,44,14,4,3 if s>0 else 2)
            for i in 7:
                block(s*(20+i),y,5,1.1,14-i*2,4,WOOD[3 if s>0 else 2])
            block(s*6,y,7.4,18,2,1,GOLD)
            for j in [-1,1]:
                beam(Vector3(15*s,y,8),Vector3(9*s,y+j*4,8),1.7,1,GOLD)
            for x in [-20,-16]: block(x*s,y,7.5,2,2,1,IRON)
        return
    board(-15,55,0,42,4,5,2)
    beam(Vector3(-3,42,0),Vector3(-16,55,0),3,3,WOOD[2])
    for x in [-29,-16]: block(x,50,0,1.6,9,1.6,IRON)
    if kind=="lantern-post":
        block(-22,39,0,12,13,11,0xffdb77)
        for x in [-28,-16]: block(x,39,6,2,14,2,IRON)
        for h in [31,46]: block(-22,h,0,17,3,16,IRON)
        block(-22,39,6,2,12,1,0xffffbd)
        block(-22,48,0,10,3,10,WOOD[1])
        return
    var inn := kind=="inn"
    for i in 13:
        var span := 13.-maxf(0,i-7)*(1 if inn else 2)
        block(-22,46-i*2,0,span*2,2,4,GOLD)
        block(-22,46-i*2,2,span*2-3,2,1,0x8e3432 if inn else 0x274968)
    if inn:
        for i in 8: block(-22,40-i*1.5,3,9+maxi(0,i-4)*2,2,1,GOLD)
        block(-22,29,3,18,2,2,GOLD)
        block(-22,26,3,3,3,1,GOLD)
    else:
        block(-22,35,3,3,17,2,GOLD)
        block(-22,38,3,13,3,2,GOLD)

func barrel() -> void:
    var r := 13.
    var h := 31.
    for i in 12:
        var a := TAU*i/12.
        var turn := Basis(Vector3.UP,a)
        var rim := turn.z*r-Vector3.BACK*r*.65
        cuboid(rim+Vector3.UP*h*.5,Vector3(r*.51,h,3),WOOD[2+i%3],turn)
        for y in [5.,h-5.]:
            cuboid(rim+turn.z*2+Vector3.UP*y,Vector3((r+2)*.54,3,1.5),IRON,turn)
        face(Vector3(0,h,-r*.65),rim+Vector3.UP*h,rim+turn.x*r*.62+Vector3.UP*h,Vector3(0,h,-r*.65),WOOD[4])
    block(0,h,-r*.65,r*1.4,.8,1,WOOD[1])

# Sweep oval sections from the chest to the rump, narrowing into the
# withers behind the mane. Each row is longitudinal X, centre Y, radii Y/Z.
func sections(rows: Array,ink: int) -> void:
    var previous: Array[Vector3] = []
    for row in rows:
        var ring: Array[Vector3] = []
        for i in 12:
            var a := i*TAU/12.
            ring.append(Vector3(row[0],row[1]+row[2]*cos(a),-9+row[3]*sin(a)))
        if not previous.is_empty():
            for i in 12:
                var j := (i+1)%12
                face(previous[i],ring[i],ring[j],previous[j],ink,.92+.24*cos((i+.5)*TAU/12.))
        previous = ring

func horse(grey: bool) -> void:
    var coat := 0xb99c83 if grey else 0x904329
    var dark := 0x51414a if grey else 0x3b2030
    var light := 0xe5d6b6 if grey else 0xc8703e
    for s in [-1,1]:
        var z: float = s*6.-9.
        for end in [-1,1]:
            var x: float = end*18.+s*3.
            var knee: float = x+end*3.
            beam(Vector3(x,32,z),Vector3(knee,15,z),6,6,coat)
            beam(Vector3(knee,16,z),Vector3(x+s*3,3,z),3.5,4,dark)
            block(x+s*3,6,z,5,6,5,0xedd8b1)
            block(x+s*3-1,2,z,7,4,6,IRON)
            block(knee,16,z,5,4,6,coat)
    # Faceted barrel, chest and haunches.
    sections([[-29,34,0,0],[-26,34,9,7],[-20,34,14,11],[-13,35,13,12],
        [-5,34,11,10],[5,34,11,10],[14,34,13,11],[21,34,13,10],[26,34,9,7],[29,35,0,0]],coat)
    beam(Vector3(-18,36,-9),Vector3(-28,56,-9),14,14,coat)
    sections([[-44,46,0,0],[-40,47,5,5],[-35,52,6,6],[-30,55,9,8],[-23,55,7,7],[-21,55,0,0]],coat)
    sections([[-46,45,0,0],[-44,45,4,5],[-40,45,5,6],[-38,46,4,6],[-37,46,0,0]],dark)
    for z in [-13,-4]:
        beam(Vector3(-28,58,z),Vector3(-31,68,z),4,4,dark)
    for i in 6:
        beam(Vector3(-26+i*2.4,63-i*3,-6),Vector3(-23+i*2.4,55-i*3,-4),5,9,dark)
        beam(Vector3(23+i*.85,42-i*.2,-9),Vector3(28+i*1.6,14+i,-8),4,7,dark)
    block(-33,54,-1,3,3,2,0x231927)
    block(-34,55,0,1,1,1,0xffebac)
    beam(Vector3(-39,51,-1),Vector3(-35,44,-1),2,2,ROPE)
    beam(Vector3(-36,48,-1),Vector3(-26,57,-1),1.5,2,WOOD[1])
    beam(Vector3(-36,46,0),Vector3(-18,30,2),1,1,WOOD[1])
    beam(Vector3(-18,30,2),Vector3(-7,44,2),1,1,WOOD[1])
    block(0,40,-9,23,12,23,0x286478 if grey else 0x8b2631)
    block(0,34,3,23,2,2,GOLD)
    block(0,46,-9,19,5,19,WOOD[1])
    block(1,39,4,3,15,1,WOOD[2])
    block(1,30,4,7,3,2,ROPE)
    block(-39,52,-7,4,4,8,light)
    # Forelock, browband and saddle rolls pick up the stable colours.
    block(-31,59,-9,4,4,14,dark)
    block(-33,57,-2,2,2,3,light)
    for x in [-8,8]: block(x,49,-9,5,4,18,WOOD[2])
    for x in [-9,-6,6,9]: block(x,37,3,2,2,2,GOLD)
    for i in 4:
        block(11+i*2,41-i,1.3,2,2,1,light)
        beam(Vector3(25+i*2,32,-4),Vector3(29+i*2.5,15+i*2,-3),1.5,2,WOOD[1])

func grain() -> void:
    # Tufts have blade faces on two axes and a two-tone ear on every stalk.
    for i in 132:
        var base := Vector3(rng.randf_range(-28,28),0,rng.randf_range(-33,33))
        var h := rng.randf_range(23,43)
        var p := base+Vector3(rng.randf_range(-3,3),h,0)
        var u := Vector3.RIGHT*.75
        var v := Vector3.UP
        face(base-u,base+u,p+u,p-u,0xc58b34)
        for side in [-1,1]:
            var bud := base.lerp(p,.46)
            var end := bud+Vector3(6*side,10,4*side)
            face(bud-u,bud+u,end,end+Vector3.DOWN*4,[0xd89826,0xf1b635,0x99932c][i%3])
        var ear := p+Vector3(1,7,0)
        face(p-u*2,p+u*2,ear+u,ear-u,[0xf5b839,0xffda57,0xf8c442,0xd78b27][i%4])
        face(p-Vector3.BACK*2,p+Vector3.BACK*2,ear+v*2,ear,0xffdf75)
        face(ear-u*2,ear+u,ear+v*2,ear+v*3,0xffeb93)

func moss() -> void:
    # Dappled ground beneath both the painted and modelled caps.
    for j in 39:
        var x := rng.randf_range(-20.,20.)
        var z := rng.randf_range(-7.,7.)*(1.-absf(x)*.038)
        var h := rng.randf_range(.8,2.2)
        block(x,h*.5,z,rng.randf_range(2.,5.),h,rng.randf_range(2.,4.),
            [0x354c29,0x506929,0x638435,0x385d39][j%4])
        if j%5==0: block(x-1.,h,z,1.6,1.,1.8,0xc1cc51)

func copse(umber: bool) -> void:
    moss()
    for j in 4:
        var x: float = [-8,6,15,-14][j]
        var h: float = [14,10,7,6][j]
        var z: float = [-1,2,3,5][j]
        block(x,h*.47,z-.4,4.5,h,3,0x4c3033)
        block(x,h*.47,z+.8,3,h,3,0xffde9d)
        block(x,h-1,z,h*.83,2,h*.77,0xffdeb2)
        for i in 3:
            var w := h*(1.06-i*.25)
            var ink: int = [0x8d3324,0xe55128,0xff9954][i] if not umber else [0x733824,0xb96930,0xf1af5b][i]
            if mycology<2: ink = [0x5e5867,0x948f99,0xcac5c6][i]
            for seg in 10:
                var a := TAU*seg/10
                var b := TAU*(seg+1)/10
                var centre := Vector3(x,h+i*1.66,z)
                var u := Vector3(cos(a),0,sin(a))
                var v := Vector3(cos(b),0,sin(b))
                var tip := centre+Vector3.UP*1.7
                var r := w*.53
                var top := 0. if i==2 else r-h*.1325
                face(centre+r*u,centre+r*v,tip+top*v,tip+top*u,ink,.88+.14*sin(a))
        if mycology>=1:
            block(x-2,h+3,z+1,2,1,2,0xffebb5)
            block(x+2,h+1,z+h*.4,1.5,1.5,1,0xffedba)

# Exposed shelves with a broken crown and lichens. Model at 64 by 48,
# then vary their proportions at the heel instead of scaling the texture.
func outcrop() -> void:
    const BASALT := [0x293443,0x354352,0x48536a,0x5f6876,0x777e83,0x939795,0xadaf9b]
    const MOSS := [0x315236,0x4b7438,0x70963c,0x9fbb47,0xc1cf52]
    for chunk in 3:
        var anchor: Vector3 = [Vector3(-4,0,-15),Vector3(17,0,-8),Vector3(-19,0,-4)][chunk]
        var radius: float = [25,15,12][chunk]
        var height: float = [46,30,21][chunk]
        var ring: Array[Vector3] = []
        for i in 8:
            var angle := i*TAU/8.+.29
            ring.append(Vector3(cos(angle),0,sin(angle)*.75)*radius*rng.randf_range(.89,1.09))
        var base := ring.duplicate()
        for course in 5:
            var crown: Array[Vector3] = []
            for i in 8:
                var v: Vector3 = ring[i]*[.94,.84,.88,.71,.62][course]
                v.x -= course*.9
                v.y = height*[.35,.42,.48,.89,1.][course]+ring[i].x*.13+rng.randf_range(-1.4,1.4)
                crown.append(v)
            for i in 8:
                var j := (i+1)%8
                var tint: int = BASALT[clampi([2,4,1,3,5][course]+rng.randi_range(-1,1),0,6)]
                if course==4 and i%3: tint=MOSS[1+i%2]
                face(anchor+base[i],anchor+base[j],anchor+crown[j],anchor+crown[i],tint)
                if course==4:
                    var tip := anchor+Vector3(0,height+1,0)
                    face(anchor+crown[i],anchor+crown[j],tip,tip,MOSS[2+i%3] if i%4 else BASALT[6])
            base = crown
        for i in 15:
            var x := rng.randf_range(-.53,.26)*radius
            var z := rng.randf_range(-.25,.42)*radius
            var sprig := anchor+Vector3(x,height+1+x*.13,z)
            cuboid(sprig,Vector3(4,3,4),MOSS[rng.randi_range(1,4)])
            if i%4==1:
                for side in [-1,1]:
                    var leaf := sprig+Vector3(4*side,rng.randf_range(4,9),0)
                    face(sprig,leaf+Vector3.LEFT,leaf+Vector3.UP,leaf+Vector3.RIGHT,MOSS[3+i%2])

# Plan Y already includes the visible risers. Solve for the remaining
# run in local Z so both shoe plates land exactly on the painted nosings.
static func stair_axis(span: float, drop: float) -> Vector3:
    return Vector3(7.,-drop,(span-sqrt(1.-.64*.64)*drop)/.64)

func balustrade(span: float,drop: float) -> void:
    var axis := stair_axis(span,drop)
    var count := ceili(span/43.)
    for i in count+1:
        var p := axis*(float(i)/count-.5)
        var end := i==0 or i==count
        var w := 8. if end else 6.
        cuboid(p+Vector3.UP*17.,Vector3(w,34.,w),WOOD[2])
        cuboid(p+Vector3(-w*.3,17,w*.5),Vector3(1.5,32,1),WOOD[4])
        for y in [3,29]: cuboid(p+Vector3.UP*y,Vector3(w+2.,3.,w+2.),IRON)
        cuboid(p+Vector3.UP*34.,Vector3(w+3.,3.,w+3.),WOOD[4])
        if end: cuboid(p+Vector3.UP*37.,Vector3(6.,3.,6.),GOLD)
    for h in [12,26]:
        var a: Vector3 = Vector3.UP*h-axis*.5
        beam(a,a+axis,5.,5.,WOOD[2])
        a+=Vector3.UP*2.6
        beam(a,a+axis,5.2,1.3,WOOD[4])

# The four corner posts sit inside the reserved vendor bay. All counters
# face the public lane, with baskets under the drip line of the cloth.
func merchandise(variant: int) -> void:
    for i in 3:
        var bin_x := -24.+i*24.
        for j in 14:
            var c: int = [0xdf4725,0xffc948,0x80a434][(i+variant)%3]
            var x := bin_x+rng.randf_range(-8.,8.)
            var y := 26.+(3. if j>9 else 0.)
            block(x,y,rng.randf_range(-11.,0.),5,6,5,c)
        board(bin_x,26,1,23,4,3,3)

func booth(variant: int, closed := false, peak := 79.) -> void:
    var dye: int = [0xb33535,0x246a78,0xd58122][variant]
    var light: int = [0xf15f40,0x46b7aa,0xffbe36][variant]
    for side in [-1,1]:
        for depth in [-29,0]:
            block(36*side,32,depth,4,64,4,WOOD[2])
            block(36*side-1,31,depth+2,1,60,1,WOOD[4])
            block(36*side,5,depth,6,8,6,IRON)
    for height in [6,13,20]: board(0,height,-10,74,7,19,2+height%2)
    board(0,23,-9,80,3,21,4)
    if closed:
        # Roll the fabric around the ridge and secure both halves with ties.
        for i in 9:
            block(i*10-40,67,-26,10,9,11,dye if i%2==0 else 0xe8cca1)
        for side in [-1,1]:
            block(31*side,67,-26,3,11,13,WOOD[1])
            board(0,62,side*15-14,78,4,5,2)
            beam(Vector3(side*36,45,0),Vector3(side*21,62,0),4,3,WOOD[3])
        for i in 5: board(0,28+i*6,0,71,6,3,2+i%2)
        beam(Vector3(-30,27,3),Vector3(30,55,3),4,2,WOOD[4])
        block(0,41,5,7,9,2,IRON)
        block(0,42,7,3,3,1,GOLD)
        return
    for i in 9:
        var x := -45.+i*10.
        var col: int = dye if i%2==0 else 0xe8cca1
        var lit: int = light if i%2==0 else 0xffedb4
        var ridge := Vector3(x,peak,-24)
        var rim := Vector3(x,63,4)
        var back := Vector3(x,61,-40)
        var w := Vector3(10,0,0)
        face(ridge,ridge+w,rim+w,rim,lit)
        face(back,ridge,ridge+w,back+w,col)
        face(rim,rim+w,rim+w-Vector3.UP*5,rim-Vector3.UP*5,col)
        block(x+5,57,4,7,3,1,lit)
        block(x+5,peak-1,-24,10,2,3,lit)
    for side in [-1,1]:
        block(40*side,63,4,3,6,3,GOLD)
    merchandise(variant)
    # The awning posts carry the merchandise. Keep the path between
    # shoppers clear and the silhouette inside the canopy footprint.
    for side in [-1,1]:
        var x: float = 34.*side
        var colour: int = [0xf9523c,0xffbd42,0xf6e9b4][(variant+side+3)%3]
        # Keep the lit post in the same place after the shutters close.
        match (1 if side==1 else (2 if variant==1 else 0)):
            0: # A plait of drying peppers
                block(x,46,5,2,21,2,ROPE)
                for i in 5:
                    block(x+2*(i%2)-1,51-i*3,7,4,6,3,0x922535)
                    block(x+2*(i%2)-2,52-i*3,9,2,3,1,colour)
            1: # Oil lamp
                block(x,51,6,1,12,1,IRON)
                block(x,43,6,8,10,6,IRON)
                block(x,43,7,6,7,6,colour)
                block(x-1,44,10,2,5,1,0xffefac)
                block(x,49,6,10,2,8,WOOD[1])
            2: # A little hanging basket
                for dx in [-5,5]: beam(Vector3(x,56,5),Vector3(x+dx,43,6),1,1,ROPE)
                board(x,40,6,13,5,9,3)
                for j in 6:
                    block(x+j*3-8,45-j%3,7,5,5,6,0x407531)
                    block(x+j*3-8,47-j%3,10,3,3,3,colour if j%2 else 0x9ac541)

func build(kind: String,span := 0.,step := 0.) -> ArrayMesh:
    rng.seed = 419+kind.hash()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    match kind:
        "wooden-bench": bench()
        "booth-0","booth-1","booth-2": booth(kind.right(1).to_int())
        "pennon":
            post(0,53,4)
            board(0,53,0,30,3,4,4)
            block(0,65,0,13,19,12,IRON)
            block(0,65,0,14,13,13,0xf88e2b)
            block(0,65,7,8,12,1,0xffdc67)
            block(-2,66,8,3,8,1,0xfff5c3)
            for i in 3: block(0,75+i*3,0,20-i*6,3,17-i*5,0x465162)
            block(0,84,0,4,4,4,GOLD)
            for i in 16:
                var h := 35.-absf(i-7.5)*1.5
                block(i*1.6-12,51.-h*.5,3,1.65,h,1.,0xd69a38 if i==0 or i==15 else 0x225174)
            for i in 9:
                block(0,45-i*1.5,4,8+maxi(0,i-5)*3,1.5,1,GOLD)
            block(0,47,4,3,3,1,GOLD)
            block(0,31,4,4,3,1,GOLD)
        "sign","inn","shield","lantern-post": waymark(kind)
        "oak-barrel": barrel()
        "wheat": grain()
        "outcrop": outcrop()
        "banister": balustrade(span,step)
        "study-moss": moss()
        "chanterelle","flycap": copse(kind=="chanterelle")
        "grey","bay": horse(kind=="grey")
        "shipping-crate":
            for i in 4: board(0,4+i*7,-11,29,7,23,2+i%2)
            for x in [-13,13]: block(x,15,1,3,30,3,WOOD[4])
            beam(Vector3(-12,3,3),Vector3(12,27,3),4,3,WOOD[4])
        "rail","hitch":
            if kind=="hitch":
                span = 145
                step = 73
            var count := ceili(span/step)
            for i in count+1:
                var x := span*(float(i)/count-.5)
                post(x,39 if kind=="hitch" else 33,7)
                if i<count:
                    for h in [12,25]: board(x+span/count*.5,h,5,span/count,5,4,2+i%2)
        "gate":
            for s in [-1,1]:
                post(s*108,134,23)
                for row in 3:
                    block(s*108,3+6*row,0,32-row,5.7,30-row,[0x554e52,0x756769,0x908273][row])
                for y in [26,65,105]:
                    block(s*108,y,1,25,4,26,IRON)
                    for x in [-7,7]: block(s*108+x,y,15,2,2,2,GOLD)
                beam(Vector3(s*108,75,0),Vector3(s*62,124,0),10,11,WOOD[2])
                block(s*108,81,0,26,6,26,WOOD[1])
            board(0,124,0,263,16,19,2)
            for side in [-1,1]:
                for j in 5:
                    block(0,134+j*5,side*(22-j*5),275-j*4,6,8,0x464053 if j%2 else 0x635666)
            board(0,159,0,257,4,6,3)
            for i in 25:
                var x := (i-12)*10
                for j in 4:
                    var c: int = [0x484454,0x53546a,0x636079,0x595871][(i+j*3)%4]
                    block(x+(j%2)*4,135+j*5,25-j*5,9,4,7,c)
            for j in 26:
                var w := 34.-maxi(0,j-17)*3.5
                block(0,135-j*2,18,w,2,2,0xa2342a)
                block(0,135-j*2,20,w-4,2,1,0x772638)
            for j in 12: block(0,124-j*1.6,22,12+maxi(0,j-7)*2.6,2,2,GOLD)
            block(0,102,22,4,4,2,GOLD)
            # Repaired tie beam, brass nails and paired drovers’ lanterns.
            board(67,124,12,104,11,3,4)
            for s in [-1,1]:
                for y in [115,121,127]:
                    block(s*109,y,15,4,4,2,IRON)
                    block(s*109,y,17,2,2,1,GOLD)
                var u: int = 63*s
                block(u,108,10,2,27,2,IRON)
                block(u,87,10,14,21,14,IRON)
                block(u,87,10,15,16,15,0xf68832)
                block(u,88,18,9,13,1,0xffdc73)
                block(u-2,89,19,3,8,1,0xfff5bd)
                block(u,99,10,19,4,18,WOOD[1])
                block(u,102,10,12,4,12,WOOD[3])
                for d in [-6,6]: block(u+d,88,18,2,19,2,IRON)
                # Ivy trained up the pillars only, leaving the centre open.
                for k in 38:
                    var x: float = s*(112+8*sin(k*.46)+rng.randf_range(-6,6))
                    var h := 27+k*2
                    block(x,h,17,9,6,5,0x234537)
                    block(x-1,h+3,20,6,4,3,0x608739 if k%2 else 0x86a637)
                    if k%4==1: block(x,h+3,22,3,3,2,0xffdd86)
        "patch":
            for i in 4:
                var y := 9+i*8
                beam(Vector3(-14,y+i*2,0),Vector3(14,y+5,0),7,3,WOOD[1+i%3])
                for s in [-1,1]: block(10*s,y+4,2,1.8,1.8,1,IRON)
            beam(Vector3(-18,4,3),Vector3(17,49,3),5,3,WOOD[3])
        "watch":
            board(0,96,0,35,4,4,2)
            for i in 29:
                var width := 27.-maxi(0,i-20)*3.
                block(0,94-i*2,2,width,2,2,0xe2b563)
                block(0,94-i*2,4,width-3,2,2,0x273f60)
            block(0,72,6,3,29,1,GOLD)
            block(0,80,6,17,3,1,GOLD)
            for side in [-1,1]:
                beam(Vector3(0,57,6),Vector3(side*5,64,6),2,1,GOLD)
        "wash":
            st.set_uv2(Vector2.ZERO)
            for s in [-1,1]:
                post(s*68,72,3)
                beam(Vector3(s*68,70,0),Vector3(0,58,0),1.4,1.4,ROPE)
            for i in 5:
                var x := -50+i*25
                var c: int = [0xb6563e,0xf4d4a4,0x46778b,0xd59f56,0xa04b56][i]
                var peg := 59.+absf(x)*.18
                var size := 20.+(i*7)%11
                st.set_uv2(Vector2(3.,peg))
                block(x,peg-size*.5,2,19,size,2,c)
                block(x-6,peg-size*.52,3,2,size*.92,1,WOOD[3] if i%2 else ROPE)
                block(x,peg-size+3,3,19,2,1,0xffefba if i==2 else ROPE)
                if i in [0,3]:
                    for s in [-1,1]:
                        block(x+s*10,peg-5,2,4,9,2,c)
                st.set_uv2(Vector2.ZERO)
                for s in [-6,6]:
                    block(x+s,peg,4,2,5,1,WOOD[3])
        _: push_error("Missing prop "+kind)
    st.index()
    return st.commit()
