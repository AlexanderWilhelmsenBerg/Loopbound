extends "res://field/prop_kit.gd"
## Bellhollow's surveyed bays. A short uphill run gets one trunk, a wide
## run two. The end posts stand on the original gate jambs.
const View := preload("res://field/bell_view.gd")
const BARK := [0x825038,0xa36640,0x965335,0x74412f,0x915b3c]
const CUT := [0xd29250,0xf2b86b,0xe6a15d,0xc88449,0xdf9651]

static func span(a: Array) -> Vector2:
    return Vector2(a[7]-a[1],a[8]-a[2]) if a.size()>7 else Vector2.ZERO

static func width(a: Array) -> float:
    return 18. if span(a).length()>13. else 10.

static func frame(a: Array, slope: View) -> Basis:
    var delta := span(a)
    var up := View.POST if slope else Vector3(0,.42,-.84)
    if delta==Vector2.ZERO: return Basis(Vector3.RIGHT,up,Vector3.BACK)
    var start := Vector2(a[1],a[2])
    var rise := slope.map.elevation_at(start+delta)-slope.map.elevation_at(start) if slope else 0.
    var axis := Vector3(delta.x,rise,delta.y)/width(a)
    return Basis(axis,up,Vector3(-delta.y,0,delta.x).normalized())

static func recipe(a: Array) -> String:
    if span(a)==Vector2.ZERO: return "jamb"
    return "bay/%d/%d" % [width(a),int(a[1]+3*a[2])%9]

func log_post(x: float, r: float, h: float, tone: int) -> void:
    var cut := h-r*2.35
    var crown := Vector3(x+rng.randf_range(-1.,1.),h,0)
    for i in 8:
        var angle := (i+.5)*TAU/8.
        var u := Vector3(cos(angle),0,sin(angle))*r
        var v := Vector3(cos(angle+PI/4),0,sin(angle+PI/4))*r
        var base := Vector3(x,0,0)
        var k := [.74,1.,1.14,.74,.64,.91,1.07,.84][i] as float
        var p := base+u
        var q := base+v
        var top := Vector3.UP*cut
        face(p-Vector3.UP*5,q-Vector3.UP*5,q+Vector3.UP*7,p+Vector3.UP*7,WOOD[1],k)
        face(p+Vector3.UP*7,q+Vector3.UP*7,q+top,p+top,BARK[tone],k)
        face(p+top,q+top,crown.lerp(q+top,.08),crown.lerp(p+top,.08),CUT[tone],k)
        if i%2==1:
            var knot := p.lerp(q,.38)+Vector3.UP*rng.randf_range(10.,cut-19.)+(u+v)*.015
            var grain := (q-p)*.24
            face(knot,knot+grain,knot+grain+Vector3.UP*9,knot+Vector3.UP*15,WOOD[1],k)

func assemble(a: Array) -> ArrayMesh:
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    if span(a)==Vector2.ZERO:
        rng.seed = 8
        log_post(0,8.,93.,2)
        for y in [13,58,70]:
            block(0,y,0,15,4,15,IRON)
            block(0,y,7.6,3,2,1,0xeea758)
    else:
        st.set_uv2(Vector2(-2,0))
        var w := width(a)
        rng.seed = int(a[1]+3*a[2])%9
        var count := 1 if w<13 else 2
        for n in count:
            log_post(w*(n+.5)/count,w*.54/count,rng.randf_range(71.,80.),rng.randi_range(0,4))
        for side in [-1,1]:
            for h in [16,53]:
                block(w*.5,h,side*5,w+.4,6,2.4,WOOD[1])
                block(w*.5,h+1,side*6,w+.4,3,1,WOOD[3])
                block(w*.5,h,side*6.6,2,2,1,IRON)
    st.index()
    return st.commit()
