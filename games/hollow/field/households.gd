extends "res://field/prop_kit.gd"
## Household keepsakes are docked to occupied sills, clear of the front step.
## Build one low-poly mesh on first use and share it on subsequent visits.
const STRAW := 0xf0ac3b
const LINEN := 0xffe2ab
const COBALT := 0x2879a4
const RUBY := 0xbe332c
const POT := 0xb85433
const HERB := 0x5d9e39
const LIME := 0xb8d645
const TAR := 0x332533

func assemble(part: Array) -> ArrayMesh:
    var kind: String = part[0]
    rng.seed = int(part[1]*37)
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    st.set_uv2(Vector2.ZERO)
    match kind:
        "doorstep": doorstep(part[3])
        "stook":
            sheaf(0,0,1.44,STRAW)
            # Ragged oat heads and a loose fall of stems over the binding.
            for i in 13:
                var x := rng.randf_range(-12.,12.)
                var h := rng.randf_range(30.,46.)-absf(x)*.5
                strut(x*.42,19,x,h,6,1.35,WOOD[4] if i%2 else ROPE)
                block(x,h,6,2,5,2,GOLD if i%3 else LINEN)
        "hollyhock": flowers(0,0,1.7)
        "net": net()
        "reed-basket":
            hamper(0,0,1.35)
            for i in 4: trout(-8+i*5,23,0,i*.18-.34)
        "fish-rail": drying_rack()
        _: push_error("Missing street detail "+kind)
    st.index()
    return st.commit()

func strut(x: float,y: float,u: float,v: float,z: float,w: float,c: int) -> void:
    beam(Vector3(x,y,z),Vector3(u,v,z),w,w,c)

func sheaf(x: float,y: float,s: float,c: int) -> void:
    for i in range(-5,6):
        var tip := y+s*(28.-absf(i)*1.6+2.*sin(i*12.))
        var shade := c if i%2 else (GOLD if c==STRAW else LIME)
        strut(x+i*s*1.7,y+1,x+i*s*.69,y+s*11,i%3*s,2.*s,WOOD[4] if c==STRAW else HERB)
        strut(x+i*s*.69,y+s*11,x+i*s*1.45,tip,s*(i%3),2*s,shade)
        block(x+i*s*1.45,tip,i%3*s,2.2*s,6*s,2.3*s,shade)
    block(x,y+11*s,0,10*s,4*s,7*s,WOOD[1])
    block(x,y+11*s,4*s,10*s,2*s,2*s,RUBY)

func hamper(x: float,y: float,s: float,invert := false) -> void:
    for i in 6:
        var band := 5-i if invert else i
        var w := (15+band)*s
        block(x,y+(i*2+1)*s,0,w,2*s,10*s,WOOD[2+i%2])
        for j in [-1,0,1]:
            block(x+j*6*s,y+(i*2+1)*s,5*s,1.45*s,2*s,s,ROPE)
    block(x,y+12*s,0,21*s,2*s,12*s,COBALT if invert else GOLD)
    if not invert: block(x,y+13*s,0,17*s,1.6*s,8*s,TAR)

func sack(x: float,y: float,c: int,cord: int) -> void:
    block(x,y+8,0,17,14,12,c)
    block(x,y+16,0,13,4,10,c)
    block(x,y+19,0,10,3,10,cord)
    block(x,y+22,0,12,3,9,c)
    strut(x-5,y+19,x-7,y+10,7,2,cord)
    block(x-4,y+18,7,5,4,2,cord)
    block(x+6,y+7,6,2,10,1,WOOD[3] if c!=TAR else IRON)

func flowers(x: float,y: float,s: float) -> void:
    block(x,y+6*s,0,13*s,10*s,11*s,POT)
    block(x,y+11*s,0,16*s,3*s,13*s,WOOD[4])
    block(x,y+9*s,6*s,13*s,1.5*s,s,LINEN)
    for i in range(-2,3):
        var a := x+i*s*3.5
        var b := y+(26.-absf(i)*5.+2*cos(i*7.))*s
        strut(x,y+12*s,a,b,i%3,1.7*s,HERB)
        block(a,b-4*s,1,6*s,3*s,3*s,LIME if i%2 else HERB)
        block(a,b,1,5*s,5*s,5*s,0xff7989 if i%2 else 0xd83450)
        block(a-s,b+s,4*s,2.6*s,2.4*s,2*s,LINEN)

