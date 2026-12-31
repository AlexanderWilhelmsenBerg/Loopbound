extends RefCounted
## Paint in contact order at the same resolution as the Hollow. The field above
## the stone foundations does not change the collision or the path grid.
const Trip := preload("res://field/east/expedition.gd")
const Vale := preload("res://field/vale_scenery.gd")
const Actor := preload("res://action_studio/actor.gd")
const Motion := preload("res://motion.gd")
const HALLS := preload("res://field/east/schools.png")
const HOUSES := preload("res://field/east/streets.png")
const FOLK := preload("res://field/residents/roadfolk.png")
const STEPS := preload("res://field/residents/walks.png")
const ROW := [5,8,11,12,10,7,16,3,14]
const TAG := Color("ffdb85")
const NIGHT := Color("17153082")
var tile: Texture2D
var current := -1
var citizens: Array[Dictionary]=[]
var random := RandomNumberGenerator.new()

func street(trip: Trip) -> void:
    current=trip.ward
    tile=load("res://field/east/ward%d.png"%current)
    citizens.clear()
    random.seed=371+current
    # Keep walking traffic on the carriageway, even on a day with no petition.
    for i in 4:
        var left := 76.+i*286
        var line := PackedVector2Array()
        for k in 34:
            var x := left+8.*k
            var mid := float(trip.here.hall[0])
            var y := float(trip.here.hall[1])+114
            var v := lerpf(trip.here.west,y,x/mid) if x<mid else lerpf(y,trip.here.east,(x-mid)/(1280.-mid))
            var p := Vector2(x,v+[-18,19,-5,21][i])
            if not trip.clear(p):
                if line.size()>9: break
                line.clear()
            else: line.append(p)
        if line.size()>8:
            citizens.append({"path":line,"sprite":random.randi_range(0,11),"offset":random.randf()*18})

func prop(c: Node2D,item: Array,at: Vector2) -> void:
    var name: String=item[0]
    if name=="house":
        shadow(c,at,87)
        c.draw_texture_rect_region(HOUSES,Rect2(at-Vector2(192,260),Vector2(384,288)),Rect2(384*item[4],0,384,288))
        return
    var atlas: Texture2D=Vale.TRADES if name in Vale.TOWN else Vale.KIT
    var src: Rect2=Vale.TOWN[name] if name in Vale.TOWN else Vale.SOURCES[name]
    var size := Vector2(item[3],roundf(item[3]*src.size.y/src.size.x))
    shadow(c,at,size.x*.36)
    c.draw_texture_rect_region(atlas,Rect2(at-Vector2(size.x*.5,size.y-5),size),src)

func shadow(c: Node2D,p: Vector2,r: float) -> void:
    for t in 5:
        var dx := floorf(r*(1.-.105*t))
        var h := maxf(1.,floorf(r*.08))
        c.draw_rect(Rect2(p-Vector2(dx,(t+1)*h),Vector2(2*dx,(t+1)*h*2)),Color("21163726"))

func mark(c: Node2D,p: Vector2,col: Color) -> void:
    var pts := PackedVector2Array([Vector2.UP,Vector2.LEFT,Vector2.DOWN,Vector2.RIGHT])
    for i in [8.,6.,3.]:
        var poly := PackedVector2Array()
        for d in pts: poly.append(p+d*i)
        c.draw_colored_polygon(poly,col if i==6. else Color("222438"))

func stand(c: Node2D,p: Vector2,frame: int) -> void:
    shadow(c,p,13)
    c.draw_texture_rect_region(FOLK,Rect2(p-Vector2(32,56),Vector2(64,64)),Rect2(64*frame,64*ROW[current],64,64))

func moving(c: Node2D,p: Vector2,tex: Texture2D,cell: Vector2i) -> void:
    shadow(c,p,13)
    c.draw_texture_rect_region(tex,Rect2(p-Vector2(32,56),Vector2(64,64)),Rect2(Vector2(cell*64),Vector2(64,64)))

func waters(c: Node2D,trip: Trip,t: float) -> void:
    for pool in trip.here.water:
        var p := Trip.vec(pool)
        var span := Trip.vec(pool.slice(2))
        for i in int(span.x*span.y/600):
            var at := p+Vector2(fposmod(47.*i+t*(12+i%8),span.x-16),fposmod(31.*i+sin(t+i)*2,span.y-4))
            if span.x==1280. and at.y-p.y<116 and trip.here.piers.any(func(x): return at.x>x-13 and at.x<x+76): continue
            c.draw_rect(Rect2(at.floor(),Vector2(3+i%9,1)),Color("ddffdc88"))
    if current not in [6,7]: return
    var has_ship := not trip.j.facts.has("passage_17")
    var cargo: String=trip.j.facts.get("passage_17","")
    if current==6 and (has_ship or cargo=="grain"):
        barge(c,Vector2(585,765+roundf(sin(t*1.7)*2)),true)
    if current==7 and (has_ship or cargo=="ward"):
        barge(c,Vector2(650,781+roundf(sin(t*1.6)*2)),false)

