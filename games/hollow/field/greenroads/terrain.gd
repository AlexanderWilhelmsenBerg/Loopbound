extends RefCounted
## Only unpack the 384-pixel blocks which touch the camera. A tree's
## canopy may cover another block, but its foot never moves with the wind.
const Trail := preload("res://field/greenroads/trail.gd")
const SchoolArt := preload("res://field/east/ward_art.gd")
const Actor := preload("res://action_studio/actor.gd")
const Motion := preload("res://motion.gd")
const Vale := preload("res://field/vale_scenery.gd")
const PLATES := preload("res://field/greenroads/buildings.png")
const LAND := preload("res://field/greenroads/ground.png")
const FLOOR := preload("res://field/greenroads/floor.gdshader")
const GOLD := Color("ffe489")
const MINT := Color("79ffe3")
const NAMES := ["oak","pine","apple","oak","bush","rock"]
const FLUES := [Vector2(207,44),Vector2(96,38),Vector2(193,62),Vector2(59,38)]
const TONES := [Color.WHITE,Color("bfdfdc"),Color("aad0da"),Color("fff0c7"),Color("e5b58b")]
var ink := SchoolArt.new()
var clock := 0.
var sky := preload("res://field/sky.gd").new()
var material := ShaderMaterial.new()
var backdrop := ColorRect.new()
var dark := false
var hero := Vector2.ZERO
var pockets := {}
var district := -1

func setup(c: Node2D) -> void:
    material.shader=FLOOR
    material.set_shader_parameter("tiles",LAND)
    backdrop.material=material
    backdrop.mouse_filter=Control.MOUSE_FILTER_IGNORE
    backdrop.show_behind_parent=true
    c.add_child(backdrop)

func release() -> void:
    material.set_shader_parameter("survey",null)
    pockets.clear()
    district=-1
    backdrop.hide()

func surface(trip: Trail,origin: Vector2,size: Vector2) -> void:
    dark=trip.ward==Trail.DUNGEON
    hero=trip.at
    sky.sample((trip.j.day.phase()-.25)*sky.PERIOD,Rect2(origin,size),dark)
    if district!=trip.ward:
        district=trip.ward
        material.set_shader_parameter("survey",trip.floor_tex)
        material.set_shader_parameter("biome",float(trip.ward))
        pockets.clear()
    backdrop.show()
    backdrop.size=size
    material.set_shader_parameter("origin",origin)
    material.set_shader_parameter("viewport",size)
    material.set_shader_parameter("clock",clock)
    var reflection:=Vector2(sky.reflection.x,sky.reflection.y)-origin
    material.set_shader_parameter("sun",Vector2(-400,-400) if dark else reflection)

func glow(c: Node2D,p: Vector2,r: float,f: float) -> void:
    for i in range(1,9):
        c.draw_circle(p,i*r/8.,Color(1.,.55,.18,(9-i)*.005*f),true,-1.,false)

func shade(c: Node2D,at: Vector2,r: float) -> void:
    var p:=at+sky.shadow*r*.52
    for n in 4:
        var width:=r*(.98-.1*n)
        var h:=r*(.15+.042*n)
        c.draw_rect(Rect2((p-Vector2(width,h)).round(),Vector2(2*width,2*h).round()),Color(.07,.075,.14,.09))

func alpha_at(p: Vector2,w: float,h: float) -> float:
    var pos:=p-hero
    return .37 if pos.y>0 and pos.y<h+12 and absf(pos.x)<w*.47 else 1.

func building(c: Node2D,k: int,p: Vector2) -> void:
    var start:=p-Vector2(144,224)
    var rect:=Rect2(start,Vector2(288,240))
    var src:=Rect2((k%4)*288,floori(k/4.)*240,288,240)
    var size: float=[231,192,218,238,252,227,165,181,248,157,153,111][k]
    shade(c,p-Vector2(0,14),size*.48)
    var a:=alpha_at(p,size,185 if k<9 else 80)
    c.draw_texture_rect_region(PLATES,rect,src,Color(1,1,1,a))
    if k<4:
        var flue: Vector2=start+FLUES[k]
        for i in 9:
            var v:=fposmod(i/9.+floorf(clock*10.)/27.,1.)
            var drop:=Vector2(7.*sin(v*6.+p.x)+47*v*v,-68*v)
            var radius:=2+floori(8*v)
            c.draw_rect(Rect2((flue+drop).round(),Vector2(2*radius,1.5*radius)),Color(.96,.86,.78,.44*(1.-v)*a))
        if sky.night>.1: glow(c,p-Vector2(0,42),78,sky.night)

