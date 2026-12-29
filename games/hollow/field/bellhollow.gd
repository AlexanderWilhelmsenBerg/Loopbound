extends RefCounted
## Orthophoto coordinates are shared by architecture, the road survey and water.
const KEY := "village_bellhollow"
const ART := "res://field/places/bellhollow.png"
const SIZE := Vector2(9600,6480)
const ORIGIN := Vector2(0,40)
const UNIT := 6.25
const PITCH := 4
const ZOOM := .40
const ACTOR := 2.
static var roofs: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/residents/roofs.json"))

static func world(p: Array) -> Vector2:
    return (Vector2(p[0],p[1])*UNIT+ORIGIN).round()

static var wards: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/residents/wards.json"))

static func coordinates(p: Array) -> Array:
    var at := world(p)
    return [int(at.x),int(at.y)]

static func survey(town: Dictionary) -> void:
    # Keep story verbs and return_via from the authored quest book.
    town.size = [9600,6480]
    town.spawn = coordinates(wards.spawn)
    town.exit = town.spawn
    town.actor_offsets = {}
    town.roads = []
    for road in wards.roads:
        var line := [road[0]*UNIT]
        for i in range(1,road.size(),2):
            line.append_array(coordinates([road[i],road[i+1]]))
        town.roads.append(line)
    for key in wards.sites:
        town.sites[key] = coordinates(wards.sites[key])
    for key in wards.work:
        if key in town.workers: town.workers[key] = coordinates(wards.work[key])
        else:
            town.sites[key] = coordinates(wards.work[key])
            town.actor_offsets[key] = [0,0]

static func district(at: Vector2) -> String:
    var p := (at-ORIGIN)/UNIT
    if p.y>800: return "South Gate" if p.x>1100 else "Mill Quay"
    if p.x<310 and p.y<338: return "Northfields"
    if p.x<410 and p.y<605: return "Millbank"
    if p.y<220:
        if p.x>1050: return "Eastwood"
        return "Watch Yard" if absf(p.x-782)<130 else "High Lane"
    if p.x>1230 and p.y>615: return "The Stables"
    if p.x>1380: return "East Gate"
    if p.x>1040 and p.y<615: return "Bell Court" if p.y<444 else "Well Market"
    if p.x>895 and p.y>563: return "South Gate" if p.x>1110 else "The Copper Bell"
    if p.y>675:
        if p.x<540: return "Rag Row"
        return "Smiths’ Row" if p.y<770 else "Mill Quay"
    return "Bellhollow"

# The four facade strips meet on the eave. The two end returns recede
# to the ground plane, fixing the silhouette when the camera pans.
static func building(data: Array) -> MeshInstance3D:
    var left: float = data[1]
    var top: float = data[2]
    var right: float = data[3]
    var sill: float = data[4]
    var eave: float = data[5]
    var ridge: float = data[6]
    var center := (left+right)*.5
    var height := clampf((sill-top)*1.12,48.,102.)
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    var xs := [left,lerpf(left,ridge,.20),ridge,lerpf(right,ridge,.20),right]
    var ys := [top,lerpf(top,eave,.29),eave,lerpf(eave,sill,.81),sill]
    var depths := [0.,1.,.59,.16,0.]
    for row in 4:
        for col in 4:
            for corner in [0,1,2,2,1,3]:
                var x: int = col+(corner&1)
                var y: int = row+(corner>>1)
                var d: float = depths[y]*height
                if x==0 or x==4: d = 0.
                elif x!=2: d *= .75
                st.set_uv(Vector2(xs[x],ys[y])/Vector2(1536,1024))
                st.add_vertex(Vector3((xs[x]-center)*UNIT,d,(ys[y]-sill)*UNIT))
    st.generate_normals()
    var model := MeshInstance3D.new()
    model.name = data[0]
    model.mesh = st.commit()
    model.position = Vector3(center*UNIT,0,sill*UNIT+ORIGIN.y)
    return model

# Rise in little pixel clusters. The same breeze carries each plume,
# with separate release phases, eddies and fading at different heights.
static func smoke(canvas: Node2D, view: Rect2, t: float, night: float) -> void:
    for mouth in roofs.chimneys:
        var start := world(mouth)
        if not view.grow(165).has_point(start): continue
        var phase := start.x*.037+start.y*.059
        var breeze := .35+.29*sin(t*.47+start.x*.0007)
        for i in 12:
            var age := fposmod(t*.238+phase+i/12.,1.)
            var curl := 14.*sin(phase+t*1.7-10.*age)+6.*cos(14.*age+t)
            var pos := start+Vector2(age*(curl+114.*breeze*age),-age*141.)
            var alpha := (.53-.19*night)*pow(1.-age,1.38)
            var r := roundf(2.+age*(7.+1.7*sin(phase+i)))*2.
            pos = pos.snapped(Vector2(2,2))
            canvas.draw_rect(Rect2(pos-Vector2(r,.55*r),Vector2(2*r,1.2*r)),Color(.69,.74,.82,alpha*.66))
            canvas.draw_rect(Rect2(pos-Vector2(.62*r,r),Vector2(1.35*r,1.6*r)),Color(.95,.94,.87,alpha))
