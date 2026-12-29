extends RefCounted
## Only stage props within a margin of the camera. Keep the immutable heel
## list indexed by district and cell, and reuse geometry between instances.
const Quay := preload("res://field/quay.gd")
const DOCK := ["pier","bollard","mooring","skiff"]
const Kit := preload("res://field/prop_kit.gd")
const SHADER := preload("res://field/scenery.gdshader")
const ATLAS := preload("res://field/places/uprights.png")
static var plan: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/places/scenery.json"))
const CELL := 256.
var cells := {}
var live := {}
var meshes := {}
var materials: Array[ShaderMaterial] = []
var root := Node3D.new()
var lamps: Array[Vector2] = []
var near := Rect2i()
var props: Array = []
var kit := Kit.new()

func setup(parent: SubViewport,key: String,mask: Texture2D) -> void:
    parent.add_child(root)
    props = plan.fields.get(key,[]).duplicate()
    preload("res://field/woodland.gd").detail(key,props)
    for mode in 4:
        var paint := ShaderMaterial.new()
        paint.shader = SHADER
        paint.set_shader_parameter("cards",ATLAS)
        paint.set_shader_parameter("masked",mask!=null)
        if mask:
            paint.set_shader_parameter("surfaces",mask)
            paint.set_shader_parameter("field_size",mask.get_size())
        paint.set_shader_parameter("cutout",mode==1)
        paint.set_shader_parameter("wheat",mode==2)
        paint.set_shader_parameter("quay",mode==3)
        materials.append(paint)
    for i in props.size():
        var a: Array = props[i]
        var cell := Vector2i(floori(a[1]/CELL),floori(a[2]/CELL))
        if not cells.has(cell): cells[cell] = []
        cells[cell].append(i)
        if a[0]=="lantern-post": lamps.append(Vector2(a[1]-22,a[2]-32))

func card(kind: String) -> ArrayMesh:
    var rect: Array = plan.atlas[kind]
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    var leaves := 0. if kind.begins_with("palisade") else (2. if kind.begins_with("tree-") else 1.)
    for p: Vector2 in [Vector2.ZERO,Vector2.RIGHT,Vector2.ONE,Vector2.ONE,Vector2.DOWN,Vector2.ZERO]:
        st.set_uv((Vector2(rect[0],rect[1])+p*Vector2(rect[2],rect[3]))/2048.)
        st.set_uv2(Vector2(leaves,0))
        var pivot := .865 if kind.begins_with("crown") else 1.
        st.add_vertex(Vector3(p.x-.5,pivot-p.y,0))
    return st.commit()

func recognise_caps(rank: int) -> void:
    var next := mini(2,rank)
    if kit.mycology==next: return
    kit.mycology = next
    for kind in ["chanterelle","flycap"]:
        if not meshes.has(kind): continue
        meshes[kind] = kit.build(kind)
        for i in live:
            if props[i][0]==kind: live[i].mesh = meshes[kind]

func spawn(i: int) -> MeshInstance3D:
    var a: Array = props[i]
    var kind: String = a[0]
    var name := kind+str(a[3])+":"+str(a[4]) if kind in ["rail","banister","pier"] else kind
    if kind=="bollard": name+=str(a[3])
    var upright: bool = plan.atlas.has(kind)
    if not meshes.has(name):
        if kind in DOCK:
            meshes[name] = Quay.new().assemble(a)
        elif upright: meshes[name] = card(kind)
        elif kind in ["rail","banister"]: meshes[name] = kit.build(kind,a[3],a[4])
        else: meshes[name] = kit.build(kind)
    var node := MeshInstance3D.new()
    node.mesh = meshes[name]
    node.material_override = materials[1 if upright else (2 if kind=="wheat" else 0)]
    node.position = Vector3(a[1],0,a[2])
    if kind in DOCK:
        node.material_override = materials[3]
        # Shear the upright axis while keeping the entire deck on the
        # registered ground plane. A pan must never slide a board off a boot.
        node.basis = Basis(Vector3.RIGHT,Vector3(0,.42,-.84),Vector3.BACK)
        if kind=="skiff":
            node.basis = Basis(Vector3.RIGHT,Vector3(0,.62,-.76),Vector3.BACK)*Basis(Vector3.UP,a[4])
            node.scale *= a[3]
    elif upright:
        node.rotation.x = -1.42
        node.scale = Vector3(-a[3] if a[6] else a[3],a[4],1.)
    else:
        node.rotation.x = -acos(.64)
        if kind=="banister":
            # Project each post foot onto the same plane as its painted step.
            # The ordinary pitch puts the far end behind the map, so a pan
            # shifts a long rail away from its collision strip. Preserve the
            # side taper, tread spacing and the upright direction of the posts.
            var axis := Kit.stair_axis(a[3],a[4])
            var frame := node.basis
            frame.x.x = a[5]
            frame.z.y = -frame.y.y*axis.y/axis.z
            node.basis = frame
        if kind=="outcrop":
            node.scale = Vector3(a[3]/64.,a[4]/48.,1.)
            if int(a[2])%2: node.scale.x *= -1
        if kind=="grey": node.scale.x = -1
        if kind=="wooden-bench": node.rotate_object_local(Vector3.UP,.20 if a[1]<1800 else -.23)
    root.add_child(node)
    return node