func barge(c: Node2D,p: Vector2,medicine: bool) -> void:
    shadow(c,p,65)
    for i in 5:
        c.draw_rect(Rect2(p+Vector2(-56-i*3,-i*5),Vector2(112+i*6,7)),Color("633727"))
        c.draw_rect(Rect2(p+Vector2(-55-i*3,-i*5),Vector2(110+i*6,2)),Color("d6914e"))
    for i in 6:
        var pos := p+Vector2(i*18-50,-36+(i%2)*2)
        c.draw_rect(Rect2(pos-Vector2.ONE,Vector2(18,19)),Color("452429"))
        c.draw_rect(Rect2(pos,Vector2(16,17)),Color("8fb89d" if medicine else "efba54"))
        for y in [1,11]: c.draw_rect(Rect2(pos+Vector2(0,y),Vector2(16,3)),Color("825031"))
    c.draw_rect(Rect2(p-Vector2(61,82),Vector2(3,65)),Color("502d26"))
    c.draw_rect(Rect2(p-Vector2(58,81),Vector2(20,12)),Color("ffe25e"))

func desk(c: Node2D,p: Vector2) -> void:
    shadow(c,p,21)
    for dx in [-16,11]: c.draw_rect(Rect2(p+Vector2(dx,-22),Vector2(5,23)),Color("522d27"))
    c.draw_rect(Rect2(p-Vector2(21,31),Vector2(42,18)),Color("563325"))
    c.draw_rect(Rect2(p-Vector2(20,30),Vector2(40,12)),Color("c3834c"))
    c.draw_rect(Rect2(p-Vector2(12,29),Vector2(23,10)),Color("f7d59b"))
    for i in 3: c.draw_rect(Rect2(p+Vector2(-9,-27+3*i),Vector2(11+i*2,1)),Color("854f36"))

# Each school hangs its trade sign above the buttresses. The emblem stays
# legible as the lower edge lifts in the wind.
const STANDARDS := [
    ["037085",["000010000","000111000","001111100","011101110","011000110","001111100","100000001","011101110"]],
    ["a83426",["000010000","000011000","001011000","001111010","011111110","011101110","011000110","001101100"]],
    ["22754b",["000000011","000011111","001111101","011110110","011101110","011011100","001100000","010000000"]],
    ["883f22",["000111000","010111010","111111111","011000110","111000111","011111110","011111110","110111011","000111000"]],
    ["326697",["000111000","001010100","010010010","100010001","010010010","001010100","000111000","000010000"]],
    ["5b458e",["000010000","010101010","001111100","001010100","010101010","011101110","110000011","001111100"]],
    ["583967",["111101111","100111001","101010101","100010001","101010101","100010001","111010111","000111000"]],
    ["982938",["000010000","010111010","010111010","011111110","001111100","001010100","011010110","000010000"]],
    ["30516a",["000010000","111111111","010010010","101010101","111010111","000010000","000111000","001111100"]]
]

func standards(c: Node2D,p: Vector2,plate: int,time: float) -> void:
    var gold := Color("fada8d")
    var dark := Color("351e2b")
    var cloth := Color(STANDARDS[plate][0])
    var motif: Array=STANDARDS[plate][1]
    for dx in [-184,184]:
        var a := p+Vector2(dx,-84)
        c.draw_rect(Rect2(a-Vector2(3,6),Vector2(6,100)),dark)
        c.draw_rect(Rect2(a-Vector2(2,5),Vector2(2,98)),Color("b5793f"))
        c.draw_rect(Rect2(a-Vector2(18,2),Vector2(36,5)),dark)
        c.draw_rect(Rect2(a-Vector2(17,1),Vector2(34,2)),gold)
        c.draw_circle(a+Vector2(0,-7),3,gold)
        for y in range(0,50,2):
            var drift := roundf(sin(time*2.4+dx*.01-y*.085)*y*.062)
            var w := 14-maxi(y-38,0)
            var b := a+Vector2(drift-w,3+y)
            c.draw_rect(Rect2(b,Vector2(w*2,2)),dark)
            c.draw_rect(Rect2(b+Vector2.RIGHT,Vector2(w*2-2,2)),gold)
            c.draw_rect(Rect2(b+Vector2(2,0),Vector2(w*2-4,2)),cloth if y%18!=0 else cloth.lightened(.15))
            if y<10 or y>=10+2*motif.size(): continue
            var row: String=motif[(y-10)>>1]
            for k in 9:
                if row[k]=="1": c.draw_rect(Rect2(b+Vector2(5+2*k,0),Vector2(2,2)),gold)

