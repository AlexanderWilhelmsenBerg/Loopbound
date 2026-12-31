extends RefCounted
## Screen-space sprites keep a constant size on the terrain. Sort by the
## contact point so a traveller can pass on either side of the same tree.
const Vale := preload("res://field/vale.gd")
const KIT := preload("res://field/places/vale-kit.png")
const TRADES := preload("res://field/places/vale-trades.png")
const TOWN := {
    "adit":Rect2(12,43,397,368),"gate":Rect2(421,34,411,369),"hut":Rect2(854,10,389,404),
    "stall":Rect2(26,460,377,342),"well":Rect2(477,442,300,371),"kiln":Rect2(839,474,404,316),
    "sign":Rect2(69,846,284,394),"wheat":Rect2(425,870,389,348),"ancient":Rect2(826,828,428,419)
}
const SOURCES := {
    "oak":Rect2(10,0,395,401),"pine":Rect2(495,4,259,403),"apple":Rect2(860,55,370,347),
    "rock":Rect2(43,492,332,267),"bush":Rect2(453,484,344,277),"ledge":Rect2(827,498,424,241),
    "cottage":Rect2(27,875,353,348),"mill":Rect2(408,905,437,320),"tower":Rect2(929,838,239,399)
}
static var rows: Array = JSON.parse_string(FileAccess.get_file_as_string("res://field/places/vale-things.json"))

const Scenery := preload("res://field/scenery.gd")
const HUB := Vector2(478,394)*Vale.SCALE

# The bake orders contacts by their foot. Skip the rows above the viewport.
static func first_row(top: float) -> int:
    var lo := 0
    var hi := rows.size()
    while lo<hi:
        var mid := (lo+hi)>>1
        if rows[mid][2]*Vale.SCALE<top: lo=mid+1
        else: hi=mid
    return lo

static func paint(c: Node2D,bounds: Rect2,feet: Vector2,front: bool,time: float,offset := Vector2.ZERO,until := INF) -> void:
    if not front:
        for name in Vale.plan.bridges:
            var span: Array = Vale.plan.bridges[name]
            var a := Vale.at(span[0])
            var b := Vale.at(span[2])
            if bounds.intersects(Rect2(a,b-a).abs().grow(78)):
                crossing(c,a-offset,b-offset,60 if name=="Market bridge" else 48)
                c.draw_set_transform(-offset)
    var view := bounds.grow(325)
    for i in range(first_row(view.position.y),rows.size()):
        var row: Array = rows[i]
        var root := Vector2(row[1],row[2])*Vale.SCALE
        if root.y>minf(view.end.y,until): break
        if (root.y>feet.y)!=front or not view.has_point(root): continue
        var kind: String = row[0]
        var src: Rect2
        var page: Texture2D
        var pivot := 1.
        if kind=="wood":
            var pick := int(row[1]*77+row[2]*31)
            # districts.mjs packs palette variants, not animation frames.
            # Keep each crown in its original or evergreen palette all day.
            var a: Array = Scenery.plan.atlas["crown%d.%d"%[pick%9,pick%2]]
            src=Rect2(a[0],a[1],a[2],a[3])
            page=Scenery.ATLAS
            pivot=.865
        else:
            src=TOWN[kind] if kind in TOWN else SOURCES[kind]
            page=TRADES if kind in TOWN else KIT
        var width: float = row[3]*Vale.SCALE
        var size := Vector2(width,roundf(width*src.size.y/src.size.x))
        var box := Rect2(root-Vector2(width*.5,roundf(size.y*pivot)-4),size)
        var tone := Color.WHITE
        if kind=="kiln" and row[1]==1305:
            for n in 11:
                var rise := fposmod(n*.193+floorf(time*9.)/32.,1.)
                var p := Vector2(54*rise*rise+sin(n+rise*8.)*5,-100*rise)
                var edge := 4.+floorf(rise*5.)*2.
                c.draw_rect(Rect2(box.get_center()+Vector2(0,-42)+p.round(),Vector2(edge,edge*.8)),Color(.94,.92,.85,.48*(1.-rise)))
        if kind=="wood":
            # Bend around the heel. Only the crown moves a pixel or two.
            var wind := time*1.9-root.dot(Vector2(.009,-.003))
            var sway := .009*sin(wind)+.004*sin(wind*1.7+root.x*.08)
            c.draw_set_transform_matrix(Transform2D(Vector2.RIGHT,Vector2(sway,1.),root-offset))
            box.position-=root
        c.draw_texture_rect_region(page,box,src,tone)
        if kind=="wood": c.draw_set_transform(-offset)
    if not front and view.grow(50).has_point(HUB): wheel(c,time)