func foliage(c: Node2D,kind: int,p: Vector2,w: int) -> void:
    var name: String=NAMES[kind-20]
    var src: Rect2=Vale.SOURCES[name]
    var h:=roundf(w*src.size.y/src.size.x)
    var tint: Color=TONES[mini(district,4)]
    if kind==23: tint=Color(1.55,.67,.34)
    if kind==25: tint=Color(.85,.89,.97)
    var foot:=p+Vector2(0,5)
    var wind:=sin(clock*1.65+p.x*.021+p.y*.009)+.55*cos(clock*2.84-p.x*.017)
    var scale:=Vector2(w,h)
    var pivot:=Vector2(floorf(w*.5),h)
    shade(c,p,w*.39)
    tint.a=alpha_at(p,w,h)
    if kind!=25:
        var split:=.72
        var cut:=Rect2(src.position,Vector2(src.size.x,floorf(src.size.y*split)))
        var top:=Vector2(w,roundf(h*split))
        var shift:=roundf((1.4 if kind==24 else 2.2)*wind)
        c.draw_texture_rect_region(Vale.KIT,Rect2(foot-pivot+Vector2(shift,0),top),cut,tint)
        src.position.y+=cut.size.y
        src.size.y-=cut.size.y
        pivot.y-=top.y
        scale.y-=top.y
    c.draw_texture_rect_region(Vale.KIT,Rect2(foot-pivot,scale),src,tint)

func mushrooms(c: Node2D,p: Vector2,side: int,rank: int) -> void:
    var inkcap:=Color("db7747") if rank>0 else Color("a09b95")
    for i in 3:
        var q:=p+Vector2(side*(16+i*7),5+int(i==1)*3)
        c.draw_rect(Rect2(q,Vector2(3,5)),Color("f2dbb2"))
        c.draw_rect(Rect2(q-Vector2(3,2),Vector2(9,4)),inkcap)
        c.draw_rect(Rect2(q-Vector2(1,4),Vector2(5,3)),inkcap)
        if rank>=2: c.draw_rect(Rect2(q-Vector2(0,3),Vector2(2,2)),Color("fff3a9"))

func rail(c: Node2D,p: Vector2,width: int) -> void:
    for y in [5,15]:
        c.draw_rect(Rect2(p-Vector2(0,y),Vector2(width,5)),Color("643923"))
        c.draw_rect(Rect2(p-Vector2(0,y),Vector2(width,2)),Color("d79f5b"))
    for i in range(0,width+1,48):
        c.draw_rect(Rect2(p+Vector2(i-3,-24),Vector2(7,27)),Color("512f24"))
        c.draw_rect(Rect2(p+Vector2(i-2,-23),Vector2(4,22)),Color("b47649"))
        c.draw_rect(Rect2(p+Vector2(i-3,-24),Vector2(7,3)),Color("e6b570"))

func crossing(c: Node2D,span: Array,rows: Array) -> void:
    var r:=int(span[2])
    var p:=Vector2((span[0]-r)*24,span[1]*24+12)
    var width:=(r*2+1)*24
    c.draw_rect(Rect2(p-Vector2(0,60),Vector2(width,139)),Color("2c2221"))
    for i in range(0,width,12):
        var q:=p+Vector2(i,-60)
        c.draw_rect(Rect2(q,Vector2(11,119)),Color("ac7146").lightened((i%7)*.02))
        c.draw_rect(Rect2(q,Vector2(2,119)),Color("daaa70"))
        for off in [6,112]: c.draw_rect(Rect2(q+Vector2(4,off),Vector2(3,3)),Color("463334"))
        c.draw_rect(Rect2(q+Vector2(1,120),Vector2(10,11)),Color("75452e"))
    for side in [-1,1]:
        var end:=p+Vector2(0,side*63)
        for i in range(0,width,48):
            var post:=end+Vector2(i,0)
            c.draw_rect(Rect2(post-Vector2(4,3),Vector2(9,38)),Color("593827"))
            c.draw_rect(Rect2(post+Vector2(-2,0),Vector2(3,31)),Color("94613d"))
        rows.append([end,31,width])

func light_post(c: Node2D,p: Vector2) -> void:
    c.draw_rect(Rect2(p-Vector2(3,45),Vector2(7,47)),Color("58341f"))
    c.draw_rect(Rect2(p-Vector2(9,54),Vector2(18,21)),Color("2b2026"))
    c.draw_rect(Rect2(p-Vector2(6,52),Vector2(12,16)),Color("ed8736"))
    c.draw_rect(Rect2(p-Vector2(3,50),Vector2(6,11)),Color("fff3b8"))
    glow(c,p-Vector2(0,44),118,1.25+.08*sin(clock*7+p.x))