func follow(bounds: Rect2,t: float,direction: Vector2,night: float) -> void:
    for paint in materials:
        paint.set_shader_parameter("clock",t)
        paint.set_shader_parameter("cast",direction)
        paint.set_shader_parameter("night",night)
        paint.set_shader_parameter("corner",bounds.position)
    var start := Vector2i(((bounds.position-Vector2(188,116))/CELL).floor())
    var end := Vector2i(((bounds.end+Vector2(187,310))/CELL).ceil())
    var next := Rect2i(start,end-start)
    if near==next: return
    near = next
    var keep := {}
    for x in range(start.x,end.x):
        for y in range(start.y,end.y):
            for i in cells.get(Vector2i(x,y),[]):
                keep[i] = live[i] if live.has(i) else spawn(i)
    for i in live:
        if not keep.has(i): live[i].queue_free()
    live = keep

func behind(feet: Vector2) -> bool:
    for i in live:
        var a: Array = props[i]
        if a[0]=="pier": continue
        var dy: float = a[2]-feet.y
        if a[0]=="bollard" and dy>17.: continue
        if dy<=1. or dy>260.: continue
        if absf(a[1]-feet.x)>165.: continue
        var box: AABB = live[i].transform*live[i].get_aabb()
        if box.position.x-9.<feet.x and feet.x<box.end.x+9. and feet.y>=box.position.z-14.: return true
    return false

func shadows(canvas: Node2D,bounds: Rect2,sun: Vector2,opacity: float) -> void:
    var tint := Color(.055,.046,.135,opacity*.79)
    for i in live:
        var a: Array = props[i]
        var p := Vector2(a[1],a[2])
        if not bounds.grow(185).has_point(p): continue
        var kind: String = a[0]
        if kind=="pier":
            var size := Vector2(a[3],a[4])
            if size.x>size.y:
                var south := p+Vector2(-size.x*.5,size.y*.5)
                var end := south+Vector2(size.x,0)
                var drop := Vector2(0,24)+sun*12.
                canvas.draw_colored_polygon(PackedVector2Array([south,end,end+drop,south+drop]),Color(.042,.073,.12,.41))
        elif kind=="bollard":
            canvas.draw_line(p,p+sun*21.,tint,14.)
            if a[3]>20.:
                var toe := p+Vector2(0,a[3]*.84)
                canvas.draw_line(toe-Vector2(10,0),toe+Vector2(12,0),Color(.06,.13,.19,.74),4.)
        elif kind=="skiff":
            var axis := Vector2(54.,0.).rotated(-a[4])*float(a[3])
            canvas.draw_line(p-axis,p+axis,Color(.03,.07,.15,.55),20.,true)
        elif plan.atlas.has(kind):
            var uv: Array = plan.atlas[kind]
            canvas.draw_set_transform_matrix(Transform2D(Vector2(-1 if a[6] else 1,0),-sun,p))
            canvas.draw_texture_rect_region(ATLAS,Rect2(-a[3]*.5,-a[5],a[3],a[4]),Rect2(uv[0],uv[1],uv[2],uv[3]),tint)
            canvas.draw_set_transform_matrix(Transform2D.IDENTITY)
        elif kind=="banister":
            var delta := Vector2(7.*a[5],a[3])*.5
            var v := sun*29.
            canvas.draw_line(p-delta+v,p+delta+v,tint,5.)
            for end in [p-delta,p+delta]: canvas.draw_line(end,end+v,tint,7.)
        elif kind!="wheat":
            var box: AABB = live[i].get_aabb()
            if kind=="outcrop": box.size *= live[i].scale.abs()
            var u := Vector2(box.size.x*.49,0)
            var v := sun*box.size.y
            if kind=="gate":
                for s in [-1,1]: canvas.draw_line(p+Vector2(s*108,0),p+Vector2(s*108,0)+v,tint,24.)
                canvas.draw_line(p-u+v,p+u+v,tint,19.)
            else:
                canvas.draw_colored_polygon(PackedVector2Array([p-u,p+u,p+u+v,p-u+v]),tint)
