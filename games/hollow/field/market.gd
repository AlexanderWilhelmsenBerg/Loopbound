extends "res://field/prop_kit.gd"
## Shared workshop recipes. Each street fixture names its household and use
## in the baked scenery. Positions, walks and game time stay authoritative.
const HOURS := {"cloth":[8,18],"fish":[6,18],"flowers":[7,19],
    "grain":[6,20],"fruit":[7,19],"bread":[6,20]}
var trade := ""
var phase := ""

static func appearance(id: String, hour: int, fixed: bool, grain: String) -> String:
    if id=="guide" or id=="cart": return "repaired" if fixed else "worn"
    var hours: Array = HOURS[id]
    if hour<hours[0] or hour>=hours[1]: return "closed"
    return grain if id in ["grain","bread"] else "open"

func assemble(a: Array, state: String) -> ArrayMesh:
    trade = a[4]
    phase = state
    rng.seed = trade.hash()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    match trade:
        "cart": cart()
        "guide": guide()
        _:
            var peak: float = {"flowers":87.,"fish":71.,"grain":83.}.get(trade,78.)
            booth(str(a[0]).right(1).to_int(),phase=="closed",peak)
            # Keep a watch light on the outer post when shutters are down.
            if phase=="closed":
                block(36,52,5,10,14,8,IRON)
                block(36,52,7,8,10,7,0xe37929)
                block(36,52,11,5,8,1,0xffdf72)
                block(36,60,6,12,3,10,WOOD[1])
    st.index()
    return st.commit()

func sack(x: float,y: float,z: float,dyed: bool,wet := false) -> void:
    var linen := 0x987052 if wet else 0xe5bb80
    block(x,y+7,z,14,12,11,linen)
    block(x,y+14,z,11,4,9,linen)
    block(x,y+18,z,7,4,6,linen)
    block(x,y+16,z,10,2,8,0xbd2530 if dyed else WOOD[2])
    block(x-3,y+9,z+6,2,9,1,0xbe2431 if dyed else 0xffda92)
    if dyed:
        block(x+1,y+16,z+5,4,4,3,0xf44638)
        block(x+3,y+13,z+6,2,6,2,0x951e30)
    if wet: block(x,y+4,z,15,6,12,0x6f4937)

func merchandise(variant: int) -> void:
    match trade:
        "cloth":
            for i in 5:
                var x := i*12-24
                var dye: int = [0x90427a,0x325785,0xe09935,0xc24c3f,0x248a84][i]
                block(x,30,-7,11,11,16,dye)
                block(x,21,4,11,15+i%3*4,2,dye)
                block(x,17-i%3*2,6,10,2,1,0xffdd97)
                block(x,31,2,5,5,2,0xffdc9d)
                block(x,31,4,2,2,1,WOOD[1])
            beam(Vector3(-32,53,1),Vector3(32,53,1),2,2,ROPE)
            for x in [-19,-4,11]:
                block(x,47,1,9,13,2,0xeee0b5)
                for s in [-1,1]:
                    beam(Vector3(x,45,3),Vector3(x+4*s,49,3),2,1,0x305785)
        "fish":
            for i in 6:
                var x := i*10-25
                block(x,27,-7,8,5,16,0x548991)
                block(x,29,-5,6,4,11,0xa7ddd2)
                block(x,30,0,2,2,2,IRON)
                block(x,29,-17,9,3,4,0x417388)
            for i in 4:
                var x := -21+14*i
                block(x,52,-7,1,17,1,ROPE)
                block(x,43,-6,6,13,4,0x508796)
                block(x-1,44,-3,2,10,1,0xafebdc)
                block(x,51,-6,9,3,3,0x538294)
        "flowers":
            for x in [-21,0,21]:
                board(x,30,-6,14,13,13,2)
                block(x,34,-6,16,3,15,ROPE)
                for i in 17:
                    var u: float = x+rng.randf_range(-10,10)
                    var y := rng.randf_range(36,47)
                    var z := rng.randf_range(-9,0)
                    block(u,y,z,6,9,5,0x508436 if i%2 else 0x84ac38)
                    block(u,y+5,z,5,6,5,[0xff5565,0xffcb43,0xc6a3f3][i%3])
                    block(u-1,y+7,z+2,3,3,2,0xffedaf)
        "grain":
            sack(-20,25,-7,true)
            for x in [0,19]: sack(x,25,-8,false,phase=="wet")
            board(0,24,4,66,4,4,3)
        "bread":
            for x in [-20,0,20]:
                board(x,27,-5,18,5,16,3)
                if phase=="wet": continue
                for i in (3 if phase=="dry" else 1):
                    var z := -10+i*5
                    block(x,31,z,16,6,5,0xd17d2e)
                    block(x,34,z,12,2,5,0xffbe4d)
                    for d in [-4,0,4]: block(x+d,35,z,2,1,4,0xffe18a)
        _: super.merchandise(variant)