func signpost(c: Node2D,p: Vector2,label: String) -> void:
    c.draw_rect(Rect2(p-Vector2(3,46),Vector2(7,47)),Color("553221"))
    c.draw_rect(Rect2(p-Vector2(2,47),Vector2(2,44)),Color("d69c53"))
    var font:=ThemeDB.fallback_font
    var width:=ceili(font.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x)+20
    var corner:=p-Vector2(width>>1,50)
    c.draw_rect(Rect2(corner,Vector2(width,24)),Color("302123"))
    c.draw_rect(Rect2(corner+Vector2(2,2),Vector2(width-4,20)),Color("79452c"))
    c.draw_string(font,corner+Vector2(0,17),label,HORIZONTAL_ALIGNMENT_CENTER,width,12,GOLD)

func collect(trip: Trail,view: Rect2) -> Array:
    var rows: Array=[]
    var margin:=view.grow(270)
    var lo:=(margin.position/384.).floor().max(Vector2.ZERO)
    var hi:=(margin.end/384.).floor().min(Vector2(39,29))
    for y in range(int(lo.y),int(hi.y)+1):
        for x in range(int(lo.x),int(hi.x)+1):
            var key:=str(y*40+x)
            if key not in pockets:
                var items: Array=[]
                for a in trip.sheet.chunks.get(key,[]):
                    items.append([Vector2(a[1]*24+12,a[2]*24+12),int(a[0]),int(a[3])])
                pockets[key]=items
            for a in pockets[key]:
                if margin.has_point(a[0]): rows.append(a)
    return rows

func draw(c: Node2D,trip: Trail,origin: Vector2,size: Vector2,t: float,pose: int,friend: Vector2,heading: int,partner_pose: int) -> void:
    clock=t
    surface(trip,origin,size)
    c.draw_set_transform(-origin)
    var view:=Rect2(origin,size)
    var rows:=collect(trip,view)
    for span in trip.sheet.spans:
        if view.grow(410).has_point(Vector2(span[0],span[1])*24): crossing(c,span,rows)
    for fence in trip.sheet.fences:
        var p:=Vector2(fence[0]*24+12,fence[1]*24+12)
        if view.grow(290).has_point(p): rows.append([p,31,(int(fence[2])-1)*24])
    for key in trip.points:
        var p: Vector2=trip.points[key]
        if not view.grow(140).has_point(p): continue
        if key in Trail.PEOPLE: rows.append([p,32,key])
        elif key=="home" or key in Trail.EXITS: rows.append([p,33,key])
    rows.append([hero.round(),34,0])
    if "rescued" in trip.j.facts: rows.append([friend.round(),35,0])
    rows.sort_custom(func(a,b): return a[0].y<b[0].y)
    for item in rows:
        var p: Vector2=item[0]
        var k: int=item[1]
        if k<12: building(c,k,p)
        elif k<=25: foliage(c,k,p,item[2])
        elif k==27: mushrooms(c,p,item[2],trip.j.learning.fungi)
        elif k==28:
            c.draw_rect(Rect2(p-Vector2(12,31),Vector2(24,42)),Color("272432"))
            for i in 3:
                var start:=p-Vector2(12,30-i*13)
                c.draw_rect(Rect2(start,Vector2(23,12)),Color("494552").darkened(i*.11))
                c.draw_rect(Rect2(start,Vector2(23,2)),Color("706676"))
        elif k==29: light_post(c,p)
        elif k==31: rail(c,p,item[2])
        elif k==32:
            var who: Dictionary=trip.here.people[Trail.PEOPLE.find(item[2])]
            ink.moving(c,p,SchoolArt.FOLK,Vector2i(int(clock*2.3)%6,who.row))
        elif k==33: signpost(c,p,trip.title(item[2]))
        elif k==34: ink.moving(c,p,Actor.FIELD[trip.j.player],Motion.cell(pose,trip.facing))
        elif k==35: ink.moving(c,p,Actor.FIELD[1-trip.j.player],Motion.cell(partner_pose,heading))
    if not dark:
        c.draw_rect(view,Color(.47,.19,.06,sky.dusk*.17))
        c.draw_rect(view,Color(.08,.12,.32,sky.night*.49))
    else:
        glow(c,hero-Vector2(0,16),94,.63)
    for key in trip.points:
        var p: Vector2=trip.points[key]
        if view.grow(96).has_point(p):
            ink.mark(c,p-Vector2(0,65+roundf(sin(clock*3)*3)),GOLD if not trip.known(key) else MINT)
    c.draw_set_transform(Vector2.ZERO)