static func timber(c: Node2D,box: Rect2,tint: Color) -> void:
    c.draw_rect(box,Color("392637"))
    c.draw_rect(box.grow(-2),tint)
    c.draw_rect(Rect2(box.position+Vector2(2,2),Vector2(box.size.x-4,2)),Color("efbf77"))

static func crossing(c: Node2D,start: Vector2,end: Vector2,r: int) -> void:
    var length := roundi(start.distance_to(end))
    var across := start.y==end.y
    c.draw_set_transform(start,-PI*.5 if across else 0.)
    c.draw_rect(Rect2(-r-6,4,r*2+14,length+8),Color("102033a0"))
    for i in range(0,length,13):
        timber(c,Rect2(-r-5,i,r*2+10,14),Color("a46438") if i%3 else Color("be824d"))
        c.draw_rect(Rect2(-r+6,i+6,2+(i%19),2),Color("82472c"))
        for side in [-1,1]: c.draw_rect(Rect2(r*side-1,i+6,3,3),Color("49303a"))
    for side in [-1,1]:
        var x: int = (r+5)*side
        timber(c,Rect2(x-4,-4,9,length+10),Color("825038"))
        for y in range(0,length+1,46):
            timber(c,Rect2(x-6,y-8,13,17),Color("885334"))
            c.draw_rect(Rect2(x-4,y-7,9,6),Color("e6a959"))
    c.draw_set_transform(Vector2.ZERO)

# The wheel's axle runs north into the wall. Water spills east over the crown.
# Positive rotation is clockwise in screen coordinates. The lower rim
# discharges into the open tailrace and the west bank road stays dry.
static func wheel(c: Node2D,t: float) -> void:
    var hub := HUB
    var rim := Vector2(51,40)
    var lip := hub+Vector2(8,-47)
    for x in range(-321,-10,73):
        timber(c,Rect2(lip+Vector2(x,2),Vector2(14,69)),Color("80452c"))
    timber(c,Rect2(lip-Vector2(328,10),Vector2(330,25)),Color("854a30"))
    c.draw_rect(Rect2(lip-Vector2(325,6),Vector2(325,13)),Color("307781"))
    for i in 24:
        var x := fmod(93.*t+17*i,322.)
        c.draw_rect(Rect2(lip+Vector2(roundf(x)-325,i%9-5),Vector2(9,2)),Color("92d6c1"))
    for layer in [-14,0]:
        var center := hub+Vector2(0,layer)
        for i in 16:
            var angle := t*1.04+TAU*i/16.
            var p := center+(Vector2.from_angle(angle)*rim).round()
            var q := center+(Vector2.from_angle(angle+TAU/16.)*rim).round()
            if i%2==0:
                c.draw_line(center,p,Color("34202b"),10)
                c.draw_line(center,p,Color("a96b3b"),5)
            if layer<0:
                c.draw_line(p,p+Vector2(0,14),Color("372831"),12)
                c.draw_line(p,p+Vector2(0,14),Color("b78249"),8)
            c.draw_line(p,q,Color("442131"),13)
            c.draw_line(p,q,Color("bf7a43"),7)
            c.draw_line(p-Vector2(0,2),q-Vector2(0,2),Color("f7c575"),2)
            c.draw_circle(p,2,Color("583436"))
    c.draw_circle(hub,13,Color("342435"))
    c.draw_circle(hub,10,Color("d0904a"))
    c.draw_circle(hub,6,Color("57323a"))
    for i in 28:
        var f := fposmod(i*.173+t*1.63,1.)
        var drop := Vector2(13+42*sin(f*2.34)+i%7,-47+114*f*f)
        c.draw_rect(Rect2(hub+drop.round(),Vector2(3,6)),Color("aeefe2cc"))
        c.draw_rect(Rect2(hub+Vector2(12+roundf(f*94),60+roundf(18*f)+i%11),Vector2(7,3)),Color("78c9ba"))