func draw(c: Node2D,trip: Trip,origin: Vector2,view: Vector2,t: float,pose: int,friend: Vector2,heading: int,partner_pose: int) -> void:
    if current!=trip.ward: street(trip)
    c.draw_set_transform(-origin)
    c.draw_texture(tile,Vector2.ZERO)
    waters(c,trip,t)
    var rows: Array=[]
    var hall := Trip.vec(trip.here.hall)
    rows.append([hall,"hall"])
    rows.append([trip.scholar,"master"])
    rows.append([trip.desk,"field"])
    rows.append([trip.points.local,"local"])
    for item in trip.here.things: rows.append([Vector2(item[1],item[2]),"prop",item])
    for id in trip.points:
        if id is int or id in ["return","timber"]: rows.append([trip.points[id],"road",id])
    for man in citizens:
        var lane: PackedVector2Array=man.path
        var v := fposmod((t+man.offset)*4.2,(lane.size()-1)*2.)
        var phase := pingpong(v,lane.size()-1)
        var i := mini(int(phase),lane.size()-2)
        var p := lane[i].lerp(lane[i+1],phase-i)
        var cell := Vector2i((int(man.sprite)%4)*8+int(t*10.)%8,floori(man.sprite/4.)*8+(2 if v<lane.size()-1 else 6))
        rows.append([p.round(),"walk",cell])
    rows.append([friend.round(),"friend"])
    rows.append([trip.at.round(),"hero"])
    rows.sort_custom(func(a,b): return a[0].y<b[0].y)
    var bob := roundf(sin(t*3)*2)
    for row in rows:
        var p: Vector2=row[0]
        match row[1]:
            "prop": prop(c,row[2],p)
            "hall":
                shadow(c,p-Vector2(0,32),184)
                c.draw_texture_rect_region(HALLS,Rect2(p-Vector2(192,272),Vector2(384,288)),Rect2(384*trip.here.plate,0,384,288))
                standards(c,p,int(trip.here.plate),t)
            "master":
                stand(c,p,int(t*2.6)%6)
                mark(c,p-Vector2(0,65+bob),TAG)
            "local":
                var index: int=Trip.witnesses[trip.ward].row
                moving(c,p,FOLK,Vector2i(int(t*2.)%6,index))
                mark(c,p-Vector2(0,63+bob),Color("bfafeb"))
            "field":
                desk(c,p)
                mark(c,p-Vector2(0,45+bob),Color("afeade"))
            "hero": moving(c,p,Actor.FIELD[trip.j.player],Motion.cell(pose,trip.facing))
            "friend": moving(c,p,Actor.FIELD[1-trip.j.player],Motion.cell(partner_pose,heading))
            "walk": moving(c,p,STEPS,row[2])
            "road":
                c.draw_rect(Rect2(p-Vector2(3,48),Vector2(6,48)),Color("533424"))
                c.draw_rect(Rect2(p-Vector2(2,48),Vector2(2,47)),Color("d59b55"))
                var title: String=trip.wards[row[2]].name if row[2] is int else ("Cinderholt" if row[2]=="timber" else "Alder Vale")
                var font := ThemeDB.fallback_font
                var w := ceili(font.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,11).x/2)+6
                var x := clampf(p.x,w+3,trip.SIZE.x-w-3)
                c.draw_rect(Rect2(x-w,p.y-47,2*w,22),Color("372133"))
                c.draw_rect(Rect2(x-w+1,p.y-46,2*w-2,20),Color("714334"))
                c.draw_string(font,Vector2(x-w,p.y-32),title,HORIZONTAL_ALIGNMENT_CENTER,2*w,11,TAG)
                mark(c,p-Vector2(0,59+bob),TAG)
    c.draw_set_transform(Vector2.ZERO)
    var dusk := smoothstep(.14,.31,absf(trip.j.day.phase()-.5))
    c.draw_rect(Rect2(Vector2.ZERO,view),Color(.13,.12,.32,dusk*.48))
    if dusk>.2:
        for i in [-103,103]:
            var light := hall-origin+Vector2(i,-57)
            for n in 7: c.draw_circle(light,38.-n*5,Color(1.,.7,.27,.05*dusk))