func ledge(y: float) -> void:
    for i in [-9,9]: block(i,y*.5,-1,3,y,8,WOOD[1])
    board(0,y,0,25,3,13)

func coil(x: float,y: float) -> void:
    block(x,y+9,0,3,3,9,IRON)
    for i in 12:
        var t := TAU*i/12
        var u := t+TAU/12
        strut(x+7*sin(t),y+9*cos(t),x+7*sin(u),y+9*cos(u),4,4,ROPE if i%2 else GOLD)
    block(x,y+8,6,6,5,3,WOOD[2])
    strut(x+7,y+1,x+10,y-10,5,2.3,ROPE)

func cloth(sewn: bool) -> void:
    for side in [-11,11]: block(side,16,0,2,32,3,WOOD[2])
    board(0,30,0,25,2,4,4)
    var c := COBALT if sewn else LINEN
    block(0,19,3,19,21,1,c)
    for a in [-6,6]:
        block(a,29,4,2,6,2,STRAW)
        block(a,19,4,2,14,1,0x54b1c5 if sewn else 0xdca979)
    block(0,12,5,19,2,1,GOLD if sewn else RUBY)

func doorstep(who: String) -> void:
    match who:
        "nell": sack(0,0,0xd9a953,RUBY)
        "tavi":
            strut(-6,25,0,33,3,2,ROPE)
            strut(0,33,6,25,3,2,ROPE)
            block(0,21,4,14,9,6,WOOD[4])
            for i in 6: block(i*2-5,13,5,1.6,9,5,LINEN if i%2 else ROPE)
        "ada":
            ledge(13)
            block(0,17,0,13,5,11,LINEN)
            block(0,20,0,18,3,14,0x68b2bd)
            block(0,22,0,14,2,10,0xce6930)
            strut(4,21,11,31,1,2,ROPE)
        "ivo","orren":
            coil(-2,18)
            if who=="orren":
                block(9,24,3,7,9,6,STRAW)
                block(9,20,3,10,3,8,GOLD)
                block(9,17,4,3,3,4,IRON)
        "rue","laundress": cloth(who=="rue")
        "garran":
            ledge(9)
            block(0,12,0,16,3,12,0x7ebcca)
            block(0,18,0,7,10,7,LINEN)
            block(1,25,0,3,6,3,0xff8b25)
            block(0,24,2,2,4,2,0xffff89)
        "baker":
            for y in [5,10]:
                block(0,y,0,17,6,14,IRON)
                block(0,y+3,0,20,2,15,0x928187)
            strut(-9,13,0,25,0,2,IRON)
            strut(0,25,9,13,0,2,IRON)
        "florist": flowers(0,0,1.)
        "urchin","fisher","gleaner":
            hamper(0,0,1.,who=="fisher")
            if who=="gleaner": sheaf(0,12,.69,STRAW)
            if who=="urchin":
                strut(-8,12,-4,19,0,3,STRAW)
                strut(8,12,4,19,0,3,STRAW)
                block(0,19,0,10,3,4,RUBY)
        "carter","watchkeeper":
            for i in 3: board(0,3+i*4,0,23,4,13,2+i%2)
            for i in 9:
                var x := i*2.-8.
                strut(x,12,x*1.4,18+sin(i*7.)*3.,-1,2,STRAW)
            if who=="carter":
                for i in 5: block(i*4-8,15+i%2*4,4,5,5,5,RUBY if i%2 else LIME)
        "watchman":
            post(0,36,4)
            block(-5,29,0,15,3,4,IRON)
            block(-8,20,2,9,14,3,0x47404d)
            block(5,22,3,8,11,6,GOLD)
            block(5,28,3,11,3,8,IRON)
        "stablehand":
            sheaf(-6,0,.65,HERB)
            sheaf(5,0,.91,STRAW)
        "student","sema":
            board(0,20,0,23,18,4,2)
            for i in [-1,1]:
                block(i*5,20,3,9,14,2,LINEN)
                block(i*5,27,4,2,3,2,IRON)
                for row in 3: block(i*5,22-row*3,4.3,5,1,1,IRON if who=="sema" else POT)
            if who=="sema": block(9,8,4,7,9,7,COBALT)
        "brewer":
            ledge(9)
            for i in [-8,7]:
                block(i,13,0,4,7,4,POT)
                block(i,19,0,8,10,8,0xd47e4d)
                block(i,21,4,8,2,1,LINEN)
        "maren":
            ledge(12)
            block(0,15,0,21,3,14,LINEN)
            for i in 4:
                strut(i*5-7,17,i*6-9,24+sin(i)*3,2,4,HERB if i%2 else LIME)
        "poll":
            ledge(11)
            strut(-9,14,6,21,4,3,WOOD[4])
            block(6,21,4,8,12,6,IRON)
            block(6,26,4,9,2,7,0xafa6a2)
        "serah":
            post(0,41,7)
            for y in [18,23,28]: block(0,y,0,9,4,9,LINEN)
            board(0,33,0,23,4,4,2)
            block(0,23,5,7,4,1,RUBY)
        "bess","miller":
            ledge(4)
            sack(0,5,TAR if who=="bess" else LINEN,ROPE)
        "patient":
            block(0,10,0,18,17,9,WOOD[2])
            block(0,15,5,19,7,3,WOOD[4])
            block(-4,8,6,5,5,2,LINEN)
            block(2,12,7,3,5,2,GOLD)
        "quarryman":
            ledge(4)
            for i in 5: block(i%3-1,7+i*3,0,21,2.8,12,0x51556b if i%2 else 0x7e8690)
        "toren":
            for i in [-6,6]:
                block(i,12,0,7,20,8,WOOD[1])
                block(i,6,6,9,8,10,WOOD[2])
                block(i,21,0,9,4,10,ROPE)
        _: push_error("Missing household "+who)