func wheel(x: float,y: float,z: float,r: float) -> void:
    for i in 16:
        var p := Vector3(x,y,z)
        var a := Vector3(r,0,0).rotated(Vector3.BACK,i*TAU/16)
        var b := Vector3(r,0,0).rotated(Vector3.BACK,(i+1)*TAU/16)
        if i%2==0: beam(p,p+a,2,2,WOOD[4])
        beam(p+a,p+b,4,5,IRON)
        beam(p+a*.87,p+b*.87,2,6,WOOD[3])
    block(x,y,z,7,7,9,WOOD[1])
    block(x,y,z+5,4,4,2,GOLD)

func cart() -> void:
    for side in [-1,1]:
        board(-25,14,side*8,35,3,3,3)
        for i in 3: board(8,17+i*5,side*11,56,5,3,2+i%2)
        for x in [-18,34]: block(x,23,side*13,4,22,3,WOOD[4])
        wheel(9,14,side*15,13)
    for x in [-19,35]: block(x,23,0,3,19,22,WOOD[3])
    for x in [-9,7,23]: sack(x,24,-1,false)
    block(10,46,-2,33,5,12,0x47635a)
    for dx in [-10,11]: block(10+dx,46,-2,2,6,13,ROPE)
    # The carter lifts a blue pennant after the guide is fitted.
    block(-18,44,0,3,48,3,WOOD[3])
    var height := 66 if phase=="repaired" else 48
    for i in 8: block(-20-i*2,height-4,0,2,15-i,2,0x31809c)
    block(-18,68,0,5,4,5,GOLD)

func guide() -> void:
    for s in [-1,1]:
        post(s*19,66,6)
        beam(Vector3(s*18,40,0),Vector3(s*6,62,0),4,4,WOOD[3])
    board(0,64,0,51,7,9,4 if phase=="repaired" else 2)
    # A pale mortise and a taut line replace a split block and slack rope.
    if phase=="repaired":
        block(0,51,5,19,24,5,WOOD[5])
        wheel(0,52,10,9)
        for s in [-1,1]:
            block(s*8,34,12,2,38,2,ROPE)
            block(s*8,14,12,5,5,4,WOOD[1])
    else:
        beam(Vector3(-9,59,7),Vector3(1,42,7),7,5,WOOD[1])
        beam(Vector3(8,58,7),Vector3(10,48,7),6,5,WOOD[2])
        beam(Vector3(-7,64,10),Vector3(-14,23,10),2,2,ROPE)
        for i in 3: beam(Vector3(-14,23,10),Vector3(-13+i*3,17,10),1,1,ROPE)
    for i in 6:
        block(4,4+i*2,2,23-i,2,15,0xa76835 if i%2 else 0xeeb464)
    board(0,71,0,45,5,13,3)
    for i in 4: block(0,74+i*2,-2,47-i*5,3,14-i,0x4d484e)
