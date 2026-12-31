extends "res://field/prop_kit.gd"
## Furniture is registered on the plan. The seats are also street destinations,
## so the guest who sits down is the same person you can talk to on the road.
const View := preload("res://field/bell_view.gd")

func frontage() -> ArrayMesh:
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    rng.seed = 88
    post(0,84,7)
    beam(Vector3(2,65,0),Vector3(20,81,0),4,5,WOOD[2])
    board(17,82,0,47,5,6,2)
    for x in [13,33]:
        block(x,75,0,2,11,2,IRON)
        block(x,72,0,4,3,4,GOLD)
    # The lane side carries a foaming tankard. The house carries the bell.
    for i in 16:
        var w := 14.-maxf(0,i-10)*1.4
        block(23,70-i*2,0,w*2,2,5,0x59202c)
        block(23,70-i*2,3,w*2-2,2,1,0xf3bb62)
        block(23,70-i*2,4,w*2-5,2,1,0x792736)
    for y in [41,68]: block(23,y,5,14 if y==41 else 24,2,1,GOLD)
    block(21,55,6,13,14,3,0xe47a28)
    block(18,55,8,3,12,1,0xffda78)
    block(21,48,7,14,2,2,GOLD)
    block(32,55,6,2,10,2,GOLD)
    for y in [50,60]: block(30,y,6,5,2,2,GOLD)
    block(21,62,8,15,4,2,0xfff1bd)
    block(20,64,8,9,3,2,0xfff8d2)
    block(25,60,9,3,6,2,0xfff1bd)
    # Canvas shade above the serving window. Fasten to the wall and
    # the signpost so the street beneath stays open.
    for i in 9:
        var x := -103+i*12
        var dye := 0xa32a36 if i%2==0 else 0xf2c886
        cuboid(Vector3(x,85,-12),Vector3(12.2,2,40),dye,Basis(Vector3.RIGHT,.36))
        block(x,75,7,12,7,2,dye)
        block(x,71,7,9,2,2,dye)
        block(x,70,7,6,1,2,GOLD)
        block(x,78,8,12,1,1,0xffdc8a)
    for x in [-107,-4]:
        beam(Vector3(x,52,-27),Vector3(x,77,6),3,3,WOOD[2])
        block(x,76,6,4,5,5,WOOD[3])
        block(x,67,5,2,13,2,IRON)
        block(x,60,5,7,10,7,0xffbe46)
        block(x,61,9,3,7,1,0xfff8ad)
        for y in [55,65]: block(x,y,5,10,2,9,IRON)
    st.index()
    return st.commit()

func stool(x: float,y: float,z: float) -> void:
    for side in [-1,1]:
        for end in [-1,1]:
            block(x+side*6,y+5,z+end*4,3,14,3,WOOD[1])
        board(x,y+12,z+side*3,18,3,6,3)
        block(x+side*7,y+14,z+3,1.4,1,1.4,IRON)
    board(x,y+7,z+4,14,2,2,2)

func assemble(a: Array,slope: View) -> ArrayMesh:
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    rng.seed = int(a[1])
    var heel := Vector2(a[1],a[2])
    var ground := slope.map.elevation_at(heel) if slope else 0.
    st.set_uv2(Vector2.ZERO)
    for seat in a[3]:
        var p := Vector2(seat[0],seat[1])
        var h := slope.map.elevation_at(p)-ground if slope else 0.
        # Stools share the table mesh but stand on their own row.
        st.set_uv2(Vector2(-1,p.y-heel.y))
        stool(p.x-heel.x,h,p.y-heel.y)
    st.set_uv2(Vector2.ZERO)
    for side in [-1,1]:
        for end in [-1,1]:
            var toe := Vector3(23*side,-2,9*end)
            if slope: toe.y+=slope.map.elevation_at(heel+Vector2(toe.x,toe.z))-ground
            beam(toe,Vector3(20*side,20,4*end),5,5,WOOD[2])
        block(21*side,15,0,6,5,24,WOOD[1])
    board(0,7,0,54,4,4,2)
    board(0,17,9,56,4,3,2)
    for i in 4:
        board(0,20,i*6-9,60,3.5,5.8,3+i%2)
        for x in [-21,21]: block(x,22,i*6-9,1.7,.6,1.7,IRON)
    # Woven runner with a turned hem. Leave room on both sides for the bowls.
    block(0,22,0,16,1,24,0x982834)
    block(0,19,12.5,16,7,1,0x9e2832)
    for side in [-1,1]:
        block(6*side,22.6,0,1.5,.5,24,0xffce73)
        block(6*side,19,13,1.5,7,1,0xf2ae53)
    block(0,17,13,16,1.5,1,0xfece76)
    # A caged rushlight, polished pewter rim, loaf and crock of red stew.
    block(0,28,0,6,9,6,0xffb337)
    for x in [-3,3]: block(x,28,3,1,10,1,IRON)
    block(0,28,3,2,7,1,0xfffbc6)
    for y in [23,33]: block(0,y,0,9,2,8,IRON)
    block(0,35,0,5,2,4,WOOD[3])
    for side in [-1,1]:
        var x: int = side*17
        block(x,23,0,13,2,9,0x54334a)
        block(x,24,0,12,1,8,0xffe198)
        if side<0:
            block(x,26,0,10,3,7,0xcb6427)
            block(x,28,0,8,1,5,0xfaad45)
            for u in [-2,2]: block(x+u,28,1,1,1.5,4,0xffdc87)
        else:
            block(x,26,0,10,4,7,0x34636d)
            block(x,28,0,12,1,8,0xf5d88c)
            block(x,29,0,10,1,6,0xb8381b)
            block(x-2,30,1,2,1,2,0xffc345)
            block(x+2,30,-1,3,1,2,0x7eb477)
    st.index()
    return st.commit()