func net() -> void:
    # The upper headline sags under the corks. Keep the walking strip clear.
    for x in [-36,36]: post(x,49,4)
    block(36,62,0,3,33,3,WOOD[3])
    block(36,79,0,5,4,5,GOLD)
    for i in 10:
        var h := 14.-i*.85
        block(33-i*2,68+sin(i*.58)*2,1,2.1,h,1,COBALT if i!=2 else GOLD)
        block(33-i*2,68+sin(i*.58)*2-h*.5,1,2.1,1,1,LINEN)
    for i in 12:
        var x := -36.+6*i
        var a := 49.-8.*sin(i*PI/12)
        var b := 49.-8.*sin((i+1)*PI/12)
        strut(x,a,x+6,b,1,2.1,ROPE)
        for j in 4:
            var y := j*7.
            strut(x,a-y,x+6,b-y-7,0,1,0x8caead)
            strut(x,a-y-7,x+6,b-y,0,1,0xb0cbbd)
        if not i%2: block(x,a,2,5,4,4,0xe37040)
        block(x,a-29,1,2.6,3,3,IRON)

func trout(x: float,y: float,z: float,a: float) -> void:
    var rotation := Basis(Vector3.BACK,a)
    for row in [[0,0,5,11,0x468e97],[-1,0,2,10,0xffdea0],[0,6,3,3,0x69a7aa],
            [0,9,6,3,COBALT],[0,-5,4,3,0xa9d5cf],[1,-4,2,1,TAR]]:
        var p := Vector3(x,y,z)+rotation*Vector3(row[0],row[1],1)
        cuboid(p,Vector3(row[2],row[3],2 if row[4]==0x468e97 else 3),row[4],rotation)

func drying_rack() -> void:
    for side in [-30,30]:
        post(side,44,5)
        block(side,3,0,9,5,12,WOOD[2])
    board(0,40,0,67,4,4)
    for i in 6:
        var x := i*9.-23
        strut(x,40,x+1,34,2,1.6,ROPE)
        trout(x,24+i%2*2,2,sin(i*2)*.18)
    hamper(7,0,.82)
